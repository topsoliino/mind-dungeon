// Approved Phase 04.1–04.2c art. The well is committed; other sets activate atomically after asset upload.
// All gameplay values stay in the original descriptors and model.
const dir='redesign/';
export const NATURE_GAME_ART=Object.freeze({
 urquelle:Object.freeze({path:dir+'urquelle-v1.webp',width:1254,height:1254,foot:1232/1254,effectOrigin:[.48,.57]}),
 gehoelz:Object.freeze({path:dir+'gehoelz-v1.webp',toolPath:dir+'gehoelz-v1-fund.webp',windPath:dir+'gehoelz-v1-wind.png',width:1254,height:1254,foot:1242/1254,box:[804,902,152,236],displayScale:.86}),
 steinvorkommen:Object.freeze({path:dir+'steinvorkommen-v1.webp',toolPath:dir+'steinvorkommen-v1-fund.webp',width:1536,height:1024,foot:1021/1024,box:[472,485,267,318]}),
 quelleZ:Object.freeze({path:dir+'lehmgrube-v1.webp',width:1536,height:1024,foot:1009/1024,effectOrigin:[.50,.72]})
});
const active=new Set(['urquelle']);
export const natureAssetUrl=path=>new URL('../assets/memento/agrar/'+path,import.meta.url).href;
export function natureRequirements(c){return [[c.path,c.width,c.height],...(c.toolPath?[[c.toolPath,c.width,c.height]]:[]),...(c.windPath?[[c.windPath,c.width+16,c.height+16]]:[])]}
export function readyNatureArt(c,sizes){return natureRequirements(c).every(([path,w,h])=>sizes[path]?.width===w&&sizes[path]?.height===h)}
export function activeNatureArt(type){return active.has(type)?NATURE_GAME_ART[type]:null}
export function applyNatureArt(type,legacy,{legacyOnly=false}={}){const art=!legacyOnly&&activeNatureArt(type);return art&&legacy?{...legacy,...art,file:art.path.split('/').pop(),integratedTile:true,groundTile:false}:legacy}
function loadSize(path){return new Promise(resolve=>{const image=new Image();let done=false;const finish=value=>{if(done)return;done=true;clearTimeout(timer);image.onload=image.onerror=null;resolve(value)};const timer=setTimeout(()=>finish(null),3000);image.onload=()=>finish({width:image.naturalWidth,height:image.naturalHeight});image.onerror=()=>finish(null);image.src=natureAssetUrl(path)})}
let initialization;
export function prepareNatureArt(){if(typeof Image==='undefined')return Promise.resolve();return initialization??=Promise.all(Object.entries(NATURE_GAME_ART).filter(([type])=>type!=='urquelle').map(async ([type,c])=>{const sizes=Object.fromEntries(await Promise.all(natureRequirements(c).map(async ([p])=>[p,await loadSize(p)])));if(readyNatureArt(c,sizes))active.add(type)}))}
