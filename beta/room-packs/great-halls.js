// Plan letters describe the actual floor mask: great hall, elbow, transept,
// courtyard, twin galleries, stepped wing and long nave.
(function(root){
'use strict';
const catalog=root.MindRoomKit.catalog,rooms={};
const plans=[
['G Sternensaal der Lotsen|stars maps','G Tuchbörse|cloth cargo','G Große Halle der Boten|post time','L Winkel der Kartographen|maps stars','T Schreibstube der drei Siegel|books post','U Hof der Töpfer|pots cargo','H Doppelgalerie der Chronisten|books time','S Gestufte Kräuterküche|herb pots','N Langer Saal der Netzer|nets cloth','L Depot der Messinstrumente|stars time','T Glockentribunal|time post','U Hof der Landvermesser|maps books'],
['G Saal der Eidwache|time arms','G Hohe Gerichtsbibliothek|books maps','G Zunfthalle der Metallgießer|forge arms','L Winkel der Quarantänewache|herb post','T Verhörarchiv mit Querflügel|books time','U Binnenhof der Talgzieher|wax cloth','H Zwillingsmagazin|arms cargo','S Terrassen der Arzneikammer|herb still','N Galerie der Nachtboten|post time','L Winkel der Eichmeister|cargo forge','T Kreuzgang der Schriftprüfer|maps books','U Werkhof der Böttcher|pots cargo','H Doppelmesse der Wachgilden|mess rest'],
['G Halle der Tauchergilde|dive nets','G Großer Soleumschlag|still cargo','G Maschinenhalle der Gezeiten|time pump','L Winkel der Netzfärber|nets cloth','T Verteiler der Schöpfwerke|pump still','U Hof der Wasserkundigen|dive stars','H Doppelhaus der Salzdarren|still herb','S Abgestufte Waschküche|wash cloth','N Flutmessgalerie|maps time','L Depot der Sielgänger|dive pump','T Tonscherbenkreuz|pots wash','U Hof der Flussküche|mess nets','H Zwillingsarchiv der Pegelschreiber|maps books'],
['G Halle der Tiefenlotung|stars dive','G Untere Flutbasilika|wax time','G Saal der versunkenen Karten|maps books','L Knickstollen der Branntöpfer|pots forge','T Dreifaches Sammelbecken|pump wash','U Brunnenhof der letzten Fähre|nets dive','H Kammern der Schwarzsole|still cargo','S Gesenke der Grundschmiede|forge pump','N Prozessionssaal der Nachtlichter|wax rest','L Reusenlager am Sielknick|nets cargo','T Kreuzarchiv der verschollenen Schiffe|post maps','U Kräuterhof am Warmquell|herb still']
];
const stations={
 stars:['armillary','archive-globe','floor-scrolls'],maps:['chart-drum','map-rack','floor-scrolls'],
 cloth:['sail-loom','drying-frame','floor-cloth'],cargo:['grain-scale','footlocker','floor-cloth'],
 post:['pigeon-loft','document-cart','floor-scrolls'],time:['tide-clock','watch-bell','floor-rug'],
 books:['bookcase','lectern','floor-scrolls'],pots:['potter-wheel','jar-rack','floor-pottery'],
 herb:['herb-dryer','jar-rack','floor-moss'],nets:['net-reel','eel-pot','floor-cloth'],
 arms:['dungeon-weapon-rack','boot-bench','floor-chains'],forge:['anvil','grindstone','tool-board'],
 wax:['candle-form','light-candle-cluster','brazier-tripod'],still:['brine-still','water-butt','salt-bin'],
 mess:['prison-table','prison-chair','jar-rack'],rest:['straw-cot','screen','footlocker'],
 dive:['diving-helm','rope-winch','floor-chains'],pump:['well-pump','quay-capstan','water-butt'],
 wash:['wash-tub','drying-frame','floor-puddles']
};
// A workshop has one principal instrument. Its other bays supply tools,
// storage and a place to record the work rather than copies of that instrument.
const support={
 stars:['map-rack','scroll-cabinet','floor-scrolls'],maps:['prison-table','prison-chair','document-cart'],
 cloth:['screen','sawhorse','floor-cloth'],cargo:['supply-shelf','salt-bin','floor-cloth'],
 post:['prison-table','prison-chair','footlocker'],time:['lectern','scroll-cabinet','floor-rug'],
 books:['alchemy-work-table','alchemy-highback-chair','floor-scrolls'],pots:['drying-frame','water-butt','floor-pottery'],
 herb:['cupboard','wash-tub','floor-cloth'],nets:['tool-board','rope-winch','floor-cloth'],
 arms:['grindstone','tool-board','floor-wood'],forge:['sawhorse','tool-board','floor-wood'],
 wax:['supply-shelf','drying-frame','floor-pottery'],still:['jar-rack','grain-scale','floor-pottery'],
 mess:['supply-shelf','jar-rack','floor-cloth'],rest:['boot-bench','footlocker','floor-rug'],
 dive:['drying-frame','footlocker','floor-chains'],pump:['tool-board','rope-winch','floor-wood'],
 wash:['drying-frame','supply-shelf','floor-cloth']
};
plans.forEach((stage,l)=>stage.forEach((entry,i)=>{
 const form=entry[0],[name,activities]=entry.slice(2).split('|'),work=activities.split(' ');
 const width=form==='G'?18+i%3:form==='N'?19:14+i%3,height=form==='G'?15:form==='N'?8:12+i%2;
 const midX=Math.floor(width/2),midY=Math.floor(height/2);
 const id='great-halls-'+(l+1)+'-'+(i+1),style=['stone-old','stone-cut','stone-castle-slates','stone-castle-aged'][(i+l)%4];
 const floors=Object.keys(catalog.floors);
 const room=rooms[id]={schema:'mind-dungeon-room/v1',id,name,level:l+1,width,height,wallStyle:style,
  floorStyle:floors[(i+l*3)%floors.length],walls:[],floorCells:[],furniture:[],portals:[],tiles:[]};
 if(form==='G')room.stairHall=true;
 function inside(x,y){
  if(x<0||y<0||x>=width||y>=height)return false;
  switch(form){
   case 'L':return x<6||y>=height-5;
   case 'T':return y<5||Math.abs(x-midX)<=3;
   case 'U':return x<5||x>=width-5||y>=height-5;
   case 'H':return x<5||x>=width-5||Math.abs(y-midY)<=2;
   case 'S':return x<midX?y<height-3:y>=3;
   default:return true;
  }
 }
 const sides=[['north',0,-1],['east',1,0],['south',0,1],['west',-1,0]];
 for(const [side,dx,dy] of sides){
  const n=dx?height:width,options=[];
  for(let off=1;off<n-1;off++){
   const x=dx?(dx>0?width-1:0):off,y=dy?(dy>0?height-1:0):off;
   if([-1,0,1].every(d=>inside(x+d*Math.abs(dy),y+d*Math.abs(dx))))options.push(off);
  }
  options.sort((a,b)=>Math.abs(a-n/2)-Math.abs(b-n/2));
  if(options.length)room.portals.push({side,offset:options[0],width:1});
 }
 const edges=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(inside(x,y)){
  room.floorCells.push({x,y});
  for(const [side,dx,dy] of sides)if(!inside(x+dx,y+dy)){
   const wx=x+Number(dx===1),wy=y+Number(dy===1),outer=dx?(wx===0||wx===width):(wy===0||wy===height);
   if(outer&&room.portals.some(p=>p.side===side&&p.offset===(dx?y:x)))continue;
   const w={x:wx,y:wy,edge:dx?'west':'north',style};room.walls.push(w);
   if(side==='north')edges.push(w);
  }
 }
 function add(type,x,y,rot=0,extra={}){
  const s=catalog.furniture[type];room.furniture.push({id:id+'-'+room.furniture.length,type,x,y,rot,
   blocksMovement:s.blocksMovement,vaultable:s.vaultable,destroyable:s.destroyable,...extra});
 }
 const centers=[];
 for(const p of room.portals)centers.push([p.side==='west'?.5:p.side==='east'?width-.5:p.offset+.5,
  p.side==='north'?.5:p.side==='south'?height-.5:p.offset+.5]);
 const anchors=[];
 for(const y of [1.5,height-1.5,midY+.5,3.8,height-3.8])for(const x of [2.4,width-2.4,midX-2.5,midX+2.5,midX+.5]){
  const dir=y>midY?-1:1;
  if(![-1.6,0,1.6].every(d=>inside(Math.floor(x+d),Math.floor(y))&&inside(Math.floor(x+d),Math.floor(y+dir*1.35))))continue;
  if(centers.some(([u,v])=>Math.abs(u-x)<3&&Math.abs(v-y)<2.8)||anchors.some(a=>Math.abs(a.x-x)<4&&Math.abs(a.y-y)<3))continue;
  if(form==='G'&&y>2&&y<height-2)continue;
  anchors.push({x,y,dir});
 }
 anchors.forEach(({x,y,dir},k)=>{
  const activity=work[k%2],rot=dir===1?0:180;
  const [main,mate,detail]=(k<2?stations:support)[activity];
  if(k>=4)return;
  add(main,x,y,rot,catalog.furniture[main].tableHeight?{tabletop:activity==='mess'?['tankard','tankard']:['ledger','inkset']}:{});
  if(catalog.furniture[mate].kind==='chair')add(mate,x,y+dir*1.1,dir===1?180:0);else add(mate,x+1.35,y,rot);
  add(detail,x-1.30,y+dir*.22,rot);
 });
 edges.forEach((w,k)=>{
  if(k%5!==1)return;
  const type=k%2?'light-torch-iron':'wall-stone-pilaster';
  add(type,w.x+.5,w.y+catalog.furniture[type].footprint.h/2+.01,180,{wallRef:'h:'+w.x+':'+w.y,wallOffset:.5});
 });
 for(const {x,y} of anchors.slice(0,form==='G'?1:2))add(form==='G'?'ceiling-chandelier':'ceiling-beam',x,y+.25);
 if(form==='G'){
  // The formal side bay faces the hall. The opposing service bay holds
  // supplies for the trade. Both leave the central stair footprint clear.
  const principal=work[0],reading=['stars','post','books','maps','time'].includes(principal);
  const x=1.38,y=4.2;
  add('alchemy-work-table',x,y,90,{tabletop:reading?['ledger','inkset']:['ledger','tankard']});
  add('prison-chair',x+1.05,y,90);
  add(reading?'scroll-cabinet':'supply-shelf',x,y+1.65,270);
  add('floor-rug',x+1.08,y+.27,90);
  add('light-candle-candelabra',x,height-4.1);
  add(support[work[1]][0],width-1.35,height-4.2,90);
  add('floor-cloth',width-1.36,height-5.6);

 }else if(anchors.length<4){
  // Stock the rear ends of narrow wings, leaving their junctions free.
  for(const {x,y} of room.floorCells){
   if(x%3!==1||y%3!==1||!inside(x+1,y)||!inside(x,y+1)||inside(x,y-1))continue;
   if(centers.some(([u,v])=>Math.hypot(u-x-.5,v-y-.5)<2.1)||
    anchors.some(a=>Math.abs(a.x-x-.5)<2.8&&Math.abs(a.y-y-.5)<2))continue;
   add(stations[work[1]][0],x+.6,y+.8);
  }
 }
 if(l>=2&&form!=='G')root.MindRoomWater.dressWater(room,catalog,add,i,l===3?.26:.15);
}));
// Allocate doorway spans after furnishing. Keep the piers between entrances,
// the mounts on their original masonry and a clear landing inside every lane.
function dressOpenings(room,index){
 const cat=root.MindRoomKit.catalog,placement=root.MindRoomPlacement,shape=root.MindRoomShape;
 const boundary=shape.boundary(room),geom=root.MindRoomPortals;
 const horizontal=s=>s==='north'||s==='south';
 function interval(p){
  const h=horizontal(p.side),line=shape.line(room,p);
  return [h?'north':'west',line,p.offset,p.offset+p.width];
 }
 // The existing entrance supplies a reference component for new openings.
 const solids=room.furniture.filter(o=>cat.furniture[o.type].blocksMovement&&!cat.furniture[o.type].designKind).map(o=>placement.bounds(o,cat));
 const internal=room.walls.filter(w=>cat.walls[w.style].solid&&Object.values(shape.sides(room,w)).every(Boolean));
 function walk(x,y){
  if(solids.some(b=>x+.30>=b.left&&x-.30<=b.right&&y+.30>=b.top&&y-.30<=b.bottom))return false;
  return !internal.some(w=>w.edge==='north'?Math.abs(y-w.y)<.35&&x>w.x-.35&&x<w.x+1.35:
   Math.abs(x-w.x)<.35&&y>w.y-.35&&y<w.y+1.35);
 }
 const tiles=shape.cells(room).filter(c=>walk(c.x+.5,c.y+.5));
 const seed=room.portals[0],[[sx,sy]]=geom.segment(room,seed);
 const queue=[[sx-Number(seed.side==='east'),sy-Number(seed.side==='south')]],open=new Set(tiles.map(c=>c.x+','+c.y)),seen=new Set(queue.map(p=>p.join(',')));
 for(let j=0;j<queue.length;j++){
  const [x,y]=queue[j];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const u=x+dx,v=y+dy,k=u+','+v;
   if(open.has(k)&&!seen.has(k)&&walk(x+.5+dx*.5,y+.5+dy*.5)){queue.push([u,v]);seen.add(k);}
  }
 }
 function carve(p){
  const [axis,line,a,b]=interval(p),h=axis==='north',inward=p.side==='north'||p.side==='west'?1:-1;
  for(let k=a;k<b;k++){
   if(!seen.has((h?k:line-Number(p.side==='east'))+','+(h?line-Number(p.side==='south'):k)))return false;
   if(!boundary.some(e=>e.side===p.side&&e.line===line&&e.offset===k))return false;
   for(const o of room.furniture){
    if(o.wallRef===(h?'h:'+k+':'+line:'v:'+line+':'+k))return false;
    const s=cat.furniture[o.type];if(!s.blocksMovement&&!s.surface)continue;
    const box=placement.bounds(o,cat),lo=inward===1?line:line-1.08,hi=inward===1?line+1.08:line;
    if(h?box.right>k&&box.left<k+1&&box.bottom>lo&&box.top<hi:
         box.bottom>k&&box.top<k+1&&box.right>lo&&box.left<hi)return false;
   }
  }
  if(room.portals.some(q=>q!==p.original&&q.side===p.side&&shape.line(room,q)===line&&q.offset<b+2&&q.offset+q.width>a-2))return false;
  const next=room.walls.filter(w=>!(w.edge===axis&&(h?w.y:w.x)===line&&(h?w.x:w.y)>=a&&(h?w.x:w.y)<b));
  if(!geom.inspect({...room,walls:next,portals:[]},p,cat,placement).ok)return false;
  room.walls=next;return true;
 }
 room.portals.forEach((p,j)=>{
  const desired=[4,2,3,1,4,3][(index+j)%6];
  for(let w=desired;w>p.width;w--){
   const shifts=Array.from({length:w},(_,i)=>i).sort((a,b)=>Math.abs(a-(w-1)/2)-Math.abs(b-(w-1)/2));
   const shift=shifts.find(i=>carve({...p,offset:p.offset-i,width:w,original:p}));
   if(shift!==undefined){p.offset-=shift;p.width=w;break;}
  }
 });
 // Start on a long wall already serving a door; sockets may be used separately.
 const sides=[...room.portals].sort((a,b)=>(horizontal(b.side)?room.width:room.height)-(horizontal(a.side)?room.width:room.height));
 for(const side of sides){
  const line=shape.line(room,side),n=horizontal(side.side)?room.width:room.height;
  if(n<9)continue;
  const positions=Array.from({length:n-2},(_,i)=>i+1).sort((a,b)=>Math.abs(b-side.offset)-Math.abs(a-side.offset));
  for(const off of positions)for(const width of [2,1]){
   const p={side:side.side,offset:off,width,line};
   if(carve(p)){room.portals.push(p);return;}
  }
 }
}
for(const pack of [root.CoastalChambers,root.Tideworks,root.HarborDistrict,rooms]){
 Object.values(pack||{}).forEach((room,i)=>{
  if(room.portals?.length&&!room.furniture.some(o=>o.type==='mechanism-portcullis'||catalog.furniture[o.type]?.designKind==='portcullis'))dressOpenings(room,i);
  if(pack===root.CoastalChambers&&room.furniture.some(o=>['water-cell','water-channel'].includes(o.type))){
   const depth=Math.max(...room.furniture.filter(o=>root.MindRoomWater.isWater(o)).map(o=>o.design?.depth||.07));
   room.furniture=room.furniture.filter(o=>!root.MindRoomWater.isWater(o)&&o.type!=='fx-drip'&&o.type!=='sound-drip');
   let n=0;
   root.MindRoomWater.dressWater(room,catalog,(type,x,y,rot,extra)=>room.furniture.push({type,x,y,rot,
    id:room.id+'-basin-'+n++,blocksMovement:false,vaultable:false,destroyable:false,...extra}),i,depth);
  }
  const props=room.furniture,has=types=>props.some(o=>types.includes(o.type));
  const wet=has(['water-pool','water-flood','water-channel']);
  const archive=has(['scroll-cabinet','bookcase','archive-globe']);
  const forge=has(['anvil','salt-kiln','grindstone']);
  room.floorStyle=wet?(i%3?'dungeon-rustic-slate':'dungeon-ruined-cobbles'):
   archive?'dungeon-cut-stone':forge?'dungeon-ashlar':i%2?'dungeon-aged-paving':'dungeon-rustic-slate';
  // Rest both ends of each ceiling remnant on an unbroken run of back wall.
  const beams=props.filter(o=>['ceiling-beam','ceiling-collapse'].includes(o.type));
  const occupied=[];
  for(const beam of beams){
   const spans=room.walls.filter(w=>w.edge==='north'&&[-1,0,1].every(d=>
    room.walls.some(p=>p.edge==='north'&&p.x===w.x+d&&p.y===w.y&&p.style===room.wallStyle))&&
    root.MindRoomShape.has(room,w.x,w.y)&&!root.MindRoomShape.has(room,w.x,w.y-1)&&
    !occupied.some(p=>p.y===w.y&&Math.abs(p.x-w.x)<3));
   spans.sort((a,b)=>Math.hypot(a.x+.5-beam.x,a.y-beam.y)-Math.hypot(b.x+.5-beam.x,b.y-beam.y));
   if(!spans.length){props.splice(props.indexOf(beam),1);continue;}
   const w=spans[0];occupied.push(w);beam.x=w.x+.5;beam.y=w.y+.24;beam.rot=0;
   beam.design={...beam.design,z:catalog.walls[room.wallStyle].height-.12};
  }
 });
}

root.GreatHalls=rooms;
})(window);
