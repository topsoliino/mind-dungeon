import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceArtFor,createSourceSprite,updateSourceSprite} from '../src/source-art.mjs';
function el(tag,attrs={},text){return {tag,attrs,text,children:[],append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(k,v){this.attrs[k]=v}}}
for(const type of ['quelleZ','gehoelz','steinvorkommen'])test(type+' classic art has exactly one integrated tile and separate activation effects',()=>{
 const art=sourceArtFor(type,1);assert.ok(art.file.endsWith('-classic.webp'));assert.equal(art.integratedTile,true);assert.ok(!art.groundTile);
 const s=createSourceSprite(el,art);const images=s.g.children.filter(n=>n.tag==='image');assert.equal(images.length,1);assert.ok(images[0].attrs.href.endsWith(art.file));assert.equal(images[0].attrs.width,82);assert.equal(images[0].attrs.height,82*art.height/art.width);
 updateSourceSprite(s,.5);assert.ok(s.fx.children.length>0);updateSourceSprite(s,null);assert.equal(s.fx.children.length,0);
});
test('humus retains separate ground tile',()=>{const art=sourceArtFor('humuslager',1),s=createSourceSprite(el,art);assert.equal(s.g.children.filter(n=>n.attrs['data-layer']==='ground-tile').length,1)});
