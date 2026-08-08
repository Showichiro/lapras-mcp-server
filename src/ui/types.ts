/**
 * ビューのサンドボックスに与えるCSPの許可オリジン。
 *
 * ext-apps の `McpUiResourceCsp` と同じ形。パッケージの型定義が拡張子なしの
 * 相対importを使っておりNode16のモジュール解決では辿れないため、ここで持つ。
 */
export interface UIResourceCsp {
  /** fetch / WebSocket の接続先 */
  readonly connectDomains?: string[];
  /** 画像・スクリプト・スタイル・フォント・メディアの取得元 */
  readonly resourceDomains?: string[];
  /** 入れ子のiframeの読み込み元 */
  readonly frameDomains?: string[];
  /** document の base URI */
  readonly baseUriDomains?: string[];
}

/**
 * MCP Appsとしてホストに配信するビュー。
 * HTMLはビルド時にインライン化済みの単一ファイルを文字列で保持する。
 */
export interface UIResource {
  /** ツールの `_meta.ui.resourceUri` から参照されるURI。 */
  readonly uri: string;
  readonly name: string;
  readonly description: string;
  readonly html: string;
  /** 未指定ならサンドボックス既定の「外部通信なし」。 */
  readonly csp?: UIResourceCsp;
}
