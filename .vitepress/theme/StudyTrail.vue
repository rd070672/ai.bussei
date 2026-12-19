<script setup>
import {category} from './directory.mjs'
defineProps({name:String,title:String})
</script>
<template>
 <nav class="trail" aria-label="ページの位置">
  <a href="/">AI</a>
  <template v-if="category(name)"><span>/</span><a href="/#catalog">データベース</a><span>/</span>{{category(name)}}</template>
  <template v-if="name==='local'"><span>/</span><a href="/ml">機械学習</a></template>
  <span>/</span><b aria-current="page">{{title}}</b>
 </nav>
</template>
<style scoped>
.trail{display:flex;gap:4px 10px;align-items:center;flex-wrap:wrap;color:var(--vp-c-text-2);font-size:13px;margin-bottom:18px}
.trail a{color:var(--vp-c-brand-1)}
.trail b{font-weight:500}
</style>
