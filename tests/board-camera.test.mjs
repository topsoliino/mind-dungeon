import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraLayout,cameraPoint,initialCamera,cameraBounds,clampCamera,resizeCamera,dragCamera,springCamera} from '../src/board-camera.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
for(const [width,height] of [[390,844],[430,932],[320,568],[768,1024],[932,430],[1440,900],[800,800]])test('three by three, full viewport '+width+'x'+height,()=>{
 const l=cameraLayout(width,height),c=initialCamera(l);near(c.w/c.h,width/height);near(c.w/l.pitchX,3);near(c.h/l.pitchY,3);
 const nodes=[];for(let lane=0;lane<5;lane++)for(let depth=0;depth<9;depth++){const p=cameraPoint(l.portrait?{x:lane*150,y:-depth*150}:{x:depth*150,y:lane*150},l);if(p.x>c.x&&p.x<c.x+c.w&&p.y>c.y&&p.y<c.y+c.h)nodes.push([lane,depth])}
 assert.equal(nodes.length,9);assert.deepEqual(nodes,[[1,0],[1,1],[1,2],[2,0],[2,1],[2,2],[3,0],[3,1],[3,2]]);
 const origin=cameraPoint(l.portrait?{x:300,y:0}:{x:0,y:300},l);near((origin.x-c.x)/c.w,l.portrait?.5:1/6);near((origin.y-c.y)/c.h,l.portrait?5/6:.5)
});
test('all grid corners can be reached with fixed size, including empty ranks',()=>{const l=cameraLayout(390,844),b=cameraBounds(l),c=initialCamera(l);for(const x of [b.minX,b.maxX])for(const y of [b.minY,b.maxY]){const to=clampCamera({x,y},l);assert.equal(to.x,x);assert.equal(to.y,y);assert.equal(to.w,c.w);assert.equal(to.h,c.h)}});
test('ports and artwork local offsets remain undistorted and routes remain orthogonal',()=>{const l=cameraLayout(390,844);const a=cameraPoint({x:300,y:-150},l),p=cameraPoint({x:300,y:-186},l),q=cameraPoint({x:300,y:-264},l),end=cameraPoint({x:300,y:-300},l);near(p.y-a.y,-36);near(q.y-end.y,36);near(p.x,q.x);assert.ok(q.y<p.y)});
test('drag inside bounds is one-to-one; overscroll limited and springs to exact boundary',()=>{const l=cameraLayout(390,844),c=initialCamera(l),d=dragCamera(c,-75,100,l);near(d.x,c.x+75);near(d.y,c.y-100);const b=cameraBounds(l),out=dragCamera(c,10000,-10000,l);assert.ok(out.x<b.minX&&out.x>=b.minX-l.pitchX*.32);assert.ok(out.y>b.maxY&&out.y<=b.maxY+l.pitchY*.32);const target=clampCamera(out,l);let prev=Math.hypot(out.x-target.x,out.y-target.y);for(let i=1;i<=20;i++){const f=springCamera(out,target,i/20),d=Math.hypot(f.x-target.x,f.y-target.y);assert.ok(d<=prev+1e-7);prev=d;near(f.w,c.w);near(f.h,c.h)}near(prev,0);assert.deepEqual(dragCamera(c,10000,-10000,l,true),target)});
test('resize and orientation preserve logical center away from boundaries',()=>{const l=cameraLayout(390,844),c={x:2*l.pitchX-l.w/2,y:-4*l.pitchY-l.h/2,w:l.w,h:l.h},next=cameraLayout(844,390),d=resizeCamera(c,l,next);near((d.x+d.w/2)/next.pitchX,4);near((d.y+d.h/2)/next.pitchY,2);near(d.w/d.h,844/390);const restored=resizeCamera(d,next,l);near(restored.x,c.x);near(restored.y,c.y)});
