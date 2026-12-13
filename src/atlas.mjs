// Fixed vector scenery only. Pack strings are always rendered through textContent.
const arch = '<path fill="var(--stone)" d="M37 114V57a43 43 0 0 1 86 0v57h-19V57a24 24 0 0 0-48 0v57z"/><path fill="none" stroke="#fff9" stroke-width="5" d="M43 101V57a37 37 0 0 1 74 0v44"/>';
const portal = arch + `<path fill="var(--ink)" d="M30 109V56a50 50 0 0 1 100 0v53h-11V56a39 39 0 0 0-78 0v53z"/>
 <path fill="#fff9" d="M57 99V58a23 23 0 0 1 46 0v41z"/>
 <path d="M28 103h24m56 0h24M33 59h18m58 0h18" stroke="var(--rim)" stroke-width="11"/>
 <path fill="#ffd45c" stroke="white" stroke-width="3" d="M80 2 96 20 80 38 64 20zM80 53l5 13 12 5-12 5-5 13-5-13-12-5 12-5z"/>`;
const bridge = `<path d="M14 110q58-78 132 0" fill="none" stroke="var(--ink)" stroke-width="19"/><path d="M14 103q58-78 132 0" fill="none" stroke="#ffbe64" stroke-width="14" stroke-dasharray="9 3"/>
 <path d="M23 95V46M137 95V46M23 48q54-45 114 0" fill="none" stroke="var(--rim)" stroke-width="9"/>
 <path d="M50 74V35m30 30V25m30 50V35" stroke="var(--rim)" stroke-width="6"/><path d="M20 39h6m108 0h6" stroke="#ffb632" stroke-width="16"/>`;
const tower = '<rect x="34" y="52" width="92" height="55" rx="8" fill="var(--stone)"/><path fill="#fff9" d="M34 59h92v8H34z"/>';
const art = {
 behaviorists: `<path d="M26 94V42h38m72 60V56h-27" fill="none" stroke="#4676a7" stroke-width="9"/>
 <path d="M26 94V42h38m72 60V56h-27" fill="none" stroke="#bceaff" stroke-width="4"/>
 <rect x="45" y="15" width="70" height="96" rx="24" fill="#32679b"/><rect x="50" y="19" width="60" height="79" rx="20" fill="#98edff"/>
 <rect x="55" y="24" width="50" height="69" rx="16" fill="#25b6e4"/><path d="M55 58q11-10 25 0t25 0v21q0 14-14 14H69q-14 0-14-14z" fill="#1076c8"/>
 <path d="M83 31 63 63h15l-4 22 23-35H83l6-19" fill="#ffdc51" stroke="#fff7c0" stroke-width="3"/>
 <path d="M63 45V36l6-4" stroke="white" stroke-width="5" fill="none"/>
 <rect x="37" y="94" width="86" height="19" rx="7" fill="#224a78"/><path d="M49 103h30" stroke="#6aedfe" stroke-width="5"/><circle cx="109" cy="103" r="4" fill="#ffc549"/>
 <path d="M24 33V17m-7 8h14m100 7h12m-6-6v12" stroke="#fff" stroke-width="4"/>`,
 galen: `<path fill="#d78a56" d="M21 48 80 7l59 41v8H21z"/><path fill="#ffd188" d="M36 44 80 16l44 28z"/>
 <circle cx="80" cy="33" r="8" fill="#fff2c2"/>
 <path d="M40 54v52m26-52v52m28-52v52m26-52v52" stroke="#e2a966" stroke-width="16"/>
 <path d="M37 54v52m26-52v52m28-52v52m26-52v52" stroke="#fff4cc" stroke-width="10"/>
 <path d="M26 54h108M26 103h108M19 113h122" stroke="#fff0bd" stroke-width="10"/>`,
 lewin: `<path d="M30 90Q-6 28 80 19t50 66M40 83Q7 42 79 30t41 54" stroke="#fff" fill="none" stroke-width="3"/>
 <g transform="rotate(22 80 65)"><path d="M48 27v45a32 32 0 0 0 64 0V27" fill="none" stroke="#314878" stroke-width="25"/>
 <path d="M48 27v41a32 32 0 0 0 64 0V27" fill="none" stroke="#fa6662" stroke-width="21"/>
 <path stroke="#e9faff" stroke-width="22" d="M48 18v18m64-18v18"/><path stroke="#ffafa3" stroke-width="5" d="M43 42v25q0 15 13 26"/></g>`,
 herzberg: `${tower}<path fill="#f3a332" d="M30 55V29h32V14h36v15h32v26z"/><path fill="#fff3ba" d="M26 49h108v9H26z"/>
 <path d="M45 77h15m40 0h15M45 90h15m40 0h15" stroke="#bb6f43" stroke-width="7"/>
 <path fill="#bd7142" d="M69 107V83a11 11 0 0 1 22 0v24z"/><path d="m80 6 6 12 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#ffdb39" stroke="#fff5c3" stroke-width="4"/>`,
 hippocampus: `<path d="M83 101Q21 94 18 58q-3-18 17-17 1-19 20-16Q63 7 81 20q18-13 27 6 19-1 18 16 24 1 14 24-10 25-57 35" fill="#ff948b" stroke="#fff0d4" stroke-width="5"/>
 <path d="m80 96-45-52m45 52L56 29m24 67V24m0 72 26-65M80 96l46-50" stroke="#f86881" stroke-width="6"/>
 <ellipse cx="80" cy="99" rx="53" ry="17" fill="#ae5794"/><circle cx="80" cy="78" r="28" fill="#e1dcff"/><circle cx="77" cy="74" r="24" fill="#fff5fa"/><circle cx="67" cy="66" r="9" fill="#fff"/>`,
 roediger: `${arch}<path d="M24 102h112M37 111h86" stroke="#fff2d6" stroke-width="10"/>
 <path d="M48 89Q18 19 89 20t27 77" stroke="#659c8e" fill="none" stroke-width="9"/>
 <path d="M35 41h1m17-16h1m28-6h1m24 8h1m11 18h1m0 23h1" stroke="#f494b6" stroke-width="19"/><path d="M35 41h1m17-16h1m28-6h1m24 8h1m11 18h1m0 23h1" stroke="#ffe0a6" stroke-width="8"/>`,
 piaget: `<rect x="25" y="69" width="42" height="42" rx="6" fill="#40a7ce"/><rect x="70" y="66" width="64" height="45" rx="6" fill="#ffb138"/><circle cx="105" cy="42" r="24" fill="#fe6a69"/><circle cx="98" cy="33" r="7" fill="#ffbcaa"/><path fill="#60c6ac" d="M18 65 47 21l30 44z"/><path fill="#ffe5ae" d="M75 71h54v10H75z"/><path fill="#fff" d="m46 77 13 13-13 13-13-13z"/>`
};
const island = `<ellipse cx="80" cy="142" rx="58" ry="9" fill="#12364a" opacity=".12"/>
 <path fill="var(--rim)" d="M8 106q0-24 72-24t72 24v11q0 21-72 21T8 117z"/>
 <ellipse cx="80" cy="106" rx="72" ry="23" fill="var(--stone)" stroke="#fffc" stroke-width="4"/>
 <ellipse cx="80" cy="107" rx="51" ry="12" fill="var(--rim)" opacity=".32"/>`;
