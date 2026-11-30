(function(root){
 'use strict';
 const ranks=['common','rare','epic','legendary','mythic'];
 const tables=[[.16,.045,.012,.002,0],[.17,.055,.018,.004,.001],[.17,.065,.027,.007,.002],[.17,.075,.038,.012,.004],[.17,.08,.045,.018,.007]];
 function chances(stage){return tables[Math.max(0,Math.min(4,Math.floor(Number(stage)||1)-1))].slice();}
 function rank(roll,stage=1){let edge=0;const p=chances(stage);for(let i=0;i<ranks.length;i++){edge+=p[i];if(roll<edge)return ranks[i];}return null;}
 function gearKind(roll){return roll<.5?'weapon':'armor';}
 function chestRank(roll,stage=1){const p=chances(stage),sum=p.reduce((a,b)=>a+b,0);return rank(Math.min(1-Number.EPSILON,Math.max(0,roll))*sum,stage)||'common';}
 function skeletonBones(enemy,rng=Math.random){if(!enemy.skeleton)return null;const large=enemy.boss||enemy.size>=1.2;if(rng()>=(large?.75:.55))return null;return {kind:'bones',id:'bones',rarity:'common',bundle:rng()<(large?.50:.22)?3:1,source:'Skelettbeute'};}
 const api={ranks,chances,rank,gearKind,chestRank,skeletonBones};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DungeonLoot=api;
})(typeof window==='undefined'?globalThis:window);
