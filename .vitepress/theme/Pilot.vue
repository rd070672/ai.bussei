<script setup>
import {downloadResult} from './interaction-events.mjs'
import PredictionPlot from './PredictionPlot.vue'
import ToolNote from './ToolNote.vue'
import References from './References.vue'
import Bayes from './Bayes.vue'
import {examples} from './directory.mjs'
import {computed,ref,onMounted} from 'vue'
import data from './pilot-results.json'
const {comparison,glass}=data
const props=defineProps({web:Boolean})
const tabs=examples.map(e=>e[1])
const origin=computed(()=>tab.value===0?result.value.key:examples[tab.value][3])
onMounted(()=>{
 const key=new URLSearchParams(location.search).get('view')
 const i=examples.findIndex(e=>e[0]===key)
 if(key==='isomap'&&props.web)location.replace((location.pathname.startsWith('/en/')?'/en':'')+'/ml?data=xafs&method=isomap')
 if(i>=0)reset(i)
})
function openTab(i){
 reset(i)
 if(props.web) history.replaceState(history.state,'','?view='+examples[i][0])
}
const active=ref(0),reference=ref(false)
const tab=ref(0),idx=ref(0),mode=ref(0),point=ref(0)
function reset(i){
 active.value=0;reference.value=false
 tab.value=i
 idx.value=0
 mode.value=0
 point.value=0

}
const fmt=x=>Number(x.toPrecision(4)).toLocaleString('ja-JP',{maximumSignificantDigits:4})
const pct=x=>(100*x).toFixed(1)+'%'
const result=computed(()=>comparison[idx.value])
const pairs=computed(()=>result.value.points.map(p=>[p[1],p[reference.value?3:2]]))
const labels=computed(()=>result.value.points.map(p=>'元の表の行 '+p[0]))
const sys=computed(()=>glass.systems[idx.value])
const els=computed(()=>sys.value.key.split('-'))
const sample=computed(()=>sys.value.points[point.value])
const method=s=>s.method==='meltspin'?'液体急冷':'スパッタ'
const fill=p=>p===null?'#ccc':'hsl('+(214-190*p)+' 74% '+(38+15*Math.sin(p*Math.PI))+'%)'
const px=p=>40+4.2*p[1]+2.1*p[2],py=p=>390-3.6373*p[2]
const csv=computed(()=>{
 if(tab.value===0)return [['dataset','target','model','cv_MAE','cv_R2','selected','holdout_MAE','holdout_R2','RF_MAE','RF_R2'],...comparison.flatMap(d=>d.scores.map(s=>[d.key,d.target,s.model,s.mae,s.r2,s.model===d.selected,s.model===d.selected?d.hold.mae:'',s.model===d.selected?d.hold.r2:'',d.rf.mae,d.rf.r2]))]
 if(tab.value===1)return [['method',...els.value.map(e=>e+'_at_pct'),'HistGB','ExtraTrees','AM','observations'],...sys.value.points.map(p=>[sys.value.method,...p])]

})
function download(){
 const text=csv.value.map(r=>r.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.download=['comparison','glass'][tab.value]+'.csv'
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv;charset=utf-8'}))
 downloadResult(a)
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
</script>

<template>
<section class="pilot">
 <header><small v-if="!web">BUSSEI.JP　/　AI　　解析例</small>
 <h1>機械学習の解析例</h1>
 <p>公開データを使い、未知の試料での予測精度と、実験候補の選び方による探索の違いを調べます。</p></header>
 <div class="switches"><button v-for="(t,i) in tabs" :key="t" :aria-pressed="tab===i" @click="openTab(i)">{{t}}</button></div>
 <ToolNote v-if="web" :topic="'pilot-'+examples[tab][0]"/>
 <div v-if="tab===0">
  <h2>どのモデルが未知の試料に強いか</h2>
  <select aria-label="データ" v-model="idx" @change="active=0;reference=false"><option v-for="(d,i) in comparison" :value="i" :key="i">{{d.name}}</option></select>
  <p><a :href="'#cite-'+result.key">出典 [{{idx+1}}]</a>　{{result.target}}　学習 {{result.train}} 件 ／ 評価 {{result.test}} 件　分割単位　{{result.group}}</p>
  <div class="readout"><strong>{{result.selected}}</strong>　評価用データでの R² {{result.hold.r2.toFixed(3)}}<br>
  平均絶対誤差（MAE） {{fmt(result.hold.mae)}}　／　RF {{fmt(result.rf.mae)}}　／　学習平均 {{fmt(result.baseline)}}</div>
  <div class="switches" v-if="result.selected!=='RF'">
   <button :aria-pressed="!reference" @click="reference=false">{{result.selected}}</button>
   <button :aria-pressed="reference" @click="reference=true">RF</button>
  </div>
  <PredictionPlot :pairs="pairs" :labels="labels" :active="active" :target="result.target+' ・ '+(reference?'RF':result.selected)" @select="active=$event"/>
  <h3>学習データ内の3分割交差検証</h3>
  <table><thead><tr><th>手法</th><th>MAE ↓</th><th>R²</th></tr></thead><tbody>
  <tr v-for="s in result.scores" :key="s.model"><th>{{s.model}}</th><td><span class="bar" :style="{width:70*s.mae/result.scores.at(-1).mae+'%'}"></span>{{fmt(s.mae)}}</td><td>{{s.r2.toFixed(3)}}</td></tr>
  </tbody></table>
  <p>最大5,000行、シード値 42。グループの約2割を最終評価に取り置き、残りでMAEが最小のモデルを選びました。R² が負の場合、評価データの平均を使うより二乗誤差が大きくなります。</p>
  <details><summary>説明変数と比較条件</summary>{{result.features.join('、')}}。Ridge・kNN・SVRは学習側で標準化。RFは深さ8、64本のランダムフォレストです。HistGBはヒストグラム方式の勾配ブースティングです。論文の登録分野数は探索的な参考例です。</details>
 </div>
 <div v-if="tab===1">
  <h2>三元合金の完全非晶質形成</h2>
  <References :entries="['glass']"/>
  <select aria-label="合金系" v-model="idx" @change="point=0"><option v-for="(s,i) in glass.systems" :key="i" :value="i">{{s.key}}　{{method(s)}}（{{s.n}}件）</option></select>
  <select aria-label="表示" v-model="mode"><option :value="0">Extra Trees</option><option :value="1">HistGB</option><option :value="2">実測のみ</option></select>
  <div class="duo">
   <svg viewBox="0 0 500 428" aria-label="三元組成図">
    <path d="M40 390 L460 390 L250 26 Z" fill="none" stroke="currentColor" opacity=".5"/>
    <text x="40" y="414">{{els[0]}}</text><text x="460" y="414">{{els[1]}}</text><text x="250" y="19">{{els[2]}}</text>
    <circle v-for="(p,i) in sys.points" :key="i" v-show="mode!==2||p[6]" :cx="px(p)" :cy="py(p)" :r="p[6]?5:3.9" :fill="fill(mode===2?(p[6]?p[5]/p[6]:null):p[mode===0?4:3])" :stroke="p[6]?'#17202c':'none'" @click="point=i"/>
    <circle v-if="mode!==2||sample[6]" :cx="px(sample)" :cy="py(sample)" r="8" stroke="currentColor" stroke-width="2" fill="none" pointer-events="none"/>
   </svg>
   <div><p>0%　<span class="gradient"></span>　100%</p>
   <p>組成図の点を選ぶと数値を表示します。縁取りのある点は測定済みです。</p>
   <select aria-label="組成" v-model="point"><option v-for="(p,i) in sys.points" :key="i" :value="i">{{els.map((e,j)=>e+' '+fmt(p[j])).join('　')}} at.%</option></select>
   <div class="readout">Extra Trees　{{pct(sample[4])}}<br>HistGB　{{pct(sample[3])}}<br>完全非晶質の実測　{{sample[6]?sample[5]+' / '+sample[6]+' 件':'記録なし'}}</div></div>
  </div>
  <p>各作製法で件数の多い8系を掲載。測定点の凸包内を2 at.%刻みで推定しました。図は全件で学習したモデルの出力で、実験の成功確率を保証するものではありません。</p>
  <h3>{{glass.groups}}合金系・{{glass.n}}件での5分割交差検証</h3>
  <table><thead><tr><th>手法</th><th>ROC-AUC</th><th>均衡正解率</th></tr></thead>
  <tbody><tr v-for="s in glass.scores" :key="s.model"><th>{{s.model}}</th><td>{{s.auc.toFixed(3)}}</td><td>{{pct(s.ba)}}</td></tr></tbody></table>
  <p>元素別の組成と作製法を入力し、同じ合金系をまとめて分割しました。均衡正解率は判定閾値0.5での感度と特異度の平均です。</p>
 </div>
 <Bayes v-if="tab>=2" :key="tab" :multi="tab===3" :comparison="comparison" :benchmarks="data.bayes"/>
 <footer v-if="tab<2"><button @click="download">{{tab===0?'全14件の結果':'表示データ'}}をCSVで保存</button>
  <nav v-if="web"><a :href="'/'+origin">元のデータベースを見る →</a><a :href="'/ml?data='+origin">同じデータで解析する →</a><a href="/benchmark">検証結果 →</a></nav>
 </footer>
 <References v-if="tab===0" :entries="comparison.map(c=>c.key)"/>
</section>
</template>
<style scoped>
.pilot{max-width:920px;margin:auto;padding:48px 24px 90px;font-size:16px;line-height:1.8;overflow-wrap:anywhere;--ink:var(--vp-c-text-1,#202831);--line:var(--vp-c-divider,#d9dce1);--hot:var(--vp-c-brand-1,#a83d08);color:var(--ink)}
.pilot h1,.pilot h2,.pilot h3{font-weight:700;line-height:1.4;margin:12px 0 18px;letter-spacing:-.02em}
.pilot h1{font-size:clamp(25px,4vw,36px)}.pilot h2{font-size:clamp(20px,3vw,25px)}.pilot h3{font-size:18px;margin-top:32px}
.pilot p,.pilot details{margin:15px 0;max-width:48em}
.pilot small,.pilot summary{color:var(--hot);font-weight:650}
.pilot button,.pilot select{cursor:pointer;max-width:100%;background:var(--vp-c-bg,#fff);color:inherit;appearance:auto;border:1px solid var(--line);border-radius:7px;padding:8px 12px;font:inherit;margin:3px 6px 3px 0;min-height:42px}
.pilot button:disabled{opacity:.5;cursor:default}
.pilot .switches{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:30px 0;border-bottom:2px solid var(--line)}
.switches button{margin:0;border:none;background:none;border-radius:0;border-bottom:3px solid transparent;font-weight:600;font-size:15px;padding:12px 0}
.switches button[aria-pressed=true]{color:var(--hot);border-color:var(--hot)}
.pilot summary,.pilot circle{cursor:pointer}
.pilot .readout{background:color-mix(in srgb,var(--hot) 7%,transparent);border-left:3px solid var(--hot);padding:14px 18px;margin:18px 0}
.pilot table{width:100%;border-collapse:collapse;font-size:15px;font-variant-numeric:tabular-nums}
.pilot th,.pilot td{border-bottom:1px solid var(--line);padding:10px 6px;text-align:right}
.pilot th:first-child{text-align:left}
.bar{display:inline-block;height:7px;margin:0 12px 2px 0;background:var(--hot)}
.duo{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:center;gap:16px;margin-top:24px}
.pilot svg{width:100%;display:block;max-width:660px;margin:0 auto}
.pilot text{text-anchor:middle;font-size:16px;fill:currentColor}
.pilot i{display:inline-block;border-radius:50%;width:10px;height:10px;margin-right:6px}
.gradient{display:inline-block;width:45%;height:10px;background:linear-gradient(90deg,#184eaa,#18b4bb,#2aca42,#abd42c,#e78019)}
.pilot input{accent-color:var(--hot);vertical-align:middle;width:50%}
.pilot nav{display:flex;flex-wrap:wrap;gap:8px 22px;margin-top:24px;font-size:15px;color:var(--hot)}
.pilot nav a:hover{text-decoration:underline}
.pilot footer{margin-top:35px;padding-top:16px;border-top:1px solid var(--line)}
@media(max-width:700px){.pilot{padding:28px 16px 78px;font-size:15px}.pilot .switches{grid-template-columns:repeat(2,1fr)}.switches button{font-size:14px}.duo{grid-template-columns:100%;gap:2px}.pilot table{font-size:13px}.pilot th,.pilot td{padding:8px 3px}.bar{display:none}}
</style>
