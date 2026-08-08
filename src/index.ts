#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools } from "./registerTools.js";
import { SERVER_INFO } from "./tools.js";

export { ALL_TOOLS } from "./tools.js";

const server = new McpServer(SERVER_INFO, {
  capabilities: {
    tools: {},
    resources: {},
  },
});

registerTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
