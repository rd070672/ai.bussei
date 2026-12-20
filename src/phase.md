---
layout: page
markdownStyles: false
title: 二元系状態図の比較
description: 熱力学評価を最大3件選んで、相境界と不変反応の温度・組成を比較できます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Phase from '../.vitepress/theme/Phase.vue'
</script>

<Lab name="phase" v-slot="{data}">
  <Phase :data="data" />
</Lab>
