<script setup>
import {computed,onMounted,ref,shallowRef} from 'vue'
import {front,simulate} from './optimization.mjs'
import {save} from './research.mjs'
import {labels} from './properties.mjs'
import References from './References.vue'
const props=defineProps({multi:Boolean,comparison:Array,benchmarks:Array})
const initialKey=props.multi?'composites':'steel'
const key=ref(initialKey),pools=shallowRef(null),pool=computed(()=>pools.value?.[key.value])
const initial=ref(6),budget=ref(40),seed=ref(42),scale=ref(1),signs=ref([1,1]),targets=ref([])
const answer=shallowRef(null),error=ref(''),step=ref(0),axis=ref(0)
const names={...labels,Hc_measured_A_m:'保磁力 (A/m)',mu_DC:'直流透磁率',mu_3kHz:'透磁率 (3 kHz)',density_g_cm3:'密度 (g/cm³)',loss_kW_m3:'鉄損 (kW/m³)',B_mT:'磁束密度 (mT)',J_T:'磁気分極 (T)',K_ac_MJ_m3:'異方性定数 K_ac (MJ/m³)',mu_real:'透磁率の実部',mu_imag:'透磁率の虚部',loss_J_m3:'損失 (J/m³)',temperature_C:'温度 (°C)',K_VRH_GPa:'体積弾性率 (GPa)',G_VRH_GPa:'せん断弾性率 (GPa)',mean_CN:'平均配位数',icosahedra:'正二十面体型の原子数',field_T:'磁場 (T)',resistivity_uOhm_cm:'抵抗率 (μΩ cm)',categories_n:'登録分野数',x_mid:'中間相の組成'}
const name=h=>names[h]||h
const num=v=>+v.toPrecision(4)
const options=computed(()=>pool.value.header.filter((h,j)=>new Set(pool.value.rows.map(r=>r[j]).filter(Number.isFinite)).size>=2))
const score=(v,d=0)=>props.multi?100*v/(answer.value.optimum||1):v*signs.value[d]
function run(){
 error.value='';answer.value=null;axis.value=0
 if(!Number.isInteger(seed.value)||seed.value<0||seed.value>4294967295){error.value='シード値には0〜4294967295の整数を指定してください。';return}
 try{
  answer.value=simulate(pool.value,{initial:initial.value,budget:budget.value,seed:seed.value,scale:scale.value,targets:targets.value,signs:signs.value})
  step.value=Math.min(6,answer.value.steps.length-1)
 }catch(e){error.value=e.message}
}
function change(){
 targets.value=pool.value.targets.slice(0,props.multi?2:1)
 signs.value=[['composites','core'].includes(key.value)?-1:1,['heusler','ribbons','thermoelectric'].includes(key.value)?-1:1]
 run()
}
function reset(){
 key.value=initialKey;seed.value=42;budget.value=40;initial.value=6;scale.value=1;change()
}
onMounted(async()=>{
 try{
  if(typeof __BUSSEI_POOLS__!=='undefined'){pools.value=__BUSSEI_POOLS__;change();return}
  const res=await fetch('/data/optimization.json')
  if(!res.ok)throw Error()
  pools.value=await res.json()
  change()
 }catch{error.value='データを取得できません。再読み込みしてください。'}
})
const repeatAt=ref(20)
const benchmark=computed(()=>!props.multi&&targets.value[0]===pool.value.targets[0]&&signs.value[0]===(key.value==='steel'?1:-1)&&props.benchmarks.find(b=>b.key===key.value))
const cur=computed(()=>answer.value.steps[step.value])
const pending=computed(()=>[...cur.value.pending].sort((a,b)=>b.gain-a.gain))
const fmt=(i,d)=>num(answer.value.Y[i][d]*signs.value[d])
function extent(v,a,b){
 const min=Math.min(...v),max=Math.max(...v)
 return {min,max,at:x=>min===max?(a+b)/2:a+(b-a)*(x-min)/(max-min)}
}
const trend=computed(()=>{
 const {steps,optimum}=answer.value
 const y=extent([score(optimum),...steps.flatMap(s=>[score(s.base),score(s.random)])],196,20)
 const x=extent(steps.map(s=>s.count),86,584)
 return {x,y,series:['base','random'].map((k,i)=>({
  label:i?'ランダム':'ベイズ最適化',color:i?'#229b9d':'#d36322',value:score(cur.value[k]),
  hit:steps.find(s=>Math.abs(s[k]-optimum)<=1e-9*Math.max(Math.abs(optimum),1e-10))?.count,
  line:steps.map(s=>[x.at(s.count),y.at(score(s[k]))].join(',')).join(' ')
 }))}
})
const plane=computed(()=>{
 const {Y}=answer.value
 const axes=targets.value.map((_,k)=>extent(Y.map(p=>p[k]*signs.value[k]),k?223:78,k?20:570))
 const coords=Y.map(p=>axes.map((a,k)=>a.at(p[k]*signs.value[k])))
 const lines=[cur.value.chosen,cur.value.rand,Y.map((_,i)=>i)].map(set=>{
  const list=front(set.map(i=>Y[i])).map(i=>set[i])
  return {list,xy:list.map(i=>coords[i].join(',')).join(' ')}
 })
 return {axes,coords,lines}
})
const spread=computed(()=>{
 const d=axis.value
 const rows=cur.value.pending.map(p=>({...p,v:p.mu[d]*signs.value[d],err:1.96*p.sd[d]})).sort((a,b)=>a.v-b.v)
 const y=extent(rows.flatMap(r=>[r.v-r.err,r.v+r.err]),166,15)
 const x=extent(rows.map((_,i)=>i),80,580)
 const high=Math.max(...rows.map(r=>r.gain))||1
 return {x,y,high,rows}
})
function download(){
 const {steps,ids,Y}=answer.value
 const k=targets.value.length
 const rows=steps.flatMap(s=>[['BO',s.chosen,s.base],['random',s.rand,s.random]].map(([method,list,v])=>[
  method,s.count,ids[list.at(-1)],...Y[list.at(-1)].map((x,j)=>x*signs.value[j]),score(v),seed.value,initial.value,scale.value,...signs.value.slice(0,k)
 ]))
 save(key.value,['method','evaluated','last_pool_row',...targets.value,props.multi?'dominated_area_pct':'best', 'seed','initial','scale',...targets.value.map(t=>t+'_direction')],rows,'Retrospective search; +1 maximize, -1 minimize')
}
</script>
<template>
 <section class="bo">
  <h2>{{multi?'二つの目的とパレートフロント':'最良値に何回で到達するか'}}</h2>
  <p>測定済みの値を伏せて、次に調べる候補を一つずつ選びます。ランダム探索も同じ初期点から始めます。</p>
  <template v-if="pool">
   <label>対象データ<select v-model="key" @change="change"><option v-for="d in comparison" :key="d.key" :value="d.key">{{d.name}}</option></select></label>
   <div v-for="(_,j) in targets" :key="j" class="objective">
    <label>目的変数 {{j+1}}<select v-model="targets[j]" @change="run"><option v-for="h in options" :key="h" :disabled="targets.includes(h)&&targets[j]!==h" :value="h">{{name(h)}}</option></select></label>
    <select v-model="signs[j]" :aria-label="'目的 '+(j+1)+' の方向'" @change="run"><option :value="1">最大化</option><option :value="-1">最小化</option></select>
   </div>
   <div class="controls">
    <label>初期点数<select v-model="initial" @change="run"><option v-for="v in [3,6,10,15]" :value="v" :key="v">{{v}}</option></select></label>
    <label>評価上限<select v-model="budget" @change="run"><option v-for="v in [20,40,80]" :value="v" :key="v">{{v}}</option></select></label>
    <label>相関長<select v-model="scale" @change="run"><option v-for="v in [.25,.5,1,2,4]" :value="v" :key="v">{{v}}</option></select></label>
    <label>シード値<input type="number" min="0" v-model.number="seed" @change="run"></label>
    <button @click="seed=(seed+1)>>>0;run()">初期点を変える</button>
   </div>
   <button @click="reset">初期表示に戻す</button>
  </template>
  <p role="alert" v-if="error">{{error}}</p>
  <p v-else-if="!answer">候補を読み込んでいます…</p>
  <template v-else>
   <p>{{pool.total.toLocaleString()}} 行から固定抽出した {{pool.rows.length}} 行のうち、選択した列がそろう {{answer.ids.length}} 候補で比較しています。出典 [1]</p>
   <div class="control">
    <strong>評価 {{cur.count}} 件</strong>
    <button :disabled="!step" @click="step--">前へ</button>
    <input type="range" min="0" :max="answer.steps.length-1" v-model.number="step" aria-label="評価件数">
    <button :disabled="step===answer.steps.length-1" @click="step++">次の1件</button>
   </div>
   <h3>{{multi?'パレートフロントの到達度（%）':'探索中の最良値　'+name(targets[0])}}</h3>
   <svg viewBox="0 0 608 238" aria-label="試行数と到達度">
    <g v-for="f in [0,.5,1]" :key="f">
     <path :d="'M86 '+(196-176*f)+'h498'" stroke="currentColor" opacity=".17"/>
     <text x="39" :y="201-176*f">{{num(trend.y.min+(trend.y.max-trend.y.min)*f)}}</text>
     <text :x="86+498*f" y="222">{{Math.round(initial+(answer.steps.length-1)*f)}}</text>
    </g>
    <path :d="'M'+trend.x.at(cur.count)+' 14v185'" stroke="currentColor" stroke-dasharray="4 4"/>
    <g v-for="(r,i) in trend.series" :key="i">
     <polyline :points="r.line" :stroke="r.color" fill="none" stroke-width="3" :stroke-dasharray="i?'6 4':null"/>
     <circle :cx="trend.x.at(cur.count)" :cy="trend.y.at(r.value)" r="6" :fill="r.color"/>
    </g>
   </svg>
   <p>横軸は初期点を含む評価件数。全候補での{{multi?'到達度':'最良値'}}は {{num(score(answer.optimum))}}{{multi?'%':''}} です。</p>
   <div v-for="r in trend.series" :key="r.label" class="entry"><strong :style="{borderColor:r.color}">{{r.label}}</strong><b>{{num(r.value)}}</b><span>{{r.hit?r.hit+'件で到達':'上限内で未到達'}}</span></div>
   <template v-if="multi">
    <h3>二つの目的の分布</h3>
    <svg viewBox="0 0 610 260" aria-label="パレートフロント">
     <path d="M78 20V223H570" stroke="currentColor" opacity=".5" fill="none"/>
     <circle v-for="([x,y],i) in plane.coords" :key="i" :cx="x" :cy="y" :r="cur.chosen.includes(i)?4:2.3" :fill="cur.chosen.includes(i)?'#d36322':'#91969d'" :opacity="cur.chosen.includes(i)?1:.42"><title>#{{answer.ids[i]}}　{{fmt(i,0)}} / {{fmt(i,1)}}</title></circle>
     <polyline v-for="(r,i) in plane.lines" :key="i" :points="r.xy" :stroke="['#d36322','#229b9d','currentColor'][i]" stroke-width="2.3" :stroke-dasharray="i===2?'5 4':null" fill="none"/>
     <g v-for="(r,i) in plane.lines" :key="'f'+i"><circle v-for="j in r.list" :key="j" :cx="plane.coords[j][0]" :cy="plane.coords[j][1]" fill="none" :stroke="['#d36322','#229b9d','currentColor'][i]" :r="5+i*2" stroke-width="2"/></g>
     <text x="78" y="248">{{num(plane.axes[0].min)}}</text><text x="562" y="248">{{num(plane.axes[0].max)}}</text>
     <text x="37" y="227">{{num(plane.axes[1].min)}}</text><text x="37" y="25">{{num(plane.axes[1].max)}}</text>
    </svg>
    <p>横軸 {{name(targets[0])}} ／ 縦軸 {{name(targets[1])}}。灰色は未評価の候補も含む全体、丸枠は一方を改善すると他方が悪化する非劣解です。橙はベイズ最適化、青緑はランダム、破線は全候補のフロントです。</p>
    <details><summary>現時点の非劣解 {{plane.lines[0].list.length}} 組</summary>
     <p v-for="i in plane.lines[0].list" :key="i">行 {{answer.ids[i]}}　{{fmt(i,0)}} ／ {{fmt(i,1)}}</p>
    </details>
   </template>
   <template v-if="pending.length">
    <h3>次にどの候補を調べるか</h3>
    <select v-if="multi" v-model="axis" aria-label="予測分布の目的変数"><option v-for="(t,i) in targets" :key="t" :value="i">{{name(t)}}</option></select>
    <p>上段は未評価の候補を予測平均の順に並べた図です。縦線は予測平均 ± 1.96 標準偏差、下段は{{multi?'期待超体積改善量（EHVI）':'期待改善量（EI）'}}。橙の候補を次に選びます。</p>
    <svg viewBox="0 0 612 274" aria-label="予測分布と獲得関数">
     <path d="M80 15V166H580M80 190V248H580" stroke="currentColor" fill="none" opacity=".4"/>
     <text x="37" y="22">{{num(spread.y.max)}}</text><text x="37" y="167">{{num(spread.y.min)}}</text><text x="37" y="197">{{num(spread.high)}}</text>
     <g v-for="(r,j) in spread.rows" :key="r.i" :transform="'translate('+spread.x.at(j)+' 0)'" :stroke="cur.next===r.i?'#e36b14':'#259eac'">
      <title>行 {{answer.ids[r.i]}}　予測 {{num(r.v)}}　獲得値 {{num(r.gain)}}</title>
      <line :y1="spread.y.at(r.v-r.err)" :y2="spread.y.at(r.v+r.err)" stroke-width="1.8" opacity=".38"/>
      <circle :cy="spread.y.at(r.v)" :r="cur.next===r.i?5:1.4" :fill="cur.next===r.i?'#e36b14':'#259eac'"/>
      <line y1="248" :y2="248-58*r.gain/spread.high" :stroke-width="cur.next===r.i?5:1.7"/>
     </g>
     <text x="325" y="270">予測平均の小さい順</text>
    </svg>
    <div class="readout">次の候補　行 {{answer.ids[cur.next]}}　{{multi?'EHVI':'EI'}} {{num(pending[0].gain)}}
     <p v-for="(t,d) in targets" :key="t">{{name(t)}}　予測 {{num(pending[0].mu[d]*signs[d])}} ± {{num(pending[0].sd[d])}}（1σ）</p>
     <details><summary>この候補の入力条件</summary>{{answer.features.map(h=>h+' = '+pool.rows[pool.ids.indexOf(answer.ids[cur.next])][pool.header.indexOf(h)]).join('、')}}</details>
    </div>
   </template>
   <p v-if="step">直前に評価した候補　行 {{answer.ids[cur.chosen.at(-1)]}}　{{targets.map((t,d)=>name(t)+' = '+fmt(cur.chosen.at(-1),d)).join(' ／ ')}}</p>
   <details><summary>探索条件と結果の読み方</summary>
    <p>入力は {{answer.features.join('、')}}。各列を標準化し、次元数で平均した二乗距離を使う Matérn 5/2 カーネルで独立なガウス過程を推定します。出力は観測済みの平均と標準偏差を使用し、標準偏差がゼロのときは平均の絶対値の1割、平均もゼロなら1とします。ノイズ分散は標準化後0.02です。</p>
    <p>データセットごとに既定の入出力がそろう行から最大320件を固定抽出（シード値 42）。行番号は機械学習用の表での位置です。各行は一度だけ選びます。入力が同一の別試料は残します。測定条件や語の出現も目的に選べるため、物性の予測と区別して解釈してください。</p>
    <p v-if="multi">到達度は初期点の各目的の最悪値を観測幅の10%だけ悪化させた参照点（{{answer.ref.map((r,i)=>num(r*signs[i])).join('、')}}）から非劣解までの支配面積を、全候補の支配面積で割った値です。初期の幅が0なら最悪値の絶対値または1を使います。100%はこの参照点から測った面積の一致を示します。</p>
    <p>全候補での最良値と分布は事後評価だけに使用します。初期点によって優劣が変わります。シード値を変えてお試しください。</p>
   </details>
   <details v-if="benchmark">
    <summary>初期点を変えた100回の集計を見る（別条件）</summary>
    <p>過去に {{benchmark.n}} 候補で計算した固定集計です。初期点は各回10件で共通、各入力条件の重複は中央値に統合しました。上の操作とは独立です。</p>
    <label>評価 {{repeatAt}} 件<input type="range" min="10" max="30" v-model.number="repeatAt"></label>
    <p v-for="(r,i) in benchmark.results" :key="r.name">{{['期待改善量','予測平均のみ','ランダム'][i]}}　平均最良値 {{num(r.mean[repeatAt-10])}} {{benchmark.unit}} ／ 最適値到達 {{r.top[repeatAt-10]}} 回 ／ 上位5%到達 {{r.hits[repeatAt-10]}} 回</p>
   </details>
   <button @click="download">探索履歴をCSVで保存</button>
   <p><a :href="'https://ai.bussei.jp/'+key">元のデータベース</a>　<a :href="'https://ai.bussei.jp/ml?data='+key">同じデータで解析する</a></p>
   <div class="citations"><h3>参考文献・データ出典</h3>
    <References :entries="[key]" numbered/>
    <p>[2] D. R. Jones, M. Schonlau & W. J. Welch (1998). <a href="https://doi.org/10.1023/A:1008306431147">Efficient Global Optimization of Expensive Black-Box Functions</a>. Journal of Global Optimization 13, 455–492.</p>
    <p v-if="multi">[3] M. Emmerich, K. Giannakoglou &amp; B. Naujoks (2006). <a href="https://doi.org/10.1109/TEVC.2005.859463">Single- and multiobjective evolutionary optimization assisted by Gaussian random field metamodels</a>. IEEE Transactions on Evolutionary Computation 10, 421–439.</p>
   </div>
  </template>
 </section>
