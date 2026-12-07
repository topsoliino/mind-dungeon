import {atelierPortLayout} from './guild-model.mjs?v=138';
// Phase 07: shared approved illustrations; visual effects never mutate simulation.
export const SPECIAL_ART=Object.freeze({
 lichtung:{name:'Lichtung',file:'lichtung-hell-v3.webp',width:720,height:696,ports:3,duration:2800,workStart:450,workEnd:2200,action:'Frischer Wind · neue Draft-Optionen',description:'Drei drehbare Anschlüsse. Ein kostenloser Draft-Refresh je offenem Anschluss.'},
 fallgitter:{name:'Fallgitter',file:'fallgitter-v2.webp',width:717,height:720,ports:2,duration:3000,workStart:450,workEnd:2300,action:'Gitter bewegt sich',description:'Zwei gegenüberliegende Anschlüsse. Antippen zum Öffnen oder Schließen; geschlossen staut es Ressourcen und stoppt Wasser.'},
 dorffest:{name:'Dorffest',file:'dorffest-v2.webp',width:720,height:625,ports:2,duration:3200,workStart:450,workEnd:2500,action:'Festliches Konfetti · je zwei Münzen',description:'Je Wasseraktivierung 2 Münzen pro bereits gebauter Weiterverarbeitungsstätte. Zwei gegenüberliegende Anschlüsse.'},
 naturwunder:{name:'Naturwunder',file:'naturwunder-v2.webp',width:703,height:720,ports:3,duration:3400,workStart:450,workEnd:2650,action:'Die Blüte erwacht · Vorräte wachsen',description:'Erste Wasseraktivierung: +1 Restvorrat je bereits gebautem Ressourcenvorkommen. Drei Anschlüsse.'}
});
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},bell=x=>Math.sin(Math.PI*clamp(x));
let serial=0;
export function specialPorts(type,rotation=0,half=36){if(type==='naturwunder')return atelierPortLayout(type,rotation,half);const d=[[-half,0],[0,-half],[half,0],[0,half]],i=((Math.round(rotation/90)%4)+4)%4,edges=SPECIAL_ART[type].ports===3?[0,1,2]:[0,2];return edges.map((e,j)=>{const [x,y]=d[(i+e)%4];return {x,y,kind:j?'out':'in',index:j?j-1:0}})}
export function specialFrame(type,time=0,gateAction='open'){const a=SPECIAL_ART[type],t=Math.max(0,Math.min(a.duration,Number.isFinite(time)?time:0)),p=clamp((t-a.workStart)/(a.workEnd-a.workStart)),movement=ease(p/.48),open=gateAction==='closed'?0:gateAction==='close'?1-movement:movement;return {t,p,open,active:t>a.workStart&&t<a.workEnd,state:t===0||t===a.duration?(type==='fallgitter'?(open>.99?'Offen':'Geschlossen'):'Idle'):t<a.workStart?'Input · Wasserzufluss':t<a.workEnd?'Aktivierung · '+(type==='fallgitter'?(gateAction==='closed'?'Ressourcen stauen sich':gateAction==='close'?'Gitter senkt sich':'Gitter hebt sich · Ressourcen werden freigegeben'):a.action):type==='fallgitter'&&open<.99?'Geschlossen · Ressourcen bleiben gelagert':'Output · Wasserimpuls'}}
function line(el,g,a,b,classes){for(const cls of classes)g.append(el('path',{d:`M${a.x} ${a.y} L${b.x} ${b.y}`,class:cls}))}
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const at=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,at(Math.max(0,t-.24)),at(t),['water-flow','water-reflection'])}
const aperture=[[0.37004,0.639001],[0.37004,0.377921],[0.373279,0.352941],[0.379757,0.330379],[0.391903,0.30701],[0.409717,0.28606],[0.42996,0.265109],[0.454251,0.247381],[0.479352,0.230459],[0.505263,0.219984],[0.531174,0.212732],[0.555466,0.209508],[0.580567,0.212732],[0.603239,0.22079],[0.624291,0.233683],[0.641296,0.250604],[0.65587,0.270749],[0.663968,0.294118],[0.668826,0.314263],[0.668826,0.620467],[0.37004,0.652699]];
export function drawSpecialArt({el,g,type,time=0,ports=specialPorts(type),showPorts=true,showStrands=true,showParticles=true,reduced=false,gateAction='open',gatePosition=null,width=92,bottom=35,showCaption=true,renderId=null}){
 const art=SPECIAL_ART[type],f=specialFrame(type,time,gateAction),{t}=f,p=reduced?.5:f.p,a=f.active?bell(p):0,s=width/104,h=width*art.height/art.width,x=-width/2,y=bottom-h,point=(u,v)=>({x:x+u*width,y:y+v*h}),uid=renderId??('special-'+(++serial)),defs=el('defs');
 if(type==='fallgitter'&&Number.isFinite(gatePosition))f.open=clamp(gatePosition);
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8*s,y:dy*8*s},outside:{x:dx*132*s,y:dy*112*s}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line']);if(!reduced){if(p.kind==='in'&&t<art.workStart)pulse(el,g,outside,inside,t/art.workStart);if(p.kind==='out'&&t>=art.workEnd&&(type!=='fallgitter'||f.open>.99))pulse(el,g,inside,outside,(t-art.workEnd)/(art.duration-art.workEnd))}}
 g.append(el('ellipse',{cx:0,cy:bottom-4*s,rx:46*s,ry:7*s,fill:'#58462c',opacity:.12,'pointer-events':'none'}),defs);
 const attrs={x,y,width,height:h,preserveAspectRatio:'none','pointer-events':'none'},url=file=>new URL('../assets/memento/agrar/sources/'+file,import.meta.url).href;
 const base={...attrs,href:url(type==='fallgitter'&&f.open>0?'fallgitter-offen-v2.webp':art.file)};g.append(el('image',{...base,'data-layer':'special-art'}));
 if(type==='fallgitter'){
  const clip=el('clipPath',{id:uid+'-aperture',clipPathUnits:'userSpaceOnUse'});clip.append(el('polygon',{points:aperture.map(([u,v])=>{const q=point(u,v);return `${q.x},${q.y}`}).join(' ')}));defs.append(clip);
  const gate=el('g',{'clip-path':`url(#${uid}-aperture)`,'data-layer':'gate-lattice','pointer-events':'none'}),offset=-h*.46*f.open;gate.append(el('image',{...attrs,href:url('fallgitter-gitter-v2.webp'),transform:`translate(0 ${offset})`,opacity:f.open>0?1:0}));g.append(gate);
 }
 if(f.active){
  const feather=el('radialGradient',{id:uid+'-feather'});for(const [offset,opacity] of [['0%',1],['35%',.9],['70%',.4],['100%',0]])feather.append(el('stop',{offset,'stop-color':'white','stop-opacity':opacity}));defs.append(feather);
  let count=0;const texture=(name,regions,{dx=0,dy=0,light=null}={})=>{const id=uid+'-'+(++count),mask=el('mask',{id:id+'-mask',maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x,y,width,height:h});mask.append(el('rect',{x,y,width,height:h,fill:'black'}));for(const [u,v,rx,ry,opacity,angle=0] of regions){const q=point(u,v);mask.append(el('ellipse',{cx:q.x,cy:q.y,rx:rx*s,ry:ry*s,transform:`rotate(${angle} ${q.x} ${q.y})`,fill:`url(#${uid}-feather)`,opacity:clamp(opacity)}))}defs.append(mask);const layer=el('g',{mask:`url(#${id}-mask)`,'data-layer':name,'pointer-events':'none'}),img=el('image',{...base,transform:`translate(${dx*s} ${dy*s})`});if(light){const filter=el('filter',{id:id+'-light','color-interpolation-filters':'sRGB'}),ct=el('feComponentTransfer');for(const [i,c] of ['R','G','B'].entries())ct.append(el('feFunc'+c,{type:'linear',slope:light[i],intercept:0}));filter.append(ct);defs.append(filter);img.setAttribute('filter',`url(#${id}-light)`)}layer.append(img);g.append(layer)};
  // Effects are painted-light overlays on stationary artwork. No displaced copies of the original silhouette.
  const local=(u,v)=>{const q=point(u,v);return q};
  const glowId=uid+'-glow',glow=el('radialGradient',{id:glowId});for(const [offset,opacity] of [['0%',.9],['40%',.36],['100%',0]])glow.append(el('stop',{offset,'stop-color':'#ffe6a4','stop-opacity':opacity}));defs.append(glow);
  const spark=(cx,cy,r,opacity,layer)=>{const group=el('g',{'data-layer':layer,opacity,'pointer-events':'none'});group.append(el('circle',{cx,cy,r:r*3,fill:`url(#${glowId})`}),el('path',{d:`M${cx-r} ${cy}Q${cx} ${cy-r*.28} ${cx} ${cy-r*1.6}Q${cx+r*.28} ${cy} ${cx+r} ${cy}Q${cx} ${cy+r*.28} ${cx} ${cy+r*1.6}Q${cx-r*.28} ${cy} ${cx-r} ${cy}Z`,fill:'#fff4d5'}));g.append(group)};
  if(type==='lichtung'){
   if(showParticles){texture('clearing-sun',[[.48,.57,19,12,a*.85],[.57,.70,13,9,a*.7],[.37,.37,11,17,a*.3]],{light:[1.22,1.17,1.07]});
    if(!reduced)for(let i=0;i<9;i++){const q=(p-.08-i*.052)/.58;if(q<=0||q>=1)continue;const pos=local(.29+.43*q,.37+.23*q+.037*Math.sin(i*1.7+q*7)),r=(1.1+.25*(i%3))*s,rot=20+i*37+q*160,leaf=el('g',{'data-layer':'clearing-leaf',transform:`translate(${pos.x} ${pos.y}) rotate(${rot})`,opacity:bell(q)*.95});leaf.append(el('path',{d:`M${-r} 0 Q${-r*.25} ${-r*.95} ${r} 0 Q${r*.25} ${r*.9} ${-r} 0Z`,fill:['#c9ad66','#b6a36a','#d7c58c'][i%3],stroke:'#887c4c','stroke-width':.18*s}),el('path',{d:`M${-r*.8} 0H${r*.82}`,stroke:'#eee0ac','stroke-width':.22*s}));g.append(leaf)}
   }
  }else if(type==='dorffest'){
   if(showParticles&&!reduced){const palette=['#ba6651','#d4b875','#82a49a','#e9d8b7','#947f9e','#bc935e'];for(let i=0;i<38;i++){const q=(p-.035-(i%10)*.027)/(.60+.045*(i%4));if(q<=0||q>=1)continue;const start=local(.48+(i%3-1)*.075,.66),angle=(i*2.399963),vx=Math.cos(angle)*(13+((i*7)%17))*s,vy=(19+((i*11)%16))*s,cx=start.x+vx*q+Math.sin(q*7+i)*1.3*s,cy=start.y-vy*Math.sin(Math.PI*q*.85)+15*s*q*q,rot=i*71+q*(i%2?360:-310),size=(.8+(i%5)*.25)*s,flip=.28+.72*Math.abs(Math.cos(i+q*12)),alpha=Math.min(1,q*9,(1-q)*5);const piece=el('g',{'data-layer':'festival-confetti',transform:`translate(${cx} ${cy}) rotate(${rot}) scale(${flip} 1)`,opacity:alpha,'pointer-events':'none'});piece.append(el('path',{d:i%3===0?`M${-size} ${-size*.35}Q0 ${-size*.7} ${size} ${-size*.2}L${size*.8} ${size*.5}Q0 ${size*.2} ${-size} ${size*.45}Z`:`M${-size*.6} ${-size}L${size*.7} ${-size*.8}L${size*.5} ${size}L${-size*.7} ${size*.7}Z`,fill:palette[i%palette.length],stroke:'#775f49','stroke-opacity':.25,'stroke-width':.12*s}));g.append(piece)}}
  }else if(type==='naturwunder'){
   if(showParticles){texture('wonder-flower',[[.43,.22,17,13,a*.9],[.32,.08,6,9,a*.5]],{light:[1.24,1.19,1.27]});texture('wonder-water',[[.65,.55,9,10,a*.85],[.49,.68,17,8,a*.75]],{light:[1.1,1.23,1.24]});
    // Elliptical reflections are limited to the painted pool and dissolve at its edges.
    const pc=local(.49,.69),pool=el('clipPath',{id:uid+'-pool'});pool.append(el('ellipse',{cx:pc.x,cy:pc.y,rx:14*s,ry:7*s,transform:`rotate(-8 ${pc.x} ${pc.y})`}));defs.append(pool);const waves=el('g',{'clip-path':`url(#${uid}-pool)`,'data-layer':'wonder-ripple'});for(let i=0;i<4;i++){const q=(p*1.8+i*.25)%1;waves.append(el('ellipse',{cx:pc.x+4*s,cy:pc.y-3*s,rx:(2+15*q)*s,ry:(.8+6*q)*s,fill:'none',stroke:'#d7efdf','stroke-width':.45*s,opacity:bell(q)*a*.85}))}g.append(waves);
    if(!reduced)for(let i=0;i<12;i++){const q=(p-.05-i*.041)/.55;if(q<=0||q>=1)continue;const pos=local(.43+(i%2?1:-1)*(.04+.17*q)*((i%3+1)/3),.25+.05*Math.sin(i)-.18*q);spark(pos.x,pos.y,(.4+.22*(i%3))*s,bell(q)*a,'wonder-pollen')}
   }
  }else if(type==='fallgitter'){
   // No cargo, glow or airborne particles: the clipped gate is the animation.
  }
 }
 if(showPorts)for(const {p} of sockets)g.append(el('circle',{cx:p.x,cy:p.y,r:4.5*s,class:'port connected','data-port-kind':p.kind}));
 if(showCaption)g.append(el('text',{x:0,y:bottom+18*s,'text-anchor':'middle',class:'node-caption'},art.name));return f.state;
}

 // Persistent gate layers: no image URL changes or SVG teardown during an opening.
