// Local combat state must be bounded and independent of persistence or GPU.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('beta/index.html','utf8'),window={};
new Function('window',fs.readFileSync('beta/dungeon-combat-feel.js','utf8'))(window);
const feel=window.DungeonCombatFeel,c=feel.create(),actor={x:0,y:0};
assert(feel.weaponFeel({id:'dagger'}).duration<feel.weaponFeel({id:'hammer'}).duration);
assert.equal(feel.weaponFeel({id:'bow',projectile:'arrow'}).lunge,0);
assert.deepEqual([0,.4,.8,1.3].map(t=>c.nextCombo('rust',t)),[1,2,3,1]);
assert.equal(c.nextCombo('rust',3),1);
assert.equal(c.nextCombo('bow',3.1,true),0);
assert.equal(c.renderer('ash-short',true),'rig');assert.equal(c.renderer('ash-short',false),'rig');
assert.equal(c.renderer('ash-long',false),'fallback');assert.equal(c.renderer('ash-long',true),'fallback');
c.pause(.04);c.pause(.03);assert(Math.abs(c.consume(.02))<1e-8);
assert(Math.abs(c.consume(.04)-.02)<1e-8);c.pause(9);assert(Math.abs(c.consume(.2)-.115)<1e-8);
assert(c.validBuffer(c.buffer('mouse',null,false,2),2.2));assert(!c.validBuffer(c.buffer('mouse',null,false,2),2.3));
c.queueRoll(0,2);assert.equal(c.takeRoll(2.1,false),null);assert.equal(c.takeRoll(2.16,true),0);
assert(c.canRoll({done:false,elapsed:.01,impactTime:.2,attack:{charged:false}}));
assert(!c.canRoll({done:false,elapsed:.18,impactTime:.2,attack:{charged:false}}));
assert(!c.canRoll({done:false,elapsed:0,impactTime:.2,attack:{charged:true}}));
assert(!c.canRoll({done:false,elapsed:0,impactTime:.2,attack:{finisher:true}}));
assert(!c.impact(actor,{profile:{id:'rust'},power:13,stability:30,angle:0,push:10,allowPause:false}).broken);
assert(c.impact(actor,{profile:{id:'rust'},power:18,stability:30,angle:0,push:10,allowPause:false}).broken);
let moved=0;for(let i=0;i<30;i++)c.step(actor,.01,(dx,dy)=>moved+=Math.hypot(dx,dy));
assert(moved<=10.01&&moved>9.9);
assert(!c.impact(actor,{profile:{id:'hammer'},power:99,stability:30,allowPause:false}).broken);
for(let i=0;i<120;i++)c.step(actor,.01);
assert(c.impact(actor,{profile:{id:'hammer'},power:99,stability:30,allowPause:false}).broken);
for(let i=0;i<50;i++)c.impact(actor,{profile:{id:'rust'},power:1,allowPause:false});
assert.equal(c.effects.length,24);for(let i=0;i<5;i++)c.tickReal(.1);assert.equal(c.effects.length,0);
console.log('Timing, combos, render latch, hitstop, dodge buffer, poise, push, bounded effect lifetimes: OK');
function extract(a,b){const x=html.indexOf(a),y=html.indexOf(b,x);assert(x>=0&&y>x);return html.slice(x,y);}
const input=extract('function queueAttack(','function ashVisual(')+extract('function startAttack(input,','function updateAttackAudio()');
const test=new Function('feel',`
let heldAttack=null,bufferedMouse=null,vaultInput=null,combatClock=0,alleySwing=null,alleyQueuedLight=null;
const player={attack:0,dash:0,wallRecoil:0},alley=true,authorityMode=false,modalType='',paused=false,alleyVertical=null,mdNavigatingToNewCharacter=false,vault=null,alleyHit=null,alleyChest=null,alleyPickup=null,save={consumeQueue:[]},balance={chargeSeconds:.56},audio=null;
const localCombat=()=>true,combatFeel=feel.create(),bossIntro=()=>false,heroFallProgress=()=>-1,isConsuming=()=>false,tryVault=()=>false,facePoint=()=>{},faceMouse=()=>{},mouseWorld=()=>({x:30,y:0}),mobileAttackTarget=()=>({x:20,y:10});
const hits=[];const strike=(charged,target)=>hits.push({charged,target});
${input}
startAttack('keyboard');combatClock=.08;releaseAttack('keyboard');
startAttack('controller');combatClock=.72;releaseAttack('controller');
alleySwing={swing:{duration:.64},elapsed:.1};startAttack('controller');combatClock=.76;releaseAttack('controller');
const queued=alleyQueuedLight;alleySwing=null;player.dash=.2;startAttack('keyboard');
return {hits,queued,roll:player.rollStrike};
`)(feel);
assert.deepEqual(test.hits.map(h=>h.charged),[false,true]);
assert.equal(test.queued.input,'controller');assert(!test.queued.charged);assert(test.queued.until>=1.2);
assert(test.roll&&Object.hasOwn(test.roll,'target'));
console.log('Actual inline keyboard/controller tap, hold, combo buffering and roll attack dispatch: OK');
const wallCode=extract('function alleyWallContact(','function applyStrike(');
const wall=new Function('covered',`
const window={AlleyGenerator:{structuralWallAt:(u,v)=>u>=1&&u<=1.2?[1,0,1.2,2]:null}};
const alleyVertical=null,alley={walkable:(x,y)=>!covered||x<25};
${wallCode}
return alleyWallContact({x:0,y:48,dir:0,reach:80},{id:'rust'});
`);
assert(wall(false));assert.equal(wall(true),null);
console.log('Structural melee contact respects foreground cover: OK');
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))if(!m[1].includes('src=')&&!m[1].includes('importmap')&&!m[1].includes('application/json'))new Function(m[2]);
console.log('Inline script syntax: OK');
