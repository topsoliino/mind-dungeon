import {progressDelta} from '../src/sync.mjs';
const utf8=v=>new TextEncoder().encode(JSON.stringify(v)).length;
const before={review:Object.fromEntries(Array.from({length:300},(_,i)=>['card-'+i,{attempts:5,correct:4,rating:'green',dueAt:1890000000000,intervalDays:12}])),answered:1500,correct:1200,motivation:{xp:15000},profileAppearance:{kind:'photo',data:'data:image/jpeg;base64,'+'A'.repeat(16000)}};
const after=structuredClone(before);after.review['card-4'].attempts++;after.answered++;after.correct++;after.motivation.xp+=10;
console.log({oldUpload: utf8(before),newUpload:utf8(progressDelta(before,after)),model:'illustrative synthetic progress, not live traffic'});
for(const users of [10,50,100,500]){const old=users*20*(50*56749+2680277+56749),next=users*(2680277+20*(50*100+1000+56749));console.log({users,oldGB:old/1e9,optimizedGB:next/1e9})}
