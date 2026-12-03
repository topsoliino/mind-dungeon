// Isolated wheel interiors in native illustration pixel coordinates.
// Most painted rims and hubs stay in the base sprite. The hand-cranked seed cleaner has a separate complete wheel and crank.
// A stationary silhouette clips independent spokes; no raster image is ever rotated.
export const WHEEL_SPECS=Object.freeze({
 dreschwerk:{cx:104,cy:104,rx:23,ry:35,tilt:-9,spokes:6,visible:'M97 70 C109 67 121 80 125 99 C130 118 123 134 113 137 L112 120 L101 116 L101 112 C95 110 94 102 97 98 L87 111 C82 95 85 78 97 70 Z M104 96 a7 8 0 1 0 0 16 a7 8 0 1 0 0 -16 Z'},
 saatgutsortierer:{cx:207,cy:82,rx:23,ry:32,tilt:16,spokes:6,visible:'M215 50 C228 51 231 63 230 75 L217 78 Q212 72 206 74 Q198 75 199 84 L190 101 Q183 89 187 74 Q193 57 215 50 Z M211 93 L217 95 L216 106 Q206 116 199 107 L203 94 Z'},
 kornmuehle:{cx:180,cy:73,rx:19,ry:28,tilt:15,spokes:6,visible:'M181 46 Q194 45 199 58 L197 71 L188 66 L176 65 L165 61 Q169 51 181 46 Z M199 78 Q201 87 195 94 L191 92 L192 83 Z'}
});
let serial=0;
// Tight cutout of the original painted crank; the new wheel face covers the interior cutout.
export const SEED_CRANK_CUT='M204 75 Q215 71 221 82 L225 96 Q230 95 241 97 L250 99 Q257 101 257 109 Q255 117 248 117 L226 113 Q217 114 214 106 L209 94 Q201 90 204 75 Z';
export function createFarmBaseImage(el,parent,type,attrs,art){
 if(type!=='saatgutsortierer'){parent.append(el('image',attrs));return;}
 const {x,y,width,height,href}=attrs,id='seed-crank-cut-'+(++serial);
 const view=el('svg',{x,y,width,height,viewBox:'0 0 '+art.width+' '+art.height,overflow:'hidden','data-layer':'seed-cleaner-static'});
 const defs=el('defs'),mask=el('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:0,y:0,width:art.width,height:art.height,'mask-type':'luminance'});
 mask.append(el('rect',{x:0,y:0,width:art.width,height:art.height,fill:'white'}),el('path',{d:SEED_CRANK_CUT,fill:'black'}));defs.append(mask);view.append(defs,el('image',{href,x:0,y:0,width:art.width,height:art.height,preserveAspectRatio:'none',mask:'url(#'+id+')'}));parent.append(view);
}
const seedGeometry={cx:207,cy:82,rx:25,ry:35,tilt:16,armX:.61,armY:.47,offsetX:5,offsetY:2};
export function seedCrankPosition(angle){
 const {cx,cy,rx,ry,tilt,armX,armY,offsetX,offsetY}=seedGeometry;
 const a=angle*Math.PI/180,r=tilt*Math.PI/180,u=rx*(armX*Math.cos(a)-armY*Math.sin(a)),v=ry*(armX*Math.sin(a)+armY*Math.cos(a));
 return {x:cx+offsetX+u*Math.cos(r)-v*Math.sin(r),y:cy+offsetY+u*Math.sin(r)+v*Math.cos(r)};
}
function createSeedWheel(el,parent,{x,y,w,h,art}){
 const {cx,cy,rx,ry,tilt,offsetX,offsetY}=seedGeometry,id='seed-wheel-'+(++serial);
 const layer=el('g',{transform:'translate('+x+' '+y+') scale('+(w/art.width)+' '+(h/art.height)+')','data-layer':'wheel-static-mask','pointer-events':'none'});
 const defs=el('defs');
 const gradient=(name,stops)=>{const a=el('linearGradient',{id:id+'-'+name,x1:'0%',y1:'0%',x2:'90%',y2:'100%'});for(const [offset,color] of stops)a.append(el('stop',{offset,'stop-color':color}));defs.append(a);return 'url(#'+id+'-'+name+')'};
 const brass=gradient('brass',[['0%','#f4cd79'],['23%','#d19a40'],['56%','#a86b24'],['83%','#e0ac55'],['100%','#79471e']]);
 const wood=gradient('wood',[['0%','#d0a06a'],['38%','#a87842'],['70%','#80502c'],['100%','#62401f']]);
 const gripFill=gradient('grip',[['0%','#e8bd7c'],['25%','#bc8140'],['65%','#8c5426'],['100%','#553019']]);
 const hubFill=gradient('hub',[['0%','#f2ca75'],['40%','#d39a43'],['100%','#8d561f']]);
 layer.append(defs);
 const masked=el('g',{opacity:1});
 // Fixed perspective: all rotation happens in the unprojected unit wheel plane.
 const plane=el('g',{transform:'translate('+cx+' '+cy+') rotate('+tilt+') scale('+rx+' '+ry+')'});
 plane.append(el('circle',{r:1.04,fill:'#51351f',stroke:'#34251a','stroke-width':.025}));
 const rotor=el('g',{'data-layer':'wheel-rotor',transform:'rotate(0)'});
 for(let i=0;i<6;i++){
  const spoke=el('g',{transform:'rotate('+(i*60+15)+')'});
  spoke.append(el('path',{d:'M-.105 -.10 L-.12 -.96 L.115 -.96 L.105 -.10 Z',fill:wood,stroke:'#54351e','stroke-width':.035,'stroke-linejoin':'round'}),el('path',{d:'M-.076 -.19 L-.085 -.91',stroke:'#e2b37a','stroke-width':.035,'stroke-linecap':'round',fill:'none'}));
  rotor.append(spoke);
 }
 // Brass ring and rivets rotate with the spokes, not with the wooden frame.
 rotor.append(el('path',{d:'M1.13 0 A1.13 1.13 0 1 1 -1.13 0 A1.13 1.13 0 1 1 1.13 0 Z M.91 0 A.91 .91 0 1 0 -.91 0 A.91 .91 0 1 0 .91 0 Z','fill-rule':'evenodd',fill:brass,stroke:'#785020','stroke-width':.025}));
 rotor.append(el('circle',{r:1.105,fill:'none',stroke:'#f9dc91','stroke-width':.025}),el('circle',{r:.93,fill:'none',stroke:'#edbd65','stroke-width':.025}));
 for(let i=0;i<12;i++){const a=i*Math.PI/6;rotor.append(el('circle',{cx:Math.cos(a)*1.025,cy:Math.sin(a)*1.025,r:.035,fill:'#efd294',stroke:'#79501e','stroke-width':.018}))}
 plane.append(rotor);masked.append(plane);
 // The projecting shaft keeps its own direction. Only the arm endpoint orbits.
 const px=cx+offsetX,py=cy+offsetY;
 const arm=el('path',{'data-layer':'seed-crank-arm',fill:brass,stroke:'#67401b','stroke-width':1.1,'stroke-linejoin':'round'});
 const armHighlight=el('path',{stroke:'#f6d58b','stroke-width':1.0,fill:'none','stroke-linecap':'round'});
 const handle=el('g',{'data-layer':'seed-crank-handle','aria-hidden':'true'});
 handle.append(el('ellipse',{cx:0,cy:0,rx:4.7,ry:5.7,fill:'#70441e',stroke:'#56351b','stroke-width':.8}),
  el('path',{d:'M0 -4.7 Q2 -6 5 -4.5 L23 -2.6 Q29 -2 29 3 Q28 8 23 7.5 L5 4.8 Q1 5 0 3 Z',fill:gripFill,stroke:'#5b351a','stroke-width':1.1,'stroke-linejoin':'round'}),
  el('path',{d:'M4 -4.1 L4.7 4.7 M7 -3.8 L7.7 5.2',stroke:'#e0b777','stroke-width':1.4,fill:'none'}),
  el('path',{d:'M9 -2.4 L22 -.7 M9 2.5 L22 4.1',stroke:'#deb178','stroke-width':.7,fill:'none','stroke-linecap':'round',opacity:.8}),
  el('ellipse',{cx:25.5,cy:2.6,rx:3.7,ry:4.8,fill:hubFill,stroke:'#70451e','stroke-width':.8}),
  el('ellipse',{cx:26,cy:2.6,rx:1.4,ry:1.8,fill:'#bc9b65',stroke:'#67401e','stroke-width':.55}));
 masked.append(arm,armHighlight,el('ellipse',{cx:px-2,cy:py-1,rx:8,ry:9.5,fill:brass,stroke:'#71471e','stroke-width':1}),el('ellipse',{cx:px,cy:py,rx:5.8,ry:6.7,fill:hubFill,stroke:'#70451e','stroke-width':.9}),el('ellipse',{cx:px+.4,cy:py-.5,rx:2.7,ry:3.4,fill:'#dfad58',stroke:'#8c5824','stroke-width':.7}),handle);
 layer.append(masked);parent.append(layer);
 const wheel={masked,rotor,spec:WHEEL_SPECS.saatgutsortierer,crank:{arm,armHighlight,handle,px,py}};
 updateSeedCrank(wheel,0);return wheel;
}
function updateSeedCrank(wheel,angle){
 const {arm,armHighlight,handle,px,py}=wheel.crank,{x,y}=seedCrankPosition(angle),len=Math.hypot(x-px,y-py),nx=-(y-py)/len,ny=(x-px)/len;
 arm.setAttribute('d','M'+(px+nx*4.2)+' '+(py+ny*4.2)+' L'+(x+nx*3.0)+' '+(y+ny*3.0)+' Q'+(x+(x-px)/len*3)+' '+(y+(y-py)/len*3)+' '+(x-nx*3.0)+' '+(y-ny*3.0)+' L'+(px-nx*4.2)+' '+(py-ny*4.2)+' Z');
 armHighlight.setAttribute('d','M'+(px+nx*2.7)+' '+(py+ny*2.7)+' L'+(x+nx*1.6)+' '+(y+ny*1.6));
 handle.setAttribute('transform','translate('+x+' '+y+')');
}

export function createWheel(el,parent,type,{x,y,w,h,art}){
 if(type==='saatgutsortierer')return createSeedWheel(el,parent,{x,y,w,h,art});
 const s=WHEEL_SPECS[type];if(!s)return null;
 const {cx,cy,rx,ry,tilt,spokes,visible}=s,id='memento-wheel-mask-'+(++serial);
 const layer=el('g',{transform:'translate('+x+' '+y+') scale('+(w/art.width)+' '+(h/art.height)+')','data-layer':'wheel-static-mask','pointer-events':'none'});
 const defs=el('defs'),clip=el('clipPath',{id,clipPathUnits:'userSpaceOnUse'});
 clip.append(el('path',{d:visible,'clip-rule':'evenodd','fill-rule':'evenodd'}));defs.append(clip);layer.append(defs);
 const masked=el('g',{'clip-path':'url(#'+id+')',opacity:0});
 // All following geometry lives in the wheel plane. Projection is fixed, only the unit rotor turns.
 const plane=el('g',{transform:'translate('+cx+' '+cy+') rotate('+tilt+') scale('+rx+' '+ry+')'});
 plane.append(el('circle',{r:1.13,fill:'#51351f'}),el('circle',{r:.98,fill:'#684729',stroke:'#34251a','stroke-width':.065}));
 const rotor=el('g',{'data-layer':'wheel-rotor',transform:'rotate(0)'});
 for(let i=0;i<spokes;i++){
  const spoke=el('g',{transform:'rotate('+(i*360/spokes)+')'});
  spoke.append(el('path',{d:'M-.105 -.10 L-.12 -.98 L.105 -.98 L.105 -.10 Z',fill:'#a77943',stroke:'#54351e','stroke-width':.035,'stroke-linejoin':'round'}),
   el('path',{d:'M-.075 -.17 L-.09 -.94',fill:'none',stroke:'#dfb479','stroke-width':.037,'stroke-linecap':'round'}),
   el('path',{d:'M.06 -.22 L.07 -.90',fill:'none',stroke:'#79502b','stroke-width':.025}));
  rotor.append(spoke);
 }
 plane.append(rotor,el('circle',{r:.99,fill:'none',stroke:'#bd8c4f','stroke-width':.055}));masked.append(plane);layer.append(masked);parent.append(layer);
 return {masked,rotor,spec:s};
}
export function updateWheel(wheel,phase,reduced=false){
 if(!wheel)return;
 const active=phase!==null&&!reduced,t=active?Math.max(0,Math.min(1,phase)):0;
 // Whole revolutions and smooth acceleration/deceleration; no translation, skew or scale on rotor.
 const eased=t*t*(3-2*t);
 const angle=720*eased;
 wheel.masked.setAttribute('opacity',wheel.crank?1:active?Math.min(1,t*18,(1-t)*18):0);
 wheel.rotor.setAttribute('transform','rotate('+angle+')');
 if(wheel.crank)updateSeedCrank(wheel,angle);
}
