// Run-local tools. Independent seeded draws: reopening focus or reloading never rerolls.
export const TOOLS=Object.freeze({
 reliquie:{name:'Heilige Reliquie',description:'Jede Entität, die Glanz verleiht, gewährt zusätzlich 1 Glanz.',file:null},
 friedensvertrag:{name:'Friedensvertrag',description:'Handelspreise sinken um 1 Münze (mindestens 0).',file:null},
 spitzhacke:{name:'Spitzhacke',description:'Jedes aktivierte Steinvorkommen erzeugt einen zusätzlichen Stein, auch bei erschöpftem Vorrat.',file:'spitzhacke.webp'},
 saege:{name:'Säge',description:'Jedes aktivierte Gehölz erzeugt ein zusätzliches Holz, auch bei erschöpftem Vorrat.',file:'saege.webp'},
 hammer:{name:'Hammer',description:'Bei jeder tatsächlichen Platzierung besteht eine Chance von 25 %, dass sie keine Resilienz kostet.',file:'hammer.webp'},
 angel:{name:'Angel',description:'Jede wasserführende Entität mit eigenem Gewässer (Brunnen, Doppelspiegel, Tripelspiegel, Fischgrund) erhält einmalig einen Fisch, der bei ihrer nächsten Aktivierung in den Wasserkreislauf gelangt.',file:'angel.webp'}
});
export const TOOL_FIND_SITES=Object.freeze({steinvorkommen:{tool:'spitzhacke',chance:.4,x:53,y:53},kupfermine:{tool:'spitzhacke',chance:.25,x:55,y:59},gehoelz:{tool:'saege',chance:.4,x:52,y:53},koehlerei:{tool:'saege',chance:.3,x:54,y:58},schrank:{tool:'hammer',chance:.4,x:48,y:58},hauptstrasse:{tool:'hammer',chance:.3,x:57,y:54},kristallvorkommen:{tool:'angel',chance:.4,x:48,y:55}});
export const FISH_WATER_TYPES=Object.freeze(['urquelle','spiegel2','spiegel3','fischgrund']);
function roll(seed,salt){let h=(seed>>>0)^0x811c9dc5;for(const c of String(salt))h=Math.imul(h^c.charCodeAt(0),0x01000193);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)/4294967296}
export function normalizeTools(raw){return Array.isArray(raw)?[...new Set(raw.filter(t=>Object.hasOwn(TOOLS,t)))]:[]}
export function toolFind(g,n){const site=TOOL_FIND_SITES[n?.type];if(!site||g.tools?.includes(site.tool)||roll(g.seed,'find:'+n.type+':'+n.lane+':'+n.depth)>=site.chance)return null;return site}
export function hammerFree(g){return g.tools?.includes('hammer')===true&&roll(g.seed,'hammer:'+g.draftIndex)<.25}
export function extraSource(g,n){return n.type==='steinvorkommen'&&g.tools.includes('spitzhacke')?1:n.type==='gehoelz'&&g.tools.includes('saege')?1:0}
export function fishAvailable(g,n){return g.tools?.includes('angel')===true&&FISH_WATER_TYPES.includes(n?.type)&&!g.fished?.includes(n.id)}
export function toolUrl(id){return TOOLS[id]?.file?new URL('../assets/memento/agrar/tools/'+TOOLS[id].file,import.meta.url).href:null}
