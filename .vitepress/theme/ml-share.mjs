export const hasSourceArchive=key=>['magnetostriction','xafs','xanes','xanesMdr','xanesLisa','xanesCd','mn'].includes(key)
let incoming
export function stage(key,header,rows,note,presetName=key,sourceRefs,sourceKey){
 incoming={key,header,rows,note,presetName,sourceRefs,sourceKey,filtered:true}
}
export function consume(){
 const table=incoming
 incoming=null
 return table
}
