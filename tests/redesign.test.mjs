import test from 'node:test';
import assert from 'node:assert/strict';
import {auditEntries} from '../src/visual-audit-model.mjs';
import {redesignEntries,REDESIGN_CANDIDATES,candidateLayout,normalizeDecision,matchesFilter,NATURE_PHASE,REDESIGN_PENDING,candidatePath,readyPair,requiredCandidatePaths} from '../src/redesign-model.mjs';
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

test('04.2b only counts a complete versioned candidate pair',()=>{
 const c=REDESIGN_PENDING.steinvorkommen,sz={width:1536,height:1024};
 assert.equal(candidatePath(c,'base'),c.path);assert.equal(candidatePath(c,'tool'),c.toolPath);
 assert.equal(readyPair(c,{[c.path]:sz}),false);
 assert.equal(readyPair(c,{[c.path]:sz,[c.toolPath]:{width:1024,height:1024}}),false);
 assert.equal(readyPair(c,{[c.path]:sz,[c.toolPath]:sz}),true);
 assert.equal(redesignEntries(auditEntries()).find(e=>e.type==='steinvorkommen').candidate,null);
 const rows=redesignEntries(auditEntries(),{steinvorkommen:true});
 assert.equal(rows.filter(e=>matchesFilter(e,'stone')).length,1);
 assert.equal(rows.find(e=>e.type==='steinvorkommen').candidate,c);
});

test('04.2c accepts exactly one native versioned clay candidate, without tool state',()=>{
 const c=REDESIGN_PENDING.quelleZ,sz={width:1536,height:1024};
 assert.deepEqual(requiredCandidatePaths(c),[c.path]);assert.equal(candidatePath(c,'tool'),null);
 assert.equal(readyPair(c,{}),false);assert.equal(readyPair(c,{[c.path]:{width:1024,height:1024}}),false);
 assert.equal(readyPair(c,{[c.path]:sz}),true);
 assert.equal(redesignEntries(auditEntries()).find(e=>e.type==='quelleZ').candidate,null);
 const rows=redesignEntries(auditEntries(),{quelleZ:true});assert.equal(rows.filter(e=>matchesFilter(e,'clay')).length,1);
 assert.equal(rows.find(e=>e.type==='quelleZ').candidate,c);
 assert.equal(requiredCandidatePaths(REDESIGN_PENDING.steinvorkommen).length,2);
});

test('04.2d requires both matching crystal artwork states and filters only the crystal site',()=>{
 const c=REDESIGN_PENDING.kristallvorkommen,sz={width:1536,height:1024};
 assert.equal(NATURE_PHASE.kristallvorkommen.tool,'Angel');
 assert.equal(candidatePath(c,'tool'),c.toolPath);
 assert.equal(readyPair(c,{[c.path]:sz}),false);
 assert.equal(readyPair(c,{[c.path]:sz,[c.toolPath]:{width:1024,height:1024}}),false);
 assert.equal(readyPair(c,{[c.path]:sz,[c.toolPath]:sz}),true);
 assert.equal(redesignEntries(auditEntries()).find(e=>e.type==='kristallvorkommen').candidate,null);
 const rows=redesignEntries(auditEntries(),{kristallvorkommen:true}).filter(e=>matchesFilter(e,'crystal'));
 assert.equal(rows.length,1);assert.equal(rows[0].candidate,c);
});


test('04.2e requires both matching copper artwork states; a tool-only draft cannot activate',()=>{
 const c=REDESIGN_PENDING.kupfermine,sz={width:1536,height:1024};
 assert.equal(candidatePath(c,'tool'),c.toolPath);
 assert.equal(readyPair(c,{[c.toolPath]:sz}),false);
 assert.equal(readyPair(c,{[c.path]:sz,[c.toolPath]:sz}),true);
 assert.equal(redesignEntries(auditEntries()).find(e=>e.type==='kupfermine').candidate,null);
 assert.equal(redesignEntries(auditEntries(),{kupfermine:true}).filter(e=>matchesFilter(e,'copper')).length,1);
});
