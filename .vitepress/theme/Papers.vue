<script setup>
import MlLink from './MlLink.vue'
import {ref,computed,watch,watchEffect,onMounted,onBeforeUnmount} from 'vue'
import {useData} from 'vitepress'
import {fmt,save,tally,trend} from './research.mjs'
const {data}=defineProps({data:Array})
const {isDark}=useData()
const category=ref(''),query=ref(''),chosen=ref(data.find(r=>r.category==='cond-mat.mtrl-sci')?.id||''),start=ref(''),end=ref(''),limit=ref(20),canvas=ref(),hint=ref('')
const all=new Map(data.map(r=>[r.id,r]))
const categories=tally(data.map(r=>r.category))
import TopicPanel from './TopicPanel.vue'
const tags=[...new Set(data.flatMap(r=>r.tags).filter(k=>k.startsWith('cond-mat.')))].sort()
const classes=[...tags,'quant-ph']
const tag=ref(''),view=ref('map'),layout=ref('tsne'),color=ref('category'),cluster=ref(-1),subset=ref(),caption=ref('')
const tabs={map:'論文マップ',heat:'分類別の分布',outlook:'研究テーマの将来性',graph:'材料と物性の知識グラフ',gaps:'未開拓領域の探索'}
const groups=Array.from({length:16},(_,i)=>tally(data.filter(r=>r.cluster===i).flatMap(r=>r.words)).slice(0,3).map(([k])=>k).join('・'))
function change(v){
 view.value=v
 const url=new URL(location.href)
 if(v==='map')url.searchParams.delete('view')
 else url.searchParams.set('view',v)
 history.replaceState(history.state,'',url)
}
function focus(rows,title){
 subset.value=new Set(rows.map(r=>r.id));caption.value=title
 chosen.value=rows[0]?.id||'';change('map')
}
onMounted(()=>{
 const key=new URLSearchParams(location.search).get('view')
 if(Object.hasOwn(tabs,key))view.value=key
})
const names={'cond-mat.mtrl-sci':'材料科学','cond-mat.mes-hall':'メゾスコピック系・量子ホール効果','cond-mat.str-el':'強相関電子系','cond-mat.stat-mech':'統計力学','cond-mat.soft':'ソフトマター','cond-mat.supr-con':'超伝導','cond-mat.quant-gas':'量子気体','cond-mat.dis-nn':'ランダム系・ニューラルネットワーク','cond-mat.other':'その他の物性物理','quant-ph':'量子物理'}
const palette=['#268e90','#627dd7','#d166a5','#dc762c','#269e61','#9c72d2','#b29437','#ba5168','#608535','#5e6abd','#9996bd','#119cc5','#d49152','#b34fab','#368475','#94774d','#929cad']
const group=s=>classes.indexOf(s)<0?16:classes.indexOf(s)
const inkFor=r=>palette[color.value==='cluster'?r.cluster:group(r.category)]
const label=s=>names[s]||s
const first=data.at(-1).window,last=data[0].until
const selected=computed(()=>{
 const terms=query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
 return data.filter(r=>(!subset.value||subset.value.has(r.id))&&(!tag.value||r.tags.includes(tag.value))&&(cluster.value===-1||cluster.value===r.cluster)&&(!category.value||r.category===category.value)&&(!start.value||r.date>=start.value)&&(!end.value||r.date<=end.value)&&
 terms.every(t=>[r.title,r.id,...r.tags,...r.words].join(' ').toLowerCase().includes(t)))
})
const current=computed(()=>selected.value.find(r=>r.id===chosen.value)||selected.value[0])
const related=computed(()=>current.value?.related.map(([id,score])=>[all.get(id),score])||[])
const weeks=computed(()=>trend(data,selected.value))
const peak=computed(()=>Math.max(1,...weeks.value.map(w=>w[1])))
const keywords=computed(()=>tally(selected.value.flatMap(r=>r.words)).slice(0,10))
const distribution=computed(()=>tally(selected.value.map(r=>r.category)))
const selectedSet=computed(()=>new Set(selected.value))
watch(selected,()=>{limit.value=20;hint.value=''})
function reset(){subset.value=null;tag.value='';cluster.value=-1;category.value='';query.value='';start.value='';end.value=''}
function choose(r){
 if(!selectedSet.value.has(r))reset()
 chosen.value=r.id
 hint.value=r.title
}
const panel=ref()
function focusPaper(r){
 change('map')
 choose(r)
 panel.value?.scrollIntoView({block:'start',behavior:'instant'})
}
const bound=key=>{const a=data.map(r=>typeof key==='number'?r.svd[key]:r[key]);return [Math.min(...a),Math.max(...a)]}
const [xmin,xmax]=bound('x'),[ymin,ymax]=bound('y')
const [u0,u1]=bound(0),[v0,v1]=bound(1)
let coordinates=new Map(),observer
function draw(){
 const el=canvas.value
 if(!el||view.value!=='map')return
 const w=el.clientWidth,h=el.clientHeight,dpr=Math.min(window.devicePixelRatio||1,3)
 el.width=w*dpr;el.height=h*dpr
 const ctx=el.getContext('2d')
 ctx.scale(dpr,dpr)
 const svd=layout.value==='svd'
 const [xlo,xhi,ylo,yhi]=svd?[u0,u1,v0,v1]:[xmin,xmax,ymin,ymax]
 const s=Math.min((w-24)/(xhi-xlo),(h-24)/(yhi-ylo))
 const xy=r=>[w/2+((svd?r.svd[0]:r.x)-(xlo+xhi)/2)*s,h/2-((svd?r.svd[1]:r.y)-(ylo+yhi)/2)*s]
 coordinates=new Map()
 const mark=(r,size,color)=>{
  const [x,y]=xy(r);ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill()
 }
 const ink=isDark.value?'#ffefe4':'#191f37'
 for(const r of selected.value){
  coordinates.set(r,xy(r));mark(r,selected.value.length<400?3.8:Math.max(1,w/490),inkFor(r)+'ca')
 }
 const active=current.value
 if(!active)return
 const connected=related.value.filter(([r])=>coordinates.has(r))
 ctx.strokeStyle=ink;ctx.lineWidth=1.3;ctx.beginPath()
 for(const [r] of connected){ctx.moveTo(...xy(active));ctx.lineTo(...xy(r))}
 ctx.stroke()
 for(const [r] of connected){mark(r,5,ink);mark(r,3,inkFor(r))}
 mark(active,8,ink);mark(active,5,'#fff');mark(active,3.5,'#df6200')
}
watchEffect(draw,{flush:'post'})
onMounted(()=>{observer=new ResizeObserver(draw);observer.observe(canvas.value)})
onBeforeUnmount(()=>observer?.disconnect())
function hit(event,commit=false){
 const rect=canvas.value.getBoundingClientRect()
 let best=commit?400:80,point
 for(const [r,[x,y]] of coordinates){
  const d=(x+rect.left-event.clientX)**2+(y+rect.top-event.clientY)**2
  if(d<best){best=d;point=r}
 }
 hint.value=point?.title||''
 if(commit&&point)choose(point)
}
const link=r=>'https://arxiv.org/abs/'+r.id
function download(){
 save('papers',['id','submitted_utc','title','primary_category','categories','keywords','tsne_x','tsne_y','svd_2','svd_3','cluster','similar_ids','cosine_scores','url'],
 selected.value.map(r=>[r.id,r.date,r.title,r.category,r.tags.join(' '),r.words.join(' '),r.x,r.y,...r.svd,r.cluster+1,r.related.map(t=>t[0]).join(' '),r.related.map(t=>t[1]).join(' '),link(r)]),'Bussei.jp / TF-IDF, SVD and t-SNE on '+first+' to '+last)
}
function saveTrend(){
 save('papers',['week_start_utc','matched','corpus','share','first_date','last_date','primary_category','query','from','through'],weeks.value.map(w=>[...w,first,last,category.value,query.value,start.value,end.value]),'Bussei.jp / weekly counts')
}
</script>
<template>
 <div class="views"><button v-for="(title,k) in tabs" :key="k" :aria-pressed="view===k" @click="change(k)">{{title}}</button></div>
 <p class="range">{{first}} 〜 {{last}}（UTC）　{{fmt(data.length)}} 件のうち {{fmt(selected.length)}} 件を表示</p>
 <div class="controls compact">
  <label style="flex:1 1 210px">論文検索<input style="width:100%" type="search" v-model="query" placeholder="タイトル・特徴語・分類・ID" aria-label="タイトル・特徴語・分類・ID"></label>
  <label>cond-mat（副分類を含む）<select v-model="tag"><option value="">すべて</option><option v-for="c in tags" :value="c" :key="c">{{label(c)}}</option></select></label>
  <button class="secondary" @click="reset">絞り込みを解除</button>
  <button class="export push" @click="download" :disabled="!selected.length">論文一覧をCSVで保存</button>
  <MlLink name="papers" :rows="selected" :disabled="!selected.length"/>
 </div>
 <details class="more">
  <summary>主分類・期間・グループで絞り込む {{[category,start,end,cluster>=0?'グループ '+(cluster+1):''].filter(Boolean).join(' / ')}}</summary>
  <div class="controls compact">
  <label style="max-width:min(100%,285px)">主分類<select v-model="category"><option value="">全{{categories.length}}分類</option><option v-for="[c,n] in categories" :key="c" :value="c">{{label(c)}}{{names[c]?' / '+c:''}} ({{n}})</option></select></label>
  <label>初回投稿日（開始）<input v-model="start" type="date" :min="first" :max="end||last"></label>
  <label>初回投稿日（終了）<input v-model="end" type="date" :min="start||first" :max="last"></label>
  <label>機械学習によるグループ<select v-model="cluster"><option :value="-1">全グループ</option><option v-for="(k,i) in groups" :key="i" :value="i">{{i+1}}　{{k}}</option></select></label>
  </div>
 <div class="row examples">
  <span>検索例</span>
  <button v-for="word in ['spin Hall','superconductivity','graphene']" :key="word" type="button" class="link" @click="query=word">{{word}}</button>
  <span>空白で区切ると、すべての語を含む論文を検索します。</span>
 </div>
 </details>
 <button v-if="subset" class="secondary" @click="subset=null">{{caption}} の選択を解除 ×</button>
 <div class="controls compact" v-if="view==='map'">
  <label v-if="view==='map'">点の配置<select v-model="layout"><option value="tsne">t-SNE（近傍）</option><option value="svd">SVD（第2・第3成分）</option></select></label>
  <label v-if="view==='map'">色分け<select v-model="color"><option value="category">主分類</option><option value="cluster">機械学習によるグループ</option></select></label>
 </div>
 <TopicPanel v-if="view!=='map'" :data="data" :rows="selected" :view="view" :names="names" @focus="focus"/>
 <div class="workspace" ref="panel" v-show="view==='map'">
  <section class="chart">
   <div class="row"><h3>研究テーマの分布</h3><strong role="status">{{fmt(selected.length)}} / {{fmt(data.length)}} 件</strong></div>
   <div class="map">
    <canvas ref="canvas" @pointermove="hit($event)" @pointerleave="hint=''" @click="hit($event,true)" role="img" aria-label="論文の類似度マップ。下の一覧からも論文を選べます。"></canvas>
    <p v-if="start && end && start>end" role="alert">終了日には開始日以降の日付を指定してください。</p>
    <p v-else-if="!selected.length" role="status">該当する論文がありません。検索語を減らすか、投稿日を収録期間（{{first}} 〜 {{last}}）内で広げてください。</p>
   </div>
   <p class="readout">{{hint||'点を選ぶと、タイトルと関連する論文を表示します。'}}</p>
   <div v-if="color==='category'" class="legend">
    <button v-for="(c,i) in classes" :key="c" :style="{'--point':palette[i]}" @click="category=category===c?'':c" :aria-pressed="category===c"><i/>{{label(c)}}</button>
    <span style="--point:#929cad"><i/>その他</span>
   </div>
   <div v-else class="legend"><button v-for="(k,i) in groups" :key="i" :style="{'--point':palette[i]}" :aria-pressed="cluster===i" @click="cluster=cluster===i?-1:i"><i/>{{i+1}} {{k}}</button></div>
  </section>
  <aside class="detail" v-if="current">
   <div class="row"><span class="hint">{{current.date}} · {{current.category}}</span><a :href="link(current)" target="_blank" rel="noopener">arXiv ↗</a></div>
   <h3>{{current.title}}</h3>
   <p class="small">{{current.words.join(' · ')}}</p>
   <h4>類似論文</h4>
   <button class="paper-link text-btn" v-for="[r,score] in related" :key="r.id" @click="choose(r)"><b>{{score.toFixed(3)}}</b> {{r.title}}</button>
   <p class="hint">各行の数値はタイトルと抄録のコサイン類似度です。全件から上位5件を選び、表示範囲内の論文と線で結びます。範囲外の論文を選ぶと絞り込みを解除します。</p>
  </aside>
 </div>
 <p class="lab-note">{{first}} 〜 {{last}}（UTC）に初回投稿された、cond-mat.* を分類に含む取得分です。配置は TF-IDF の特異値分解（SVD）または t-SNE、機械学習による色分けは64次元の特徴を使った k-means です。16群の番号は更新ごとに変わります。近傍のまとまりを読むための図で、軸の向きや遠く離れた群の距離に物理的な意味はありません。線は引用関係を表しません。</p>
 <section class="listing">
  <div class="row"><h3>週ごとの投稿数と構成比</h3><button class="secondary" @click="saveTrend">週別集計をCSVで保存 ↓</button></div>
  <div v-for="[date,n,total,f] in weeks" :key="date" class="week"><time>{{date.slice(5).replace('-','/')}}〜</time><span><em :style="{width:(100*n/peak)+'%'}"/></span><b>{{n}} / {{total}}</b><span>{{(100*f).toFixed(1)}}%</span></div>
  <p class="hint">月曜始まり。分母はその週に収録した論文の全件数です。期間の両端や日付で絞り込んだ週は一部の日のみを含みます。arXiv 全体の割合とは異なります。</p>
  <h4>特徴語の出現論文数</h4>
  <div class="legend"><button class="link" v-for="[k,n] in keywords" :key="k" @click="query=k">{{k}} {{n}}</button></div>
  <details><summary>主分類ごとの内訳（{{distribution.length}}分類）</summary><div class="legend"><button v-for="[c,n] in distribution" :key="c" @click="category=c">{{c}}　{{n}}</button></div></details>
 </section>
 <section v-if="selected.length" class="listing">
  <h3>論文一覧</h3>
  <div class="scrolltable"><table><thead><tr><th>投稿日</th><th>タイトルを選んで図に表示</th><th>主分類</th><th>原文</th></tr></thead>
   <tbody><tr v-for="r in selected.slice(0,limit)" :key="r.id" :class="{active:r===current}"><td>{{r.date}}</td><td><button class="text-btn" @click="focusPaper(r)">{{r.title}}</button></td><td>{{r.category}}</td><td><a :href="link(r)">arXiv ↗</a></td></tr></tbody>
  </table></div>
  <button class="secondary" v-if="limit<selected.length" @click="limit+=50">さらに表示 ↓</button>
 </section>
 <p class="hint">Thank you to arXiv for use of its open access interoperability.　<a href="https://review.bussei.jp/">Review の論文解説へ ↗</a></p>
