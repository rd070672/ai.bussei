<script setup>
import {computed,ref,watch,shallowRef} from 'vue'
import {matchMaterials} from './topics.mjs'
import {annotate,heat,relations,momentum,materials,properties,methods,bridges} from './topics.mjs'
import {save} from './research.mjs'
const props=defineProps({data:Array,rows:Array,view:String,names:Object})
const emit=defineEmits(['focus'])
const windows=[...new Set(props.data.map(r=>r.window))].sort()
const ranges=windows.map(w=>[w,props.data.find(r=>r.window===w).until])
const base=computed(()=>annotate(props.data))
const annotated=computed(()=>{
 const visible=new Set(props.rows)
 return base.value.filter(({r})=>visible.has(r))
})
const primary=ref(false),relative=ref(false),topic=ref(''),custom=ref(''),left=ref(''),right=ref(''),mat=ref(''),prop=ref(''),min=ref(2)
const matrix=computed(()=>heat(props.rows,windows,primary.value))
const totals=computed(()=>windows.map(w=>props.rows.filter(r=>r.window===w).length))
const val=(n,i)=>relative.value?100*n/(totals.value[i]||1):n
const max=computed(()=>Math.max(1,...matrix.value.flatMap(([,ns])=>ns.map(val))))
const trends=computed(()=>momentum(annotated.value,windows,custom.value.trim()))
const visible=computed(()=>trends.value.filter(t=>custom.value.trim()||t.count>=12))
const active=computed(()=>visible.value.find(t=>t.key===topic.value)||visible.value[0])
const labels=[...materials,...properties,...methods]
const evidence=computed(()=>annotated.value.filter(a=>custom.value.trim()?a.title.includes(custom.value.trim().toLowerCase()):a.terms.includes(active.value?.key)).map(a=>a.r))
const database=shallowRef([]),failed=ref(false),formula=ref('')
watch(()=>props.view,async v=>{
 if(v!=='graph'||database.value.length)return
 try{
  const [elastic,dielectric]=await Promise.all(['elastic','dielectric'].map(async k=>{
   const res=await fetch('/data/'+k+'.json')
   if(!res.ok)throw Error()
   return res.json()
  }))
  database.value=[...elastic.records,...dielectric]
 }catch{failed.value=true}
},{immediate:true})
const matched=computed(()=>matchMaterials(props.rows,database.value))
const entry=computed(()=>props.view==='graph'?matched.value.find(d=>d.key===formula.value):null)
watch(matched,list=>{if(!list.some(r=>r.key===formula.value))formula.value=''})
const graph=computed(()=>entry.value?relations(annotated.value.map(a=>({...a,a:entry.value.ids.has(a.r.id)?[entry.value.key]:[]})),'',right.value.trim()):relations(annotated.value,left.value.trim(),right.value.trim()))
const byCount=m=>[...m.keys()].sort((x,y)=>m.get(y).length-m.get(x).length)
const materialsHere=computed(()=>byCount(graph.value.A))
const selectedMat=computed(()=>graph.value.A.has(mat.value)?mat.value:materialsHere.value[0])
const links=computed(()=>graph.value.edges.filter(e=>e.x===selectedMat.value&&e.n))
const gaps=computed(()=>graph.value.edges.filter(e=>e.exp>=min.value&&e.n<e.exp).sort((a,b)=>a.ratio-b.ratio||b.exp-a.exp))
const candidates=computed(()=>props.view==='gaps'?gaps.value:links.value)
const pair=computed(()=>candidates.value.find(e=>e.x===mat.value&&e.y===prop.value)||candidates.value[0])
const lines=computed(()=>links.value.slice(0,10))
const near=computed(()=>bridges(graph.value,pair.value))
const center=computed(()=>Math.max(64,lines.value.length*17))
function pick(e){mat.value=e.x;prop.value=e.y}
watch(()=>props.view,()=>{prop.value=''})
function download(){
 const keys=r=>ranges.map(([w,end],i)=>[w,end,r[i]])
 const meta='Bussei.jp / '+props.view+' / selected N='+props.rows.length
 if(props.view==='heat')save('papers',['category','start','end','count','denominator','primary_only'],matrix.value.flatMap(([k,ns])=>keys(ns).map((v,i)=>[k,...v,totals.value[i],primary.value])),meta)
 else if(props.view==='outlook')save('papers',['topic','start','end','count','total','share_pct','change_pp','next_pct','mae_pp','baseline_mae_pp'],visible.value.flatMap(t=>keys(t.n).map((v,i)=>[t.key,...v,t.total[i],t.share[i],t.change,t.prediction,t.mae,t.baseline])),meta)
 else save('papers',['material','property','N','n_material','n_property','observed','expected','ratio','arxiv_ids'],candidates.value.map(e=>[e.x,e.y,props.rows.length,e.na,e.nb,e.n,e.exp,e.ratio,e.rows.map(r=>r.id).join(' ')]),meta)
}
const count=computed(()=>props.view==='heat'?matrix.value.length:props.view==='outlook'?visible.value.length:candidates.value.length)
const fp=x=>x.toFixed(2)
const chosenRows=computed(()=>props.view==='outlook'?evidence.value:pair.value?.rows||[])
</script>
<template>
<section class="topics">
 <div class="row">
  <h3>{{ ({heat:'カテゴリ別の投稿分布',outlook:'研究テーマの将来性分析',graph:'材料と物性の知識グラフ',gaps:'研究の未開拓領域探索'})[view] }}</h3>
  <button class="secondary" :disabled="!count" @click="download">集計をCSVで保存</button>
 </div>
 <template v-if="view==='heat'">
  <div class="controls">
   <label>分類方法<select v-model="primary"><option :value="false">副分類を含む cond-mat</option><option :value="true">主分類のみ（全分野）</option></select></label>
   <label>表示<select v-model="relative"><option :value="false">件数</option><option :value="true">区間内の割合 (%)</option></select></label>
  </div>
  <p class="hint">列は約1か月ずつの集計開始日です。セルを選ぶと該当論文だけをマップに表示します。副分類を含めると同じ論文を複数の行に数えます。</p>
  <div class="scrolltable heat"><table><thead><tr><th>分類</th><th v-for="[w,b] in ranges" :key="w" :title="w+' 〜 '+b">{{w.slice(5)}}</th></tr></thead>
  <tbody><tr v-for="[k,ns] in matrix" :key="k"><th :title="k">{{names[k]||k}}</th>
  <td v-for="(n,i) in ns" :key="i"><button class="tile" :disabled="!n" :style="{background:'rgba(218,110,36,'+(.035+.53*Math.sqrt(val(n,i)/max))+')'}" @click="emit('focus',rows.filter(r=>r.window===windows[i]&&(primary?r.category===k:r.tags.includes(k))),k+' '+windows[i])">{{relative?val(n,i).toFixed(1):n}}</button></td></tr>
  <tr><th>区間内の論文数</th><td v-for="(n,i) in totals" :key="i">{{n}}</td></tr></tbody></table></div>
 </template>
 <template v-else-if="view==='outlook'">
  <div class="controls">
   <label>タイトルに含む英語の語句<input type="search" v-model="custom" placeholder="例　spin Hall"></label>
   <label v-if="!custom.trim()&&active">注目テーマ<select :value="active.key" @change="topic=$event.target.value"><option v-for="t in visible" :key="t.key">{{t.key}}</option></select></label>
   <a class="link" href="/trends">10年分の投稿数と照合 →</a>
  </div>
  <p>選択した論文のうち、各テーマがタイトルに現れる割合を調べます。増減は後半3区間と前半3区間の構成比の差です。</p>
  <template v-if="active">
   <div class="summary"><b>{{active.key}}　{{active.count}}件</b><span>構成比の変化　{{active.change>0?'+':''}}{{fp(active.change)}} ポイント</span><span>次期の試算　{{fp(active.prediction)}}%</span></div>
   <div v-for="(s,i) in active.share" :key="i" class="measure"><span>{{windows[i].slice(5)}}〜</span><i :style="{width:(100*s/Math.max(.01,...active.share))+'%'}"/><b>{{active.n[i]}}件　{{fp(s)}}%</b></div>
   <p class="hint">直近3区間の構成比に直線を当てはめ、次の1区間へ外挿します。過去3回の逐次予測での平均絶対誤差は {{fp(active.mae)}} ポイント、前回値を使う場合は {{fp(active.baseline)}} ポイントです。{{active.mae>=active.baseline?'直線予測は前回値を使う方法を上回っていません。':''}}研究の重要性や成果を予測する値ではありません。</p>
   <div class="scrolltable short"><table><thead><tr><th>テーマ</th><th>論文数</th><th>増減 (pt)</th><th>次期 (%)</th><th>誤差 (pt)</th></tr></thead>
   <tbody><tr v-for="t in visible" :key="t.key"><td><button class="link" @click="topic=t.key">{{t.key}}</button></td><td>{{t.count}}</td><td>{{fp(t.change)}}</td><td>{{fp(t.prediction)}}</td><td>{{fp(t.mae)}}</td></tr></tbody></table></div>
  </template>
  <p v-else>6区間すべてに論文が必要です。期間や分類の絞り込みを緩めてください。既定テーマは合計12件以上を表示します。</p>
 </template>
 <template v-else>
  <div class="controls">
   <label v-if="view==='graph'">物性データにある化学式<select v-model="formula"><option value="">すべての材料</option><option v-for="r in matched" :key="r.key" :value="r.key">{{r.key}}　{{r.ids.size}}件</option></select></label>
   <label v-if="!entry">材料名を指定（英語）<input type="search" v-model="left" placeholder="例　graphene"></label>
   <label>物性・現象を指定（英語）<input type="search" v-model="right" placeholder="例　spin Hall"></label>
   <label v-if="view==='graph'&&selectedMat">中心に置く材料<select :value="selectedMat" @change="mat=$event.target.value;prop=''"><option v-for="k in materialsHere" :key="k">{{k}}</option></select></label>
   <label v-if="view==='gaps'">期待件数の下限<select v-model="min"><option v-for="v in [1,2,5,10,20]" :key="v" :value="v">{{v}} 件</option></select></label>
  </div>
  <template v-if="view==='graph'">
   <p v-if="failed" role="alert">物性データを取得できません。論文の集計は利用できます。</p>
   <template v-if="entry">
    <div class="row"><h4>{{entry.key}} の計算物性</h4><button class="secondary" @click="emit('focus',rows.filter(r=>entry.ids.has(r.id)),entry.key)">化学式が一致した {{entry.ids.size}} 件をマップで見る</button></div>
    <div class="scrolltable short"><table><thead><tr><th>材料ID</th><th>空間群</th><th>体積弾性率 (GPa)</th><th>せん断弾性率 (GPa)</th><th>静的比誘電率</th><th>出典</th></tr></thead>
    <tbody><tr v-for="d in entry.items" :key="d.material_id+String(d.K_VRH)"><td>{{d.material_id}}</td><td>{{d.space_group}}</td><td>{{d.K_VRH?.toFixed(2)??'—'}}</td><td>{{d.G_VRH?.toFixed(2)??'—'}}</td><td>{{d.epsilon_static??'—'}}</td><td><a :href="d.K_VRH!=null?'/elastic':'/dielectric'">{{d.K_VRH!=null?'弾性':'誘電'}}</a></td></tr></tbody></table></div>
    <p class="hint">英字の大小を区別し、添字を整えたタイトルの化学式（3文字以上）と照合しています。同じ式でも相や構造が異なる場合があります。表は独立したデータベースの計算値で、掲載論文の測定値ではありません。</p>
   </template>
   <p>タイトルに同時に現れる物性・現象を、件数の多い順に最大10件表示します。線が太いほど共起が多く、項目を選ぶと根拠となる論文を確認できます。</p>
   <svg v-if="lines.length" :viewBox="'0 0 430 '+(2*center)" aria-label="材料と物性の共起グラフ">
    <path v-for="(e,i) in lines" :key="'edge'+e.y" @click="pick(e)" :d="'M125 '+center+' C188 '+center+' 142 '+(17+i*34)+' 203 '+(17+i*34)" fill="none" :stroke="e===pair?'var(--accent-ink)':'#7995aa'" :stroke-width="1+7*Math.sqrt(e.n/lines[0].n)" opacity=".78"/>
    <g v-for="(e,i) in lines" :key="e.y" class="node" tabindex="0" role="button" @click="pick(e)" @keydown.enter="pick(e)">
     <rect x="200" :y="i*34+2" width="227" height="30" rx="6" :fill="e===pair?'var(--vp-c-brand-soft)':'var(--wash)'"/>
     <text x="208" :y="i*34+22">{{e.y.slice(0,12)}}</text><text x="421" text-anchor="end" :y="i*34+22">{{e.n}}</text>
    </g>
    <rect x="0" :y="center-30" width="130" height="60" rx="10" fill="var(--vp-c-brand-soft)"/>
    <text x="65" text-anchor="middle" :y="center-3">{{selectedMat.slice(0,9)}}</text><text x="65" text-anchor="middle" :y="center+17">{{graph.A.get(selectedMat).length}}件</text>
   </svg>
   <p class="hint">線は文献上の共起です。物性値の確認には <a href="/elastic">弾性</a>・<a href="/dielectric">誘電特性</a>・<a href="/heusler">磁性</a> のデータベースを利用できます。</p>
  </template>
  <p v-else>材料と物性の出現が独立なら期待される件数と実際の共起数を比べ、観測／期待の小さい組み合わせを表示します。ゼロ件も含みます。別名・専門分野の違い・抄録でのみ言及された例があるため、未研究とは断定できません。</p>
  <div v-if="pair" class="summary"><b>{{pair.x}} × {{pair.y}}</b><span>共起 {{pair.n}} 件　期待 {{fp(pair.exp)}} 件</span><span>{{pair.na}} × {{pair.nb}} ÷ {{rows.length}} で期待件数を計算</span></div>
  <div v-if="pair&&view==='gaps'">
   <h4>片方の語だけを含む類似論文の組　{{near.length}} 組</h4>
   <p class="hint">各論文の類似度上位5件を調べ、材料側と物性側を結ぶ組を最大3組示します。数値はタイトルと抄録のコサイン類似度です。共通手法や測定条件を原文で比較してください。</p>
   <div v-for="{a,b,score} in near.slice(0,3)" :key="a.id+b.id" class="bridge">
    <b>{{score.toFixed(3)}}</b><a :href="'https://arxiv.org/abs/'+a.id" target="_blank" rel="noopener">{{a.title}} ↗</a><a :href="'https://arxiv.org/abs/'+b.id" target="_blank" rel="noopener">{{b.title}} ↗</a>
   </div>
  </div>
  <div v-if="pair" class="scrolltable short"><table><thead><tr><th>材料 × 物性・現象</th><th>共起</th><th>期待</th><th>観測／期待</th></tr></thead>
   <tbody><tr v-for="e in candidates" :key="e.x+'|'+e.y"><td><button class="link" @click="pick(e)">{{e.x}} × {{e.y}}</button></td><td>{{e.n}}</td><td>{{fp(e.exp)}}</td><td>{{fp(e.ratio)}}</td></tr></tbody></table>
  </div>
  <p v-else>該当する組み合わせがありません。入力した語や条件を変えてください。</p>
  <div v-if="pair" class="controls"><button v-for="[name,list] in [[pair.x,graph.A.get(pair.x)],[pair.y,graph.B.get(pair.y)]]" :key="name" class="secondary" @click="emit('focus',list,name)">{{name}} の論文を地図で見る</button></div>
 </template>
 <template v-if="view!=='heat'">
  <button class="export" v-if="chosenRows.length" @click="emit('focus',chosenRows,view==='outlook'?active.key:pair.x+' × '+pair.y)">該当する {{chosenRows.length}} 件をマップで見る</button>
  <a class="source" v-for="r in chosenRows.slice(0,5)" :key="r.id" :href="'https://arxiv.org/abs/'+r.id" target="_blank" rel="noopener">{{r.title}} ↗</a>
  <details><summary>集計方法と検索語の対応</summary><p>英語タイトルを小文字化し、定義した語に一致した論文を1件ずつ数えます。直接入力は英語の部分一致です。分類は重複します。</p>
   <p v-for="[k,re] in labels" :key="k">{{k}}　<code>{{re.source}}</code></p>
  </details>
 </template>
