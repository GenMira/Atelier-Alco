//失敗閾値
export const THRESHOLD = 60;
//新レシピ発見閾値
export const DISCOVER_THRESHOLD = 25;

export interface RecipeMatchResult {
  status: 'failed' | 'matched';
  recipe: RecipeDef | null;
  distance: number;
  isNewRecipe: boolean;
}

export function evaluateRecipeMatch(
  input: {
    baseDefId: string | null;
    mixerDefId: string | null;
    baseAmountMl: number;
    mixerAmountMl: number;
  },
  recipes: readonly RecipeDef[],
  discoveredRecipeIds: ReadonlySet<string>
): RecipeMatchResult {
  let bestRecipe: RecipeDef | null = null;
  let minDist = Infinity;

  for (const recipe of recipes) {
    const baseDist = input.baseDefId === recipe.baseDefId ? 0 : 50;
    const mixerDist = input.mixerDefId === recipe.mixerDefId ? 0 : 50;
    const baseMlDist = Math.abs(input.baseAmountMl - recipe.baseAmountMl) * 0.5;
    const mixerMlDist = Math.abs(input.mixerAmountMl - recipe.mixerAmountMl) * 0.25;

    const totalDist = baseDist + mixerDist + baseMlDist + mixerMlDist;
    if (totalDist < minDist) {
      minDist = totalDist;
      bestRecipe = recipe;
    }
  }

  if (!bestRecipe || minDist > THRESHOLD) {
    return {
      status: 'failed',
      recipe: null,
      distance: minDist,
      isNewRecipe: false,
    };
  }

  const isNewRecipe =
    !discoveredRecipeIds.has(bestRecipe.id) && minDist <= DISCOVER_THRESHOLD;

  return {
    status: 'matched',
    recipe: bestRecipe,
    distance: minDist,
    isNewRecipe,
  };
}