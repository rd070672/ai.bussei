---
layout: page
markdownStyles: false
title: 永久磁石の候補探索
description: 磁気分極と結晶磁気異方性、相安定性を比較し、希土類を含まない候補を探します。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Magnets from '../.vitepress/theme/Magnets.vue'
</script>

<Lab name="magnets" v-slot="{data}">
  <Magnets :data="data" />
</Lab>
