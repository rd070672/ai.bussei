---
layout: page
markdownStyles: false
title: ホイスラー合金の磁性
description: 価電子数と磁気モーメントの関係を、結晶構造やフェルミ準位のスピン分極率と照らし合わせます。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Properties from '../.vitepress/theme/Properties.vue'
</script>

<Lab name="heusler" v-slot="{data}">
  <Properties name="heusler" :data="data" />
</Lab>
