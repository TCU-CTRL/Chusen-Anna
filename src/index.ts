/**
 * Cloudflare Worker のエントリーポイント
 *
 * この Bot は常駐プロセスを持たない。Discord はコマンド実行やボタン操作のたびに
 * この Worker の URL（Developer Portal の Interactions Endpoint URL）へ POST し、
 * Worker はその HTTP レスポンスで応答する。
 *
 * 処理の流れ: 署名検証 → PING なら PONG → router.ts で各ハンドラへ振り分け
 */

import { verifyKey } from "discord-interactions";
import { InteractionType, InteractionResponseType } from "discord-api-types/v10";
import type { APIInteraction } from "discord-api-types/v10";
import type { Env } from "./config/env";
import { registerCommand, registerComponent, routeInteraction } from "./router";
import { createJsonResponse } from "./utils/response";
import { handleTyusenStart } from "./commands/tyusenStart";
import { handleTyusenPick } from "./commands/tyusenPick";
import { handleTyusenEnd } from "./commands/tyusenEnd";
import { handleJoinButtonOnSession, handleJoinButtonOnResult } from "./components/joinButton";
import { handleEarlyPresentButton } from "./components/earlyPresentButton";
import {
  JOIN_ON_SESSION_CUSTOM_ID,
  JOIN_ON_RESULT_CUSTOM_ID,
  PRESENT_EARLY_CUSTOM_ID,
} from "./components/sessionButtons";

// コマンド名は scripts/register-commands.ts で Discord に登録した名前と一致させること
registerCommand("tyusen_start", handleTyusenStart);
registerCommand("tyusen_pick", handleTyusenPick);
registerCommand("tyusen_end", handleTyusenEnd);

registerComponent(JOIN_ON_SESSION_CUSTOM_ID, handleJoinButtonOnSession);
registerComponent(JOIN_ON_RESULT_CUSTOM_ID, handleJoinButtonOnResult);
registerComponent(PRESENT_EARLY_CUSTOM_ID, handleEarlyPresentButton);

export type { Env };

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    // Discord 以外からのリクエストを弾くため、Ed25519 署名を必ず検証する。
    // 検証しないと Discord がエンドポイント登録を拒否し、定期的な抜き打ち検査でも無効化される。
    // 署名は生のボディに対して計算されるので、JSON.parse より前にテキストのまま読む。
    const body = await request.text();
    const signature = request.headers.get("X-Signature-Ed25519");
    const timestamp = request.headers.get("X-Signature-Timestamp");

    if (!signature || !timestamp) {
      return new Response("Missing signature headers", { status: 401 });
    }

    const isValid = await verifyKey(body, signature, timestamp, env.DISCORD_PUBLIC_KEY);
    if (!isValid) {
      return new Response("Invalid request signature", { status: 401 });
    }

    const interaction: APIInteraction = JSON.parse(body);

    // PING は Discord がエンドポイントの生存確認に送ってくるもの
    if (interaction.type === InteractionType.Ping) {
      return createJsonResponse({ type: InteractionResponseType.Pong });
    }

    return routeInteraction(interaction, env, ctx);
  },
};
