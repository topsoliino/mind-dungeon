import test from 'node:test';
import assert from 'node:assert/strict';
import {stockGlyphEntries,resourceGlyph} from '../src/resource-icons.mjs';
function svg(tag,attrs={}){return {tag,attrs,children:[],append(...v){this.children.push(...v)}}}
test('focus inventory reuses transport glyphs and displays exact quantities without per-unit nodes',()=>{
 const entries=stockGlyphEntries(svg,{Holz:123456,Stein:2,Kristall:1,Lehm:0,Wasser:-1,Mehl:1.5});
 assert.deepEqual(entries.map(({resource,quantity})=>[resource,quantity]),[['Holz',123456],['Stein',2],['Kristall',1]]);
 for(const {resource,icon} of entries){assert.equal(icon.tag,'svg');assert.deepEqual(icon.children[0],resourceGlyph(svg,resource,0,0))}
});
test('empty stocks are empty and processor resources reuse the same generic fallback glyph',()=>{assert.equal(stockGlyphEntries(svg,{}).length,0);assert.equal(stockGlyphEntries(svg,null).length,0);const [entry]=stockGlyphEntries(svg,{Brot:2});assert.equal(entry.quantity,2);assert.deepEqual(entry.icon.children[0],resourceGlyph(svg,'Brot',0,0))});
