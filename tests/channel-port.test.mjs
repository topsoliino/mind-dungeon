import test from 'node:test';
import assert from 'node:assert/strict';
import {channelPortGeometry,createChannelPort,extendChannelUnderArt} from '../src/channel-port.mjs';
function el(tag,attrs={},value){return {tag,attrs,value,children:[],append(...nodes){this.children.push(...nodes)}}}
test('four cardinal port stubs extend outward within their own cell',()=>{
 for(const [x,y] of [[36,0],[-36,0],[0,36],[0,-36]]){
  const g=channelPortGeometry({x,y});assert.equal(Math.hypot(g.start.x,g.start.y),8);assert.ok(g.end.x*x+g.end.y*y>36*36);
  assert.ok(g.end.x*x+g.end.y*y>36*36);assert.ok(Math.hypot(g.end.x,g.end.y)<75);
  const p=createChannelPort(el,{x,y},{kind:'out',index:0});
  assert.ok(p.children.every(n=>n.tag!=='circle'));assert.ok(p.children.some(n=>n.attrs['pointer-events']==='stroke'));
  assert.equal(p.attrs['data-port'],'out');
 }
});
test('connected ports disappear into existing animated masonry; matching draft mouths get a current',()=>{
 assert.equal(createChannelPort(el,{x:36,y:0},{connected:true}),null);
 const dry=createChannelPort(el,{x:36,y:0},{preview:true});
 const wet=createChannelPort(el,{x:36,y:0},{preview:true,matching:true});
 assert.ok(!dry.children.some(n=>n.attrs['data-layer']==='port-current'));
 assert.ok(wet.children.some(n=>n.attrs['data-layer']==='port-current'));
 assert.ok(!wet.children.some(n=>n.attrs['pointer-events']==='stroke'));
});

test('masonry extends under both sprites without moving logical endpoints',()=>{const points=[{x:36,y:0},{x:114,y:0}],p=extendChannelUnderArt(points,{x:0,y:0},{x:150,y:0});assert.deepEqual(p,[{x:8,y:0},...points,{x:142,y:0}]);assert.deepEqual(points,[{x:36,y:0},{x:114,y:0}])});
