const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const equal=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
export function progressDelta(previous,next){
 const out=[];function diff(a,b,path){if(a===b)return;if(object(a)&&object(b)){for(const k of Object.keys(a))if(!Object.hasOwn(b,k))out.push({op:'remove',path:[...path,k]});for(const k of Object.keys(b)){if(b[k]===undefined){if(Object.hasOwn(a,k))out.push({op:'remove',path:[...path,k]});continue}if(!Object.hasOwn(a,k))out.push({op:'set',path:[...path,k],value:b[k]});else diff(a[k],b[k],[...path,k])}}else if(!equal(a,b))out.push({op:'set',path,value:b})}diff(previous??{},next??{},[]);return out
}
export function cacheKey(user,id){return JSON.stringify([user,id])}
export class PackCache{
 constructor(indexed=globalThis.indexedDB){this.indexed=indexed;this.memory=new Map();this.dbPromise=null}
 db(){if(!this.indexed)return Promise.resolve(null);if(!this.dbPromise)this.dbPromise=new Promise(resolve=>{try{const req=this.indexed.open('memento-pack-cache-v1',1);req.onupgradeneeded=()=>{req.result.createObjectStore('packs',{keyPath:'key'})};req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result)};req.onerror=req.onblocked=()=>resolve(null)}catch{resolve(null)}});return this.dbPromise}
 async io(mode,fn){try{const db=await this.db();if(!db)return undefined;return await new Promise(resolve=>{const t=db.transaction('packs',mode),store=t.objectStore('packs');let val;const req=fn(store);if(req)req.onsuccess=()=>{val=req.result};t.oncomplete=()=>resolve(val);t.onerror=t.onabort=()=>resolve(undefined)})}catch{return undefined}}
 async get(user,id,version){const key=cacheKey(user,id),row=this.memory.get(key)??await this.io('readonly',s=>s.get(key));if(row?.version===version&&row.data)return {pack_id:id,data:row.data,content_version:version};return null}
 async put(user,row){if(!row.content_version||!row.data)return;const value={key:cacheKey(user,row.pack_id),user,id:row.pack_id,version:row.content_version,data:row.data};this.memory.set(value.key,value);await this.io('readwrite',s=>s.put(value))}
 async clearUser(user){if(!user)return;for(const [k,v] of this.memory)if(v.user===user)this.memory.delete(k);await this.io('readwrite',s=>{const req=s.openCursor();req.onsuccess=()=>{const c=req.result;if(c){if(c.value.user===user)c.delete();c.continue()}};return null})}
 async prune(user,ids){const keep=new Set(ids);for(const [k,v] of this.memory)if(v.user===user&&!keep.has(v.id))this.memory.delete(k);await this.io('readwrite',s=>{const req=s.openCursor();req.onsuccess=()=>{const c=req.result;if(c){if(c.value.user===user&&!keep.has(c.value.id))c.delete();c.continue()}};return null})}
}
export function messageCursor(row){return row?{created_at:row.created_at,id:row.id}:null}
export function mergeMessages(...lists){return [...new Map(lists.flat().map(x=>[x.id,x])).values()].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id))}
