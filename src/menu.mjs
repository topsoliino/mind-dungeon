import {Cloud} from './cloud.mjs';
import {validatePack} from './learning/validate-pack.mjs';
import {nextQuestion,isCorrect,recordAnswer} from './learning/review.mjs?v=205';
import {DEFAULT_PACK,freshSave,availableSelection} from './menu-model.mjs';
import {newBattle,newMission} from './strategy/engine.mjs?v=208';
import {BattleUI} from './strategy/ui.mjs?v=209';
const $=id=>document.getElementById(id);
let battleKey='strategoBattle';
let cloud,save=null,ready=false,busy=false,view='home',library=new Map(),builtin=null,selected=[],card=null,feedback=null,last=null;
const status=(msg,error=false)=>{if(view==='account')$('auth-feedback').textContent=msg;$('status').textContent=msg;$('status').classList.toggle('error',error)};
const preferenceKey=()=> 'memento-packs-'+(cloud?.user?.id??'guest');
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function write(key,value){localStorage.setItem(key,JSON.stringify(value))}
function active(){return availableSelection(save?.active_pack_ids??read(preferenceKey(),[DEFAULT_PACK]),library)}

window.mementoLabContext = () => {
 const packs = active().map(id => library.get(id)).filter(Boolean);
 const cards = packs.flatMap(pack => pack.questions.map(q => q.image ? {
  ...q, image: {...q.image, src: new URL(q.image.src, new URL('../', import.meta.url)).href}
 } : q));
 return {cards, profile: JSON.stringify([cloud?.user?.id ?? 'guest', packs.map(p => p.packId)])};
};
$('open-lab').onclick = () => {
 if (busy) return;
 $('lab-frame').src = 'lernlabor.html';
 setView('lab-view');
};

function names(ids=active()){return ids.map(id=>library.get(id)?.title??id).join(', ')}
function setView(next){if(view==='battle-view'&&next!=='battle-view')battleUI.leave();if(view==='training'&&next!=='training'){card=null;feedback=null}view=next;document.querySelectorAll('.view').forEach(e=>e.hidden=e.id!==next);render();if(next==='packs'){selected=active();drawPacks()}if(next==='training')drawQuiz();if(next==='battle-view')battleUI.enter();window.scrollTo(0,0)}
function el(tag,txt,cls){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e}
function render(){
 const user=cloud?.user,progress=save?.progress??{};
 $('save-name').textContent=save?.name??'Kein Lernprofil';
 $('save-meta').textContent=save?'Lernprofil geladen · '+(progress.answered??0)+' beantwortete Karten':user?'Lege dein Lernprofil an.':'Melde dich an, um dein Lernprofil zu laden.';
 const battle=save?.progress?.strategoBattle;const ongoing=!!battle&&battle.phase!=='ended';$('continue').hidden=!ongoing;$('continue').disabled=busy||!ready||!user;$('battle').disabled=!(ready&&user&&save&&active().length)||busy;$('battle').textContent=ongoing?'Neue Schlacht (laufende ersetzen)':'Neue Schlacht';$('new').hidden=!!save;$('new').disabled=!(ready&&user)||busy;
 $('practice').disabled=!(ready&&user&&save&&active().length)||busy;const mission=progress.strategoMission;$('mission').disabled=!(ready&&user&&save&&active().length)||busy;$('mission').textContent=mission?.phase==='ended'?'Mission 01 · erneut spielen':mission?'Mission 01 · fortsetzen':'Mission 01 · Der erste Geistesblitz';
 $('account-info').textContent=user?user.email??'Angemeldet':'Melde dich mit deinem bestehenden Konto an.';
 $('auth-form').hidden=!!user;$('register').disabled=busy||!cloud;$('resend-confirmation').disabled=busy||!cloud;$('auth-form').querySelector('[type=submit]').disabled=busy||!cloud;$('logout').hidden=!user;
 $('overwrite-note').textContent='Vorhandene Lernprofile werden nicht überschrieben.';$('new-packs').textContent='Aktive Fragenpakete: '+names();$('import').disabled=!user||!ready||busy;$('save-packs').disabled=busy||!ready;
 const stats=$('stats');stats.replaceChildren();for(const [label,value] of [['Lernprofil',save?.name??'–'],['Beantwortete Karten',progress.answered??0],['Richtige Antworten',progress.correct??0],['Grün bewertete Karten',Object.values(progress.review??{}).filter(x=>x.rating==='green').length]]){const r=el('div',null,'stat');r.append(el('span',label),el('strong',value));stats.append(r)}
}
function drawPacks(){const list=$('pack-list');list.replaceChildren();for(const [id,p] of library){const row=document.createElement('label');row.className='pack-row';const box=document.createElement('input');box.type='checkbox';box.checked=selected.includes(id);box.addEventListener('change',()=>{selected=box.checked?[...new Set([...selected,id])]:selected.filter(x=>x!==id)});const txt=document.createElement('div'),title=document.createElement('strong'),sub=document.createElement('small');title.textContent=id===DEFAULT_PACK?'KVT III – Konfrontationsverfahren':p.title;sub.textContent=p.questions.length+' Karten'+(id===DEFAULT_PACK?' · Standardstapel':'');txt.append(title,sub);row.append(box,txt);list.append(row)}}

