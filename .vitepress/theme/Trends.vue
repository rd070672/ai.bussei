<script setup>
import MlLink from './MlLink.vue'
import {ref,computed,watch} from 'vue'
import {line,num,unique} from './atlas.mjs'
import {save} from './research.mjs'
import Figure from './Figure.vue'
const {data}=defineProps({data:Array})
const mode=ref('history'),keyword=ref('skyrmion'),term=ref(''),history=ref([]),err=ref(false),category=ref(''),relative=ref(true)
fetch('/data/history.json').then(r=>r.json()).then(a=>history.value=a).catch(()=>err.value=true)
const topics=computed(()=>unique(history.value.map(r=>r[1])).filter(t=>t!=='all'))
const past=computed(()=>history.value.filter(r=>r[1]===keyword.value).sort((a,b)=>a[0]-b[0]).map(([year,t,count,day])=>{
 const total=history.value.find(r=>r[1]==='all'&&r[0]===year)[2]
 return [year,t,count,total,100*count/total,day]
}))
const validTags=r=>r.tags.filter(t=>t.startsWith('cond-mat.'))
const categories=unique(data.flatMap(validTags)).sort()
const papers=computed(()=>data.filter(r=>(!category.value||r.tags.includes(category.value))&&(!term.value||[r.title,...r.words].join(' ').toLowerCase().includes(term.value.trim().toLowerCase()))))
const end=data.map(r=>r.date).sort().at(-1)
const shift=n=>new Date(Date.parse(end)-86400000*n).toISOString().slice(0,10)
const recent=computed(()=>papers.value.filter(r=>r.date>=shift(14)&&r.date<end))
const prior=computed(()=>papers.value.filter(r=>r.date>=shift(28)&&r.date<shift(14)))
function terms(a){
 const map=new Map()
 for(const r of a)for(const w of new Set(r.words))map.set(w,(map.get(w)||0)+1)
 return map
}
const emerging=computed(()=>{
 const now=terms(recent.value),then=terms(prior.value)
 if(!prior.value.length)return []
 return [...now].map(([k,n])=>[k,n,then.get(k)||0,100*(n/recent.value.length-(then.get(k)||0)/prior.value.length)])
 .filter(r=>r[1]>=4&&r[3]>0).sort((a,b)=>b[3]-a[3])
})
const graph=computed(()=>{
 const edges=new Map(),counts=new Map()
 for(const r of papers.value){
  const tags=unique(validTags(r)).sort()
  for(const [i,a] of tags.entries()){
   counts.set(a,(counts.get(a)||0)+1)
   for(const b of tags.slice(i+1))edges.set(a+' '+b,(edges.get(a+' '+b)||0)+1)
  }
 }
 const pairs=[...edges].map(([k,n])=>[...k.split(' '),n]).sort((a,b)=>b[2]-a[2])
 const nodes=[...counts].sort((a,b)=>b[1]-a[1]).map(([label,n],i)=>{
  const a=2*Math.PI*i/counts.size
  return {label,n,x:330+220*Math.cos(a),y:215+160*Math.sin(a)}
 })
 return {pairs,nodes,find:t=>nodes.find(r=>r.label===t)}
})
const chosen=ref(''),limit=ref(12)
watch([mode,category,term],()=>{chosen.value='';limit.value=12})
const matches=computed(()=>papers.value.filter(r=>!chosen.value||(mode.value==='net'?chosen.value.split(' ').every(t=>r.tags.includes(t)):r.words.includes(chosen.value))))
const yearly=()=>save('papers',['year','title_query','count','cond_mat_total','share_pct','retrieved'],past.value,'arXiv API totalResults; submittedDate, category and title')
function download(){
 if(mode.value==='net')save('papers',['tag_a','tag_b','cooccurrences'],graph.value.pairs,'co-classifications')
 else save('papers',['word','recent','prior','delta_pp','start','midpoint','end_exclusive','recent_total','prior_total'],emerging.value.map(r=>[...r,shift(28),shift(14),end,recent.value.length,prior.value.length]),'TF-IDF top-5 words, two adjacent 14-day windows')
}
</script>
<template>
 <div class="controls">
  <label>集計方法<select v-model="mode"><option value="history">10年間の投稿動向</option><option value="rise">最近増えた特徴語</option><option value="net">分野間のつながり</option></select></label>
  <template v-if="mode==='history'"><label>タイトルの検索語<select v-model="keyword"><option v-for="t in topics" :key="t">{{t}}</option></select></label>
   <label>縦軸<select v-model="relative"><option :value="true">物性分野に占める割合</option><option :value="false">投稿数</option></select></label>
   <button class="export push" :disabled="!past.length" @click="yearly">年別集計をCSVで保存</button>
  </template>
  <template v-else>
   <label>分野<select v-model="category"><option value="">すべて</option><option v-for="c in categories" :key="c">{{c}}</option></select></label>
   <label>題名・特徴語<input v-model="term" type="search" placeholder="例　graphene"></label>
   <button class="export push" @click="download" :disabled="!(mode==='rise'?emerging:graph.pairs).length">集計をCSVで保存</button>
  </template>
 </div>
 <template v-if="mode==='history'">
  <div class="workspace" v-if="past.length">
   <section class="chart"><Figure x="初回投稿年" :y="relative?'構成比（%）':'投稿数（件）'" :lines="[line(keyword,past.map(r=>[r[0],r[relative?4:2]]),'D')]"/>
    <p class="lab-note">arXiv API で各年の cond-mat.* を検索し、タイトルが検索語に一致する投稿の割合を求めました。年別集計は下の論文マップの収録期間に依存しません。検索語の表記ゆれや分類変更の影響があります。</p>
   </section>
   <aside class="detail"><h3>年別の投稿数</h3><dl><div v-for="r in past" :key="r[0]"><dt>{{r[0]}}年</dt><dd>{{r[2]}} / {{num(r[3])}} 件　{{r[4].toFixed(3)}}%</dd></div></dl><p class="small">取得日 {{past.at(-1)[5]}}</p></aside>
  </div>
  <p v-else>{{err?'年別データを取得できません。':'集計を読み込み中…'}}</p>
 </template>
 <template v-else>
  <div class="readout">論文マップ収録分　{{papers.length}} / {{data.length}} 件 ・ 最終日 {{end}}</div>
  <template v-if="mode==='rise'">
   <p class="lab-note">前期 {{shift(28)}}〜{{shift(15)}}（{{prior.length}}件）と後期 {{shift(14)}}〜{{shift(1)}}（{{recent.length}}件）を比較。各論文のTF-IDF上位5語のうち後期に4件以上あり、構成比が増えた語を表示します。語を押すと関連論文に絞り込めます。</p>
   <div class="scrolltable"><table><thead><tr><th>特徴語</th><th>前期</th><th>後期</th><th>上昇幅（ポイント）</th></tr></thead><tbody><tr v-for="[k,n,b,d] in emerging" :key="k"><td><button class="text-btn" @click="chosen=k">{{k}}</button></td><td>{{b}}</td><td>{{n}}</td><td><meter :max="emerging[0][3]" :value="d"/> +{{d.toFixed(3)}}</td></tr></tbody></table></div>
   <p v-if="!emerging.length">比較できる語がありません。分野や検索語の条件を広げてください。</p>
  </template>
  <div class="workspace" v-else>
   <section class="chart"><svg viewBox="0 0 660 430" role="img" aria-label="物性分野の分類の共起ネットワーク">
    <line v-for="[a,b,n] in graph.pairs" :key="a+b" :x1="graph.find(a).x" :y1="graph.find(a).y" :x2="graph.find(b).x" :y2="graph.find(b).y" stroke="var(--vp-c-brand-1)" :stroke-width="1+11*n/graph.pairs[0][2]" opacity=".42"/>
    <g v-for="r in graph.nodes" :key="r.label" @click="chosen=r.label" style="cursor:pointer"><circle :cx="r.x" :cy="r.y" :r="6+18*Math.sqrt(r.n/papers.length)" fill="var(--vp-c-brand-1)"/><text :x="r.x" :y="r.y+(r.y>215?39:-26)" text-anchor="middle">{{r.label.slice(9)}} ({{r.n}})</text></g>
   </svg><p class="lab-note">円は分野、線の太さは両分野に登録された論文数です。引用関係を示す図ではありません。</p></section>
   <aside class="detail"><h3>分野の組み合わせ</h3><ul><li v-for="[a,b,n] in graph.pairs.slice(0,12)" :key="a+b"><button @click="chosen=a+' '+b"><b>{{a.slice(9)}}</b><span>{{b.slice(9)}}</span><span>{{n}}件</span></button></li></ul><p v-if="!graph.pairs.length">重複分類はありません。</p></aside>
  </div>
  <section class="listing"><div class="row"><h3>関連論文　{{matches.length}}件</h3><button class="link" v-if="chosen" @click="chosen=''">{{chosen}} × 解除</button>
   <button :disabled="!matches.length" class="link" @click="save('papers',['id','date','title','tags','url'],matches.map(r=>[r.id,r.date,r.title,r.tags.join(' '),'https://arxiv.org/abs/'+r.id]),'selected metadata')">書誌情報をCSVで保存</button></div>
   <MlLink name="papers" :rows="matches" :disabled="!matches.length"/>
   <p v-for="r in matches.slice(0,limit)" :key="r.id" class="lab-note">{{r.date}}　<a :href="'https://arxiv.org/abs/'+r.id">{{r.title}}</a></p>
   <button v-if="matches.length>limit" class="secondary" @click="limit+=20">さらに表示</button>
  </section>
 </template>
 <a href="/papers" class="secondary">個々の論文をマップで見る →</a>
</template>
