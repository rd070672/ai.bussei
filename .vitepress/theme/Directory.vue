<script setup>
import {computed,ref,nextTick,onMounted,onUnmounted} from 'vue'
import {sections,filterDirectory,preprocessing,analysisLink,learning,papers,benchmarks} from './directory.mjs'
const term=ref(''),field=ref('')
const shown=computed(()=>filterDirectory(field.value,term.value))
const count=computed(()=>shown.value.reduce((n,[,rows])=>n+rows.length,0))
const directory=ref(null)
async function reveal(event){
 const link=event?.type==='click'?event.target.closest('a'):location
 if(link?.origin!==location.origin||link.pathname!==location.pathname||!link.hash)return
 const hash=link.hash
 if(hash==='#database')return location.replace(location.pathname.startsWith('/en/')?'/en/elastic':'/elastic')
 if(hash==='#discovery')return location.replace(location.pathname.startsWith('/en/')?'/en/#catalog':'/#catalog')
 // The requested subsection may be absent while a filter is active.
 const reset=hash==='#layered-materials'&&(field.value||term.value)
 if(reset){
  field.value='';term.value=''
  await nextTick()
 }
 const target=document.getElementById(hash.slice(1))
 const section=target?.closest('details')
 if(section?.parentElement===directory.value&&(!section.open||reset)){
  section.open=true
  target.scrollIntoView()
 }
}
onMounted(()=>{
 reveal()
 document.addEventListener('click',reveal,true)
 window.addEventListener('hashchange',reveal)
})
onUnmounted(()=>{
 document.removeEventListener('click',reveal,true)
 window.removeEventListener('hashchange',reveal)
})
</script>
<template>
 <div ref="directory" class="bussei-frame explorer directory">
  <details id="catalog" open>
   <summary><h2>データベース</h2></summary>
   <p class="how"><a class="link" href="/about#datasets">収録範囲・出典・利用条件 →</a> <a class="link" href="/local">手元のCSVを使う →</a></p>
   <p class="how"><a class="link" href="/ml">物性の予測と要因分析（回帰・SHAP）</a>でデータセットを選んで解析できます。</p>
   <details class="data-guide">
    <summary>実測値・計算値・予測値の見方</summary>
    <ul>
     <li>実測値は試料と測定条件を確認します。例えば鉄損は同じ材料でも周波数や磁束密度で変わります。</li>
     <li>計算値を比較するときは、結晶構造や計算手法、近似の違いを確認します。</li>
     <li>機械学習の予測値は、学習データの範囲と、学習に使わなかったデータでの誤差を確認します。</li>
    </ul>
   </details>
   <div class="find">
    <input type="search" aria-label="データベースを検索" placeholder="検索　例　鉄損、XAFS、鋼" v-model="term">
    <span role="status">{{count}} 件</span>
   </div>
   <div class="fields" role="group" aria-label="分野で絞り込む">
    <button v-for="name in ['',...sections.map(s=>s[0])]" :key="name" :aria-pressed="field===name" @click="field=name">{{name||'すべて'}}</button>
   </div>
   <p v-if="!count" class="empty">該当するデータがありません。<button class="link" @click="term='';field=''">絞り込みを解除</button></p>
   <section v-for="[name,rows] in shown" :key="name" :id="name==='層状材料'?'layered-materials':undefined" class="catalog-section">
    <h3>{{name}}</h3>
    <nav class="lab-list" :aria-label="name">
     <div class="data-entry" v-for="[key,title,detail] in rows" :key="key">
      <a :href="key==='xafs'?'/ml?data=xafs':'/'+key"><strong>{{title}}</strong><span>{{detail}}</span></a>
      <a v-if="!analysisLink(key)[0].includes('&method=rf')" class="next-method" :href="analysisLink(key)[0]">{{analysisLink(key)[1]}} →</a>
     </div>
    </nav>
   </section>
  </details>
  <details v-for="[id,title,rows] in [['preprocessing','前処理・特徴量生成',preprocessing],['research','機械学習',learning],['papers','論文・研究動向',papers],['benchmarks','ベンチマーク',benchmarks]]" :id="id" :key="id" open>
   <summary><h2>{{title}}</h2></summary>
   <nav class="lab-list" :aria-label="title">
    <a v-for="[key,label,detail] in rows" :key="key" :id="key==='pilot'?'examples':undefined" :href="'/'+key"><strong>{{label}}</strong><span>{{detail}}</span></a>
   </nav>
  </details>
 </div>
</template>
<style scoped>
.explorer.directory{padding-top:40px}
.directory :is(details,#layered-materials,#examples){scroll-margin-top:90px}
.directory > details + details{margin-top:32px}
summary{cursor:pointer;padding-bottom:10px;border-bottom:2px solid var(--vp-c-brand-1);font-size:1.25rem;line-height:1.6;font-weight:600}
summary::marker,summary:hover{color:var(--vp-c-brand-1)}
summary:focus-visible{outline:2px solid var(--vp-c-brand-1);outline-offset:4px}
.directory summary h2{display:inline;font:inherit}
.directory .data-entry a:after{content:none}
.directory .data-entry :is(strong,span){display:block}
.data-entry{min-width:0;border-bottom:1px solid var(--line);padding:15px 0}
.directory .data-entry a{display:block;padding:0;border:0}
.directory .data-entry .next-method{font-size:13px;margin-top:8px;color:var(--vp-c-brand-1);font-weight:600}
.directory .data-entry a:hover{text-decoration:underline}
.directory>details:not(#catalog) .lab-list{border-top:0;margin-top:0}.how{margin-top:10px;color:var(--muted)}
.how a+a{margin-inline-start:12px}
.data-guide{margin-top:10px}
.data-guide summary{font-size:1rem;border:0;padding:4px 0;color:var(--vp-c-brand-1)}
.data-guide ul{padding-left:1.4em;list-style:disc;line-height:1.75}
.data-guide li{margin-block:6px}
.find{display:flex;gap:16px;align-items:center;margin:22px 0 14px}
.find input{flex:1;min-width:0;border:1px solid var(--vp-c-divider);background:var(--wash);border-radius:8px;padding:12px 16px;font-size:16px}
.find span{white-space:nowrap;font-weight:650}
.fields{display:flex;gap:6px 10px;flex-wrap:wrap}
.fields button{font-size:14px;font-weight:600;padding:7px 13px;border-bottom:2px solid transparent}
.fields button[aria-pressed=true]{color:var(--accent-ink);border-color:var(--accent-ink)}
.fields button:hover{border-color:var(--accent-ink)}
@media(min-width:1001px){:is(#research,#preprocessing,#papers) .lab-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:639px){.how a+a{display:block;margin-inline-start:0}.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding-right:26px}.fields button:first-child{grid-column:1/-1}.fields button{padding:6px 1px;font-size:13px}.find{gap:8px}.find input{padding:10px}}
</style>
