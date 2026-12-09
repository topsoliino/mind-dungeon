// Extracted from the former question-pack validator; no dungeon dependencies.
 const nonempty=v=>typeof v==='string'&&v.trim().length>0;
 function packTopics(raw){
  const groups=new Map();
  for(const category of raw.categories??[]){
   if(!nonempty(category?.id)||!nonempty(category.title)||groups.has(category.id)||!Array.isArray(category.subcategories))
    throw Error('Jede Kategorie braucht eine eindeutige ID, einen Titel und Unterkategorien.');
   const children=new Map();
   for(const sub of category.subcategories){
    if(!nonempty(sub?.id)||!nonempty(sub.title)||children.has(sub.id))
     throw Error('Unterkategorien brauchen eine eindeutige ID und einen Titel.');
    children.set(sub.id,{id:sub.id,title:sub.title.trim()});
   }
   groups.set(category.id,{id:category.id,title:category.title.trim(),subcategories:[...children.values()]});
  }
  return groups;
 }
 function figure(raw){
  if(raw==null)return undefined;
  const {src,alt,caption}=raw;
  const asset=typeof src==='string'&&/^questions\/figures\/[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp)$/i.test(src);
  const embedded=typeof src==='string'&&src.length<350000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src);
  if((!asset&&!embedded)||!nonempty(alt))throw Error('Ein Fragenbild braucht einen gültigen Bildpfad oder eingebettete Bilddaten und einen Alternativtext.');
  return {src,alt,caption:nonempty(caption)?caption.trim():undefined};
 }
 function upgradeCombination(q){
  if(q?.type!=='single-choice'||typeof q.prompt!=='string'||!Array.isArray(q.choices)||
   !/\s+Wähle die vollständige Kombination\.\s*$/i.test(q.prompt))return q;
  const values=q.prompt.replace(/\s+Wähle die vollständige Kombination\.\s*$/i,'').split(/\s+\((\d+)\)\s+/);
  const [prompt,...statements]=values,choices=[];
  for(let i=0;i<statements.length;i+=2){
   if(Number(statements[i])!==choices.length+1||!nonempty(statements[i+1]))return q;
   choices.push(statements[i+1].trim());
  }
  if(choices.length<3)return q;
  const keys=q.choices.map(option=>{
   if(typeof option!=='string')return null;
   if(choices.length===4&&/^alle vier$/i.test(option.trim()))return [0,1,2,3];
   if(!/^(?:nur +)?\d+(?:(?: *, *| +und +)\d+)*$/i.test(option.trim()))return null;
   return option.match(/\d+/g).map(n=>Number(n)-1);
  });
  if(keys.some(indices=>!indices||new Set(indices).size!==indices.length||indices.some(i=>i<0||i>=choices.length)))return q;
  const correctIndices=keys[q.correctIndex];
  if(!correctIndices||correctIndices.length<2)return q;
  const explanation=typeof q.explanation==='string'?q.explanation.replace(/^Richtig sind [\d, und]+\.\s*/i,''):q.explanation;
  return {...q,prompt,choices,correctIndices,explanation,type:'multiple-choice'};
 }
 function validatePack(raw){
  if(!Array.isArray(raw?.questions)||!raw.questions.length)throw Error('Keine Fragen im Paket gefunden.');
  if(raw.categories!=null&&!Array.isArray(raw.categories))throw Error('Kategorien müssen eine Liste sein.');
  const groups=packTopics(raw),structured=groups.size>0;
  const ids=new Set();
  const questions=raw.questions.map((input,i)=>{
   const q=upgradeCombination(input);
   if(!nonempty(q?.id)||q.id.trim() in Object.prototype||ids.has(q.id.trim())||!nonempty(q.prompt)||typeof q.explanation!=='string'){
    throw Error('Frage '+(i+1)+' braucht eine eindeutige ID, einen Fragetext und eine Erklärung.');
   }
   const id=q.id.trim();ids.add(id);
   const legacyTopic=nonempty(q.topic)?q.topic.trim():'Allgemein';
   const categoryId=structured?q.categoryId:legacyTopic;
   const subcategoryId=structured?q.subcategoryId:legacyTopic;
   if(!structured&&!groups.has(categoryId))
    groups.set(categoryId,{id:categoryId,title:legacyTopic,subcategories:[{id:subcategoryId,title:legacyTopic}]});
   const category=groups.get(categoryId),sub=category?.subcategories.find(entry=>entry.id===subcategoryId);
   if(!sub)throw Error('Frage '+(i+1)+' verweist auf eine unbekannte Unterkategorie.');
   const question={id,categoryId,subcategoryId,topic:sub.title,prompt:q.prompt,explanation:q.explanation,image:figure(q.image),
    ...(nonempty(q.title)?{title:q.title.trim()}:{}),
    difficulty:Number.isFinite(q.difficulty)?Math.max(1,Math.min(5,Math.round(q.difficulty))):1,type:q.type,
    source:{document:nonempty(q.source?.document)?q.source.document:'Fragenpaket',
     page:typeof q.source?.page==='string'||Number.isFinite(q.source?.page)?q.source.page:'–'}};
   if(q.type==='single-choice'&&Array.isArray(q.choices)&&q.choices.length>=2&&q.choices.every(nonempty)
      &&Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<q.choices.length){
    return {...question,choices:q.choices,correctIndex:q.correctIndex};
   }
   if(q.type==='multiple-choice'&&Array.isArray(q.choices)&&q.choices.length>=2&&q.choices.every(nonempty)
      &&Array.isArray(q.correctIndices)&&q.correctIndices.length>=2&&q.correctIndices.length<=q.choices.length
      &&new Set(q.correctIndices).size===q.correctIndices.length
      &&q.correctIndices.every(index=>Number.isInteger(index)&&index>=0&&index<q.choices.length)){
    return {...question,choices:q.choices,correctIndices:[...q.correctIndices].sort((a,b)=>a-b)};
   }
   if(q.type==='free-text'&&Array.isArray(q.answers)&&q.answers.length&&q.answers.every(nonempty)){
    return {...question,answers:q.answers};
   }
   if(q.type==='short-text'&&nonempty(q.modelAnswer)&&Array.isArray(q.criteria)&&q.criteria.length>=1&&q.criteria.length<=10&&q.criteria.every(c=>nonempty(c?.label)&&(c.keywords==null||Array.isArray(c.keywords)&&c.keywords.every(nonempty)))){
    return {...question,modelAnswer:q.modelAnswer.trim(),criteria:q.criteria.map(c=>({label:c.label.trim(),keywords:(c.keywords??[]).map(k=>k.trim())})),...(q.studyStyle==='flip'&&q.criteria.length===1?{studyStyle:'flip'}:{})};
   }
   throw Error('Frage '+(i+1)+' hat ungültige Antwortoptionen.');
  });
  // A title may change with a revision. The pack ID keeps its trophy and run.
  const fingerprint=questions.map(q=>q.id+'\n'+q.prompt).sort().join('\n');
  let hash=2166136261;
  for(let i=0;i<fingerprint.length;i++)hash=Math.imul(hash^fingerprint.charCodeAt(i),16777619);
  const packId=nonempty(raw.packId)?raw.packId.trim():'import-'+(hash>>>0).toString(36);
  if(packId.length>200)throw Error('Die Paket-ID ist zu lang.');
  return {schemaVersion:3,categories:[...groups.values()],packId,title:nonempty(raw.title)?raw.title.trim():'Importierter Fragenpool',questions};
 }

export { validatePack };
