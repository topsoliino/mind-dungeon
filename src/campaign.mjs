// Permanent campaign state lives in progress; the guild JSON contains the current run.
export const LEVELS=Object.freeze({
 1:{goal:'A',deck:{}},
 2:{goal:'B',deck:{waage:{amount:0},waageZ:{amount:3,rarity:4},gehoelz:{amount:0},steinvorkommen:{amount:0},humuslager:{amount:0},acker:{amount:0},dreschwerk:{amount:0},saatgutsortierer:{amount:0},kornmuehle:{amount:0},backofen:{amount:0},komposter:{amount:0}}}
});
export function levelDeck(level){return LEVELS[level]?.deck??LEVELS[2].deck}
export function normalizeCampaign(raw={}){
 const c=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const integer=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 const completed=[...new Set(Array.isArray(c.completedArtifacts)?c.completedArtifacts.filter(a=>typeof a==='string'):[])];
 const level=completed.includes('A')||c.level===2?2:1;
 return {...c,level,completedArtifacts:completed,upgrades:Array.isArray(c.upgrades)?c.upgrades:[],employees:Array.isArray(c.employees)?c.employees:[],items:Array.isArray(c.items)?c.items:[],deckChanges:c.deckChanges&&typeof c.deckChanges==='object'&&!Array.isArray(c.deckChanges)?c.deckChanges:{},runsStarted:Math.max(1,integer(c.runsStarted)),runsEnded:integer(c.runsEnded)};
}
export function artifactGoal(c){const v=normalizeCampaign(c),goal=LEVELS[v.level].goal;return v.completedArtifacts.includes(goal)?null:goal}
