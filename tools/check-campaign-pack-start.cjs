// Reproduce a second device's imported pack and the title-page beforeunload
// race using the real game functions. No production account is contacted.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('beta/index.html','utf8');
function extract(a,b){const x=html.indexOf(a),y=html.indexOf(b,x);assert(x>=0&&y>x);return html.slice(x,y);}
const persistCode=extract('let mdNavigatingToNewCharacter=false,deathPending=false;function persist()', 'setInterval(()=>{persist()},12000);');
const saveCode=extract('function saveRun(data){','let storedCampaign=');
const cacheCode=extract('function cacheQuestionLibrary(','const packLibrary=new Map();');
const startCode=extract('function startCampaign(data){','function writeAndReload(');
const syncCode=extract('function setPackList(packs){','async function removePack(');
const fixture=new Function('assert',`
const records=new Map(),storage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
const localStorage=storage,sessionStorage=storage,sourceSaveKey='test',campaignKey='campaign',saveStorageKey=campaignKey,packCacheKey='library',rockyRunKey='continuation';
const publicMenu=true,hasSavedHero=true,coopRoom=null,testRun=false,accountId='account',mdSession={user:{id:accountId}};
const DEFAULT_PACK='default',deck={packId:'synced',title:'Second device',questions:[{id:'q1'}]},packLibrary=new Map();
let storedCampaign={character:{name:'Old'},rockyWorld:{version:1,run:4147,level:3,storey:1},activePack:DEFAULT_PACK,packs:[]},legacySave=null,save={...storedCampaign,runs:[]};
let modalType='title',alerted=null,nav=null,used=null;
const campaignAPI={migrate:(d,f)=>({...f,...d,rockyWorld:d.rockyWorld??{version:1,run:4152,level:1,storey:1}}),playURL:(_,d)=>({href:'play?run='+d.rockyWorld.run+'&level='+d.rockyWorld.level})};
const run={freshRun:()=>({floor:1,solved:{}}),freshSeed:()=>123,validatePack:x=>x},document={baseURI:'test'},mdCreator=()=>{throw Error('unexpected creator')},alert=m=>{alerted=m;};
const usePack=p=>{used=p;},mdRest=async()=>[{pack_id:'synced',data:deck}],writeAndReload=()=>{throw Error('unexpected reload')};
const console={warn(){}};
const location={assign(url){nav=url;persist();}};
${saveCode}
${cacheCode}
${persistCode}
${startCode}
${syncCode}
return (async()=>{
 await syncAccountPacks();assert.equal(save.packs.length,1);assert.equal(JSON.parse(storage.getItem(packCacheKey)).packs[0].packId,'synced');
 save.activePack='synced';persist();
 startCampaign({character:{name:'New'},activePack:save.activePack,packs:save.packs});
 const after=JSON.parse(storage.getItem(campaignKey));assert.equal(after.character.name,'New');
 assert.equal(after.rockyWorld.run,4152);assert.equal(after.activePack,'synced');assert.equal(after.packs,undefined);
 assert.equal(JSON.parse(storage.getItem(packCacheKey)).packs[0].packId,'synced');
 assert.equal(nav,'play?run=4152&level=1');assert.equal(alerted,null);
 await syncAccountPacks();assert.equal(JSON.parse(storage.getItem(campaignKey)).character.name,'New');
 return true;
})();
`);
fixture(assert).then(()=>console.log('Account pack sync, new character, beforeunload and late-sync race: OK')).catch(e=>{console.error(e);process.exitCode=1;});
