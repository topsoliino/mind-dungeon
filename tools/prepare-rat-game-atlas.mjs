// Verify and copy the exact approved Rat V3 GLB, including matte material
// extensions, full groom geometry and all 69 animated bones. No mesh
// simplification: subpixel fibres are resolved by offline supersampling.
import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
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
await fs.mkdir('rat-bake-input',{recursive:true});
await fs.writeFile('rat-bake-input/model.glb.gz',bytes);
await fs.writeFile('rat-bake-input/manifest.json',JSON.stringify({sourceRevision:m.revision,modelRevision:m.modelRevision,sourceSha256:sha,modelSha256:m.modelSha256,trianglesOriginal:triangles,trianglesBake:triangles,geometry:'exact approved original',clips:m.clips.map(c=>({id:c.id,label:c.label,duration:c.duration,loop:c.loop,sourceFrames:c.frames,events:c.events,rootMotion:c.rootMotion}))},null,2));
console.log('Verified exact original coat, skeleton and animations',triangles,sha);
