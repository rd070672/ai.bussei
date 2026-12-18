---
layout: page
markdownStyles: false
title: 手元のCSVを絞り込む
description: 端末上のCSVから必要な行と列を選び、別のCSVに保存します。ファイルは外部に送信されません。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Local from '../.vitepress/theme/Local.vue'
</script>

<Lab name="local" v-slot="{data}">
  <Local :data="data" />
</Lab>
