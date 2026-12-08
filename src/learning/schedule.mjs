import {questionKey,recordAnswer} from './review.mjs';
import {recordMotivation} from './motivation.mjs';
export const DAY=86400000;
export function dayKey(now=Date.now()){const d=new Date(now);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
export const LABELS={new:'Neu',red:'Unsicher',yellow:'In Arbeit',green:'Gefestigt'};
export function cardsFor(packs,progress={}){
 return packs.flatMap(p=>p.questions.map(q=>{const key=questionKey(p.packId,q.id);return {key,packId:p.packId,packTitle:p.title,q:{...q,...progress.cardEdits?.[key]}}}));
}
export function ratingFor(progress,key){return progress.review?.[key]?.rating??'new'}
export function dueFor(progress,key,now=Date.now()){const r=progress.review?.[key];return !r||!Number.isFinite(r.dueAt)||r.dueAt<=now}
export function selectCards(cards,progress={},mode='due',now=Date.now()){
 return cards.filter(c=>mode==='marked'?!!progress.markedCards?.[c.key]:mode==='weak'?['red','yellow'].includes(ratingFor(progress,c.key)):mode==='all'||dueFor(progress,c.key,now)).sort((a,b)=>{
 const priority={red:0,yellow:1,new:2,green:3};return priority[ratingFor(progress,a.key)]-priority[ratingFor(progress,b.key)]||(progress.review?.[a.key]?.dueAt??0)-(progress.review?.[b.key]?.dueAt??0)
 });
}
export function reviewCard(progress,key,correct,rating,now=Date.now()){
 if(!['red','yellow','green'].includes(rating))throw Error('Ungültige Bewertung');
 const old=progress?.review?.[key]??{};
 const effective=!correct&&rating==='green'?'yellow':rating;
 const next=recordAnswer(progress,key,correct,effective);
 const streak=effective==='green'&&correct?(old.rating==='green'?(old.streak??0):0)+1:0;
 const interval=effective==='red'?0:effective==='yellow'?1:Math.min(60,3*2**Math.min(5,streak-1));
 next.review[key]={...old,...next.review[key],streak,intervalDays:interval,dueAt:now+(effective==='red'?600000:interval*DAY),lastReviewedAt:now};
 const day=dayKey(now),stats=next.dailyLearning??{},entry=stats[day]??{};next.dailyLearning={...stats,[day]:{answered:(entry.answered??0)+1,correct:(entry.correct??0)+(correct?1:0)}};next.dailyTrackingSince=next.dailyTrackingSince??day;
 return recordMotivation(next,key,correct,now);
}
export function markCard(progress,key){const p={...progress,markedCards:{...progress.markedCards}};if(p.markedCards[key])delete p.markedCards[key];else p.markedCards[key]=true;return p}
export function editCard(progress,key,patch){return {...progress,cardEdits:{...progress.cardEdits,[key]:patch}}}
export function summarize(cards,progress={},now=Date.now()){const s={new:0,red:0,yellow:0,green:0,due:0,marked:0,total:cards.length};for(const c of cards){s[ratingFor(progress,c.key)]++;if(dueFor(progress,c.key,now))s.due++;if(progress.markedCards?.[c.key])s.marked++}return s}
