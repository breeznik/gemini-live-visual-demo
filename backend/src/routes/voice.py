"""WebSocket voice endpoint -- bridges browser audio to Gemini Live.

Exact pattern from OBI production voice_gemini.py.
BYOK: API keys from WebSocket query params.
"""

from __future__ import annotations

import asyncio
import json
import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from google import genai
from google.genai import types

from src.voice.session import build_session_config, GEMINI_MODEL
from src.voice.visual_agent import generate_visual_json

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/voice", tags=["voice"])


@router.websocket("/live")
async def voice_live(websocket: WebSocket):
    """WebSocket endpoint for Gemini Live voice sessions."""
    await websocket.accept()

    gemini_key = websocket.query_params.get("gemini_key", "")
    openrouter_key = websocket.query_params.get("openrouter_key", "")
    voice = websocket.query_params.get("voice", "Kore")

    if not gemini_key:
        await websocket.send_json({"type": "error", "message": "Gemini API key is required."})
        await websocket.close()
        return

    logger.info("[VOICE] New session: voice=%s has_openrouter=%s", voice, bool(openrouter_key))

    config = build_session_config(voice=voice)
    turn_number = 0
    background_tasks: set = set()

    try:
        client = genai.Client(api_key=gemini_key)

        async with client.aio.live.connect(model=GEMINI_MODEL, config=config) as session:
            await websocket.send_json({"type": "session_started", "model": GEMINI_MODEL, "voice": voice})

            # Trigger greeting with silence burst (longer = more reliable)
            try:
                silence = b"\x00\x00" * 3200  # 200ms of silence at 16kHz
                await session.send_realtime_input(activity_start=types.ActivityStart())
                await session.send_realtime_input(audio=types.Blob(data=silence, mime_type="audio/pcm;rate=16000"))
                await session.send_realtime_input(activity_end=types.ActivityEnd())
                logger.info("[VOICE] Greeting trigger sent")
            except Exception as e:
                logger.warning("[VOICE] Greeting trigger failed: %s", e)

            active = True

            async def receive_from_browser():
                nonlocal active
                try:
                    while active:
                        message = await websocket.receive()
                        if message.get("type") == "websocket.disconnect":
                            active = False
                            break
                        if "bytes" in message and message["bytes"]:
                            await session.send_realtime_input(
                                audio=types.Blob(data=message["bytes"], mime_type="audio/pcm;rate=16000")
                            )
                        elif "text" in message and message["text"]:
                            try:
                                data = json.loads(message["text"])
                                if data.get("type") == "end_call":
                                    active = False
                                    break
                            except json.JSONDecodeError:
                                pass
                except WebSocketDisconnect:
                    active = False
                except Exception as exc:
                    logger.error("[VOICE] Browser receive error: %s", exc)
                    active = False

            async def receive_from_gemini():
                nonlocal active, turn_number
                pending_end_call = False
                try:
                    while active:
                        turn_number += 1
                        async for response in session.receive():
                            if not active:
                                break

                            # Turn complete
                            if response.server_content and response.server_content.turn_complete:
                                await websocket.send_json({"type": "turn_complete"})
                                if pending_end_call:
                                    active = False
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

                                        # Respond immediately so Gemini speaks
                                        function_responses.append(types.FunctionResponse(
                                            name=fc.name, id=fc.id, response={"ok": True},
                                        ))

                                        # Generate visual async
                                        async def _gen(d, ws, key):
                                            try:
                                                visual = await generate_visual_json(d, key)
                                                if visual:
                                                    await ws.send_json({"type": "dynamic_visual", "data": visual})
                                                    logger.info("[VOICE] Visual sent: %s", visual.get("layout"))
                                            except Exception as e:
                                                logger.warning("[VOICE] Visual gen failed: %s", e)

                                        task = asyncio.ensure_future(_gen(desc, websocket, openrouter_key))
                                        background_tasks.add(task)
                                        task.add_done_callback(background_tasks.discard)
                                        continue

                                    if fc.name == "send_message":
                                        args = dict(fc.args) if fc.args else {}
                                        msg = args.get("message", "")
                                        ctx = args.get("context", "general")
                                        logger.info("[VOICE] Message for Nikhil: [%s] %s", ctx, msg)

                                        # Send to frontend as a special event -- renders a card with mailto link
                                        await websocket.send_json({
                                            "type": "contact_message",
                                            "message": msg,
                                            "context": ctx,
                                        })

                                        function_responses.append(types.FunctionResponse(
                                            name=fc.name, id=fc.id,
                                            response={"ok": True, "note": "Message card shown to user with send option."},
                                        ))
                                        continue

                                    # Unknown tool
                                    function_responses.append(types.FunctionResponse(
                                        name=fc.name, id=fc.id, response={"error": f"Unknown tool: {fc.name}"},
                                    ))

                                await session.send_tool_response(function_responses=function_responses)

                                if should_end:
                                    pending_end_call = True
                                    await websocket.send_json({"type": "end_call"})

                except WebSocketDisconnect:
                    active = False
                except Exception as exc:
                    logger.error("[VOICE] Gemini error: %s", exc)
                    if active:
                        try:
                            await websocket.send_json({"type": "error", "message": str(exc)[:200]})
                        except Exception:
                            pass
                    active = False

            async def keepalive():
                try:
                    while active:
                        await asyncio.sleep(15)
                        if active:
                            try:
                                await websocket.send_json({"type": "ping"})
                            except Exception:
                                break
                except Exception:
                    pass

            await asyncio.gather(
                receive_from_browser(),
                receive_from_gemini(),
                keepalive(),
                return_exceptions=True,
            )

    except Exception as exc:
        logger.error("[VOICE] Session error: %s", exc, exc_info=True)
        try:
            await websocket.send_json({"type": "error", "message": f"Session failed: {str(exc)[:200]}"})
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass

    logger.info("[VOICE] Session ended: turns=%d", turn_number)
