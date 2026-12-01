// Focused regression for the actual inline handlers and spawn-route contract.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'../beta',f),'utf8');
const html=read('index.html'),iso=read('dungeon-isometric.js');
function extract(src,a,b){const start=src.indexOf(a),end=src.indexOf(b,start);assert(start>=0&&end>start);return src.slice(start,end);}
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))
 if(!m[1].includes('src=')&&!m[1].includes('importmap')&&!m[1].includes('application/json'))new Function(m[2]);
const camCode=extract(html,'function gameCameraView(dt){',"window.addEventListener('resize',()=>{");
const camera=new Function(`
let dialogueView=null,renderedView=null,cam={x:0,y:0},cameraRecenter=true,cameraLocked=false,paused=false,modalType='',mouseInPlayfield=true,controllerInUse=false,controllerCamera={x:0,y:0},mobile=false;
let cw=1000,ch=600,alleyZoom=1,player={x:100,y:100},alleyVertical=null,rockyTerrain=null,vault=null,shake=0,settings={shake:false,mouseSensitivity:1},phaserActive=true,dpr=1;
const keys={};
const noMovement={x:0,y:0},mobileCamera=()=>mobile,heroFallProgress=()=>-1,bossRoofShake=()=>0,rand=()=>0,document={hasFocus:()=>true},mouse={x:500,y:300};
const alley={cameraOrigin:p=>({x:p.x,y:p.y}),clampCamera:(x,y)=>({x:Math.max(0,Math.min(x,2000)),y:Math.max(0,Math.min(y,2000))})};
${camCode}
const start=gameCameraView(.016);player.x=400;const still=gameCameraView(.016);
mouse.x=999;const edge=gameCameraView(.04);
controllerInUse=true;controllerCamera={x:0,y:1};const stick=gameCameraView(.04);
cameraLocked=true;cameraRecenter=true;const locked=gameCameraView(.016);
cameraLocked=false;keys.Space=true;player.x=500;const centered=gameCameraView(.016);player.x=520;const held=gameCameraView(.016);keys.Space=false;mobile=true;player.x=600;const follow=gameCameraView(.016);
return {start,still,edge,stick,locked,centered,held,follow};
`)();
assert.equal(camera.start.x,camera.still.x);assert(camera.edge.x>camera.still.x);assert(camera.stick.y>camera.edge.y);assert.equal(camera.locked.x,400);assert.equal(camera.centered.x,500);assert.equal(camera.held.x,520);assert(camera.follow.x>camera.held.x);
const spawnCode=extract(iso,'const spawnPredicates=new Map();','function routeTo(start,target){');
const spawn=new Function(`let procedural=true,sanctuary=null;
const walkableOnFloor=(x,y,f,r)=>x>=0&&x<100&&r<=19;
const route={path:(a,b,c,k)=>({goal:{x:b.x,y:b.y},steps:[b]})};
${spawnCode}
const start={x:0,y:0},target={x:50,y:0};
const blocked=spawnRoute(start,{x:120,y:0},19),tooLarge=spawnRoute(start,target,22),valid=spawnRoute(start,target,19);
route.path=()=>({goal:{x:51,y:0},steps:[]});const snapped=spawnRoute(start,target,19);
route.path=()=>null;const unreachable=spawnRoute(start,target,19);
return {blocked,tooLarge,valid,snapped,unreachable};`)();
assert(!spawn.blocked&&!spawn.tooLarge&&spawn.valid&&!spawn.snapped&&!spawn.unreachable);
const attackCode=extract(html,'function startAttack(input,','function updateAttackAudio()');
const attacks=new Function(`let heldAttack=null,bufferedMouse=null,vaultInput=null,combatClock=0;
let alley=true,authorityMode=false,modalType='',paused=false,alleyVertical=null,mdNavigatingToNewCharacter=false,vault=null,alleyHit=null,alleyChest=null,alleyPickup=null,player={wallRecoil:0,attack:0,dash:0},save={consumeQueue:[]},alleyQueuedLight=null,audio=null,balance={chargeSeconds:.55};
const bossIntro=()=>false,heroFallProgress=()=>-1,isConsuming=()=>false,tryVault=()=>false,faceMouse=()=>{},mobileAttackTarget=()=>null,facePoint=()=>{};const hits=[];const strike=charged=>hits.push(charged);const localCombat=()=>false,submitAttack=(_input,charged,target)=>strike(charged,target);
${attackCode}
startAttack(1);combatClock=.1;releaseAttack(1);startAttack(2);combatClock=.8;releaseAttack(2);
startAttack(3);clearHeldAttack();releaseAttack(3);return hits;
`)();
assert.deepEqual(attacks,[false,true]);
console.log('Mouse charge, cancel, edge-pan, stick-pan, camera lock, mobile follow and strict spawn route: OK');
