// Phase 09: static military concept artwork, atelier only.
export const MILITARY_ART=Object.freeze({
 bergkaserne:{name:'Bergkaserne',file:'bergkaserne.webp',unit:'Kampfzwerg',description:'Felsenkaserne mit Schmiedehof, Steinbau und Waffenständer.'},
 waldkaserne:{name:'Waldkaserne',file:'waldkaserne.webp',unit:'Elfenmagier',description:'In einen alten Baum eingebettete Magierwarte mit geschwungenem Dach.'},
 gefaengniskaserne:{name:'Gefängniskaserne',file:'gefaengniskaserne.webp',unit:'Troll',description:'Befestigter Gefängnishof mit Wachtturm, Gittertor und Käfig.'}
});
const previews=new Map();
export function setMilitaryPreviewFiles(files){for(const f of files){const entry=Object.entries(MILITARY_ART).find(([,a])=>a.file===f.name);if(!entry||!f.type.startsWith('image/'))continue;const [id]=entry;if(previews.has(id))URL.revokeObjectURL(previews.get(id));previews.set(id,URL.createObjectURL(f))}}
export function drawMilitaryArt({el,g,type,ports,showPorts=true,showStrands=true,width=94,bottom=38}){
 const art=MILITARY_ART[type];
 if(showStrands)for(const p of ports){const len=Math.hypot(p.x,p.y)||1,dx=p.x/len,dy=p.y/len;for(const cls of ['water-bank','water-bed','strand-line'])g.append(el('path',{d:`M${p.x} ${p.y} L${dx*185} ${dy*185}`,class:cls}))}
 const img=el('image',{x:-width/2,y:bottom-width,width,height:width,href:previews.get(type)??new URL('../assets/memento/agrar/military/'+art.file+'?v=134',import.meta.url).href,preserveAspectRatio:'xMidYMid meet','data-layer':'military-art'});
 const missing=el('text',{x:0,y:0,'text-anchor':'middle',class:'node-caption',visibility:'hidden'},'Bilddatei fehlt · WebP laden');
 img.addEventListener('error',()=>missing.setAttribute('visibility','visible'),{once:true});
 g.append(img,missing);
 if(showPorts)for(const p of ports)g.append(el('circle',{cx:p.x,cy:p.y,r:4.5,class:'port connected'}));
 g.append(el('text',{x:0,y:bottom+18,'text-anchor':'middle',class:'node-caption'},art.name));
 return 'Statische Konzeptvorschau · '+art.unit;
}
