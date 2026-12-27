import {Chess} from './chess.mjs'
const value={k:0,q:910,r:500,b:325,n:320,p:100}
function evaluation(g){
 let v=0
 for(const p of g.board().flat())if(p){
 const x=p.square.charCodeAt(0)-97,y=+p.square[1]-1,center=7-Math.abs(x-3.5)-Math.abs(y-3.5)
 const bonus=p.type==='p'?(p.color==='w'?y:7-y)*7+center*4:'bn'.includes(p.type)?8*center:p.type==='k'?-center*5:2*center
 v+=(p.color===g.turn()?1:-1)*(value[p.type]+bonus)
 }
 return v
}
export function best(fen,level){
 const g=new Chess(fen),deadline=Date.now()+1400
 let chosen,limit=0
 if(g.moveNumber()===1&&g.turn()==='b'&&level>0){const replies=['e5','c5','d5','Nf6'];return replies[Math.floor(Math.random()*replies.length)]}
 function search(depth,alpha,beta,root){
 if(++limit%64===0&&Date.now()>deadline)throw Error('time')
 const all=g._moves()
 if(!all.length)return g.inCheck()?-99999-depth:0
 if(depth===0)return evaluation(g)
 const priority=m=>(value[m.captured]||0)+(m.promotion?800:0)
 all.sort((a,b)=>priority(b)-priority(a))
 let score=-Infinity,candidate
 for(const m of all){
 g._makeMove(m)
 let v=-search(depth-1,-beta,-alpha,false)
 g._undoMove()
 if(root)v+=Math.random()*[105,24,7][level]
 if(v>score){score=v;candidate=m}
 alpha=Math.max(alpha,score)
 if(alpha>=beta)break
 }
 if(root)chosen=candidate
 return score
 }
 for(let d=1;d<=level+1;d++){try{search(d,-Infinity,Infinity,true)}catch(e){if(e.message!=='time')throw e;break}}
 const sq=n=>'abcdefgh'[n%16]+(8-(n>>4))
 return {from:sq(chosen.from),to:sq(chosen.to),promotion:chosen.promotion}
}
if(typeof self!=='undefined'&&typeof document==='undefined')self.onmessage=e=>self.postMessage(best(...e.data))
