<script setup>
import {ref} from 'vue'
import {hasSourceArchive} from './ml-share.mjs'
const props=defineProps({output:{type:Function,required:true},dataset:String,disabled:Boolean})
const failed=ref(false),busy=ref(false)
async function download(){
 busy.value=true
 failed.value=false
 try{
  const {saveArchive}=await import('./source-archive.mjs')
  props.output(saveArchive)
 }catch{failed.value=true}
 finally{busy.value=false}
}
</script>
<template>
 <span v-if="dataset==null||hasSourceArchive(dataset)" class="source-zip">
  <button type="button" class="link" :disabled="busy||disabled" @click="download">CSV＋出典・利用条件（ZIP）</button>
  <small v-if="failed" role="alert">ZIPファイルを作成できませんでした。</small>
 </span>
</template>
<style scoped>
.source-zip{display:inline-flex;flex-wrap:wrap;align-items:center;max-width:100%;margin-inline:.35em}
.source-zip button{border:1px solid currentColor;border-radius:7px;color:var(--accent-ink,var(--vp-c-brand-1));padding:7px 12px;white-space:normal;text-wrap:balance;font-size:.9rem;line-height:1.5;min-height:42px}
</style>
