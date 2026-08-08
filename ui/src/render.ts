import { formatSalaryRange, formatUpdatedAt, parseTags } from "./format";
import type { JobImageMap, JobSummary } from "./types";

/** 求人カードに表示するタグの上限。全部出すとカードが埋まるため先頭のみ。 */
const MAX_TAGS = 6;

export const SORT_OPTIONS = [
  { value: "", label: "並び替え: 既定" },
  { value: "popularity_desc", label: "人気順" },
  { value: "updated_at_desc", label: "新着順" },
  { value: "annual_salary_at_desc", label: "年収が高い順" },
  { value: "annual_salary_at_asc", label: "年収が低い順" },
] as const;

export interface Layout {
  app: HTMLDivElement;
  summary: HTMLParagraphElement;
  filterInput: HTMLInputElement;
  sortSelect: HTMLSelectElement;
  fullscreenButton: HTMLButtonElement;
  list: HTMLUListElement;
  notice: HTMLParagraphElement;
  pager: HTMLElement;
  prevButton: HTMLButtonElement;
  nextButton: HTMLButtonElement;
  pagerPosition: HTMLSpanElement;
}

/** 画面の骨組みを一度だけ組み立て、以後の更新で使う要素の参照を返す。 */
export function createLayout(root: HTMLElement): Layout {
  const app = el("div", { className: "app" });

  const summary = el("p", { className: "summary" });
  const filterInput = el("input", {
    className: "filter",
    type: "search",
    placeholder: "この結果を絞り込む",
  });
  filterInput.setAttribute("aria-label", "この結果を絞り込む");

  const sortSelect = el("select", { className: "sort" });
  sortSelect.setAttribute("aria-label", "並び替え");
  for (const option of SORT_OPTIONS) {
    sortSelect.append(el("option", { value: option.value, textContent: option.label }));
  }

  const fullscreenButton = el("button", { type: "button", textContent: "全画面" });
  fullscreenButton.hidden = true;

  const controls = el("div", { className: "controls" });
  controls.append(filterInput, sortSelect, fullscreenButton);

  const toolbar = el("header", { className: "toolbar" });
  toolbar.append(summary, controls);

  const list = el("ul", { className: "jobs" });
  const notice = el("p", { className: "notice" });
  notice.hidden = true;

  const prevButton = el("button", { type: "button", textContent: "前へ" });
  const nextButton = el("button", { type: "button", textContent: "次へ" });
  const pagerPosition = el("span", { className: "pager-position" });
  const pager = el("nav", { className: "pager" });
  pager.setAttribute("aria-label", "ページ送り");
  pager.append(prevButton, pagerPosition, nextButton);
  pager.hidden = true;

  app.append(toolbar, notice, list, pager);
  root.replaceChildren(app);

  return {
    app,
    summary,
    filterInput,
    sortSelect,
    fullscreenButton,
    list,
    notice,
    pager,
    prevButton,
    nextButton,
    pagerPosition,
  };
}

/** 求人一覧を描画する。APIの文字列はすべてtextContent経由で入れる。 */
export function renderJobs(list: HTMLUListElement, jobs: JobSummary[], images: JobImageMap): void {
  list.replaceChildren(
    ...jobs.map((job) => renderJobCard(job, images[String(job.job_description_id)])),
  );
}

function renderJobCard(
  job: JobSummary,
  images: { logo?: string; thumbnail?: string } = {},
): HTMLLIElement {
  const item = el("li", { className: "card" });
  item.dataset.jobId = String(job.job_description_id);

  if (images.thumbnail) {
    item.append(
      el("img", {
        className: "thumb",
        src: images.thumbnail,
        alt: "",
        loading: "lazy",
        decoding: "async",
      }),
    );
  } else {
    item.classList.add("no-thumb");
  }

  const company = el("div", { className: "company" });
  if (images.logo) {
    company.append(el("img", { className: "logo", src: images.logo, alt: "", loading: "lazy" }));
  }
  company.append(el("span", { textContent: job.company.name }));
  if (job.updated_at) {
    company.append(
      el("span", { className: "updated", textContent: `更新 ${formatUpdatedAt(job.updated_at)}` }),
    );
  }

  const title = el("h3", { className: "title" });
  const titleButton = el("button", {
    type: "button",
    className: "title-btn",
    textContent: job.title,
  });
  titleButton.dataset.action = "open";
  title.append(titleButton);

  const body = el("div", { className: "card-body" });
  body.append(company, title, renderFacts(job));

  const tags = parseTags(job.tags);
  if (tags.length > 0) {
    body.append(renderChips(tags));
  }

  const openButton = el("button", { type: "button", textContent: "LAPRASで開く" });
  openButton.dataset.action = "open";
  const askButton = el("button", { type: "button", textContent: "この求人について聞く" });
  askButton.dataset.action = "ask";
  const actions = el("div", { className: "actions" });
  actions.append(openButton, askButton);
  body.append(actions);

  item.append(body);
  return item;
}

function renderFacts(job: JobSummary): HTMLDivElement {
  const facts = el("div", { className: "facts" });
  const entries: Array<[string, string | undefined]> = [
    ["年収", formatSalaryRange(job.salary_min, job.salary_max) ?? undefined],
    ["勤務地", job.work_location_prefecture.join("・") || undefined],
    ["職種", job.position_name],
    ["雇用形態", job.employment_type],
    ["働き方", job.work_style_names?.join("・")],
  ];

  for (const [label, value] of entries) {
    if (!value) {
      continue;
    }
    const fact = el("span", { className: "fact" });
    fact.append(
      el("span", { className: "fact-label", textContent: label }),
      el("span", { className: "fact-value", textContent: value }),
    );
    facts.append(fact);
  }
  return facts;
}

/**
 * タグを先頭のみ表示する。
 * 絞り込みは全タグを対象にするので、隠れた分の件数を出して一致理由を追えるようにする。
 */
function renderChips(values: string[]): HTMLUListElement {
  const chips = el("ul", { className: "chips" });
  chips.append(
    ...values
      .slice(0, MAX_TAGS)
      .map((value) => el("li", { className: "chip", textContent: value })),
  );

  const hidden = values.slice(MAX_TAGS);
  if (hidden.length > 0) {
    const more = el("li", { className: "chip", textContent: `+${hidden.length}` });
    more.title = hidden.join(", ");
    chips.append(more);
  }

  return chips;
}

/** 一覧の代わりに出す案内・エラー表示を切り替える。 */
export function setNotice(
  notice: HTMLParagraphElement,
  message: string | null,
  isError = false,
): void {
  notice.textContent = message ?? "";
  notice.hidden = message === null;
  notice.classList.toggle("error", isError);
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), props);
}
