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

[JARVIS-DFT 3D v11](https://doi.org/10.6084/m9.figshare.6815699.v11) ・ [Materials Project 2018年版](https://doi.org/10.6084/m9.figshare.7227749.v1)

</template>
<Stability />
<template #notes>

## 計算条件

2つの出典を合わせて3,608系を収録しています。両方にデータがある2,479系では、出典ごとの凸包の頂点を比較できます。

- K. Choudhary, JARVIS-DFT 3D v11（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）から OptB88vdW の二元化合物3,507系・22,648構造を抽出しました。
- [A. Jain ほか](https://doi.org/10.1063/1.4812323)の Materials Project の2018年10月18日版（[MIT](<https://ai.bussei.jp/matminer-license.txt>)）から二元化合物2,580系・13,858件を抽出しました。空間群はこの表に含まれません。現在の提供元で改訂された値と異なる場合があります。

原子数からモル分率を計算し、純元素の形成エネルギーを0とします。同じ組成の異なる構造も残し、下側の凸包との差を求めます。分解先は両端の頂点に対応する候補です。

0 K の静的な計算値です。有限温度では、各温度で同じ基準の形成自由エネルギーを用意してください。入力点の下側凸包を計算します。振動、磁気、配置の寄与は自動で加算されません。固溶体の組成が粗い場合、相境界の推定には使えません。

</template>
</ResearchPage>
