# Architecture

Full technical reference for the Velo voice AI demo. Read this before modifying any core system.

## System Overview

```
Browser Mic (48kHz float32)
  -> AudioWorklet downsample to 16kHz int16 PCM
  -> WebSocket
  -> FastAPI backend
  -> Gemini Live API (bidirectional audio stream)
       |
  Gemini calls show_visual(description)
       |
  Backend -> Gemini 3.1 Flash (JSON generation, ~1-2s)
       |
  Returns JSON: {layout, title, items, ...}
       |
  WebSocket -> Frontend renders animated card with Framer Motion
```

Two LLM calls total:
1. **Gemini Live** -- voice conversation + function calling (streaming, bidirectional)
2. **Gemini via Gemini Flash** -- visual card JSON generation (single-shot, ~1-2s)

## Backend

### Entry Point (`src/app.py`)

FastAPI app with CORS middleware, health endpoint at `/health`, and voice router mounted.

### WebSocket Bridge (`src/routes/voice.py`)

The core of the system. Single endpoint: `GET /api/voice/live`

**Connection flow:**
1. Browser connects with query params: `gemini_key`, `gemini_key`, `voice`
2. Backend creates Gemini Live session with config from `session.py`
3. Sends 200ms silence burst to trigger Gemini's greeting
4. Launches 3 concurrent asyncio tasks via `asyncio.gather()`

**Three-task pattern:**
```
receive_from_browser()  -- forwards mic PCM bytes to Gemini session
receive_from_gemini()   -- forwards audio/events/tool calls to browser
keepalive()             -- pings browser every 15s to prevent timeout
```

**Tool call dispatch (inside `receive_from_gemini`):**

| Tool | Behavior |
|------|----------|
| `show_visual` | Responds immediately to Gemini (so voice continues), fires `asyncio.ensure_future()` to generate visual in background, sends `dynamic_visual` event when ready |
| `send_message` | Logs message, sends `contact_message` event to browser with message + context |
| `end_call` | Sets `pending_end_call=True`, sends `end_call` event, waits for turn_complete then exits |

**WebSocket events sent to browser:**

| Event | Payload | Purpose |
|-------|---------|---------|
| `session_started` | `{model, voice}` | Confirms connection |
| `input_transcript` | `{text}` | What the user said |
| `output_transcript` | `{text}` | Streaming agent speech text |
| `turn_complete` | `{}` | Agent finished speaking |
| `interrupted` | `{}` | User interrupted agent |
| `dynamic_visual` | `{data: VisualCard}` | Generated visual card JSON |
| `contact_message` | `{message, context}` | User wants to contact developer |
| `end_call` | `{}` | Agent ending the call |
| `error` | `{message}` | Error occurred |
| `ping` | `{}` | Keepalive |

### Session Config (`src/voice/session.py`)

Builds `LiveConnectConfig` for Gemini:
- **Model:** `gemini-3.1-flash-live-preview`
- **Modality:** Audio only (responvelo_modalities = AUDIO)
- **Voice activity detection:** Enabled, high sensitivity, 300ms silence threshold
- **Transcription:** Both input and output audio transcription enabled
- **Tools:** `show_visual`, `send_message`, `end_call`

**System prompt structure:**
1. Velo intro personality (demo host)
2. UI awareness section (describes what the user sees on screen)
3. 4 business mode personalities (hotel, SaaS, restaurant, dev)
4. Visual card rules (MUST call show_visual before substantive answers)
5. Conversation rules
6. All 4 knowledge bases embedded inline

### Visual Agent (`src/voice/visual_agent.py`)

Generates card JSON from natural language descriptions.

- **Model:** `openai/gemini-3.1-flash-lite-preview` via Gemini Flash
- **Max tokens:** 500
- **Temperature:** 0.3
- **Timeout:** 5 seconds
- **Response format:** `json_object`

**Prompt contains:**
- All 10 layout schemas with field descriptions
- All 4 business knowledge bases (so it can use real data)
- Rules: JSON only, max 8 items, use emoji icons

**Gemini response handling:**
- Gemini sometimes returns `content` as a list of blocks (reasoning + text) instead of a string
- The agent extracts the `text` block from the list
- Strips markdown code fences if present
- Validates: must have `layout` and `items` fields
- Validates: layout must be one of 10 known types

### Knowledge Bases (`src/voice/knowledge.py`)

Four knowledge bases with structured business data:

