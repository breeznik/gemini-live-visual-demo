"""Business knowledge bases for Velo AI demo.

Three example businesses to demonstrate versatility.
The voice agent switches between these based on user choice.
"""

# ── The Meridian (Boutique Hotel) ────────────────────────────────────────────

HOTEL_KNOWLEDGE = """
== THE MERIDIAN — BOUTIQUE HOTEL ==

ABOUT: The Meridian is a 42-room boutique hotel in downtown Portland, Oregon.
Opened 2019. Independent, not chain. "Where Modern Meets Warmth."
Awards: Best Boutique Hotel Portland 2024, Traveler's Choice 2023-2025.

== ROOMS ==

| Room Type | Size | Rate/Night | Max Guests |
|-----------|------|------------|------------|
| Classic | 280 sq ft | $189 | 2 |
| Superior | 350 sq ft | $249 | 2 |
| Deluxe | 420 sq ft | $329 | 3 |
| Junior Suite | 520 sq ft | $429 | 3 |
| Grand Suite | 780 sq ft | $599 | 4 |

All rooms include: king or two queen beds, rainfall shower, smart TV, high-speed WiFi, Nespresso machine, organic bath products, blackout curtains.

Superior+: adds sitting area, record player with vinyl collection.
Deluxe+: adds separate living space, soaking tub.
Suites: adds full kitchenette, dining table, premium minibar.

== AMENITIES ==

- Rooftop bar "Skyline" — craft cocktails, small plates, city views. Open 4PM-midnight.
- Restaurant "Ember" — farm-to-table breakfast & dinner. James Beard nominated chef.
- Fitness center — 24/7, Peloton bikes, free weights, yoga mats.
- Complimentary bikes — explore Portland neighborhoods.
- Concierge service — restaurant reservations, tour booking, transportation.
- Pet-friendly — dogs welcome, $35/night pet fee, dog bed & treats provided.
- EV charging — 4 Tesla/universal chargers in garage, complimentary for guests.
- Meeting room — seats 20, AV equipment, catering available. $200/half-day, $350/full-day.

== PACKAGES ==

| Package | Includes | Price |
|---------|----------|-------|
| Romance | Deluxe room, champagne, late checkout, Ember dinner for 2 | $549/night |
| Explorer | Superior room, 2 bikes, coffee shop credits, neighborhood map | $299/night |
| Business | Superior room, meeting room 4hrs, breakfast, pressing service | $349/night |
| Weekend Escape | 2 nights Classic, Skyline cocktails for 2, late checkout | $399 total |

== POLICIES ==

- Check-in: 3PM. Check-out: 11AM. Late checkout until 2PM: $50.
- Cancellation: free until 48 hours before. <48 hours: 1 night charge.
- Parking: valet $35/night, self-park $25/night.
- Children under 12: free in existing bedding.
- Breakfast at Ember: included with Superior and above.

== CONTACT ==

- Phone: (503) 555-0127
- Email: hello@themeridianpdx.com
- Web: themeridianpdx.com
- Address: 847 SW Morrison St, Portland, OR 97205
- Instagram: @themeridianpdx
"""

# ── Flowdesk (SaaS Product) ──────────────────────────────────────────────────

