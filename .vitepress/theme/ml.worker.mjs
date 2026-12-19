import {analyze} from './ml-math.mjs'
self.onmessage=({data})=>{
 try{self.postMessage({result:analyze(data,progress=>self.postMessage({progress}))})}
 catch(error){self.postMessage({error:error.message})}
}
