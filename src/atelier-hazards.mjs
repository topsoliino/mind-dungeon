import {atelierPortLayout} from './guild-model.mjs?v=138';
// Phase 10: approved shared artwork. No simulation or save mutations.
export const HAZARD_ART=Object.freeze({
 ruine:{name:'Ruine',file:'ruine-atelier-hd.webp',ports:1,duration:1900,workStart:450,workEnd:1450,description:'Sackgasse mit einem Anschluss, kein Effekt. Statische Ruine ohne Baum.'},
 schamanin:{name:'Schamanin',file:'schamanin-atelier-hd.webp',ports:2,duration:3200,workStart:450,workEnd:2550,description:'−1 Geistesblitz bei jeder Wasseraktivierung (mindestens 0), 4 Kristalle Gesamtvorrat. Ritualhain mit Birke, Rauchschale und gesammelten Kristallen; keine Person.'},
 wegelagerer:{name:'Wegelagerer',file:'wegelagerer-atelier-hd.webp',ports:2,duration:3000,workStart:450,workEnd:2400,description:'Die nächsten drei Ressourcen werden ohne Einlagerungseffekt abgefangen; danach normaler Durchfluss. Dickicht ohne Banner, drei verborgene Augenpaare.'}
});
let serial=0;
const clamp=t=>Math.max(0,Math.min(1,t)),bell=t=>Math.sin(Math.PI*clamp(t));
export function hazardPorts(type,rotation=0,half=36){
 if(type==='wegelagerer')return atelierPortLayout(type,rotation,half);
 const n=((Math.round(rotation/90)%4)+4)%4,dirs=[[-half,0],[0,-half],[half,0],[0,half]];
 return (HAZARD_ART[type].ports===1?[0]:[0,2]).map((edge,i)=>{const [x,y]=dirs[(edge+n)%4];return {x,y,kind:i?'out':'in',index:0}});
}
export function hazardFrame(type,time=0){
 const a=HAZARD_ART[type],t=Math.max(0,Math.min(a.duration,Number.isFinite(time)?time:0)),p=clamp((t-a.workStart)/(a.workEnd-a.workStart)),active=t>a.workStart&&t<a.workEnd;
 const state=t===0||t===a.duration?'Idle':t<a.workStart?'Input · Wasserzufluss':type==='ruine'?'Sackgasse · kein Effekt':active?(type==='schamanin'?'Ritual · −1 Geistesblitz, Kristallvorrat 4 (Vorschau)':'Hinterhalt · bis zu 3 Ressourcen ohne Bonus (Vorschau)'):'Output · regulärer Wasserimpuls';
 return {t,p,active,state};
}
function line(el,g,a,b,classes){for(const cls of classes)g.append(el('path',{d:`M${a.x} ${a.y}L${b.x} ${b.y}`,class:cls,'pointer-events':'none'}))}
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const at=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,at(Math.max(0,t-.24)),at(t),['water-flow','water-reflection'])}
export function drawHazardArt({el,g,type,time=0,ports=hazardPorts(type),showPorts=true,showStrands=true,showParticles=true,reduced=false,width=92,bottom=35,showCaption=true,renderId=null}){
 const art=HAZARD_ART[type],f=hazardFrame(type,time),{t}=f,p=reduced?.5:f.p,s=width/104,h=width,x=-width/2,y=bottom-h,point=(u,v)=>({x:x+u*width,y:y+v*h}),uid=renderId??('hazard-'+(++serial));
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8*s,y:dy*8*s},outside:{x:dx*132*s,y:dy*112*s}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line']);if(!reduced){if(p.kind==='in'&&t<art.workStart)pulse(el,g,outside,inside,t/art.workStart);if(p.kind==='out'&&t>=art.workEnd)pulse(el,g,inside,outside,(t-art.workEnd)/(art.duration-art.workEnd))}}
 const defs=el('defs'),attrs={x,y,width,height:h,preserveAspectRatio:'none','pointer-events':'none',href:new URL('../assets/memento/agrar/sources/'+art.file,import.meta.url).href};
 g.append(el('ellipse',{cx:0,cy:bottom-4*s,rx:46*s,ry:7*s,fill:'#58462c',opacity:.12,'pointer-events':'none'}),defs,el('image',{...attrs,'data-layer':'hazard-art'}));
 if(f.active&&type!=='ruine'){
  // All light/eye effects are confined to stationary original pixels, no displaced silhouette copies.
  const feather=el('radialGradient',{id:uid+'-feather'});for(const [offset,opacity] of [['0%',1],['40%',.94],['75%',.35],['100%',0]])feather.append(el('stop',{offset,'stop-color':'white','stop-opacity':opacity}));defs.append(feather);
  let count=0;
  const texture=(name,regions,slopes)=>{const id=uid+'-'+(++count),mask=el('mask',{id:id+'-mask',maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x,y,width,height:h});mask.append(el('rect',{x,y,width,height:h,fill:'black'}));for(const [u,v,rx,ry,opacity,angle=0] of regions){const q=point(u,v);mask.append(el('ellipse',{cx:q.x,cy:q.y,rx:rx*s,ry:ry*s,transform:`rotate(${angle} ${q.x} ${q.y})`,fill:`url(#${uid}-feather)`,opacity:clamp(opacity)}))}defs.append(mask);const filter=el('filter',{id:id+'-light','color-interpolation-filters':'sRGB'}),ct=el('feComponentTransfer');for(const [i,c] of ['R','G','B'].entries())ct.append(el('feFunc'+c,{type:'linear',slope:slopes[i],intercept:0}));filter.append(ct);defs.append(filter);const layer=el('g',{mask:`url(#${id}-mask)`,'data-layer':name,'pointer-events':'none'});layer.append(el('image',{...attrs,filter:`url(#${id}-light)`}));g.append(layer)};
  if(type==='schamanin'&&showParticles){
   const a=bell(p),flicker=.76+.24*Math.sin(p*29);
   texture('ritual-embers',[[.48,.494,13,5,a*flicker],[.51,.465,9,7,a*.55]],[1.28,1.16,1.05]);
   texture('ritual-crystal-light',[[.19,.57,9,6,a*.8],[.26,.65,7,5,a*.62],[.71,.65,8,7,a*.8]],[1.17,1.19,1.25]);
   // Gentle traveling highlights along the already painted smoke ribbon.
   const smokePath=[[.484,.49],[.506,.455],[.474,.416],[.442,.38],[.49,.343],[.51,.305],[.48,.269]];
   const sample=q=>{const i=Math.min(smokePath.length-2,Math.floor(q*(smokePath.length-1))),u=q*(smokePath.length-1)-i;return [smokePath[i][0]+(smokePath[i+1][0]-smokePath[i][0])*u,smokePath[i][1]+(smokePath[i+1][1]-smokePath[i][1])*u]};
   const regions=[];for(let i=0;i<3;i++){const q=(p*.95+i/3)%1,[u,v]=sample(q);regions.push([u,v,5.5+q*2,7+q*3,a*bell(q)*.8,-18])}texture('ritual-smoke',regions,[.92,.76,1.20]);
   // Layered translucent watercolor wisps: rise from the bowl, expand and dissolve.
   const mistId=uid+'-violet-mist',mist=el('radialGradient',{id:mistId});for(const [offset,color,opacity] of [['0%','#c4a4dc',.77],['38%','#ad85cc',.54],['72%','#8966af',.20],['100%','#8966af',0]])mist.append(el('stop',{offset,'stop-color':color,'stop-opacity':opacity}));defs.append(mist);
   const cloud=el('g',{'data-layer':'ritual-violet-smoke','pointer-events':'none'});for(let i=0;i<13;i++){const q=(p-.025-i*.026)/.67;if(q<=0||q>=1)continue;const v=reduced?.48:q,base=point(.484+.037*Math.sin(v*8+i*.23)*v,.493-.29*v),r=(2.0+5.0*v)*s,opacity=bell(v)*a*.69;cloud.append(el('ellipse',{cx:base.x,cy:base.y,rx:r,ry:r*(.72+.35*v),transform:`rotate(${24*Math.sin(v*6)} ${base.x} ${base.y})`,fill:`url(#${mistId})`,opacity}))}g.append(cloud);
  }else if(type==='wegelagerer'){
   // Blink the three original pairs in sequence, not new painted-on eyes.
   const eyes=[[.276,.458],[.564,.352],[.705,.484]];
   const regions=eyes.map(([u,v],i)=>{const t0=.24+i*.22,blink=reduced?0:Math.pow(Math.max(0,1-Math.abs(p-t0)/.065),1.2);return [u,v,2.4,1.3,blink]});
   texture('ambush-blink',regions,[.17,.16,.13]);
   if(showParticles)texture('ambush-eye-light',eyes.map(([u,v],i)=>[u,v,2.2,1.1,bell(p)*(.52+.3*Math.sin(p*12+i*2))]),[1.20,1.10,1.03]);
  }
 }
 if(showPorts)for(const {p} of sockets)g.append(el('circle',{cx:p.x,cy:p.y,r:4.5*s,class:'port connected','data-port-kind':p.kind}));
 if(showCaption)g.append(el('text',{x:0,y:bottom+18*s,'text-anchor':'middle',class:'node-caption'},art.name));return f.state;
}