const gateFiles=['fallgitter-v2.webp','fallgitter-offen-v2.webp','fallgitter-gitter-v2.webp'];
const gateURL=file=>new URL('../assets/memento/agrar/sources/'+file,import.meta.url).href;
let gatePreload;
export function preloadGateArt(){
 if(typeof Image==='undefined')return Promise.resolve();
 return gatePreload??=Promise.all(gateFiles.map(file=>new Promise(resolve=>{const img=new Image();img.onload=()=>{if(img.decode)img.decode().catch(()=>{}).then(resolve);else resolve()};img.onerror=resolve;img.src=gateURL(file)})));
}
export function createGateRig(el,g,{width=92,bottom=35}={}){
 const art=SPECIAL_ART.fallgitter,h=width*art.height/art.width,x=-width/2,y=bottom-h,s=width/104,id='gate-rig-'+(++serial),attrs={x,y,width,height:h,preserveAspectRatio:'none','pointer-events':'none'},defs=el('defs'),clip=el('clipPath',{id,clipPathUnits:'userSpaceOnUse'});
 clip.append(el('polygon',{points:aperture.map(([u,v])=>[x+u*width,y+v*h].join(',')).join(' ')}));defs.append(clip);
 const closed=el('image',{...attrs,href:gateURL(gateFiles[0]),'data-layer':'gate-closed'}),open=el('image',{...attrs,href:gateURL(gateFiles[1]),'data-layer':'gate-open'}),lattice=el('image',{...attrs,href:gateURL(gateFiles[2]),'data-layer':'gate-moving'}),cut=el('g',{'clip-path':'url(#'+id+')'});cut.append(lattice);
 g.append(el('ellipse',{cx:0,cy:bottom-4*s,rx:46*s,ry:7*s,fill:'#58462c',opacity:.12,'pointer-events':'none'}),defs,open,cut,closed);
 const rig={closed,open,lattice,h};paintGateRig(rig,0);return rig;
}
export function paintGateRig(rig,position){const p=clamp(position);rig.closed.setAttribute('opacity',p===0?1:0);rig.open.setAttribute('opacity',p>0?1:0);rig.lattice.setAttribute('transform','translate(0 '+(-rig.h*.46*p)+')');rig.lattice.setAttribute('opacity',p>0?1:0)}
