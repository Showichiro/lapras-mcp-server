import { describe, expect, it } from "vitest";
import {
  buildAskMessage,
  filterJobs,
  formatResultRange,
  formatSalaryRange,
  formatUpdatedAt,
  parseTags,
} from "../format";
import type { JobSummary } from "../types";

function createJob(overrides: Partial<JobSummary> = {}): JobSummary {
  return {
    job_description_id: 1,
    company_id: 10,
    title: "バックエンドエンジニア",
    url: "https://lapras.com/job_descriptions/1",
    created_at: 1_700_000_000,
    updated_at: 1_700_000_000,
    company: { name: "LAPRAS株式会社" },
    work_location_prefecture: ["東京都"],
    ...overrides,
  };
}

describe("formatSalaryRange", () => {
  it("下限と上限が揃っていればレンジで表示する", () => {
    expect(formatSalaryRange(6_000_000, 8_500_000)).toBe("600〜850万円");
  });

  it("下限だけなら以上、上限だけなら以下として表示する", () => {
    expect(formatSalaryRange(6_000_000, undefined)).toBe("600万円〜");
    expect(formatSalaryRange(undefined, 8_500_000)).toBe("〜850万円");
  });

  it("1000万円以上は桁区切りを入れる", () => {
    expect(formatSalaryRange(12_000_000, undefined)).toBe("1,200万円〜");
  });

  it("値がない、または0のときはnullを返す", () => {
    expect(formatSalaryRange(undefined, undefined)).toBeNull();
    expect(formatSalaryRange(0, 0)).toBeNull();
  });
});

describe("formatUpdatedAt", () => {
  const now = Date.UTC(2026, 0, 31);

  it("当日は「今日」と表示する", () => {
    expect(formatUpdatedAt(Date.UTC(2026, 0, 31) / 1000, now)).toBe("今日");
  });

  it("30日未満は相対日数で表示する", () => {
    expect(formatUpdatedAt(Date.UTC(2026, 0, 28) / 1000, now)).toBe("3日前");
  });

  it("30日以上前は日付で表示する", () => {
    expect(formatUpdatedAt(Date.UTC(2025, 10, 2) / 1000, now)).toBe("2025/11/2");
  });

  it("不正な値では空文字を返す", () => {
    expect(formatUpdatedAt(Number.NaN, now)).toBe("");
  });
});

describe("parseTags", () => {
  it("サーバーが連結した文字列を配列に戻す", () => {
    expect(parseTags("Go, TypeScript, React.js")).toEqual(["Go", "TypeScript", "React.js"]);
  });

  it("未設定や空文字は空配列にする", () => {
    expect(parseTags(undefined)).toEqual([]);
    expect(parseTags("")).toEqual([]);
    expect(parseTags(" , ")).toEqual([]);
  });
});

describe("formatResultRange", () => {
  it("ページ番号から表示範囲を組み立てる", () => {
    expect(formatResultRange(1234, 2, 20, 20)).toBe("全1,234件中 21〜40件目");
  });

  it("最終ページは実際の件数に合わせる", () => {
    expect(formatResultRange(45, 3, 20, 5)).toBe("全45件中 41〜45件目");
  });

  it("0件のときは該当なしと伝える", () => {
    expect(formatResultRange(0, 1, 20, 0)).toBe("該当する求人はありません");
  });
});

describe("filterJobs", () => {
  const jobs = [
    createJob({ job_description_id: 1, title: "Goでバックエンド", tags: "Go, MySQL" }),
    createJob({
      job_description_id: 2,
      title: "フロントエンド",
      company: { name: "Acme" },
      tags: "TypeScript, React.js",
      work_style_names: ["フルリモート"],
    }),
  ];

  it("空文字なら全件を返す", () => {
    expect(filterJobs(jobs, "  ")).toHaveLength(2);
  });

  it("タイトル・社名・タグ・働き方を横断して部分一致する", () => {
    expect(filterJobs(jobs, "react").map((job) => job.job_description_id)).toEqual([2]);
    expect(filterJobs(jobs, "acme").map((job) => job.job_description_id)).toEqual([2]);
    expect(filterJobs(jobs, "フルリモート").map((job) => job.job_description_id)).toEqual([2]);
    expect(filterJobs(jobs, "mysql").map((job) => job.job_description_id)).toEqual([1]);
  });

  it("一致しなければ空配列になる", () => {
    expect(filterJobs(jobs, "Rust")).toEqual([]);
  });
});

describe("buildAskMessage", () => {
  it("社名・求人名・URLを含めてモデルに渡す本文を作る", () => {
    const message = buildAskMessage(createJob());
    expect(message).toContain("LAPRAS株式会社");
    expect(message).toContain("バックエンドエンジニア");
    expect(message).toContain("https://lapras.com/job_descriptions/1");
  });
});
