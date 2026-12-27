import {getStore} from '@netlify/blobs'
export const config={schedule:'15 4 * * *'}
export default async()=>{
 const db=getStore({name:'marble-chess',consistency:'strong'})
 for(const {key} of (await db.list()).blobs){
  const room=await db.get(key,{type:'json'})
  if(room&&room.created<Date.now()-86400000)await db.delete(key)
 }
}
