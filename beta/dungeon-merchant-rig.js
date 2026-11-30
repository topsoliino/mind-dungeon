// Original 3D merchant, rendered at the Guardian's isometric camera angle.
// Immutable cached views: no extra WebGL context, texture readbacks or
// continuous 3D render cost while the merchant is standing still.
import {Scene,Group,Mesh,MeshStandardMaterial,BufferGeometry,Float32BufferAttribute,Vector3,OrthographicCamera,SphereGeometry,CylinderGeometry,TorusGeometry,BoxGeometry} from './vendor/guardian-three/three.js';
import {createCanvasRenderer} from './guardian-canvas.js';
export const TURN_MS=1650, TURN_STEPS=32;
export function turnFrame(elapsed){
 const t=Math.max(0,Math.min(1,elapsed/TURN_MS));
 const eased=t*t*(3-2*t);
 return Math.round(eased*TURN_STEPS)%TURN_STEPS;
}
export function createMerchantModel(){
 const root=new Group();root.name='Tall bat merchant';
 const material=(name,color)=>new MeshStandardMaterial({name,color,roughness:.88,metalness:0});
 const coat=material('Weathered charcoal wool',0x29232a),fold=material('Worn raised folds',0x393038),
 edge=material('Deep leather edging',0x18161b),lining=material('Ox-blood lining',0x502e30),
 leather=material('Old brown leather',0x40302a),sole=material('Boot soles',0x201c1a),
 brass=material('Tarnished brass',0x9d7750),skin=material('Ash grey bat fur',0x514b50),
 muzzle=material('Muzzle',0x64565b),ear=material('Membrane',0x754950),black=material('Nostrils and claws',0x161419),
 eye=material('Amber eyes',0xc69a53),shirt=material('Dark waistcoat',0x51434a);
 const mesh=(name,g,m,parent=root)=>{const o=new Mesh(g,m);o.name=name;parent.add(o);return o;};
 const oval=(name,x,y,z,rx,ry,rz,m,parent=root)=>{
  const o=mesh(name,new SphereGeometry(1,16,10),m,parent);
  o.position.set(x,y,z);o.scale.set(rx,ry,rz);return o;
 };
 const bar=(name,a,b,r1,r2,m,parent=root)=>{
  const A=new Vector3(...a),B=new Vector3(...b),dir=B.clone().sub(A);
  const o=mesh(name,new CylinderGeometry(r2,r1,dir.length(),12,1),m,parent);
  o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new Vector3(0,1,0),dir.normalize());return o;
 };
 const box=(name,x,y,z,w,h,d,m,parent=root)=>{
  const o=mesh(name,new BoxGeometry(w,h,d),m,parent);o.position.set(x,y,z);return o;
 };
 // Elliptical open-front tailoring. Closed profiles are capped, open panels
 // have two sides so their burgundy lining is visible from every direction.
 function panel(name,levels,from,to,m,parent=root,n=24,liningMat=null){
  const pos=[],indices=[];
  for(const [y,rx,rz,cx=0,cz=0] of levels)for(let i=0;i<=n;i++){
   const a=from+(to-from)*i/n;
   const crease=1+.025*Math.cos(a*7)+.017*Math.sin(a*11);
   pos.push(cx+rx*Math.sin(a)*crease,y,cz+rz*Math.cos(a)*crease);
  }
  for(let k=0;k<levels.length-1;k++)for(let j=0;j<n;j++){
   const a=k*(n+1)+j,b=a+1,c=a+n+1,d=c+1;
   indices.push(a,b,d,a,d,c);
  }
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setIndex(indices);geo.computeVertexNormals();mesh(name,geo,m,parent);
  const inner=geo.clone();inner.setIndex(indices.flatMap((_,i)=>i%3===0?[indices[i],indices[i+2],indices[i+1]]:[]));
  inner.computeVertexNormals();mesh(name+' inner',inner,liningMat||m,parent);
 }
 function wedge(name,points,m,parent=root){
  const geo=new BufferGeometry(),pos=points.flat();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  const indices=[];for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1,0,i+1,i);
  geo.setIndex(indices);geo.computeVertexNormals();return mesh(name,geo,m,parent);
 }
 // Very slender legs, pointed high boots, and ankle-length coat tails.
 for(const x of [-.106,.106]){
  bar('Narrow trouser thigh',[x,1.19,0],[x*.92,.66,.012],.083,.062,shirt);
  bar('Narrow trouser shin',[x*.92,.66,.012],[x*.94,.22,-.018],.062,.043,shirt);
  oval('Pointed boot',x*.94,.082,.062,.068,.071,.165,leather);
  oval('Thin boot sole',x*.94,.032,.066,.071,.03,.17,sole);
  bar('Boot shaft',[x*.94,.11,-.025],[x*.94,.37,-.014],.057,.068,leather);
  box('Boot buckle',x*.94,.265,.045,.045,.033,.021,brass);
 }
 panel('Tailored waistcoat',[[1.04,.158,.115],[1.28,.157,.115],[1.54,.18,.13],[1.79,.215,.12],[1.91,.145,.096]],0,Math.PI*2,shirt);
 panel('Long split coat',[[.16,.285,.19,0,-.045],[.39,.264,.17,0,-.037],[.85,.218,.14],[1.16,.175,.125],[1.46,.181,.136],[1.76,.231,.142],[1.94,.152,.11]],.39,Math.PI*2-.39,coat,root,32,lining);
 // Narrow edging and irregular lengthwise seams follow the coat's profile.
 for(const sign of [-1,1]){
  const points=[[sign*.092,.18,.135],[sign*.084,.52,.139],[sign*.07,1.02,.13],[sign*.065,1.43,.133],[sign*.095,1.76,.128]];
  for(let i=1;i<points.length;i++)bar('Raised coat piping',points[i-1],points[i],.012,.013,edge);
  wedge('Broad folded lapel',[[sign*.152,1.93,.115],[sign*.208,1.77,.141],[sign*.078,1.42,.156],[sign*.058,1.77,.148]],fold);
  wedge('Red lapel lining',[[sign*.148,1.93,.123],[sign*.189,1.78,.149],[sign*.078,1.51,.162],[sign*.084,1.79,.151]],lining);
  for(const u of [.8,1.5,2.4]){
   const ang=u*sign;
   bar('Long stitched fold',[Math.sin(ang)*.235,.40,Math.cos(ang)*.175-.034],[Math.sin(ang)*.188,1.28,Math.cos(ang)*.13],.010,.007,fold);
  }
  const shoulder=[sign*.216,1.79,0],elbow=[sign*.30,1.47,.035],wrist=[sign*.28,1.15,.095];
  oval('Drooping shoulder',...shoulder,.099,.12,.105,coat);
  bar('Long upper sleeve',shoulder,elbow,.092,.063,coat);
  bar('Long forearm sleeve',elbow,wrist,.067,.048,coat);
  bar('Leather cuff',[sign*.282,1.20,.086],[sign*.279,1.14,.097],.057,.057,leather);
  oval('Bony hand',sign*.276,1.085,.106,.049,.081,.039,skin);
  for(let j=0;j<3;j++){
   const x=sign*.276+(j-1)*.025;
   bar('Long finger',[x,1.058,.114],[x-sign*.012,.975+j*.008,.135],.013,.009,skin);
   bar('Dark claw',[x-sign*.012,.98+j*.008,.135],[x-sign*.016,.96+j*.008,.138],.01,.003,black);
  }
 }
 for(const y of [1.32,1.43,1.54,1.65])oval('Brass waistcoat button',.014,y,.146,.018,.018,.012,brass);
 panel('Waist belt',[[1.10,.184,.137],[1.16,.181,.139]],0,Math.PI*2,leather);
 box('Belt clasp',0,1.13,.151,.078,.052,.025,brass);
 oval('Merchant coin pouch',-.176,1.03,.095,.082,.104,.062,leather);
 bar('Pouch tied neck',[-.176,1.093,.10],[-.176,1.125,.10],.038,.036,brass);
 box('Travelling ledger',.186,1.01,-.035,.10,.19,.15,leather);
 box('Ledger binding',.186,1.018,.043,.09,.16,.017,brass);
 // High turned-up collar, long neck, narrow chiropteran skull and tall ears.
 panel('Standing collar',[[1.85,.158,.11],[2.015,.145,.105]],.68,Math.PI*2-.68,edge,root,18,lining);
 bar('Long neck',[0,1.85,0],[0,2.07,.011],.074,.07,skin);
 const head=new Group();head.name='Bat head';root.add(head);
 oval('Angular skull',0,2.12,.025,.134,.172,.12,skin,head);
 oval('Short broad bat snout',0,2.058,.118,.089,.057,.063,muzzle,head);
 oval('Bat nose',0,2.085,.176,.045,.023,.020,black,head);
 wedge('Raised nose leaf',[[-.026,2.08,.188],[0,2.152,.163],[.026,2.08,.188],[0,2.072,.204]],muzzle,head);
 oval('Lower jaw',0,2.017,.113,.065,.026,.057,skin,head);
 for(const sign of [-1,1]){
  oval('Cheekbone',sign*.095,2.098,.097,.046,.066,.041,muzzle,head);
  oval('Deep eye socket',sign*.069,2.158,.122,.037,.023,.025,black,head);
  oval('Amber eye',sign*.069,2.157,.143,.016,.010,.010,eye,head);
  oval('Pupil',sign*.069,2.157,.152,.005,.009,.004,black,head);
  bar('Brow', [sign*.035,2.19,.137],[sign*.109,2.175,.117],.018,.022,skin,head);
  // Thick tapered ear with a recessed membrane, not a flat icon.
  const x=sign;
  const outer=[[x*.078,2.19,.028],[x*.087,2.36,.018],[x*.185,2.53,-.018],[x*.303,2.47,-.065],[x*.278,2.33,-.018],[x*.173,2.205,.019]];
  const back=outer.map(([a,b,c])=>[a,b,c-.027]);
  wedge('Outer bat ear',outer,skin,head);wedge('Ear back',back,skin,head);
  for(let i=0;i<outer.length;i++){const j=(i+1)%outer.length;wedge('Ear edge',[outer[i],outer[j],back[j],back[i]],skin,head);}
  wedge('Recessed ear membrane',[[x*.117,2.24,.037],[x*.116,2.355,.032],[x*.188,2.485,.001],[x*.265,2.44,-.039],[x*.238,2.34,.005],[x*.172,2.24,.034]],ear,head);
  bar('Ear cartilage',[x*.145,2.235,.041],[x*.188,2.45,.012],.018,.008,skin,head);
  oval('Tragus',x*.129,2.238,.057,.035,.057,.022,skin,head);
  wedge('Cheek fur tuft',[[x*.10,2.115,.063],[x*.168,2.073,.04],[x*.122,2.025,.054]],skin,head);
 }
 return root;
}
export function createMerchantRig(size=176){
 const scene=new Scene(),model=createMerchantModel(),pivot=new Group();scene.add(pivot);pivot.add(model);
 const field=3.65,displaySize=124,tilt=Math.atan(1/Math.sqrt(2));
 const camera=new OrthographicCamera(-field/2,field/2,field/2,-field/2,.1,30);
 camera.position.set(0,1.29+6*Math.sin(tilt),6*Math.cos(tilt));
 camera.lookAt(0,1.29,0);camera.updateMatrixWorld(true);
 const originY=.5-new Vector3().project(camera).y/2;
 const renderer=createCanvasRenderer(size),frames=new Map();
 function sprite(index=0){
  index=((Math.round(index)%TURN_STEPS)+TURN_STEPS)%TURN_STEPS;
  if(!frames.has(index)){
   pivot.rotation.y=.35+index*2*Math.PI/TURN_STEPS;
   renderer.render(scene,camera);
   const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   canvas.getContext('2d').drawImage(renderer.domElement,0,0);
   frames.set(index,canvas);
  }
  return {image:frames.get(index),key:'alley-merchant-3d-'+index,width:displaySize,height:displaySize,originX:.5,originY};
 }
 let portraitCanvas=null;
 function portrait(){
  if(portraitCanvas)return portraitCanvas;
  const camera=new OrthographicCamera(-.72,.72,.72,-.72,.1,30);
  camera.position.set(0,2.04,6);camera.lookAt(0,2.04,0);camera.updateMatrixWorld(true);
  const renderer=createCanvasRenderer(384),prior=pivot.rotation.y;
  pivot.rotation.y=.27;renderer.render(scene,camera);pivot.rotation.y=prior;
  portraitCanvas=document.createElement('canvas');portraitCanvas.width=portraitCanvas.height=384;
  portraitCanvas.getContext('2d').drawImage(renderer.domElement,0,0);return portraitCanvas;
 }
 sprite(0);
 return {sprite,portrait,get cachedFrames(){return frames.size;},displaySize,originY};
}
