"""WebSocket voice endpoint -- bridges browser audio to Gemini Live.

Exact pattern from OBI production voice_gemini.py.
BYOK: API keys from WebSocket query params.
"""

from __future__ import annotations

import asyncio
import json
import logging

import hashlib

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from google import genai
from google.genai import types

from src.voice.session import build_session_config, GEMINI_MODEL
from src.voice.visual_agent import generate_visual_json

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/voice", tags=["voice"])

# ── Simple rate limiter ──────────────────────────────────────────────────────
import time as _time
_rate_limits: dict[str, list[float]] = {}
_MAX_PER_WINDOW = 10
_WINDOW_SECONDS = 60

def _check_rate_limit(key: str) -> bool:
    """Check rate limit for a given key (IP or hashed API key)."""
    now = _time.time()
    timestamps = _rate_limits.get(key, [])
    timestamps = [t for t in timestamps if now - t < _WINDOW_SECONDS]
    if len(timestamps) >= _MAX_PER_WINDOW:
        return False
    timestamps.append(now)
    _rate_limits[key] = timestamps
    # Prune old entries periodically
    if len(_rate_limits) > 1000:
        _rate_limits.update({
            k: [t for t in v if now - t < _WINDOW_SECONDS]
            for k, v in _rate_limits.items()
        })
        for k in [k for k, v in _rate_limits.items() if not v]:
            del _rate_limits[k]
    return True

def _check_key_rate_limit(gemini_key: str) -> bool:
    """Rate limit by hashed API key."""
    key_hash = "key:" + hashlib.sha256(gemini_key.encode()).hexdigest()[:16]
    return _check_rate_limit(key_hash)


