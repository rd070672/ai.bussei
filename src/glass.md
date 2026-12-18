---
layout: page
markdownStyles: false
title: 三元合金の非晶質形成
description: 組成と作製法ごとの実験結果を三角図で比較し、近傍の組成から非晶質の形成傾向を推定します。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Glass from '../.vitepress/theme/Glass.vue'
</script>

<Lab name="glass" v-slot="{data}">
  <Glass :data="data" />
</Lab>
