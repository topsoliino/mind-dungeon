// Real render functions and projectile handlers, no image downloads needed.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync('beta/'+name,'utf8');
const extract=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j);};
const w={};new Function('window',read('alley-stair-geometry.js'))(w);
const render=extract(read('alley-vertical.js'),'function createLayers(','// Clicks target a 3D point');
let cases=0;
for(const kind of ['switchback','switchback-closed'])for(let rotation=0;rotation<4;rotation++){
 let plan=w.AlleyStairGeometry.make(kind);
 const rotate=p=>{let q={...p};for(let k=0;k<rotation;k++){const x=q.x;q.x=-q.y;q.y=x;}return q;};
 plan={...plan,steps:plan.steps.map(s=>({...s,center:rotate(s.center),corners:s.corners.map(rotate)})),landings:plan.landings.map(l=>({...l,corners:l.corners.map(rotate)}))};
 let active;
 const project=(x,y,z=0)=>Object.assign([(x-y)*42,(x+y)*24-z],{z,u:x,v:y});
 const painter={project,polygon(){},line(){},cacheObject(area,height,draw){active=[];draw({});return {canvas:{},x:0,y:0,faces:active};},
 pattern(ctx,material,points,matrix){
  const flat=points.every(p=>Math.abs(p.z-points[0].z)<1e-8);
  assert.equal(material,flat?'stairFloor':'stairWall');
  active.push({material,points,matrix});
 }};
 const layers=new Function('plan','HEIGHT','upper','generator','prison','ladders','connectors','key','painter',render+'\nreturn createLayers(painter);')(plan,132,new Set(),{portals:[]},null,[],[],(x,y)=>x+','+y,painter);
 const landing=layers.filter(x=>x.kind==='stair-landing');
 assert(landing.length>1);assert.equal(layers.filter(x=>x.kind==='stair-tread').length,16);
 const area=landing.reduce((sum,o)=>sum+o.image.faces.filter(f=>f.material==='stairFloor').reduce((n,f)=>{const p=f.points;return n+Math.abs(p.reduce((a,q,i)=>a+q.u*p[(i+1)%p.length].v-q.v*p[(i+1)%p.length].u,0)/2);},0),0);
 assert(Math.abs(area-6.3*1.87)<1e-6,'No gap or extra tread in intermediate landing');cases++;
}
console.log(cases+' U-stair orientation/material/landing cases: OK');
const roomSource=read('alley-room-pack.js'),html=read('index.html');
const damage=extract(html,'function hitAuthoredFurniture(','function hitFurniture(');
const shots=extract(html,'function hitRockySeal(','function triggerMadness(');
const simulate=new Function('roomSource','blocked','floor','reverse',`
const window={MindRoomKit:{catalog:{furniture:{crate:{destroyable:true,maxHP:60},pillar:{destroyable:false}}}},MindRoomPlacement:{bounds:o=>({left:o.x-.5,right:o.x+.5,top:o.y-.5,bottom:o.y+.5})},RockyCoastPrison:{enabled:true,storey:1},AlleyVertical:{state:{floor:0}}};
const room={x:0,y:0,floor:0,removed:new Set(),t:{id:'test',data:{furniture:[{id:'crate',type:'crate',x:2,y:2}]}}};
let invalidations=0,impacts=0,saves=0;
window.AlleyGenerator={rooms:[{authored:room}],roomAt:()=>0,seed:1,clearNavigation(){invalidations++;}};
new Function('window',roomSource)(window);
const save={},noop=()=>{},persist=()=>saves++,burst=noop,shockWater=noop,realHero={},enemies=[],applyWeaponHit=noop,landArrow=noop,actorRadius=()=>14,tell=noop,breakImpact=()=>impacts++,gateBlocked=()=>false,inRest=()=>false,gateLineBlocked=()=>false,alleyEnemyPursuit=null;
const origin={x:reverse?145:45,y:96},angle=reverse?Math.PI:0;
const wall=(x,y)=>(!room.removed.has('crate')&&x>=72&&x<=120&&y>=72&&y<=120)||(blocked&&Math.abs(x-origin.x)>10);
const alley={clearLine(ax,ay,bx,by){const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/3));for(let i=1;i<=n;i++)if(wall(ax+(bx-ax)*i/n,ay+(by-ay)*i/n))return false;return true;}};
const world={towerAir:()=>false,doorAt:()=>null,furnitureAt:()=>null};
let heroShots=[];
${damage}
${shots}
for(let i=0;i<2;i++){heroShots=[{...origin,origin,angle,speed:300,remaining:100,amount:30,profile:{projectile:'arrow'},restOnly:false,alleyFloor:floor}];updateHeroShots(.25);}
return {hp:save.rockySites?.['room1/1/test/crate']?.hp,removed:room.removed.has('crate'),invalidations,impacts,saves};
`);
for(const reverse of [false,true]){
 const result=simulate(roomSource,false,0,reverse);assert.deepEqual(result,{hp:0,removed:true,invalidations:1,impacts:2,saves:2});
 assert.equal(simulate(roomSource,true,0,reverse).hp,undefined);
 assert.equal(simulate(roomSource,false,1,reverse).hp,undefined);
}
console.log('Arrow damage, obstruction, floor isolation, HP save and navigation invalidation: OK');
const ctx=new Proxy({},{get:()=>()=>{},set:()=>true}),root={};
new Function('window',read('dungeon-enemies.js'))(root);
new Function('window','document',read('ash-warden-fallback.js'))(root,{createElement:()=>({getContext:()=>ctx})});
for(let i=0;i<32;i++){
 const view=i*Math.PI/16,q=root.AshWardenFallback.draw({ash:'short',x:0,y:0,facing:view},{clip:'idle',t:.1},{viewAngle:a=>a,toView:(x,y,z)=>({x,y:y-z})});
 const dir=Number(q.key.split('-')[3]),a=dir*Math.PI/8,front=[Math.sin(a),-Math.cos(a)/Math.sqrt(3)];
 assert((front[0]*Math.cos(view)+front[1]*Math.sin(view))/Math.hypot(...front)>.95);
}
console.log('32 projected Warden facing angles: OK');
