const KEY='memento-auth-v1', OLD='mind-dungeon-beta-auth-v1';
export class ApiError extends Error{constructor(message,status){super(message);this.status=status;}}
export class Cloud {
 constructor(config,storage=localStorage){this.config=config;this.storage=storage;this.session=null;this.refreshing=null;try{this.session=JSON.parse(storage.getItem(KEY)||storage.getItem(OLD)||'null')}catch{}}
 get user(){return this.session?.user??null}
 async request(path,options={},token=null){const r=await fetch(this.config.url+path,{...options,headers:{apikey:this.config.publishableKey,...(token?{Authorization:'Bearer '+token}:{}),...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});const t=await r.text();let data=null;try{data=t?JSON.parse(t):null}catch{}if(!r.ok)throw new ApiError(data?.msg||data?.message||data?.error_description||('Verbindungsfehler '+r.status),r.status);return data}
 setSession(data){this.session={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Date.now()+Number(data.expires_in||3600)*1000,user:data.user??this.user};this.storage.setItem(KEY,JSON.stringify(this.session));this.storage.removeItem(OLD)}
 clear(){this.session=null;this.storage.removeItem(KEY);this.storage.removeItem(OLD)}
 async refresh(){if(!this.session?.refresh_token)throw new ApiError('Bitte anmelden.',401);if(!this.refreshing)this.refreshing=(async()=>{try{this.setSession(await this.request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:this.session.refresh_token})}))}catch(e){if([400,401,403].includes(e.status))this.clear();throw e}finally{this.refreshing=null}})();await this.refreshing}
 async token(){if(!this.session)throw new ApiError('Bitte anmelden.',401);if(Date.now()>this.session.expires_at-60000)await this.refresh();return this.session.access_token}
 async restore(){const hash=new URLSearchParams(location.hash.slice(1));if(hash.has('access_token')&&hash.has('refresh_token')){this.setSession(Object.fromEntries(hash));history.replaceState(null,'',location.pathname+location.search)}if(!this.session)return null;try{const u=await this.request('/auth/v1/user',{},await this.token());this.session.user=u;this.storage.setItem(KEY,JSON.stringify(this.session));this.storage.removeItem(OLD);return u}catch(e){if(e.status===401){this.clear();return null}throw e}}
 async login(email,password){this.setSession(await this.request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})}));return this.user}
 async register(email,password){const data=await this.request('/auth/v1/signup?redirect_to='+encodeURIComponent(location.origin+location.pathname),{method:'POST',body:JSON.stringify({email,password})});if(data.access_token)this.setSession(data);return !!data.access_token}
 async logout(){try{if(this.session)await this.request('/auth/v1/logout',{method:'POST'},await this.token())}finally{this.clear()}}
 async rest(path,options={}){return this.request('/rest/v1/'+path,options,await this.token())}
 own(){return 'user_id=eq.'+encodeURIComponent(this.user.id)}
 async getSave(){return (await this.rest('memento_saves?select=*&'+this.own()))[0]??null}
 async createSave(payload){const rows=await this.rest('memento_saves',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({...payload,user_id:this.user.id})});return rows[0]}
 async updateSave(previous,patch){const rows=await this.rest('memento_saves?'+this.own()+'&updated_at=eq.'+encodeURIComponent(previous.updated_at),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({...patch,updated_at:new Date().toISOString()})});if(rows.length!==1)throw new ApiError('Der Spielstand wurde auf einem anderen Gerät geändert. Bitte neu laden.',409);return rows[0]}
 async getPacks(){return this.rest('question_packs?select=pack_id,data&'+this.own())}
 async putPack(pack){await this.rest('question_packs?on_conflict=user_id,pack_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:this.user.id,pack_id:pack.packId,data:pack})})}
}