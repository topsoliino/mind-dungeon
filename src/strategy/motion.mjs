import {motionDuration} from './presentation.mjs?v=205';
import {unitArt} from './art.mjs?v=207';

function reduced() {
  return document.documentElement.dataset.motion === 'reduce' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let audio;
export function enableImpactAudio() {
  if (document.documentElement.dataset.sound !== 'on') return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio ??= new Context();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Audio is optional. */ }
}

function tapWood() {
  if (document.documentElement.dataset.sound !== 'on' || audio?.state !== 'running') return;
  const tone = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(740, now);
  tone.frequency.exponentialRampToValueAtTime(170, now + .045);
  gain.gain.setValueAtTime(.065, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + .055);
  tone.connect(gain).connect(audio.destination);
  tone.onended = () => { tone.disconnect(); gain.disconnect(); };
  tone.start(now);
  tone.stop(now + .06);
}

async function play(node, frames, duration) {
  const animation = node.animate(frames, {duration, easing:'ease-in-out', fill:'forwards'});
  try { await animation.finished; } catch { /* A removed board can cancel an effect. */ }
}

function showRank(piece, rank) {
  piece.replaceChildren(unitArt(rank));
  if (rank !== 'B' && rank !== 'F') {
    const badge = document.createElement('span');
    badge.className = 'rank-label';
    badge.textContent = rank;
    piece.append(badge);
  }
  piece.classList.add('exposed');
}

export async function animateIntel(board, pos, kind, publicValue) {
  const cell = board.children[pos], piece = cell?.querySelector('.battle-piece');
  if (!piece || !piece.animate || reduced()) return;
  const ring = document.createElement('span');
  ring.className = 'intel-ring';
  ring.setAttribute('aria-hidden', 'true');
  cell.append(ring);
  try {
    await Promise.all([
      play(ring, [{transform:'scale(1.2)',opacity:0},{opacity:1,offset:.3},{transform:'scale(.42)',opacity:0}], 400),
      (async () => {
        if (kind === 'spy') {
          await play(piece, [{transform:'rotateY(0)'},{transform:'rotateY(85deg)'}], 145);
          showRank(piece, publicValue);
          await play(piece, [{transform:'rotateY(-85deg)'},{transform:'none'}], 210);
        } else {
          const badge = document.createElement('span');
          badge.className = 'rank-label hint';
          badge.textContent = {Fest:'•',Niedrig:'L',Mittel:'M',Hoch:'H'}[publicValue];
          piece.append(badge);
          await play(badge, [{opacity:0},{opacity:1}], 340);
        }
      })()
    ]);
  } finally { ring.remove(); }
}

export async function animateMove(board, event) {
  const {from,to,combat,side} = event;
  const source = board.children[from]?.querySelector('.battle-piece');
  const target = board.children[to];
  if (!source || !target) return;
  if (reduced() || !source.animate) { if (combat) tapWood(); return; }
  if (event.retreat) {
    await animateMove(board, {...event.retreat,side:'blue'});
    const evader = board.children[event.retreat.from].querySelector('.battle-piece');
    if (evader) board.children[event.retreat.to].append(evader);
  }

  const a = source.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dx = b.left + b.width/2 - a.left - a.width/2;
  const dy = b.top + b.height/2 - a.top - a.height/2;
  const distance = Math.hypot(dx, dy) || 1, ux = dx/distance, uy = dy/distance;
  const stop = combat ? Math.min(distance, b.width * .74) : 0;
  const x = dx - ux*stop, y = dy - uy*stop;
  const shift = (x,y,scale=1) => 'translate('+x+'px,'+y+'px) scale('+scale+')';
  const layer = document.createElement('div'), ghost = source.cloneNode(true);
  layer.className = 'move-layer';
  layer.setAttribute('aria-hidden','true');
  board.append(layer);
  const bounds = layer.getBoundingClientRect();
  Object.assign(ghost.style,{left:(a.left-bounds.left)+'px',top:(a.top-bounds.top)+'px',width:a.width+'px',height:a.height+'px'});
  ghost.classList.add('moving-piece');
  layer.append(ghost);
  const defender = combat && target.querySelector('.battle-piece');
  source.style.visibility = 'hidden';
  try {
    if (defender) {
      board.classList.add('combat-wash');
      board.style.setProperty('--focus-x',(b.left+b.width/2-bounds.left)+'px');
      board.style.setProperty('--focus-y',(b.top+b.height/2-bounds.top)+'px');
      target.classList.add('combat-focus');
    }
    await play(ghost,[{transform:'none'},{transform:shift(-ux*2,-uy*2-2,1.08),offset:.18},
      {transform:shift(x,y-2,1.05),offset:.85},{transform:shift(x,y)}],motionDuration(from,to,false)*(combat ? 0.62 : 1));
    if (!defender) return;
    await play(defender,[{transform:'none'},{transform:'rotateY(84deg)'}],100);
    showRank(defender,combat.defender);
    showRank(ghost,combat.attacker);
    await play(defender,[{transform:'rotateY(-84deg)'},{transform:'none'}],130);
    const contact = shift(dx-ux*b.width*.36,dy-uy*b.width*.36);
    await play(ghost,[{transform:shift(x,y)},{transform:contact}],80);
    tapWood();
    const pigment = document.createElement('span');
    pigment.className = 'impact-pigment';
    pigment.setAttribute('aria-hidden','true');
    target.append(pigment);
    if (combat.attacker === '3' && combat.defender === 'B') {
      const spark = document.createElement('span');
      spark.className = 'fuse-spark';
      defender.append(spark);
      await play(spark,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.25)'}],60);
    } else await play(ghost,[{transform:contact},{transform:contact}],60);
    const wins = combat.outcome === 'attacker', holds = combat.outcome === 'defender';
    await Promise.all([
      play(ghost,[{transform:contact,opacity:1},{transform:wins?shift(dx,dy):shift(x-ux*4,y-uy*4),opacity:wins?1:0}],230),
      play(defender,[{transform:'none',opacity:1},{transform:shift(ux*4,uy*4),offset:.3},
        {transform:holds?'none':'scale(.88)',opacity:holds?1:0,filter:holds?'none':'blur(2px)'}],230)
    ]);
  } finally {
    source.style.visibility = '';
    target.querySelector('.impact-pigment')?.remove();
    target.classList.remove('combat-focus');
    board.classList.remove('combat-wash');
    layer.remove();
  }
}
