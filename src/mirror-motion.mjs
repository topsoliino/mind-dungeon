// Shared approved mirror art and local light effects. Port directions are managed separately.
export const MIRROR_ART=Object.freeze({
 spiegel2:{name:'Doppelspiegel',file:'spiegel2-ornament.webp',width:240,height:178,duration:2100,workDuration:1080,effect:'mirror',integratedTile:true,description:'Zwei organisch geformte, eingelassene Spiegelflächen mit Goldornamenten und Kristallen. Die Kachel bleibt bei jeder Anschlussrotation unverändert.',centers:[[.37,.37],[.66,.57]],glints:[[.42,.24],[.24,.42],[.64,.46],[.75,.57]]},
 spiegel3:{name:'Tripelspiegel',file:'spiegel3-ornament.webp',width:240,height:175,duration:2100,workDuration:1080,effect:'mirror',integratedTile:true,description:'Drei asymmetrische, eingelassene Spiegelflächen mit Goldornamenten und Kristallen. Die Kachel bleibt bei jeder Anschlussrotation unverändert.',centers:[[.55,.25],[.30,.48],[.66,.57]],glints:[[.63,.21],[.46,.32],[.23,.37],[.70,.49],[.71,.63]]}
});
export function drawMirrorEffects(el,g,art,point,phase,reduced=false,scale=1){
 if(phase===null||phase<=0||phase>=1)return;
  // Local pearl-colored light washes, then brief star flashes. Never rotate or distort the illustration.
  art.centers.forEach(([u,v],i)=>{const a=Math.max(0,1-Math.abs(phase-(.23+i*.18))/.23);if(a<=0)return;const p=point(u,v);g.append(el('ellipse',{cx:p.x,cy:p.y,rx:(11+4*a)*scale,ry:(6+2*a)*scale,fill:'#fff2d6',opacity:a*(reduced?.12:.24),transform:'rotate(-28 '+p.x+' '+p.y+')','pointer-events':'none','data-particle':'mirror-shimmer'}))});
  art.glints.forEach(([u,v],i)=>{const a=reduced?.42*Math.sin(Math.PI*phase):Math.pow(Math.max(0,1-Math.abs(phase-(.17+i*.15))/.105),1.2);if(a<.015)return;const p=point(u,v),s=(i%2?3.7:5.1)*(.65+.35*a);const star=el('g',{transform:'translate('+p.x+' '+p.y+')'+(scale===1?'':' scale('+scale+')'),opacity:a,'pointer-events':'none','data-particle':'mirror-glint'});star.append(el('circle',{r:s*.8,fill:'#fff4cd',opacity:.24}),el('path',{d:'M0 '+(-s*1.25)+' Q.6 -.8 '+s+' 0 Q.6 .8 0 '+(s*1.25)+' Q-.6 .8 '+(-s)+' 0 Q-.6 -.8 0 '+(-s*1.25)+'Z',fill:'#fffdf0'}),el('circle',{r:.65,fill:'#fff'}));g.append(star)});
}
