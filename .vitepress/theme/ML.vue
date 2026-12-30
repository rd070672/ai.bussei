<script setup>
import {runMeter,measure} from './interaction-events.mjs'
const meter=runMeter()
import {fieldNames} from './mp-tables.mjs'
import {regressors,supervised} from './regression.mjs'
import References from './References.vue'
import {computed,ref,shallowRef,onBeforeUnmount,onMounted,watch} from 'vue'
import {catalog,preset,describe,prepare} from './ml-data.mjs'
import {correlations} from './preprocess.mjs'
import {parseCsv} from './local-csv.mjs'
import {consume} from './ml-share.mjs'
import {variants,withComparison} from './ml-variants.mjs'
import XafsPlot from './XafsPlot.vue'
import MLResult from './MLResult.vue'
import {labels} from './properties.mjs'
import {fmt,sources} from './research.mjs'
const methods={rf:'ランダムフォレスト ＋ SHAP',pca:'PCA',tsne:'t-SNE',umap:'UMAP',isomap:'Isomap',...regressors}
const hints={
 elastic:'似た説明変数が多いときに、正則化で係数を縮めて寄与の向きを調べます。α が大きいほど強く縮み、L1 比率が高いほど変数が絞られます。',
 pls:'物性と共変動する成分を抽出します。相関の強い特徴量を含む表や分光データで、成分数と評価精度の関係を調べます。',
 gam:'各変数と予測値の関係を折れ線で近似し、足し合わせます。分位点の数を変えて、飽和やしきい値の候補を探せます。',
 isomap:'近い試料同士を結び、経路に沿った距離を二次元で近似します。グラフが分かれるときは近傍数を増やします。',
 rf:'組成や測定条件から物性を予測し、どの変数が予測に寄与したかをSHAPで調べます。',
 pca:'多数の変数を2つの主成分にまとめます。試料の分布と、各軸に効く変数を確認できます。',
 tsne:'元のデータでよく似た試料が近くに集まるように配置します。局所的なまとまりに注目してください。',
 umap:'試料どうしの近さを二次元で表します。近傍数を変えて、まとまり方の変化を確認できます。'
}
const caps={elastic:250000,pls:250000,gam:250000,isomap:350,rf:5000,pca:250000,tsne:1000,umap:5000}
const curve=ref(false),depth=ref(8),alpha=ref(.03),ratio=ref(.5),knots=ref(6),components=ref(3)
const firstQuery=new URLSearchParams(globalThis.location?.search)
const names={...fieldNames,property_value:"選択した物性",...labels,K_reference_eV:'K端基準 (eV)',Hc_measured_A_m:'保磁力（A/m）',J_T:'磁気分極（T）',loss_kW_m3:'鉄損（kW/m³）',mu_real:'透磁率の実部',K_VRH_GPa:'体積弾性率（GPa）',AM:'完全非晶質の有無',icosahedra:'正二十面体型の原子数',resistivity_uOhm_cm:'抵抗率（μΩ cm）',edge_eV:'微分最大のエネルギー（eV）'}
const table=shallowRef(null),meta=shallowRef(null),answer=shallowRef(null)
const source=ref('steel'),method=ref('rf'),target=ref(-1),features=ref([]),group=ref(-1),seed=ref(42),neighbors=ref(15),minDist=ref(.15)
const selected=ref(false),file=ref(null),busy=ref(false),progress=ref(0),loading=ref(''),error=ref(''),filename=ref('')
const columns=computed(()=>table.value?.header||[])
const title=i=>{const h=columns.value[i];return (names[h]?names[h]+' ・ ':'')+h}
const eligible=computed(()=>meta.value?.numeric.filter(c=>!c.skip&&target.value!==c.i)||[])
const active=computed(()=>features.value.filter(i=>i!==target.value).sort((a,b)=>a-b))
const ranking=computed(()=>!table.value||tooLarge.value||target.value<0?[]:correlations(table.value.rows,target.value,active.value))
const tooLarge=computed(()=>table.value?.rows.length*active.value.length>5000000)
const valid=computed(()=>table.value&&active.value.length&&!tooLarge.value?prepare(table.value,active.value,target.value,predictive.value?group.value:-2):null)
const rowCount=computed(()=>valid.value?.X.length||0)
const maximum=computed(()=>caps[method.value])
const predictive=computed(()=>supervised(method.value))
let worker,ctrl,ticket=0
function stop(){meter.end();
 worker?.terminate();worker=null;busy.value=false;progress.value=0
}
function invalidate(){stop();answer.value=null;error.value=''}
watch([method,target,features,seed,group,neighbors,minDist,curve,depth,alpha,ratio,knots,components],invalidate,{flush:'sync'})
watch(target,i=>{features.value=features.value.filter(f=>f!==i);if(group.value===i)group.value=-1},{flush:'sync'})
onBeforeUnmount(()=>{ticket++;stop();ctrl?.abort()})
function defaults(){
 const d=meta.value
 target.value=d.target;features.value=d.features.slice();group.value=d.group
}
function compareSettings(useExtra){
 defaults()
 if(useExtra){
  const alt=table.value.comparison
  features.value=alt.features.slice()
  group.value=alt.group
 }
 execute()
}
function init(t,run=true){
 const base=describe(t)
 table.value=withComparison(t,base)
 meta.value=table.value===t?base:{...base,numeric:describe(table.value).numeric}
 defaults()
 if(t.key==='property'){
   features.value=base.numeric.filter(c=>c.i>=12).map(c=>c.i)
   if(base.target!==3){error.value='目的物性が一定です。材料系や絞り込み条件を変更してください。';target.value=-1;return}
   if(!features.value.length){error.value='変化のある特徴量を選んでください。';return}
   meta.value={...base,features:features.value}
  }
  if(!meta.value.numeric.length){error.value='変化のある数値列が見つかりません。見出しと単位を確認してください。';return}
 if(run){
  method.value=t.key==='property'?(t.rows.length>=20?'pls':'pca'):['steel','composites','magnetostriction','descriptor'].includes(t.key)&&t.rows.length>=20?'rf':'pca'
  const requested=firstQuery.get('method')
  if(firstQuery.get('data')===source.value&&Object.hasOwn(methods,requested))method.value=requested
  firstQuery.delete('method')
  if(!predictive.value&&active.value.length===1&&target.value>=0&&!meta.value.numeric.find(c=>c.i===target.value)?.skip){
   const previous=target.value;target.value=-1;features.value=[...features.value,previous]
  }
  if(active.value.length)execute()
 }
}
function filterScans(ids){
 const t=table.value,all=t.original||t.rows,keep=method.value
 init({...t,original:all,rows:ids.map(i=>all[i])},false)
 if(!meta.value.numeric.some(c=>c.h==='K_reference_eV'))target.value=-1
 features.value=meta.value.numeric.filter(c=>c.h.startsWith('mu_')).map(c=>c.i)
 method.value=keep==='rf'?'pca':keep
 execute()
}
async function choose(){
 const id=++ticket
 ctrl?.abort();ctrl=new AbortController()
 invalidate();table.value=null;meta.value=null;loading.value='';filename.value=''
 if(file.value)file.value.value=''
 if(source.value==='selected'){init(incoming);return}
 try{
  loading.value='データを読み込んでいます'
  let count=0
  const t=await preset(source.value,async k=>{
   if(id!==ticket)throw Error()
   const res=await fetch('/data/'+k+'.json',{signal:ctrl.signal})
   if(!res.ok)throw Error()
   if(++count>1)loading.value='データを読み込んでいます ・ '+(count-1)+' ファイル'
   return res.json()
  })
  if(id===ticket)init(t)
 }catch(e){if(id===ticket)error.value='データを開けません。回線を確認して再度選択してください。'}
 finally{if(id===ticket)loading.value=''}
}
async function read(e){
 const f=e.target.files[0]
 if(!f)return
 const id=++ticket
 ctrl?.abort();invalidate();table.value=null;meta.value=null;source.value='local';filename.value=f.name
 loading.value='CSVを読み込んでいます'
 try{
  if(f.size>25*1024*1024)throw Error('25 MB 以内のCSVを選択してください。')
  const text=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
  if(id!==ticket)return
  const [h,...rows]=parseCsv(text)
  const header=h.map((v,i)=>v.trim()||'列'+(i+1))
  if(new Set(header).size!==h.length)throw Error('同じ見出しが複数あります。列ごとに別の名前を付けてください。')
  method.value=rows.length<20?'pca':'rf'
  init({header,rows,key:'local'},false);measure('file_upload')
 }catch(e){if(id===ticket)error.value=e instanceof TypeError?'UTF-8のCSVを選択してください。':e.message}
 finally{if(id===ticket){loading.value='';file.value.value=''}}
}
function execute(manual=false){
 invalidate()
 if(!active.value.length||(!predictive.value&&active.value.length<2)){error.value=predictive.value?'説明変数を1列以上選んでください。':'低次元化には説明変数を2列以上選んでください。';return}
 if(predictive.value&&target.value<0){error.value='予測する物性を選んでください。';return}
 if(!Number.isInteger(seed.value)||seed.value<0||seed.value>4294967295){error.value='シード値は0〜4294967295の整数です。';return}
 if(tooLarge.value){error.value='計算量を抑えるため、入力を500万セル以内に絞ってください。';return}
 if(!valid.value?.ids.length){error.value='有効な行がありません。欠測の多い列を外してください。';return}
 const ds=valid.value
 if(predictive.value&&active.value.some((_,j)=>ds.X.every((r,i)=>r[j]===ds.y[i]))){error.value='目的変数と同じ値の説明変数があります。該当列を外してください。';return}
 busy.value=true
 const config={curve:predictive.value&&curve.value,method:method.value,seed:method.value==='pca'?42:seed.value,neighbors:neighbors.value,minDist:minDist.value,maxDepth:depth.value,alpha:alpha.value,ratio:ratio.value,knots:knots.value,components:components.value}
 try{
  const engine=new Worker(new URL('./ml.worker.mjs',import.meta.url),{type:'module'})
  worker=engine
  engine.onmessage=({data})=>{
   if(engine!==worker)return
   if('progress' in data){progress.value=Math.round(data.progress*100);return}
   meter.end(data.error?'error':'complete');stop()
   if(data.error){error.value=data.error;return}
   const used=data.result.keep?.map(i=>active.value[i])??active.value
   const omitted=data.result.omitted?.map(i=>columns.value[active.value[i]])??[]
   answer.value={...data.result,config,target:target.value,features:used,omitted,group:group.value,index:data.result.ids.map(i=>ds.ids[i]),total:rowCount.value}
  }
  engine.onerror=()=>{if(engine===worker){meter.end('error');stop();error.value='計算を完了できませんでした。行数または列数を減らしてください。'}}
  if(manual===true)meter.start();engine.postMessage({...config,X:ds.X,y:ds.y,groups:ds.groups})
 }catch(e){stop();error.value=e.message}
}
const props=defineProps({input:Object})
const incoming=props.input||consume()
const selectedName=incoming?.presetName==='descriptors'?'組成記述子':incoming?.key==='local'?'手元のCSV':incoming?.displayName||catalog[incoming?.presetName]||'選択データ'
onMounted(()=>{
 if(incoming){source.value='selected';selected.value=true}
 else if(Object.hasOwn(catalog,firstQuery.get('data')))source.value=firstQuery.get('data')
 choose()
})
</script>
<template>
 <div class="ml-panel">
  <h2 class="step"><span>1</span>データを選ぶ</h2>
  <div class="controls ml-source">
   <label>データセット<select v-model="source" @change="choose">
    <option v-if="selected" value="selected">{{selectedName}} ・ 選択した {{fmt(incoming.rows.length)}} 行</option>
    <option v-if="source==='local'" value="local">手元のCSV</option>
    <option v-for="(v,k) in catalog" :value="k" :key="k">{{v}}</option>
   </select></label>
   <input hidden ref="file" type="file" accept=".csv,text/csv" @change="read">
   <button class="secondary" @click="file.click()">CSVを開く</button>
   <span class="small">{{filename||'UTF-8・25 MBまで'}}　端末内で処理</span>
   <a class="link" href="/properties">10物性から選ぶ →</a>
   <a class="link" href="/local">前処理から始める →</a>
  </div>
  <p v-if="loading" role="status">{{loading}}…</p>
  <template v-if="table&&meta">
   <p v-if="source==='selected'" class="handoff">{{selectedName}}から {{fmt(table.rows.length)}} 行を引き継ぎました。<span v-if="incoming.key!=='local'">データセットを選び直すと、標準の解析対象に切り替わります。</span></p>
   <References v-if="sources[table.key] || table.key==='mn'" :entries="[table.key==='mn'?'xanes':table.key]" details/>
   <a class="link" v-if="table.key==='magnetostriction'" href="/magnetostriction#sources">磁歪データの原文献・単位と収録条件 →</a>
   <XafsPlot v-if="table.spectra" :table="table" @filter="filterScans"/>
   <p class="lab-note" v-if="table.note">{{table.note}}</p>
  <details v-if="target>=0&&!tooLarge" class="ml-correlation">
   <summary>説明変数と {{columns[target]}} の相関を確認</summary>
   <p class="lab-note">各組で欠損を除いた全行のPearson相関を絶対値順に表示します。探索用の集計です。予測精度の評価前に全行の相関で特徴量を絞ると、評価が過大になる場合があります。</p>
   <div class="scrolltable" style="max-height:280px"><table><thead><tr><th>特徴量</th><th>相関係数 r</th><th>有効件数</th></tr></thead>
   <tbody><tr v-for="p in ranking" :key="p.i"><td>{{columns[p.i]}}</td><td>{{p.r.toFixed(3)}}</td><td>{{p.n}}</td></tr></tbody></table></div>
   <p v-if="!ranking.length">変動のある数値の組が3件以上必要です。</p>
  </details>
  <h2 class="step"><span>2</span>解析方法を選ぶ<a v-if="answer" class="link jump" href="#analysis-results">結果へ ↓</a></h2>
  <div v-for="[kind,prediction] in [['物性を予測する・要因を調べる（回帰）',true],['似た試料を探す・分布を見る（次元削減）',false]]" :key="kind" class="method-group">
   <h3 class="method-kind">{{kind}}</h3>
   <div class="ml-tabs" role="group" :aria-label="kind">
    <button v-for="k in Object.keys(methods).filter(k=>supervised(k)===prediction)" :key="k" :aria-pressed="method===k" @click="method=k;if(predictive&&target<0)defaults();execute()">{{methods[k]}}</button>
   </div>
   </div>
   <p class="method-hint">{{hints[method]}}</p>
   <div class="controls ml-config">
    <label>{{predictive?'目的変数 ・ 予測したい物性':'色分け ・ 座標計算から除外'}}
     <select v-model="target"><option v-if="!predictive" :value="-1">色分けなし</option>
      <option v-for="c in meta.numeric" :key="c.i" :value="c.i">{{title(c.i)}}</option>
     </select>
    </label>
    <label v-if="predictive">学習・評価の分け方<select v-model="group">
     <option :value="-1">同じ説明変数をまとめる</option><option :value="-2">行ごとに分割</option>
     <option v-for="(h,i) in columns" :disabled="i===target" :key="i" :value="i">{{({formula:'組成式',paper_doi:'原論文',file:'測定ファイル',system:'合金系'})[h]||h}} ごと</option>
    </select></label>
    <label v-if="method==='pls'">潜在成分数（上限）<select v-model="components"><option v-for="k in [1,2,3,5,8,10,15,20]" :key="k" :value="k">{{k}}</option></select></label>
    <label v-if="method==='gam'||method==='elastic'">正則化 α<select v-model="alpha"><option v-for="x in [.001,.003,.01,.03,.1,.3,1]" :key="x" :value="x">{{x}}</option></select></label>
    <label v-if="method==='elastic'">L1 比率<select v-model="ratio"><option v-for="x in [0,.1,.5,.9,1]" :key="x" :value="x">{{x}}</option></select></label>
    <label v-if="method==='gam'">分位点の数<select v-model="knots"><option v-for="k in [3,4,6,8,10,12]" :key="k" :value="k">{{k}}</option></select></label>
    <label v-if="method==='rf'">木の最大深さ<select v-model="depth"><option :value="5">5</option><option :value="8">8</option></select></label>
    <label v-if="method==='umap'||method==='isomap'||method==='tsne'">{{method!=='tsne'?'近傍数':'Perplexity'}}<select v-model="neighbors"><option v-for="k in [3,5,10,15,30,50]" :key="k" :value="k">{{k}}</option></select></label>
    <label v-if="method==='umap'">min_dist<select v-model="minDist"><option v-for="x in [0,.05,.15,.3,.5,.8]" :key="x" :value="x">{{x}}</option></select></label>
    <label v-if="method!=='pca'">シード値<input type="number" min="0" max="4294967295" v-model.number="seed"></label>
    <label v-if="predictive"><input type="checkbox" v-model="curve"> 学習曲線も計算</label>
    <button class="export push" @click="busy?stop():execute(true)">{{busy?'中断する':'解析を実行'}}</button>
   </div>
   <p class="lab-note" v-if="table.rows.length<20">この表は20行未満です。回帰の学習・評価には行数が不足するため、PCA・t-SNE・UMAPで比較してください。</p>
   <div class="ml-compare" v-if="predictive&&table.comparison">
    条件を変えて再計算
    <button type="button" class="link" @click="compareSettings(false)">標準条件</button>
    <button type="button" class="link" @click="compareSettings(true)">{{variants[table.key]}}</button>
   </div>
   <details class="ml-options">
    <summary>説明変数を選ぶ　{{active.length}} 列　<span>{{active.slice(0,4).map(i=>columns[i]).join('、')}}{{active.length>4?' ほか':''}}</span></summary>
    <p class="lab-note">括弧内は数値のある行数です。物性から算出した列や測定後に分かる量を予測に使うと精度を過大評価することがあります。</p>
    <div class="row"><button class="link" @click="defaults">推奨設定に戻す</button><button class="link" @click="features=eligible.map(c=>c.i)">数値列を選択</button><button class="link" @click="features=[]">すべて外す</button></div>
    <div class="checks"><label v-for="c in eligible" :key="c.i"><input type="checkbox" v-model="features" :value="c.i">{{title(c.i)}}（{{fmt(c.count)}}）</label></div>
    <p class="lab-note">一定値・文字列・識別子や既存の予測列などは候補から除きます。設定を変更したら「解析を実行」を押してください。</p>
   </details>
   <div class="ml-count" v-if="tooLarge">説明変数の列数を減らして500万セル以内にしてください。</div>
   <div class="ml-count" v-else>全 {{fmt(table.rows.length)}} 行　有効 {{fmt(rowCount)}} 行　除外 {{fmt(table.rows.length-rowCount)}} 行
    <strong v-if="rowCount>maximum">　無作為抽出 {{fmt(maximum)}} 行</strong>
    <span v-if="busy" role="status">　計算中 {{progress||''}}{{progress?'%':'…'}}</span>
   </div>
   <p class="lab-note" v-if="answer?.omitted.length">抽出後に一定値となった {{answer.omitted.length}} 列を座標計算から除きました（{{answer.omitted.join('、')}}）。元データはCSVに残ります。</p>
   <h2 class="step" id="analysis-results"><span>3</span>結果を確認する</h2>
   <p v-if="busy" role="status">計算しています。完了するとグラフとCSV保存ボタンが表示されます。</p>
   <p v-else-if="!answer&&!error" class="lab-note">設定を確認し、「解析を実行」を押してください。</p>
   <MLResult v-if="answer" :result="answer" :table="table"/>
  </template>
  <p v-if="error" role="alert" class="readout">{{error}}</p>
  <p class="lab-note" v-if="table">手法の参考文献　
   <template v-if="method==='rf'"><a href="https://doi.org/10.1023/A:1010933404324">L. Breiman, Random Forests (2001)</a> ・ <a href="https://arxiv.org/abs/1705.07874">S. Lundberg &amp; S.-I. Lee, SHAP (2017)</a></template>
   <a v-else-if="method==='elastic'" href="https://doi.org/10.1111/j.1467-9868.2005.00503.x">H. Zou &amp; T. Hastie, Regularization and variable selection via the elastic net (2005)</a>
   <a v-else-if="method==='pls'" href="https://doi.org/10.1016/S0169-7439(01)00155-1">S. Wold et al., PLS-regression (2001)</a>
   <a v-else-if="method==='gam'" href="https://doi.org/10.1214/ss/1177013604">T. Hastie &amp; R. Tibshirani, Generalized Additive Models (1986)</a>
   <a v-else-if="method==='pca'" href="https://doi.org/10.1098/rsta.2015.0202">I. Jolliffe &amp; J. Cadima, Principal component analysis (2016)</a>
   <a v-else-if="method==='umap'" href="https://arxiv.org/abs/1802.03426">L. McInnes et al., UMAP (2018)</a>
   <a v-else-if="method==='tsne'" href="https://www.jmlr.org/papers/v9/vandermaaten08a.html">L. van der Maaten &amp; G. Hinton, Visualizing Data using t-SNE (2008)</a>
   <a v-else-if="method==='isomap'" href="https://doi.org/10.1126/science.290.5500.2319">J. Tenenbaum et al., Isomap (2000)</a>
  </p>
  <p class="lab-note"><a href="/about#ml">計算方法・収録範囲と制約</a></p>
 </div>
