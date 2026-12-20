<script setup>
import {computed,ref,onMounted,onUnmounted} from 'vue'
import {sections,examples,filterDirectory,analyses,analysisLink,discovery,benchmarks} from './directory.mjs'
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
  <section id="discovery">
   <header class="heading"><h2>物質探索</h2></header>
   <p class="how">目標物性から候補を絞り込み、組成や相安定性を比較します。数値や出典は<a class="link" href="#catalog">データベース</a>で、解析の手順は<a class="link" href="#examples">解析例</a>で確認できます。</p>
   <nav class="lab-list" aria-label="物質探索">
    <a v-for="[key,title,detail] in discovery" :key="key" :href="'/'+key"><strong>{{title}}</strong><span>{{detail}}</span></a>
   </nav>
  </section>
  <section id="research">
   <header class="heading"><h2>データの解析</h2><a href="#examples">解析例へ ↓</a></header>
   <section v-for="[kind,items] in analyses" :key="kind" class="catalog-section">
    <h3>{{kind}}</h3>
    <nav class="lab-list" :aria-label="kind">
     <a v-for="[key,title,detail] in items" :key="key" :href="'/'+key"><strong>{{title}}</strong><span>{{detail}}</span></a>
    </nav>
   </section>
  </section>
  <section id="catalog">
   <header class="heading"><h2>データベース</h2><a href="/local">手元のCSVを使う →</a></header>
   <p class="lab-note"><a class="link" href="/about#datasets">データ別の収録範囲・原論文・利用条件</a>　<a class="link" href="/properties">10物性の相関・機械学習・候補探索 →</a></p>
   <p class="how">タイトルを選ぶと収録値と出典を確認できます。下の解析リンクでは、各データに適した手法を選択した状態で開きます。</p>
   <div class="find">
    <input type="search" aria-label="データベースを検索" placeholder="検索　例　鉄損、XAFS、鋼" v-model="term">
    <span role="status">{{count}} 件</span>
   </div>
   <div class="fields" role="group" aria-label="分野で絞り込む">
    <button v-for="name in ['',...sections.map(s=>s[0])]" :key="name" :aria-pressed="field===name" @click="field=name">{{name||'すべて'}}</button>
   </div>
   <p v-if="!count" class="empty">該当するデータがありません。<button class="link" @click="term='';field=''">絞り込みを解除</button></p>
   <section v-for="[name,rows] in shown" :key="name" :id="name==='層状物質'?'layered-materials':undefined" class="catalog-section">
    <h3>{{name}}</h3>
    <nav class="lab-list" :aria-label="name">
     <div class="data-entry" v-for="[key,title,detail] in rows" :key="key">
      <a :href="key==='xafs'?'/ml?data=xafs':'/'+key"><strong>{{title}}</strong><span>{{detail}}</span></a>
      <a class="next-method" :href="analysisLink(key)[0]">{{analysisLink(key)[1]}} →</a>
     </div>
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
.explorer.directory{padding-top:40px}
.directory > section{scroll-margin-top:145px}
.directory > section + section{margin-top:32px}
.directory .heading{padding-bottom:10px;border-bottom:2px solid var(--vp-c-brand-1)}
.directory .heading h2{font-size:1.25rem;line-height:1.6;font-weight:600}
.directory .data-entry a:after{content:none}
.directory .data-entry :is(strong,span){display:block}
.data-entry{min-width:0;border-bottom:1px solid var(--line);padding:15px 0}
.directory .data-entry a{display:block;padding:0;border:0}
.directory .data-entry .next-method{font-size:13px;margin-top:8px;color:var(--vp-c-brand-1);font-weight:600}
.directory .data-entry a:hover{text-decoration:underline}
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
