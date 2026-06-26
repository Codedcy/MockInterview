"""MCP client manager — manages MCP server subprocess connections."""
import logging
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from contextlib import AsyncExitStack

logger = logging.getLogger("mockinterview.mcp")


class MCPClientManager:
    def __init__(self):
        self._servers: dict[str, dict] = {}
        self._tools: list[dict] = []

    async def connect(self, name: str, command: str, args: list[str], cwd: str | None = None) -> None:
        exit_stack = AsyncExitStack()
        params = StdioServerParameters(command=command, args=args, cwd=cwd) if cwd else StdioServerParameters(command=command, args=args)
        stdio = await exit_stack.enter_async_context(stdio_client(params))
        read, write = stdio
        session = await exit_stack.enter_async_context(ClientSession(read, write))
        await session.initialize()

        self._servers[name] = {"session": session, "exit_stack": exit_stack}

        tools_result = await session.list_tools()
        for tool in tools_result.tools:
            self._tools.append({
                "type": "function",
                "function": {
                    "name": f"{name}__{tool.name}",
                    "description": tool.description or "",
                    "parameters": tool.inputSchema,
                },
            })
        logger.info(f"MCP server '{name}' connected with {len(tools_result.tools)} tools")

    def get_tools(self) -> list[dict]:
        return self._tools

    async def call_tool(self, full_name: str, arguments: dict) -> str:
        server_name, tool_name = full_name.split("__", 1)
        server = self._servers[server_name]
        result = await server["session"].call_tool(tool_name, arguments)
        if result.content:
            return result.content[0].text
        return ""

    async def cleanup(self) -> None:
        for s in self._servers.values():
            await s["exit_stack"].aclose()
        logger.info("MCP manager cleaned up")


# Module-level singleton for dependency injection
_mcp_manager: MCPClientManager | None = None
