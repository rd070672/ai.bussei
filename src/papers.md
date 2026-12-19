---
layout: page
markdownStyles: false
title: arXiv 論文マップ
description: 直近6か月に投稿された cond-mat の論文を分類や研究テーマで絞り込み、材料と物性のつながりを調べます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Papers from '../.vitepress/theme/Papers.vue'
</script>

<Lab name="papers" v-slot="{data}">
  <Papers :data="data" />
</Lab>
