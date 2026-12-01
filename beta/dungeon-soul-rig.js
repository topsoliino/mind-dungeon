// Actual 3D geometry with shared immutable rarity/pose snapshots.
import {Scene,Group,Mesh,MeshStandardMaterial,SphereGeometry,OctahedronGeometry,TorusGeometry,CylinderGeometry,OrthographicCamera,Color,Vector3,CatmullRomCurve3,TubeGeometry,BufferGeometry,Float32BufferAttribute} from './vendor/guardian-three/three.js';
import {createCanvasRenderer} from './guardian-canvas.js';
export const SOUL_STEPS=12;
export function createSoulRig(palette,size=104){
 const scene=new Scene(),root=new Group(),spin=new Group();scene.add(root);root.add(spin);
 const camera=new OrthographicCamera(-1.13,1.13,1.13,-1.13,.1,20);camera.position.set(0,2.1,5);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const renderer=createCanvasRenderer(size),frames=new Map();
 const make=(g,m,parent=spin)=>{const mesh=new Mesh(g,m);parent.add(mesh);return mesh;};
 // A miniature floating reliquary: aged bronze cage, pointed finials
 // and a twisting captive soul. Every piece is real 3D geometry.
 const colored=new MeshStandardMaterial({color:0xffffff}),bright=new MeshStandardMaterial({color:0xffffff}),
  bronze=new MeshStandardMaterial({color:0x746044}),gold=new MeshStandardMaterial({color:0xc2a17a}),
  dark=new MeshStandardMaterial({color:0x332a28}),accent=new MeshStandardMaterial({color:0xffffff});
 const cage=new Group(),spirit=new Group();spin.add(cage,spirit);
 function ring(radius,tube,y,mat){const o=make(new TorusGeometry(radius,tube,8,36),mat,cage);o.rotation.x=Math.PI/2;o.position.y=y;return o;}
 // Six curved ribs are narrow enough to show the luminous inner flame.
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,points=[];
  for(const [y,r,twist] of [[-.64,.17,0],[-.44,.35,.08],[-.15,.49,.14],[.16,.49,.13],[.43,.34,.06],[.64,.15,0]]){
   points.push(new Vector3(r*Math.cos(a+twist),y,r*Math.sin(a+twist)));
  }
  make(new TubeGeometry(new CatmullRomCurve3(points),20,.028,7,false),bronze,cage);
  for(const y of [-.43,.43]){
   const bead=make(new OctahedronGeometry(.075,0),gold,cage);
   bead.position.set(.35*Math.cos(a+.06),y,.35*Math.sin(a+.06));bead.scale.set(.75,1.3,.75);
  }
  const rune=make(new OctahedronGeometry(.055,0),accent,cage);rune.position.set(.49*Math.cos(a+.13),.04,.49*Math.sin(a+.13));
 }
 for(const sign of [-1,1]){
  ring(.235,.035,sign*.50,dark);ring(.19,.035,sign*.61,gold);
  const cap=make(new CylinderGeometry(.17,.24,.14,10),bronze,cage);
  cap.position.y=sign*.59;if(sign<0)cap.rotation.z=Math.PI;
  const point=make(new OctahedronGeometry(.15,0),gold,cage);point.position.y=sign*.76;point.scale.set(.68,1.12,.68);
 }
 // Closed asymmetric flame mesh, sculpted with a curved taper rather
 // than a solid geometric crystal. Rings run from bottom to tip.
 function flame(levels,n=12){
  const pos=[],indices=[];
  for(const [y,x,z,r] of levels)for(let i=0;i<n;i++){const a=i*2*Math.PI/n;pos.push(x+Math.cos(a)*r*(1+.11*Math.cos(a*3)),y,z+Math.sin(a)*r*.82);}
  for(let k=0;k<levels.length-1;k++)for(let i=0;i<n;i++){
   const a=k*n+i,b=k*n+(i+1)%n;indices.push(a,a+n,b,b,a+n,b+n);
  }
  for(let i=1;i<n-1;i++){indices.push(0,i,i+1);const t=(levels.length-1)*n;indices.push(t,t+i+1,t+i);}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();return g;
 }
 const main=make(flame([[-.48,0,0,.025],[-.31,-.07,0,.18],[-.10,-.04,0,.26],[.12,.065,0,.20],[.29,.11,.015,.11],[.48,.025,.02,.012]]),colored,spirit);
 const inner=make(flame([[-.35,0,0,.012],[-.20,-.06,.02,.13],[.02,-.025,.03,.16],[.19,.04,.015,.075],[.35,.105,0,.008]]),bright,spirit);inner.position.z=.15;
 const wisps=[];
 for(let i=0;i<3;i++){const m=make(new OctahedronGeometry(.062,0),bright);m.scale.set(.7,1.35,.7);wisps.push(m);}
 const boneGroup=new Group();root.add(boneGroup);
 const boneMat=new MeshStandardMaterial({color:0xc9bb9a});
 for(let i=0;i<3;i++){
  const group=new Group();boneGroup.add(group);group.position.set((i-1)*.25,(i-1)*.11,0);group.rotation.z=(i-1)*.7;
  make(new CylinderGeometry(.085,.075,.72,8),boneMat,group);
  for(const y of [-.36,.36])for(const x of [-.065,.065]){const ball=make(new SphereGeometry(.12,9,6),boneMat,group);ball.position.set(x,y,0);}
 }
 const c=new Color();
 function sprite(kind,index=0){
  index=((Math.floor(index)%SOUL_STEPS)+SOUL_STEPS)%SOUL_STEPS;const key=kind+'-'+index;
  if(!frames.has(key)){
   const bones=kind==='bones1'||kind==='bones3';spin.visible=!bones;boneGroup.visible=bones;
   boneGroup.children.forEach((g,i)=>g.visible=kind==='bones3'||i===1);
   const t=index*2*Math.PI/SOUL_STEPS;root.rotation.y=bones?.45:0;
   boneGroup.rotation.x=Math.PI/2.5;
   c.set(palette[kind]||palette.common);colored.color.copy(c);accent.color.copy(c);bright.color.copy(c).lerp(new Color(0xffffff),.58);
   spin.rotation.set(.09*Math.sin(t),0,.09*Math.cos(t));
   cage.rotation.y=t;spirit.rotation.y=-2*t;main.scale.y=1+.09*Math.sin(t*2);inner.scale.y=1+.07*Math.cos(t*2);
   for(let i=0;i<3;i++){const a=t+i*2*Math.PI/3;wisps[i].position.set(.64*Math.cos(a),.24*Math.sin(a*2),.64*Math.sin(a));wisps[i].rotation.set(t,i,t);}
   renderer.render(scene,camera);const out=document.createElement('canvas');out.width=out.height=size;out.getContext('2d').drawImage(renderer.domElement,0,0);frames.set(key,out);
  }
  return frames.get(key);
 }
 return {sprite,get cachedFrames(){return frames.size;}};
}
