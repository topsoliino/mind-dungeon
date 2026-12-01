// A metre-periodic normal field shades the submerged floor through a translucent
// surface. The 24 loop frames are shared by all pools, including the brush.
(function(root){
'use strict';
const frames=[],size=64,turn=2*Math.PI;
// Bake the repeating animation in one GPU pass. Canvas-only clients shade
// the same wave field on demand and share the same projection and wet mask.
let atlas;
function bakeAtlas(){
 const canvas=document.createElement('canvas');canvas.width=6*size;canvas.height=4*size;
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
 if(!gl)return null;
 const program=gl.createProgram();
 function attach(type,source){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
 attach(gl.FRAGMENT_SHADER,`precision highp float;
 void main(){
  vec2 pixel=vec2(gl_FragCoord.x,256.-gl_FragCoord.y);
  vec2 tile=floor(pixel/64.);
  vec2 uv=mod(pixel,64.)*6.2831853/64.;
  float t=(tile.x+tile.y*6.)*6.2831853/24.;
  float swell=sin(uv.x+2.*uv.y-t),crosswave=sin(3.*uv.x-uv.y+t);
  float slope=.55*cos(2.*uv.x+4.*uv.y-t+.8*crosswave)+.3*cos(5.*uv.y+t+swell)+.15*sin(6.*uv.x+uv.y-2.*t);
  float glint=pow(max(0.,slope),5.);
  gl_FragColor=(vec4(30.,64.+4.*swell,72.,72.)+glint*vec4(112.,98.,89.,110.))/255.;
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 gl.viewport(0,0,canvas.width,canvas.height);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 const baked=document.createElement('canvas');baked.width=canvas.width;baked.height=canvas.height;
 baked.getContext('2d').drawImage(canvas,0,0);gl.getExtension('WEBGL_lose_context')?.loseContext();return baked;
}
function texture(frame){
 if(frames[frame])return frames[frame];
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d');
 if(atlas===undefined)atlas=bakeAtlas();
 if(atlas){
  ctx.drawImage(atlas,(frame%6)*size,Math.floor(frame/6)*size,size,size,0,0,size,size);
  frames[frame]=canvas;return canvas;
 }
 const img=ctx.createImageData(size,size),t=frame/24*turn;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*turn/size,v=y*turn/size;
  const swell=Math.sin(u+2*v-t),cross=Math.sin(3*u-v+t);
  const slope=.55*Math.cos(2*u+4*v-t+.8*cross)+.3*Math.cos(5*v+t+swell)+.15*Math.sin(6*u+v-2*t);
  const glint=Math.pow(Math.max(0,slope),5),j=(y*size+x)*4;
  img.data[j]=30+112*glint;img.data[j+1]=64+98*glint+4*swell;img.data[j+2]=72+89*glint;
  img.data[j+3]=72+110*glint;
 }
 ctx.putImageData(img,0,0);frames[frame]=canvas;return canvas;
}
const neighbors=[[0,-1],[1,0],[0,1],[-1,0],[-1,-1],[1,-1],[1,1],[-1,1]];
function cellIndex(objects){
 return new Set(objects.filter(o=>o.type==='water-cell').map(o=>Math.floor(o.x)+','+Math.floor(o.y)));
}
function neighborsAt(index,o){
 if(o.type!=='water-cell'||!index)return 0;
 const x=Math.floor(o.x),y=Math.floor(o.y);
 return neighbors.reduce((bits,[dx,dy],i)=>bits|(Number(index.has((x+dx)+','+(y+dy)))<<i),0);
}
// Positive inside the shoreline, in metres. Shared edges stay fully wet.
function shore(type,x,y,w,h,bits){
 if(type==='water-channel'){
  const t=x/w+.5,offset=h*.14*Math.sin(t*5.2);
  return Math.min(w/2-Math.abs(x),(h*(.18+.25*t)-Math.abs(y-offset)));
 }
 if(type==='water-pool'||type==='water-flood'){
  const u=2*x/w,v=2*y/h,angle=Math.atan2(v,u);
  const shoreRadius=.80+.095*Math.cos(3*angle+.6)+.055*Math.sin(5*angle)-.04*Math.cos(2*angle);
  return (shoreRadius-Math.hypot(u,v))*Math.min(w,h)/2;
 }
 const dx=w/2-Math.abs(x),dy=h/2-Math.abs(y);
 const alongX=bits&(x>0?2:8),alongY=bits&(y>0?4:1);
 const r=Math.min(.31,w*.4,h*.4);
 if(!alongX&&!alongY)return r-Math.hypot(Math.max(0,r-dx),Math.max(0,r-dy))+Math.max(0,Math.min(dx,dy)-r);
 if(alongX&&alongY){
  const diag=bits&(y<0?(x<0?16:32):(x<0?128:64));
  return diag?1:Math.hypot(dx,dy);
 }
 return alongX?dy:dx;
}
const masks=new Map();
function mask(type,w,h,bits){
 const key=[type,w,h,bits].join('/');
 if(masks.has(key))return masks.get(key);
 const c=document.createElement('canvas');c.width=Math.ceil(size*w);c.height=Math.ceil(size*h);
 const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height);
 for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
  const d=shore(type,((i+.5)/c.width-.5)*w,((j+.5)/c.height-.5)*h,w,h,bits);
  const a=Math.max(0,Math.min(1,d/.18));im.data[(j*c.width+i)*4+3]=255*a*a*(3-2*a);
 }
 ctx.putImageData(im,0,0);masks.set(key,c);return c;
}
let scratch;
function draw(ctx,project,o,w,h,t,depth,bits=0){
 const frame=((Math.floor(t*12)%24)+24)%24,alpha=mask(o.type,w,h,bits);
 scratch??=document.createElement('canvas');
 if(scratch.width!==alpha.width||scratch.height!==alpha.height){scratch.width=alpha.width;scratch.height=alpha.height;}
 const s=scratch.getContext('2d');s.clearRect(0,0,scratch.width,scratch.height);
 s.fillStyle='rgba(12,40,44,'+(.15+depth*.75)+')';s.fillRect(0,0,scratch.width,scratch.height);
 s.fillStyle=s.createPattern(texture(frame),'repeat');
 s.save();const drift=o.type==='water-channel'?frame*size/24:0;s.translate(drift,0);
 s.fillRect(-drift,0,scratch.width,scratch.height);s.restore();
 s.globalCompositeOperation='destination-in';s.drawImage(alpha,0,0);s.globalCompositeOperation='source-over';
 const origin=project(o.x,o.y,.024),a=project(o.x+1,o.y,.024),b=project(o.x,o.y+1,.024);
 ctx.save();ctx.transform(a.x-origin.x,a.y-origin.y,b.x-origin.x,b.y-origin.y,origin.x,origin.y);
 if(o.type!=='water-cell')ctx.rotate(o.rot*Math.PI/180);
 ctx.drawImage(scratch,-w/2,-h/2,w,h);ctx.restore();
}
function contains(o,s,x,y,bits=0){
 const dx=x-o.x,dy=y-o.y,angle=o.type==='water-cell'?0:(o.rot||0)*Math.PI/180;
 const w=o.type==='water-cell'?1:s.footprint.w,h=o.type==='water-cell'?1:s.footprint.h;
 const u=Math.cos(angle)*dx+Math.sin(angle)*dy,v=-Math.sin(angle)*dx+Math.cos(angle)*dy;
 return Math.abs(u)<=w/2&&Math.abs(v)<=h/2&&shore(o.type,u,v,w,h,bits)>.015;
}
const isWater=o=>['water-cell','water-channel','water-pool','water-flood'].includes(o.type);
// Pick a low spot just outside a water source or beneath a leak. Keep every
// shore on occupied flooring and separate the main basin from smaller splashes.
function dressWater(room,cat,add,index,depth){
 const source=room.furniture.find(o=>['well-pump','wash-tub','torture-washbasin','water-butt','arch-sunken-floor','water-pool'].includes(o.type));
 const solids=room.furniture.filter(o=>cat.furniture[o.type].blocksMovement).map(o=>root.MindRoomPlacement.bounds(o,cat));
 const puddles=[];
 function place(type,radius,nearX,nearY,waterDepth){
  const cells=root.MindRoomShape.cells(room).filter(({x,y})=>{
   const cx=x+.5,cy=y+.5;
   return root.MindRoomShape.contains(room,{left:cx-radius,right:cx+radius,top:cy-radius,bottom:cy+radius})&&
    !solids.some(b=>cx>b.left-.28&&cx<b.right+.28&&cy>b.top-.28&&cy<b.bottom+.28)&&
    !puddles.some(p=>Math.hypot(p.x-cx,p.y-cy)<p.r+radius+.12);
  });
  const dist=p=>(p.x+.5-nearX)**2+(p.y+.5-nearY)**2;
  cells.sort((a,b)=>dist(a)-dist(b));if(!cells.length)return;
  const x=cells[0].x+.5,y=cells[0].y+.5;
  add(type,x,y,(index%4)*90,{design:{depth:waterDepth}});
  puddles.push({x,y,r:radius});
 }
 const pump=source?.type==='well-pump',sign=source&&source.y>room.height/2?-1:1;
 const x=source?.x??room.width*(index%2?.32:.68),y=source?source.y+sign*(pump?2.45:1.2):room.height*.57;
 place(depth>=.20?'water-flood':'water-pool',depth>=.20?1.25:.8,x,y,depth);
 if(!puddles.length)return;
 const p=puddles[0];
 if(pump&&Math.abs(p.x-source.x)<.65&&Math.abs(p.y-source.y)>1.65&&Math.abs(p.y-source.y)<3){
  const cx=source.x,cy=source.y+sign*1.35;
  if(root.MindRoomShape.contains(room,{left:cx-.28,right:cx+.28,top:cy-1,bottom:cy+1}))
   add('water-channel',cx,cy,sign>0?90:270,{design:{depth:Math.min(.08,depth/2)}});
 }
 if(index%3)place('water-pool',.8,p.x+(index%2?1.9:-1.9),p.y+1.1,depth*.44);
 add('fx-drip',p.x+.16,p.y-.18,0,{design:{radius:.6,intensity:.45}});
 add('sound-drip',p.x+.16,p.y-.18,0,{design:{radius:4,intensity:.23,interval:7}});
}
root.MindRoomWater={draw,contains,isWater,cellIndex,neighborsAt,dressWater};
})(window);
