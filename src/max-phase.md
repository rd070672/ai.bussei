---
layout: page
sidebar: false
aside: false
title: MAX相の探索
description: 三元系の MAX 相候補86組成・126件を収録。M・A・X サイトを指定し、211・312・413型の格子定数、形成エネルギー、弾性率を比較できます。
markdownStyles: false
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import StructureFamily from '../.vitepress/theme/StructureFamily.vue'
import data from '../.vitepress/theme/max-phase.json'
</script>

<ResearchPage>
<template #source>

出典　[JARVIS-DFT 3D v11](https://doi.org/10.6084/m9.figshare.6815699.v11)　バルク結晶の第一原理計算値　[抽出条件](#selection) ・ [加工内容](#source)

</template>
<StructureFamily name="max-phase" :data="data" />
<template #notes>

## 層数による格子定数の違いを調べる

**M に Ti、A に Al、X に C** を選ぶと、Ti₂AlC（211型）と Ti₃AlC₂（312型）が残ります。格子定数 a はどちらも約 3.1 Å ですが、c は約 13.7 Å から約 18.7 Å に増えます。次に X を N に変え、Ti₂AlN と Ti₄AlN₃ を比較できます。

条件をリセットし、横軸を密度、縦軸をせん断弾性率にすると、値がそろう候補の分布を確認できます。optB88-vdW のギャップは全件 0 eV のため比較軸から外しています。

## MAX相の判定条件 {#selection}

[層状炭化物・窒化物の分類](https://research.coe.drexel.edu/mse/layeredsolids/research-areas/max-phases/)に基づき、六方晶 P6₃/mmc（194）の M<sub>n+1</sub>AX<sub>n</sub> を対象としました。n = 1 の211型が103件、n = 2 の312型が7件、n = 3 の413型が16件です。六方晶セルには2式単位を含みます。

M は Sc、Ti、V、Cr、Mn、Y、Zr、Nb、Mo、Hf、Ta、W、X は C または N、A は残る1元素です。混合占有や複数の M 元素を含む系は対象外です。周期境界を考慮し、各 X と各 A の周囲で第7近接の M までの距離が第6近接の 1.1 倍を超えることを要求しました。X の周囲では6本すべてに170°を超える対向結合があり、A の周囲ではそのような対がない構造を選びました。計算上の候補には実験での合成が未確認のものも含みます。

さらに A 層の法線方向に原子座標を投影し、A–M–(X–M)ₙ の順に積層していることを確認しました。

## 弾性率の判定基準 {#elastic}

弾性率の収録は28件です。非対称な行列10件を除き、18件を比較できます。 各計算の構造や他の物性は残しています。

ここでは、配布データの 6 × 6 弾性行列について、転置との差の最大絶対値が 0.2 GPa 以下で、対称化後の固有値がすべて正であることを確認しました。さらに Voigt 平均で再計算した体積・せん断弾性率と収録値の差がともに 0.15 GPa 以下のものを採用しました。これらの許容値は丸め誤差を考慮した本サイトの選別基準です。

## 計算値の読み方

- 格子定数は六方晶表示です。A サイトの面内最近接6点までの平均距離を a とし、式単位当たりの体積と六方晶セルの式単位数から c を求めました。原子間距離は各配位殻の全サイト平均です。
- 形成エネルギーは元素の参照状態を基準にした値です。負の値だけで競合相に対する安定性や合成可能性は判定できません。弾性率は Voigt 値です。総磁気モーメントは計算セル当たりで、ゼロでも反強磁性の可能性があります。
- 同一組成も JARVIS ID ごとに数えます。散布図と積層型ごとの平均には両軸がそろう行を使います。相関係数は3件以上で両軸にばらつきがある場合に示します。重複する組成の影響に注意してください。
- 数値範囲を指定すると、その軸の欠測は除外されます。表は見出しで並べ替えられます。CSV は絞り込み後の全行が対象です。欠測は表で「—」、CSV で空欄とし、ゼロと区別します。

## 出典と加工内容 {#source}

K. Choudhary, [JARVIS-DFT 3D dataset, Figshare v11](https://doi.org/10.6084/m9.figshare.6815699.v11)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。[2025年9月24日版 ZIP](https://ndownloader.figshare.com/files/64391379) の93,902件から、原子数と座標数が一致するバルク結晶を上記の条件で抽出しました。化学式をサイト順に並べ、構造量を算出しました。JARVIS ID から個別の計算記録を参照できます。[データベースの解説論文](https://doi.org/10.1038/s41524-020-00440-1)

バルクの計算結果では、選択した JARVIS ID の結晶構造を Tools の結晶構造ビューア、粉末 XRD、電子回折・TEM に引き継げます。回折面の指数は JARVIS の計算セルを基準に表示します。文献の指数と異なる場合は、結晶軸の取り方を確認し、同じ面間隔の反射を比較してください。

関連ページ　[二次元材料の探索](/layered) ・ [デラフォサイト型酸化物の探索](/delafossite)

</template>
</ResearchPage>