| Business | Key | Data |
|----------|-----|------|
| The Meridian | `HOTEL_KNOWLEDGE` | Rooms (5 types), amenities, packages (4), policies, contact |
| Flowdesk | `SAAS_KNOWLEDGE` | Plans (4 tiers), features, onboarding, comparison table, support |
| Nori Kitchen | `RESTAURANT_KNOWLEDGE` | Menu (starters/mains/sushi/omakase/desserts), drinks, hours, reservations, dietary, events |
| Dev Mode | `DEV_KNOWLEDGE` | Architecture, production system background, key patterns, developer info |

All knowledge is embedded directly in the system prompt -- no database, no API calls for data.

## Frontend

### App Root (`App.tsx`)

Checks `keysReady` from Zustand store. Renders `KeySetup` if no keys, otherwise creates voice session and renders `CallScreen`.

### State Management (`store.ts`)

Zustand store with 3 slices:

**Keys slice:**
- `geminiKey`, `openrouterKey`, `keysReady`
- Persisted to `localStorage` with `velo_` prefix
- `setKeys()` / `clearKeys()`

**UI slice:**
- `dark` -- persisted to localStorage, sets `data-mode="dark"` on `<html>`
- `settingsOpen` -- slide-out panel state
- `businessTheme` -- `"hotel" | "saas" | "restaurant" | null`, sets `data-theme` on `<html>`

**Stats slice:**
- `visualCount`, `turnCount` -- tracked per session, shown in settings panel
- Reset on new call connection

### Voice Session Hook (`hooks/useVoiceSession.ts`)

TypeScript port of OBI's `useGeminiVoiceSession.js`. Core audio pipeline:

**Mic input:**
1. `getUserMedia` at 48kHz mono with echo cancellation + noise suppression
2. AudioWorklet (`DownsampleProcessor`) downsamples 48kHz -> 16kHz (ratio 3)
3. Converts float32 -> int16 PCM in 1600-sample buffers
4. Sends raw PCM bytes over WebSocket

**Audio playback:**
1. Receives 24kHz int16 PCM from WebSocket (binary messages)
2. Converts int16 -> float32
3. Creates AudioBuffer at 24kHz, connects to GainNode -> destination
4. Queue-based scheduling: tracks `endTime` to chain buffers seamlessly
5. 500ms timeout after last chunk -> transitions to "listening" phase

**Audio level monitoring:**
- AnalyserNode with 256 fftSize
- `requestAnimationFrame` loop reads time-domain data
- Computes RMS, scales by 3x, clamps to [0,1]
- Used by MeshBlob for mic-reactive scaling

**State returned:**
```typescript
{
  callPhase: CallPhase,       // "idle"|"connecting"|"listening"|"thinking"|"speaking"|"error"
  audioLevel: number,         // 0-1, mic input level
  voiceMessages: VoiceMessage[], // last 20 messages
  streamingText: string,      // current agent speech (cleared on turn_complete)
  activeVisual: VisualCard | null,
  contactMessage: ContactMessage | null,
  lastError: string,
  startCall: () => Promise<void>,
  endCall: () => void,
  dismissContact: () => void,
}
```

**Phase transitions:**
```
idle -> connecting (startCall)
connecting -> listening (ws.onopen)
listening -> thinking (input_transcript received)
thinking -> speaking (audio data received)
speaking -> listening (turn_complete + audio drain)
any -> idle (endCall or ws.onclose)
any -> error (ws.onerror or exception)
```

### CallScreen (`components/CallScreen.tsx`)

Single-component state machine. No page swaps -- elements animate in/out based on call phase.

**Layout (top to bottom):**
1. Ambient glow (radial gradient, follows orb position)
2. Top-right buttons: Record, Dark mode, Share
3. Orb (MeshBlob) -- paddingTop animates between idle/active/visual positions
4. Brand text + "Start Conversation" button (fades out when active)
5. Visual card area (VisualRenderer, flex-grows to fill space)
6. Bottom dock: transcript bar + end call button
7. Bottom bar (idle): settings gear + "Built by Nikhil Rao" + social links
8. Settings gear (active): small, bottom-left, always accessible
9. Contact message card (AnimatePresence overlay)
10. Error retry button

**Theme detection:**
Scans visual titles + message text for keywords ("meridian" -> hotel, "flowdesk" -> saas, "nori" -> restaurant). Sets `businessTheme` in store, which applies CSS custom properties via `data-theme`.

### MeshBlob (`components/MeshBlob.tsx`)

Animated gradient orb. The visual centerpiece.

**Structure:**
- Dark core (`#1a1a2e`) container with `overflow: hidden`
- 3 gradient layers with `mix-blend-mode: screen` (colors glow FROM darkness)
- Inner glow highlight
- Box shadow with phase-colored glow

