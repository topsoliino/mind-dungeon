import test from 'node:test';
import assert from 'node:assert/strict';
import {CONCEPTS,CONCEPT_BY_TYPE,MASTER_SHEET,LAYOUTS,cropBox,candidatePlacement} from '../src/master-concept-model.mjs';
test('six unique master crops cover a 3×2 sheet',()=>{
 assert.equal(CONCEPTS.length,6);
 assert.equal(new Set(CONCEPTS.map(a=>a.type)).size,6);
 assert.equal(new Set(CONCEPTS.map(a=>a.col+':'+a.row)).size,6);
 for(const a of CONCEPTS){const b=cropBox(a);assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=MASTER_SHEET.width&&b.y+b.h<=MASTER_SHEET.height);const p=candidatePlacement(a);assert.ok(Math.abs(p.y+a.foot/512*p.height-47)<1e-10)}
});
test('both 3×3 study presets include all six candidate entities plus three existing types',()=>{
 for(const layout of Object.values(LAYOUTS)){assert.equal(layout.length,9);assert.equal(new Set(layout).size,9);assert.equal(layout.filter(t=>CONCEPT_BY_TYPE[t]).length,6)}
});
