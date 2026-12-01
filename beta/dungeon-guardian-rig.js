import {
 ACESFilmicToneMapping, AnimationMixer, BoxGeometry, Mesh, MeshStandardMaterial, DirectionalLight, Group, HemisphereLight,
 LoopOnce, Matrix4, OrthographicCamera, Scene, Quaternion, Vector3, WebGLRenderer
} from './vendor/guardian-three/three.js';
import {GLTFLoader} from './vendor/guardian-three/GLTFLoader.js';

import {createCanvasRenderer} from './guardian-canvas.js';
import {installGuardianBody,feminineArmorGeometry} from './guardian-body.js?v=3';

const gameRenderSize=176;
const displaySize=110;
const field=3.23;
const elevation=Math.atan(1/Math.sqrt(2));
const frameRate=24;
const clamp=value=>Math.max(0,Math.min(1,value));

function light(scene,color,intensity,x,y,z){
 const lamp=new DirectionalLight(color,intensity);
 lamp.position.set(x,y,z);
 scene.add(lamp);
}

const polearms=new Set(['spear','farm-scythe','dark-scythe','great-scythe']);
const armoryIds=['greatsword','dagger','staff','bow','rapier','blade',...polearms];
const armorSlots=['helmet','chest','legs','boots'];
const armorKey=armor=>armorSlots.map(slot=>armor?.[slot]||'plain-'+slot).join('|');
function visibleParts(clip,progress,armed){
 const visible=new Set();
 if(armed)visible.add(['hammer',...armoryIds].includes(armed)?armed:'sword');
 if(clip.startsWith('eat')){
  if(progress>=.1&&progress<.86)visible.add('face');
  if(progress>=.24&&progress<.80)visible.add(progress<.53?'bread':'bite');
 }else if(clip.startsWith('drink')){
  if(progress>=.1&&progress<.93)visible.add('face');
  if(progress>=.24&&progress<.91)visible.add('cup');
 }else if(clip==='pickup'||clip==='pickup-crouched'){
  // The real Blender export contains this carried loot mesh.
  if(progress>=.46&&progress<.84)visible.add('ruby');
 }
 return visible;
}

