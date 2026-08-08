import { searchJobsApp } from "./searchJobsApp.js";
import type { UIResource } from "./types.js";

export { SEARCH_JOBS_APP_URI } from "./searchJobsApp.js";
export type { UIResource } from "./types.js";

/** サーバーが公開するMCP Appsのビュー一覧。 */
export const UI_RESOURCES: UIResource[] = [searchJobsApp];
