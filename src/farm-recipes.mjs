// Phase 03 – declarative recipes. X remains the existing water token, not a save migration.
export const FARM_RECIPES=Object.freeze({
  "acker": {
    "name": "Acker",
    "rarity": 2,
    "amount": 3,
    "inputs": {
      "X": 1,
      "Humus": 1,
      "Saatgut": 1
    },
    "outputs": {
      "Ähren": 2
    },
    "work": 1000,
    "starter": {
      "Saatgut": 2
    }
  },
  "dreschwerk": {
    "name": "Dreschwerk",
    "rarity": 3,
    "amount": 3,
    "inputs": {
      "Ähren": 1
    },
    "outputs": {
      "Getreide": 1,
      "Stroh": 1
    },
    "work": 800
  },
  "saatgutsortierer": {
    "name": "Saatgutsortierer",
    "rarity": 3,
    "amount": 2,
    "inputs": {
      "Getreide": 1
    },
    "outputs": {
      "Saatgut": 1
    },
    "work": 760
  },
  "kornmuehle": {
    "name": "Kornmühle",
    "rarity": 4,
    "amount": 2,
    "inputs": {
      "Getreide": 1
    },
    "outputs": {
      "Mehl": 1
    },
    "work": 820
  },
  "backofen": {
    "name": "Backofen",
    "rarity": 5,
    "amount": 2,
    "inputs": {
      "Mehl": 1,
      "X": 1,
      "Rohholz": 1
    },
    "outputs": {
      "Brot": 1
    },
    "work": 1000
  },
  "komposter": {
    "name": "Komposter",
    "rarity": 4,
    "amount": 2,
    "inputs": {
      "Stroh": 1,
      "X": 1
    },
    "outputs": {
      "Humus": 1
    },
    "work": 850
  }
});
export const FARM_RESOURCES=Object.freeze(['Saatgut','Ähren','Getreide','Stroh','Mehl','Brot']);
export const resourceName=(r,level=1)=>r==='X'&&level===1?'Wasser (X)':r;
export const recipeText=(r,level=1)=>Object.entries(r.inputs).map(([k,v])=>v+' '+resourceName(k,level)).join(' + ')+' → '+Object.entries(r.outputs).map(([k,v])=>v+' '+resourceName(k,level)).join(' + ');
export function farmPorts(type,kind){const f=FARM_RECIPES[type];if(!f)return null;return Object.keys(kind==='in'?f.inputs:f.outputs)}
export function canCraft(stock,recipe){return Object.entries(recipe.inputs).every(([k,n])=>(stock[k]??0)>=n)}
