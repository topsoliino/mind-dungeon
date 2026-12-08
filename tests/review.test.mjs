import test from 'node:test';
import assert from 'node:assert/strict';
import {nextQuestion,questionKey,isCorrect,recordAnswer} from '../src/learning/review.mjs';
const pack={packId:'p',questions:[{id:'a'},{id:'b'}]},key=questionKey('p','a');
test('red and yellow retain legacy review intervals; green removes card',()=>{for(const [rating,delay] of [['red',5],['yellow',15],['green',null]]){const old={answered:9,correct:3,campaign:{level:2}};const p=recordAnswer(old,key,true,rating);assert.equal(p.answered,10);assert.equal(p.correct,4);assert.equal(p.review[key].due,delay===null?null:10+delay);assert.deepEqual(p.campaign,old.campaign);assert.equal(old.answered,9);assert.equal(nextQuestion([pack],p).q.id,'b');if(delay!==null)assert.equal(nextQuestion([pack],{...p,answered:10+delay}).key,key)}});
test('all supported answer types',()=>{assert.equal(isCorrect({type:'single-choice',correctIndex:1},1),true);assert.equal(isCorrect({type:'multiple-choice',correctIndices:[1,2]},[2,1]),true);assert.equal(isCorrect({type:'multiple-choice',correctIndices:[1,2]},[1,1]),false);assert.equal(isCorrect({type:'free-text',answers:['Über-Ich']},'ueber ich'),true)});
test('green-only pack has no due questions',()=>{assert.equal(nextQuestion([{packId:'p',questions:[{id:'a'}]}],recordAnswer({},key,true,'green')),null)});
