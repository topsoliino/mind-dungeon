// Named scenes are arranged clockwise from the north-west bay. Portals and the
// central aisle are kept clear. Galleries instead have two furnished wall bays.
(function(root){
'use strict';
const catalog=root.MindRoomKit.catalog;
if(!catalog.furniture['water-cell'])root.MindRoomLevelDesign.install(catalog);
const levels=[
[
'Lotsenstube|chart watch cargo rest','Tauwerkstatt|repair cargo rig store','Kartenlesesaal|chart books study books',
'Wachwechsel|watch arms rest mess','Schreibkammer am Kai|study books chart store','Töpferlager|pots store repair cargo',
'Kombüse|mess pots store mess','Segelflickerei|repair rig store rest','Kapelle der Lotsen|votive books rest votive',
'Gang der Hafenwache|>watch arms','Gang der Tuchballen|>store cargo','Arkade der Lotsen|>votive chart'
],[
'Zollarchiv|study books cargo chart','Verhörprotokoll|record cell study books','Beschlagkammer|arms repair rig cargo',
'Kräutersudküche|brew pots herbs store','Wäschekeller|wash cloth store repair','Mannschaftsmesse|mess mess pots watch',
'Schlüsselmeisterei|watch repair record arms','Verbandsstube|herbs wash rest cloth','Asservatenkammer|record cargo arms books',
'Zellenküche|pots mess cell wash','Gang der Kettenzüge|>rig cell','Galerie der Schreiber|>books study',
'Patrouillengang|>arms watch'
],[
'Pegelarchiv|chart gauge books study','Pumpenwärterstube|repair gauge rig rest','Sickerbeet|herbs spring brew pots',
'Schachtbad|wash cloth spring rest','Algenküche|brew herbs gauge store','Schleusenwache|watch gauge arms rig',
'Kettenwinde|rig repair gauge cargo','Kapelle der Quelle|votive spring books votive','Becken der Färber|wash pots cloth brew',
'Brunnenstube|spring rig pots gauge','Gang am Überlauf|>gauge rig','Leckgalerie|>repair wash',
'Pilgersteg|>votive spring'
],[
'Versunkenes Skriptorium|study spring books gauge','Gezeitenlabor|brew gauge chart herbs','Kammer der Opfergaben|votive pots spring votive',
'Schwarzes Pumpwerk|rig gauge repair rig','Krypta der Fährleute|votive cell gauge chart','Flutküche|pots brew wash store',
'Schlickmagazin|cargo gauge spring rig','Echobrunnen|spring books votive gauge','Letzte Pegelwacht|watch chart gauge arms',
'Gang der Flutmarken|>gauge chart','Kettenschleuse|>rig gauge','Tropfsteingang|>spring votive'
]];
// Each group describes one activity. Chairs belong to the desk or table in
// their own group. Small offsets are in metres, relative to the bay centre.
const groups={
 chart:'prison-table prison-chair floor-scrolls', study:'alchemy-work-table alchemy-highback-chair floor-scrolls',
 watch:'prison-table prison-chair dungeon-weapon-rack', mess:'prison-table prison-chair alchemy-armchair',
 rest:'prison-table alchemy-armchair floor-rug', record:'alchemy-work-table prison-chair floor-chains',
 cargo:'floor-pottery floor-cloth floor-wood',store:'floor-cloth floor-pottery floor-cloth',
 rig:'floor-chains floor-wood dungeon-weapon-rack',repair:'alchemy-work-table floor-wood dungeon-weapon-rack',
 pots:'alchemy-work-table floor-pottery floor-pottery',books:'dungeon-bookshelf floor-scrolls dungeon-bookshelf',
 votive:'light-candle-candelabra floor-rug light-candle-cluster',arms:'dungeon-weapon-rack floor-wood dungeon-weapon-rack',
 brew:'alchemy-brew-table floor-pottery alchemy-work-table',herbs:'alchemy-work-table deco-fungi-ochre deco-moss-thick',
 wash:'torture-washbasin floor-puddles floor-cloth',cloth:'floor-cloth floor-wood floor-cloth',
 cell:'torture-prison-cage floor-chains torture-tool-table',gauge:'water-channel deco-moss-wet floor-chains',
 spring:'water-pool deco-fungi-white deco-moss-wet'
};
const floors=Object.keys(catalog.floors), walls=['stone-cut','stone-castle-slates','stone-old','stone-rough-12','stone-castle-aged','stone-rough-13'];
const rooms={};
levels.forEach((names,l)=>names.forEach((entry,i)=>{
 const [name,plan]=entry.split('|'),gallery=plan.startsWith('>'),bays=plan.replace('>','').split(' ');
 const width=gallery?13+i%3:10+i%3,height=gallery?5:8+i%2,midX=Math.floor(width/2),midY=Math.floor(height/2);
 const id='tideworks-'+(l+1)+'-'+(i+1),wallStyle=walls[(i+l)%walls.length];
 const room={schema:'mind-dungeon-room/v1',id,name,level:l+1,width,height,wallStyle,floorStyle:floors[(i+2*l)%floors.length],tiles:[],walls:[],furniture:[],portals:[],floorCells:[]};
 rooms[id]=room;
 const notch=!gallery&&i%3!==0, has=(x,y)=>x>=0&&y>=0&&x<width&&y<height&&!(notch&&x>=width-2&&y>=height-1);
 const sides=gallery?['west','east']:['north','east',...(i%2?['west']:['south'])];
 for(const side of sides)room.portals.push({side,offset:['north','south'].includes(side)?midX:midY,width:1});
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(has(x,y)){
  room.floorCells.push({x,y});
  for(const [side,dx,dy] of [['west',-1,0],['east',1,0],['north',0,-1],['south',0,1]]){
   if(has(x+dx,y+dy)||room.portals.some(p=>p.side===side&&p.offset===(dx?y:x)))continue;
   room.walls.push({x:x+(dx===1),y:y+(dy===1),edge:dx?'west':'north',style:wallStyle});
  }
 }
 function add(type,x,y,rot=0,extra={}){
  const s=catalog.furniture[type];room.furniture.push({id:id+'-'+room.furniture.length,type,x,y,rot,destroyable:s.destroyable,vaultable:s.vaultable,blocksMovement:s.blocksMovement,...extra});
 }
 function mount(type,x){
  add(type,x+.5,catalog.furniture[type].footprint.h/2+.01,180,{wallRef:'h:'+x+':0',wallOffset:.5});
 }
 const torch=['light-torch-ring','light-torch-iron','light-torch-gothic'][(l+i)%3];
 mount(torch,1);mount(torch,width-2);
 mount(['wall-wood-pillar','wall-stone-pilaster','wall-statue-knight','wall-broken-masonry'][(i+l)%4],3);
 if(gallery)mount(torch,midX);
 const anchors=gallery?[[3,1.35],[width-3,1.35]]:[[2.35,1.7],[width-2.65,1.7],[width-2.7,height-2.55],[2.5,height-2.3]];
 bays.forEach((bay,b)=>{
  const [x,y]=anchors[b],items=groups[bay].split(' '),flip=b%2?-1:1;
  if(bay==='books')items[0]='bookcase';
  if(bay==='store'||bay==='cargo')items[0]=l>=2?'cupboard':'supply-shelf';
  if(bay==='pots'&&l>=2)items[2]='supply-shelf';
  const chair=catalog.furniture[items[1]].kind==='chair',towards=b>=2?-1:1;
  const setting=bay==='mess'||bay==='rest'?['tankard','tankard']:['ledger','inkset'];
  add(items[0],x,y,b>=2?180:0,catalog.furniture[items[0]].tableHeight?{tabletop:setting}:{});
  add(items[1],x+(gallery?1.13*flip:0),y+(gallery?0:1.04*towards),chair?(gallery?(flip>0?90:270):towards>0?180:0):0);
  add(items[2],x-1.36*flip,y,catalog.furniture[items[2]].kind==='chair'?(flip>0?270:90):b>=2?180:0);
 });
 const westDecor=['wall-wood-ledge','wall-stone-cornice','wall-statue-gargoyle','wall-wood-pillar'][i%4];
 if(gallery)mount(westDecor,width-4);else add(westDecor,catalog.furniture[westDecor].footprint.h/2+.01,1.5,90,{wallRef:'v:0:1',wallOffset:.5});
 if(!gallery){
  // Reading islands, workbenches and shrines give the large halls a centre.
  if(bays.includes('books')||bays.includes('mess')){
   add('prison-table',midX-.6,midY+.45,90,{tabletop:bays.includes('books')?['ledger','inkset']:['tankard','tankard']});
   add('prison-chair',midX-1.6,midY+.45,270);
  }else if(bays.includes('votive')){
   add('arch-stone-dais',midX+.25,midY);
  }else if(bays.includes('wash')||bays.includes('spring')){
   add('arch-sunken-floor',midX+.5,midY+.5,90);
  }else if(bays.includes('rig')){
   // The two high ends meet over the channel. Both outer ends have stairs.
   if(l>=2){
    add('arch-raised-walkway',midX+.5-.75,midY+.5,90);
    add('arch-raised-walkway',midX+.5+.75,midY+.5,270);
   }
   add('ceiling-chain',midX-.8,midY+.6);
   add('floor-chains',midX-.8,midY+.6);
  }else{
   add('floor-rug',midX-.6,midY+.5);
  }
 }
 if(l>=2&&!gallery){
  // Storage runs face the aisle, parallel to the back wall and clear of its doorway.
  const available=[2,width-2,3.8,width-3.8];
  for(const x of available){
   if(Math.abs(x-midX-.5)<1.55)continue;
   const candidate={x,y:.59,type:i%2?'bookcase':'cupboard',rot:0};
   const shelfWidth=catalog.furniture[candidate.type].footprint.w;
   if(room.furniture.some(o=>catalog.furniture[o.type].blocksMovement&&Math.abs(o.x-x)<shelfWidth/2+catalog.furniture[o.type].footprint.w/2+.1&&Math.abs(o.y-.59)<.72))continue;
   add(candidate.type,x,.59);break;
  }
 }
 const roof=['ceiling-beam','ceiling-web','ceiling-chain','ceiling-chandelier','ceiling-collapse'];
 add(roof[i%roof.length],2.5,.9);add(roof[(i+l+2)%roof.length],width-2,.9);
 add('light-candle-cluster',gallery?width-1.4:1.2,gallery?height-1:midY+.25);
 const wet=l>=2||l===1&&i%3===0, wx=midX+.5,wy=gallery?height-1.5:midY+.5;
 if(wet){
  const length=l===3?width-2:l===2?5:2,start=Math.floor((width-length)/2);
  const waterCells=new Set();
  function cell(x,y){
   const key=x+','+y;
   if(!waterCells.has(key)&&has(x,y)){
    waterCells.add(key);add('water-cell',x+.5,y+.5,0,{design:{depth:[.04,.08,.19,.34][l]}});
   }
  }
  for(let n=0;n<length;n++){
   const x=start+n,y=Math.floor(wy);
   // Broken banks, a bend under the drip, a settling basin or parallel flows.
   if(i%4===0&&!gallery){cell(x,y+(n>=length/2?1:0));if(n===Math.floor(length/2))cell(x,y);}
   else if(i%4===1&&!gallery){cell(x,y);if(n>0&&n<length-1)cell(x,y-1);}
   else if(i%4===2&&!gallery){cell(midX,y);cell(midX,Math.min(height-1,Math.max(0,midY+n-Math.floor(length/2))));if(n<length/2)cell(x,y);}
   else {cell(x,y);if(!gallery&&l===3&&n>1&&n<length-1)cell(x,y+2);}
  }
  add('fx-drip',wx,wy,0,{design:{radius:.7,intensity:.55}});
 }else add(i%2?'fx-dust':'fx-sparks',i%2?2.5:1.5,.65,0,{design:{radius:.65,intensity:.3}});
 add(wet?'sound-drip':'sound-fire',wet?wx:1.5,wet?wy:.65,0,{design:{radius:4,intensity:.28,interval:7}});
}));
// Older chamber exports used a fixed rotation for seating. Orient authored
// dining and writing chairs to a nearby table while preserving solitary seats.
for(const room of Object.values(root.CoastalChambers||{})){
 const tables=room.furniture.filter(o=>catalog.furniture[o.type]?.kind==='table');
 for(const chair of room.furniture.filter(o=>catalog.furniture[o.type]?.kind==='chair')){
  const nearest=tables.map(t=>({t,d:Math.hypot(t.x-chair.x,t.y-chair.y)})).sort((a,b)=>a.d-b.d)[0];
  if(nearest&&nearest.d<2.6){
   const dx=nearest.t.x-chair.x,dy=nearest.t.y-chair.y;
   chair.rot=Math.abs(dx)>Math.abs(dy)?(dx>0?270:90):(dy>0?0:180);
  }
 }
}
root.Tideworks=rooms;
})(window);
