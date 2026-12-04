import test from 'node:test';
import assert from 'node:assert/strict';
import {freshGuild,normalizeGuild,TYPES,connectPorts,placeDraft,draftOffers} from '../src/guild-model.mjs';
import {produce} from '../src/production.mjs';
import {portDirection} from '../src/routing.mjs';
import {FARM_RECIPES} from '../src/farm-recipes.mjs';
const get=(g,id)=>g.entities.find(n=>n.id===id);
const node=(id,type,lane,depth,stock={})=>({id,type,lane,depth,rotation:0,stock});
for(const [type,recipe] of Object.entries(FARM_RECIPES)){
 test(type+' has distinct routable ports',()=>{const f=TYPES[type];for(const rotation of [0,90,180,270]){const n={type,rotation};let ports=[];for(const kind of ['in','out'])for(let i=0;i<(kind==='in'?f.inputs:f.outputs);i++)ports.push(JSON.stringify(portDirection(n,kind,i)));assert.equal(new Set(ports).size,ports.length)}});
}
test('acker is retired even with deck overrides, but existing fields survive normalization',()=>{let g=freshGuild();g.rank=5;g.draftCredits=1;g.deckChanges={acker:{amount:100}};for(let i=0;i<100;i++){g.seed=i;assert.ok(!draftOffers(g).includes('acker'))}g.entities.push(node('old','acker',1,1,{Saatgut:2}));assert.equal(get(normalizeGuild(g),'old').type,'acker');assert.equal(get(normalizeGuild(g),'old').stock.Saatgut,2)});
test('legacy recipes are inactive without explicit user-defined config',()=>{let g=freshGuild();g.entities.push(node('f','acker',2,1,{Wasser:1,Humus:1,Saatgut:1}));g=connectPorts(g,'origin','out',0,'f','in',0);const r=produce(g);assert.equal(r.plan.crafts.length,0);assert.deepEqual(get(r.guild,'f').stock,{Wasser:1,Humus:1,Saatgut:1})});
