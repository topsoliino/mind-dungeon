import {INITIAL_AUDIT_REVIEWS} from './visual-audit-initial.mjs?v=1';
// Only native, individually generated candidates belong here. Never used by production.
export const REDESIGN_CANDIDATES=Object.freeze({
 urquelle:Object.freeze({path:'redesign/urquelle-v1.webp',version:1,width:1254,height:1254,alpha:true,foot:1232/1254,notes:'Bewachsenes Dach, Seilwinde, Eimer, Wasserüberlauf und üppige Vegetation. Bodenanker, Wasserbewegung und Überlauf in Phase 05/06 neu kalibrieren.'})
});
// Pending candidates require every declared versioned file at its expected dimensions.
export const REDESIGN_PENDING=Object.freeze({
 kupfermine:Object.freeze({path:'redesign/kupfermine-v1.svg',toolPath:'redesign/kupfermine-v1-fund.webp',version:1,width:1536,height:1024,alpha:true,foot:1016/1024,notes:'04.2e · Native Aquarellillustration mit Stollen, Lore, Schienen, Fass, Laterne, Kupfer und Patina. Werkzeugfreie, lokal aus Originaltexturen rekonstruierte HD-SVG-Variante; visuelle Browserabnahme offen.'}),
 kristallvorkommen:Object.freeze({path:'redesign/kristallvorkommen-v1.webp',toolPath:'redesign/kristallvorkommen-v1-fund.webp',version:1,width:1536,height:1024,alpha:true,foot:1007/1024,notes:'04.2d · Magisches Seeufer mit mineralischen Kristallgruppen, Boot, Ufervegetation und integrierter Angel. Werkzeugretusche und Wasseranimation vor Spielintegration visuell prüfen.'}),
 gehoelz:Object.freeze({path:'redesign/gehoelz-v1.webp',toolPath:'redesign/gehoelz-v1-fund.webp',version:1,width:1254,height:1254,alpha:true,foot:1242/1254,notes:'04.2a · Mischwald mit alter Eiche, Birke und Nadelbaum. Lokal retuschierte Säge auf identischer Basis; neue Windmaske separat.'}),
 quelleZ:Object.freeze({path:'redesign/lehmgrube-v1.webp',version:1,width:1536,height:1024,alpha:true,foot:1009/1024,notes:'04.2c · Terrakottafarbene Erdschichten, Seilzug mit Eimer, feuchter Lehm, Randbewuchs und niedriger organischer Bodenrand. Keine Werkzeugfundvariante. Effektursprung vor Spielintegration neu prüfen.'}),
 steinvorkommen:Object.freeze({path:'redesign/steinvorkommen-v1.webp',toolPath:'redesign/steinvorkommen-v1-fund.webp',version:1,width:1536,height:1024,alpha:true,foot:1021/1024,notes:'04.2b · Native Aquarellillustration, organischer Bodenrand; integrierte Spitzhacke mit lokalem Kontaktschatten. Verlustfreie, pixelgleiche Basis außerhalb des Werkzeugbereichs. Animationsursprünge und Hotspot vor Spielintegration neu prüfen.'})
});
export function candidatePath(c,mode='base'){return mode==='tool'?(c.toolPath??null):c.path}
export function requiredCandidatePaths(c){return c.toolPath?[c.path,c.toolPath]:[c.path]}
export function readyPair(c,sizes){return requiredCandidatePaths(c).every(path=>!!path&&sizes[path]?.width===c.width&&sizes[path]?.height===c.height)}
export const NATURE_PHASE=Object.freeze({
 gehoelz:Object.freeze({tool:'Säge',brief:'Botanische Referenz erhalten: alte Eiche, Birke, Nadelbaum, Wurzeln, Pilze und Farn; nativer HD-Master mit niedrigem organischem Bodenrand. Windmaske neu abstimmen.'}),
 steinvorkommen:Object.freeze({tool:'Spitzhacke',brief:'Gezielte Motivkorrektur: gestaffelte Feldsteine, moosige Fugen, kühle Graulasuren und Geröll. Kein Stollen; keine Verwechslung mit Kupfermine.'}),
 quelleZ:Object.freeze({tool:null,brief:'Gezielte Motivkorrektur: feuchte terrakottafarbene Erdschichten, Grube, Seilzug und Eimer beibehalten, natürlicher Randbewuchs. Kein neuer Werkzeugfund.'}),
 kristallvorkommen:Object.freeze({tool:'Angel',brief:'Stärkeres Redesign: mineralisches Seeufer und kristallverkrustetes Boot erhalten, matte kleinere Kristallgruppen und malerische Wasserreflexe. Angel im Boot, keine zusätzliche Mine.'}),
 kupfermine:Object.freeze({tool:'Spitzhacke',brief:'Komposition erhalten: Stollen, Holzrahmen, Lore, Schienen, Fass, Laterne; Kupferadern ohne übermäßiges Glühen, kein Goldsockel. Keine dominanten violetten Kristalle.'})
});
export const GROUPS=Object.freeze({redesign:'Grundlegendes Redesign',adjust:'Gezielte Korrektur',reference:'Referenz erhalten',new:'Neue Umgebung'});
export function redesignEntries(entries,available={}){
 return entries.map(e=>{const r=INITIAL_AUDIT_REVIEWS[e.type],group=['fischgrund','kriegsfeld'].includes(e.type)?'new':r?.decision??'reference';return {...e,group,brief:r?.notes?.replace(/^Statische Erstbewertung: /,'').replace(/ Animation noch nicht visuell geprüft\.$/,'')??'',candidate:REDESIGN_CANDIDATES[e.type]??(available[e.type]===true?REDESIGN_PENDING[e.type]:null)??null}})
 .sort((a,b)=>['redesign','adjust','new','reference'].indexOf(a.group)-['redesign','adjust','new','reference'].indexOf(b.group));
}
export function candidateLayout(c,bottom=47,maxWidth=120,maxHeight=118){
 const width=Math.min(maxWidth,maxHeight*c.width/c.height),height=width*c.height/c.width;
 return {x:-width/2,y:bottom-c.foot*height,width,height};
}
export function normalizeDecision(raw){return ['open','approved','revise'].includes(raw)?raw:'open'}
export function matchesFilter(entry,filter){return filter==='all'||filter==='forest'&&entry.type==='gehoelz'||filter==='stone'&&entry.type==='steinvorkommen'||filter==='clay'&&entry.type==='quelleZ'||filter==='copper'&&entry.type==='kupfermine'||filter==='crystal'&&entry.type==='kristallvorkommen'||filter==='nature'&&Object.hasOwn(NATURE_PHASE,entry.type)||filter==='candidate'&&!!entry.candidate||filter===entry.group}
