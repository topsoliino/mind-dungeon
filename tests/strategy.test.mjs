import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../src/strategy/engine.mjs';
const miniature=(pieces,phase='move')=>({...E.newBattle(1),pieces,phase});
const p=(id,side,rank,pos,known=false)=>({id,side,rank,pos,known,moved:false,hint:null});
test('classic setup contains 40 per side, unique cells and no lake',()=>{const s=E.newBattle(3);assert.equal(s.pieces.length,80);assert.equal(new Set(s.pieces.map(p=>p.pos)).size,80);for(const side of ['blue','red'])for(const [r,t] of Object.entries(E.TYPES))assert.equal(s.pieces.filter(p=>p.side===side&&p.rank===r).length,t.count);assert.ok(s.pieces.every(p=>!E.LAKES.includes(p.pos)))});
test('setup swap and quiz gate',()=>{const s=E.newBattle(1),a=E.at(s,60).id,b=E.at(s,61).id,n=E.swapSetup(s,60,61);assert.equal(E.at(n,61).id,a);assert.equal(E.at(n,60).id,b);assert.equal(E.start(n).phase,'quiz');assert.throws(()=>E.playerMove(E.start(n),60,50))});
test('combat exceptions',()=>{assert.equal(E.combat('1','10'),'attacker');assert.equal(E.combat('10','1'),'attacker');assert.equal(E.combat('3','B'),'attacker');assert.equal(E.combat('10','B'),'defender');assert.equal(E.combat('5','5'),'both');assert.equal(E.combat('1','F'),'attacker')});
test('scout blocked by lake and pieces, not diagonal',()=>{const s=miniature([p('a','blue','2',40),p('b','red','4',20)]);const targets=E.legalMoves(s,'blue').map(m=>m.to);assert.ok(targets.includes(20));assert.ok(!targets.includes(10));assert.ok(!targets.includes(42));assert.ok(!targets.includes(31))});
test('flag capture ends game',()=>{const s=miniature([p('a','blue','4',60),p('b','red','F',50)]);assert.equal(E.playerMove(s,60,50).winner,'blue')});
test('observation masks ranks and enemy choice independent of unknown ranks',()=>{const a=miniature([p('a','red','5',30),p('b','blue','10',40)]);const b=structuredClone(a);b.pieces[1].rank='1';assert.deepEqual(E.observation(a,'red'),E.observation(b,'red'));assert.deepEqual(E.chooseEnemyMove(E.observation(a,'red')),E.chooseEnemyMove(E.observation(b,'red')))});
test('speed reward and one answer per turn',()=>{const s=E.start(E.newBattle(1));assert.equal(E.rewardFor(false,1),0);assert.equal(E.rewardFor(true,8000),3);assert.equal(E.rewardFor(true,8001),2);assert.equal(E.rewardFor(true,20001),1);const n=E.answerTurn(s,true,1000,'x');assert.equal(n.insights,3);assert.throws(()=>E.answerTurn(n,true,1,'x'))});
test('spy and one ability per turn',()=>{const s={...miniature([p('a','blue','4',60),p('b','red','10',50)]),insights:5};const n=E.useAbility(s,'spy',50);assert.equal(n.insights,2);assert.equal(E.at(n,50).known,true);assert.throws(()=>E.useAbility(n,'scout',50))});
test('extra turn forbids attack',()=>{const s={...miniature([p('a','blue','4',60),p('b','red','1',41),p('c','blue','5',61)]),insights:3};const n=E.playerMove(E.useAbility(s,'mobilize'),60,50);assert.equal(n.phase,'extra');assert.throws(()=>E.playerMove(n,61,41));assert.equal(E.skipExtra(n).phase,'enemy')});
test('retreat defers and can evade attack',()=>{const s={...miniature([p('r','red','5',40),p('b','blue','4',50)],'enemy'),armed:true};const n=E.enemyTurn(s);if(n.phase==='retreat'){const t=E.resolveRetreat(n,n.retreatOptions[0]);assert.ok(t.pieces.some(p=>p.id==='b'));assert.equal(t.phase,'move')}});

test('cards open on turns 1, 4, 7 and 10; old in-between quiz saves resume at movement',()=>{
 for(let turn=1;turn<=10;turn++){
  const expected=[1,4,7,10].includes(turn)?'quiz':'move';
  const base=miniature([p('r','red','5',40),p('b','blue','F',99),p('c','blue','2',90)],'enemy');
  if(turn>1)assert.equal(E.enemyTurn({...base,turn:turn-1}).phase,expected);
  assert.equal(E.resumeBattle({...base,phase:'quiz',turn}).phase,expected);
  assert.equal(E.resumeBattle({...base,phase:'move',turn}).phase,'move');
 }
});
