---
layout: page
markdownStyles: false
title: 超伝導体の転移温度
description: 組成から求めた matminer の特徴量と超伝導転移温度 Tc の相関を、3つの公開資料と統合データで比較します。
---
<script setup>
import Lab from '../.vitepress/theme/Lab.vue'
import Supercon from '../.vitepress/theme/Supercon.vue'
</script>

<Lab name="supercon" v-slot="{data}">
  <Supercon :data="data[0]" />
</Lab>
