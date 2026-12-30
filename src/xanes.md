---
layout: page
markdownStyles: false
title: 実測XANESの比較・解析
description: 18元素の実測スペクトル140件を収録しています。K端またはL₃端を選び、手元のCSVと重ねて吸収端の位置と形状を比較できます。一次微分、2成分の線形結合と残差、主成分分析に対応しています。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Xanes from '../.vitepress/theme/Xanes.vue'
</script>

<Lab name="xanes" v-slot="{data}">
  <Xanes :data="data" />
</Lab>
