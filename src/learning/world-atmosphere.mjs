import {BOSS_ORDER} from './worlds.mjs';
export const WORLD_DETAILS=Object.freeze({
 behaviorists:{effect:'⚡',landmarks:['Versuchstor','Spulenbrücke','Laborportal'],artifact:'Skinners Box',prop:'box',intro:'Ein leises Summen erfüllt das Labor. Die nächste Prüfung wartet.',encounter:'Ein neuer Versuch ist eine neue Lernchance.'},
 galen:{effect:'✧',landmarks:['Säulenbogen','Kräuterbrücke','Tempeltor'],artifact:'Amphore der vier Säfte',prop:'amphora',intro:'Warmer Wind streicht durch die antiken Säulen.',encounter:'Historische Ideen verdienen einen prüfenden Blick.'},
 lewin:{effect:'↗',landmarks:['Feldtor','Kräftebrücke','Magnetbogen'],artifact:'Magnet der Kräftefelder',prop:'magnet',intro:'Unsichtbare Kräfte zeichnen Linien durch das Tal.',encounter:'Welche Kräfte helfen dir beim nächsten Schritt?'},
 herzberg:{effect:'✦',landmarks:['Terrassentor','Lichtbrücke','Gipfelbogen'],artifact:'Lampe der Motivation',prop:'lamp',intro:'Goldenes Licht fällt auf die Terrassen.',encounter:'Ein erreichter Meilenstein ist ein guter Anlass, innezuhalten.'},
 hippocampus:{effect:'○',landmarks:['Korallenbogen','Muschelbrücke','Tiefentor'],artifact:'Muschel der Erinnerungen',prop:'shell',intro:'Blasen steigen auf, während sich das Meer der Erinnerungen öffnet.',encounter:'Versuch, die nächste Antwort aktiv aus dem Gedächtnis abzurufen.'},
 roediger:{effect:'❧',landmarks:['Gartentor','Blätterbrücke','Pavillon'],artifact:'Karten der Schemata',prop:'cards',intro:'Blätter schweben durch einen stillen Garten.',encounter:'Du darfst schwierig finden, was schwierig ist.'},
 piaget:{effect:'◇',landmarks:['Bausteintor','Rampenbrücke','Entdeckerbogen'],artifact:'Piagets Bauklötze',prop:'blocks',intro:'Farben und Formen setzen sich zu einer neuen Insel zusammen.',encounter:'Entdeckungen beginnen oft mit einer Frage.'}
});
function mapSeed(text){let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0}
export function atmospherePlan(stages,themeId){const n=stages.length,detail=WORLD_DETAILS[themeId];if(!n||!detail)return {landmarks:[],encounters:[],effects:[]};
 const between=Math.max(0,n-2), landmarkRows=[...new Set([Math.floor(between*.2),Math.floor(between*.55),between])].filter(i=>i<n-1);
 const landmarks=landmarkRows.map((row,i)=>({row,kind:i===1?'bridge':'arch',label:detail.landmarks[i]}));
 const seed=mapSeed(themeId+'|'+(stages[0]?.id??'')+'|'+(stages.at(-1)?.id??'')),mid=Math.max(1,Math.floor((n-1)/2));
 const candidates=n<=1?[]:n===2?[{row:0,id:seed%2?'loewi':'pingpong'}]:[{row:seed%mid,id:seed%2?'loewi':'pingpong'},{row:mid+(seed>>>8)%Math.max(1,n-1-mid),id:seed%2?'pingpong':'loewi'}];const encounters=candidates.filter(x=>x.row<n-1&&stages[x.row]?.unlocked);
 const effects=Array.from({length:Math.min(7,n)},(_,i)=>({row:Math.round(i*Math.max(0,n-1)/Math.max(1,Math.min(7,n)-1)),side:i%2?'left':'right',delay:-i*1.1}));
 return {landmarks,encounters,effects}
}
// Existing completed boss IDs are the source of truth, including old saves and removed packages.
export function earnedArtifacts(progress={}){const won=new Set();for(const [id,record] of Object.entries(progress.adventure?.completed??{})){if(!record)continue;try{const key=JSON.parse(id);if(Array.isArray(key)&&key[1]==='world-boss'&&Object.hasOwn(WORLD_DETAILS,key[2]))won.add(key[2])}catch{}}return BOSS_ORDER.filter(t=>won.has(t.id)).map(t=>t.id)}
export function bossAtmosphere(stages,index){if(index<0||index>=stages.length||stages.at(-1)?.kind!=='boss'||stages.at(-1)?.complete)return 'calm';const distance=stages.length-1-index;return distance===0?'arena':distance<=2?'approach':'calm'}
export function canRevealNext(worlds,index){return !!worlds[index]?.complete&&!!worlds[index+1]?.unlocked}
