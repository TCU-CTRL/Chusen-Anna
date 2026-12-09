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
  // ベース URL にパスをつなげてリクエストする
  return fetch(`${DISCORD_API_BASE}${path}`, {
    // method や body など、呼び出し側の指定をそのまま使う
    ...init,
    headers: {
      // Bot として認証する
      Authorization: `Bot ${botToken}`,
      // ボディを送るときだけ JSON であることを伝える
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
  // サーバー内でのユーザーの VC 状態を問い合わせる
  const res = await discordFetch(`/guilds/${guildId}/voice-states/${userId}`, botToken);

  // 404 = VC に入っていない（エラーではなく「いない」という答え）
  if (res.status === 404) {
    return null;
  }
  // それ以外の失敗（権限不足など）は本当のエラー
  if (!res.ok) {
    throw apiError(res);
  }
  // 成功したら VC 状態（channel_id などを含む）を返す
  return (await res.json()) as APIVoiceState;
}

/**
 * チャンネル名を取得する。表示用なので、取得できなくても例外にせず ID を返す。
 */
export async function getChannelName(
  botToken: string,
  channelId: string,
): Promise<string> {
  // チャンネル情報を問い合わせる
  const res = await discordFetch(`/channels/${channelId}`, botToken);

  // 取れなくても抽選は続けたいので、ID をそのまま表示名にする
  if (!res.ok) {
    return channelId;
  }
  // レスポンスから name だけを取り出す（無ければ ID を使う）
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
  // Interaction ごとに発行された Webhook へ、メッセージ本文を POST する
  const res = await discordFetch(`/webhooks/${applicationId}/${interactionToken}`, botToken, {
    method: "POST",
    body: JSON.stringify(body),
  });

  // 送れなかったら例外にする（呼び出し元で「考え中…」のまま止まる原因になる）
  if (!res.ok) {
    throw apiError(res);
  }
}
