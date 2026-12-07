import {INITIAL_AUDIT_REVIEWS} from './visual-audit-initial.mjs?v=1';
// Only native, individually generated candidates belong here. Never used by production.
export const REDESIGN_CANDIDATES=Object.freeze({
 urquelle:Object.freeze({path:'redesign/urquelle-v1.webp',version:1,width:1254,height:1254,alpha:true,foot:1232/1254,notes:'Bewachsenes Dach, Seilwinde, Eimer, Wasserüberlauf und üppige Vegetation. Bodenanker, Wasserbewegung und Überlauf in Phase 05/06 neu kalibrieren.'})
});
export const NATURE_PHASE=Object.freeze({
 gehoelz:Object.freeze({tool:'Säge',brief:'Botanische Referenz erhalten: alte Eiche, Birke, Nadelbaum, Wurzeln, Pilze und Farn; nativer HD-Master mit niedrigem organischem Bodenrand. Windmaske neu abstimmen.'}),
 steinvorkommen:Object.freeze({tool:'Spitzhacke',brief:'Gezielte Motivkorrektur: gestaffelte Feldsteine, moosige Fugen, kühle Graulasuren und Geröll. Kein Stollen; keine Verwechslung mit Kupfermine.'}),
 quelleZ:Object.freeze({tool:null,brief:'Gezielte Motivkorrektur: feuchte terrakottafarbene Erdschichten, Grube, Seilzug und Eimer beibehalten, natürlicher Randbewuchs. Kein neuer Werkzeugfund.'}),
 kristallvorkommen:Object.freeze({tool:'Angel',brief:'Stärkeres Redesign: mineralisches Seeufer und kristallverkrustetes Boot erhalten, matte kleinere Kristallgruppen und malerische Wasserreflexe. Angel im Boot, keine zusätzliche Mine.'}),
 kupfermine:Object.freeze({tool:'Spitzhacke',brief:'Komposition erhalten: Stollen, Holzrahmen, Lore, Schienen, Fass, Laterne; Kupferadern ohne übermäßiges Glühen, kein Goldsockel. Keine dominanten violetten Kristalle.'})
});
export const GROUPS=Object.freeze({redesign:'Grundlegendes Redesign',adjust:'Gezielte Korrektur',reference:'Referenz erhalten',new:'Neue Umgebung'});
export function redesignEntries(entries){
 return entries.map(e=>{const r=INITIAL_AUDIT_REVIEWS[e.type],group=['fischgrund','kriegsfeld'].includes(e.type)?'new':r?.decision??'reference';return {...e,group,brief:r?.notes?.replace(/^Statische Erstbewertung: /,'').replace(/ Animation noch nicht visuell geprüft\.$/,'')??'',candidate:REDESIGN_CANDIDATES[e.type]??null}})
 .sort((a,b)=>['redesign','adjust','new','reference'].indexOf(a.group)-['redesign','adjust','new','reference'].indexOf(b.group));
}
export function candidateLayout(c,bottom=47,maxWidth=120,maxHeight=118){
 const width=Math.min(maxWidth,maxHeight*c.width/c.height),height=width*c.height/c.width;
 return {x:-width/2,y:bottom-c.foot*height,width,height};
}
export function normalizeDecision(raw){return ['open','approved','revise'].includes(raw)?raw:'open'}
export function matchesFilter(entry,filter){return filter==='all'||filter==='nature'&&Object.hasOwn(NATURE_PHASE,entry.type)||filter==='candidate'&&!!entry.candidate||filter===entry.group}
