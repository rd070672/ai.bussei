<script setup>
import {downloadResult} from './interaction-events.mjs'
import {ref,shallowRef,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {pairedIds,credit,catalog,db,url,kind,family,elements,frontier,searches,rare} from './property-meta.mjs'
import {columns,labels,corr} from './property-math.mjs'
import {fmt,save,encode} from './research.mjs'
import PropertyChart from './PropertyChart.vue'
import ML from './ML.vue'
const key=ref('moment'),mode=ref('view'),source=ref([]),multi=ref(false),group=ref(''),element=ref(''),structure=ref(''),type=ref(''),query=ref(''),field=ref('')
const strict=ref(true),session=ref(0)
const spinGroup={L21:'SG 225',Xa:'SG 216',C1b:'SG 216',D022:'SG 139'}
const data=shallowRef([]),table=shallowRef(null),spin=shallowRef([]),busy=ref(true),failure=ref('')
const direction=ref('abs'),metric=ref(0),k=ref(45),log=ref(false),term=ref(''),offset=ref(0),paint=ref(false)
const scores=shallowRef([]),progress=ref(0),training=shallowRef(null),preparing=ref(''),chosen=ref([])
const spec=computed(()=>catalog[key.value]),sources=computed(()=>spec.value[2].split(' '))
const sourceCounts=computed(()=>{
 const counts=new Map()
 for(const r of data.value)counts.set(r[2],(counts.get(r[2])||0)+1)
 return counts
})
const featureNames=computed(()=>table.value?labels(table.value):[])
const unit=computed(()=>(key.value==='tc'&&source.value[0]!=='ck'?'磁気秩序温度（Curie / Néel）':spec.value[0])+'（'+spec.value[1]+'）')
const a=ref(''),b=ref(''),theme=ref('magnet'),onlyFront=ref(false),bound=ref(50)
let controller,ticket=0,worker
const ordered=(rows,fn)=>[...new Set(rows.map(fn))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ja',{numeric:true}))
const families=computed(()=>ordered(data.value,r=>r[8]))
const space=computed(()=>ordered(data.value,r=>r[4]))
const fields=computed(()=>key.value==='mce'?[...new Set(data.value.map(r=>r[7][1]))].sort((a,b)=>a-b):[])
const eligible=computed(()=>{
 const tokens=element.value.trim().split(/[ ,、]+/).filter(Boolean)
 return data.value.filter(r=>(!source.value.length||source.value.includes(r[2]))&&(!type.value||kind(r[2])===type.value)&&(!group.value||r[8]===group.value)&&(!structure.value||r[4]===structure.value)&&(!field.value||r[7][1]===field.value)&&(!query.value||r[0].includes(query.value.trim())||r[3]===query.value.trim())&&(!tokens.length||tokens.every(t=>elements(r[6]).includes(t))))
})
const keys=computed(()=>eligible.value.map(r=>r[6]))
const count=computed(()=>new Set(keys.value).size)
const x=computed(()=>table.value?columns(keys.value,[k.value],table.value)[0]:[])
const y=computed(()=>Float64Array.from(eligible.value,r=>log.value?Math.log10(r[1]):r[1]))
const groups=computed(()=>eligible.value.map(r=>paint.value?db[r[2]][0]:r[8]))
const sorted=computed(()=>scores.value.filter(([j,s])=>(!term.value||(featureNames.value[j]+explain(j)).toLowerCase().includes(term.value.toLowerCase()))&&(direction.value==='abs'||(direction.value==='positive'?s>0:s<0))).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])))
watch([direction,term],()=>offset.value=0)
const meanings=['原子番号','メンデレーエフ数','原子量','融点','周期表の族','周期表の周期','共有結合半径','電気陰性度','s 価電子数','p 価電子数','d 価電子数','f 価電子数','価電子数','s 未充填状態数','p 未充填状態数','d 未充填状態数','f 未充填状態数','未充填状態数','基底状態の原子体積','単体のバンドギャップ','単体の磁気モーメント','単体の空間群番号']
const explain=j=>j<132?meanings[Math.floor(j/6)]+'の'+['最小値','最大値','範囲','組成加重平均','平均絶対偏差','最頻値'][j%6]:featureNames.value[j].slice(9)+' の原子分率'
const abbr=s=>s?.replace('MagpieData ','').replace('fraction_','原子分率 ')
const val=n=>n==null?'—':Number(n.toPrecision(5)).toString()
const link=k=>db[k][0]+' · '+kind(k)
function chooseSource(id){
 type.value=''
 if(!id){source.value=[];return}
 if(!multi.value){source.value=[id];return}
 source.value=source.value.includes(id)?source.value.filter(s=>s!==id):[...source.value,id]
}
function reset(){
 source.value=[]
 multi.value=false
 group.value=element.value=type.value=structure.value=query.value=field.value=''
 if(key.value==='tc'&&mode.value==='view')source.value=['ck']
 strict.value=true;chosen.value=[];term.value='';paint.value=false;log.value=key.value==='ion'
}
async function load(id,view='view'){
 const t=++ticket
 controller?.abort();controller=new AbortController()
 data.value=[];busy.value=true;failure.value='';key.value=id;mode.value=view;reset()
 a.value=key.value==='tc'?'dF':sources.value[0];b.value=key.value==='tc'?'dA':sources.value[1]||''
 if(view==='pareto'&&theme.value==='cooling')field.value=2
 onlyFront.value=false
 async function get(s){
  const r=await fetch('/data/prop-'+s+'.json',{signal:controller.signal})
  if(!r.ok)throw Error()
  return r.json()
 }
 try{
  const [el,rows,more]=await Promise.all([table.value||get('elements'),get(id),view==='pareto'&&theme.value==='spin'?get('moment'):[]])
  if(t!==ticket)return
  table.value=el
  const cache=new Map()
  for(const r of rows){
   if(!cache.has(r[6]))cache.set(r[6],family(r[6],id))
   r[8]=cache.get(r[6])
  }
  spin.value=more.filter(r=>r[2]==='hh')
  data.value=rows
 }catch{if(t===ticket)failure.value='データを取得できません。再読み込みしてください。'}
 finally{if(t===ticket)busy.value=false}
}
function compare(){
 const [left,right]=[new Map(),new Map()]
 for(const r of eligible.value){
  const m=r[2]===a.value?left:r[2]===b.value?right:null
  if(!m)continue
  const id=matches.value&&strict.value?r[6]+'|'+r[3]:r[6]
  if(!m.has(id))m.set(id,[])
  m.get(id).push(r)
 }
 function median(rows){const v=rows.map(r=>r[1]).sort((a,b)=>a-b),i=v.length>>1;return v.length%2?v[i]:(v[i]+v[i-1])/2}
 const result=[]
 for(const [c,l] of left){
  const r=right.get(c)
  if(!r)continue
  result.push([median(l),median(r),0,l[0],l,r])
 }
 return result
}
const matches=computed(()=>pairedIds(a.value,b.value))
const study=computed(()=>searches[theme.value])
function explore(){
 const result=[],pool=new Map()
 for(const r of spin.value){
  if(!pool.has(r[6]))pool.set(r[6],[])
  pool.get(r[6]).push(r)
 }
 for(const r of eligible.value){
  const [u,v]=r[7]||[]
  if(theme.value==='magnet'&&r[2]==='nk'&&!rare(r[6])&&u!=null&&v!=null&&v<=bound.value)result.push([u,Math.abs(r[1]),v,r])
  if(theme.value==='polar'&&u!=null)result.push([u,r[1],0,r])
  if(theme.value==='cooling'&&u!=null&&u>=0)result.push([u,r[1],0,r])
  if(theme.value==='spin')for(const m of pool.get(r[6])||[])if(m[7][0]!=null&&(!strict.value||spinGroup[m[4]]===r[4]))result.push([Math.abs(m[7][0]),r[1],0,r,[m],[r]])
 }
 return result
}
const points=computed(()=>mode.value==='compare'?compare():mode.value==='pareto'?explore():[])
const front=computed(()=>mode.value==='pareto'?frontier(points.value,theme.value==='cooling'):new Set())
const visible=computed(()=>onlyFront.value?points.value.filter((_,i)=>front.value.has(i)):points.value)
const vx=computed(()=>visible.value.map(r=>r[0])),vy=computed(()=>visible.value.map(r=>r[1]))
const vgroups=computed(()=>visible.value.map(p=>p[3][8]))
const axis=computed(()=>mode.value==='pareto'?study.value.slice(2,4):[db[a.value][0],db[b.value][0]].map(s=>s+'（'+spec.value[1]+'）'))
function pairCsv(){
 const desc=rs=>rs.map(r=>[r[0],r[4],r[5],r[1],r[3],url(r[2]),credit(r[2])].filter(v=>v!=='').join(' / ')).join(' | ')
 save('comparison',['formula',...axis.value,'hull_meV_atom','front','records_1','records_2','note'],points.value.flatMap(([x,y,z,r,l,t],i)=>onlyFront.value&&!front.value.has(i)?[]:[[r[0],x,y,theme.value==='magnet'&&mode.value==='pareto'?z:'',mode.value==='pareto'?front.value.has(i):'',desc(l||[r]),desc(t||[]),mode.value==='pareto'?study.value[4]:matches.value&&strict.value?'同一ID':'組成別中央値']]))
}
function switchMode(m){
 if(busy.value)return
 const id=m==='pareto'?study.value[1]:key.value
 if(m==='pareto'||mode.value==='pareto')load(id,m)
 else{multi.value=false;source.value=key.value==='tc'&&m==='view'?['ck']:[];type.value='';mode.value=m;onlyFront.value=false}
}
function rank(){
 worker?.terminate();scores.value=[];progress.value=0;offset.value=0
 if(mode.value!=='view'||!eligible.value.length||!table.value)return
 const w=new Worker(new URL('./property.worker.mjs',import.meta.url),{type:'module'})
 worker=w
 w.onmessage=({data})=>{
  if(w!==worker)return
  if(data.scores){scores.value=data.scores;progress.value=100;w.terminate()}
  else progress.value=data.progress
 }
 w.onerror=()=>{progress.value=-1;w.terminate()}
 w.postMessage({keys:keys.value,y:y.value,metric:metric.value,table:table.value})
}
let timer
watch([eligible,metric,mode,log],()=>{
 training.value=null;clearTimeout(timer);worker?.terminate();worker=null;scores.value=[];progress.value=0
 timer=setTimeout(rank,180)
})
onBeforeUnmount(()=>{ticket++;controller?.abort();worker?.terminate();clearTimeout(timer)})
onMounted(async()=>{
 const params=new URLSearchParams(location.search)
 const id=params.get('property'),src=params.get('source')
 if(!['gap','moment'].includes(id))return load('moment')
 await load(id)
 if(key.value===id&&sources.value.includes(src))source.value=[src]
})
const defaults=computed(()=>featureNames.value.map((_,i)=>i).filter(i=>i<132&&i%6===3))
const use=computed(()=>chosen.value.length?chosen.value:defaults.value)
const csvMode=ref('selected')
const take=()=>new Promise(r=>setTimeout(r,10))
async function exportRows(train=false){
 const ids=train?use.value:csvMode.value==='full'?featureNames.value.map((_,i)=>i):csvMode.value==='none'?[]:use.value
 const list=eligible.value
 const names=ids.map(j=>featureNames.value[j])
 const info=['formula','original_formula','family','property_value','unit','source_name','source_id','structure','conditions','source_url','additional_fields','additional_values']
 const packed=[],parts=[]
 const header=[...info,...names,...(train?[]:['source_credit_license_processing'])]
 preparing.value='準備中'
 try{
  for(let start=0;start<list.length;start+=4000){
   if(list!==eligible.value)return
   const batch=list.slice(start,start+4000)
   const cols=columns(batch.map(r=>r[6]),ids,table.value)
   const values=batch.map((r,i)=>[r[6],r[0],r[8],r[1],spec.value[1],db[r[2]][0],r[3],r[4],r[5],url(r[2]),db[r[2]][3]||'',r[7]?JSON.stringify(r[7]):'',...cols.map(c=>c[i]),...(train?[]:[credit(r[2])])])
   if(train)packed.push(...values)
   else{
    const s=encode(header,values,'properties')
    parts.push(new Blob([start?s.slice(s.indexOf('\n')+1):s]))
   }
   preparing.value=Math.round(100*(start+batch.length)/list.length)+'%'
   await take()
  }
  if(list!==eligible.value)return
  if(train){
   session.value++
   training.value={displayName:unit.value,header,rows:packed,filtered:true,key:'property',note:unit.value+' の元の値を予測します。相関を見て列を選んだ場合は探索的な結果です。'}
   await nextTick();document.getElementById('property-ml')?.scrollIntoView()
  }else{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob(parts,{type:'text/csv;charset=utf-8'}))
   a.download='bussei-'+key.value+'-'+list.length+'.csv';downloadResult(a);setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
 }finally{preparing.value=''}
}
function rankCsv(){
 save('property-correlations',['property','descriptor','metric','coefficient','n','sources','family','elements','structure','formula_filter','field_T','scale'],sorted.value.map(([j,c])=>[unit.value,featureNames.value[j],metric.value?'Spearman':'Pearson',c,y.value.length,sources.value.filter(s=>(!source.value.length||source.value.includes(s))&&(!type.value||kind(s)===type.value)).map(url).join(' | '),group.value,element.value,structure.value,query.value,field.value,log.value?'log10':'linear']))
}
watch(chosen,()=>training.value=null)
</script>
<template>
 <div class="props">
 <div class="tabs">
  <button v-for="([label],id) in catalog" :key="id" :aria-pressed="key===id&&mode!=='pareto'" @click="load(id)">{{label}}</button>
 </div>
 <div class="switch">
  <button v-for="[m,title] of [['view','分布と相関'],['compare','共通組成の比較'],['pareto','候補探索']]" :key="m" :aria-pressed="mode===m" @click="switchMode(m)">{{title}}</button>
 </div>
 <div v-if="mode==='pareto'" class="chips">
  <button v-for="([title],s) in searches" :aria-pressed="theme===s" :key="s" @click="theme=s;load(study[1],'pareto')">{{title}}</button>
 </div>
 <p v-if="busy" role="status">データを読み込んでいます…</p>
 <p v-else-if="failure" role="alert">{{failure}} <button class="link" @click="load(key,mode)">再試行</button></p>
 <template v-else>
 <h2>{{mode==='pareto'?study[0]:unit}}</h2>
 <p class="lab-note">{{mode==='pareto'?study[4]:key==='tc'&&source[0]!=='ck'?'DXMag の計算値はキュリー温度とネール温度を含みます。文献のキュリー温度とは別に表示します。':spec[3]}}</p>
 <p class="lab-note" v-if="mode!=='pareto'&&['moment','gap'].includes(key)">統合版では各構造・手法の値を別々の行に保持します。3D 追加分は JARVIS 2025年版から2022年版との重複を除いた計算です。<a href="/about#property-data">収録条件</a></p>
 <div v-if="mode==='view'" class="chips">
  <label v-if="key!=='tc'&&sources.length>1"><input type="checkbox" v-model="multi" @change="source=source.slice(0,1)"> 出典を複数選択</label>
  <button v-if="key!=='tc'&&sources.length>1" :aria-pressed="!source.length" @click="chooseSource('')">全出典の統合版　{{fmt(data.length)}}</button>
  <button v-for="s in sources" :key="s" :aria-pressed="source.includes(s)" @click="chooseSource(s)">{{link(s)}}　{{fmt(sourceCounts.get(s)||0)}}</button>
  <p v-if="multi" class="lab-note" role="status">{{source.length?source.length+' 出典を選択中':'出典の指定がないため全件を表示しています。'}}</p>
 </div>
 <p v-if="mode==='compare'&&sources.length<2">現在この物性は1出典です。磁気モーメントやバンドギャップなど、複数のデータがある物性を選んでください。</p>
 <template v-else>
 <div class="controls">
  <template v-if="mode==='compare'">
   <label>横軸<select v-model="a" @change="a===b&&(b=sources.find(s=>s!==a))"><option v-for="s in sources.filter(s=>s!=='ck')" :value="s" :key="s">{{link(s)}}</option></select></label>
   <label>縦軸<select v-model="b"><option v-for="s in sources.filter(s=>s!=='ck')" :disabled="s===a" :value="s" :key="s">{{link(s)}}</option></select></label>
  </template>
  <label v-if="mode==='view'&&!source.length&&new Set(sources.map(kind)).size>1">データ種別<select v-model="type"><option value="">すべて</option><option v-for="s in new Set(sources.map(kind))" :key="s">{{s}}</option></select></label>
  <label v-if="mode==='pareto'&&theme==='spin'"><span><input type="checkbox" v-model="strict"/> 空間群が一致する組だけ</span></label>
  <label v-if="mode==='compare'&&matches"><span><input type="checkbox" v-model="strict"/> 同一材料IDだけ</span></label>
  <label>材料系<select v-model="group"><option value="">すべての系</option><option v-for="s in families" :key="s">{{s}}</option></select></label>
  <label>含有元素（すべて含む）<input v-model="element" placeholder="例　Fe Co" type="search"/></label>
  <label v-if="space.length">構造・空間群<select v-model="structure"><option value="">すべて</option><option v-for="s in space" :key="s">{{s}}</option></select></label>
  <label>組成式・ID<input v-model="query" placeholder="部分一致・IDは完全一致" type="search"/></label>
  <label v-if="fields.length">磁場変化（T）<select v-model="field"><option v-if="mode!=='pareto'" value="">すべて</option><option v-for="v in fields" :key="v" :value="v">{{v}}</option></select></label>
  <label v-if="mode==='pareto'&&theme==='magnet'">凸包距離の上限（meV/原子）<input v-model.number="bound" type="number" min="0" /></label>
  <button class="link" @click="reset();if(mode==='pareto'&&theme==='cooling')field=2;bound=50">条件を解除</button>
 </div>
 <template v-if="mode==='view'">
 <div class="row">
  <h3>{{fmt(eligible.length)}} 件　{{fmt(count)}} 組成</h3>
  <div class="chips"><button :aria-pressed="!paint" @click="paint=false">材料系別</button><button :aria-pressed="paint" @click="paint=true">出典別</button>
  <button v-if="key==='ion'" :aria-pressed="log" @click="log=!log">log₁₀</button></div>
 </div>
 <p class="lab-note">全件をプロットします。同じ位置の点は重なります。材料系は元素による簡易分類です。</p>
 <div v-if="eligible.length" class="layout">
  <section>
   <label>横軸の特徴量　<select v-model="k"><option v-for="(s,i) in featureNames" :key="s" :value="i">{{abbr(s)}}</option></select></label>
   <p class="lab-note">{{explain(k)}}　{{metric?'Spearman ρ':'Pearson r'}} = {{progress===100?val(scores.find(r=>r[0]===k)?.[1]):'…'}}</p>
   <PropertyChart :x="x" :y="y" :groups="groups" :xlabel="abbr(featureNames[k])" :ylabel="(log?'log₁₀ ':'')+unit" v-slot="{index:i}">
    <b>{{eligible[i][0]}}　{{eligible[i][1]}} {{spec[1]}}</b>　{{eligible[i][4]}}　{{eligible[i][5]}}<br>
    {{abbr(featureNames[k])}}　{{val(x[i])}}　<a :href="url(eligible[i][2])">{{link(eligible[i][2])}}</a>　{{eligible[i][3]}}
   </PropertyChart>
  </section>
  <aside>
   <h3>相関ランキング</h3>
   <div class="chips">
    <button :aria-pressed="metric===0" @click="metric=0">Pearson r</button><button :aria-pressed="metric===1" @click="metric=1">Spearman ρ</button>
    <select v-model="direction" aria-label="相関の向き"><option value="abs">絶対値順</option><option value="positive">正の相関</option><option value="negative">負の相関</option></select>
   </div>
   <input v-model="term" type="search" placeholder="特徴量を検索　例　Valence" aria-label="特徴量を検索"/>
   <p v-if="progress!==100" role="status">{{progress<0?'計算できませんでした。条件を絞ってください。':'全件の相関を計算中　'+progress+'%'}}</p>
   <p class="lab-note" v-else>表示対象 {{sorted.length}} / {{featureNames.length}} 列。一定値は除外。名前で横軸を変更し、チェックで解析列を選びます。</p>
   <div v-for="[j,c] in sorted.slice(offset,offset+10)" :key="j" class="coefficient">
    <input type="checkbox" :aria-label="featureNames[j]" v-model="chosen" :value="j"/>
    <button :title="explain(j)" @click="k=j" :class="{on:k===j}"><span>{{abbr(featureNames[j])}}</span><b>{{c.toFixed(3)}}</b>
    <i :style="{width:Math.abs(c)*100+'%',background:c<0?'#378bb1':'#cd611d'}"/></button>
   </div>
   <div class="row"><button class="link" :disabled="!offset" @click="offset-=10">前へ</button>
    <button class="link" :disabled="offset+10>=sorted.length" @click="offset+=10">次へ</button>
    <button class="link" :disabled="!sorted.length" @click="rankCsv">相関CSV</button></div>
  </aside>
 </div>
 <p v-else class="empty">該当データがありません。条件を変更してください。</p>
 <template v-if="eligible.length">
  <h3>この条件で解析する</h3>
  <a href="/about#property-trials">10物性での3手法の比較結果と計算条件 →</a>
  <p class="lab-note">{{chosen.length?'選択した '+chosen.length+' 列':'標準の元素物性の組成加重平均 22 列'}} を使用します。目的物性が既知の元素特徴量や、全件の相関を使った変数選択は精度を過大評価する場合があります。</p>
  <div class="chips"><button v-for="j in chosen" :key="j" @click="chosen=chosen.filter(i=>i!==j)">{{abbr(featureNames[j])}} ×</button></div>
  <div class="controls"><button class="export" :disabled="!!preparing||eligible.length*use.length>5000000||eligible.length<3" @click="exportRows(true)">機械学習を開く ↓</button>
   <button v-if="chosen.length" class="link" @click="chosen=[]">標準の列に戻す</button>
   <select v-model="csvMode" aria-label="保存する特徴量"><option value="selected">選択列と出典</option><option value="full">全特徴量と出典</option><option value="none">物性値と出典</option></select>
   <button class="secondary" :disabled="!!preparing" @click="exportRows(false)">CSV保存</button> {{preparing}}
  </div>
  <p v-if="eligible.length*use.length>5000000">500万セル以内になるように特徴量を減らしてください。</p>
  <p v-if="csvMode==='full'&&eligible.length>30000">全特徴量の出力は数百 MB になる場合があります。PCでの保存を推奨します。</p>
 </template>
 <div id="property-ml" v-if="training"><ML :key="session" :input="training"/></div>
 </template>
 <template v-else>
  <div class="row"><h3>{{fmt(visible.length)}} 件　{{mode==='pareto'?'パレート候補 '+front.size+' 件':'Pearson r = '+val(corr(vx,vy))}}</h3>
   <label v-if="mode==='pareto'"><input type="checkbox" v-model="onlyFront"/> 候補だけ表示</label>
   <button class="export" :disabled="!visible.length" @click="pairCsv">比較CSV</button></div>
  <p class="lab-note">{{mode==='pareto'?'橙色の輪が、他の点に支配されないパレート候補です。収録点の範囲で探索します。':matches&&strict?'同じ材料 ID の計算だけを対応付けます。':'元素比が共通の組成を1点とし、出典ごとの中央値を比較します。構造や計算条件の一致は保証されません。'}}</p>
  <div class="paired">
   <PropertyChart :x="vx" :y="vy" :groups="vgroups" :front="mode==='pareto'?(onlyFront?new Set(visible.map((_,i)=>i)):front):null" :xlabel="axis[0]" :ylabel="axis[1]" v-slot="{index:i}">
    <b>{{visible[i][3][0]}}　{{val(vx[i])}} ／ {{val(vy[i])}}</b>
    <span v-if="mode==='pareto'&&theme==='magnet'">　凸包距離 {{visible[i][2]}} meV/原子</span>
    <div v-for="r in [...(visible[i][4]||[visible[i][3]]),...(visible[i][5]||[])]" :key="r[2]+r[3]">
     {{r[0]}}　{{r[4]}}　{{r[5]}}　{{r[1]}}　<a :href="url(r[2])">{{db[r[2]][0]}}</a>　{{r[3]}}
    </div>
   </PropertyChart>
  </div>
 </template>
 </template>
 <section class="sources">
  <h3>収録範囲と出典</h3>
  <p v-for="(s,i) in [...sources,...(mode==='pareto'&&theme==='spin'?['hh']:[])]" :key="s">[{{i+1}}] <a :href="url(s)">{{db[s][0]}}</a>　{{db[s][2]}}　{{kind(s)}}</p>
  <p v-if="key==='moment'||key==='tc'">DXMag は <a href="https://doi.org/10.1016/j.actamat.2025.121312">E. Xiao &amp; T. Tadano, Acta Mater. 297, 121312 (2025)</a> のデータベース（2026年9月16日版）から抽出。総磁気モーメントが空欄の行はゼロとして扱いません。</p>
  <p>同一出典で同一の試料・条件・値と判定できる重複を除き、異なる結晶相・配置・測定条件と識別できない記録は別に保持します。統合版の相関は各行を1件と数えます。出典間に同じ原典が含まれる場合があります。</p>
  <p><a href="https://doi.org/10.1016/j.commatsci.2018.05.018">Ward et al., matminer (2018)</a> の Magpie 元素表を使用。元素物性22種の最小・最大・範囲・平均・平均絶対偏差・最頻値と、元素別の原子分率を計算します。相関やモデルの寄与は機構を検討する手掛かりです。因果関係を示すものではありません。</p>
  <p><a href="/about#property-data">データの処理と利用条件</a>　<a href="/supercon">超伝導体の転移温度 →</a></p>
 </section>
 </template>
 </div>
