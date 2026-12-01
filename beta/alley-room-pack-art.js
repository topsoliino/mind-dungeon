// Reuse the editor's physical UV scale, grille crop and sprite foot anchors.
(function(root){
'use strict';
const {cat,image,furniture}=root.AlleyRoomPack;
const sx=cat.projection.stepX,sy=cat.projection.stepY,cache=new Map();
function bitmap(key,w,h,paint){
 if(!cache.has(key)){
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);
  paint(canvas.getContext('2d'));cache.set(key,canvas);
 }
 return cache.get(key);
}
function floorArt(t){
 const spec=cat.floors[t.data.floorStyle],img=image(spec.asset);
 if(!img)return null;
 const {width:w,height:h}=t.data;
 return bitmap('floor/'+t.id,(w+h)*sx+2,(w+h)*sy+2,ctx=>{
  ctx.translate(h*sx+1,1);ctx.transform(sx,sy,-sx,sy,0,0);
  const pattern=ctx.createPattern(img,'repeat');
  pattern.setTransform(new DOMMatrix().scale(spec.worldWidth/img.width,spec.worldWidth/img.height));
  ctx.fillStyle=pattern;ctx.beginPath();
  for(const [x,y] of t.cells)ctx.rect(x,y,1,1);
  ctx.fill();
 });
}
function wallArt(o){
 const spec=cat.walls[o.style],h=spec.height*48;
 if(!h)return null;
 const img=image(spec.asset);
 if(!img)return null;
 const horizontal=o.edge==='north'||o.edge==='south',along=horizontal?o.x:o.y;
 const key=['wall',o.style,horizontal,along].join('/');
 const canvas=bitmap(key,sx+2,sy+h+2,ctx=>{
  ctx.translate(horizontal?1:sx+1,1);
  ctx.transform(horizontal?sx:-sx,sy,0,h,0,0);
  if(spec.render==='blender-bars'){
   const sw=img.width/spec.cameraOrthoScale,sh=img.height*spec.height/spec.cameraOrthoScale;
   ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,0,0,1,1);
  }else{
   const pattern=ctx.createPattern(img,'repeat');
   pattern.setTransform(new DOMMatrix().translate(-along,0).scale(spec.worldWidth/img.width,spec.worldWidth/spec.height/img.height));
   ctx.fillStyle=pattern;ctx.fillRect(0,0,1,1);
  }
 });
 return {canvas,key,dx:horizontal?-1:-sx-1,dy:-h-1};
}
function lift(a,x,y){
 return root.MindRoomArchitecture.surfaceAt(a.t.surfaces,cat,x-a.x,y-a.y,root.MindRoomPlacement,a.removed).height*sx;
}
const wakes=new WeakMap();
function wakeSprites(sprites,a,player,world,depth,alpha,now){
 if(!a.t.water?.length||!player&&!wakes.has(a))return;
 let trail=wakes.get(a)||[];
 trail=trail.filter(r=>now-r.time<.65);
 const last=trail[trail.length-1];
 if(player?.moving&&(!last||now-last.time>.18)&&root.AlleyRoomPack.waterDepth(player.x,player.y)){
  trail.push({x:player.x/48-a.x,y:player.y/48-a.y,time:now});
 }
 wakes.set(a,trail);
 if(!trail.length)return;
 const ring=bitmap('wake-ring',48,28,ctx=>{
  ctx.strokeStyle='#b4caca';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(24,14,22,11,0,0,Math.PI*2);ctx.stroke();
 });
 for(const r of trail){
  const age=(now-r.time)/.65,p=world(r.x,r.y),size=10+24*age;
  sprites.push({image:ring,key:'authored/wake-ring',x:p.x,y:p.y,width:size,height:size*.55,originX:.5,originY:.5,alpha:(1-age)*alpha*.52,depth:depth-.24});
 }
}
function appendLight(sprites,o,spec,world,depth,objectDepth,alpha,now){
   if(spec.lights&&o.lit!==false){
    for(const l of root.MindRoomEnvironment.lightPoints(o,spec)){
     const p=world(l.x,l.y),phase=Math.floor(now*12+l.phase)%12;
     const flame=bitmap('flame/'+phase,36,52,ctx=>root.MindRoomEnvironment.drawFlame(ctx,{x:18,y:50},1,l.phase,phase/12,1));
     const glow=bitmap('warm-light',128,128,ctx=>{
      const g=ctx.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,172,78,.31)');g.addColorStop(.4,'rgba(238,117,43,.16)');g.addColorStop(1,'rgba(208,79,20,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
     });
     const radius=l.radius*sx*(1+.035*Math.sin(now*9+l.phase));
     sprites.push({image:glow,key:'authored/warm-light',x:p.x,y:p.y-l.z*12,width:radius*2,height:radius*1.24,originX:.5,originY:.5,depth:depth-.21,alpha});
     sprites.push({image:flame,key:'authored/flame/'+phase,x:p.x,y:p.y-l.z*sx,width:36*l.size,height:52*l.size,originX:.5,originY:50/52,depth:objectDepth+.01,alpha});
    }
   }
}
const hallLights=new WeakMap();
function appendHallLights(sprites,g,iso,z,alpha,onScreen){
 if(alpha<=0)return;
 if(!hallLights.has(g)){
  const lights=[];
  for(const room of g.rooms.filter(r=>r.kind==='gang')){
   const walls=g.walls.filter(w=>w.room===room.id&&(w.side==='north'||w.side==='west')).sort((a,b)=>(b.end-b.start)-(a.end-a.start));
   for(const w of walls.slice(0,1)){
    const count=Math.ceil((w.end-w.start)/5);
    for(let i=0;i<count;i++){
     const along=w.start+(i+.5)*(w.end-w.start)/count,north=w.side==='north';
     lights.push({id:'hall-'+room.id+'-'+i,type:'light-torch-iron',rot:north?180:90,x:north?along:w.p+.18,y:north?w.p+.18:along});
    }
   }
  }
  hallLights.set(g,lights);
 }
 const world=(x,y)=>iso.toView(x*48,y*48,z),depth=z?4000:0,now=performance.now()/1000;
 for(const o of hallLights.get(g)){
  if(!onScreen({x:o.x*48,y:o.y*48},130))continue;
  const pt=world(o.x,o.y),obj=furniture(o,pt,depth+pt.y+.1);
  if(!obj)continue;
  obj.alpha=alpha;sprites.push(obj);appendLight(sprites,o,cat.furniture[o.type],world,depth,obj.depth,alpha,now);
 }
}
function append(sprites,a,iso,z,alpha,player=null){
 if(alpha<=0)return;
 const {t}=a,world=(x,y)=>iso.toView((x+a.x)*48,(y+a.y)*48,z);
 const now=performance.now()/1000;
 const depth=z?4000:0,origin=world(0,0),ground=floorArt(t);
 function layer(img,key,x,y,d){
  sprites.push({image:img,key:'authored/'+key,x,y,width:img.width,height:img.height,depth:d,originX:0,originY:0,alpha});
 }
 if(ground)layer(ground,t.id,origin.x-t.data.height*sx-1,origin.y-1,depth-.5);
 for(const wall of a.walls??t.data.walls){
  // A camera-facing boundary is hidden; internal partitions stay visible.
  if(!root.MindRoomShape.has(t.data,wall.x,wall.y))continue;
  const art=wallArt(wall);if(!art)continue;
  const pt=world(wall.x,wall.y);
  layer(art.canvas,art.key,pt.x+art.dx,pt.y+art.dy,depth+pt.y+sy*.5);
 }
 for(const o of t.data.furniture){
  if(a.removed.has(o.id))continue;
  const pt=world(o.x,o.y),clutter=cat.furniture[o.type].category==='floor-clutter';
  const spec=cat.furniture[o.type];
  if(spec.category==='ceiling'&&spec.frame)pt.y-=(o.design?.z||2.2)*sx;
  if(!spec.frame&&['liquid','ceiling','atmosphere'].includes(spec.category)){
   const water=root.MindRoomWater.isWater(o);
   const drip=spec.designKind==='drip',period=1.6-.7*(o.design?.intensity??.55);
   const phase=drip?Math.floor((now/period+(o.x+o.y)*.17)*24)%24:spec.category==='ceiling'?0:water?Math.floor(now*12)%24:Math.floor(now*6)%8;
   const bits=water?root.MindRoomWater.neighborsAt(t.waterCells,o):0;
   const key='detail/'+bits+'/'+o.type+'/'+o.rot+'/'+phase+'/'+JSON.stringify(o.design||{});
   const cell=o.type==='water-cell',cx=cell?Math.ceil(sx)+1:120,cy=cell?Math.ceil(sy)+3:160;
   const stamp=bitmap(key,cx*2,cell?cy*2:240,ctx=>{
    const project=(x,y,z)=>({x:cx+((x-o.x)-(y-o.y))*sx,y:cy+((x-o.x)+(y-o.y))*sy-z*48});
    root.MindRoomLevelDesign.draw(ctx,o,spec,project,1,drip?phase*period/24:water?phase/12:phase*.22,true,null,false,null,bits);
   });
   layer(stamp,key,pt.x-cx,pt.y-cy,depth+(spec.category==='liquid'?-.3:pt.y+.15));
   continue;
  }
  const obj=furniture(o,pt,depth+(spec.surface?-.18:clutter?-.2:world(o.x,o.y).y+.1));
  if(obj){
   obj.alpha=alpha*(player&&spec.category==='ceiling'&&Math.hypot(player.x/48-a.x-o.x,player.y/48-a.y-o.y)<1.25?.3:1);sprites.push(obj);
   for(const acc of cat.tableItems(o)){
    const path=acc.asset+'-'+acc.rot+'.webp',img=image(path);
    if(img){const p=world(acc.x,acc.y),w=sx*Math.SQRT2;sprites.push({key:path,image:img,x:p.x,y:p.y-acc.z*sx,width:w,height:w,originX:.5,originY:acc.originY,depth:obj.depth+.005,alpha});}
   }
   appendLight(sprites,o,spec,world,depth,obj.depth,alpha,now);
  }
 }
 wakeSprites(sprites,a,player,world,depth,alpha,now);
}
root.AlleyRoomPackArt={append,appendHallLights,lift};
})(window);

