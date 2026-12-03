import {GRID,TYPES} from './guild-model.mjs';
// World space uses logical downstream depth and transverse lane. Rotate only the projection.
export function project(lane,depth,portrait){const a=lane*GRID.step,b=depth*GRID.step;return portrait?{x:a,y:-b}:{x:b,y:a}}
export function unproject(x,y,portrait){return {lane:Math.round((portrait?x:y)/GRID.step),depth:Math.round((portrait?-y:x)/GRID.step)}}
export function portPoint(n,kind,index,portrait){const c=project(n.lane,n.depth,portrait),total=kind==='out'?TYPES[n.type].outputs:1,offset=(index-(total-1)/2)*15,forward=kind==='out'?40:-40;return portrait?{x:c.x+offset,y:c.y-forward}:{x:c.x+forward,y:c.y+offset}}
export function strandPoints(a,b,port,portrait){
 const start=portPoint(a,'out',port,portrait),end=portPoint(b,'in',0,portrait);
 const logical=p=>portrait?{d:-p.y,l:p.x}:{d:p.x,l:p.y},screen=p=>portrait?{x:p.l,y:-p.d}:{x:p.d,y:p.l};
 const s=logical(start),e=logical(end),first=a.depth*GRID.step+GRID.step/2,last=b.depth*GRID.step-GRID.step/2;
 if(b.depth===a.depth+1)return [start,screen({d:first,l:s.l}),screen({d:first,l:e.l}),end];
 // Route in the inter-cell gutters, never through an intermediate cell interior.
 const side=(a.lane+.5)*GRID.step;
 return [start,screen({d:first,l:s.l}),screen({d:first,l:side}),screen({d:last,l:side}),screen({d:last,l:e.l}),end];
}
export function fitCamera(entities,portrait,width,height,full=false){const aspect=Math.max(.15,width/Math.max(1,height));const points=full?[project(0,0,portrait),project(3,7,portrait)]:entities.map(n=>project(n.lane,n.depth,portrait));if(!points.length)points.push(project(1,0,portrait));const xs=points.map(p=>p.x),ys=points.map(p=>p.y);const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),cx=(minX+maxX)/2,cy=(minY+maxY)/2;const pad=full?95:105;const w=Math.max(maxX-minX+2*pad,(maxY-minY+2*pad)*aspect,portrait?245:380,(portrait?340:270)*aspect);const h=w/aspect;return {x:cx-w/2,y:cy-h/2,w,h}}
