<script setup>
import {useData} from 'vitepress'
import {computed,ref} from 'vue'
import ResetButton from './ResetButton.vue'
import StudyTrail from './StudyTrail.vue'
import SurrogateNote from './SurrogateNote.vue'
import {parentPage} from './directory.mjs'
const {page}=useData()
const version=ref(0)
const name=computed(()=>page.value.relativePath.replace(/^en\//,'').replace(/\.md$/,''))
const section=computed(()=>parentPage(name.value))
</script>
<template>
 <main class="bussei-frame explorer lab research">
  <StudyTrail :name="name"/>
  <header class="heading"><h1>{{page.title}}</h1><ResetButton v-if="section[0]==='preprocessing'||section[0]==='research'||['equilibrium','stability'].includes(name)" confirm-reset="表示と入力を初期状態に戻しますか？" @reset="version++"/></header>
  <p class="intro">{{page.description}}</p>
  <SurrogateNote/>
  <div class="source-line"><slot name="source"/></div>
  <div :key="version"><slot/></div>
  <article class="vp-doc"><slot name="notes"/></article>
  <footer v-if="section[2].length" class="references"><nav><a v-for="[key,title] in section[2].filter(r=>r[0]!==name)" :href="'/'+key" :key="key">{{title}} →</a></nav></footer>
 </main>
</template>
<style>
.research .source-line{font-size:14px;line-height:1.75;margin:0 0 18px;overflow-wrap:anywhere}
.research .source-line a{color:var(--vp-c-brand-1);text-decoration:underline}
.research .intro{margin:12px 0 24px;color:var(--muted);max-width:60em}
.research .controls{margin:14px 0 20px}
.research .controls input:not([type=checkbox]),.research .controls select{max-width:min(320px,100%);min-width:0}
.research .controls label{max-width:100%}
.research .controls input[type=number]{width:124px}
.research .controls input[type=file]{padding:6px;line-height:1.5;height:auto}
.research .panel{margin:18px 0;padding:16px 20px;border-left:3px solid var(--accent);background:var(--wash);border-radius:0 8px 8px 0}
.research .small{font-size:14px;color:var(--muted);margin-block:10px}
.research .grid-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;align-items:start}
.research .tabular{max-width:100%;overflow:auto;max-height:540px;margin:18px 0}
.research .tabular table{min-width:100%;white-space:nowrap;font-size:14px;border-collapse:collapse}
.research .tabular :is(th,td){padding:10px 12px;border-bottom:1px solid var(--line);text-align:right}
.research .tabular th{position:sticky;top:0;background:var(--wash);z-index:2}
.research .tabular :is(th,td):first-child{text-align:left;position:sticky;left:0;background:var(--vp-c-bg);z-index:1}
.research .tabular th:first-child{z-index:3;background:var(--wash)}
.research .tabular .marked{background:var(--vp-c-brand-soft);font-weight:650}
.research .tabular tr:hover{background:var(--wash)}
.research .secondary{padding:8px 14px;border:1px solid var(--line);border-radius:7px;min-height:42px}
.research textarea{width:100%;border:1px solid var(--line);padding:12px;font:14px/1.6 monospace;border-radius:7px;resize:vertical}
.research h3{margin:20px 0 10px}
.research svg{display:block;width:100%;max-width:700px;margin:auto}
.research svg text{fill:currentColor;font-size:14px}
.research .vp-doc div[class*="language-"]{margin-inline:0;max-width:100%}
.research .vp-doc{max-width:840px;margin:40px 0 0}
.research [role=alert]{color:var(--vp-c-danger-1);margin-block:14px}
@media(max-width:760px){.research .grid-two{grid-template-columns:100%;gap:10px}.research .controls label{min-width:0}.research .tabular{font-size:13px}.research .panel{padding:12px}}
</style>
