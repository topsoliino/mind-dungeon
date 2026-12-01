// Attach translated Room Atelier templates to the already scaled legacy grid.
(function(root){
'use strict';
const cat=root.MindRoomKit.catalog,placement=root.MindRoomPlacement;
const normals={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]};
const opposite={north:'south',south:'north',west:'east',east:'west'};
const key=(x,y)=>x+','+y;
function shuffled(items,random){
 const copy=items.slice();
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
 return copy;
}
function geometry(data){
 const cells=data.floorCells?.map(p=>[p.x,p.y])??Array.from({length:data.width*data.height},(_,i)=>[i%data.width,Math.floor(i/data.width)]);
 const walls=data.walls.filter(o=>cat.walls[o.style].solid).map(o=>{
  const h=['north','south'].includes(o.edge);
  return [o.x-.045,o.y-.045,o.x+(h?1:0)+.045,o.y+(h?0:1)+.045];
 });
 const props=data.furniture.filter(o=>!cat.furniture[o.type]?.designKind).map(o=>{
  const b=placement.bounds(o,cat);
  return {id:o.id,solid:o.blocksMovement??cat.furniture[o.type].blocksMovement,box:[b.left,b.top,b.right,b.bottom]};
 });
 const overlaps=(box,x,y,r)=>x+r>=box[0]&&x-r<=box[2]&&y+r>=box[1]&&y-r<=box[3];
 const blocked=(x,y,r,all=false,removed=null)=>walls.some(b=>overlaps(b,x,y,r))||props.some(o=>!removed?.has(o.id)&&(all||o.solid)&&overlaps(o.box,x,y,r));
 const occupied=new Set(cells.map(p=>key(...p)));
 function access(x,y){
  const seen=new Set(),queue=[[x,y]];
  if(blocked(x+.5,y+.5,.30))return seen;
  seen.add(key(x,y));
  for(let i=0;i<queue.length;i++){
   const [a,b]=queue[i];
   for(const [dx,dy] of Object.values(normals)){
    const u=a+dx,v=b+dy,k=key(u,v);
    if(seen.has(k)||!occupied.has(k)||blocked(u+.5,v+.5,.30)||blocked(a+.5+dx*.5,b+.5+dy*.5,.30))continue;
    seen.add(k);queue.push([u,v]);
   }
  }
  return seen;
 }
 const portals=[];
 for(const p of data.portals){

  const status=root.MindRoomPortals.inspect(data,p,cat,placement);if(!status.ok)continue;
  const [[a,b]]=root.MindRoomPortals.segment(data,p),x=a-Number(p.side==='east'),y=b-Number(p.side==='south');
  const reachable=access(x,y);if(reachable.size>1&&Array.from({length:p.width},(_,i)=>reachable.has(key(x+i*Math.abs(normals[p.side][1]),y+i*Math.abs(normals[p.side][0])))).every(Boolean))portals.push({p,x,y,reachable,gated:status.conditional===true,gates:status.gates||[]});
 }
 const gateIds=data.furniture.filter(o=>cat.furniture[o.type]?.designKind==='portcullis').map(o=>o.id),attachedGateIds=new Set(portals.flatMap(p=>p.gates));
 const orphanGates=gateIds.filter(id=>!attachedGateIds.has(id));
 return {waterCells:root.MindRoomWater?.cellIndex(data.furniture),surfaces:{furniture:data.furniture.filter(o=>cat.furniture[o.type]?.surface)},water:data.furniture.filter(o=>root.MindRoomWater?.isWater(o)),cells,blocked,portals,walls,orphanGates,gatedPorts:portals.filter(p=>p.gated)};
}
let templates;
// Grow a graph exclusively through mutually reachable Atelier portals.
// Two spacious halls reserve a clear stair bay on every resident storey.
function assemble(layout,random,count,level){
 const {rooms,doors,occ}=layout,stage=root.RockyCoastPrison;
 templates??=Object.entries({...root.RockyRoomPack,...root.CoastalChambers,...root.Tideworks,...root.HarborDistrict,...root.GreatHalls})
  .map(([id,data])=>({id,data,...geometry(data)}));
 const pool=templates.filter(t=>(t.data.level||(t.data.furniture.some(o=>o.type.startsWith('torture-')||o.type==='dungeon-torture-bench')?2:1))===level&&!t.orphanGates.length);
 const stride=Math.ceil(pool.length/10),start=(stage.runSeed-4147)*stride;
 const favored=new Set(Array.from({length:stride},(_,i)=>pool[(start+i)%pool.length]));
 const deck=shuffled(pool,random).sort((a,b)=>Number(favored.has(b))-Number(favored.has(a)));
 const foyer=rooms[1],front=[];
 for(const side of ['east','north','south']){
  const [dx,dy]=normals[side],cells=foyer.cells.filter(([x,y])=>!occ.has(key(x+dx,y+dy)));
  cells.sort((a,b)=>dx?a[1]-b[1]:a[0]-b[0]);
  const width=Math.min(4,cells.length);
  if(width){const [x,y]=cells[Math.floor((cells.length-width)/2)];front.push({host:foyer,x,y,side,width});}
 }
 function lane(x,y,side,i){
  const [dx,dy]=normals[side];return [x+i*Math.abs(dy),y+i*Math.abs(dx)];
 }
 function cap(host,x,y,side){
  if(!host.layers)return;
  const a=host.layers[0];
  (host.caps??=[]).push({x:x-a.x+Number(side==='east'),y:y-a.y+Number(side==='south'),
   edge:side==='east'||side==='west'?'west':'north',style:a.t.data.wallStyle});
 }
 const used=new Set();
 function append(kind,style,cells,parent,side,edges){
  const id=rooms.length,door={from:parent.id,to:id,side,edges};
  const r={id,kind,style,cells,parent:parent.id,exits:[door],level:0};
  rooms.push(r);doors.push(door);parent.exits.push(door);
  for(const p of cells)occ.set(key(...p),id);
  return r;
 }
 for(let i=0;i<15;i++){
  let success=false;
  for(const t of deck){
   if(used.has(t)||i<2&&!t.data.stairHall||t.gatedPorts.length&&(i<14||!Array.from(used).some(u=>u.data.furniture.some(o=>o.type==='mechanism-lever'))))continue;
   const target=[4,2,1,3,2][(i+stage.runSeed)%5];
   const options=shuffled(front,random).flatMap(socket=>(t.gatedPorts.length?t.gatedPorts:t.portals)
    .filter(port=>port.p.side===opposite[socket.side])
    .map(port=>({socket,port,width:Math.min(socket.width,port.p.width)})));
   const secondDoor=s=>s.host.layers&&s.host.exits.some(e=>e.from===s.host.id?e.side===s.side:opposite[e.side]===s.side);
   const score=o=>Math.abs(o.width-target)-(i%3!==0&&secondDoor(o.socket)?5:0);
   options.sort((a,b)=>score(a)-score(b));
   for(const {socket,port,width} of options){
    const {host,side}=socket,[dx,dy]=normals[side];
    const from=Math.floor((socket.width-width)/2),into=Math.floor((port.p.width-width)/2);
    const [x,y]=lane(socket.x,socket.y,side,from);
    const mouth=Array.from({length:width},(_,j)=>lane(x,y,side,j));
    const permitted=new Set(mouth.map(p=>key(...p)));
    const clear=([u,v])=>u>=13&&!occ.has(key(u,v))&&Object.values(normals).every(([sx,sy])=>
     !occ.has(key(u+sx,v+sy))||permitted.has(key(u+sx,v+sy)));
    const row=d=>mouth.map(([u,v])=>[u+dx*d,v+dy*d]);
    const hallCells=[];
    const paired=secondDoor(socket);
    const lengths=paired?[3,6,10,14]:[3,5];
    for(let d=1;d<=lengths.at(-1);d++){
     const strip=row(d);if(!strip.every(clear))break;
     hallCells.push(...strip);
     if(!lengths.includes(d))continue;
     const dest=row(d+1),[px,py]=lane(port.x,port.y,side,into);
     const ox=dest[0][0]-px,oy=dest[0][1]-py;
     const cells=t.cells.map(([u,v])=>[ox+u,oy+v]);
     if(!cells.every(clear))continue;
     const hall=append('gang','Verbindungsgang',hallCells,host,side,mouth.map((a,j)=>[a,row(1)[j]]));
     const r=append('raum',t.data.name,cells,hall,side,strip.map((a,j)=>[a,dest[j]]));
     r.layers=Array.from({length:count},(_,floor)=>({t,x:ox,y:oy,floor,port,removed:new Set()}));
     Object.defineProperty(r,'authored',{get:()=>r.layers[stage.storey-1]});
     for(let j=0;j<socket.width;j++)if(j<from||j>=from+width)cap(host,...lane(socket.x,socket.y,side,j),side);
     for(let j=0;j<port.p.width;j++)if(j<into||j>=into+width)cap(r,...lane(ox+port.x,oy+port.y,side,j),port.p.side);
     front.splice(front.indexOf(socket),1);
     for(const q of t.portals)if(q!==port&&!q.gated&&port.reachable.has(key(q.x,q.y)))
      front.push({host:r,x:ox+q.x,y:oy+q.y,side:q.p.side,width:q.p.width});
     used.add(t);success=true;break;
    }
    if(success)break;
   }
   if(success)break;
  }
  if(!success)return null;
 }
 if(level===4){
  const exit=front.filter(({host,x,y,side})=>{
   const [dx,dy]=normals[side];return host.layers&&[1,2].every(n=>!occ.has(key(x+dx*n,y+dy*n)));
  }).sort((a,b)=>b.host.id-a.host.id)[0];
  if(!exit)return null;
  const {host,x,y,side}=exit,[dx,dy]=normals[side];
  layout.exit={roomId:host.id,x:x+.5+dx*.5,y:y+.5+dy*.5,dx,dy,
   cells:[[x+dx,y+dy],[x+2*dx,y+2*dy]],edges:[[[x,y],[x+dx,y+dy]]]};
 }
 for(const socket of front){
  const {host,x,y,side}=socket;
  for(let j=0;j<socket.width;j++){
   const [u,v]=lane(x,y,side,j);
   if(layout.exit?.edges.some(([[a,b]])=>u===a&&v===b&&normals[side][0]===layout.exit.dx&&normals[side][1]===layout.exit.dy))continue;
   cap(host,u,v,side);
  }
 }
 for(const r of rooms)if(r.layers)for(const a of r.layers)a.walls=a.t.data.walls.concat(r.caps||[]);
 return layout;
}

function attach(layout,random,count,level=1){
 const {rooms,doors,occ}=layout;
 templates??=Object.entries({...root.RockyRoomPack,...root.CoastalChambers,...root.Tideworks,...root.HarborDistrict}).map(([id,data])=>({id,data,...geometry(data)}));
 const hosts=rooms.filter(r=>r.kind==='raum');
 const borders=hosts.flatMap(room=>room.cells.flatMap(([x,y])=>Object.entries(normals)
  .filter(([, [dx,dy]])=>!occ.has(key(x+dx,y+dy))).map(([side])=>({room,x,y,side}))));
 function append(kind,style,cells,parent,a,b,side){
  const id=rooms.length,door={from:parent.id,to:id,side,edges:[[a,b]]};
  const room={id,kind,style,cells,parent:parent.id,exits:[door],level:0};
  parent.exits.push(door);doors.push(door);rooms.push(room);for(const p of cells)occ.set(key(...p),id);
  return room;
 }
 let index=0;
 const pool=templates.filter(({data})=>{
  if(data.level)return data.level===level;
  const prisonProps=data.furniture.some(o=>o.type.startsWith('torture-')||o.type==='dungeon-torture-bench');
  return !root.CoastalChambers||level===(prisonProps?2:1);
 });
 // Rotate a complete slice of the pool across the ten playable seeds. The
 // remaining slots stay shuffled and every attachment still checks free space.
 const candidates=shuffled(pool,random);
 if(root.Tideworks&&pool.length){
  const stride=Math.ceil(pool.length/10);
  const first=(root.RockyCoastPrison.runSeed-4147)*stride;
  const preferred=new Set(Array.from({length:stride},(_,i)=>pool[(first+i)%pool.length]));
  candidates.sort((a,b)=>Number(preferred.has(b))-Number(preferred.has(a)));
 }
 for(const t of candidates){
  if(index===7)break;
  if(t.orphanGates?.length)return null;
  let placed=false;
  for(const host of shuffled(borders,random)){
   const [dx,dy]=normals[host.side],a=[host.x,host.y];
   if(host.room.exits.some(d=>d.edges.some(pair=>pair.some(([x,y])=>Math.hypot(x-host.x,y-host.y)<3))))continue;
   const passage=[1,2,3].map(i=>[a[0]+i*dx,a[1]+i*dy]);
   const clear=p=>p[0]>=13&&!occ.has(key(...p))&&Object.values(normals).every(([i,j])=>!occ.has(key(p[0]+i,p[1]+j))||p[0]+i===a[0]&&p[1]+j===a[1]);
   if(!passage.every(clear))continue;
   const dest=[a[0]+4*dx,a[1]+4*dy];
   const allowedPorts=t.gatedPorts?.length?t.gatedPorts:t.portals;
   for(const port of shuffled(allowedPorts,random).filter(q=>q.p.side===opposite[host.side])){
    const x=dest[0]-port.x,y=dest[1]-port.y,cells=t.cells.map(([u,v])=>[x+u,y+v]);
    if(!cells.every(clear))continue;
    const hall=append('gang','Verbindungsgang',passage,host.room,a,passage[0],host.side);
    const room=append('raum',t.data.level?t.data.name:'Kammer',cells,hall,passage[2],dest,host.side);
    room.authored={t,x,y,floor:index++%count,removed:new Set(),port};placed=true;break;
   }
   if(placed)break;
  }

 }
 const placed=rooms.filter(room=>room.authored);
 if(placed.some(room=>room.authored.port.gated)&&!placed.some(room=>
  room.authored.t.data.furniture.some(o=>o.type==='mechanism-lever')))return null;
 return index===7?layout:null;
}
const images=new Map();
function image(path){
 if(!images.has(path)){const img=new Image();img.src='beta/room-editor/'+path+(/assets\/joinery\/(?:broken|oak)-beam-/.test(path)?'?v=interiors1':path.startsWith('assets/workshop/')?'?v=halls1':'');images.set(path,img);}
 const img=images.get(path);return img.complete&&img.naturalWidth?img:null;
}
function furniture(o,pt,depth){
 const spec=cat.furniture[o.type];if(!spec||spec.designKind&&!spec.frame)return null;
 const path=spec.asset+'-'+(((o.rot??0)+(spec.spriteTurn||0))%360)+'.'+(spec.extension||'webp');
 const img=image(path),physical=spec.category==='lighting'||o.type==='prison-table';
 const ortho=spec.category==='lighting'?3.5:3.35;
 const size=spec.frame?cat.projection.stepX*Math.SQRT2*spec.frame:physical?cat.projection.stepX*Math.SQRT2*ortho:184*(spec.editorSpriteScale||1);
 return img&&{image:img,key:path,x:pt.x,y:pt.y,width:size,height:size,originX:.5,originY:spec.originY??(physical?.5+.72*Math.sqrt(2/3)/ortho:.683),depth};
}
function authoredAt(x,y){
 const g=root.AlleyGenerator,p=root.RockyCoastPrison;
 if(!p?.enabled||p.isExterior||!g)return null;
 const a=g.rooms[g.roomAt(x/48,y/48)]?.authored;
 return a?.floor===p.storey-1?a:null;
}
function terrainStep(x,y,nx,ny){
 const a=authoredAt(nx,ny)||authoredAt(x,y);
 if(!a?.t.surfaces.furniture.length)return true;
 return root.MindRoomArchitecture.transition(a.t.surfaces,cat,placement,
  {x:x/48-a.x,y:y/48-a.y},{x:nx/48-a.x,y:ny/48-a.y},a.removed).allowed;
}
function waterDepth(x,y){
 const prison=root.RockyCoastPrison,g=root.AlleyGenerator;
 if(!prison?.enabled||prison.isExterior||!g)return 0;
 const a=g.rooms[g.roomAt(x/48,y/48)]?.authored;
 if(!a||a.floor!==prison.storey-1||!a.t.water.length)return 0;
 const u=x/48-a.x,v=y/48-a.y;
 if(root.AlleyRoomPackArt.lift(a,x/48,y/48)>0)return 0;
 let depth=0;
 for(const o of a.t.water)if(!a.removed.has(o.id)&&root.MindRoomWater.contains(o,cat.furniture[o.type],u,v,root.MindRoomWater.neighborsAt(a.t.waterCells,o)))
  depth=Math.max(depth,root.MindRoomLevelDesign.normalize(cat.furniture[o.type],o.design).depth);
 return depth;
}
// Continuous segment/footprint intersection shared by ranged object hits.
function segmentBox(ax,ay,bx,by,box){
 let enter=0,exit=1;
 for(const [a,d,lo,hi] of [[ax,bx-ax,box.left,box.right],[ay,by-ay,box.top,box.bottom]]){
  if(Math.abs(d)<1e-9){if(a<lo||a>hi)return null;continue;}
  const t1=(lo-a)/d,t2=(hi-a)/d;
  enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));
  if(enter>exit)return null;
 }
 return enter;
}
function sweepFurniture(ax,ay,bx,by,floor){
 const g=root.AlleyGenerator,p=root.RockyCoastPrison;
 if(!p?.enabled||p.isExterior||!g||floor!==p.storey-1)return null;
 const v=root.AlleyVertical?.state;
 if(v?.floor||v?.transition||v?.stairRide)return null;
 let first=null;
 // At most a few neighboring cells per 6px projectile substep.
 const rooms=new Set();
 for(let u=Math.floor((Math.min(ax,bx)-2)/48);u<=Math.floor((Math.max(ax,bx)+2)/48);u++)
  for(let w=Math.floor((Math.min(ay,by)-2)/48);w<=Math.floor((Math.max(ay,by)+2)/48);w++){
   const a=g.rooms[g.roomAt(u,w)]?.authored;if(a?.floor===floor)rooms.add(a);
  }
 for(const a of rooms)for(const o of a.t.data.furniture){
  const spec=cat.furniture[o.type];
  if(!spec||spec.designKind||a.removed.has(o.id)||!(o.destroyable??spec.destroyable))continue;
  const b=placement.bounds(o,cat),pad=2;
  const box={left:(a.x+b.left)*48-pad,right:(a.x+b.right)*48+pad,top:(a.y+b.top)*48-pad,bottom:(a.y+b.bottom)*48+pad};
  const t=segmentBox(ax,ay,bx,by,box);
  if(t===null||first&&t>=first.t)continue;
  first={a,o,spec,t,x:ax+(bx-ax)*t,y:ay+(by-ay)*t};
 }
 return first;
}
function withoutFurniture(hit,read){
 const {a,o}=hit,wasRemoved=a.removed.has(o.id);
 a.removed.add(o.id);
 try{return read();}finally{if(!wasRemoved)a.removed.delete(o.id);}
}
root.AlleyRoomPack={assemble,attach,cat,image,furniture,shuffled,waterDepth,terrainStep,segmentBox,sweepFurniture,withoutFurniture};
})(window);

