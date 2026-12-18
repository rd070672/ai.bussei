---
layout: page
markdownStyles: false
title: 研究動向と分野のつながり
description: 物性分野における10年間の投稿動向を調べ、最近の論文で増えた特徴語と分野横断的な研究を探します。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Trends from '../.vitepress/theme/Trends.vue'
</script>

<Lab name="trends" v-slot="{data}">
  <Trends :data="data" />
</Lab>
