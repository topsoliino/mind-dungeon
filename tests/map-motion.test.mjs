import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMapMotion} from '../src/world-atmosphere-ui.mjs';
import {skyPlan} from '../src/atlas-sky.mjs';

test('clouds vary by world, remain stable across redraws and cap moving elements',()=>{
 const lab=skyPlan('behaviorists',3300);
 assert.deepEqual(lab,skyPlan('behaviorists',3300));
 assert.notDeepEqual(lab,skyPlan('galen',3300));
 assert.ok(new Set(lab.near.map(c=>c.shape)).size>2);
 assert.ok(lab.near.every(c=>c.top>=0&&c.top<3300));
 assert.equal(skyPlan('lewin',300000).near.length,32);
});

test('native scroll needs no JS tracking, motion follows visibility and user preferences',()=>{
 const events=new Map(),classes=new Set(),visible=new Set();
 const toggle=set=>(k,on)=>on?set.add(k):set.delete(k);
 let disconnected=false,notify;
 const cloud={classList:{toggle:toggle(visible)}};
 const media={matches:false,addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:k=>events.delete(k)};
 const win={matchMedia:()=>media,IntersectionObserver:class{
  constructor(fn){notify=fn}
  observe(n){assert.equal(n,cloud)}
  disconnect(){disconnected=true}
 }};
 const path={classList:{toggle:toggle(classes)},querySelectorAll:s=>s.includes('.cloud-drift')?[cloud]:[]};
 const stop=mountMapMotion(path,{win});
 assert.ok(classes.has('motion-enabled'));
 notify([{target:cloud,isIntersecting:true}]);
 assert.ok(visible.has('in-view'));
 notify([{target:cloud,isIntersecting:false}]);
 assert.ok(!visible.has('in-view'));
 media.matches=true;
 events.get('change')();
 assert.ok(!classes.has('motion-enabled'));
 stop();
 assert.equal(events.size,0);
 assert.equal(disconnected,true);
});

import {BOSS_ORDER} from '../src/learning/worlds.mjs'
import {scenes} from '../src/arena.mjs'
test('K17–19: concise rules, distinct gestures and silhouettes without hue',()=>{
 const themes=BOSS_ORDER.map(({id})=>scenes[id])
 for(const field of ['prop','motion','spark','line'])assert.equal(new Set(themes.map(t=>t[field])).size,7)
 for(const theme of themes)assert.ok(theme.brief.split(/\s+/).length<=16)
 const paths=BOSS_ORDER.map(({id})=>decodeURIComponent(skyPlan(id,1200).tile).match(/<g color=.*?<g transform="translate\(0 0\)">(.*?)<\/g>/)?.[1])
 assert.ok(paths.every(Boolean))
 assert.equal(new Set(paths.map(p=>p.replace(/#[\da-f]+/ig,'#000'))).size,7)
})
