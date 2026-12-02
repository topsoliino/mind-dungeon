// Verify approved V3 source; derive an offline-only groom LOD. Retain complete
// skin-weighted fibres, more long guard hairs, and every non-groom mesh.
import fs from 'node:fs/promises';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const dir='beta/art/rat-animation/';
const m=JSON.parse(await fs.readFile(dir+'manifest.json','utf8'));
const video=JSON.parse(await fs.readFile(dir+'motion/manifest.json','utf8'));
if(m.revision!==3||m.modelRevision!==3||m.bones!==69||m.clips.length!==12||video.animationRevision!==3)throw Error('Approved Rat Motion V3 required');
const bytes=Buffer.concat(await Promise.all(m.chunks.map(n=>fs.readFile(dir+n))));
const sha=createHash('sha256').update(bytes).digest('hex');
if(sha!=='79fa846c30c74921984497ebd5429492cfc8a019ac5aee96ef6f01fe762d1548'||sha!==video.sourceSha256)throw Error('Approved V3 source hash mismatch');
const glb=gunzipSync(bytes);
if(createHash('sha256').update(glb).digest('hex')!==m.glbSha256||glb.toString('ascii',0,4)!=='glTF')throw Error('GLB provenance mismatch');
const d=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
if(d.animations.length!==12||Math.max(...d.skins.map(s=>s.joints.length))!==69)throw Error('Rig contract mismatch');
const triangles=d.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+(d.accessors[p.indices??p.attributes.POSITION].count/3),0);
// Preserve the original GLB structure and all animation/skin buffers.
// Rewrite ONLY groom index accessors, keeping whole connected tubes. This
// avoids glTF re-export changes to specular extensions, normals or rig data.
const binStart=20+glb.readUInt32LE(12)+8;
const bin=Buffer.from(glb.subarray(binStart));
const groomNodes=d.nodes.filter(n=>/Dense undercoat and longer guard hairs|Short jaw and chin coat/i.test(n.name||'')&&n.mesh!==undefined);
if(groomNodes.length!==2)throw Error('Missing two original groom meshes: '+JSON.stringify(groomNodes.map(n=>n.name)));
const originalAnim=JSON.stringify(d.animations),originalSkins=JSON.stringify(d.skins);
const groomAudit=[];
const hiddenMeshes=[];
const meshIds=()=>new Set(d.nodes.filter(n=>n.mesh!==undefined).map(n=>n.mesh));
function hideMesh(node){hiddenMeshes.push({name:node.name,mesh:node.mesh});delete node.mesh;delete node.skin;}
const whiskers=d.nodes.filter(n=>n.mesh!==undefined&&/Tapered tactile whisker/i.test(n.name||''));
if(whiskers.length!==44)throw Error('Expected all 44 whisker objects, got '+whiskers.length);
for(const n of whiskers)hideMesh(n);
function hash(x){x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0}
function position(accessor,i){
 const a=d.accessors[accessor],v=d.bufferViews[a.bufferView],p=(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12);
 return [bin.readFloatLE(p),bin.readFloatLE(p+4),bin.readFloatLE(p+8)];
}
function positionKey(accessor,i){
 const a=d.accessors[accessor],v=d.bufferViews[a.bufferView],p=(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12);
 if(a.componentType!==5126||a.type!=='VEC3')throw Error('Unexpected groom positions');
 return bin.readUInt32LE(p)+':'+bin.readUInt32LE(p+4)+':'+bin.readUInt32LE(p+8);
}
for(const node of groomNodes){
 let fibres=0,kept=0,triBefore=0,triAfter=0,guards=0,guardsKept=0;
 const isChin=/chin/i.test(node.name),mesh=d.meshes[node.mesh];
 const accessors=mesh.primitives.map(p=>d.accessors[p.attributes.POSITION]);
 const boundsMin=[0,1,2].map(i=>Math.min(...accessors.map(a=>a.min[i]))),boundsMax=[0,1,2].map(i=>Math.max(...accessors.map(a=>a.max[i])));
 // The groom is in the original model coordinate basis. Determine the long
 // axis from its bounds, leaving the other Y/Z axis as height.
 const long=boundsMax[2]-boundsMin[2]>boundsMax[1]-boundsMin[1]?2:1,up=long===2?1:2;
 const primitives=[];
 for(const [pi,p] of d.meshes[node.mesh].primitives.entries()){
  const a=d.accessors[p.indices],v=d.bufferViews[a.bufferView],pos=d.accessors[p.attributes.POSITION];
  if(a.type!=='SCALAR'||![5123,5125].includes(a.componentType)||a.sparse||v.byteStride)throw Error('Unexpected groom index encoding');
  if(d.meshes.flatMap(m=>m.primitives).filter(q=>q.indices===p.indices).length!==1)throw Error('Shared groom index accessor');
  const size=a.componentType===5123?2:4,offset=(v.byteOffset||0)+(a.byteOffset||0),n=a.count;
  const read=i=>size===2?bin.readUInt16LE(offset+2*i):bin.readUInt32LE(offset+4*i);
  const write=(i,x)=>size===2?bin.writeUInt16LE(x,offset+2*i):bin.writeUInt32LE(x,offset+4*i);
  const idx=Uint32Array.from({length:n},(_,i)=>read(i));
  const parent=new Int32Array(pos.count);parent.fill(-1);
  function find(x){if(parent[x]<0)parent[x]=x;while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x]}return x}
  function union(x,y){x=find(x);y=find(y);if(x!==y)parent[Math.max(x,y)]=Math.min(x,y)}
  for(let i=0;i<n;i+=3){union(idx[i],idx[i+1]);union(idx[i],idx[i+2])}
  function components(){const counts=new Map();for(let i=0;i<n;i+=3){const k=find(idx[i]);counts.set(k,(counts.get(k)||0)+1)}return counts}
  let counts=components();
  if([...counts.values()].some(n=>n!==13&&n!==19)){
   // In case export split a cap normal, join exact coincident vertices
   // within this groom primitive before identifying complete fibres.
   const seen=new Map();
   for(let i=0;i<parent.length;i++)if(parent[i]>=0){const k=positionKey(p.attributes.POSITION,i);if(seen.has(k))union(i,seen.get(k));else seen.set(k,i)}
   counts=components();
  }
  if([...counts.values()].some(n=>n!==13&&n!==19))throw Error('Groom topology changed '+node.name+' '+JSON.stringify([...new Set(counts.values())]));
  const chosen=new Set();
  // Region selection uses complete connected fibres, not isolated triangles.
  // The representative vertex is a stable surface sample near the root.
  // Keep the dorsal silhouette and upper shoulders; no belly/paw microfur.
  for(const [k,count] of counts){
   const guard=count===19,xyz=position(p.attributes.POSITION,k);
   const h=(xyz[up]-boundsMin[up])/(boundsMax[up]-boundsMin[up]);
   const lateral=Math.abs(xyz[0]-(boundsMin[0]+boundsMax[0])/2)/((boundsMax[0]-boundsMin[0])/2);
   const ridge=h>.58 && (lateral<.83||h>.72);
   const shoulder=h>.40&&lateral>.62;
   const ratio=isChin?0:guard?(ridge?.20:shoulder?.045:0):(ridge?.045:shoulder?.015:0);
   if(hash(k^Math.imul(pi+1,0x9e3779b9))/4294967296<ratio)chosen.add(k);
   fibres++;if(guard)guards++;
   if(chosen.has(k)){kept++;if(guard)guardsKept++}
  }
  let out=0,min=Infinity,max=0;
  for(let i=0;i<n;i+=3)if(chosen.has(find(idx[i]))){
   for(let j=0;j<3;j++){const x=idx[i+j];write(out++,x);min=Math.min(min,x);max=Math.max(max,x)}
  }
  if(out){a.count=out;if(a.min)a.min=[min];if(a.max)a.max=[max];primitives.push(p)}
  triBefore+=n/3;triAfter+=out/3;
 }
 if(isChin){if(kept!==0)throw Error('Chin coat not removed');hideMesh(node)}
 else {if(!primitives.length)throw Error('Empty dorsal coat');mesh.primitives=primitives}
 groomAudit.push({node:node.name,fibres,kept,guards,guardsKept,triBefore,triAfter});
}
if(groomAudit.reduce((s,g)=>s+g.fibres,0)!==m.fur.body.fibres+m.fur.jaw.fibres)throw Error('Groom count mismatch '+JSON.stringify(groomAudit));
if(JSON.stringify(d.animations)!==originalAnim||JSON.stringify(d.skins)!==originalSkins)throw Error('Rig or animations changed');
const after=[...meshIds()].flatMap(i=>d.meshes[i].primitives).reduce((sum,p)=>sum+(d.accessors[p.indices??p.attributes.POSITION].count/3),0);
const body=groomAudit.find(g=>/Dense/.test(g.node));
if(!body||body.kept>=body.fibres*.10||body.guardsKept>=body.guards*.25||body.kept<300)throw Error('Fur LOD budget '+JSON.stringify(groomAudit));
if(after>=triangles*.36)throw Error('Insufficient render geometry reduction '+after+'/'+triangles);
// Only derived coat materials: compress fibre colour contrast, reduce
// micro-normal shimmer on the substrate. Keep all eye/skin/tail materials.
const coatMaterialAudit=[];
for(const mat of d.materials){
 const name=mat.name||'',p=mat.pbrMetallicRoughness||{};
 if(/^Coat fibre /.test(name)){
  const c=p.baseColorFactor||[1,1,1,1],target=[.034,.037,.040];
  p.baseColorFactor=[...c.slice(0,3).map((v,i)=>.42*v+.58*target[i]),c[3]];
  p.roughnessFactor=1;p.metallicFactor=0;
  mat.pbrMetallicRoughness=p;
  if(mat.extensions?.KHR_materials_specular)mat.extensions.KHR_materials_specular.specularFactor=.04;
  coatMaterialAudit.push(name);
 }else if(/^Dark weathered charcoal undercoat/.test(name)){
  if(mat.normalTexture)mat.normalTexture.scale=Math.min(mat.normalTexture.scale??1,.10);
  coatMaterialAudit.push(name);
 }
}
if(coatMaterialAudit.length!==7)throw Error('Unexpected coat material set '+JSON.stringify(coatMaterialAudit));
const json=Buffer.from(JSON.stringify(d));const pad=(4-json.length%4)%4;
const header=Buffer.alloc(12);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+json.length+pad+8+bin.length,8);
const jh=Buffer.alloc(8);jh.writeUInt32LE(json.length+pad);jh.writeUInt32LE(0x4e4f534a,4);
const bh=Buffer.alloc(8);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);
const optimized=gzipSync(Buffer.concat([header,jh,json,Buffer.alloc(pad,32),bh,bin]),{level:3});
console.log('Offline complete-fibre LOD',JSON.stringify(groomAudit),'triangles',triangles,'->',after);
await fs.mkdir('rat-bake-input',{recursive:true});
await fs.writeFile('rat-bake-input/model.glb.gz',optimized);
await fs.writeFile('rat-bake-input/manifest.json',JSON.stringify({sourceRevision:m.revision,modelRevision:m.modelRevision,sourceSha256:sha,modelSha256:m.modelSha256,trianglesOriginal:triangles,trianglesBake:after,geometry:'original body and rig with stable-silhouette groom LOD',gameplayRevision:2,furLodProfile:'stable-silhouette',groomAudit,hiddenMeshes: hiddenMeshes.map(n=>n.name),coatMaterialAudit,bakeSha256:createHash('sha256').update(optimized).digest('hex'),clips:m.clips.map(c=>({id:c.id,label:c.label,duration:c.duration,loop:c.loop,sourceFrames:c.frames,events:c.events,rootMotion:c.rootMotion}))},null,2));
console.log('Verified source, preserved original skin and animation data',sha);
