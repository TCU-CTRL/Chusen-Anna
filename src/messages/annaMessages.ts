/**
 * アンナちゃんのセリフ集
 *
 * ユーザーに見える文言はすべてここに集める（口調をそろえて、まとめて直せるように）。
 * `<@userId>` は Discord のメンション記法で、表示時にユーザー名へ置き換わる。
 */

// ---------------------------------------------------------------------------
// 抽選・告知
// ---------------------------------------------------------------------------

/** 1 人を抽選したときの結果 */
export function successMessageSingle(userId: string): string {
  return (
    "🎲 抽選アンナちゃんの出番です！\n" +
    `どきどき……今回選ばれたのは、<@${userId}> さんです！\n` +
    "発表よろしくお願いします！"
  );
}

/** 複数人を抽選したときの結果 */
export function successMessageMultiple(userIds: string[]): string {
  const mentions = userIds.map((id) => `<@${id}> さん`).join("、");
  return (
    "🎲 抽選アンナちゃんの出番です！\n" +
    `今回選ばれたのは、${mentions}です！\n` +
    "順番に発表よろしくお願いします！"
  );
}

/** 早め発表ボタンを押した人の告知（全員に見える） */
export function earlyPresentMessage(userId: string): string {
  return (
    "🙋 早めに発表したい人がいるみたいです！\n" +
    `<@${userId}> さん、先に発表よろしくお願いします！`
  );
}

/** /tyusen_start で表示するセッション Embed の説明文 */
export function sessionStartMessage(): string {
  return "アンナちゃんの抽選タイム！参加する人はボタンを押してね！";
}

/** /tyusen_end で表示するサマリー Embed の説明文 */
export function sessionEndMessage(): string {
  return "抽選セッションが終了しました！おつかれさまでした！";
}

// ---------------------------------------------------------------------------
// 抽選結果メッセージ上の参加ボタンを押したときの返事（本人にだけ見える）
// ---------------------------------------------------------------------------

export function joinedMessage(): string {
  return "✅ 参加しました！次の抽選対象になります。";
}

export function leftMessage(): string {
  return "👋 参加を取り消しました。";
}

// ---------------------------------------------------------------------------
// エラー（すべて本人にだけ見える）
// ---------------------------------------------------------------------------

/** /tyusen_start: 実行者が VC にいない */
export function errorNotInVoiceChannel(): string {
  return (
    "あれれ？ まだVCに入っていないみたいです。\n" +
    "VCに参加してから `/tyusen_start` を実行してください。"
  );
}

/** /tyusen_pick: count が、まだ選ばれていない人数より多い */
export function errorCountTooLarge(availableCount: number): string {
  return (
    "その人数はちょっと多いみたいです。\n" +
    `今の抽選対象は ${availableCount} 人です。`
  );
}

/** /tyusen_pick: 参加者がいない、または全員選出済み */
export function errorAllPicked(): string {
  return (
    "全員がもう選出済みです！\n" +
    "新しいセッションを `/tyusen_start` で始めてください。"
  );
}

/** /tyusen_pick: セッションが無い */
export function errorNoSession(): string {
  return (
    "まだセッションが始まっていないみたいです。\n" +
    "まず `/tyusen_start` でセッションを開始してください。"
  );
}

/** /tyusen_end: セッションが無い */
export function errorNoSessionEnd(): string {
  return "現在アクティブなセッションがありません。";
}

/** ボタン: 押されたメッセージのセッションが終了済み・期限切れ */
export function errorSessionNotFound(): string {
  return "セッションが見つかりません。";
}

/** 参加ボタン: Bot アカウントが押した */
export function errorBotCannotJoin(): string {
  return "Bot アカウントは参加できません。";
}

/** 早め発表ボタン: Bot アカウントが押した */
export function errorBotCannotPresent(): string {
  return "Bot アカウントは発表できません。";
}

/** 早め発表ボタン: すでに選出済みの人が押した */
export function errorAlreadyPresenting(): string {
  return "あなたはすでに発表対象になっています。順番をお待ちください。";
}
