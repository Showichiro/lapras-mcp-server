import { SEARCH_JOBS_HTML } from "./generated/searchJobsHtml.js";
import type { UIResource } from "./types.js";

export const SEARCH_JOBS_APP_URI = "ui://lapras/search-jobs.html";

/**
 * search_jobsツールの結果を求人カード一覧として表示するビュー。
 */
export const searchJobsApp: UIResource = {
  uri: SEARCH_JOBS_APP_URI,
  name: "LAPRAS 求人検索ビュー",
  description:
    "search_jobsの検索結果を、絞り込み・並び替え・ページ送りができる求人一覧として表示する",
  html: SEARCH_JOBS_HTML,
  csp: {
    // 企業ロゴと求人サムネイルの配信元。署名付きURLで有効期限がある。
    resourceDomains: ["https://media.scout.lapras.com"],
  },
};
