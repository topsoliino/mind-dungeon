import {AVATARS,appearance,pictureSrc,profilePatch,compressPhoto} from './profile.mjs';
export function profileEditor({save,root,el,field,input,button,action,update,notify}){
 const panel=el('section',null,'panel profile-panel'),form=el('form');let selected=appearance(save.progress?.profileAppearance),request=0,reading=false;
 const img=el('img',null,'profile-preview');img.alt='Vorschau des Profilbildes';img.src=pictureSrc(selected,root);
 const name=input('text',save.name);name.required=true;name.maxLength=60;name.autocomplete='nickname';name.placeholder='Dein Profilname';
 const chooser=el('div',null,'avatar-grid'),options=[];
 const submit=el('button','Profil speichern','primary');submit.type='submit';
 const note=el('p',null,'muted');note.setAttribute('role','status');
 function refresh(){img.src=pictureSrc(selected,root);for(const [a,b] of options){const active=selected.kind==='avatar'&&selected.id===a.id;b.setAttribute('aria-pressed',String(active));b.classList.toggle('selected',active)}submit.disabled=reading;note.textContent=reading?'Foto wird vorbereitet …':selected.kind==='photo'?'Eigenes Foto ausgewählt':'Avatar ausgewählt: '+AVATARS.find(a=>a.id===selected.id).label}
 for(const a of AVATARS){const b=button('',()=>{request++;reading=false;selected={kind:'avatar',id:a.id};refresh()},'avatar-option');b.setAttribute('aria-label',a.label);const pic=el('img');pic.alt='';pic.src=new URL(a.path,root).href;const mark=el('span','✓','avatar-check');mark.setAttribute('aria-hidden','true');b.append(pic,el('span',a.label),mark);options.push([a,b]);chooser.append(b)}
 const upload=input('file');upload.accept='image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,image/gif';upload.onchange=async()=>{const f=upload.files?.[0];if(!f)return;const id=++request;reading=true;refresh();try{const data=await compressPhoto(f);if(id!==request||!panel.isConnected)return;selected={kind:'photo',data};notify('Foto vorbereitet. Bitte Profil speichern.')}catch(e){if(id===request&&panel.isConnected)notify(e.message,true)}finally{if(id===request&&panel.isConnected){reading=false;upload.value='';refresh()}}};
 form.onsubmit=e=>{e.preventDefault();if(reading)return;action(async()=>{await update(profilePatch(save,name.value,selected));notify('Profil gespeichert.')})};
 panel.append(el('h2','Dein Profil'),img);form.append(field('Profilname',name),el('h3','Profilbild auswählen'),chooser,field('Eigenes Foto auswählen',upload),note,el('p','Dein Foto wird verkleinert und nur im eigenen Lernprofil gespeichert.','muted'),submit);panel.append(form);refresh();return panel
}
export function updateProfileButton(buttonNode,save,root,el){buttonNode.replaceChildren();if(save){const img=el('img',null,'profile-thumb');img.alt='';img.src=pictureSrc(save.progress?.profileAppearance,root);buttonNode.append(img,el('span','Konto'));buttonNode.setAttribute('aria-label','Konto von '+save.name)}else{buttonNode.textContent='Konto';buttonNode.setAttribute('aria-label','Konto')}}

export function profileOverview({save,email,root,el}){const section=el('section',null,'account-profile'),img=el('img',null,'profile-preview');img.alt='Dein Profilbild';img.src=pictureSrc(save.progress?.profileAppearance,root);section.append(img,el('h2',save.name),el('p',email??'Angemeldet','muted'));return section}
