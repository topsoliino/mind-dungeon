import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const input=JSON.parse(await fs.readFile('sabre-bake-input/manifest.json','utf8'));
const id=process.argv[2],clip=input.clips.find(c=>c.id===id);
if(!clip)throw Error('Unknown clip: '+id);
const frames=id==='run'?clip.frames-1:id==='idle'?24:Math.min(32,Math.max(12,Math.ceil(clip.duration*20)+(clip.loop?0:1)));
const spec={...clip,frames};
await fs.mkdir('sabre-game-output',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:640,height:640}});
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
 await page.goto('http://127.0.0.1:8765/tools/bake-sabre-game-atlas.html');
 await page.waitForFunction(()=>window.gameBakeReady?.clips.length===11,{},{timeout:120000});
 // Eight-direction pages are <= 4096x1024 and decoded on demand in gameplay.
 const pages=[];let motion,groundFraction;
 for(let row=0;row<32;row+=8){
  const r=await page.evaluate(({spec,row})=>window.bakeAtlas(spec,row,row+8),{spec,row});
  if(r.visible!==frames*8)throw Error('Transparent sprite cells '+id+' '+JSON.stringify({row,visible:r.visible,expected:frames*8}));
  if(r.clipped)throw Error('Clipped sprite cells '+id+' '+JSON.stringify({row,clipped:r.clipped}));
  const buffer=Buffer.from(r.data,'base64'),file=id+'-'+row/8+'.webp';
  if(buffer.subarray(8,12).toString()!=='WEBP')throw Error('WebP required');
  await fs.writeFile('sabre-game-output/'+file,buffer);
  pages.push({file,firstRow:row,rows:8,bytes:buffer.length});
  motion=r.motion;groundFraction=r.groundFraction;
  console.log(id,row,r.visible,'cells',buffer.length,'bytes');
 }
 if(errors.length)throw Error(errors.join('; '));
 await fs.writeFile('sabre-game-output/'+id+'.json',JSON.stringify({...spec,sourceSha256:input.sourceSha256,sourceRevision:input.sourceRevision,groundFraction,motion,pages},null,2));
}finally{await browser.close()}
