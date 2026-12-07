// Canonical cell coordinates, independent of screen orientation.
import {FARM_RECIPES} from './farm-recipes.mjs';
export const ROUTE_GRID={lanes:5,depths:9,step:150,half:36};
const R=ROUTE_GRID,dirs=[{l:0,d:1},{l:1,d:0},{l:0,d:-1},{l:-1,d:0}];
export const rotations=[0,90,180,270];
export function portDirection(n,kind,index=0){
 if(['schrank','tempel','ruine'].includes(n.type)&&(kind!=='in'||index!==0))return null;
 const f=FARM_RECIPES[n.type];
 const inputs=f?Object.keys(f.inputs).length:['schrank','spiegel2','spiegel3','waage','waageZ','koehlerei','kupfermine','hauptstrasse','tempel','altar','fischgrund','bergkaserne','waldkaserne','gefaengniskaserne','kriegsfeld','lichtung','naturwunder','fallgitter','dorffest','ruine','schamanin','wegelagerer'].includes(n.type)?1:0;
 if(Array.isArray(n.portEdges)){const edge=n.portEdges[(kind==='in'?0:inputs)+index];return dirs[edge]??null;}
 if((n.type==='kupfermine'||n.type==='naturwunder')&&kind==='out'&&index>0)return null;
 let v=f?(kind==='in'?[dirs[2],dirs[3],dirs[1]][index]:[dirs[0],dirs[1]][index]):kind==='in'?dirs[2]:(n.type==='spiegel2'||n.type==='lichtung')?[dirs[3],dirs[1]][index]:n.type==='spiegel3'||n.type==='urquelle'||n.type==='fischgrund'?[dirs[0],dirs[3],dirs[1]][index]:['quelleX','quelleY','quelleZ','gehoelz','steinvorkommen','humuslager','kristallvorkommen','drachenhort'].includes(n.type)?[dirs[0],dirs[2]][index]:dirs[0];
 if(!v)return null;for(let i=0;i<(n.rotation??0)/90;i++)v={l:v.d,d:-v.l};return v;
}
// Existing layouts are preserved, but boundary-facing legacy sockets are inactive.
export function boardPortDirection(n,kind,index=0){const v=portDirection(n,kind,index);return v&&inGrid([n.lane+v.l,n.depth+v.d])?v:null}
const cell=n=>[n.lane,n.depth], ck=p=>p.join(':'), eq=(a,b)=>a[0]===b[0]&&a[1]===b[1], add=(p,v)=>[p[0]+v.l,p[1]+v.d];
export const inGrid=p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&Number.isInteger(p[1])&&p[0]>=0&&p[0]<R.lanes&&p[1]>=0&&p[1]<R.depths;
const adjacent=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1;
export function validRoute(a,b,port,route,fromKind='out',toKind='in',toPort=0){
 if(!Array.isArray(route)||route.length<2||route.length>128||!route.every(inGrid))return false;
 const s=cell(a),t=cell(b),out=portDirection(a,fromKind,port),input=portDirection(b,toKind,toPort);
 if(!out||!input||!eq(route[0],s)||!eq(route.at(-1),t)||!eq(route[1],add(s,out))||!eq(route.at(-2),add(t,input)))return false;
 return route.every((p,i)=>!i||adjacent(p,route[i-1])&&(i<2||!eq(p,route[i-2])));
}
// Migration and accessible tap-to-connect fallback. Every edge is an adjacent cell step.
export function autoRoute(a,b,port=0,fromKind='out',toKind='in',toPort=0){
 const s=cell(a),t=cell(b),out=portDirection(a,fromKind,port),input=portDirection(b,toKind,toPort);if(!out||!input)return null;
 const first=add(s,out),last=add(t,input);if(!inGrid(first)||!inGrid(last))return null;
 if(eq(first,t)&&eq(last,s))return [s,t];
 // Search state includes previous cell, so no immediate reversal; endpoint cells may be traversed beside the body.
 const q=[[s,first]],seen=new Set([ck(s)+'>'+ck(first)]);
 for(let i=0;i<q.length;i++){const path=q[i],p=path.at(-1),prev=path.at(-2);if(eq(p,last)&&!eq(prev,t)){const result=[...path,t];if(validRoute(a,b,port,result,fromKind,toKind,toPort))return result}
  for(const v of dirs){const n=add(p,v),k=ck(p)+'>'+ck(n);if(!inGrid(n)||eq(n,prev)||seen.has(k))continue;seen.add(k);q.push([...path,n])}
 }return null;
}
// Sample a pointer segment into successive crossed cells, including fast gestures.
export function crossedCells(from,to){
 const x0=from[0]+.5,y0=from[1]+.5,x1=to[0]+.5,y1=to[1]+.5,dx=x1-x0,dy=y1-y0;let x=Math.floor(x0),y=Math.floor(y0);const ex=Math.floor(x1),ey=Math.floor(y1),sx=Math.sign(dx),sy=Math.sign(dy),result=[];
 let tx=dx===0?Infinity:((sx>0?x+1:x)-x0)/dx,ty=dy===0?Infinity:((sy>0?y+1:y)-y0)/dy;
 for(let i=0;(x!==ex||y!==ey)&&i<128;i++){if(x!==ex&&(y===ey||tx<=ty)){x+=sx;tx+=1/Math.abs(dx)}else{y+=sy;ty+=1/Math.abs(dy)}result.push([x,y])}return result;
}
export function extendRoute(route,cells,a,port,kind='out'){
 const result=route.map(p=>[...p]);for(const p of cells){const last=result.at(-1);if(eq(last,p))continue;if(!inGrid(p)||!adjacent(last,p))continue;if(result.length>1&&eq(result.at(-2),p)){result.pop();continue}if(result.length===1&&!eq(p,add(cell(a),portDirection(a,kind,port))))continue;if(result.length<128)result.push(p)}return result;
}
const palette=['#c7a46d','#79aaa4','#bc8879','#a4a99a','#9d93ba','#b2a46d','#7296b4','#b78ea0','#8ea57a','#caad98','#83aab8','#ba9770'];
export function strandStyles(strands){
 const used=new Map(),result=new Map();for(const s of [...strands].sort((a,b)=>a.id.localeCompare(b.id))){const cells=new Set((s.route??[]).map(ck)),blocked=new Set();for(const [id,v] of used)if([...cells].some(c=>v.cells.has(c)))blocked.add(v.slot);let slot=0;while(blocked.has(slot))slot++;used.set(s.id,{cells,slot});const color=palette[slot]??('hsl('+Math.round((slot*137.508)%360)+' 27% '+(58+(slot%3)*7)+'%)');result.set(s.id,{color,slot,offset:slot===0?0:(slot%2?1:-1)*Math.min(11,Math.ceil(slot/2)*2.5)})}return result;
}
const side=(a,b)=>({l:b[0]-a[0],d:b[1]-a[1]});
const xy=(c,l,d)=>({l:c[0]*R.step+l,d:c[1]*R.step+d});
const sidePoint=(c,v,r,offset)=>xy(c,v.l*r+(v.d?offset:0),v.d*r+(v.l?offset:0));
const same=(a,b)=>a.l===b.l&&a.d===b.d;
function ringPath(c,entry,exit,offset){
 const r=49+offset*.55,s=sidePoint(c,entry,r,offset),e=sidePoint(c,exit,r,offset),i=dirs.findIndex(v=>v.l===entry.l&&v.d===entry.d),j=dirs.findIndex(v=>v.l===exit.l&&v.d===exit.d);const step=(j-i+4)%4===3?-1:1,points=[s];let k=i;
 while(k!==j){const next=(k+step+4)%4;points.push(xy(c,(dirs[k].l+dirs[next].l)*r,(dirs[k].d+dirs[next].d)*r));k=next}points.push(e);return points;
}
export function routeGeometry(route,a,b,port,entities,offset=0,fromKind='out',toKind='in',toPort=0){
 if(!validRoute(a,b,port,route,fromKind,toKind,toPort))return [];const occupied=new Set(entities.map(n=>ck(cell(n)))),points=[],half=R.step/2;
 const push=p=>{const prev=points.at(-1);if(prev&&same(prev,p))return;if(prev&&prev.l!==p.l&&prev.d!==p.d){ // ring corner approach stays on the ring side, not through the core.
   throw Error('Diagonal route geometry');
 }points.push(p)};
 const first=route[0],last=route.at(-1),out=side(first,route[1]),input=side(last,route.at(-2));
 push(sidePoint(first,out,R.half,0));push(sidePoint(first,out,43,0));push(sidePoint(first,out,43,offset));push(sidePoint(first,out,half,offset));
 for(let i=1;i<route.length-1;i++){const c=route[i],entry=side(c,route[i-1]),exit=side(c,route[i+1]);push(sidePoint(c,entry,half,offset));
 if(occupied.has(ck(c))){const ring=ringPath(c,entry,exit,offset); // join corners with the proper axis, maintaining the ring.
  let prev=ring[0];push(prev);for(const p of ring.slice(1)){if(prev.l!==p.l&&prev.d!==p.d){const corner=Math.abs(prev.l-c[0]*R.step)>Math.abs(prev.d-c[1]*R.step)?{l:prev.l,d:p.d}:{l:p.l,d:prev.d};push(corner)}push(p);prev=p}
 }else{push(xy(c,offset,offset))}
 push(sidePoint(c,exit,half,offset))}
 push(sidePoint(last,input,half,offset));push(sidePoint(last,input,43,offset));push(sidePoint(last,input,43,0));push(sidePoint(last,input,R.half,0));return points;
}
export function previewGeometry(route,a,port,entities,kind='out'){
 if(route.length<2){const v=portDirection(a,kind,port);return [sidePoint(cell(a),v,R.half,0),sidePoint(cell(a),v,43,0)]}const last=route.at(-1),v=side(last,route.at(-2)); // render completed cells, ending at last cell's incoming boundary
 const rotation=v.l===0?(v.d===-1?0:180):(v.l===-1?90:270);
 const fake={lane:last[0],depth:last[1],rotation,type:'schrank'};
 const p=routeGeometry(route,a,fake,port,entities,0,kind,'in',0);return p.length?p.slice(0,-2):[];
}

// Finish at the snapped port, not the last imprecise finger coordinate.
// A directly facing pair in neighboring cells can always be joined across their common edge.
export function finishPortRoute(route,lastPointer,a,fromKind,fromPort,b,toKind,toPort){
 const v=portDirection(b,toKind,toPort);if(!v||a.id===b.id)return null;
 const target=[b.lane+v.l*R.half/R.step,b.depth+v.d*R.half/R.step];
 const path=extendRoute(route,crossedCells(lastPointer,target),a,fromPort,fromKind);
 if(validRoute(a,b,fromPort,path,fromKind,toKind,toPort))return path;
 const direct=[cell(a),cell(b)];
 return validRoute(a,b,fromPort,direct,fromKind,toKind,toPort)?direct:null;
}
