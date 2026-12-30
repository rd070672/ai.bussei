<script setup>
import References from './References.vue'
import StudyTrail from './StudyTrail.vue'
import ToolNote from './ToolNote.vue'
import {examples,parentPage} from './directory.mjs'
import ResetButton from './ResetButton.vue'
import {shallowRef,ref,onMounted} from 'vue'
import {useData} from 'vitepress'
import {sources} from './research.mjs'
const {page}=useData()
const {name}=defineProps({name:String})
const data=shallowRef(null),failed=ref(false)
const source=sources[name]
const version=ref(0)
const periods=shallowRef([]),period=ref(0)
const hasFile=ref(false)
function restore(){
 hasFile.value=false
 version.value++
}
function checkFile(event){
 if(event.target.type==='file')hasFile.value=!!event.target.files?.length
}
async function load(){
 const selected=period.value
 failed.value=false
 if(name==='magnetostriction'||name==='properties'||name==='local'||name==='ml'){data.value=[];return}
 try{
  if(name==='papers'&&!periods.value.length){
   const list=await fetch('/data/paper-periods.json')
   if(list.ok)periods.value=await list.json()
  }
  const path=periods.value[selected]?.path||((name==='trends'?'papers':name==='xanes'?'xanes-all':name)+'.json')
  const response=await fetch('/data/'+path)
  if(!response.ok)throw Error('fetch')
  const rows=await response.json()
  if(!rows.length)throw Error('empty')
  if(period.value===selected)data.value=rows
 }catch{if(period.value===selected)failed.value=true}
}
function switchPeriod(i){period.value=i;data.value=null;restore();load()}
onMounted(load)
</script>
<template>
 <main class="bussei-frame explorer lab" :class="'lab-'+name">
  <StudyTrail :name="name"/>
  <header class="heading"><div><h1>{{page.title}}</h1><p>{{page.description}}</p></div>
   <ResetButton v-if="data&&['phase','ml','local','properties','magnetostriction','core','transport','glass','glassmd','composites','xanes'].includes(name)" @reset="restore"
     :confirm-reset="hasFile ? '読み込んだCSVを画面から外します。元のファイルは変更されません。初期状態に戻しますか？' : ''" />
  </header>
  <ToolNote/>
  <References v-if="source && name!=='supercon' && name!=='xanes'" :entries="[name]" details/>
  <nav v-if="periods.length>1" class="controls" aria-label="論文マップの収録期間">
   <button v-for="(p,i) in periods" :key="p.path" :aria-pressed="period===i" :class="period===i?'export':'secondary'" @click="switchPeriod(i)">{{p.from}} ～ {{p.to}}</button>
  </nav>
  <p v-if="failed" class="empty" role="alert">データを取得できませんでした。<button class="link" @click="load">再試行</button></p>
  <div v-else-if="data" :key="version" @change="checkFile"><slot :data="data"/></div>
  <p v-else class="empty" role="status">データを読み込んでいます…</p>
  <footer class="references">
   <nav>
    <a :href="'/#'+parentPage(name)[0]">← {{parentPage(name)[1]}}に戻る</a>
    <template v-if="name==='ml'">
     <a href="/pilot">機械学習の解析例を見る →</a>
     <a href="/benchmark">データ別の精度を確認する →</a>
    </template>
    <template v-else-if="name==='xanes'">
     <a href="/local?data=xanes">Fe K端の前処理 →</a>
     <a href="/local?data=mn">Mn K端の前処理 →</a>
     <a href="/local">手元のCSVを使う →</a>
    </template>
    <template v-else-if="name!=='magnetostriction'&&name!=='local'&&name!=='properties'">
     <a :href="'/local?data='+name">前処理で行・列を選ぶ →</a>
     <a :href="'/ml?data='+name">収録データの標準設定で解析 →</a>
     <a v-for="[key,title] in examples.filter(e=>e[3]===name)" :key="key" :href="'/pilot?view='+key">{{title}}の例 →</a>
     <a href="/local">手元のCSVを使う →</a>
    </template>
   </nav>
  </footer>
 </main>
</template>
