import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {build} from 'vite'
import vue from '@vitejs/plugin-vue'
import {writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
const bundle=await build({configFile:false,plugins:[vue()],define:{__BUSSEI_POOLS__:gunzipSync(readFileSync("data/lab/optimization.json.gz")).toString(),'process.env.NODE_ENV':'"production"'},build:{write:false,lib:{entry:'scripts/pilot/start.mjs',formats:['iife'],name:'Bussei'}}})
const {output}=Array.isArray(bundle)?bundle[0]:bundle
const js=output.find(f=>f.type==='chunk').code
const css=output.find(f=>f.fileName.endsWith('.css')).source
const html='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>材料データの機械学習実験 ｜ Bussei Data & AI</title><style>body{margin:0;background:#fafaf9;color:#202831;font-family:system-ui,sans-serif}*{box-sizing:border-box}'+css+'</style><main id="app"></main><script>'+js.replaceAll('</script','<\\/script')+'</script></html>'
const dest=process.argv[2]||'dist/Bussei-AI-lab.html'
mkdirSync(dirname(dest),{recursive:true})
writeFileSync(dest,html)
