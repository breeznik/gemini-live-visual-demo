"""Visual Agent -- generates card JSON from natural language descriptions.

Supports two providers:
  1. OpenRouter (Codex) -- if openrouter_key provided, fast and precise
  2. Gemini 3 Flash -- fallback using the same Gemini API key as voice
"""

from __future__ import annotations

import json
import logging

import httpx
from google import genai
from google.genai import types as genai_types

from src.voice.knowledge import HOTEL_KNOWLEDGE, SAAS_KNOWLEDGE, RESTAURANT_KNOWLEDGE, DEV_KNOWLEDGE

logger = logging.getLogger(__name__)

OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
OPENROUTER_MODEL = "openai/gpt-5.2-codex"
GEMINI_VISUAL_MODEL = "gemini-3.1-flash-lite-preview"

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


def _build_visual_prompt(custom_knowledge: str | None) -> str:
    """Return the visual agent prompt, swapping in custom knowledge if provided."""
    if not custom_knowledge:
        return VISUAL_AGENT_PROMPT
    base = VISUAL_AGENT_PROMPT.split("== BUSINESS DATA")[0]
    return base + f"""== BUSINESS DATA ==

{custom_knowledge}

== RULES ==
- Generate ONLY the JSON. No other text.
- Pick the layout that best matches the description.
- Use real data from the business above.
- Keep items concise — labels should be scannable, not sentences.
- Use emoji icons where appropriate (grid and timeline layouts).
- Highlight the best value or recommended option.
- Max 8 items per card.
"""


def _validate(parsed: dict) -> dict | None:
    """Validate a parsed card JSON."""
    if "layout" not in parsed or "items" not in parsed:
        logger.warning("[VISUAL] Invalid schema")
        return None

    valid_layouts = {"badges", "grid", "timeline", "info", "contact", "checks", "comparison", "funnel", "stat", "split"}
    if parsed["layout"] not in valid_layouts:
        logger.warning("[VISUAL] Unknown layout: %s", parsed["layout"])
        return None

    logger.info("[VISUAL] Generated %s card: %d items", parsed["layout"], len(parsed["items"]))
    return parsed


async def _generate_via_openrouter(description: str, openrouter_key: str, prompt: str) -> dict | None:
    """Generate via OpenRouter (Codex). Original path."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.post(
                f"{OPENROUTER_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {openrouter_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": OPENROUTER_MODEL,
                    "messages": [
                        {"role": "system", "content": prompt},
                        {"role": "user", "content": description},
                    ],
                    "max_tokens": 500,
                    "temperature": 0.3,
                    "response_format": {"type": "json_object"},
                },
            )

            if response.status_code != 200:
                logger.error("[VISUAL/OR] API error %d: %s", response.status_code, response.text[:200])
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

            return _validate(json.loads(content))

    except json.JSONDecodeError as e:
        logger.error("[VISUAL/OR] JSON parse error: %s | content: %s", e, content[:120] if content else "empty")
        return None
    except httpx.TimeoutException:
        logger.warning("[VISUAL/OR] Timeout after 5s for: %s", description[:60])
        return None
    except Exception as e:
        logger.error("[VISUAL/OR] %s: %s", type(e).__name__, e)
        return None


async def _generate_via_gemini(description: str, gemini_key: str, prompt: str) -> dict | None:
    """Generate via Gemini 3 Flash. Fallback when no OpenRouter key."""
    try:
        client = genai.Client(api_key=gemini_key)
        response = await client.aio.models.generate_content(
            model=GEMINI_VISUAL_MODEL,
            contents=description + "\n\nIMPORTANT: Keep response compact. Max 6 items. Short labels under 20 chars.",
            config=genai_types.GenerateContentConfig(
                system_instruction=prompt,
                max_output_tokens=1200,
                temperature=0.2,
                response_mime_type="application/json",
            ),
        )

        if not response.text:
            logger.warning("[VISUAL/GEM] Empty response")
            return None

        text = response.text.strip()
        logger.info("[VISUAL/GEM] Raw response (%d chars, finish=%s): %s",
                     len(text), getattr(response.candidates[0], 'finish_reason', '?'), text[:500])

        # Strip markdown fences if present
        if text.startswith("```"):
            text = text.split("\n", 1)[-1].rsplit("```", 1)[0].strip()

        return _validate(json.loads(text))

    except json.JSONDecodeError as e:
        logger.error("[VISUAL/GEM] JSON parse error: %s", e)
        return None
    except Exception as e:
        logger.error("[VISUAL/GEM] Error: %s", e)
        return None


async def generate_visual_json(
    description: str,
    openrouter_key: str = "",
    gemini_key: str = "",
    custom_knowledge: str | None = None,
) -> dict | None:
    """Generate a visual card JSON. Tries OpenRouter first, falls back to Gemini."""
    prompt = _build_visual_prompt(custom_knowledge)

    # Try OpenRouter if key available
    if openrouter_key:
        result = await _generate_via_openrouter(description, openrouter_key, prompt)
        if result:
            return result
        logger.warning("[VISUAL] OpenRouter failed, trying Gemini fallback")

    # Fallback to Gemini
    if gemini_key:
        return await _generate_via_gemini(description, gemini_key, prompt)

    logger.warning("[VISUAL] No API keys for visual generation")
    return None
