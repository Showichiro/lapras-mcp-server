import type { JobSummary } from "./types";

const MAN_YEN = 10000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 年収レンジを万円表記にする。
 * salary_typeの値の意味はAPIで公開されていないため、検索条件が年収
 * (annual_salary_min) であることに合わせて常に年収として扱う。
 */
export function formatSalaryRange(min?: number, max?: number): string | null {
  const hasMin = typeof min === "number" && min > 0;
  const hasMax = typeof max === "number" && max > 0;

  if (hasMin && hasMax) {
    return `${toManYen(min)}〜${toManYen(max)}万円`;
  }
  if (hasMin) {
    return `${toManYen(min)}万円〜`;
  }
  if (hasMax) {
    return `〜${toManYen(max)}万円`;
  }
  return null;
}

function toManYen(value: number): string {
  return Math.round(value / MAN_YEN).toLocaleString("ja-JP");
}

/** 更新日時を「今日」「3日前」「2026/1/20」のように表す。 */
export function formatUpdatedAt(unixSeconds: number, now: number = Date.now()): string {
  const updated = new Date(unixSeconds * 1000);
  if (Number.isNaN(updated.getTime())) {
    return "";
  }

  const days = Math.floor((now - updated.getTime()) / DAY_MS);
  if (days < 0 || days >= 30) {
    return `${updated.getFullYear()}/${updated.getMonth() + 1}/${updated.getDate()}`;
  }
  if (days === 0) {
    return "今日";
  }
  return `${days}日前`;
}

/** サーバー側で連結されたタグ文字列を配列に戻す。 */
export function parseTags(tags?: string): string[] {
  if (!tags) {
    return [];
  }
  return tags
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

/** 「全1,234件中 21〜40件目」のような件数表示を作る。 */
export function formatResultRange(
  totalCount: number,
  currentPage: number,
  perPage: number,
  shownCount: number,
): string {
  if (totalCount === 0 || shownCount === 0) {
    return "該当する求人はありません";
  }
  const from = (currentPage - 1) * perPage + 1;
  const to = from + shownCount - 1;
  return `全${totalCount.toLocaleString("ja-JP")}件中 ${from.toLocaleString("ja-JP")}〜${to.toLocaleString("ja-JP")}件目`;
}

/** 絞り込みボックスの入力で求人を部分一致フィルタする。 */
export function filterJobs(jobs: JobSummary[], query: string): JobSummary[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return jobs;
  }
  return jobs.filter((job) => buildSearchIndex(job).includes(needle));
}

function buildSearchIndex(job: JobSummary): string {
  return [
    job.title,
    job.company.name,
    job.position_name,
    job.employment_type,
    job.tags,
    ...job.work_location_prefecture,
    ...(job.work_style_names ?? []),
    ...(job.business_type_names ?? []),
    ...(job.preferred_condition_names ?? []),
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLowerCase();
}

/** モデルに投げる「この求人について聞く」メッセージ本文。 */
export function buildAskMessage(job: JobSummary): string {
  return `「${job.company.name}」の求人「${job.title}」(${job.url}) について、業務内容・技術スタック・応募要件を詳しく教えてください。`;
}
