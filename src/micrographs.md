---
layout: page
markdownStyles: false
title: 材料組織・磁区画像の解析
description: SEM・TEM・Kerr顕微鏡画像の明暗から領域を分け、面積率や円相当径、磁区の平均切片長を求めます。画像は端末内で処理します。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import Micrographs from '../.vitepress/theme/Micrographs.vue'
</script>

<ResearchPage>
<template #source>

二値化の原典　N. Otsu, [A Threshold Selection Method from Gray-Level Histograms](https://doi.org/10.1109/TSMC.1979.4310076), IEEE Trans. Syst. Man Cybern. **9**, 62–66 (1979). 初期画像は本サイトの模擬画像です。

</template>
<Micrographs />
<template #notes>

## 画像を用意する

凡例とスケールバーを除いた画像を使用してください。例えばスケールバーの長さが 100 px で実長が 2 µm なら、1 px は 0.02 µm です。初期画像は動作確認用の模擬画像です。

大津法は濃淡のヒストグラムを2群に分けます。教師点を使う場合は対象と背景をそれぞれ数点選び、各画素を平均輝度が近いクラスに分類します。抽出対象や境界を橙で重ね合わせ、画像と照合してください。

## 数値の読み方

- 組織画像では上下左右につながった領域を1個とし、面積の等しい円の直径を算出します。CSVの円形度は格子辺で測った周長を使う近似です。接触した粒子や不明瞭な粒界は分離されません。個別の領域が結晶粒に対応するか確認してください。
- 磁区幅の目安は水平・垂直方向の走査線の総長を明暗の境界との交点数で割った値です。交点がなければ「—」と表示します。境界長密度は格子上で数えた境界長を画像面積で割った値で、斜めの境界には方向依存の誤差があります。
- 同じ視野・倍率・露光で位置合わせした2枚に共通のしきい値を使い、二値が異なる画素の割合を求めます。照明変動や位置ずれも数値に含まれるため、磁化反転の判定には原画像の確認が必要です。

</template>
</ResearchPage>
