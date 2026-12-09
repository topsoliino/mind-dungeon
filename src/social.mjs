import {validatePack} from './learning/validate-pack.mjs';
import {DEFAULT_PACK} from './menu-model.mjs';
export const isShareable=id=>typeof id==='string'&&id!==DEFAULT_PACK&&!id.startsWith('shared-')&&!id.startsWith('verified-');
export const validCode=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v).trim());
export function receivedPack(offer){if(offer?.kind!=='offer'||!validCode(offer.id)||!offer.payload)throw Error('Ungültiges Paketangebot.');return validatePack({...offer.payload,packId:'shared-'+offer.id})}
export const otherParty=(row,id)=>row.sender===id?row.recipient:row.sender;
const eq=(k,v)=>k+'=eq.'+encodeURIComponent(v);
const pair=(me,other)=>'or=('+['and(sender.eq.'+me+',recipient.eq.'+other+')','and(sender.eq.'+other+',recipient.eq.'+me+')'].join(',')+')';
export class Social{
 constructor(cloud){this.cloud=cloud}
 get id(){return this.cloud.user.id}
 read(table,query='select=*'){return this.cloud.rest(table+'?'+query)}
 write(table,data){return this.cloud.rest(table,{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(data)})}
 change(table,query,data){return this.cloud.rest(table+'?'+query,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(data)})}
 remove(table,query){return this.cloud.rest(table+'?'+query,{method:'DELETE',headers:{Prefer:'return=minimal'}})}
 async own(){return (await this.read('memento_social_profiles',eq('user_id',this.id)))[0]??null}
 async enable(name,avatar){return (await this.write('memento_social_profiles',{user_id:this.id,display_name:name,avatar}))[0]}
 async sync(name,avatar){return this.change('memento_social_profiles',eq('user_id',this.id),{display_name:name,avatar})}
 async disable(){return this.remove('memento_social_profiles',eq('user_id',this.id))}
 async find(code){if(!validCode(code))throw Error('Bitte den vollständigen Freundescode eingeben.');return (await this.read('memento_social_profiles',eq('code',code.trim().toLowerCase())))[0]??null}
 friends(){return this.read('memento_friends','order=created_at.desc')}
 async profiles(ids){if(!ids.length)return [];return this.read('memento_social_profiles','user_id=in.('+ids.join(',')+')&select=user_id,display_name,avatar')}
 invite(id){return this.write('memento_friends',{sender:this.id,recipient:id})}
 accept(id){return this.change('memento_friends',eq('id',id),{accepted:true})}
 unfriend(id){return this.remove('memento_friends',eq('id',id))}
 async messages(id,before=null,after=null){const cursor=after??before;return this.cloud.rpc('memento_read',{resource:'chat',ref:id,cursor_at:cursor?.created_at??null,cursor_id:cursor?.id??null,after_cursor:!!after})}
 send(id,body){body=String(body).trim();if(!body||body.length>2000)throw Error('Nachricht muss 1–2000 Zeichen enthalten.');return this.cloud.rest('memento_messages',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({sender:this.id,recipient:id,body})})}
 catalog(friendId=null){return this.cloud.rpc('memento_friend_library',{operation:'list',args:friendId?{friend_id:friendId}:{}})}
 visibility(mode=null){return this.cloud.rpc('memento_friend_library',{operation:'visibility',args:mode?{mode}:{}})}
 async importVerified(id){const r=await this.cloud.rpc('memento_catalog',{operation:'import',args:{id}}),row=await this.cloud.rpc('memento_read',{resource:'pack',ref:r.pack_id});if(!row?.data)throw Error('Paket konnte nicht geladen werden.');return validatePack(row.data)}
 async ownPacks(){return (await this.cloud.getPacks()).filter(x=>x.data&&isShareable(x.pack_id))}
 publish(p){return this.write('memento_pack_catalog',{owner:this.id,pack_id:p.pack_id,title:p.data.title,card_count:p.data.questions.length})}
 hide(packId){return this.remove('memento_pack_catalog',eq('owner',this.id)+'&'+eq('pack_id',packId))}
 exchanges(){return this.read('memento_pack_exchange','select=id,sender,recipient,kind,pack_id,title,created_at&order=created_at.desc')}
 request(p){return this.cloud.rpc('memento_friend_library',{operation:'request',args:{friend_id:p.owner,pack_id:p.pack_id}})}
 offer(id,p){if(!isShareable(p.pack_id))throw Error('Nur eigene importierte Pakete können verschickt werden.');return this.cloud.rpc('memento_offer_pack',{target_user:id,source_pack:p.pack_id})}
 dismiss(id){return this.remove('memento_pack_exchange',eq('id',id))}
 async importOffer(id){const offer=await this.cloud.rpc('memento_read',{resource:'offer',ref:id});const pack=receivedPack(offer);const existing=(await this.cloud.getPacks()).find(p=>p.pack_id===pack.packId&&p.data);if(!existing)await this.cloud.putPack(pack);await this.dismiss(id);return existing?validatePack(existing.data):pack}
}
