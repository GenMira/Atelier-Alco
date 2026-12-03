export type OrderCondition =
  | { type: 'min_taste'; axis: TasteAxis; minValue: number; label: string }
  | { type: 'max_taste'; axis: TasteAxis; maxValue: number; label: string }
  | { type: 'use_technique'; techniqueId: TechniqueId; label: string }
  | { type: 'require_trait_id'; traitId: string; label: string }
  | { type: 'min_quality'; minQuality: number; label: string };

export interface CustomerOrder {
  id: string;
  customerName: string;
  requestText: string;          // 例: 「甘くて爽やかな一杯が飲みたい！」
  targetTaste: TasteVector;     // 理想の6パラメータ
  focusAxes: TasteAxis[];       // 誤差重み 0.6 を適用する軸（その他は 0.15）
  conditions: OrderCondition[]; // 任意（0個〜複数）の追加条件
  baseExp: number;              // 注文の基本経験値
  payoutMultiplier: number;     // 客ランク・難度に応じた支払い倍率（例: 1.0, 1.3）
}