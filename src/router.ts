/**
 * Interaction の振り分け
 *
 * Discord から届く Interaction を、種類ごとに登録済みのハンドラへ渡す。
 * - スラッシュコマンド: コマンド名（例: "tyusen_start"）で探す
 * - ボタン:             custom_id（例: "tyusen_join"）で探す
 * 登録は index.ts で行う。
 */

import { InteractionType } from "discord-api-types/v10";
import type {
  APIInteraction,
  APIChatInputApplicationCommandInteraction,
  APIMessageComponentInteraction,
} from "discord-api-types/v10";
import type { Env } from "./config/env";
import { createEphemeralResponse } from "./utils/response";

/** 各コマンド・ボタンの処理。戻り値の Response がそのまま Discord への応答になる */
export type InteractionHandler = (
  interaction: APIInteraction,
  env: Env,
  ctx: ExecutionContext,
) => Promise<Response>;

const commandHandlers = new Map<string, InteractionHandler>();
const componentHandlers = new Map<string, InteractionHandler>();

export function registerCommand(name: string, handler: InteractionHandler): void {
  commandHandlers.set(name, handler);
}

export function registerComponent(customId: string, handler: InteractionHandler): void {
  componentHandlers.set(customId, handler);
}

export async function routeInteraction(
  interaction: APIInteraction,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  // Interaction の種類（コマンド / ボタン / その他）で分岐する
  switch (interaction.type) {
    case InteractionType.ApplicationCommand: {
      // 実行されたコマンド名（例: "tyusen_pick"）を取り出す
      const name = (interaction as APIChatInputApplicationCommandInteraction).data.name;
      // コマンド名に対応するハンドラを探す
      const handler = commandHandlers.get(name);
      // 登録されていないコマンド（Discord 側の登録と食い違っている）ならエラーを返す
      if (!handler) {
        return createEphemeralResponse(`Unknown command: ${name}`);
      }
      // 見つかったハンドラに処理を任せる
      return handler(interaction, env, ctx);
    }

    case InteractionType.MessageComponent: {
      // 押されたボタンの custom_id を取り出す
      const customId = (interaction as APIMessageComponentInteraction).data.custom_id;
      // custom_id に対応するハンドラを探す
      const handler = componentHandlers.get(customId);
      // 知らない custom_id（古いバージョンのボタンなど）ならエラーを返す
      if (!handler) {
        return createEphemeralResponse(`Unknown component: ${customId}`);
      }
      // 見つかったハンドラに処理を任せる
      return handler(interaction, env, ctx);
    }

    default:
      // オートコンプリートなど、この Bot が使っていない種類
      return createEphemeralResponse("Unsupported interaction type");
  }
}
