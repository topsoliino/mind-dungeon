// Square grid, fixed scale, elastic bounds and velocity-aware cell snapping.
export const VIEW_CELLS=3;
export const CAMERA_STEP=150;
export const PAN_GAIN=1.2;
export const SNAP_MS=220;
export const EDGE_MS=340;
export const BOARD_ART=Object.freeze({width:120,bottom:47,maxHeight:118});
// A shared ground line leaves room for two caption lines below each painting.
export function boardArtLayout(art){
 const ratio=art.width&&art.height?art.height/art.width:1;
 return {width:Math.min(BOARD_ART.width,BOARD_ART.maxHeight/ratio),bottom:BOARD_ART.bottom};
}
const STEP=CAMERA_STEP,LANES=5,DEPTHS=9;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function cameraLayout(width,height){
 const portrait=height>=width,short=Math.max(1,Math.min(width,height)),scale=VIEW_CELLS*STEP/short;
 return {portrait,w:width*scale,h:height*scale,pitchX:STEP,pitchY:STEP};
}
export function cameraPoint(p){return {x:p.x,y:p.y}}
function axisBounds(min,max,span){return span>=max-min?{min:(min+max-span)/2,max:(min+max-span)/2}:{min,max:max-span}}
export function cameraBounds(l){
 const x=l.portrait?axisBounds(-STEP/2,(LANES-.5)*STEP,l.w):axisBounds(-STEP/2,(DEPTHS-.5)*STEP,l.w);
 const y=l.portrait?axisBounds(-(DEPTHS-.5)*STEP,STEP/2,l.h):axisBounds(-STEP/2,(LANES-.5)*STEP,l.h);
 return {minX:x.min,maxX:x.max,minY:y.min,maxY:y.max};
}
export function clampCamera(c,l){
 const b=cameraBounds(l);return {x:clamp(c.x,b.minX,b.maxX),y:clamp(c.y,b.minY,b.maxY),w:l.w,h:l.h};
}
export function initialCamera(l){
 return clampCamera({x:l.portrait?2*STEP-l.w/2:-STEP/2,y:l.portrait?STEP/2-l.h:2*STEP-l.h/2},l);
}
export function resizeCamera(c,old,l){
 if(!old||!c)return initialCamera(l);
 const a=(c.x+c.w/2)/STEP,b=(c.y+c.h/2)/STEP,lane=old.portrait?a:b,depth=old.portrait?-b:a;
 return clampCamera({x:(l.portrait?lane:depth)*STEP-l.w/2,y:(l.portrait?-depth:lane)*STEP-l.h/2},l);
}
function rubber(value,min,max){
 const edge=clamp(value,min,max),d=value-edge,limit=STEP*.32;return edge+Math.sign(d)*limit*(1-Math.exp(-Math.abs(d)*.46/limit));
}
export function dragCamera(start,dx,dy,l,reduced=false){
 const raw={x:start.x-dx*PAN_GAIN,y:start.y-dy*PAN_GAIN,w:l.w,h:l.h};
 if(reduced)return clampCamera(raw,l);const b=cameraBounds(l);
 return {...raw,x:rubber(raw.x,b.minX,b.maxX),y:rubber(raw.y,b.minY,b.maxY)};
}
function snapAxis(v,min,max,anchor,velocity,start){
 if(v<min||v>max)return clamp(v,min,max);
 const projected=clamp(v+clamp(velocity*140,-STEP*1.5,STEP*1.5),min,max);
 const snapped=clamp(anchor+Math.round((projected-anchor)/STEP)*STEP,min,max);
 const candidates=[min,max,snapped];
 let target=candidates.reduce((a,b)=>Math.abs(a-projected)<=Math.abs(b-projected)?a:b);
 // A deliberate quarter-cell swipe advances at least one cell even without a flick.
 if(Number.isFinite(start)&&Math.abs(v-start)>=STEP*.25&&Math.abs(v-start)<STEP*.5&&Math.abs(target-start)<STEP*.12){
  target=clamp(start+Math.sign(v-start)*STEP,min,max)
 }
 return target;
}
export function snapCamera(c,l,{vx=0,vy=0,start=null,reduced=false}={}){
 const b=cameraBounds(l),anchor=initialCamera(l);
 return {x:snapAxis(c.x,b.minX,b.maxX,anchor.x,reduced?0:vx,start?.x),y:snapAxis(c.y,b.minY,b.maxY,anchor.y,reduced?0:vy,start?.y),w:l.w,h:l.h}
}
export function springCamera(from,to,t){
 const u=clamp(t,0,1),f=1-(1+8*u)*Math.exp(-8*u),end=1-9*Math.exp(-8),e=f/end;
 return {x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e,w:to.w,h:to.h};
}
