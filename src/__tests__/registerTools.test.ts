import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type ToolRunner, registerTools } from "../registerTools.js";
import { SERVER_INFO } from "../tools.js";
import { SEARCH_JOBS_APP_URI } from "../ui/index.js";

const RESOURCE_MIME_TYPE = "text/html;profile=mcp-app";

async function connect(run: ToolRunner = vi.fn<ToolRunner>(async () => ({ content: [] }))) {
  const server = new McpServer(SERVER_INFO, {
    capabilities: { tools: {}, resources: {} },
  });
  registerTools(server, run);

  const client = new Client({ name: "test", version: "0.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

  return { client, run };
}

describe("registerTools", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("search_jobsにビューのURIを紐付ける", async () => {
    const { client } = await connect();

    const { tools } = await client.listTools();
    const searchJobs = tools.find((tool) => tool.name === "search_jobs");

    expect(searchJobs?._meta).toMatchObject({ ui: { resourceUri: SEARCH_JOBS_APP_URI } });
  });

  it("ビューを持たないツールにはUIメタデータを付けない", async () => {
    const { client } = await connect();

    const { tools } = await client.listTools();
    const getJobDetail = tools.find((tool) => tool.name === "get_job_detail");

    expect(getJobDetail).toBeDefined();
    expect(getJobDetail?._meta?.ui).toBeUndefined();
  });

  it("全ツールを登録する", async () => {
    const { client } = await connect();

    const { tools } = await client.listTools();

    expect(tools).toHaveLength(12);
  });

  it("ビューをMCP AppsのMIMEタイプのリソースとして配信する", async () => {
    const { client } = await connect();

    const { resources } = await client.listResources();
    expect(resources.map((resource) => resource.uri)).toContain(SEARCH_JOBS_APP_URI);

    const { contents } = await client.readResource({ uri: SEARCH_JOBS_APP_URI });
    expect(contents).toHaveLength(1);

    const [content] = contents;
    expect(content.mimeType).toBe(RESOURCE_MIME_TYPE);
    expect("text" in content && content.text).toContain('<div id="root">');
  });

  it("画像の配信元をCSPで許可する", async () => {
    const { client } = await connect();

    const { contents } = await client.readResource({ uri: SEARCH_JOBS_APP_URI });

    expect(contents[0]._meta).toMatchObject({
      ui: { csp: { resourceDomains: ["https://media.scout.lapras.com"] } },
    });
  });

  it("ツールの実行を渡されたrunner経由で行う", async () => {
    const run = vi.fn<ToolRunner>(async () => ({ content: [{ type: "text", text: "ok" }] }));
    const { client } = await connect(run);

    const result = await client.callTool({ name: "get_job_detail", arguments: { jobId: "123" } });

    expect(run).toHaveBeenCalledTimes(1);
    expect(run.mock.calls[0][0]).toMatchObject({ name: "get_job_detail" });
    expect(run.mock.calls[0][1]).toEqual({ jobId: "123" });
    expect(result.content).toEqual([{ type: "text", text: "ok" }]);
  });
});
