const assert=require('node:assert/strict');
const loot=require('../beta/dungeon-loot.js');
for(let stage=1;stage<=5;stage++){
 const counts=new Map();
 for(let i=0;i<100000;i++){const rank=loot.rank((i+.5)/100000,stage);counts.set(rank,(counts.get(rank)||0)+1);}
 loot.chances(stage).forEach((chance,i)=>assert.equal(counts.get(loot.ranks[i])||0,Math.round(chance*100000)));
 assert.ok(counts.get(null)>0);
 for(let i=0;i<100;i++)assert.ok(loot.ranks.includes(loot.chestRank((i+.5)/100,stage)));
}
assert.equal(loot.skeletonBones({skeleton:'bow'},()=>.9),null);
assert.equal(loot.skeletonBones({skeleton:'sabre'},()=>.1).bundle,3);
assert.equal(loot.skeletonBones({skeleton:'bow'},()=>.4).bundle,1);
assert.equal(loot.skeletonBones({type:'rat'},()=>0),null);
assert.equal(loot.gearKind(.1),'weapon');assert.equal(loot.gearKind(.9),'armor');
console.log('Drop table, skeleton bones, chest guarantees and gear kinds passed');
