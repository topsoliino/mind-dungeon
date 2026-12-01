// Exercise the pack through the same stage loader and collision geometry as the game.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const sources=[
 'room-editor/catalog','room-editor/placement','room-editor/shape','room-editor/architecture',
 'room-editor/portals','room-editor/level-design','room-editor/water','room-packs/rocky-coast-1',
 'room-packs/coastal-chambers','room-packs/tideworks','room-packs/harbor-district','room-packs/great-halls','alley-room-pack',
 'alley-study-map','rocky-coast-prison','alley-generator','alley-stair-geometry',
 'alley-stair-navigation','alley-stair-controller','alley-vertical','alley-progression','alley-level-sites'
].map(name=>new vm.Script(fs.readFileSync(path.join(__dirname,'../beta',name+'.js'),'utf8'),{filename:name}));
const sampled=new Set();
for(let level=1;level<=4;level++)for(let seed=4147;seed<=4156;seed++){
 const window={location:{search:'?szene=gasse&modus=generator&region=rocky-coast&level='+level+'&run='+seed}};
 const scope=vm.createContext({window,URLSearchParams,console});
 for(const script of sources)script.runInContext(scope);
 const pack=Object.values(window.HarborDistrict),catalog=window.MindRoomKit.catalog;
 assert.equal(pack.length,50);
 assert.equal(pack.filter(r=>r.walls.some(w=>w.style.startsWith('bars-'))).length,20);
 const attached=window.AlleyGenerator.rooms.filter(r=>r.authored);
 assert.equal(attached.length,15);
 assert.equal(attached.length,window.AlleyGenerator.rooms.filter(r=>r.kind==='raum').length);
 for(const {authored:{t,port}} of attached){
  if(!window.HarborDistrict[t.id]&&!window.GreatHalls[t.id])continue;
  sampled.add(t.id);
  assert.equal(t.data.level,level);
  assert.equal(t.portals.length,t.data.portals.length,t.id+' rejected portal');
  assert(t.portals.every(p=>p.reachable.has(port.x+','+port.y)),t.id+' disconnected entrances');
  const reachable=[...port.reachable].map(key=>key.split(',').map(Number));
  for(const item of t.data.furniture.filter(o=>o.blocksMovement&&!o.wallRef)){
   const box=window.MindRoomPlacement.bounds(item,catalog);
   assert(reachable.some(([i,j])=>Math.hypot(Math.max(box.left-i-.5,i+.5-box.right,0),
    Math.max(box.top-j-.5,j+.5-box.bottom,0))<=1.5),t.id+' unreachable '+item.type);
  }
 }
}
assert.equal(sampled.size,100);
console.log('All 100 harbor and hall rooms sampled across 40 stage/seed combinations, including 20 with grilles.');
