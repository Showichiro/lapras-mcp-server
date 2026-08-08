import { AsyncLocalStorage } from "node:async_hooks";

/**
 * リクエストスコープのLAPRAS APIキーを保持する。
 *
 * stdioではプロセス起動時の環境変数でキーが1つに決まるが、
 * HTTPで公開する場合は接続してきたユーザーごとにキーが変わる。
 * ツール側の実装を変えずに両方へ対応するため、リクエスト単位の値をここに載せる。
 */
const apiKeyStore = new AsyncLocalStorage<string>();

/**
 * 指定したAPIキーをリクエストスコープに載せて処理を実行する。
 * キーが渡されなかったリクエストは空文字を載せることで、
 * サーバー側の環境変数へ暗黙にフォールバックしないようにする。
 */
export function runWithApiKey<T>(apiKey: string, fn: () => T): T {
  return apiKeyStore.run(apiKey, fn);
}

/**
 * リクエストスコープのAPIキーを取得する。
 * スコープ外（stdio経由の実行）では undefined を返す。
 */
export function getScopedApiKey(): string | undefined {
  return apiKeyStore.getStore();
}
