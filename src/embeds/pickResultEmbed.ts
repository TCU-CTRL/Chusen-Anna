/**
 * /tyusen_pick の抽選結果 Embed
 */

import type { APIEmbed, APIEmbedField } from "discord-api-types/v10";
import type { Participant, Session } from "../session/types";
import {
  successMessageSingle,
  successMessageMultiple,
} from "../messages/annaMessages";
import { FOOTER, RESULT_COLOR } from "./theme";

/**
 * 抽選結果の Embed を作る。
 *
 * @param picked       今回選ばれた人
 * @param session      **今回の選出を記録する前**のセッション（残り人数の計算に使う）
 * @param vcName       表示用の VC 名
 * @param timeMinutes  発表時間（分）。指定するとカウントダウンを表示する
 */
export function buildPickResultEmbed(
  picked: Participant[],
  session: Session,
  vcName: string,
  timeMinutes?: number,
): APIEmbed {
  const description =
    picked.length === 1
      ? successMessageSingle(picked[0].userId)
      : successMessageMultiple(picked.map((p) => p.userId));

  const participantCount = Object.keys(session.participants).length;
  // session は今回の選出を含まないので、picked の分を自分で引く
  const remainingCount =
    participantCount - session.pickedUserIds.length - picked.length;

  const fields: APIEmbedField[] = [
    { name: "🔊 対象VC", value: vcName, inline: true },
    { name: "👥 参加表明人数", value: `${participantCount} 人`, inline: true },
    { name: "🎯 抽選人数", value: `${picked.length} 人`, inline: true },
    { name: "🕒 残り人数", value: `${remainingCount} 人`, inline: true },
  ];

  if (timeMinutes !== undefined && timeMinutes > 0) {
    // <t:UNIX秒:R> は Discord の相対時刻表示で、閲覧者側で「あと 3 分」のように自動更新される
    const deadlineUnixSeconds = Math.floor(Date.now() / 1000) + timeMinutes * 60;
    fields.push({
      name: "⏱ 発表時間",
      value: `${timeMinutes} 分（終了予定: <t:${deadlineUnixSeconds}:R>）`,
      inline: true,
    });
  }

  return {
    title: "🎲 抽選アンナちゃん 結果発表",
    description,
    fields,
    footer: FOOTER,
    timestamp: new Date().toISOString(),
    color: RESULT_COLOR,
  };
}
