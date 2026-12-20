---
layout: page
sidebar: false
aside: false
title: MXeneの探索
description: 表面を終端したMXene 726組成・4,356構造を収録。金属、炭素・窒素、終端基、積層型と吸着位置から、シート厚やバンドギャップを比較できます。
markdownStyles: false
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import StructureFamily from '../.vitepress/theme/StructureFamily.vue'
import data from '../.vitepress/theme/mxene.json'
</script>

<ResearchPage>
<template #source>

出典　[MXgap データセット](https://doi.org/10.5281/zenodo.14858916)　第一原理計算値　[収録条件と加工内容](#source)

</template>
<StructureFamily name="mxene" :data="data" />
<template #notes>

## 同じ組成で吸着位置を比べる

化学式に **Ti₃C₂O₂** と入力すると、2種類の積層型に対して各3種類の吸着配置が残ります。横軸を PBE、縦軸を PBE0 のギャップにすると、6構造の PBE はすべて 0 eV、PBE0 は 0.282～1.083 eV に分布します。終端基による違いを見るときは、化学式を空にし、M に Ti、X に C、n に 2 を指定してください。

## 収録条件と加工内容 {#source}

D. Ontiveros, S. Vela, F. Viñes, C. Sousa, [MXgap](https://doi.org/10.5281/zenodo.14858916)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）の **mxgap_database.xlsx** から database_full シートを取得しました。表示する識別子の末尾は原表の行番号です。別シートの La 系と機械学習モデルの推定値は含めていません。[原論文の図1と計算条件](https://doi.org/10.1021/acscatal.5c04191)

- 組成式は M<sub>n+1</sub>X<sub>n</sub>T₂。M は11種類の金属、X は C または N、n は1～3、T は F、Cl、Br、I、O、S、Se、Te、H、OH、NH です。OH と NH は化学式で括弧に入れました。混合終端や部分占有は含みません。
- 吸着位置は原表の表記です。HM は下に金属がある位置、H は直下に原子がない位置、HX は下に C または N がある位置です。HMX は片面が HX で、反対側が HM または H です。
- シート厚は最適化後の d です。M–T、M–X 距離はそれぞれ上下の表面に対応する2値を平均しました。バンドギャップは Eg_PBE と Eg_PBE0 です。各構造の熱力学的安定性はここでは判定していません。

## 集計とCSVの読み方

同じ組成でも構造や計算が異なる場合は別の行として扱います。散布図と平均は両軸の数値がある行を対象とし、相関係数は3件以上で両軸にばらつきがある場合に表示します。表は見出しで並べ替えられます。CSV には絞り込み後の全行と出典が入ります。

関連ページ　[MAX相の探索](/max-phase) ・ [層状物質の一覧](/#catalog)

</template>
</ResearchPage>
