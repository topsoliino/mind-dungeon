import test from 'node:test';
import assert from 'node:assert/strict';
import {FOREST_ART,FOREST_LEAF_ORIGINS,forestWind,createForestSprite,updateForestSprite} from '../src/forest-motion.mjs';
function el(tag,attrs={},text){return {tag,attrs,text,children:[],append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},setAttribute(k,v){this.attrs[k]=v}}}
const walk=n=>[n,...n.children.flatMap(walk)];
test('mixed woodland references transparent illustration and padded local wind map',()=>{
 const s=createForestSprite(el);assert.equal(s.a.motion,'forest');assert.equal(s.a.displayScale,.86);assert.equal(s.a.width,320);assert.equal(s.a.height,355);assert.equal(s.a.integratedTile,true);assert.equal(s.a.file,'gehoelz-compact061.webp');assert.ok(s.image.attrs.href.endsWith(s.a.file));
 const filter=walk(s.g).find(n=>n.tag==='filter'),map=walk(s.g).find(n=>n.tag==='feImage');assert.equal(filter.attrs.width,336);assert.equal(filter.attrs.height,371);assert.equal(map.attrs.width,336);assert.equal(map.attrs.height,371);assert.ok(map.attrs.href.endsWith(s.a.windFile));assert.equal(s.displacement.attrs.in2,'windMap');
});
test('wind gently reverses and returns to exact rest',()=>{
 assert.equal(forestWind(null),0);assert.equal(forestWind(0),0);assert.equal(forestWind(1),0);assert.equal(forestWind(.45,true),0);const samples=Array.from({length:101},(_,i)=>forestWind(i/100));assert.ok(samples.some(x=>x>3));assert.ok(samples.some(x=>x< -3));assert.ok(samples.every(x=>Math.abs(x)<=7.6));
});
test('leaves fall only during activation; trajectories deterministic; entire tile remains fixed',()=>{
 const s=createForestSprite(el),transform=s.local.attrs.transform;updateForestSprite(s,null);assert.equal(s.fx.children.length,0);assert.equal(s.image.attrs.filter,'none');updateForestSprite(s,.43);assert.ok(s.fx.children.length>0);assert.ok(s.fx.children.length<=13);assert.ok(s.fx.children.every(n=>n.attrs['data-particle']==='green-leaf'));const frame=JSON.stringify(s.fx.children);updateForestSprite(s,.68);updateForestSprite(s,.43);assert.equal(JSON.stringify(s.fx.children),frame);assert.equal(s.local.attrs.transform,transform);updateForestSprite(s,1);assert.equal(s.fx.children.length,0);assert.equal(s.image.attrs.filter,'none');updateForestSprite(s,null);assert.equal(s.displacement.attrs.scale,0);
});
test('particle switch leaves crown animation enabled and reduced motion disables displacement',()=>{
 const s=createForestSprite(el);updateForestSprite(s,.21,{showParticles:false});assert.equal(s.fx.children.length,0);assert.ok(Math.abs(s.displacement.attrs.scale)>1);assert.ok(s.image.attrs.filter.startsWith('url('));updateForestSprite(s,.43,{reduced:true});assert.equal(s.displacement.attrs.scale,0);assert.equal(s.image.attrs.filter,'none');assert.ok(s.fx.children.length<=5);
});
test('origins are distributed across oak and birch crowns, not beyond tile',()=>{
 assert.equal(FOREST_LEAF_ORIGINS.length,13);assert.ok(FOREST_LEAF_ORIGINS.every(([x,y])=>x>=0&&x<=320&&y>=0&&y<150));assert.ok(FOREST_LEAF_ORIGINS.some(([x])=>x<50));assert.ok(FOREST_LEAF_ORIGINS.some(([x])=>x>270));
});
