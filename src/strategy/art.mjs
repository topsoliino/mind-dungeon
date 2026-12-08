// Original, simplified ink-and-wash vector miniatures, 32×32. Only public visual state is accepted.
const NS='http://www.w3.org/2000/svg';
const line='#342a26',cream='#f2dbac',gold='#c9a064',skin='#c69c76',shade='#805744';
const path=(d,fill='none',stroke=line,w=.9)=>['path',{d,fill,stroke,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'}];
const circle=(cx,cy,r,fill,stroke=line,w=.7)=>['circle',{cx,cy,r,fill,stroke,'stroke-width':w}];
const rect=(x,y,width,height,rx,fill,stroke=line)=>['rect',{x,y,width,height,rx,fill,stroke,'stroke-width':.8}];
const navy='#253848', steel='#80929a', leather='#70513d', glint='#f2d89b';
const coat='var(--uniform,#3f6277)';
const face=[
 path('M10 10Q12 6 18 7L22 11L21 14L24 16L21 17L21 20L17 22L12 19L10 15Z',skin),
 path('M11 11L15 10L14 14L16 17L15 20L11 17Z',shade,'none'),
 path('M16 12L21 12L20 13L16 13Z',line,'none'),
 path('M18 18L21 17M13 21L16 22','none',cream,.8)
];
const cloak=[
 path('M2 32L4 25Q6 21 12 19L16 22L21 19Q28 21 30 27L32 32Z',coat),
 path('M2 32L6 24L12 21L9 31ZM18 24L21 20L23 22Z',navy,'none'),
 path('M8 23L12 20L17 24L15 27ZM18 24L21 20L24 22Z',gold,line,.6)
];
const portraits={
 '1':[path('M2 30L7 20Q5 13 10 6L18 2Q25 6 26 15L23 20L29 31Z','#474449'),path('M9 16L17 6L23 12L23 18L18 22L12 21Z',line),path('M12 14L20 12L23 14L17 16Z',skin),path('M14 15L17 14M20 13L21 13','none',line,.9),path('M4 28L11 20L19 24L25 20L21 26L14 28Z',coat),path('M8 14L12 7L17 4','none','#ac9b87',1.1)],
 '2':[...cloak,...face,path('M5 11L12 5L19 6L22 9L28 10L24 12L8 13Z','#718362'),path('M10 9Q5 5 5 2Q12 3 14 7Z',cream),path('M6 22L16 15L19 18L8 26Z',gold),path('M5 22L8 20L11 24L8 26Z',navy),path('M16 14L19 13L21 17L18 19Z',steel)],
 '3':[...cloak,...face,path('M8 12Q8 5 15 4Q22 3 24 11L27 12L26 14L6 14Z',gold),path('M12 10Q13 6 15 6M18 5L19 10','none',cream,1.3),path('M3 29L10 12','none',leather,2.8),path('M1 14Q6 7 12 9L15 13L9 11Z',steel),path('M4 28L8 20','none',gold,.8)],
 '4':[...cloak,...face,path('M7 12L9 6L15 4L24 7L23 10L27 12L18 13Z','#655844'),path('M9 9L21 8','none',gold,1),path('M4 24L8 26L13 22M4 27L8 29L13 25','none',glint,1.7)],
 '5':[...cloak,...face,path('M9 12L9 3L22 4L23 11L27 12L20 14Z',navy),path('M10 5L21 6M10 10L22 11','none',gold,1.3),path('M4 27L19 20L20 22L6 31Z',cream)],
 '6':[...cloak,...face,path('M8 12Q8 4 17 4Q23 5 24 11L27 12L21 14Z',steel),path('M13 5L16 1L19 4L17 10Z',gold),path('M8 13L10 17L12 16L11 12Z',steel),path('M4 23Q12 19 14 25Q13 30 7 27','none',glint,1.3)],
 '7':[...cloak,...face,path('M6 12L8 6L16 8L24 4L26 11L20 14Z',navy),path('M8 8L15 10L24 6','none',gold,1.4),path('M21 7Q21 3 27 1Q27 5 23 8Z','#ae6860'),path('M3 28L12 21L13 24L6 31Z','#b37664')],
 '8':[...cloak,...face,path('M5 11Q10 3 18 7L25 5L28 10L22 14L9 13Z',navy),path('M7 10L13 8L19 10L25 7','none',gold,1.5),path('M12 8Q6 7 5 2Q11 2 15 7Z',cream),path('M4 24L10 21L13 23L8 26Z',gold),path('M4 25L5 28M7 25L8 27M10 24L11 26','none',glint,.9)],
 '9':[...cloak,...face,path('M2 12Q6 9 10 4Q15 7 21 5L28 4L26 11L18 14L8 14Z',navy),path('M4 12L10 6Q15 10 26 6','none',gold,1.6),circle(20,9,1.7,cream),path('M4 26L12 20L15 22L6 30Z','#af6960'),path('M7 27L14 22','none',glint,.9)],
 '10':[...cloak,...face,path('M2 12Q9 5 16 6Q22 7 28 4L27 12L18 15L7 14Z',navy),path('M3 12Q11 7 16 9Q22 10 27 6','none',glint,1.6),path('M14 8Q8 7 6 2Q11 4 12 2Q19 0 21 2L19 3L24 2Q21 7 15 8Z',cream),path('M3 26L12 20L16 24L13 29Z','#a25948'),path('M4 23L10 20L14 22L8 25Z',gold),circle(14,24,1.4,glint)]
};
const special={
 F:[path('M4 29L8 25L14 28L16 31H3Z',leather),path('M8 5L8 28','none',cream,2),path('M9 5Q15 2 20 6T28 5L27 19Q20 21 16 17T9 19Z',cream),path('M18 8L20 12L24 12L21 15L22 18L18 16L14 18L15 15L12 12L16 12Z',gold,line,.5),path('M11 7L14 6L13 17L10 18ZM23 8L26 7L25 17L22 18Z',shade,'none'),path('M6 5L8 1L10 5L8 7Z',gold)],
 B:[circle(16,19,10,'#343c40'),path('M8 21Q18 27 24 14Q29 23 20 28Q10 31 8 21Z','#222a30','none'),path('M8 18Q9 12 16 12','none','#c9c1aa',1.8),rect(14,7,5,5,1,gold),path('M17 7Q19 2 24 6','none',cream,1.6),path('M24 2L25 5L29 5L26 7L27 10L24 8L21 10L22 7L19 5L23 5Z',gold,line,.55)],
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
export function unitSpec(rank){return Object.hasOwn(special,rank)?special[rank]:Object.hasOwn(portraits,rank)?portraits[rank]:special.hidden}
function svg(spec){const root=document.createElementNS(NS,'svg');root.setAttribute('viewBox','0 0 32 32');root.setAttribute('aria-hidden','true');root.setAttribute('focusable','false');for(const [tag,attrs] of spec){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));root.append(n)}return root}
export function unitArt(visibleRank){return svg(unitSpec(visibleRank??'hidden'))}
export function abilityArt(kind){return svg(icons[kind]??icons.insight)}
