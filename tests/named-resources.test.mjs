import test from 'node:test';
import assert from 'node:assert/strict';
import {freshGuild,normalizeGuild,RESOURCE_TYPES,TYPES,draftOffers,urnState,connectPorts,recordAnswer} from '../src/guild-model.mjs';
import {produce} from '../src/production.mjs';
test('legacy aliases migrate without loss or double conversion',()=>{
 const g=freshGuild();g.schema=8;g.resources={X:4,Wasser:2,Y:3,Z:1};g.entities.push({id:'c',type:'schrank',lane:1,depth:1,stock:{X:5,Wasser:2,Y:4,Z:6,'Ähren':3,Humus:2}});
 const n=normalizeGuild(g);assert.equal(n.schema,9);assert.deepEqual(n.resources,{Wasser:6,Flachs:3,Lehm:1});assert.deepEqual(n.entities[1].stock,{Wasser:7,Flachs:4,Lehm:6,'Ähren':3,Humus:2});assert.deepEqual(normalizeGuild(n),n);assert.ok(!['X','Y','Z'].some(r=>RESOURCE_TYPES.includes(r)));
});
test('retired entities never appear in drafts, existing instances survive',()=>{
 let g=freshGuild();g.rank=8;g.draftCredits=1;g.deckChanges={komposter:{amount:100},acker:{amount:100}};
 for(let i=0;i<100;i++){g.seed=i;assert.ok(!draftOffers(g).some(t=>t==='komposter'||t==='acker'))}
 assert.ok(!urnState(g).some(e=>e.type==='komposter'||e.type==='acker'));g.entities.push({id:'k',type:'komposter',lane:1,depth:1,stock:{X:2,Stroh:3}});const n=normalizeGuild(g);assert.equal(n.entities[1].type,'komposter');assert.equal(n.entities[1].stock.Wasser,2);assert.equal(n.entities[1].stock.Stroh,3);
});
for(const [type,resource] of [['quelleX','Ähren'],['quelleY','Flachs'],['quelleZ','Lehm'],['gehoelz','Rohholz'],['steinvorkommen','Feldstein'],['humuslager','Humus']])test(type+' produces only '+resource,()=>{
 let g=freshGuild();g.entities.push({id:'s',type,lane:1,depth:1,remaining:1,stock:{}});g=connectPorts(g,'origin','out',0,'s','out',1);const r=produce(g);const s=r.guild.entities[1];assert.equal(TYPES[type].resource,resource);assert.deepEqual(s.stock,{[resource]:1});assert.equal(s.remaining,0);assert.deepEqual(produce(r.guild).guild.entities[1].stock,s.stock);
});
test('correct answer creates named water only',()=>{const r=recordAnswer(freshGuild(),{},'q',true);assert.equal(r.guild.resources.Wasser,1);assert.equal(r.guild.resources.X,undefined)});
