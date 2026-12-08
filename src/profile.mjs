export const AVATARS=Object.freeze([
 {id:'pawlow',label:'Pawlow',path:'pawlow-icon.png'},
 {id:'minerva',label:'Minerva',path:'assets/avatars/minerva.svg'},
 {id:'amy',label:'Amy',path:'assets/avatars/amy.svg'},
 {id:'finn',label:'Finn',path:'assets/avatars/finn.svg'},
 {id:'milo',label:'Milo',path:'assets/avatars/milo.svg'},
 {id:'luna',label:'Luna',path:'assets/avatars/luna.svg'}
]);
export const MAX_PHOTO_LENGTH=60000;
export function isPhoto(data){return typeof data==='string'&&data.length<=MAX_PHOTO_LENGTH&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data)}
export function appearance(value){if(value?.kind==='photo'&&isPhoto(value.data))return {kind:'photo',data:value.data};return {kind:'avatar',id:AVATARS.some(a=>a.id===value?.id)?value.id:'pawlow'}}
export function pictureSrc(value,root){const a=appearance(value);return a.kind==='photo'?a.data:new URL(AVATARS.find(x=>x.id===a.id).path,root).href}
export function profilePatch(save,name,value){name=String(name??'').trim();if(!name||[...name].length>60)throw Error('Bitte einen Namen mit 1–60 Zeichen eingeben.');if(value?.kind==='photo'&&!isPhoto(value.data))throw Error('Ungültiges Profilfoto.');if(value?.kind==='avatar'&&!AVATARS.some(a=>a.id===value.id))throw Error('Unbekannter Avatar.');return {name,progress:{...(save.progress??{}),profileAppearance:appearance(value)}}}
export async function compressPhoto(file){if(!file||file.size>20*1024*1024)throw Error('Bitte ein Bild mit maximal 20 MB auswählen.');if(file.type&&!/^image\/(jpeg|png|webp|heic|heif|avif|gif)$/i.test(file.type))throw Error('Bitte ein normales Foto auswählen (kein SVG).');const url=URL.createObjectURL(file);try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Dieses Foto kann nicht geöffnet werden. Bitte JPEG oder PNG auswählen.'));img.src=url});const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)throw Error('Ungültiges Bild.');const side=Math.min(w,h),canvas=document.createElement('canvas');canvas.width=canvas.height=192;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Bildbearbeitung nicht verfügbar.');ctx.fillStyle='#fff';ctx.fillRect(0,0,192,192);ctx.drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,192,192);for(const quality of [.84,.72,.58,.42,.28]){const data=canvas.toDataURL('image/jpeg',quality);if(isPhoto(data))return data}throw Error('Foto konnte nicht ausreichend verkleinert werden.')}finally{URL.revokeObjectURL(url)}}
