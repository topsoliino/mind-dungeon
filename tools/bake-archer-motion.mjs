import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const view='iso';
const requested=new Set(process.argv.slice(2));
if(!requested.size)throw Error('Missing clip IDs');
if(!['front','side','back','iso'].includes(view))throw Error('Missing view');
const root='beta/art/archer-animation';
const manifest=JSON.parse(await fs.readFile(root+'/manifest.json','utf8'));
await fs.mkdir('motion/'+view,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try {
 const page=await browser.newPage({viewport:{width:720,height:720}});
 page.on('pageerror',e=>console.error(e));
 await page.goto('http://127.0.0.1:8765/tools/bake-archer-motion.html');
 await page.waitForFunction(()=>window.bakeReady?.clips.length===12,{},{timeout:120000});
 const selected=manifest.clips.filter(c=>requested.has(c.id));
 if(selected.length!==requested.size)throw Error('Unknown clip ID');
 for(const c of selected){
  await page.evaluate(({id,view})=>window.bakeSelect(id,view),{id:c.id,view});
  const name='motion/'+view+'/'+c.id+'.mp4';
  const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',name],{stdio:['pipe','inherit','inherit']});
  const done=once(ff,'close');ff.stdin.on('error',e=>console.error('Encoder:',e));
  const n=c.loop?c.frames-1:c.frames;
  for(let i=0;i<n;i++){
   const jpg=Buffer.from(await page.evaluate(t=>window.bakeFrame(t),i/manifest.fps),'base64');
   if(jpg.length<2000)throw Error('Empty frame '+c.id+'/'+i);
   if(!ff.stdin.write(jpg))await once(ff.stdin,'drain');
   if(i%30===0)console.log(view,c.id,i,n);
  }
  ff.stdin.end();const [code]=await done;if(code!==0)throw Error('ffmpeg '+code);
  console.log('ENCODED',name,n,(await fs.stat(name)).size);
 }
}finally{await browser.close()}
