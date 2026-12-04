import test from 'node:test';
import assert from 'node:assert/strict';
import {FARM_MOTION,wheelMatrix,createFarmMotion,updateFarmMotion,drawFarmMotion} from '../src/farm-motion.mjs';
function el(tag,attrs={},text){return {tag,attrs,text,children:[],append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},setAttribute(k,v){this.attrs[k]=v}}}
const walk=n=>[n,...n.children.flatMap(walk)];
const apply=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8);
for(const [type,a] of Object.entries(FARM_MOTION)){
 test(type+' uses the intended illustration and deterministic material motion',()=>{
  const s=createFarmMotion(el,type);assert.ok(walk(s.g).some(n=>n.tag==='image'&&n.attrs.href.endsWith(a.file)));
  updateFarmMotion(s,.43);const layer=type==='backofen'?s.smoke:s.parts;assert.ok(layer.children.length>0);
  const frame=JSON.stringify(layer.children);updateFarmMotion(s,.7);updateFarmMotion(s,.43);assert.equal(JSON.stringify(layer.children),frame);
  updateFarmMotion(s,.43,{showParticles:false});assert.equal(layer.children.length,0);
  updateFarmMotion(s,null);assert.equal(layer.children.length,0);
 });
 if(a.wheel)test(type+' retains its exact projected axis and wheel ellipse',()=>{
  const w=a.wheel,[cx,cy]=w.center,[rx,ry]=w.r,tilt=w.tilt*Math.PI/180;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  const sprite=createFarmMotion(el,type);
  const still=sprite.g.children.filter(n=>n!==sprite.rotor&&n!==sprite.arm&&n!==sprite.grip).map(n=>n.attrs.transform);
  for(const angle of [0,15,37,90,145,180,270,359,360]){
   const m=wheelMatrix(w,angle),center=apply(m,cx,cy);near(center[0],cx);near(center[1],cy);near(m[0]*m[3]-m[1]*m[2],1);
   for(const v of [0,.5,1.3,2.1]){const x=cx+rx*Math.cos(v)*c-ry*Math.sin(v)*s,y=cy+rx*Math.cos(v)*s+ry*Math.sin(v)*c;const [px,py]=apply(m,x,y),u=((px-cx)*c+(py-cy)*s)/rx,z=(-(px-cx)*s+(py-cy)*c)/ry;near(u*u+z*z,1);}
  }
  updateFarmMotion(sprite,.43);assert.deepEqual(sprite.g.children.filter(n=>n!==sprite.rotor&&n!==sprite.arm&&n!==sprite.grip).map(n=>n.attrs.transform),still);
  assert.ok(walk(sprite.rotor).some(n=>n.tag==='image'&&n.attrs.href.endsWith(w.file??type+'-rig.webp')));
  updateFarmMotion(sprite,null);assert.equal(sprite.rotor.attrs.transform,'matrix(1 0 0 1 0 0)');
 });
}
test('seed crank and original wooden grip stay attached to same moving anchor',()=>{
 const s=createFarmMotion(el,'saatgutsortierer'),w=s.a.wheel;
 assert.ok(s.arm&&s.grip);for(const t of [.1,.24,.46,.7,.9]){updateFarmMotion(s,t);assert.equal(s.arm.attrs.transform,s.rotor.attrs.transform);const m=wheelMatrix(w,360*w.turns*t*t*(3-2*t)),[x,y]=w.grip,[u,v]=apply(m,x,y);const a=s.grip.attrs.transform.match(/translate\(([^ ]+) ([^)]+)\)/);near(Number(a[1]),u-x);near(Number(a[2]),v-y);}
 updateFarmMotion(s,.43,{reduced:true});assert.equal(s.grip.attrs.transform,'translate(0 0)');
});
test('backofen smoke is a soft advected volume, independent fire persists with particles off',()=>{
 const s=createFarmMotion(el,'backofen');updateFarmMotion(s,.43);assert.ok(s.smoke.children.length>=5);assert.ok(s.smoke.attrs.filter);assert.ok(s.smoke.children.every(n=>n.attrs['data-particle']==='smoke'));assert.ok(s.fire.attrs.opacity>0);updateFarmMotion(s,.43,{showParticles:false});assert.equal(s.smoke.children.length,0);assert.ok(s.fire.attrs.opacity>0);updateFarmMotion(s,null);assert.equal(s.fire.attrs.opacity,0);
});
test('atelier work and output phases have distinct timing and named ports',()=>{
 const g=el('g'),opts={el,g,type:'backofen',ports:[{kind:'out',index:0,x:48,y:0}],portNames:{out:['Brot']},showStrands:false};
 assert.ok(drawFarmMotion({...opts,time:2400}).startsWith('Aktivierung'));assert.ok(walk(g).some(n=>n.attrs['aria-label']==='Brot'));assert.ok(drawFarmMotion({...opts,time:4500}).startsWith('Output'));
});

test('new thresher uses matching classic illustration and rotor atlas',()=>{const s=createFarmMotion(el,'dreschwerk');assert.equal(s.a.height,320);assert.equal(s.a.file,'dreschwerk-classic059.webp');assert.deepEqual(s.a.wheel.box,[174,104,75,90]);assert.ok(walk(s.rotor).some(n=>n.attrs.href?.endsWith('dreschwerk-classic059-rig.webp')));updateFarmMotion(s,.43);assert.ok(s.parts.children.length>0)});

test('thresher grain appears only during work and lands inside receiving crate',()=>{const s=createFarmMotion(el,'dreschwerk');for(const t of [null,0,1]){updateFarmMotion(s,t);assert.equal(s.parts.children.length,0)};let grains=0;for(let i=1;i<100;i++){updateFarmMotion(s,i/100);for(const n of s.parts.children.filter(n=>n.attrs['data-particle']==='grain')){grains++;assert.ok(n.attrs.cx>=180&&n.attrs.cx<=195);assert.ok(n.attrs.cy>=207&&n.attrs.cy<=229)}}assert.ok(grains>0);updateFarmMotion(s,.43,{showParticles:false});assert.equal(s.parts.children.length,0);updateFarmMotion(s,null);assert.equal(s.parts.children.length,0)});
