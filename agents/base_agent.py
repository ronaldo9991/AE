from __future__ import annotations

import json
import logging
import time
from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable

from tools.hermes_tool import build_system_prompt, call_hermes, parse_tool_call
from tools.db_tool import save_trace

log = logging.getLogger(__name__)


ToolHandler = Callable[..., Awaitable[Any]]


@dataclass
class AgentResult:
    answer: str
    agent_name: str
    thoughts: list[str] = field(default_factory=list)
    tool_trace: list[dict] = field(default_factory=list)


class HermesAgent:
    """Base class. Subclasses define name, role_description, tools, and a handlers dict."""

    name: str = "Agent"
    role_description: str = ""
    tools: list[dict] = []
    handlers: dict[str, ToolHandler] = {}
    max_iterations: int = 5

    async def run(self, user_message: str, *, phone: str = "", context: dict | None = None) -> AgentResult:
        context = context or {}
        system = build_system_prompt(self.name, self.role_description, self.tools)
        messages: list[dict[str, str]] = [
            {"role": "system", "content": system},
            {"role": "user", "content": user_message},
        ]
        if context:
            messages.append({"role": "system", "content": f"Context: {json.dumps(context, default=str)}"})

        result = AgentResult(answer="", agent_name=self.name)

        for _ in range(self.max_iterations):
            t0 = time.time()
            try:
                raw = await call_hermes(messages)
            except Exception as exc:  # noqa: BLE001
                log.warning("[%s] hermes call failed: %s — using fallback", self.name, exc)
                raw = await self._fallback(user_message, context)
                result.answer = raw
                await save_trace(phone, self.name, thought="hermes fallback used", level="warn", duration_ms=int((time.time()-t0)*1000))
                return result

            tool_call = parse_tool_call(raw)
            if not tool_call:
                result.answer = raw.strip()
                await save_trace(phone, self.name, thought=raw[:400], duration_ms=int((time.time()-t0)*1000))
                return result

            tool_name = tool_call.get("name", "")
            args = tool_call.get("arguments", {}) or {}
            handler = self.handlers.get(tool_name)
            if not handler:
                err = f"unknown tool: {tool_name}"
                result.tool_trace.append({"tool": tool_name, "args": args, "error": err})
                await save_trace(phone, self.name, tool_called=tool_name, tool_input=args, tool_output={"error": err}, level="err", duration_ms=int((time.time()-t0)*1000))
                messages.append({"role": "assistant", "content": raw})
                messages.append({"role": "user", "content": f"<tool_result>{json.dumps({'error': err})}</tool_result>"})
                continue

            try:
                output = await handler(**args)
            except TypeError:
                output = await handler(args)  # type: ignore[misc]
            except Exception as exc:  # noqa: BLE001
                output = {"error": str(exc)}

            duration_ms = int((time.time() - t0) * 1000)
            result.tool_trace.append({"tool": tool_name, "args": args, "output": output, "ms": duration_ms})
            await save_trace(
                phone,
                self.name,
                thought=f"called {tool_name}",
                tool_called=tool_name,
                tool_input=args,
                tool_output=output if isinstance(output, (str, dict, list)) else str(output),
                duration_ms=duration_ms,
                level="tool",
            )
            messages.append({"role": "assistant", "content": raw})
            messages.append({"role": "user", "content": f"<tool_result>{json.dumps(output, default=str)}</tool_result>"})

        if not result.answer:
            result.answer = await self._fallback(user_message, context)
        return result

    async def _fallback(self, user_message: str, context: dict) -> str:
        """Subclasses can override for graceful degradation if Hermes is down."""
        return "Thanks for your message — our team will be in touch shortly."