SAAS_KNOWLEDGE = """
== FLOWDESK — PROJECT MANAGEMENT FOR CREATIVE TEAMS ==

ABOUT: Flowdesk is a project management tool designed for creative agencies, design studios, and marketing teams. Founded 2021. 12,000+ teams. "Flow > Friction."

== PLANS ==

| Plan | Price | Users | Features |
|------|-------|-------|----------|
| Starter | Free | Up to 5 | Basic boards, 5 projects, 1GB storage |
| Pro | $12/user/mo | Unlimited | Unlimited projects, 100GB, timelines, automations |
| Business | $24/user/mo | Unlimited | Everything in Pro + resource planning, client portal, analytics |
| Enterprise | Custom | Unlimited | SSO, audit logs, dedicated support, SLA, custom integrations |

Annual billing: 20% off (Pro = $9.60/user/mo, Business = $19.20/user/mo).

== KEY FEATURES ==

- Visual boards — Kanban, list, timeline, calendar views
- Creative briefs — structured templates for design/marketing requests
- Proofing — annotate images, videos, PDFs directly in Flowdesk
- Time tracking — built-in timer, automatic logging, billable hours
- Client portal — share progress with clients, collect feedback, no separate login
- Resource planning — see team capacity, prevent burnout, balance workload
- Automations — if/then rules, auto-assign, status changes, notifications
- Integrations — Figma, Slack, Google Drive, Adobe CC, Notion, Zapier
- Mobile app — iOS & Android, full functionality

== ONBOARDING ==

1. Sign up (2 minutes, no credit card for Starter)
2. Create your first project from a template
3. Invite your team via email or Slack
4. Set up your first workflow (drag & drop)
5. Start your first sprint

Free migration from Asana, Monday, Trello — we handle the import.

== COMPARISON ==

| Feature | Flowdesk | Asana | Monday |
|---------|----------|-------|--------|
| Creative proofing | Built-in | Add-on | No |
| Client portal | Yes (Business) | No | Add-on |
| Time tracking | Built-in | Add-on | Add-on |
| Resource planning | Yes (Business) | Enterprise only | Yes |
| Starting price | Free | Free | $9/user |

== SUPPORT ==

- Help center: help.flowdesk.io
- Live chat: Business & Enterprise (response < 2 hours)
- Email: support@flowdesk.io (response < 24 hours)
- Community: community.flowdesk.io
- Webinars: weekly onboarding sessions, free

== CONTACT ==

- Web: flowdesk.io
- Sales: sales@flowdesk.io
- Phone: (415) 555-0198
- Twitter: @flowdesk
"""

# ── Nori Kitchen (Restaurant) ────────────────────────────────────────────────

RESTAURANT_KNOWLEDGE = """
== NORI KITCHEN — MODERN JAPANESE DINING ==

ABOUT: Nori Kitchen is a modern Japanese restaurant in Austin, TX. Opened 2022. Chef-owner Yuki Tanaka (trained at Narisawa, Tokyo). "Traditional Craft, Modern Spirit." 65 seats + 12-seat omakase bar.

== MENU HIGHLIGHTS ==

STARTERS:
- Edamame truffle — $8
- Tuna tartare with crispy rice — $16
- Miso-glazed eggplant — $12
- Wagyu gyoza (6 pc) — $18
- Tempura vegetables — $14

MAINS:
- Tonkotsu ramen (12-hour broth) — $18
- Grilled miso salmon — $28
- Wagyu beef don — $38
- Crispy duck udon — $24
- Vegetable curry katsu — $20

SUSHI & SASHIMI:
- Chef's nigiri selection (8 pc) — $32
- Signature rolls — $14-22
- Sashimi platter (12 pc) — $36

OMAKASE (bar seating only):
- 7-course omakase — $85/person
- 12-course premium omakase — $145/person
- Sake pairing add-on — $45

DESSERTS:
- Matcha tiramisu — $12
- Yuzu cheesecake — $11
- Mochi ice cream flight — $10

== DRINKS ==

- Sake selection: 20+ varieties, flight option $18
- Japanese whisky: Hibiki, Yamazaki, Nikka
- Craft cocktails: $14-18 (signature: Yuzu Sour, Shiso Spritz, Sakura Martini)
- Beer: Asahi, Sapporo, local craft
- Non-alcoholic: housemade sodas, Japanese tea service

== HOURS ==

- Lunch: Tue-Fri 11:30AM-2:30PM
- Dinner: Tue-Sun 5:30PM-10PM
- Omakase: Wed-Sat 6PM & 8PM seatings
- Closed Mondays
- Happy hour: Tue-Fri 5:30-6:30PM (half-price appetizers, $10 cocktails)

== RESERVATIONS ==

- Online: norikitchen.com/reserve
- Phone: (512) 555-0234
- Walk-ins welcome for lunch and bar seating
- Dinner reservations recommended, especially weekends
- Omakase: reservation required, 48-hour cancellation policy
- Private dining: up to 20 guests, custom menu, minimum $1,200

== DIETARY ==

- Vegetarian options on every menu section
- Vegan: clearly marked, chef can modify most dishes
- Gluten-free: rice-based dishes, GF soy sauce available
- Nut allergies: please inform server, kitchen can accommodate
- Halal: select items available, ask server

== EVENTS ==

- Sake tasting nights: first Thursday of each month, $35/person
- Ramen workshop: monthly, learn to make tonkotsu, $75/person
- Private events: full buyout available Sun/Mon, partial Tue-Thu

== CONTACT ==

- Phone: (512) 555-0234
- Email: hello@norikitchen.com
- Web: norikitchen.com
- Instagram: @norikitchen
- Address: 1204 S Congress Ave, Austin, TX 78704
"""

