(function(root){
 'use strict';
 const cache=new Map();
 function projectile(shot,lift,ctx){
  if(![shot.x,shot.y,shot.angle].every(Number.isFinite))return null;
  if(shot.storey!=null&&ctx.storey!=null&&shot.storey!==ctx.storey)return null;
  const floor=shot.alleyFloor??ctx.origin,relative=floor-ctx.origin;
  const onStair=shot.lower!=null&&ctx.onTread?.(shot.lower,shot.x,shot.y);
  if(relative!==Number(ctx.upper)&&!(ctx.crossing&&onStair))return null;
  const z=Number.isFinite(lift)?lift:0;
  const p=ctx.toView(shot.x,shot.y,z),feet=ctx.toView(shot.x,shot.y,0);
  let angle=ctx.viewAngle(shot.angle);
  if(shot.gravity&&Number.isFinite(shot.speed)&&Number.isFinite(shot.vz)){
   const tip=ctx.toView(shot.x+Math.cos(shot.angle)*shot.speed*.035,shot.y+Math.sin(shot.angle)*shot.speed*.035,z+shot.vz*.035);
   if(Math.hypot(tip.x-p.x,tip.y-p.y)>.001)angle=Math.atan2(tip.y-p.y,tip.x-p.x);
  }
  return {x:p.x,y:p.y,angle,depth:feet.y+.55+(relative>0||onStair?7000:0)};
 }
 function canvas(key,w,h,draw){
  if(cache.has(key))return cache.get(key);
  const out=document.createElement('canvas');out.width=w;out.height=h;draw(out.getContext('2d'));cache.set(key,out);return out;
 }
 function glow(color){
  return canvas('glow/'+color,64,64,c=>{
   const g=c.createRadialGradient(32,32,1,32,32,31);
   g.addColorStop(0,color+'66');g.addColorStop(.35,color+'40');g.addColorStop(1,color+'00');
   c.fillStyle=g;c.fillRect(0,0,64,64);
  });
 }
 const api={projectile,glow};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AlleyDynamicVisual=api;
})(typeof window==='undefined'?globalThis:window);
