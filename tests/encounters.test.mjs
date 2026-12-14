import test from 'node:test'
import assert from 'node:assert/strict'
import {BOSS_ORDER} from '../src/learning/worlds.mjs'
import {moves,encounter} from '../src/learning/encounters.mjs'
import {advanceRun,commitAdventureAnswer} from '../src/learning/adventure.mjs'
for(const {id:theme} of BOSS_ORDER){
 const start=n=>encounter({id:'run',theme,status:'running',kind:'boss',keys:Array.from({length:n},(_,i)=>String(i)),recallKeys:[],missedKeys:[],index:0,wrong:0,correct:0})
 test(theme+' • both moves, phase, resume, limits and recovery',()=>{
  for(const n of [1,2,3,12])for(const choice of [0,1])for(const miss of [-1,0,2]){
   let r=start(n)
   assert.notDeepEqual(advanceRun(r,true,0),advanceRun(r,true,1))
   while(r.status==='running'){
    assert.ok(r.index<15)
    const ok=r.index!==miss,next=advanceRun(r,ok,choice)
    assert.deepEqual(advanceRun(JSON.parse(JSON.stringify(r)),ok,choice),next)
    if(!ok)assert.equal(next.playerHp,r.playerHp-Number(!moves(r)[choice].guard))
    r=next
   }
   assert.equal(r.status,'won')
   assert.equal(r.phase,2)
   assert.deepEqual(r.pending,[])
   if(n===12&&miss===-1)assert.ok(r.index>=6&&r.index<=12)
  }
  let r=start(1)
  const p=commitAdventureAnswer({adventure:{active:r}},'run','0',false,'red',1,0,0)
  assert.throws(()=>commitAdventureAnswer(p,'run','0',false,'red',1,0,0))
  while(r.status==='running')r=advanceRun(r,false,1)
  assert.equal(r.status,'lost')
 })
}

import {buildWorlds,startWorldAdventure,changeWorldPack,resumeCards} from '../src/learning/adventure.mjs'
import {earnedArtifacts} from '../src/learning/world-atmosphere.mjs'

test('world entry, recall, failed save retry, same-day replay and package swap',()=>{
 const packs=['a','b'].map(packId=>({packId,categories:[]}))
 const cards=packs.flatMap(({packId})=>Array.from({length:14},(_,i)=>({key:packId+i,packId})))
 const stage=buildWorlds(packs,cards)[0].stages[0]
 const start=p=>startWorldAdventure(p,stage.id,packs,cards,1000,()=>0,'demo')
 let p=start({review:{a13:{attempts:1,correct:0}}})
 const r=p.adventure.active
 assert.equal(r.battleVersion,3)
 assert.equal(r.keys[0],'a13')
 assert.equal(resumeCards(r,cards.filter(c=>c.key!=='a13')),null)
 assert.equal(changeWorldPack(p,0,'b',packs,cards).adventure.active,null)
 function save(state,ok){
  const a=state.adventure.active
  return commitAdventureAnswer(state,a.id,a.keys[a.index],ok,ok?'green':'red',1000,0,a.index)
 }
 const attempt=save(p,false)
 assert.equal(r.index,0)
 assert.deepEqual(save(p,false),attempt)
 assert.equal(attempt.adventure.active.keys[3],'a13')
 assert.equal(attempt.review.a13.correct,0)
 const finish=state=>{
  while(state.adventure.active.status==='running')state=save(state,true)
  assert.throws(()=>save(state,true))
  assert.equal(state.adventure.active.status,'won')
  assert.deepEqual(earnedArtifacts(state),['behaviorists'])
  return state
 }
 p=finish(p)
 const replay=finish(start(p))
 assert.equal(replay.adventure.completed[stage.id].wins,2)
 assert.equal(replay.answered,p.answered+replay.adventure.active.index)
 assert.equal(replay.motivation.xp,p.motivation.xp)
})

test('exclusive moves and phase thresholds',()=>{
 const init=theme=>encounter({theme,keys:Array.from({length:12},(_,i)=>i),missedKeys:[],recallKeys:[],correct:0,index:0,wrong:0,status:'running'})
 const final=theme=>({...init(theme),points:6,phase:2,correct:3,index:3})
 assert.equal(advanceRun(final('behaviorists'),false,1).reserve,0)
 assert.equal(advanceRun(final('galen'),true,0).reserve,3)
 assert.equal(moves(final('lewin'))[0].gain,2)
 assert.equal(advanceRun(final('herzberg'),true,0).reserve,1)
 assert.equal(advanceRun({...final('hippocampus'),reserve:1,missedKeys:[3]},true,0).reserve,2)
 assert.equal(advanceRun(final('roediger'),true,1).reserve,0)
 assert.equal(advanceRun(final('piaget'),true,1).reserve,1)
})
