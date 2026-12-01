// Cached isometric portal: stone and oxidized bronze arch with animated
// emerald vortex, inset runes, inner light and drifting sparks. No per-frame
// texture uploads: 24 loop frames, shared between both game renderers.
(function(root){
'use strict';
const N=24,TAU=Math.PI*2;
let frames=null,wards=null;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function poly(c,points,fill,stroke,width=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function line(c,points,color,w=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=w;c.stroke();}
function rune(c,x,y,size,index){
 c.save();c.translate(x,y);c.scale(size,size);
 c.strokeStyle='#c2ffdb';c.shadowColor='#36ff91';c.shadowBlur=4;c.lineWidth=.11;c.lineCap='round';
 const shapes=[[[0,-.8],[.44,-.15],[0,.65],[-.44,-.15],[0,-.8]],[[0,-.85],[0,.8]],[[-.55,-.4],[0,.05],[.55,-.4]],[[-.55,.45],[0,.05],[.55,.45]]];
 for(let i=0;i<shapes.length;i++)if(i<2||(index+i)%3!==0){c.beginPath();shapes[i].forEach(([u,v],j)=>j?c.lineTo(u,v):c.moveTo(u,v));c.stroke();}
 c.restore();
}
function portalFrame(n){
 const out=canvas(256,256),c=out.getContext('2d'),t=n/N*TAU;
 c.save();c.translate(128,217);
 // Cast light follows the isometric floor ellipse.
 c.save();c.scale(1,.38);const g=c.createRadialGradient(0,0,9,0,0,101);g.addColorStop(0,'#1db85e88');g.addColorStop(.45,'#0eb7594a');g.addColorStop(1,'#0ba65200');c.fillStyle=g;c.fillRect(-105,-105,210,210);c.restore();
 poly(c,[[-70,-7],[-34,-26],[66,-10],[84,5],[45,24],[-55,15]],'#181e20','#525d55',2);
 poly(c,[[-63,-9],[-30,-23],[60,-9],[73,1],[39,17],[-52,10]],'#48504a','#737e70');
 for(let i=-2;i<=2;i++){line(c,[[i*23-12,-12],[i*23+10,9]],'#212b28',1.8);}
 c.restore();
 // Oblique portal face. Its silhouette remains tall and narrow, so it
 // does not resemble a flat floor decal.
 c.save();c.translate(126,204);c.transform(.92,.15,-.10,1,0,0);
 const arch=(rx,ry,bottom=0)=>{c.beginPath();c.moveTo(-rx,bottom);c.lineTo(-rx,-83);c.ellipse(0,-83,rx,ry,0,Math.PI,0);c.lineTo(rx,bottom);c.closePath();};
 c.save();c.translate(10,-5);arch(57,65);c.fillStyle='#171d1c';c.fill();c.restore();
 arch(55,64);const stone=c.createLinearGradient(-55,0,55,-80);stone.addColorStop(0,'#272e2c');stone.addColorStop(.32,'#626b62');stone.addColorStop(.64,'#3b4540');stone.addColorStop(1,'#202824');c.fillStyle=stone;c.fill();c.strokeStyle='#141b18';c.lineWidth=3;c.stroke();
 // Recessed inner rim and luminous opening.
 arch(39,47);c.save();c.clip();const core=c.createRadialGradient(0,-75,4,0,-75,97);core.addColorStop(0,'#c7ffe6');core.addColorStop(.19,'#37d990');core.addColorStop(.48,'#087a4d');core.addColorStop(1,'#042b26');c.fillStyle=core;c.fillRect(-45,-140,90,145);
 for(let k=0;k<8;k++){
  c.beginPath();for(let j=0;j<=64;j++){const a=j/64*TAU*1.6+t*(k%2?1:-1)+k*.77,r=4+j*.65,x=Math.cos(a)*r*.9,y=-76+Math.sin(a)*r*1.56;
   if(j===0)c.moveTo(x,y);else c.lineTo(x,y);}
  c.strokeStyle=k%3===0?'#9cffe285':'#2cf6a04c';c.lineWidth=k%3===0?2.4:1.6;c.stroke();
 }
 for(let k=0;k<34;k++){
  const a=k*2.399+t*.8,r=7+(k*17%34),x=Math.cos(a)*r,y=-77+Math.sin(a)*r*1.5;
  c.fillStyle=k%3?'#a7ffd1b0':'#eafff3';c.beginPath();c.arc(x,y,.6+k%3*.45,0,TAU);c.fill();
 }
 c.restore();arch(39,47);c.strokeStyle='#5be5a0';c.shadowColor='#20ff86';c.shadowBlur=7;c.lineWidth=2;c.stroke();c.shadowBlur=0;
 // Individual voussoirs, chiselled joins and metal ornaments.
 for(let i=0;i<11;i++){const a=Math.PI+i*Math.PI/10,x=Math.cos(a),y=Math.sin(a);
  line(c,[[x*41,-83+y*49],[x*55,-83+y*64]],'#1c2520',2);
  if(i%2===0)rune(c,x*47,-83+y*56,5.3,i);
 }
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){const y=-15-i*19;
   poly(c,[[side*41,y-8],[side*52,y-8],[side*52,y+7],[side*41,y+7]],i%2?'#47534c':'#566057','#222c26');rune(c,side*46.5,y,4.7,i);
  }
  poly(c,[[side*36,-4],[side*57,-4],[side*61,5],[side*34,5]],'#565b4a','#202b22');
  poly(c,[[side*42,-84],[side*54,-89],[side*59,-81],[side*46,-75]],'#837f59','#363d2c');
 }
 poly(c,[[-10,-139],[0,-153],[10,-139],[0,-126]],'#7c926c','#c7c394',1.5);rune(c,0,-139,7,2);
 c.restore();
 // Floating motes outside the opening.
 for(let i=0;i<17;i++){const a=i*2.399+t,phase=(i*.137+n/N)%1,x=126+Math.sin(a)*(44+i%4*5),y=202-phase*153;
  c.globalAlpha=Math.sin(Math.PI*phase)*.7;c.fillStyle='#92ffbd';c.beginPath();c.arc(x,y,1+i%3*.4,0,TAU);c.fill();}
 c.globalAlpha=1;
 return out;
}
function wardFrame(n){
 const out=canvas(192,96),c=out.getContext('2d'),t=n/N*TAU;
 c.translate(96,48);c.transform(1,.0,0,.49,0,0);
 for(const r of [62,70]){c.beginPath();c.ellipse(0,0,r,r*.44,0,0,TAU);c.strokeStyle=r===62?'#6dedb6a0':'#249f7890';c.lineWidth=1.6;c.stroke();}
 for(let i=0;i<9;i++){const x=(i-4)*15,y=4*Math.sin(i);c.globalAlpha=.72+.23*Math.sin(t+i*.5);rune(c,x,y,9,i);}
 return out;
}
function images(){if(!frames){frames=Array.from({length:N},(_,i)=>portalFrame(i));wards=Array.from({length:N},(_,i)=>wardFrame(i));}return {frames,wards};}
function sprites(spec,iso,time){
 const {frames,wards}=images(),i=Math.floor(time*15)%N;
 const p=iso.toView(spec.portal.x,spec.portal.y,0),q=iso.toView(spec.threshold.x,spec.threshold.y,0);
 return [
  {image:wards[i],key:'sanctuary-ward-'+i,x:q.x,y:q.y,width:134,height:67,depth:q.y-1,originX:.5,originY:.5,angle:-Math.PI/6},
  {image:frames[i],key:'sanctuary-portal-'+i,x:p.x,y:p.y,width:210,height:210,depth:p.y,originX:.5,originY:217/256}
 ];
}
root.DungeonSanctuaryArt={sprites};
})(window);
