import {icon} from './icons.mjs';
import {STATUS_LABELS,statusKind} from './learning/community-model.mjs';
export function statusMark(el,stage){const kind=statusKind(stage),n=el('span',null,'community-status '+kind);n.append(icon(kind==='verified'?'shieldCheck':kind==='reviewing'?'hourglass':kind==='registered'?'check':'lock'),el('span',STATUS_LABELS[stage]??'Privat'));return n}
