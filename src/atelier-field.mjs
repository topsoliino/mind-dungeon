// Acker 03a – illustration preview only, not a production recipe or game entity.
export const FIELD_DURATION=3200;
const FRAME_WIDTH=276,FRAME_HEIGHT=210;
const SHEET=new URL('../assets/memento/agrar/farming/acker-stages.webp',import.meta.url).href;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const rand=(i,k)=>{const n=Math.sin((i+1)*127.1+k*311.7)*43758.5453;return n-Math.floor(n)};
export function fieldFrame(ms,reduced=false){
 const t=clamp(ms/FIELD_DURATION)*FIELD_DURATION;
 const wet=ease((t-460)/460),grown=ease((t-1200)/740);
 const reset=ease((t-2720)/480);
 let weights=[(1-wet)*(1-reset)+reset,wet*(1-grown)*(1-reset),wet*grown*(1-reset)];
 if(reduced){const i=t<700||t>=2960?0:t<1600?1:2;weights=[0,0,0];weights[i]=1}
 const state=t===0||t>=FIELD_DURATION?'Idle · Aussaat':t<460?'Input · Wasserzufluss':t<1200?'Aktivierung · Bewässerung':t<1940?'Wachstum · Ähren reifen':t<2720?'Output · Ernte':'Ausklang · Rückkehr zur Aussaat';
 return {t,weights,state};
}
function channel(el,g,d){for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}))}
function pulse(el,g,x1,x2,y,t){if(t<=0||t>=1)return;const head=x1+(x2-x1)*t,tail=Math.max(x1,head-25);for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d:'M'+tail+' '+y+' L'+head+' '+y,class:cls}));g.append(el('circle',{cx:head,cy:y,r:1.6,class:'impulse-dot'}))}
export function drawFieldArt({el,g,time,showPorts,reduced}){
 const {t,weights,state}=fieldFrame(time,reduced),w=112,h=w*FRAME_HEIGHT/FRAME_WIDTH,x=-w/2,y=35-h;
 channel(el,g,'M-190 0H-48');channel(el,g,'M48 0H190');
 if(!reduced)pulse(el,g,-190,-48,0,t/460);
 // Individual equal-size viewports keep all stages registered on the same board footprint.
 for(let i=0;i<3;i++){if(weights[i]<=0)continue;const frame=el('svg',{x,y,width:w,height:h,viewBox:(i*FRAME_WIDTH)+' 0 '+FRAME_WIDTH+' '+FRAME_HEIGHT,overflow:'hidden',opacity:weights[i],'pointer-events':'none'});frame.append(el('image',{href:SHEET,x:0,y:0,width:FRAME_WIDTH*3,height:FRAME_HEIGHT,preserveAspectRatio:'none'}));g.append(frame)}
 if(t>=460&&t<1940&&!reduced){
  const water=t<1200,phase=water?(t-460)/740:(t-1200)/740,count=water?24:22;
  for(let i=0;i<count;i++){
   const p=(phase-rand(i,1)*.27)/(.58+rand(i,2)*.14);if(p<=0||p>=1)continue;
   const arch=Math.sin(Math.PI*p),r=rand(i,3),v=rand(i,4),px=water?(-18+36*r)+p*3:(r-.5)*75+(v-.5)*12*p,py=water?(-20+30*r)-arch*(5+v*9):(-20+v*30)-arch*(10+r*15);
   const size=.65+rand(i,5)*1.1,opacity=Math.min(1,arch*1.6)*.9;
   g.append(el('ellipse',{cx:px,cy:py,rx:water?size*.72:size*.6,ry:size*1.25,fill:water?['#ecffff','#8ed8de','#c5f4e9'][i%3]:['#e8c15d','#f7e3a0','#9cb85a'][i%3],opacity,transform:'rotate('+(i*29)+' '+px+' '+py+')','pointer-events':'none'}));
  }
 }
 if(t>=1940&&t<2720&&!reduced){
  const q=(t-1940)/780;
  for(let i=0;i<18;i++){const p=(q-rand(i,1)*.34)/.63;if(p<=0||p>=1)continue;const px=(rand(i,2)-.5)*72+(rand(i,3)-.35)*24*p,py=-7+rand(i,4)*24-Math.sin(p*Math.PI)*(7+rand(i,5)*13);g.append(el('ellipse',{cx:px,cy:py,rx:.9,ry:1.7,fill:i%2?'#dca943':'#f9df92',opacity:Math.sin(Math.PI*p)*.95,transform:'rotate('+(i*37+p*90)+' '+px+' '+py+')'}))}
  pulse(el,g,48,190,0,q);
 }
 if(showPorts){
  // Provisional concept: water, humus, seed on the left; ears on the right.
  for(const [px,py,name,connected] of [[-48,-14,'Humus',false],[-48,0,'Wasser',true],[-48,14,'Saatgut',false],[48,0,'Ähren',true]]){
   const port=el('circle',{cx:px,cy:py,r:4.7,class:'port'+(connected?' connected':''),'aria-label':name});port.append(el('title',{},name));g.append(port);
  }
 }
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},'Acker'));
 return state;
}
