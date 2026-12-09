import test from 'node:test';
import {cardsFor} from '../src/learning/schedule.mjs';import {sampleExam,filterExam,topicKey,grade} from '../src/learning/exam.mjs';import assert from 'node:assert/strict';import {inspectImport,parseDelimited,plainCard} from '../src/learning/import-pack.mjs';import {createFolder,renameFolder,deleteFolder,assignPack,scopedPacks,folderPath} from '../src/learning/organizer.mjs';
test('quoted CSV, header and multiline values',()=>{const r=inspectImport('front;back\n"A; B";"Zeile 1\nZeile 2"\nX;Y',{name:'Karten.csv'});assert.equal(r.pack.questions.length,2);assert.equal(r.pack.questions[0].prompt,'A; B');assert.equal(r.pack.questions[0].modelAnswer,'Zeile 1\nZeile 2');assert.equal(r.pack.questions[0].studyStyle,'flip')});
test('Anki headers, metadata and HTML stripped',()=>{const r=inspectImport('#separator:tab\n#html:true\n#tags column:3\n<b>Frage</b>\tAntwort<br>mehr\tTag',{name:'Anki.txt'});assert.equal(r.pack.questions[0].prompt,'Frage');assert.equal(r.pack.questions[0].modelAnswer,'Antwort\nmehr');assert.equal(plainCard('<script>bad()</script>&lt;3'),' <3'.trim())});
test('simple JSON and unsupported archive detection',()=>{const r=inspectImport('[{"term":"A","definition":"B"}]',{name:'Quizlet.json'});assert.equal(r.pack.questions[0].modelAnswer,'B');assert.throws(()=>inspectImport('',{name:'deck.apkg'}));assert.throws(()=>inspectImport('',{name:'deck.pdf'}))});
test('folder hierarchy scope and deletion preserve learning and package IDs',()=>{const packs=[{packId:'a',title:'A'},{packId:'b',title:'B'},{packId:'c',title:'C'}];let p={review:{a:42}};p=createFolder(p,null,'KVT','m');p=createFolder(p,'m','Seminar','e');p=createFolder(p,'m','Vorlesung','f');p=assignPack(p,'a','m','e');p=assignPack(p,'b','m','f');assert.equal(scopedPacks(p,packs,['c'],'m:m').length,2);assert.deepEqual(scopedPacks(p,packs,['c'],'e:e').map(x=>x.packId),['a']);assert.deepEqual(scopedPacks(p,packs,['c'],'active').map(x=>x.packId),['c']);p=renameFolder(p,'m','e','Übung');assert.equal(folderPath(p,'a'),'KVT / Übung');p=deleteFolder(p,'m','e');assert.equal(folderPath(p,'a'),'Ohne Ordner');assert.equal(folderPath(p,'b'),'KVT / Vorlesung');assert.equal(p.review.a,42)});
test('bad rows do not silently become valid cards',()=>{assert.throws(()=>inspectImport('one field',{name:'bad.txt'}));assert.throws(()=>parseDelimited('"unfinished',','));const r=inspectImport('A\tB\nA\tB\nC\t',{name:'cards.tsv'});assert.equal(r.pack.questions.length,1);assert.equal(r.warnings.length>0,true)});

test('text card identity survives row reordering and title can be overridden',()=>{const a=inspectImport('A\tB\nC\tD',{name:'cards.tsv'}).pack,b=inspectImport('C\tD\nA\tB',{name:'cards.tsv',title:'Neu'}).pack;assert.equal(a.packId,b.packId);assert.equal(a.questions[0].id,b.questions[1].id);assert.equal(b.title,'Neu')});
test('module can feed a unique multi-package exam',()=>{const a=inspectImport('A\tB',{name:'a.tsv'}).pack,b=inspectImport('C\tD',{name:'b.tsv'}).pack;let p=createFolder({},null,'Klinik','m');p=createFolder(p,'m','Seminar','e');p=assignPack(p,a.packId,'m','e');p=assignPack(p,b.packId,'m','e');const cards=cardsFor(scopedPacks(p,[a,b],[a.packId],'m:m'),p),exam=sampleExam(filterExam(cards,cards.map(topicKey),['short-text']),2,()=>0);assert.equal(exam.length,2);assert.equal(new Set(exam.map(c=>c.packId)).size,2);assert.equal(grade(exam[0].q,'Antwort',[true]).correct,true)});
test('cloze note without extra back field is learnable',()=>{const r=inspectImport('Das ist {{c1::Verstärkung}}.\t',{name:'notes.tsv'});assert.equal(r.pack.questions[0].prompt,'Das ist […].');assert.equal(r.pack.questions[0].modelAnswer,'Das ist Verstärkung.')});

test('plain text imports preserve inequalities, literal tags and entities',()=>{
 const front='Wann gilt p < .05 und N > 30?',back='Beispiel: <b> &lt;';
 for(const source of [front+'\t'+back,'#html:false\n'+front+'\t'+back,JSON.stringify([{front,back}])]){
  const [card]=inspectImport(source).pack.questions;
  assert.equal(card.prompt,front);
  assert.equal(card.modelAnswer,back);
 }
 const [html]=inspectImport('#html:true\n<b>'+front+'</b>\tAntwort').pack.questions;
 assert.equal(html.prompt,front);
});
test('CSV separator detection ignores punctuation inside quoted fields',()=>{
 const source='"Wie viele; warum?",Antwort\n"Was, wann?",Beides';
 const cards=inspectImport(source,{name:'karten.csv'}).pack.questions;
 assert.deepEqual(cards.map(card=>card.prompt),['Wie viele; warum?','Was, wann?']);
});
test('invalid JSON entries identify the affected card',()=>{
 assert.throws(()=>inspectImport('[{"front":"A","back":"B"},null]'),/Karte 2.*Vorderseite/);
});
