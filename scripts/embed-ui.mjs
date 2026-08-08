#!/usr/bin/env node
/**
 * viteが出力した単一HTMLを、TSモジュールの文字列リテラルとして埋め込む。
 *
 * Cloudflare Workersにはファイルシステムがないため、実行時にHTMLを読み込む形は取れない。
 * 生成物をソースに落としておけば、stdio版もWorker版も同じインポートで解決できる。
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT_DIR = path.join(ROOT, "src", "ui", "generated");

/** viteの出力ファイル名 -> 生成するTSモジュール名とexport名 */
const APPS = [
  { html: "search-jobs.html", module: "searchJobsHtml.ts", constant: "SEARCH_JOBS_HTML" },
];

await mkdir(OUTPUT_DIR, { recursive: true });

for (const app of APPS) {
  const html = await readFile(path.join(ROOT, "ui", "dist", app.html), "utf-8");
  const source = [
    "// このファイルは `npm run build:ui` が生成する。直接編集しない。",
    `export const ${app.constant} = ${JSON.stringify(html)};`,
    "",
  ].join("\n");

  await writeFile(path.join(OUTPUT_DIR, app.module), source, "utf-8");
  console.log(`embed-ui: ${app.html} -> src/ui/generated/${app.module} (${html.length} bytes)`);
}
