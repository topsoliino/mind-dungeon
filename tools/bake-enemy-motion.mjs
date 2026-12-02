import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
const [id,...ids]=process.argv.slice(2);
const catalog=JSON.parse(await fs.readFile('beta/motion-models.json','utf8')),def=catalog.find(d=>d.id===id),spec=def?.bake;
if(!spec)throw Error('Missing bake specification '+id);
const raw=JSON.parse(await fs.readFile('beta/art/'+spec.manifest,'utf8')),settings=spec.kind==='packed'?raw[spec.variant]:raw;
const labels={idle:'Idle',run:'Rennen',swing:'Hieb',thrust:'Stoß',horn:'Horn',drink:'Trinken',slam:'Wuchtschlag','climb-up':'Klettern aufwärts','climb-down':'Klettern abwärts',death:'Tod'};
const clips=spec.kind==='packed'?Object.entries(settings.clips).map(([id,[start,count]])=>({id,label:labels[id]||id,duration:(count-1)/settings.fps,frames:Math.round((count-1)/settings.fps*30)+1,loop:['idle','run'].includes(id),events:[]})):settings.clips;
const files=spec.kind==='packed'?[spec.glb]:settings.chunks.map(n=>def.base+'/'+n);
const hash=createHash('sha256');for(const f of files)hash.update(await fs.readFile('beta/art/'+f));
const sourceSha256=hash.digest('hex'),root='motion-output/'+id+'/motion',dir=root+'/iso';
await fs.mkdir(dir,{recursive:true});
const manifest={asset:id,revision:settings.revision||settings.motionContract||1,animationRevision:settings.revision||settings.motionContract||1,modelRevision:settings.modelRevision,versionLabel:settings.versionLabel,sourceSha256,fps:30,width:720,height:720,views:['iso'],formats:['mp4','webm'],clips};
await fs.writeFile(root+'/manifest.json',JSON.stringify(manifest,null,2));
const chosen=ids.length?clips.filter(c=>ids.includes(c.id)):clips;
if(!chosen.length||(ids.length&&chosen.length!==ids.length))throw Error('Unknown clips');
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const ffmpeg=process.env.FFMPEG||'ffmpeg';
async function convert(args){const child=spawn(ffmpeg,args,{stdio:['ignore','inherit','inherit']});const [code]=await once(child,'close');if(code!==0)throw Error('ffmpeg '+code)}
try{
 const page=await browser.newPage({viewport:{width:720,height:720}});
 page.on('pageerror',e=>console.error('BAKER',e));await page.goto('http://127.0.0.1:8765/tools/bake-enemy-motion.html?model='+encodeURIComponent(id));
 await page.waitForFunction(()=>window.bakeReady?.clips?.length>0,null,{timeout:240000});
 for(const c of chosen){
  await page.evaluate(id=>window.bakeSelect(id),c.id);
  const name=dir+'/'+c.id,ff=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',name+'.mp4'],{stdio:['pipe','inherit','inherit']});
  const done=once(ff,'close');ff.stdin.on('error',e=>console.error('Encoder',e));
  const n=c.frames-Number(c.loop);
  for(let i=0;i<n;i++){
   const jpg=Buffer.from(await page.evaluate(t=>window.bakeFrame(t),i/30),'base64');if(jpg.length<2000)throw Error('Empty frame '+id+'/'+c.id+'/'+i);
   if(!ff.stdin.write(jpg))await once(ff.stdin,'drain');
   if(i%15===0)console.log(id,c.id,i,n);
  }
  ff.stdin.end();const [code]=await done;if(code!==0)throw Error('ffmpeg '+code);
  await convert(['-hide_banner','-loglevel','error','-y','-i',name+'.mp4','-an','-c:v','libvpx','-crf','12','-b:v','0','-deadline','good','-cpu-used','4','-pix_fmt','yuv420p',name+'.webm']);
  console.log('ENCODED',id,c.id,n);
 }
}finally{await browser.close()}
