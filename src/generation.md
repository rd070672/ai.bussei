---
layout: page
markdownStyles: false
title: 結晶構造生成AIの比較
description: MatterGen、DiffCSP、WyFormerなど12モデルが生成した結晶を、安定性・重複・新規性の観点から比較します。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import ModelCompare from '../.vitepress/theme/ModelCompare.vue'
</script>

<ResearchPage>
<template #source>

評価データ　[LeMat-GenBench, 第1版・表1](https://arxiv.org/html/2512.04562v1#S4.T1)　[1〜3の参考資料](#generation-refs)

</template>
<ModelCompare generation />
<template #notes>

## 安定性の基準を変えると何が変わるか

[LeMat-GenBench 第1版・表1](https://arxiv.org/html/2512.04562v1#S4.T1) から無条件生成の12モデルを抽出しました。各モデルは MP-20 で学習し、評価数は [論文第4節](https://arxiv.org/html/2512.04562v1#S4) に従い **CrystalFormer は1,000構造、ほかの11モデルは各2,500構造** としました。評価数が異なる場合は件数より割合を優先してください。参照集合は LeMat-Bulk、エネルギーは複数の機械学習ポテンシャルによる評価です。各モデルの原論文にある異なる条件の値は混ぜていません。

- **SUN** は安定で、重複がなく、かつ参照集合にない構造の割合です。安定の判定は凸包からのエネルギー差が 0 eV/atom 以下です。
- **MSUN** は準安定の範囲（0 より大きく 0.1 eV/atom 以下）で同じ条件を満たす割合です。表1の MSUN 列をそのまま採用し、SUN は加えていません。
- **妥当・一意・新規** は原表の Valid・Unique・Novel の各列です。これらの積から SUN は求まりません。率は原表の丸め値、SUN 件数は括弧内の実数です。

安定な新規構造の件数では PLaID++ が26件、MatterGen が6件です。準安定構造の MSUN は MatterGen が15.0%、PLaID++ が7.6%です。構造緩和を生成手順に含めるかでも比較条件が変わります。これらは計算に基づく候補であり、合成の成否を示す値ではありません。

## 参考文献・評価データ {#generation-refs}

[1] [LeMat-GenBench 第1版・表1](https://arxiv.org/html/2512.04562v1#S4.T1)

[2] [評価方法とモデルの出典一覧](https://arxiv.org/abs/2512.04562v1)

[3] [MatterGen の実装](https://github.com/microsoft/mattergen)

[機械学習ポテンシャルの比較へ](/mlip)

</template>
</ResearchPage>