</template>
<style scoped>
.props{overflow-wrap:anywhere}
.tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:20px 0}
.tabs button,.chips button{border-radius:8px;background:var(--vp-c-bg-soft);padding:10px 8px;line-height:1.5;font-weight:600}
.tabs button[aria-pressed=true],.chips button[aria-pressed=true]{background:var(--vp-c-brand-soft);color:var(--accent-ink);box-shadow:inset 0 0 0 1px var(--vp-c-brand-1)}
.switch,.chips{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.chips{margin:10px 0}.chips label{display:flex;align-items:center;gap:5px;font-size:14px}.chips .lab-note{width:100%;margin:0}.chips button{font-size:14px;padding:6px 10px}
.switch{gap:22px;border-bottom:1px solid var(--line)}
.switch button{padding:9px 0;font-weight:600;border-bottom:3px solid transparent}
.switch button[aria-pressed=true]{border-color:var(--vp-c-brand-1);color:var(--accent-ink)}
.props h2{font-size:21px;margin:22px 0 6px}.props h3{font-size:18px;margin:13px 0}
.layout{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(315px,1fr);gap:clamp(20px,3vw,44px);margin:22px 0}
.layout>section>label{display:block;margin:6px 0 16px}
.props input[type=search],.props select,.props input[type=number]{border:1px solid var(--line);border-radius:7px;padding:8px 11px;max-width:100%;background:var(--vp-c-bg);color:inherit;font-size:14px}
.props :deep(input[type=checkbox]){accent-color:var(--vp-c-brand-1)}
.props button:disabled{opacity:.48;cursor:default}
.coefficient{display:flex;gap:10px;align-items:center}
.coefficient button{display:flex;position:relative;align-items:center;justify-content:space-between;gap:8px;flex:1;font-size:14px;padding:5px 0;text-align:left;font-variant-numeric:tabular-nums}
.coefficient button.on{color:var(--accent-ink);font-weight:700}
.coefficient i{position:absolute;bottom:0;left:0;height:2px}
.paired{max-width:820px;margin:20px auto}.sources{margin-top:35px;border-top:1px solid var(--line);padding:14px 0;font-size:14px;color:var(--muted)}
.sources p{margin:6px 0}
.props a{color:var(--accent-ink);text-decoration:underline}
#property-ml{scroll-margin-top:130px}
@media(max-width:900px){.layout{grid-template-columns:minmax(0,1fr)}.tabs{grid-template-columns:repeat(2,minmax(0,1fr));font-size:14px}.switch{gap:12px;font-size:14px}.controls label{max-width:100%}}
</style>
