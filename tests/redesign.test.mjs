import test from 'node:test';
import assert from 'node:assert/strict';
import {auditEntries} from '../src/visual-audit-model.mjs';
import {redesignEntries,REDESIGN_CANDIDATES,candidateLayout,normalizeDecision,matchesFilter,NATURE_PHASE} from '../src/redesign-model.mjs';
test('every active audit type appears once; candidate count is not inflated by concepts',()=>{
 const rows=redesignEntries(auditEntries());assert.equal(rows.length,new Set(rows.map(e=>e.type)).size);
 assert.equal(rows.filter(e=>e.group==='redesign').length,7);assert.equal(rows.filter(e=>e.group==='adjust').length,12);assert.equal(rows.filter(e=>e.group==='reference').length,5);assert.equal(rows.filter(e=>e.group==='new').length,2);
 assert.equal(rows.filter(e=>matchesFilter(e,'candidate')).length,Object.keys(REDESIGN_CANDIDATES).length);
});
test('native master metadata and shared anchor',()=>{for(const c of Object.values(REDESIGN_CANDIDATES)){assert.ok(c.width>=1024&&c.alpha&&c.path.startsWith('redesign/'));const p=candidateLayout(c);assert.ok(Math.abs(p.y+p.height*c.foot-47)<1e-8);assert.ok(p.width<=120&&p.height<=118)}assert.equal(normalizeDecision('anything'),'open')});

test('phase 04.2 includes exactly five existing types and four tool sites',()=>{
 const rows=redesignEntries(auditEntries()).filter(e=>matchesFilter(e,'nature'));
 assert.deepEqual(rows.map(e=>e.type).sort(),['gehoelz','kristallvorkommen','kupfermine','quelleZ','steinvorkommen']);
 assert.equal(Object.values(NATURE_PHASE).filter(e=>e.tool).length,4);
 assert.equal(NATURE_PHASE.quelleZ.tool,null);
});
