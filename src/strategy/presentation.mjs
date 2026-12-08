// Public move presentation; no access to unrevealed ranks.
export function shouldReviewEnemy(s,acknowledgedTurn=null){return s?.phase==='quiz'&&s.lastMove?.side==='red'&&!!s.lastMove.combat&&s.lastMove.turn===s.turn-1&&s.lastMove.turn!==acknowledgedTurn&&s.lastMove.turn!==s.reviewedTurn}
export function moveSummary(event,types){if(!event)return '';const label=event.side==='red'?'Gegner':'Du';const c=event.combat;if(!c)return label+(event.retreat?' zieht nach deinem Rückzug.':' bewegt eine Figur.');const result={attacker:'Angreifer gewinnt',defender:'Verteidiger gewinnt',both:'Beide Figuren fallen'}[c.outcome];return label+': '+types[c.attacker].name+' gegen '+types[c.defender].name+' · '+result}
export function motionDuration(from,to,reduced=false){if(reduced)return 0;const dist=Math.abs(from%10-to%10)+Math.abs(Math.floor(from/10)-Math.floor(to/10));return Math.min(800,320+dist*75)}

/** Return the player's most recent combat only for the round currently being presented. */
export function ownCombat(s){
 const round=s?.lastMove?.side==='red'&&s.lastMove.turn===s.turn-1?s.turn-1:s?.turn;
 const event=s?.lastPlayerCombat??(s?.lastMove?.side==='blue'&&s.lastMove.combat?s.lastMove:null);
 return event?.combat&&event.turn===round?event:null;
}
export function ownCombatSummary(event,types){
 if(!event?.combat)return '';
 const {attacker,defender,outcome}=event.combat;
 const a=types[attacker].name,d=types[defender].name;
 return 'Dein Angriff: '+a+' gegen '+d+' · '+({attacker:'Deine Figur gewinnt.',defender:'Deine Figur fällt.',both:'Beide Figuren fallen.'}[outcome]);
}
const traits={F:'Unbeweglich · vor dem Gegner schützen',B:'Unbeweglich · nur Mineure entschärfen sie',1:'Besiegt den Marschall nur beim eigenen Angriff',2:'Zieht beliebig weit geradeaus, wenn der Weg frei ist',3:'Entschärft Bomben',10:'Höchster Rang · gefährdet durch angreifenden Spion'};
const groups={Fest:'Unbeweglich (Bombe oder Flagge)',Niedrig:'Niedriger Rang (1–3)',Mittel:'Mittlerer Rang (4–7)',Hoch:'Hoher Rang (8–10)'};
/** Input may contain private ranks; only visible ranks, public hints and moves enter the output. */
export function pieceInfo(p,types){
 if(!p)return null;
 const own=p.side==='blue',visible=own||p.known;
 if(!visible)return {title:'Gegner · '+(groups[p.hint]??'unbekannte Figur'),detail:p.moved?'Bereits bewegt · keine Bombe oder Flagge.':'Noch keine Bewegung beobachtet.'};
 const type=types[p.rank];if(!type)return null;
 return {title:(own?'Eigene Figur':'Gegner · enthüllt')+' · '+type.name+(p.rank==='F'||p.rank==='B'?'':' · Rang '+p.rank),detail:(traits[p.rank]??'Zieht ein Feld waagerecht oder senkrecht. gegen niedrigere Ränge im Vorteil.')+(p.moved?' · Bereits bewegt.':' · Noch nicht bewegt.')};
}

export function abilityTargets(pieces,kind,selected=null){
 const own=pieces.filter(p=>p.side==='blue'&&p.rank!=='B'&&p.rank!=='F');
 const neighbors=(a,b)=>Math.abs(a%10-b%10)+Math.abs(Math.floor(a/10)-Math.floor(b/10))===1;
 if(kind==='deceive')return new Set(own.filter(p=>selected===null?own.some(q=>neighbors(p.pos,q.pos)):neighbors(p.pos,selected)).map(p=>p.pos));
 return new Set(pieces.filter(p=>p.side==='red'&&!p.known&&(kind==='spy'||kind==='scout'&&!p.hint)).map(p=>p.pos));
}
export function nextCardLabel(turn,phase){
 if(phase==='quiz')return 'Kartenrunde';
 const distance=3-(turn-1)%3;
 return 'Nächste Karte in '+distance+(distance===1?' Zug':' Zügen');
}
