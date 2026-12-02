// Archer V3 sprite runtime: one shared decoded-page cache per renderer.
// No per-character canvas, WebGL context, or animated model download.
export class ArcherGameSprites{
 constructor(base,manifest,{maxDecodedBytes=48*1024*1024}={}){
  this.base=base;this.manifest=manifest;this.limit=maxDecodedBytes;this.pages=new Map();this.pending=new Map();this.bytes=0;
  this.clips=new Map(manifest.clips.map(c=>[c.id,c]));
  this.index=new Map(manifest.clips.map(c=>[c.id,new Map(c.pages.map(p=>[p.firstCol+':'+p.firstRow,p]))]));
 }
 static async load(base='./art/archer-game/',options){
  const r=await fetch(base+'manifest.json',{cache:'no-cache'});if(!r.ok)throw Error('Game sprites not published');
  const m=await r.json();if(m.sourceRevision!==3||m.modelRevision!==4||m.sourceSha256!=='9cc4da811ccdd4b72477526271e8db6fa269bd4895542958269fb98086abf5b5'||m.views!==32||m.cell!==128||m.clips.length!==12||m.rowsPerPage!==4||m.columnsPerPage!==24)throw Error('Unexpected game sprite contract');
  return new ArcherGameSprites(base,m,options);
 }
 column(id,seconds){
  const c=this.clips.get(id);if(!c)throw Error('Unsupported action '+id);
  const t=c.loop?((seconds%c.duration)+c.duration)%c.duration:Math.max(0,Math.min(c.duration,seconds));
  let lo=0,hi=c.sampleTimes.length;
  // Last sample at or before simulation time. Never show release early.
  while(lo+1<hi){const mid=(lo+hi)>>1;if(c.sampleTimes[mid]<=t+1e-8)lo=mid;else hi=mid}
  return lo;
 }
 pageSpec(id,direction,seconds=0){
  const clip=this.clips.get(id);if(!clip)throw Error('Unsupported action '+id);
  const row=((Math.round(direction)%32)+32)%32,column=this.column(id,seconds);
  const firstRow=Math.floor(row/this.manifest.rowsPerPage)*this.manifest.rowsPerPage;
  const firstCol=Math.floor(column/this.manifest.columnsPerPage)*this.manifest.columnsPerPage;
  const page=this.index.get(id).get(firstCol+':'+firstRow);if(!page)throw Error('Missing sprite page '+id);
  return {clip,page,row:row-page.firstRow,column:column-page.firstCol};
 }
 async ensure(id,direction,seconds=0){
  const {page}=this.pageSpec(id,direction,seconds),key=page.file;
  if(this.pages.has(key)){const value=this.pages.get(key);this.pages.delete(key);this.pages.set(key,value);return value}
  if(this.pending.has(key))return this.pending.get(key);
  const task=(async()=>{
   try{
    const img=new Image();img.src=this.base+key+'?v='+this.manifest.sourceSha256.slice(0,16);await img.decode();
    if(img.naturalWidth!==this.manifest.cell*page.columns||img.naturalHeight!==this.manifest.cell*page.rows)throw Error('Atlas size mismatch '+key);
    const cost=img.naturalWidth*img.naturalHeight*4;
    if(cost>this.limit)throw Error('Atlas page exceeds cache budget');
    while(this.bytes+cost>this.limit&&this.pages.size){
     const first=this.pages.keys().next().value,old=this.pages.get(first);this.bytes-=old.cost;this.pages.delete(first);
    }
    const value={image:img,cost};this.pages.set(key,value);this.bytes+=cost;return value;
   }finally{this.pending.delete(key)}
  })();this.pending.set(key,task);return task;
 }
 prefetch(id,direction,seconds,lead=.20){
  const c=this.clips.get(id);if(!c)return;
  const current=this.pageSpec(id,direction,seconds).page.file,next=this.pageSpec(id,direction,seconds+lead).page.file;
  if(current!==next&&!this.pages.has(next)&&!this.pending.has(next)&&this.pending.size<4)void this.ensure(id,direction,seconds+lead).catch(console.warn);
 }
 frame(id,seconds,direction){
  const {clip,page,row,column}=this.pageSpec(id,direction,seconds),item=this.pages.get(page.file);
  if(!item){if(this.pending.size<8)void this.ensure(id,direction,seconds).catch(console.warn);return null}
  this.pages.delete(page.file);this.pages.set(page.file,item);
  const cell=this.manifest.cell;
  return {image:item.image,sx:column*cell,sy:row*cell,w:cell,h:cell,groundFraction:clip.groundFraction};
 }
 draw(ctx,id,seconds,direction,x,y,size=this.manifest.displaySize){
  const f=this.frame(id,seconds,direction);if(!f)return false;
  ctx.drawImage(f.image,f.sx,f.sy,f.w,f.h,x-size/2,y-size*f.groundFraction,size,size);return true;
 }
 // Dense root track, local Three.js X/Z; apply deltas in simulation only.
 rootMotion(id,seconds){
  const c=this.clips.get(id);if(!c)return [0,0];
  const a=c.motion;if(seconds<=0)return a[0].slice(1);
  if(seconds>=a[a.length-1][0])return a[a.length-1].slice(1);
  let lo=0,hi=a.length-1;while(lo+1<hi){const mid=(lo+hi)>>1;if(a[mid][0]<=seconds)lo=mid;else hi=mid}
  const p=a[lo],q=a[hi],u=(seconds-p[0])/(q[0]-p[0]);
  return [p[1]+u*(q[1]-p[1]),p[2]+u*(q[2]-p[2])];
 }
 // Exact event crossing, not dependent on render FPS or chosen sprite cell.
 eventsBetween(id,from,to){const c=this.clips.get(id);return c?c.events.filter(e=>e.time>from&&e.time<=to):[]}
 stats(){return {pages:this.pages.size,decodedBytes:this.bytes,maxDecodedBytes:this.limit,pending:this.pending.size}}
}
