import {getStore} from '@netlify/blobs'
import {Chess} from '../chess.mjs'
export const config={path:'/api/chess',method:'POST',rateLimit:{action:'rate_limit',aggregateBy:['ip','domain'],windowSize:60,windowLimit:100}}
const out=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const uuid=()=>crypto.randomUUID()
export async function handle(request,db){
 if(request.method!=='POST'||request.headers.get('origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json'))return out({},403)
 let input=await request.text()
 if(input.length>500)return out({},413)
 let body
 try{body=JSON.parse(input)}catch{return out({},400)}
 const {action,id,token,move,ply}=body||{}
 const now=Date.now()
 if(action==='create'){
 const key=uuid(),data={w:uuid(),invite:uuid(),moves:[],created:now}
 const saved=await db.setJSON(key,data,{onlyIfNew:true})
 if(!saved.modified)return out({},409)
 return out({id:key,side:'w',token:data.w,invite:data.invite,moves:[],joined:false})
 }
 if(typeof id!=='string'||!/^[0-9a-f-]{36}$/.test(id)||typeof token!=='string'||!token)return out({},400)
 const entry=await db.getWithMetadata(id,{type:'json'})
 if(!entry||now-entry.data.created>86400000)return out({},410)
 const r=entry.data
 let changed=false
 if(action==='join'&&token===r.invite&&!r.b){r.b=uuid();delete r.invite;changed=true}
 else if(token!==r.w&&token!==r.b)return out({},403)
 const side=token===r.w?'w':'b'
 if(action==='move'){
 if(!r.b||ply!==r.moves.length||typeof move!=='string'||move.length>10||ply>=600)return out({},409)
 const g=new Chess()
 for(const m of r.moves)g.move(m,{strict:true})
 if(g.turn()!==side||g.isGameOver())return out({},409)
 try{r.moves.push(g.move(move,{strict:true}).san)}catch{return out({},400)}
 changed=true
 }
 if(changed&&!(await db.setJSON(id,r,{onlyIfMatch:entry.etag})).modified)return out({},409)
 return out({id,token:r[side],side,joined:!!r.b,moves:r.moves})
}
export default req=>handle(req,getStore({name:'marble-chess',consistency:'strong'}))
