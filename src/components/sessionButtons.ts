/**
 * セッション操作ボタン（「参加する」「早めに発表する」）の定義
 *
 * custom_id はボタンを押したときに Discord から送られてくる識別子で、
 * router.ts はこの値で処理を振り分ける。
 * 投稿済みメッセージのボタンにはこの値が埋め込まれたまま残るので、文字列は変更しないこと。
 *
 * 参加ボタンは置かれる場所によって custom_id を使い分ける:
 * - セッション Embed 上:     押すと Embed 自体を書き換えて参加者一覧を更新する
 * - 抽選結果メッセージ上:    結果を書き換えないよう、本人にだけ返事をする
 *   （抽選のたびにボタンを再掲して、チャットが流れても最新位置から参加できるようにしている）
 */

import {
  ButtonStyle,
  ComponentType,
  type APIActionRowComponent,
  type APIButtonComponentWithCustomId,
} from "discord-api-types/v10";

/** セッション Embed 上の参加ボタン */
export const JOIN_ON_SESSION_CUSTOM_ID = "tyusen_join";
/** 抽選結果メッセージ上の参加ボタン */
export const JOIN_ON_RESULT_CUSTOM_ID = "tyusen_join_pick";
/** 早め発表ボタン（どこに置かれても同じ動作） */
export const PRESENT_EARLY_CUSTOM_ID = "tyusen_present_early";

/**
 * 参加ボタンと早め発表ボタンを横に並べた行を作る。
 * @param joinCustomId 参加ボタンの custom_id（置く場所に応じて上の定数から選ぶ）
 */
export function buildSessionButtons(
  joinCustomId: string = JOIN_ON_SESSION_CUSTOM_ID,
): APIActionRowComponent<APIButtonComponentWithCustomId> {
  return {
    type: ComponentType.ActionRow,
    components: [
      {
        type: ComponentType.Button,
        style: ButtonStyle.Primary,
        label: "参加する",
        custom_id: joinCustomId,
      },
      {
        type: ComponentType.Button,
        style: ButtonStyle.Secondary,
        label: "早めに発表する",
        custom_id: PRESENT_EARLY_CUSTOM_ID,
      },
    ],
  };
}
