// Atelier wrapper for the shared approved storage sprite.
import {STORAGE_ART,storageFrame,drawStorageVisual} from './storage-motion.mjs?v=114';
export {STORAGE_ART,STORAGE_PREVIEW_RESOURCES,STORAGE_COLOR_MATRIX,storageFrame,storageLidMatrix} from './storage-motion.mjs?v=114';
function line(el,g,a,b,classes,attrs={}){for(const cls of classes)g.append(el('path',{d:'M'+a.x+' '+a.y+' L'+b.x+' '+b.y,class:cls,...attrs}))}
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const p=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,p(Math.max(0,t-.24)),p(t),['water-flow','water-reflection'])}
export function drawStorageArt({el,g,time=0,ports=[],resource='Holz',showPorts=true,showStrands=true,showParticles=true,reduced=false}){
 const frame=storageFrame(time,reduced),{t}=frame,state=t>=1560?'Idle':frame.state,w=104;
 const sockets=ports.map(p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8,y:dy*8},outside:{x:dx*132,y:dy*112}}});
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line'],{'data-storage-port':p.kind});if(!reduced){if(p.kind==='in'&&t<400)pulse(el,g,outside,inside,t/400);if(p.kind==='out'&&t>=1560)pulse(el,g,inside,outside,(t-1560)/540)}}

 drawStorageVisual({el,g,time:t,width:w,bottom:35,receipts:[{resource,start:sockets.find(s=>s.p.kind==='in')?.p}],showParticles,reduced});
 if(showPorts)for(const {p,outside} of sockets){const len=Math.hypot(outside.x,outside.y),u={x:outside.x/len,y:outside.y/len};g.append(el('circle',{cx:p.x,cy:p.y,r:4.5,class:'port connected','data-port-kind':p.kind}));g.append(el('text',{x:outside.x-u.x*9,y:outside.y-u.y*9-8,'text-anchor':'middle',class:'node-caption','font-size':9},p.kind==='in'?'IN':'OUT'))}
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},STORAGE_ART.name));
 return state;
}
