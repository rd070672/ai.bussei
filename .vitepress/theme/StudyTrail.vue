<script setup>
import {parentPage} from './directory.mjs'
defineProps({name:String})
</script>
<template>
 <nav class="trail" aria-label="ページの位置">
  <a href="/">Data &amp; AI ホーム</a><span>/</span><a :href="'/#'+parentPage(name)[0]">{{parentPage(name)[1]}}</a>
 </nav>
</template>
<style scoped>
.trail{display:flex;gap:4px 10px;align-items:center;flex-wrap:wrap;color:var(--vp-c-text-2);font-size:13px;margin-bottom:18px}
.trail a{color:var(--vp-c-brand-1)}
</style>
