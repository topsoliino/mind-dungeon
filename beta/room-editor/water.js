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
function draw(ctx,project,o,w,h,t,depth){
 const frame=((Math.floor(t*12)%24)+24)%24;
 const origin=project(o.x,o.y,.024),a=project(o.x+1,o.y,.024),b=project(o.x,o.y+1,.024);
 ctx.save();ctx.transform(a.x-origin.x,a.y-origin.y,b.x-origin.x,b.y-origin.y,origin.x,origin.y);
 ctx.rotate(o.rot*Math.PI/180);
 if(o.type==='water-pool'){ctx.beginPath();ctx.ellipse(0,0,w/2,h/2,0,0,turn);ctx.clip();}
 ctx.fillStyle='rgba(12,40,44,'+(.15+depth*.75)+')';ctx.fillRect(-w/2,-h/2,w,h);
 ctx.scale(1/size,1/size);ctx.fillStyle=ctx.createPattern(texture(frame),'repeat');ctx.fillRect(-w*size/2,-h*size/2,w*size,h*size);ctx.restore();
}
function contains(o,s,x,y){
 const dx=x-o.x,dy=y-o.y,turned=o.rot%180!==0,w=o.type==='water-cell'?1:s.footprint.w,h=o.type==='water-cell'?1:s.footprint.h;
 const u=(turned?dy:dx)*2/w,v=(turned?dx:dy)*2/h;
 return o.type==='water-pool'?u*u+v*v<=1:Math.abs(u)<=1&&Math.abs(v)<=1;
}
const isWater=o=>['water-cell','water-channel','water-pool','water-flood'].includes(o.type);
root.MindRoomWater={draw,contains,isWater};
})(window);
