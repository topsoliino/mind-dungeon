// 32-direction approved sabre sprite player. No WebGL context, mesh, or
// per-enemy canvas is allocated at runtime. Shared bounded decoded-page cache.
export class SabreGameSprites{
 constructor(base,manifest,{maxDecodedBytes=48*1024*1024}={}){
  this.base=base;this.manifest=manifest;this.limit=maxDecodedBytes;this.pages=new Map();this.pending=new Map();this.bytes=0;
  this.clips=new Map(manifest.clips.map(c=>[c.id,c]));
 }
 static async load(base='./art/sabre-game/',options){
  const r=await fetch(base+'manifest.json',{cache:'no-cache'});if(!r.ok)throw Error('Game sprites not published');
  const m=await r.json();if(m.sourceRevision!==8||m.runSourceRevision!==4||m.views!==32||m.cell!==128||m.clips.length!==11)throw Error('Unexpected game sprite contract');
  return new SabreGameSprites(base,m,options);
 }
 pageSpec(id,direction){
  const clip=this.clips.get(id);if(!clip)throw Error('Unsupported action '+id);
  const row=((Math.round(direction)%32)+32)%32;
  const page=clip.pages[Math.floor(row/8)];
  return {clip,page,row:row-page.firstRow};
 }
 async ensure(id,direction){
  const {clip,page}=this.pageSpec(id,direction),key=page.file;
  if(this.pages.has(key)){const value=this.pages.get(key);this.pages.delete(key);this.pages.set(key,value);return value}
  if(this.pending.has(key))return this.pending.get(key);
  const task=(async()=>{
   try{
    const img=new Image();img.src=this.base+key+'?v='+this.manifest.sourceSha256.slice(0,16);await img.decode();
    if(img.naturalWidth!==this.manifest.cell*clip.frames||img.naturalHeight!==this.manifest.cell*page.rows)throw Error('Atlas size mismatch '+key);
    const cost=img.naturalWidth*img.naturalHeight*4;
    if(cost>this.limit)throw Error('Atlas page exceeds cache budget');
    while(this.bytes+cost>this.limit&&this.pages.size){
     const first=this.pages.keys().next().value,old=this.pages.get(first);this.bytes-=old.cost;this.pages.delete(first);
    }
    const value={image:img,cost};this.pages.set(key,value);this.bytes+=cost;return value;
   }finally{this.pending.delete(key)}
  })();this.pending.set(key,task);return task;
 }
 frame(id,seconds,direction){
  const {clip,page,row}=this.pageSpec(id,direction),item=this.pages.get(page.file);
  if(!item){void this.ensure(id,direction).catch(console.warn);return null}
  this.pages.delete(page.file);this.pages.set(page.file,item);
  const u=clip.loop?((seconds/clip.duration)%1+1)%1:Math.max(0,Math.min(1,seconds/clip.duration));
  const column=Math.min(clip.frames-1,Math.floor(u*(clip.loop?clip.frames:clip.frames-1)+.000001));
  const cell=this.manifest.cell;
  return {image:item.image,sx:column*cell,sy:row*cell,w:cell,h:cell,groundFraction:clip.groundFraction};
 }
 draw(ctx,id,seconds,direction,x,y,size=this.manifest.displaySize){
  const f=this.frame(id,seconds,direction);if(!f)return false;
  ctx.drawImage(f.image,f.sx,f.sy,f.w,f.h,x-size/2,y-size*f.groundFraction,size,size);return true;
 }
 // Cumulative root displacement in game-local meters. The collision solver,
 // not the renderer, consumes deltas between simulation samples.
 rootMotion(id,seconds){
  const c=this.clips.get(id);if(!c)return [0,0];
  const a=c.motion;if(seconds<=0)return a[0].slice(1);
  if(seconds>=a[a.length-1][0])return a[a.length-1].slice(1);
  let i=1;while(a[i][0]<seconds)i++;
  const p=a[i-1],q=a[i],u=(seconds-p[0])/(q[0]-p[0]);
  return [p[1]+u*(q[1]-p[1]),p[2]+u*(q[2]-p[2])];
 }
 stats(){return {pages:this.pages.size,decodedBytes:this.bytes,maxDecodedBytes:this.limit,pending:this.pending.size}}
}
