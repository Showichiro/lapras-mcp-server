import { StreamableHTTPTransport } from "@hono/mcp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Hono } from "hono";
import { runWithApiKey } from "./helpers/apiKeyContext.js";
import { ALL_TOOLS, SERVER_INFO } from "./tools.js";

export type Bindings = {
  /**
   * 単一ユーザー向けにデプロイする場合のみ設定する既定のAPIキー。
   * 設定するとURLを知っている全員がこのキーで操作できてしまうため、
   * Cloudflare Accessなどのアクセス制御を前段に必ず置くこと。
   */
  LAPRAS_API_KEY?: string;
};

const API_KEY_HEADER = "x-lapras-api-key";

/**
 * リクエストごとに使い捨てるMCPサーバーを組み立てる。
 *
 * ツールの実行はSSEストリームのコールバック内など、handleRequestが返すPromiseの外側で
 * 走ることがある。APIキーのスコープは実行本体を直接包む必要があるため、
 * ここでexecuteをラップする。
 */
function createServer(apiKey: string): McpServer {
  const server = new McpServer(SERVER_INFO, {
    capabilities: {
      tools: {},
    },
  });

  for (const tool of ALL_TOOLS) {
    server.tool(tool.name, tool.description, tool.parameters, (args) =>
      runWithApiKey(apiKey, () => tool.execute(args)),
    );
  }

  return server;
}

const app = new Hono<{ Bindings: Bindings }>();

app.get("/", (c) =>
  c.text(
    `LAPRAS MCP Server (Streamable HTTP)\n\nEndpoint: POST ${new URL("/mcp", c.req.url).toString()}\nAuth: ${API_KEY_HEADER} header\n`,
  ),
);

app.all("/mcp", async (c) => {
  const apiKey = c.req.header(API_KEY_HEADER) ?? c.env.LAPRAS_API_KEY ?? "";

  const server = createServer(apiKey);
  // セッションIDを発行しないステートレスモード。
  // 全ツールがlapras.comへの単発リクエストなので、リクエストを跨いで保持する状態がない。
  const transport = new StreamableHTTPTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);

  const response = await transport.handleRequest(c);
  if (!response) {
    return c.json(
      {
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal error: no response from transport" },
        id: null,
      },
      500,
    );
  }
  return response;
});

export default app;
