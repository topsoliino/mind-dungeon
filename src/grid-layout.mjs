import {GRID,TYPES} from './guild-model.mjs';
export function project(lane,depth,portrait){const a=lane*GRID.step,b=depth*GRID.step;return portrait?{x:a,y:-b}:{x:b,y:a}}
export function unproject(x,y,portrait){return {lane:Math.round((portrait?x:y)/GRID.step),depth:Math.round((portrait?-y:x)/GRID.step)}}
// Port order stable across rotation: 0 = forward for triple/origin; double = left/right.
export function portDirection(n,kind,index){if(kind==='in')return {l:0,d:-1};if(n.type==='spiegel2')return {l:index===0?-1:1,d:0};if(n.type==='spiegel3'||n.type==='urquelle')return [{l:0,d:1},{l:-1,d:0},{l:1,d:0}][index];return {l:0,d:1}}
const screen=(p,portrait)=>portrait?{x:p.l,y:-p.d}:{x:p.d,y:p.l};
function endpoint(n,kind,index){const v=portDirection(n,kind,index);return {p:{l:n.lane*GRID.step+v.l*GRID.half,d:n.depth*GRID.step+v.d*GRID.half},g:{l:(n.lane+v.l*.5)*GRID.step,d:(n.depth+v.d*.5)*GRID.step},v}}
export function portPoint(n,kind,index,portrait){return screen(endpoint(n,kind,index).p,portrait)}
const distance=(a,b)=>Math.abs(a.l-b.l)+Math.abs(a.d-b.d);
function corners(e){const h=GRID.step/2;return e.v.l?[{l:e.g.l,d:e.g.d-h},{l:e.g.l,d:e.g.d+h}]:[{l:e.g.l-h,d:e.g.d},{l:e.g.l+h,d:e.g.d}]}
export function strandPoints(a,b,port,portrait){
 const s=endpoint(a,'out',port),e=endpoint(b,'in',0),options=[];
 if((s.g.l===e.g.l&&s.v.l&&e.v.l)||(s.g.d===e.g.d&&s.v.d&&e.v.d))options.push([s.p,s.g,e.g,e.p]);
 for(const x of corners(s))for(const y of corners(e))for(const mid of [{l:x.l,d:y.d},{l:y.l,d:x.d}])options.push([s.p,s.g,x,mid,y,e.g,e.p]);
 const length=pts=>pts.slice(1).reduce((sum,p,i)=>sum+distance(pts[i],p),0);
 return options.sort((a,b)=>length(a)-length(b))[0].filter((p,i,arr)=>!i||distance(p,arr[i-1])>0).map(p=>screen(p,portrait));
}
export function fitCamera(entities,portrait,width,height,full=false){const aspect=Math.max(.15,width/Math.max(1,height));const points=full?[project(0,0,portrait),project(3,7,portrait)]:entities.map(n=>project(n.lane,n.depth,portrait));if(!points.length)points.push(project(1,0,portrait));const xs=points.map(p=>p.x),ys=points.map(p=>p.y);const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),cx=(minX+maxX)/2,cy=(minY+maxY)/2;const pad=full?95:105;const w=Math.max(maxX-minX+2*pad,(maxY-minY+2*pad)*aspect,portrait?245:380,(portrait?340:270)*aspect);const h=w/aspect;return {x:cx-w/2,y:cy-h/2,w,h}}
