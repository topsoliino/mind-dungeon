// Actual 3D geometry with shared immutable rarity/pose snapshots.
import {Scene,Group,Mesh,MeshStandardMaterial,SphereGeometry,OctahedronGeometry,TorusGeometry,CylinderGeometry,OrthographicCamera,Color} from './vendor/guardian-three/three.js';
import {createCanvasRenderer} from './guardian-canvas.js';
export const SOUL_STEPS=12;
export function createSoulRig(palette,size=104){
 const scene=new Scene(),root=new Group(),spin=new Group();scene.add(root);root.add(spin);
 const camera=new OrthographicCamera(-1.13,1.13,1.13,-1.13,.1,20);camera.position.set(0,2.1,5);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const renderer=createCanvasRenderer(size),frames=new Map();
 const make=(g,m,parent=spin)=>{const mesh=new Mesh(g,m);parent.add(mesh);return mesh;};
 const colored=new MeshStandardMaterial({color:0xffffff}),dark=new MeshStandardMaterial({color:0x30313a}),bright=new MeshStandardMaterial({color:0xffffff});
 const core=make(new OctahedronGeometry(.55,1),colored);core.scale.set(.88,1.18,.88);
 const inside=make(new OctahedronGeometry(.27,0),bright);inside.position.set(.03,.13,.43);
 const bands=[];
 for(let i=0;i<3;i++){const ring=make(new TorusGeometry(.70,.045,6,36),dark);ring.rotation.set(.7+i*Math.PI/3,i*.9,.4+i);bands.push(ring);}
 const fragments=[];
 for(let i=0;i<4;i++){const shard=make(new OctahedronGeometry(.12,0),bright);fragments.push(shard);}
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
   const t=index*2*Math.PI/SOUL_STEPS;root.rotation.y=bones?.45:t;
   boneGroup.rotation.x=Math.PI/2.5;
   c.set(palette[kind]||palette.common);colored.color.copy(c);dark.color.copy(c).multiplyScalar(.78);bright.color.copy(c).lerp(new Color(0xffffff),.72);
   spin.rotation.set(.10*Math.sin(t),t,.10*Math.cos(t));
   for(let i=0;i<3;i++)bands[i].rotation.z=.4+i+t;
   for(let i=0;i<4;i++){const a=t+i*Math.PI/2;fragments[i].position.set(.93*Math.cos(a),.30*Math.sin(a*2),.93*Math.sin(a));fragments[i].rotation.set(t,i,t);}
   renderer.render(scene,camera);const out=document.createElement('canvas');out.width=out.height=size;out.getContext('2d').drawImage(renderer.domElement,0,0);frames.set(key,out);
  }
  return frames.get(key);
 }
 return {sprite,get cachedFrames(){return frames.size;}};
}
