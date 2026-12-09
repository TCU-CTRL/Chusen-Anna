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
  // 指定されたオプション一覧から、名前が一致するものを探す（オプションが 1 つも無ければ undefined）
  const option = cmd.data.options?.find((o) => o.name === name);
  // 整数型のときだけ値を返す（型で絞り込むことで value が number だと確定する）
  return option?.type === ApplicationCommandOptionType.Integer ? option.value : undefined;
}

/** Deferred 応答のあとに、本文となるメッセージを送る */
export function sendFollowup(
  env: Env,
  interactionToken: string,
  body: RESTPostAPIInteractionFollowupJSONBody,
): Promise<void> {
  // 毎回同じ Bot トークンとアプリ ID を渡す手間を省くラッパー
  return createFollowup(env.DISCORD_TOKEN, env.DISCORD_APPLICATION_ID, interactionToken, body);
}

/** Deferred 応答のあとに、実行者にだけ見えるエラーを送る */
export function sendEphemeralFollowup(
  env: Env,
  interactionToken: string,
  content: string,
): Promise<void> {
  // Ephemeral フラグを付けると、コマンドを打った本人にだけ表示される
  return sendFollowup(env, interactionToken, { content, flags: MessageFlags.Ephemeral });
}
