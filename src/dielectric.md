---
layout: page
markdownStyles: false
title: 無機結晶の誘電特性
description: バンドギャップと比誘電率の関係を調べ、結晶ごとに電子とイオンの寄与を比較します。
---
<script setup>
import MPTable from '../.vitepress/theme/MPTable.vue'
import Lab from '../.vitepress/theme/Lab.vue'
import Properties from '../.vitepress/theme/Properties.vue'
</script>

<MPTable dataset="mpDielectric" legacy="Petousis 配布版 v2（1,056件）">
<Lab name="dielectric" v-slot="{data}">
  <Properties name="dielectric" :data="data" />
</Lab>
</MPTable>
