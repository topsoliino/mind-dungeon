const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({window:{}});
for(const p of ['dungeon-balance.js','dungeon-items.js'])vm.runInContext(fs.readFileSync('beta/'+p,'utf8'),context);
const items=context.window.DungeonItems;
const ids=['spear','farm-scythe','dark-scythe','great-scythe'];
for(let level=1;level<=4;level++){
 const offers=items.polearmShop(level);
 assert.equal(offers.length,4);
 for(const id of ids){const row=offers.find(x=>x.id===id);assert.ok(row&&row.kind==='weapon'&&Number.isFinite(row.price)&&row.price>0);assert.equal(row.stock,'polearm-'+id);}
 assert.equal(items.polearmShop(level,[{kind:'weapon',id:'spear'}]).length,3);
 assert.equal(new Set(offers.map(x=>x.stock)).size,4);
}
console.log('All four polearms available, valid prices and stable stock IDs');
