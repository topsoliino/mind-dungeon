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
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 1736" preserveAspectRatio="none" color="#4782a4">'+far+'</svg>';
 const near=[];
 const count=Math.min(32,Math.ceil(height/205));
 for(let i=0;i<count;i++){
  near.push({top:Math.round((i+.12+.45*random())*height/count),side:i%2?'right':'left',
   width:36+pick(27),inset:pick(24)-25,opacity:(52+pick(31))/100,seconds:18+pick(18),
   phase:-pick(35),drift:12+pick(24),shape:cloud(pick(4),random()<.5)});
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
