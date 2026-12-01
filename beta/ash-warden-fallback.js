// Visible, variant-specific software 3D fallback while the Blender GLBs
// are unavailable. Orthographic shaded geometry, cached poses, no GPU context.
(function(root){
'use strict';
const cache=new Map(),TAU=Math.PI*2,ELEV=Math.atan(1/Math.sqrt(2)),S=72;
const lens={short:1.10,medium:1.52,long:1.94,morningstar:1.43};
const plus=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>plus(mul(a,1-t),mul(b,t));
const steel=[54,59,65],rim=[100,106,108],dark=[25,27,30],leather=[57,43,35],hot=[255,132,28],ember=[219,57,9];
function frame(variant,dir,clip,phase){
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),faces=[];
 const yaw=dir*TAU/16,ca=Math.cos(yaw),sa=Math.sin(yaw);
 const rot=([x,y,z])=>[x*ca-y*sa,x*sa+y*ca,z];
 const eye=[0,-Math.cos(ELEV),Math.sin(ELEV)],light=norm([-1,-1,2.4]);
 const project=p=>[128+p[0]*S,211+(p[1]*Math.sin(ELEV)-p[2]*Math.cos(ELEV))*S];
 function face(vertices,color,glow=false){
  const v=vertices.map(rot),n=norm(cross(sub(v[1],v[0]),sub(v[2],v[0])));
  if(dot(n,eye)<-.02)return;
  const shade=glow?1:.54+.6*Math.max(0,dot(n,light))+.11*Math.max(0,dot(n,eye));
  const rgb=color.map(x=>Math.max(0,Math.min(255,Math.round(x*shade))));
  faces.push({v:v.map(project),d:v.reduce((s,p)=>s+dot(p,eye),0)/v.length,rgb,glow});
 }
 function tube(a,b,levels,color,steps=8,glow=false){
  const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[2])>.94?[0,1,0]:[0,0,1])),v=cross(axis,u);
  const rings=levels.map(([t,r,q=r])=>Array.from({length:steps},(_,i)=>{
   const th=(i+.5)*TAU/steps;return plus(mix(a,b,t),plus(mul(u,r*Math.cos(th)),mul(v,q*Math.sin(th))));
  }));
  face(rings[0].slice().reverse(),color,glow);
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<steps;i++){
   const k=(i+1)%steps;face([rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],color,glow);
  }
  face(rings.at(-1),color,glow);
 }
 const t=phase,walk=clip==='run',climb=clip.startsWith('climb'),moving=walk||climb;
 const q=moving?Math.sin(t*TAU):0,bob=moving?.032*Math.cos(t*TAU*2):.009*Math.sin(t*TAU);
 const motion=root.DungeonEnemies.ashMotion(variant,clip,t),dead=clip==='death'?t:0;
 const Z=(x,y,z)=>{
  const torso=Math.max(0,Math.min(1,(z-.85)/.58)),twist=motion.twist*torso+(walk?.10*q*torso:0);
  return [x*Math.cos(twist)-y*Math.sin(twist),x*Math.sin(twist)+y*Math.cos(twist)+motion.shift-motion.lean*torso*.32,z+bob-motion.crouch];
 };
 const H=(x,y,z)=>[x,y,z+bob];
 // Tapered layered plate armour, sculpted closed pointed helm and sabatons.
 tube(Z(0,0,.92),Z(0,0,1.52),[[0,.20,.14],[.28,.25,.18],[.70,.31,.20],[1,.18,.13]],steel,10);
 tube(Z(0,0,.82),Z(0,0,1.10),[[0,.27,.15],[.3,.24,.17],[1,.19,.14]],dark,10);
 for(let j=0;j<4;j++)tube(Z(0,0,.86+j*.06),Z(0,0,.9+j*.06),[[0,.25-j*.012,.16],[1,.24-j*.012,.158]],j%2?steel:rim,10);
 tube(Z(0,-.015,1.48),Z(0,-.015,2.07),[[0,.13,.12],[.2,.19,.15],[.53,.18,.155],[.72,.13,.12],[1,.008,.008]],steel,10);
 tube(Z(0,-.148,1.62),Z(0,-.15,1.68),[[0,.135,.022],[1,.14,.025]],dark,8);
 tube(Z(0,-.179,1.57),Z(0,-.17,1.82),[[0,.02],[.72,.035],[1,.008]],rim,5);
 for(const side of [-1,1]){
  const stride=(t+(side===1?.5:0))%1,swing=stride>.60,step=swing?(stride-.60)/.40:stride/.60;
  const foot=moving?(swing?.24-.48*(step*step*(3-2*step)):-.24+.48*step):side*.105;
  const lift=moving&&swing?.16*Math.sin(Math.PI*step):0;
  const hip=Z(side*.137,0,.93),knee=[side*.17,(foot+motion.shift)*.52-.065,.51-motion.crouch*.48+lift*.4],ankle=[side*.18,foot,.13+lift];
  tube(hip,knee,[[0,.12],[.38,.13],[1,.095]],steel);
  tube(knee,ankle,[[0,.11],[.32,.105],[1,.062]],steel);
  tube(plus(ankle,[0,.09,-.06]),plus(ankle,[0,-.29,-.06]),[[0,.087],[.43,.10],[.8,.062],[1,.006]],steel);
  tube(plus(knee,[0,-.02,0]),plus(knee,[0,-.15,.04]),[[0,.10],[.65,.075],[1,.015]],rim);
  const shoulder=Z(side*.30,0,1.43);
  tube(Z(side*.16,0,1.39),Z(side*.48,.018,1.51),[[0,.10],[.35,.17],[.66,.14],[1,.005]],steel,8);
  tube(Z(side*.28,0,1.44),Z(side*.49,0,1.64),[[0,.115],[.6,.085],[1,.003]],rim,7);
 }
 let right=[...motion.right],shaft=[...motion.shaft],left=motion.left&&[...motion.left];
 const heavy=variant==='morningstar';
 if(walk){right[2]+=bob;right[1]+=.025*q;shaft=norm([shaft[0],shaft[1]+.045*q,shaft[2]]);}
 if(climb){right=H(.19,-.27,1.45+.16*q);left=H(-.19,-.27,1.45-.16*q);shaft=norm([0,0,1]);}
 if(clip==='horn'||clip==='drink'){left=mix(Z(-.25,-.25,1.18),Z(-.05,-.21,1.62),Math.sin(Math.PI*t));shaft=norm([.10,0,.99]);}
 left??=plus(right,mul(shaft,.34));
 for(const [side,hand] of [[1,right],[-1,left]]){
  const shoulder=Z(side*.30,0,1.43),elbow=mix(shoulder,hand,.55);elbow[0]+=side*.12;elbow[1]+=.08;
  tube(shoulder,elbow,[[0,.11],[.55,.105],[1,.08]],steel);
  tube(elbow,hand,[[0,.10],[.45,.105],[1,.07]],steel);
  tube(elbow,plus(elbow,[side*.19,.055,.06]),[[0,.075],[.66,.05],[1,.003]],rim);
  tube(hand,plus(hand,[0,0,.085]),[[0,.07],[1,.065]],dark);
 }
 const len=lens[variant]??lens.medium,base=plus(right,mul(shaft,-len*.29)),head=plus(right,mul(shaft,len*.71));
 tube(base,head,[[0,.043],[.1,.035],[.82,.032],[1,.045]],steel);
 tube(plus(right,mul(shaft,.15)),head,[[0,.025],[1,.04]],ember,8,true);
 if(heavy){
  tube(plus(head,mul(shaft,-.13)),plus(head,mul(shaft,.14)),[[0,.055],[.25,.126],[.55,.155],[.8,.12],[1,.045]],ember,10,true);
  for(let i=0;i<8;i++){const a=i*TAU/8,sp=[Math.cos(a),Math.sin(a),0];tube(plus(head,mul(sp,.10)),plus(head,mul(sp,.25)),[[0,.06],[.55,.04],[1,.003]],rim,6);}
  tube(head,plus(head,mul(shaft,.26)),[[0,.06],[.55,.045],[1,.004]],hot,7,true);
 }else{
  const u=norm(cross(shaft,Math.abs(shaft[2])>.9?[0,1,0]:[0,0,1])),v=cross(shaft,u),h=plus(head,mul(shaft,.07));
  for(let i=0;i<12;i++){
   const f=a=>plus(h,plus(mul(u,.12*Math.cos(a)),mul(v,.12*Math.sin(a))));
   tube(f(i*TAU/12),f((i+1)*TAU/12),[[0,.019],[1,.019]],hot,6,true);
  }
  for(const a of [u,v])tube(plus(h,mul(a,-.10)),plus(h,mul(a,.10)),[[0,.015],[1,.015]],hot,6,true);
 }
 if(clip==='horn'||clip==='drink')tube(left,plus(left,[.04,-.16,.045]),[[0,.04],[1,.08]],clip==='horn'?leather:ember,8);
 faces.sort((a,b)=>a.d-b.d);
 if(dead){ctx.translate(128,211);ctx.rotate(dead*1.42);ctx.translate(-128,-211);ctx.globalAlpha=1-dead*.7;}
 for(const f of faces){
  ctx.beginPath();f.v.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  ctx.fillStyle='rgb('+f.rgb.join(',')+')';if(f.glow){ctx.shadowColor='#ff6b15';ctx.shadowBlur=6;}ctx.fill();ctx.shadowBlur=0;
  ctx.strokeStyle=f.glow?'#e98c35':'#171a1e';ctx.lineWidth=f.glow?.35:.5;ctx.stroke();
 }
 return c;
}
function draw(e,pose,iso,groundRise=0){
 const view=iso.viewAngle(e.ashAction?.angle??e.facing??e.angle??0),yaw=Math.atan2(Math.cos(view),Math.sin(view)/Math.sin(ELEV));
 // The software mesh faces local -Y; its camera projects -Y upwards.
 const dir=((Math.round((Math.PI-yaw)/TAU*16)%16)+16)%16,clip=pose.clip||'idle',steps=clip==='idle'?6:clip==='run'?12:16;
 const looping=clip==='idle'||clip==='run'||clip.startsWith('climb'),progress=Math.max(0,pose.t||0);
 const phase=Math.min(steps-1,Math.floor((looping?progress%1:Math.min(1,progress))*steps)),key='ash-fallback-'+e.ash+'-'+dir+'-'+clip+'-'+phase;
 let image=cache.get(key);if(!image){image=frame(e.ash,dir,clip,looping?phase/steps:phase/(steps-1));cache.set(key,image);if(cache.size>240)cache.delete(cache.keys().next().value);}
 const p=iso.toView(e.x,e.y,(e.alleyZ||0)+groundRise);
 return {image,key,x:p.x,y:p.y,width:210,height:210,originX:.5,originY:211/256,depth:p.y};
}
root.AshWardenFallback={draw,cachedTextureKeys:()=>[...cache.keys()]};
})(window);
