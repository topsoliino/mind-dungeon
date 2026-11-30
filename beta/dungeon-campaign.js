// Single public entry point and persistent 3D campaign addressing.
(function(root){
 'use strict';
 const marker='rocky-campaign-v1';
 const integer=(value,min,max,fallback)=>Number.isInteger(value)&&value>=min&&value<=max?value:fallback;
 const read=(storage,key)=>{try{return JSON.parse(storage.getItem(key)||'null')}catch{return null}};
 function world(data){
  const w=data?.rockyWorld;
  if(w?.version!==1)return {version:1,run:4147+Math.floor(Math.random()*10),level:1,storey:1,floor:0};
  return {version:1,run:integer(w.run,4147,4156,4147),level:integer(w.level,1,5,1),storey:integer(w.storey,1,4,1),floor:integer(w.floor,0,1,0)};
 }
 function migrate(data,fresh={}){
  if(data?.rockyWorld?.version===1)return {...data};
  // Legacy world coordinates, enemies and dropped loot describe a DIFFERENT
  // map. Preserve character/learning progression, not incompatible geometry.
  const next={...data,...fresh,rockyWorld:world(data),rockyAreas:{},rockySites:{},souls:[],floor:1};
  for(const key of ['solved','questionReview','questionSeen','questionCount','bones','rubies'])if(data[key]!==undefined)next[key]=data[key];
  for(const key of ['x','y','fall','floorEnemies','deathRecap','bossActors','bossBattle','startHammerTaken','startWeaponsTaken','underpass','opened','gates','access','floorArchives'])delete next[key];
  return next;
 }
 function menuURL(base){return new URL('beta/index.html',base);}
 function playURL(base,data){
  const w=world(data),url=menuURL(base);
  for(const [k,v] of Object.entries({spiel:'1',szene:'gasse',modus:'generator',region:'rocky-coast',run:w.run,level:w.level,storey:w.storey}))url.searchParams.set(k,String(v));
  return url;
 }
 function matches(w,prison){return w?.version===1&&w.run===prison.runSeed&&w.level===prison.level&&w.storey===prison.storey;}
 const api={marker,read,world,migrate,menuURL,playURL,matches};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DungeonCampaign=api;
})(typeof window==='undefined'?globalThis:window);
