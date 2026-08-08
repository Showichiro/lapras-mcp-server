/**
 * ツール結果の `_meta` に載せるキー。サーバーとビューの両方から参照する。
 *
 * `_meta` はモデルのコンテキストに載らないので、コンテキスト長を圧迫するが
 * 描画には要る値（署名付きの画像URLなど）の受け渡しに使う。
 */
export const JOB_IMAGES_META_KEY = "lapras.com/job-images";
