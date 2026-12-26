---
layout: page
markdownStyles: false
title: 0 Kの相安定性
description: 二元系の組成と形成エネルギーから凸包を描き、競合する相を比較します。
---
<script setup>
import ResearchPage from '../.vitepress/theme/ResearchPage.vue'
import Stability from '../.vitepress/theme/Stability.vue'
</script>

<ResearchPage>
<template #source>

[JARVIS-DFT 3D v11](https://doi.org/10.6084/m9.figshare.6815699.v11) ・ [Materials Project 2026.09.28](https://registry.opendata.aws/materials-project/) ・ [Materials Project 2018年版](https://doi.org/10.6084/m9.figshare.7227749.v1)

</template>
<Stability />
<template #notes>

## 計算条件

5つのデータセットで計3,722系を収録しています。複数のデータセットで比較できるのは3,120系です。各版の収録構造やエネルギー補正は異なるため、別々に凸包を計算します。

- [Materials Project の2026年9月28日版](/about#mp2026)の熱力学データから二元系3,118系を抽出しました。組成は還元組成から算出し、[エネルギーの補正方法](https://docs.materialsproject.org/methodology/materials-methodology/thermodynamic-stability/thermodynamic-stability)ごとに別々に凸包を計算しました。GGA/GGA+U/r²SCAN は3,038系・20,369件、GGA/GGA+U は3,038系・20,278件、r²SCAN は2,380系・9,765件です。同じ材料IDが複数の計算法に含まれる場合があります。

- K. Choudhary, JARVIS-DFT 3D v11（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）から OptB88vdW の二元化合物3,507系・22,648構造を抽出しました。
- [A. Jain ほか](https://doi.org/10.1063/1.4812323)の Materials Project の2018年10月18日版（[MIT](<https://ai.bussei.jp/matminer-license.txt>)）から二元化合物2,580系・13,858件を抽出しました。空間群はこの表に含まれません。現在の提供元で改訂された値と異なる場合があります。

横軸は第2元素の原子分率です。例えば A₂B では B の原子分率は 1/3 です。縦軸は各純元素を基準にした原子あたりの形成エネルギーです。同じ組成でも構造が異なる点は残し、その組成での[下側凸包](https://docs.materialsproject.org/methodology/materials-methodology/thermodynamic-stability/phase-diagrams-pds)からの高さを求めます。例えば入力点が −0.30 eV/atom、同じ組成での凸包が −0.35 eV/atom なら、差は +0.05 eV/atom（50 meV/atom）です。形成エネルギーが負でも、より低いエネルギーの相や相の組み合わせが存在する例です。

下側凸包の線分の両端は、その組成域で競合する二つの相を表します。凸包上での安定性は、入力した候補の範囲で決まります。競合相を追加すると判定が変わることがあります。収録値は 0 K の静的な計算値です。有限温度を調べるには、同じ温度・基準でそろえた形成自由エネルギーが必要です。振動、磁気、配置による自由エネルギーの寄与は自動では加算されません。固溶体の組成間隔が粗い場合は、相境界の推定には使えません。

</template>
</ResearchPage>
