---
layout: page
sidebar: false
aside: false
title: デラフォサイト型酸化物の探索
description: ABO₂ 型の候補66組成・104件を収録。A・B サイトと積層型を指定し、金属–酸素間距離、形成エネルギー、バンドギャップを比較できます。
markdownStyles: false
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import StructureFamily from '../.vitepress/theme/StructureFamily.vue'
import data from '../.vitepress/theme/delafossite.json'
</script>

<ResearchPage>
<template #source>

出典　[JARVIS-DFT 3D v11](https://doi.org/10.6084/m9.figshare.6815699.v11)　バルク結晶の第一原理計算値　[抽出条件](#selection) ・ [加工内容](#source)

</template>
<StructureFamily name="delafossite" :data="data" />
<template #notes>

## 同じ組成で積層の違いを調べる

化学式に **CuAlO₂** を入力すると、2H 型と 3R 型が各2件残ります。縦軸の optB88-vdW バンドギャップは 2H 型が 2.088 eV、3R 型が 2.064～2.066 eV です。計算手法の影響を調べるときは横軸に mBJ を選びます。mBJ は全104件中60件に収録されています。

## デラフォサイト型の判定条件 {#selection}

[デラフォサイトの積層と配位](https://doi.org/10.3390/cryst8060255)に基づき、A が Cu、Ag、Au、Pd、Pt のいずれかである三元酸化物 ABO₂ を対象としました。3R 型（R−3m、166）が66件、2H 型（P6₃/mmc、194）が38件です。六方晶セルの式単位数はそれぞれ3と2です。

周期境界を考慮し、すべての A で酸素の直線2配位、すべての B で酸素の八面体型6配位を確認しました。各結合に対して170°を超える対向結合を要求し、次の酸素までの距離が配位殻の最長距離を A では20%、B では10%超上回ることを条件としました。これは構造候補を選ぶための基準で、実験での相同定は別途必要です。

さらに A 層の法線方向に原子座標を投影し、A–O–B–O の順に積層していることを確認しました。

## 弾性率の判定基準 {#elastic}

弾性率の収録は64件です。非対称な行列2件と正定値でない行列4件を除き、58件を比較できます。 各計算の構造や他の物性は残しています。

[デラフォサイトの格子定数・弾性率と集計条件](https://notes.bussei.jp/data/prediction-range#layered)

## 出典と加工内容 {#source}

K. Choudhary, [JARVIS-DFT 3D dataset, Figshare v11](https://doi.org/10.6084/m9.figshare.6815699.v11)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。[2025年9月24日版 ZIP](https://ndownloader.figshare.com/files/64391379) の93,902件から、原子数と座標数が一致するバルク結晶を上記の条件で抽出しました。化学式をサイト順に並べ、構造量を算出しました。JARVIS ID から個別の計算記録を参照できます。[データベースの解説論文](https://doi.org/10.1038/s41524-020-00440-1)

関連ページ　[二次元材料の探索](/layered) ・ [MAX相の探索](/max-phase)

</template>
</ResearchPage>
