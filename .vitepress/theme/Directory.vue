<script setup>
import {computed,ref,onMounted,onUnmounted} from 'vue'
import {sections,examples,filterDirectory,projects,benchmarks} from './directory.mjs'
const term=ref(''),field=ref('')
const shown=computed(()=>filterDirectory(field.value,term.value))
const count=computed(()=>shown.value.reduce((n,[,rows])=>n+rows.length,0))
function legacy(){
 if(location.hash==='#database')location.replace('/elastic')
}
onMounted(()=>{legacy();window.addEventListener('hashchange',legacy)})
onUnmounted(()=>window.removeEventListener('hashchange',legacy))
</script>
<template>
 <div class="bussei-frame explorer directory">
  <section id="research">
   <header class="heading"><h2>解析と比較</h2><a href="#catalog">データベースへ ↓</a></header>
   <nav class="lab-list" aria-label="解析と比較">
    <a v-for="[key,title,detail] in projects" :key="key" :href="'/'+key"><strong>{{title}}</strong><span>{{detail}}</span></a>
    <a href="/ml"><strong>データの機械学習</strong><span>収録データやCSVで回帰・SHAP・次元削減を実行</span></a>
   </nav>
  </section>
  <section id="catalog">
   <header class="heading"><h2>データベース</h2><a href="/local">手元のCSVを使う →</a></header>
   <p class="lab-note"><a class="link" href="/about#datasets">データ別の収録範囲・原論文・利用条件</a>　<a class="link" href="/properties">10物性の相関・機械学習・候補探索 →</a></p>
   <p class="how">グラフや表でデータを絞り込み、そのまま機械学習に使ったり、CSVで保存したりできます。</p>
   <div class="find">
    <input type="search" aria-label="データベースを検索" placeholder="検索　例　鉄損、XAFS、鋼" v-model="term">
    <span role="status">{{count}} 件</span>
   </div>
   <div class="fields" role="group" aria-label="分野で絞り込む">
    <button v-for="name in ['',...sections.map(s=>s[0])]" :key="name" :aria-pressed="field===name" @click="field=name">{{name||'すべて'}}</button>
   </div>
   <p v-if="!count" class="empty">該当するデータがありません。<button class="link" @click="term='';field=''">絞り込みを解除</button></p>
   <section v-for="[name,rows] in shown" :key="name" class="catalog-section">
    <h3>{{name}}</h3>
    <nav class="lab-list" :aria-label="name">
     <a v-for="[key,title,detail] in rows" :key="key" :href="key==='xafs'?'/ml?data=xafs':'/'+key">
      <strong>{{title}}</strong><span>{{detail}}</span>
     </a>
    </nav>
   </section>
  </section>
  <section id="examples">
   <header class="heading"><h2>解析例</h2><a href="#benchmarks">ベンチマークへ ↓</a></header>
   <p class="how">計算済みの結果を使って、手法や条件による違いを確認できます。</p>
   <nav class="lab-list" aria-label="機械学習の解析例">
    <a v-for="[key,title,detail] in examples" :key="key" :href="'/pilot?view='+key"><strong>{{title}}</strong><span>{{detail}}</span></a>
   </nav>
  </section>
  <section id="benchmarks">
   <header class="heading"><h2>ベンチマーク</h2></header>
   <nav class="lab-list" aria-label="ベンチマーク">
    <a v-for="[key,title,detail] in benchmarks" :key="key" :href="'/'+key"><strong>{{title}}</strong><span>{{detail}}</span></a>
   </nav>
  </section>
 </div>
</template>
<style scoped>
#research{margin-bottom:46px}
.directory :is(#examples,#benchmarks){scroll-margin-top:145px;margin:58px 0;padding-top:30px;border-top:2px solid var(--line)}
.how{margin-top:10px;color:var(--muted)}
.find{display:flex;gap:16px;align-items:center;margin:22px 0 14px}
.find input{flex:1;min-width:0;border:1px solid var(--vp-c-divider);background:var(--wash);border-radius:8px;padding:12px 16px;font-size:16px}
.find span{white-space:nowrap;font-weight:650}
.fields{display:flex;gap:6px 10px;flex-wrap:wrap}
.fields button{font-size:14px;font-weight:600;padding:7px 13px;border:1px solid var(--line);border-radius:6px}
.fields button[aria-pressed=true]{color:var(--accent-ink);background:var(--vp-c-brand-soft);border-color:var(--accent-ink)}
.fields button:hover{border-color:var(--accent-ink)}
@media(min-width:1001px){#examples .lab-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:639px){.directory .heading{flex-flow:row wrap;align-items:center;gap:6px}.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.fields button{padding:6px 1px;font-size:13px}.find{gap:8px}.find input{padding:10px}}
</style>
