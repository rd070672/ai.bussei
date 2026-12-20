---
layout: page
sidebar: false
aside: false
title: 二次元材料の探索
description: 二次元材料の形成エネルギー、剥離エネルギー、バンドギャップ、磁気モーメントを検索・比較し、候補をCSVで保存します。
markdownStyles: false
---
<script setup>
import Layered from '../.vitepress/theme/Layered.vue'
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
</script>

<ResearchPage>
<template #source>

出典　[Materials Cloud 2D（MC2D）](https://doi.org/10.24435/materialscloud:36-nd) ・ [JARVIS-DFT](https://doi.org/10.6084/m9.figshare.6815705.v8)

</template>
<Layered />
<template #notes>

## 出典を選ぶ

JARVIS の「絞り込むギャップ」で optB88-vdW（1,103件）、mBJ（246件）、HSE（54件）を選べます。両軸に異なる手法を指定すると同じ構造の計算値を比べられます。[他のデータセットも含めて解析する](/properties?property=gap&source=jg2d)

MC2D 追加記録には、最適化後の UUID がない336件の切り出し構造を収録しました。単層の化学式がない328件は母結晶の化学式で代用せず、物性別の組成解析から除いています。

JARVIS-DFT と MC2D には同じ化学式でも結晶構造や計算条件が異なる結果があります。表、散布図、CSVは選んだ出典だけを対象とします。出典内でも組成で平均せず、構造ごとに行を分けています。

MC2D を選び、化学式に MoS2 を入力すると、結晶構造の異なる単層を比較できます。初期表示の横軸 DF2-C09 と縦軸 rVV10 を見比べると、同じ単層に対する結合エネルギーの計算手法による違いを調べられます。汎関数間で最も有利な母結晶が異なる場合があります。

## JARVIS-DFT の安定性指標

- **形成エネルギー**は構成元素の参照状態から化合物を作るときのエネルギー差です。負の値でも、他の化合物へ分解する可能性は残ります。
- **剥離エネルギー**は層を引き離す際のエネルギーの目安です。ここでは原子当たりの値を示します。面積当たりの文献値を比較する場合は原子面密度で換算してください。

元データの凸包からのエネルギー差は全件でゼロのため、安定性の比較には使っていません。合成可能性を調べる際は、競合相を含めた[相図](https://notes.bussei.jp/calc/phase-diagram)やフォノンの虚振動数も確認してください。

## 材料を絞る例

「含む元素」に Mo S と指定し、剥離エネルギーとバンドギャップの散布図から候補を選びます。表の見出しで並び替え、化学式から計算に用いた構造を確認できます。磁気モーメントは計算セル当たりです。非磁性と反強磁性を総磁気モーメントだけで区別することはできません。

## MC2D の結合エネルギー

緩和した母結晶と切り出した緩和前の層の全エネルギー差を、面積当たりで示します。JARVIS の原子当たりの剥離エネルギーとは定義も異なります。MC2D の PBE バンドギャップはスピン非分極計算のため、磁性体では特に注意してください。数値がない項目は空欄にし、ゼロとは区別します。

## 出典と加工内容

D. Campi et al., [The Materials Cloud 2D database](https://doi.org/10.24435/materialscloud:36-nd)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。構造最適化後の UUID がある2,742件を抽出し、結合エネルギーを eV/Å² から meV/Å² に換算しました。DF2-C09 は2,529件、rVV10 は1,583件、ギャップの数値は2,261件です。[ACS Nano 17, 11268–11278 (2023)](https://doi.org/10.1021/acsnano.2c11510)

Kamal Choudhary, [JARVIS-DFT, Figshare v8](https://doi.org/10.6084/m9.figshare.6815705.v8)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）の二次元材料データ d2-12-12-2022 から11列を抽出し、表示名と欠測値を整理しました。[データベースの解説論文](https://doi.org/10.1038/s41524-020-00440-1)

全1,103件のうち剥離エネルギーは748件に収録されています。欠測値は表で「—」、CSVで空欄にし、該当の軸や条件で比較する際に除外します。ギャップの初期表示は optB88-vdW です。

</template>
</ResearchPage>