</template>
<style scoped>
.ml-panel{overflow-wrap:anywhere}
.ml-panel .step{display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:6px 12px;align-items:center;margin:32px 0 20px;font-size:clamp(19px,2vw,23px);line-height:1.45;scroll-margin-top:90px}
.ml-panel .step ~ .step{margin-top:clamp(32px,4vw,52px);padding-top:clamp(22px,2.6vw,34px);border-top:1px solid var(--line)}
.step .jump{font-size:14px;font-weight:500;white-space:nowrap}
.step span{display:grid;place-items:center;border-radius:50%;width:32px;height:32px;background:color-mix(in srgb,var(--accent-ink) 11%,var(--vp-c-bg));color:var(--accent-ink);font-size:16px}
.ml-correlation summary{cursor:pointer;font-weight:600;line-height:1.6;padding:6px 0}
.method-hint,.handoff{font-size:14px;line-height:1.8;margin-top:16px;color:var(--muted)}
.ml-panel .ml-source{border:none;padding:0 0 10px;align-items:end}
.method-group + .method-group{margin-top:24px}
.ml-panel .method-kind{font-size:16px;margin:0 0 6px;line-height:1.6;font-weight:650}
.ml-panel .ml-tabs button{font-size:15px}
.ml-compare{display:flex;gap:6px 16px;align-items:center;flex-wrap:wrap;font-size:14px;margin-bottom:14px;color:var(--muted)}
.ml-panel .controls{margin-block:0}
.ml-panel .ml-source .secondary{border:1px solid var(--vp-c-divider);border-radius:8px;padding:9px 16px;min-height:42px}
.ml-source .small{align-self:center;font-size:13px;color:var(--muted)}
.ml-tabs{display:flex;flex-wrap:wrap;gap:6px 24px;border-bottom:1px solid var(--line)}
.ml-tabs button{padding:12px 2px;border-bottom:3px solid transparent;font-weight:600;color:var(--muted)}
.ml-tabs button[aria-pressed=true]{border-color:var(--vp-c-brand-1);color:var(--accent-ink)}
.ml-panel .ml-config{border:none;padding:24px 0;row-gap:18px}
.ml-panel .controls select{max-width:min(340px,100%)}
.ml-panel .controls input[type=number]{width:106px}
.ml-options{border-block:1px solid var(--line);padding:11px 0;font-size:14px}
.ml-options summary{cursor:pointer;font-weight:600}
.ml-options summary span,.ml-count{font-size:13px;color:var(--muted);font-weight:400}
.ml-options .checks{max-height:300px;overflow:auto}
.ml-count{padding-top:14px;font-variant-numeric:tabular-nums}
@media(max-width:639px){
 .ml-panel .ml-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}
 .ml-panel .ml-tabs button{font-size:14px;line-height:1.5}
 .ml-panel .ml-source{gap:12px}
 .ml-panel .ml-source .secondary{padding:6px 10px}
 .ml-panel .ml-source .small{font-size:12px}
 .ml-source a{font-size:14px}
 .ml-panel .ml-config .push,.ml-panel .controls label,.ml-panel .controls select{width:100%;max-width:100%}
 .ml-options summary span{display:none}
}
@media(max-width:350px){
 .ml-panel .step:lang(en){grid-template-columns:32px minmax(0,1fr)}
 .step .jump:lang(en){grid-column:2;justify-self:start}
}
</style>
