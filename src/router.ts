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
  switch (interaction.type) {
    case InteractionType.ApplicationCommand: {
      const name = (interaction as APIChatInputApplicationCommandInteraction).data.name;
      const handler = commandHandlers.get(name);
      if (!handler) {
        return createEphemeralResponse(`Unknown command: ${name}`);
      }
      return handler(interaction, env, ctx);
    }

    case InteractionType.MessageComponent: {
      const customId = (interaction as APIMessageComponentInteraction).data.custom_id;
      const handler = componentHandlers.get(customId);
      if (!handler) {
        return createEphemeralResponse(`Unknown component: ${customId}`);
      }
      return handler(interaction, env, ctx);
    }

    default:
      return createEphemeralResponse("Unsupported interaction type");
  }
}
