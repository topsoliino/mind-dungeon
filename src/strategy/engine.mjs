import {AI_LEVELS,organizeArmy,chooseMove} from './ai.mjs?v=202';
// Pure Stratego rules. Opponent policy receives only its own pieces and public observations.
export const SIZE=10;
export const TYPES=Object.freeze({F:{name:'Flagge',symbol:'⚑',count:1},B:{name:'Bombe',symbol:'✹',count:6},1:{name:'Spion',symbol:'1',count:1},2:{name:'Aufklärer',symbol:'2',count:8},3:{name:'Mineur',symbol:'3',count:5},4:{name:'Feldwebel',symbol:'4',count:4},5:{name:'Leutnant',symbol:'5',count:4},6:{name:'Hauptmann',symbol:'6',count:4},7:{name:'Major',symbol:'7',count:3},8:{name:'Oberst',symbol:'8',count:2},9:{name:'General',symbol:'9',count:1},10:{name:'Marschall',symbol:'10',count:1}});
export const LAKES=Object.freeze([42,43,46,47,52,53,56,57]);
export const COSTS=Object.freeze({scout:1,spy:3,mobilize:2,deceive:3,retreat:4});
const copy=structuredClone, sideOther=s=>s==='blue'?'red':'blue';
export const movable=r=>r!=='F'&&r!=='B';
export function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export function setup(side,seed){const rng=random(seed),ranks=Object.entries(TYPES).flatMap(([rank,t])=>Array(t.count).fill(rank));for(let i=ranks.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[ranks[i],ranks[j]]=[ranks[j],ranks[i]]}return ranks.map((rank,i)=>({id:side+i,side,rank,pos:(side==='blue'?60:0)+i,known:false,moved:false,hint:null}))}
export function newBattle(seed=1){return {version:2,seed:seed>>>0,difficulty:'hard',captured:{blue:{},red:{}},pieces:[...setup('blue',seed),...organizeArmy(setup('red',seed^0x9e3779b9),seed,random,LAKES)],phase:'setup',turn:1,insights:0,extra:false,abilityUsed:false,armed:false,winner:null,log:[],lastQuestion:null,pending:null,repeats:{}}}
// A deliberately short teaching scenario, not a regular Stratego match.
export function newMission(){
 const piece=(id,side,rank,pos)=>({id,side,rank,pos,known:false,moved:false,hint:null});
 return {...newBattle(1),mission:'first-scout',phase:'quiz',difficulty:'easy',pieces:[
 piece('mission-miner','blue','3',64),piece('mission-flag','blue','F',74),piece('mission-block','blue','B',63),
 piece('mission-bomb','red','B',54),piece('mission-officer','red','7',65),piece('mission-enemy-flag','red','F',34)
 ]};
}
export function at(s,pos){return s.pieces.find(p=>p.pos===pos)}
const validPos=p=>Number.isInteger(p)&&p>=0&&p<100&&!LAKES.includes(p);
export function swapSetup(s,a,b){if(s.phase!=='setup')throw Error('Aufstellung beendet.');const x=at(s,a),y=at(s,b);if(!x||!y||x.side!=='blue'||y.side!=='blue')throw Error('Nur eigene Startfelder.');const n=copy(s);at(n,a).pos=b;const other=n.pieces.find(p=>p.id===y.id);other.pos=a;return n}
export function shuffleSetup(s,seed){if(s.phase!=='setup')throw Error('Aufstellung beendet.');return {...s,pieces:[...setup('blue',seed),...s.pieces.filter(p=>p.side==='red')]}}
export function setDifficulty(s,difficulty){if(s.phase!=='setup'||!Object.hasOwn(AI_LEVELS,difficulty))throw Error('Schwierigkeit nur bei der Aufstellung wählbar.');return {...s,difficulty}}
export function isCardTurn(turn){return (turn-1)%3===0}
export function resumeBattle(s){
 if(s?.phase==='quiz'&&!s.mission&&!isCardTurn(s.turn))return {...s,phase:'move'};
 return s
}
export function start(s){if(s.phase!=='setup')throw Error('Partie läuft bereits.');if(!legalMoves(s,'blue').length)throw Error('Mindestens eine eigene Figur muss ziehen können.');return {...s,phase:'quiz'}}
function steps(pos){const x=pos%10,y=Math.floor(pos/10);return [[0,-1],[0,1],[-1,0],[1,0]].map(([dx,dy])=>({dx,dy,x,y}))}
export function legalMoves(s,side,{quiet=false}={}){const result=[];for(const p of s.pieces){if(p.side!==side||!movable(p.rank))continue;for(const {dx,dy,x,y} of steps(p.pos)){for(let i=1;i<=(p.rank==='2'?9:1);i++){const nx=x+dx*i,ny=y+dy*i;if(nx<0||nx>=10||ny<0||ny>=10)break;const to=ny*10+nx;if(!validPos(to))break;const target=at(s,to);if(target?.side===side)break;if(!target||!quiet){const key=p.id,prev=s.repeats?.[key];if(!(prev&&prev.from===to&&prev.to===p.pos&&prev.count>=3))result.push({from:p.pos,to})}if(target)break}}}return result}
export function combat(a,d){if(d==='F')return 'attacker';if(d==='B')return a==='3'?'attacker':'defender';if(a==='1'&&d==='10')return 'attacker';return +a===+d?'both':+a>+d?'attacker':'defender'}
function addLog(s,msg){s.log=[msg,...s.log].slice(0,12)}
function finish(s,winner){s.winner=winner;s.phase='ended';s.armed=false;s.extra=false;addLog(s,winner==='blue'?'Sieg!':'Niederlage.');return s}
function markMove(s,p,to){const prev=s.repeats[p.id],from=p.pos;for(const id of Object.keys(s.repeats))if(id!==p.id&&s.pieces.find(q=>q.id===id)?.side===p.side)delete s.repeats[id];s.repeats[p.id]={from,to,count:prev&&prev.from===to&&prev.to===from?prev.count+1:1};p.pos=to;p.moved=true;if(Math.abs(to-from)>10||Math.abs(to-from)>1&&Math.floor(to/10)===Math.floor(from/10)){p.known=true;p.hint=null}}
function recordCapture(s,p){s.captured??={blue:{},red:{}};s.captured[p.side]??={};s.captured[p.side][p.rank]=(s.captured[p.side][p.rank]??0)+1}
function moveRaw(s,side,from,to,quiet=false){if(!legalMoves(s,side,{quiet}).some(m=>m.from===from&&m.to===to))throw Error('Ungültiger Zug.');const n=copy(s),a=at(n,from),d=at(n,to);n.lastMove={side,from,to,turn:s.turn,combat:null};if(!d){markMove(n,a,to);return n}a.known=true;d.known=true;a.hint=null;d.hint=null;const outcome=combat(a.rank,d.rank);n.lastMove.combat={attacker:a.rank,defender:d.rank,outcome};if(side==='blue')n.lastPlayerCombat=copy(n.lastMove);addLog(n,(side==='blue'?'Du':'Gegner')+': '+TYPES[a.rank].name+' gegen '+TYPES[d.rank].name+' · '+({attacker:'Angreifer gewinnt',defender:'Verteidiger gewinnt',both:'beide fallen'}[outcome]));if(outcome==='attacker'){recordCapture(n,d);n.pieces=n.pieces.filter(p=>p.id!==d.id);markMove(n,a,to);if(d.rank==='F')return finish(n,side)}else if(outcome==='defender'){recordCapture(n,a);n.pieces=n.pieces.filter(p=>p.id!==a.id)}else{recordCapture(n,a);recordCapture(n,d);n.pieces=n.pieces.filter(p=>p.id!==a.id&&p.id!==d.id)}return n}
export function rewardFor(correct,ms){return !correct?0:ms<=8000?3:ms<=20000?2:1}
export function answerTurn(s,correct,ms,key){if(s.phase!=='quiz')throw Error('Keine Frage in diesem Zug.');return {...s,phase:'move',insights:s.insights+rewardFor(correct,ms),lastQuestion:key??s.lastQuestion,pending:null}}
export function noCard(s){if(s.phase!=='quiz')throw Error('Keine Frage offen.');return {...s,phase:'move',pending:null}}
export function intel(rank){return !movable(rank)?'Fest':+rank<=3?'Niedrig':+rank<=7?'Mittel':'Hoch'}
export function useAbility(s,kind,a,b){if(s.phase!=='move'||s.mission&&kind!=='scout'||s.abilityUsed||!Object.hasOwn(COSTS,kind)||s.insights<COSTS[kind])throw Error('Fähigkeit nicht verfügbar.');const n=copy(s),p=at(n,a),q=at(n,b);if(kind==='scout'||kind==='spy'){if(!p||p.side!=='red'||p.known||kind==='scout'&&p.hint)throw Error('Wähle eine unbekannte gegnerische Figur.');if(kind==='spy'){p.known=true;p.hint=null}else p.hint=intel(p.rank)}
 else if(kind==='mobilize'){if(!legalMoves(n,'blue',{quiet:true}).length)throw Error('Kein zusätzlicher Schritt möglich.');n.extra=true}
 else if(kind==='deceive'){if(!p||!q||p.side!=='blue'||q.side!=='blue'||!movable(p.rank)||!movable(q.rank)||!(Math.abs(a-b)===10||Math.abs(a-b)===1&&Math.floor(a/10)===Math.floor(b/10)))throw Error('Zwei benachbarte bewegliche eigene Figuren wählen.');[p.pos,q.pos]=[q.pos,p.pos];p.known=false;q.known=false;p.hint=null;q.hint=null;p.moved=true;q.moved=true;delete n.repeats[p.id];delete n.repeats[q.id]}
 else if(kind==='retreat')n.armed=true;
 n.insights-=COSTS[kind];n.abilityUsed=true;addLog(n,({scout:'Aufklärung',spy:'Spionage',mobilize:'Mobilisierung',deceive:'Täuschungsmanöver',retreat:'Rückzug vorbereitet'}[kind]));return n}
