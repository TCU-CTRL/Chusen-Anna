/**
 * /tyusen_start [time:分] — 抽選セッションを開始する
 *
 * 実行者が VC にいることを確認し、このチャンネルに新しいセッションを作って、
 * 参加ボタン付きの Embed を送る。同じチャンネルに既存セッションがあれば作り直す。
 *
 * VC の確認で Discord API を呼ぶため 3 秒を超えるおそれがある。
 * そこで先に Deferred 応答（考え中…）を返し、本処理は ctx.waitUntil で
 * レスポンス送信後も続けて、結果を followup で送る。
 */

import type { APIChatInputApplicationCommandInteraction, APIInteraction } from "discord-api-types/v10";
import type { Env } from "../config/env";
import { createDeferredResponse } from "../utils/response";
import { getVoiceState } from "../discord/api";
import { createSession } from "../session/sessionManager";
import { buildSessionEmbed } from "../embeds/sessionEmbed";
import { errorNotInVoiceChannel } from "../messages/annaMessages";
import { getIntegerOption, sendEphemeralFollowup, sendFollowup } from "./options";

export async function handleTyusenStart(
  interaction: APIInteraction,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const cmd = interaction as APIChatInputApplicationCommandInteraction;
  // コマンドはサーバー専用で登録しているので guild_id / member は必ずある
  const guildId = cmd.guild_id!;
  const channelId = cmd.channel_id;
  const userId = cmd.member!.user.id;
  const defaultTimeMinutes = getIntegerOption(cmd, "time");

  // 注意: ここで例外が起きると followup が送られず、Discord 上は「考え中…」のまま止まる
  ctx.waitUntil((async () => {
    const voiceState = await getVoiceState(env.DISCORD_TOKEN, guildId, userId);
    if (voiceState === null) {
      await sendEphemeralFollowup(env, cmd.token, errorNotInVoiceChannel());
      return;
    }

    const session = await createSession(
      env.SESSIONS, guildId, channelId, userId, defaultTimeMinutes, voiceState.channel_id ?? undefined,
    );
    await sendFollowup(env, cmd.token, buildSessionEmbed(session));
  })());

  return createDeferredResponse();
}
