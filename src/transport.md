---
layout: page
markdownStyles: false
title: 磁気抵抗とホール効果
description: EuIn₂As₂の磁場掃引データを比較します。2キャリアモデルによる計算と、手元のCSVによる磁気抵抗の角度解析も行えます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Transport from '../.vitepress/theme/Transport.vue'
</script>

<Lab name="transport" v-slot="{data}">
  <Transport :data="data" />
</Lab>
