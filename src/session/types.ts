/**
 * 抽選セッションのデータ型
 *
 * セッションは「1 つのテキストチャンネルで行う 1 回の抽選会」を表し、
 * KV に JSON としてそのまま保存される（保存処理は sessionManager.ts）。
 */

/** 参加ボタンを押して抽選対象になった人 */
export interface Participant {
  userId: string;
  /** Embed に表示する名前（押した時点の表示名をそのまま保存する） */
  displayName: string;
  /** 参加した日時（ISO 8601） */
  joinedAt: string;
}

/** 1 チャンネル分の抽選セッション */
export interface Session {
  guildId: string;
  /** /tyusen_start を実行したテキストチャンネル。セッションの識別子を兼ねる */
  channelId: string;
  /** /tyusen_start を実行した人 */
  creatorId: string;
  /** セッション開始日時（ISO 8601） */
  createdAt: string;
  /**
   * 参加者一覧（userId → Participant）。
   * 参加を取り消すとここから消える。選出済みかどうかは pickedUserIds で判定する。
   */
  participants: Record<string, Participant>;
  /** 選出済みの userId（選ばれた順）。早め発表ボタンを押した人もここに入る */
  pickedUserIds: string[];
  /** セッション全体の発表時間（分）。/tyusen_pick の time 指定で抽選ごとに上書きできる */
  defaultTimeMinutes?: number;
  /** /tyusen_start 実行者がいた VC。結果 Embed に VC 名を出すために使う */
  voiceChannelId?: string;
}
