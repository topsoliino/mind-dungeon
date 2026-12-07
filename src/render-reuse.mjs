// Lightweight frame descriptions keep painted SVG elements mounted. No HTML injection.
let serial=0;
export function frameNode(tag,attrs={},text){return {tag,attrs:{...attrs},text,children:[],append(...nodes){this.children.push(...nodes)},setAttribute(k,v){this.attrs[k]=v},addEventListener(){}}}
const remembered=new WeakMap(),ids=new WeakMap();
const identity=v=>[v.tag,v.attrs['data-layer']??'',v.attrs.id??'',v.attrs['data-particle']??'',v.tag==='image'?v.attrs.href??'':''].join('|');
function reconcile(parent,desired,el){
 const old=Array.from(parent.children),buckets=new Map();for(const n of old){const key=remembered.get(n)?.key;if(key){if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(n)}}
 const kept=new Set();let cursor=parent.firstElementChild;
 for(const v of desired){const key=identity(v),previous=buckets.get(key)?.shift();const n=previous??el(v.tag,{},v.text);const prior=remembered.get(n)?.attrs??{};
  for(const k of Object.keys(prior))if(!Object.hasOwn(v.attrs,k))n.removeAttribute(k);
  for(const [k,value] of Object.entries(v.attrs)){const val=String(value);if(k==='href'&&n.dataset?.toolOriginal===val)continue;if(n.getAttribute(k)!==val)n.setAttribute(k,val)}
  if(v.text!=null){if(n.textContent!==String(v.text))n.textContent=String(v.text)}else reconcile(n,v.children,el);
  remembered.set(n,{key,attrs:v.attrs});kept.add(n);
  if(n!==cursor)parent.insertBefore(n,cursor);cursor=n.nextElementSibling;
 }
 for(const n of old)if(!kept.has(n))n.remove();
}
export function renderFrame(g,el,draw){
 // Test adapters and non-DOM callers retain the original renderer API.
 if(!g.ownerDocument||!g.insertBefore){g.replaceChildren();return draw(el,g,undefined)}
 if(!ids.has(g))ids.set(g,'live-frame-'+(++serial));const root=frameNode('g');const result=draw(frameNode,root,ids.get(g));reconcile(g,root.children,el);return result;
}
export class TransportPool{
 constructor(el,normal,army,glyph,isSoldier){Object.assign(this,{el,normal,army,glyph,isSoldier,groups:new Map(),created:0})}
 begin(){for(const b of this.groups.values())b.used=0}
 take(resource,x,y,scale=1){let b=this.groups.get(resource);if(!b){b={nodes:[],used:0};this.groups.set(resource,b)}let n=b.nodes[b.used++];if(!n){n=this.glyph(this.el,resource,0,0,1);b.nodes.push(n);(this.isSoldier(resource)?this.army:this.normal).append(n);this.created++}n.setAttribute('transform','translate('+x+' '+y+') scale('+scale+')');if(n.getAttribute('visibility')==='hidden')n.removeAttribute('visibility');return n}
 end(){for(const b of this.groups.values())for(let i=b.used;i<b.nodes.length;i++)if(b.nodes[i].getAttribute('visibility')!=='hidden')b.nodes[i].setAttribute('visibility','hidden')}
}
export function nearViewport(point,camera,padding=130){return point.x>=camera.x-padding&&point.x<=camera.x+camera.w+padding&&point.y>=camera.y-padding&&point.y<=camera.y+camera.h+padding}
export function pulseIndex(plan,entities){const group=items=>{const out=new Map();for(const e of items??[]){if(!out.has(e.id))out.set(e.id,[]);out.get(e.id).push(e)}return out};const rewards=plan.rewards??[],sets={military:group(plan.militaryDispatches),ritual:group(rewards.filter(e=>e.ritual)),ambush:group(rewards.filter(e=>e.ambush)),altar:group(plan.sacrifices),street:group((plan.transfers??[]).map(e=>({id:e.from,at:e.start}))),festival:group(rewards.filter(e=>e.festival)),rewards:group(rewards),nodes:group(plan.nodes),crafts:group(plan.crafts)};return {nodes:new Map(entities.map(n=>[n.id,n])),gates:new Map((plan.gates??[]).map(e=>[e.id,e])),sets}}
export function sourceVisits(index,node,kind){const s=index.sets,t=node?.type;const group=kind==='military'?'military':t==='schamanin'?'ritual':t==='wegelagerer'?'ambush':t==='ruine'?null:t==='altar'?'altar':t==='hauptstrasse'?'street':t==='dorffest'?'festival':['kupfermine','tempel','fischgrund','naturwunder'].includes(t)?'rewards':'nodes';return group?s[group].get(node?.id)??[]:[]}
