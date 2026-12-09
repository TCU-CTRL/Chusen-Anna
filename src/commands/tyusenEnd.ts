/**
 * /tyusen_end — 抽選セッションを終了する
 *
 * 選出結果のサマリーを全員に見えるメッセージで送り、セッションを削除する。
 * KV の読み書きだけで 3 秒以内に終わるので、Deferred は使わず直接応答する。
 */

import { InteractionResponseType } from "discord-api-types/v10";
import type { APIChatInputApplicationCommandInteraction, APIInteraction } from "discord-api-types/v10";
import type { Env } from "../config/env";
import { createJsonResponse, createEphemeralResponse } from "../utils/response";
import { getSession, deleteSession } from "../session/sessionManager";
import { buildSessionSummaryEmbed } from "../embeds/sessionEmbed";
import { errorNoSessionEnd } from "../messages/annaMessages";

export async function handleTyusenEnd(
  interaction: APIInteraction,
  env: Env,
  _ctx: ExecutionContext,
): Promise<Response> {
  // router がコマンドと判定済みなので、コマンド用の型として扱う
  const cmd = interaction as APIChatInputApplicationCommandInteraction;
  // コマンドはサーバー専用で登録しているので guild_id は必ずある
  const guildId = cmd.guild_id!;
  // コマンドを打ったテキストチャンネル（セッションの保存キー）
  const channelId = cmd.channel_id;

  // このチャンネルのセッションを読む
  const session = await getSession(env.SESSIONS, guildId, channelId);
  // セッションが無ければ本人にだけエラーを返す
  if (session === null) {
    return createEphemeralResponse(errorNoSessionEnd());
  }

  // KV からセッションを消す（サマリーは読み込み済みの session から作るので消しても問題ない）
  await deleteSession(env.SESSIONS, guildId, channelId);

  // 結果サマリーを全員に見えるメッセージで返す
  return createJsonResponse({
    type: InteractionResponseType.ChannelMessageWithSource,
    data: { embeds: [buildSessionSummaryEmbed(session)] },
  });
}
