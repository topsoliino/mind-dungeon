import test from 'node:test';
import assert from 'node:assert/strict';
import {abilityTargets,nextCardLabel,shouldReviewEnemy} from '../src/strategy/presentation.mjs';
import {BattleUI} from '../src/strategy/ui.mjs';
import * as E from '../src/strategy/engine.mjs';

test('ability target rings match accepted engine targets',()=>{
 const s={...E.start(E.newBattle(42)),phase:'move',insights:10};
 s.pieces.find(p=>p.side==='red').hint='Hoch';
 s.pieces.filter(p=>p.side==='red')[1].known=true;
 for(const kind of ['spy','scout','deceive']){
  const first=abilityTargets(s.pieces,kind);
  for(const p of s.pieces){
   if(kind==='deceive'){
    const second=abilityTargets(s.pieces,kind,p.pos);
    if(!first.has(p.pos))continue;
    for(const q of s.pieces){
     if(second.has(q.pos))assert.doesNotThrow(()=>E.useAbility(s,kind,p.pos,q.pos));
     else assert.throws(()=>E.useAbility(s,kind,p.pos,q.pos))
    }
   }else if(first.has(p.pos))assert.doesNotThrow(()=>E.useAbility(s,kind,p.pos));
   else assert.throws(()=>E.useAbility(s,kind,p.pos))
  }
 }
});
test('only unread enemy combats gate the next timed card',()=>{
 const s={phase:'quiz',turn:4,lastMove:{turn:3,side:'red',combat:null}};
 assert.equal(shouldReviewEnemy(s),false);
 s.lastMove.combat={outcome:'both'};
 assert.equal(shouldReviewEnemy(s),true);
 assert.equal(shouldReviewEnemy({...s,reviewedTurn:3}),false);
 assert.deepEqual([1,2,3].map(n=>nextCardLabel(n,'move')),['Nächste Karte in 3 Zügen','Nächste Karte in 2 Zügen','Nächste Karte in 1 Zug']);
});
test('move starts before save settles; failure restores confirmed board and retry commits once',async()=>{
 const nodes=new Map();
 globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{children:[]});return nodes.get(id)}};
 const start=E.answerTurn(E.start(E.newBattle(42)),true,100,'q');
 const save={progress:{strategoBattle:start}};
 const ui=Object.assign(Object.create(BattleUI.prototype),{getSave:()=>save,getBattleKey:()=>'strategoBattle',draw(){},advance(){},notice(){}});
 let finishSave;
 ui.commit=()=>new Promise(resolve=>{finishSave=resolve});
 const {from,to}=E.legalMoves(start,'blue')[0];
 const moving=ui.move(from,to);
 assert.equal(document.getElementById('battle-message').textContent,'Deine Figur zieht …');
 assert.equal(ui.running,true);
 finishSave(false);assert.equal(await moving,false);
 assert.equal(ui.state(),start);
 let writes=0;ui.commit=async progress=>{writes++;save.progress=progress;return true};
 assert.equal(await ui.retry(),true);assert.equal(writes,1);
 assert.equal(ui.state().lastMove.to,to);assert.equal(ui.retry,null);
});
test('local quiz draft and measured feedback are scoped to the current save and question',()=>{
 const store=new Map();globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const save={updated_at:'a',user_id:'one',progress:{strategoBattle:E.newMission()}};
 const ui=Object.assign(Object.create(BattleUI.prototype),{getSave:()=>save,getBattleKey:()=>'strategoBattle',card:{key:'q'},draft:'answer',started:performance.now()-800});
 ui.cacheQuiz({feedback:{correct:true,ms:800}});
 ui.draft=null;ui.feedback=null;ui.restoreQuiz();assert.equal(ui.draft,'answer');assert.equal(ui.feedback.ms,800);
 save.updated_at='b';ui.feedback=null;ui.restoreQuiz();assert.equal(ui.draft,null);assert.equal(ui.feedback,null);
});
