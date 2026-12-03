// Canonical coordinates: four lanes, eight downstream stages, independent of screen orientation.
export const GRID={lanes:4,depths:8,step:150,half:36};
export const RULES={correct:4,wrong:8,maxNodes:32,draftEvery:3,sourceStock:12};
export const TYPES={
 urquelle:{name:'Urquelle',description:'Richtige Antwort → 1 X',inputs:0,outputs:1},
 schrank:{name:'Schrank',description:'Speichert Ressourcen; gibt sie bei Anschluss weiter.',inputs:1,outputs:1},
 spiegel2:{name:'Doppelspiegel',description:'Vervielfacht einen Impuls auf zwei Ausgänge.',inputs:1,outputs:2},
 spiegel3:{name:'Tripelspiegel',description:'Vervielfacht einen Impuls auf drei Ausgänge.',inputs:1,outputs:3},
 spiegel4:{name:'Vierfachspiegel',description:'Vervielfacht einen Impuls auf vier Ausgänge.',inputs:1,outputs:4},
 quelleX:{name:'X-Quelle',description:'12 X Vorrat; erzeugt 1 X je Produktionstakt.',inputs:0,outputs:1,resource:'X'},
 quelleY:{name:'Y-Quelle',description:'12 Y Vorrat; erzeugt 1 Y je Produktionstakt.',inputs:0,outputs:1,resource:'Y'},
 waage:{name:'Waage',description:'Verwandelt 3 X in 1 Y.',inputs:1,outputs:1}
};
const copy=v=>JSON.parse(JSON.stringify(v));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const key=(lane,depth)=>lane+':'+depth;
export function validCell(lane,depth){return Number.isInteger(lane)&&lane>=0&&lane<GRID.lanes&&Number.isInteger(depth)&&depth>=0&&depth<GRID.depths}
export function normalizeGuild(raw={}){
 const g=copy(raw??{});const legacy=g.schema!==2;
 g.schema=2;g.stability=clamp(Number.isFinite(g.stability)?g.stability:100,0,100);
 let entities=Array.isArray(g.entities)?g.entities:[];if(!entities.some(n=>n.id==='origin'))entities.unshift({id:'origin',type:'urquelle'});
 const origin=entities.find(n=>n.id==='origin');entities=[origin,...entities.filter(n=>n.id!=='origin')];const used=new Set(),ids=new Set();g.entities=[];
 const legacyDepth=new Map(entities.map(n=>[n.id,n.id==='origin'?0:1]));if(legacy){const links=Array.isArray(g.strands)?g.strands:[];for(let pass=0;pass<7;pass++){let changed=false;for(const s of links){if(!legacyDepth.has(s.from)||!legacyDepth.has(s.to)||s.to==='origin')continue;const d=Math.min(7,legacyDepth.get(s.from)+1);if(d>legacyDepth.get(s.to)){legacyDepth.set(s.to,d);changed=true}}if(!changed)break}entities.sort((a,b)=>legacyDepth.get(a.id)-legacyDepth.get(b.id))}
 for(const n of entities){if(!n.id||ids.has(n.id)||g.entities.length>=32)continue;let lane=n.lane,depth=n.depth;
  if(n.id==='origin'&&(!validCell(lane,depth)||legacy)){lane=1;depth=0}
  if(!validCell(lane,depth)||used.has(key(lane,depth))){let found=false;const preferred=legacy?legacyDepth.get(n.id)??0:0;const depths=[...Array.from({length:8-preferred},(_,i)=>i+preferred),...Array.from({length:preferred},(_,i)=>i)];for(const d of depths){for(const l of [1,2,0,3]){if(!used.has(key(l,d))){lane=l;depth=d;found=true;break}}if(found)break}}
  const type=n.id==='origin'?'urquelle':n.type==='test-schrank'?'schrank':TYPES[n.type]&&n.type!=='urquelle'?n.type:'schrank';
  const stock=Object.fromEntries(Object.entries(n.stock??{}).filter(([r])=>r==='X'||r==='Y').map(([r,v])=>[r,count(v)]));
  const e={id:n.id,type,lane,depth,stock};if(TYPES[type].resource)e.remaining=Number.isInteger(n.remaining)?clamp(n.remaining,0,RULES.sourceStock):RULES.sourceStock;
  used.add(key(lane,depth));ids.add(n.id);g.entities.push(e);
 }
 // Legacy free-position test networks are mapped to cells; retain forward-compatible links only.
 const input=Array.isArray(g.strands)?g.strands:[],outputs=new Set(),inputs=new Set();g.strands=[];
 const by=new Map(g.entities.map(n=>[n.id,n]));
 for(const s of input){const a=by.get(s.from),b=by.get(s.to),port=s.fromPort??0;if(!a||!b||a.depth>=b.depth||!TYPES[b.type].inputs||!Number.isInteger(port)||port<0||port>=TYPES[a.type].outputs||outputs.has(a.id+':'+port)||inputs.has(b.id))continue;outputs.add(a.id+':'+port);inputs.add(b.id);g.strands.push({id:JSON.stringify([a.id,port,b.id]),from:a.id,to:b.id,fromPort:port,toPort:0})}
 g.resources={X:count(g.resources?.X),Y:count(g.resources?.Y)};g.tick=count(g.tick);g.draftIndex=count(g.draftIndex);g.draftCredits=count(g.draftCredits);g.seed=(Number.isInteger(g.seed)?g.seed:1831565813)>>>0;return g;
}
export function freshGuild(seed=1831565813){return normalizeGuild({schema:2,seed,entities:[{id:'origin',type:'urquelle',lane:1,depth:0}],resources:{X:0,Y:0}})}
export function moveNode(raw,id,lane,depth){const g=normalizeGuild(raw),n=g.entities.find(n=>n.id===id);if(!n||!validCell(lane,depth)||g.entities.some(a=>a.id!==id&&a.lane===lane&&a.depth===depth))throw Error('Dieses Feld ist belegt oder ungültig.');if(g.strands.some(s=>s.from===id&&depth>=g.entities.find(a=>a.id===s.to).depth||s.to===id&&depth<=g.entities.find(a=>a.id===s.from).depth))throw Error('Stränge müssen in Produktionsrichtung verlaufen.');Object.assign(n,{lane,depth});return g}
export function removeNode(raw,id){if(id==='origin')throw Error('Die Urquelle bleibt erhalten.');const g=normalizeGuild(raw);g.entities=g.entities.filter(n=>n.id!==id);g.strands=g.strands.filter(s=>s.from!==id&&s.to!==id);return g}
export function connect(raw,from,to,fromPort=0){const g=normalizeGuild(raw),a=g.entities.find(n=>n.id===from),b=g.entities.find(n=>n.id===to);if(!a||!b||a.depth>=b.depth)throw Error('Stränge müssen zur nächsten oder einer späteren Produktionsstufe führen.');if(!TYPES[b.type].inputs||!Number.isInteger(fromPort)||fromPort<0||fromPort>=TYPES[a.type].outputs)throw Error('Ungültiger Anschluss.');if(g.strands.some(s=>s.from===from&&s.fromPort===fromPort||s.to===to))throw Error('Anschluss ist bereits belegt.');g.strands.push({id:JSON.stringify([from,fromPort,to]),from,to,fromPort,toPort:0});return g}
export function disconnect(raw,id){const g=normalizeGuild(raw);g.strands=g.strands.filter(s=>s.id!==id);return g}
function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function draftOffers(raw){const g=normalizeGuild(raw);if(!g.draftCredits||g.entities.length>=32)return [];const r=random((g.seed^Math.imul(g.draftIndex+1,2654435761))>>>0);const pool=['schrank','spiegel2','spiegel3','spiegel4','quelleX','quelleY','waage'];if(g.draftIndex===0)return ['schrank','spiegel2',r()<.5?'quelleY':'waage'];const offers=[];while(offers.length<3)offers.push(pool.splice(Math.floor(r()*pool.length),1)[0]);return offers}
export function placeDraft(raw,type,id,lane,depth){const g=normalizeGuild(raw);if(!draftOffers(g).includes(type))throw Error('Diese Entität steht nicht zur Auswahl.');if(!validCell(lane,depth)||g.entities.some(n=>n.id===id||n.lane===lane&&n.depth===depth))throw Error('Wähle ein freies Feld.');g.entities.push({id,type,lane,depth,stock:{},...(TYPES[type].resource?{remaining:RULES.sourceStock}:{})});g.draftCredits--;g.draftIndex++;return g}
export function questionKey(packId,id){return JSON.stringify([packId,id])}
export function nextQuestion(packs,progress={},avoid=null){const review=progress.review??{},count=progress.answered??0;const pool=packs.flatMap(p=>p.questions.map(q=>({packId:p.packId,key:questionKey(p.packId,q.id),q})));if(!pool.length)return null;return (pool.length>1?pool.filter(r=>r.key!==avoid):pool).sort((a,b)=>{const x=review[a.key],y=review[b.key];const score=r=>!r?1:r.due<=count?0:2;return score(x)-score(y)||(x?.due??0)-(y?.due??0)||(x?.attempts??0)-(y?.attempts??0)})[0]}
export const normalizeAnswer=v=>String(v??'').toLowerCase().trim().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
export function isCorrect(q,v){if(q.type==='single-choice')return Number.isInteger(v)&&v===q.correctIndex;if(q.type==='multiple-choice')return Array.isArray(v)&&v.length===q.correctIndices.length&&new Set(v).size===v.length&&v.every(i=>q.correctIndices.includes(i));if(q.type==='free-text'){const n=normalizeAnswer(v);return !!n&&q.answers.some(a=>normalizeAnswer(a)===n)}return false}

export function recordAnswer(raw,progress,key,correct){const guild=normalizeGuild(raw),p=copy(progress??{});p.answered=(p.answered??0)+1;p.correct=(p.correct??0)+(correct?1:0);p.artifacts=p.artifacts??0;p.review=p.review??{};const r=p.review[key]??{};p.review[key]={attempts:(r.attempts??0)+1,correct:(r.correct??0)+(correct?1:0),due:p.answered+(correct?12:3)};guild.stability=clamp(guild.stability+(correct?RULES.correct:-RULES.wrong),0,100);if(correct){guild.resources.X++;if(p.correct===1||(p.correct-1)%RULES.draftEvery===0)guild.draftCredits++}return {guild,progress:p}}
