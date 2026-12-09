/**
 * セッションの保存・取得（Cloudflare KV）
 *
 * - キーは `session:{guildId}:{channelId}`。チャンネルごとにセッションは 1 つだけ。
 * - 書き込むたびに TTL を延長する。最後の操作から SESSION_TTL_SECONDS 経つと
 *   KV が自動で削除するので、/tyusen_end を忘れても残り続けない。
 *
 * 注意: 更新系は「読む → 書き換える → 丸ごと書き戻す」方式で、KV には
 * トランザクションがない。ほぼ同時に 2 人がボタンを押すと、片方の更新が
 * 上書きされて消えることがある（部活規模の利用では許容している）。
 */

import type { Session, Participant } from "./types";

const SESSION_TTL_SECONDS = 4 * 60 * 60;

function kvKey(guildId: string, channelId: string): string {
  return `session:${guildId}:${channelId}`;
}

async function putSession(kv: KVNamespace, session: Session): Promise<void> {
  // セッションを JSON 文字列にして保存する。expirationTtl で「今から 4 時間後に自動削除」を設定し直す
  await kv.put(kvKey(session.guildId, session.channelId), JSON.stringify(session), {
    expirationTtl: SESSION_TTL_SECONDS,
  });
}

/** 更新系の前提として、セッションが無ければ例外を投げる */
async function requireSession(kv: KVNamespace, guildId: string, channelId: string): Promise<Session> {
  const session = await getSession(kv, guildId, channelId);
  // 呼び出し側で存在確認済みのはずなので、無ければプログラムの誤りとして例外にする
  if (session === null) {
    throw new Error(`Session not found: ${kvKey(guildId, channelId)}`);
  }
  return session;
}

/** 新しいセッションを作る。同じチャンネルに既存セッションがあれば上書きされる */
export async function createSession(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
  creatorId: string,
  defaultTimeMinutes?: number,
  voiceChannelId?: string,
): Promise<Session> {
  // 参加者 0 人・選出済み 0 人の空のセッションを組み立てる
  const session: Session = {
    guildId,
    channelId,
    creatorId,
    createdAt: new Date().toISOString(),
    participants: {},
    pickedUserIds: [],
    defaultTimeMinutes,
    voiceChannelId,
  };
  // 同じキーに put するので、既存セッションはこれで丸ごと置き換わる
  await putSession(kv, session);
  return session;
}

/** セッションを取得する。無い（未開始・終了済み・期限切れ）場合は null */
export async function getSession(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
): Promise<Session | null> {
  // type: "json" を指定すると、KV が JSON.parse 済みのオブジェクトを返す（キーが無ければ null）
  return await kv.get(kvKey(guildId, channelId), { type: "json" }) as Session | null;
}

export async function addParticipant(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
  userId: string,
  displayName: string,
): Promise<Session> {
  // 1. 最新のセッションを読む
  const session = await requireSession(kv, guildId, channelId);
  // 2. 参加者情報を作る
  const participant: Participant = {
    userId,
    displayName,
    joinedAt: new Date().toISOString(),
  };
  // 3. userId をキーにして追加する（同じ人が再追加されても 1 人分のまま）
  session.participants[userId] = participant;
  // 4. セッション全体を書き戻す
  await putSession(kv, session);
  return session;
}

/**
 * 参加を取り消す。
 * 選出済みの人が取り消しても pickedUserIds からは消さない（選出記録は残す）。
 */
export async function removeParticipant(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
  userId: string,
): Promise<Session> {
  // 最新のセッションを読む
  const session = await requireSession(kv, guildId, channelId);
  // 参加者一覧から本人を消す（もともと居なければ何も起きない）
  delete session.participants[userId];
  // セッション全体を書き戻す
  await putSession(kv, session);
  return session;
}

/** 選出済みとして記録し、以降の抽選対象から外す */
export async function markPicked(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
  userIds: string[],
): Promise<Session> {
  // 最新のセッションを読む
  const session = await requireSession(kv, guildId, channelId);
  // 選ばれた順を保つため、末尾に追加する
  session.pickedUserIds.push(...userIds);
  // セッション全体を書き戻す
  await putSession(kv, session);
  return session;
}

export async function deleteSession(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
): Promise<void> {
  // キーごと削除する（無いキーを消してもエラーにはならない）
  await kv.delete(kvKey(guildId, channelId));
}
