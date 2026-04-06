"""Visual Agent -- generates card JSON from natural language descriptions.

Exact pattern from OBI production. Fast (~1-2s).
The LLM picks a layout and fills data. Predefined layouts, not freeform.
"""

from __future__ import annotations

import json
import logging

import httpx

from src.voice.knowledge import HOTEL_KNOWLEDGE, SAAS_KNOWLEDGE, RESTAURANT_KNOWLEDGE, DEV_KNOWLEDGE

logger = logging.getLogger(__name__)

OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
VISUAL_MODEL = "openai/gpt-5.2-codex"

VISUAL_AGENT_PROMPT = f"""You are a visual card generator for a voice AI presenter. You receive a description and generate a JSON visual card that will animate on screen while the presenter talks.

RESPOND WITH ONLY VALID JSON. No markdown, no explanation, no code fences.

== AVAILABLE LAYOUTS (pick the best one for the description) ==

"badges" — price circles in a row. For: pricing, tiers, comparisons with numbers.
  Items: {{label, value, detail?, color?, highlight?}}
  Extras: footer?

"grid" — 2-column icon cards. For: feature lists, overviews, options.
  Items: {{icon, label, value?}}

"timeline" — numbered vertical steps. For: processes, how-to, sequences.
  Items: {{icon?, label}}

"info" — key-value rows. For: details, specs, facts, hours.
  Items: {{label, value}}
  Extras: badge?

"contact" — action cards with icons. For: contact info, CTAs.
  Items: {{icon, label, value}}

"checks" — checkmark list with header badges. For: included features, value props.
  Items: {{label}}
  Extras: badges? [{{label, value, color}}]

"comparison" — side-by-side columns. For: comparing options, plans, locations.
  Items: [{{label, value?, icon?, color?, highlight?, details: [{{label}}]}}]

"funnel" — narrowing step process. For: getting started, conversion paths.
  Items: {{label, value?, detail?, color?}}

"stat" — big numbers with context. For: impact stats, percentages, achievements.
  Items: {{value, label, detail?, color?}}

"split" — two-panel contrast. For: before/after, with/without, pros/cons.
  Items: [{{label, icon?, details: [string]}}] (exactly 2 items)

== JSON SCHEMA ==

{{
  "layout": "badges|grid|timeline|info|contact|checks|comparison|funnel|stat|split",
  "title": "Card title",
  "subtitle": "Optional subtitle",
  "items": [...],
  "footer": "Optional footer text",
  "badge": "Optional award/highlight text",
  "badges": [{{"label": "...", "value": "...", "color": "#hex"}}]
}}

== BUSINESS DATA (use the relevant business based on the description) ==

{HOTEL_KNOWLEDGE}

{SAAS_KNOWLEDGE}

{RESTAURANT_KNOWLEDGE}

{DEV_KNOWLEDGE}

== RULES ==
- Generate ONLY the JSON. No other text.
- Pick the layout that best matches the description.
- Use real data from the relevant business above.
- Keep items concise — labels should be scannable, not sentences.
- Use emoji icons where appropriate (grid and timeline layouts).
- Highlight the best value or recommended option.
- Max 8 items per card.
"""


async def generate_visual_json(description: str, openrouter_key: str) -> dict | None:
    """Generate a visual card JSON. Fast (~1-2s). OBI production pattern."""
    if not openrouter_key:
        logger.warning("[VISUAL] No API key")
        return None

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.post(
                f"{OPENROUTER_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {openrouter_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": VISUAL_MODEL,
                    "messages": [
                        {"role": "system", "content": VISUAL_AGENT_PROMPT},
                        {"role": "user", "content": description},
                    ],
                    "max_tokens": 500,
                    "temperature": 0.3,
                    "response_format": {"type": "json_object"},
                },
            )

            if response.status_code != 200:
                logger.error("[VISUAL] API error %d: %s", response.status_code, response.text[:200])
                return None

            data = response.json()
            content = data.get("choices", [{}])[0].get("message", {}).get("content", "")

            # Handle Codex reasoning blocks
            if isinstance(content, list):
                for block in content:
                    if isinstance(block, dict) and block.get("type") == "text":
                        content = block.get("text", "")
                        break
                else:
                    return None

            if not content:
                return None

            content = content.strip()
            if content.startswith("```"):
                content = content.split("\n", 1)[-1].rsplit("```", 1)[0].strip()

            parsed = json.loads(content)

            if "layout" not in parsed or "items" not in parsed:
                logger.warning("[VISUAL] Invalid schema")
                return None

            valid_layouts = {"badges", "grid", "timeline", "info", "contact", "checks", "comparison", "funnel", "stat", "split"}
            if parsed["layout"] not in valid_layouts:
                logger.warning("[VISUAL] Unknown layout: %s", parsed["layout"])
                return None

            logger.info("[VISUAL] Generated %s card: %d items", parsed["layout"], len(parsed["items"]))
            return parsed

    except json.JSONDecodeError as e:
        logger.error("[VISUAL] JSON parse error: %s", e)
        return None
    except httpx.TimeoutException:
        logger.warning("[VISUAL] Timeout after 5s")
        return None
    except Exception as e:
        logger.error("[VISUAL] Error: %s", e)
        return None
