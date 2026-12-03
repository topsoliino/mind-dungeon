import {createSourceSprite,updateSourceSprite} from './source-art.mjs';
export {SOURCE_ART} from './source-art.mjs';
const clamp=t=>Math.max(0,Math.min(1,t));
export function drawSourceArt({el,g,art,time,ports,showPorts,reduced}){
 const source=ports.find(p=>p.x>0)||ports[0],phase=clamp(time/700),activity=time>0&&time<700,flow=time>=700&&time<1300;
 const out=source.x>=0?190:-190,d='M'+source.x+' '+source.y+' L'+(source.x>=0?88:-88)+' '+source.y+' L'+(source.x>=0?88:-88)+' 0 L'+out+' 0';
 for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}));
 const sprite=createSourceSprite(el,art,{width:104,bottom:35});g.append(sprite.g);updateSourceSprite(sprite,activity?phase:null,reduced);
 if(showPorts)for(const p of ports)g.append(el('circle',{cx:p.x,cy:p.y,r:5,class:'port connected'}));
 if(flow){
  const path=el('path',{d,fill:'none',stroke:'none'});g.append(path);const len=path.getTotalLength(),head=len*clamp((time-700)/600),tail=Math.max(0,head-36),pts=Array.from({length:18},(_,i)=>path.getPointAtLength(tail+(head-tail)*i/17)),line=pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d:line,class:cls}));
 }
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},art.name));
 return activity?'Activation · '+({well:'Wasser sprudelt',wheat:'Halme wiegen sich',flax:'Blüten wiegen sich',clay:'Erde bewegt sich'}[art.effect]):flow?'Output · Wasserimpuls':'Idle';
}
