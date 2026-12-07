import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraLayout,cameraPoint,initialCamera,cameraBounds,clampCamera,resizeCamera,dragCamera,springCamera,snapCamera,BOARD_ART,boardArtLayout,PAN_GAIN} from '../src/board-camera.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
for(const [width,height] of [[390,844],[430,932],[320,568],[768,1024],[932,430],[1440,900],[800,800]])test('square grid and full viewport '+width+'x'+height,()=>{
 const l=cameraLayout(width,height),c=initialCamera(l);near(c.w/c.h,width/height);near(l.pitchX,l.pitchY);near(Math.min(c.w,c.h),450);
 const origin=cameraPoint(l.portrait?{x:300,y:0}:{x:0,y:300});near((origin.x-c.x)/c.w,l.portrait?.5:75/c.w);near((origin.y-c.y)/c.h,l.portrait?1-75/c.h:.5);
 const next=cameraPoint({x:150,y:150});near(next.x,next.y);
 for(let lane=1;lane<=3;lane++)for(let depth=0;depth<=2;depth++){const p=l.portrait?{x:lane*150,y:-depth*150}:{x:depth*150,y:lane*150};assert.ok(p.x>c.x&&p.x<c.x+c.w&&p.y>c.y&&p.y<c.y+c.h)}
});
test('all grid corners are reachable and oversize screens have centered bounds',()=>{for(const dims of [[390,844],[200,1000],[1000,200]]){const l=cameraLayout(...dims),b=cameraBounds(l),c=initialCamera(l);assert.ok(b.minX<=b.maxX&&b.minY<=b.maxY);for(const x of [b.minX,b.maxX])for(const y of [b.minY,b.maxY]){const to=clampCamera({x,y},l);near(to.x,x);near(to.y,y);near(to.w,c.w);near(to.h,c.h)}}});
test('fast pan, whole-cell snap and deliberate small drag',()=>{const l=cameraLayout(390,700),c=initialCamera(l),d=dragCamera(c,-40,40,l);near(d.x,c.x+40*PAN_GAIN);near(d.y,c.y-40*PAN_GAIN);const target=snapCamera(d,l,{start:c});near(target.x,c.x+150);near(target.y,c.y-150);const short=dragCamera(c,-10,10,l);assert.deepEqual(snapCamera(short,l,{start:c}),c)});
test('flick continues farther but never leaves bounds or zooms',()=>{const l=cameraLayout(390,650),c=initialCamera(l),d=dragCamera(c,0,100,l),a=snapCamera(d,l),b=snapCamera(d,l,{vy:-2});assert.ok(b.y<a.y);assert.deepEqual(clampCamera(b,l),b);near(b.w,c.w);near(b.h,c.h)});
test('elastic edges and reduced motion preserve original bounds',()=>{const l=cameraLayout(390,844),c=initialCamera(l),b=cameraBounds(l),out=dragCamera(c,10000,-10000,l);assert.ok(out.x<b.minX&&out.x>=b.minX-48);assert.ok(out.y>b.maxY&&out.y<=b.maxY+48);const target=snapCamera(out,l,{vx:-2,vy:2});near(target.x,b.minX);near(target.y,b.maxY);let prev=Math.hypot(out.x-target.x,out.y-target.y);for(let i=1;i<=20;i++){const f=springCamera(out,target,i/20),d=Math.hypot(f.x-target.x,f.y-target.y);assert.ok(d<=prev+1e-7);prev=d;near(f.w,c.w);near(f.h,c.h)}near(prev,0);assert.deepEqual(dragCamera(c,10000,-10000,l,true),target)});
test('resize preserves logical center where possible',()=>{const l=cameraLayout(390,700),c=clampCamera({x:300-l.w/2,y:-600-l.h/2},l),n=cameraLayout(700,390),d=resizeCamera(c,l,n);near((d.x+d.w/2),600);near((d.y+d.h/2),300);const restored=resizeCamera(d,n,l);near(restored.x,c.x);near(restored.y,c.y)});
test('paintings leave a horizontal channel corridor and tall artwork fits above the captions',()=>{
 near(150-BOARD_ART.width,30);
 for(const art of [{width:320,height:217},{width:628,height:656},{}]){
  const layout=boardArtLayout(art),height=layout.width*(art.height/art.width||1);
  assert.ok(height<=BOARD_ART.maxHeight);
  assert.ok(layout.bottom-height>=-75);
  near(layout.bottom,BOARD_ART.bottom);
 }
});
