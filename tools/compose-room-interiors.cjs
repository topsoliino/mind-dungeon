// Bake the furnishing plans into room-local coordinates. Run from the repository root.
// Each named room has a sequence of activities, from focal station to support bays.
// Furniture within a station rotates together. No layout search runs in the game.
'use strict';
const fs=require('node:fs');
global.window=global;
for(const module of ['room-editor/catalog','room-editor/shape','room-editor/placement','room-editor/architecture','room-editor/portals','room-editor/level-design','room-editor/water','room-packs/rocky-coast-1','room-packs/coastal-chambers','room-packs/tideworks','room-packs/harbor-district','room-packs/great-halls'])require('../beta/'+module);
const cat=MindRoomKit.catalog,shape=MindRoomShape,placement=MindRoomPlacement;
const prop=(type,u=0,v=0,rot=0,settings)=>({type,u,v,rot,settings});
const row=(a,b,gap=1.3)=>[prop(a),prop(b,gap)];
const desk=[prop('alchemy-work-table',0,0,0,['ledger','inkset']),prop('prison-chair',0,1.04,180)];
const meal=[prop('prison-table',0,0,0,['tankard','tankard']),prop('prison-chair',-1.14,0,270),prop('prison-chair',1.14,0,90)];
const stations={
 desk,meal, chart:[...desk,prop('map-rack',1.55)], books:row('bookcase','lectern',1.48),
 archives:row('scroll-cabinet','document-cart'),press:row('copy-press','bookcase',1.52),
 register:[...desk,prop('footlocker',1.43)], mail:row('pigeon-loft','document-cart'),
 rest:row('straw-cot','footlocker',1.63), bunk:row('bunk','boot-bench',1.85),
 medical:row('straw-cot','screen',1.9), linen:row('drying-frame','floor-cloth'),
 arms:row('dungeon-weapon-rack','boot-bench',1.62), forge:row('anvil','grindstone'),
 tools:row('tool-board','sawhorse',1.7), repair:row('sawhorse','floor-wood',1.46),
 winch:row('rope-winch','floor-chains'), lift:row('quay-capstan','tool-board',1.6),
 nets:row('net-reel','eel-pot',1.5), loom:row('sail-loom','floor-cloth',1.38),
 salt:row('salt-bin','riddle-sieve',1.48), kiln:row('salt-kiln','salt-bin',1.53),
 store:row('supply-shelf','floor-cloth'), secure:row('cupboard','footlocker'),
 weigh:row('grain-scale','floor-cloth'), bell:row('watch-bell','tide-clock',1.5),
 pump:[prop('well-pump'),prop('water-butt',1.25)], wash:row('wash-tub','drying-frame',1.58),
 herbs:row('herb-dryer','jar-rack',1.56), brew:row('alchemy-brew-table','jar-rack',1.75),
 still:row('brine-still','water-butt',1.47), clay:row('potter-wheel','jar-rack',1.45),
 kitchen:row('jar-rack','cupboard',1.5), wax:row('candle-form','light-candle-cluster',1.1),
 shrine:[prop('lectern'),prop('light-candle-candelabra',-.86),prop('light-candle-candelabra',.86)],
 offering:row('light-candle-cluster','floor-pottery',.68), cell:row('straw-cot','floor-pottery',1.55),
 cage:row('torture-prison-cage','floor-chains',1.45), inquiry:[prop('torture-interrogation-chair'),prop('torture-tool-table',1.35)],
 stars:row('armillary','chart-drum',1.55), globe:row('archive-globe','map-rack',1.38),
 dive:row('diving-helm','net-reel',1.5), time:row('tide-clock','lectern'),
 garden:row('deco-moss-thick','deco-fungi-white',.67), salvage:row('sawhorse','floor-wood'),
 lamps:row('candle-form','light-candle-candelabra'), vigil:row('boot-bench','dungeon-weapon-rack',1.62),
 pew:[prop('boot-bench')], votive:[prop('light-candle-cluster')], drift:[prop('floor-wood')],
 basin:[prop('water-butt')], cot:[prop('straw-cot')], crate:[prop('footlocker')], chains:[prop('floor-chains')]
};
// Plans follow the named rooms in each stage of the corresponding Atelier pack.
const programs={
 coast:[
 'drift garden;weigh register store;register arms;salt store weigh;basin garden;shrine pew offering;desk books archives;salvage repair',
 'arms vigil;desk cot;winch chains;inquiry desk;wash linen;arms register;cage chains;cot votive',
 'herbs brew;tools repair;kitchen meal;basin pump;lamps store;weigh register;lift store',
 'register pew;archives books;drift garden;winch bell;vigil desk;shrine offering;garden herbs'
 ],
 tideworks:[
 'chart books rest;winch tools store;chart books archives;arms bunk meal;desk archives chart;clay store kitchen;meal kitchen store;loom repair linen;shrine pew offering;vigil;store linen;shrine pew',
 'archives desk secure;inquiry register cage;forge tools arms;herbs brew store;wash linen store;meal meal kitchen;tools secure register;medical wash linen;secure register archives;kitchen meal store;winch chains;archives desk;arms vigil',
 'time archives chart;pump tools rest;herbs garden brew;wash linen pew;brew herbs kitchen;arms time register;lift winch tools;shrine offering pew;wash linen clay;pump basin tools;pump time;repair tools;shrine pew',
 'desk archives books;still time chart;shrine offering secure;lift pump tools;shrine pew offering;kitchen meal wash;lift store weigh;basin shrine offering;time chart arms;time chart;lift chains;garden basin'
 ],
 harbor:[
 'register mail secure;bell vigil bunk;loom linen register;weigh store register;books desk archives;rest mail meal;lift tools winch;wax lamps store;desk archives books;bell vigil;loom linen;chart archives',
 'secure register weigh;register cell vigil;wash linen register;mail desk archives;forge tools store;press books desk;loom repair linen;kitchen meal store;wash medical linen;wax shrine pew;mail register;secure store;vigil arms',
 'nets weigh register;kiln salt weigh;salt tools lift;pump vigil register;chart register archives;nets linen repair;pump forge tools;salt weigh desk;lift dive store;nets repair linen;pump basin;weigh salt;lamps time',
 'bell pump vigil;nets weigh wash;kiln salt tools;salt register weigh;lift tools winch;chart archives time;lift store secure;wax still store;rest basin meal;salt weigh;pump basin;bell lift'
 ],
 'great-halls':[
 'stars chart globe archives;loom weigh register store;mail register bell rest;chart globe desk;desk secure archives;clay kiln store;archives books time;herbs kitchen brew;nets repair linen;stars time secure;bell register pew;chart globe archives',
 'arms register bell vigil;books desk archives press;forge tools weigh store;medical herbs desk;archives inquiry desk;wax store linen;arms secure tools;herbs brew medical;mail bell register;weigh register tools;chart archives desk;tools repair store;meal kitchen bunk',
 'dive nets lift store;kiln weigh salt register;time pump tools chart;nets wash linen;pump tools basin;stars dive chart;kiln salt herbs;wash linen store;time chart archives;dive pump secure;clay wash kitchen;meal kitchen nets;chart desk archives',
 'stars dive chart globe;shrine wax pew offering;chart books archives desk;clay kiln tools;pump basin wash;nets lift dive;still salt store;forge tools pump;shrine pew wax;nets repair store;archives chart mail;herbs still garden'
 ]
};
const originals={
 abandoned_cell1:['Verlassene Einzelzelle','cot'],abandoned_cell2:['Zelle am Wachtgang','cell'],
 abandoned_cellblock1:['Verlassener Zellentrakt','cell cot'],jailors_hide:['Quartier des Kerkermeisters','register bunk secure'],
 shrine_of_hope:['Schrein der Hoffnung','shrine votive'],shrine_of_wisdom:['Schrein der Weisheit','books votive'],
 the_jail:['Gemeinschaftszelle','bunk meal cell']
};
const packs={...RockyRoomPack,...CoastalChambers,...Tideworks,...HarborDistrict,...GreatHalls};
const boxesOverlap=(a,b,pad=.07)=>a.left<b.right+pad&&a.right>b.left-pad&&a.top<b.bottom+pad&&a.bottom>b.top-pad;
const islands=new Set(['meal','forge','repair','salvage','weigh','stars','clay','globe','inquiry','pew']);
const round=n=>Math.round(n*100)/100;
function arrange(id,room,program){
 const preserved=room.furniture.filter(keep),items=[...preserved],result=[];
 const portalZones=room.portals.map(p=>{
  const [[x,y],[u,v]]=MindRoomPortals.segment(room,p),d=1.1;
  return {left:x-(p.side==='east'?d:.06),top:y-(p.side==='south'?d:.06),right:u+(p.side==='west'?d:.06),bottom:v+(p.side==='north'?d:.06)};
 });
 const walls=room.walls.filter(w=>cat.walls[w.style].solid).map(w=>({left:w.x-.03,top:w.y-.03,right:w.x+(w.edge==='north'?1:0)+.03,bottom:w.y+(w.edge==='west'?1:0)+.03}));
 const reserved=items.filter(o=>cat.furniture[o.type].category!=='ceiling'&&(!cat.furniture[o.type].designKind||cat.furniture[o.type].category==='liquid'||cat.furniture[o.type].category==='gameplay'||cat.furniture[o.type].category==='mechanisms')).map(o=>placement.bounds(o,cat));
 if(room.stairHall)reserved.push({left:3,top:3,right:room.width-3,bottom:room.height-3});
 const floor=shape.cells(room),chosen=[];
 const keys=new Set(floor.map(({x,y})=>x+','+y));
 const centers=room.portals.flatMap(p=>{
  const [[u,v]]=MindRoomPortals.segment(room,p);
  return Array.from({length:p.width},(_,j)=>[u-Number(p.side==='east')+(p.side==='north'||p.side==='south'?j:0),
   v-Number(p.side==='south')+(p.side==='west'||p.side==='east'?j:0)]);
 });
 const solids=items.filter(o=>cat.furniture[o.type].blocksMovement&&!cat.furniture[o.type].designKind).map(o=>placement.bounds(o,cat));
 function access(obstacles){
  const blocks=(x,y)=>obstacles.some(b=>x+.30>=b.left&&x-.30<=b.right&&y+.30>=b.top&&y-.30<=b.bottom);
  const start=centers.find(([x,y])=>!blocks(x+.5,y+.5));
  if(!start)return new Set();
  const queue=[start],seen=new Set([start.join(',')]);
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const [x,y]=queue[i],u=x+dx,v=y+dy,k=u+','+v;
   if(keys.has(k)&&!seen.has(k)&&!blocks(u+.5,v+.5)&&!blocks(x+.5+dx*.5,y+.5+dy*.5)){queue.push([u,v]);seen.add(k);}
  }
  return seen;
 }
 const before=access([...walls,...solids]);
 const entrances=centers.filter(p=>before.has(p.join(',')));

 for(const [bay,role] of program.split(' ').entries()){
  const recipe=stations[role];if(!recipe)throw Error(id+' '+role);
  let best;
  // Try the complete furniture grouping first. Tight cells can use its main item.
  for(const set of [recipe,...(recipe.length>2?[recipe.slice(0,2)]:[]),recipe.slice(0,1)]){
   const candidates=[];
   for(const {x,y} of floor)for(const [rot,cos,sin] of [[0,1,0],[90,0,1],[180,-1,0],[270,0,-1]]){
    const turn=(u,v)=>[cos*u-sin*v,sin*u+cos*v],normal=turn(0,1);
    // The frontage faces into the room, with the wall at the back of the bay.
    if(!shape.has(room,x+normal[0],y+normal[1]))continue;
    const base=shape.has(room,x-normal[0],y-normal[1])?1:0;
    const cx=x+.5+normal[0]*.15,cy=y+.5+normal[1]*.15;
    const fit=[];let ok=true;
    for(const o of set){
     const [a,b]=turn(o.u,o.v),obj={type:o.type,x:round(cx+a),y:round(cy+b),rot:(rot+o.rot)%360,settings:o.settings};
     const box=placement.bounds(obj,cat);
     if(!shape.contains(room,box)||[...reserved,...walls,...portalZones,...fit.map(f=>f.box)].some(z=>boxesOverlap(box,z))){ok=false;break;}
     fit.push({obj,box});
    }
    if(!ok)continue;
    // Leave space in front of the work surface or in front of its seat.
    const approach=turn(0,set.some(o=>cat.furniture[o.type].kind==='chair')?1.86:1.04);
    const ax=cx+approach[0],ay=cy+approach[1],apron={left:ax-.32,right:ax+.32,top:ay-.32,bottom:ay+.32};
    if(!shape.contains(room,apron)||[...walls,...reserved,...fit.map(f=>f.box)].some(z=>boxesOverlap(apron,z,0)))continue;
    const wallDistance=islands.has(role)
     ? Math.hypot((cx-room.width*.48)/room.width,(cy-room.height*.48)/room.height)*7+(base?0:3)
     : base*3;
    const others=chosen.map(p=>Math.hypot(p.x-cx,p.y-cy)),spacing=others.length?Math.min(...others):0;
    const source=room.furniture.find(o=>o.type==='water-pool'||o.type==='water-flood');
    const waterDistance=source&&['pump','wash','basin','garden'].includes(role)?Math.hypot(cx-source.x,cy-source.y)*.65:0;
    const related=chosen.find(b=>b.role==='shrine'&&role==='pew'||b.role===role&&['meal','bunk','archives'].includes(role));
    let facing=0;
    if(role==='pew'&&related){
     const forward=related.rot*Math.PI/180,tx=related.x-3*Math.sin(forward),ty=related.y+3*Math.cos(forward);
     facing=Math.hypot(cx-tx,cy-ty)+(rot===(related.rot+180)%360?0:5);
    }
    const alignment=related&&role!=='pew'?(related.rot===rot?0:3)+Math.min(Math.abs(related.x-cx),Math.abs(related.y-cy)):0;
    const score=facing+alignment+wallDistance+waterDistance+(bay?Math.abs(spacing-(room.stairHall?5:3.3))*.75:Math.abs(cx-room.width*.38)*.17+Math.abs(cy-room.height*.25)*.21);
    candidates.push({score,fit,apron,x:cx,y:cy,rot,role});
   }
   candidates.sort((a,b)=>a.score-b.score);
   best=candidates.find(c=>{
    const route=access([...walls,...solids,...c.fit.filter(f=>cat.furniture[f.obj.type].blocksMovement).map(f=>f.box)]);
    return entrances.every(p=>route.has(p.join(',')))&&[...chosen,c].every(g=>{
     const x=(g.apron.left+g.apron.right)/2,y=(g.apron.top+g.apron.bottom)/2;
     return [...route].some(k=>{const [u,v]=k.split(',').map(Number);return Math.hypot(u+.5-x,v+.5-y)<1.02;});
    });
   });
   if(best)break;
  }
  if(!best)continue;
  // A writing or dining place is only complete with an oriented seat.
  if(best.fit.length===1&&recipe.some(o=>cat.furniture[o.type].kind==='chair'))continue;
  chosen.push(best);solids.push(...best.fit.filter(f=>cat.furniture[f.obj.type].blocksMovement).map(f=>f.box));reserved.push(...best.fit.map(f=>f.box),best.apron);
  for(const {obj} of best.fit)result.push([obj.type,obj.x,obj.y,obj.rot,...(obj.settings?[obj.settings]:[])]);
 }
 return result;
}
function keep(o){
 const s=cat.furniture[o.type];
 return !!(o.wallRef||s.surface||s.designKind||s.ambient||s.category==='wall-architecture'||s.category==='lighting'&&o.type.includes('torch'));
}
const rows={},meta={};
for(const [id,r] of Object.entries(packs)){
 let program;
 if(originals[id]){
  const [name,plan]=originals[id];program=plan;
  meta[id]=[name,r.level||(r.furniture.some(o=>o.type.startsWith('torture-')||o.type==='dungeon-torture-bench')?2:1)];
 }else{
  const [,pack,l,n]=id.match(/^(.*)-(\d+)-(\d+)$/);program=programs[pack][+l-1].split(';')[+n-1];
 }
 rows[id]=arrange(id,r,program);
}
const content='// Baked by tools/compose-room-interiors.cjs. Coordinates are room-local metres.\n(function(root){\nconst layouts={\n'+Object.entries(rows).map(([id,row])=>JSON.stringify(id)+':'+JSON.stringify(row)).join(',\n')+'\n};\nconst meta='+JSON.stringify(meta)+';\nconst cat=root.MindRoomKit.catalog;\n'+keep.toString()+`
for(const pack of [root.RockyRoomPack,root.CoastalChambers,root.Tideworks,root.HarborDistrict,root.GreatHalls]){
 for(const [id,r] of Object.entries(pack||{})){
  if(!Object.hasOwn(layouts,id))continue;
  if(meta[id]){r.id=id;[r.name,r.level]=meta[id];}
  r.furniture=r.furniture.filter(keep).concat(layouts[id].map(([type,x,y,rot,tabletop],i)=>{
   const s=cat.furniture[type];return {id:id+'-fit-'+i,type,x,y,rot,destroyable:s.destroyable,
    blocksMovement:s.blocksMovement,vaultable:s.vaultable,...(tabletop?{tabletop}:{})};
  }));
 }
}
})(window);
`;
fs.writeFileSync('beta/room-packs/furnished-interiors.js',content);
console.log(Object.entries(rows).filter(([,v])=>v.length<2).map(([id,v])=>[id,v.length]));
