export const BOSS_ORDER=Object.freeze([
 {id:'behaviorists',title:'Die Behavioristen',subtitle:'Thorndike · Skinner · Watson',world:'Labor der Reize',description:'Zwischen Versuchskäfigen, Mäusen und elektrischen Impulsen.',colors:['#eaf5ff','#b9d8f3','#3575ac','#19486d']},
 {id:'galen',title:'Galen von Pergamon',subtitle:'Historische Vier-Säfte-Lehre',world:'Garten der vier Säfte',description:'Antike Säulen, Amphoren, Kräuter und vier farbige Gefäße.',colors:['#fff1d9','#e8c99a','#a46c37','#704626']},
 {id:'lewin',title:'Kurt Lewin',subtitle:'Feldtheorie',world:'Tal der Kräftefelder',description:'Sanfte Hügel, Feldlinien und gerichtete Kräfte.',colors:['#eaf5e1','#bbd8ae','#55864d','#345c32']},
 {id:'herzberg',title:'Frederick Herzberg',subtitle:'Zwei-Faktoren-Theorie',world:'Terrassen der Motivation',description:'Aufstieg, Sterne, Arbeitsplätze und kleine Erfolge.',colors:['#fff4d8','#f0d48e','#b27d25','#725018']},
 {id:'hippocampus',title:'Der Hippocampus',subtitle:'Gedächtnis',world:'Meer der Erinnerungen',description:'Seegras, Blasen, Wellen und ein Seepferdchen.',colors:['#def8f5','#9cded6','#258b87','#195e61']},
 {id:'roediger',title:'Eckhard Roediger',subtitle:'Schematherapie',world:'Garten der Schemata',description:'Ruhige Farben, Sitzmöbel, Karten und Sprechblasen.',colors:['#f5eafa','#dbc5e8','#8e65a5','#624677']},
 {id:'piaget',title:'Jean Piaget',subtitle:'Kognitive Entwicklung',world:'Insel der Entdeckungen',description:'Bauklötze, Rampen, Murmeln und geometrische Formen.',colors:['#fff2e8','#f3d4aa','#ab6b63','#75463f']}
]);
export function worldOrder(packs,progress={}){const available=packs.map(p=>p.packId);const old=Array.isArray(progress.adventure?.packOrder)?progress.adventure.packOrder.filter(x=>typeof x==='string'):[];return [...new Set([...old,...available])].slice(0,BOSS_ORDER.length)}
export function worldTheme(id){return BOSS_ORDER.find(x=>x.id===id)??BOSS_ORDER[0]}
export const pathX=i=>[34,27,57,72,48,29,39,68,64,33][i%10];
