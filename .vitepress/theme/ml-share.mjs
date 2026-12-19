let incoming
export function stage(key,header,rows,note){
 incoming={key,header,rows,note,filtered:true}
}
export function consume(){
 const table=incoming
 incoming=null
 return table
}
