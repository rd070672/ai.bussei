---
layout: page
markdownStyles: false
title: データの前処理
description: 収録データやCSVの行・列を選び、欠損値の確認や特徴量の作成ができます。ファイルは外部に送信されません。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Local from '../.vitepress/theme/Local.vue'
</script>

<Lab name="local" v-slot="{data}">
  <Local :data="data" />
</Lab>
