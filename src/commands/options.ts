/**
 * スラッシュコマンドの共通処理（オプションの読み取り、followup の送信）
 */

import { ApplicationCommandOptionType, MessageFlags } from "discord-api-types/v10";
import type {
  APIChatInputApplicationCommandInteraction,
  RESTPostAPIInteractionFollowupJSONBody,
} from "discord-api-types/v10";
import type { Env } from "../config/env";
import { createFollowup } from "../discord/api";

/**
 * 整数オプション（例: `/tyusen_pick count:3` の count）の値を返す。
 * 省略されていれば undefined。
 */
export function getIntegerOption(
  cmd: APIChatInputApplicationCommandInteraction,
  name: string,
): number | undefined {
  const option = cmd.data.options?.find((o) => o.name === name);
  return option?.type === ApplicationCommandOptionType.Integer ? option.value : undefined;
}

/** Deferred 応答のあとに、本文となるメッセージを送る */
export function sendFollowup(
  env: Env,
  interactionToken: string,
  body: RESTPostAPIInteractionFollowupJSONBody,
): Promise<void> {
  return createFollowup(env.DISCORD_TOKEN, env.DISCORD_APPLICATION_ID, interactionToken, body);
}

/** Deferred 応答のあとに、実行者にだけ見えるエラーを送る */
export function sendEphemeralFollowup(
  env: Env,
  interactionToken: string,
  content: string,
): Promise<void> {
  return sendFollowup(env, interactionToken, { content, flags: MessageFlags.Ephemeral });
}
