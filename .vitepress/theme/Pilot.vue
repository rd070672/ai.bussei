<script setup>
import {examples} from './directory.mjs'
import {computed,ref,onMounted} from 'vue'
import data from './pilot-results.json'
const {comparison,glass,spectra,bayes}=data
const props=defineProps({web:Boolean})
const tabs=examples.map(e=>e[1])
const origin=computed(()=>tab.value===0?result.value.key:tab.value===3?experiment.value.key:examples[tab.value][3])
onMounted(()=>{
 const key=new URLSearchParams(location.search).get('view')
 const i=examples.findIndex(e=>e[0]===key)
 if(i>=0)reset(i)
})
function openTab(i){
 reset(i)
 if(props.web) history.replaceState(history.state,'','?view='+examples[i][0])
}
const tab=ref(0),idx=ref(0),mode=ref(0),point=ref(0),k=ref(5),budget=ref(30)
function reset(i){
 tab.value=i
 idx.value=0
 mode.value=0
 point.value=0
 k.value=5
 budget.value=30
}
const fmt=x=>Number(x.toPrecision(4)).toLocaleString('ja-JP',{maximumSignificantDigits:4})
const pct=x=>(100*x).toFixed(1)+'%'
const result=computed(()=>comparison[idx.value])
const sys=computed(()=>glass.systems[idx.value])
const els=computed(()=>sys.value.key.split('-'))
const sample=computed(()=>sys.value.points[point.value])
const method=s=>s.method==='meltspin'?'液体急冷':'スパッタ'
const fill=p=>p===null?'#ccc':'hsl('+(214-190*p)+' 74% '+(38+15*Math.sin(p*Math.PI))+'%)'
const px=p=>40+4.2*p[1]+2.1*p[2],py=p=>390-3.6373*p[2]
const spec=computed(()=>spectra[idx.value])
const map=computed(()=>spec.value.maps.find(m=>m.k===k.value))
function scale(a,x,min,max){
 const lo=Math.min(...a),hi=Math.max(...a)
 return min+(max-min)*(x-lo)/(hi-lo||1)
}
const coords=computed(()=>map.value.xy.map(([x,y])=>[scale(map.value.xy.map(p=>p[0]),x,28,470),scale(map.value.xy.map(p=>p[1]),y,265,28)]))
const experiment=computed(()=>bayes[idx.value])
const colors=['#c55411','#018881','#808797']
const alg=['期待改善量（EI）','予測平均のみ','ランダム']
const series=computed(()=>experiment.value.results.flatMap(s=>s.mean))
const lineY=v=>scale(series.value,v,238,27)
const csv=computed(()=>{
 if(tab.value===0)return [['dataset','target','model','cv_MAE','cv_R2','selected','holdout_MAE','holdout_R2','RF_MAE','RF_R2'],...comparison.flatMap(d=>d.scores.map(s=>[d.key,d.target,s.model,s.mae,s.r2,s.model===d.selected,s.model===d.selected?d.hold.mae:'',s.model===d.selected?d.hold.r2:'',d.rf.mae,d.rf.r2]))]
 if(tab.value===1)return [['method',...els.value.map(e=>e+'_at_pct'),'HistGB','ExtraTrees','AM','observations'],...sys.value.points.map(p=>[sys.value.method,...p])]
 if(tab.value===2)return [['edge','sample','edge_eV','neighbors_0_PCA','x','y'],...map.value.xy.map((p,i)=>[idx.value?'Mn':'Fe',spec.value.names[i],spec.value.edge[i],k.value,...p])]
 const b=experiment.value
 return [['dataset','model','n','unit','mean_best','hit_top5_of100','hit_best_of100'],...b.results.flatMap(s=>s.mean.map((v,j)=>[b.key,s.name,10+j,b.unit,v,s.hits[j],s.top[j]]))]
})
function download(){
 const text=csv.value.map(r=>r.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.download=['comparison','glass','spectra','optimization'][tab.value]+'.csv'
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv;charset=utf-8'}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
</script>

<template>
<section class="pilot">
 <header><small v-if="!web">BUSSEI.JP　/　AI　　解析例</small>
 <h1>機械学習の解析例</h1>
 <p>公開データで事前に計算した結果です。データや条件を切り替えて、手法ごとの違いを調べられます。</p></header>
 <div class="switches"><button v-for="(t,i) in tabs" :key="t" :aria-pressed="tab===i" @click="openTab(i)">{{t}}</button></div>
 <div v-if="tab===0">
  <h2>どのモデルが未知の試料に強いか</h2>
  <select aria-label="データ" v-model="idx"><option v-for="(d,i) in comparison" :value="i" :key="i">{{d.name}}</option></select>
  <p>{{result.target}}　学習 {{result.train}} 件 ／ 評価 {{result.test}} 件　分割単位　{{result.group}}</p>
  <div class="readout"><strong>{{result.selected}}</strong>　評価用データでの R² {{result.hold.r2.toFixed(3)}}<br>
  平均絶対誤差（MAE） {{fmt(result.hold.mae)}}　／　RF {{fmt(result.rf.mae)}}　／　学習平均 {{fmt(result.baseline)}}</div>
  <h3>学習データ内の3分割交差検証</h3>
  <table><thead><tr><th>手法</th><th>MAE ↓</th><th>R²</th></tr></thead><tbody>
  <tr v-for="s in result.scores" :key="s.model"><th>{{s.model}}</th><td><span class="bar" :style="{width:70*s.mae/result.scores.at(-1).mae+'%'}"></span>{{fmt(s.mae)}}</td><td>{{s.r2.toFixed(3)}}</td></tr>
  </tbody></table>
  <p>最大5,000行、乱数種42。グループの約2割を最終評価に取り置き、残りでMAEが最小のモデルを選びました。R² が負の場合、評価データの平均を使うより二乗誤差が大きくなります。</p>
  <details><summary>説明変数と比較条件</summary>{{result.features.join('、')}}。Ridge・kNN・SVRは学習側で標準化。RFは深さ8、64本のランダムフォレストです。HistGBはヒストグラム方式の勾配ブースティングです。論文の登録分野数は探索的な参考例です。</details>
 </div>
 <div v-if="tab===1">
  <h2>三元合金の完全非晶質形成</h2>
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
 <div v-if="tab===2">
  <h2>XANESのスペクトルを二次元で比較</h2>
  <select aria-label="吸収端" v-model="idx" @change="point=0"><option :value="0">Fe K端</option><option :value="1">Mn K端</option></select>
  <select aria-label="近傍数" v-model="k"><option v-for="m in spec.maps" :key="m.k" :value="m.k">{{m.k?'Isomap　近傍数 '+m.k:'PCA'}}</option></select>
  <div v-if="map.score!==null" class="duo">
   <svg viewBox="0 0 500 300" aria-label="測定スペクトルの配置">
    <rect x="10" y="10" width="480" height="275" fill="none" stroke="currentColor" opacity=".2"/>
    <circle v-for="(p,i) in coords" :key="i" :cx="p[0]" :cy="p[1]" r="7" :fill="fill(scale(spec.edge,spec.edge[i],0,1))" @click="point=i"><title>{{spec.names[i]}}</title></circle>
    <circle :cx="coords[point][0]" :cy="coords[point][1]" r="10" fill="none" stroke="currentColor" stroke-width="2" pointer-events="none"/>
   </svg>
   <div><strong>近傍5点の一致率　{{pct(map.score)}}</strong><p>PCA　{{pct(spec.maps[0].score)}}</p>
    <select v-model="point" aria-label="標準試料"><option v-for="(name,i) in spec.names" :key="i" :value="i">{{i+1}}　{{name}}</option></select>
    <p>吸収端の目安　{{spec.edge[point]}} eV</p>
    <p>低　<span class="gradient"></span>　高</p></div>
  </div>
  <p v-else class="readout">近傍グラフが分断されました。近傍数を4以上にすると、全試料をつないで比較できます。</p>
  <p>各エネルギーで標準化したスペクトルどうしの近さを、二次元でどれだけ保てたかを示します。点の色は中央差分が最大のエネルギーです。同じ標準試料の繰り返し測定を含みます。</p>
 </div>
 <div v-if="tab===3">
  <h2>少ない試行で有望な候補を探す</h2>
  <select aria-label="目的" v-model="idx"><option :value="0">鋼の引張強さを最大化</option><option :value="1">Fe/MgO の保磁力を最小化</option></select>
  <p>{{experiment.n}}候補のうち、最良値は {{experiment.optimum}} {{experiment.unit}}。最初の10件を共通にし、初期条件を変えて100回ずつ試しました。</p>
  <label>評価件数　{{budget}} 件　<input v-model.number="budget" type="range" min="10" max="30"></label>
  <p>各時点で見つけた最良値の平均（{{experiment.unit}}）</p>
  <svg viewBox="0 0 560 280" aria-label="探索回数と最良値の平均">
   <g v-for="f in [0,.5,1]" :key="f">
    <path :d="'M70 '+(27+211*f)+'h460'" stroke="currentColor" opacity=".18"/>
    <text x="32" :y="32+211*f">{{fmt(Math.max(...series)*(1-f)+Math.min(...series)*f)}}</text>
   </g>
   <text v-for="n in [10,15,20,25,30]" :key="n" :x="70+23*(n-10)" y="265">{{n}}</text>
   <path :d="'M'+(70+23*(budget-10))+' 15v223'" stroke="currentColor" stroke-dasharray="4 4"/>
   <g v-for="(s,i) in experiment.results" :key="i">
    <polyline :points="s.mean.map((y,j)=>[70+23*j,lineY(y)].join(',')).join(' ')" :stroke="colors[i]" stroke-width="3" fill="none"/>
    <circle :cx="70+23*(budget-10)" :cy="lineY(s.mean[budget-10])" r="5" :fill="colors[i]"/>
   </g>
  </svg>
  <table><thead><tr><th>手法</th><th>平均</th><th>上位5%到達</th><th>最良値到達</th></tr></thead><tbody>
   <tr v-for="(s,i) in experiment.results" :key="i"><th><i :style="{background:colors[i]}"></i>{{alg[i]}}</th><td>{{fmt(s.mean[budget-10])}}</td><td>{{s.hits[budget-10]}}回</td><td>{{s.top[budget-10]}}回</td></tr>
  </tbody></table>
  <p>既知の測定値を伏せ、選んだ候補だけを順に開示した模擬実験です。期待改善量は予測値と不確かさを使い、現在の最良値をどの程度更新できそうかで次の候補を選びます。</p>
  <details><summary>探索の条件</summary>全候補の入力を標準化。ガウス過程の Matérn 5/2 カーネルに候補間距離の中央値を用い、観測値の標準化後のノイズ分散を0.02に固定しました。同じ入力は中央値で統合し、候補の再選択を禁止しました。各回の上位5%の境界は {{fmt(experiment.cutoff)}} {{experiment.unit}} です。<br>入力　{{experiment.features.join('、')}}</details>
 </div>
 <footer><button @click="download" :disabled="tab===2&&!map.xy.length">{{tab===0?'全14件の結果':'表示データ'}}をCSVで保存</button><button @click="reset(tab)">初期表示に戻す</button>
  <nav v-if="web"><a :href="'/'+origin">元のデータベースを見る →</a><a :href="'/ml?data='+(tab===2&&idx===1?'mn':origin)">同じデータで解析する →</a><a href="/benchmark">検証結果 →</a></nav>
 </footer>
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
.pilot .switches{display:grid;grid-template-columns:repeat(4,1fr);margin:30px 0;border-bottom:2px solid var(--line)}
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
