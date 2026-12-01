// Regression: the sealed starter street must not be used as the reachability
// root for either of the physical stair flights of dungeon level 1.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=['alley-study-map.js','rocky-coast-prison.js','room-editor/catalog.js','room-editor/environment.js','room-editor/water.js','room-editor/level-design.js','room-editor/placement.js','room-editor/shape.js','room-editor/architecture.js','room-editor/portals.js','room-packs/rocky-coast-1.js','room-packs/coastal-chambers.js','room-packs/tideworks.js','alley-room-pack.js','alley-generator.js','alley-stair-geometry.js','alley-stair-navigation.js','alley-stair-controller.js','alley-vertical.js'];
const sources=files.map(name=>new vm.Script(fs.readFileSync('beta/'+name,'utf8'),{filename:name}));
for(let seed=4147;seed<=4156;seed++){
 const search='?spiel=1&szene=gasse&modus=generator&region=rocky-coast&level=1&run='+seed;
 const window={location:{search,href:'https://example.test/beta/index.html'+search}};
 const ctx=vm.createContext({window,URLSearchParams,console:{log(){},warn(){},error(){}}});
 for(let i=0;i<files.length;i++){
  sources[i].runInContext(ctx);
  if(files[i]==='room-editor/level-design.js')window.MindRoomLevelDesign.install(window.MindRoomKit.catalog);
 }
 const g=window.AlleyGenerator,v=window.AlleyVertical;
 assert.equal(g.roomAt(g.sanctuary.spawn.x/48,g.sanctuary.spawn.y/48),0);
 assert.equal(g.containsGround(6.6,5.15),false);
 assert.equal(v?.enabled,true,'Missing vertical controller for seed '+seed);
 for(let floor=0;floor<window.RockyCoastPrison.count-1;floor++)
  assert(v.connectorsAt(floor).some(c=>c.kind==='stairs'),'Missing ascent for seed '+seed+' floor '+floor);
 console.log('Seed '+seed+': sanctuary and reachable physical stair flights OK');
}
