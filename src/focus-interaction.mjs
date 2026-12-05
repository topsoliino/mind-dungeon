// Focus dismissal is a tap on the backdrop, not on/near artwork or inventory.
export const FOCUS_GUARD=24;
export function insideFocusGuard(x,y,rect,pad=FOCUS_GUARD){
 if(!rect||rect.width<=0||rect.height<=0)return false;
 return x>=rect.left-pad&&x<=rect.right+pad&&y>=rect.top-pad&&y<=rect.bottom+pad;
}
export function outsideFocusContent(x,y,regions,pad=FOCUS_GUARD){
 return Number.isFinite(x)&&Number.isFinite(y)&&!regions.some(r=>insideFocusGuard(x,y,r,pad));
}
export function shouldDismissFocus(start,end,regions){
 if(!start||!end||start.pointer!==end.pointer||Math.hypot(end.x-start.x,end.y-start.y)>10)return false;
 return outsideFocusContent(start.x,start.y,regions)&&outsideFocusContent(end.x,end.y,regions);
}
