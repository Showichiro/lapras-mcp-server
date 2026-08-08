import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/**
 * MCP Appsのビューをビルドする。
 * ホストはサンドボックスiframeにHTMLを1枚渡すだけで外部アセットを取りに行けないため、
 * vite-plugin-singlefileでJS/CSSをすべてHTMLにインライン化する。
 */
export default defineConfig({
  root: "ui",
  plugins: [viteSingleFile()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: fileURLToPath(new URL("ui/search-jobs.html", import.meta.url)),
    },
  },
});
