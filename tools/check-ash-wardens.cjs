// Warden regression: actual seed generator, battle simulation and ladder routing.
const assert=require('node:assert/strict');
global.window={};
require('../beta/dungeon-enemies.js');
require('../beta/alley-enemy-pursuit.js');
require('../beta/dungeon-enemy-sim.js');
const rules=window.DungeonEnemies,no=()=>false,noop=()=>{};
const rooms=Array.from({length:10},(_,i)=>({id:i,kind:'raum',cells:Array.from({length:16},(_,j)=>[i*6+5+j%4,5+Math.floor(j/4)])}));
const scene={spawn:{x:0,y:0},walkable:()=>true,routeTo:()=>({steps:[]})};
const occupied=[{x:6*48,y:6*48,roomId:0}];
const variants=new Set();let pairs=0,mixed=0,solo=0;
for(let seed=1;seed<=50;seed++)for(let level=1;level<=5;level++){
 const result=rules.ashEncounters({seed,dungeonLevel:level,rooms},scene,occupied,0);
 assert.deepEqual(result,rules.ashEncounters({seed,dungeonLevel:level,rooms},scene,occupied,0));
 if(level===1||level===5){assert.equal(result.length,0);continue;}
 assert(result.length>=2&&result.length<=(level===4?4:3));
 for(const e of result){
  variants.add(e.ash);assert(rules.isAsh(e));assert(Number.isFinite(rules.health(e.type,false,level)));
  assert(occupied.every(p=>Math.hypot(p.x-e.x,p.y-e.y)>=76));
  if(e.roomId===0)mixed++;
 }
 for(const room of rooms){const n=result.filter(e=>e.roomId===room.id).length;assert(n<=2);if(n===2)pairs++;if(n===1)solo++;}
}
assert.equal(variants.size,4);assert(pairs&&mixed&&solo);
const v={state:{floor:1},height:132,connectors:[{kind:'ladder',bottom:{x:1,y:1},top:{x:1,y:1},duration:1}],pose:(c,up,t)=>({x:48,y:48,z:t*132,angle:0})};
const pursuit=window.AlleyEnemyPursuit.create(v,{clearLineOnFloor:no,routeToFloor:(_,p)=>({steps:[p]})});
const climber={type:21,ash:'short',x:48,y:48,alleyFloor:0,hp:100,alleyHome:{x:48,y:48,floor:0},alleyMode:'investigate',alleyLastSeen:{x:48,y:48,floor:1,time:0}};
pursuit.update(climber,{x:48,y:48},.01,0,noop);assert(climber.alleyClimb);
pursuit.update(climber,{x:48,y:48},1,1,noop);assert.equal(climber.alleyFloor,1);

function encounter(type,distance,random,allies=[],hp=100){
 const actor={x:distance,y:0,hp:100,alleyFloor:0};
 const e={type,ash:['short','medium','long','morningstar'][type-21],x:0,y:0,hp,max:100,angle:0,phase:0,windup:0,attack:0,hit:0,size:1,aggro:5,alleyFloor:0};
 const state={bolts:[],waterArcs:[],enemyHazards:[],stormStrikes:[],webShots:[],webPatches:[],soulVessels:[]},hits=[];
 const floor={W:100,H:100,pressurePlates:[],regionAt:()=>0,inRest:no,outsideAt:no,valid:()=>true,furnitureAt:no,furnitureBetween:no,gateLineBlocked:no,furnitureBlocked:no,wall:no,gateBlocked:no,doorAt:no,layerAt:()=>0};
 const sim=window.DungeonEnemySim.create({floor,enemyRules:rules,state,save:{floor:2},items:{foes:[],foeAttack:[]},balance:{counterSeconds:.3},alleyEnemyPursuit:{update:no,heroFloor:()=>actor.alleyFloor,stairLine:no,moveOnStairs:no},actorRadius:()=>12,nearActor:no,enemyEncounterReady:()=>true,coopActors:()=>[actor],getEnemies:()=>[e,...allies],takeDamage:(hero,amount,split)=>{hits.push({amount,split});return true;},maxHP:()=>100,rand:()=>random,soundWorld:noop,landArrow:noop,burst:noop,moveActor:(e,dx,dy)=>{e.x+=dx;e.y+=dy;}});
 let t=0;const step=(n=1)=>{for(let i=0;i<n;i++){sim.act(e,.01,actor,t,1280,720);t+=.01;}};
 return {e,actor,state,hits,step,sim};
}
for(let type=21;type<=24;type++){const x=encounter(type,50,.95);x.step(40);assert.equal(x.hits.length,0);x.step(160);assert.equal(x.hits.length,1);assert.equal(x.hits[0].amount,[17,22,27,34][type-21]);}
const heavy=encounter(24,60,.1);heavy.step(160);assert.equal(heavy.state.enemyHazards.length,1);assert.equal(heavy.state.enemyHazards[0].alleyFloor,0);
const ally={type:22,ash:'medium',x:30,y:0,hp:100,aggro:0,alleyFloor:0};
const horn=encounter(21,100,.1,[ally]);horn.step();assert.equal(horn.e.ashAction.name,'horn');horn.e.hp--;horn.step(120);assert(!ally.aggro);
const ally2={...ally};const horn2=encounter(21,100,.1,[ally2]);horn2.step(120);assert(ally2.aggro>0&&ally2.alleyLastSeen.floor===0);
const potion=encounter(23,60,.1,[],50);potion.step(120);assert(potion.e.ashBuff>0&&potion.e.ashPotionUsed);
console.log('Ash Warden: 250 seed/level cases, all four attacks, ladder, interruption, alarm, tonic and fire passed.');

for(let type=21;type<=24;type++){
 const e={type,x:0,y:0};
 for(const name of type===24?['swing','slam']:['swing','thrust']){
  const a={name,angle:0};
  assert(!rules.ashContact(e,{x:50,y:0},a,0,.54,14));
  assert(rules.ashContact(e,{x:50,y:0},a,.59,.75,14));
  assert(!rules.ashContact(e,{x:-70,y:0},a,.59,.75,14));
  assert(!rules.ashContact(e,{x:180,y:0},a,.59,.75,14));
 }
}
const short={type:21,x:0,y:0},long={type:23,x:0,y:0},thrust={name:'thrust',angle:0};
assert(!rules.ashContact(short,{x:130,y:0},thrust,.59,.75,14));
assert(rules.ashContact(long,{x:130,y:0},thrust,.59,.75,14));
const dodge=encounter(21,50,.95);dodge.step(40);dodge.actor.x=-70;dodge.step(160);assert.equal(dodge.hits.length,0);
console.log('Warden anticipation, one-hit contact window, weapon lengths, rear whiff and dodge: OK');
