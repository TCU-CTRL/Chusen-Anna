/**
 * 「参加する」ボタンの処理
 *
 * 押すたびに参加 ⇄ 取り消しを切り替える。どちらのボタンも KV の更新内容は同じで、
 * 違うのは Discord への返し方だけ:
 * - handleJoinButtonOnSession: 押されたセッション Embed を書き換えて参加者一覧を更新する
 * - handleJoinButtonOnResult:  抽選結果は書き換えず、本人にだけ「参加しました」と返す
 *
 * ボタンへの応答は 3 秒以内に返せる処理（KV の読み書きのみ）なので、Deferred は使わない。
 */

import { InteractionResponseType } from "discord-api-types/v10";
import type { APIInteraction, APIMessageComponentInteraction } from "discord-api-types/v10";
import type { Env } from "../config/env";
import type { Session } from "../session/types";
import { createJsonResponse, createEphemeralResponse } from "../utils/response";
import { getSession, addParticipant, removeParticipant } from "../session/sessionManager";
import { buildSessionEmbed } from "../embeds/sessionEmbed";
import {
  errorBotCannotJoin,
  errorSessionNotFound,
  joinedMessage,
  leftMessage,
} from "../messages/annaMessages";

type ToggleResult =
  | { ok: true; session: Session; joined: boolean }
  | { ok: false; message: string };

/** 参加 ⇄ 取り消しを切り替え、更新後のセッションを返す */
async function toggleParticipation(
  comp: APIMessageComponentInteraction,
  env: Env,
): Promise<ToggleResult> {
  // サーバー内のボタン操作なので member は必ずある
  const user = comp.member!.user;
  if (user.bot) {
    return { ok: false, message: errorBotCannotJoin() };
  }

  const guildId = comp.guild_id!;
  const channelId = comp.channel_id;
  const session = await getSession(env.SESSIONS, guildId, channelId);
  if (session === null) {
    return { ok: false, message: errorSessionNotFound() };
  }

  const alreadyJoined = user.id in session.participants;
  const updated = alreadyJoined
    ? await removeParticipant(env.SESSIONS, guildId, channelId, user.id)
    : await addParticipant(env.SESSIONS, guildId, channelId, user.id, user.global_name ?? user.username);

  return { ok: true, session: updated, joined: !alreadyJoined };
}

export async function handleJoinButtonOnSession(
  interaction: APIInteraction,
  env: Env,
  _ctx: ExecutionContext,
): Promise<Response> {
  const result = await toggleParticipation(interaction as APIMessageComponentInteraction, env);
  if (!result.ok) {
    return createEphemeralResponse(result.message);
  }

  // UpdateMessage（type 7）: ボタンが付いているメッセージ自体を書き換える
  const { embeds, components } = buildSessionEmbed(result.session);
  return createJsonResponse({
    type: InteractionResponseType.UpdateMessage,
    data: { embeds, components },
  });
}

export async function handleJoinButtonOnResult(
  interaction: APIInteraction,
  env: Env,
  _ctx: ExecutionContext,
): Promise<Response> {
  const result = await toggleParticipation(interaction as APIMessageComponentInteraction, env);
  if (!result.ok) {
    return createEphemeralResponse(result.message);
  }

  return createEphemeralResponse(result.joined ? joinedMessage() : leftMessage());
}
