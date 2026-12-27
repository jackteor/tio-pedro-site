import {Chess} from './chess.mjs'
import {piece} from './pieces.mjs'
import {best} from './bot.mjs'
const $=s=>document.querySelector(s),board=$('#board'),dlg=$('dialog'),mode=$('#mode'),level=$('#level')
const strings={
title:'Ajedrez <em>de mármol</em>|Marble <em>chess</em>|Мраморные <em>шахматы</em>',
back:'Volver al sitio|Back to site|На сайт',undo:'Deshacer|Undo|Отменить',flip:'Girar|Flip|Повернуть',moves:'Jugadas|Moves|Ходы',mode:'Rival|Opponent|Соперник',level:'Nivel|Difficulty|Уровень',finish:'ACABADO DEL MÁRMOL|MARBLE FINISH|ОТДЕЛКА МРАМОРА',gloss:'Brillante|Polished|Глянец',matte:'Mate|Honed|Матовый',new:'Nueva partida|New game|Новая партия',quote:'Calcular el precio de mi suelo|Get a floor estimate|Рассчитать стоимость работ',
cpu:'Tío Pedro|Tío Pedro|Тио Педро',local:'Dos en un tablero|Two on one board|На одной доске',online:'Amigo en línea|Friend online|Друг онлайн',easy:'Fácil|Easy|Лёгкий',mid:'Medio|Medium|Средний',hard:'Difícil|Hard|Сложный',
w:'Blancas|White|Белые',b:'Negras|Black|Чёрные',you:'Tú|You|Вы',friend:'Amigo|Friend|Друг',
think:'Pedro está pensando…|Pedro is thinking…|Педро думает…',your:'Tu turno|Your move|Ваш ход',white:'Juegan blancas|White to move|Ход белых',black:'Juegan negras|Black to move|Ход чёрных',check:'Jaque|Check|Шах',mate:'Jaque mate|Checkmate|Мат',draw:'Tablas|Draw|Ничья',win:'Ganan las blancas|White wins|Победили белые',loss:'Ganan las negras|Black wins|Победили чёрные',promote:'Elige una pieza|Choose a piece|Выберите фигуру',
empty:'Haz tu primera jugada en el tablero.|Make your first move on the board.|Сделайте первый ход на доске.',reset:'¿Empezar de nuevo?|Start over?|Начать заново?',erase:'Terminará la partida actual.|This ends the current game.|Текущая партия завершится.',ok:'Continuar|Continue|Продолжить',cancel:'Cancelar|Cancel|Отмена',
p:'Peón|Pawn|Пешка',n:'Caballo|Knight|Конь',bsh:'Alfil|Bishop|Слон',q:'Dama|Queen|Ферзь',k:'Rey|King|Король',r:'Torre|Rook|Ладья',
invite:'Invitar a un amigo|Invite a friend|Пригласить друга',copy:'Copiar enlace|Copy link|Скопировать ссылку',copied:'Enlace copiado|Link copied|Ссылка скопирована',wait:'Esperando al rival…|Waiting for opponent…|Ждём соперника…',err:'No se pudo conectar. Inténtalo de nuevo.|Connection failed. Please retry.|Нет соединения. Попробуйте ещё раз.',share:'Tu amigo jugará con negras. Envía este enlace privado.|Your friend plays Black. Send this private link.|Друг играет чёрными. Отправьте ему эту личную ссылку.'}
const languages=['es','en','ru']
function get(k){try{return localStorage.getItem(k)}catch{}}
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
let lang=Math.max(0,languages.indexOf(get('marble-lang')||get('tp-language')||navigator.language.slice(0,2)))
const t=k=>strings[k].split('|')[lang],name=p=>t(p==='b'?'bsh':p)
const net=document.body.hasAttribute('data-netlify')
let g=new Chess(),selected='',flipped=false,game='cpu',skill=1,worker,timer,room=null,busy=false,epoch=0
let history=[],details=[],prev=null
try{let state=JSON.parse(get('marble-state'));if(state&&['cpu','local'].includes(state.game)){for(let m of state.list)g.move(m);game=state.game;skill=state.skill;flipped=!!state.flipped}}catch{g.reset()}
function record(){
 details=g.history({verbose:true});history=details.map(m=>m.san);prev=details.at(-1)
 if(game!=='online')save('marble-state',JSON.stringify({list:history,game,skill,flipped}))
}
const against=()=>game==='cpu'&&g.turn()==='b',locked=()=>g.isGameOver()||against()||busy||game==='online'&&(!room?.joined||g.turn()!==room.side)
const loc=i=>'abcdefgh'[i%8]+(8-(i>>3))
let tiles=[]
for(let i=0;i<64;i++){
 let cell=document.createElement('button'),dark=(i+(i>>3))%2
 cell.className='sq'+(dark?' dark':'')
 cell.style.backgroundImage='url('+(dark?'nero':'carrara')+'.webp)'
 cell.style.backgroundSize='800% 800%';cell.style.backgroundPosition=((i*5)%8)*100/7+'% '+((i*3+(i>>3))%8)*100/7+'%'
 board.append(cell);tiles.push(cell)
}
function render(){
 let moves=selected?g.moves({square:selected,verbose:true}):[],check=g.inCheck(),turn=g.turn(),over=g.isGameOver()
 for(let i=0;i<64;i++){
 let cell=tiles[i],s=loc(flipped?63-i:i),p=g.get(s),dest=moves.find(m=>m.to===s)
 cell.dataset.square=s;cell.setAttribute('aria-label',s+(p?' '+t(p.color)+' '+name(p.type):''))
 cell.classList.toggle('sel',s===selected);cell.classList.toggle('dest',!!dest);cell.classList.toggle('take',!!dest&&(!!p||dest.isEnPassant()))
 cell.classList.toggle('last',s===prev?.from||s===prev?.to);cell.classList.toggle('check',!!(check&&p?.color===turn&&p.type==='k'))
 const html=(i%8===0?'<span>'+s[1]+'</span>':'')+(i>55?'<span class="file">'+s[0]+'</span>':'')+(p?piece(p):'')
 if(cell.last!==html){cell.innerHTML=html;cell.last=html}
 }
 for(let side of ['w','b']){
 const title=game==='local'?t(side):game==='cpu'?(side==='w'?t('you'):t('cpu')):t(room?.side===side?'you':'friend')
 const caps=details.filter(m=>m.color===side&&m.captured).map(m=>'♟♞♝♜♛'['pnbrq'.indexOf(m.captured)]).join('')
 $((side==='w')!==flipped?'#bottom':'#top').innerHTML='<i class="'+side+'"></i>'+title+'<small>'+caps+'</small><em>'+(game==='local'?(side===turn&&!over?t('your'):''):t(side))+'</em>'
 }
 $('#turn').textContent=over?(g.isCheckmate()?t('mate')+' · '+t(turn==='w'?'loss':'win'):t('draw')):(check?t('check')+' · ':'')+t(against()?'think':game==='online'&&(!room?.joined||turn!==room.side)?'wait':game==='local'?turn==='w'?'white':'black':'your')
 $('#undo').disabled=!history.length||game==='online'
 $('#difficulty').hidden=game!=='cpu';$('#invite').hidden=game!=='online'||room?.side!=='w'||room.joined
 mode.value=game;level.value=skill
}
function translate(){
 document.documentElement.lang=languages[lang];$('h1').innerHTML=t('title');document.title=$('h1').textContent+' · Tío Pedro'
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t))
 document.querySelectorAll('.langs button').forEach((n,i)=>{n.classList.toggle('on',i===lang);n.onclick=()=>{lang=i;save('marble-lang',languages[i]);translate()}})
 mode.replaceChildren(...(net?['cpu','local','online']:['cpu','local']).map(k=>new Option(t(k),k)))
 level.replaceChildren(...['easy','mid','hard'].map((k,i)=>new Option(t(k),i)))
 $('.back').setAttribute('aria-label',t('back'));$('#invite').textContent=t('invite');render()
}
function modal(title,content){
 $('h2').textContent=t(title);$('#content').innerHTML=content;dlg.showModal()
}
$('#close').onclick=()=>dlg.close()
$('#history').onclick=()=>modal('moves',history.length?'<table>'+history.map((m,i)=>i%2?'':'<tr><td>'+(i/2+1)+'.</td><td>'+m+'</td><td>'+(history[i+1]||'…')+'</td></tr>').join('')+'</table>':t('empty'))
function finish(id){
 const matt=id==='matte';document.body.classList.toggle('matt',matt)
 for(let b of ['matte','gloss']){$('#'+b).classList.toggle('on',b===id);$('#'+b).setAttribute('aria-pressed',String(b===id))}
 save('marble-finish',id)
}
for(let id of ['gloss','matte'])$('#'+id).onclick=()=>finish(id)
function stop(){clearTimeout(timer);worker?.terminate();worker=null}
function computer(){
 stop();if(!against()||g.isGameOver())return
 timer=setTimeout(()=>{
 let args=[g.fen(),skill]
 const fallback=()=>play(best(args[0],Math.min(1,skill)))
 try{worker=new Worker(new URL('./bot.mjs',import.meta.url),{type:'module'});worker.onmessage=e=>play(e.data);worker.onerror=fallback;worker.postMessage(args)}catch{fallback()}
 },370)
}
function play(m){
 const move=g.move(m);selected='';record();render()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const at=s=>board.querySelector('[data-square="'+s+'"]'),a=at(move.from),b=at(move.to)
 b.querySelector('svg')?.animate([{transform:'translate('+(a.offsetLeft-b.offsetLeft)+'px,'+(a.offsetTop-b.offsetTop)+'px)'},{transform:'none'}],{duration:180,easing:'ease-out'})
 }
 computer()
}
function choose(s){
 if(locked())return
 let p=g.get(s),opts=selected?g.moves({square:selected,verbose:true}).filter(m=>m.to===s):[]
 if(opts.length){
 const commit=m=>game==='online'?sync('move',m.san):play(m.san)
 if(opts.length===1)return commit(opts[0])
 modal('promote',opts.map(m=>'<button aria-label="'+name(m.promotion)+'">'+piece({type:m.promotion,color:g.turn()})+'</button>').join(''))
 $('#content').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{dlg.close();commit(opts[i])});return
 }
 selected=selected!==s&&p?.color===g.turn()?s:'';render()
}
let down=null
board.onpointerdown=e=>{down=e.target.closest('.sq')?.dataset.square}
board.onpointerup=e=>{
 const end=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sq')?.dataset.square
 if(down&&end&&down!==end&&g.get(down)?.color===g.turn()&&!locked()){selected=down;choose(end);down=null;return}
 if(down&&down===end)choose(end);down=null
}
board.onpointercancel=()=>down=null
board.onclick=e=>{if(e.detail===0&&e.target.closest('.sq'))choose(e.target.closest('.sq').dataset.square)}
$('#flip').onclick=()=>{flipped=!flipped;record();render()}
$('#undo').onclick=()=>{stop();g.undo();if(against())g.undo();selected='';record();render()}
level.onchange=()=>{skill=+level.value;record();computer()}
function reset(next){
 const start=()=>{
 stop();epoch++;room=null;busy=false;selected='';flipped=false;game=next;g.reset()
 window.history.replaceState(null,'',location.pathname+location.search)
 record();render()
 if(next==='online')sync('create')
 }
 mode.value=game
 if(!g.isGameOver()&&(history.length||room)){modal('reset',t('erase')+'<button class="main">'+t('ok')+' →</button>');$('#content button').onclick=()=>{dlg.close();start()}}
 else start()
}
$('#restart').onclick=()=>reset(game);mode.onchange=()=>reset(mode.value)
let invitation=document.createElement('button');invitation.id='invite';invitation.className='main';invitation.hidden=true;mode.parentElement.after(invitation)
invitation.onclick=()=>{
 const link=location.origin+location.pathname+'#join='+room.id+'.'+room.invite
 modal('invite',t('share')+'<input style="width:100%;margin-top:14px;padding:8px" readonly><button class="main">'+t('copy')+'</button>')
 const input=$('#content input');input.value=link;input.onclick=()=>input.select()
 $('#content button').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(link);b.textContent=t('copied')}catch{input.select()}}
}
async function sync(action,move){
 if(busy)return
 busy=true;let serial=epoch
 try{
 const res=await fetch('/api/chess',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id:room?.id,token:room?.token,move,ply:history.length}),signal:AbortSignal.timeout(10000)})
 if(!res.ok){if(res.status===409&&action==='move')room.retry=true;throw Error()}
 const data=await res.json();if(serial!==epoch)return
 room={...room,...data,retry:false};flipped=action==='join'?true:flipped
 if(action==='join'||action==='create'){
 save('seat-'+room.id,JSON.stringify(room));window.history.replaceState(null,'','#room='+room.id)
 }
 if(history.length!==data.moves.length||action!=='poll'){g.reset();data.moves.forEach(m=>g.move(m));selected='';record()}
 busy=false;render();if(action==='create')invitation.click()
 }catch{
 if(serial!==epoch)return
 if(action==='move'&&room)room.retry=true; if(action==='create'||action==='join'){room=null;game='local';render()}
 $('#turn').textContent=t('err')
 }finally{if(serial===epoch)busy=false}
}
record();finish(get('marble-finish')||'gloss');translate()
const match=net&&location.hash.match(/^#(join|room)=([0-9a-f-]{36})(?:\.([0-9a-f-]{36}))?$/)
if(match&&(match[3]||get('seat-'+match[2]))){
 const saved=get('seat-'+match[2]);room=saved?JSON.parse(saved):{id:match[2],token:match[3],side:'b'}
 game='online';g.reset();record();flipped=room.side==='b';render();sync(saved?'resume':'join')
}else computer()
if(net)setInterval(()=>{if(room&&!busy&&room.side&&!g.isGameOver()&&(room.retry||!room.joined||room.side!==g.turn())&&!document.hidden)sync('poll')},3500)
