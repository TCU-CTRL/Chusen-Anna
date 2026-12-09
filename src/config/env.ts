/**
 * Worker に渡される環境変数とバインディング
 *
 * - DISCORD_* は `wrangler secret put` で登録する（リポジトリには置かない）
 * - SESSIONS は wrangler.toml の [[kv_namespaces]] で紐づける
 */
export interface Env {
  /** Discord からのリクエストの署名検証に使う公開鍵 */
  DISCORD_PUBLIC_KEY: string;

  /** Discord REST API を呼ぶための Bot トークン */
  DISCORD_TOKEN: string;

  /** Discord アプリケーション ID（followup の送信先 URL に使う） */
  DISCORD_APPLICATION_ID: string;

  /** コマンドを登録するサーバー ID（Worker 本体では未使用。登録スクリプトが使う） */
  DISCORD_GUILD_ID: string;

  /** セッションを保存する KV */
  SESSIONS: KVNamespace;
}