export async function loadRig(url,clips={},options={}){
 const portrait=Boolean(options.portrait),preview=Boolean(options.preview)||portrait,renderSize=portrait?384:preview?512:gameRenderSize;
 let renderer;
 try{
  renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 }catch{
  renderer=createCanvasRenderer(renderSize);
 }
 try{
  renderer.setSize?.(renderSize,renderSize,false);
  renderer.setClearColor?.(0,0);
  renderer.toneMapping=ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.13;
  const response=await fetch(url);
  if(!response.ok)throw new Error('Der 3D-Wächter konnte nicht geladen werden.');
  const bytes=await response.arrayBuffer();
  const signature=new Uint8Array(bytes,0,2);
  const compressed=signature[0]===0x1f&&signature[1]===0x8b;
  let model=bytes;
  if(compressed){
   if(typeof DecompressionStream==='function'){
    model=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   }else{
    const {gunzipSync}=await import('./vendor/guardian-three/fflate.js');
    model=gunzipSync(new Uint8Array(bytes)).buffer;
   }
  }
  const gltf=await new GLTFLoader().parseAsync(model,'');
  if(gltf.animations.length!==1)throw new Error('Die Animationsspur des Wächters fehlt.');
  const ladderUp=clips['climb-up'],ladderDown=clips['climb-down'];
  // Keep compatibility with the old GLB until the Blender-derived asset
  // is deployed. Never add procedural rotation on top of a baked ladder pose.
  const bakedLadder=Boolean(ladderUp&&ladderDown&&
   gltf.animations[0].duration >=
   (ladderDown[0]+ladderDown[1]-1)/frameRate-.06);

  const scene=new Scene();
  const pivot=new Group();
  scene.add(pivot);
  pivot.add(gltf.scene);
  scene.add(new HemisphereLight(0xd0dcff,0x93737a,1.45));
  light(scene,0xffdfb7,3.4,-3,5,4);
  light(scene,0xb8ccff,1.9,3,4,-4);
  const span=portrait?1.13:field,center=portrait?1.43:1.01;
  const camera=new OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,30);
  const tilt=portrait?.025:preview?.12:elevation;
  camera.position.set(0,center+6*Math.sin(tilt),6*Math.cos(tilt));
  camera.lookAt(0,center,0);
  camera.updateMatrixWorld();
  let currentDisplaySize=displaySize,ground=displaySize*(.5-new Vector3().project(camera).y/2);
  let largeFrame=false;
  function fitPolearmFrame(armed){
   if(portrait)return;
   const large=polearms.has(armed);if(large===largeFrame)return;
   largeFrame=large;
   const span=large?4.7:field;
   camera.left=camera.bottom=-span/2;camera.right=camera.top=span/2;
   camera.updateProjectionMatrix();
   currentDisplaySize=displaySize*span/field;
   ground=currentDisplaySize*(.5-new Vector3().project(camera).y/2);
  }
  const attachments=[];
  pivot.traverse(node=>{if(node.userData.guardian_part)attachments.push(node);});

  let armoryRequest,bow,arrow;
  const strings=[];
  function loadArmory(){
   armoryRequest??=new GLTFLoader().loadAsync(new URL('art/player-study/guardian-armory.glb?v=polearms1',import.meta.url).href).then(asset=>{
    for(const id of armoryIds){
     const part=asset.scene.getObjectByName(id);
     if(!part)continue;
     gltf.scene.getObjectByName(id==='bow'?'GloveL':'GripR').add(part);
     part.userData.guardian_part=id;part.visible=false;attachments.push(part);
     if(id==='bow')bow=part;
    }
    arrow=asset.scene.getObjectByName('nockedArrow');if(!bow||!arrow)return;bow.add(arrow);
    const cord=new MeshStandardMaterial({color:0xc1ae8d});
    for(let i=0;i<2;i++){const strand=new Mesh(new BoxGeometry(.006,1,.006),cord);bow.add(strand);strings.push(strand);}
    previousPose='';
   }).catch(error=>{armoryRequest=null;console.warn(error);});
  }
  // Equipment is exported from the original rig's rest pose. Preserve
  // each mesh's transform relative to its actual skeleton joint.
  const originalArmor=new Map(), modularArmor=new Map(), feminineMeshes=new Map(), originalHands=[], hairCaps=[];
  let bodyMeshes=null;
  const normalized=name=>name.toLowerCase().replace(/[^a-z]/g,'');
  const originals={
   helmet:/^(closehelm|visorandcheekplates|visorslit|raisedbrow|visorcenterridge|visorvent|crimsoncrest)/,
   chest:/^(quiltedgambeson|waistandfauld|battlecuirass|ridgedbreastplate|etchedbreastplatecrest|waistbelt|bronzeclasp|beltrivet|tabard|ribbedgorget|halfmantle|paddedupperarm|segmentedpauldron|pauldronplate|vambrace)/,
   legs:/^(upperlegplate|ribbedgreave|kneeboss)/,
   boots:/^(sabatons|articulatedtoeplate)/
  };
  gltf.scene.traverse(node=>{
   if(node.isBone||node.userData.guardian_part)return;
   if(/^gauntlet/.test(normalized(node.name)))originalHands.push(node);
   for(const [slot,pattern] of Object.entries(originals)){
    if(pattern.test(normalized(node.name))){originalArmor.set(node,slot);break;}
   }
  });
  let armorRequest,armorReady=false,appliedArmor='',appliedLook='';
  const dyeMaterials=new Map();
  function loadArmor(){
   armorRequest??=new GLTFLoader().loadAsync(new URL('art/player-study/guardian-equipment.glb?v=1',import.meta.url).href).then(asset=>{
    asset.scene.updateMatrixWorld(true);
    const rows=[];
    asset.scene.traverse(node=>{
     const id=node.userData.guardian_equipment,bone=node.userData.guardian_bone;
     if(!id||!bone)return;
     const from=asset.scene.getObjectByName(bone),to=gltf.scene.getObjectByName(bone);
     if(!from||!to)throw Error('Missing equipment joint '+bone);
     rows.push({id,node,to,local:from.matrixWorld.clone().invert().multiply(node.matrixWorld)});
    });
    if(new Set(rows.map(row=>row.id)).size!==40)throw Error('Incomplete modular equipment export');
    // Build shape variants in asset rest space, before reparenting to animated joints.
    for(const {id,node} of rows){
     if(id.startsWith('plain-'))continue;
     const bone=node.userData.guardian_bone;
     node.traverse(mesh=>{if(!mesh.isMesh)return;const geometry=feminineArmorGeometry(mesh,bone);if(geometry)feminineMeshes.set(mesh,{male:mesh.geometry,female:geometry});});
    }
    bodyMeshes=installGuardianBody(asset.scene,gltf.scene,modularArmor,dyeMaterials,feminineMeshes);
    for(const {id,node,to,local} of rows){
     if(['plain-chest','plain-legs','plain-boots'].includes(id))continue;
     to.add(node);local.decompose(node.position,node.quaternion,node.scale);
     node.visible=false;
     node.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
      const copies=materials.map(material=>{
       const name=material.name.toLowerCase(),type=name.endsWith(' face')?'skin':name.endsWith(' hair')?'hair':null;
       if(!type)return material;
       const copy=material.clone();dyeMaterials.set(copy,{type,base:copy.color.clone()});return copy;
      });
      mesh.material=Array.isArray(mesh.material)?copies:copies[0];
     });
     if(id==='plain-helmet'&&/hair[\s_.-]*cap/i.test(node.name))hairCaps.push(node);
     if(!modularArmor.has(id))modularArmor.set(id,[]);
     modularArmor.get(id).push(node);
    }
    armorReady=true;appliedArmor='';previousPose='';
   }).catch(error=>{console.warn('Modular Guardian armor unavailable',error);});
   return armorRequest;
  }
  function applyArmor(armor,look){
   if(armor===undefined||!armorReady)return;
   const female=look?.gender==='female';
   const style=['short','swept','shoulder','long','braid','bun','bald'].includes(look?.hairstyle)?look.hairstyle:(female?'long':'short');
   const key=armorKey(armor)+'|'+female+'|'+style;if(appliedArmor===key)return;
   appliedArmor=key;
   const selected=new Set(armorSlots.map(slot=>{
    const id=armor?.[slot];return id?.endsWith('-'+slot)&&!id.startsWith('plain-')&&modularArmor.has(id)?id:(female&&slot!=='helmet'?'female-plain-':'plain-')+slot;
   }));
   if(selected.has('plain-helmet')){
    const hairId=style==='long'?'female-long-hair':'hair-'+style;
    if(modularArmor.has(hairId))selected.add(hairId);
   }
   for(const [id,nodes] of modularArmor)for(const node of nodes)node.visible=selected.has(id);
   for(const node of hairCaps)node.visible=selected.has('plain-helmet')&&style!=='bald';
   for(const node of originalHands)node.visible=!selected.has('plain-chest')&&!selected.has('female-plain-chest');
   for(const [mesh,shape] of feminineMeshes)mesh.geometry=female?shape.female:shape.male;
   for(const [node,slot] of originalArmor)node.visible=![...selected].some(id=>id.endsWith('-'+slot));
  }
  function applyAppearance(look){
   if(!armorReady)return;
   look=look??{};
   const key=[look.skin,look.hair,look.gender].join('|');
   if(key===appliedLook)return;appliedLook=key;
   for(const [material,{type,base}] of dyeMaterials){
    const value=look[type];material.color.copy(base);
    if(typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)){
     material.color.set(value);
    }
   }
   // Body and equipment geometry changes, not skeleton or weapon sockets.
  }
  // Two-link IK keeps both gloves attached while the torso turns or walks.
  function reachHand(side,goal,pole){
   const upper=joints.get('Arm'+side),lower=joints.get('Forearm'+side),hand=joints.get('Glove'+side);
   const pos=node=>node.getWorldPosition(new Vector3());
   const shoulder=pos(upper),elbow=pos(lower),wrist=pos(hand);
   const a=shoulder.distanceTo(elbow),b=elbow.distanceTo(wrist);
   const axis=goal.clone().sub(shoulder).normalize();
   const d=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.001,shoulder.distanceTo(goal)));
   const u=(a*a-b*b+d*d)/(2*d);
   const bend=pole.clone().sub(shoulder);
   bend.addScaledVector(axis,-bend.dot(axis)).normalize();
   const hinge=shoulder.clone().addScaledVector(axis,u).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-u*u)));
   function point(node,child,target){
    saveJoint(node);
    const origin=pos(node),from=pos(child).sub(origin).normalize(),to=target.clone().sub(origin).normalize();
    const world=new Quaternion().setFromUnitVectors(from,to).multiply(node.getWorldQuaternion(new Quaternion()));
    node.quaternion.copy(node.parent.getWorldQuaternion(new Quaternion()).invert().multiply(world));
   }
   point(upper,lower,hinge);point(lower,hand,shoulder.addScaledVector(axis,d));
  }
  let bowPoseState=null;
  function aimBow(t,shoot,charge,release,carry,clip){
   if(!bow||!arrow)return;
   const active=charge||shoot;
   const heldShot=release===.28;
   const tension=charge?ease(t):shoot?(heldShot?1:ease(t/(release*.78))):0;
   const settle=shoot?ease((t-release-.10)/Math.max(.1,1-release-.10)):0;
   const extension=tension*(1-.45*settle);
   if(active){
    // Model faces +Z. Positive chest yaw carries the left shoulder toward the target.
    const opening=.15+.57*extension;
    turn('Chest',-.025*extension,opening,0);
    turn('Head',0,-opening*.87,0);
    const target=(x,y,z)=>pivot.localToWorld(new Vector3(x,y,z));
    const jaw=pivot.worldToLocal(joints.get('Head').getWorldPosition(new Vector3()));
    // Anchor outside the front cheek of the actual helmet, including during recoil.
    const anchor=new Vector3(jaw.x+.18,jaw.y+.09,jaw.z+.17);
    const front=new Vector3(.035,jaw.y+.075,jaw.z+.46);
    const drawHand=front.lerp(anchor,extension);
    const follow=shoot?arch(t,release,release+.10,1):0;
    drawHand.x+=.035*follow;
    reachHand('L',target(-.035,jaw.y+.065,jaw.z+.59+.09*extension),
     target(-.55,jaw.y-.17,.31));
    reachHand('R',pivot.localToWorld(drawHand),
     target(.58,jaw.y+.035,-.08-.24*extension));
   }else if(carry){
    const target=(x,y,z)=>pivot.localToWorld(new Vector3(x,y,z));
    // The bow is attached exclusively to GloveL. The free arm follows
    // an independent relaxed gait, never the bow or its string.
    const moving=/^(walk|run|gait|sprint|sneak$)/.test(clip);
    const crouched=/^(sneak|crouch)/.test(clip);
    const stride=moving?Math.sin(2*Math.PI*t):0;
    const amplitude=clip==='sprint'?.20:clip==='walk'?.10:.15;
    const shoulderL=pivot.worldToLocal(joints.get('ArmL').getWorldPosition(new Vector3()));
    const shoulderR=pivot.worldToLocal(joints.get('ArmR').getWorldPosition(new Vector3()));
    const left=shoulderL.clone().add(new Vector3(-.055,-.31,crouched?.23:.12+stride*.035));
    const right=shoulderR.clone().add(new Vector3(.075,-.43+(crouched?.11:0)+(moving?.045*Math.abs(stride):0),.035+stride*amplitude+(crouched?.10:0)));
    reachHand('L',pivot.localToWorld(left),target(-.62,shoulderL.y-.20,.04));
    reachHand('R',pivot.localToWorld(right),target(.66,shoulderR.y-.16,-.10));
   }
   const orientation=pivot.getWorldQuaternion(new Quaternion());
   bow.quaternion.copy(bow.parent.getWorldQuaternion(new Quaternion()).invert().multiply(orientation));
   bow.rotateY(Math.PI/2);bow.rotateZ(active?.08:.38);
   const rest=new Vector3(.14,0,0),nock=rest.clone();
   if(active){
    nock.copy(bow.worldToLocal(joints.get('GloveR').getWorldPosition(new Vector3())));
    if(shoot)nock.lerp(rest,ease((t-release)/.055));
   }
   arrow.visible=charge||shoot&&t<release;
   arrow.position.copy(nock);
   const forward=new Vector3(-Math.max(.14,nock.x),-nock.y,-nock.z).normalize();
   arrow.quaternion.setFromUnitVectors(new Vector3(0,0,1),forward);
   bowPoseState={active,carry:!active&&carry,nocked:arrow.visible,stringPull:nock.distanceTo(rest),rightHand:pivot.worldToLocal(joints.get('GloveR').getWorldPosition(new Vector3())).toArray(),leftHand:pivot.worldToLocal(joints.get('GloveL').getWorldPosition(new Vector3())).toArray()};
   strings.forEach((strand,i)=>{
    const tip=new Vector3(.14,i?.65:-.65,0),line=tip.clone().sub(nock);
    strand.position.copy(nock).lerp(tip,.5);strand.scale.y=line.length();
    strand.quaternion.setFromUnitVectors(new Vector3(0,1,0),line.normalize());
   });
  }
  // Align both hands with the rigid shaft on every combat frame.
  function polearmPose(id,clip,t){
   const grip=gltf.scene.getObjectByName('GripR');
   if(!grip)return;
   const thrust=id==='spear',heavy=clip.startsWith('heavy-'),charge=clip.startsWith('charge-');
   const roll=clip==='roll-attack-sword'||clip==='roll-attack-hammer',strike=lightClip(clip)||heavy||roll;
   if(!charge&&!strike&&!/^(idle|walk|gait|sprint|sneak|crouch-idle)/.test(clip))return;
   const hit=roll?.46:heavy?.28:clip==='up'?.43:.51,sign=clip==='up'?-1:1;
   let yaw=thrust?.14:sign*.75,extension=0,lift=0;
   if(charge){yaw=thrust?.06:sign*(id==='great-scythe'?1.65:1.45);extension=-.10*ease(t);lift=.08*ease(t);}
   if(strike){
    const pre=t<hit;
    const wind=arch(t,0,hit*.47,hit),drive=pre?ease(t/hit):1-ease((t-hit)/(1-hit));
    if(thrust){yaw=0;extension=.22*drive-.12*wind;lift=.035*drive;}
    else {
     const arc=id==='great-scythe'?1.68:id==='dark-scythe'?1.49:1.34;
     yaw=sign*(pre?arc*(1-ease(t/hit)): -arc*Math.sin(Math.PI*ease((t-hit)/(1-hit))));
     extension=.045*drive;lift=.11*wind-.045*drive;
     turn('Hips',0,yaw*.13,0);turn('Chest',0,yaw*.25,0);
    }
    if(thrust){turn('Chest',-.12*drive,0,0);turn('Hips',-.045*drive,0,0);}
   }
   const axis=new Vector3(Math.sin(yaw),thrust?.10:.20+lift,Math.cos(yaw)).normalize();
   const center=new Vector3(.015,1.18+lift,.12+extension);
   reachHand('R',pivot.localToWorld(center.clone().addScaledVector(axis,-.14)),pivot.localToWorld(new Vector3(.72,.94,.06)));
   saveJoint(grip);
   const tangent=new Vector3(axis.z,0,-axis.x).normalize();
   const basis=new Matrix4().makeBasis(tangent,axis,new Vector3().crossVectors(tangent,axis).normalize());
   const rotation=pivot.getWorldQuaternion(new Quaternion()).multiply(new Quaternion().setFromRotationMatrix(basis));
   grip.quaternion.copy(grip.parent.getWorldQuaternion(new Quaternion()).invert().multiply(rotation));
   reachHand('L',grip.localToWorld(new Vector3(0,thrust?.36:.35,0)),pivot.localToWorld(new Vector3(-.72,1.02,.08)));
  }
  let hammerRequest;
  function prepareHammer(){
   if(!hammerRequest)hammerRequest=new GLTFLoader().loadAsync(new URL('art/player-study/guardian-hammer.glb',import.meta.url).href).then(asset=>{
    const grip=gltf.scene.getObjectByName('HammerR'),source=asset.scene.getObjectByName('HammerR');
    if(!grip||!source)throw Error('Hammergriff fehlt');
    for(const mesh of [...source.children]){
     mesh.visible=false;mesh.userData.guardian_part='hammer';grip.add(mesh);attachments.push(mesh);
    }
    previousPose='';
   }).catch(error=>{hammerRequest=null;console.warn(error);});
   return hammerRequest;
  }
  const book=new Group(),pages=new MeshStandardMaterial({color:0xf1dfaa,roughness:.9}),
   leather=new MeshStandardMaterial({color:0x673b27,roughness:.77}),
   ink=new MeshStandardMaterial({color:0x68533b,roughness:1});
  for(const side of [-1,1]){
   const leaf=new Group();leaf.rotation.z=side*.15;book.add(leaf);
   for(const [w,h,d,y,material] of [[.17,.016,.25,0,leather],[.156,.023,.234,.018,pages]]){
    const sheet=new Mesh(new BoxGeometry(w,h,d),material);
    sheet.position.set(side*.08,y,0);leaf.add(sheet);
   }
   const lineGeometry=new BoxGeometry(.097,.002,.006);
   for(let i=0;i<5;i++){
    const line=new Mesh(lineGeometry,ink);line.position.set(side*.08,.031,i*.033-.068);leaf.add(line);
   }
  }
  book.rotation.x=.30;book.visible=false;pivot.add(book);
  const hands=[],handPoint=new Vector3(),otherHand=new Vector3();
  gltf.scene.traverse(node=>{if(node.isBone&&/^glove[lr]$/i.test(node.name.replace(/[._-]/g,'')))hands.push(node);});
  const mixer=new AnimationMixer(gltf.scene);
  const action=mixer.clipAction(gltf.animations[0]);
  action.setLoop(LoopOnce,1);
  action.clampWhenFinished=true;
  action.play();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=renderSize;
  const context=canvas.getContext('2d');
  const animatedNodes=[...new Set(gltf.animations[0].tracks.map(track=>
  gltf.scene.getObjectByName(track.name.slice(0,track.name.lastIndexOf('.')))
 ).filter(Boolean))];
 const lightClip=clip=>clip==='down'||clip==='up';
 // Two independent 3D climb actions on the actual Blender armature.
 const climbBones=Object.fromEntries(['Hips','Chest','Head','Arm.L','Arm.R',
  'Forearm.L','Forearm.R','Glove.L','Glove.R','Thigh.L','Thigh.R',
  'Shin.L','Shin.R','Boot.L','Boot.R','Mantle']
  .map(name=>[name,gltf.scene.getObjectByName(name)]));
 const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
 const climbingPose=(clip,t)=>{
  const up=clip==='climb-up',phase=6*Math.PI*t+(up?0:Math.PI);
  const stride=ease(t/.16)*(1-ease((t-.85)/.15));
  const grip=ease(t/.095)*(1-ease((t-.91)/.09));
  const left=Math.sin(phase),right=-left;
  const rotate=(name,x=0,y=0,z=0)=>{
   const bone=climbBones[name];if(!bone)return;
   bone.rotation.x+=x;bone.rotation.y+=y;bone.rotation.z+=z;
  };
  rotate('Hips',-.07*grip,0,.035*left*stride);
  rotate('Chest',-.20*grip,.03*left*stride,.05*left*stride);
  rotate('Head',.10*grip);
  rotate('Arm.L',-1.3*grip-.33*left*stride,0,-.14*grip);
  rotate('Arm.R',-1.3*grip-.33*right*stride,0,.14*grip);
  rotate('Forearm.L',-.46*grip+.28*left*stride);
  rotate('Forearm.R',-.46*grip+.28*right*stride);
  rotate('Glove.L',-.12*grip);rotate('Glove.R',-.12*grip);
  rotate('Thigh.L',.23*grip-.47*left*stride);
  rotate('Thigh.R',.23*grip-.47*right*stride);
  rotate('Shin.L',-.32*grip-.26*right*stride);
  rotate('Shin.R',-.32*grip-.26*left*stride);
  rotate('Boot.L',.19*grip);rotate('Boot.R',.19*grip);
  rotate('Mantle',.1*Math.sin(phase+Math.PI/2)*stride);
  const lip=ease((t-.83)/.15);
  if(up){rotate('Arm.L',.56*lip);rotate('Arm.R',.56*lip);rotate('Chest',-.18*lip);}
  else{rotate('Hips',.12*lip);rotate('Thigh.L',-.1*lip);rotate('Thigh.R',-.1*lip);}
 };

 // Shape the exported weapon arcs around their recorded contact frame.
 // Each beat travels from the pelvis to the shoulder and finally the wrist.
 const joints=new Map(animatedNodes.map(node=>[node.name.replace(/[._-]/g,''),node]));
 const original=new Map();
 function saveJoint(node){
  let pose=original.get(node);
  if(!pose){pose={position:node.position.clone(),rotation:node.quaternion.clone(),dirty:false};original.set(node,pose);}
  if(!pose.dirty){pose.position.copy(node.position);pose.rotation.copy(node.quaternion);pose.dirty=true;}
 }
 function restoreJoints(){
  for(const [node,pose] of original)if(pose.dirty){
   node.position.copy(pose.position);node.quaternion.copy(pose.rotation);pose.dirty=false;
  }
 }
 function turn(name,x,y,z){
  const node=joints.get(name);if(!node)return;
  saveJoint(node);node.rotateX(x);node.rotateY(y);node.rotateZ(z);
 }
 function arch(time,start,peak,end){
  if(time<=start||time>=end)return 0;
  return time<peak?ease((time-start)/(peak-start)):1-ease((time-peak)/(end-peak));
 }
 function attackPose(clip,t,hammer){
  const heavy=clip==='heavy-sword'||clip==='heavy-hammer';
  if(!heavy&&!lightClip(clip))return;
  const hit=heavy?(hammer?7/21:.28):(clip==='up'?.43:.51);
  const side=clip==='up'?-1:1;
  const coil=arch(t,0,hit*.49,hit);
  const lift=arch(t,0,hit*.72,hit);
  const wrist=arch(t,hit*.12,hit*.82,hit);
  const follow=arch(t,hit,hit+(1-hit)*(hammer?.25:.14),1);
  const trail=arch(t,hit,hit+(1-hit)*(hammer?.38:.25),1);
  const recoil=arch(t,hit+(1-hit)*.42,hit+(1-hit)*.72,1);
  const twist=heavy?(hammer?.19:.32):(hammer?.48:.38);
  turn('Hips',-.08*coil+.09*follow,side*twist*(-coil+.64*follow),side*.06*(coil-follow));
  turn('Chest',(heavy?-.28:-.11)*lift+(heavy?.31:.10)*follow,side*twist*(-lift+.85*follow),side*(heavy?.09:.18)*(lift-follow));
  turn('Head',.12*lift-.16*follow,side*.12*(coil-follow),0);
  turn('ArmR',(heavy?-.38:-.13)*lift+.15*follow,side*.14*(lift-follow),side*(heavy?.10:.27)*(lift-trail));
  turn('ForearmR',-(hammer?.32:.20)*wrist+.12*trail,0,side*.11*(wrist-trail));
  turn('GloveR',(hammer?.25:.14)*wrist-(hammer?.29:.18)*trail+.08*recoil,side*.09*(trail-wrist),0);
  turn('ArmL',-.16*lift+.12*follow,-side*.13*coil,-.13*lift+.10*trail);
  turn('Mantle',-.14*lift+.25*trail-.08*recoil,side*.13*trail,0);
 }
 // Sample just the leg tracks from the gait. The combat clip continues
 // driving the weapon, hands and upper body even during a held charge.
 const legTracks=[];
 for(const track of gltf.animations[0].tracks){
  const dot=track.name.lastIndexOf('.'),node=joints.get(track.name.slice(0,dot).replace(/[._-]/g,''));
  const property=track.name.slice(dot+1);
  if(node&&/^(Thigh|Shin|Boot)[LR]$/.test(node.name.replace(/[._-]/g,''))&&
     (property==='position'||property==='quaternion')){
   legTracks.push({node,property,sampler:track.createInterpolant()});
  }
 }
 function movingLegs(gait,facing){
  const cycle=clips[gait.clip];if(!cycle)return;
  const gaitYaw=Math.atan2(Math.cos(gait.angle),Math.sin(gait.angle)/Math.sin(elevation));
  let delta=Math.atan2(Math.sin(gaitYaw-facing),Math.cos(gaitYaw-facing));
  const backwards=Math.abs(delta)>Math.PI*.55;
  if(backwards)delta-=Math.sign(delta)*Math.PI;
  const time=(cycle[0]+(backwards?1-gait.phase:gait.phase)*(cycle[1]-1))/frameRate;
  for(const {node,property,sampler} of legTracks){
   saveJoint(node);node[property].fromArray(sampler.evaluate(time));
  }
  const steer=Math.max(-.64,Math.min(.64,delta));
  turn('Hips',0,steer,0);turn('Chest',0,-steer,0);
 }
 let yaw=null,previousTime=null,previousPose='',previousClip=null,transition=null;
 let lastDrawTime=-Infinity,lastArmed=null,lastArmor='';
  return {
   canvas,prepareHammer,
   async prepareArmor(){await loadArmor();if(!armorReady)throw Error('Modular armor unavailable');},
   get displaySize(){return currentDisplaySize;},
   get ground(){return ground;},
   get equipmentState(){return {armorReady,armor:[...modularArmor].filter(([,nodes])=>nodes.some(node=>node.visible)).map(([id])=>id),weapon:attachments.filter(node=>node.visible&&armoryIds.includes(node.userData.guardian_part)).map(node=>node.userData.guardian_part)};},
   get bowPoseState(){return bowPoseState;},
   get backend(){return renderer.isWebGLRenderer?'WebGL':'Canvas 2D';},
   render(clip,[start,count],progress,viewAngle,armed,time,gait=null,armor=undefined,look=undefined){
    const angle=preview?viewAngle:Math.atan2(Math.cos(viewAngle),Math.sin(viewAngle)/Math.sin(elevation));
    // The previous guardian renderer did GPU skinned animation + synchronized
    // GPU->CPU framebuffer readback + a Phaser texture upload on EVERY tick.
    // Animate at up to 40 FPS while the PLAYER POSITION keeps moving at 60.
    // When hardware is under load, lower only the expensive pose sampling.
    // Never delay a new attack clip, gear state or significant turn.
    const measured=window.__mindDiagnostics?.fps||60;
    const interval=1/(preview?24:measured<22?12:measured<32?18:measured<45?25:36);
    const nextArmor=(armor===undefined?'':armorKey(armor))+'|'+[look?.skin,look?.hair,look?.gender,look?.hairstyle].join('|');
    const urgent=clip!==previousClip||armed!==lastArmed||nextArmor!==lastArmor||
     yaw===null||Math.abs(Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw)))>
      (measured<32?.21:.12);
    if(!urgent&&time-lastDrawTime<interval)return false;
    lastDrawTime=time;lastArmed=armed;lastArmor=nextArmor;
    const dt=previousTime===null?0:Math.min(.1,Math.max(0,time-previousTime));
    previousTime=time;
    const difference=yaw===null?0:Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
    yaw=yaw===null?angle:yaw+difference*(1-Math.exp(-dt*(lightClip(clip)?64:24)));
    if(previousClip!==null&&clip!==previousClip){
     transition={duration:lightClip(clip)?.045:.065,elapsed:0,from:animatedNodes.map(node=>({
      node,position:node.position.clone(),quaternion:node.quaternion.clone(),scale:node.scale.clone()
     }))};
    }
    previousClip=clip;
    const pose=clip+'|'+progress+'|'+yaw+'|'+armed+'|'+nextArmor+'|'+(gait?gait.phase+'|'+gait.angle:'');
    if(pose===previousPose&&!transition)return false;
    previousPose=pose;
    pivot.rotation.y=yaw;
    fitPolearmFrame(armed);
    if(armoryIds.includes(armed)&&!armoryRequest)loadArmory();
    if(armor!==undefined&&!armorRequest)loadArmor();
    applyArmor(armor,look);applyAppearance(look);
    const visible=visibleParts(clip,progress,armed);
    if(['rapier','blade'].includes(armed)&&!attachments.some(node=>node.userData.guardian_part===armed))visible.add('sword');
    for(const node of attachments)node.visible=visible.has(node.userData.guardian_part)&&!(armorReady&&armor!==undefined&&node.userData.guardian_part==='face');
    action.paused=false;
    action.enabled=true;
    const fallbackLadder=!bakedLadder&&(clip==='climb-up'||clip==='climb-down');
    const [playingStart,playingCount]=fallbackLadder?
     (clips.idle??[0,4]):[start,count];
    restoreJoints();
    const bowShot=armed==='bow'&&(lightClip(clip)||clip.startsWith('heavy-')||clip.startsWith('charge-'));
    const staffCast=armed==='staff'&&(lightClip(clip)||clip.startsWith('heavy-')||clip.startsWith('charge-'));
    const polearmAttack=polearms.has(armed)&&(lightClip(clip)||clip.startsWith('heavy-')||clip.startsWith('charge-'));
    mixer.setTime(((bowShot||staffCast||polearmAttack)?clips.idle[0]:playingStart+clamp(progress)*(playingCount-1))/frameRate);
    const strike=lightClip(clip)||clip.startsWith('heavy-')||clip.startsWith('roll-attack');
    if(armed!=='bow'&&armed!=='staff'&&!polearms.has(armed))attackPose(clip,clamp(progress),armed==='hammer'||armed==='greatsword');
    if(strike){
     const arc=Math.sin(Math.PI*clamp(progress)*2)*Math.sin(Math.PI*clamp(progress));
     if(armed==='greatsword'){turn('Chest',0,-.47*arc,0);turn('ArmR',-.16*arc,0,-.32*arc);}
     if(armed==='dagger'){turn('ForearmR',.48*arc,0,0);turn('Chest',-.15*arc,.17*arc,0);}

    }

    if(gait&&(lightClip(clip)||clip.startsWith('heavy-')||clip.startsWith('charge-')))movingLegs(gait,yaw);
    if(staffCast){
     const t=clamp(progress),charging=clip.startsWith('charge-'),heavy=clip.startsWith('heavy-');
     const hit=heavy?.28:clip==='up'?.43:.51;
     const gather=charging?ease(t):heavy?(1-ease(t/hit)):arch(t,0,hit*.58,hit);
     const sweep=charging?0:arch(t,hit*.46,hit+.055,1);
     const trail=charging?0:arch(t,hit,hit+.19,1);
     const size=heavy||charging?1.25:1;
     turn('Hips',0,.14*gather-.12*sweep,0);
     turn('Chest',-.07*gather,.33*gather-.30*sweep,.05*trail);
     turn('ArmL',-.23*gather,.12*sweep,-.24*trail);
     const hand=new Vector3(.28+size*(.18*gather-.17*sweep),1.19+size*(.31*gather+.19*trail),.19+size*(.39*sweep-.12*gather));
     reachHand('R',pivot.localToWorld(hand),pivot.localToWorld(new Vector3(.73,1.0,.04)));
     turn('GloveR',-.55*gather+.44*sweep+.26*trail,.20*gather-.26*trail,.45*gather-.31*sweep);
    }
    if(strike&&armed==='greatsword'){
     const grip=gltf.scene.getObjectByName('GripR');
     reachHand('L',grip.localToWorld(new Vector3(0,-.17,0)),pivot.localToWorld(new Vector3(-.75,1.05,.20)));
    }
    if(strike&&armed==='dagger'&&!clip.startsWith('roll-')){
     const t=clamp(progress),hit=clip.startsWith('heavy-')?.28:clip==='up'?.43:.51;
     const extend=t<hit?ease(t/hit):1-ease((t-hit)/(1-hit));
     const hand=pivot.localToWorld(new Vector3(.23-.12*extend,1.1+.23*extend,.13+.45*extend));
     reachHand('R',hand,pivot.localToWorld(new Vector3(.68,.98,-.05)));
     const grip=gltf.scene.getObjectByName('GripR');saveJoint(grip);
     const blade=pivot.localToWorld(new Vector3(.04,1.39,1.2)).sub(grip.getWorldPosition(new Vector3())).normalize();
     const local=blade.applyQuaternion(grip.parent.getWorldQuaternion(new Quaternion()).invert());
     grip.quaternion.setFromUnitVectors(new Vector3(0,1,0),local);
    }
    if(fallbackLadder)climbingPose(clip,clamp(progress));
    if(transition){
     transition.elapsed+=dt;
     const t=clamp(transition.elapsed/transition.duration),weight=t*t*(3-2*t);
     for(const {node,position,quaternion,scale} of transition.from){
      node.position.lerp(position,1-weight);
      node.quaternion.slerp(quaternion,1-weight);
      node.scale.lerp(scale,1-weight);
     }
     if(t===1)transition=null;
    }
    bowPoseState=null;
    if(armed==='bow')aimBow(progress,strike,clip.startsWith('charge-'),clip.startsWith('roll-')?.46:clip.startsWith('heavy-')?.28:clip==='up'?.43:.51,/^(idle|walk|run|gait|sprint|sneak|crouch-idle)/.test(clip),clip);
    if(polearms.has(armed))polearmPose(armed,clip,clamp(progress));
    book.visible=clip==='knowledge'&&progress>.18;
    if(book.visible){
     if(hands.length===2){
      hands[0].getWorldPosition(handPoint);hands[1].getWorldPosition(otherHand);
      book.position.copy(pivot.worldToLocal(handPoint.lerp(otherHand,.5)));
      book.position.y+=.055;
     }else book.position.set(0,1.14,.31);
    }
    if(renderer.isWebGLRenderer && renderer.getContext().isContextLost()){
     renderer.dispose();
     renderer=createCanvasRenderer(renderSize);
    }
    renderer.render(scene,camera);
    context.clearRect(0,0,renderSize,renderSize);
    context.drawImage(renderer.domElement,0,0);
    return true;
   },
   dispose(){
    action.stop();
    mixer.uncacheRoot(gltf.scene);
    bodyMeshes?.dispose();
    for(const {female} of feminineMeshes.values())female.dispose();
    for(const material of dyeMaterials.keys())material.dispose();
    renderer.dispose?.();
    renderer.forceContextLoss?.();
   }
  };
 }catch(error){
  renderer.dispose?.();
  renderer.forceContextLoss?.();
  throw error;
 }
}

