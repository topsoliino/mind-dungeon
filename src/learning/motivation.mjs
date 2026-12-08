export const GOALS=[10,20,30,50];
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'});
export function learningDay(now=Date.now()){const p=Object.fromEntries(formatter.formatToParts(new Date(now)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}
export function shiftDay(day,delta){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10)}
export function weekStart(now=Date.now()){const day=learningDay(now),d=new Date(day+'T12:00:00Z');return shiftDay(day,-((d.getUTCDay()+6)%7))}
export function goalFor(progress={}){return GOALS.includes(progress.motivation?.goal)?progress.motivation.goal:20}
export function setGoal(progress,goal){if(!GOALS.includes(goal))throw Error('Ungültiges Tagesziel.');return {...progress,motivation:{...progress.motivation,goal}}}
export function recordMotivation(progress,key,correct,now=Date.now()){
 const m=progress.motivation??{},day=learningDay(now),week=weekStart(now),days={...m.days},weeks={...m.weeks},today=Array.isArray(days[day])?days[day]:[],thisWeek=Array.isArray(weeks[week])?weeks[week]:[];
 const first=!today.includes(key);if(first)days[day]=[...today,key];if(!thisWeek.includes(key))weeks[week]=[...thisWeek,key];
 for(const d of Object.keys(days))if(d<shiftDay(day,-7))delete days[d];
 for(const w of Object.keys(weeks))if(w<shiftDay(week,-28))delete weeks[w];
 const activity={...m.activity,[day]:true};
 return {...progress,motivation:{...m,days,weeks,activity,xp:(Number.isFinite(m.xp)?m.xp:0)+(first?(correct?10:5):0)}};
}
export function weeklyAnswers(progress={},now=Date.now()){const w=weekStart(now);return Array.from({length:7},(_,i)=>progress.dailyLearning?.[shiftDay(w,i)]?.answered??0).reduce((sum,n)=>sum+(Number.isSafeInteger(n)&&n>=0?n:0),0)}
export function motivationStats(progress={},now=Date.now()){
 const m=progress.motivation??{},day=learningDay(now),week=weekStart(now),activity=m.activity??{};
 let cursor=activity[day]?day:shiftDay(day,-1),streak=0;while(activity[cursor]){streak++;cursor=shiftDay(cursor,-1)}
 const sorted=Object.keys(activity).filter(d=>activity[d]&&d<=day).sort();let best=0,run=0,prev=null;for(const d of sorted){run=prev&&shiftDay(prev,1)===d?run+1:1;best=Math.max(best,run);prev=d}
 return {day,week,today:m.days?.[day]?.length??0,weekly:weeklyAnswers(progress,now),xp:m.xp??0,goal:goalFor(progress),streak,best,activeToday:!!activity[day]};
}
export function rankRows(rows){const sorted=[...rows].sort((a,b)=>b.score-a.score||String(a.user_id).localeCompare(String(b.user_id)));let rank=0,last=null;return sorted.map((row,i)=>{if(i===0||row.score!==last)rank=i+1;last=row.score;return {...row,rank}})}
