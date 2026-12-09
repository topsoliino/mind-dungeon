import {PUSH_KINDS,normalizePushPrefs} from './learning/daily-card.mjs';
const KEY='memento-push-device-v1';
const items=[['daily','Frage des Tages','Eine Karte aus deinen aktiven Fragenpaketen.'],['due','Fällige Lernkarten','Erinnerung an bereits gelernte, fällige Wiederholungen.'],['streak','Lernserie','Erinnerung, wenn deine Serie fortgesetzt werden kann.'],['chat','Chatnachrichten','Neue Nachrichten, ohne Nachrichtentext.'],['friends','Freundschaftsanfragen','Anfragen und Bestätigungen.'],['packs','Paketaustausch','Neue Anfragen und Angebote.'],['league','Wochenliga','Beginn einer neuen Woche am Montag.']];
const rpc=(cloud,operation,args={})=>cloud.rpc('memento_push',{operation,args});
export const isInstalled=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
const supported=()=>typeof Notification!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window;
function local(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}}
function store(v){if(v)localStorage.setItem(KEY,JSON.stringify(v));else localStorage.removeItem(KEY)}
export function publicKeyBytes(s){const base=s.replace(/-/g,'+').replace(/_/g,'/');const b=atob(base+'='.repeat((4-base.length%4)%4));return Uint8Array.from(b,c=>c.charCodeAt(0))}
async function registration(){return navigator.serviceWorker.getRegistration(location.href)}
// On logout, revoke server registration and unsubscribe locally. Either is sufficient to stop future delivery.
export async function disconnectPush(cloud=null){
 const dev=local();let serverOK=false,localOK=false;
 if(dev&&cloud?.user?.id===dev.user){try{await rpc(cloud,'disable',{device_id:dev.id});serverOK=true}catch{}}
 try{if(!('serviceWorker' in navigator))localOK=true;else{const reg=await registration(),sub=await reg?.pushManager?.getSubscription();localOK=!sub||await sub.unsubscribe()}}catch{}
 if(!dev||serverOK||localOK){try{store(null)}catch{};return}
 throw Error('Mitteilungen konnten nicht deaktiviert werden. Bitte Verbindung prüfen oder Memento-Mitteilungen in den Systemeinstellungen ausschalten.')
}
export async function renewPush(cloud){
 const dev=local();if(!dev||!cloud.user)return;
 if(dev.user!==cloud.user.id){try{await disconnectPush()}catch{};return}
 if(Date.now()-(dev.checked??0)<86400000)return;
 try{const reg=supported()?await registration():null,sub=reg?await reg.pushManager.getSubscription():null;if(!sub||Notification.permission!=='granted'){await rpc(cloud,'disable',{device_id:dev.id});store(null);return}await rpc(cloud,'touch',{device_id:dev.id,endpoint:sub.endpoint});store({...dev,checked:Date.now()})}catch{}
}
export function pushSettings({el,button,field,input,notify,cloud,action}){
 const box=el('details',null,'panel push-settings');box.append(el('summary','Mitteilungen'));let loaded=false;
 box.ontoggle=()=>{if(!box.open||loaded)return;loaded=true;load()};
 async function load(){
  const content=el('div',null,'push-controls');box.append(content);
  if(!isInstalled()){content.append(el('p','Öffne Memento als installierte App über den Home-Bildschirm. Auf iPhone und iPad ab iOS/iPadOS 16.4; Mitteilungen werden nur für diese App freigegeben.','muted'));return}
  if(!supported()){content.append(el('p','Dieses Gerät unterstützt Web-Push in der installierten App nicht.','muted'));return}
  const wait=el('p','Mitteilungen werden geladen …','muted');content.append(wait);
  try{
   const user=cloud.user.id,old=local(),dev=old?.user===user?old:{id:crypto.randomUUID(),user};
   const [reg,state]=await Promise.all([registration(),rpc(cloud,'status',{device_id:dev.id})]);if(!box.isConnected||cloud.user?.id!==user)return;
   if(!reg?.active||!state.public_key){wait.textContent='Mitteilungsdienst noch nicht bereit. Bitte App aktualisieren und erneut öffnen.';return}
   let sub=await reg.pushManager.getSubscription();if(!box.isConnected)return;
   const prefs=normalizePushPrefs(state.prefs),hour=el('select');for(let i=0;i<24;i++)hour.append(new Option(String(i).padStart(2,'0')+':00 Uhr',String(i)));hour.value=String(state.hour??18);
   const live=state.registered&&!!sub&&Notification.permission==='granted';wait.remove();
   content.append(el('p',live?'Mitteilungen sind auf diesem Gerät aktiv.':'Mitteilungen sind auf diesem Gerät ausgeschaltet.','muted'),el('p','Nur diese installierte Memento-App erhält Mitteilungen. Alle Kategorien sind freiwillig; keine privaten Inhalte auf dem Sperrbildschirm.','muted'));
   const fields=new Map();for(const [k,label,desc] of items){const row=el('label',null,'push-choice'),text=el('div'),ck=input('checkbox');ck.checked=prefs[k];text.append(el('strong',label),el('small',desc));row.append(text,ck);fields.set(k,ck);content.append(row)}
   content.append(field('Lernerinnerungen (Europe/Berlin)',hour),el('small','Lernerinnerungen werden zusammengefasst. Versand erfolgt zeitgesteuert; die Zustellung hängt vom Gerät ab.'));
   const saveButton=button(live?'Mitteilungen speichern':'Mitteilungen aktivieren',()=>{
    const chosen=Object.fromEntries(PUSH_KINDS.map(k=>[k,fields.get(k).checked]));
    if(!Object.values(chosen).some(Boolean)){action(async()=>{await disconnectPush(cloud);notify('Mitteilungen deaktiviert.')});return}
    if(Notification.permission==='denied'){notify('Mitteilungen sind in den Systemeinstellungen gesperrt. Erlaube Memento dort Mitteilungen.',true);return}
    // Subscribe synchronously from the user's gesture, before awaiting any network request.
    if(old&&old.user!==user){notify('Dieses Gerät ist noch einem anderen Konto zugeordnet. Mitteilungen zuerst zurücksetzen.',true);return}
    if(sub&&!old){notify('Vorhandene Mitteilungsregistrierung zuerst zurücksetzen.',true);return}
    let created=false;
    const pending=sub?Promise.resolve(sub):reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKeyBytes(state.public_key)}).then(v=>{created=true;return v});
    action(async()=>{try{const current=await pending;if(cloud.user?.id!==user)throw Error('Konto gewechselt.');store(dev);await rpc(cloud,'register',{device_id:dev.id,subscription:current.toJSON(),prefs:chosen,hour:Number(hour.value)});store({...dev,checked:Date.now()});sub=current;notify('Mitteilungen aktiviert.')}catch(e){if(created){try{const fresh=await pending;await fresh.unsubscribe()}catch{}}throw e}})
   },'primary');content.append(saveButton);
   if(live)content.append(button('Testmitteilung senden',()=>action(async()=>{await rpc(cloud,'test',{device_id:dev.id});notify('Testmitteilung eingeplant.')}),'block'));
   if(state.registered||sub||old)content.append(button('Alle Mitteilungen deaktivieren / zurücksetzen',()=>action(async()=>{await disconnectPush(cloud);notify('Mitteilungen deaktiviert.')}),'block'));
  }catch(e){if(box.isConnected)wait.textContent=e.message||'Mitteilungseinstellungen konnten nicht geladen werden.'}
 }
 return box
}
