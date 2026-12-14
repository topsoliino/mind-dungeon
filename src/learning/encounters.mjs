// One source for both the buttons and the committed move.
export function moves(r){
 const x=r.reserve, final=r.phase===2, recall=isRecall(r)
 const move=(name,gain,after=x,guard=false,heal=false)=>({name,gain:Math.min(gain,(final?r.target:r.phaseEnd)-r.points),after,guard,heal:heal&&r.playerHp<r.playerMax})
 switch(r.theme){
 case 'behaviorists': {
  const cost=final?2:1
  return [x?move('Entladen',2,x-1):move('Notstrom',1,0,true),
   x>=cost?move('Sicherung',1,x-cost,true):move('Speichern',1,2)]
 }
 case 'galen': {
  const full=x===4
  return [move(full?'Ernten':'Füllen',full?2:1,full?0:Math.min(4,x+(final?2:1))),
   move('Ausgleich',1,0,x>=2,x>0)]
 }
 case 'lewin': {
  const left=final&&r.index%2===1
  return [move('← Links',left?2:1,x,!left),move('Rechts →',left?1:2,x,left)]
 }
 case 'herzberg': {
  const cost=final?2:1
  return [move('Antrieb',x>=cost?2:1,Math.max(0,x-cost),x===0),move('Wartung',1,3)]
 }
 case 'hippocampus':
  return [move('Frei abrufen',2,final&&(recall||!x)?Math.min(2,x+1):x),
   x?move('Muschel',1,x-1,true):move('Perlen suchen',1,2)]
 case 'roediger':
  return [0,1].map(i=>move(i?'Nähe':'Ruhe',i===x?1:2,final?1-i:i,i===x))
 case 'piaget': {
  const goal=Number(final&&r.correct%2===1)
  return [move('Anbauen',goal===x?2:1),move('Umbauen',1,1-x,true)]
 }
 default: throw Error('Unbekannte Arena')
 }
}
export const isRecall=r=>r.missedKeys.includes(r.keys[r.index])||r.recallKeys.includes(r.keys[r.index])
export function encounter(run){
 const pool=[...new Set([...run.recallKeys,...run.keys])]
 const target=pool.length<4?3:Math.min(12,2*pool.length)
 return {...run,battleVersion:3,keys:Array.from({length:target},(_,i)=>pool[i%pool.length]),
  phase:1,target,bossHp:target,bossMax:target,playerHp:3,playerMax:3,
  reserve:({behaviorists:2,hippocampus:2,herzberg:3,galen:1})[run.theme]??0,
  pending:[],points:0,phaseEnd:Math.ceil(target/2),phaseSizes:[Math.ceil(target/2),Math.floor(target/2)]}
}
export function resolve(r,next,ok,choice){
 const m=moves(r)[choice]
 if(!m)throw Error('Zug fehlt.')
 const key=r.keys[r.index],limit=r.phase===1?r.phaseEnd:r.target
 next.keys=[...r.keys]
 next.pending=r.pending.filter(k=>k!==key)
 if(ok){
  next.points=Math.min(limit,r.points+m.gain)
  next.bossHp=r.target-next.points
  next.reserve=m.after
  if(m.heal)next.playerHp++
  if(next.points===r.phaseEnd)next.phase=2
  if(next.points===r.target&&!next.pending.length)next.status='won'
 }else{
  if(!m.guard)next.playerHp--
  else if(['behaviorists','hippocampus'].includes(r.theme))next.reserve=m.after
  else if(['roediger','piaget'].includes(r.theme))next.reserve=1-r.reserve
  else if(r.theme==='galen')next.reserve=0
  next.missedKeys=[...new Set([...r.missedKeys,key])]
  next.pending.push(key)
  if(!next.playerHp||next.wrong>=6)next.status='lost'
  // Move an existing copy instead of scheduling a duplicate in tiny pools.
  const at=next.keys.indexOf(key,next.index)
  if(at>=0)next.keys.splice(at,1)
  next.keys.splice(next.index+2,0,key)
 }
 if(next.status==='running'&&next.points===r.target)next.keys=[...next.keys.slice(0,next.index),...next.pending]
 if(next.status==='running'&&next.index>=next.keys.length)next.keys.push(r.keys[next.index%Math.max(1,new Set(r.keys).size)])
 return next
}
