let incoming
export function stage(key,header,rows,note,presetName=key){
 incoming={key,header,rows,note,presetName,filtered:true}
}
export function consume(){
 const table=incoming
 incoming=null
 return table
}
