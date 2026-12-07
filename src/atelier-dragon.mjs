// Shared approved dragon illustration and visual-only activation rig.
export const DRAGON_ART=Object.freeze({name:'Drachenhort',file:'drachenhort-hd.webp',gameFile:'drachenhort-atelier.webp',duration:3200,workStart:480,workEnd:2520,description:'Heller abgestimmte Originalillustration; Atembewegung, erwachende Augen, pulsierende Felsspalten und dezente Glut. Zwei gegenüberliegende Anschlüsse; 2 Kohle Gesamtvorrat.'});
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)},bell=t=>Math.sin(Math.PI*clamp(t));
let serial=0;
export function dragonPorts(rotation=0,half=36){const d=[[-half,0],[0,-half],[half,0],[0,half]],i=((Math.round(rotation/90)%4)+4)%4;return ['in','out'].map((kind,j)=>{const [x,y]=d[(i+2*j)%4];return {x,y,kind,index:0}})}
export function dragonFrame(ms=0){const {duration,workStart,workEnd}=DRAGON_ART,t=Math.max(0,Math.min(duration,Number.isFinite(ms)?ms:0)),phase=clamp((t-workStart)/(workEnd-workStart));return {t,phase,active:t>workStart&&t<workEnd,state:t===0||t===duration?'Idle':t<workStart?'Input · Wasserzufluss':t<workEnd?'Aktivierung · Der Drache erwacht':'Output · Wasserimpuls'}}
function line(el,g,a,b,classes){for(const cls of classes)g.append(el('path',{d:`M${a.x} ${a.y} L${b.x} ${b.y}`,class:cls}))}
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const at=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,at(Math.max(0,t-.24)),at(t),['water-flow','water-reflection'])}
export function drawDragonArt({el,g,time=0,ports=dragonPorts(),showPorts=true,showStrands=true,showParticles=true,reduced=false,width=104,bottom=35,game=false,showCaption=true,renderId=null}){
 const {t,phase,active,state}=dragonFrame(time),{workStart,workEnd,duration,file}=DRAGON_ART,p=reduced?.5:phase,a=active?bell(p):0,s=width/104,x=-width/2,y=bottom-width,point=(u,v)=>({x:x+u*width,y:y+v*width}),uid=renderId??('dragon-'+(++serial));
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8*s,y:dy*8*s},outside:{x:dx*132*s,y:dy*112*s}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line']);if(!reduced){if(p.kind==='in'&&t<workStart)pulse(el,g,outside,inside,t/workStart);if(p.kind==='out'&&t>=workEnd)pulse(el,g,inside,outside,(t-workEnd)/(duration-workEnd))}}
 g.append(el('ellipse',{cx:0,cy:bottom-4*s,rx:46*s,ry:7*s,fill:'#58462c',opacity:.14,'pointer-events':'none'}));
 const defs=el('defs');g.append(defs);
 const light=(id,amplitude,exponent)=>{const f=el('filter',{id,x:'-8%',y:'-8%',width:'116%',height:'116%','color-interpolation-filters':'sRGB'}),ct=el('feComponentTransfer');for(const [i,c] of ['R','G','B'].entries())ct.append(el('feFunc'+c,{type:'gamma',amplitude:amplitude[i],exponent,offset:0}));f.append(ct);defs.append(f);return `url(#${id})`};
 // The same mild gamma lift is applied to the original and every moving texture. Alpha is untouched.
 const base=light(uid+'-base',[1.045,1.045,1.045],.78),warm=active&&showParticles?light(uid+'-warm',[1.30,1.18,1.055],.69):base;
 const href=new URL('../assets/memento/agrar/sources/'+(game?DRAGON_ART.gameFile:file),import.meta.url).href,attrs={href,x,y,width,height:width,preserveAspectRatio:'none','pointer-events':'none'};
 g.append(el('image',{...attrs,filter:base,'data-layer':'dragon-art'}));
 if(active){
  const feather=el('radialGradient',{id:uid+'-feather'});for(const [offset,op] of [['0%',1],['35%',.96],['65%',.46],['100%',0]])feather.append(el('stop',{offset,'stop-color':'white','stop-opacity':op}));defs.append(feather);
  let count=0;
  const texture=(name,regions,{dx=0,dy=0,filter=base}={})=>{const id=uid+'-mask-'+(++count),mask=el('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x,y,width,height:width});mask.append(el('rect',{x,y,width,height:width,fill:'black'}));for(const [u,v,rx,ry,opacity,angle=0] of regions){const q=point(u,v);mask.append(el('ellipse',{cx:q.x,cy:q.y,rx:rx*s,ry:ry*s,transform:`rotate(${angle} ${q.x} ${q.y})`,fill:`url(#${uid}-feather)`,opacity:clamp(opacity)}))}defs.append(mask);const layer=el('g',{mask:`url(#${id})`,'data-layer':name,'pointer-events':'none'});layer.append(el('image',{...attrs,filter,transform:`translate(${dx*s} ${dy*s})`}));g.append(layer)};
  // Restrict movement to interior painted wing / chest texture; rock, silhouette and head stay fixed.
  if(!reduced){const breath=a*(.65+.35*Math.sin(2*Math.PI*p));texture('dragon-breath',[[.36,.34,13,7,.90,-30],[.49,.39,8,7,.80,-24]],{dy:-1.45*breath,dx:.35*breath})}
  if(showParticles){
   const awake=ease(p/.25)*(1-ease((p-.75)/.25)),flick=reduced?1:.86+.10*Math.sin(p*32)+.04*Math.sin(p*59);
   texture('dragon-firelight',[[.48,.20,9,10,a*.76],[.67,.27,8,12,a*.85],[.20,.34,8,14,a*.68],[.80,.43,7,10,a*.60],[.37,.37,14,9,a*.45,-30],[.62,.49,9,6,a*.60]],{filter:warm});
   texture('dragon-crystal-light',[[.75,.55,6,9,awake*.65],[.20,.66,5,7,awake*.43]],{filter:warm});
   const glow=el('radialGradient',{id:uid+'-glow'});for(const [offset,op] of [['0%',.9],['28%',.48],['65%',.13],['100%',0]])glow.append(el('stop',{offset,'stop-color':'#ffd89c','stop-opacity':op}));defs.append(glow);
   const bloom=(name,u,v,rx,ry,opacity)=>{const q=point(u,v);g.append(el('ellipse',{cx:q.x,cy:q.y,rx:rx*s,ry:ry*s,fill:`url(#${uid}-glow)`,opacity:clamp(opacity),'pointer-events':'none','data-layer':name}))};
   bloom('dragon-eye',.651,.466,3.8,2.4,awake*flick);bloom('dragon-fissure',.469,.206,4.2,7,a*.42*flick);bloom('dragon-fissure',.679,.280,3.4,6,a*.48*flick);bloom('dragon-fissure',.220,.371,3.5,6,a*.38*flick);
   // Sparse warm cinders rise from the nostrils and fade before the edge of the tile.
   const smoke=el('radialGradient',{id:uid+'-smoke'});for(const [offset,op] of [['0%',.42],['48%',.20],['100%',0]])smoke.append(el('stop',{offset,'stop-color':'#c6a891','stop-opacity':op}));defs.append(smoke);
   if(!reduced){for(let i=0;i<5;i++){const q=clamp((p-.20-i*.075)/.40);if(q<=0||q>=1)continue;const pos=point(.603-.032*q+.012*Math.sin(q*5+i),.521-.095*q);g.append(el('ellipse',{cx:pos.x,cy:pos.y,rx:(1.8+3.1*q)*s,ry:(1.4+2.6*q)*s,fill:`url(#${uid}-smoke)`,opacity:bell(q)*.8,'data-layer':'dragon-smoke','pointer-events':'none'}))}
    for(let i=0;i<7;i++){const q=clamp((p-.17-i*.062)/.35);if(q<=0||q>=1)continue;const pos=point(.603-.04*q+.018*Math.sin(i*2.7+q*3),.52-.11*q);g.append(el('circle',{cx:pos.x,cy:pos.y,r:(.46+.22*(i%3))*s,fill:i%2?'#e6ad76':'#b96c45',opacity:bell(q)*.75,'data-layer':'dragon-ember','pointer-events':'none'}))}}
  }
 }
 if(showPorts)for(const {p} of sockets)g.append(el('circle',{cx:p.x,cy:p.y,r:4.5*s,class:'port connected','data-port-kind':p.kind}));
 if(showCaption)g.append(el('text',{x:0,y:bottom+18*s,'text-anchor':'middle',class:'node-caption'},DRAGON_ART.name));return state;
}

