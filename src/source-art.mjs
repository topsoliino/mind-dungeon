// Shared presentation-only source illustrations.
export const SOURCE_ART=Object.freeze({
 urquelle:{name:'Urbrunnen',file:'urbrunnen.webp',width:215,height:171,effect:'well',description:'Wasser sprudelt auf, Ringe breiten sich aus, Wasser fließt anschließend ab.'},
 quelleX:{name:'Wildgetreide',file:'wildgetreide.webp',width:159,height:138,effect:'wheat',description:'Halme wiegen sich sanft; einzelne goldene Spreupartikel lösen sich.'},
 quelleY:{name:'Flachswiese',file:'flachswiese.webp',width:161,height:130,effect:'flax',description:'Blüten und Halme wiegen sich; feine Blütenpartikel begleiten die Aktivierung.'},
 quelleZ:{name:'Lehmgrube',file:'lehmgrube.webp',width:169,height:142,effect:'clay',description:'Kleine Erdpartikel steigen auf; eine dezente Staubwolke klingt ab.'}
});

const clamp=t=>Math.max(0,Math.min(1,t));
let serial=0;
export function sourceArtFor(type,level=1){return level===1?SOURCE_ART[type]??null:null}
export function sourceName(type,fallback,level=1){return sourceArtFor(type,level)?.name??fallback}
export function sourcePhase(visits,id,elapsed,duration=420,reduced=false){
 let latest=-Infinity;for(const v of visits)if(v.id===id&&v.at<=elapsed&&v.at>latest)latest=v.at;
 const age=elapsed-latest;return age>=0&&age<duration?(reduced?.5:age/duration):null;
}
export function createSourceSprite(el,art,{width=82,bottom=34}={}){
 const w=width,h=w*art.height/art.width,x=-w/2,y=bottom-h,scale=w/104;
 const g=el('g',{class:'source-art','pointer-events':'none'}),fx=el('g',{'pointer-events':'none','aria-hidden':'true'});
 g.append(el('ellipse',{cx:0,cy:bottom-4*scale,rx:46*scale,ry:7*scale,fill:'#58462c',opacity:'.15'}));
 const imageAttrs={href:new URL('../assets/memento/agrar/sources/'+art.file,import.meta.url).href,x,y,width:w,height:h,preserveAspectRatio:'xMidYMid meet'};
 let top=null,split=y+h*.67;
 if(art.effect==='wheat'||art.effect==='flax'){
  const id='memento-source-'+(++serial),defs=el('defs'),lower=el('clipPath',{id:id+'-lower'}),upper=el('clipPath',{id:id+'-upper'});
  lower.append(el('rect',{x:x-5*scale,y:split-scale,width:w+10*scale,height:h+5*scale}));
  upper.append(el('rect',{x:x-6*scale,y:y-6*scale,width:w+12*scale,height:split-y+7*scale}));defs.append(lower,upper);g.append(defs);
  g.append(el('image',{...imageAttrs,'clip-path':'url(#'+id+'-lower)'}));
  top=el('g');top.append(el('image',{...imageAttrs,'clip-path':'url(#'+id+'-upper)'}));g.append(top);
 }else g.append(el('image',imageAttrs));
 g.append(fx);return {g,fx,top,split,art,y,h,scale,lastPhase:null,lastReduced:false,el};
}
export function updateSourceSprite(sprite,phase,reduced=false){
 if(sprite.lastPhase===phase&&sprite.lastReduced===reduced)return;
 sprite.lastPhase=phase;sprite.lastReduced=reduced;
 const {el,fx,top,split,art,y,h,scale}=sprite;fx.replaceChildren();
 const active=phase!==null,t=active?clamp(phase):0,fade=Math.sin(Math.PI*t);
 if(top){const sway=active&&!reduced?Math.sin(t*Math.PI*2)*fade*1.8:0;top.setAttribute('transform','rotate('+sway+' 0 '+split+')')}
 if(!active)return;
 if(art.effect==='well'){
  for(let i=0;i<3;i++){const p=clamp(t*1.5-i*.17);if(p>0&&p<1)fx.append(el('ellipse',{cx:-scale,cy:y+h*.52,rx:(2+17*p)*scale,ry:(1+5*p)*scale,fill:'none',stroke:'#e8ffff','stroke-width':.85*scale,opacity:(1-p)*.9}));}
  fx.append(el('path',{d:'M'+(-scale)+' '+(y+h*.52)+' Q'+(-3*scale)+' '+(y+h*.52-8*fade*scale)+' 0 '+(y+h*.52-13*fade*scale),fill:'none',stroke:'#e6fffa','stroke-width':1.4*scale,'stroke-linecap':'round',opacity:fade}));
 }else{
  const color=art.effect==='wheat'?'#d7ad54':art.effect==='flax'?'#9cafd7':'#ba8958',count=art.effect==='clay'?8:5;
  for(let i=0;i<count;i++){const p=clamp(t*1.5-i*.06);if(p<=0||p>=1)continue;const px=(i%2?1:-1)*(3+i*1.8)*p*scale,py=y+h*(art.effect==='clay'?.57:.42)-Math.sin(p*Math.PI)*(5+i%3*3)*scale;fx.append(el('ellipse',{cx:px,cy:py,rx:(art.effect==='clay'?1.5:.9)*scale,ry:(art.effect==='clay'?.9:1.6)*scale,fill:color,opacity:Math.sin(Math.PI*p)*.7,transform:'rotate('+i*23+' '+px+' '+py+')'}));}
 }
}
