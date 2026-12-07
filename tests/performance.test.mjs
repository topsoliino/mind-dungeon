import test from 'node:test';
import assert from 'node:assert/strict';
import {ImageCache} from '../src/asset-cache.mjs';
import {frameNode,renderFrame,TransportPool,pulseIndex,sourceVisits,nearViewport} from '../src/render-reuse.mjs';
import {entityAssets} from '../src/game-preload.mjs';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
class Node{
 constructor(tag,attrs={},text){Object.assign(this,{tag,attrs:{...attrs},textContent:text??'',children:[],ownerDocument:{},dataset:{},parentNode:null})}
 get firstElementChild(){return this.children[0]??null}
 get nextElementSibling(){const a=this.parentNode?.children??[];return a[a.indexOf(this)+1]??null}
 getAttribute(k){return this.attrs[k]??null}
 setAttribute(k,v){this.attrs[k]=String(v)}
 removeAttribute(k){delete this.attrs[k]}
 append(...ns){for(const n of ns)this.insertBefore(n,null)}
 insertBefore(n,c){if(n===c)return;n.remove();this.children.splice(c?this.children.indexOf(c):this.children.length,0,n);n.parentNode=this}
 remove(){if(this.parentNode){const a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null}}
}
const el=(tag,attrs,text)=>new Node(tag,attrs,text);
test('HD asset cache prioritizes and deduplicates work, decodes and evicts least recent images',async()=>{
 const images=[],idle=[];class Fake{constructor(){this.naturalWidth=512;this.naturalHeight=512;images.push(this)}set src(url){this.url=url}decode(){this.decoded=true;return Promise.resolve()}}
 const c=new ImageCache({createImage:()=>new Fake(),schedule:fn=>idle.push(fn),limit:2,budget:2*1024*1024,saveData:()=>false});
 const low=c.get('later',3),a=c.get('a',0),same=c.get('a',0),b=c.get('b',1);assert.equal(a,same);assert.deepEqual(images.map(i=>i.url),['a','b']);
 images[0].onload();await a;images[1].onload();await b;while(idle.length)idle.shift()();images[2].onload();await low;assert.equal(c.stats().ready,2);assert.equal(c.stats().decodedBytes,2*1024*1024);assert.ok(images.every(i=>i.decoded));
 const bad=c.get('bad',0);images[3].onerror();assert.equal(await bad,false);assert.equal(c.entries.has('bad'),false);
});
test('retains the same SVG image across changing effect geometry and preserves tool painting',()=>{
 const g=el('g');const frame=(x,extra)=>renderFrame(g,el,(el,g,id)=>{g.append(el('image',{href:'hd.webp','data-layer':'base'}));if(extra)g.append(el('g',{'data-layer':'spark',id},'effect'));g.append(el('circle',{cx:x}))});
 frame(0,false);const base=g.children[0];base.dataset.toolOriginal='hd.webp';base.setAttribute('href','with-tool.webp');for(let i=1;i<200;i++){frame(i,i%3===0);assert.equal(g.children[0],base);assert.equal(base.getAttribute('href'),'with-tool.webp')}
});
test('transport nodes survive 100 frames and remain in the correct military layer',()=>{
 const normal=el('g'),army=el('g'),pool=new TransportPool(el,normal,army,(el,r)=>el('g',{r}),r=>r==='Troll');pool.begin();const a=pool.take('Holz',1,2),b=pool.take('Troll',3,4);pool.end();
 for(let i=0;i<100;i++){pool.begin();assert.equal(pool.take('Holz',i,0),a);pool.end();assert.equal(b.getAttribute('visibility'),'hidden')}pool.begin();assert.equal(pool.take('Troll',0,0),b);pool.end();assert.equal(pool.created,2);assert.equal(army.children[0],b);
});
test('pulse indexes maintain event routing and viewport culling is purely geometric',()=>{
 const n={id:'a',type:'schamanin'},plan={nodes:[{id:'a',at:10}],rewards:[{id:'a',at:20,ritual:true},{id:'a',at:30}],crafts:[]},before=JSON.stringify(plan),idx=pulseIndex(plan,[n]);assert.deepEqual(sourceVisits(idx,n,'hazard'),[plan.rewards[0]]);assert.equal(JSON.stringify(plan),before);assert.equal(nearViewport({x:1000,y:0},{x:0,y:0,w:100,h:100}),false);
});
test('preload manifest points at existing assets, including original HD and animation layers',()=>{
 for(const t of ['urquelle','gehoelz','steinvorkommen','quelleZ','kristallvorkommen','schrank','spiegel2','spiegel3','kupfermine','hauptstrasse','tempel','altar','drachenhort','lichtung','fallgitter','dorffest','naturwunder','ruine','schamanin','wegelagerer','bergkaserne','waldkaserne','gefaengniskaserne','dreschwerk','kornmuehle','saatgutsortierer','backofen','koehlerei']){const urls=entityAssets(t);assert.ok(urls.length,t);for(const uri of urls)assert.ok(existsSync(fileURLToPath(new URL(uri))),uri)}
});
