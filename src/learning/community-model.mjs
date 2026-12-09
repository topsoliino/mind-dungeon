import {validatePack} from './validate-pack.mjs';
export const ROLE_LABELS={student:'Student/in',moderator:'Moderator/in',teacher:'Dozent/in',admin:'Administrator/in'};
export const STATUS_LABELS={private:'Privat',queued:'Registrierung beantragt',moderating:'Studentische Prüfung',registered:'Registriert',invited:'Dozierende eingeladen',reviewing:'Zur Verifizierung angemeldet',verified:'Verifiziert'};
export function statusKind(stage){return stage==='verified'?'verified':stage==='reviewing'?'reviewing':['registered','invited'].includes(stage)?'registered':'private'}
export function reviewCounts(pack,checks={}){const values=pack.questions.map(q=>checks[q.id]?.decision);return {total:values.length,done:values.filter(x=>['check','edit','delete'].includes(x)).length,kept:values.filter(x=>x!=='delete').length}}
export function editedCard(pack,original,draft){return validatePack({...pack,questions:[{...draft,id:original.id,categoryId:original.categoryId,subcategoryId:original.subcategoryId}]}).questions[0]}
export function parseIndexList(value){const s=String(value).trim();if(!/^\d+(?:\s*,\s*\d+)*$/.test(s))throw Error('Antwortnummern mit Komma trennen.');return s.split(',').map(x=>Number(x.trim())-1)}

export function reviewOverviewProgress(r){const p=r?.review_progress;if(!p||!['queued','moderating','invited','reviewing'].includes(r.stage)||!['student','teacher'].includes(p.phase)||!Number.isInteger(p.total)||p.total<=0||!Number.isInteger(p.done)||p.done<0||p.done>p.total)return null;return {...p,percent:Math.round(100*p.done/p.total),label:p.phase==='teacher'?'Dozierenden-Review':'Studentisches Review',complete:p.done===p.total}}

export function privateQuotaLabel(role,count){return role==='admin'?count+' private Pakete · kein Kontingent':count+' / 5 private Paketplätze belegt'}
