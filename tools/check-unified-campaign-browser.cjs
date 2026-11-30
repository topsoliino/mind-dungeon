// Run against the same root paths as GitHub Pages.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];page.on('pageerror',err=>{errors.push(err.message);console.error('PAGE ERROR:',err.stack||err.message);});
  page.on('console',msg=>{if(msg.type()==='error')console.error('BROWSER:',msg.text());});
  page.on('dialog',dialog=>dialog.accept());
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
  await page.locator('#md-create').waitFor({timeout:60000});
  assert.equal(await page.locator('.title-view').count(),1);
  assert.match(await page.locator('.title-view').evaluate(e=>getComputedStyle(e).backgroundImage),/shadowbound-title\.webp/);
  assert.equal(await page.locator('.title-embers i').count(),22);
  assert.equal(await page.locator('#md-journal').count(),1);
  fs.mkdirSync('/tmp/guardian-creator',{recursive:true});await page.screenshot({path:'/tmp/guardian-creator/title.png'});
  assert.equal(await page.locator('#md-continue').isDisabled(),true);
  assert.equal(await page.locator('#md-alley-test,#md-generator-test,#md-rocky-test').count(),0);
  await page.locator('#md-create').click();
  await page.locator('#md-preview canvas').waitFor({timeout:60000});
  await page.waitForFunction(()=>document.querySelector('#md-preview-status')?.textContent.includes('3D-Vorschau'),null,{timeout:30000});
  assert.equal(await page.locator('#md-preview canvas').evaluate(c=>c.width),512);
  assert.equal(await page.locator('#md-color,input[type=color]').count(),0);
  assert.equal(await page.locator('#md-skin option').count(),8);
  assert.equal(await page.locator('#md-hair option').count(),10);
  assert.equal(await page.locator('#md-hairstyle option').count(),7);
  await page.locator('#md-hairstyle').selectOption('braid');
  assert.equal(await page.locator('#md-preview-helmet').isChecked(),false);
  const archer=page.locator('[data-md-class]').filter({hasText:'Pfadschütze'});
  await archer.click();
  await page.waitForFunction(()=>document.querySelector('#md-preview-status')?.textContent.includes('Pfadschütze'));
  const hash=()=>page.locator('#md-preview canvas').evaluate(c=>{
   const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   let h=0,solid=0;for(let i=0;i<data.length;i+=4)if(data[i+3]>24){solid++;h=(Math.imul(h,31)^data[i]^data[i+1]<<8^data[i+2]<<16^i)>>>0;}
   return {h,solid};
  });
  const first=await hash();assert.ok(first.solid>1000);
  await page.locator('#md-turn-right').click();await page.waitForTimeout(650);
  assert.notEqual((await hash()).h,first.h);
  fs.mkdirSync('/tmp/guardian-creator',{recursive:true});
  await page.screenshot({path:'/tmp/guardian-creator/creator.png'});
  await page.locator('#md-preview-armor').uncheck();await page.waitForTimeout(500);
  await page.screenshot({path:'/tmp/guardian-creator/male-underclothes.png'});
  await page.locator('#md-gender').selectOption('female');await page.waitForTimeout(500);
  await page.screenshot({path:'/tmp/guardian-creator/female-underclothes.png'});
  await page.locator('#md-gender').selectOption('male');await page.locator('#md-preview-armor').check();
  await page.locator('#md-hairstyle').selectOption('braid');
  await page.locator('#md-hair').selectOption('#946d42');
  await page.locator('#md-name').fill('Regression Archer');
  await page.locator('#md-begin').click();
  await page.waitForURL(/spiel=1/, {timeout:30000});
  try{await page.waitForFunction(()=>window.__mindDiagnostics?.isPlaying&&window.__mindGuardianRig,null,{timeout:90000});}catch(error){console.error('Startup diagnostics:',await page.evaluate(()=>({url:location.href,modal:document.querySelector('#modalWrap')?.dataset.screen,stage:document.querySelector('[data-stage]')?.textContent,loading:!document.querySelector('#dungeon-loading')?.hidden,art:window.__mindArtStatus,diagnostics:!!window.__mindDiagnostics})).catch(String),errors);throw error;}
  const getSave=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mind-dungeon-shadowbound-beta-v08-rocky-campaign-v1')));
  let save=await getSave();
  assert.equal(save.character.name,'Regression Archer');
  assert.equal(save.character.hairstyle,'braid');assert.equal(save.character.hair,'#946d42');
  assert.equal(save.equipment.weapon,'bow');
  assert.equal(save.equipment.armor.helmet,'hunter-helmet');
  assert.equal(save.rockyWorld.level,1);
  const run=save.rockyWorld.run;
  await page.keyboard.press('Escape');
  await page.locator('#pause-quit').click({timeout:12000});
  await page.locator('#md-continue').waitFor({timeout:60000});
  assert.equal(await page.locator('#md-continue').isEnabled(),true);
  await page.locator('#md-title-portrait[data-portrait="3d"] canvas').waitFor({timeout:45000});
  assert.equal(await page.locator('#md-title-portrait canvas').evaluate(c=>c.width),384);
  await page.screenshot({path:'/tmp/guardian-creator/title-3d-portrait.png'});
  await page.locator('#md-continue').click();
  await page.waitForURL(/spiel=1/);
  await page.waitForFunction(()=>window.__mindDiagnostics?.isPlaying,null,{timeout:90000});
  save=await getSave();assert.equal(save.rockyWorld.run,run);assert.equal(save.character.name,'Regression Archer');
  assert.deepEqual(errors,[]);
  console.log('New game, class preview, save, return to title, and resume passed.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
