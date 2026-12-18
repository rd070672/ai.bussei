---
layout: page
markdownStyles: false
title: 鋼の強度と延性
description: 引張強さと破断伸びを比較し、両方が大きい鋼の合金組成を調べます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Properties from '../.vitepress/theme/Properties.vue'
</script>

<Lab name="steel" v-slot="{data}">
  <Properties name="steel" :data="data" />
</Lab>
