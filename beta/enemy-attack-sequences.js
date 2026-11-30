// Timelines on the original multi-view Blender poses. Times are simulation seconds.
(function(root){
 'use strict';
 const moves={
  'hook-cut':{duration:.98,impact:.57,poses:[
   [0,.28,'strike',0,.22],[.28,.57,'slash',.05,.48],[.57,.98,'slash',.48,1]]},
  'cross-step':{duration:1.04,impact:.63,poses:[
   [0,.34,'run',0,.65],[.34,.63,'strike',0,.47],[.63,1.04,'strike',.47,1]]},
  'split-shot':{duration:1.12,impact:.68,poses:[
   [0,.46,'shoot',0,.51],[.46,.68,'shoot',.51,.59],[.68,1.12,'shoot',.60,1]]},
  'spring-bite':{duration:.83,impact:.46,reach:45,damage:8,label:'Sprungbiss',poses:[
   [0,.20,'stalk',.38,.66],[.20,.43,'jump',0,.73],[.43,.83,'bite',.17,1]]},
  'flank-nip':{duration:.88,impact:.53,reach:48,damage:6,label:'Flankenbiss',poses:[
   [0,.31,'dodge',0,.85],[.31,.53,'bite',0,.48],[.53,.88,'back',.12,.84]]},
  'tail-sweep':{duration:.97,impact:.52,reach:42,damage:5,label:'Schwanzfeger',poses:[
   [0,.25,'stalk',.10,.55],[.25,.67,'strafe-right',0,1],[.67,.97,'back',.18,.74]]}
 };
 function pose(name,age){
  const frames=moves[name].poses;
  const [start,end,clip,from,to]=frames.find(f=>age<f[1])||frames[frames.length-1];
  const u=Math.max(0,Math.min(1,(age-start)/(end-start)));
  return {clip,t:from+(to-from)*u};
 }
 function windowTime(before,after,start,end){
  return Math.max(0,Math.min(after,end)-Math.max(before,start));
 }
 root.DungeonEnemySequences={moves,pose,windowTime};
})(typeof window==='undefined'?globalThis:window);