</section>
</template>
<style scoped>
.topics .heat table td:has(button){min-width:0;padding:3px}
.topics .heat .tile{min-width:0}
.topics .heat table :is(td,th):not(:first-child){text-align:center}
.topics .heat th:first-child{white-space:normal;overflow-wrap:anywhere;width:25%;max-width:180px}
@media(max-width:680px){
 .topics .heat table{table-layout:fixed;font-size:11px}
 .topics .heat table :is(td,th),.topics .heat table td:has(button){padding:2px 0;font-size:11px}
 .topics .heat table th:first-child{width:22%;font-size:11px}
 .topics .heat table .tile{font-size:11px;padding:10px 0}
 .topics .short table td:has(button){min-width:116px;overflow-wrap:anywhere}
 .topics .short th:first-child{position:static}
}
.bridge{display:grid;grid-template-columns:60px 1fr 1fr;gap:14px;padding:13px 0;border-top:1px solid var(--line);font-size:14px;overflow-wrap:anywhere}
@media(max-width:640px){.bridge{grid-template-columns:1fr;gap:7px}}
.topics{margin-block:16px 32px}.topics p{margin:14px 0}.topics svg{width:100%;max-width:620px;margin:auto;display:block;font-size:14px;fill:currentColor}.node{cursor:pointer}
.tile{min-width:68px;padding:8px;width:100%;border-radius:4px}.topics .scrolltable{margin:18px 0;max-height:540px;overflow:auto}
.topics .short{max-height:295px}.topics td,.topics th{white-space:nowrap;text-align:right;padding:5px 8px}.topics :is(th,td):first-child{text-align:left}
.summary{display:flex;gap:6px 24px;flex-wrap:wrap;padding:16px;background:var(--wash);border-left:3px solid var(--accent);margin-block:16px;overflow-wrap:anywhere}
.measure{display:grid;grid-template-columns:64px 1fr 145px;align-items:center;gap:6px;font-size:14px;margin-block:8px;text-align:right}
.measure i{background:var(--accent-ink);height:12px;border-radius:3px}.source{display:block;padding:9px 0;border-bottom:1px solid var(--line)}
details{margin-top:20px;overflow-wrap:anywhere;font-size:14px}summary{cursor:pointer}
@media(max-width:540px){.measure{grid-template-columns:53px 1fr 112px;font-size:12px}.topics svg{font-size:15px}}
</style>
