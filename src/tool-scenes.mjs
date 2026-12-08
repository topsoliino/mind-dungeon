import {activeNatureArt,natureAssetUrl} from './nature-game-art.mjs?v=155';
import {TOOLS, TOOL_FIND_SITES} from './tool-rules.mjs?v=125';

// Hit regions in the original illustration's pixel coordinates.
export const TOOL_SCENES = Object.freeze({
 steinvorkommen: {width:300, height:236, box:[155,105,45,78], files:['steinvorkommen-refined']},
 kupfermine: {width:656, height:616, box:[501,286,92,120], baked:true},
 gehoelz: {width:320, height:355, displayScale:.86, box:[115,237,73,36], files:['gehoelz-compact061']},
 koehlerei: {width:320, height:218, box:[211,117,33,54], files:['koehlerei-063']},
 schrank: {width:720, height:684, box:[332,490,119,59], files:['lager-waldkiste','lager-waldkiste-hd']},
 hauptstrasse: {width:656, height:548, box:[140,311,108,56], files:['hauptstrasse-hd']},
 kristallvorkommen: {width:720, height:501, box:[443,194,122,48], files:['kristallvorkommen-balanced','kristallvorkommen-balanced-hd']}
});

export function toolSceneGeometry(type,width=200,bottom=78,{legacyOnly=false}={}){
 const modern=!legacyOnly&&activeNatureArt(type);
 const scene=modern?.toolPath?modern:TOOL_SCENES[type];
 if(!scene)return null;
 const scale=width*(scene.displayScale??1)/scene.width;
 const [x,y,w,h]=scene.box;
 return {x:(x-scene.width/2)*scale,y:bottom+(y-scene.height*(scene.foot??1))*scale,w:w*scale,h:h*scale};
}

// Replace the source of every matching image, including masked animation copies.
// Filters, transforms, clip paths and particle layers stay on their original nodes.
export function setToolPainting(root,type,present){
 const files=TOOL_SCENES[type]?.files,modern=activeNatureArt(type);
 if(!files&&!modern?.toolPath)return;
 for(const image of root.querySelectorAll('image')){
  const original=image.dataset.toolOriginal??image.getAttribute('href');
  const name=original?.split('/').pop()?.replace(/\.webp$/,'');
  const isModern=modern?.toolPath&&original?.endsWith('/'+modern.path);
  if(!isModern&&!files?.includes(name))continue;
  if(present){
   image.dataset.toolOriginal=original;
   const href=isModern?natureAssetUrl(modern.toolPath):new URL('../assets/memento/agrar/tools/'+name+'-fund.webp',import.meta.url).href;if(image.getAttribute('href')!==href)image.setAttribute('href',href);
  }else if(image.dataset.toolOriginal){
   image.setAttribute('href',original);
   delete image.dataset.toolOriginal;
  }
 }
}

const mineCover=new URL('../assets/memento/agrar/tools/kupfermine-ohne-spitzhacke.webp',import.meta.url).href;
export function createToolScene(el,type,{present=false,width=200,bottom=78,interactive=false,legacyOnly=false}={}){
 const scene=TOOL_SCENES[type],site=TOOL_FIND_SITES[type];
 const modern=!legacyOnly&&activeNatureArt(type)?.toolPath;
 if(!scene||!site||(!present&&(!scene.baked||modern)))return null;
 const p=toolSceneGeometry(type,width,bottom,{legacyOnly});
 const label=TOOLS[site.tool].name+' aufnehmen';
 const attrs={'data-tool-scene':type,'data-tool-variant':present?'with':'without','pointer-events':'none'};
 if(present&&interactive)Object.assign(attrs,{'data-tool-find':site.tool,role:'button',tabindex:0,'aria-label':label,class:'focus-tool-find scene-tool-find','pointer-events':'all'});
 const g=el('g',attrs);
 if(!present){
  g.append(el('image',{href:mineCover,x:p.x,y:p.y,width:p.w,height:p.h,preserveAspectRatio:'none','pointer-events':'none','data-layer':'mine-restoration'}));
 }else if(interactive){
  const minSize=scene.baked&&!modern?0:42;
  const w=Math.max(p.w+8,minSize),h=Math.max(p.h+8,minSize);
  g.append(el('title',{},label),el('rect',{x:p.x+(p.w-w)/2,y:p.y+(p.h-h)/2,width:w,height:h,rx:4,fill:'transparent','pointer-events':'all',class:'scene-tool-hit'}));
 }
 return g;
}
