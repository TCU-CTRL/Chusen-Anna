/**
 * candidates から count 人を重複なしでランダムに選ぶ。入力配列は変更しない。
 *
 * 部分 Fisher-Yates シャッフル: 先頭 count 個だけをシャッフルして切り出す。
 * どの組み合わせも同じ確率で選ばれる（全体をシャッフルするより速い）。
 *
 * @throws RangeError count が 1 以上の整数でない、または候補数を超えるとき
 */
export function pickRandom<T>(
  candidates: readonly T[],
  count: number,
): T[] {
  // 2.5 人のような小数は選べないので弾く
  if (!Number.isInteger(count)) {
    throw new RangeError(
      `count must be an integer, got ${count}`,
    );
  }
  // 0 人以下を選ぶ意味はないので弾く
  if (count < 1) {
    throw new RangeError(
      `count must be >= 1, got ${count}`,
    );
  }
  // 候補より多くは重複なしで選べないので弾く
  if (count > candidates.length) {
    throw new RangeError(
      `count (${count}) exceeds candidates length (${candidates.length})`,
    );
  }

  // 呼び出し元の配列を並べ替えてしまわないよう、コピーの上でシャッフルする
  const pool = [...candidates];

  // i 番目に「i 以降からランダムに選んだ 1 人」を置いていく
  for (let i = 0; i < count; i++) {
    // i 〜 末尾の範囲から、ランダムな位置 j を 1 つ選ぶ
    const j = i + Math.floor(Math.random() * (pool.length - i));
    // i 番目と j 番目を入れ替える（i 番目が当選者として確定する）
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // 先頭 count 人が当選者
  return pool.slice(0, count);
}
