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
  // router がボタン操作と判定済みなので、ボタン用の型として扱う
  const comp = interaction as APIMessageComponentInteraction;
  // ボタンを押した人。サーバー内のボタン操作なので member は必ずある
  const user = comp.member!.user;
  // Bot アカウントは発表者にしない
  if (user.bot) {
    return createEphemeralResponse(errorBotCannotPresent());
  }

  // ボタンが置かれているサーバーとチャンネル（セッションの保存キー）
  const guildId = comp.guild_id!;
  const channelId = comp.channel_id;
  // このチャンネルのセッションを読む
  const session = await getSession(env.SESSIONS, guildId, channelId);
  // 終了済み・期限切れのセッションのボタンを押した場合
  if (session === null) {
    return createEphemeralResponse(errorSessionNotFound());
  }

  // すでに選出済み（抽選で選ばれた、または早め発表済み）なら二重登録しない
  if (session.pickedUserIds.includes(user.id)) {
    return createEphemeralResponse(errorAlreadyPresenting());
  }

  // 未参加なら先に参加者へ加える（終了サマリーに名前を出すため）
  if (!(user.id in session.participants)) {
    await addParticipant(env.SESSIONS, guildId, channelId, user.id, user.global_name ?? user.username);
  }
  // 選出済みにして、以降の抽選で選ばれないようにする
  await markPicked(env.SESSIONS, guildId, channelId, [user.id]);

  // 既存メッセージは書き換えず、新しいメッセージで全員に告知する
  return createPublicResponse(earlyPresentMessage(user.id));
}
