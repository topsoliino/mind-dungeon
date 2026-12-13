// Prefer the platform's native portrait lock. Never force fullscreen or reload a running session.
export function phoneLandscape({coarse,screenWidth,screenHeight,type,angle,viewportWide=false,editing=false}){
 if(!coarse||Math.min(screenWidth,screenHeight)>600)return false;
 if(typeof angle==='number'&&Number.isFinite(angle))return Math.abs(angle)%180===90;
 if(typeof type==='string'&&/^(portrait|landscape)/.test(type))return type.startsWith('landscape');
 if(screenWidth>screenHeight)return true;
 return false; // A wide viewport alone can be caused by an on-screen keyboard.
}
export function installPortraitGuard({win=window,doc=document}={}){
 const guard=doc.querySelector('#portrait-guard');if(!guard)return;
 const coarse=win.matchMedia('(pointer: coarse)'),screen=win.screen;
 function update(){const landscape=phoneLandscape({coarse:coarse.matches,screenWidth:screen.width,screenHeight:screen.height,type:screen.orientation?.type,angle:typeof win.orientation==='number'?win.orientation:undefined});guard.hidden=!landscape;doc.body.toggleAttribute('data-portrait-guard',landscape)}
 async function lock(){if(!coarse.matches||Math.min(screen.width,screen.height)>600)return;if(win.navigator.standalone!==true&&!win.matchMedia('(display-mode: standalone)').matches)return;try{await screen.orientation?.lock?.('portrait-primary')}catch{}update()}
 win.addEventListener('resize',update);win.addEventListener('orientationchange',update);screen.orientation?.addEventListener?.('change',update);coarse.addEventListener?.('change',update);doc.addEventListener('visibilitychange',()=>{if(!doc.hidden){update();lock()}});doc.addEventListener('pointerup',()=>lock(),{once:true,passive:true});update();lock();
}
