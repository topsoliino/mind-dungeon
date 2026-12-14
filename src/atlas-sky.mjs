// Fixed landscape edges on the path, independent of scrolling and pack size.
const biomes={
 behaviorists:{
  color:'#3284bd',
  edge:'<path d="M0 10H24V95L65 136V244L18 291V419H0M0 45H11V114L48 151V228L0 276" fill="none" stroke="currentColor" stroke-width="5"/><path d="M0 160H29V218H0M0 302H44V356H0"/><circle cx="65" cy="170" r="11"/><circle cx="65" cy="170" r="5" fill="white"/><path d="M39 373h22l-13 21h14l-33 38 7-25H24z"/>',
  drift:'<path fill="white" d="M83 3L60 42h17l-7 32 41-47H91l12-24z"/><path d="M39 14v18m-9-9h18m76 24v12m-6-6h12" stroke="white" stroke-width="4"/>'},
 galen:{
  color:'#cd7540',
  edge:'<path d="M0 55L75 98V114H0M0 119H66V132H0M5 137H22V300H5M38 137H55V300H38M0 305H66V318H0M0 323H84V336H0"/><path d="M0 406Q37 324 93 357Q53 410 0 406M0 390Q0 317 43 323Q42 364 0 390"/>',
  drift:'<g fill="#e69a46"><path d="M36 58Q31 13 76 12Q71 52 36 58M95 50Q130 16 153 38Q132 70 95 50"/></g><circle cx="89" cy="25" r="4" fill="white"/>'},
 lewin:{
  color:'#399461',
  edge:'<path d="M0 20L40 114 64 87 111 210Q43 200 0 252ZM0 270Q58 200 135 229Q90 270 0 309ZM0 329Q103 277 112 308Q27 333 0 437Z"/><g stroke="currentColor" stroke-width="3" fill="none"><path d="M0 223Q70 129 138 185M0 208Q70 114 138 170M0 193Q70 99 138 155"/></g>',
  drift:'<path d="M6 48Q37 16 89 29T157 16M38 66Q58 45 100 48T168 31M139 12L158 15 152 33" stroke="white" stroke-width="5" stroke-linecap="round" fill="none"/>'},
 herzberg:{
  color:'#d5842c',
  edge:'<path d="M0 74H31V117H61V160H91V203H121V241H0M0 273H103V307H74V341H45V375H16V409H0"/><path fill="white" d="M0 84H23V127H53V170H83V213H113V224H0Z"/><path d="M76 22L83 38 102 40 88 53 91 70 76 62 60 70 63 53 49 40 68 38Z"/>',
  drift:'<path fill="white" d="M57 6l7 22 22 7-22 8-7 22-7-22-22-8 22-7zM120 32l5 13 13 5-13 5-5 13-5-13-13-5 13-5z"/>'},
 hippocampus:{
  color:'#147b95',
  edge:'<path d="M0 136Q32 95 15 38Q66 90 19 173Q4 224 49 261Q15 168 94 134Q61 195 78 222Q111 294 0 391Z"/><path d="M0 416Q75 317 139 350Q48 361 0 459Z"/><path d="M0 74Q57 28 142 47Q78 48 0 111Z" fill="white"/>',
  drift:'<g stroke="white" stroke-width="3" fill="#ffffff38"><circle cx="65" cy="46" r="23"/><circle cx="101" cy="17" r="11"/><circle cx="127" cy="52" r="7"/></g><path stroke="white" stroke-width="5" stroke-linecap="round" d="M53 41q1-7 8-8"/>'},
 roediger:{
  color:'#9460be',
  edge:'<path d="M0 18Q134 95 24 233Q-18 278 72 415Q-55 311 1 199Q68 83 0 18"/><path d="M17 53Q51 2 103 36Q82 87 17 53M63 140Q94 77 125 96Q130 147 63 140M29 227Q85 175 114 227Q64 258 29 227M33 323Q48 275 89 282Q80 326 33 323M60 385Q108 339 132 378Q88 410 60 385"/>',
  drift:'<path fill="#fff" d="M53 53Q9 30 47 20Q62-11 71 27Q112 31 76 52Q63 80 53 53M119 69Q110 36 144 41Q143 68 119 69"/><circle cx="59" cy="37" r="8" fill="#f3bf65"/>'},
 piaget:{
  color:'#c56654',
  edge:'<path d="M0 8L55 39 0 70ZM0 85L56 52V118L0 151ZM0 210L43 185 86 210 43 235ZM0 220L38 244V298L0 276ZM48 244L86 220V275L48 298ZM0 320L61 348 0 389Z"/><circle cx="74" cy="148" r="22"/><path d="M74 414L95 364 127 402Z"/>',
  drift:'<path d="M36 55L51 17 75 54Z" fill="#fff"/><path d="M117 14L145 24 135 52 107 42Z" stroke="white" stroke-width="5" fill="none"/><circle cx="91" cy="62" r="8" fill="#fff"/>'}
}
function landscape(id){
 const b=biomes[id]??biomes.behaviorists
 return `<g color="${b.color}" fill="currentColor" opacity=".34">${Array.from({length:4},(_,i)=>
  `<g transform="translate(0 ${i*434})">${b.edge}</g><g transform="translate(390 ${i*434}) scale(-1 1)">${b.edge}</g>`).join('')}</g>`
}
// Fixed silhouettes with irregular lobes and wind-swept tails. No per-frame geometry.
const contours = [
 'M2 62Q3 51 24 50C20 37 36 24 51 31C61 -3 109 1 114 36C134 27 151 42 150 51Q174 51 178 63Q151 66 138 65C112 76 81 67 72 67Q53 73 35 65Q15 66 2 62Z',
 'M2 57Q15 50 38 51C36 39 49 32 60 36Q66 20 85 25C99 -2 142 10 140 41C153 35 164 42 163 51Q177 52 179 60C148 65 127 61 113 66Q85 72 67 63Q24 65 2 57Z',
 'M1 63Q12 56 24 57C19 46 31 33 46 37C43 5 96 -9 109 26Q125 19 132 38Q147 34 150 50Q175 49 179 61Q161 64 132 64C105 73 91 64 80 67Q56 74 40 65Q12 66 1 63Z',
 'M1 60Q6 48 22 49Q30 34 42 39C47 13 79 9 91 32C103 25 120 33 121 44Q136 40 142 51Q172 52 179 58C153 64 132 59 107 64Q74 73 55 63Q14 65 1 60Z'
];
function cloud(index, flip){
 const contour=contours[index];
 return '<g transform="'+(flip?'translate(180 0) scale(-1 1)':'translate(0 0)')+'">'+
  '<path d="'+contour+'" fill="currentColor" opacity=".17" transform="translate(0 4)"/>'+
  '<path d="'+contour+'" fill="white"/>'+
  '<path d="M22 59Q45 57 59 60T98 59Q125 54 148 58Q124 59 103 63T59 63Z" fill="currentColor" opacity=".10"/></g>';
}
export function skyPlan(id,height){
 let seed=73;
 for(const ch of id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pick=n=>Math.floor(random()*n);
 // Independent of the number of cards. The distant tile also covers very long paths.
 const far=Array.from({length:14},(_,i)=>{
  const x=i%2?238+pick(103):pick(100)-46;
  return '<g transform="translate('+x+' '+(i*124+pick(42))+') scale('+(42+pick(45))/100+')" opacity="'+(26+pick(24))/100+'">'+cloud(pick(4),random()<.5)+'</g>';
 }).join('');
 const b=biomes[id]??biomes.behaviorists;
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 1736" preserveAspectRatio="none" color="#4782a4">'+landscape(id)+(id==='behaviorists'?far:'')+'</svg>';
 const near=[];
 const count=Math.min(32,Math.ceil(height/205));
 for(let i=0;i<count;i++){
  near.push({top:Math.round((i+.12+.45*random())*height/count),side:i%2?'right':'left',
   width:36+pick(27),inset:pick(18)-18,opacity:(52+pick(31))/100,seconds:18+pick(18),
   phase:-pick(35),drift:12+pick(24),shape:id==='behaviorists'&&i%3?cloud(pick(4),random()<.5):
    '<g transform="rotate('+(pick(35)-17)+' 90 40)">'+b.drift+'</g>'});
 }
 return {tile:'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")',near};
}
export function addSky(el,depth,id,height){
 const {tile,near}=skyPlan(id,height);
 const bank=el('div',null,'cloud-bank');
 bank.style.backgroundImage=tile;
 for(const c of near){
  const n=el('span',null,'cloud-drift');
  Object.assign(n.style,{top:c.top+'px',[c.side]:c.inset+'%',width:c.width+'%',opacity:c.opacity,
   animationDuration:c.seconds+'s',animationDelay:c.phase+'s'});
  n.style.setProperty('--wind',(c.side==='left'?1:-1)*c.drift+'px');
  n.innerHTML='<svg viewBox="0 0 180 80">'+c.shape+'</svg>';
  bank.append(n);
 }
 depth.append(bank);
}