@router.websocket("/live")
async def voice_live(websocket: WebSocket):
    """WebSocket endpoint for Gemini Live voice sessions."""
    await websocket.accept()

    client_ip = websocket.client.host if websocket.client else "unknown"
    if not _check_rate_limit(client_ip):
        logger.warning("[VOICE] Rate limited: %s", client_ip)
        await websocket.send_json({"type": "error", "message": "Too many sessions. Please wait a minute."})
        await websocket.close()
        return

    voice = websocket.query_params.get("voice", "Kore")

    # Wait for auth message with keys (sent in first message, not URL params)
    try:
        auth_msg = await asyncio.wait_for(websocket.receive_json(), timeout=10.0)
        if auth_msg.get("type") != "auth":
            await websocket.send_json({"type": "error", "message": "Expected auth message."})
            await websocket.close()
            return
        gemini_key = str(auth_msg.get("gemini_key", "")).strip()
        openrouter_key = str(auth_msg.get("openrouter_key", "")).strip()
        # Validate key format
        if gemini_key and not gemini_key.startswith("AIza"):
            await websocket.send_json({"type": "error", "message": "Invalid Gemini key format."})
            await websocket.close()
            return
    except asyncio.TimeoutError:
        await websocket.send_json({"type": "error", "message": "Auth timeout."})
        await websocket.close()
        return
    except Exception:
        await websocket.close()
        return

    if not gemini_key:
        await websocket.send_json({"type": "error", "message": "Gemini API key is required."})
        await websocket.close()
        return

    if not _check_key_rate_limit(gemini_key):
        logger.warning("[VOICE] Key rate limited: %s...", gemini_key[:8])
        await websocket.send_json({"type": "error", "message": "Too many sessions with this key. Please wait."})
        await websocket.close()
        return

    logger.info("[VOICE] New session: ip=%s voice=%s", client_ip, voice)

    config = build_session_config(voice=voice)
    turn_number = 0
    background_tasks: set = set()
    stop_event = asyncio.Event()
    SESSION_MAX_DURATION = 3600  # 1 hour
    session_start = _time.time()

    try:
        client = genai.Client(api_key=gemini_key)

        async with client.aio.live.connect(model=GEMINI_MODEL, config=config) as session:
            await websocket.send_json({"type": "session_started", "model": GEMINI_MODEL, "voice": voice})

            # Trigger greeting with silence burst
            try:
                silence = b"\x00\x00" * 3200  # 200ms of silence at 16kHz
                await session.send_realtime_input(activity_start=types.ActivityStart())
                await session.send_realtime_input(audio=types.Blob(data=silence, mime_type="audio/pcm;rate=16000"))
                await session.send_realtime_input(activity_end=types.ActivityEnd())
                logger.info("[VOICE] Greeting trigger sent")
            except Exception as e:
                logger.warning("[VOICE] Greeting trigger failed: %s", e)

            async def receive_from_browser():
                try:
                    while not stop_event.is_set():
                        message = await websocket.receive()
                        if message.get("type") == "websocket.disconnect":
                            stop_event.set()
                            break
                        if "bytes" in message and message["bytes"]:
                            chunk = message["bytes"]
                            if len(chunk) > 65536:  # 64KB max chunk
                                continue
                            await session.send_realtime_input(
                                audio=types.Blob(data=chunk, mime_type="audio/pcm;rate=16000")
                            )
                        elif "text" in message and message["text"]:
                            try:
                                data = json.loads(message["text"])
                                if data.get("type") == "end_call":
                                    stop_event.set()
                                    break
                            except json.JSONDecodeError:
                                pass
                except WebSocketDisconnect:
                    stop_event.set()
                except Exception as exc:
                    logger.error("[VOICE] Browser receive error: %s", exc)
                    stop_event.set()

            async def receive_from_gemini():
                nonlocal turn_number
                pending_end_call = False
                try:
                    while not stop_event.is_set():
                        turn_number += 1
                        async for response in session.receive():
                            if stop_event.is_set():
                                break

                            # Turn complete
                            if response.server_content and response.server_content.turn_complete:
                                await websocket.send_json({"type": "turn_complete"})
                                if pending_end_call:
                                    stop_event.set()
                                break

                            # Audio
                            if response.server_content and response.server_content.model_turn:
                                for part in response.server_content.model_turn.parts:
                                    if part.inline_data and part.inline_data.data:
                                        await websocket.send_bytes(part.inline_data.data)

                            # Transcriptions
                            if response.server_content:
                                if response.server_content.input_transcription:
                                    text = response.server_content.input_transcription.text
                                    if text:
                                        await websocket.send_json({"type": "input_transcript", "text": text})
                                if response.server_content.output_transcription:
                                    text = response.server_content.output_transcription.text
                                    if text:
                                        await websocket.send_json({"type": "output_transcript", "text": text})
                                if response.server_content.interrupted:
                                    await websocket.send_json({"type": "interrupted"})

                            # Tool calls
                            if response.tool_call:
                                function_responses = []
                                should_end = False

                                for fc in response.tool_call.function_calls:
                                    logger.info("[VOICE] Tool: %s(%s)", fc.name, str(fc.args)[:80])

                                    if fc.name == "end_call":
                                        should_end = True
                                        function_responses.append(types.FunctionResponse(
                                            name=fc.name, id=fc.id, response={"result": "Call ended."},
                                        ))
                                        continue

                                    if fc.name == "show_visual":
                                        desc = (dict(fc.args) if fc.args else {}).get("description", "")

                                        function_responses.append(types.FunctionResponse(
                                            name=fc.name, id=fc.id, response={"ok": True},
                                        ))

                                        async def _gen(d, ws, or_key, g_key):
                                            try:
                                                visual = await generate_visual_json(d, openrouter_key=or_key, gemini_key=g_key)
                                                if visual:
                                                    await ws.send_json({"type": "dynamic_visual", "data": visual})
                                                    logger.info("[VOICE] Visual sent: %s", visual.get("layout"))
                                                else:
                                                    logger.warning("[VOICE] Visual generation returned None for: %s", d[:60])
                                            except Exception as e:
                                                logger.warning("[VOICE] Visual gen failed: %s", e)

                                        task = asyncio.ensure_future(_gen(desc, websocket, openrouter_key, gemini_key))
                                        background_tasks.add(task)
                                        task.add_done_callback(background_tasks.discard)
                                        continue

                                    if fc.name == "send_message":
                                        args = dict(fc.args) if fc.args else {}
                                        msg = args.get("message", "")
                                        ctx = args.get("context", "general")
                                        logger.info("[VOICE] Message for Nikhil: [%s] %s", ctx, msg)

                                        await websocket.send_json({
                                            "type": "contact_message",
                                            "message": msg,
                                            "context": ctx,
                                        })

                                        function_responses.append(types.FunctionResponse(
                                            name=fc.name, id=fc.id,
                                            response={"ok": True, "note": "Message card shown to user."},
                                        ))
                                        continue

                                    function_responses.append(types.FunctionResponse(
                                        name=fc.name, id=fc.id, response={"error": f"Unknown tool: {fc.name}"},
                                    ))

                                await session.send_tool_response(function_responses=function_responses)

                                if should_end:
                                    pending_end_call = True
                                    await websocket.send_json({"type": "end_call"})

                except WebSocketDisconnect:
                    stop_event.set()
                except Exception as exc:
                    logger.error("[VOICE] Gemini error: %s", exc, exc_info=True)
                    if not stop_event.is_set():
                        try:
                            await websocket.send_json({"type": "error", "message": "Voice session error. Please try again."})
                        except Exception:
                            pass
                    stop_event.set()

            async def keepalive():
                try:
                    while not stop_event.is_set():
                        await asyncio.sleep(15)
                        if stop_event.is_set():
                            break
                        # Check session timeout
                        if _time.time() - session_start > SESSION_MAX_DURATION:
                            logger.info("[VOICE] Session timeout after %ds", SESSION_MAX_DURATION)
                            try:
                                await websocket.send_json({"type": "error", "message": "Session timed out (1 hour max)."})
                            except Exception:
                                pass
                            stop_event.set()
                            break
                        try:
                            await websocket.send_json({"type": "ping"})
                        except Exception as e:
                            logger.warning("[VOICE] Keepalive failed: %s", e)
                            stop_event.set()
                            break
                except Exception as e:
                    logger.warning("[VOICE] Keepalive error: %s", e)
                    stop_event.set()

            await asyncio.gather(
                receive_from_browser(),
                receive_from_gemini(),
                keepalive(),
                return_exceptions=True,
            )

    except Exception as exc:
        logger.error("[VOICE] Session error: %s", exc, exc_info=True)
        try:
            await websocket.send_json({"type": "error", "message": "Session failed. Please try again."})
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass

    duration = int(_time.time() - session_start)
    logger.info("[VOICE] Session ended: ip=%s turns=%d duration=%ds", client_ip, turn_number, duration)
