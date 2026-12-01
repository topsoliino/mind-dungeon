// Regression uses the actual inline projectile and aim handlers with a
// minimal room. The only obstacle is the gate unless explicitly specified.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../beta/index.html'),'utf8');
const sites=fs.readFileSync(path.join(__dirname,'../beta/alley-level-sites.js'),'utf8');
const w={};new Function('window',sites)(w);
function extract(a,b){const start=html.indexOf(a),end=html.indexOf(b,start);assert(start>=0&&end>start);return html.slice(start,end);}
const shotCode=extract('function hitRockySeal(','function triggerMadness(');
const run=new Function('geometry','vertical','sign','unsealed','blocked','floorMismatch',`
const site={id:'door',kind:'door',vertical,x:100,y:100,half:1,hp:320,unsealed,open:false};
const a=vertical?{x:100-40*sign,y:100}:{x:100,y:100-40*sign};
const angle=vertical?(sign>0?0:Math.PI):(sign>0?Math.PI/2:-Math.PI/2);
let heroShots=[{...a,angle,speed:300,remaining:100,amount:80,profile:{projectile:'arrow'},restOnly:false,alleyFloor:floorMismatch?1:0,origin:a}];
let ignored=false,notices=[],impacts=0;
const save={},noop=()=>{},persist=noop,burst=noop,shockWater=noop,realHero={},enemies=[],applyWeaponHit=noop,landArrow=noop,actorRadius=()=>14;
const tell=s=>notices.push(s),breakImpact=()=>impacts++,gateBlocked=()=>false,inRest=()=>false,gateLineBlocked=()=>false,alleyEnemyPursuit=null;
const plan={sweepSeal(ax,ay,bx,by,floor){if(site.open||floor!==0)return null;const p=geometry.intersection(site,ax,ay,bx,by);return p&&{...p,site};},
 withoutSeal(s,fn){ignored=true;try{return fn()}finally{ignored=false;}},
 strike(s,amount){s.hp=Math.max(0,s.hp-amount);s.open=s.hp===0;return s.hp;}};
const window={AlleyGenerator:{levelSites:plan}};
const wall=(x,y)=>(!ignored&&geometry.intersection(site,x,y,x,y)!==null)||(blocked&&(vertical?(x-a.x)*sign:(y-a.y)*sign)>10);
const alley={clearLine(ax,ay,bx,by){const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/3));for(let i=1;i<=n;i++)if(wall(ax+(bx-ax)*i/n,ay+(by-ay)*i/n))return false;return true;}};
const world={towerAir:()=>false,doorAt:()=>null,furnitureAt:()=>null};
${shotCode}
updateHeroShots(.2);
return {hp:site.hp,notices,impacts,shots:heroShots.length,saved:save.rockySites?.door?.hp};
`);
let cases=0;
for(const vertical of [true,false])for(const sign of [-1,1]){
 const hit=run(w.AlleySealGeometry,vertical,sign,true,false,false);assert.equal(hit.hp,240);assert.equal(hit.saved,240);assert.equal(hit.shots,0);assert.equal(hit.impacts,1);
 const sealed=run(w.AlleySealGeometry,vertical,sign,false,false,false);assert.equal(sealed.hp,320);assert.equal(sealed.shots,0);assert(sealed.notices.length);
 const obstructed=run(w.AlleySealGeometry,vertical,sign,true,true,false);assert.equal(obstructed.hp,320);
 const otherFloor=run(w.AlleySealGeometry,vertical,sign,true,false,true);assert.equal(otherFloor.hp,320);
 cases+=4;
}
const aimCode=extract('function mouseWorld(','function nextAlleyMove(');
const aim=new Function('vertical','sign',`
const site={kind:'door',vertical,x:100,y:100,half:1,open:false};
const player=vertical?{x:100-80*sign,y:100}:{x:100,y:100-80*sign};
const plan={active:()=>[site],withoutSeal:(_,fn)=>fn()},window={AlleyGenerator:{levelSites:plan}},alley={clearLine:()=>true};
const rockyTerrain=null,alleyVertical={state:{z:0}},cw=800,ch=600,renderedView={x:0,y:0,zoom:1},cam=renderedView;
const iso={toView:(x,y,z)=>({x:(x-y)*.875,y:(x+y)*.505-z}),toWorld:(x,y,z)=>({x:(x/.875+(y+z)/.505)/2,y:((y+z)/.505-x/.875)/2})};
const mouse={x:0,y:50};
${aimCode}
return mouseWorld(true);
`);
for(const vertical of [true,false])for(const sign of [-1,1]){
 const p=aim(vertical,sign);assert(Math.hypot(p.x-100,p.y-100)<.01);cases++;
}
console.log('Seal gate: '+cases+' projectile, magic shield, occlusion, floor and isometric face-aim cases passed.');
