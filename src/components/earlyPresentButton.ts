/**
 * 「早めに発表する」ボタンの処理
 *
 * 抽選を待たずに自分から発表したい人向け。押した人を
 * 1. 未参加なら参加者に加え（発表する = 参加とみなす）
 * 2. 選出済みにして以降の抽選対象から外し
 * 3. 全員に見える新規メッセージで「先に発表します」と告知する
 */

import type { APIInteraction, APIMessageComponentInteraction } from "discord-api-types/v10";
import type { Env } from "../config/env";
import { createEphemeralResponse, createPublicResponse } from "../utils/response";
import { getSession, addParticipant, markPicked } from "../session/sessionManager";
import {
  earlyPresentMessage,
  errorAlreadyPresenting,
  errorBotCannotPresent,
  errorSessionNotFound,
} from "../messages/annaMessages";

export async function handleEarlyPresentButton(
  interaction: APIInteraction,
  env: Env,
  _ctx: ExecutionContext,
): Promise<Response> {
  const comp = interaction as APIMessageComponentInteraction;
  // サーバー内のボタン操作なので member は必ずある
  const user = comp.member!.user;
  if (user.bot) {
    return createEphemeralResponse(errorBotCannotPresent());
  }

  const guildId = comp.guild_id!;
  const channelId = comp.channel_id;
  const session = await getSession(env.SESSIONS, guildId, channelId);
  if (session === null) {
    return createEphemeralResponse(errorSessionNotFound());
  }

  if (session.pickedUserIds.includes(user.id)) {
    return createEphemeralResponse(errorAlreadyPresenting());
  }

  if (!(user.id in session.participants)) {
    await addParticipant(env.SESSIONS, guildId, channelId, user.id, user.global_name ?? user.username);
  }
  await markPicked(env.SESSIONS, guildId, channelId, [user.id]);

  return createPublicResponse(earlyPresentMessage(user.id));
}
