// Each plan names the activities in its bays, clockwise from the north-west.
// The first five rooms on each level have permanent interior grille partitions.
(function(root){
'use strict';
const catalog=root.MindRoomKit.catalog;
const levels=[
[
'Hafenzoll für Briefgut|post archive tally cargo','Glockenwache|alarm rest arms tally','Ausgabe der Segelmacher|loom cloth tally cargo','Waaghaus für Pachtkorn|weigh cargo archive tally','Leihbibliothek der Lotsen|library archive reading post',
'Unterkunft der Boten|post rest mess boots','Takelmeisterei|winch repair cargo tally','Gilde der Kerzenzieher|wax cloth store mess','Schreibsaal der Fährschiffer|archive reading post library','Durchgang zum Glockenhof|alarm boots','Galerie der Sonnensegel|loom cloth','Gang der Kartenträger|maps archive'
],[
'Pfandlager der Hafenmeister|tally cargo weigh archive','Besuchszimmer der Arrestwache|record rest tally boots','Wäscheausgabe der Garnison|wash cloth tally boots','Taubenstation am Zellentrakt|post record store archive','Magazin der Beschläge|arms forge tally repair',
'Buchbinderstube|press archive reading library','Werkstatt für Sturmsegel|loom repair cloth winch','Küche der Nachtschicht|mess store salt wash','Lazarettwäsche|rest wash cloth store','Lichthof der Küster|wax reading archive rest','Flur der Meldereiter|post maps','Gang der Dienstkisten|boots cargo','Laube der Nachtwache|alarm arms'
],[
'Aalmarkt an der Schleuse|fish weigh tally wash','Sudhaus der Salzsieder|kiln salt weigh pump','Siebkammer am Flutgraben|sieve repair salt winch','Gitterhof der Pumpenwache|pump alarm boots tally','Kontor der Schleppkähne|maps winch tally cargo',
'Trockenboden der Fischer|fish cloth repair store','Pumpenmeisterei|pump forge repair maps','Salzprobierstube|sieve reading weigh salt','Bergungsstation|winch wash cargo boots','Flickstube der Reusenmacher|fish loom cloth repair','Laubengang der Schöpfstelle|pump wash','Arkadengang der Salzträger|salt weigh','Lichtgang am Wehr|wax alarm'
],[
'Flutkammer der letzten Wache|alarm pump rest arms','Eiserner Reusenhof|fish winch weigh wash','Reserveofen hinter Gittern|kiln salt store repair','Zählstelle am Grundsiel|sieve tally cargo pump','Spillhaus der Tiefenschleuse|winch forge repair boots',
'Archiv der Hochwassermarken|maps archive pump reading','Kammer der versunkenen Fracht|cargo winch salt tally','Unterirdische Talgküche|wax kiln store wash','Schlafstelle am Sickerbrunnen|rest pump mess boots','Stollen der Salzprüfer|sieve salt','Gang der Wasserholer|pump store','Glockengang unter dem Kai|alarm winch'
]];
const bays={
 post:['pigeon-loft','document-cart','floor-scrolls'],archive:['scroll-cabinet','copy-press','floor-scrolls'],
 tally:['prison-table','prison-chair','footlocker'],cargo:['supply-shelf','grain-scale','floor-cloth'],
 alarm:['watch-bell','footlocker','floor-chains'],rest:['straw-cot','footlocker','floor-rug'],
 arms:['dungeon-weapon-rack','grindstone','floor-wood'],loom:['sail-loom','sawhorse','floor-cloth'],
 cloth:['drying-frame','wash-tub','floor-cloth'],weigh:['grain-scale','salt-bin','floor-cloth'],
 library:['bookcase','lectern','floor-scrolls'],reading:['alchemy-work-table','alchemy-highback-chair','floor-scrolls'],
 mess:['prison-table','prison-chair','jar-rack'],boots:['boot-bench','cupboard','floor-rug'],
 winch:['quay-capstan','rope-winch','floor-chains'],repair:['tool-board','sawhorse','floor-wood'],
 wax:['candle-form','light-candle-cluster','floor-pottery'],store:['cupboard','jar-rack','floor-pottery'],
 maps:['map-rack','document-cart','floor-scrolls'],record:['lectern','scroll-cabinet','floor-scrolls'],
 wash:['wash-tub','water-butt','floor-puddles'],forge:['anvil','grindstone','floor-wood'],
 press:['copy-press','bookcase','floor-scrolls'],salt:['salt-bin','jar-rack','floor-cloth'],
 fish:['eel-pot','drying-frame','floor-pottery'],kiln:['salt-kiln','salt-bin','floor-wood'],
 sieve:['riddle-sieve','grain-scale','floor-rubble'],pump:['well-pump','water-butt','floor-puddles']
};
const rooms={};
levels.forEach((plans,level)=>plans.forEach((plan,index)=>{
 const [name,layout]=plan.split('|'),activities=layout.split(' '),gallery=activities.length===2;
 const width=gallery?14+index%3:12+index%3,height=gallery?6:9+index%2;
 const midX=Math.floor(width/2),midY=Math.floor(height/2),id='harbor-'+(level+1)+'-'+(index+1);
 const style=['stone-cut','stone-castle-slates','stone-old','stone-rough-12','stone-castle-aged'][(level+index)%5];
 const floors=Object.keys(catalog.floors);
 const room=rooms[id]={schema:'mind-dungeon-room/v1',id,name,level:level+1,width,height,wallStyle:style,
  floorStyle:floors[(index+3*level)%floors.length],tiles:[],walls:[],furniture:[],portals:[],floorCells:[]};
 const sides=gallery?['west','east']:['north','east',...(index%3===0?['west','south']:[index%3===1?'west':'south'])];
 for(const side of sides)room.portals.push({side,offset:side==='north'||side==='south'?midX:midY,width:1});
 function has(x,y){
  if(x<0||y<0||x>=width||y>=height)return false;
  // Recess the front wall of the long galleries into two alternating bays.
  if(gallery&&y>=height-2&&(index%2?x>=2&&x<=4:x>=width-5&&x<=width-3))return false;
  if(index%3===0&&x===0&&y===height-1)return false;
  return !(index%3===1&&x===width-1&&y===0);
 }
 function wall(x,y,edge,style){room.walls.push({x,y,edge,style});}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(has(x,y)){
  room.floorCells.push({x,y});
  for(const [side,dx,dy] of [['west',-1,0],['east',1,0],['north',0,-1],['south',0,1]]){
   if(has(x+dx,y+dy)||room.portals.some(p=>p.side===side&&p.offset===(dx?y:x)))continue;
   wall(x+Number(dx===1),y+Number(dy===1),dx?'west':'north',style);
  }
 }
 // Grilles bound the working bays. Breaks at the aisle and at the end of
 // each return let a character reach the counters from either entrance.
 if(index<5){
  const bar=index%2?'bars-half':'bars-full';
  const cross=(y,start,end)=>{for(let x=start;x<end;x++)wall(x,y,'north',bar);};
  const upright=(x,start,end)=>{for(let y=start;y<end;y++)wall(x,y,'west','bars-full');};
  if(index===0||index===3){cross(4,0,midX-1);cross(4,midX+2,width);}
  if(index===1||index===4){upright(midX-1,0,3);upright(midX+2,height-3,height);}
  if(index===2){cross(4,1,5);cross(height-4,width-5,width-1);upright(5,2,4);}
  if(index===3)upright(midX+2,1,4);
  if(index===4){cross(3,0,midX-3);cross(height-3,midX+4,width);}
 }
 function add(type,x,y,rot=0,extra={}){
  const s=catalog.furniture[type];
  room.furniture.push({id:id+'-'+room.furniture.length,type,x,y,rot,destroyable:s.destroyable,
   vaultable:s.vaultable,blocksMovement:s.blocksMovement,...extra});
 }
 const anchors=gallery?[[3,1.35],[width-3,1.35]]:[[2.7,1.4],[width-2.7,1.4],[width-2.7,height-1.4],[2.7,height-1.4]];
 activities.forEach((a,b)=>{
  const [x,y]=anchors[b],[main,adjunct,detail]=bays[a],south=b>=2,rot=south?180:0;
  const toward=south?-1:1,across=b===0||b===3?-1:1;
  add(main,x,y,rot,catalog.furniture[main].tableHeight?{tabletop:a==='mess'?['tankard','tankard']:['ledger','inkset']}:{});
  if(catalog.furniture[adjunct].kind==='chair')add(adjunct,x,y+toward*1.1,south?0:180);
  else add(adjunct,x+across*1.65,y,rot);
  add(detail,x+(catalog.furniture[adjunct].kind==='chair'?across*1.65:0),y+toward*1.32,rot);
 });
 const torch=['light-torch-ring','light-torch-iron','light-torch-gothic'][(index+level)%3];
 function mount(type,x){add(type,x+.5,catalog.furniture[type].footprint.h/2+.01,180,{wallRef:'h:'+x+':0',wallOffset:.5});}
 mount(torch,1);mount(torch,width-2);if(gallery)mount(torch,midX);
 mount(['wall-stone-pilaster','wall-wood-pillar','wall-stone-cornice'][index%3],midX-2);
 add(['ceiling-beam','ceiling-chain','ceiling-web','ceiling-chandelier'][(level+index)%4],midX-1.5,2.4);
 if(!gallery&&index>=5){
  const x=midX-2.1,y=midY+.55;
  if(index%3===0){
   add('prison-table',x,y,90,{tabletop:activities.includes('mess')?['tankard','tankard']:['ledger','inkset']});
   add('prison-chair',x-1.12,y,270);
  }else if(index%3===1){
   add(level>=2?'arch-raised-walkway':'arch-stone-dais',midX+.5,y,90);
  }else{
   add(activities.includes('wax')?'light-candle-candelabra':level>=2?'rope-winch':'document-cart',x,y);
   add(activities.includes('wax')?'floor-pottery':'floor-cloth',x-1.2,y+.65);
  }
 }else if(gallery){
  add(level>=2?'eel-pot':'boot-bench',midX+1.6,height-1.25,180);
 }
 if(level>=2){
  const x0=gallery?3:midX-2,wy=gallery?height-3:midY;
  for(let n=0;n<(gallery?width-6:5);n++){
   add('water-cell',x0+n+.5,wy+.5,0,{design:{depth:level===2?.16:.29}});
   if(!gallery&&index%2===0&&n>=2)add('water-cell',x0+n+.5,wy+1.5,0,{design:{depth:.16}});
  }
  add('fx-drip',x0+.5,wy+.5,0,{design:{radius:.55,intensity:.45}});
  add('sound-drip',x0+.5,wy+.5,0,{design:{radius:4,intensity:.25,interval:7}});
 }else add('sound-fire',1.5,.55,0,{design:{radius:3,intensity:.22,interval:8}});
}));
root.HarborDistrict=rooms;
})(window);
