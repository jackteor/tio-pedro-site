const profiles={
p:'M27 67Q41 55 42 46H58Q59 55 73 67Z',
r:'M21 68L29 59L32 32H68L71 59L79 68Z',
n:'M23 69Q24 57 42 48L52 37L43 39L31 48Q24 53 18 42L30 20L40 16L38 6L51 13L61 8L60 15Q85 24 78 68Z',
b:'M23 69Q41 59 42 42H58Q59 59 77 69Z',
k:'M22 69Q40 60 39 40H61Q60 60 78 69Z',
q:'M23 69Q42 55 39 38H61Q58 55 77 69Z'}
export function piece({type:t,color:c}){
 const dark=c==='b',edge=dark?'#938673':'#574631',tone=dark?'#e7d2ab':'#735731'
 const ring=(x,y,w,h,fill='body')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+h/2+'" fill="url(#'+c+fill+')"/>'
 const dot=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#'+c+'orb)"/>'
 const top={
 p:dot(50,30,15)+ring(33,43,34,6),
 r:'<path d="M22 13H34V23H43V13H57V23H66V13H78V31L69 38H31L22 31Z"/>'+ring(26,35,48,6),
 n:'<path d="M64 24Q72 48 48 61M55 38Q55 31 60 29M24 43L27 40" fill="none" stroke="'+tone+'" stroke-width="2.7"/><path d="M37 28L44 25L40 31Z" fill="'+tone+'"/>',
 b:'<path d="M37 44Q21 34 49 12L57 19L45 33L49 36L61 23Q75 36 63 44Z"/>'+dot(50,11,5)+ring(30,41,40,6),
 k:'<path d="M46 4H54V11H62V17H54V27H46V17H38V11H46Z"/><path d="M33 44L24 30Q28 19 50 26Q72 19 76 30L67 44Z"/>'+ring(29,40,42,6),
 q:'<path d="M30 43L19 15L37 29L35 11L45 26L50 8L55 26L65 11L63 29L81 15L70 43Z"/>'+[[19,15],[35,11],[50,8],[65,11],[81,15]].map(([x,y])=>dot(x,y,4)).join('')+ring(28,38,44,6)
 }[t]
 return '<svg viewBox="0 0 100 100" aria-hidden="true"><g '+(t==='p'?'transform="translate(9 15) scale(.82)"':'')+' stroke="'+edge+'" stroke-linejoin="round" stroke-width="2.1" fill="url(#'+c+'body)"><path d="'+profiles[t]+'"/>'+top+ring(22,65,56,8)+ring(19,72,62,5,'trim')+'<path d="M17 86Q16 80 25 77H75Q84 80 83 86Z"/>'+ring(13,85,74,7)+'</g></svg>'
}
const stops=a=>a.split(' ').map((s,i,l)=>'<stop offset="'+i/(l.length-1)+'" stop-color="#'+s+'"/>').join('')
document.body.insertAdjacentHTML('beforeend','<svg style="position:absolute;width:0;height:0" aria-hidden="true"><defs>'+['w','b'].map(c=>'<linearGradient id="'+c+'body">'+stops(c==='w'?'bfa88a fff7df fffffa eadabd b09979 f8eacc':'131817 59625f 303937 101515 242a27 72726a')+'</linearGradient><radialGradient id="'+c+'orb" cx="30%" cy="28%" r="74%">'+stops(c==='w'?'ffffff fffdf2 ead8b7 a88e70':'90978e 424946 262b29 141716')+'</radialGradient><linearGradient id="'+c+'trim">'+stops('947042 ffe9a6 bc9159 865b32 dbbe83')+'</linearGradient>').join('')+'</defs></svg>')
