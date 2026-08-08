import {
  App,
  type McpUiDisplayMode,
  type McpUiHostContext,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { JOB_IMAGES_META_KEY } from "../../src/ui/metaKeys";
import { buildAskMessage, filterJobs, formatResultRange } from "./format";
import { createLayout, renderJobs, setNotice } from "./render";
import "./style.css";
import type { JobImageMap, JobSummary, SearchJobsArguments, SearchJobsResult } from "./types";

const TOOL_NAME = "search_jobs";

const root = document.getElementById("root");
if (!root) {
  throw new Error("#root が見つかりません");
}
const layout = createLayout(root);

const app = new App(
  { name: "LAPRAS 求人検索", version: "1.0.0" },
  { availableDisplayModes: ["inline", "fullscreen"] },
);

let searchArgs: SearchJobsArguments = {};
let result: SearchJobsResult | null = null;
let images: JobImageMap = {};
let displayMode: McpUiDisplayMode = "inline";
let busy = false;

app.ontoolinput = (params) => {
  searchArgs = { ...(params.arguments ?? {}) };
  layout.sortSelect.value = typeof searchArgs.sort_type === "string" ? searchArgs.sort_type : "";
  setNotice(layout.notice, "求人を検索しています…");
};

app.ontoolresult = (params) => {
  applyToolResult(params);
};

app.onhostcontextchanged = applyHostContext;

app.onteardown = async () => ({});

layout.filterInput.addEventListener("input", () => {
  render();
});

layout.sortSelect.addEventListener("change", () => {
  const sortType = layout.sortSelect.value;
  // 並び替えはAPI側の条件なので、ページを先頭に戻して検索し直す。
  void search({ sort_type: sortType || undefined, page: 1 });
});

layout.prevButton.addEventListener("click", () => {
  void search({ page: (result?.current_page ?? 1) - 1 });
});

layout.nextButton.addEventListener("click", () => {
  void search({ page: (result?.current_page ?? 1) + 1 });
});

layout.fullscreenButton.addEventListener("click", () => {
  void toggleDisplayMode();
});

layout.list.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }
  const actionElement = target.closest<HTMLElement>("[data-action]");
  const item = target.closest<HTMLElement>("li[data-job-id]");
  if (!actionElement || !item) {
    return;
  }
  const job = result?.job_descriptions.find(
    (candidate) => String(candidate.job_description_id) === item.dataset.jobId,
  );
  if (!job) {
    return;
  }

  if (actionElement.dataset.action === "open") {
    void app.openLink({ url: job.url }).catch(reportError);
  } else if (actionElement.dataset.action === "ask") {
    void askAboutJob(job);
  }
});

// トップレベルawaitはビルドターゲット外のため使わない。
app
  .connect()
  .then(() => {
    // 初回のホストコンテキストはui/initializeの応答で届き、変更通知は飛んでこない。
    const context = app.getHostContext();
    if (context) {
      applyHostContext(context);
    }
  })
  .catch((error: unknown) => {
    setNotice(layout.notice, `ホストとの接続に失敗しました: ${toMessage(error)}`, true);
  });

function applyHostContext(context: McpUiHostContext): void {
  if (context.theme) {
    applyDocumentTheme(context.theme);
  }
  if (context.styles?.variables) {
    applyHostStyleVariables(context.styles.variables);
  }
  if (context.styles?.css?.fonts) {
    applyHostFonts(context.styles.css.fonts);
  }
  if (context.safeAreaInsets) {
    const { top, right, bottom, left } = context.safeAreaInsets;
    document.body.style.padding = `${top}px ${right}px ${bottom}px ${left}px`;
  }
  if (context.availableDisplayModes) {
    layout.fullscreenButton.hidden = !context.availableDisplayModes.includes("fullscreen");
  }
  if (context.displayMode) {
    displayMode = context.displayMode;
    layout.fullscreenButton.textContent = displayMode === "fullscreen" ? "全画面を解除" : "全画面";
  }
}

