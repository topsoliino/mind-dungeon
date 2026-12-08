// Published Phase 04.1–04.2e art. All versioned assets are verified and shipped together.
// All gameplay values stay in the original descriptors and model.
const dir='redesign/';
export const NATURE_GAME_ART=Object.freeze({
 urquelle:Object.freeze({path:dir+'urquelle-v1.webp',width:1254,height:1254,foot:1232/1254,effectOrigin:[.48,.57]}),
 gehoelz:Object.freeze({path:dir+'gehoelz-v1.webp',toolPath:dir+'gehoelz-v1-fund.webp',windPath:dir+'gehoelz-v1-wind.png',width:1254,height:1254,foot:1242/1254,box:[804,902,152,236],displayScale:.86}),
 steinvorkommen:Object.freeze({path:dir+'steinvorkommen-v1.webp',toolPath:dir+'steinvorkommen-v1-fund.webp',width:1536,height:1024,foot:1021/1024,box:[472,485,267,318]}),
 kristallvorkommen:Object.freeze({path:dir+'kristallvorkommen-v1.webp',toolPath:dir+'kristallvorkommen-v1-fund.webp',width:1536,height:1024,foot:1007/1024,box:[466,498,322,238],crystalGlints:[[.60,.26],[.55,.35],[.63,.37],[.66,.44],[.39,.45],[.74,.47],[.62,.57],[.60,.67]]}),
 kupfermine:Object.freeze({path:dir+'kupfermine-v1.svg',toolPath:dir+'kupfermine-v1-fund.webp',width:1536,height:1024,foot:1016/1024,box:[1104,544,290,309]}),
 quelleZ:Object.freeze({path:dir+'lehmgrube-v1.webp',width:1536,height:1024,foot:1009/1024,effectOrigin:[.50,.72]})
});
const active=new Set(['urquelle','gehoelz','steinvorkommen','quelleZ','kristallvorkommen','kupfermine']);
export const natureAssetUrl=path=>new URL('../assets/memento/agrar/'+path,import.meta.url).href;
export function natureRequirements(c){return [[c.path,c.width,c.height],...(c.toolPath?[[c.toolPath,c.width,c.height]]:[]),...(c.windPath?[[c.windPath,c.width+16,c.height+16]]:[])]}
export function readyNatureArt(c,sizes){return natureRequirements(c).every(([path,w,h])=>sizes[path]?.width===w&&sizes[path]?.height===h)}
export function activeNatureArt(type){return active.has(type)?NATURE_GAME_ART[type]:null}
export function applyNatureArt(type,legacy,{legacyOnly=false}={}){const art=!legacyOnly&&activeNatureArt(type);return art&&legacy?{...legacy,...art,file:art.path.split('/').pop(),integratedTile:true,groundTile:false}:legacy}
// Published art is selected synchronously; normal browser image loading is not a feature gate.
export function prepareNatureArt(){return Promise.resolve()}
