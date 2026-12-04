import {createSourceSprite,updateSourceSprite} from './source-art.mjs?v=055';
import {FOREST_ART,createForestSprite,updateForestSprite} from './forest-motion.mjs?v=060';
export {FOREST_ART};
export {SOURCE_ART,NATURAL_SOURCE_ART} from './source-art.mjs?v=055';
const clamp=t=>Math.max(0,Math.min(1,t));
export function drawSourceArt({el,g,art,time,ports,showPorts,reduced,showStrands=true,showParticles=true}){
 const source=ports.find(p=>p.x>0)||ports[0],natural=['wood','stone','humus'].includes(art.effect),work=art.workDuration??(natural?1100:700),phase=clamp(time/work),activity=time>0&&time<work,flow=time>=work&&time<work+600;
 const out=source.x>=0?190:-190,d='M'+source.x+' '+source.y+' L'+(source.x>=0?88:-88)+' '+source.y+' L'+(source.x>=0?88:-88)+' 0 L'+out+' 0';
 if(showStrands)for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}));
 const woodland=art.previewOnly&&art.effect==='wood';
 const sprite=woodland?createForestSprite(el,{width:104,bottom:35}):createSourceSprite(el,art,{width:104,bottom:35});g.append(sprite.g);
 if(woodland)updateForestSprite(sprite,activity?phase:null,{reduced,showParticles});else{updateSourceSprite(sprite,activity?phase:null,reduced);if(!showParticles)sprite.fx.replaceChildren();}
 if(showPorts)for(const p of ports)g.append(el('circle',{cx:p.x,cy:p.y,r:5,class:'port connected'}));
 if(flow&&showStrands){
  const path=el('path',{d,fill:'none',stroke:'none'});g.append(path);const len=path.getTotalLength(),head=len*clamp((time-work)/600),tail=Math.max(0,head-36),pts=Array.from({length:18},(_,i)=>path.getPointAtLength(tail+(head-tail)*i/17)),line=pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d:line,class:cls}));
 }
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},art.name));
 return activity?'Activation · '+({well:'Wasser sprudelt',wheat:'Halme wiegen sich',flax:'Blüten wiegen sich',clay:'Erde bewegt sich',wood:woodland?'Kronen rauschen, Blätter fallen':'Blätter fallen',stone:'Gesteinssplitter und Staub',humus:'Trockenes Laub und Erde'}[art.effect]):flow?'Output · Wasserimpuls':'Idle';
}
