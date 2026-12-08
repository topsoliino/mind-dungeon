import test from 'node:test';import assert from 'node:assert/strict';import {TOOL_SCENES,toolSceneGeometry,createToolScene,setToolPainting} from '../src/tool-scenes.mjs';import {TOOLS,TOOL_FIND_SITES,toolUrl} from '../src/tool-rules.mjs';import {illustratedIcon} from '../src/resource-icons.mjs';
function el(tag,attrs={},text){return {tag,attrs,text,children:[],append(...v){this.children.push(...v)}}}
const walk=n=>n?[n,...n.children.flatMap(walk)]:[];
test('a find uses a transparent accessible target and only the mine needs restoration',()=>{
 assert.deepEqual(Object.keys(TOOL_SCENES).sort(),Object.keys(TOOL_FIND_SITES).sort());
 for(const [type,site] of Object.entries(TOOL_FIND_SITES)){
  const absent=createToolScene(el,type),present=createToolScene(el,type,{present:true,interactive:true});
  const target=walk(present).find(n=>n.attrs['data-tool-find']===site.tool);
  assert.equal(target.attrs.role,'button');
  assert.equal(target.attrs['aria-label'],TOOLS[site.tool].name+' aufnehmen');
  assert.ok(walk(target).some(n=>n.attrs.class==='scene-tool-hit'&&n.attrs.fill==='transparent'));
  assert.ok(!walk(present).some(n=>n.tag==='image'));
  if(type==='kupfermine'){assert.equal(absent,null);assert.ok(createToolScene(el,type,{legacyOnly:true}).children[0].attrs.href.endsWith('kupfermine-ohne-spitzhacke.webp'));}
  else assert.equal(absent,null);
  assert.ok(!walk(createToolScene(el,type,{present:true})).some(n=>n.attrs.role));
 }
});
test('tool poses follow exact artwork width and baseline, not screen coordinates',()=>{for(const type of Object.keys(TOOL_SCENES)){const a=toolSceneGeometry(type,200,78),b=toolSceneGeometry(type,104,35);assert.ok(Math.abs(a.x*104/200-b.x)<1e-8);assert.ok(Math.abs((a.y-78)*104/200-(b.y-35))<1e-8);assert.ok(Math.abs((a.size??a.w)*104/200-(b.size??b.w))<1e-8);assert.ok(a.x>=-100&&a.x<=100);assert.ok(a.y<78);assert.ok(Object.values(a).every(Number.isFinite))}});
test('watercolor illustrations shared by fish/clay glyphs and tool inventory',()=>{for(const [r,n] of [['Fisch','fisch'],['Lehm','lehm']]){const art=illustratedIcon(el,r);assert.ok(art.children[0].attrs.href.endsWith(n+'.webp?v=122'));assert.equal(art.attrs.viewBox,'0 0 112 112')}for(const id of Object.keys(TOOLS)){assert.ok(toolUrl(id).endsWith(id+'.webp'))}});

test('all animated copies switch together and return to their exact original source',async()=>{
 const {access}=await import('node:fs/promises');
 for(const [type,scene] of Object.entries(TOOL_SCENES)){
  for(const name of scene.files??[]){
   const original='https://example.test/sources/'+name+'.webp';
   const image=href=>({href,dataset:{},getAttribute(){return this.href},setAttribute(key,value){this.href=value}});
   const copies=[image(original),image(original),image('particle.svg')];
   const root={querySelectorAll:()=>copies};
   setToolPainting(root,type,true);
   const variant=copies[0].href;
   await access(new URL(variant));
   assert.ok(variant.endsWith(name+'-fund.webp'));
   assert.equal(copies[1].href,variant);
   assert.equal(copies[2].href,'particle.svg');
   setToolPainting(root,type,true);
   setToolPainting(root,type,false);
   assert.deepEqual(copies.map(i=>i.href),[original,original,'particle.svg']);
  }
 }
});

test('mirrors have no tool-art variant or pickup target',()=>{for(const type of ['spiegel2','spiegel3']){assert.equal(TOOL_SCENES[type],undefined);assert.equal(createToolScene(el,type,{present:true,interactive:true}),null)}});

test('new crystal scene switches both HD states and restores exact base',()=>{
 const original='https://example.test/agrar/redesign/kristallvorkommen-v1.webp';
 const image={href:original,dataset:{},getAttribute(){return this.href},setAttribute(key,value){this.href=value}};
 const root={querySelectorAll:()=>[image]};
 setToolPainting(root,'kristallvorkommen',true);assert.ok(image.href.endsWith('/redesign/kristallvorkommen-v1-fund.webp'));
 setToolPainting(root,'kristallvorkommen',false);assert.equal(image.href,original);
 const hit=toolSceneGeometry('kristallvorkommen',200,78);assert.ok(hit.x<0&&hit.w>40&&hit.y<78);
});

test('new copper uses complete artwork variants rather than a legacy cover',()=>{const original='https://example.test/agrar/redesign/kupfermine-v1.svg';const image={href:original,dataset:{},getAttribute(){return this.href},setAttribute(k,v){this.href=v}};const root={querySelectorAll:()=>[image]};setToolPainting(root,'kupfermine',true);assert.ok(image.href.endsWith('/redesign/kupfermine-v1-fund.webp'));setToolPainting(root,'kupfermine',false);assert.equal(image.href,original);assert.equal(createToolScene(el,'kupfermine'),null);});
