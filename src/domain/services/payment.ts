export function calculatePayout(params: {
  currentFunds: number;
  score: number;            // 0〜100
  payoutMultiplier: number; // 客・注文ごとの倍率（例: 1.0）
  traitBonusRate: number;   // 特性による支払い倍率加算（例: 0.2 で +20%）
  isFailed: boolean;
}): number {
  if (params.isFailed) {
    return Math.max(10, Math.floor(params.currentFunds * 0.05));
  }

  const scoreRatio = params.score / 100;
  const rawPayout =
    params.currentFunds *
    scoreRatio *
    params.payoutMultiplier *
    (1 + params.traitBonusRate);

  // 序盤（資金が少ない時期）でも調合の手応えが残るよう最低保証を設ける
  const minimumTip = Math.round(100 * scoreRatio * params.payoutMultiplier);

  return Math.max(minimumTip, Math.round(rawPayout));
}