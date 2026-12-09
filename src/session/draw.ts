/**
 * 抽選ルール（純粋関数）
 *
 * 「誰が抽選対象か」「抽選できる状態か」の判定をここに集める。
 * KV や Discord API には触れないので、コマンドハンドラと切り離してテストできる。
 */

import type { Participant, Session } from "./types";
import { pickRandom } from "../utils/pickRandom";

export type DrawResult =
  | { ok: true; winners: Participant[] }
  /** 参加者がいない、または全員選出済み */
  | { ok: false; reason: "all-picked" }
  /** 指定人数が、まだ選ばれていない人数（remaining）を超えている */
  | { ok: false; reason: "count-too-large"; remaining: number };

/** 参加者のうち、まだ選ばれていない人を返す */
export function getUnpickedParticipants(session: Session): Participant[] {
  const picked = new Set(session.pickedUserIds);
  return Object.values(session.participants).filter((p) => !picked.has(p.userId));
}

/**
 * まだ選ばれていない参加者から count 人を重複なしで選ぶ。
 * セッション自体は変更しない（選出済みとして保存するのは呼び出し側の責任）。
 */
export function drawWinners(session: Session, count: number): DrawResult {
  const candidates = getUnpickedParticipants(session);

  if (candidates.length === 0) {
    return { ok: false, reason: "all-picked" };
  }
  if (count > candidates.length) {
    return { ok: false, reason: "count-too-large", remaining: candidates.length };
  }
  return { ok: true, winners: pickRandom(candidates, count) };
}
