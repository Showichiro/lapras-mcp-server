#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ALL_TOOLS, SERVER_INFO } from "./tools.js";

export { ALL_TOOLS } from "./tools.js";

const server = new McpServer(SERVER_INFO, {
  capabilities: {
    tools: {},
  },
});

for (const tool of ALL_TOOLS) {
  server.tool(tool.name, tool.description, tool.parameters, tool.execute.bind(tool));
}

const transport = new StdioServerTransport();
await server.connect(transport);
