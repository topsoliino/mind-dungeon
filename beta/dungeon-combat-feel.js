// Local combat presentation and short-lived control state. Nothing here is
// serialized, changes question XP, item budgets, or multiplayer authority.
(function(root){
'use strict';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const INPUT_WINDOW=.24,ROLL_WINDOW=.22;
function weaponFeel(profile,charged=false,roll=false){
 const id=profile.id,heavy=['hammer','greatsword','great-scythe'].includes(id),quick=id==='dagger'||id==='rapier';
 const ranged=Boolean(profile.projectile);
 const base=roll?.49:ranged?Math.max(.38,profile.speed||.5):heavy?.64:quick?(id==='dagger'?.28:.36):.43;
 const duration=charged?Math.max(.76,base*1.35):base;
 return {heavy,quick,ranged,duration,move:charged?.30:heavy?.38:quick?.69:ranged?.60:.53,
  lunge:ranged?0:roll?13:charged?18:heavy?12:quick?8:10,chain:charged?.88:heavy?.81:quick?.71:.76,
  hitstop:ranged?.023:charged?.069:heavy?.052:quick?.025:.038};
}
function create(){
 let freeze=0,clock=0,roll=null,kick={x:0,y:0},effects=[],combo={weapon:null,count:0,at:-Infinity};
 const states=new WeakMap(),renderers=new Map();
 function state(actor){let s=states.get(actor);if(!s){s={poise:0,stun:0,guard:0,push:0,flash:0,delay:0,angle:0};states.set(actor,s);}return s;}
 function tickReal(dt){
  dt=clamp(dt,0,.1);clock+=dt;
  const decay=Math.exp(-22*dt);kick.x*=decay;kick.y*=decay;
  effects=effects.filter(e=>(e.age+=dt)<e.duration);
 }
 function pause(seconds){freeze=Math.max(freeze,clamp(seconds,0,.085));}
 function consume(dt){const stopped=Math.min(dt,freeze);freeze-=stopped;return dt-stopped;}
 function buffer(input,target,charged,at){return {input,target,charged,until:at+INPUT_WINDOW};}
 function validBuffer(b,at){return Boolean(b&&(b.until==null||at<=b.until));}
 function queueRoll(angle,at){roll={angle,until:at+ROLL_WINDOW};}
 function takeRoll(at,allowed){if(!roll)return null;if(at>roll.until){roll=null;return null;}if(!allowed)return null;const angle=roll.angle;roll=null;return angle;}
 function resetCombo(){combo={weapon:null,count:0,at:-Infinity};}
 function nextCombo(weapon,at,reset=false){
  if(reset){resetCombo();return 0;}
  const count=combo.weapon===weapon&&at-combo.at<=1.12?combo.count%3+1:1;
  combo={weapon,count,at};return count;
 }
 function clear(){freeze=0;roll=null;effects=[];kick={x:0,y:0};}
 function canRoll(action){
  if(!action)return true;
  return action.done?action.elapsed>=action.impactTime+.065:!action.attack.charged&&!action.attack.finisher&&action.elapsed<action.impactTime-.055;
 }
 function impact(actor,{profile,charged=false,finisher=false,critical='',kill=false,power=0,stability=30,angle=0,push=0,point,floor=0,z=0,color='#f2c08a',allowStagger=true,allowPause=true}){
  const f=weaponFeel(profile,charged||finisher),s=state(actor),strong=charged||finisher||f.heavy||!!critical;
  s.flash=strong?.17:.11;
  s.poise+=Math.max(1,power)*(charged?1.35:finisher?1.22:1)*(f.ranged?.72:1);
  let broken=false;
  if(allowStagger&&s.guard<=0&&s.poise>=Math.max(12,stability)){
   s.poise=0;s.stun=strong?.34:.24;s.guard=.95;broken=true;
  }
  s.angle=angle;s.push=Math.min(34,Math.max(s.push,push));s.delay=.14;
  if(allowPause)pause(kill?.085:critical?.072:broken?.062:f.hitstop);
  const amplitude=kill?5.8:critical?4.8:charged?3.9:f.heavy?3:1.55;
  kick.x=clamp(kick.x-Math.cos(angle)*amplitude,-7,7);
  kick.y=clamp(kick.y-Math.sin(angle)*amplitude,-7,7);
  effects.push({x:point?.x??actor.x,y:point?.y??actor.y,z,floor,angle,color,strong,broken,kill,age:0,duration:kill?.34:strong?.28:.20});
  if(effects.length>24)effects.shift();
  return {broken,stun:s.stun};
 }
 function step(actor,dt,move){
  const s=states.get(actor);if(!s)return false;
  s.flash=Math.max(0,s.flash-dt);s.guard=Math.max(0,s.guard-dt);
  s.poise=Math.max(0,s.poise-dt*9);
  if(s.delay>0&&s.push>0){
   const t=Math.min(1,dt/Math.max(.001,s.delay)),distance=s.push*(1-Math.pow(1-t,2));
   move?.(Math.cos(s.angle)*distance,Math.sin(s.angle)*distance);
   s.push-=distance;s.delay=Math.max(0,s.delay-dt);
  }
  const stunned=s.stun>0;s.stun=Math.max(0,s.stun-dt);return stunned;
 }
 // Select once per variant per scene, not once per render frame.
 function renderer(kind,ready){if(!renderers.has(kind))renderers.set(kind,ready?'rig':'fallback');return renderers.get(kind);}
 return {tickReal,pause,consume,buffer,validBuffer,queueRoll,takeRoll,canRoll,clear,impact,step,renderer,nextCombo,resetCombo,
  flash:actor=>states.get(actor)?.flash??0,poise:actor=>states.get(actor)?.poise??0,
  get kick(){return kick;},get effects(){return effects;},get clock(){return clock;}};
}
root.DungeonCombatFeel={create,weaponFeel,smooth,INPUT_WINDOW,ROLL_WINDOW};
})(window);
