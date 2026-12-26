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

ここでは、配布データの 6 × 6 弾性行列について、転置との差の最大絶対値が 0.2 GPa 以下で、対称化後の固有値がすべて正であることを確認しました。さらに Voigt 平均で再計算した体積・せん断弾性率と収録値の差がともに 0.15 GPa 以下のものを採用しました。これらの許容値は丸め誤差を考慮した本サイトの選別基準です。

## 計算値の読み方

- 格子定数は六方晶表示です。A サイトの面内最近接6点までの平均距離を a とし、式単位当たりの体積と六方晶セルの式単位数から c を求めました。原子間距離は各配位殻の全サイト平均です。
- 形成エネルギーは元素の参照状態を基準にした値です。負の値だけで競合相に対する安定性や合成可能性は判定できません。弾性率は Voigt 値です。総磁気モーメントは計算セル当たりで、ゼロでも反強磁性の可能性があります。
- 同一組成も JARVIS ID ごとに数えます。散布図と積層型ごとの平均には両軸がそろう行を使います。相関係数は3件以上で両軸にばらつきがある場合に示します。重複する組成の影響に注意してください。
- 数値範囲を指定すると、その軸の欠測は除外されます。表は見出しで並べ替えられます。CSV は絞り込み後の全行が対象です。欠測は表で「—」、CSV で空欄とし、ゼロと区別します。

## 出典と加工内容 {#source}

K. Choudhary, [JARVIS-DFT 3D dataset, Figshare v11](https://doi.org/10.6084/m9.figshare.6815699.v11)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。[2025年9月24日版 ZIP](https://ndownloader.figshare.com/files/64391379) の93,902件から、原子数と座標数が一致するバルク結晶を上記の条件で抽出しました。化学式をサイト順に並べ、構造量を算出しました。JARVIS ID から個別の計算記録を参照できます。[データベースの解説論文](https://doi.org/10.1038/s41524-020-00440-1)

バルクの計算結果では、選択した JARVIS ID の結晶構造を Tools の結晶構造ビューア、粉末 XRD、電子回折・TEM に引き継げます。回折面の指数は JARVIS の計算セルを基準に表示します。文献の指数と異なる場合は、結晶軸の取り方を確認し、同じ面間隔の反射を比較してください。

関連ページ　[二次元材料の探索](/layered) ・ [MAX相の探索](/max-phase)

</template>
</ResearchPage>
