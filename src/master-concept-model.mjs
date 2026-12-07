// Phase 03 concept sheet. Crop coordinates in the 1536 × 1024 master; these are not production sprites.
export const MASTER_SHEET=Object.freeze({width:1536,height:1024,path:'concepts/master-concept-v1.webp',version:1});
export const CONCEPTS=Object.freeze([
 {type:'urquelle',name:'Brunnen',col:0,row:0,foot:471,width:116,note:'Dach, Eimer, Wasser und Steinbrunnen erhalten eine gemeinsame malerische Form. Wasseranimation und Erkennbarkeit aus Spielhöhe später überprüfen.'},
 {type:'gehoelz',name:'Gehölz',col:1,row:0,foot:472,width:116,note:'Naturmaßstab, gewachsene Wurzeln, kleinere Pflanzen und asymmetrische Blattgruppen; Windrig und Werkzeugvarianten später neu kalibrieren.'},
 {type:'koehlerei',name:'Köhlerei',col:2,row:0,foot:473,width:120,note:'Kohlenmeiler und Werkbereich bleiben funktional; gezeichneter Rauch ist nur Konzept und muss beim Produktionsasset als separate Ebene vorliegen.'},
 {type:'spiegel2',name:'Doppelspiegel',col:0,row:1,foot:447,width:116,note:'Zwei Wasserbecken als magische Orte; der rückwärtige Bogen darf nicht als dritte aktive Spiegelfläche gelesen werden. Zwei klar getrennte aktive Flächen in Phase 04 sicherstellen.'},
 {type:'waldkaserne',name:'Waldkaserne',col:1,row:1,foot:451,width:120,note:'Malerische Architektur, Turm und Baum vermitteln einen Ort; elfenmagische Identität und Maßstab zu den anderen Gebäuden vor Produktion schärfen.'},
 {type:'drachenhort',name:'Drachenhort',col:2,row:1,foot:452,width:120,note:'Schlafender Drache, Höhle und warme Akzente; Kohle-/Glutcharakter statt neuer Schatzmechanik. Atemmaske und Licht separat in Phase 04/06.'}
]);
export const CONCEPT_BY_TYPE=Object.freeze(Object.fromEntries(CONCEPTS.map(a=>[a.type,a])));
// Sample only: no real game state, no simulated production and no claim of valid port topology.
export const LAYOUTS=Object.freeze({
 mixed:['gehoelz','waldkaserne','ruine','koehlerei','spiegel2','drachenhort','lichtung','urquelle','schamanin'],
 compact:['drachenhort','gehoelz','waldkaserne','koehlerei','urquelle','spiegel2','steinvorkommen','schrank','naturwunder']
});
export function cropBox(a){return {x:a.col*512,y:a.row*512,w:512,h:512}}
export function candidatePlacement(a,bottom=47){return {x:-a.width/2,y:bottom-a.foot/512*a.width,width:a.width,height:a.width}}
