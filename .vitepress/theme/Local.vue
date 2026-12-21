<script setup>
import SourceZip from './SourceZip.vue'
import References from './References.vue'
import {sources} from './research.mjs'
import MlLink from './MlLink.vue'
import {ref,computed,shallowRef,onMounted} from 'vue'
import {save,fmt} from './research.mjs'
import {useRouter} from 'vitepress'
import {stage} from './ml-share.mjs'
import {preset,catalog,numberValue} from './ml-data.mjs'
import {bounds,arithmetic} from './preprocess.mjs'
import {parseCsv} from './local-csv.mjs'
defineProps({data:Array})
const table=shallowRef([]),cols=ref([]),term=ref(''),column=ref(-1),error=ref('')
const headers=computed(()=>table.value[0]||[])
const indices=computed(()=>headers.value.map((_,i)=>i))
const chosen=computed(()=>indices.value.filter(i=>cols.value.includes(i)))
const subset=r=>chosen.value.map(i=>r[i])
const filtered=computed(()=>{
 const q=term.value.toLowerCase()
 return table.value.slice(1).filter(r=>!q||(column.value===-1?r:[r[column.value]]).some(v=>String(v??'').toLowerCase().includes(q)))
})
const source=ref(''),pending=ref(false),note=ref(''),file=ref()
const numeric=computed(()=>{
 const rows=table.value.slice(1)
 return indices.value.filter(i=>rows.some(r=>Number.isFinite(numberValue(r[i]))))
})
const check=ref(-1),drop=ref(false),trim=ref(false)
const limits=computed(()=>bounds(filtered.value,check.value))
const outlier=r=>{
 const v=numberValue(r[check.value])
 return limits.value&&Number.isFinite(v)&&(v<limits.value[0]||v>limits.value[1])
}
const missing=r=>chosen.value.some(i=>/^(?:NA|NaN|null|N\/A|—)?$/i.test(String(r[i]??'').trim()))
const matches=computed(()=>filtered.value.filter(r=>!(drop.value&&missing(r))&&!(trim.value&&outlier(r))))
const left=ref(0),right=ref(0),op=ref('÷'),label=ref('')
function add(){
 const h=label.value.trim()||[headers.value[left.value],op.value,headers.value[right.value]].join(' ')
 if(headers.value.includes(h)||headers.value.length>=300){error.value='列名の重複と列数の上限（300列）を確認してください。';return}
 table.value=table.value.map((r,i)=>[...r,i?arithmetic(r[left.value],op.value,r[right.value]):h])
 cols.value.push(headers.value.length-1);label.value='';error.value=''
}
const router=useRouter()
const formula=ref(-1)
const canDescribe=computed(()=>chosen.value.includes(formula.value)&&matches.value.length>0&&matches.value.length<=10000)
function describe(){
 if(!canDescribe.value)return
 const ids=chosen.value.filter(i=>i===formula.value||numeric.value.includes(i))
 stage(source.value||'local',ids.map(i=>i===formula.value?'formula':'input_'+headers.value[i]),matches.value.map(r=>ids.map(i=>r[i])),note.value,undefined,selectedRefs.value)
 router.go(location.pathname.startsWith('/en/')?'/en/descriptors':'/descriptors')
}
const references=shallowRef(null)
const selectedRefs=computed(()=>references.value?[...new Set(matches.value.flatMap(r=>references.value[r[0]]))]:undefined)
let task=0
function clear(){
 references.value=null
 table.value=[];term.value='';column.value=check.value=-1;drop.value=trim.value=false
 pending.value=false;note.value=error.value=label.value=''
}
function init(rows){
 table.value=rows;cols.value=indices.value.slice()
 formula.value=headers.value.findIndex(h=>/^(formula|組成式|組成)$/i.test(h.trim()))
 left.value=numeric.value[0];right.value=numeric.value[1]??left.value
}
async function load(){
 const id=++task
 clear();file.value.value=''
 if(!source.value)return
 pending.value=true
 try{
  const t=await preset(source.value,async key=>{
   const res=await fetch('/data/'+key+'.json')
   if(!res.ok)throw Error()
   return res.json()
  })
  if(id!==task)return
  note.value=t.note
  references.value=t.sourceRefs
  init([t.header,...t.rows])
 }catch{if(id===task)error.value='データを読み込めませんでした。'}
 finally{if(id===task)pending.value=false}
}
onMounted(()=>{
 const id=new URLSearchParams(location.search).get('data')
 if(Object.hasOwn(catalog,id)){source.value=id;load()}
})
async function open(event){
 const current=++task
 const file=event.target.files[0]
 clear();source.value=''
 if(!file)return
 try{
  if(file.size>10*1024*1024)throw Error('10 MB までのCSVを選択してください。')
  const bytes=await file.arrayBuffer()
  if(current!==task)return
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  init(parseCsv(text))
 }catch(e){error.value=e instanceof TypeError?'UTF-8で保存されたCSVを選択してください。':e.message}
}
function exportTable(send=save){
 send(source.value==='mn'?'xanes':source.value||'local',subset(headers.value),matches.value.map(subset),'Filtered and processed by Bussei.jp',selectedRefs.value)
}
</script>
<template>
 <div class="controls">
 <label>収録データ<select v-model="source" @change="load"><option value="">選択してください</option><option v-for="(v,k) in catalog" :key="k" :value="k">{{v}}</option></select></label>
 <label>または CSVファイル（UTF-8・10 MB まで）<input type="file" ref="file" accept=".csv,text/csv" @change="open"></label>
 </div>
 <p v-if="pending" role="status">読み込んでいます…</p>
 <References v-if="sources[source]" :entries="[source]" details/>
 <p v-if="note" class="lab-note">{{note}}</p>
 <p v-if="error" role="alert">{{error}}</p>
 <section v-if="table.length">
 <div class="controls">
 <label>検索対象<select v-model="column"><option :value="-1">全列</option><option v-for="i in indices" :value="i" :key="i">{{i+1}}　{{headers[i]}}</option></select></label>
 <label>行の絞り込み<input type="search" v-model="term" placeholder="含まれる文字列"></label>
 </div>
 <details>
 <summary>欠損値・外れ値を確認</summary>
 <div class="controls">
  <label><span><input type="checkbox" v-model="drop"> <span>選択列に欠損がある行を除く</span>（{{filtered.filter(missing).length}} 行）</span></label>
  <label>外れ値を調べる列<select v-model="check" @change="trim=false"><option :value="-1">選択してください</option><option v-for="i in numeric" :key="i" :value="i">{{headers[i]}}</option></select></label>
  <label v-if="limits"><span><input type="checkbox" v-model="trim"> <span>外れ値を除く</span>（{{filtered.filter(outlier).length}} 行）</span></label>
 </div>
 <p class="lab-note">欠損は空欄・NA・N/A・NaN・null・—。外れ値は検索結果の数値4件以上から四分位範囲の1.5倍を使って判定します。<span v-if="limits">判定範囲 {{limits.map(v=>+v.toPrecision(5)).join(' 〜 ')}}。</span> 測定条件による差もあるため、自動では除きません。</p>
 </details>
 <details class="descriptor-step">
 <summary>組成式から記述子を生成（matminer）</summary>
 <p class="lab-note">組成式と選択中の数値列を引き継ぎます。次の画面で、matminer の Magpie 元素データを使って基本の7列または統合版の151列から記述子を選べます。</p>
 <div class="descriptor-controls">
  <label>組成式の列
   <select v-model="formula">
    <option :value="-1">選択してください</option>
    <option v-for="i in indices" :key="i" :value="i" :disabled="!cols.includes(i)">{{headers[i]}}</option>
   </select>
  </label>
  <button type="button" class="export" :disabled="!canDescribe" @click="describe">記述子の生成へ →</button>
 </div>
 <p class="small" role="status" v-if="matches.length>10000">記述子の生成は1万行以内です。</p>
 <p class="small" role="status" v-else-if="formula>=0&&!cols.includes(formula)">「出力する列を選ぶ」で組成式の列を選択してください。</p>
 </details>
 <details v-if="numeric.length">
 <summary>列の計算で任意の特徴量を自作する</summary>
 <div class="controls">
  <label>左の列<select v-model="left"><option v-for="i in numeric" :key="i" :value="i">{{headers[i]}}</option></select></label>
  <label>演算<select v-model="op"><option v-for="v in ['＋','−','×','÷']" :key="v" :value="v==='＋'?'+':v">{{v}}</option></select></label>
  <label>右の列<select v-model="right"><option v-for="i in numeric" :key="i" :value="i">{{headers[i]}}</option></select></label>
  <label>列名<input v-model="label" placeholder="省略時は式を使用"></label>
  <button class="link" @click="add">列を追加</button>
 </div>
 <p class="lab-note">欠損やゼロ除算は空欄になります。目的変数を使って作った列は予測に使わないでください。</p>
 </details>
 <details>
 <summary><span>出力する列を選ぶ</span> <span class="column-count">({{chosen.length}} / {{headers.length}})</span></summary>
  <div class="row"><h3>出力する列</h3><div><button class="link" @click="cols=indices.slice()">全選択</button>　<button class="link" @click="cols=[]">選択解除</button></div></div>
  <div class="checks"><label v-for="i in indices" :key="i"><input type="checkbox" v-model="cols" :value="i">{{i+1}}　{{headers[i]}}</label></div>
 </details>
 <div class="controls">
  <button class="link" @click="exportTable()" :disabled="!matches.length||!chosen.length">CSVを保存</button><SourceZip :output="exportTable" :dataset="source" :disabled="!matches.length||!chosen.length"/>
  <MlLink :output="send=>send(source==='mn'?'xanes':source||'local',subset(headers),matches.map(subset),note,undefined,selectedRefs)" :disabled="!matches.length||!chosen.length"/>
 </div>
  <p class="readout" role="status">{{fmt(matches.length)}} 行 × {{chosen.length}} 列
   <template v-if="!chosen.length">　保存する列を選んでください。</template>
   <template v-else-if="!matches.length">　検索語を短くするか、検索対象を「全列」に変更してください。</template>
   <template v-else-if="matches.length>20">　先頭20行を表示しています。保存対象は該当する全行です。</template>
  </p>
  <div class="scrolltable"><table><thead><tr><th v-for="i in chosen" :key="i">{{headers[i]}}</th></tr></thead>
  <tbody><tr v-for="(r,j) in matches.slice(0,20)" :key="j"><td v-for="i in chosen" :key="i">{{r[i]}}</td></tr></tbody></table></div>
 </section>
 <p class="lab-note">先頭行を見出しとするカンマ区切りのファイルを読み込みます。上限は10万行、300列です。表計算ソフトで数式として実行される可能性がある文字列には、先頭にアポストロフィを付けて保存します。</p>
 <p class="lab-note">外部データベースは提供元の利用条件とご自身の権限を確認し、処理が認められたファイルだけをお使いください。ここでの加工によって再配布の権利は追加されません。</p>
</template>

<style scoped>
details{border-top:1px solid var(--line);padding:12px 0}
summary{cursor:pointer;font-weight:600;text-wrap:pretty;overflow-wrap:anywhere}
.column-count{white-space:nowrap}
.descriptor-controls{display:flex;align-items:flex-end;gap:12px 20px;flex-wrap:wrap;margin-bottom:8px}
.descriptor-controls label{width:min(100%,320px)}
.descriptor-controls select{width:100%}
@media(max-width:639px){.descriptor-controls :is(label,button){width:100%}}
.controls>*{max-width:100%}
</style>
