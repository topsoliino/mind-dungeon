// Phase 05: exact approved woodland illustrations, preview only.
// Coordinates are normalized to the cropped artwork; no baked water channels or artwork rotation.
export const WOODLAND_ART=Object.freeze({
 kupfermine:Object.freeze({name:'Kupfermine',file:'kupfermine-atelier.webp',width:164,height:154,duration:2200,workStart:440,workEnd:1650,action:'Kupferadern glimmen · Lore ruckt an',description:'Kupferadern, warme Laterne und kleiner Lore-Ruck. Nur Atelier.'}),
 hauptstrasse:Object.freeze({name:'Hauptstraße',file:'hauptstrasse-atelier.webp',width:164,height:137,duration:1900,workStart:380,workEnd:1430,action:'Licht läuft über die Straße',description:'Ein sanfter goldener Wegschimmer läuft in der Straßenrichtung; Laterne und Kristalle reagieren. Nur Atelier.'}),
 tempel:Object.freeze({name:'Tempel',file:'tempel-atelier.webp',width:157,height:164,duration:2400,workStart:480,workEnd:1800,action:'Kristall schwebt · Licht erfüllt den Tempel',description:'Der zentrale Kristall hebt sich aus seinem Lichtkranz; Fenster und Dachkristall schimmern. Nur Atelier.'}),
 altar:Object.freeze({name:'Altar',file:'altar-atelier.webp',width:164,height:162,duration:2200,workStart:440,workEnd:1650,action:'Magischer Dunst steigt auf · Runen erwachen',description:'Lavendelfarbene Lichtschleier steigen aus der Schale, die Kerzen flackern. Nur Atelier.'})
});
const clamp=t=>Math.max(0,Math.min(1,t));
const wave=t=>Math.sin(Math.PI*clamp(t));
let serial=0;
export function woodlandFrame(type,ms){
 const a=WOODLAND_ART[type],t=Math.max(0,Math.min(a.duration,Number.isFinite(ms)?ms:0));
 const phase=clamp((t-a.workStart)/(a.workEnd-a.workStart));
 return {t,phase,active:t>a.workStart&&t<a.workEnd,state:t===0||t===a.duration?'Idle':t<a.workStart?'Input · Wasserzufluss':t<a.workEnd?'Aktivierung · '+a.action:'Output · Wasserimpuls'};
}
// These are visual preview sockets, not finalized game rules.
export function woodlandPorts(type){
 return type==='hauptstrasse'?[{x:-25,y:15,kind:'in',index:0},{x:25,y:-15,kind:'out',index:0}]:[{x:-36,y:0,kind:'in',index:0},{x:36,y:0,kind:'out',index:0}];
}
const line=(el,g,a,b,classes)=>{for(const cls of classes)g.append(el('path',{d:'M'+a.x+' '+a.y+' L'+b.x+' '+b.y,class:cls}))};
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const p=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,p(Math.max(0,t-.24)),p(t),['water-flow','water-reflection'])}
const polygon=(points,point)=>points.map(([u,v])=>{const p=point(u,v);return p.x+','+p.y}).join(' ');
const CART=[[.366,.552],[.406,.506],[.457,.494],[.497,.519],[.575,.536],[.571,.568],[.554,.644],[.518,.682],[.484,.684],[.452,.699],[.413,.673],[.385,.645]];
const GEM=[[.558,.398],[.593,.431],[.586,.473],[.558,.504],[.533,.470],[.528,.432]];
export function drawWoodlandArt({el,g,type,time=0,ports=woodlandPorts(type),showPorts=true,showStrands=true,showParticles=true,reduced=false,width=104,bottom=35}){
 const art=WOODLAND_ART[type],f=woodlandFrame(type,time),w=width,h=w*art.height/art.width,x=-w/2,y=bottom-h,s=w/104,point=(u,v)=>({x:x+w*u,y:y+h*v});
 const t=f.t,p=reduced?.5:f.phase,a=f.active?wave(p):0,uid='woodland-'+(++serial);
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8*s,y:dy*8*s},outside:{x:dx*132*s,y:dy*112*s}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line']);if(!reduced){if(p.kind==='in'&&t<art.workStart)pulse(el,g,outside,inside,t/art.workStart);if(p.kind==='out'&&t>=art.workEnd)pulse(el,g,inside,outside,(t-art.workEnd)/(art.duration-art.workEnd))}}
 g.append(el('ellipse',{cx:0,cy:bottom-4*s,rx:46*s,ry:7*s,fill:'#58462c',opacity:.14,'pointer-events':'none'}));
 const href=new URL('../assets/memento/agrar/sources/'+art.file,import.meta.url).href,attrs={href,x,y,width:w,height:h,preserveAspectRatio:'none','pointer-events':'none'},defs=el('defs');
 const warm=uid+'-warm',magic=uid+'-magic';
 for(const [id,c1,c2] of [[warm,'#fff6ca','#ffae52'],[magic,'#fffaff','#e9b5ff']]){const grad=el('radialGradient',{id});grad.append(el('stop',{offset:'0%','stop-color':c1,'stop-opacity':.95}),el('stop',{offset:'40%','stop-color':c2,'stop-opacity':.48}),el('stop',{offset:'100%','stop-color':c2,'stop-opacity':0}));defs.append(grad)}
 // The moving piece is clipped from the same original painting. The background stays fixed.
 const moving=type==='kupfermine'?CART:type==='tempel'?GEM:null;
 const move=!!moving&&a>0&&!reduced;
 if(move){const shape=polygon(moving,point),clip=el('clipPath',{id:uid+'-piece',clipPathUnits:'userSpaceOnUse'}),mask=el('mask',{id:uid+'-mask',maskUnits:'userSpaceOnUse',x,y,width:w,height:h});clip.append(el('polygon',{points:shape}));mask.append(el('rect',{x,y,width:w,height:h,fill:'white'}),el('polygon',{points:shape,fill:'black'}));defs.append(clip,mask)}
 g.append(defs);
 const staticArt=el('image',{...attrs,'data-layer':'woodland-art',...(move?{mask:'url(#'+uid+'-mask)'}:{})});g.append(staticArt);
 const glow=(u,v,rx,ry,op,kind=warm)=>{if(op<=0)return;const q=point(u,v);g.append(el('ellipse',{cx:q.x,cy:q.y,rx:rx*s,ry:ry*s,fill:'url(#'+kind+')',opacity:clamp(op),'pointer-events':'none','data-effect':'glow'}))};
 const sparkle=(u,v,size,op,color='#fff9e6')=>{if(op<=0)return;const q=point(u,v),r=size*s;g.append(el('path',{d:'M0 '+(-r)+' Q'+(.22*r)+' '+(-.22*r)+' '+r+' 0 Q'+(.22*r)+' '+(.22*r)+' 0 '+r+' Q'+(-.22*r)+' '+(.22*r)+' '+(-r)+' 0 Q'+(-.22*r)+' '+(-.22*r)+' 0 '+(-r)+'Z',transform:'translate('+q.x+' '+q.y+')',fill:color,opacity:clamp(op),'data-effect':'sparkle','pointer-events':'none'}))};
 if(move){
  const shape=polygon(moving,point);g.append(el('polygon',{points:shape,fill:type==='tempel'?'#57364c':'#765033','data-layer':'woodland-piece-shadow'}));
  const q=type==='tempel'?point(.558,.46):point(.475,.64),dx=type==='kupfermine'?-1.15*s*a*Math.sin(p*Math.PI*4):0,dy=type==='tempel'?-2.8*s*a:-.6*s*a*Math.sin(p*Math.PI*4);
  const piece=el('g',{transform:'translate('+dx+' '+dy+')','data-layer':type==='tempel'?'temple-crystal':'mine-cart'}),clipped=el('g',{'clip-path':'url(#'+uid+'-piece)'});clipped.append(el('image',attrs));piece.append(clipped);g.append(piece);
 }
 if(showParticles&&a>0){
  if(type==='kupfermine'){
   for(const [i,[u,v]] of [[.43,.17],[.63,.105],[.295,.45],[.465,.54],[.84,.62]].entries()){const e=wave(clamp(p*1.6-i*.12));glow(u,v,8,4,a*.54*e);sparkle(u,v,2.7,a*e*.82)}
   glow(.614,.396,8,11,a*(reduced?.65:.65+.22*Math.sin(p*53)));
  }else if(type==='hauptstrasse'){
   const u=.255+.52*p,v=.76-.43*p;glow(u,v,18,6,a*.83);
   const from=point(.255,.76),to=point(.775,.33),q=point(u,v);
   g.append(el('path',{d:'M'+from.x+' '+from.y+' L'+q.x+' '+q.y,fill:'none',stroke:'#fff0b7','stroke-width':2*s,'stroke-linecap':'round',opacity:.52*a,'data-effect':'road-light'}));
   glow(.537,.174,8,10,a*(reduced?.65:.66+.22*Math.sin(p*40)));sparkle(.45,.06,2.8,a*.8);sparkle(.72,.67,2.2,a*.58);
  }else if(type==='tempel'){
   glow(.558,.447,12,16,a*.78,magic);glow(.52,.049,8,10,a*.65,magic);glow(.267,.55,6,9,a*.5,magic);glow(.75,.49,5,8,a*.5,magic);
   const q=point(.558,.473),ring=el('ellipse',{cx:q.x,cy:q.y-1.6*s*a,rx:(7+3*a)*s,ry:3.2*s,transform:'rotate(-19 '+q.x+' '+q.y+')',fill:'none',stroke:'#fff1d2','stroke-width':.85*s,opacity:a*.9,'data-effect':'temple-ring'});g.append(ring);
   for(let i=0;i<5;i++){const ang=i*2.399+p*3.2;const e=a*wave(clamp(p*1.6-i*.1));sparkle(.558+Math.cos(ang)*.11,.45+Math.sin(ang)*.09,2.4,e,'#fff4ff')}
  }else{
   glow(.50,.29,15,12,a*.76,magic);glow(.50,.405,21,6,a*.56,magic);
   const q=point(.5,.31);
   // Three tapered translucent ribbons lift from the bowl and dissipate above it.
   for(let i=0;i<3;i++){const u=(p+i/3)%1,e=wave(u)*a,drift=reduced?0:Math.sin(u*Math.PI*2+i)*3*s,dy=(3+22*u)*s;g.append(el('path',{d:'M'+q.x+' '+(q.y-dy*.28)+' Q'+(q.x+9*s+drift)+' '+(q.y-dy*.55)+' '+(q.x+drift)+' '+(q.y-dy)+' Q'+(q.x-7*s+drift)+' '+(q.y-dy-4*s)+' '+(q.x+2*s+drift)+' '+(q.y-dy-10*s),fill:'none',stroke:i===1?'#fff6ff':'#e9c2ff','stroke-width':(2.4-1.5*u)*s,'stroke-linecap':'round',opacity:e*.7,'data-effect':'altar-wisp'}))}
   glow(.26,.55,6,9,a*(reduced?.65:.65+.22*Math.sin(p*48)));glow(.75,.48,6,9,a*(reduced?.7:.68+.22*Math.sin(p*41+2)));
   for(let i=0;i<4;i++){const u=.43+.045*i,v=.21-.05*((p+i*.21)%1);sparkle(u,v,2.3,a*wave((p+i*.21)%1),'#fff4ff')}
  }
 }
 if(showPorts)for(const {p} of sockets)g.append(el('circle',{cx:p.x,cy:p.y,r:4.5*s,class:'port connected','data-port-kind':p.kind}));
 g.append(el('text',{x:0,y:bottom+18*s,'text-anchor':'middle',class:'node-caption'},art.name));
 return f.state;
}
