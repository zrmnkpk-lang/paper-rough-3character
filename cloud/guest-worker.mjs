// Same-origin anonymous accounts and independently versioned cloud saves.
// Pages Functions uses the same handler as a Worker with an ASSETS binding.
const COOKIE='__Host-traveler_guest', TOKEN=/^[a-f0-9]{64}$/, PROFILE=/^[a-f0-9-]{36}$/;
const MAX_BODY=512*1024,MAX_PROFILES=8;
const KEYS=new Set(['paper-dawn/party-v1','paper-dawn/party-v1/lead-offer','paper-dawn/party-v1/squad-draft']);
const PHASES=new Set(['deploy','reward','recruit','event','end']);
const encoder=new TextEncoder();
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const fail=(code,status)=>json({error:code},status);
const now=()=>Date.now();
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
async function digest(t){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(t))),x=>x.toString(16).padStart(2,'0')).join('')}
function readToken(request){const match=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='));const t=match?.slice(COOKIE.length+1);return TOKEN.test(t||'')?t:null;}
const cookie=t=>COOKIE+'='+t+'; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict';
function sameOrigin(req){return req.headers.get('Origin')===new URL(req.url).origin}
class InputError extends Error{constructor(status,code){super(code);this.status=status}}
async function input(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''))throw new InputError(415,'json_required');
 if(Number(req.headers.get('Content-Length')||0)>MAX_BODY)throw new InputError(413,'save_too_large');
 if(!req.body)throw new InputError(400,'bad_json');
 const reader=req.body.getReader(),chunks=[];let len=0;
 for(;;){const {done,value}=await reader.read();if(done)break;len+=value.byteLength;if(len>MAX_BODY){await reader.cancel();throw new InputError(413,'save_too_large')}chunks.push(value)}
 const bytes=new Uint8Array(len);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
 try{const data=JSON.parse(new TextDecoder().decode(bytes));if(!data||Array.isArray(data)||typeof data!=='object')throw Error();return data}catch{throw new InputError(400,'bad_json')}
}
function cleanState(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw new InputError(400,'bad_state');
 const result={};
 for(const [k,v] of Object.entries(data)){
  if(!KEYS.has(k)||typeof v!=='string')throw new InputError(400,'bad_state_key');
  let p;try{p=JSON.parse(v)}catch{throw new InputError(400,'bad_state_json')}
  if(k==='paper-dawn/party-v1'&&(!p||!Number.isInteger(p.stage)||p.stage<0||p.stage>59||!PHASES.has(p.phase)||typeof p.lead!=='string'||!Array.isArray(p.party)||p.party.length<1||p.party.length>5||!p.party.every(x=>x&&typeof x.id==='string'&&Array.isArray(x.skills))||!Array.isArray(p.offer)))throw new InputError(400,'bad_campaign');
  if(k.endsWith('/lead-offer')&&(!Array.isArray(p)||p.length!==6||!p.every(x=>typeof x==='string')))throw new InputError(400,'bad_offer');
  if(k.endsWith('/squad-draft')&&(!p||!Array.isArray(p.picks)||p.picks.length>3||!p.picks.every(x=>typeof x==='string')))throw new InputError(400,'bad_draft');
  result[k]=v;
 }
 return JSON.stringify(result);
}
const metadata=p=>({id:p.id,slot:p.slot,revision:p.revision,updatedAt:p.updated_at});
const details=p=>({...metadata(p),state:JSON.parse(p.state_json)});
async function owned(db,hash,id){return db.prepare('SELECT * FROM guest_profiles WHERE device_hash=? AND id=?').bind(hash,id).first()}
async function list(db,hash){return (await db.prepare('SELECT id,slot,revision,updated_at FROM guest_profiles WHERE device_hash=? ORDER BY slot').bind(hash).all()).results}
async function createProfile(db,hash){
 const t=now();
 return db.prepare('INSERT INTO guest_profiles(id,device_hash,slot,created_at,updated_at) SELECT ?,?,COALESCE(MAX(slot),0)+1,?,? FROM guest_profiles WHERE device_hash=? HAVING COUNT(*)<? RETURNING *').bind(crypto.randomUUID(),hash,t,t,hash,MAX_PROFILES).first();
}
async function identify(db,request){const t=readToken(request);if(!t)return null;const hash=await digest(t);return await db.prepare('SELECT token_hash FROM guest_devices WHERE token_hash=?').bind(hash).first()?hash:null}
export async function guestAPI(request,env){
 const path=new URL(request.url).pathname;
 if(!['/api/guest/session','/api/guest/profiles','/api/guest/save'].includes(path))return fail('not_found',404);
 const expected=path.endsWith('/save')?'PUT':'POST';if(request.method!==expected)return fail('method_not_allowed',405);
 if(!sameOrigin(request))return fail('origin_denied',403);
 if(!env.GUEST_DB)return fail('cloud_unavailable',503);
 const db=env.GUEST_DB;
 try{
  const data=await input(request);let hash=await identify(db,request);
  if(path.endsWith('/session')){
   let setCookie; if(!hash){const t=token();hash=await digest(t);await db.prepare('INSERT INTO guest_devices(token_hash,created_at) VALUES (?,?)').bind(hash,now()).run();setCookie=cookie(t)}
   let profiles=await list(db,hash);
   if(!profiles.length){await createProfile(db,hash);profiles=await list(db,hash)}
   let selected=profiles.find(p=>p.id===data.profileId)||profiles[0];if(!selected)return fail('profile_unavailable',503);
   const profile=await owned(db,hash,selected.id);
   return json({profile:details(profile),profiles:profiles.map(metadata)},200,setCookie?{'Set-Cookie':setCookie}:{});
  }
  if(!hash)return fail('guest_session_expired',401);
  if(path.endsWith('/profiles')){
   const profile=await createProfile(db,hash);if(!profile)return fail('profile_limit',409);
   return json({profile:details(profile),profiles:(await list(db,hash)).map(metadata)},201);
  }
  if(!PROFILE.test(data.profileId||'')||!Number.isSafeInteger(data.revision)||data.revision<0)return fail('bad_save_request',400);
  const state=cleanState(data.state);
  if(encoder.encode(state).length>MAX_BODY-1024)return fail('save_too_large',413);
  const updated=await db.prepare('UPDATE guest_profiles SET state_json=?,revision=revision+1,updated_at=? WHERE id=? AND device_hash=? AND revision=? RETURNING revision,updated_at').bind(state,now(),data.profileId,hash,data.revision).first();
  if(!updated){const current=await owned(db,hash,data.profileId);return current?json({error:'revision_conflict',revision:current.revision},409):fail('profile_not_found',404)}
  return json({revision:updated.revision,updatedAt:updated.updated_at});
 }catch(error){if(error instanceof InputError)return fail(error.message,error.status);console.error('Guest storage request failed',path,error?.name||'Error');return fail('cloud_unavailable',503)}
}
export default {async fetch(request,env){const p=new URL(request.url).pathname;return p.startsWith('/api/')?guestAPI(request,env):env.ASSETS.fetch(request)}};
