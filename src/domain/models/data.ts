// 素材の種類（マスタ：図鑑や一覧の選択肢になる単位）
export interface MaterialDef {
  id: string; // 例: 'gin', 'tonic_water', 'lime', 'ice'
  category: MaterialCategory; // 'base' | 'mixer' | 'finish'
  name: string;
  baseTaste: TasteVector;
  defaultAmountMl?: number; // ベース・ミキサーの基準分量（例: 30, 90）
  unitLabel: string; // 例: 'ml', '個'
}

// プレイヤーが所持している「個体」の配列（inventory: MaterialInstance[]）
// 同じ materialDefId でも quality や traits が異なるインスタンスが複数入る
export interface MaterialInstance {
  instanceId: string;
  materialDefId: string;
  quality: number;
  traits: Trait[];
}

// 調合中の入力状態（プレイヤーがスロットにセットしている中身）
export interface MixingDraft {
  selectedRecipeId: string | null; // 参照元として選んだレシピ（任意・ガイド用）
  baseInstanceId: string | null;
  mixerInstanceId: string | null;
  baseAmountMl: number;
  mixerAmountMl: number;
  finishInstanceIds: [string | null, string | null, string | null]; // 3枠共通
  techniqueId: TechniqueId; // 初期値 'build'
}

// 手持ち個体一覧のソート基準
export type InventorySortKey =
  | 'order'      // 配列順（入手/記録順）
  | 'quality'    // 品質順
  | TasteAxis;   // 甘味・酸味・渋味・清涼感・華やかさ・濃厚さ順