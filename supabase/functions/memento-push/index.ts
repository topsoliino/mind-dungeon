import webpush from "npm:web-push@3.6.7";
const reply=(status:number,body:object)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const endpointOk=(s:string)=>/^https:\/\/(?:web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com)\/[A-Za-z0-9_~./%+=:-]+$/.test(s)&&s.length<=2048&&!/\/\.\.?($|\/)/.test(s);
const titles:Record<string,string>={daily:"Deine Frage des Tages",due:"Zeit zum Wiederholen",streak:"Deine Lernserie",league:"Neue Wochenliga",friends:"Neuigkeiten von Freunden",test:"Hallo von Memento!"};
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply(405,{error:"Method not allowed"});
 const token=req.headers.get("x-memento-dispatch")??"";
 if(!/^[a-f0-9-]{72}$/.test(token))return reply(403,{error:"Forbidden"});
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return reply(503,{error:"Server configuration unavailable"});
 async function rpc(operation:string,args:object={}){
  const res=await fetch(url+"/rest/v1/rpc/memento_push_worker",{method:"POST",headers:{apikey:key!,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({operation,dispatch_token:token,args}),signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw new Error("RPC_"+res.status);return await res.json();
 }
 try{
  let config=await rpc("config");
  if(!config.public_key){const pair=webpush.generateVAPIDKeys();await rpc("init",{public_key:pair.publicKey,private_key:pair.privateKey});config=await rpc("config");}
  if(!config.public_key||!config.private_key)return reply(503,{error:"Key initialization failed"});
  if(req.headers.get("x-memento-self-test")==="crypto"){
   const pair=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
   const encode=(v:Uint8Array)=>btoa(String.fromCharCode(...v)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
   const p256dh=encode(new Uint8Array(await crypto.subtle.exportKey("raw",pair.publicKey))),auth=encode(crypto.getRandomValues(new Uint8Array(16)));
   const details=webpush.generateRequestDetails({endpoint:"https://web.push.apple.com/memento-crypto-self-test",keys:{p256dh,auth}},"Memento encryption test",{TTL:60,vapidDetails:{subject:"https://topsoliino.github.io/mind-dungeon/beta/",publicKey:config.public_key,privateKey:config.private_key},contentEncoding:"aes128gcm"});
   return reply(200,{encryption:!!details.body&&details.body.length>32,networkSent:false});
  }
  const jobs=await rpc("claim");let sent=0,failed=0,expired=0;
  async function send(j:any){
   try{
    if(!endpointOk(j.endpoint)||!Object.hasOwn(titles,j.kind))throw new Error("Invalid job");
    const payload=JSON.stringify({kind:j.kind,title:titles[j.kind],body:String(j.body).slice(0,240),day:j.day});
    const details=webpush.generateRequestDetails({endpoint:j.endpoint,keys:j.keys},payload,{TTL:j.kind==="friends"?3600:21600,urgency:"normal",topic:"memento-"+j.kind,vapidDetails:{subject:"https://topsoliino.github.io/mind-dungeon/beta/",publicKey:config.public_key,privateKey:config.private_key},contentEncoding:"aes128gcm"});
    // Use native fetch with a hard timeout and no redirects; never log endpoint, keys or body.
    const res=await fetch(details.endpoint,{method:"POST",headers:details.headers,body:details.body,redirect:"error",signal:AbortSignal.timeout(6000)});
    await res.body?.cancel();
    if(res.status===404||res.status===410){await rpc("expired",{id:j.id,endpoint:j.endpoint});expired++}
    else if(res.ok)sent++;else failed++;
   }catch{failed++}
  }
  for(let i=0;i<jobs.length;i+=10)await Promise.all(jobs.slice(i,i+10).map(send));
  console.log(JSON.stringify({claimed:jobs.length,sent,failed,expired}));return reply(200,{claimed:jobs.length,sent,failed,expired});
 }catch(e){const code=e instanceof Error?e.message:"";return reply(code==="RPC_403"||code==="RPC_401"?403:500,{error:"Dispatch failed"});}
});
