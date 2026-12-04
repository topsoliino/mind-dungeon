// Phase 09: orthogonal, open masonry channels. Rendering only; no simulation state.
const clamp=t=>Math.max(0,Math.min(1,t));
const fmt=n=>Math.round(n*1000)/1000;
const point=(x,y)=>({x:fmt(x),y:fmt(y)});
const pathOf=ps=>ps.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
export function channelGeometry(points){
 const clean=[];
 for(const raw of points){const p=point(raw.x,raw.y),last=clean.at(-1);if(last&&p.x===last.x&&p.y===last.y)continue;if(last&&p.x!==last.x&&p.y!==last.y)throw Error('Non-orthogonal water channel');const prev=clean.at(-2);if(prev&&last&&(prev.x===last.x&&last.x===p.x||prev.y===last.y&&last.y===p.y)&&((last.x-prev.x)*(p.x-last.x)+(last.y-prev.y)*(p.y-last.y)>0))clean.pop();clean.push(p)}
 const segments=[];let length=0;
 for(let i=1;i<clean.length;i++){const a=clean[i-1],b=clean[i],len=Math.abs(b.x-a.x)+Math.abs(b.y-a.y);segments.push({a,b,start:length,end:length+len,len,dx:(b.x-a.x)/len,dy:(b.y-a.y)/len});length+=len}
 return {points:clean,segments,length,d:pathOf(clean)};
}
export function channelPoint(geo,distance){
 if(!geo.segments.length)return geo.points[0]??point(0,0);
 const d=Math.max(0,Math.min(geo.length,distance)),s=geo.segments.find(v=>d<=v.end)??geo.segments.at(-1),v=d-s.start;return point(s.a.x+s.dx*v,s.a.y+s.dy*v)
}
export function channelFillPath(geo,fraction,reverse=false){
 if(!geo.length||fraction<=0)return '';
 const distance=geo.length*clamp(fraction),segments=reverse?[...geo.segments].reverse():geo.segments,ps=[reverse?geo.points.at(-1):geo.points[0]];let left=distance;
 for(const s of segments){if(left<=0)break;const start=reverse?s.b:s.a,sign=reverse?-1:1,step=Math.min(left,s.len);ps.push(point(start.x+s.dx*step*sign,start.y+s.dy*step*sign));left-=step}
 return pathOf(ps);
}
// Water events alone wet a channel. Non-water cargo never activates a disconnected strand.
export function waterEvents(plan){
 const events=new Map();for(const e of plan.edges??[]){if(e.resource!=='Wasser')continue;const old=events.get(e.id);if(!old||e.start<old.start)events.set(e.id,e)}return events
}
export function channelFrame(event,elapsed,duration,reduced=false){
 if(!event||elapsed<=event.start||elapsed>=duration)return {fill:0,opacity:0,reverse:!!event?.reverse,arrival:0,offset:0};
 const fraction=clamp((elapsed-event.start)/Math.max(1,event.end-event.start)),fill=reduced?1:fraction,opacity=clamp((duration-elapsed)/220);
 const arrival=elapsed>=event.end?clamp(1-(elapsed-event.end)/430):0;
 return {fill,opacity,reverse:!!event.reverse,arrival,offset:reduced?0:-(elapsed-event.start)*.035};
}
const stroke=(el,d,color,width,extra={})=>el('path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':'butt','stroke-linejoin':'round',...extra});
const palette=['#d7bb88','#d2b17e','#e1c798','#c9a979','#ddc08e'];
let serial=0;
export function createWaterChannel(el,points,{color='#c7a46d',slot=0,dormant=false}={}){
 const geo=channelGeometry(points),d=geo.d,g=el('g',{'data-layer':'masonry-channel','pointer-events':'none'}),water=el('g',{'data-layer':'channel-water',opacity:0}),id='channel-clip-'+(++serial);
 if(!geo.length)return {g,geo,water,flow:null,reflection:null,front:null};
 // Warm stone profile: small cast shadow, darker outer edge, illuminated wall top,
 // recessed earth bed. Joints and small inclusions use deterministic world coordinates.
 g.append(stroke(el,d,'#69502f',17,{opacity:.19,transform:'translate(0 1.6)'}),stroke(el,d,'#8e704b',15.6),stroke(el,d,'#d7bb88',14),stroke(el,d,'#f1dab0',12.3,{opacity:.65}),stroke(el,d,'#997950',9.4),stroke(el,d,'#bc9c6c',7.9),stroke(el,d,'#d8bc8e',6.5));
 if(slot)g.append(stroke(el,d,color,14,{opacity:.22}),stroke(el,d,'#997950',9.4),stroke(el,d,'#c8aa79',7.9));
 const stones=el('g',{'data-layer':'stone-joints'});
 for(const seg of geo.segments){
  const n={x:-seg.dy,y:seg.dx},count=Math.max(1,Math.round(seg.len/11));
  // Skip corners and end collars. Each side is split independently without crossing the bed.
  for(const side of [-1,1])for(let i=1;i<count;i++){
   const shift=side===1?.26:-.12,t=(i+shift)/count;if(t<=0||t>=1)continue;
   const at=seg.len*t;if(at<8||seg.len-at<8)continue;
   const px=seg.a.x+seg.dx*at,py=seg.a.y+seg.dy*at;
   const a=point(px+n.x*4.85*side,py+n.y*4.85*side),b=point(px+n.x*7.0*side,py+n.y*7.0*side);
   stones.append(stroke(el,pathOf([a,b]),'#98784f',.68,{opacity:.83}));
   const a2=point(a.x+seg.dx*.7,a.y+seg.dy*.7),b2=point(b.x+seg.dx*.7,b.y+seg.dy*.7);
   stones.append(stroke(el,pathOf([a2,b2]),'#f8e6bf',.48,{opacity:.78}));
  }
  for(let i=0;i<count;i++){
   const t=(i+.45)/count,at=seg.len*t;if(at<5||seg.len-at<5)continue;
   const v=Math.sin((seg.a.x+seg.a.y+at)*.127),off=v*1.9;
   stones.append(el('ellipse',{cx:fmt(seg.a.x+seg.dx*at+n.x*off),cy:fmt(seg.a.y+seg.dy*at+n.y*off),rx:.65+Math.abs(v)*.48,ry:.44,fill:palette[(i+slot)%palette.length],stroke:'#a68a62','stroke-width':.22,opacity:.8}));
  }
 }
 g.append(stones);
 // Brass collars sit on either bank, never across the open water channel.
 for(const [p,seg] of [[geo.points[0],geo.segments[0]],[geo.points.at(-1),geo.segments.at(-1)]]){
  const n={x:-seg.dy,y:seg.dx};
  for(const side of [-1,1]){const cx=fmt(p.x+n.x*5.9*side),cy=fmt(p.y+n.y*5.9*side),horizontal=seg.dy===0;g.append(el('rect',{x:cx-(horizontal?2.1:1.55),y:cy-(horizontal?1.55:2.1),width:horizontal?4.2:3.1,height:horizontal?3.1:4.2,rx:.75,fill:'#c6a06a',stroke:'#89643e','stroke-width':.6}),el('circle',{cx,cy,r:.53,fill:'#f0d7a1'}))}
 }
 // The full bed clip prevents wet fronts and reflections from spilling around bends.
 const defs=el('defs'),clip=el('clipPath',{id,clipPathUnits:'userSpaceOnUse'});clip.append(stroke(el,d,'#fff',8.4,{fill:'none'}));
 // SVG clipPath ignores stroke paint on some engines: use a luminance mask instead.
 const mask=el('mask',{id:id+'-bed',maskUnits:'userSpaceOnUse',x:Math.min(...geo.points.map(p=>p.x))-12,y:Math.min(...geo.points.map(p=>p.y))-12,width:Math.max(...geo.points.map(p=>p.x))-Math.min(...geo.points.map(p=>p.x))+24,height:Math.max(...geo.points.map(p=>p.y))-Math.min(...geo.points.map(p=>p.y))+24,'mask-type':'luminance'});
 mask.append(stroke(el,d,'#fff',8.4));defs.append(mask);g.append(defs);water.setAttribute('mask','url(#'+id+'-bed)');
 const flow=stroke(el,'','#438f99',8.2,{'data-layer':'water-body','stroke-linecap':'round'}),surface=stroke(el,'','#78bdc1',5.9,{'stroke-linecap':'round'}),reflection=stroke(el,'','#e0f3db',1.05,{'stroke-linecap':'round','stroke-dasharray':'7 10 2 14',opacity:.8,'data-layer':'current-reflections'}),glint=stroke(el,'','#f5eac5',.65,{'stroke-linecap':'round','stroke-dasharray':'2 23',opacity:.7}),front=el('circle',{cx:0,cy:0,r:3.15,fill:'#b9ded5',opacity:0,'data-layer':'water-front'});
 water.append(flow,surface,reflection,glint,front);g.append(water);if(dormant)stones.setAttribute('opacity',.78);
 return {g,geo,water,flow,surface,reflection,glint,front};
}
export function paintWaterChannel(sprite,frame){
 if(!sprite.flow)return;
 const {fill,opacity,reverse,offset}=frame,wet=fill>0&&opacity>0,d=wet?channelFillPath(sprite.geo,fill,reverse):'';
 sprite.water.setAttribute('opacity',wet?opacity:0);
 for(const p of [sprite.flow,sprite.surface,sprite.reflection,sprite.glint])p.setAttribute('d',d);
 sprite.reflection.setAttribute('stroke-dashoffset',offset);sprite.glint.setAttribute('stroke-dashoffset',offset*.76+8);
 const head=channelPoint(sprite.geo,(reverse?1-fill:fill)*sprite.geo.length);
 sprite.front.setAttribute('cx',head.x);sprite.front.setAttribute('cy',head.y);sprite.front.setAttribute('opacity',wet&&fill<1?.85:0);
}
export function waterArrival(el,sprite,frame){
 if(!frame.arrival||!sprite.geo.length)return null;
 const p=channelPoint(sprite.geo,frame.reverse?0:sprite.geo.length),age=1-frame.arrival,g=el('g',{'data-layer':'water-arrival','pointer-events':'none',opacity:frame.arrival*frame.opacity});
 for(const r of [2.4+age*6,1.1+age*3.8])g.append(el('ellipse',{cx:p.x,cy:p.y,rx:r,ry:r*.68,fill:'none',stroke:'#72b4bb','stroke-width':.9}));
 return g;
}
