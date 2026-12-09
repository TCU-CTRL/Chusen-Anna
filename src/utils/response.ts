/**
 * Discord へ返す Interaction レスポンスの組み立て
 *
 * Discord はリクエストから 3 秒以内にレスポンスを受け取れないと失敗扱いにする。
 * ここで作るレスポンスは、すべて Worker の fetch ハンドラから直接返すもの。
 * 3 秒を超えそうな処理は createDeferredResponse で先に返し、本文は後から
 * followup（discord/api.ts の createFollowup）で送る。
 */

import { InteractionResponseType, MessageFlags } from "discord-api-types/v10";
import type { APIInteractionResponse } from "discord-api-types/v10";

export function createJsonResponse(
  body: APIInteractionResponse,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * 「考え中…」を表示させる応答（type 5）。
 * これを返したあと、15 分以内なら followup で本文を送れる。
 */
export function createDeferredResponse(): Response {
  return createJsonResponse({
    type: InteractionResponseType.DeferredChannelMessageWithSource,
  });
}

/**
 * 操作した本人にだけ見える新規メッセージ（ephemeral）。
 * エラー通知や、既存メッセージを書き換えたくないときのフィードバックに使う。
 */
export function createEphemeralResponse(message: string): Response {
  return createJsonResponse({
    type: InteractionResponseType.ChannelMessageWithSource,
    data: {
      content: message,
      flags: MessageFlags.Ephemeral,
    },
  });
}

/**
 * チャンネルの全員に見える新規メッセージ。
 * ボタンが付いた既存メッセージは書き換えずに、別メッセージで告知したいときに使う。
 */
export function createPublicResponse(message: string): Response {
  return createJsonResponse({
    type: InteractionResponseType.ChannelMessageWithSource,
    data: {
      content: message,
    },
  });
}
