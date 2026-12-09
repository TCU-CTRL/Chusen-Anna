/**
 * セッション Embed
 *
 * - buildSessionEmbed:        受付中の Embed（/tyusen_start で送り、参加ボタンのたびに書き換える）
 * - buildSessionSummaryEmbed: 終了時のサマリー Embed（/tyusen_end）
 */

import type {
  APIActionRowComponent,
  APIButtonComponentWithCustomId,
  APIEmbed,
  APIEmbedField,
} from "discord-api-types/v10";
import type { Session } from "../session/types";
import { sessionEndMessage, sessionStartMessage } from "../messages/annaMessages";
import { buildSessionButtons } from "../components/sessionButtons";
import { FOOTER, RESULT_COLOR, SESSION_COLOR } from "./theme";

export interface SessionEmbedResult {
  embeds: APIEmbed[];
  components: APIActionRowComponent<APIButtonComponentWithCustomId>[];
}

/** 参加者を 1 行ずつ並べる。選出済みは ✅、未選出は 🙋 */
function formatParticipantList(session: Session): string {
  const participants = Object.values(session.participants);
  if (participants.length === 0) {
    return "まだ誰も参加していません";
  }
  return participants
    .map((p) => {
      const icon = session.pickedUserIds.includes(p.userId) ? "✅" : "🙋";
      return `${icon} ${p.displayName}`;
    })
    .join("\n");
}

/** 受付中のセッション Embed と、参加・早め発表ボタンを作る */
export function buildSessionEmbed(session: Session): SessionEmbedResult {
  const participantCount = Object.keys(session.participants).length;

  const fields: APIEmbedField[] = [
    { name: "📋 参加者一覧", value: formatParticipantList(session), inline: false },
    { name: "👥 参加者数", value: `${participantCount} 人`, inline: true },
  ];

  if (session.defaultTimeMinutes !== undefined && session.defaultTimeMinutes > 0) {
    fields.push({
      name: "⏱ 発表時間",
      value: `${session.defaultTimeMinutes} 分`,
      inline: true,
    });
  }

  const embed: APIEmbed = {
    title: "🎲 抽選アンナちゃん セッション",
    description: sessionStartMessage(),
    fields,
    footer: FOOTER,
    timestamp: session.createdAt,
    color: SESSION_COLOR,
  };

  return {
    embeds: [embed],
    components: [buildSessionButtons()],
  };
}

/** 終了時のサマリー Embed を作る */
export function buildSessionSummaryEmbed(session: Session): APIEmbed {
  const participantCount = Object.keys(session.participants).length;
  const pickedCount = session.pickedUserIds.length;

  // 選出後に参加を取り消した人は participants に居ないので、ID をそのまま出す
  const pickedNames = session.pickedUserIds
    .map((id) => session.participants[id]?.displayName ?? id)
    .join("、");

  const fields: APIEmbedField[] = [
    { name: "🏆 選出メンバー", value: pickedNames || "なし", inline: false },
    { name: "👥 抽選対象人数", value: `${participantCount} 人`, inline: true },
    { name: "🎯 選出人数", value: `${pickedCount} 人`, inline: true },
  ];

  return {
    title: "🎲 抽選アンナちゃん 結果発表",
    description: sessionEndMessage(),
    fields,
    footer: FOOTER,
    timestamp: new Date().toISOString(),
    color: RESULT_COLOR,
  };
}
