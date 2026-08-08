/**
 * UIが受け取る求人1件分のデータ。
 * search_jobsツールが `structuredContent` に載せる整形済みの形と対応する。
 */
export interface JobSummary {
  job_description_id: number;
  company_id: number;
  title: string;
  url: string;
  created_at: number;
  updated_at: number;
  company: { name: string };
  work_location_prefecture: string[];
  position_name?: string;
  employment_type?: string;
  salary_min?: number;
  salary_max?: number;
  salary_type?: number;
  /** サーバー側で `", "` 区切りに連結されたタグ名。 */
  tags?: string;
  preferred_condition_names?: string[];
  business_type_names?: string[];
  work_style_names?: string[];
}

/** search_jobsツールの `structuredContent`。 */
export interface SearchJobsResult {
  job_descriptions: JobSummary[];
  total_count: number;
  current_page: number;
  per_page: number;
  total_pages: number;
}

/**
 * 求人IDごとの画像URL。
 * 署名付きCDN URLは1本600文字を超えるため、モデルのコンテキストに載る
 * `content` / `structuredContent` ではなくツール結果の `_meta` で受け渡す。
 */
export interface JobImages {
  logo?: string;
  thumbnail?: string;
}

export type JobImageMap = Record<string, JobImages>;

/** search_jobsに渡せる検索条件。UIからの再検索でそのまま送り返す。 */
export type SearchJobsArguments = Record<string, unknown> & {
  page?: number;
  sort_type?: string;
};
