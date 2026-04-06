# Velo — AI Voice Consultant Demo

> **Full architecture reference:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) -- WebSocket protocol, audio pipeline, visual generation, all component internals.

## What This Is

A voice AI demo that showcases real-time voice conversation with live visual card generation. Built on Google's Gemini Live for voice and OpenRouter for visual generation.

## Architecture

```
Browser Mic (48kHz) → downsample 16kHz PCM → WebSocket → FastAPI → Gemini Live API
                                                              |
                                         Gemini calls show_visual(description)
                                                              |
                                         OpenRouter (Codex) → Visual Card JSON
                                                              |
                                         WebSocket → Frontend renders animated card
```

## Project Structure

```
gemini-live-visual-demo/
├── backend/
│   ├── pyproject.toml              # Python deps (uv)
│   └── src/
│       ├── app.py                  # FastAPI entry, CORS, health
│       ├── routes/
│       │   └── voice.py            # WebSocket: browser ↔ Gemini Live bridge
│       └── voice/
│           ├── session.py          # Gemini config, system prompt, tool declarations
│           ├── visual_agent.py     # Card JSON generator (11 layouts)
│           └── knowledge.py        # Business knowledge bases (hotel, SaaS, restaurant, dev)
│
├── frontend/
│   ├── package.json
│   ├── vite.config.ts              # Proxy /api to backend
│   └── src/
│       ├── App.tsx                 # Root: KeySetup or VoiceApp
│       ├── types.ts                # CallPhase, VoiceMessage, VisualCard
│       ├── hooks/
│       │   ├── useVoiceSession.ts  # WebSocket + AudioWorklet + playback
│       │   └── useScreenRecorder.ts # Client-side screen recording
│       └── components/
│           ├── CallScreen.tsx      # Main UI: orb, visuals, transcript, controls
│           ├── MeshBlob.tsx        # Animated gradient orb (6 phases)
│           ├── VisualRenderer.tsx  # 11 card layout types with animations
│           ├── VisualHistory.tsx   # Navigation dots (unused, kept for reference)
│           ├── KeySetup.tsx        # BYOK key entry
│           └── SettingsPanel.tsx   # Slide-out: keys, stats, socials
```

## Key Files to Read

1. **`backend/src/routes/voice.py`** — The WebSocket bridge. 3 concurrent asyncio tasks. Tool call dispatch. This is the core.
2. **`backend/src/voice/session.py`** — System prompt with personality switching. Tool declarations.
3. **`backend/src/voice/visual_agent.py`** — Visual card generation. 11 layouts. Embedded business data.
4. **`frontend/src/hooks/useVoiceSession.ts`** — AudioWorklet downsampler, PCM playback, WebSocket event handling.
5. **`frontend/src/components/MeshBlob.tsx`** — The orb. 3 gradient layers, 6 phase animations.

## Development

```bash
# Backend
cd backend
uv sync
uv run uvicorn src.app:app --reload --port 8000

# Frontend
cd frontend
npm install
npm run dev
```

## Key Patterns

- **BYOK**: API keys from WebSocket query params, never stored server-side
- **Async visual gen**: Gemini gets immediate tool response, visual generates in background
- **Silence trigger**: 200ms silence burst triggers Gemini's greeting
- **Per-business themes**: CSS custom properties swap via data-theme attribute
- **Screen recording**: Client-side MediaRecorder, zero backend
