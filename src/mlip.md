---
layout: page
markdownStyles: false
title: 機械学習ポテンシャルの比較
description: 同じ結晶候補に対する安定性の判定とエネルギーの予測誤差を、Matbench Discoveryの公開結果から比較します。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import ModelCompare from '../.vitepress/theme/ModelCompare.vue'
</script>

<ResearchPage>
<template #source>

評価データ　[Matbench Discovery](https://arxiv.org/abs/2308.14920) ・ [集計に用いた公開版](https://github.com/janosh/matbench-discovery/tree/1f25494788859291a5e6b071c9a2e1aa8b3607cf/matbench_discovery/models)　原論文へのリンクが公開されているモデルは比較表から開けます。

</template>
<ModelCompare />
<template #notes>

## 何を比べているか

[Matbench Discovery](https://arxiv.org/abs/2308.14920) の WBM テストのうち、構造プロトタイプの重複を除いた **215,488件** が対象です。2026年12月20日に確認した公開版（12月17日更新）のうち、エネルギーと力を学習する 71 モデル（train_task が S2EF・S2EFS・S2EFSM、active および superseded）を対象に、[公式リポジトリの固定版](https://github.com/janosh/matbench-discovery/tree/1f25494788859291a5e6b071c9a2e1aa8b3607cf/matbench_discovery/models) から discovery の unique_prototypes を集計しました。旧モデルも比較のため残しています。各行の「評価値」から対応する原データを開けます。

- **適合率** は安定と予測したうち、基準のDFT計算でも安定な割合です。追加計算の候補を絞るときに参照します。
- **再現率** は、基準の DFT 計算で安定な候補のうち、モデルも安定と予測した割合です。例えば安定と予測した100件のうち80件が正しく、DFT で安定な候補が全部で160件なら、適合率は 80/100 = 80%、再現率は 80/160 = 50% です。両者の調和平均 **F1** は約0.615です。
- **MAE** はエネルギーの平均絶対誤差です。原表の eV/atom を1,000倍して meV/atom に換算しました。欠損件数は原表の missing_preds です。

安定性を分けるしきい値の近くでは、エネルギーの誤差が小さくても判定が逆転します。例えば eSEN-30M の MP 版と OAM 版は、パラメータ数が近くても F1 が異なります。学習データと評価条件も併せて確認してください。ここでは結晶の安定性を評価しており、磁性、欠陥、液体・非晶質の分子動力学に対する精度は個別に検証する必要があります。

[結晶構造生成AIの比較へ](/generation)

</template>
</ResearchPage>
