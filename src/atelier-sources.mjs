// Atelier-only prototypes: approved illustrated crop sprites and local visual effects.
// No gameplay state, timers, or resource rules are changed.
export const SOURCE_ART=Object.freeze({
 urquelle:{name:'Urbrunnen',file:'urbrunnen.webp',width:215,height:171,effect:'well',description:'Wasser sprudelt auf, Ringe breiten sich aus, Wasser fließt anschließend ab.'},
 quelleX:{name:'Wildgetreide',file:'wildgetreide.webp',width:159,height:138,effect:'wheat',description:'Halme wiegen sich sanft; einzelne goldene Spreupartikel lösen sich.'},
 quelleY:{name:'Flachswiese',file:'flachswiese.webp',width:161,height:130,effect:'flax',description:'Blüten und Halme wiegen sich; feine Blütenpartikel begleiten die Aktivierung.'},
 quelleZ:{name:'Lehmgrube',file:'lehmgrube.webp',width:169,height:142,effect:'clay',description:'Kleine Erdpartikel steigen auf; eine dezente Staubwolke klingt ab.'}
});
const clamp=t=>Math.max(0,Math.min(1,t));
export function drawSourceArt({el,g,art,time,ports,showPorts,reduced}){
 const w=104,h=w*art.height/art.width,x=-w/2,y=35-h,source=ports.find(p=>p.x>0)||ports[0],phase=clamp(time/700),activity=time>0&&time<700,flow=time>=700&&time<1300;
 const sway=activity&&!reduced?Math.sin(phase*Math.PI*2)*Math.sin(phase*Math.PI)*1.8:0;
 const shadow=el('ellipse',{cx:0,cy:31,rx:46,ry:7,fill:'#58462c',opacity:'.15'});g.append(shadow);
 const out=source.x>=0?190:-190,d='M'+source.x+' '+source.y+' L'+(source.x>=0?88:-88)+' '+source.y+' L'+(source.x>=0?88:-88)+' 0 L'+out+' 0';
 for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d,class:cls}));
 const imageAttrs={href:new URL('../assets/memento/agrar/sources/'+art.file,import.meta.url).href,x,y,width:w,height:h,preserveAspectRatio:'xMidYMid meet'};
 // Split at the base of the stems; the lower illustrated platform stays still.
 if(art.effect==='wheat'||art.effect==='flax'){
  const split=y+h*.67,defs=el('defs'),lower=el('clipPath',{id:'source-lower'}),upper=el('clipPath',{id:'source-upper'});lower.append(el('rect',{x:x-5,y:split-1,width:w+10,height:h+5}));upper.append(el('rect',{x:x-6,y:y-6,width:w+12,height:split-y+7}));defs.append(lower,upper);g.append(defs);
  g.append(el('image',{...imageAttrs,'clip-path':'url(#source-lower)'}));
  const top=el('g',{transform:'rotate('+sway+' 0 '+split+')'});top.append(el('image',{...imageAttrs,'clip-path':'url(#source-upper)'}));g.append(top);
 }else g.append(el('image',imageAttrs));
 if(activity&&art.effect==='well'){
  const fade=Math.sin(Math.PI*phase);
  for(let i=0;i<3;i++){const t=clamp(phase*1.5-i*.17);if(t>0&&t<1)g.append(el('ellipse',{cx:-1,cy:y+h*.52,rx:2+17*t,ry:1+5*t,fill:'none',stroke:'#e8ffff','stroke-width':.85,opacity:(1-t)*.9}));}
  g.append(el('path',{d:'M-1 '+(y+h*.52)+' Q-3 '+(y+h*.52-8*fade)+' 0 '+(y+h*.52-13*fade),fill:'none',stroke:'#e6fffa','stroke-width':1.4,'stroke-linecap':'round',opacity:fade}));
 }else if(activity){
  const color=art.effect==='wheat'?'#d7ad54':art.effect==='flax'?'#9cafd7':'#ba8958',count=art.effect==='clay'?8:5;
  for(let i=0;i<count;i++){const t=clamp(phase*1.5-i*.06);if(t<=0||t>=1)continue;const vx=(i%2?1:-1)*(3+i*1.8),px=vx*t,py=y+h*(art.effect==='clay'?.57:.42)-Math.sin(t*Math.PI)*(5+i%3*3);g.append(el('ellipse',{cx:px,cy:py,rx:art.effect==='clay'?1.5:.9,ry:art.effect==='clay'?.9:1.6,fill:color,opacity:Math.sin(Math.PI*t)*.7,transform:'rotate('+i*23+' '+px+' '+py+')'}));}
 }
 if(showPorts)for(const p of ports)g.append(el('circle',{cx:p.x,cy:p.y,r:5,class:'port connected'}));
 if(flow){
  const path=el('path',{d,fill:'none',stroke:'none'});g.append(path);const len=path.getTotalLength(),head=len*clamp((time-700)/600),tail=Math.max(0,head-36),pts=Array.from({length:18},(_,i)=>path.getPointAtLength(tail+(head-tail)*i/17)),line=pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');for(const cls of ['water-flow','water-reflection'])g.append(el('path',{d:line,class:cls}));
 }
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},art.name));
 return activity?'Activation · '+({well:'Wasser sprudelt',wheat:'Halme wiegen sich',flax:'Blüten wiegen sich',clay:'Erde bewegt sich'}[art.effect]):flow?'Output · Wasserimpuls':'Idle';
}