**Per-phase config:**
- 6 color palettes (3 colors each: light, mid, dark)
- 6 animation speeds (faster = more active)
- CSS keyframes: `orb-a-{phase}`, `orb-b-{phase}`, `orb-c-{phase}`
- Two sizes: `normal` (120px) and `small` (48px, when visual is showing)

### VisualRenderer (`components/VisualRenderer.tsx`)

Renders visual cards with per-layout animations.

**10 layouts + aliases:**

| Layout | Aliases | Animation | Use Case |
|--------|---------|-----------|----------|
| `badges` | pricing, prices, tiers | Spring pop | Pricing tiers |
| `grid` | features, overview, icons | Stagger fade-up | Feature lists |
| `timeline` | steps, process, flow | Progressive slide-in + numbered dots | Processes |
| `info` | details, specs, hours, facts | Slide-in rows | Key-value data |
| `checks` | checklist, included, benefits | Checkmark pop + slide-in | Feature lists |
| `comparison` | compare, versus, vs | Slide from sides | Plan comparison |
| `stat` | stats, numbers, metrics, bar, chart | Scale up (spring) | Big numbers |
| `contact` | links, actions | Stagger fade-up | Contact info |
| `funnel` | conversion, pipeline | Width animate | Step funnels |
| `split` | pros_cons, before_after | Slide from left/right | Two-panel contrast |

**Card transition:** Carousel-style slide with blur + scale (AnimatePresence).

**Container:** `max-width: min(1200px, 92vw)`, inner content centered at 560px.

### Screen Recorder (`hooks/useScreenRecorder.ts`)

Client-side screen recording using `getDisplayMedia` + `MediaRecorder`.

- Prefers `video/mp4`, falls back to `video/webm`
- Mixes display audio + mic audio via `AudioContext`
- Downloads file on stop
- Tracks duration via 1s interval

### KeySetup (`components/KeySetup.tsx`)

BYOK entry screen. Small orb, two input fields (Gemini required, Gemini Flash optional), focus glow effects.

### SettingsPanel (`components/SettingsPanel.tsx`)

Slide-out panel from left (spring animation). Contains:
- API key management with eye toggle (show/hide)
- Live session stats (connection status, turns, visuals generated)
- "Under the Hood" section (models, audio format, stack details)
- Social links footer

## Styling System

### CSS Custom Properties (`index.css`)

All colors, fonts, shadows defined as CSS variables on `:root`.

**Fonts:**
- Display: `Cormorant Garamond` (serif)
- Body: `Plus Jakarta Sans` (sans-serif)
- Mono: `JetBrains Mono`

**Theme switching:**
- `data-mode="dark"` on `<html>` -- overrides all color variables
- `data-theme="hotel|saas|restaurant"` -- overrides accent colors and bg
- Dark + theme combinations are handled (e.g., `[data-mode="dark"][data-theme="hotel"]`)

**Business theme colors:**

| Theme | Light Accent | Dark Accent | Light BG |
|-------|-------------|-------------|----------|
| Default | `#6366f1` (indigo) | `#6366f1` | `#f8f7f4` |
| Hotel | `#b45309` (amber) | `#d97706` | `#faf8f5` |
| SaaS | `#2563eb` (blue) | `#3b82f6` | `#f8fafc` |
| Restaurant | `#dc2626` (red) | `#ef4444` | `#fdf8f6` |

### Orb Animations

6 animation sets in CSS keyframes (idle, listen, think, speak, error + breathe/blink utilities). Each set has 3 keyframes (a, b, c) for the 3 gradient layers, creating complex organic motion.

## BYOK Flow

1. App loads -> checks `localStorage` for `velo_gemini` key
2. No key -> `KeySetup` modal
3. Keys stored in `localStorage` (prefixed `velo_`)
4. On WebSocket connect: keys sent as query params (`?gemini_key=...&gemini_key=...&voice=...`)
5. Backend uses keys for that session only, never stores them
6. No Gemini Flash key -> visuals silently skipped, voice works fine

## Scaling This Architecture

This demo uses 3 tools and embedded knowledge. To scale toward a production system:

- **More tools**: Add function declarations to `session.py`, dispatch in `voice.py`
- **Dynamic tool scoping**: Add middleware that filters which tools the LLM sees per context
- **External data**: Replace embedded knowledge with database/API calls
- **Event protocol**: Swap raw WebSocket events for a structured protocol like AG-UI
- **Booking/actions**: Add MCP integration for backend systems
