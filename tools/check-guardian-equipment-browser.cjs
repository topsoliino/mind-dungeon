// Exercise the real GLBs and production renderer without loading a dungeon.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/tools/');
  const result=await page.evaluate(async()=>{
   const base='/beta/art/player-study/';
   const {clips}=await (await fetch(base+'guardian-frames.json')).json();
   const {loadRig}=await import('/beta/dungeon-guardian-rig.js');
   const rig=await loadRig(base+'guardian-rig.glb.gz',clips);
   const sets=['wanderer','scholar','hunter','knight','shadow','pathfinder','bastion','emberheart','windstep'];
   const slots=['helmet','chest','legs','boots'];
   const kit=set=>Object.fromEntries(slots.map(slot=>[slot,set+'-'+slot]));
   let time=0;
   function sample(weapon,armor,clip='idle',t=.1,angle=0){
    rig.render(clip,clips[clip]??clips.idle,t,angle,weapon,time+=.12,null,armor);
    const data=rig.canvas.getContext('2d').getImageData(0,0,rig.canvas.width,rig.canvas.height).data;
    let hash=0,solid=0;
    for(let i=0;i<data.length;i+=4)if(data[i+3]>24){solid++;hash=(Math.imul(hash,31)^data[i]^data[i+1]<<8^data[i+2]<<16^i)>>>0;}
    if(solid<100)throw Error('Empty Guardian render');
    return hash;
   }
   for(let i=0;i<200;i++){
    sample('spear',kit('knight'));
    if(rig.equipmentState.armorReady&&rig.equipmentState.weapon.includes('spear'))break;
    await new Promise(resolve=>setTimeout(resolve,50));
   }
   if(!rig.equipmentState.armorReady)throw Error('Armor failed to load');
   const all=[];
   for(const set of sets){
    all.push(sample('spear',kit(set)));
    if(slots.some(slot=>!rig.equipmentState.armor.includes(set+'-'+slot)))throw Error('Wrong equipped set '+set);
   }
   const mixed={helmet:'hunter-helmet',chest:'bastion-chest',legs:'shadow-legs',boots:'scholar-boots'};
   sample('spear',mixed);
   if(Object.values(mixed).some(id=>!rig.equipmentState.armor.includes(id)))throw Error('Mixed armor mismatch');
   sample('spear',{helmet:'hunter-helmet'});
   if(!rig.equipmentState.armor.includes('plain-chest')||!rig.equipmentState.armor.includes('plain-legs')||!rig.equipmentState.armor.includes('plain-boots'))throw Error('Empty slots not replaced by underclothes');
   const weapons={};
   for(const id of ['spear','farm-scythe','dark-scythe','great-scythe']){
    const hashes=[.05,.30,.51,.75,.98].map(t=>sample(id,mixed,'down',t,.42));
    if(!rig.equipmentState.weapon.includes(id)||new Set(hashes).size<3)throw Error('Invalid polearm '+id);
    weapons[id]=hashes;
   }
   if(new Set(all).size!==sets.length)throw Error('Identical armor renders');
   const span=rig.displaySize;sample('rust',mixed);
   if(!(span>rig.displaySize))throw Error('Long weapon framing not applied');
   rig.dispose();
   return {sets:all.length,weapons:Object.keys(weapons),mixed:true,emptySlots:true};
  });
  assert.deepEqual(errors,[]);
  console.log(result);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
