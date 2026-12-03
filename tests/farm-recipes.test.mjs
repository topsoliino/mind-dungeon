import test from 'node:test';
import assert from 'node:assert/strict';
import {freshGuild,normalizeGuild,TYPES,connectPorts,placeDraft,draftOffers} from '../src/guild-model.mjs';
import {produce} from '../src/production.mjs';
import {portDirection} from '../src/routing.mjs';
import {FARM_RECIPES} from '../src/farm-recipes.mjs';
const get=(g,id)=>g.entities.find(n=>n.id===id);
const node=(id,type,lane,depth,stock={})=>({id,type,lane,depth,rotation:0,stock});
for(const [type,recipe] of Object.entries(FARM_RECIPES)){
 test(type+' atomically consumes inputs and creates all outputs',()=>{let g=freshGuild(42);g.entities.push(node('f',type,1,1,{...recipe.inputs}));g=connectPorts(g,'origin','out',0,'f','in',0);let r=produce(g);const f=get(r.guild,'f');for(const k of Object.keys(recipe.inputs))assert.equal(f.stock[k],0);for(const [k,v] of Object.entries(recipe.outputs))assert.equal(f.stock[k],v);assert.equal(r.plan.crafts.length,1);assert.deepEqual(normalizeGuild(r.guild),r.guild);r=produce(r.guild);assert.equal(r.plan.crafts.length,0);});
 test(type+' has distinct routable ports',()=>{const f=TYPES[type];for(const rotation of [0,90,180,270]){const n={type,rotation};let ports=[];for(const kind of ['in','out'])for(let i=0;i<(kind==='in'?f.inputs:f.outputs);i++)ports.push(JSON.stringify(portDirection(n,kind,i)));assert.equal(new Set(ports).size,ports.length)}});
}
test('dreschwerk distributes grain and straw separately',()=>{let g=freshGuild();g.entities.push(node('d','dreschwerk',1,1,{'Ähren':1}),node('a','schrank',1,2),{...node('b','schrank',2,1),rotation:270});g=connectPorts(g,'origin','out',0,'d','in',0);g=connectPorts(g,'d','out',0,'a','in',0);g=connectPorts(g,'d','out',1,'b','in',0);const r=produce(g);assert.equal(get(r.guild,'a').stock.Getreide,1);assert.equal(get(r.guild,'b').stock.Stroh,1);assert.ok(r.plan.edges.every(e=>e.from!=='d'||e.start>=800));});
test('disconnected processor does not craft, then connected one crafts',()=>{let g=freshGuild();g.entities.push(node('f','acker',1,1,{X:1,Humus:1,Saatgut:1}));assert.equal(produce(g).plan.crafts.length,0);g=connectPorts(g,'origin','out',0,'f','in',0);assert.equal(produce(g).plan.crafts.length,1);});
test('starter seed only on placement and persists',()=>{let g=freshGuild();g.rank=2;g.draftCredits=1;let found=false;for(let i=0;i<200;i++){g.seed=i;if(draftOffers(g).includes('acker')){found=true;break}}assert.ok(found);g=placeDraft(g,'acker','f',1,1);assert.equal(get(normalizeGuild(g),'f').stock.Saatgut,2);});
