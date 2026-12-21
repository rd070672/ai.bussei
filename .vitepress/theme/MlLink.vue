<script setup>
import {useRouter} from 'vitepress'
import {stage} from './ml-share.mjs'
import {preset} from './ml-data.mjs'
const props=defineProps({output:Function,name:String,rows:Array})
const router=useRouter()
async function transfer(){
 if(props.output)props.output(stage)
 else{
  const {key,header,rows,note,sourceRefs}=await preset(props.name,()=>props.rows)
  stage(key,header,rows,note,props.name,sourceRefs)
 }
 router.go(location.pathname.startsWith('/en/')?'/en/ml':'/ml')
}
</script>
<template><button type="button" class="ml-pass" @click="transfer">選択データで機械学習 →</button></template>
<style scoped>
button.ml-pass {
 display:inline-flex;
 justify-content:center;
 align-items:center;
 min-height:44px;
 max-width:100%;
 padding:10px 18px;
 border-radius:9px;
 background:var(--accent);
 color:#fff;
 font-size:15px;
 font-weight:600;
 line-height:1.5;
 text-wrap:balance;
}
button.ml-pass:enabled:hover{background:color-mix(in srgb,var(--accent) 85%,#101923)}
button.ml-pass:focus-visible{outline:2px solid var(--vp-c-brand-1);outline-offset:3px}
button.ml-pass:disabled{cursor:default;opacity:.55}
@media(max-width:639px){button.ml-pass{width:100%}}
</style>
