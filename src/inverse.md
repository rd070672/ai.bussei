---
layout: page
markdownStyles: false
title: 多目的最適化と合金の逆設計
description: 引張強さと伸びの目標から鋼の候補組成を探します。手元のCSVでは任意の2物性を最大化・最小化する候補を比較できます。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import Inverse from '../.vitepress/theme/Inverse.vue'
</script>

<ResearchPage>
<template #source>

収録例の出典　Hacking Materials, [Steel Strength Data](https://doi.org/10.6084/m9.figshare.7250453.v1), Figshare (2018). [利用条件](/about#steel)

</template>
<Inverse />
<template #notes>

## どこまで予測できるか

[鋼の実測データ](/steel) 312件のうち伸びが欠測している9件を除き、303件の添加元素13列を標準化し、各試料と近い4試料との中間組成を生成します。既存組成と重複する点を取り除き、各候補に最も近い実測5点を使って、距離の逆数で重み付けした平均を求めます。試料名「12 × 34」は、12番と34番の添加元素量を平均した候補です。

交差検証では、評価する試料と同じ組成をすべて除き、残った試料だけから標準偏差と近傍5点を求めます。画面の誤差は全評価試料の平均です。新しい組成に対するモデルの精度は独立した実験で未検証です。組織や加工履歴に敏感な強度・伸びの保証値には使えません。

一方の性能を改善するためにもう一方を犠牲にする必要がある候補をパレート最適としています。目標未達分を各列の範囲で割り、重み付き二乗和の平方根を不足度とします。両条件を満たせば0です。重みを変えると未達候補の順位が変わります。

## 自分のデータを使う

UTF-8のCSVに見出しと3列を用意します。例えば「試料名,飽和磁化,保磁力」とし、物性1は「以上」、物性2は「以下」を選びます。CSVでは入力した候補を順位付けします。


</template>
</ResearchPage>
