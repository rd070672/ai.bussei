// 定期実行はリポジトリを書き換えない。次の通常ビルドでは新しい配信版を優先する。
import {readFileSync,writeFileSync} from 'node:fs'
const path='data/papers.json'
const bundled=JSON.parse(readFileSync(path,'utf8'))
const response=await fetch('https://ai.bussei.jp/data/papers.json',{signal:AbortSignal.timeout(30000),redirect:'error'})
if(response.status===404)console.log('Initial deployment with checked-in records')
else {
 if(!response.ok)throw Error('Failed to check the latest release: '+response.status)
 const deployed=await response.json()
 if(!Array.isArray(deployed)||!deployed[0]?.date)throw Error('Missing record date')
 if(deployed[0].until>bundled[0].until){
  if(!process.env.GITHUB_ACTIONS)throw Error('This command only updates the build workspace in Actions')
  writeFileSync(path,JSON.stringify(deployed)+'\n')
  console.log('Using published map',deployed[0].date)
 }
}
