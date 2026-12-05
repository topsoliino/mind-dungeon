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
  const phase=clamp((t-480)/1200);
  // Individual bright, tapered light rays at the crystal facets. Stagger the peaks
  // so the entire tile never flashes at once; no animation on the lake surface.
  const positions=[[.34,.16],[.23,.29],[.47,.19],[.42,.32],[.57,.44],[.71,.37],[.57,.62],[.44,.68]];
  const peaks=[.16,.33,.23,.47,.58,.72,.84,.64];
  for(let i=0;i<positions.length;i++){
   const [px,py]=point(...positions[i]);
   const d=phase-peaks[i],half=d<0?.075:.16;
   const a=reduced?.55*Math.sin(Math.PI*phase):Math.pow(Math.max(0,1-Math.abs(d)/half),1.3);
   if(a<=.015)continue;
   const size=(i===0?5.8:i===6?5.2:3.8+(i%3)*.35)*(reduced?.72:.58+.42*a);
   const star=el('g',{transform:'translate('+px+' '+py+')',opacity:a,'pointer-events':'none','data-particle':'crystal-glint'});
   // Broad translucent halo, crisp four-point flare and brilliant white core.
   star.append(el('circle',{r:size*1.14,fill:'#fff1bc',opacity:.12}),el('circle',{r:size*.65,fill:'#fff6d8',opacity:.30}));
   const ray=(rx,ry)=>'M0 '+(-ry)+' Q'+(rx*.10)+' '+(-ry*.12)+' '+rx+' 0 Q'+(rx*.10)+' '+(ry*.12)+' 0 '+ry+' Q'+(-rx*.10)+' '+(ry*.12)+' '+(-rx)+' 0 Q'+(-rx*.10)+' '+(-ry*.12)+' 0 '+(-ry)+'Z';
   star.append(el('path',{d:ray(size*.85,size*1.22),fill:'#fff4c6',opacity:.78}),el('path',{d:ray(size*.57,size*.95),fill:'#fffef6'}));
   if(i%3===0)star.append(el('path',{d:ray(size*.43,size*.43),transform:'rotate(45)',fill:'#fff8e2',opacity:.76}));
   star.append(el('circle',{r:Math.max(.5,size*.16),fill:'#ffffff'}));
   g.append(star);
  }
 }
 if(showPorts)for(const p of sockets)g.append(el('circle',{cx:p.x,cy:p.y,r:5,class:'port connected'}));
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},CRYSTAL_ART.name));
 return state;
}
