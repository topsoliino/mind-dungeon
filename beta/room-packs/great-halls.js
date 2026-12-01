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
  const [main,mate,detail]=stations[work[k%2]],rot=dir===1?0:180;
  add(main,x,y,rot,main==='prison-table'?{tabletop:['tankard','tankard']}:{});
  if(mate==='prison-chair')add(mate,x,y+dir*1.1,dir===1?180:0);else add(mate,x+1.35,y,rot);
  add(detail,x-1.30,y+dir*.22,rot);
 });
 edges.forEach((w,k)=>{
  if(k%5!==1)return;
  const type=k%2?'light-torch-iron':'wall-stone-pilaster';
  add(type,w.x+.5,w.y+catalog.furniture[type].footprint.h/2+.01,180,{wallRef:'h:'+w.x+':'+w.y,wallOffset:.5});
 });
 for(const {x,y} of anchors.slice(0,3))add(form==='G'?'ceiling-chandelier':'ceiling-beam',x,y+.25);
 if(form==='G'){
  for(const x of [1.3,width-1.3])for(const y of [4.1,height-4.1]){
   add('boot-bench',x,y,x<2?270:90);
   add(i%2?'floor-rug':'light-candle-cluster',x,y+1.4);
  }
 }else if(anchors.length<4){
  // Stock the rear ends of narrow wings, leaving their junctions free.
  for(const {x,y} of room.floorCells){
   if(x%3!==1||y%3!==1||!inside(x+1,y)||!inside(x,y+1)||inside(x,y-1))continue;
   if(centers.some(([u,v])=>Math.hypot(u-x-.5,v-y-.5)<2.1)||
    anchors.some(a=>Math.abs(a.x-x-.5)<2.8&&Math.abs(a.y-y-.5)<2))continue;
   add(stations[work[1]][0],x+.6,y+.8);
  }
 }
 if(l>=2&&form!=='G'){
  for(const {x,y} of room.floorCells)if(y>=midY-1&&y<=midY+1&&x>2&&x<width-3&&(x+y+i)%11!==0)
   add('water-cell',x+.5,y+.5,0,{design:{depth:.15+.10*(l-2)}});
  const wet=room.furniture.find(o=>o.type==='water-cell');if(wet){add('fx-drip',wet.x,wet.y);add('sound-drip',wet.x,wet.y);}
 }
}));
root.GreatHalls=rooms;
})(window);