</template>
<style scoped>
.lab-papers .controls.compact{margin:10px 0;padding:8px 0;gap:8px 14px;border:0}
.more{font-size:14px;padding:8px 0;border-block:1px solid var(--line);margin-bottom:12px}
.more summary{cursor:pointer}
@media(max-width:680px){.controls.compact label{flex:1 1 135px!important;max-width:100%}.controls.compact select{width:100%}.controls.compact .push{margin-left:0}}
.views{display:flex;gap:4px 18px;flex-wrap:wrap;border-bottom:1px solid var(--line);margin:20px 0 12px}
.views button{padding:9px 0;border-bottom:3px solid transparent;font-weight:600;font-size:15px}
.views [aria-pressed=true]{color:var(--accent-ink);border-color:currentColor}
.range{font-size:14px;color:var(--vp-c-text-2)}
.controls label{min-width:0;max-width:100%}
.controls select{max-width:min(280px,100%)}
.examples {font-size:14px;color:var(--vp-c-text-2);justify-content:flex-start!important;margin:10px 0;gap:4px 16px!important}
.examples button {min-height:36px}
.map{position:relative}
.map p{position:absolute;top:38%;inset-inline:22px;text-align:center}
canvas{cursor:crosshair;display:block;width:100%;height:clamp(315px,43vw,575px);background:var(--wash);border-radius:8px}
.paper-link{display:block;width:100%;font-size:14px;padding:11px 0;border-top:1px solid var(--line)}
.paper-link b{color:var(--accent-ink);margin-right:6px}
.week{display:grid;grid-template-columns:58px 1fr 85px 62px;gap:14px;align-items:center;margin-block:10px;text-align:right;font-size:14px}
.week span:first-of-type{background:var(--wash)}
.week em{display:block;height:14px;background:var(--accent-ink)}
summary{cursor:pointer}
h4{margin-top:20px}
@media(max-width:600px){.week{grid-template-columns:47px 1fr 68px 48px;gap:4px;font-size:12px}}
</style>