export function playerMove(s,from,to){if(s.phase!=='move'&&s.phase!=='extra')throw Error('Noch nicht am Zug.');const n=moveRaw(s,'blue',from,to,s.phase==='extra');if(s.mission==='first-scout')return finish(n,n.pieces.some(p=>p.id==='mission-miner')&&!n.pieces.some(p=>p.id==='mission-bomb')?'blue':'red');if(n.winner)return n;if(s.phase==='move'&&n.extra&&legalMoves(n,'blue',{quiet:true}).length){n.phase='extra';n.extra=false}else {n.phase='enemy';n.extra=false}return n}
export function skipExtra(s){if(s.phase!=='extra')throw Error('Kein Zusatzschritt.');return {...s,phase:'enemy',extra:false}}
export function observation(s,side){return {pieces:s.pieces.map(p=>p.side===side?{...p}:{id:p.id,side:p.side,pos:p.pos,rank:p.known?p.rank:null,known:p.known,moved:p.moved}),repeats:Object.fromEntries(Object.entries(s.repeats??{}).filter(([id])=>s.pieces.some(p=>p.id===id&&p.side===side))),turn:s.turn,difficulty:s.difficulty??'hard',captured:copy(s.captured??{blue:{},red:{}})}}
export function chooseEnemyMove(o){return chooseMove(o,{legalMoves,combat,random,types:TYPES,lakes:LAKES})}
export function enemyTurn(s){if(s.phase!=='enemy')throw Error('Gegner nicht am Zug.');const m=chooseEnemyMove(observation(s,'red'));if(!m)return finish(copy(s),'blue');const target=at(s,m.to);if(s.armed&&target&&movable(target.rank)){const choices=legalMoves(s,'blue',{quiet:true}).filter(x=>{if(x.from!==m.to||!(Math.abs(x.to-x.from)===10||Math.abs(x.to-x.from)===1&&Math.floor(x.to/10)===Math.floor(x.from/10)))return false;const candidate=copy(s);at(candidate,x.from).pos=x.to;return legalMoves(candidate,'red').some(z=>z.from===m.from&&z.to===m.to)});if(choices.length)return {...s,phase:'retreat',attack:m,retreatOptions:choices.map(x=>x.to)}}return completeEnemy(s,m)}
function completeEnemy(s,m){const n=moveRaw(s,'red',m.from,m.to);if(n.winner)return n;if(!legalMoves(n,'blue').length)return finish(n,'red');return {...n,phase:isCardTurn(n.turn+1)?'quiz':'move',turn:n.turn+1,abilityUsed:false,armed:false,attack:null,retreatOptions:[]}}
export function resolveRetreat(s,to=null){if(s.phase!=='retreat')throw Error('Kein Rückzug offen.');let n=copy(s);if(to!==null){if(!s.retreatOptions.includes(to))throw Error('Ungültiger Rückzug.');const p=at(n,n.attack.to);markMove(n,p,to);addLog(n,'Einheit zurückgezogen.')}const result=completeEnemy(n,n.attack);if(to!==null)result.lastMove.retreat={from:s.attack.to,to};return result}
