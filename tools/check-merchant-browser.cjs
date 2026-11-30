const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:950,height:480}});
  await page.goto('http://127.0.0.1:8765/tools/');
  const result=await page.evaluate(async()=>{
   const {createMerchantRig,createMerchantModel,turnFrame,TURN_MS,TURN_STEPS}=await import('/beta/dungeon-merchant-rig.js');
   const model=createMerchantModel();let meshes=0;
   model.traverse(o=>{if(o.isMesh){meshes++;if(!o.geometry.attributes.position.array.every(Number.isFinite))throw Error('Invalid mesh');}});
   const rig=createMerchantRig(256);
   const gallery=document.createElement('div');document.body.replaceChildren(gallery);gallery.style.cssText='display:flex;background:#28201b;gap:12px;padding:12px';
   const hashes=[];
   for(const i of [0,8,16,24]){
    const {image}=rig.sprite(i);gallery.append(image);
    const data=image.getContext('2d').getImageData(0,0,image.width,image.height).data;
    let hash=0,solid=0;for(let p=0;p<data.length;p+=4)if(data[p+3]){solid++;hash=(Math.imul(hash,31)^data[p]^data[p+1]<<8^data[p+2]<<16^p)>>>0;}
    if(solid<500)throw Error('Empty 3D merchant');hashes.push(hash);
   }
   if(turnFrame(0)!==0||turnFrame(TURN_MS)!==0||turnFrame(TURN_MS/2)!==TURN_STEPS/2)throw Error('Invalid turn');
   if(new Set(hashes).size!==4||rig.cachedFrames!==4)throw Error('Merchant views not unique or cached');
   if(rig.sprite(0).image!==rig.sprite(TURN_STEPS).image)throw Error('Cache mismatch');
   const portrait=rig.portrait();
   if(portrait.width!==384||portrait!==rig.portrait())throw Error('Missing cached 3D portrait');
   const pixels=portrait.getContext('2d').getImageData(0,0,384,384).data;
   let opaque=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])opaque++;
   if(opaque<5000)throw Error('Empty merchant portrait');
   gallery.append(portrait);
   return {meshes,views:hashes.length,cached:rig.cachedFrames,portraitPixels:opaque};
  });
  fs.mkdirSync('/tmp/guardian-creator',{recursive:true});await page.screenshot({path:'/tmp/guardian-creator/merchant.png'});
  console.log(result);
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
