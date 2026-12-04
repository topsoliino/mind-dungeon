import test from 'node:test';
import assert from 'node:assert/strict';
import {createWheel,updateWheel,WHEEL_SPECS,seedCrankPosition,SEED_CRANK_CUT} from '../src/wheel-art.mjs';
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
  updateFarmSprite(s,null);assert.equal(s.wheel.masked.attrs.opacity,type==='saatgutsortierer'?1:0);assert.equal(rotor.attrs.transform,'rotate(0)');updateFarmSprite(s,.5,true);assert.equal(s.wheel.masked.attrs.opacity,type==='saatgutsortierer'?1:0);
 });
}
test('Komposter reuses approved humus motif and tile, keeps its own recipe',()=>{const s=createFarmSprite(el,'komposter'),all=walk(s.g);assert.ok(all.some(n=>n.tag==='image'&&n.attrs.href.endsWith('/'+NATURAL_SOURCE_ART.humuslager.file)));assert.equal(all.filter(n=>n.tag==='image').length,1);assert.ok(NATURAL_SOURCE_ART.humuslager.integratedTile);assert.equal(all.some(n=>n.attrs['data-layer']==='ground-tile'),false);assert.equal(s.w,82);assert.equal(TYPES.komposter.farmRecipe.outputs.Humus,1);updateFarmSprite(s,.5);assert.ok(s.fx.children.length>0);updateFarmSprite(s,null);assert.equal(s.fx.children.length,0)});
test('display renames preserve original ids, stocks and draft ledger',()=>{assert.equal(TYPES.humuslager.name,'Humusvorrat');assert.equal(NATURAL_SOURCE_ART.humuslager.name,'Humusvorrat');assert.equal(TYPES.saatgutsortierer.name,'Saatgutreiniger');let g=freshGuild();g.entities.push({id:'s',type:'saatgutsortierer',lane:1,depth:1,stock:{Getreide:3}},{id:'h',type:'humuslager',lane:2,depth:1,remaining:5,stock:{Humus:2}});g=normalizeGuild(g);assert.equal(g.entities[1].type,'saatgutsortierer');assert.equal(g.entities[1].stock.Getreide,3);assert.equal(g.entities[2].remaining,5);assert.equal(g.draftTaken.humuslager,1)});

test('seed cleaner old crank cutout, single moving grip and phase-locked arm',()=>{
 const s=createFarmSprite(el,'saatgutsortierer'),all=walk(s.g),old=all.find(n=>n.attrs['data-layer']==='seed-cleaner-static'),grips=all.filter(n=>n.attrs['data-layer']==='seed-crank-handle');
 assert.ok(old);assert.equal(grips.length,1);assert.ok(walk(old).some(n=>n.tag==='path'&&n.attrs.d===SEED_CRANK_CUT));assert.ok(walk(old).some(n=>n.tag==='image'&&n.attrs.mask));
 const grip=grips[0],start=grip.attrs.transform;
 for(const t of [.125,.25,.375,.5,.625,.75,.875,1]){
  updateFarmSprite(s,t);const a=720*t*t*(3-2*t),p=seedCrankPosition(a),actual=grip.attrs.transform;
  assert.equal(actual,'translate('+p.x+' '+p.y+')');assert.equal(s.wheel.rotor.attrs.transform,'rotate('+a+')');assert.equal(s.wheel.masked.attrs.opacity,1);
 }
 updateFarmSprite(s,.25);assert.notEqual(grip.attrs.transform,start);
 updateFarmSprite(s,null);assert.equal(grip.attrs.transform,start);updateFarmSprite(s,.25,true);assert.equal(grip.attrs.transform,start);
});

for(const type of ['dreschwerk','saatgutsortierer','kornmuehle','backofen'])test(type+' character sprite and reset',()=>{const s=createFarmSprite(el,type),all=walk(s.g);assert.equal(s.art.width,320);assert.ok(all.some(n=>n.tag==='image'&&n.attrs.href.endsWith(type+'-character.webp')));updateFarmSprite(s,.5);assert.ok(s.fx.children.length>0);const snapshot=JSON.stringify(s.fx.children);updateFarmSprite(s,.2);updateFarmSprite(s,.5);assert.equal(JSON.stringify(s.fx.children),snapshot);updateFarmSprite(s,.5,false,false);assert.equal(s.fx.children.filter(n=>n.attrs['data-particle']).length,0);updateFarmSprite(s,null);assert.equal(s.fx.children.length,0)});
