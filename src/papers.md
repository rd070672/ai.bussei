---
layout: page
markdownStyles: false
title: arXiv 論文マップ
description: 物性物理に関わる論文を主分類とキーワードで絞り込み、研究のつながりと週ごとの投稿動向を調べます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Papers from '../.vitepress/theme/Papers.vue'
</script>

<Lab name="papers" v-slot="{data}">
  <Papers :data="data" />
</Lab>
