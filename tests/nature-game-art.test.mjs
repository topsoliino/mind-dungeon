import test from 'node:test';
import assert from 'node:assert/strict';
import {NATURE_GAME_ART,readyNatureArt,natureRequirements,activeNatureArt,applyNatureArt} from '../src/nature-game-art.mjs?v=154';
import {gameSourceArt,createGameSource,updateGameSource} from '../src/entity-art.mjs';
import {entityAssets} from '../src/game-preload.mjs';
import {access} from 'node:fs/promises';
const el=(tag,attrs={})=>({tag,attrs,children:[],append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},setAttribute(k,v){this.attrs[k]=v}});
test('committed well is shared in game views and legacy remains available',async()=>{
 const art=gameSourceArt('urquelle'),legacy=gameSourceArt('urquelle',1,{legacyOnly:true});
 assert.equal(art.path,'redesign/urquelle-v1.webp');assert.equal(legacy.file,'urbrunnen.webp');
 for(const width of [78,120,200]){const s=createGameSource(el,art,{width,bottom:47});const img=s.g.children.find(n=>n.tag==='image');assert.ok(img.attrs.href.endsWith(art.path));await access(new URL(img.attrs.href));assert.equal(img.attrs.width,width);updateGameSource(s,.5);assert.ok(s.fx.children.length>0);updateGameSource(s,null);assert.equal(s.fx.children.length,0)}
 assert.ok(entityAssets('urquelle').some(url=>url.endsWith(art.path)));
});
test('published sets activate immediately and each required file exists',async()=>{
 for(const type of ['gehoelz','steinvorkommen','quelleZ','kristallvorkommen']){const c=NATURE_GAME_ART[type],req=natureRequirements(c),sizes=Object.fromEntries(req.map(([p,width,height])=>[p,{width,height}]));assert.equal(readyNatureArt(c,sizes),true);for(const [p] of req){const missing={...sizes};delete missing[p];assert.equal(readyNatureArt(c,missing),false)}assert.equal(activeNatureArt(type),c);const legacy={file:'old.webp',effect:'wood'};assert.equal(applyNatureArt(type,legacy).path,c.path);assert.equal(applyNatureArt(type,legacy,{legacyOnly:true}),legacy);assert.equal(gameSourceArt(type).path,c.path);for(const [path] of req)await access(new URL('../assets/memento/agrar/'+path,import.meta.url));assert.ok(entityAssets(type).some(url=>url.endsWith(c.path)))}
});
