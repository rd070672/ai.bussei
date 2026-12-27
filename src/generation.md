---
layout: page
markdownStyles: false
title: 結晶構造生成AIの比較
description: MatterGen2、Chemeleon2 などの生成結果を、安定性・一意性・新規性と学習データから比較します。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import ModelCompare from '../.vitepress/theme/ModelCompare.vue'
</script>

<ResearchPage>
<template #source>

[生成構造の物性を予測する](/crystal-prediction)


評価データ　[LeMat-GenBench 公開表](https://huggingface.co/spaces/LeMaterial/LeMat-GenBench)（2026年12月20日取得、学習データ All、全40条件）

</template>
<ModelCompare generation />
<template #notes>

## 比較条件と読み方

公開表の詳細表示で件数を取得し、各行の Total Structures を分母に百分率を計算しました。データセットと生成モデル以外の比較基準 6 行は除いています。学習データ、評価数、提出前の緩和の有無が異なるため、同じ条件に絞って比較してください。「表示なし」は公開表に緩和済みの印がないことを示します。

- **SUN** は安定・一意・新規、**MSUN** は準安定・一意・新規を満たす割合です。両者の合計は該当件数の和から計算します。妥当・一意・新規の各列を掛け合わせた値とは異なります。
- [MatterGen2](https://arxiv.org/abs/2612.17224)（MH-26）は 2,500 構造中 SUN 72 件、MSUN 1,715 件です。[Chemeleon2](https://arxiv.org/abs/2511.07158) の MSUN は Alex-MP-20 で 1,523 件、MP-20 で 558 件です。いずれも分母は 2,500 構造です。

[評価方法](https://arxiv.org/abs/2512.04562)・[公開表の実装](https://huggingface.co/spaces/LeMaterial/LeMat-GenBench/blob/main/app.py)も参照してください。原論文独自の評価値とは区別し、合成成功率の推定には用いません。

</template>
</ResearchPage>
