// Crystal shore – approved illustration, atelier only until explicit gameplay release.
export const CRYSTAL_ART=Object.freeze({
 name:'Kristallvorkommen',file:'kristallvorkommen-balanced.webp',width:270,height:188,
 integratedTile:true,duration:2400,description:'Mobiloptimiertes kristallreiches Seeufer mit großen klaren Kristallfacetten und zusätzlichen kleinen Kristallgruppen, verkrustetem Boot, fließendem Uferübergang und ornamentierter Bodenkachel.'
});
const artURL=new URL('../assets/memento/agrar/sources/'+CRYSTAL_ART.file,import.meta.url).href;
const clamp=t=>Math.max(0,Math.min(1,t));
export function crystalFrame(ms){
 const t=Math.max(0,Math.min(CRYSTAL_ART.duration,ms));
 return {t,state:t===0||t===CRYSTAL_ART.duration?'Idle':t<480?'Input · Wasserzufluss':t<1680?'Aktivierung · Kristalle schimmern':'Output · Wasserimpuls'};
}
function channel(el,g,d){for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}))}
function pulse(el,g,x1,x2,y,t){
 if(t<=0||t>=1)return;const x=x1+(x2-x1)*t,tail=x1+(x2-x1)*Math.max(0,t-.2);
 for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d:'M'+tail+' '+y+' L'+x+' '+y,class:cls}));
}
export function drawCrystalArt({el,g,time=0,ports=[],showPorts=true,showStrands=true,showParticles=true,reduced=false}){
 const {t,state}=crystalFrame(time),w=104,h=w*CRYSTAL_ART.height/CRYSTAL_ART.width,x=-w/2,y=35-h;
 const point=(u,v)=>[x+w*u,y+h*v];
 // Fixed opposite-facing sockets, like the gameplay crystal source; draw underneath art.
 const ends=[-190,190],sockets=ports.length?ports:[{x:-36,y:0},{x:36,y:0}];
 if(showStrands)for(const p of sockets){const end=ends[p.x<0?0:1];channel(el,g,'M'+end+' '+p.y+' H'+(p.x<0?-8:8))}
 if(showStrands&&!reduced){const left=sockets.find(p=>p.x<0),right=sockets.find(p=>p.x>0);if(left&&t<480)pulse(el,g,-190,-48,left.y,t/480);if(right&&t>=1680)pulse(el,g,48,190,right.y,(t-1680)/720)}
 g.append(el('ellipse',{cx:0,cy:31,rx:46,ry:7,fill:'#58462c',opacity:.14,'pointer-events':'none'}));
 g.append(el('image',{href:artURL,x,y,width:w,height:h,preserveAspectRatio:'xMidYMid meet','pointer-events':'none','data-layer':'crystal-shore'}));
 if(showParticles&&t>=480&&t<1680){
  const phase=clamp((t-480)/1200),envelope=Math.sin(Math.PI*phase);
  // Sparse reflections along actual crystal facets, not a global recolor or bloom.
  const positions=[[.34,.16],[.23,.29],[.47,.19],[.42,.32],[.57,.44],[.71,.37],[.57,.62],[.44,.68]];
  for(let i=0;i<positions.length;i++){
   const [px,py]=point(...positions[i]);const p=clamp((phase-i*.085)/.45),a=Math.sin(Math.PI*p)*envelope;if(a<=0)continue;
   const size=1.6+i%3*.25;
   g.append(el('path',{d:'M'+(px-size)+' '+py+'H'+(px+size)+' M'+px+' '+(py-size*1.35)+'V'+(py+size*1.35),stroke:'#fff8e4','stroke-width':.45,'stroke-linecap':'round',opacity:a*.92,fill:'none','pointer-events':'none','data-particle':'crystal-glint'}));
  }
  if(!reduced)for(let i=0;i<3;i++){const p=clamp(phase*1.4-i*.2);if(p<=0||p>=1)continue;const [px,py]=point(.67,.61);g.append(el('ellipse',{cx:px,cy:py,rx:2+8*p,ry:.8+2.5*p,stroke:'#e1f3ea','stroke-width':.35,fill:'none',opacity:(1-p)*envelope*.58,'pointer-events':'none','data-particle':'lake-ripple'}))}
 }
 if(showPorts)for(const p of sockets)g.append(el('circle',{cx:p.x,cy:p.y,r:5,class:'port connected'}));
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},CRYSTAL_ART.name));
 return state;
}
