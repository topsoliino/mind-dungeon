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
export function installGuardianBody(rest,actor,slots,dyes,shapes=new Map()){
 const geometries=[],materials=[];
 const material=(name,color,roughness,type)=>{
  const m=new MeshStandardMaterial({name,color,roughness,metalness:0});materials.push(m);
  if(type)dyes.set(m,{type,base:m.color.clone()});return m;
 };
 const skin=material('Base skin',0xb68465,.82,'skin');
 const cloth=material('Natural linen',0x81715b,.95);
 const seam=material('Linen seams',0xb09d80,.95);
 const hair=material('Natural hair',0x392a21,.88,'hair');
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
  if(!slots.has(id))slots.set(id,[]);slots.get(id).push(node);
  if(/^(Chest|Hips)$/.test(bone)&&/^(wanderer|scholar|hunter|knight|shadow|pathfinder|bastion|emberheart|windstep)-/.test(id)){
   const female=geometry.clone(),attr=female.attributes.position,v=new Vector3();
   for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i).applyMatrix4(source.matrixWorld);v.x*=taper(v.y);v.applyMatrix4(inverse);attr.setXYZ(i,v.x,v.y,v.z);}
   attr.needsUpdate=true;female.computeVertexNormals();female.computeBoundingSphere();female.computeBoundingBox();shapes.set(node,{male:geometry,female});
  }
  return node;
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
 // Sculpted hairstyle additions use the same head joint and palette.
 profile('hair-swept','Swept crown','Head',[[1.76,-.019,.025,.113,.104],[1.84,-.016,.016,.122,.115],[1.90,-.027,.023,.080,.08],[1.936,-.04,.025,.021,.031]],hair);
 for(const x of [-.08,-.035,.015])profile('hair-swept','Swept ridge '+x,'Head',[[1.79,x,-.075,.022,.03],[1.86,x-.01,-.065,.031,.048],[1.917,x-.02,-.018,.027,.05],[1.92,x-.035,.039,.013,.04]],hair,10);
 profile('hair-shoulder','Shoulder-length hair','Head',[[1.48,0,.12,.105,.055],[1.57,0,.115,.133,.071],[1.73,0,.075,.132,.075],[1.85,0,.025,.102,.09]],hair);
 for(const x of [-.116,.116])profile('hair-shoulder','Shoulder lock '+x,'Head',[[1.45,x*1.1,.008,.015,.022],[1.57,x*1.08,-.005,.034,.045],[1.71,x,.014,.032,.052],[1.84,x*.72,.024,.027,.033]],hair,12);
 profile('hair-braid','Pulled back hair','Head',[[1.57,0,.112,.058,.043],[1.68,0,.091,.115,.071],[1.80,0,.039,.109,.089],[1.88,0,.025,.058,.05]],hair);
 for(let i=0;i<9;i++){const z=1.58-i*.047,x=(i%2?1:-1)*.016;const w=.037-i*.002;
  profile('hair-braid','Braided segment '+i,'Head',[[z-.035,x,.164,w*.52,w*.55],[z-.013,x,.174,w,w*.9],[z+.02,x,.16,w*.65,w*.7]],hair,10);
 }
 profile('hair-braid','Braid tie','Head',[[1.15,0,.167,.017,.018],[1.175,0,.17,.019,.02]],seam,10);
 profile('hair-bun','Pulled back crown','Head',[[1.66,0,.087,.113,.072],[1.82,0,.038,.113,.09],[1.89,0,.026,.057,.05]],hair);
 profile('hair-bun','Coiled bun','Head',[[1.73,0,.151,.044,.044],[1.78,0,.171,.077,.064],[1.84,0,.168,.075,.065],[1.89,0,.146,.039,.037]],hair,16);
 for(const x of [-.04,.04])profile('hair-bun','Bun coil '+x,'Head',[[1.76,x,.189,.022,.026],[1.81,x,.204,.031,.023],[1.86,x,.185,.021,.021]],hair,10);
 // Distinct fixed-color equipment details. All geometry belongs to its actual
 // existing armor slot; mixing or unequipping sets hides the relevant pieces.
 const themes={
  wanderer:[0x645343,0x35312b,0xb19a71,'duelist'],
  scholar:[0x423e59,0x292735,0xb7a276,'scholar'],
  hunter:[0x485743,0x302a22,0x947855,'hunter'],
  knight:[0x66707a,0x35383b,0xb1a07e,'knight'],
  shadow:[0x33303c,0x201e27,0x74667d,'shadow'],
  pathfinder:[0x3e5554,0x303b39,0xa7a07c,'pilgrim'],
  bastion:[0x81725c,0x49443a,0xc0ad83,'bastion'],
  emberheart:[0x713d31,0x392827,0xd19c63,'ember'],
  windstep:[0x486778,0x344653,0xb8c3b9,'wind']
 };
 for(const [set,[primary,secondary,accent,style]] of Object.entries(themes)){
  const chest=set+'-chest',legs=set+'-legs',boots=set+'-boots',helmet=set+'-helmet';
  const heavy=['knight','bastion','ember','shadow'].includes(style);
  const a=material(set+' fixed accent',accent,.46),b=material(set+' fixed leather',secondary,.88),c=material(set+' fixed fabric',primary,.78);
  const plate=(id,label,bone,z,x,y,rx,ry,h,mat)=>profile(id,label,bone,[[z-h,x,y,rx*.83,ry*.80],[z-h*.5,x,y,rx,ry],[z+h*.5,x,y,rx,ry],[z+h,x,y,rx*.84,ry*.84]],mat,10);
  // Hip pockets, layered cuffs and buckles for light sets; rivets, articulated
  // plates and forged ridges for heavy sets.
  for(const [side,sign] of [['L',-1],['R',1]]){
   const x=Math.sign(rest.getObjectByName('Arm'+side).getWorldPosition(new Vector3()).x)||sign;
   if(heavy){
    const wide=style==='bastion'?.142:style==='shadow'?.09:.118;
    for(let i=0;i<3;i++)profile(chest,'Layered shoulder lame '+side+i,'Pauldron'+side,[[1.31+i*.053,x*(.326-i*.018),-.005,wide*(1-i*.09),.102],[1.35+i*.053,x*(.326-i*.018),.002,wide*(1-i*.09),.105]],i===2?a:c,12);
    plate(legs,'Forged shin ridge '+side,'Shin'+side,.36,x*.158,-.081,.028,.027,.127,c);
    plate(legs,'Knee rivet '+side,'Shin'+side,.55,x*.153,-.164,.025,.018,.024,a);
    for(let i=0;i<3;i++)plate(boots,'Articulated toe '+side+i,'Boot'+side,.075,x*.164,-.15+i*.045,.067,.028,.013,i===2?a:c);
   }else{
    for(let i=0;i<2;i++)profile(chest,'Wrapped wrist '+side+i,'Forearm'+side,[[.995+i*.052,x*.387,-.03,.055,.054],[1.017+i*.052,x*.384,-.027,.056,.055]],i===1?a:b,12);
    plate(legs,'Leather knee patch '+side,'Shin'+side,.55,x*.153,-.106,.054,.017,.065,b);
    plate(boots,'Boot strap buckle '+side,'Boot'+side,.13,x*.164,-.082,.04,.019,.024,a);
   }
  }
  if(heavy){
   for(const x of [-.108,0,.108])plate(chest,'Forged chest relief '+x,'Chest',1.31,x,-.178,.026,.021,.086,a);
   if(style==='bastion')for(const x of [-.09,.09])plate(helmet,'Reinforced brow '+x,'Head',1.79,x,-.137,.063,.029,.035,a);
   if(style==='ember')plate(helmet,'Ember ridge','Head',1.94,0,.025,.019,.074,.04,a);
   if(style==='shadow')for(const x of [-.11,.11])plate(helmet,'Dark cheek guard '+x,'Head',1.63,x,-.107,.046,.026,.067,b);
  }else{
   if(style==='scholar'){
    // Book-shaped pouch and gold embroidered bands, no cape.
    plate(chest,'Bound field journal','Hips',.99,.18,-.101,.062,.032,.083,b);
    plate(chest,'Journal clasp','Hips',.99,.18,-.138,.023,.011,.026,a);
    profile(chest,'Embroidered collar','Chest',[[1.43,0,.002,.175,.105],[1.47,0,.012,.135,.099]],a,16);
    for(const x of [-.07,.07])plate(chest,'Embroidered vertical seam '+x,'Chest',1.25,x,-.147,.014,.015,.12,a);
   }else if(style==='hunter'){
    for(let i=0;i<3;i++)plate(chest,'Utility pouch '+i,'Hips',1.02,-.16+i*.064,-.127,.026,.032,.045,i===1?c:b);
    for(let i=0;i<3;i++)plate(chest,'Layered leather shoulder '+i,'PauldronR',1.33+i*.04,.32-i*.014,-.008,.105,.093,.021,c);
   }else if(style==='duelist'){
    plate(chest,'Asymmetric dueling shoulder','PauldronL',1.42,-.30,-.015,.109,.096,.065,a);
    for(const z of [1.18,1.26,1.34])plate(chest,'Coat fastening '+z,'Chest',z,.045,-.153,.038,.017,.018,a);
   }else if(style==='pilgrim'){
    for(const x of [-.16,.16])plate(chest,'Travel pouch '+x,'Hips',1.00,x,-.113,.057,.037,.058,b);
    plate(chest,'Pilgrim medallion','Chest',1.34,0,-.165,.047,.021,.047,a);
   }else{
    profile(chest,'Windstep woven collar','Chest',[[1.43,0,0,.177,.11],[1.48,0,0,.13,.09]],a,16);
    for(const x of [-.10,.10])plate(chest,'Diagonal woven panel '+x,'Chest',1.27,x,-.146,.035,.019,.10,c);
   }
  }
 }
 return {dispose(){for(const g of geometries)g.dispose();for(const m of materials)if(!dyes.has(m))m.dispose();}};
}
