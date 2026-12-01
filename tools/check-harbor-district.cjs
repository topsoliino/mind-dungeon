// Exercise the pack through the same stage loader and collision geometry as the game.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const sources=[
 'room-editor/catalog','room-editor/placement','room-editor/shape','room-editor/architecture',
 'room-editor/portals','room-editor/level-design','room-editor/water','room-packs/rocky-coast-1',
 'room-packs/coastal-chambers','room-packs/tideworks','room-packs/harbor-district','room-packs/great-halls','room-packs/furnished-interiors','alley-room-pack',
 'alley-study-map','rocky-coast-prison','alley-generator','alley-stair-geometry',
 'alley-stair-navigation','alley-stair-controller','alley-vertical','alley-progression','alley-level-sites'
].map(name=>new vm.Script(fs.readFileSync(path.join(__dirname,'../beta',name+'.js'),'utf8'),{filename:name}));
const sampled=new Set(), widths=new Map();
let doubleDoors=0;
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
 const opposite={east:'west',west:'east',north:'south',south:'north'};
 const halls=window.AlleyGenerator.rooms.filter(r=>r.style==='Verbindungsgang');
 for(const hall of halls){
  const width=hall.exits[0].edges.length;
  assert.equal(hall.exits[1].edges.length,width);
  assert(width>=1&&width<=4);
  widths.set(width,(widths.get(width)||0)+1);
  for(const exit of hall.exits){
   const room=window.AlleyGenerator.rooms[exit.from===hall.id?exit.to:exit.from];
   if(!room.authored)continue;
   const {x,y,t}=room.authored;
   for(const [a,b] of exit.edges){
    const cell=exit.from===room.id?a:b;
    assert(!t.blocked(cell[0]+.5-x,cell[1]+.5-y,.29),t.id+' obstructed doorway');
   }
  }
 }
 for(const room of attached){
  const sides=room.exits.map(e=>e.from===room.id?e.side:opposite[e.side]);
  if(new Set(sides).size<sides.length)doubleDoors++;
 }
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

assert.equal(widths.size,4);assert(doubleDoors>0);
console.log('Passage widths',Object.fromEntries(widths),'rooms with two connected openings on the same side',doubleDoors);
