/**
 * /tyusen_pick [count:人数] [time:分] — 参加者から抽選する
 *
 * まだ選ばれていない参加者から count 人（省略時 1 人）を選び、選出済みとして記録して、
 * 結果 Embed を送る。結果には参加ボタンを付け直し、チャットが流れても
 * 最新のメッセージから参加・早め発表ができるようにする。
 *
 * VC 名の取得で Discord API を呼ぶため、/tyusen_start と同じく Deferred 応答 + followup で返す。
 */

import type { APIChatInputApplicationCommandInteraction, APIInteraction } from "discord-api-types/v10";
import type { Env } from "../config/env";
import { createDeferredResponse } from "../utils/response";
import { getChannelName } from "../discord/api";
import { getSession, markPicked } from "../session/sessionManager";
import { drawWinners } from "../session/draw";
import { buildPickResultEmbed } from "../embeds/pickResultEmbed";
import { buildSessionButtons, JOIN_ON_RESULT_CUSTOM_ID } from "../components/sessionButtons";
import { errorNoSession, errorAllPicked, errorCountTooLarge } from "../messages/annaMessages";
import { getIntegerOption, sendEphemeralFollowup, sendFollowup } from "./options";

export async function handleTyusenPick(
  interaction: APIInteraction,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const cmd = interaction as APIChatInputApplicationCommandInteraction;
  // コマンドはサーバー専用で登録しているので guild_id は必ずある
  const guildId = cmd.guild_id!;
  const channelId = cmd.channel_id;
  const count = getIntegerOption(cmd, "count") ?? 1;
  const timeOverride = getIntegerOption(cmd, "time");

  // 注意: ここで例外が起きると followup が送られず、Discord 上は「考え中…」のまま止まる
  ctx.waitUntil((async () => {
    const session = await getSession(env.SESSIONS, guildId, channelId);
    if (session === null) {
      await sendEphemeralFollowup(env, cmd.token, errorNoSession());
      return;
    }

    const result = drawWinners(session, count);
    if (!result.ok) {
      const message = result.reason === "all-picked"
        ? errorAllPicked()
        : errorCountTooLarge(result.remaining);
      await sendEphemeralFollowup(env, cmd.token, message);
      return;
    }

    await markPicked(env.SESSIONS, guildId, channelId, result.winners.map((p) => p.userId));

    const vcName = session.voiceChannelId
      ? await getChannelName(env.DISCORD_TOKEN, session.voiceChannelId)
      : "VC";
    // 発表時間は「このコマンドの time 指定」>「/tyusen_start の time 指定」の順で優先
    const timeMinutes = timeOverride ?? session.defaultTimeMinutes;

    await sendFollowup(env, cmd.token, {
      // session は markPicked 前のものを渡す（残り人数の計算がそれを前提にしている）
      embeds: [buildPickResultEmbed(result.winners, session, vcName, timeMinutes)],
      components: [buildSessionButtons(JOIN_ON_RESULT_CUSTOM_ID)],
    });
  })());

  return createDeferredResponse();
}
