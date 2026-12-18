---
layout: page
markdownStyles: false
title: 熱電材料の性能指数
description: 温度ごとに無次元性能指数 zT を比較し、ゼーベック係数や熱伝導率との関係を調べます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Properties from '../.vitepress/theme/Properties.vue'
</script>

<Lab name="thermoelectric" v-slot="{data}">
  <Properties name="thermoelectric" :data="data" />
</Lab>
