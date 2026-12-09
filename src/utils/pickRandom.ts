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
  if (!Number.isInteger(count)) {
    throw new RangeError(
      `count must be an integer, got ${count}`,
    );
  }
  if (count < 1) {
    throw new RangeError(
      `count must be >= 1, got ${count}`,
    );
  }
  if (count > candidates.length) {
    throw new RangeError(
      `count (${count}) exceeds candidates length (${candidates.length})`,
    );
  }

  const pool = [...candidates];

  // i 番目に「i 以降からランダムに選んだ 1 人」を置いていく
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, count);
}
