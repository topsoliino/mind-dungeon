import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const input=JSON.parse(await fs.readFile('archer-bake-input/manifest.json','utf8'));
const id=process.argv[2],clip=input.clips.find(c=>c.id===id);
if(!clip)throw Error('Unknown clip: '+id);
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
const spec={...clip,frames:sourceIndices.length,sourceIndices,sampleTimes:sourceIndices.map(f=>f/30)};
const rowsPerPage=4,columnsPerPage=24;
await fs.mkdir('archer-game-output',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:640,height:640}});
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
 await page.goto('http://127.0.0.1:8765/tools/bake-archer-game-atlas.html');
 await page.waitForFunction(()=>window.gameBakeReady?.clips.length===12,{},{timeout:120000});
 const meta=await page.evaluate(spec=>window.clipMeta(spec),spec);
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
 // The Blender source manifest is an independent check on root motion.
 // glTF converts Blender (x,y,z) to Three.js (x,z,-y).
 if(meta.motion.length!==clip.rootMotion.length)throw Error('Root frame count');
 for(let i=0;i<meta.motion.length;i++){
  const [t,x,z]=meta.motion[i],[st,sx,sy]=clip.rootMotion[i];
  if(Math.abs(t-st)>1e-5||Math.abs(x-sx)>1e-4||Math.abs(z+sy)>1e-4)throw Error('Root transform mismatch '+JSON.stringify({i,actual:meta.motion[i],source:clip.rootMotion[i]}));
 }
 await fs.writeFile('archer-game-output/'+id+'.json',JSON.stringify({...spec,sourceSha256:input.sourceSha256,sourceRevision:input.sourceRevision,...meta,pages},null,2));
}finally{await browser.close()}
