export function questionKey(packId,id){return JSON.stringify([packId,id])}
// Ampel deadlines use the lifetime count of answered cards, not real time.
export const REVIEW_CHOICES=Object.freeze({red:5,yellow:15,green:null});
export function nextQuestion(packs,progress={},avoid=null){
 const review=progress.review??{},count=progress.answered??0;
 const available=packs.flatMap(p=>p.questions.map(q=>({packId:p.packId,key:questionKey(p.packId,q.id),q}))).filter(r=>{const x=review[r.key];return x?.rating!=='green'});
 const due=available.filter(r=>{const x=review[r.key];return !x?.rating||x.due<=count});
 const pool=due.length?due:available.filter(r=>['red','yellow'].includes(review[r.key]?.rating));
 if(!pool.length)return null;
 return (due.length&&pool.length>1?pool.filter(r=>r.key!==avoid):pool).sort((a,b)=>{const x=review[a.key],y=review[b.key];const score=r=>!r?1:r.due<=count?0:2;return score(x)-score(y)||(x?.due??0)-(y?.due??0)||(x?.attempts??0)-(y?.attempts??0)||Number(a.key===avoid)-Number(b.key===avoid)})[0]
}
export const normalizeAnswer=v=>String(v??'').toLowerCase().trim().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
export function isCorrect(q,v){if(q.type==='single-choice')return Number.isInteger(v)&&v===q.correctIndex;if(q.type==='multiple-choice')return Array.isArray(v)&&v.length===q.correctIndices.length&&new Set(v).size===v.length&&v.every(i=>q.correctIndices.includes(i));if(q.type==='free-text'){const n=normalizeAnswer(v);return !!n&&q.answers.some(a=>normalizeAnswer(a)===n)}return false}


/** Learning progress is independent of battle state; retain unknown legacy fields. */
export function recordAnswer(progress,key,correct,rating=null){
 const p=structuredClone(progress??{});
 if(typeof key!=='string'||!key)throw Error('Keine Karte verfügbar.');
 if(rating!==null&&!Object.hasOwn(REVIEW_CHOICES,rating))throw Error('Ungültige Lernampel.');
 p.answered=(p.answered??0)+1;p.correct=(p.correct??0)+(correct?1:0);p.artifacts=p.artifacts??0;p.review=p.review??{};const r=p.review[key]??{};
 p.review[key]={attempts:(r.attempts??0)+1,correct:(r.correct??0)+(correct?1:0),due:rating==='green'?null:p.answered+(rating===null?(correct?12:3):REVIEW_CHOICES[rating]),...(rating!==null?{rating}:{})};
 return p;
}
