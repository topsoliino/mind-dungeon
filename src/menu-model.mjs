import {normalizeCampaign} from './campaign.mjs';
import {freshGuild,normalizeGuild} from './guild-model.mjs';
export const DEFAULT_PACK='kvt3-konfrontationsverfahren';
export function freshSave(name,ids){name=String(name).trim();if(!name||name.length>60)throw Error('Bitte einen Namen mit 1–60 Zeichen eingeben.');if(!ids.length)throw Error('Mindestens ein Fragenpaket auswählen.');return {name,active_pack_ids:[...new Set(ids)],guild:normalizeGuild({...freshGuild(Math.floor(Math.random()*4294967296)),connectionMode:'adjacent'}),progress:{answered:0,correct:0,artifacts:0,campaign:normalizeCampaign()},created_at:new Date().toISOString()}}
export function availableSelection(ids,library){const valid=[...new Set(ids??[])].filter(id=>library.has(id));return valid.length?valid:library.has(DEFAULT_PACK)?[DEFAULT_PACK]:[]}
