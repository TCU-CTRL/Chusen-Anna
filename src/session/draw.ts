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
  // 選出済み ID を Set にする（includes で毎回配列を走査するより速く判定できる）
  const picked = new Set(session.pickedUserIds);
  // 参加者全員から、選出済み Set に含まれない人だけを残す
  return Object.values(session.participants).filter((p) => !picked.has(p.userId));
}

/**
 * まだ選ばれていない参加者から count 人を重複なしで選ぶ。
 * セッション自体は変更しない（選出済みとして保存するのは呼び出し側の責任）。
 */
export function drawWinners(session: Session, count: number): DrawResult {
  // 抽選の候補 = まだ選ばれていない参加者
  const candidates = getUnpickedParticipants(session);

  // 候補が 0 人なら抽選できない（誰も参加していない場合もここに入る）
  if (candidates.length === 0) {
    return { ok: false, reason: "all-picked" };
  }
  // 選ぶ人数が候補より多いと重複なしで選べないので、残り人数を添えて失敗を返す
  if (count > candidates.length) {
    return { ok: false, reason: "count-too-large", remaining: candidates.length };
  }
  // 候補から count 人をランダムに選んで成功を返す
  return { ok: true, winners: pickRandom(candidates, count) };
}
