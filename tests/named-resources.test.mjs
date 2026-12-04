import test from 'node:test';
import assert from 'node:assert/strict';
import {freshGuild,normalizeGuild,RESOURCE_TYPES,TYPES,draftOffers,urnState,connectPorts,recordAnswer} from '../src/guild-model.mjs';
import {produce} from '../src/production.mjs';
test('legacy aliases migrate without loss or double conversion',()=>{
 const g=freshGuild();g.schema=8;g.resources={X:4,Wasser:2,Y:3,Z:1};g.entities.push({id:'c',type:'schrank',lane:1,depth:1,stock:{X:5,Wasser:2,Y:4,Z:6,'Ähren':3,Humus:2}});
 const n=normalizeGuild(g);assert.equal(n.schema,13);assert.deepEqual(n.resources,{Wasser:6,Flachs:3,Lehm:1});assert.deepEqual(n.entities[1].stock,{Wasser:7,Flachs:4,Lehm:6,'Ähren':3,Humus:2});assert.deepEqual(normalizeGuild(n),n);assert.ok(!['X','Y','Z'].some(r=>RESOURCE_TYPES.includes(r)));
});
test('retired entities never appear in drafts, existing instances survive',()=>{
 let g=freshGuild();g.rank=8;g.draftCredits=1;g.deckChanges={komposter:{amount:100},acker:{amount:100}};
 for(let i=0;i<100;i++){g.seed=i;assert.ok(!draftOffers(g).some(t=>t==='komposter'||t==='acker'))}
 assert.ok(!urnState(g).some(e=>e.type==='komposter'||e.type==='acker'));g.entities.push({id:'k',type:'komposter',lane:1,depth:1,stock:{X:2,Stroh:3}});const n=normalizeGuild(g);assert.equal(n.entities[1].type,'komposter');assert.equal(n.entities[1].stock.Wasser,2);assert.equal(n.entities[1].stock.Stroh,3);
});
test('old wood and stone resource aliases retain quantities',()=>{const g=freshGuild();g.entities.push({id:'c',type:'schrank',lane:1,depth:1,stock:{Rohholz:2,Holz:3,Feldstein:4,Stein:1}});assert.deepEqual(normalizeGuild(g).entities[1].stock,{Holz:5,Stein:5})});
test('water is a transport medium, not a stored reward from answering',()=>{const r=recordAnswer(freshGuild(),{},'q',true);assert.equal(r.guild.resilience,23);assert.equal(r.guild.resources.Wasser,0)});
