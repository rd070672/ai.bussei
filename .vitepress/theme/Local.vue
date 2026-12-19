<script setup>
import MlLink from './MlLink.vue'
import {ref,computed,shallowRef} from 'vue'
import {save,fmt} from './research.mjs'
import {parseCsv} from './local-csv.mjs'
defineProps({data:Array})
const table=shallowRef([]),cols=ref([]),term=ref(''),column=ref(-1),error=ref('')
const headers=computed(()=>table.value[0]||[])
const indices=computed(()=>headers.value.map((_,i)=>i))
const chosen=computed(()=>indices.value.filter(i=>cols.value.includes(i)))
const subset=r=>chosen.value.map(i=>r[i])
const matches=computed(()=>{
 const q=term.value.toLowerCase()
 return table.value.slice(1).filter(r=>!q||(column.value===-1?r:[r[column.value]]).some(v=>v.toLowerCase().includes(q)))
})
let task=0
async function open(event){
 const current=++task
 const file=event.target.files[0]
 error.value='';table.value=[];term.value='';column.value=-1
 if(!file)return
 try{
  if(file.size>10*1024*1024)throw Error('10 MB までのCSVを選択してください。')
  const bytes=await file.arrayBuffer()
  if(current!==task)return
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  table.value=parseCsv(text);cols.value=indices.value.slice()
 }catch(e){error.value=e instanceof TypeError?'UTF-8で保存されたCSVを選択してください。':e.message}
}
</script>
<template>
 <div class="controls"><label>CSVファイル（UTF-8・10 MB まで）<input type="file" accept=".csv,text/csv" @change="open"></label>
 <label>検索対象<select v-model="column"><option :value="-1">全列</option><option v-for="i in indices" :value="i" :key="i">{{i+1}}　{{headers[i]}}</option></select></label>
 <label>行の絞り込み<input type="search" v-model="term" placeholder="含まれる文字列"></label>
 <button class="export push" @click="save('local',subset(headers),matches.map(subset))" :disabled="!matches.length||!chosen.length">選択した行と列を保存</button>
 <MlLink :output="send=>send('local',subset(headers),matches.map(subset))" :disabled="!matches.length||!chosen.length"/></div>
 <p v-if="error" role="alert">{{error}}</p>
 <section v-if="table.length">
  <div class="row">
   <span>ファイルを開いたまま、全行・全列を選び直せます。</span>
   <button class="link" type="button" @click="term='';column=-1;cols=indices.slice()">検索と列選択だけを戻す</button>
  </div>
  <div class="row"><h3>出力する列</h3><div><button class="link" @click="cols=indices.slice()">全選択</button>　<button class="link" @click="cols=[]">選択解除</button></div></div>
  <div class="checks"><label v-for="i in indices" :key="i"><input type="checkbox" v-model="cols" :value="i">{{i+1}}　{{headers[i]}}</label></div>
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
