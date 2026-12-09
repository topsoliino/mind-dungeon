import test from 'node:test';
import assert from 'node:assert/strict';
import {folderManager} from '../src/library-ui.mjs';
import {folders,packLocation} from '../src/learning/organizer.mjs';
import {progressDelta} from '../src/sync.mjs';
class Node {constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.attrs={};this.isConnected=true;this.disabled=false;this.hidden=false;this.classList={add(){}}}append(...ns){this.children.push(...ns)}replaceChildren(...ns){this.children=ns}setAttribute(k,v){this.attrs[k]=v}focus(){}}
const find=(n,fn)=>fn(n)?n:n.children.map(x=>typeof x==='object'&&x?find(x,fn):null).find(Boolean);
test('create module, create event, add pack, redraw open and import into event',()=>{
 const oldDoc=globalThis.document,oldOption=globalThis.Option,oldConfirm=globalThis.confirm;
 globalThis.document={createElementNS:(_,tag)=>new Node(tag),createElement:tag=>new Node(tag)};globalThis.Option=class extends Node{constructor(t,v){super('option',t);this.value=v}};globalThis.confirm=()=>true;
 try{
  let progress={review:{a:42}},tree,imported;const uiState={closed:new Set()},packs=[{packId:'p1',title:'Paket 1',questions:[{}]}];const el=(tag,txt)=>new Node(tag,txt??''),button=(t,fn)=>Object.assign(el('button',t),{onclick:fn}),field=(t,node)=>{const label=el('label',t);label.append(node);return label};
  function render(){tree=folderManager({el,button,field,progress,packs,uiState,notify:()=>{},learn:()=>{},openImport:(m,e)=>imported=[m,e],save:fn=>{const next=fn(progress);assert.ok(progressDelta(progress,next).length);progress=JSON.parse(JSON.stringify(next));render()}})}
  const click=t=>{const n=find(tree,x=>x.tag==='button'&&x.textContent===t);assert.ok(n,t);n.onclick()};const submitName=name=>{const form=find(tree,x=>x.tag==='form');assert.ok(form);find(form,x=>x.tag==='input').value=name;form.onsubmit({preventDefault(){}})};
  render();click('+ Modul erstellen');submitName('Klinik');let m=folders(progress).modules[0];assert.equal(m.name,'Klinik');click('+ Veranstaltung erstellen');submitName('KVT III');m=folders(progress).modules[0];const e=m.events[0];assert.equal(e.name,'KVT III');const select=find(tree,x=>x.tag==='select'&&x.attrs['aria-label']==='Fragenpaket für KVT III auswählen');assert.ok(select);select.value='p1';select.onchange();click('+ Hinzufügen');assert.equal(packLocation(progress,'p1').event.id,e.id);assert.equal(progress.review.a,42);assert.equal(find(tree,x=>x.tag==='details'&&x.children[0]?.children?.some(c=>c.textContent==='KVT III')).open,true);click('Neues Paket hier importieren');assert.deepEqual(imported,[m.id,e.id]);
 }finally{globalThis.document=oldDoc;globalThis.Option=oldOption;globalThis.confirm=oldConfirm}
});
