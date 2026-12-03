// Shared phase 03 illustration layer. No production state is modified here.
import {FARM_RECIPES,resourceName,farmPorts} from './farm-recipes.mjs';
export const FARM_ART=Object.freeze({
 acker:{width:276,height:210,frames:3,file:'acker-stages.webp',effect:'field',duration:3200,description:'Bewässerung, Keimung, reife Ähren und Erntepartikel.'},
 dreschwerk:{width:300,height:242,file:'dreschwerk.webp',effect:'thresh',duration:2600,wheel:[.337,.435,.103,.155],description:'Rotierendes Schwungrad, Dreschbewegung, Getreide und Spreu.'},
 saatgutsortierer:{width:270,height:245,file:'saatgutsortierer.webp',effect:'sort',duration:2500,wheel:[.75,.315,.095,.145],description:'Schwungrad und goldene, über das Sieb rieselnde Körner.'},
 kornmuehle:{width:267,height:245,file:'kornmuehle.webp',effect:'mill',duration:2600,description:'Bewegte Mahlsteinmarkierungen, rieselndes Mehl und feiner Mehlstaub.'},
 backofen:{width:283,height:245,file:'backofen.webp',effect:'oven',duration:2900,description:'Pulsierendes Ofenlicht, Funken, Wärme und Rauch.'},
 komposter:{width:300,height:245,file:'komposter.webp',effect:'compost',duration:2700,description:'Aufgewirbelte trockene Blätter, Erde und dezente Staubwolken.'}
});
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const rand=(i,k)=>{const n=Math.sin((i+1)*127.1+k*311.7)*43758.5453;return n-Math.floor(n)};
let serial=0;
export function farmFrame(phase){if(phase===null)return [1,0,0];const t=clamp(phase),wet=ease(t/.28),grown=ease((t-.30)/.48);return [1-wet,wet*(1-grown),wet*grown]}
export function craftPhase(crafts,id,elapsed,reduced=false){const c=(crafts??[]).find(c=>c.id===id&&elapsed>=c.at&&elapsed<c.at+c.duration);return c?(reduced?.5:clamp((elapsed-c.at)/c.duration)):null}
export function createFarmSprite(el,type,{width=82,bottom=34}={}){
 const art=FARM_ART[type],w=width,h=w*art.height/art.width,x=-w/2,y=bottom-h,scale=w/104;
 const g=el('g',{class:'farm-art','pointer-events':'none'}),fx=el('g',{'pointer-events':'none','aria-hidden':'true','data-layer':'farm-effects'}),frames=[];
 const href=new URL('../assets/memento/agrar/farming/'+art.file,import.meta.url).href;
 g.append(el('ellipse',{cx:0,cy:bottom-3*scale,rx:46*scale,ry:7*scale,fill:'#58462c',opacity:'.15'}));
 if(art.frames){for(let i=0;i<art.frames;i++){const f=el('svg',{x,y,width:w,height:h,viewBox:(i*art.width)+' 0 '+art.width+' '+art.height,overflow:'hidden',opacity:i===0?1:0});f.append(el('image',{href,x:0,y:0,width:art.width*art.frames,height:art.height,preserveAspectRatio:'none'}));frames.push(f);g.append(f)}}
 else g.append(el('image',{href,x,y,width:w,height:h,preserveAspectRatio:'none'}));
 let wheel=null;
 if(art.wheel){
  const [nx,ny,nrx,nry]=art.wheel,cx=x+w*nx,cy=y+h*ny,rx=w*nrx,ry=h*nry,id='farm-wheel-'+(++serial);
  const defs=el('defs'),clip=el('clipPath',{id});clip.append(el('ellipse',{cx,cy,rx,ry}));defs.append(clip);g.append(defs);
  const outer=el('g',{'clip-path':'url(#'+id+')',opacity:0}),inner=el('g',{'clip-path':'url(#'+id+')'});inner.append(el('image',{href,x,y,width:w,height:h,preserveAspectRatio:'none'}));outer.append(inner);g.append(outer);wheel={outer,inner,cx,cy,rx,ry};
 }
 g.append(fx);return {g,fx,frames,wheel,art,el,x,y,w,h,scale,last:null,lastReduced:false,lastParticles:true};
}
export function updateFarmSprite(s,phase,reduced=false,showParticles=true){
 if(s.last===phase&&s.lastReduced===reduced&&s.lastParticles===showParticles)return;
 s.last=phase;s.lastReduced=reduced;s.lastParticles=showParticles;
 const {el,fx,frames,wheel,art,x,y,w,h,scale}=s;fx.replaceChildren();const active=phase!==null,t=active?clamp(phase):0,fade=active?Math.sin(Math.PI*t):0;
 if(frames.length){const weights=farmFrame(phase);frames.forEach((f,i)=>f.setAttribute('opacity',weights[i]));}
 if(wheel){const {outer,inner,cx,cy,rx,ry}=wheel;outer.setAttribute('opacity',active&&!reduced?Math.min(1,fade*3):0);const a=t*540;inner.setAttribute('transform','translate('+cx+' '+cy+') scale('+rx+' '+ry+') rotate('+a+') scale('+(1/rx)+' '+(1/ry)+') translate('+(-cx)+' '+(-cy)+')')}
 if(!active)return;
 const e=art.effect,oven=e==='oven',mill=e==='mill',compost=e==='compost',field=e==='field',thresh=e==='thresh';
 if(oven)fx.append(el('ellipse',{cx:x+w*.42,cy:y+h*.45,rx:w*.115,ry:h*.065,fill:'#ffad35',opacity:fade*(.21+.09*Math.sin(t*35))}));
 if(mill&&!reduced){for(let i=0;i<5;i++){const a=i*Math.PI*2/5+t*Math.PI*4,px=x+w*.43+Math.cos(a)*w*.15,py=y+h*.39+Math.sin(a)*h*.035;fx.append(el('path',{d:'M'+px+' '+py+'l'+(1.7*scale)+' '+(-.8*scale),stroke:'#efe6cd','stroke-width':.85*scale,opacity:fade*.55,fill:'none'}));}}
 if(!showParticles)return;
 const count=reduced?6:oven?24:compost?26:mill?30:field?24:26;
 if((mill||compost||oven)&&!reduced){for(let i=0;i<4;i++){const p=(t-i*.05)/.84;if(p<=0||p>=1)continue;const cx=oven?x+w*.59+(i-1.5)*2*scale:mill?x+w*.63+(i-1.5)*5*scale:x+w*.51+(i-1.5)*10*scale;const cy=oven?y+h*.1-15*p*scale:mill?y+h*.65-10*p*scale:y+h*.36-12*p*scale;fx.append(el('ellipse',{cx,cy,rx:(3+7*p)*scale,ry:(2+5*p)*scale,fill:oven?'#bab5a5':mill?'#fff5dc':'#b38b5d',opacity:Math.sin(Math.PI*p)*.22,'data-particle':'dust'}));}}
 for(let i=0;i<count;i++){
  const p=(t-rand(i,1)*.28)/(.57+rand(i,2)*.14);if(p<=0||p>=1)continue;const r=rand(i,3),v=rand(i,4),side=i%2?1:-1,arch=Math.sin(Math.PI*p),size=(.65+rand(i,5)*1.1)*scale,opacity=Math.min(1,arch*1.7)*.91;
  let px,py,fill,kind;
  if(oven){px=x+w*.43+(r-.5)*w*.19+side*p*7*scale;py=y+h*.47-arch*(7+v*19)*scale;fill=['#ffdb7c','#dc743a','#b8a18b'][i%3];kind='ember'}
  else if(compost){px=x+w*.50+(r-.5)*w*.52+side*p*10*scale;py=y+h*(.24+v*.17)-arch*(8+r*17)*scale+5*p*scale;fill=['#b16e32','#c8934d','#8e5632','#dbc08b'][i%4];kind=i%3?'dry-leaf':'soil'}
  else if(mill){px=x+w*.63+(r-.5)*w*.16+side*p*7*scale;py=y+h*.52+p*h*.17-arch*(3+v*7)*scale;fill=['#fff5dd','#f8eaca','#ddd0b3'][i%3];kind='flour'}
  else if(field){px=x+w*(.16+r*.68)+side*p*5*scale;py=y+h*(.35+v*.35)-arch*(5+r*13)*scale;fill=t<.30?['#bdeef1','#eaffff','#6bb9c7'][i%3]:['#dfba57','#f4e3a0','#a2b95b'][i%3];kind=t<.30?'water':'grain'}
  else if(thresh){px=x+w*(i%2?.76:.53)+(r-.5)*w*.14+side*p*9*scale;py=y+h*(.48+v*.12)+p*h*.16-arch*(3+v*5)*scale;fill=['#d9b052','#f3d288','#b88b3b'][i%3];kind=i%2?'straw':'grain'}
  else{px=x+w*(.39+r*.20)+side*p*3*scale;py=y+h*.32+p*h*.33-arch*(2+v*4)*scale;fill=['#e3b94e','#f6d88c','#b4873d'][i%3];kind='grain'}
  if(kind==='dry-leaf'){const leaf=el('g',{transform:'translate('+px+' '+py+') rotate('+(i*43+p*190*side)+') scale('+size+')',opacity,'data-particle':kind});leaf.append(el('path',{d:'M0 2.4 Q-2.6 .1 -1.6 -1.2 L-2 -2 0 -2.6 1.8 -1.7 2 .3 Q1.3 2 0 2.4Z',fill,stroke:'#78502b','stroke-width':.25}),el('path',{d:'M0 2.8L.3 -2',stroke:'#e8bf82','stroke-width':.25,fill:'none'}));fx.append(leaf)}
  else fx.append(el('ellipse',{cx:px,cy:py,rx:kind==='straw'?size*.42:size*.75,ry:kind==='straw'?size*2:kind==='grain'?size*1.2:size,fill,opacity,transform:'rotate('+(i*37+p*100*side)+' '+px+' '+py+')','data-particle':kind}));
 }
}
function channel(el,g,d){for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}))}
function pulse(el,g,d,t){if(t<=0||t>=1)return;const path=el('path',{d,fill:'none',stroke:'none'});g.append(path);const length=path.getTotalLength(),head=length*t,tail=Math.max(0,head-32),pts=Array.from({length:15},(_,i)=>path.getPointAtLength(tail+(head-tail)*i/14)),line=pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d:line,class:cls}))}
export function drawFarmArt({el,g,type,time,ports,showPorts=true,showStrands=true,showParticles=true,reduced=false}){
 const art=FARM_ART[type],recipe=FARM_RECIPES[type],t=clamp(time/art.duration),work=t>=.18&&t<.77,output=t>=.77&&t<.96;
 const lines=ports.map(p=>{const x=p.x,y=p.y,side=p.kind==='in'?-1:1,far=Math.abs(x)>Math.abs(y)?{x:Math.sign(x||side)*185,y}:{x,y:Math.sign(y||side)*108};return {...p,d:p.kind==='in'?'M'+far.x+' '+far.y+' L'+x+' '+y:'M'+x+' '+y+' L'+far.x+' '+far.y}});
 if(showStrands)for(const p of lines){channel(el,g,p.d);if(!reduced){if(p.kind==='in'&&t>0&&t<.18)pulse(el,g,p.d,t/.18);if(p.kind==='out'&&output)pulse(el,g,p.d,(t-.77)/.19)}}
 const sprite=createFarmSprite(el,type,{width:112,bottom:35});g.append(sprite.g);updateFarmSprite(sprite,work?(reduced?.5:(t-.18)/.59):output?(type==='acker'?1:null):null,reduced,showParticles);
 if(showPorts)for(const p of ports){const name=resourceName(farmPorts(type,p.kind)[p.index]),circle=el('circle',{cx:p.x,cy:p.y,r:4.7,class:'port connected','aria-label':name});circle.append(el('title',{},name));g.append(circle)}
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},recipe.name));
 return t===0||t>=.96?'Idle · Ruhe':t<.18?'Input · Ressourcen treffen ein':work?'Aktivierung · '+art.description:output?'Output · Ressourcen fließen ab':'Ausklang';
}
