import * as E from './engine.mjs?v=205';
import {shouldReviewEnemy,moveSummary,ownCombat,ownCombatSummary,pieceInfo} from './presentation.mjs?v=205';
import {unitArt,abilityArt} from './art.mjs?v=203';
import {nextQuestion,questionKey,isCorrect,recordAnswer} from '../learning/review.mjs?v=205';
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
const abilityLabels={scout:'Aufklärung',spy:'Spionage',mobilize:'Mobilisierung',deceive:'Täuschung',retreat:'Rückzug'};
import {animateMove, animateIntel, enableImpactAudio} from './motion.mjs?v=206';
export class BattleUI{
 constructor({getSave,getPacks,getBattleKey=()=> 'strategoBattle',commit,notice,home}){Object.assign(this,{getSave,getPacks,getBattleKey,commit,notice,home});this.inspected=null;this.attackTarget=null;this.selected=null;this.mode=null;this.card=null;this.feedback=null;this.started=0;this.running=false;this.timer=null;this.acknowledgedTurn=null;this.reviewingMove=false;
 $('battle-view').addEventListener('pointerdown',enableImpactAudio);
 $('battle-view').addEventListener('keydown',enableImpactAudio);
 $('battle-attack-confirm').onclick=()=>{if(!this.running&&this.attackTarget!==null&&this.selected!==null){const from=this.selected,to=this.attackTarget;this.move(from,to)}};
 $('battle-next-card').onclick=()=>{if(this.running||!this.reviewingMove)return;this.acknowledgedTurn=this.state()?.lastMove?.turn;this.reviewingMove=false;this.inspected=null;this.advance()};
 $('battle-quiz-home').onclick=()=>$('battle-home').click();
 $('battle-home').onclick=()=>{if(!this.running){if(this.feedback&&!confirm('Antwort noch nicht gespeichert. Partie pausieren?'))return;this.leave();home()}};
 $('battle-shuffle').onclick=()=>this.change(s=>E.shuffleSetup(s,Math.floor(Math.random()*4294967296)));
 $('battle-difficulty').onchange=e=>this.change(s=>E.setDifficulty(s,e.target.value));
 $('battle-start').onclick=()=>this.change(E.start);
 $('battle-skip-extra').onclick=()=>this.change(E.skipExtra);
 $('battle-no-retreat').onclick=()=>this.change(s=>E.resolveRetreat(s,null));
 $('battle-cancel-ability').onclick=()=>{this.mode=null;this.selected=null;this.attackTarget=null;this.draw()};
 }
 state(){return this.getSave()?.progress?.[this.getBattleKey()]??null}
 leave(){clearTimeout(this.timer);this.timer=null;this.selected=null;this.mode=null;this.card=null;this.feedback=null;this.reviewingMove=false;this.acknowledgedTurn=null;this.inspected=null;this.attackTarget=null}
 enter(){this.leave();this.reviewingMove=shouldReviewEnemy(this.state(),this.acknowledgedTurn);this.draw();this.advance()}
 move(from,to){return this.change(s=>E.playerMove(s,from,to),null,{kind:'move'})}
 async change(fn,progressFn=null,effect=null){
  if(this.running||!this.state())return;
  this.running=true;
  this.draw();
  let ok=false;
  try{
   const current=this.state(), n=fn(current);
   const progress=progressFn?progressFn(this.getSave().progress):{...this.getSave().progress};
   progress[this.getBattleKey()]=n;
   ok=await this.commit(progress);
   if(ok){
    this.selected=null;this.mode=null;this.attackTarget=null;this.inspected=null;
    const board=$('battle-board');
    if(!$('battle-view').hidden){
     if(effect?.kind==='scout'||effect?.kind==='spy'){
      const target=E.at(n,effect.pos);
      this.inspected=effect.pos;
      await animateIntel(board,effect.pos,effect.kind,effect.kind==='spy'?target.rank:target.hint);
     }else{
      const enemy=['enemy','retreat'].includes(current.phase)&&n.lastMove?.side==='red'&&n.lastMove.turn===current.turn&&['quiz','ended'].includes(n.phase);
      if(enemy||effect?.kind==='move'){
       this.reviewingMove=shouldReviewEnemy(n,this.acknowledgedTurn);
       $('battle-message').textContent=enemy?'Der Gegner zieht …':'Deine Figur zieht …';
       await animateMove(board,n.lastMove);
      }
     }
    }
   }
  }catch(e){this.notice(e.message,true)}
  finally{this.running=false;this.draw();if(ok)this.advance()}
  return ok
 }
 advance(){if($('battle-view').hidden||this.running)return;const s=this.state();if(!s)return;if(shouldReviewEnemy(s,this.acknowledgedTurn)){this.reviewingMove=true;this.draw();return}if(s.phase==='quiz'&&!this.card){this.card=nextQuestion(this.getPacks(),this.getSave().progress,s.lastQuestion);if(!this.card){this.draw();return}this.feedback=null;this.started=performance.now();this.draw()}else if(s.phase==='enemy'&&!this.timer){this.timer=setTimeout(()=>{this.timer=null;this.change(E.enemyTurn)},350)}}
 click(pos){if(this.running)return;const s=this.state(),p=E.at(s,pos);this.inspected=p?pos:null;if(this.reviewingMove||s.phase==='ended'){this.draw();return;}if(s.phase==='setup'){if(p?.side!=='blue'){this.draw();return}if(this.selected===null){this.selected=pos;this.draw()}else if(this.selected===pos){this.selected=null;this.draw()}else this.change(s=>E.swapSetup(s,this.selected,pos));return}
 if(s.phase==='retreat'){if(s.retreatOptions.includes(pos))this.change(s=>E.resolveRetreat(s,pos));return}
 if(!['move','extra'].includes(s.phase))return;
 if(this.mode==='spy'||this.mode==='scout'){if(p?.side==='red')this.change(s=>E.useAbility(s,this.mode,pos),null,{kind:this.mode,pos});return}
 if(this.mode==='deceive'){if(p?.side!=='blue'||!E.movable(p.rank))return;if(this.selected===null){this.selected=pos;this.draw()}else if(this.selected===pos){this.selected=null;this.draw()}else this.change(s=>E.useAbility(s,'deceive',this.selected,pos));return}
 if(this.selected!==null&&E.legalMoves(s,'blue',{quiet:s.phase==='extra'}).some(m=>m.from===this.selected&&m.to===pos)){
 if(p?.side==='red'&&this.attackTarget!==pos){this.attackTarget=pos;this.draw();return}
 this.move(this.selected,pos);return}
 this.attackTarget=null;this.selected=p?.side==='blue'&&E.movable(p.rank)&&this.selected!==pos?pos:null;this.draw()}
 draw(){const s=this.state();if(!s)return;const phase=s.phase;
 $('battle-turn').textContent='Zug '+s.turn;$('battle-difficulty').value=s.difficulty??'hard';$('battle-difficulty').disabled=this.running||phase!=='setup';$('battle-insights').replaceChildren(abilityArt('insight'),document.createTextNode(String(s.insights)));$('battle-insights').setAttribute('aria-label',s.insights+' Geistesblitze');
 $('battle-message').textContent=({setup:'Aufstellung: Zwei eigene Figuren antippen, um sie zu tauschen.',quiz:'Beantworte die Karte vor deinem Zug.',move:'Wähle eine Figur und ihr Zielfeld.',extra:'Zusätzlicher Schritt ohne Angriff.',enemy:'Der Gegner zieht …',retreat:'Wähle ein freies Rückzugsfeld oder verzichte.',ended:s.winner==='blue'?'Sieg!':'Niederlage.'}[phase]);
 if(this.reviewingMove)$('battle-message').textContent='Rundenauswertung';if(s.mission&&phase==='ended')$('battle-message').textContent=s.winner==='blue'?'Mission erfüllt · Bombe entschärft!':'Mission gescheitert · Mineur verloren.';if(this.mode)$('battle-message').textContent=this.mode==='deceive'?'Zwei benachbarte eigene bewegliche Figuren wählen.':'Unbekannte gegnerische Figur wählen.';
 $('battle-mission').hidden=!s.mission;$('battle-mission-text').textContent=phase==='ended'?(s.winner==='blue'?'Dein Mineur hat den Weg freigeräumt.':'Ein Mineur besiegt Bomben, aber keinen Major. Du kannst die Mission erneut versuchen.'):'Vor deinem Mineur stehen zwei verdeckte Figuren. Nutze einen Geistesblitz zur Aufklärung oder wage den Angriff.';
 const info=pieceInfo(E.at(s,this.inspected),E.TYPES);$('battle-piece-info').hidden=!info;$('battle-piece-title').textContent=info?.title??'';$('battle-piece-detail').textContent=info?.detail??'';$('battle-attack-confirm').hidden=this.attackTarget===null||this.running;$('battle-attack-confirm').disabled=this.running;
 const board=$('battle-board');board.replaceChildren();const moves=this.selected!==null&&!this.mode&&['move','extra'].includes(phase)?E.legalMoves(s,'blue',{quiet:phase==='extra'}).filter(x=>x.from===this.selected).map(x=>x.to):[];
 for(let pos=0;pos<100;pos++){const p=E.at(s,pos),lake=E.LAKES.includes(pos),b=el('button',null,'battle-cell '+((Math.floor(pos/10)+pos%10)%2?'alt':'')+(lake?' lake':''));b.type='button';b.style.setProperty('--wash-x',((pos*17)%19-9)+'px');b.style.setProperty('--wash-y',((pos*11)%17-8)+'px');b.disabled=this.running||lake||phase==='enemy'||phase==='quiz'&&!this.reviewingMove;if(pos===this.selected)b.classList.add('selected');if(pos===this.attackTarget)b.classList.add('attack-target');if(pos===this.inspected)b.classList.add('inspected');const trace=phase==='retreat'?s.attack:s.lastMove?.side==='red'&&['quiz','move','ended'].includes(phase)?s.lastMove:null;if(trace?.from===pos)b.classList.add('enemy-origin');if(trace?.to===pos)b.classList.add('enemy-destination');if(moves.includes(pos)||phase==='retreat'&&s.retreatOptions.includes(pos))b.classList.add('legal');if(p){const show=p.side==='blue'||p.known,txt=show?E.TYPES[p.rank].symbol:p.hint?({Fest:'•',Niedrig:'L',Mittel:'M',Hoch:'H'}[p.hint]):'?',piece=el('span',null,'battle-piece '+p.side+(p.known?' exposed':''));piece.append(unitArt(show?p.rank:null));if(show&&p.rank!=='F'&&p.rank!=='B'||!show&&p.hint)piece.append(el('span',txt,'rank-label'+(!show?' hint':'')));b.append(piece);b.setAttribute('aria-label',(p.side==='blue'?'Eigene ':'Gegnerische ')+(show?E.TYPES[p.rank].name:p.hint??'unbekannte Figur'))}else b.setAttribute('aria-label',lake?'See':'Freies Feld '+(pos+1));b.onclick=()=>this.click(pos);board.append(b)}
 $('battle-setup').hidden=phase!=='setup';$('battle-shuffle').disabled=this.running;$('battle-start').disabled=this.running;$('battle-skip-extra').hidden=phase!=='extra';$('battle-no-retreat').hidden=phase!=='retreat';$('battle-skip-extra').disabled=this.running;$('battle-no-retreat').disabled=this.running;
 const abilities=$('battle-abilities');abilities.replaceChildren();abilities.hidden=phase!=='move';for(const [kind,cost] of Object.entries(E.COSTS)){if(s.mission&&kind!=='scout')continue;const b=el('button');b.append(abilityArt(kind),el('span',abilityLabels[kind]+' · '+cost+' ϟ'));b.setAttribute('aria-pressed',String(this.mode===kind));b.disabled=this.running||s.abilityUsed||s.insights<cost;b.onclick=()=>{if(kind==='mobilize'||kind==='retreat')this.change(s=>E.useAbility(s,kind));else{this.mode=kind;this.selected=null;this.attackTarget=null;this.draw()}};abilities.append(b)}$('battle-cancel-ability').hidden=!this.mode;
 const own=ownCombat(s);$('battle-own-result').hidden=!own;$('battle-own-result').textContent=ownCombatSummary(own,E.TYPES);const enemy=s.lastMove?.side==='red'&&(this.reviewingMove||phase==='ended')?s.lastMove:null;$('battle-enemy-result').hidden=!enemy;$('battle-enemy-result').textContent=enemy?moveSummary(enemy,E.TYPES):'';$('battle-log').textContent=own||enemy?'':s.log[0]??'';$('battle-next-card').hidden=!this.reviewingMove;$('battle-next-card').disabled=this.running;$('battle-legend').hidden=phase==='quiz'&&!this.reviewingMove;$('battle-quiz').hidden=phase!=='quiz'||this.reviewingMove;if(phase==='quiz'&&!this.reviewingMove)this.drawQuiz();else {this.card=null;this.feedback=null}
 }
 drawQuiz(){const body=$('battle-quiz-body');body.replaceChildren();const c=this.card;
 if(!c){$('battle-pack').textContent='Lernampel';$('battle-question').textContent='Keine fällige Karte';const b=el('button','Zug ohne Geistesblitz fortsetzen','primary');b.disabled=this.running;b.onclick=()=>this.change(E.noCard);body.append(el('p','Alle aktiven Karten sind grün oder es ist kein Fragenpaket verfügbar. Du kannst weiterspielen.'),b);return}
 const q=c.q;$('battle-question').textContent=q.prompt;$('battle-pack').textContent=this.getPacks().find(p=>p.packId===c.packId)?.title??'';
 if(q.image){const img=el('img');img.className='question-image';img.src=q.image.src.startsWith('questions/')?new URL('../../'+q.image.src,import.meta.url).href:q.image.src;img.alt=q.image.alt;body.append(img);if(q.image.caption)body.append(el('p',q.image.caption,'muted'))}
 if(this.feedback){const {correct,ms}=this.feedback;body.append(el('p',(correct?'Richtig':'Falsch')+' · +'+E.rewardFor(correct,ms)+' Geistesblitze · '+(ms/1000).toFixed(1)+' s',correct?'result-good':'result-bad'));body.append(el('p','Lösung: '+(q.type==='free-text'?q.answers.join(' / '):q.type==='single-choice'?q.choices[q.correctIndex]:q.correctIndices.map(i=>q.choices[i]).join(' · '))),el('p',q.explanation));if(q.source)body.append(el('p',q.source.document+' · S. '+q.source.page,'muted'));const ratings=el('div',null,'review-choices');for(const [rating,label] of [['red','Rot · in 5 Fragen'],['yellow','Gelb · in 15 Fragen'],['green','Grün · aus dem Stapel']]){const b=el('button',label,'review-'+rating);b.disabled=this.running;b.onclick=()=>this.change(s=>E.answerTurn(s,correct,ms,c.key),p=>recordAnswer(p,c.key,correct,rating));ratings.append(b)}body.append(ratings);return}
 body.append(el('p','Richtig: ϟ 3 bis 8 s · ϟ 2 bis 20 s · sonst ϟ 1','muted'));
 const form=el('form');let fields=[];if(q.type==='free-text'){const l=el('label','Deine Antwort'),input=el('textarea');input.required=true;l.append(input);form.append(l);fields=[input]}else q.choices.forEach((v,i)=>{const l=el('label',null,'quiz-choice'),input=el('input');input.type=q.type==='multiple-choice'?'checkbox':'radio';input.name='battle-choice';input.value=i;l.append(input,el('span',v));form.append(l);fields.push(input)});
 const b=el('button','Antwort prüfen','primary');b.type='submit';b.disabled=this.running;form.append(b);form.onsubmit=e=>{e.preventDefault();if(this.running||this.feedback)return;const v=q.type==='free-text'?fields[0].value:q.type==='multiple-choice'?fields.filter(x=>x.checked).map(x=>+x.value):fields.find(x=>x.checked)?+fields.find(x=>x.checked).value:null;if(v===null||typeof v==='string'&&!v.trim()||Array.isArray(v)&&!v.length){this.notice('Bitte eine Antwort eingeben.',true);return}this.feedback={correct:isCorrect(q,v),ms:Math.max(0,performance.now()-this.started)};this.drawQuiz()};body.append(form)
 }
}
