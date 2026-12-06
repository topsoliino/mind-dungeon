// Phase 05: texture-based animation of the original paintings. Preview only.
export const WOODLAND_ART=Object.freeze({
 kupfermine:{name:'Kupfermine',file:'kupfermine-hd.webp',width:656,height:616,gameFile:'kupfermine-atelier.webp',duration:2600,workStart:440,workEnd:2040,action:'Lore rollt an · Kupfer reflektiert das Licht',description:'Separat freigestellte Lore mit kurzem Schienenruck, ohne verschobene Hintergrundtextur.'},
 hauptstrasse:{name:'Hauptstraße',file:'hauptstrasse-hd.webp',width:656,height:548,gameFile:'hauptstrasse-atelier.webp',duration:2000,workStart:380,workEnd:1520,action:'Licht streicht über den Weg',description:'Weicher Lichtlauf auf dem gemalten Weg; reguläre, drehbare Wasseranschlüsse.'},
 tempel:{name:'Tempel',file:'tempel-hd.webp',width:628,height:656,gameFile:'tempel-atelier.webp',duration:2800,workStart:480,workEnd:2200,action:'Kristall erwacht · Tempellicht breitet sich aus',description:'Kräftiger magischer Lichtimpuls mit zeitversetzt strahlenden Fenstern, Dachkristall und beleuchteter Architektur.'},
 altar:{name:'Altar',file:'altar-hd.webp',width:656,height:648,gameFile:'altar-atelier.webp',duration:2600,workStart:440,workEnd:2040,action:'Lichtschleier steigen aus der Schale',description:'Der gemalte Dunst bewegt sich, Licht wandert über die Runen, Kerzen reagieren.'}
});
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)},bell=t=>Math.sin(Math.PI*clamp(t));
let serial=0;
// A rigid, separately extracted wagon. The two atlas cells contain the reconstructed
// background and the original cart silhouette, rather than a shifted copy of the scene.
export const MINE_CART_RIG=Object.freeze({file:'mine-cart-rig.webp',x:220,y:285,width:167,height:149,atlasWidth:334,sourceWidth:656});
export function mineCartTravel(phase){
 const p=clamp(phase),advance=ease(p/.22)*(1-ease((p-.38)/.36));
 const recoil=p>.74?2*bell((p-.74)/.26)*(1-ease((p-.74)/.26)):0;
 return -9*advance+recoil;
}
function drawMineCart(el,g,x,y,w,phase){
 const rig=MINE_CART_RIG,scale=w/rig.sourceWidth,travel=mineCartTravel(phase);
 if(Math.abs(travel)<.001)return;
 const url=new URL('../assets/memento/agrar/sources/'+rig.file,import.meta.url).href;
 const cell=(name,offset,dx,dy)=>{
  const panel=el('svg',{x:x+rig.x*scale+dx*scale,y:y+rig.y*scale+dy*scale,width:rig.width*scale,height:rig.height*scale,viewBox:offset+' 0 '+rig.width+' '+rig.height,overflow:'hidden','pointer-events':'none','data-layer':name});
  panel.append(el('image',{href:url,x:0,y:0,width:rig.atlasWidth,height:rig.height,preserveAspectRatio:'none'}));return panel;
 };
 g.append(cell('mine-cart-background',0,0,0),cell('mine-cart',rig.width,travel,-travel*.56));
}
export function woodlandFrame(type,ms){const a=WOODLAND_ART[type],t=Math.max(0,Math.min(a.duration,Number.isFinite(ms)?ms:0)),phase=clamp((t-a.workStart)/(a.workEnd-a.workStart));return {t,phase,active:t>a.workStart&&t<a.workEnd,state:t===0||t===a.duration?'Idle':t<a.workStart?'Input · Wasserzufluss':t<a.workEnd?'Aktivierung · '+a.action:'Output · Wasserimpuls'}}
// Same opposite, cardinal sockets as a warehouse. Art remains upright on all rotations.
export function woodlandPorts(type,rotation=0,half=36){const d=[[-half,0],[0,-half],[half,0],[0,half]],i=((Math.round(rotation/90)%4)+4)%4;return ['in','out'].map((kind,j)=>{const [x,y]=d[(i+2*j)%4];return {x,y,kind,index:0}})}
const line=(el,g,a,b,classes)=>{for(const cls of classes)g.append(el('path',{d:'M'+a.x+' '+a.y+' L'+b.x+' '+b.y,class:cls}))};
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const p=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,p(Math.max(0,t-.24)),p(t),['water-flow','water-reflection'])}
export function drawWoodlandArt({el,g,type,time=0,ports=woodlandPorts(type),showPorts=true,showStrands=true,showParticles=true,reduced=false,width=104,bottom=35}){
 const art=WOODLAND_ART[type],f=woodlandFrame(type,time),w=width,h=w*art.height/art.width,x=-w/2,y=bottom-h,s=w/104,point=(u,v)=>({x:x+w*u,y:y+h*v});
 const t=f.t,p=reduced?.5:f.phase,a=f.active?bell(p):0,uid='woodland-'+(++serial);
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8*s,y:dy*8*s},outside:{x:dx*132*s,y:dy*112*s}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line']);if(!reduced){if(p.kind==='in'&&t<art.workStart)pulse(el,g,outside,inside,t/art.workStart);if(p.kind==='out'&&t>=art.workEnd)pulse(el,g,inside,outside,(t-art.workEnd)/(art.duration-art.workEnd))}}
 g.append(el('ellipse',{cx:0,cy:bottom-4*s,rx:46*s,ry:7*s,fill:'#58462c',opacity:.14,'pointer-events':'none'}));
 const href=new URL('../assets/memento/agrar/sources/'+art.file,import.meta.url).href,attrs={href,x,y,width:w,height:h,preserveAspectRatio:'none','pointer-events':'none'};
 // Never cut a hole in the painting; every animated layer is softly blended original pixels.
 g.append(el('image',{...attrs,'data-layer':'woodland-art'}));
 if(a>0){const defs=el('defs'),gradient=el('radialGradient',{id:uid+'-feather'});for(const [offset,op] of [['0%',1],['38%',.98],['70%',.5],['100%',0]])gradient.append(el('stop',{offset,'stop-color':'white','stop-opacity':op}));defs.append(gradient);g.append(defs);let count=0;
  const texture=(name,regions,{dx=0,dy=0,slope=null}={})=>{const id=uid+'-'+(++count),mask=el('mask',{id:id+'-mask',maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:x-10*s,y:y-10*s,width:w+20*s,height:h+20*s});mask.append(el('rect',{x:x-10*s,y:y-10*s,width:w+20*s,height:h+20*s,fill:'black'}));for(const [u,v,rx,ry,opacity,angle=0] of regions){const q=point(u,v);mask.append(el('ellipse',{cx:q.x,cy:q.y,rx:rx*s,ry:ry*s,transform:'rotate('+angle+' '+q.x+' '+q.y+')',fill:'url(#'+uid+'-feather)',opacity:clamp(opacity)}))}defs.append(mask);
   const group=el('g',{mask:'url(#'+id+'-mask)','data-layer':name,'pointer-events':'none'}),image=el('image',{...attrs,transform:'translate('+dx*s+' '+dy*s+')'});
   if(slope){const filter=el('filter',{id:id+'-light',x:'-10%',y:'-10%',width:'120%',height:'120%','color-interpolation-filters':'sRGB'}),transfer=el('feComponentTransfer');for(const [i,c] of ['R','G','B'].entries())transfer.append(el('feFunc'+c,{type:'linear',slope:slope[i],intercept:0}));filter.append(transfer);defs.append(filter);image.setAttribute('filter','url(#'+id+'-light)')}
   group.append(image);g.append(group);
  };
  const warm=(name,regions)=>texture(name,regions,{slope:[1.22,1.14,1.04]});
  const magic=(name,regions)=>texture(name,regions,{slope:[1.12,1.14,1.26]});
  const flick=(freq,offset=0)=>reduced?.8:.78+.13*Math.sin(p*freq+offset)+.06*Math.sin(p*freq*2.7+offset);
  if(type==='kupfermine'){
   if(!reduced)drawMineCart(el,g,x,y,w,p);
   if(showParticles){warm('mine-lantern',[[.60,.39,11,13,a*flick(34)],[.62,.45,14,9,a*.52]]);warm('copper-reflections',[[.46,.18,12,4,a*.85,-37],[.61,.12,7,5,a*.68,-35],[.34,.43,9,5,a*.77,-30],[.46,.55,10,5,a*.62]])}
  }else if(type==='hauptstrasse'){
   if(showParticles){const travel=ease(p);warm('road-light',[[.24+.52*travel,.69-.35*travel,19,7,a*.9,-34],[.24+.52*travel,.69-.35*travel,10,4,a*.62,-34]]);warm('road-lantern',[[.53,.145,7,10,a*flick(25)],[.52,.23,10,8,a*.32]]);magic('road-crystals',[[.24,.34,4,8,a*.36],[.74,.65,6,7,a*.52]])}
  }else if(type==='tempel'){
   if(!reduced)texture('temple-crystal',[[.55,.45,7,9,a*.96]],{dx:.28*Math.sin(p*6)*a,dy:-2.1*a});
   if(showParticles){
    const charge=ease(p/.28)*(1-ease((p-.59)/.41)),left=bell((p-.08)/.88),right=bell((p-.14)/.82),roof=bell((p-.24)/.76);
    // Light spreads from the illuminated original stone and crystal surfaces,
    // with stronger highlights at the source than on the receiving architecture.
    texture('temple-stone-light',[[.47,.52,7,13,charge*.76],[.65,.50,7,13,charge*.73],[.58,.63,18,8,charge*.72],[.56,.44,23,19,charge*.30]],{slope:[1.32,1.26,1.23]});
    texture('temple-windows',[[.285,.52,6,13,left*.96],[.749,.45,6,12,right*.94],[.524,.052,9,13,roof]],{slope:[1.56,1.47,1.69]});
    texture('temple-core',[[.562,.443,14,18,charge],[.56,.52,15,8,charge*.87],[.56,.382,9,10,charge*.67]],{slope:[1.59,1.50,1.73]});
    // A soft, localized bloom at the already painted light sources; no hard outline.
    const bloom=el('radialGradient',{id:uid+'-bloom'});
    for(const [offset,opacity] of [['0%',.62],['32%',.34],['72%',.09],['100%',0]])bloom.append(el('stop',{offset,'stop-color':'#fff2ff','stop-opacity':opacity}));
    defs.append(bloom);
    for(const [u,v,rx,ry,opacity] of [[.562,.443,12,15,charge*.9],[.285,.52,5,10,left*.35],[.749,.45,5,9,right*.35],[.524,.052,8,11,roof*.6]]){
     const q=point(u,v);g.append(el('ellipse',{cx:q.x,cy:q.y,rx:rx*s,ry:ry*s,fill:'url(#'+uid+'-bloom)',opacity,'pointer-events':'none','data-layer':'temple-bloom'}));
    }
   }
  }else{
   if(!reduced){texture('altar-wisp',[[.49,.18,10,14,a*.9],[.50,.25,9,7,a*.7]],{dx:1.2*Math.sin(p*Math.PI*2)*a,dy:-2.2*a})}
   if(showParticles){magic('altar-bowl',[[.49,.26,12,8,a*.95],[.49,.15,9,14,a*.65]]);magic('altar-runes',[[.50,.38,23,7,bell((p-.13)/.87)*.82],[.50,.56,7,10,bell((p-.25)/.75)*.68]]);warm('altar-candles',[[.265,.52,7,10,a*flick(43)],[.735,.48,7,10,a*flick(39,2)]]);magic('altar-crystals',[[.15,.46,7,10,a*.4],[.83,.56,8,11,a*.52]])}
  }
 }
 if(showPorts)for(const {p} of sockets)g.append(el('circle',{cx:p.x,cy:p.y,r:4.5*s,class:'port connected','data-port-kind':p.kind}));
 g.append(el('text',{x:0,y:bottom+18*s,'text-anchor':'middle',class:'node-caption'},art.name));return f.state;
}
