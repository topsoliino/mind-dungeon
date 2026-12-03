import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validatePack} from '../src/learning/validate-pack.mjs';
test('existing KVT pack remains compatible',async()=>{
 const raw=JSON.parse(await readFile(new URL('../questions/kvt3.json',import.meta.url),'utf8'));
 const pack=validatePack(raw);
 assert.equal(pack.questions.length,raw.questions.length);
 assert.equal(pack.packId,raw.packId);
});
test('reject invalid pack',()=>assert.throws(()=>validatePack({questions:[]})));
test('accept legacy free text',()=>{
 const p=validatePack({questions:[{id:'one',prompt:'X?',explanation:'X',type:'free-text',answers:['X']}]});
 assert.equal(p.questions[0].answers[0],'X');
});
