// Shared mixed woodland: transparent crown gaps, local wind deformation, separate leaves.
export const FOREST_ART=Object.freeze({name:'Gehölz',file:'gehoelz-compact061.webp',windFile:'gehoelz-compact061-wind.png',width:320,height:355,integratedTile:true,effect:'wood',motion:'forest',displayScale:.86,workDuration:1900,duration:2700,description:'Natürlicher Mischwald mit alter Eiche, Birke, Nadelbaum, Jungwuchs, Strauch-, Kraut- und Moosschicht. Die Kronen rauschen sanft, einzelne Blätter taumeln herab.'});
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const rand=(i,k)=>{const a=Math.sin((i+1)*127.1+k*311.7)*43758.5453;return a-Math.floor(a)};
const uri=file=>new URL('../assets/memento/agrar/sources/'+file,import.meta.url).href;
let serial=0;
const PAD=8;
export const FOREST_LEAF_ORIGINS=Object.freeze([[35,86],[65,53],[110,25],[142,48],[169,82],[171,110],[37,127],[272,83],[293,121],[256,108],[105,76],[65,105],[281,99]]);
export function forestWind(t,reduced=false){if(t===null||reduced)return 0;t=clamp(t);if(t===0||t===1)return 0;const envelope=smooth(t/.16)*smooth((1-t)/.23);return envelope*(6.4*Math.sin(t*Math.PI*3.6)+1.2*Math.sin(t*Math.PI*10.4));}
export function createForestSprite(el,{width=104,bottom=35,art=FOREST_ART}={}){
 width*=art.displayScale;
 const a=art,scale=width/a.width,h=a.height*scale,id='forest-wind-'+(++serial);
 const g=el('g',{class:'source-art','pointer-events':'none','data-motion':'woodland'}),local=el('g',{transform:'translate('+(-width/2)+' '+(bottom-h*(a.foot??1))+') scale('+scale+')'}),defs=el('defs');
 const filter=el('filter',{id,filterUnits:'userSpaceOnUse',primitiveUnits:'userSpaceOnUse',x:-PAD,y:-PAD,width:a.width+2*PAD,height:a.height+2*PAD,'color-interpolation-filters':'sRGB'});
 filter.append(el('feImage',{href:a.windPath?new URL('../assets/memento/agrar/'+a.windPath,import.meta.url).href:uri(a.windFile),x:-PAD,y:-PAD,width:a.width+2*PAD,height:a.height+2*PAD,preserveAspectRatio:'none',result:'windMap'}));
 const displacement=el('feDisplacementMap',{in:'SourceGraphic',in2:'windMap',scale:0,xChannelSelector:'R',yChannelSelector:'G'});filter.append(displacement);defs.append(filter);
 const image=el('image',{href:a.path?new URL('../assets/memento/agrar/'+a.path,import.meta.url).href:uri(a.file),width:a.width,height:a.height,x:0,y:0,preserveAspectRatio:'none','data-layer':'woodland-illustration'}),fx=el('g',{'pointer-events':'none','aria-hidden':'true','data-layer':'falling-leaves'});
 g.append(el('ellipse',{cx:0,cy:bottom-4,rx:width*.44,ry:7,fill:'#58462c',opacity:.12}),local);local.append(defs,image,fx);return {g,local,image,displacement,fx,id,el,a};
}
export function updateForestSprite(s,phase,{reduced=false,showParticles=true}={}){
 const {image,displacement,fx,id,el,a}=s,t=phase===null?0:clamp(phase),ratio=a.width/320,wind=forestWind(phase,reduced)*ratio;fx.replaceChildren();displacement.setAttribute('scale',wind);image.setAttribute('filter',Math.abs(wind)>.001?'url(#'+id+')':'none');
 if(phase===null||!showParticles||t<=0||t>=1)return;
 const palette=['#92984f','#b7ab69','#849052','#b29c65','#78854c'];
 for(let i=0;i<(reduced?5:FOREST_LEAF_ORIGINS.length);i++){
  const [ox,oy]=FOREST_LEAF_ORIGINS[i],delay=.05+rand(i,1)*.39,life=.46+rand(i,2)*.13,p=(t-delay)/life;if(p<=0||p>=1)continue;
  const side=i%2?1:-1,r=rand(i,3),v=rand(i,4),drift=side*(8+v*18)*p+Math.sin(p*Math.PI*3+i)*3.3*p;
  const x=(ox+drift)*ratio,y=oy*a.height/355+(10*p+(60+35*r)*p*p)*ratio,angle=i*47+side*p*195+Math.sin(p*8+i)*23,size=.70+rand(i,5)*.49,flip=.37+.63*Math.abs(Math.cos(i+p*7)),opacity=smooth(p/.10)*smooth((1-p)/.18)*.9;
  const leaf=el('g',{transform:'translate('+x+' '+y+') rotate('+angle+') scale('+(size*flip*ratio)+' '+(size*ratio)+')',opacity,'data-particle':'green-leaf'});
  leaf.append(el('path',{d:i%3===0?'M0 4 Q-3 2 -2 0 Q-4 -1 -2 -2 Q-2 -4 0 -3.2 Q2 -4 2 -2 Q4 -1 2 0 Q3 2 0 4Z':'M0 4 Q-3 1 -2.6 -1.6 Q-1 -4.1 1.1 -3.6 Q3.8 -1.7 2.4 1 Q1.5 3 0 4Z',fill:palette[i%palette.length],stroke:'#687336','stroke-width':.35,'stroke-linejoin':'round'}),el('path',{d:'M0 4.7 Q.4 .3 .65 -2.4 M.25 .7 L-1.3 -.8 M.45 -.5 L1.6 -1.5',stroke:'#e0d68e',fill:'none','stroke-width':.3,'stroke-linecap':'round'}));fx.append(leaf);
 }
}