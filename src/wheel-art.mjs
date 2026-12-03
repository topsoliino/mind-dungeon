// Isolated wheel interiors in native illustration pixel coordinates.
// The painted outer rim, hub, crank, mounting beam and gear teeth stay in the base sprite.
// A stationary silhouette clips independent spokes; no raster image is ever rotated.
export const WHEEL_SPECS=Object.freeze({
 dreschwerk:{cx:104,cy:104,rx:23,ry:35,tilt:-9,spokes:6,visible:'M97 70 C109 67 121 80 125 99 C130 118 123 134 113 137 L112 120 L101 116 L101 112 C95 110 94 102 97 98 L87 111 C82 95 85 78 97 70 Z M104 96 a7 8 0 1 0 0 16 a7 8 0 1 0 0 -16 Z'},
 saatgutsortierer:{cx:207,cy:82,rx:23,ry:32,tilt:16,spokes:6,visible:'M215 50 C228 51 231 63 230 75 L217 78 Q212 72 206 74 Q198 75 199 84 L190 101 Q183 89 187 74 Q193 57 215 50 Z M211 93 L217 95 L216 106 Q206 116 199 107 L203 94 Z'},
 kornmuehle:{cx:180,cy:73,rx:19,ry:28,tilt:15,spokes:6,visible:'M181 46 Q194 45 199 58 L197 71 L188 66 L176 65 L165 61 Q169 51 181 46 Z M199 78 Q201 87 195 94 L191 92 L192 83 Z'}
});
let serial=0;
export function createWheel(el,parent,type,{x,y,w,h,art}){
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
 wheel.masked.setAttribute('opacity',active?Math.min(1,t*18,(1-t)*18):0);
 wheel.rotor.setAttribute('transform','rotate('+(720*eased)+')');
}