</template>
<style scoped>
.bo{font-size:15px;line-height:1.8}h2,h3{font-weight:680;font-size:19px;margin:24px 0 12px}h2{font-size:23px}p{margin:12px 0}
a{color:var(--hot)}.bo label{font-size:14px;display:grid;gap:4px;min-width:0}
select,input,button{background:var(--vp-c-bg);font:inherit;appearance:auto;max-width:100%;min-width:0;border:1px solid var(--line);border-radius:7px;padding:8px;min-height:42px}
button{color:var(--hot);font-weight:600}button:disabled{opacity:.45}
.controls,.objective,.control,.entry{display:flex;gap:8px;align-items:end;margin:12px 0;flex-wrap:wrap}
.objective label{flex:1}.controls input{width:108px}.control,.entry{align-items:center;background:var(--vp-c-bg-soft);padding:10px;border-radius:9px}
.control input{flex:1;accent-color:var(--hot)}.entry strong{border-left:5px solid;padding-left:9px}.entry span{margin-left:auto}
svg{display:block;width:100%;margin:20px auto 8px;max-width:750px}text{fill:currentColor;text-anchor:middle;font-size:18px}
summary{cursor:pointer;color:var(--hot)}.readout{border-left:3px solid var(--hot);padding:12px;background:var(--vp-c-bg-soft);margin:14px 0}
.citations{font-size:14px;border-top:1px solid var(--line);margin-top:24px}
@media(max-width:560px){.control strong{width:100%}.objective label{flex-basis:100%}.controls label{width:46%}.entry{font-size:14px}}
</style>
