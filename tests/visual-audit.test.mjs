import test from 'node:test';
import assert from 'node:assert/strict';
import {urnState} from '../src/guild-model.mjs?v=138';
import {auditEntries,AUDIT_DIMENSIONS,normalizeReview,reviewComplete,matchesAuditFilter} from '../src/visual-audit-model.mjs';
test('audit covers default level I urn and special entities without retired concepts',()=>{
 const rows=auditEntries(),types=rows.map(e=>e.type);
 assert.equal(new Set(types).size,types.length);
 for(const type of ['urquelle','fischgrund','kriegsfeld',...urnState({level:1}).map(e=>e.type)])assert.ok(types.includes(type),type);
 for(const type of ['acker','komposter','saegewerk','steinbruch','steinmetz'])assert.ok(!types.includes(type),type);
 assert.ok(rows.find(e=>e.type==='urquelle').illustrated);
 assert.equal(rows.find(e=>e.type==='kriegsfeld').illustrated,false);
});
test('reviews stay unscored by default and reject invalid ratings',()=>{
 assert.deepEqual(normalizeReview({scores:{style:4,palette:7,light:'3'},decision:'bad',notes:'x'}),{scores:{style:4},decision:'',notes:'x'});
 assert.equal(reviewComplete({}),false);
 const scores=Object.fromEntries(AUDIT_DIMENSIONS.map(([key])=>[key,3]));
 assert.equal(reviewComplete({scores}),true);
 assert.equal(matchesAuditFilter({illustrated:true},{scores,decision:'adjust'},'revise'),true);
 assert.equal(matchesAuditFilter({illustrated:true},{scores},'open'),false);
 assert.equal(matchesAuditFilter({illustrated:false},{},'missing'),true);
});
