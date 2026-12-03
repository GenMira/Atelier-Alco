export function calculateExpGain(params: {
  baseExp: number;
  score: number;              // 0〜100
  isNewRecipe: boolean;       // 新レシピ初解放か
  allConditionsMet: boolean;  // 注文の条件をすべて達成したか
  traitBonusExp: number;      // 特性による経験値加算・倍率反映後の値
  isFailed: boolean;
}): number {
  if (params.isFailed) {
    return 5; // 失敗でもほんの少し経験値が入る（または0でもOK）
  }

  // 評価点に応じた倍率（例: 50点で0.8倍, 80点で1.2倍, 100点で1.5倍）
  const scoreMultiplier = 0.6 + (params.score / 100) * 0.9;

  const conditionBonus = params.allConditionsMet ? 25 : 0;
  const newRecipeBonus = params.isNewRecipe ? 50 : 0;

  const total =
    params.baseExp * scoreMultiplier +
    conditionBonus +
    newRecipeBonus +
    params.traitBonusExp;

  return Math.max(10, Math.round(total));
}