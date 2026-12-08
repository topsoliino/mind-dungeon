import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {unitSpec} from '../src/strategy/art.mjs';
import {TYPES} from '../src/strategy/engine.mjs';
test('all visible ranks have independent vector miniatures',()=>{const ranks=Object.keys(TYPES),specs=ranks.map(r=>JSON.stringify(unitSpec(r)));assert.equal(new Set(specs).size,12);for(const r of ranks)assert.ok(unitSpec(r).length>=4)});
test('unknown unit artwork is rank independent',()=>{assert.deepEqual(unitSpec(null),unitSpec('hidden'));assert.deepEqual(unitSpec('bad'),unitSpec('hidden'));for(const r of Object.keys(TYPES))assert.notDeepEqual(unitSpec(r),unitSpec('hidden'))});
test('battle renderer receives only publicly visible rank',async()=>{const ui=await readFile(new URL('../src/strategy/ui.mjs',import.meta.url),'utf8');assert.ok(ui.includes('unitArt(show?p.rank:null)'));assert.ok(ui.includes("const show=p.side==='blue'||p.known"))});
test('style resources present',async()=>{for(const path of ['paper.svg','wash.svg','water.svg'])assert.ok((await readFile(new URL('../assets/painted/'+path,import.meta.url),'utf8')).startsWith('<svg'))});
