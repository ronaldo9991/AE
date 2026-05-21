from __future__ import annotations

import json
import logging
import re
from typing import Any, Optional

import httpx

from config import settings

log = logging.getLogger(__name__)

_TOOL_CALL_RE = re.compile(r"<tool_call>\s*(\{.*?\})\s*</tool_call>", re.DOTALL)


def build_system_prompt(agent_name: str, role_description: str, tools: list[dict]) -> str:
    tools_json = json.dumps(tools, ensure_ascii=False, indent=2)
    return (
        f"You are {agent_name}. {role_description}\n\n"
        f"<tools>\n{tools_json}\n</tools>\n\n"
        "When you need to use a tool, respond with:\n"
        "<tool_call>\n"
        '{\"name\": \"tool_name\", \"arguments\": {\"param1\": \"value\"}}\n'
        "</tool_call>\n\n"
        "Wait for the tool result, then continue reasoning. "
        "When you have the final answer for the user, respond with plain text — no tool_call tags."
    )


def parse_tool_call(text: str) -> Optional[dict]:
    if not text:
        return None
    m = _TOOL_CALL_RE.search(text)
    if not m:
        return None
    try:
        return json.loads(m.group(1))
    except json.JSONDecodeError:
        log.warning("Tool call JSON could not be parsed: %s", m.group(1)[:200])
        return None


async def call_hermes(
    messages: list[dict[str, str]],
    *,
    temperature: float = 0.3,
    max_tokens: int = 1024,
    timeout: float = 60.0,
) -> str:
    """Call the locally-running Hermes Agent HTTP API.

    Hermes is exposed as an OpenAI-compatible /v1/chat/completions endpoint
    (Ollama / llama.cpp style). We try a few common paths so this works with
    whatever local server the developer has running.
    """
    base = settings.HERMES_BASE_URL.rstrip("/")
    payload = {
        "model": settings.HERMES_MODEL,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
        "stream": False,
    }

    candidate_paths = ["/v1/chat/completions", "/api/chat", "/chat/completions"]

    async with httpx.AsyncClient(timeout=timeout) as client:
        last_error: Optional[Exception] = None
        for path in candidate_paths:
            url = base + path
            try:
                resp = await client.post(url, json=payload)
                if resp.status_code == 404:
                    continue
                resp.raise_for_status()
                data = resp.json()
                # OpenAI-compatible
                if isinstance(data, dict):
                    if "choices" in data and data["choices"]:
                        msg = data["choices"][0].get("message", {})
                        return (msg.get("content") or "").strip()
                    # Ollama /api/chat shape
                    if "message" in data and isinstance(data["message"], dict):
                        return (data["message"].get("content") or "").strip()
                    if "response" in data:
                        return str(data["response"]).strip()
                return json.dumps(data)
            except Exception as exc:  # noqa: BLE001
                last_error = exc
                log.debug("Hermes call to %s failed: %s", url, exc)
                continue
        log.error("All Hermes endpoints failed. last_error=%s", last_error)
        raise RuntimeError(f"Hermes unreachable at {base}: {last_error}")
