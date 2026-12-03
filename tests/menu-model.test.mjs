import test from 'node:test';import assert from 'node:assert/strict';import {freshSave,availableSelection,DEFAULT_PACK} from '../src/menu-model.mjs';
test('one origin and empty progress',()=>{const s=freshSave(' Gilde ',[DEFAULT_PACK]);assert.equal(s.name,'Gilde');assert.equal(s.guild.entities[0].type,'urquelle');assert.equal(s.progress.answered,0)});
test('empty save inputs rejected',()=>{assert.throws(()=>freshSave(' ',[DEFAULT_PACK]));assert.throws(()=>freshSave('Gilde',[]))});
test('filter missing packs and preserve valid selections',()=>{const l=new Map([[DEFAULT_PACK,{}],['custom',{}]]);assert.deepEqual(availableSelection(['missing','custom','custom'],l),['custom']);assert.deepEqual(availableSelection(['missing'],l),[DEFAULT_PACK])});
