'use strict';
// Included only in the official build. The regular HTML remains offline/local.
(function(){
 const KEY='paper-dawn/party-v1',SELECTED='paper-cloud/selected-v1';
 const allowed=new Set([KEY,KEY+'/lead-offer',KEY+'/squad-draft']);
 let profile=null,profiles=[],state={},revision=0,serial=0,acked=0,conflict=false,flight=null,scheduled=0,retry=0,status='synced',dialogRoot=null;
 const en=()=>typeof PaperI18n!=='undefined'?PaperI18n.isEn():document.documentElement.lang==='en';
 const label=(zh,english)=>en()?english:zh;
 const read=(k)=>{try{return localStorage.getItem(k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 const remove=k=>{try{localStorage.removeItem(k)}catch{}};
 const journalKey=()=>profile?'paper-cloud/pending-v1/'+profile.id:null;
 const equal=(a,b)=>[...allowed].every(k=>(a[k]??null)===(b[k]??null));
 const getJournal=()=>{try{return JSON.parse(read(journalKey())||'null')}catch{return null}};
 const uiStatus=()=>({synced:label('已同步','Synced'),saving:label('同步中…','Syncing…'),offline:label('云同步暂不可用，进度已保留在本浏览器待同步','Cloud sync unavailable; pending progress retained in this browser'),conflict:label('另一页面更新了云存档，已停止覆盖','A newer cloud save exists; overwrites stopped'),storage:label('浏览器无法保存待同步副本，请保持此页打开','Local pending storage unavailable; keep this page open')}[status]||status);
 function showStatus(next){
  status=next;
  const current=dialogRoot?.querySelector('#guest-save-state');if(current)current.textContent=uiStatus();
  const notice=document.querySelector('#guest-sync-warning');
  if(next==='synced'||next==='saving'){notice?.remove();return}
  const el=notice||document.createElement('button');if(!notice){el.id='guest-sync-warning';el.type='button';el.className='guest-sync-warning';el.onclick=()=>{document.querySelector('[data-cmd=settings]')?.click();setTimeout(()=>document.querySelector('[data-cmd=guest-account]')?.click(),0)};document.body.append(el)}
  el.textContent=uiStatus();
 }
 function journal(){if(!profile)return false;return write(journalKey(),JSON.stringify({revision,state}))}
 async function request(path,method,body){
  const res=await fetch('/api/guest/'+path,{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
  let data;try{data=await res.json()}catch{throw Error('unavailable')}
  if(!res.ok){const err=Error(data.error||'unavailable');err.status=res.status;throw err}return data;
 }
 function plan(delay=350){clearTimeout(scheduled);if(!conflict)scheduled=setTimeout(()=>{void flush()},delay)}
 function change(k,v){
  if(!allowed.has(k))throw Error('Unknown cloud save field');
  if(conflict)throw Error('Resolve cloud save conflict before writing');
  if((state[k]??null)===v)return;
  if(v===null)delete state[k];else state[k]=v;
  serial++;if(!journal())showStatus('storage');
  if(!conflict)plan();
 }
 async function flush(){
  if(conflict)return false;
  if(flight)return flight;
  if(serial===acked)return true;
  clearTimeout(scheduled);
  flight=(async()=>{
   while(serial!==acked&&!conflict){
    const version=serial,snapshot={...state},baseRev=revision;showStatus('saving');
    try{
     const res=await request('save','PUT',{profileId:profile.id,revision:baseRev,state:snapshot});
     revision=res.revision;profile.revision=revision;acked=version;retry=0;
     if(serial===acked)remove(journalKey());else journal();
    }catch(error){
     if(error.status===409){conflict=true;showStatus('conflict');journal();return false}
     showStatus(journal()?'offline':'storage');retry=Math.min(5,retry+1);plan(1000*2**retry);return false;
    }
   }
   showStatus('synced');return true;
  })();
  try{return await flight}finally{flight=null}
 }
 function storage(which){
  if(which==='sessionStorage'){
   const prefix='paper-cloud/session/'+profile.id+'/';
   const cache=new Map();return {getItem:k=>{try{return sessionStorage.getItem(prefix+k)}catch{return cache.get(k)??null}},setItem:(k,v)=>{try{sessionStorage.setItem(prefix+k,v)}catch{cache.set(k,String(v))}},removeItem:k=>{try{sessionStorage.removeItem(prefix+k)}catch{cache.delete(k)}}};
  }
  return {getItem:k=>state[k]??null,setItem:(k,v)=>change(k,String(v)),removeItem:k=>change(k,null)};
 }
 function exportPending(){
  const pending=conflict?getJournal():null,data={guest:profile.id,revision:pending?.revision??revision,state:pending?.state??state};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='traveler-save-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const name=p=>label('旅者 '+p.slot,'Traveler '+p.slot);
 function settingsMarkup(){return '<button type="button" class="settings-shortcut guest-account-link" data-cmd="guest-account">☷ '+label('游客账户','Guest account')+' · '+name(profile)+'<span aria-hidden="true">›</span></button>'}
 function open(dialog,popup){
  dialogRoot=dialog;const rows=profiles.map(p=>'<button type="button" class="guest-profile-row'+(p.id===profile.id?' selected':'')+'" data-profile-id="'+p.id+'" '+(p.id===profile.id?'disabled':'')+'><span>'+name(p)+'</span><small>'+(p.id===profile.id?label('当前账户','Current guest'):label('切换','Switch'))+'</small></button>').join('');
  popup('<section class="guest-account-panel"><h2>'+label('游客账户','Guest accounts')+'</h2><p>'+label('每位旅者拥有独立的云存档。此浏览器可创建和切换账户，无需注册。','Each traveler has a separate cloud save. Create or switch guests in this browser without signing in.')+'</p><p id="guest-save-state" role="status">'+uiStatus()+'</p><div class="guest-profile-list">'+rows+'</div><button type="button" id="guest-create" '+(profiles.length>=8?'disabled':'')+'>'+label('＋ 新建旅者','＋ New traveler')+'</button><button type="button" id="guest-backup">'+label('备份当前进度','Download current save')+'</button>'+(conflict?'<button type="button" id="guest-cloud-latest">'+label('放弃待同步副本并读取最新云档','Discard pending copy and load cloud save')+'</button>':'')+'<p class="guest-note">'+label('游客身份由本浏览器的私密凭证识别；清除 Cookie 或更换设备会创建新身份。暂不支持跨设备恢复。','Guest identity is tied to this browser’s private cookie. Clearing cookies or changing devices creates a new identity; cross-device recovery is not enabled yet.')+'</p><button type="button" class="settings-action settings-back" data-cmd="settings">'+label('返回设置','Back to settings')+'</button></section>','','settings');
  const report=message=>{const el=dialog.querySelector('#guest-save-state');if(el)el.textContent=message};
  async function switchTo(id){if(!await flush()){report(uiStatus());return}write(SELECTED,id);location.reload()}
  dialog.querySelectorAll('[data-profile-id]').forEach(btn=>btn.addEventListener('click',()=>void switchTo(btn.dataset.profileId)));
  dialog.querySelector('#guest-create').onclick=async()=>{const btn=dialog.querySelector('#guest-create');btn.disabled=true;try{if(!await flush())throw Error(uiStatus());const result=await request('profiles','POST',{});write(SELECTED,result.profile.id);location.reload()}catch(error){report(label('新建失败，请稍后重试','Could not create a guest; please retry'));btn.disabled=false}};
  dialog.querySelector('#guest-backup').onclick=exportPending;
  const discard=dialog.querySelector('#guest-cloud-latest');if(discard)discard.onclick=()=>{if(confirm(label('确定放弃本地待同步副本？建议先下载备份。','Discard the pending copy? Download a backup first.'))){remove(journalKey());conflict=false;serial=acked;location.reload()}};
 }
 async function start(appSource){
  const root=document.querySelector('#app');root.innerHTML='<section class="guest-boot"><h2>'+label('正在读取旅者账户…','Loading your traveler…')+'</h2></section>';
  try{
   const data=await request('session','POST',{profileId:read(SELECTED)});
   profile=data.profile;profiles=data.profiles;state={...profile.state};revision=profile.revision;write(SELECTED,profile.id);
   const pending=getJournal();if(pending?.state&&Number.isSafeInteger(pending.revision)){
    if(equal(pending.state,state))remove(journalKey());
    else if(pending.revision===revision){state={...pending.state};serial=1;plan(100)}
    else{conflict=true;showStatus('conflict')}
   }
   const script=document.createElement('script');script.src=appSource;script.onerror=()=>{root.textContent=label('游戏加载失败，请刷新。','Game failed to load. Refresh to retry.')};document.body.append(script);
  }catch(error){
   root.innerHTML='<section class="guest-boot"><h2>'+label('暂时无法连接云存档','Cloud saves unavailable')+'</h2><p>'+label('请检查网络并重试。正式版不会退回开发存档或混用其它账户。','Please check your connection and retry. The official version never falls back to development saves.')+'</p><button type="button" id="guest-retry">'+label('重新连接','Retry')+'</button></section>';
   root.querySelector('#guest-retry').onclick=()=>void start(appSource);
  }
 }
 window.addEventListener('online',()=>{if(profile&&!conflict)void flush()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&profile&&!conflict)void flush()});
 window.addEventListener('beforeunload',e=>{if(serial!==acked&&!conflict){e.preventDefault();e.returnValue=''}});
 window.PaperGuest=Object.freeze({isProduction:true,start,storage,settingsMarkup,open,flush,profile:()=>profile?.id,saveNote:()=>label('进度自动同步到当前游客账户。','Progress syncs automatically to your current guest account.')});
})();
