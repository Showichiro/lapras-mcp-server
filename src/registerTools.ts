import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ALL_TOOLS } from "./tools.js";
import type { IMCPTool, MCPToolResult } from "./types.js";
import { UI_RESOURCES } from "./ui/index.js";

type ToolArgs = Parameters<IMCPTool["execute"]>[0];

/**
 * ツール本体の呼び出し方。
 * Worker版はリクエストごとのAPIキーをここで巻きつける。
 */
export type ToolRunner = (tool: IMCPTool, args: ToolArgs) => Promise<MCPToolResult>;

const runDirectly: ToolRunner = (tool, args) => tool.execute(args);

/**
 * 全ツールとMCP Appsのビューをサーバーに登録する。
 * stdio版とWorker版で登録内容がずれないよう、両方からこの関数を使う。
 */
export function registerTools(server: McpServer, run: ToolRunner = runDirectly): void {
  for (const tool of ALL_TOOLS) {
    if (tool.uiResourceUri) {
      registerAppTool(
        server,
        tool.name,
        {
          description: tool.description,
          inputSchema: tool.parameters,
          _meta: { ui: { resourceUri: tool.uiResourceUri } },
        },
        (args) => run(tool, args),
      );
      continue;
    }

    server.tool(tool.name, tool.description, tool.parameters, (args) => run(tool, args));
  }

  for (const resource of UI_RESOURCES) {
    registerAppResource(
      server,
      resource.name,
      resource.uri,
      { description: resource.description },
      () => ({
        contents: [
          {
            uri: resource.uri,
            mimeType: RESOURCE_MIME_TYPE,
            text: resource.html,
            ...(resource.csp ? { _meta: { ui: { csp: resource.csp } } } : {}),
          },
        ],
      }),
    );
  }
}
