// Phase 04: atelier-only illustrations and deterministic preview effects.
export const CRAFT_ART=Object.freeze({
 saegewerk:{name:'Sägewerk',width:300,height:267,duration:2800,inputs:['Rohholz'],outputs:['Bretter'],description:'Blaues Schieferdach, Wasserrad und Kreissäge. Langsam drehendes Wasserrad, Wasserreflexe, Sägeblattreflexe und Holzspäne.',origin:[.73,.53],palette:['#e9b568','#b77b35','#f8d699']},
 koehlerei:{name:'Köhlerei',file:'koehlerei-classic.webp',width:320,height:304,duration:4200,inputs:['Rohholz'],outputs:['Holzkohle'],description:'Handgezeichnete Messingkuppel, natürlich gemaserte Holzschnittflächen, glühende Kohlen und weich verwirbelter Schornsteinrauch.',origin:[.70,.59],palette:['#39332f','#514943','#292726']},
 steinbruch:{name:'Steinbruch',width:300,height:273,duration:3000,inputs:[],outputs:['Feldstein'],description:'Türkisfarbenes Tuch, violette Blüten und Kran. Pendelnde Steinlast mit durchgängigen Kranseilen, ohne Partikel.',origin:[.87,.37],palette:['#a49d92','#d1c8b7','#777b77']},
 steinmetz:{name:'Steinmetz',width:287,height:275,duration:2900,inputs:['Feldstein'],outputs:['Werkstein'],description:'Terrakottadach, violetter Blauregen und Werkbank. Warm aufflackernde Laterne, ohne Partikel.',origin:[.52,.62],palette:['#e1d7c6','#b0a698','#f6e8d1']}
});
const clamp=t=>Math.max(0,Math.min(1,t));
const rand=(i,k)=>{const a=Math.sin((i+1)*127.1+k*311.7)*43758.5453;return a-Math.floor(a)};
let serial=0;
export function craftPreviewPhase(ms,duration){const t=clamp(ms/duration);return {t,work:t>=.18&&t<.77,output:t>=.77&&t<.96,phase:t===0||t>=.96?'Idle':t<.18?'Input':t<.77?'Aktivierung':'Output',progress:clamp((t-.18)/.59)}}
export function craftPreviewPorts(type){const a=CRAFT_ART[type];return [...a.inputs.map((label,index)=>({kind:'in',index,label,x:-48,y:0})),...a.outputs.map((label,index)=>({kind:'out',index,label,x:48,y:0}))]}
export function craftPreviewRecipe(type){const a=CRAFT_ART[type];return (a.inputs.length?a.inputs.join(' + '):'Natürliche Quelle')+' → '+a.outputs.join(' + ')+' (Entwurf)'}
function channel(el,g,p){const far=p.kind==='in'?-185:185,d=p.kind==='in'?'M'+far+' 0H'+p.x:'M'+p.x+' 0H'+far;for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}));return {start:p.kind==='in'?far:p.x,end:p.kind==='in'?p.x:far}}
function pulse(el,g,line,t){if(t<=0||t>=1)return;const x=line.start+(line.end-line.start)*t,tail=Math.max(line.start,x-28),d='M'+tail+' 0H'+x;for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d,class:cls}));g.append(el('circle',{cx:x,cy:0,r:1.6,class:'impulse-dot'}))}
export function createCraftPreview(el,type,{width=112,bottom=35}={}){
 const a=CRAFT_ART[type],w=width,h=w*a.height/a.width,x=-w/2,y=bottom-h,s=w/a.width;
 const g=el('g',{'data-layer':'craft-preview','pointer-events':'none'}),imageLayer=el('g',{transform:'translate('+x+' '+y+') scale('+s+')','data-layer':'craft-static'}),fx=el('g',{'data-layer':'craft-effects','pointer-events':'none'});
 const href=new URL('../assets/memento/agrar/wood-stone/'+(a.file??type+'.webp'),import.meta.url).href,attrs={href,x:0,y:0,width:a.width,height:a.height,preserveAspectRatio:'none'};
 g.append(el('ellipse',{cx:0,cy:bottom-4,rx:w*.43,ry:6,fill:'#58462c',opacity:.14}),imageLayer);
 let load=null,blade=null,wheel=null,glow=null,smoke=null;
 if(type==='steinbruch'){
  // All pixels in this region belong to the isolated hanging load or transparent air.
  // The crane, hook above y=40, wagon and ground are outside the cutout.
  const id='quarry-'+(++serial),defs=el('defs'),mask=el('mask',{id:id+'-base',maskUnits:'userSpaceOnUse',x:0,y:0,width:a.width,height:a.height,'mask-type':'luminance'}),clip=el('clipPath',{id:id+'-load',clipPathUnits:'userSpaceOnUse'});
  const region={x:229,y:40,width:67,height:81};
  mask.append(el('rect',{x:0,y:0,width:a.width,height:a.height,fill:'white'}),el('rect',{...region,fill:'black'}));clip.append(el('rect',region));defs.append(mask,clip);imageLayer.append(defs,el('image',{...attrs,mask:'url(#'+id+'-base)'}));
  load=el('g',{'data-layer':'quarry-load',transform:'rotate(0 260 40)'});load.append(el('image',{...attrs,'clip-path':'url(#'+id+'-load)'}));
  // Continuous ropes share the pivot of the load, including the previously missing right segment.
  for(const d of ['M260 39 Q254 55 241 81','M260 39 Q270 56 283 81','M260 39 Q260 62 258 82']){
   load.append(el('path',{d,fill:'none',stroke:'#49321e','stroke-width':2.65,'stroke-linecap':'round','data-layer':'crane-rope'}),el('path',{d,fill:'none',stroke:'#bb8b4e','stroke-width':1.65,'stroke-linecap':'round'}),el('path',{d,fill:'none',stroke:'#ecd09a','stroke-width':.55,'stroke-dasharray':'1.4 2.2','stroke-linecap':'round'}));
  }
  imageLayer.append(load);
 }else{
  imageLayer.append(el('image',attrs));
  if(type==='saegewerk'){
   // Stationary occlusion mask: only the exposed steel face receives moving highlights.
   const id='saw-face-'+(++serial),defs=el('defs'),clip=el('clipPath',{id});
   clip.append(el('path',{d:'M184 128 Q187 108 202 96 Q219 85 233 96 Q246 107 247 121 L234 126 L226 122 L215 130 L188 138 Z M203 150 L239 143 Q234 161 218 166 Q209 164 203 150Z'}));defs.append(clip);imageLayer.append(defs);
   const area=el('g',{'clip-path':'url(#'+id+')'}),plane=el('g',{transform:'translate(219 131) rotate(13) scale(28 43)'});blade=el('g',{'data-layer':'saw-reflections',opacity:0});
   for(let i=0;i<8;i++){const angle=i*45;blade.append(el('path',{d:'M.25 0 L.93 0',transform:'rotate('+angle+')',stroke:'#fff8e4','stroke-width':.025,'stroke-linecap':'round',opacity:i%2?.32:.60}));}
   plane.append(blade);area.append(plane);imageLayer.append(area);
   // Front wheel face only; original water, rim, axle and foreground timber remain untouched.
   const wid='waterwheel-'+(++serial),wd=el('defs'),wc=el('clipPath',{id:wid});
   wc.append(el('path',{d:'M95 81 Q112 72 120 90 L114 103 L105 108 L98 111 L91 120 L75 126 Q69 112 77 97 Z M70 133 L83 130 L87 141 L83 155 Q72 150 70 133Z', 'clip-rule':'evenodd'}));wd.append(wc);imageLayer.append(wd);
   const wg=el('g',{'clip-path':'url(#'+wid+')',opacity:0,'data-layer':'waterwheel-face'}),wp=el('g',{transform:'translate(104 116) rotate(23) scale(34 49)'});
   wp.append(el('circle',{r:1.04,fill:'#513c29'}));const rotor=el('g',{transform:'rotate(0)','data-layer':'waterwheel-rotor'});
   for(let i=0;i<6;i++){const spoke=el('g',{transform:'rotate('+(i*60+10)+')'});spoke.append(el('path',{d:'M-.085 -.12 L-.12 -.96 L.13 -.96 L.085 -.12Z',fill:'#956238',stroke:'#4d3320','stroke-width':.035}),el('path',{d:'M-.065 -.17 L-.085 -.9',stroke:'#d6a36a','stroke-width':.035,fill:'none'}));rotor.append(spoke);}
   wp.append(rotor);wg.append(wp);imageLayer.append(wg);wheel={face:wg,rotor};
  }
  if(type==='koehlerei'||type==='steinmetz'){
   const kiln=type==='koehlerei',id='craft-glow-'+(++serial),defs=el('defs'),gradient=el('radialGradient',{id});
   for(const [offset,color,opacity] of [['0%','#fff0ad',.93],['35%','#ffb742',.75],['72%','#ee6b17',.26],['100%','#ff841a',0]])gradient.append(el('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
   defs.append(gradient);imageLayer.append(defs);
   glow=el('g',{'data-layer':kiln?'coal-glow':'lantern-glow',opacity:0});
   if(kiln){
    glow.append(el('ellipse',{cx:222,cy:174,rx:17,ry:18,fill:'url(#'+id+')'}));
    for(const [cx,cy,rx,ry] of [[215,178,3,1.5],[221,181,4,1.8],[228,178,3,1.5],[233,181,2.4,1.5]])glow.append(el('ellipse',{cx,cy,rx,ry,fill:'#ff7b26',opacity:.6}));
    // Smoke is a single blended, turbulent volume rather than solid particle circles.
    const sid='kiln-smoke-'+(++serial),sd=el('defs'),grad=el('radialGradient',{id:sid+'-fill',cx:'.43',cy:'.53',r:'.57'});
    for(const [offset,color,opacity] of [['0%','#2b2623',.96],['43%','#39322e',.86],['78%','#5b514a',.42],['100%','#665c55',0]])grad.append(el('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
    const filter=el('filter',{id:sid,filterUnits:'userSpaceOnUse',x:-100,y:-190,width:260,height:240,'color-interpolation-filters':'sRGB'});
    filter.append(el('feTurbulence',{type:'fractalNoise',baseFrequency:'.13 .19',numOctaves:3,seed:19,result:'noise'}),el('feDisplacementMap',{in:'SourceGraphic',in2:'noise',scale:4.2,xChannelSelector:'R',yChannelSelector:'G',result:'billows'}),el('feGaussianBlur',{in:'billows',stdDeviation:.85}));
    sd.append(grad,filter);g.append(sd);smoke={id:sid,sourceX:x+w*.748,sourceY:y+h*.052};
   }else{
    glow.append(el('ellipse',{cx:221,cy:94,rx:19,ry:23,fill:'url(#'+id+')'}),el('path',{d:'M216 88 L225 88 225 98 216 99Z',fill:'#ffe6a2',opacity:.75}));
   }
   imageLayer.append(glow);
  }
 }
 g.append(fx);return {g,fx,load,blade,wheel,glow,smoke,el,type,a,x,y,w,h,s};
}
export function updateCraftPreview(sprite,phase,{showParticles=true,reduced=false}={}){
 const {el,fx,load,blade,wheel,glow,smoke,type,a,x,y,w,h,s}=sprite;fx.replaceChildren();const active=phase!==null,t=active?clamp(phase):0,fade=active?Math.sin(Math.PI*t):0;
 if(load){const angle=active&&!reduced?Math.sin(t*Math.PI*4)*fade*5:0;load.setAttribute('transform','rotate('+angle+' 260 40)')}
 if(blade){blade.setAttribute('opacity',active&&!reduced?fade:0);blade.setAttribute('transform','rotate('+(active&&!reduced?t*1080:0)+')')}
 if(wheel){wheel.face.setAttribute('opacity',active&&!reduced?Math.min(1,t*8,(1-t)*8):0);wheel.rotor.setAttribute('transform','rotate('+(active&&!reduced?60*t*t*(3-2*t):0)+')')}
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
 for(let i=0;i<(reduced?5:14);i++){const p=(t*2+i/14)%1,px=x+w*(.16-.05*p)+Math.sin(i*12)*1.5*unit,py=y+h*(.43+.28*p);fx.append(el('ellipse',{cx:px,cy:py,rx:.55*unit,ry:2.1*unit,fill:i%2?'#e7ffff':'#82cbd9',opacity:fade*.8,'data-particle':'water'}))}
 const ox=x+w*a.origin[0],oy=y+h*a.origin[1];
 for(let i=0;i<(reduced?6:28);i++){
  const p=(t-rand(i,1)*.52)/(.35+rand(i,2)*.14);if(p<=0||p>=1)continue;
  const r=rand(i,3),v=rand(i,4),side=i%2?1:-1,arch=Math.sin(Math.PI*p),px=ox+((r-.5)*8+side*(4+v*15)*p)*unit,py=oy+(-arch*(5+r*14)+4*p)*unit,size=(.65+rand(i,5)*1.2)*unit;
  const chip=el('g',{transform:'translate('+px+' '+py+') rotate('+(i*37+side*p*190)+') scale('+size+')',opacity:Math.min(1,arch*1.6)*.88,'data-particle':'wood-chip'});
  chip.append(el('path',{d:'M-.65 -2.3 Q1 -.9 .65 1.8 L-.8 2.2 -.95 -.2Z',fill:a.palette[i%3],stroke:'#976132','stroke-width':.23,'stroke-linejoin':'round'}));fx.append(chip);
 }
}

export function drawCraftArt({el,g,type,time,showPorts=true,showStrands=true,showParticles=true,reduced=false}){
 const a=CRAFT_ART[type],p=craftPreviewPhase(time,a.duration),ports=craftPreviewPorts(type);
 if(showStrands)for(const port of ports){const line=channel(el,g,port);if(!reduced){if(port.kind==='in'&&p.t>0&&p.t<.18)pulse(el,g,line,p.t/.18);if(port.kind==='out'&&p.output)pulse(el,g,line,(p.t-.77)/.19)}}
 const sprite=createCraftPreview(el,type);g.append(sprite.g);updateCraftPreview(sprite,p.work?(reduced?.5:p.progress):null,{showParticles,reduced});
 if(showPorts)for(const port of ports){const c=el('circle',{cx:port.x,cy:port.y,r:4.7,class:'port connected','aria-label':port.label});c.append(el('title',{},port.label));g.append(c)}
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},a.name));
 return p.phase+(p.work?' · '+a.description:p.output?' · '+a.outputs.join(' + '):'');
}
