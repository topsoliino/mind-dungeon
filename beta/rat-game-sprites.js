// Reuse the time/direction paging and bounded cache of the approved archer.
import {ArcherGameSprites} from './archer-game-sprites.js';
export class RatGameSprites extends ArcherGameSprites{
 static async load(base='./art/rat-game/',options){
  const r=await fetch(base+'manifest.json',{cache:'no-cache'});if(!r.ok)throw Error('Rat gameplay sprites not published');
  const m=await r.json();
  if(m.sourceRevision!==3||m.modelRevision!==3||m.sourceSha256!=='79fa846c30c74921984497ebd5429492cfc8a019ac5aee96ef6f01fe762d1548'||m.views!==32||m.cell!==128||m.clips.length!==12||m.rowsPerPage!==4||m.columnsPerPage!==24)throw Error('Unexpected rat sprite contract');
  return new RatGameSprites(base,m,options);
 }
}
