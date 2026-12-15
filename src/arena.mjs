import {advanceRun} from './learning/adventure.mjs'
import {moves,isRecall} from './learning/encounters.mjs'
import {WORLD_DETAILS} from './learning/world-atmosphere.mjs'
import {worldTheme} from './learning/worlds.mjs'
export const scenes={
 behaviorists:{
  brief:'Strom für Tempo oder Schutz. Leerer Akku? Speichern lädt ihn auf.',spark:'ϟ',
  prop:'lever',wing:'meter',sign:'ϟ',ink:'#142c59',light:'#55dffc',motion:'rotate(-28deg)',
  line:'Was passiert, wenn du den Hebel umlegst?',rule:'Eine Ladung bringt Tempo oder Schutz. Ist der Akku leer, wähle Notstrom für Schutz oder Speichern zum Aufladen.',
  finale:'Hochspannung! Schutz kostet jetzt zwei Ladungen.',win:'Die Spulen verstummen.',state:r=>'Strom '+r.reserve+' / 2',
  path:'M0 164V68H60V28H86V68H120V158H280V68H314V28H340V68H400V200H0',
  detail:'M0 96H74V34L52 22 80 6 M400 96H326V34L348 22 320 6 M24 122H95V85H136 M376 122H305V85H264 M54 40H93M54 50H93M307 40H346M307 50H346'},
 galen:{
  brief:'Vier volle Gefäße bringen Tempo. Ausgleich heilt und schützt ab zwei.',spark:'◆',
  prop:'amphora',wing:'herbs',sign:'◈',ink:'#562946',light:'#ffc468',motion:'rotate(38deg)',
  line:'Vier Gefäße. Wann gießt du um?',rule:'Fülle vier Gefäße für die doppelte Ernte. Ausgleich heilt ab einem Gefäß und schützt ab zwei.',
  finale:'Doppelter Zufluss! Füllen lädt zwei Gefäße.',win:'Vier Quellen sprudeln im Garten.',state:r=>'Gefäße '+r.reserve+' / 4',
  path:'M0 200V30L110 0H142V20H120V30H112V165H270V30H258V20H245V0H285L400 30V200H365V57H308V165H90V57H35V200Z',
  detail:'M0 47L130 9M270 9L400 47M20 53V164M27 53V164M99 35V156M105 35V156M295 35V156M301 35V156M373 53V164M380 53V164'},
 lewin:{
  brief:'Mit dem Feld gehst du schneller, dagegen schützt es dich.',spark:'➜',
  prop:'magnet',wing:'arrows',sign:'↗',ink:'#123e40',light:'#bded79',motion:'translateX(-42%)',
  line:'Spürst du, wohin das Feld zieht?',rule:'Mit der Kraft gehst du zwei Schritte. Gegen die Kraft bist du bei Fehlern geschützt.',
  finale:'Polsprung! Das Feld dreht sich nach jeder Antwort.',win:'Die Feldlinien geben den Pass frei.',state:r=>'Feld '+(r.phase===2&&r.index%2?'← links':'rechts →'),
  path:'M0 200V36L90 106 124 86 209 165 296 80 320 96 400 21V200',
  detail:'M0 88Q120 -40 200 95T400 88M0 104Q120 -24 200 111T400 104M0 120Q120 -8 200 127T400 120M0 136Q120 8 200 143T400 136'},
 herzberg:{
  brief:'Licht macht den Antrieb schneller. Wartung lädt die Lampe.',spark:'✦',
  prop:'lamp',wing:'steps',sign:'✦',ink:'#503222',light:'#ffcf52',motion:'translateY(-28%) rotate(16deg)',
  line:'Wie lange hält dein Licht?',rule:'Der Antrieb nutzt Licht für doppelte Schritte. Wartung lädt nach. Bei leerer Lampe schützt der Antrieb.',
  finale:'Gipfel! Der Antrieb braucht zwei Lichter.',win:'Alle Terrassen leuchten.',state:r=>'Licht '+r.reserve+' / 3',
  path:'M0 200V18H40V48H88V78H128V108H165V150H240V108H280V78H320V48H360V18H400V200',
  detail:'M0 28H32V58H80V88H120V118H160M240 118H288V88H328V58H368V28H400'},
 hippocampus:{
  brief:'Freier Abruf bringt Tempo. Eine Perle schützt dich.',spark:'○',
  prop:'shell',wing:'coral',sign:'◎',ink:'#0b3050',light:'#41f2d8',motion:'translateY(-40%) scale(1.1)',
  line:'Welche Erinnerung taucht wieder auf?',rule:'Freier Abruf bringt zwei Schritte. Die Muschel verbraucht eine Perle für Schutz.',
  finale:'Freier Abruf bei Fehlerkarten oder leerer Muschel bringt eine Perle.',win:'Das Archiv taucht aus der Tiefe auf.',state:r=>'Perlen '+r.reserve+' / 2',
  path:'M0 200V67Q36 55 60 113T200 155Q340 155 350 84T400 50V200',
  detail:'M23 170Q0 130 23 90T23 4M54 168Q76 123 54 88T54 48M346 170Q320 123 346 88T346 48M377 170Q400 130 377 90T377 4'},
 roediger:{
  brief:'Eine Karte schützt. Die andere bringt Tempo und übernimmt den Schutz.',spark:'❧',
  prop:'cards',wing:'chair',sign:'❧',ink:'#39244f',light:'#edafff',motion:'rotateY(155deg)',
  line:'Welche Karte hältst du bereit?',rule:'Die angezeigte Karte schützt. Die andere bringt zwei Schritte und wird bei Erfolg zum Schutz.',
  finale:'Spiegelwechsel! Nach Treffern schützt die andere Karte.',win:'Der Garten öffnet sich.',state:r=>'Schutz · '+(r.reserve?'Nähe':'Ruhe'),
  path:'M0 200V0H130Q15 70 150 180H250Q385 70 270 0H400V200',
  detail:'M18 180Q90 50 0 15M48 120Q99 65 80 23M382 180Q310 50 400 15M352 120Q301 65 320 23'},
 piaget:{
  brief:'Gleiche Formen verdoppeln den Anbau. Umbauen schützt dich.',spark:'▲',
  prop:'blocks',wing:'ramp',sign:'◇',ink:'#59273e',light:'#ffa575',motion:'rotate(90deg) translateX(-10%)',
  line:'Und wenn der nächste Stein nicht passt?',rule:'Gleiche Formen verdoppeln den Anbau. Umbauen wechselt deinen Stein und schützt dich.',
  finale:'Nach jedem Treffer wechselt die Zielform.',win:'Die Brücke zur letzten Insel steht.',state:r=>'Stein '+(r.reserve?'▲':'■')+' · Ziel '+(r.phase===2&&r.correct%2?'▲':'■'),
  path:'M0 200V52L45 5 90 52V95H134V152H260V110H310V70H333V25H390V70H400V200',
  detail:'M0 52H90M45 52V95H90M0 95H45V144H0M310 70H400M350 70V110H310M350 110H400'}
}
// Fixed foreground poses aligned to the 160-unit viewBox of the local portraits.
const poses={
 behaviorists:'<path stroke="#526a86" d="M66 110l-9 10m38-10 9 10"/><path stroke="#edc3a3" d="M58 120h3m41 0h-3"/><rect x="61" y="107" width="38" height="23" rx="5" fill="#143756"/><path stroke="#72e5ff" stroke-width="3" d="M66 119h6l4-7 6 13 4-6h8"/>',
 galen:'<path stroke="#ba7851" d="M54 108L29 90M105 108l26-18"/><path stroke="#efc49e" d="M27 86v-3m106 3v-3"/><path stroke="#fddc78" stroke-width="4" d="M47 62Q40 50 42 39M113 62Q120 50 118 39M44 51l-9-7m81 7 9-7"/>',
 lewin:'<path stroke="#6f8c72" d="M56 117L22 106M102 115L131 72"/><path stroke="#e8c1a3" d="M18 105l-5-2m121-36 3-6"/><path stroke="#d4ffa0" stroke-width="5" d="M117 37l21-12-5 15m5-15-16-3M35 128l-16 7 6-13m-6 13 14 4"/>',
 herzberg:'<path stroke="#6f7b85" d="M54 118Q29 107 34 71M105 118Q131 111 126 71"/><path stroke="#e8c1a3" d="M34 66v-5m92 5v-5"/><path stroke="#ffd368" stroke-width="4" d="M20 53l-7-8m19-2-2-12m14 15 6-11"/><circle cx="34" cy="51" r="8" fill="#ffdb6b" stroke="none"/>',
 hippocampus:'<path stroke="#edffff" stroke-width="3" d="M19 54a5 5 0 1 1 0-10 5 5 0 1 1 0 10M32 36a9 9 0 1 1 0-18 9 9 0 1 1 0 18"/>',
 roediger:'<path stroke="#846f91" d="M55 120L31 92M107 123L92 131"/><path stroke="#e8c1a3" d="M28 89l-2-4m62 46-5 1"/><g stroke-width="3" stroke="#674474" fill="#faf2ff"><rect x="14" y="46" width="25" height="36" rx="4" transform="rotate(-24 27 82)"/><rect x="19" y="46" width="25" height="36" rx="4"/><path d="M31 55l7 9-7 9-7-9z" fill="#ac72b0"/></g>',
 piaget:'<path stroke="#79786d" d="M56 117L29 107M104 117L133 101"/><path stroke="#e8c1a3" d="M28 102h-4m111-5h4"/><path fill="#f3a43f" stroke="#965632" stroke-width="3" d="M116 88h38l-19-32z"/><path fill="#ffdc95" stroke="#ab6b63" stroke-width="3" d="M12 63h27v29H12z"/>'
}
export function arena({el,root,run:r,mode}){
 const a=scenes[r.theme],final=r.phase===2
 const box=el('div',null,'arena '+mode+(final?' climax':''))
 box.setAttribute('aria-hidden','true')
 box.dataset.scene=r.theme
 for(const k of ['ink','light','motion'])box.style.setProperty('--'+k,a[k])
 const bg=el('div',null,'horizon')
 // Only static, local artwork goes into this SVG.
 bg.innerHTML=`<svg viewBox="0 0 400 200" preserveAspectRatio="none" width="100%" height="100%">
 <circle cx="200" cy="106" r="95" fill="var(--light)" opacity=".24"/>
 <circle cx="200" cy="106" r="83" fill="none" stroke="white" opacity=".6"/>
 <path fill="var(--ink)" d="${a.path}"/>
 <path fill="none" stroke="var(--light)" stroke-width="3" opacity=".65" d="${a.detail}"/>
 <path fill="var(--ink)" d="M0 155Q200 187 400 155V200H0Z"/>
 <ellipse cx="200" cy="170" rx="117" ry="15" fill="var(--light)" opacity=".48"/>
 <path fill="white" d="M126 37l4 10 8 3-8 3-4 10-4-10-8-3 8-3zm144 37 3 8 7 3-7 3-3 8-3-8-7-3 7-3z"/>
 </svg>`
 const img=(path,cls)=>{const i=el('img',null,cls);i.alt='';i.src=new URL('assets/'+path+'.svg',root);return i}
 const prop=(name,cls)=>img('worlds/'+r.theme+'/'+name,cls)
 const cast=el('div',null,'cast')
 cast.innerHTML=`<svg viewBox="0 0 160 160" width="100%" height="100%"><g fill="none" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">${poses[r.theme]}</g></svg>`
 cast.prepend(img('bosses/'+r.theme,'portrait'))
 box.append(bg,prop(a.wing,'wing'),cast,prop(mode==='won'?WORLD_DETAILS[r.theme].prop:a.prop,'relic'))
 const fx=el('div',null,'arena-fx')
 for(let i=0;i<6;i++){
  const spark=el('span',a.spark)
  spark.style.setProperty('--angle',i*60+'deg')
  fx.append(spark)
 }
 box.insertBefore(fx,cast)
 const count={galen:4,behaviorists:2,herzberg:3,hippocampus:2}[r.theme]
 if(count){
  const lamps=el('div',null,'lamps')
  for(let i=0;i<count;i++)lamps.append(el('i',null,i<r.reserve?'lit':''))
  box.append(lamps)
 }else box.dataset.polarity=String(r.theme==='lewin'?Number(final&&r.index%2):r.reserve)
 return box
}
export function curtain(ctx,go,pause,replay){
 const {run:r,el,button}=ctx,a=scenes[r.theme],t=worldTheme(r.theme),won=r.status==='won',start=r.status==='running'
 const card=el('section',null,'curtain')
 const title=el('h1',start?r.title:won?a.win:'Noch ein Anlauf?')
 title.tabIndex=-1
 card.append(el('strong','WELT '+(r.worldIndex+1)+' · '+t.world,'act'),title,
  arena({...ctx,mode:start?'opening':r.status}),el('h2',start?'„'+a.line+'“':won?(replay?'Bereits gesammelt · ':'Erhalten · ')+WORLD_DETAILS[r.theme].artifact:r.title))
 if(start)card.append(el('p',a.brief),el('p',r.target+' Schritte · 3 Herzen · Ende bei 6 Fehlern','muted'))
 else card.append(el('p',r.correct+' von '+r.index+' richtig · '+r.missedKeys.length+(r.missedKeys.length===1?' Fehlerkarte':' Fehlerkarten')),
  el('p',won?(replay?'Wiederholung abgeschlossen.':r.worldIndex===6?'Alle sieben Welten geschafft!':'Welt '+(r.worldIndex+2)+' freigeschaltet!'):
   (r.playerHp?'Sechs Fehler. ':'Keine Herzen mehr. ')+'Prüfe deine Fehlerkarten und starte erneut. Dein Fortschritt bleibt.'))
 card.append(button(start?'Direkt zur Frage':won?'Zum Lernpfad':'Zur Etappe',go,'primary'))
 if(start){
  card.classList.add('entrance')
  const head=el('div',null,'entrance-head')
  head.append(card.firstChild,button('Weiter ›',go,'skip-arena'))
  card.prepend(head)
  card.append(button('Bosskampf verlassen',pause,'block'))
 }else if(r.missedKeys.length){
  const review=el('details',null,'arena-review')
  review.append(el('summary','Fehlerkarten durchgehen'))
  for(const key of r.missedKeys){
   const q=ctx.cards.find(c=>c.key===key)?.q
   if(q)review.append(el('h3',q.prompt),el('p',ctx.solution(q)),el('p',q.explanation,'muted'))
  }
  card.append(review)
 }
 return card
}
export function challenge(ctx,s){
 const {el,run:r,button}=ctx,a=scenes[r.theme],ok=s.feedback,feedback=typeof ok==='boolean'
 const wrap=el('section',null,'challenge'),status=el('div',null,'intent')
 status.setAttribute('role','status')
 const options=moves(r)
 const preview=feedback?advanceRun(r,ok,s.move):r
 const state=a.sign+' '+a.state(r)
 const redraw=()=>{
  const m=options[s.move]
  if(feedback){
   const result=ok?(m.gain?'+'+m.gain+(m.gain===1?' Schritt':' Schritte'):'Nachgeholt')+(m.heal?' · +1 Herz':''):m.guard?'Geschützt':'−1 Herz'
   status.textContent='Vorschau · '+result+' · '+a.state(preview)+(preview.status==='lost'?' · Versuch endet':'')
  }else{
   const next=advanceRun(r,true,s.move)
   const change=next.reserve===r.reserve?'':' → '+next.reserve
   const aim=r.points===r.target?'Nachholen':r.phase===2?'Finale':'Auftakt'
   status.textContent=(aim==='Auftakt'?'':aim+' · ')+state+(change&&['galen','herzberg','hippocampus','behaviorists'].includes(r.theme)?change:'')+' · ♥ '+r.playerHp+' · ✕ '+r.wrong+'/6'
   status.setAttribute('aria-label',aim+', '+state+', '+r.playerHp+' Herzen, '+r.wrong+' von sechs Fehlern')
  }
 }
 redraw()
 const board=arena({...ctx,run:preview,mode:feedback?(ok?'success':options[s.move].guard?'blocked':'miss'):s.phaseIntro?'reveal':'turn'})
 wrap.append(board,status)
 if(!feedback&&ok===null){
  const help=button('?',()=>{
   const dialog=el('dialog',null,'arena-help')
   dialog.setAttribute('aria-label',r.title)
   dialog.append(el('h2',r.title),el('p',a.rule),el('p','Sammle '+r.target+' Schritte und hole Fehlerkarten nach. Schutz verhindert Herzverlust. Auch geschützte Fehler zählen zum Limit von sechs.'))
   if(r.phase===2)dialog.append(el('strong',a.finale))
   options.forEach((m,i)=>{
    const hit=advanceRun(r,true,i),miss=advanceRun(r,false,i)
    dialog.append(el('h3',m.name),el('p','Richtig · +'+m.gain+' · '+a.state(hit)+' · '+hit.playerHp+' ♥'),el('p','Fehler · '+(miss.status==='lost'?'Versuch endet':a.state(miss)+' · '+miss.playerHp+' ♥')))
   })
   dialog.append(button('Zurück zur Frage',()=>dialog.close(),'primary'))
   document.body.append(dialog)
   dialog.addEventListener('close',()=>dialog.remove(),{once:true})
   dialog.showModal()
  },'arena-info')
  help.setAttribute('aria-label','Spielzüge erklären')
  wrap.append(help)
  if(r.wrong===5)wrap.append(el('strong','Letzte Chance – auch mit Schutz.','break-line'))
  if(s.phaseIntro)wrap.append(el('strong',a.finale,'break-line'))
  if(isRecall(r))wrap.append(el('strong','↻ Fehlerkarte','break-line'))
  const row=el('div',null,'tactics')
  const buttons=options.map((m,i)=>{
   const b=button(m.name,()=>{
    if(i===s.move)return
    board.dataset.action=options[i].guard?'protect':'advance'
    s.move=i
    buttons.forEach((v,j)=>v.setAttribute('aria-pressed',String(i===j)))
    redraw()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const prop=board.querySelector('.relic')
     prop.getAnimations().forEach(animation=>animation.cancel())
     prop.animate([{transform:'none'},{transform:a.motion},{transform:'none'}],{duration:270,easing:'ease-out'})
    }
   })
   b.setAttribute('aria-pressed',String(i===s.move))
   b.append(el('small','✓ '+(m.gain?'+'+m.gain:'Abruf')+(m.heal?' +♥':'')+' · ✕ '+(m.guard?'Schutz':'−1 ♥')))
   const hit=advanceRun(r,true,i),miss=advanceRun(r,false,i)
   b.setAttribute('aria-description','Bei Erfolg: '+a.state(hit)+'. Bei Fehler: '+(miss.status==='lost'?'Versuch endet':a.state(miss)))
   b.setAttribute('aria-label',m.name+', richtig '+m.gain+' Schritte'+(m.heal?' und ein Herz':'')+', falsch '+(m.guard?'geschützt':'ein Herz weniger'))
   return b
  })
  row.append(...buttons)
  wrap.append(row)
 }
 return wrap
}
