/**
 * Discord REST API の呼び出し
 *
 * Interaction への「最初の応答」は HTTP レスポンスで返す（utils/response.ts）。
 * それ以外の Discord とのやり取り（VC 状態の確認、followup の送信など）はここで行う。
 */

import type {
  APIVoiceState,
  RESTPostAPIInteractionFollowupJSONBody,
} from "discord-api-types/v10";

const DISCORD_API_BASE = "https://discord.com/api/v10";

function discordFetch(path: string, botToken: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${DISCORD_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bot ${botToken}`,
      ...(init.body !== undefined && { "Content-Type": "application/json" }),
    },
  });
}

function apiError(res: Response): Error {
  return new Error(`Discord API error: ${res.status} ${res.statusText}`);
}

/**
 * ユーザーが今いる VC の状態を取得する。VC にいなければ null（API は 404 を返す）。
 */
export async function getVoiceState(
  botToken: string,
  guildId: string,
  userId: string,
): Promise<APIVoiceState | null> {
  const res = await discordFetch(`/guilds/${guildId}/voice-states/${userId}`, botToken);

  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw apiError(res);
  }
  return (await res.json()) as APIVoiceState;
}

/**
 * チャンネル名を取得する。表示用なので、取得できなくても例外にせず ID を返す。
 */
export async function getChannelName(
  botToken: string,
  channelId: string,
): Promise<string> {
  const res = await discordFetch(`/channels/${channelId}`, botToken);

  if (!res.ok) {
    return channelId;
  }
  const data = (await res.json()) as { name?: string };
  return data.name ?? channelId;
}

/**
 * Deferred 応答（考え中…）のあとに、本文となるメッセージを送る。
 * interactionToken の有効期限は 15 分。
 */
export async function createFollowup(
  botToken: string,
  applicationId: string,
  interactionToken: string,
  body: RESTPostAPIInteractionFollowupJSONBody,
): Promise<void> {
  const res = await discordFetch(`/webhooks/${applicationId}/${interactionToken}`, botToken, {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw apiError(res);
  }
}
