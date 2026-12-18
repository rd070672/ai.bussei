---
layout: page
markdownStyles: false
title: Fe・Mn K端のXANES
description: 標準試料と手元の測定を重ね、吸収端の形状や一次微分、2つの標準試料を混ぜたときの一致度を調べます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Xanes from '../.vitepress/theme/Xanes.vue'
</script>

<Lab name="xanes" v-slot="{data}">
  <Xanes :data="data" />
</Lab>
