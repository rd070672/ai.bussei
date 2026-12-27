---
layout: page
markdownStyles: false
title: 結晶構造からの物性予測
description: 結晶構造を入力し、3 種類の回帰モデルで電子状態・磁性・弾性・相安定性の予測を比較します。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import CrystalPrediction from '../.vitepress/theme/crystal/CrystalPrediction.vue'
</script>

<ResearchPage>
<template #source>

[生成 AI の物性予測と精度](https://tools.bussei.jp/tools/crystal-ai#property-models) · [相安定性の検証](https://tools.bussei.jp/tools/crystal-ai#stability-model) · [弾性データ](/elastic)

</template>
<CrystalPrediction/>
<template #notes>

## データと予測の読み方

- Tools から開くと、選択した候補の最終構造を分率座標で引き継ぎます。予測はブラウザー内で行います。
- バンドギャップ・磁気モーメント密度・体積弾性率は Alex-MP-20、形成エネルギー・凸包からの距離は MP-20 のデータを使います。体積弾性率の比較対象は別の機械学習モデルによる教師値です。
- せん断弾性率・ヤング率・ポアソン比には Materials Project の組成と原子当たり体積を使います。各モデルで体積弾性率とせん断弾性率の対数を学習し、等方体の関係式からヤング率とポアソン比を求めます。ここで使う体積弾性率は上表の独立した予測とは異なります。
- 弾性データは体積・せん断弾性率がともに 1～600 GPa の範囲に限定しました。ポアソン比の予測精度は低く、参考値です。
- 各物性で同じ学習・検証分割を使い、学習に用いた組成を検証から除きました。平均絶対誤差は個々の生成構造の誤差範囲を表しません。未緩和の構造での精度は未検証です。

## 学習したモデル

ニューラルネットワークは Tools と同じ重みを使います。リッジ回帰は線形の特徴量を使い、二次回帰は構造特徴量の積や組成との交互作用を加えます。どちらも係数に L2 正則化を適用しました。

</template>
</ResearchPage>
