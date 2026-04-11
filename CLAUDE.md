# Velo — AI Voice Consultant Demo

> **Full architecture reference:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) -- WebSocket protocol, audio pipeline, visual generation, all component internals.
> **Live demo:** [velo.corepackai.com](https://velo.corepackai.com)

## What This Is

A voice AI demo that showcases real-time voice conversation with visual generation. Built entirely on Google's Gemini -- one API key powers both voice and visuals.

## Models

| Purpose | Model |
|---------|-------|
| Voice | `gemini-3.1-flash-live-preview` (bidirectional audio) |
| Visuals | `gemini-3.1-flash-lite-preview` (JSON card generation) |

## Architecture

```
Browser Mic (48kHz) → downsample 16kHz PCM → WebSocket → FastAPI → Gemini Live API
                                                              |
                                         Gemini calls show_visual(description)
                                                              |
                                         Gemini 3.1 Flash → Visual Card JSON
                                                              |
                                         WebSocket → Frontend renders animated card
```

## Project Structure

```
gemini-live-visual-demo/
├── backend/
│   ├── pyproject.toml              # Python deps (uv)
│   └── src/
│       ├── app.py                  # FastAPI entry, CORS, health, static files
│       ├── routes/
│       │   └── voice.py            # WebSocket: browser ↔ Gemini Live bridge
│       └── voice/
│           ├── session.py          # Gemini config, system prompt, tool declarations
│           ├── visual_agent.py     # Card JSON generator (11 layouts, Gemini-powered)
│           └── knowledge.py        # Business knowledge bases (hotel, SaaS, restaurant, dev)
│
├── frontend/
│   ├── package.json
│   ├── vite.config.ts              # Proxy /api to backend
│   └── src/
│       ├── App.tsx                 # Root component
│       ├── types.ts                # CallPhase, VoiceMessage, VisualCard
│       ├── hooks/
│       │   ├── useVoiceSession.ts  # WebSocket + AudioWorklet + playback
│       │   └── useScreenRecorder.ts # Client-side screen recording
│       └── components/
│           ├── CallScreen.tsx      # Main UI: orb, visuals, transcript, controls
│           ├── MeshBlob.tsx        # Animated gradient orb (6 phases)
│           ├── VisualRenderer.tsx  # 11 card layout types with animations
│           ├── SettingsPanel.tsx   # Slide-out: keys, stats, socials
│           └── ErrorBoundary.tsx   # React error boundary
```

## Key Files to Read

1. **`backend/src/routes/voice.py`** — The WebSocket bridge. 3 concurrent asyncio tasks. Tool call dispatch. Rate limiting. Auth via first WS message.
2. **`backend/src/voice/session.py`** — System prompt with personality switching. Tool declarations.
3. **`backend/src/voice/visual_agent.py`** — Visual card generation via Gemini. 11 layouts.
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

- **Single API key**: One Gemini key powers voice + visual generation
- **BYOK**: Keys sent via first WebSocket message (not URL params), never stored server-side
- **Async visual gen**: Gemini gets immediate tool response, visual generates in background
- **Silence trigger**: 200ms silence burst triggers Gemini's greeting
- **Rate limiting**: Per-IP + per-key hash, 10 sessions/minute
- **Per-business themes**: CSS custom properties swap via data-theme attribute
- **Screen recording**: Client-side MediaRecorder, zero backend
