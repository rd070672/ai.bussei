---
layout: page
markdownStyles: false
title: 有限温度の相平衡
description: 温度と全体組成を選ぶと、平衡状態での各相の量と組成を確認できます。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import Equilibrium from '../.vitepress/theme/Equilibrium.vue'
</script>

<ResearchPage>
<template #source>

[pycalphad の評価ファイル](https://github.com/pycalphad/pycalphad/tree/0.12.1/pycalphad/tests/databases) ・ [二元系状態図の比較](/phase)

</template>
<Equilibrium />
<template #notes>

## 計算条件と再計算

pycalphad 0.11.2 で各TDBの相を対象に、1 mol、101,325 Pa、組成1〜99 mol%（1 mol%刻み）で事前計算しました。Al–Zn、Al–Mg は300〜1,000 K、Cu–Mg と Au–Sn は300〜1,400 K、Al–Fe は300〜1,900 Kの25 K刻みです。Pb–Sn は300〜650 Kの5 K刻みです。相分率の和と第2成分の収支を確認し、Al–Mg の3点を除きました。相名が同じでも組成が異なる相は分けて示します。異なるTDB間でGの基準が共通とは限りません。

<a href="/equilibrium_grid.py" download>再計算用Pythonスクリプト</a> と利用可能な二元系TDBを同じフォルダに置き、pycalphad 0.11.2 を導入した環境で実行します。引数はファイル名、元素2種、開始温度、終了温度、刻み、出力名の順です。指定したTDBで有効な相と温度範囲を確認してください。

```sh
python equilibrium_grid.py alzn_mey.tdb Al Zn 300 1000 25 result.json
```

</template>
</ResearchPage>
