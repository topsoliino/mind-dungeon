// User-defined processing recipes will be added here, with positive integer input/output quantities.
// Each resource's storage reward belongs to the same configuration.
export const PROCESSING_RECIPES=Object.freeze({koehlerei:{inputs:{Holz:2},outputs:{Kohle:1},work:2832}});
export const PLANNED_PROCESSING_RECIPES=Object.freeze({toepferei:{inputs:{Lehm:1},outputs:{Keramik:1},work:1000}});
export const INSIGHT_VALUES=Object.freeze({Lehm:1});
export const COIN_VALUES=Object.freeze({Kohle:5});
export const RESILIENCE_VALUES=Object.freeze({Holz:1,Stein:2,Kristall:4,Fisch:2});
export const BASIC_RESOURCES=Object.freeze(['Holz','Stein','Kristall','Lehm','Kupfer','Fisch']);
export const PROCESSING_RESOURCES=Object.freeze([...new Set([...Object.keys(RESILIENCE_VALUES),...Object.values({...PROCESSING_RECIPES,...PLANNED_PROCESSING_RECIPES}).flatMap(r=>[...Object.keys(r.inputs),...Object.keys(r.outputs)])])]);
