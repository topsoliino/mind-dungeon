// Phase 09: military illustrations and localized, deterministic atelier activation effects.
export const MILITARY_ART=Object.freeze({
 bergkaserne:{name:'Bergkaserne',file:'bergkaserne-v3.webp',unit:'Kampfzwerg',duration:3400,description:'Felsenkaserne mit Schmiedehof. Schmiedeglut, Funken und aufsteigender Kaminrauch.'},
 waldkaserne:{name:'Waldkaserne',file:'waldkaserne.webp',unit:'Elfenmagier',duration:3400,description:'In einen alten Baum eingebettete Magierwarte. Magischer Lichtimpuls und feine schwebende Lichtteilchen.'},
 gefaengniskaserne:{name:'Gefängniskaserne',file:'gefaengniskaserne.webp',unit:'Troll',duration:3400,description:'Befestigter Gefängnishof. Das Gitter hebt sich zur Entsendung und schließt anschließend.'}
});
const previews=new Map();
export function setMilitaryPreviewFiles(files){for(const f of files){const entry=Object.entries(MILITARY_ART).find(([id,a])=>a.file===f.name||id+'.webp'===f.name);if(!entry||!f.type.startsWith('image/'))continue;const [id]=entry;if(previews.has(id))URL.revokeObjectURL(previews.get(id));previews.set(id,URL.createObjectURL(f))}}
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)},bell=t=>Math.sin(Math.PI*clamp(t)),mix=(a,b,t)=>a+(b-a)*t;
let serial=0;
export function militaryFrame(type,time=0){const duration=MILITARY_ART[type].duration,t=Math.max(0,Math.min(duration,Number.isFinite(time)?time:0)),p=clamp((t-450)/2200),gate=ease((t-630)/560)*(1-ease((t-2040)/570));return {t,p,gate,active:t>450&&t<2650,state:t===0||t===duration?'Idle':t<450?'Input · Wasserzufluss':t<2650?'Aktivierung · '+MILITARY_ART[type].unit+' wird entsendet':'Output · Wasserimpuls'}}
function line(el,g,a,b,classes){for(const cls of classes)g.append(el('path',{d:`M${a.x} ${a.y} L${b.x} ${b.y}`,class:cls}))}
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const at=k=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)});line(el,g,at(Math.max(0,t-.24)),at(t),['water-flow','water-reflection'])}
// The same approved HD image is used in both game and atelier. Local previews never leak into gameplay.
export function militaryImageAttrs(type,{width=94,bottom=38,game=false}={}){
 const art=MILITARY_ART[type];return {x:-width/2,y:bottom-width,width,height:width,href:(!game&&previews.get(type))||new URL('../assets/memento/agrar/military/'+art.file+'?v=139',import.meta.url).href,preserveAspectRatio:'xMidYMid meet','pointer-events':'none'};
}
export function drawMilitaryArt({el,g,type,ports=[],time=0,showPorts=true,showStrands=true,showParticles=true,showCaption=true,showImage=true,game=false,reduced=false,width=94,bottom=38,renderId=null}){
 const art=MILITARY_ART[type],f=militaryFrame(type,time),{t}=f,p=f.p,s=width/94,x=-width/2,y=bottom-width,point=(u,v)=>({x:x+u*width,y:y+v*width}),uid=renderId??('military-'+(++serial)),defs=el('defs');
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8*s,y:dy*8*s},outside:{x:dx*132*s,y:dy*112*s}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line']);if(!reduced){if(p.kind==='in'&&t<450)pulse(el,g,outside,inside,t/450);if(p.kind==='out'&&t>=2650)pulse(el,g,inside,outside,(t-2650)/750)}}
 g.append(defs);
 const attrs=militaryImageAttrs(type,{width,bottom,game});
 if(showImage){const img=el('image',{...attrs,'data-layer':'military-art'}),missing=el('text',{x:0,y:0,'text-anchor':'middle',class:'node-caption',visibility:'hidden'},'Bilddatei fehlt · WebP laden');img.addEventListener?.('error',()=>missing.setAttribute('visibility','visible'),{once:true});g.append(img,missing);}
 const gradient=(name,color)=>{const id=uid+'-'+name,gr=el('radialGradient',{id});for(const [offset,opacity] of [['0%',.84],['38%',.36],['100%',0]])gr.append(el('stop',{offset,'stop-color':color,'stop-opacity':opacity}));defs.append(gr);return 'url(#'+id+')'};
 const warm=gradient('warm','#ffd399'),smoke=gradient('smoke','#b9ac96'),magic=gradient('magic','#d8e6ab'),dust=gradient('dust','#c3ab84');
 const ellipse=(u,v,rx,ry,fill,opacity,layer)=>{const q=point(u,v);g.append(el('ellipse',{cx:q.x,cy:q.y,rx:rx*s,ry:ry*s,fill,opacity,'data-layer':layer,'pointer-events':'none'}))};
 if(f.active){
  const a=bell(p);
  if(type==='bergkaserne'){
   const flicker=.65+.35*Math.sin(p*47)**2;
   ellipse(.745,.55,10,7,warm,a*flicker*.9,'forge-glow');
   ellipse(.60,.345,3.8,5,warm,a*.24,'window-glow');
   if(showParticles&&!reduced){
    for(let i=0;i<17;i++){const q=(p-.07-(i%6)*.105)/(.30+(i%3)*.035);if(q<=0||q>=1)continue;const u=.745+(.045+.10*(i%4)/3)*Math.cos(i*2.39996)*q,v=.55-.20*q+.065*q*q,r=(.36+(i%4)*.16)*s,z=point(u,v);g.append(el('path',{d:`M${z.x-r*.65} ${z.y+r}L${z.x+r*.65} ${z.y-r}`,stroke:i%3===0?'#ffe9b0':'#d99b58','stroke-width':r,'stroke-linecap':'round',opacity:bell(q)*a,'data-layer':'forge-spark'}))}
    for(let i=0;i<9;i++){const q=(p-i*.071)/.58;if(q<=0||q>=1)continue;ellipse(.723+.13*q+.014*Math.sin(i+q*7),.253-.26*q,2.4+5.0*q,2.7+4.4*q,smoke,bell(q)*.55,'chimney-smoke')}
   }
  }else if(type==='waldkaserne'){
   const wave=.65+.35*Math.sin(p*Math.PI*4)**2;
   ellipse(.39,.52,11,15,magic,a*wave*.86,'mage-door-light');
   ellipse(.54,.65,19,5,magic,a*.43,'mage-courtyard-light');
   if(showParticles&&!reduced)for(let i=0;i<18;i++){const q=(p-.02-(i%9)*.053)/.51;if(q<=0||q>=1)continue;const angle=i*2.39996+q*4.6,u=.42+(.055+.14*q)*Math.cos(angle)+.09*q,v=.55-.23*q+Math.sin(angle)*(.026+.025*q),r=(.35+.25*(i%4))*s,z=point(u,v);g.append(el('circle',{cx:z.x,cy:z.y,r:r*3,fill:magic,opacity:bell(q)*.8,'data-layer':'mage-mote-halo'}),el('circle',{cx:z.x,cy:z.y,r,fill:i%3===0?'#f8e6b5':'#e1ebbe',opacity:bell(q)*.95,'data-layer':'mage-mote'}))}
  }else if(type==='gefaengniskaserne'){
   // Nested clips: the original painted lattice is moved only inside the arch.
   // The unmoving stone surround is never part of the animation layer.
   const gateId=uid+'-gate',clip=el('clipPath',{id:gateId,clipPathUnits:'userSpaceOnUse'}),a0=point(.395,.676),a1=point(.386,.490),a2=point(.393,.423),a3=point(.450,.398),a4=point(.510,.431),a5=point(.521,.479),a6=point(.520,.639),path=`M${a0.x} ${a0.y}L${a1.x} ${a1.y}Q${a2.x} ${a2.y} ${a3.x} ${a3.y}Q${a4.x} ${a4.y} ${a5.x} ${a5.y}L${a6.x} ${a6.y}Z`;
   clip.append(el('path',{d:path}));defs.append(clip);
   if(f.gate>.001){
    const light=el('linearGradient',{id:uid+'-inside',x1:'0%',y1:'0%',x2:'0%',y2:'100%'});light.append(el('stop',{offset:'0%','stop-color':'#302a25'}),el('stop',{offset:'67%','stop-color':'#554031'}),el('stop',{offset:'100%','stop-color':'#a17a4f'}));defs.append(light);
    const aperture=el('g',{'clip-path':'url(#'+gateId+')','data-layer':'prison-aperture'});aperture.append(el('path',{d:path,fill:'url(#'+uid+'-inside)'}));
    const lifted=el('g',{transform:`translate(0 ${-width*.225*f.gate})`,'data-layer':'moving-prison-gate'}),cut=el('g',{'clip-path':'url(#'+gateId+')'});cut.append(el('image',attrs));lifted.append(cut);aperture.append(lifted);g.append(aperture);
   }
   if(showParticles&&!reduced)for(let i=0;i<10;i++){const q=(t-2490-i*13)/410;if(q<=0||q>=1)continue;ellipse(.455+Math.cos(i*2.4)*.075*q,.665-.025*Math.sin(Math.PI*q)+.033*q,1.4+3*q,1+2*q,dust,bell(q)*.63,'gate-dust')}
  }
 }
 if(showPorts)for(const {p} of sockets)g.append(el('circle',{cx:p.x,cy:p.y,r:4.5*s,class:'port connected','data-port-kind':p.kind}));
 if(showCaption)g.append(el('text',{x:0,y:bottom+18*s,'text-anchor':'middle',class:'node-caption'},art.name));
 return f.state;
}