async function load(){ready=false;save=null;card=null;feedback=null;last=null;library=new Map(builtin?[[builtin.packId,builtin]]:[]);render();if(cloud.user){const [s,packs]=await Promise.all([cloud.getSave(),cloud.getPacks()]);save=s;for(const row of packs){if(!row.data||row.pack_id===DEFAULT_PACK)continue;try{const p=validatePack(row.data);if(p.packId===row.pack_id)library.set(p.packId,p)}catch(e){console.warn('Ungültiges Fragenpaket',row.pack_id,e.message)}}}ready=true;render();status(cloud.user?'Cloud verbunden':'Nicht angemeldet · Standardstapel verfügbar')}
async function action(fn){if(busy)return false;busy=true;render();if(view==='training')drawQuiz();try{await fn();return true}catch(e){status(e.message||'Fehler',true);if(e.status===409&&cloud?.user){try{save=await cloud.getSave();card=null;feedback=null;if(view==='training'||view==='battle-view')setView('home')}catch{ready=false}}return false}finally{busy=false;render();if(view==='training')drawQuiz()}}
function nextCard(){card=nextQuestion(active().map(id=>library.get(id)),save?.progress,last);feedback=null;drawQuiz()}
function drawQuiz(){
 const body=$('quiz-body');body.replaceChildren();
 $('quiz-pack').textContent=card?library.get(card.packId)?.title??'':'Lernampel';
 $('quiz-title').textContent=card?.q.prompt??'Keine Karte gerade fällig';
 if(!card){body.append(el('p','Alle verfügbaren Karten sind gelernt oder es sind keine Fragen verfügbar. Du kannst im Hauptmenü andere Fragenpakete auswählen.'));return}
 const q=card.q;
 if(q.image){const img=el('img');img.className='question-image';img.src=q.image.src.startsWith('questions/')?new URL('../'+q.image.src,import.meta.url).href:q.image.src;img.alt=q.image.alt;body.append(img);if(q.image.caption)body.append(el('p',q.image.caption,'muted'))}
 if(feedback!==null){body.append(el('p',feedback?'Richtig':'Falsch',feedback?'result-good':'result-bad'));const correct=q.type==='free-text'?q.answers.join(' / '):q.type==='single-choice'?q.choices[q.correctIndex]:q.correctIndices.map(i=>q.choices[i]).join(' · ');body.append(el('p','Lösung: '+correct),el('p',q.explanation));if(q.source)body.append(el('p',q.source.document+' · S. '+q.source.page,'muted'));body.append(el('p','Wann möchtest du diese Karte wiederholen?'));const ratings=el('div',null,'review-choices');for(const [rating,label] of [['red','Rot · in 5 Fragen'],['yellow','Gelb · in 15 Fragen'],['green','Grün · aus dem Stapel']]){const b=el('button',label,'review-'+rating);b.disabled=busy;b.onclick=()=>action(async()=>{if(!card||feedback===null||!save)return;const key=card.key;save=await cloud.updateSave(save,{progress:recordAnswer(save.progress,key,feedback,rating)});last=key;status('Lernfortschritt gespeichert.');nextCard()});ratings.append(b)}body.append(ratings);return}
 const form=el('form');let fields=[];
 if(q.type==='free-text'){const label=el('label','Deine Antwort'),input=el('textarea');input.required=true;input.disabled=busy;label.append(input);form.append(label);fields=[input]}
 else q.choices.forEach((v,i)=>{const label=el('label',null,'quiz-choice'),input=el('input');input.type=q.type==='multiple-choice'?'checkbox':'radio';input.name='choice';input.value=i;input.disabled=busy;label.append(input,el('span',v));form.append(label);fields.push(input)});
 const submit=el('button','Antwort prüfen','primary');submit.type='submit';submit.disabled=busy;form.append(submit);form.onsubmit=e=>{e.preventDefault();if(busy||feedback!==null)return;const v=q.type==='free-text'?fields[0].value:q.type==='multiple-choice'?fields.filter(x=>x.checked).map(x=>Number(x.value)):fields.find(x=>x.checked)?Number(fields.find(x=>x.checked).value):null;if(v===null||typeof v==='string'&&!v.trim()||Array.isArray(v)&&!v.length){status('Bitte eine Antwort auswählen oder eingeben.',true);return}feedback=isCorrect(q,v);drawQuiz();body.querySelector('.review-choices button')?.focus()};body.append(form);
}
const battleUI=new BattleUI({getSave:()=>save,getBattleKey:()=>battleKey,getPacks:()=>active().map(id=>library.get(id)),commit:progress=>action(async()=>{save=await cloud.updateSave(save,{progress});status('Partie gespeichert.')}),notice:status,home:()=>setView('home')});
$('mission').onclick=()=>{if(busy||!save||!ready)return;battleKey='strategoMission';if(save.progress?.strategoMission&&save.progress.strategoMission.phase!=='ended'){setView('battle-view');return}action(async()=>{save=await cloud.updateSave(save,{progress:{...save.progress,strategoMission:newMission()}});setView('battle-view')})};
$('battle').onclick=()=>{if(busy||!save||!ready)return;if(save.progress?.strategoBattle&&save.progress.strategoBattle.phase!=='ended'&&!confirm('Laufende Schlacht ersetzen? Dein Lernfortschritt bleibt erhalten.'))return;battleKey='strategoBattle';action(async()=>{save=await cloud.updateSave(save,{progress:{...save.progress,strategoBattle:newBattle(Math.floor(Math.random()*4294967296))}});setView('battle-view')})};
$('continue').onclick=()=>{if(!busy&&save?.progress?.strategoBattle){battleKey='strategoBattle';setView('battle-view')}};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(!busy)setView(b.dataset.view)});
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{if(!busy&&(view!=='training'||feedback===null||confirm('Diese Antwort wurde noch nicht gespeichert. Übung verlassen?')))setView('home')});
$('new').onclick=()=>{if(ready&&cloud.user&&!save)setView('new-save')};
$('practice').onclick=()=>{if(ready&&save&&!busy){setView('training');nextCard()}};
$('auth-form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);action(async()=>{if(!cloud)throw Error('Verbindung noch nicht bereit.');await cloud.login(f.get('email'),f.get('password'));e.target.reset();await load();setView('home')})};
$('register').onclick=()=>{const f=$('auth-form');if(!f.reportValidity())return;const data=new FormData(f);action(async()=>{if(!cloud)throw Error('Verbindung noch nicht bereit.');if(String(data.get('password')).length<6)throw Error('Das Passwort muss mindestens 6 Zeichen haben.');const logged=await cloud.register(data.get('email'),data.get('password'));if(logged){f.reset();await load();setView('home')}else{f.elements.password.value='';status('Registrierung angefragt. Bitte prüfe deinen Posteingang und Spam-Ordner. Falls nötig, fordere die Bestätigung erneut an.')}})};
$('resend-confirmation').onclick=()=>{const email=$('auth-form').elements.email;if(!email.reportValidity())return;action(async()=>{if(!cloud)throw Error('Verbindung noch nicht bereit.');await cloud.resendConfirmation(email.value);status('Bestätigung erneut angefordert. Bitte Posteingang prüfen.')})};
$('logout').onclick=()=>action(async()=>{try{await cloud.logout()}finally{await load();setView('home')}});

$('new-form').onsubmit=e=>{e.preventDefault();const name=new FormData(e.target).get('name');action(async()=>{if(!ready||!cloud.user)throw Error('Bitte anmelden.');if(save)throw Error('Dieses Lernprofil existiert bereits.');save=await cloud.createSave(freshSave(name,active()));status('Lernprofil gespeichert.');e.target.reset();setView('home')})};
$('save-packs').onclick=()=>action(async()=>{if(!selected.length)throw Error('Mindestens ein Fragenpaket auswählen.');if(!ready)throw Error('Verbindung noch nicht bereit.');if(save)save=await cloud.updateSave(save,{active_pack_ids:selected});write(preferenceKey(),selected);status('Fragenpakete gespeichert.');setView('home')});
$('import').onchange=e=>{const file=e.target.files[0];if(!file)return;action(async()=>{try{if(!cloud.user||!ready)throw Error('Bitte anmelden.');if(file.size>5*1024*1024)throw Error('Datei ist zu groß (maximal 5 MB).');const pack=validatePack(JSON.parse(await file.text()));if(pack.packId===DEFAULT_PACK)throw Error('Der Standardstapel kann nicht überschrieben werden.');if(library.has(pack.packId)&&!confirm('Vorhandenes Fragenpaket ersetzen?'))return;await cloud.putPack(pack);library.set(pack.packId,pack);if(!selected.includes(pack.packId))selected.push(pack.packId);drawPacks();status('Importiert. Speichere die Auswahl, um den Stapel zu aktivieren.')}finally{e.target.value=''}})};
const settings=read('memento-settings-v1',{theme:'light',font:'normal',motion:false});function applySettings(){document.documentElement.dataset.theme=settings.theme;document.documentElement.dataset.font=settings.font;document.documentElement.dataset.motion=settings.motion?'reduce':'normal';$('theme').value=settings.theme;$('font').value=settings.font;$('motion').checked=settings.motion;$('sound').checked=!!settings.sound;document.documentElement.dataset.sound=settings.sound?'on':'off';write('memento-settings-v1',settings)}for(const k of ['theme','font','motion','sound'])$(k).onchange=e=>{settings[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;applySettings()};applySettings();

try{const root=new URL('../',import.meta.url),res=await fetch(new URL('supabase/public-config.json',root));if(!res.ok)throw Error('Cloud-Konfiguration konnte nicht geladen werden.');cloud=new Cloud(await res.json());render();let authError=null;try{await cloud.restore()}catch(e){authError=e}try{const p=await fetch(new URL('questions/kvt3.json',root));if(!p.ok)throw Error('Standardstapel konnte nicht geladen werden.');builtin=validatePack(await p.json())}catch(e){console.warn(e.message)}await load();if(authError){setView('account');status(authError.message,true)}}catch(e){status('Start fehlgeschlagen: '+e.message,true);render()}

