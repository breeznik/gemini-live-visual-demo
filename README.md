# Velo — AI Voice Consultant Demo

A voice AI demo showcasing real-time conversation with live visual generation. Talk to an AI business consultant that generates visual cards while speaking.

**Built on Google's Gemini Live + OpenRouter.**

https://github.com/breeznik/gemini-live-visual-demo

---

## Demo Modes

| Mode | Business | What It Does |
|------|----------|-------------|
| 🏨 Hotel | The Meridian | Boutique hotel concierge — rooms, packages, amenities |
| 💻 SaaS | Flowdesk | Project management sales — plans, features, comparisons |
| 🍣 Restaurant | Nori Kitchen | Japanese restaurant host — menu, reservations, events |
| 🛠 Dev | Under the Hood | Explains the architecture and how to build your own |

## Quick Start

```bash
# Backend
cd backend && uv sync && uv run uvicorn src.app:app --reload --port 8000

# Frontend (separate terminal)
cd frontend && npm install && npm run dev
```

Open `http://localhost:5173`, enter your API keys, tap the orb.

**Keys needed:**
- [Gemini API key](https://aistudio.google.com/apikey) (required — voice)
- [OpenRouter API key](https://openrouter.ai/keys) (required — visual cards)

> **Deep dive:** See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full technical reference -- WebSocket protocol, audio pipeline, visual generation, component internals, and production system comparison.

## Architecture

```
Browser Mic (48kHz float32)
  → AudioWorklet downsample to 16kHz int16 PCM
  → WebSocket
  → FastAPI backend
  → Gemini Live API (bidirectional audio stream)
      ↓
  Gemini calls show_visual(description)
      ↓
  Backend → OpenRouter (gpt-5.2-codex, 500 max_tokens, ~1-2s)
      ↓
  Returns JSON: {layout: "badges", title: "Pricing", items: [...]}
      ↓
  WebSocket → Frontend
      ↓
  VisualRenderer picks layout → Framer Motion animates card in
```

### Key Pattern: Async Visual Generation

```python
# Gemini calls show_visual → we respond immediately so it starts speaking
function_responses.append(FunctionResponse(name="show_visual", response={"ok": True}))

# Visual generates in background while Gemini talks
asyncio.ensure_future(_gen_visual(description, websocket, openrouter_key))

# ~1-2 seconds later, card appears on screen via WebSocket
await websocket.send_json({"type": "dynamic_visual", "data": card_json})
```

### Key Pattern: 3-Task WebSocket Bridge

```python
await asyncio.gather(
    receive_from_browser(),   # Forward mic audio to Gemini
    receive_from_gemini(),    # Forward audio/events to browser
    keepalive(),              # Ping every 15 seconds
)
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Voice | Gemini Live API (`gemini-3.1-flash-live-preview`) |
| Visual Generation | OpenRouter (`gpt-5.2-codex`) |
| Backend | FastAPI, Python 3.12, uv |
| Frontend | React 18, TypeScript, Framer Motion |
| Audio | AudioWorklet (48→16kHz), Web Audio API (24kHz playback) |
| Recording | Client-side MediaRecorder → MP4/WebM |

## Visual Card Layouts

11 layout types, picked by the LLM based on content:

| Layout | Best For | Animation |
|--------|----------|-----------|
| `badges` | Pricing tiers | Spring pop |
| `grid` | Feature overview | Stagger fade |
| `timeline` | Step-by-step process | Progressive draw |
| `info` | Key-value data | Slide in |
| `checks` | Included features | Checkmark pop |
| `comparison` | Side-by-side | Slide from sides |
| `stat` | Big numbers | Scale up |
| `contact` | Action items | Stagger fade |
| `funnel` | Conversion steps | Width animate |
| `split` | Two-panel contrast | Slide from sides |

## Features

- **BYOK** — bring your own API keys, stored in browser localStorage
- **4 demo modes** — hotel, SaaS, restaurant, dev (architecture explainer)
- **Per-business themes** — background and accent colors change per mode
- **Dark mode** — toggle with persistence
- **Screen recording** — client-side, downloads MP4, zero backend
- **Share button** — copies URL to clipboard
- **Settings panel** — slide-out with key management, live stats, tech stack
- **MeshBlob orb** — 3-layer gradient animation, 6 phase states
- **Streaming transcript** — live text with blinking cursor

## Stats

| Metric | Value |
|--------|-------|
| Voice latency | ~300ms (Gemini Live WebSocket) |
| Visual generation | ~1-2s (500 max_tokens) |
| Card layouts | 11 types + aliases |
| Audio format | 16kHz int16 PCM in, 24kHz int16 PCM out |
| Knowledge bases | 3 businesses + dev mode |
| Frontend deps | react, framer-motion (2 runtime deps) |
| Backend deps | fastapi, uvicorn, google-genai, httpx, websockets |

## Making Your Own

To create a voice demo for your own business:

1. **Add your knowledge** in `backend/src/voice/knowledge.py`
2. **Update the system prompt** in `backend/src/voice/session.py`
3. **Customize the visual prompt** in `backend/src/voice/visual_agent.py`
4. **Change the theme** via CSS custom properties in `frontend/src/index.css`

The architecture is plug-and-play: swap the knowledge base and personality, everything else adapts.

## Background

This is a stripped-down, open-source version of a production AI platform -- a voice agent system with 53 tools, dynamic tool scoping, AG-UI event streaming, and real-time visual generation, serving 500+ employees in a hospitality operation.

The production system handles bookings, payments, customer service, and partner management through a single AI interface. This demo preserves the core voice + visual architecture without the proprietary business logic.

## Built By

**Nikhil Rao** — AI engineer specializing in voice agents, real-time systems, and LLM-powered applications. Building production AI products with LangGraph, FastAPI, Gemini Live, AG-UI, and MCP.

- [GitHub](https://github.com/breeznik)
- [LinkedIn](https://www.linkedin.com/in/nikhil-rao-ai-agent-dev/)
- [Instagram](https://www.instagram.com/breeze.builds/)
- [X](https://twitter.com/breezenik)

## License

MIT
