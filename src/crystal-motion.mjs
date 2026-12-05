// Shared approved crystal art and exact atelier glint timing; no lake animation.
export const CRYSTAL_ART=Object.freeze({
 name:'Kristallvorkommen',file:'kristallvorkommen-balanced.webp',width:270,height:188,
 integratedTile:true,effect:'crystal',workDuration:1200,duration:2400,description:'Mobiloptimiertes kristallreiches Seeufer mit großen klaren Kristallfacetten und zusätzlichen kleinen Kristallgruppen, verkrustetem Boot, fließendem Uferübergang und ornamentierter Bodenkachel.'
});
export function drawCrystalGlints(el,g,point,phase,reduced=false,scale=1){
 if(phase===null||phase<=0||phase>=1)return;
  // Individual bright, tapered light rays at the crystal facets. Stagger the peaks
  // so the entire tile never flashes at once; no animation on the lake surface.
  const positions=[[.34,.16],[.23,.29],[.47,.19],[.42,.32],[.57,.44],[.71,.37],[.57,.62],[.44,.68]];
  const peaks=[.16,.33,.23,.47,.58,.72,.84,.64];
  for(let i=0;i<positions.length;i++){
   const [px,py]=point(...positions[i]);
   const d=phase-peaks[i],half=d<0?.075:.16;
   const a=reduced?.55*Math.sin(Math.PI*phase):Math.pow(Math.max(0,1-Math.abs(d)/half),1.3);
   if(a<=.015)continue;
   const size=(i===0?5.8:i===6?5.2:3.8+(i%3)*.35)*(reduced?.72:.58+.42*a)*scale;
   const star=el('g',{transform:'translate('+px+' '+py+')',opacity:a,'pointer-events':'none','data-particle':'crystal-glint'});
   // Broad translucent halo, crisp four-point flare and brilliant white core.
   star.append(el('circle',{r:size*1.14,fill:'#fff1bc',opacity:.12}),el('circle',{r:size*.65,fill:'#fff6d8',opacity:.30}));
   const ray=(rx,ry)=>'M0 '+(-ry)+' Q'+(rx*.10)+' '+(-ry*.12)+' '+rx+' 0 Q'+(rx*.10)+' '+(ry*.12)+' 0 '+ry+' Q'+(-rx*.10)+' '+(ry*.12)+' '+(-rx)+' 0 Q'+(-rx*.10)+' '+(-ry*.12)+' 0 '+(-ry)+'Z';
   star.append(el('path',{d:ray(size*.85,size*1.22),fill:'#fff4c6',opacity:.78}),el('path',{d:ray(size*.57,size*.95),fill:'#fffef6'}));
   if(i%3===0)star.append(el('path',{d:ray(size*.43,size*.43),transform:'rotate(45)',fill:'#fff8e2',opacity:.76}));
   star.append(el('circle',{r:Math.max(.5*scale,size*.16),fill:'#ffffff'}));
   g.append(star);
  }
}
