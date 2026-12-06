export const BASIC_OFFERINGS=Object.freeze({Holz:{count:3,reward:'5 Münzen'},Stein:{count:2,reward:'1 zusätzliches Kristallvorkommen'},Kristall:{count:1,reward:'Resilienz auf 15'},Lehm:{count:2,reward:'4 Lehm'},Kupfer:{count:1,reward:'Tripelspiegel im nächsten Draft'},Fisch:{count:1,reward:'1 zusätzlicher Fischgrund'}});
export const PROCESSED_OFFERINGS=Object.freeze({Kohle:{count:3,reward:'3 kostenlose Urquellenaktivierungen'}});
export function altarContracts(seed){let s=(seed^0x7f4a7c15)>>>0;s=(Math.imul(s,1664525)+1013904223)>>>0;const keys=Object.keys(BASIC_OFFERINGS);return [keys[Math.floor(s/4294967296*keys.length)],'Kohle']}
export function offeringRule(resource){return BASIC_OFFERINGS[resource]??PROCESSED_OFFERINGS[resource]}
export function normalizeAltar(raw,seed){const selected=altarContracts(seed),progress={};for(const resource of selected){const max=offeringRule(resource).count,n=raw?.progress?.[resource];progress[resource]=Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0}return {selected,progress}}
export function altarNeeds(g,r){return g.altar.selected.includes(r)&&(g.altar.progress[r]??0)<offeringRule(r).count}
