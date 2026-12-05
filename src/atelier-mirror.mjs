// Rotation-independent mirror illustrations. Atelier only until gameplay approval.
export const MIRROR_ART=Object.freeze({
 spiegel2:{name:'Doppelspiegel',file:'spiegel2-ornament.webp',width:240,height:178,duration:2100,description:'Zwei organisch geformte, eingelassene Spiegelflächen mit Goldornamenten und Kristallen. Die Kachel bleibt bei jeder Anschlussrotation unverändert.',centers:[[.37,.37],[.66,.57]],glints:[[.42,.24],[.24,.42],[.64,.46],[.75,.57]]},
 spiegel3:{name:'Tripelspiegel',file:'spiegel3-ornament.webp',width:240,height:175,duration:2100,description:'Drei asymmetrische, eingelassene Spiegelflächen mit Goldornamenten und Kristallen. Die Kachel bleibt bei jeder Anschlussrotation unverändert.',centers:[[.55,.25],[.30,.48],[.66,.57]],glints:[[.63,.21],[.46,.32],[.23,.37],[.70,.49],[.71,.63]]}
});
const clamp=t=>Math.max(0,Math.min(1,t));
export function mirrorFrame(ms){const t=Math.max(0,Math.min(2100,ms));return {t,state:t===0||t===2100?'Idle':t<480?'Input · Wasserzufluss':t<1560?'Aktivierung · Spiegellicht':'Output · Verzweigter Wasserimpuls'}}
function line(el,g,a,b,classes,attrs={}){for(const cls of classes)g.append(el('path',{d:'M'+a.x+' '+a.y+' L'+b.x+' '+b.y,class:cls,...attrs}))}
function pulse(el,g,a,b,t){if(t<=0||t>=1)return;const p=k=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});line(el,g,p(Math.max(0,t-.24)),p(t),['water-flow','water-reflection'])}
export function drawMirrorArt({el,g,type,time=0,ports=[],showPorts=true,showStrands=true,showParticles=true,reduced=false}){
 const art=MIRROR_ART[type],{t,state}=mirrorFrame(time),w=104,h=w*art.height/art.width,x=-w/2,y=35-h;
 const point=(u,v)=>({x:x+w*u,y:y+h*v}),socket=p=>{const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;return {p,inside:{x:dx*8,y:dy*8},outside:{x:dx*132,y:dy*112}}};
 const sockets=ports.map(socket);
 if(showStrands)for(const {p,inside,outside} of sockets){line(el,g,inside,outside,['water-bank','water-bed','strand-line'],{'data-mirror-port':p.kind,'data-port-index':p.index});if(!reduced){if(p.kind==='in'&&t<480)pulse(el,g,outside,inside,t/480);if(p.kind==='out'&&t>=1560)pulse(el,g,inside,outside,(t-1560)/540)}}
 g.append(el('ellipse',{cx:0,cy:31,rx:46,ry:7,fill:'#58462c',opacity:.14,'pointer-events':'none'}));
 g.append(el('image',{href:new URL('../assets/memento/agrar/sources/'+art.file,import.meta.url).href,x,y,width:w,height:h,preserveAspectRatio:'xMidYMid meet','pointer-events':'none','data-layer':'mirror-art'}));
 if(showParticles&&t>=480&&t<1560){
  const phase=clamp((t-480)/1080);
  // Local pearl-colored light washes, then brief star flashes. Never rotate or distort the illustration.
  art.centers.forEach(([u,v],i)=>{const a=Math.max(0,1-Math.abs(phase-(.23+i*.18))/.23);if(a<=0)return;const p=point(u,v);g.append(el('ellipse',{cx:p.x,cy:p.y,rx:11+4*a,ry:6+2*a,fill:'#fff2d6',opacity:a*(reduced?.12:.24),transform:'rotate(-28 '+p.x+' '+p.y+')','pointer-events':'none','data-particle':'mirror-shimmer'}))});
  art.glints.forEach(([u,v],i)=>{const a=reduced?.42*Math.sin(Math.PI*phase):Math.pow(Math.max(0,1-Math.abs(phase-(.17+i*.15))/.105),1.2);if(a<.015)return;const p=point(u,v),s=(i%2?3.7:5.1)*(.65+.35*a);const star=el('g',{transform:'translate('+p.x+' '+p.y+')',opacity:a,'pointer-events':'none','data-particle':'mirror-glint'});star.append(el('circle',{r:s*.8,fill:'#fff4cd',opacity:.24}),el('path',{d:'M0 '+(-s*1.25)+' Q.6 -.8 '+s+' 0 Q.6 .8 0 '+(s*1.25)+' Q-.6 .8 '+(-s)+' 0 Q-.6 -.8 0 '+(-s*1.25)+'Z',fill:'#fffdf0'}),el('circle',{r:.65,fill:'#fff'}));g.append(star)});
 }
 if(showPorts)for(const {p,outside} of sockets){const len=Math.hypot(outside.x,outside.y),u={x:outside.x/len,y:outside.y/len};g.append(el('circle',{cx:p.x,cy:p.y,r:4.5,class:'port connected','data-port-kind':p.kind,'data-port-index':p.index}));g.append(el('text',{x:outside.x-u.x*9,y:outside.y-u.y*9-8,'text-anchor':'middle',class:'node-caption','font-size':9},p.kind==='in'?'IN':'OUT '+(p.index+1)))}
 g.append(el('text',{x:0,y:53,'text-anchor':'middle',class:'node-caption'},art.name));
 return state;
}
