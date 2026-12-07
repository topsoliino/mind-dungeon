import {GRID,TYPES} from './guild-model.mjs?v=132';
import {portDirection,boardPortDirection,autoRoute,routeGeometry,previewGeometry} from './routing.mjs?v=132';
export function project(lane,depth,portrait){const a=lane*GRID.step,b=depth*GRID.step;return portrait?{x:a,y:-b}:{x:b,y:a}}
export function unproject(x,y,portrait){return {lane:Math.round((portrait?x:y)/GRID.step),depth:Math.round((portrait?-y:x)/GRID.step)}}
export function logicalPoint(p,portrait){return [(portrait?p.x:p.y)/GRID.step,(portrait?-p.y:p.x)/GRID.step]}
const screen=(p,portrait)=>portrait?{x:p.l,y:-p.d}:{x:p.d,y:p.l};
export function portPoint(n,kind,index,portrait){const v=portDirection(n,kind,index);return screen({l:n.lane*GRID.step+v.l*GRID.half,d:n.depth*GRID.step+v.d*GRID.half},portrait)}
export function strandPoints(a,b,port,portrait,route=null,entities=[a,b],offset=0,fromKind='out',toKind='in',toPort=0){return routeGeometry(route??autoRoute(a,b,port,fromKind,toKind,toPort),a,b,port,entities,offset,fromKind,toKind,toPort).map(p=>screen(p,portrait))}
export function previewPoints(route,a,port,portrait,entities,kind='out'){return previewGeometry(route,a,port,entities,kind).map(p=>screen(p,portrait))}
export function fitCamera(entities,portrait,width,height,full=false){const aspect=Math.max(.15,width/Math.max(1,height));const points=full?[project(0,0,portrait),project(GRID.lanes-1,GRID.depths-1,portrait)]:entities.map(n=>project(n.lane,n.depth,portrait));if(!points.length)points.push(project(Math.floor(GRID.lanes/2),0,portrait));const xs=points.map(p=>p.x),ys=points.map(p=>p.y);const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),cx=(minX+maxX)/2,cy=(minY+maxY)/2;const pad=full?95:105;const w=Math.max(maxX-minX+2*pad,(maxY-minY+2*pad)*aspect,portrait?245:380,(portrait?340:270)*aspect);const h=w/aspect;return {x:cx-w/2,y:cy-h/2,w,h}}

// Pointer snapping uses the real projected port positions, independent of SVG hit testing.
export function nearestPort(entities,p,portrait,radius,excludeId=null){
 let best=null,dist=radius;
 for(const n of entities){if(n.id===excludeId)continue;const spec=TYPES[n.type];if(!spec)continue;
  for(const kind of ['in','out'])for(let index=0;index<(kind==='in'?spec.inputs:spec.outputs);index++){if(!boardPortDirection(n,kind,index))continue;const t=portPoint(n,kind,index,portrait),d=Math.hypot(p.x-t.x,p.y-t.y);if(d<=dist&&(!best||d<dist)){dist=d;best={id:n.id,kind,index,point:t}}}
 }return best;
}
