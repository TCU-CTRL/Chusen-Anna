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
  // ボタンを押した人。サーバー内のボタン操作なので member は必ずある
  const user = comp.member!.user;
  // Bot アカウントは抽選対象にしない
  if (user.bot) {
    return { ok: false, message: errorBotCannotJoin() };
  }

  // ボタンが置かれているサーバーとチャンネル（セッションの保存キー）
  const guildId = comp.guild_id!;
  const channelId = comp.channel_id;
  // このチャンネルのセッションを読む
  const session = await getSession(env.SESSIONS, guildId, channelId);
  // 終了済み・期限切れのセッションのボタンを押した場合
  if (session === null) {
    return { ok: false, message: errorSessionNotFound() };
  }

  // すでに参加しているかどうかで、次の動作（取り消し / 参加）が決まる
  const alreadyJoined = user.id in session.participants;
  // 参加済みなら取り消し、未参加なら参加。表示名はグローバル表示名 → ユーザー名の順で使う
  const updated = alreadyJoined
    ? await removeParticipant(env.SESSIONS, guildId, channelId, user.id)
    : await addParticipant(env.SESSIONS, guildId, channelId, user.id, user.global_name ?? user.username);

  // joined は「今回の操作で参加した」なら true、「取り消した」なら false
  return { ok: true, session: updated, joined: !alreadyJoined };
}

export async function handleJoinButtonOnSession(
  interaction: APIInteraction,
  env: Env,
  _ctx: ExecutionContext,
): Promise<Response> {
  // 参加 ⇄ 取り消しを切り替える
  const result = await toggleParticipation(interaction as APIMessageComponentInteraction, env);
  // 失敗したら本人にだけエラーを返す
  if (!result.ok) {
    return createEphemeralResponse(result.message);
  }

  // 更新後の参加者一覧で Embed を作り直す
  const { embeds, components } = buildSessionEmbed(result.session);
  // UpdateMessage（type 7）: ボタンが付いているメッセージ自体を書き換える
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
  // 参加 ⇄ 取り消しを切り替える
  const result = await toggleParticipation(interaction as APIMessageComponentInteraction, env);
  // 失敗したら本人にだけエラーを返す
  if (!result.ok) {
    return createEphemeralResponse(result.message);
  }

  // 抽選結果の Embed は書き換えず、本人にだけ結果を伝える
  return createEphemeralResponse(result.joined ? joinedMessage() : leftMessage());
}