function applyToolResult(toolResult: CallToolResult): void {
  if (toolResult.isError) {
    result = null;
    images = {};
    setNotice(layout.notice, extractErrorText(toolResult), true);
    render();
    return;
  }

  result = (toolResult.structuredContent as SearchJobsResult | undefined) ?? null;
  images = readImages(toolResult);
  setNotice(layout.notice, null);
  render();
}

/**
 * 検索条件を差し替えて再検索する。
 * ホスト経由で同じMCPサーバーのsearch_jobsを呼ぶので、ページングも並び替えも
 * 初回と同じ経路・同じ結果形式で戻ってくる。
 */
async function search(patch: Partial<SearchJobsArguments>): Promise<void> {
  if (busy) {
    return;
  }
  const nextArgs: SearchJobsArguments = { ...searchArgs, ...patch };
  setBusy(true);
  try {
    const toolResult = await app.callServerTool({ name: TOOL_NAME, arguments: nextArgs });
    searchArgs = nextArgs;
    applyToolResult(toolResult);
  } catch (error) {
    setNotice(layout.notice, `検索に失敗しました: ${toMessage(error)}`, true);
  } finally {
    setBusy(false);
  }
}

async function askAboutJob(job: JobSummary): Promise<void> {
  try {
    await app.sendMessage({
      role: "user",
      content: [{ type: "text", text: buildAskMessage(job) }],
    });
  } catch (error) {
    reportError(error);
  }
}

async function toggleDisplayMode(): Promise<void> {
  const mode: McpUiDisplayMode = displayMode === "fullscreen" ? "inline" : "fullscreen";
  try {
    const response = await app.requestDisplayMode({ mode });
    displayMode = response.mode;
    layout.fullscreenButton.textContent = displayMode === "fullscreen" ? "全画面を解除" : "全画面";
  } catch (error) {
    reportError(error);
  }
}

function render(): void {
  if (!result) {
    layout.list.replaceChildren();
    layout.pager.hidden = true;
    layout.summary.textContent = "";
    return;
  }

  const jobs = filterJobs(result.job_descriptions, layout.filterInput.value);
  renderJobs(layout.list, jobs, images);

  layout.summary.textContent = formatResultRange(
    result.total_count,
    result.current_page,
    result.per_page,
    result.job_descriptions.length,
  );

  if (jobs.length === 0 && result.job_descriptions.length > 0) {
    setNotice(layout.notice, "絞り込み条件に一致する求人がありません");
  } else if (result.job_descriptions.length === 0) {
    setNotice(layout.notice, "該当する求人が見つかりませんでした");
  } else {
    setNotice(layout.notice, null);
  }

  layout.pager.hidden = result.total_pages <= 1;
  layout.pagerPosition.textContent = `${result.current_page} / ${result.total_pages}`;
  layout.prevButton.disabled = busy || result.current_page <= 1;
  layout.nextButton.disabled = busy || result.current_page >= result.total_pages;
}

function setBusy(value: boolean): void {
  busy = value;
  layout.app.dataset.busy = String(value);
  layout.prevButton.disabled = value || (result?.current_page ?? 1) <= 1;
  layout.nextButton.disabled = value || (result?.current_page ?? 1) >= (result?.total_pages ?? 1);
}

function readImages(toolResult: CallToolResult): JobImageMap {
  const raw = toolResult._meta?.[JOB_IMAGES_META_KEY];
  return raw && typeof raw === "object" ? (raw as JobImageMap) : {};
}

function extractErrorText(toolResult: CallToolResult): string {
  const first = toolResult.content?.find((block) => block.type === "text");
  return first && first.type === "text" ? first.text : "求人情報の取得に失敗しました";
}

function reportError(error: unknown): void {
  void app.sendLog({ level: "error", data: toMessage(error) });
}

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
