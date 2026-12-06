// Phase 04: atelier-only illustrations and deterministic preview effects.
export const CRAFT_ART=Object.freeze({
 saegewerk:{name:'Sägewerk',file:'saegewerk-063.webp',width:320,height:217,duration:4200,inputs:['Rohholz'],outputs:['Bretter'],description:'Asymmetrische Werkhalle mit durchgehendem Stamm. Originales Sägeblatt mit gemaltem Zahnkranz; feine, weich auslaufende Sägestaubwolke.',origin:[149/320,112/217],palette:['#d6a363','#b9864e','#efd1a0']},
 koehlerei:{name:'Köhlerei',file:'koehlerei-063.webp',width:320,height:218,duration:4800,inputs:['Holz'],outputs:['Kohle'],description:'Rauchfreier Meiler ohne Holzstapel. Warme Glut und weich verwirbelter Rauch aus der Öffnung.'},
 steinbruch:{name:'Steinbruch',file:'steinbruch-063.webp',width:320,height:263,duration:4000,inputs:[],outputs:['Feldstein'],description:'Natürliche Felsformationen. Deutlich pendelnde Steinlast mit sanftem Ausklingen und durchgängigen Seilen, keine Partikel.'},
 steinmetz:{name:'Steinmetz',file:'steinmetz-063.webp',width:320,height:254,duration:3800,inputs:['Feldstein'],outputs:['Götzen'],description:'Kleine runde Steinhütte mit handgefertigten Götzen. Warm flackernde Laterne, keine Partikel.'}
});
const clamp=t=>Math.max(0,Math.min(1,t));
const rand=(i,k)=>{const a=Math.sin((i+1)*127.1+k*311.7)*43758.5453;return a-Math.floor(a)};
let serial=0;
export function craftPreviewPhase(ms,duration){const t=clamp(ms/duration);return {t,work:t>=.18&&t<.77,output:t>=.77&&t<.96,phase:t===0||t>=.96?'Idle':t<.18?'Input':t<.77?'Aktivierung':'Output',progress:clamp((t-.18)/.59)}}
export function craftPreviewPorts(type){const a=CRAFT_ART[type];return [...a.inputs.map((label,index)=>({kind:'in',index,label,x:-48,y:0})),...a.outputs.map((label,index)=>({kind:'out',index,label,x:48,y:0}))]}
export function craftPreviewRecipe(type){const a=CRAFT_ART[type];if(type==='koehlerei')return '2 Holz → 1 Kohle · +5 Münzen bei Einlagerung im Lager';return (a.inputs.length?a.inputs.join(' + '):'Natürliche Quelle')+' → '+a.outputs.join(' + ')+' (Entwurf)'}
function channel(el,g,p){const far=p.kind==='in'?-185:185,d=p.kind==='in'?'M'+far+' 0H'+p.x:'M'+p.x+' 0H'+far;for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}));return {start:p.kind==='in'?far:p.x,end:p.kind==='in'?p.x:far}}
function pulse(el,g,line,t){if(t<=0||t>=1)return;const x=line.start+(line.end-line.start)*t,tail=Math.max(line.start,x-28),d='M'+tail+' 0H'+x;for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d,class:cls}));g.append(el('circle',{cx:x,cy:0,r:1.6,class:'impulse-dot'}))}
export function createCraftPreview(el,type,{width=112,bottom=35}={}){
 const a=CRAFT_ART[type],w=width,h=w*a.height/a.width,x=-w/2,y=bottom-h,s=w/a.width;
 const g=el('g',{'data-layer':'craft-preview','pointer-events':'none'}),imageLayer=el('g',{transform:'translate('+x+' '+y+') scale('+s+')','data-layer':'craft-static'}),fx=el('g',{'data-layer':'craft-effects','pointer-events':'none'});
 const href=new URL('../assets/memento/agrar/wood-stone/'+(a.file??type+'.webp'),import.meta.url).href,attrs={href,x:0,y:0,width:a.width,height:a.height,preserveAspectRatio:'none'};
 g.append(el('ellipse',{cx:0,cy:bottom-4,rx:w*.43,ry:6,fill:'#58462c',opacity:.14}),imageLayer);
 const idle=el('image',attrs);imageLayer.append(idle);
 let load=null,blade=null,wheel=null,glow=null,smoke=null,working=null,quarryMask=null,dust=null;
 const asset=file=>new URL('../assets/memento/agrar/wood-stone/'+file,import.meta.url).href;
 if(type==='steinbruch'){
  // Replace only the repaired rectangle, never overlay the old cutout. The remainder of the illustration stays bit-identical.
  const id='quarry-patch-'+(++serial),defs=el('defs'),mask=el('mask',{id,maskUnits:'userSpaceOnUse',x:0,y:0,width:a.width,height:a.height,'mask-type':'luminance'});
  mask.append(el('rect',{x:0,y:0,width:a.width,height:a.height,fill:'white'}),el('rect',{x:153,y:25,width:59,height:80,fill:'black'}));defs.append(mask);imageLayer.append(defs);quarryMask='url(#'+id+')';
  const region={x:153,y:25,width:59,height:80,preserveAspectRatio:'none'};
  working=el('g',{'data-layer':'quarry-working',opacity:0});working.append(el('image',{...region,href:asset('quarry-base064.webp')}));
  load=el('g',{'data-layer':'quarry-load',transform:'rotate(0 184 27)'});
  load.append(el('image',{...region,href:asset('quarry-load064.webp')}));working.append(load);imageLayer.append(working);
 }else{
  if(type==='saegewerk'){
   // Trace the actual visible tooth contour, sampling the approved original art directly.
   // The hidden half is a 180-degree copy of the same pixels; no replacement blade asset.
   const id='saw-face-'+(++serial),defs=el('defs'),clip=el('clipPath',{id,clipPathUnits:'userSpaceOnUse'}),sector=el('clipPath',{id:id+'-original',clipPathUnits:'userSpaceOnUse'});
   clip.append(el('path',{d:'M124 85 H174 V109.1 L124 116.1 Z'}));
   sector.append(el('path',{d:'M128 115.1 L128.2 112.6 Q126.7 111.2 127.9 110.2 L129.3 110 Q131.5 108.4 130.6 106.7 L129.2 104.8 Q129.1 103.4 130.5 103.4 L132.2 104.2 Q134 103.1 133.2 101 L132.4 99.6 Q132.5 98.1 133.9 98.3 L135.3 100 Q137.1 99.8 136.8 97 L136.5 95.4 Q137 93.9 138.4 94.3 L140 96.5 Q141.5 96.6 142.1 93.8 L142.5 92 Q143.3 90.7 144.8 91.2 L145.5 93.5 Q146.4 95 148 92.6 L149.4 90 Q150.3 89.2 151.2 90.2 L151.6 92.8 Q152.4 94.4 154.1 92.8 L155.4 91.7 Q157 91 157 92.8 L156.4 95 Q157 96.6 159 95.2 L160.7 93.9 Q162.3 93.6 162.1 95.3 L161.3 97.9 Q161.8 99 163.6 98 L165.1 97.7 Q166.3 98.1 165.8 99.6 L164.9 101.1 Q165.1 102.7 167 103.1 L168.1 103.3 Q169 104.4 168.1 105.5 L167.3 106.9 Q167.6 108.1 169.6 108.4 L170.1 109.7 Z'}));
   defs.append(clip,sector);imageLayer.append(defs);
   const area=el('g',{'data-layer':'saw-working',opacity:0}),occlusion=el('g',{'clip-path':'url(#'+id+')'});
   area.append(el('image',{href:asset('saw-base064.webp'),x:124,y:85,width:50,height:32,preserveAspectRatio:'none'}));
   const plane=el('g',{transform:'translate(149.2 112.1) scale(21 23)'});
   blade=el('g',{'data-layer':'saw-rotor-with-teeth',transform:'rotate(0)'});
   const originalSector=()=>{const cut=el('g',{'clip-path':'url(#'+id+'-original)'});cut.append(el('image',{...attrs,'data-layer':'original-saw-pixels'}));return cut};
   for(const angle of [180,0]){
    const half=el('g',{transform:'rotate('+angle+')','data-layer':angle?'hidden-half-copy':'visible-original-half'});
    const native=el('g',{transform:'scale('+(1/21)+' '+(1/23)+') translate(-149.2 -112.1)'});
    native.append(originalSector());half.append(native);blade.append(half);
   }
   plane.append(blade);occlusion.append(plane);area.append(occlusion);imageLayer.append(area);wheel={face:area,rotor:blade};
   const did='sawdust-'+(++serial),dd=el('defs'),dg=el('radialGradient',{id:did});
   dg.append(el('stop',{offset:'0%','stop-color':'#e5bf88','stop-opacity':.53}),el('stop',{offset:'45%','stop-color':'#dcb37c','stop-opacity':.28}),el('stop',{offset:'100%','stop-color':'#e7c89b','stop-opacity':0}));dd.append(dg);g.append(dd);dust={fill:'url(#'+did+')'};
  }
  if(type==='koehlerei'||type==='steinmetz'){
   const kiln=type==='koehlerei',id='craft-glow-'+(++serial),defs=el('defs'),gradient=el('radialGradient',{id});
   for(const [offset,color,opacity] of [['0%','#fff0ad',.93],['35%','#ffb742',.75],['72%','#ee6b17',.26],['100%','#ff841a',0]])gradient.append(el('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
   defs.append(gradient);imageLayer.append(defs);
   glow=el('g',{'data-layer':kiln?'coal-glow':'lantern-glow',opacity:0});
   if(kiln){
    const vent=el('clipPath',{id:id+'-vent'});vent.append(el('ellipse',{cx:127,cy:45,rx:14,ry:4}));defs.append(vent);const heat=el('g',{'clip-path':'url(#'+id+'-vent)'});heat.append(el('ellipse',{cx:127,cy:48,rx:15,ry:7,fill:'url(#'+id+')'}));glow.append(heat,el('ellipse',{cx:247,cy:112,rx:15,ry:6,fill:'url(#'+id+')',opacity:.43}));
    // Smoke is a single blended, turbulent volume rather than solid particle circles.
    const sid='kiln-smoke-'+(++serial),sd=el('defs'),grad=el('radialGradient',{id:sid+'-fill',cx:'.43',cy:'.53',r:'.57'});
    for(const [offset,color,opacity] of [['0%','#2b2623',.96],['43%','#39322e',.86],['78%','#5b514a',.42],['100%','#665c55',0]])grad.append(el('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
    const filter=el('filter',{id:sid,filterUnits:'userSpaceOnUse',x:-100,y:-190,width:260,height:240,'color-interpolation-filters':'sRGB'});
    filter.append(el('feTurbulence',{type:'fractalNoise',baseFrequency:'.13 .19',numOctaves:3,seed:19,result:'noise'}),el('feDisplacementMap',{in:'SourceGraphic',in2:'noise',scale:4.2,xChannelSelector:'R',yChannelSelector:'G',result:'billows'}),el('feGaussianBlur',{in:'billows',stdDeviation:.85}));
    sd.append(grad,filter);g.append(sd);smoke={id:sid,sourceX:x+s*127,sourceY:y+s*45};
   }else{
    glow.append(el('ellipse',{cx:123,cy:87,rx:20,ry:23,fill:'url(#'+id+')'}),el('path',{d:'M119 82 L127 82 127 92 119 92Z',fill:'#ffe6a2',opacity:.75}));
   }
   imageLayer.append(glow);
  }
 }
 g.append(fx);return {g,fx,load,blade,wheel,glow,smoke,working,idle,quarryMask,dust,el,type,a,x,y,w,h,s};
}
export function updateCraftPreview(sprite,phase,{showParticles=true,reduced=false}={}){
 const {el,fx,load,blade,wheel,glow,smoke,working,idle,quarryMask,dust,type,a,x,y,w,h,s}=sprite;fx.replaceChildren();const t=phase===null?0:clamp(phase),active=phase!==null&&t>0&&t<1,fade=active?Math.sin(Math.PI*t):0;
 if(load){const angle=active&&!reduced?Math.sin(t*Math.PI*4)*Math.sin(Math.PI*t)*7.2:0,moving=active&&!reduced;load.setAttribute('transform','rotate('+angle+' 184 27)');working.setAttribute('opacity',moving?1:0);idle.setAttribute('mask',moving?quarryMask:'none')}
 if(blade){wheel.face.setAttribute('opacity',active&&!reduced?1:0);blade.setAttribute('transform','rotate('+(active&&!reduced?1440*t*t*(3-2*t):0)+')')}
 if(glow){const flicker=reduced?.7:.65+.18*Math.sin(t*37)+.12*Math.sin(t*79+1.3);glow.setAttribute('opacity',active?fade*flicker:0);}
 // Stone processing intentionally has no particle emission.
 if(!active||type==='steinbruch'||type==='steinmetz'||!showParticles)return;
 const unit=w/112;
 if(type==='koehlerei'){
  // Advect overlapping irregular lobes upward from the chimney opening, expand and dissolve.
  const cloud=el('g',{'data-particle':'smoke','data-layer':'smoke-plume',filter:'url(#'+smoke.id+')',opacity:Math.min(1,fade*2.7)});
  const count=reduced?6:20;
  for(let i=count-1;i>=0;i--){
   const born=i/(count-1)*.62,p=(t-born)/.65;if(p<=0||p>=1)continue;
   const drift=(3*p+18*p*p+Math.sin(p*8+i*.34)*2.5*p)*unit;
   const cx=smoke.sourceX+drift,cy=smoke.sourceY-(2+39*p)*unit;
   const r=(2.7+8.8*p+rand(i,3)*1.6*p)*unit,ry=r*(1.1-.22*p);
   const opacity=Math.min(1,p*12)*(1-p)*(.72+rand(i,4)*.22);
   const d='M-1 .04 C-1.10 -.45 -.65 -.88 -.30 -.80 C-.13 -1.13 .43 -1.05 .56 -.75 C1 -.75 1.17 -.23 .92 .02 C1.13 .44 .68 .93 .31 .82 C-.01 1.17 -.53 .92 -.64 .65 C-1.04 .63 -1.2 .22 -1 .04Z';
   cloud.append(el('path',{d,transform:'translate('+cx+' '+cy+') rotate('+(i*29+12*p)+') scale('+r+' '+ry+')',fill:'url(#'+smoke.id+'-fill)',opacity}));
  }
  if(cloud.children.length>0)fx.append(cloud);
  return;
 }
 const ox=x+w*a.origin[0],oy=y+h*a.origin[1],cloud=el('g',{'data-particle':'saw-dust','data-layer':'sawdust-plume',opacity:fade});
 // Fine suspended dust follows a tapered stream, expands and fades. No thick outlined chips.
 for(let i=11;i>=0;i--){
  const born=.10+i*.052,p=(t-born)/.39;if(p<=0||p>=1)continue;
  const r=rand(i,3),v=rand(i,4),px=ox+s*(4+22*p),py=oy+s*(2+3*p+18*p*p),size=s*(2+7*p);
  cloud.append(el('ellipse',{cx:px,cy:py,rx:size*1.35,ry:size*.78,fill:dust.fill,opacity:Math.sin(Math.PI*p)*(.48+r*.24),'data-layer':'dust-haze'}));
 }
 const count=reduced?24:100;
 for(let i=0;i<count;i++){
  const p=(t-(.08+rand(i,1)*.66))/(.18+rand(i,2)*.25);if(p<=0||p>=1)continue;
  const r=rand(i,3),v=rand(i,4),j=rand(i,5),spread=(r-.5)*(3+11*p);
  const px=ox+s*(spread+(6+v*22)*p),py=oy+s*(-(1+v*8)*p+(12+j*23)*p*p+(r-.5)*5*p),size=s*(.17+.47*rand(i,6)),op=Math.sin(Math.PI*p)*(.26+.52*j);
  cloud.append(el('ellipse',{cx:px,cy:py,rx:size,ry:size*.70,fill:a.palette[i%3],opacity:op,'data-layer':'fine-dust'}));
 }
 if(cloud.children.length)fx.append(cloud);
}

export function drawCraftArt({el,g,type,time,showPorts=true,showStrands=true,showParticles=true,reduced=false}){
 const a=CRAFT_ART[type],p=craftPreviewPhase(time,a.duration),ports=craftPreviewPorts(type);
 if(showStrands)for(const port of ports){const line=channel(el,g,port);if(!reduced){if(port.kind==='in'&&p.t>0&&p.t<.18)pulse(el,g,line,p.t/.18);if(port.kind==='out'&&p.output)pulse(el,g,line,(p.t-.77)/.19)}}
 const sprite=createCraftPreview(el,type);g.append(sprite.g);updateCraftPreview(sprite,p.work?(reduced?.5:p.progress):null,{showParticles,reduced});
 if(showPorts)for(const port of ports){const c=el('circle',{cx:port.x,cy:port.y,r:4.7,class:'port connected','aria-label':port.label});c.append(el('title',{},port.label));g.append(c)}
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},a.name));
 return p.phase+(p.work?' · '+a.description:p.output?' · '+a.outputs.join(' + '):'');
}
