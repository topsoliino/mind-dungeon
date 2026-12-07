import {CONCEPTS,CONCEPT_BY_TYPE,MASTER_SHEET,LAYOUTS,cropBox,candidatePlacement} from './master-concept-model.mjs?v=1';
import {TYPES} from './guild-model.mjs?v=138';
import {gameSourceArt,gameFarmArt,createGameSource,createGameFarm} from './entity-art.mjs?v=148';
import {boardArtLayout,BOARD_ART,CAMERA_STEP} from './board-camera.mjs?v=149';
import {createToolScene} from './tool-scenes.mjs?v=145';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const sheet=new URL('../assets/memento/agrar/'+MASTER_SHEET.path,import.meta.url).href;
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n}
function dom(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function candidate(a,{thumb=false}={}){
 const b=cropBox(a),pos=thumb?{x:-75,y:-75,width:150,height:150}:candidatePlacement(a,BOARD_ART.bottom);
 const view=svg('svg',{...pos,viewBox:[b.x,b.y,b.w,b.h].join(' '),overflow:'hidden',class:'concept-paper','pointer-events':'none'});
 view.append(svg('image',{href:sheet,x:0,y:0,width:MASTER_SHEET.width,height:MASTER_SHEET.height,preserveAspectRatio:'none'}));return view;
}
function original(type){
 const a=gameSourceArt(type,1),f=gameFarmArt(type),art=a??f,g=svg('g');
 if(art){const layout=boardArtLayout(art),sprite=a?createGameSource(svg,a,{...layout,gateOpen:false}):createGameFarm(svg,type,layout);g.append(sprite.g);if(type==='kupfermine'){const cover=createToolScene(svg,type,layout);if(cover)g.append(cover)}}
 else{g.append(svg('rect',{x:-36,y:-36,width:72,height:72,rx:8,class:'node-body'}));for(let i=0;i<3;i++)g.append(svg('rect',{x:-23,y:-22+i*16,width:46,height:12,rx:2,class:'drawer'}))}
 return g;
}
function thumbnail(type,isNew){const s=svg('svg',{viewBox:'-75 -75 150 150',role:'img','aria-label':TYPES[type].name+(isNew?' – Konzept':' – Original')});s.append(isNew?candidate(CONCEPT_BY_TYPE[type],{thumb:true}):original(type));return s}
for(const a of CONCEPTS){const card=dom('article',null,'concept-compare');card.append(dom('h3',a.name));const pair=dom('div',null,'concept-pair');for(const isNew of [false,true]){const fig=dom('figure'),box=dom('div',null,'concept-thumb'+(isNew?' new':''));try{box.append(thumbnail(a.type,isNew))}catch(e){box.append(dom('p','Rendererfehler'));console.error(e)}fig.append(box,dom('figcaption',isNew?'Konzept V1':'Aktuell im Spiel'));pair.append(fig)}card.append(pair,dom('p',a.note));$('concept-comparisons').append(card)}
function water(s,points){
 const d=points.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
 for(const [color,w] of [['#8f8058',12],['#b9d1c5',9],['#679ca0',6],['#d7e9dc',1.2]])s.append(svg('path',{d,fill:'none',stroke:color,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.88}));
}
function renderWorld(){
 const step=CAMERA_STEP,edge=3*step,types=LAYOUTS[$('world-layout').value]??LAYOUTS.mixed,mode=$('world-mode').value;
 const s=svg('svg',{viewBox:'0 0 '+edge+' '+edge,role:'img','aria-label':'Gemischte 3×3-Weltprobe'});
 if($('world-guides').checked)for(let y=0;y<3;y++)for(let x=0;x<3;x++)s.append(svg('rect',{x:x*step,y:y*step,width:step,height:step,fill:'none',stroke:'#9b8967','stroke-width':.8,'stroke-dasharray':'4 4',opacity:.65}));
 if($('world-water').checked){water(s,[[75,375],[225,375],[375,375],[375,225],[225,225],[75,225],[75,75],[225,75],[375,75]]);water(s,[[225,375],[225,225],[225,75]])}
 types.forEach((type,i)=>{const a=CONCEPT_BY_TYPE[type],use=!!a&&(mode==='concept'||mode==='alternating'&&i%2===0),x=(i%3+.5)*step,y=(Math.floor(i/3)+.5)*step,g=svg('g',{transform:'translate('+x+' '+y+')','data-type':type,'data-concept':String(use)});
 try{g.append(use?candidate(a):original(type))}catch(e){g.append(svg('text',{x:0,y:0,'text-anchor':'middle',fill:'#8e3f36','font-size':10},'Rendererfehler'));console.error(e)}
 if($('world-labels').checked)g.append(svg('text',{x:0,y:67,'text-anchor':'middle',fill:'#4e4330','font-size':10,stroke:'#f5ead3','stroke-width':2,'paint-order':'stroke'},TYPES[type].name));s.append(g)});
 $('world-host').replaceChildren(s);
}
for(const id of ['world-mode','world-layout','world-labels','world-guides','world-water'])$(id).addEventListener('change',renderWorld);
renderWorld();
