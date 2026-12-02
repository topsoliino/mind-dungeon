import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const input=JSON.parse(await fs.readFile('archer-bake-input/manifest.json','utf8'));
const id=process.argv[2],preflight=id==='--preflight',clip=input.clips.find(c=>c.id===id);
if(!clip&&!preflight)throw Error('Unknown clip: '+id);
function makeSpec(clip){
const id=clip.id;
// Preserve every unique running and walking frame. Sample other actions
// on the source frame grid at ~20Hz, with all authored event frames and
// their neighbours explicitly retained. The idle can be sampled at 10Hz.
const last=clip.sourceFrames-1,stop=last-(clip.loop?1:0);
const indices=new Set([0,stop]);
const rate=id==='idle'?10:20;
if(id==='walk'||id==='run')for(let f=0;f<=stop;f++)indices.add(f);
else for(let i=0;i<=Math.ceil(stop*rate/30);i++)indices.add(Math.min(stop,Math.round(i*30/rate)));
for(const e of clip.events)for(const f of [e.frame-1,e.frame,e.frame+1])if(f>=0&&f<=stop)indices.add(f);
const sourceIndices=[...indices].sort((a,b)=>a-b);
return {...clip,frames:sourceIndices.length,sourceIndices,sampleTimes:sourceIndices.map(f=>f/30)};
}
function verifyMeta(clip,meta){
 if(meta.motion.length!==clip.rootMotion.length)throw Error('Root frame count '+clip.id);
 for(let i=0;i<meta.motion.length;i++){
  const [t,x,z]=meta.motion[i],[st,sx,sy]=clip.rootMotion[i];
  if(![t,x,z].every(Number.isFinite)||Math.abs(t-st)>1e-5||Math.abs(x-sx)>1e-4||Math.abs(z+sy)>1e-4)throw Error('Root transform mismatch '+JSON.stringify({clip:clip.id,i,actual:meta.motion[i],source:clip.rootMotion[i]}));
 }
 const events=clip.events.filter(e=>e.name==='release');
 if(meta.releases.length!==events.length)throw Error('Release count '+clip.id);
 for(const r of meta.releases){
  if(![...r.grip,...r.nock,...r.direction].every(Number.isFinite)||Math.abs(Math.hypot(...r.direction)-1)>1e-4)throw Error('Invalid release socket '+clip.id+' '+JSON.stringify(r));
 }
}
const rowsPerPage=4,columnsPerPage=24;
await fs.mkdir('archer-game-output',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:640,height:640}});
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
 await page.addInitScript(()=>{window.addEventListener('error',e=>{window.gameBakeError=e.message||String(e.error)});window.addEventListener('unhandledrejection',e=>{window.gameBakeError=String(e.reason)})});
 await page.goto('http://127.0.0.1:8765/tools/bake-archer-game-atlas.html');
 await page.waitForFunction(()=>window.gameBakeReady?.clips.length===12||window.gameBakeError,{},{timeout:120000});
 if(errors.length||await page.evaluate(()=>window.gameBakeError))throw Error('Renderer startup: '+(errors.join('; ')||await page.evaluate(()=>window.gameBakeError)));
 console.log('Resolved glTF nodes',await page.evaluate(()=>window.gameBakeReady.bones));
 if(preflight){
  for(const c of input.clips){
   const spec=makeSpec(c),meta=await page.evaluate(spec=>window.clipMeta(spec),spec);
   verifyMeta(c,meta);
   // Exercise the common renderer and source poses before dispatching
   // expensive parallel jobs. Check first, last and all release samples.
   const picks=[...new Set([0,spec.frames-1,...c.events.filter(e=>e.name==='release').flatMap(e=>[spec.sourceIndices.indexOf(e.frame-1),spec.sourceIndices.indexOf(e.frame)])])];
   const small={...spec,sampleTimes:picks.map(i=>spec.sampleTimes[i])};
   const r=await page.evaluate(({small})=>window.bakeAtlas(small,0,32,0,small.sampleTimes.length),{small});
   if(r.visible!==32*picks.length||r.clipped)throw Error('Preflight invalid cells '+c.id+' '+JSON.stringify({visible:r.visible,clipped:r.clipped,expected:32*picks.length,margin:r.minMargin}));
   console.log('Preflight passed',c.id,'poses',picks.length,'margin',r.minMargin,'releases',meta.releases.length);
  }
  if(errors.length)throw Error(errors.join('; '));
 }else{
 const spec=makeSpec(clip);
 const meta=await page.evaluate(spec=>window.clipMeta(spec),spec);
 verifyMeta(clip,meta);
 const pages=[];
 for(let col=0;col<spec.frames;col+=columnsPerPage){
  const columns=Math.min(columnsPerPage,spec.frames-col);
  for(let row=0;row<32;row+=rowsPerPage){
   const r=await page.evaluate(({spec,row,col,columns,rowsPerPage})=>window.bakeAtlas(spec,row,rowsPerPage,col,columns),{spec,row,col,columns,rowsPerPage});
   if(r.visible!==columns*rowsPerPage||r.clipped)throw Error('Invalid sprite cells '+id+' '+JSON.stringify({row,col,visible:r.visible,clipped:r.clipped,expected:columns*rowsPerPage}));
   const buffer=Buffer.from(r.data,'base64'),file=id+'-'+Math.floor(col/columnsPerPage)+'-'+row/rowsPerPage+'.webp';
   if(buffer.subarray(8,12).toString()!=='WEBP')throw Error('WebP required');
   await fs.writeFile('archer-game-output/'+file,buffer);
   pages.push({file,firstRow:row,rows:rowsPerPage,firstCol:col,columns,bytes:buffer.length,minMargin:r.minMargin});
   console.log(id,row,col,r.visible,'cells',buffer.length,'bytes','margin',r.minMargin);
  }
 }
 if(errors.length)throw Error(errors.join('; '));
 await fs.writeFile('archer-game-output/'+id+'.json',JSON.stringify({...spec,sourceSha256:input.sourceSha256,sourceRevision:input.sourceRevision,...meta,pages},null,2));
 }
}finally{await browser.close()}
