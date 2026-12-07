import {BOARD_ART} from './board-camera.mjs?v=149';
// Visual-only agricultural port sockets. Port coordinates and adjacency remain canonical.
export function channelPortGeometry(p, preview=false){
 const r=Math.hypot(p.x,p.y);if(!r)return null;
 const x=p.x/r,y=p.y/r;
 // Start well inside the art; leave just a short exposed mouth.
 const end=preview?(y<0?56:y>0?42:46):(y<0?BOARD_ART.maxHeight-BOARD_ART.bottom+3:y>0?BOARD_ART.bottom+7:BOARD_ART.width/2+8);
 return {start:{x:x*8,y:y*8},end:{x:x*end,y:y*end},x,y};
}

export function createChannelPort(el,p,{preview=false,matching=false,connected=false,kind,index,label}={}){
 if(connected)return null; // Existing masonry strand is the port, including its animated water.
 const geo=channelPortGeometry(p,preview);if(!geo)return null;
 const {start,end,x,y}=geo,d=`M${start.x} ${start.y}L${end.x} ${end.y}`;
 const g=el('g',{'data-layer':'channel-port',class:'channel-port'+(matching?' channel-port-matching':''),...(kind!==undefined?{'data-port':kind,'data-index':index}:{})});
 if(label)g.append(el('title',{},label));
 const line=(color,width,extra={})=>el('path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':'butt','pointer-events':'none',...extra});
 // Same warm stone profile and open recessed bed as the masonry strands.
 g.append(line('#69502f',16.5,{opacity:.19,transform:'translate(0 1.6)'}),line('#8e704b',15.6),line('#d7bb88',14),line('#f1dab0',12.3,{opacity:.65}),line('#997950',9.4),line(matching?'#78bdc1':'#bc9c6c',7.9),line(matching?'#9ed0c8':'#d8bc8e',6.5));
 // Small end stones on the banks; keep the channel mouth visibly open.
 for(const side of [-1,1]){
  const cx=end.x-y*side*5.9-x*1.7,cy=end.y+x*side*5.9-y*1.7;
  g.append(el('rect',{x:cx-(x?2.1:1.55),y:cy-(x?1.55:2.1),width:x?4.2:3.1,height:x?3.1:4.2,rx:.7,fill:'#c6a06a',stroke:'#89643e','stroke-width':.55,'pointer-events':'none'}));
 }
 if(matching)g.append(line('#edf5db',1.25,{'data-layer':'port-current','stroke-dasharray':'4 7',opacity:.8}));
 // Preserve the existing tap-to-inspect interaction without visible hit markers.
 if(!preview)g.append(line('transparent',25,{'pointer-events':'stroke'}));
 return g;
}

// Extend visual masonry under the artwork without changing the saved route or logical port coordinates.
export function extendChannelUnderArt(points,a,b){if(points.length<2)return points;const inset=(p,c)=>{const dx=p.x-c.x,dy=p.y-c.y,len=Math.hypot(dx,dy);return len?{x:c.x+dx/len*8,y:c.y+dy/len*8}:p};return [inset(points[0],a),...points,inset(points.at(-1),b)]}
