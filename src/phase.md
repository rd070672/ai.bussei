---
layout: page
markdownStyles: false
title: 二元系状態図
description: 元素の組み合わせと熱力学評価を選び、計算された相境界と不変反応の温度・組成を読み取れます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Phase from '../.vitepress/theme/Phase.vue'
</script>

<Lab name="phase" v-slot="{data}">
  <Phase :data="data" />
</Lab>
