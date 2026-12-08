// Original, simplified ink-and-wash vector miniatures, 32×32. Only public visual state is accepted.
const NS='http://www.w3.org/2000/svg';
const line='#342a26',cream='#f2dbac',gold='#c9a064',skin='#c69c76',shade='#805744';
const path=(d,fill='none',stroke=line,w=.9)=>['path',{d,fill,stroke,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'}];
const circle=(cx,cy,r,fill,stroke=line,w=.7)=>['circle',{cx,cy,r,fill,stroke,'stroke-width':w}];
const rect=(x,y,width,height,rx,fill,stroke=line)=>['rect',{x,y,width,height,rx,fill,stroke,'stroke-width':.8}];
const common=[path('M4 28Q5 21 12 20L13 17H20L21 20Q27 21 29 28Z','#263e4d'),path('M9 22L15 27L16 21L18 27L24 22','#bda16e'),path('M12 12Q12 7 17 7Q23 7 23 13L22 18Q20 21 17 21Q14 20 12 17Z',skin),path('M13 14L15 13M19 13L21 14M17 14L16 17L18 17M15 19L19 19','none',shade,.8),path('M10 22L7 24M22 22L26 24','none',gold,2)];
const hats={
 '1':[path('M7 16Q6 4 17 3Q27 4 27 17L24 24L21 12L17 9L12 12L10 24Z','#534b46'),path('M11 14Q16 10 23 14L22 17L19 15L15 16L12 17Z','#2e2a28')],
 '2':[path('M9 12L12 6L23 7L26 11L17 13Z','#73866f'),path('M8 12Q18 15 27 11','none',line,1.3),rect(22,16,6,3,1,gold),path('M23 17L20 21','none',cream,1)],
 '3':[path('M10 12Q10 5 17 5Q24 6 25 12L29 13L8 13Z','#b48a51'),path('M15 6L15 10M21 7L21 10','none',cream,1),path('M5 26L12 16M5 16Q12 13 16 19','none',gold,1.8)],
 '4':[path('M11 12L12 5L22 5L24 12Z','#484641'),path('M10 12L26 12','none',gold,1.4)],
 '5':[path('M10 11L11 4L24 5L24 12Z','#343d42'),path('M10 11L26 12M14 6L21 6','none',gold,1.2)],
 '6':[path('M10 12L10 3L24 3L24 12Z','#293c4b'),path('M10 7L24 7M10 11L26 12','none',gold,1.3),circle(17,5,1.2,cream)],
 '7':[path('M8 12L9 5L17 6L25 5L27 12L17 14Z','#333c42'),path('M9 11L17 13L26 11','none',gold,1.5),circle(17,9,1.5,cream)],
 '8':[path('M7 12L9 5L17 9L25 5L28 12L17 15Z','#303b43'),path('M9 7L17 11L25 7M8 12L17 14L27 12','none',gold,1.1),circle(17,9,1.2,cream)],
 '9':[path('M4 12Q8 5 17 8Q25 4 30 12L24 14L10 14Z','#30363d'),path('M6 11Q16 9 26 11M11 13L23 13','none',gold,1.3),circle(17,8,1.5,cream)],
 '10':[path('M3 12Q9 4 17 8Q25 4 30 12L25 15L9 14Z','#30363d'),path('M5 11Q17 8 28 11M8 13L25 13','none',gold,1.8),path('M16 8Q12 2 17 1Q22 2 18 8Z',cream),circle(17,10,1.6,gold)]
};
const special={
 F:[path('M8 5L8 28','none',cream,2),path('M9 5Q15 2 20 6T28 5L27 19Q20 21 16 17T9 19Z',cream),path('M18 8L20 12L24 12L21 15L22 18L18 16L14 18L15 15L12 12L16 12Z',gold,line,.5),circle(8,4,1.6,gold)],
 B:[circle(16,19,10,'#343c40'),path('M8 18Q9 12 16 12','none','#c9c1aa',1.8),rect(14,7,5,5,1,gold),path('M17 7Q19 2 24 6','none',cream,1.6),path('M24 2L25 5L29 5L26 7L27 10L24 8L21 10L22 7L19 5L23 5Z',gold,line,.55)],
 hidden:[path('M16 3L27 8L25 20Q22 26 16 29Q10 26 7 20L5 8Z','#71352f',cream,1.1),path('M16 6L24 10L22 20L16 26L10 20L8 10Z','none',gold,.8),path('M12 13Q12 9 16 9Q21 9 20 13Q20 15 16 17L16 20','none',cream,2),circle(16,23,1.15,cream,cream,.5)]
};
const icons={
 scout:[path('M3 16Q16 3 29 16Q16 29 3 16Z','none','currentColor',1.8),circle(16,16,4,'currentColor','currentColor')],
 spy:[path('M6 24L18 12M16 14L22 8M20 5L27 12L24 15L17 8Z','none','currentColor',2),path('M4 26L9 27L25 11','none','currentColor',1.4)],
 mobilize:[path('M4 10L25 10L19 4M25 10L19 16M4 23L25 23L19 17M25 23L19 29','none','currentColor',2)],
 deceive:[path('M3 8H8Q13 8 16 16T24 24H29M24 19L29 24L24 29M3 24H8Q11 24 13 20M19 12Q21 8 24 8H29M24 3L29 8L24 13','none','currentColor',2)],
 retreat:[path('M16 3L27 8L25 20Q22 26 16 29Q10 26 7 20L5 8Z','none','currentColor',1.7),path('M23 16H10L15 11M10 16L15 21','none','currentColor',2)],
 insight:[path('M17 2L20 11L29 14L21 18L18 30L13 20L3 17L12 12Z',gold,'currentColor',1.2),path('M17 7L15 15L22 14L16 24','none',cream,1.4)]
};
export function unitSpec(rank){return Object.hasOwn(special,rank)?special[rank]:Object.hasOwn(hats,rank)?[...common,...hats[rank]]:special.hidden}
function svg(spec){const root=document.createElementNS(NS,'svg');root.setAttribute('viewBox','0 0 32 32');root.setAttribute('aria-hidden','true');root.setAttribute('focusable','false');for(const [tag,attrs] of spec){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));root.append(n)}return root}
export function unitArt(visibleRank){return svg(unitSpec(visibleRank??'hidden'))}
export function abilityArt(kind){return svg(icons[kind]??icons.insight)}