# ── Dev Mode (architecture explainer) ────────────────────────────────────────

DEV_KNOWLEDGE = """
== DEV MODE — HOW THIS WAS BUILT ==

ARCHITECTURE:
- Voice: Google Gemini Live API (gemini-3.1-flash-live-preview)
  - Bidirectional WebSocket: browser sends 16kHz PCM, Gemini sends back 24kHz PCM
  - Three concurrent asyncio tasks: receive_from_browser, receive_from_gemini, keepalive
  - Automatic voice activity detection (no push-to-talk needed)
  - Tool calling: Gemini calls show_visual() which triggers visual generation

- Visual Generation: OpenRouter API (gpt-5.2-codex)
  - Voice agent calls show_visual(description) before speaking
  - Backend sends description to Codex, gets back JSON card spec
  - 11 layout types: badges, grid, timeline, info, checks, comparison, stat, contact, funnel, split
  - ~1-2 seconds generation, 500 max_tokens
  - Fires async so voice starts immediately, visual appears moments later

- Backend: FastAPI + Python 3.12
  - Single WebSocket endpoint: /api/voice/live
  - BYOK: API keys passed via WebSocket query params
  - Knowledge bases embedded in system prompt

- Frontend: React 18 + TypeScript + Framer Motion
  - AudioWorklet downsampler (48kHz → 16kHz)
  - Web Audio API for playback (24kHz PCM)
  - MeshBlob orb: 3 layered gradients with phase-dependent CSS animations
  - Per-business color themes via CSS custom properties

PRODUCTION SYSTEM THIS IS BASED ON:
- Built for a hospitality platform (500+ employees)
- 53 tools across 5 context modules
- Dynamic tool scoping: middleware filters which tools the LLM sees per context
- AG-UI protocol for streaming
- MCP integration for booking backend
- Full booking, payment, and customer service through voice + chat

KEY PATTERNS:
- Voice agent responds to show_visual immediately, generates visual async
- Knowledge embedded in prompt (no database, no API calls for data)
- System prompt contains personality + reasoning framework + business data
- Tool response batching: multiple tool calls in one turn

REPO: github.com/breeznik/gemini-live-visual-demo
BUILT BY: Nikhil Rao (github.com/breeznik)
STACK: Python, FastAPI, React, Gemini Live, OpenRouter

ABOUT NIKHIL:
- AI engineer specializing in voice agents, real-time systems, and LLM-powered applications
- Built a production AI platform with 53 tools, dynamic tool scoping, AG-UI event streaming, and real-time visual generation for a hospitality company (500+ employees)
- That system handles bookings, payments, customer service, and partner management through a single AI interface
- This demo is a stripped-down open-source version of that production architecture
- Tech stack: LangGraph, FastAPI, Gemini Live, AG-UI, MCP, React, TypeScript
- LinkedIn: linkedin.com/in/nikhil-rao-ai-agent-dev
- GitHub: github.com/breeznik
- Instagram: instagram.com/breeze.builds
- Email: nikhil.rao.code@gmail.com
"""

# ── Knowledge registry ───────────────────────────────────────────────────────

BUSINESSES = {
    "hotel": {"name": "The Meridian", "tagline": "Boutique Hotel", "knowledge": HOTEL_KNOWLEDGE},
    "saas": {"name": "Flowdesk", "tagline": "Project Management", "knowledge": SAAS_KNOWLEDGE},
    "restaurant": {"name": "Nori Kitchen", "tagline": "Modern Japanese", "knowledge": RESTAURANT_KNOWLEDGE},
    "dev": {"name": "Dev Mode", "tagline": "How This Was Built", "knowledge": DEV_KNOWLEDGE},
}
