window.DungeonEnemies = (() => {
 'use strict';
 const attacks=[
  {id:'charge',range:220,windup:.68,recovery:.45,color:'#d9ac70',speed:56},
  {id:'rift',range:190,windup:.58,recovery:.38,color:'#c18add',speed:63},
  {id:'web',range:285,windup:.48,recovery:.48,color:'#e6d9c5',speed:80},
  {id:'reap',range:112,windup:.59,recovery:.44,color:'#e6ae8a',speed:52},
  {id:'frost',range:260,windup:.82,recovery:.62,color:'#9ce6ff',speed:45},
  {id:'grab',range:100,windup:.64,recovery:.50,color:'#b7a270',speed:46},
  {id:'bite',range:45,windup:.26,recovery:.36,color:'#d0b179',speed:117},
  {id:'bow',range:285,windup:.64,recovery:.54,color:'#e9d5a5',speed:48},
  {id:'crossbow',range:315,windup:.86,recovery:.73,color:'#beac7d',speed:40},
  {id:'lion',range:160,windup:.55,recovery:.68,color:'#e9be7a',speed:110},
  {id:'lioness',range:170,windup:.43,recovery:.57,color:'#efd496',speed:123},
  {id:'bat-fire',range:195,windup:.85,recovery:.75,color:'#f3a269',speed:160},
  {id:'bat-lightning',range:240,windup:1.02,recovery:.92,color:'#e6d68d',speed:151},
  {id:'rat-bite',range:43,windup:.23,recovery:.36,color:'#b98e87',speed:148},
  {id:'electrode',range:100,windup:.47,recovery:.54,color:'#8edbff',speed:88},
  {id:'eagle',range:290,windup:.65,recovery:.65,color:'#e8ca96',speed:113},
  {id:'grab',range:100,windup:.64,recovery:.50,color:'#a7e4ff',speed:46},
  {id:'crossbow',range:315,windup:.86,recovery:.73,color:'#a7e4ff',speed:40},
  {id:'veil',range:76,windup:.54,recovery:.76,color:'#ded2bc',speed:96},
  {id:'veil',range:76,windup:.54,recovery:.76,color:'#b48bbd',speed:108},
  {id:'dog-bite',range:58,windup:.35,recovery:.46,color:'#bd9574',speed:136},
  ...[[72,.48,.42,86],[100,.64,.50,78],[128,.83,.65,70],[110,1.02,.82,62]].map(([range,windup,recovery,speed])=>({id:'ash-warden',range,windup,recovery,speed,color:'#f68137'}))
 ];
 const depthFactor=depth=>1.5**Math.max(0,depth-1);
 const profiles=[
  {hp:140,balance:67,sight:.47}, // Anstürmer
  {hp:110,balance:44,sight:.59}, // Priester
  {hp:72,balance:36,sight:.38}, // Spinne
  {hp:100,balance:49,sight:.51}, // Skelett
  {hp:125,balance:58,sight:.65}, // Frostgeist
  {hp:135,balance:54,sight:.25}, // Zombie
  {hp:60,balance:24,sight:.34}, // Schlange
  {hp:90,balance:39,sight:.75}, // Bogen
  {hp:120,balance:46,sight:.68}, // Armbrust
  {hp:140,balance:60,sight:.58}, {hp:112,balance:47,sight:.60},
  {hp:31,balance:16,sight:.63},{hp:35,balance:18,sight:.67},
  {hp:49,balance:25,sight:.48},{hp:122,balance:50,sight:.55},
  {hp:105,balance:31,sight:.55},{hp:145,balance:54,sight:.30},{hp:125,balance:46,sight:.68},
  {hp:88,balance:37,sight:.65},{hp:96,balance:42,sight:.68},{hp:72,balance:29,sight:.59},
  {hp:145,balance:62,sight:.53},{hp:155,balance:67,sight:.54},{hp:165,balance:72,sight:.55},{hp:185,balance:80,sight:.52}
 ];
 function health(type,boss,depth){
  return Math.round((profiles[type].hp+(type===BAT||type===STORM_BAT||type===RAT?14:50)*Math.max(0,depth-1))*(boss?1.5:1));
 }
 function eyeRange(type,boss,width,height,angle){
  const dx=Math.cos(angle)/Math.max(width,1),dy=Math.sin(angle)/Math.max(height,1);
  return Math.min(.75,profiles[type].sight+(boss?.07:0))/Math.hypot(dx,dy);
 }
 const balance=(type,boss)=>profiles[type].balance+(boss?14:0);
 function knockbackDistance(impact,stability){
  const difference=impact-stability;
  if(difference>=30)return 22;
  if(difference>0)return 9;
  if(difference>=-20)return 4;
  return 0;
 }
 function resistances(profile,depth){
  return Object.fromEntries(Object.entries(profile).map(([type,base])=>[
   type,base>0&&base<1?Math.min(.9,base*depthFactor(depth)):base
  ]));
 }
 function turn(angle,target,limit){
  const difference=Math.atan2(Math.sin(target-angle),Math.cos(target-angle));
  return angle+Math.max(-limit,Math.min(limit,difference));
 }
 // Sprite frames 0–3 walk, 4–7 anticipate, 8–11 attack, 12–15 recover.
 function spriteFrame(e){
  const a=attacks[e.type];
  if(e.type===EAGLE){
   if(e.runAttack>0)return 12+Math.min(5,Math.floor((1-e.runAttack/e.runDuration)*6));
   if(e.windup>0)return 8+Math.min(3,Math.floor((1-e.windup/a.windup)*4));
   if(e.recover>0)return 18+Math.min(5,Math.floor((1-e.recover/a.recovery)*6));
   return Math.floor(e.phase*(e.moving?14:10))%8;
  }
  if(e.veilPhase==='turn')return 4+Math.min(3,Math.floor((1-e.veilTime/a.windup)*4));
  if(e.veilPhase==='strike')return 8+Math.min(3,Math.floor((1-e.veilTime/.36)*4));
  if(e.runAttack>0)return 8+Math.min(3,Math.floor((1-e.runAttack/e.runDuration)*4));
  if(e.windup>0)return 4+Math.min(3,Math.floor((1-e.windup/a.windup)*4));
  if(e.recover>0)return 12+Math.min(3,Math.floor((1-e.recover/a.recovery)*4));
  return Math.floor(e.phase*(e.moving?11:3))%4;
 }
 const PRIEST=1,SKELETON=3,ZOMBIE=5,SNAKE=6,ARCHER=7,CROSSBOW=8,LION=9,LIONESS=10,BAT=11,STORM_BAT=12,RAT=13,ELECTRO_RAT=14,EAGLE=15,FROST_ZOMBIE=16,FROST_CROSSBOW=17;
 const WHITE_ORC=18,BLACK_ORC=19,STREET_DOG=20;
 const ASH_SHORT=21,ASH_MEDIUM=22,ASH_LONG=23,ASH_MORNINGSTAR=24;
 const isAsh=e=>e.type>=ASH_SHORT&&e.type<=ASH_MORNINGSTAR;
 const isOrc=e=>e.type===WHITE_ORC||e.type===BLACK_ORC;
 const names=['Anstürmer','Dunkelpriester','Spinne','Skelett','Frostgeist','Zombie','Schlange','Skelettbogenschütze',
  'Armbrustzombie','Löwe','Löwin','Feuerfledermaus','Sturmfledermaus','Kleine Ratte','Elektrodenratte','Adler',
  'Eiszombie','Armbrust-Eiszombie','Ork in weißer Robe','Ork in schwarzer Robe','Straßenhund','Aschewärter · kurzer Brandstab','Aschewärter · Brandstab','Aschewärter · langer Brandstab','Aschewärter · Morgenstern'];
 function damageOrigin(enemy,action){
  const name=enemy?.type===SNAKE&&enemy.fireSnake?'Feuerschlange':names[enemy?.type];
  return {source:name?(enemy.boss?'Elite · ':'')+name:'Umgebung',action};
 }
 function physicalImpactCue(type,weapon){
  if(type===SKELETON||type===ARCHER)return 'hit_bone';
  if(type===0||type===PRIEST||isAsh({type}))return 'hit_metal';
  if(type===4)return 'hit_stone';
  return ['blade','dagger','rapier','greatsword','spear'].includes(weapon)||weapon?.endsWith('-scythe')?'hit_cut':'hit_body';
 }
 const entryGrace=.4,chaseSeconds=7;
 function reveal(enemy,clock){
  if(!Number.isFinite(enemy.revealedAt)||enemy.revealedAt>clock)enemy.revealedAt=clock;
 }
 function encounterReady(enemy,hero,floor,grace,visible=false,clock=0){
  const region=floor.regionAt(hero.x,hero.y);
  if(hero.fall||enemy.fall||region<0||floor.inRest(hero.x,hero.y))return false;
  const distance=Math.hypot(hero.x-enemy.x,hero.y-enemy.y);
  if(distance<420&&floor.stairConnected(enemy,hero)&&!floor.gateLineBlocked(enemy.x,enemy.y,hero.x,hero.y))return true;
  if(floor.layerAt(enemy.x,enemy.y)!==floor.layerAt(hero.x,hero.y)){
   const stairs=floor.stairsFor(enemy,hero);
   return Boolean(enemy.aggro>0&&stairs&&Math.hypot(enemy.x-stairs.x,enemy.y-stairs.y)<480);
  }
  if(enemy.aggro>0&&distance<960)return true;
  if(floor.outsideAt?.(enemy.x,enemy.y)?.light&&
    (distance>eyeRange(enemy.type,enemy.boss,1180,760,Math.atan2(hero.y-enemy.y,hero.x-enemy.x))*floor.sightScale(enemy.x,enemy.y)||
     floor.gateLineBlocked(enemy.x,enemy.y,hero.x,hero.y)))return false;
  const sameRoom=region===floor.regionAt(enemy.x,enemy.y);
  if(visible&&(sameRoom||distance<550)&&Number.isFinite(enemy.revealedAt)){
   if(clock<enemy.revealedAt+entryGrace)return false;
   alert(enemy);
   return true;
  }
  return grace<=0&&(sameRoom||
   enemy.alerted===true&&distance<550&&!floor.gateLineBlocked(enemy.x,enemy.y,hero.x,hero.y));
 }
 function alert(enemy){
  enemy.alerted=true;enemy.aggro=chaseSeconds;
 }
 function ashEncounters(generator,scene,occupied,storey=0){
  if(generator.dungeonLevel<2||generator.dungeonLevel>4)return [];
  let seed=((Number(generator.seed)||1)+Math.imul(storey+1,7919))>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rooms=(generator.rooms||[]).filter(r=>r.kind==='raum'&&r.cells?.length);
  const order=rooms.map(room=>({room,roll:random()})).sort((a,b)=>a.roll-b.roll);
  const results=[],limit=generator.dungeonLevel===4?4:3;
  for(const {room} of order){
   const count=random()<.42?2:1;
   const mixed=occupied.some(p=>p.roomId===room.id);
   if(mixed&&random()<.38)continue;
   const cells=room.cells.map(([x,y])=>({x:(x+.5)*48,y:(y+.5)*48,roll:random()})).sort((a,b)=>a.roll-b.roll);
   let added=0;
   for(const p of cells){
    if(results.length>=limit||added>=count)break;
    if(Math.hypot(p.x-scene.spawn.x,p.y-scene.spawn.y)<190||
       occupied.concat(results).some(q=>Math.hypot(q.x-p.x,q.y-p.y)<76)||
       !scene.walkable(p.x,p.y,22)||!scene.routeTo(scene.spawn,p))continue;
    const type=ASH_SHORT+Math.floor(random()*4);
    results.push({x:p.x,y:p.y,roomId:room.id,type,ash:['short','medium','long','morningstar'][type-ASH_SHORT],
     spawnIndex:results.length});added++;
   }
   if(results.length>=limit)break;
  }
  return results;
 }
 function boneDrop(enemy,random){
  if(enemy.type!==SKELETON&&enemy.type!==ARCHER)return null;
  const large=enemy.boss||enemy.size>=1.2;
  if(random()>=(large?.60:.35))return null;
  const bundle=large&&random()<.5?3:1;
  return {kind:'bones',id:'bones',rarity:'common',bundle,source:'Skelettbeute'};
 }
 return {physicalImpactCue,damageOrigin,attacks,depthFactor,health,eyeRange,balance,knockbackDistance,resistances,turn,spriteFrame,entryGrace,encounterReady,reveal,alert,boneDrop,PRIEST,SKELETON,ZOMBIE,SNAKE,ARCHER,CROSSBOW,LION,LIONESS,BAT,STORM_BAT,RAT,ELECTRO_RAT,EAGLE,FROST_ZOMBIE,FROST_CROSSBOW,WHITE_ORC,BLACK_ORC,STREET_DOG,ASH_SHORT,ASH_MEDIUM,ASH_LONG,ASH_MORNINGSTAR,isAsh,ashEncounters,isOrc};
})();
