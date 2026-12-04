# 実装推奨設計書（Vue 3 + Vite + Phaser / Clean Architecture）

## 1. アーキテクチャ方針
* **技術スタック**：Vue 3 + Vite + TypeScript + Phaser 3
* **クリーンアーキテクチャ**：
  * **依存の方向**：`Presentation (Vue / Phaser)` → `Application (UseCase / Store)` → `Domain` ← `Infrastructure`
  * **Domain層の純粋性**：`src/domain/` 配下は Vue、Phaser、`window`、`localStorage` を一切 `import` しない。純粋関数と型定義のみで構成し、単体テスト容易性を確保する。

---

## 2. 推奨フォルダ構成

```text
public/
└── assets/
    ├── sprites/
    │   ├── materials/      # 16x16〜24x24 素材・フィニッシュアイコン
    │   ├── cocktails/      # 32x32 完成カクテルアイコン
    │   ├── characters/     # 48x48〜64x64 客・演出用ドット絵
    │   └── backgrounds/    # 160x90〜320x180 基準 カウンター・背景
    └── audio/
        ├── bgm/            # BGM（タイトル・営業中など）
        └── se/             # SE（ボタン・注ぐ・シェイク・評価・新レシピ発見など）

src/
├── domain/                       # 【最内層】ゲームのルール・型・純粋ロジック
│   ├── types.ts                  # 全ドメイン型定義（分割しても可）
│   └── services/
│       ├── recipeMatcher.ts      # ハミング距離・調合失敗・新レシピ解放判定
│       ├── cocktailMixer.ts      # 重み付き平均・品質補正・特性適用
│       ├── orderEvaluator.ts     # 0〜100点評価・支払い・経験値計算
│       └── inventorySorter.ts    # 手持ち素材のソート（記録順・品質順・各味軸順）
│
├── application/                  # 【ユースケース層】ゲーム進行・状態遷移
│   ├── gameStore.ts              # 状態管理（AppScreen, PlayingPhase, 資金, 累計利益, Lv, 在庫, 図鑑, 音量設定）
│   └── useCases/
│       ├── mixCocktailUseCase.ts # 調合実行 → 仮パラメータ算出 → 特性選択 → 提供
│       ├── serveCustomerUseCase.ts # 客の評価 → 支払い・経験値反映 → 10人目判定
│       └── nextDayUseCase.ts     # 営業終了 → 累計利益解禁 → 次営業日の素材自動補充
│
├── infrastructure/               # 【インフラ層】外部接続・マスタデータ・永続化
│   ├── masterData.ts             # 初期マスタデータ（素材・レシピ・特性・客注文）
│   ├── saveRepository.ts         # localStorage等へのセーブ・ロード
│   └── randomGenerator.ts        # 補充抽選用の乱数生成（テスト時差し替え可能）
│
├── presentation/                 # 【最外層】UI・描画・演出
│   ├── vue/
│   │   ├── screens/
│   │   │   ├── TitleScreen.vue
│   │   │   └── SettingModal.vue
│   │   ├── components/
│   │   │   ├── TopStatusBar.vue
│   │   │   ├── DaySummaryDrawer.vue
│   │   │   ├── RecipeListPanel.vue
│   │   │   ├── MixingBoard.vue
│   │   │   ├── MaterialIconGrid.vue
│   │   │   ├── TraitSelectionView.vue   # 左:特性リスト / 右上:カクテル / 右下:レーダーチャート
│   │   │   └── CustomerOrderOverlay.vue
│   │   └── App.vue
│   └── phaser/
│       ├── config.ts             # pixelArt: true, 整数倍率スケーリング設定
│       ├── scenes/
│       │   └── BarScene.ts       # 客のデカ表示・表情・鳥語アニメ・調合時非表示制御
│       └── eventBus.ts           # Vue ↔ Phaser 間のイベント通知
│
└── main.ts
```

---

## 3. コアデータ構造（`src/domain/types.ts`）

```ts
export type TasteAxis =
  | 'sweetness'   // 甘味
  | 'sourness'    // 酸味
  | 'bitterness'  // 渋味
  | 'freshness'   // 清涼感
  | 'glamour'     // 華やかさ
  | 'richness';   // 濃厚さ

export type TasteVector = Record<TasteAxis, number>;
export type MaterialCategory = 'base' | 'mixer' | 'finish';
export type TechniqueId = 'build' | 'stir' | 'shake';

export type TraitEffect =
  | { type: 'add_taste'; axis: TasteAxis; value: number }
  | { type: 'mul_taste'; axis: TasteAxis; rate: number }
  | { type: 'add_score'; value: number }
  | { type: 'mul_payout'; rate: number }
  | { type: 'add_exp'; value: number }
  | { type: 'relax_distance'; value: number };

export interface Trait {
  id: string;
  name: string;
  rarity: 1 | 2 | 3 | 4;
  description: string;
  effects: TraitEffect[];
}

export interface MaterialDef {
  id: string;
  category: MaterialCategory;
  name: string;
  baseTaste: TasteVector;
  defaultAmountMl?: number;
  unitLabel: string; // 'ml' | '個' | '枚'
}

export interface MaterialInstance {
  instanceId: string;
  materialDefId: string;
  quality: number; // 1〜100想定
  traits: Trait[];
}

export interface RecipeDef {
  id: string;
  name: string;
  baseDefId: string;
  mixerDefId: string;
  baseAmountMl: number;
  mixerAmountMl: number;
  hint?: string;
}

export interface MixingDraft {
  selectedRecipeId: string | null;
  baseInstanceId: string | null;
  mixerInstanceId: string | null;
  baseAmountMl: number;
  mixerAmountMl: number;
  finishInstanceIds: [string | null, string | null, string | null];
  techniqueId: TechniqueId; // 初期値 'build'
}

export type OrderCondition =
  | { type: 'min_taste'; axis: TasteAxis; minValue: number; label: string }
  | { type: 'max_taste'; axis: TasteAxis; maxValue: number; label: string }
  | { type: 'use_technique'; techniqueId: TechniqueId; label: string }
  | { type: 'require_trait_id'; traitId: string; label: string }
  | { type: 'min_quality'; minQuality: number; label: string };

export interface CustomerOrder {
  id: string;
  customerName: string;
  requestText: string;
  targetTaste: TasteVector;
  focusAxes: TasteAxis[];
  conditions: OrderCondition[];
  baseExp: number;
  payoutMultiplier: number;
}

export type InventorySortKey = 'order' | 'quality' | TasteAxis;
export type AppScreen = 'title' | 'playing';
export type PlayingPhase =
  | 'customer_order'
  | 'mixing'
  | 'trait_selection'
  | 'evaluation'
  | 'day_summary';
```

---

## 4. Presentation層（Vue × Phaser）実装上の注意点
* **Phaserの制御**：`pixelArt: true` を設定し、ドット絵の滲みを防止する。`mixing` および `trait_selection` フェーズでは客・バーテンダーのスプライトを非表示（`setVisible(false)`）にし、UIへの没入感を確保する。
* **アセット参照**：`public/assets/` 配下を `/assets/...` のルート相対パスで統一参照する。
* **営業終了アニメーション**：`TopStatusBar.vue` / `DaySummaryDrawer.vue` は CSSトランジション等で画面上部から全体へ降りてくる・上がる動きを実装し、翌日開始時にリセットする。