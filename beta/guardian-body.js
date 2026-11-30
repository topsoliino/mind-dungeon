// Modular underclothes and body shapes in the Blender armature's rest space.
// Geometry is constructed once, not regenerated during animation.
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,Vector3} from './vendor/guardian-three/three.js';
function fitted(x,y,z,bone){
 if(bone==='Head')return new Vector3(x*.97,1.427+(z-1.49)*.96,-y);
 if(bone==='Chest')return new Vector3(x*1.13,z-.062,-y*1.045);
 if(/^(Arm|Forearm|Glove|Pauldron)/.test(bone))return new Vector3(x*1.10,z-.061,-y);
 if(bone==='Hips')return new Vector3(x*1.08,z-.044,-y);
 return new Vector3(x*1.07,z*.955,-y);
}
function taper(y){
 const keys=[[0,1],[.80,1.06],[.94,1.09],[1.04,.89],[1.11,.85],[1.25,.95],[1.37,.94],[1.46,.92],[1.53,1]];
 for(let i=1;i<keys.length;i++)if(y<=keys[i][0]){
  const [a,x]=keys[i-1],[b,z]=keys[i];return x+(z-x)*Math.max(0,(y-a)/(b-a));
 }return 1;
}
export function feminineArmorGeometry(mesh,bone){
 if(!/^(Chest|Hips)$/.test(bone))return null;
 const geometry=mesh.geometry.clone(),attr=geometry.attributes.position;
 const world=mesh.matrixWorld.clone(),inverse=world.clone().invert(),v=new Vector3();
 for(let i=0;i<attr.count;i++){
  v.fromBufferAttribute(attr,i).applyMatrix4(world);v.x*=taper(v.y);
  v.applyMatrix4(inverse);attr.setXYZ(i,v.x,v.y,v.z);
 }
 attr.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();geometry.computeBoundingBox();return geometry;
}
export function installGuardianBody(rest,actor,slots,dyes){
 const geometries=[],materials=[];
 const material=(name,color,roughness,type)=>{
  const m=new MeshStandardMaterial({name,color,roughness,metalness:0});materials.push(m);
  if(type)dyes.set(m,{type,base:m.color.clone()});return m;
 };
 const skin=material('Base skin',0xb68465,.82,'skin');
 const cloth=material('Natural linen',0x81715b,.95);
 const seam=material('Linen seams',0xb09d80,.95);
 const hair=material('Long hair',0x392b4e,.9,'hair');
 const add=(id,label,bone,rings,mat)=>{
  const source=rest.getObjectByName(bone),target=actor.getObjectByName(bone);
  if(!source||!target)throw Error('Missing body joint '+bone);
  const inverse=source.matrixWorld.clone().invert(),n=rings[0].length,positions=[],index=[];
  for(const ring of rings)for(const [x,y,z] of ring){const p=fitted(x,y,z,bone).applyMatrix4(inverse);positions.push(p.x,p.y,p.z);}
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<n;j++){
   const a=k*n+j,b=k*n+(j+1)%n;index.push(a,b,b+n,a,b+n,a+n);
  }
  for(let j=1;j<n-1;j++){index.push(0,j+1,j);const k=(rings.length-1)*n;index.push(k,k+j,k+j+1);}
  const geometry=new BufferGeometry();geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setIndex(index);geometry.computeVertexNormals();geometry.computeBoundingSphere();geometries.push(geometry);
  const node=new Mesh(geometry,mat);node.name=label;node.visible=false;target.add(node);
  if(!slots.has(id))slots.set(id,[]);slots.get(id).push(node);return node;
 };
 const profile=(id,label,bone,levels,mat,n=16)=>add(id,label,bone,levels.map(([z,cx,cy,rx,ry])=>Array.from({length:n},(_,i)=>{
  const angle=i*2*Math.PI/n;return [cx+rx*Math.cos(angle),cy+ry*Math.sin(angle),z];
 })),mat);
 const limb=(id,label,bone,a,b,widths,mat,n=12)=>{
  const A=new Vector3(...a),B=new Vector3(...b),axis=B.clone().sub(A).normalize();
  const u=axis.clone().cross(new Vector3(0,1,0)).normalize(),v=axis.clone().cross(u);
  return add(id,label,bone,widths.map(([t,rx,ry])=>Array.from({length:n},(_,i)=>{
   const angle=i*2*Math.PI/n,p=A.clone().lerp(B,t).addScaledVector(u,rx*Math.cos(angle)).addScaledVector(v,ry*Math.sin(angle));return p.toArray();
  })),mat);
 };
 for(const female of [false,true]){
  const prefix=female?'female-plain-':'plain-',chest=prefix+'chest',legs=prefix+'legs',boots=prefix+'boots';
  profile(chest,'Bare waist and abdomen','Chest',female?[
   [1.01,0,0,.174,.112],[1.09,0,0,.145,.105],[1.18,0,0,.164,.118],[1.24,0,0,.187,.128]
  ]:[[1.01,0,0,.174,.119],[1.11,0,0,.178,.12],[1.25,0,-.004,.215,.137],[1.37,0,-.004,.246,.136],[1.44,0,0,.242,.112],[1.49,0,0,.092,.081]],skin);
  if(female){
   profile(chest,'Linen sleeveless top','Chest',[[1.19,0,0,.166,.122],[1.23,0,-.012,.179,.146],[1.31,0,-.018,.212,.158],[1.39,0,-.009,.225,.126],[1.445,0,0,.209,.101],[1.49,0,0,.092,.084]],cloth);
   profile(chest,'Stitched linen lower hem','Chest',[[1.19,0,0,.168,.124],[1.215,0,-.006,.174,.139]],seam);
   profile(chest,'Stitched linen neckline','Chest',[[1.465,0,0,.15,.092],[1.49,0,0,.094,.086]],seam);
  }
  profile(chest,'Neck','Chest',[[1.43,0,0,.084,.079],[1.54,0,0,.067,.07]],skin);
  profile(legs,'High-waisted medieval linen braies','Hips',female?[
   [.80,0,0,.126,.105],[.89,0,0,.216,.147],[.96,0,0,.224,.151],[1.035,0,0,.185,.126],[1.08,0,0,.166,.117]
  ]:[[.80,0,0,.126,.104],[.89,0,0,.194,.138],[.97,0,0,.20,.14],[1.075,0,0,.181,.126]],cloth);
  profile(legs,'Drawstring waistband','Hips',female?[[1.047,0,0,.18,.124],[1.081,0,0,.169,.119]]:[[1.043,0,0,.186,.13],[1.075,0,0,.183,.128]],seam);
  for(const [side,sign] of [['L',-1],['R',1]]){
   const shoulder=rest.getObjectByName('Arm'+side).getWorldPosition(new Vector3());
   const x=Math.sign(shoulder.x)||sign;
   const a=[x*.292,0,1.43],b=[x*.373,.014,1.174],w=[x*.389,-.045,.942],hand=[x*.389,-.045,.852];
   const hip=[x*.135,0,.99],knee=[x*.153,-.052,.544],ankle=[x*.164,.005,.116];
   limb(chest,'Bare upper arm '+side,'Arm'+side,a,b,[[0,female?.082:.096,.087],[.32,female?.078:.091,.079],[.75,.066,.065],[1,.060,.060]],skin);
   limb(chest,'Bare forearm '+side,'Forearm'+side,b,w,[[0,.061,.061],[.25,female?.061:.073,.066],[.65,.052,.054],[1,.041,.045]],skin);
   limb(chest,'Bare hand '+side,'Glove'+side,w,hand,[[0,.043,.045],[.34,.052,.046],[.78,.045,.039],[1,.036,.035]],skin);
   const upper=female?.113:.108;
   limb(legs,'Short linen braies leg '+side,'Thigh'+side,hip,knee,[[0,upper+.014,.119],[.13,upper+.008,.114],[.29,upper,.10],[.32,upper-.004,.097]],cloth);
   limb(legs,'Bare thigh '+side,'Thigh'+side,hip,knee,[[.25,upper-.006,.096],[.48,upper-.013,.09],[.78,.080,.079],[1,.071,.074]],skin);
   limb(legs,'Bare calf '+side,'Shin'+side,knee,ankle,[[0,.073,.075],[.26,female?.077:.082,.083],[.64,.060,.062],[1,.047,.05]],skin);
   profile(boots,'Bare foot '+side,'Boot'+side,[[.018,x*.164,-.062,.070,.139],[.055,x*.164,-.061,.072,.142],[.095,x*.164,-.035,.059,.101],[.15,x*.164,0,.049,.062]],skin);
  }
 }
 profile('female-long-hair','Long back hair','Head',[[1.15,0,.116,.048,.045],[1.27,0,.123,.093,.055],[1.43,0,.122,.121,.064],[1.59,0,.111,.129,.072],[1.74,0,.073,.122,.076],[1.85,0,.039,.096,.075]],hair);
 for(const x of [-.105,-.054,.058,.11]){
  profile('female-long-hair','Tapered lock '+x,'Head',[[1.21+Math.abs(x)*.68,x*.88,.118,.008,.012],[1.31,x,.13,.025,.028],[1.49,x,.119,.034,.033],[1.66,x*.96,.097,.038,.047],[1.80,x*.81,.036,.029,.035]],hair,10);
 }
 for(const x of [-.113,.113]){
  profile('female-long-hair','Side lock '+x,'Head',[[1.31,x*1.22,.026,.008,.013],[1.44,x*1.18,.014,.026,.038],[1.62,x,.008,.030,.049],[1.76,x*.96,.018,.035,.057],[1.82,x*.83,.036,.019,.035]],hair,12);
 }
 return {dispose(){for(const g of geometries)g.dispose();for(const m of materials)if(!dyes.has(m))m.dispose();}};
}
