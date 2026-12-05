import test from 'node:test';
import assert from 'node:assert/strict';
import {freshRunGuild,normalizeGuild,incomingBuildEdges,adjacentField,hasBuildField,canPlace,draftOffers,draftPortEdges,portCount,placeDraft} from '../src/guild-model.mjs';
const ent=(id,type,lane,depth,portEdges)=>({id,type,lane,depth,portEdges,stock:{}});
test('only fields with facing neighbor ports are eligible; empty and diagonal fields are not',()=>{
 const g=freshRunGuild(42);g.entities[0].portEdges=[0,1,2];
 assert.deepEqual(incomingBuildEdges(g,2,1),[2]);assert.deepEqual(incomingBuildEdges(g,3,0),[3]);assert.equal(adjacentField(g,1,0),false);assert.equal(canPlace(g,1,0),false);assert.deepEqual(draftOffers(g,1,0),[]);assert.equal(canPlace(g,3,1),false);assert.equal(canPlace(g,2,0),false);assert.ok(hasBuildField(g));
 const before=JSON.stringify(g);assert.throws(()=>placeDraft(g,draftOffers(g)[0],'bad',1,0));assert.equal(JSON.stringify(g),before);
});
test('each offer connects on one of the facing sides, exact preview and placement over 150 seeds',()=>{
 for(let seed=0;seed<150;seed++){let g=freshRunGuild(seed);g.entities.push(ent('left','schrank',1,1,[1,3]),ent('right','schrank',3,1,[3,0]));g=normalizeGuild(g);const target=[2,1],required=incomingBuildEdges(g,...target);assert.deepEqual(required,[1,2,3]);
  const offers=draftOffers(g,...target);assert.equal(offers.length,3);for(const type of offers){const edges=draftPortEdges(g,type,...target);assert.equal(edges.length,portCount(type));assert.equal(new Set(edges).size,edges.length);assert.ok(edges.some(e=>required.includes(e)));assert.deepEqual(draftPortEdges(normalizeGuild(g),type,...target),edges);
   const p=placeDraft(g,type,'new',...target);assert.deepEqual(p.entities.at(-1).portEdges,edges);assert.ok(p.strands.some(s=>s.from==='new'||s.to==='new'));assert.deepEqual(p.entities.slice(0,-1),g.entities);assert.equal(p.resilience,g.resilience-3)}
 }
});
test('single matching edge in all four orientations is guaranteed without changing port count',()=>{
 const fixtures=[{lane:2,depth:2,edge:0,neighbor:ent('n','schrank',2,3,[2,1])},{lane:2,depth:2,edge:1,neighbor:ent('n','schrank',3,2,[3,0])},{lane:2,depth:2,edge:2,neighbor:ent('n','schrank',2,1,[0,1])},{lane:2,depth:2,edge:3,neighbor:ent('n','schrank',1,2,[1,0])}];
 for(const f of fixtures)for(let seed=0;seed<50;seed++){let g=freshRunGuild(seed);g.entities.push(f.neighbor);g=normalizeGuild(g);g.unlockedFields.push(f.lane+':'+f.depth);assert.deepEqual(incomingBuildEdges(g,f.lane,f.depth),[f.edge]);for(const type of draftOffers(g,f.lane,f.depth)){const edges=draftPortEdges(g,type,f.lane,f.depth);assert.ok(edges.includes(f.edge));assert.equal(edges.length,portCount(type));const next=placeDraft(g,type,'new',f.lane,f.depth);assert.ok(next.strands.some(s=>[s.from,s.to].includes('new')&&[s.from,s.to].includes('n')))}}
});
test('compatible canonical rotations remain unchanged, not every facing edge is required',()=>{
 let partial=false,kept=0;for(let seed=0;seed<100;seed++){let g=freshRunGuild(seed);g.entities.push(ent('left','schrank',1,1,[1,3]),ent('right','schrank',3,1,[3,0]));g=normalizeGuild(g);const required=incomingBuildEdges(g,2,1);for(const type of draftOffers(g)){const unconstrained=draftPortEdges(g,type),constrained=draftPortEdges(g,type,2,1);if(unconstrained.some(e=>required.includes(e))){assert.deepEqual(constrained,unconstrained);kept++}if(required.some(e=>!constrained.includes(e)))partial=true}}
 assert.ok(partial);assert.ok(kept>0)
});

test('all new draft shapes stay inside the board at every boundary',()=>{const dirs=[[0,1],[1,0],[0,-1],[-1,0]];for(let lane=0;lane<5;lane++)for(let depth=0;depth<9;depth++){if(lane>0&&lane<4&&depth>0&&depth<8||lane===2&&depth===0)continue;const near=dirs.findIndex(([l,d])=>lane+l>=0&&lane+l<5&&depth+d>=0&&depth+d<9&&!(lane+l===2&&depth+d===0));const [l,d]=dirs[near];let g=freshRunGuild(17);g.entities.push(ent('near','schrank',lane+l,depth+d,[(near+2)%4,(near+1)%4]));g=normalizeGuild(g);g.rank=9;g.unlockedFields.push(lane+':'+depth);for(const type of draftOffers(g,lane,depth)){const edges=draftPortEdges(g,type,lane,depth);assert.equal(edges.length,portCount(type));for(const e of edges){const [x,y]=dirs[e];assert.ok(lane+x>=0&&lane+x<5&&depth+y>=0&&depth+y<9)}assert.ok(edges.includes(near));assert.deepEqual(placeDraft(g,type,'new',lane,depth).entities.at(-1).portEdges,edges)}}});
