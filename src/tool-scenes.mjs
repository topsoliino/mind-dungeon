// Each find is registered to the existing painting, never redrawing the building.
import {TOOLS,TOOL_FIND_SITES,toolUrl} from './tool-rules.mjs?v=122';
// Geometry measured on the exact approved paintings; normalized centers and scales.
// width is relative to the painted tile, not the viewport. The forest has its own display scale.
// Crystal: inside the boat. Mirrors: on the stone rims. Charcoal kiln: beside the charcoal table.
// Road: verge. Storage: front floorboards. Forest: clearing beside the roots.
export const TOOL_SCENES=Object.freeze({
 steinvorkommen:{ratio:236/300,u:.69,v:.57,size:.25,angle:-8,shadow:.22},
 kupfermine:{ratio:616/656,baked:true},
 gehoelz:{ratio:355/320,displayScale:.86,u:.55,v:.73,size:.24,angle:28,shadow:.24},
 koehlerei:{ratio:218/320,u:.77,v:.76,size:.19,angle:12,shadow:.23},
 schrank:{ratio:209/220,u:.55,v:.74,size:.19,angle:26,shadow:.24},
 hauptstrasse:{ratio:548/656,u:.24,v:.57,size:.15,angle:22,shadow:.21},
 kristallvorkommen:{ratio:188/270,u:.70,v:.43,size:.24,angle:13,shadow:.18},
 spiegel2:{ratio:178/240,u:.20,v:.62,size:.21,angle:77,shadow:.20},
 spiegel3:{ratio:175/240,u:.75,v:.75,size:.21,angle:12,shadow:.20}
});
export function toolSceneGeometry(type,width=200,bottom=78){
 const p=TOOL_SCENES[type];if(!p)return null;
 const w=width*(p.displayScale??1),h=w*p.ratio,x=-w/2,y=bottom-h;
 if(p.baked)return {x:x+w*501/656,y:y+h*286/616,w:w*92/656,h:h*120/616};
 return {x:x+w*p.u,y:y+h*p.v,size:w*p.size,angle:p.angle,shadow:p.shadow};
}
const mineCover=new URL('../assets/memento/agrar/tools/kupfermine-ohne-spitzhacke.webp',import.meta.url).href;
// The original mine has a painted pickaxe. Its alternate version uses only a tight
// transparent restoration patch; every pixel outside that mask is the original artwork.
export function createToolScene(el,type,{present=false,width=200,bottom=78,interactive=false}={}){
 const scene=TOOL_SCENES[type],site=TOOL_FIND_SITES[type],p=toolSceneGeometry(type,width,bottom);
 if(!scene||!site||(!present&&!scene.baked))return null;
 const attrs={'data-tool-scene':type,'data-tool-variant':present?'with':'without','pointer-events':'none'};
 if(present&&interactive)Object.assign(attrs,{'data-tool-find':site.tool,role:'button',tabindex:0,'aria-label':TOOLS[site.tool].name+' aufnehmen',class:'focus-tool-find scene-tool-find','pointer-events':'all'});
 const g=el('g',attrs);
 if(scene.baked){
  if(!present)g.append(el('image',{href:mineCover,x:p.x,y:p.y,width:p.w,height:p.h,preserveAspectRatio:'none','pointer-events':'none','data-layer':'mine-restoration'}));
  else if(interactive){g.append(el('title',{},TOOLS[site.tool].name+' aufnehmen'),el('rect',{x:p.x-4,y:p.y-4,width:p.w+8,height:p.h+8,rx:4,fill:'transparent','pointer-events':'all',class:'scene-tool-hit'}))}
  return g;
 }
 // Real object art and contact shadow, tailored to the terrain; no glowing pickup badge.
 const s=p.size,pose=el('g',{transform:'translate('+p.x+' '+p.y+') rotate('+p.angle+')'});
 g.append(el('ellipse',{cx:p.x-s*.07,cy:p.y+s*.27,rx:s*.21,ry:s*.052,fill:'#483823',opacity:p.shadow,'pointer-events':'none','data-layer':'tool-contact-shadow'}));
 pose.append(el('image',{href:toolUrl(site.tool),x:-s/2,y:-s/2,width:s,height:s,preserveAspectRatio:'xMidYMid meet','pointer-events':'none',class:'scene-tool-painting','data-layer':'tool-painting'}));
 if(interactive){const hit=Math.max(s,42);g.append(el('title',{},TOOLS[site.tool].name+' aufnehmen'));pose.append(el('rect',{x:-hit/2,y:-hit/2,width:hit,height:hit,rx:4,fill:'transparent','pointer-events':'all',class:'scene-tool-hit'}))}
 g.append(pose);return g;
}
