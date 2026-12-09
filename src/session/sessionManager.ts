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
  await kv.put(kvKey(session.guildId, session.channelId), JSON.stringify(session), {
    expirationTtl: SESSION_TTL_SECONDS,
  });
}

/** 更新系の前提として、セッションが無ければ例外を投げる */
async function requireSession(kv: KVNamespace, guildId: string, channelId: string): Promise<Session> {
  const session = await getSession(kv, guildId, channelId);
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
  await putSession(kv, session);
  return session;
}

/** セッションを取得する。無い（未開始・終了済み・期限切れ）場合は null */
export async function getSession(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
): Promise<Session | null> {
  return await kv.get(kvKey(guildId, channelId), { type: "json" }) as Session | null;
}

export async function addParticipant(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
  userId: string,
  displayName: string,
): Promise<Session> {
  const session = await requireSession(kv, guildId, channelId);
  const participant: Participant = {
    userId,
    displayName,
    joinedAt: new Date().toISOString(),
  };
  session.participants[userId] = participant;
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
  const session = await requireSession(kv, guildId, channelId);
  delete session.participants[userId];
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
  const session = await requireSession(kv, guildId, channelId);
  session.pickedUserIds.push(...userIds);
  await putSession(kv, session);
  return session;
}

export async function deleteSession(
  kv: KVNamespace,
  guildId: string,
  channelId: string,
): Promise<void> {
  await kv.delete(kvKey(guildId, channelId));
}
