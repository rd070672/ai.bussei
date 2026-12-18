---
layout: page
markdownStyles: false
title: 鋼の加工・熱処理と機械特性
description: 945論文から抽出された測定値を鋼種や熱処理、試験温度で比較し、原論文の記載箇所までたどれます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Process from '../.vitepress/theme/Process.vue'
</script>

<Lab name="process" v-slot="{data}">
  <Process :data="data" />
</Lab>
