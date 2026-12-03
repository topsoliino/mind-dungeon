import test from 'node:test';
import assert from 'node:assert/strict';
import {createWheel,updateWheel,WHEEL_SPECS} from '../src/wheel-art.mjs';
import {createFarmSprite,updateFarmSprite,FARM_ART} from '../src/farm-art.mjs';
import {TYPES,normalizeGuild,freshGuild} from '../src/guild-model.mjs';
import {NATURAL_SOURCE_ART} from '../src/source-art.mjs';
function el(tag,attrs={},text){return {tag,attrs,text,children:[],append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},setAttribute(k,v){this.attrs[k]=v}}}
const walk=n=>[n,...n.children.flatMap(walk)];
for(const type of Object.keys(WHEEL_SPECS)){
 test(type+' isolated fixed-axis wheel never rotates raster or frame',()=>{
  const s=createFarmSprite(el,type),all=walk(s.g),staticLayer=all.find(n=>n.attrs['data-layer']==='wheel-static-mask'),rotor=all.find(n=>n.attrs['data-layer']==='wheel-rotor');
  assert.ok(staticLayer&&rotor);assert.equal(walk(rotor).some(n=>n.tag==='image'),false);assert.equal(walk(staticLayer).some(n=>n.tag==='image'),false);
  const position=staticLayer.attrs.transform;for(const t of [0,.1,.25,.5,.75,.9,1]){updateFarmSprite(s,t);assert.equal(staticLayer.attrs.transform,position);assert.ok(/^rotate\([\d.]+\)$/.test(rotor.attrs.transform))}
  updateFarmSprite(s,null);assert.equal(s.wheel.masked.attrs.opacity,0);assert.equal(rotor.attrs.transform,'rotate(0)');updateFarmSprite(s,.5,true);assert.equal(s.wheel.masked.attrs.opacity,0);
 });
}
test('Komposter reuses approved humus motif and tile, keeps its own recipe',()=>{const s=createFarmSprite(el,'komposter'),all=walk(s.g);assert.ok(all.some(n=>n.tag==='image'&&n.attrs.href.endsWith('/humuslager.webp')));assert.ok(all.some(n=>n.attrs['data-layer']==='ground-tile'));assert.equal(TYPES.komposter.farmRecipe.outputs.Humus,1);updateFarmSprite(s,.5);assert.ok(s.fx.children.length>0);updateFarmSprite(s,null);assert.equal(s.fx.children.length,0)});
test('display renames preserve original ids, stocks and draft ledger',()=>{assert.equal(TYPES.humuslager.name,'Humusvorrat');assert.equal(NATURAL_SOURCE_ART.humuslager.name,'Humusvorrat');assert.equal(TYPES.saatgutsortierer.name,'Saatgutreiniger');let g=freshGuild();g.entities.push({id:'s',type:'saatgutsortierer',lane:1,depth:1,stock:{Getreide:3}},{id:'h',type:'humuslager',lane:2,depth:1,remaining:5,stock:{Humus:2}});g=normalizeGuild(g);assert.equal(g.entities[1].type,'saatgutsortierer');assert.equal(g.entities[1].stock.Getreide,3);assert.equal(g.entities[2].remaining,5);assert.equal(g.draftTaken.humuslager,1)});
