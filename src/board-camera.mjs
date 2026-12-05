// Fixed 3×3 camera. All values are presentation coordinates, never saved grid state.
export const VIEW_CELLS=3;
const STEP=150,LANES=5,DEPTHS=9,LOCAL=66;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function cameraLayout(width,height){
 const portrait=height>=width,short=Math.max(1,Math.min(width,height)),scale=VIEW_CELLS*STEP/short,w=width*scale,h=height*scale;
 return {portrait,w,h,pitchX:w/VIEW_CELLS,pitchY:h/VIEW_CELLS};
}
// Preserve the artwork and all port offsets near cell centers; stretch only inter-cell gaps.
// This is monotonic, continuous and separable, hence all orthogonal routes stay orthogonal.
export function stretchAxis(v,pitch){
 const cell=Math.round(v/STEP),delta=v-cell*STEP,abs=Math.abs(delta);
 return cell*pitch+Math.sign(delta)*(abs<=LOCAL?abs:LOCAL+(abs-LOCAL)*(pitch/2-LOCAL)/(STEP/2-LOCAL));
}
export function cameraPoint(p,l){return {x:stretchAxis(p.x,l.pitchX),y:stretchAxis(p.y,l.pitchY)}}
export function cameraBounds(l){
 const {w,h,pitchX:x,pitchY:y,portrait}=l;
 return portrait?{minX:-x/2,maxX:(LANES-.5)*x-w,minY:-(DEPTHS-.5)*y,maxY:y/2-h}:{minX:-x/2,maxX:(DEPTHS-.5)*x-w,minY:-y/2,maxY:(LANES-.5)*y-h};
}
export function clampCamera(c,l){
 const b=cameraBounds(l);return {x:clamp(c.x,b.minX,b.maxX),y:clamp(c.y,b.minY,b.maxY),w:l.w,h:l.h};
}
export function initialCamera(l){
 const x=l.portrait?2*l.pitchX:0,y=l.portrait?0:2*l.pitchY;
 return clampCamera({x:x-(l.portrait?l.w/2:l.pitchX/2),y:y-(l.portrait?l.h-l.pitchY/2:l.h/2)},l);
}
export function resizeCamera(c,old,l){
 if(!old||!c)return initialCamera(l);
 const a=(c.x+c.w/2)/old.pitchX,b=(c.y+c.h/2)/old.pitchY,lane=old.portrait?a:b,depth=old.portrait?-b:a;
 return clampCamera({x:(l.portrait?lane:depth)*l.pitchX-l.w/2,y:(l.portrait?-depth:lane)*l.pitchY-l.h/2},l);
}
function rubber(value,min,max,pitch){
 const edge=clamp(value,min,max),d=value-edge,limit=pitch*.32;return edge+Math.sign(d)*limit*(1-Math.exp(-Math.abs(d)*.46/limit));
}
export function dragCamera(start,dx,dy,l,reduced=false){
 const raw={x:start.x-dx,y:start.y-dy,w:l.w,h:l.h};
 if(reduced)return clampCamera(raw,l);const b=cameraBounds(l);
 return {...raw,x:rubber(raw.x,b.minX,b.maxX,l.pitchX),y:rubber(raw.y,b.minY,b.maxY,l.pitchY)};
}
export function springCamera(from,to,t){
 // Critically damped feel, normalized to finish exactly at the boundary.
 const u=clamp(t,0,1),f=1-(1+8*u)*Math.exp(-8*u),end=1-9*Math.exp(-8),e=f/end;
 return {x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e,w:to.w,h:to.h};
}
