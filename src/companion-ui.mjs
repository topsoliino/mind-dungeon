import {COMPANIONS} from './learning/companions.mjs';
function character(el,root,cue,mood){const id=Object.hasOwn(COMPANIONS,cue.id)?cue.id:'pawlow',wrap=el('div',null,'spotlight-character'),img=el('img');img.src=new URL('assets/mascot/'+id+'-'+mood+'.svg',root).href;img.alt='';img.width=160;img.height=160;wrap.append(img);return wrap}
export function companionSpotlight({el,button,root,cue,correct,onContinue}){
 const row=el('section',null,'companion-spotlight '+cue.id+' '+(correct?'success':'setback'));row.setAttribute('aria-label','Reaktion von '+COMPANIONS[cue.id].name);
 const skip=button('Überspringen',onContinue,'spotlight-skip');row.append(skip);
 const center=el('div',null,'spotlight-center'),heading=el('h1',correct?'Richtig!':'Noch nicht ganz.','spotlight-heading');heading.tabIndex=-1;
 const stage=el('div',null,'spotlight-stage');stage.setAttribute('aria-hidden','true');stage.append(el('div',null,'spotlight-halo'),el('div',null,'spotlight-ring'),character(el,root,cue,correct?'happy':'sad'));
 if(cue.id!=='loewi'&&correct){const particles=el('div',null,'spotlight-particles');for(let i=0;i<12;i++){const spark=el('span',i%3===0?'✦':'','spotlight-particle');spark.style.setProperty('--angle',i*30+'deg');spark.style.setProperty('--delay',(i%3)*.035+'s');spark.style.setProperty('--particle-color',['#f2c56b','#91d6aa','#fff2c4'][i%3]);particles.append(spark)}stage.append(particles)}
 const speech=el('div',null,'spotlight-speech');speech.append(el('small',COMPANIONS[cue.id].name),el('p',correct?cue.positive:cue.negative));if(cue.tip)speech.append(el('p',cue.tip,'spotlight-tip'));center.append(heading,stage,speech);row.append(center,button('Zur Musterlösung',onContinue,'primary spotlight-continue'));return row
}