const leaves = `<path fill="var(--rim)" d="M37 117q-40 1-34-18 3-9 17 2-7-30 4-28 11 0 13 31 15-22 20-7 2 13-20 20m90-8q-8-27 4-29 8 0 6 19 17-23 21-9 5 14-31 19"/>
 <path fill="#fff6" d="M37 117q-18-26-8-27 8-2 8 27m90-8q23-19 25-11t-25 11"/><circle cx="24" cy="112" r="5" fill="#ffce50"/><circle cx="137" cy="109" r="4" fill="#ff916a"/>`;
export function vista(el,theme,kind,prop){
 const box=el('div',null,'vista world-prop');
 box.setAttribute('aria-hidden','true');
 const motif=kind==='tower'?art[theme.id]:kind==='arch'?portal:kind==='bridge'?bridge:'';
 box.innerHTML='<svg viewBox="0 0 160 154" stroke-linecap="round" stroke-linejoin="round">'+island+motif+leaves+'</svg>';
 if(!motif)box.append(prop);
 return box;
}

// Seamless 360px parallax tiles. Keep the centre clear for the trail.
const patterns={
 behaviorists:'<path d="M0 26h46l18 18v41M0 40h39l12 12v54l-14 14H0m0 125h23l22-22v-40m345 8h-38l-27 27v45m65-55h-25l-26 26v43l15 15h36M390 34h-23l-18 18v34"/><circle cx="64" cy="91" r="6"/><circle cx="45" cy="177" r="6"/><circle cx="325" cy="269" r="6"/><circle cx="349" cy="92" r="6"/>',
 galen:'<path d="M0 22h54v32H15V37h22m-37 33h73V5H0m390 203h-54v32h39v-17h-22m37 33h-73v-65h73"/>',
 lewin:'<path d="M0 10q145 60 14 150T0 348M0 38q108 38 0 111m390-128q-76 25-16 120t16 188m0-259q-40 19 0 66"/>',
 herzberg:'<path d="M0 80h34V50h38V20h45m273 250h-36v-28h-36v-28h-36M0 105h60V75h36V45h42"/>',
 hippocampus:'<path d="M0 135q27 21 54 0t54 0m-108 18q27 21 54 0t54 0m174 147q27 21 54 0t54 0m-108 18q27 21 54 0t54 0"/><circle cx="39" cy="69" r="13"/><circle cx="56" cy="41" r="6"/><circle cx="350" cy="227" r="12"/><circle cx="365" cy="256" r="5"/>',
 roediger:'<path d="M0 241q96-50 13-171M42 133Q-1 135 0 98q33-2 42 35zm0 38q3-42 38-42 0 33-38 42zm348 93q-90-42-25-158m-21 77q-44 1-41-34 40-2 41 34zm9-19q3-33 37-33 0 26-37 33z"/>',
 piaget:'<path d="M0 65l28-43 28 43zm329 154 27-27 27 27-27 27zM20 251h38v38H20z"/><circle cx="343" cy="87" r="23"/>'
};
export function pattern(theme){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="390" height="360" viewBox="0 0 390 360" preserveAspectRatio="none" fill="none" stroke="'+theme.colors[3]+'" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'+patterns[theme.id]+'</svg>';
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
