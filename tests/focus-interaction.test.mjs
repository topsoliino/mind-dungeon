import test from 'node:test';
import assert from 'node:assert/strict';
import {insideFocusGuard,outsideFocusContent,shouldDismissFocus} from '../src/focus-interaction.mjs';
const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
const art=rect(80,240,310,490),stock=rect(60,510,330,590),regions=[art,stock],tap=(x,y,pointer=1)=>({x,y,pointer});
test('backdrop taps on all four sides dismiss',()=>{for(const p of [tap(10,360),tap(380,360),tap(195,40),tap(195,800)])assert.equal(shouldDismissFocus(p,p,regions),true)});
test('artwork, 24px safety margin and inventory do not dismiss',()=>{for(const p of [tap(195,360),tap(56,360),tap(334,360),tap(195,216),tap(195,500),tap(195,550),tap(36,550),tap(195,614)])assert.equal(shouldDismissFocus(p,p,regions),false)});
test('a swipe or crossing into protected content does not dismiss',()=>{assert.equal(shouldDismissFocus(tap(10,350),tap(10,440),regions),false);assert.equal(shouldDismissFocus(tap(52,360),tap(58,360),regions),false);assert.equal(shouldDismissFocus(tap(58,360),tap(52,360),regions),false);assert.equal(shouldDismissFocus(tap(10,40,1),tap(10,40,2),regions),false);assert.equal(shouldDismissFocus(null,tap(10,40),regions),false)});
test('without inventory the free space below the illustration dismisses',()=>{assert.equal(shouldDismissFocus(tap(195,550),tap(195,550),[art]),true);assert.equal(insideFocusGuard(1,1,rect(0,0,0,0)),false);assert.equal(outsideFocusContent(NaN,10,regions),false)});
