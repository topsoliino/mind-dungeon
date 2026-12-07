// Image downloads and decode are shared, bounded and never part of game rules.
const idle=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:1500}):setTimeout(fn,80);
export class ImageCache {
 constructor({createImage=()=>new Image(),schedule=idle,limit=3,budget=48*1024*1024,saveData=()=>globalThis.navigator?.connection?.saveData===true}={}){Object.assign(this,{createImage,schedule,limit,budget,saveData,entries:new Map(),active:0,activeSpeculative:0,bytes:0,scheduled:false,clock:0,loaded:0,failed:0})}
 warm(urls,priority=1){return Promise.all([...new Set(urls.filter(Boolean))].map(url=>this.get(url,priority)))}
 get(url,priority=1){
  if(this.saveData()&&priority>1)return Promise.resolve(false);
  let e=this.entries.get(url);
  if(e){e.used=++this.clock;if(e.status==='queued')e.priority=Math.min(e.priority,priority);this.pump();return e.promise}
  e={url,priority,status:'queued',used:++this.clock,bytes:0};e.promise=new Promise(resolve=>e.resolve=resolve);this.entries.set(url,e);this.pump();return e.promise;
 }
 pump(){
  while(this.active<this.limit){const next=[...this.entries.values()].filter(e=>e.status==='queued').sort((a,b)=>a.priority-b.priority||a.used-b.used)[0];if(!next)return;
   if(next.priority>1){if(this.activeSpeculative>=1)return;if(!this.scheduled){this.scheduled=true;this.schedule(()=>{this.scheduled=false;this.runIdle()})}return}
   this.load(next);
  }
 }
 runIdle(){if(this.active<this.limit){const next=[...this.entries.values()].filter(e=>e.status==='queued').sort((a,b)=>a.priority-b.priority||a.used-b.used)[0];if(next&&(next.priority<=1||this.activeSpeculative<1))this.load(next)}this.pump()}
 load(e){
  e.status='loading';e.speculative=e.priority>1;if(e.speculative)this.activeSpeculative++;this.active++;let image;try{image=this.createImage()}catch{this.finish(e,false);return}
  e.image=image;let finished=false;const finish=ok=>{if(finished)return;finished=true;clearTimeout(timer);image.onload=image.onerror=null;this.finish(e,ok)};
  const timer=setTimeout(()=>finish(false),12000);
  image.onload=()=>{try{Promise.resolve(image.decode?.()).then(()=>finish(true),()=>finish(true))}catch{finish(true)}};
  image.onerror=()=>finish(false);try{image.decoding='async';image.fetchPriority=e.priority===0?'high':e.priority>1?'low':'auto';image.src=e.url}catch{finish(false)}
 }
 finish(e,ok){this.active--;if(e.speculative)this.activeSpeculative--;e.status=ok?'ready':'failed';if(ok){this.loaded++;e.bytes=Math.max(1,(e.image.naturalWidth||1)*(e.image.naturalHeight||1)*4);this.bytes+=e.bytes}else{this.failed++;this.entries.delete(e.url)}e.resolve(ok);e.resolve=null;this.trim();this.pump()}
 trim(){while(this.bytes>this.budget){const e=[...this.entries.values()].filter(e=>e.status==='ready').sort((a,b)=>a.used-b.used)[0];if(!e)break;this.entries.delete(e.url);this.bytes-=e.bytes;e.image=null}}
 stats(){return {ready:[...this.entries.values()].filter(e=>e.status==='ready').length,queued:[...this.entries.values()].filter(e=>e.status==='queued').length,active:this.active,decodedBytes:this.bytes,loaded:this.loaded,failed:this.failed}}
}
export const imageCache=new ImageCache();
