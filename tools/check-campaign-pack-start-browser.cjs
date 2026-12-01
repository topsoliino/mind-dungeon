// Real browser regression, with an isolated fake account/REST response.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const account='00000000-0000-4000-8000-000000000001';
  const base='mind-dungeon-shadowbound-beta-v08-account-'+account;
  const campaignKey=base+'-rocky-campaign-v1',libraryKey=base+'-question-library-v1';
  const pack={packId:'cross-device-test',title:'Synchronisierter Testpool',questions:[
   {id:'test1',topic:'Lernen',prompt:'Was ist 1+1?',type:'single-choice',choices:['2','3'],correctIndex:0,explanation:'Zwei.'},
   {id:'test2',topic:'Kognition',prompt:'Was ist 2+2?',type:'single-choice',choices:['4','5'],correctIndex:0,explanation:'Vier.'}
  ]};
  const faults=[];page.on('pageerror',e=>{faults.push(e.message);console.error('PAGE ERROR',e.stack);});
  page.on('console',m=>{if(m.type()==='error')console.error('BROWSER',m.text());});
  page.on('dialog',d=>d.accept());
  await page.addInitScript(({account,campaignKey})=>{
   localStorage.setItem('mind-dungeon-beta-auth-v1',JSON.stringify({user:{id:account,email:'regression@example.invalid'},access_token:'test-only',expires_at:Date.now()+86400000}));
   if(!localStorage.getItem(campaignKey))localStorage.setItem(campaignKey,JSON.stringify({
    character:{name:'Previous Hero',classId:'pilgrim',className:'Pilger'},hp:62,level:1,inventory:[{kind:'weapon',id:'blade'}],equipment:{weapon:'blade',rings:[null,null],armor:{}},rockyWorld:{version:1,run:4147,level:2,storey:1,floor:0}
   }));
  },{account,campaignKey});
  await page.route('**/rest/v1/**',async route=>{
   const url=route.request().url();
   await route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'},contentType:'application/json',body:JSON.stringify(url.includes('question_packs?')?[{pack_id:pack.packId,data:pack}]:[])});
  });
  const title='http://127.0.0.1:8765/beta/index.html?menu=1';
  await page.goto(title,{waitUntil:'domcontentloaded'});
  await page.locator('#md-create').waitFor({timeout:60000});
  await page.locator('#md-packs').click();
  await page.getByText('Synchronisierter Testpool',{exact:true}).waitFor();
  await page.locator('[data-pack="1"]').click();
  await page.locator('#md-back').click();
  await page.locator('#md-create').click();
  await page.locator('#md-name').fill('New Synced Hero');
  await page.locator('#md-begin').click();
  await page.waitForURL(/spiel=1/,{timeout:30000});
  const getSave=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),campaignKey);
  const created=await getSave();
  assert.equal(created.character.name,'New Synced Hero');
  assert.equal(created.rockyWorld.level,1);
  assert.equal(created.activePack,pack.packId);
  assert.equal(new URL(page.url()).searchParams.get('run'),String(created.rockyWorld.run));
  try{
   await page.waitForFunction(()=>window.__mindDiagnostics?.isPlaying&&window.__mindDiagnostics?.questions===2,null,{timeout:90000});
   await page.waitForTimeout(1200);
   assert.equal(await page.evaluate(()=>window.AlleyVertical?.enabled),true,'Stair geometry must initialize');
   assert.equal(await page.evaluate(()=>Boolean(window.AlleyGenerator?.levelSites)),true,'Gameplay sites must initialize');
   assert.equal(await page.locator('#modalWrap').getAttribute('data-screen'),'');
   assert.equal(await page.evaluate(()=>window.__mindLastFrameFault??null),null);
  }catch(error){
   console.error('STARTUP FAULT',await page.evaluate(()=>({fault:window.__mindLastFrameFault,modal:document.querySelector('#modalWrap')?.dataset.screen,stage:document.querySelector('[data-stage]')?.textContent,url:location.href})).catch(String));
   throw error;
  }
  assert.equal((await getSave()).character.name,'New Synced Hero');
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).packs[0].packId,libraryKey),pack.packId);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__mindDiagnostics?.isPlaying&&window.__mindDiagnostics?.questions===2,null,{timeout:90000});
  await page.waitForTimeout(900);
  assert.equal(await page.evaluate(()=>window.__mindLastFrameFault??null),null);
  assert.equal((await getSave()).character.name,'New Synced Hero');
  assert.deepEqual(faults,[]);
  console.log('Synchronized deck, replacement character, actual game frames, reload: OK');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
