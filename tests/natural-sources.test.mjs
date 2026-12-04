import test from 'node:test';
import assert from 'node:assert/strict';
import {freshGuild,normalizeGuild,TYPES,connect,connectPorts,urnState,draftOffers} from '../src/guild-model.mjs';
import {produce} from '../src/production.mjs';
import {portDirection} from '../src/routing.mjs';
import {sourceArtFor} from '../src/source-art.mjs';
const types=[['gehoelz','Rohholz',2,2],['steinvorkommen','Feldstein',3,2],['humuslager','Humus',2,3]];
for(const [type,resource,rank,amount] of types){
 test(type+' produces, stores, forwards and depletes without losing old resources',()=>{
  let g=freshGuild(42);
  g.entities.push({id:'s',type,lane:1,depth:1,rotation:0,remaining:2,stock:{}},{id:'a',type:'schrank',lane:1,depth:2,rotation:0,stock:{Wasser:1,Flachs:2,Lehm:3}},{id:'b',type:'schrank',lane:1,depth:3,rotation:0,stock:{}});
  g=connect(g,'s','a');g=connect(g,'a','b');
  assert.equal(produce(g).guild.entities.find(n=>n.id==='s').remaining,2);
  g=connectPorts(g,'origin','out',0,'s','out',1);
  assert.deepEqual(portDirection(g.entities.find(n=>n.id==='s'),'out',1),{l:0,d:-1});
  let r=produce(g);g=r.guild;assert.equal(g.entities.find(n=>n.id==='s').remaining,1);
  assert.equal(g.entities.find(n=>n.id==='a').stock[resource],1);
  assert.ok(r.plan.edges.some(e=>e.resource===resource));
  r=produce(normalizeGuild(g));g=r.guild;
  assert.equal(g.entities.find(n=>n.id==='s').remaining,0);
  assert.ok(g.entities.find(n=>n.id==='b').stock[resource]>0);
  g=produce(g).guild;assert.equal(g.entities.find(n=>n.id==='s').remaining,0);
  assert.equal(g.entities.reduce((sum,n)=>sum+(n.stock[resource]??0),0),2);
  assert.equal(g.entities.reduce((sum,n)=>sum+(n.stock.Lehm??0),0),3);
  assert.deepEqual(normalizeGuild(g),g);
  assert.ok(sourceArtFor(type,1).groundTile || sourceArtFor(type,1).integratedTile);
 });
 test(type+' has rank-gated finite copies and no new level II draws',()=>{
  let g=freshGuild(5);g.draftCredits=1;
  const entry=urnState(g).find(e=>e.type===type);assert.equal(entry.eligible,false);assert.equal(entry.amount,amount);
  g.rank=rank;assert.equal(urnState(g).find(e=>e.type===type).eligible,true);
  g.level=2;assert.equal(urnState(g).some(e=>e.type===type),false);
  assert.equal(draftOffers(g).includes(type),false);
 });
}
