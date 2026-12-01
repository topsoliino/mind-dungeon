const assert=require('node:assert/strict');
global.window=global;
require('../catalog.js');
const shape=require('../architecture.js');
const cat=MindRoomKit.catalog;
for(const type of ['arch-raised-walkway','arch-stone-dais','arch-sunken-floor','arch-wood-stage']){
 for(const rot of [0,90,180,270]){
  const o={id:'platform',x:3,y:4,rot,type},room={furniture:[o]};
  const a=rot*Math.PI/180;
  const point=(u,v)=>({x:o.x+Math.cos(a)*u-Math.sin(a)*v,y:o.y+Math.sin(a)*u+Math.cos(a)*v});
  const centre=point(0,0),front=point(0,1.3),side=point(1.6,0);
  assert(shape.transition(room,cat,null,front,centre).allowed,type+' front '+rot);
  assert(shape.transition(room,cat,null,centre,front).allowed,type+' descent '+rot);
  assert(!shape.transition(room,cat,null,side,centre).allowed,type+' flank '+rot);
  assert.equal(shape.surfaceAt(room,cat,centre.x,centre.y).height,cat.furniture[type].surface.elevation);
  assert(shape.transition(room,cat,null,side,centre,new Set([o.id])).allowed);
 }
}
console.log('Platform approach, descent, flank and removal verified in all orientations.');
