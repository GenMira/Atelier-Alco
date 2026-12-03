# 実装設計書（Vue 3 + Vite + Phaser / Clean Architecture）

## 1. アーキテクチャ方針

Webフロントエンド（Vue 3 + Vite + Phaser）におけるクリーンアーキテクチャとして、**「ゲームのルール（純粋なTypeScriptの型と計算ロジック）」を最内層（Domain）に閉じ込め、Vue・Phaser・localStorageなどの外側へ依存させない**構成をとる。

* **依存の方向**：`Presentation (Vue / Phaser)` → `Application (UseCase)` → `Domain` ← `Infrastructure (永続化・乱数など)`
* **Domain層の原則**：Vue、Phaser、`window`、`localStorage` を一切 `import` しない。純粋関数と型定義を中心に構成し、単体テストを容易にする。

## 2. 推奨フォルダ構成

```text
src/
├── domain/                       # 【最内層】ゲームのルール・型・純粋ロジック
│   ├── models/                   # データ型定義
│   │   ├── taste.ts              # 6パラメータ (TasteAxis, TasteVector)
│   │   ├── material.ts           # MaterialDef, MaterialInstance, MaterialCategory
│   │   ├── recipe.ts             # RecipeDef, RecipeMatchResult
│   │   ├── trait.ts              # Trait, TraitEffect
│   │   ├── cocktail.ts           # MixingDraft, MixedCocktail
│   │   └── customer.ts           # CustomerOrder, OrderCondition, EvaluationResult
│   └── services/                 # 純粋関数による計算ロジック
│       ├── recipeMatcher.ts      # ハミング距離・調合失敗・新レシピ解放判定
│       ├── cocktailMixer.ts      # 重み付き平均・品質補正・特性適用
│       ├── orderEvaluator.ts     # 0〜100点評価・支払い・経験値計算
│       └── inventorySorter.ts    # 手持ち素材のソート（記録順・品質順・各味軸順）
│
├── application/                  # 【ユースケース層】ゲーム進行・状態遷移
│   ├── gameStore.ts              # ゲーム全体の状態管理（画面フェーズ・資金・累計利益・Lv・在庫・図鑑・設定）
│   └── useCases/
│       ├── mixCocktailUseCase.ts # 調合実行 → 特性選択 → 提供の一連フロー
│       ├── serveCustomerUseCase.ts # 客の評価 → 支払い・経験値反映 → 10人目判定
│       └── nextDayUseCase.ts     # 営業終了 → 累計利益解禁 → 次営業日の素材自動補充
│
├── infrastructure/               # 【インフラ層】外部接続・マスタデータ・永続化
│   ├── data/
│   │   └── masterData.ts         # 初期マスタデータ（素材・レシピ・特性・客注文）
│   ├── storage/
│   │   └── saveRepository.ts     # localStorage等へのセーブ・ロード（設定音量含む）
│   └── random/
│       └── randomGenerator.ts    # 補充抽選用の乱数生成（テスト時はモック差し替え可能）
│
├── presentation/                 # 【最外層】UI・描画・演出
│   ├── vue/                      # Vue 3 コンポーネント（UI・調合画面・チャート・図鑑）
│   │   ├── screens/
│   │   │   ├── TitleScreen.vue          # タイトル画面（ゲーム開始・Setting）
│   │   │   └── SettingModal.vue         # BGM音量・SE音量などの設定
│   │   ├── components/
│   │   │   ├── TopStatusBar.vue         # 上部固定バー（資金・累計利益・Lv/EXP・営業カウント）
│   │   │   ├── DaySummaryDrawer.vue     # 営業終了時に上から降りてくるサマリー画面
│   │   │   ├── RecipeListPanel.vue      # レシピ一覧（推奨素材ヒント表示）
│   │   │   ├── MixingBoard.vue          # 横一列スロット（ベース1・ミキサー1・フィニッシュ3・テクニック）
│   │   │   ├── MaterialIconGrid.vue     # 下部スライド候補（正方形アイコン＋名前・ソート付き）
│   │   │   ├── TraitSelectionView.vue   # 左:特性リスト(最大3チェック) / 右上:カクテル / 右下:レーダーチャート
│   │   │   └── CustomerOrderOverlay.vue # 注文内容・条件表示
│   │   └── App.vue
│   └── phaser/                   # Phaser（ドット絵描画・演出）
│       ├── config.ts             # pixelArt: true 等のPhaser設定
│       ├── scenes/
│       │   └── BarScene.ts       # カウンター・客のデカ表示・表情変化・鳥語アニメ・調合時非表示制御
│       └── eventBus.ts           # Vue ↔ Phaser 間のイベント通知
│
└── main.ts
```

## 3. Presentation層（Vue × Phaser）の責務分担

* **Phaserの担当**：
  * 接客・評価フェーズでのメイン画面における「客の大きな立ち絵表示」「表情変化」「鳥語・リアクションのアニメーション」。
  * 調合フェーズ（`mixing`）および特性引き継ぎフェーズ（`trait_selection`）では、キャラクター表示を非表示にし、UIへの没入感を優先する。
* **Vueの担当**：
  * タイトル画面・Setting（BGM/SE音量調整）。
  * 常時表示の上部ステータスバー、および営業終了時に画面全体へ降りてくるサマリードロワーのアニメーション制御。
  * 調合フェーズの横一列スロット、下部から表示されるアトリエ風「正方形アイコン＋名前」候補一覧。
  * 特性引き継ぎフェーズの「左：箇条書きチェックリスト」「右上：カクテルアイコン」「右下：6パラメータ・レーダーチャート」。

## 4. 画面フェーズ状態（`GamePhase`）

```ts
export type AppScreen = 'title' | 'playing';

export type PlayingPhase =
  | 'customer_order'   // 接客・注文（Phaserで客をデカデカと表示）
  | 'mixing'           // 調合（客・バーテンダー非表示、横一列スロット＋下部アイコン一覧）
  | 'trait_selection'  // 特性引き継ぎ（左:特性リスト / 右上:カクテル / 右下:レーダーチャート）
  | 'evaluation'       // 評価・精算（0〜100点・支払い・経験値）
  | 'day_summary';     // 営業終了（上部バーが画面全体に降りてくる）
```