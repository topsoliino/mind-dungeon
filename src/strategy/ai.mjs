// Opponent policy: no access to the true ranks of unrevealed blue pieces.
// All calculations use the observation and explicit rule helpers.
export const AI_LEVELS=Object.freeze({easy:'Einfach',normal:'Taktisch',hard:'Schwer'});
const ranks=['F','B','1','2','3','4','5','6','7','8','9','10'];
const value={F:100,B:2.2,1:3.5,2:2,3:5,4:3,5:4,6:5,7:6.5,8:8,9:11,10:14};
const distance=(a,b)=>Math.abs(a%10-b%10)+Math.abs(Math.floor(a/10)-Math.floor(b/10));
const neighbors=p=>[p>=10?p-10:-1,p<90?p+10:-1,p%10?p-1:-1,p%10<9?p+1:-1].filter(x=>x>=0);
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export function beliefs(o,types){
 const blue=o.pieces.filter(p=>p.side==='blue'),unknown=blue.filter(p=>p.rank==null);
 const remaining=Object.fromEntries(ranks.map(r=>[r,Math.max(0,types[r].count-(o.captured?.blue?.[r]??0)-blue.filter(p=>p.rank===r).length)]));
 const rows=unknown.map(p=>{const y=Math.floor(p.pos/10),edge=p.pos%10===0||p.pos%10===9;return ranks.map(r=>{if(p.moved&&(r==='F'||r==='B'))return 0;const prior=r==='F'?(y>=8?3.5:y===7?1.1:.25)*(edge?1.5:1):r==='B'?(y>=8?1.8:1):1;return remaining[r]*prior})});
 const normalize=row=>{const total=row.reduce((a,b)=>a+b,0);return total?row.map(x=>x/total):ranks.map(r=>r==='F'||r==='B'?0:.1)};
 // Only impose exact inventory marginals if the public casualty ledger is complete.
 // Old saves may lack casualties; then use nonzero inventory as a soft prior instead.
 const exact=Object.values(remaining).reduce((a,b)=>a+b,0)===unknown.length;
 let probs=rows.map(normalize);
 if(exact&&unknown.length)for(let k=0;k<8;k++){const sums=ranks.map((_,j)=>probs.reduce((n,row)=>n+row[j],0));probs=probs.map(row=>normalize(row.map((v,j)=>sums[j]>0?v*remaining[ranks[j]]/sums[j]:0)))}
 const result={};for(const p of blue){if(p.rank!=null)result[p.id]={[p.rank]:1};else {const i=unknown.indexOf(p);result[p.id]=Object.fromEntries(ranks.map((r,j)=>[r,probs[i][j]]))}}return result;
}
function expected(dist,fn){let n=0;for(const [r,p] of Object.entries(dist??{}))if(p>0)n+=p*fn(r);return n}
function tacticalSetupScore(pieces,lakes){const flag=pieces.find(p=>p.rank==='F');return neighbors(flag.pos).filter(pos=>!lakes.includes(pos)&&pieces.some(p=>p.pos===pos&&p.rank==='B')).length}
export function organizeArmy(pieces,seed,random,lakes){
 const rng=random(seed^0x523af91),p=pieces.map(x=>({...x})),flag=p.find(x=>x.rank==='F');
 const corners=[0,1,2,7,8,9,10,19];const goal=corners[Math.floor(rng()*corners.length)];
 function put(piece,pos){const q=p.find(x=>x.pos===pos);if(q)[piece.pos,q.pos]=[q.pos,piece.pos]}
 put(flag,goal);
 const ring=neighbors(goal).filter(x=>x<30);const reserved=new Set([goal]);
 for(const pos of ring){const bomb=p.find(x=>x.rank==='B'&&!reserved.has(x.pos));if(bomb){put(bomb,pos);reserved.add(pos)}}
 // Keep the three approaches open and avoid trapping all mobile units behind bombs.
 const front=[30,31,34,35,38,39];
 for(const pos of front){const piece=p.find(x=>x.pos===pos);if(piece.rank==='B'||piece.rank==='F'){const repl=p.find(x=>x.pos<30&&!reserved.has(x.pos)&&!['B','F','1','10'].includes(x.rank));if(repl)put(repl,pos)}}
 // A few scouts and middle ranks near the front, stronger defenders behind.
 for(const pos of [32,37]){const scout=p.find(x=>x.rank==='2'&&x.pos<30&&!reserved.has(x.pos));if(scout)put(scout,pos)}
 return p;
}
function makeDistances(lakes){const blocked=new Set(lakes),d=Array.from({length:100},()=>Array(100).fill(100));for(let start=0;start<100;start++){if(blocked.has(start))continue;d[start][start]=0;const q=[start];for(let i=0;i<q.length;i++)for(const n of neighbors(q[i]))if(!blocked.has(n)&&d[start][n]===100){d[start][n]=d[start][q[i]]+1;q.push(n)}}return d}
let terrainDistances=null;
function canAttack(from,to,rank,board,lakes){if(rank==='F'||rank==='B'||from===to)return false;const dx=to%10-from%10,dy=Math.floor(to/10)-Math.floor(from/10);if(dx&&dy)return false;const len=Math.abs(dx)+Math.abs(dy);if(len>1&&rank!=='2')return false;const step=dx?Math.sign(dx):Math.sign(dy)*10;for(let p=from+step;p!==to;p+=step)if(board[p]||lakes.includes(p))return false;return !lakes.includes(to)}
function attackUtility(a,d,combat){const outcome=combat(a,d);if(d==='F')return 125;return outcome==='attacker'?value[d]+.8:outcome==='both'?value[d]-value[a]:-value[a]-1}
function threatAt(target,rank,blue,board,dist,combat,lakes){let max=0,secondary=0;for(const p of blue){if(!canAttack(p.pos,target,'2',board,lakes))continue;const risk=expected(dist[p.id],r=>{if(!canAttack(p.pos,target,r,board,lakes))return 0;const outcome=combat(r,rank);return outcome==='attacker'?value[rank]+.2:outcome==='both'?Math.max(0,value[rank]-value[r])*.7:0});if(risk>max){secondary=max;max=risk}else secondary=Math.max(secondary,risk)}return max+.12*secondary}
function flagDanger(flag,blue,board,dist,combat,lakes){if(!flag)return 0;let risk=0;for(const p of blue){const canMove=expected(dist[p.id],r=>r==='F'||r==='B'?0:1);const d=distance(p.pos,flag.pos);if(d<=3)risk+=canMove*(4-d)*.75;if(canAttack(p.pos,flag.pos,'2',board,lakes))risk+=expected(dist[p.id],r=>canAttack(p.pos,flag.pos,r,board,lakes)?90:0)}return risk}
function evaluate(o,m,ctx){const {board,blue,dist,combat,lakes,paths,flag,level,counts}=ctx,a=board[m.from],d=board[m.to],rank=a.rank;const baseRisk=threatAt(m.from,rank,blue,board,dist,combat,lakes);
 const targets=blue.filter(p=>p.rank==='F'||p.rank===null&&!p.moved);
 const goals=targets.length?targets:blue;
 let gain=0;for(const p of goals){const probability=dist[p.id]?.F??0;const w=probability>0?1+probability*10:.22;const progress=paths[m.from][p.pos]-paths[m.to][p.pos];gain+=progress*w}
 gain/=Math.max(1,goals.length*.18);
 const forward=(Math.floor(m.to/10)-Math.floor(m.from/10));
 let score=gain*.65+forward*.07;
 if(rank==='3'&&counts.miners<=2)score-=.12;
 if(rank==='1'){const marshal=blue.find(p=>p.rank==='10');if(marshal)score+=(paths[m.from][marshal.pos]-paths[m.to][marshal.pos])*.45}
 if(rank==='3'){const bombs=blue.filter(p=>p.rank==='B');if(bombs.length)score+=(Math.min(...bombs.map(p=>paths[m.from][p.pos]))-Math.min(...bombs.map(p=>paths[m.to][p.pos])))*.55}
 const nextBoard=board.slice();nextBoard[m.from]=null;nextBoard[m.to]={...a,pos:m.to};
 const remainingBlue=d?blue.filter(p=>p.id!==d.id):blue;
 let survives=1,attackScore=0;
 if(d){attackScore=expected(dist[d.id],r=>attackUtility(rank,r,combat));survives=expected(dist[d.id],r=>combat(rank,r)==='attacker'&&r!=='F'?1:0);score+=attackScore;
 if(d.rank===null)score+=rank==='2'?1.5:rank==='3'?.55:.35;
 if(d.rank==='F')return 10000;
 }
 const danger=threatAt(m.to,rank,remainingBlue,nextBoard,dist,combat,lakes);
 score+=(baseRisk-danger*survives)*(level==='hard'?.78:.52);
 if(!d&&rank==='2'&&distance(m.from,m.to)>1&&!a.known)score-=.22;
 // Avoid abandoning a guard in an endangered flag region. Account for attack failure:
 // an unsuccessful attacker disappears, so evaluate that board separately.
 if(flag){const before=flagDanger(flag,blue,board,dist,combat,lakes),after=flagDanger(flag,remainingBlue,nextBoard,dist,combat,lakes);let resulting=after;
 if(d&&survives<1){const failed=nextBoard.slice();failed[m.to]=d;resulting=after*survives+flagDanger(flag,blue,failed,dist,combat,lakes)*(1-survives)}
 score+=(before-resulting)*(level==='hard'?1.15:.8);
 if(before>1&&distance(m.from,flag.pos)<=4&&distance(m.to,flag.pos)>distance(m.from,flag.pos)&&!d)score-=.8;
 }
 const repetition=o.repeats?.[a.id];if(repetition?.from===m.to&&repetition.to===m.from)score-=.6+(repetition.count??0)*.35;
 // Modest activity bonus for pieces without previous movement.
 if(!a.moved)score+=.1;
 return score;
}
export function chooseMove(o,rules){
 const {legalMoves,combat,random,types,lakes}=rules,moves=legalMoves(o,'red');if(!moves.length)return null;
 const rng=random((o.turn??1)*2654435761^(o.aiSeed??12345));const level=Object.hasOwn(AI_LEVELS,o.difficulty)?o.difficulty:'hard';
 const board=Array(100).fill(null);for(const p of o.pieces)board[p.pos]=p;
 const blue=o.pieces.filter(p=>p.side==='blue'),dist=beliefs(o,types);
 const flag=o.pieces.find(p=>p.side==='red'&&p.rank==='F'),counts={miners:o.pieces.filter(p=>p.side==='red'&&p.rank==='3').length};
 const ctx={board,blue,dist,combat,lakes,paths:terrainDistances??=makeDistances(lakes),flag,level,counts};
 let best=null,high=-Infinity;for(const m of moves){const a=board[m.from],d=board[m.to];let score;
 if(level==='easy'){score=rng()*2+(Math.floor(m.to/10)-Math.floor(m.from/10))*.16;if(d)score+=d.rank==='F'?100:expected(dist[d.id],r=>attackUtility(a.rank,r,combat))*.42}
 else score=evaluate(o,m,ctx)+rng()*(level==='hard'?.28:.9);
 if(score>high){high=score;best=m}}
 return best;
}
