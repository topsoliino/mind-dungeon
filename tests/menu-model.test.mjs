import test from 'node:test';import assert from 'node:assert/strict';import {freshSave,availableSelection,DEFAULT_PACK} from '../src/menu-model.mjs';
test('new profile has no legacy entities',()=>{const s=freshSave(' Test ',[DEFAULT_PACK]);assert.equal(s.name,'Test');assert.equal(s.guild.battle,null);assert.equal(s.progress.answered,0)});
test('invalid input rejected',()=>{assert.throws(()=>freshSave(' ',[DEFAULT_PACK]));assert.throws(()=>freshSave('Test',[]))});
test('pack selection compatibility',()=>{const l=new Map([[DEFAULT_PACK,{}],['custom',{}]]);assert.deepEqual(availableSelection(['missing','custom','custom'],l),['custom']);assert.deepEqual(availableSelection(['missing'],l),[DEFAULT_PACK])});
