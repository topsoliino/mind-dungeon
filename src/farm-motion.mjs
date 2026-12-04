// Atelier-only phase 03 motion study. Native painted textures; fixed orthographic wheel planes.
export const FARM_MOTION=Object.freeze({
 dreschwerk:{name:'Dreschwerk',file:'dreschwerk-classic059.webp',width:320,height:320,duration:4500,description:'Ruhig anlaufendes Schwungrad; Stroh gleitet aus dem Schacht, Körner fallen aus dem Auslauf in die Holzkiste.',wheel:{file:'dreschwerk-classic059-rig.webp',box:[174,104,75,90],center:[215.4,148],r:[24,34.6],tilt:9,turns:2}},
 saatgutsortierer:{name:'Saatgutreiniger',file:'saatgutsortierer-character.webp',width:320,height:258,duration:4200,description:'Originale Handkurbel mit umlaufendem Griff; Körner wandern über das Sieb und in die Lade.',wheel:{box:[175,72,81,73],center:[204.5,105.5],r:[15.4,19.5],tilt:12,turns:1,grip:[219.5,125]}},
 kornmuehle:{name:'Kornmühle',file:'kornmuehle-character.webp',width:320,height:286,duration:4400,description:'Texturiertes Mühlrad mit festem Achsträger; Mehl fließt entlang der Rinne in den Sack.',wheel:{box:[205,65,73,113],center:[246.5,117],r:[22,42],tilt:7,turns:1}},
 backofen:{name:'Backofen',file:'backofen-character.webp',width:320,height:281,duration:4800,description:'Warmes Feuer hinter den Broten und weich aufsteigender, sich verflüchtigender Schornsteinrauch.'}
});
const clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const rand=(i,k)=>{const a=Math.sin((i+1)*127.1+k*311.7)*43758.5453;return a-Math.floor(a)};
const uri=file=>new URL('../assets/memento/agrar/farming/'+file,import.meta.url).href;
let serial=0;
export function wheelMatrix(w,deg){
 const [cx,cy]=w.center,[rx,ry]=w.r,tilt=w.tilt*Math.PI/180,a=deg*Math.PI/180,c=Math.cos(tilt),s=Math.sin(tilt),ca=Math.cos(a),sa=Math.sin(a);
 const p=rx/ry,q=ry/rx;
 const A=ca+(p-q)*sa*c*s,B=sa*(q*c*c+p*s*s),C=-sa*(p*c*c+q*s*s),D=ca+(q-p)*sa*c*s;
 return [A,B,C,D,cx-A*cx-C*cy,cy-B*cx-D*cy];
}
const transform=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
function atlasCell(el,type,w,i){const [x,y,cw,ch]=w.box,cell=el('svg',{x,y,width:cw,height:ch,viewBox:(i*cw)+' 0 '+cw+' '+ch,overflow:'hidden','data-part':i});cell.append(el('image',{href:uri(w.file??type+'-rig.webp'),x:0,y:0,width:cw*5,height:ch,preserveAspectRatio:'none'}));return cell;}
export function createFarmMotion(el,type){
 const a=FARM_MOTION[type],id='farm-motion-'+(++serial),g=el('g',{'pointer-events':'none','data-motion':type}),parts=el('g',{'data-layer':'material-flow'}),smoke=el('g',{'data-layer':'chimney-smoke'});let rotor=null,arm=null,grip=null,fire=null;
 g.append(el('image',{href:uri(a.file),width:a.width,height:a.height,x:0,y:0}));
 if(a.wheel){const w=a.wheel;g.append(atlasCell(el,type,w,0));rotor=el('g',{'data-layer':'painted-rotor'});rotor.append(atlasCell(el,type,w,1));g.append(rotor);
  if(w.grip){arm=el('g',{'data-layer':'painted-crank'});arm.append(atlasCell(el,type,w,3));g.append(arm);}
  g.append(atlasCell(el,type,w,2));if(w.grip){grip=el('g',{'data-layer':'painted-handle'});grip.append(atlasCell(el,type,w,4));g.append(grip);}
 }
 if(type==='backofen'){
  const defs=el('defs'),clip=el('clipPath',{id:id+'-mouth'});clip.append(el('path',{d:'M148 128 Q149 106 162 103 Q181 94 197 109 Q206 117 208 132 L197 128 Q185 125 181 131 Q162 120 148 132Z'}));
  const warm=el('radialGradient',{id:id+'-fire',cx:'.54',cy:'.66',r:'.57'});for(const [offset,color,opacity] of [['0%','#fff0ad',.94],['28%','#ffc35b',.8],['62%','#e9712d',.38],['100%','#c85a20',0]])warm.append(el('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
  const grad=el('radialGradient',{id:id+'-smoke',cx:'.47',cy:'.48',r:'.57'});for(const [offset,color,opacity] of [['0%','#625b52',.63],['40%','#746e66',.45],['76%','#90887b',.17],['100%','#a69b8a',0]])grad.append(el('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
  const filter=el('filter',{id:id+'-soft',filterUnits:'userSpaceOnUse',x:145,y:-170,width:170,height:205,'color-interpolation-filters':'sRGB'});filter.append(el('feTurbulence',{type:'fractalNoise',baseFrequency:'.055 .09',numOctaves:3,seed:9,result:'noise'}),el('feDisplacementMap',{in:'SourceGraphic',in2:'noise',scale:6.5,xChannelSelector:'R',yChannelSelector:'G',result:'billows'}),el('feGaussianBlur',{in:'billows',stdDeviation:1.55}));defs.append(clip,warm,grad,filter);g.append(defs);
  fire=el('g',{'clip-path':'url(#'+id+'-mouth)','data-layer':'hearth',opacity:0});fire.append(el('ellipse',{cx:181,cy:125,rx:35,ry:27,fill:'url(#'+id+'-fire)'}));g.append(fire);smoke.setAttribute('filter','url(#'+id+'-soft)');
 }
 g.append(parts,smoke);return {a,type,el,g,rotor,arm,grip,parts,smoke,fire,id};
}
const grain=(el,x,y,angle,size,opacity,fill)=>el('ellipse',{cx:x,cy:y,rx:size*.52,ry:size,transform:'rotate('+angle+' '+x+' '+y+')',fill,opacity});
export function updateFarmMotion(s,phase,{reduced=false,showParticles=true}={}){
 const {a,type,el,rotor,arm,grip,parts,smoke,fire,id}=s;parts.replaceChildren();smoke.replaceChildren();const active=phase!==null,t=active?clamp(phase):0,fade=active?smooth(t/.12)*smooth((1-t)/.18):0;
 if(rotor){const w=a.wheel,angle=active&&!reduced?360*w.turns*smooth(t):0,m=wheelMatrix(w,angle),mat='matrix('+m.join(' ')+')';rotor.setAttribute('transform',mat);if(arm)arm.setAttribute('transform',mat);if(grip){const [x,y]=w.grip,[u,v]=transform(m,x,y);grip.setAttribute('transform','translate('+(u-x)+' '+(v-y)+')');}}
 if(fire)fire.setAttribute('opacity',fade*(reduced?.65:.65+.12*Math.sin(t*35)+.10*Math.sin(t*71)));
 if(!active||!showParticles)return;
 if(type==='backofen'){
  // Coherent plume: dark near the flue, expanding and dispersing along the same advected centerline.
  const count=reduced?9:24,life=.65;for(let i=count-1;i>=0;i--){const born=i/(count-1)*.66,p=(t-born)/life;if(p<=0||p>=1)continue;
   const drift=5*p+24*p*p+5*Math.sin(7*p-3*t)*p,cx=210+drift,cy=9-94*p,r=4+15*p,ry=r*(1.16-.24*p),o=smooth(p/.085)*smooth((1-p)/.45)*fade*.68;
   const d='M-1 .08 C-1.10 -.42 -.72 -.89 -.28 -.8 C-.1 -1.12 .46 -1.08 .64 -.79 C1 -.7 1.14 -.18 .91 .12 C1.08 .52 .57 .98 .23 .83 C-.18 1.05 -.59 .86 -.72 .59 C-1.1 .54 -1.17 .22 -1 .08Z';smoke.append(el('path',{d,transform:'translate('+cx+' '+cy+') rotate('+(i*29+12*p)+') scale('+r+' '+ry+')',fill:'url(#'+id+'-smoke)',opacity:o,'data-particle':'smoke'}));
  }return;
 }
 const count=reduced?10:34;for(let i=0;i<count;i++){
  const p=(t-(.12+rand(i,1)*.54))/(.19+rand(i,2)*.14);if(p<0||p>1)continue;const r=rand(i,3)-.5,v=rand(i,4),op=fade*smooth(p/.12)*smooth((1-p)/.15),fall=p*p;
  if(type==='dreschwerk'){
   if(i%3===0){const x=251+r*9+12*p,y=186+14*p+10*fall;parts.append(el('path',{d:'M'+x+' '+y+'q'+(3+v*5)+' '+(4+v*5)+' '+(8+v*8)+' '+(12+v*8),stroke:['#bd8e42','#e2c36e','#cfa557'][i%3],fill:'none','stroke-width':.85+v*.5,'stroke-linecap':'round',opacity:op}));}
   else{const x=184+r*7+7*p,y=207+22*fall;const kernel=grain(el,x,y,20+i*37+p*150,.85+v*.55,op,'#cfa95d');kernel.setAttribute('data-particle','grain');parts.append(kernel);}
  }else if(type==='saatgutsortierer'){
   const x=145-49*p+r*20,y=66+61*p+2*Math.sin(p*22+i);parts.append(grain(el,x,y,i*37+p*90,1.1+v*.5,op,i%3?'#d9b670':'#f0d99c'));
   if(i%3===0&&p>.6){const f=(p-.6)/.4;parts.append(grain(el,100-9*f+r*10,137+27*f*f,i*57,1.05,op,'#d7ad64'));}
  }else{const x=183+33*p+r*6,y=153+31*p+7*fall;parts.append(el('circle',{cx:x,cy:y,r:1.0+v*.6,fill:i%3?'#eee0c4':'#fff4dd',opacity:op*.82}));}
 }
}
function channel(el,g,d){for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}));}
function pulse(el,g,d,t){if(t<=0||t>=1)return;const path=el('path',{d,fill:'none',stroke:'none'});g.append(path);const len=path.getTotalLength(),head=len*t,tail=Math.max(0,head-32),pts=Array.from({length:15},(_,i)=>path.getPointAtLength(tail+(head-tail)*i/14)),line=pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d:line,class:cls}));}
export function drawFarmMotion({el,g,type,time,ports=[],showPorts=true,showStrands=true,showParticles=true,reduced=false,portNames={}}){
 const a=FARM_MOTION[type],t=clamp(time/a.duration),work=t>=.13&&t<.87,output=t>=.87&&t<.99;
 if(showStrands)for(const p of ports){const {x,y}=p,far=Math.abs(x)>Math.abs(y)?{x:Math.sign(x||1)*185,y}:{x,y:Math.sign(y||1)*108},d=p.kind==='in'?'M'+far.x+' '+far.y+'L'+x+' '+y:'M'+x+' '+y+'L'+far.x+' '+far.y;channel(el,g,d);if(!reduced){if(p.kind==='in'&&t>0&&t<.13)pulse(el,g,d,t/.13);if(p.kind==='out'&&output)pulse(el,g,d,(t-.87)/.12);}}
 const w=112,h=w*a.height/a.width,local=el('g',{transform:'translate('+(-w/2)+' '+(35-h)+') scale('+(w/a.width)+')'});g.append(local);const s=createFarmMotion(el,type);local.append(s.g);updateFarmMotion(s,work?(reduced?.5:(t-.13)/.74):null,{reduced,showParticles});
 if(showPorts)for(const p of ports){const label=portNames[p.kind]?.[p.index]??'Verbindungspunkt',c=el('circle',{cx:p.x,cy:p.y,r:4.7,class:'port connected','aria-label':label});c.append(el('title',{},label));g.append(c);}
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},a.name));return t===0||t>=.99?'Idle · Ruhe':t<.13?'Input · Ressourcen treffen ein':work?'Aktivierung · '+a.description:'Output · Ressourcen fließen ab';
}