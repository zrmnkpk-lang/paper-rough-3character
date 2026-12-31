'use strict';
(() => {
const $=s=>document.querySelector(s), key='paper-dawn/character-art-v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const {roster}=PaperArtCatalog;
const nameTier={weak:'弱怪',strong:'强怪',boss:'首领'};
const byId=new Map(roster.map(q=>[q.id,q]));
const assets=q=>PaperArtCatalog.assets(q.id);
const empty=()=>({schemaVersion:1,descriptions:[],feedback:[]});
const iso=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT/.test(s)&&Number.isFinite(Date.parse(s));
const assetId=s=>s===null||(typeof s==='string'&&/^[a-z0-9][a-z0-9.:_-]{0,75}$/.test(s));
function validate(x){
 if(!x||x.schemaVersion!==1||!Array.isArray(x.descriptions)||!Array.isArray(x.feedback)||x.descriptions.length>roster.length||x.feedback.length>3000)throw Error('无法读取：只支持本资产库的 v1 JSON。');
 const dt=new Set(),ft=new Set(),norm=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max;
 const descriptions=x.descriptions.map(o=>{
  if(!o||!byId.has(o.characterId)||dt.has(o.characterId)||!norm(o.text,4000)||!iso(o.updatedAt))throw Error('角色描述格式有误或重复。');
  dt.add(o.characterId);return {characterId:o.characterId,text:o.text,updatedAt:o.updatedAt};
 });
 const feedback=x.feedback.map(o=>{
  if(!o||!byId.has(o.characterId)||!assetId(o.assetId)||!norm(o.id,100)||ft.has(o.id)||!norm(o.text,4000)||!['open','done'].includes(o.status)||!iso(o.createdAt)||!iso(o.updatedAt))throw Error('批注格式有误或重复。');
  ft.add(o.id);const f={id:o.id,characterId:o.characterId,assetId:o.assetId,text:o.text,status:o.status,createdAt:o.createdAt,updatedAt:o.updatedAt};
  if(o.completion!==undefined){
   const c=o.completion;
   if(!c||o.status!=='done'||!iso(c.at)||!norm(c.changeRef,300)||!norm(c.summary,4000))throw Error('修改回写格式有误。');
   f.completion={at:c.at,changeRef:c.changeRef,summary:c.summary};
   if(c.assetIds!==undefined){
    if(!Array.isArray(c.assetIds)||c.assetIds.length>30||c.assetIds.some(id=>id===null||!assetId(id)))throw Error('修改回写资产格式有误。');
    f.completion.assetIds=[...new Set(c.assetIds)];
   }
  }
  return f;
 });
 return {schemaVersion:1,descriptions,feedback};
}
let db=empty();
const say=m=>{$('#notice').textContent=m};
function localLedger(raw=localStorage.getItem(key)){return raw===null?empty():validate(JSON.parse(raw))}
try{db=localLedger()}catch{say('未能读取此浏览器的已有批注。')}
const _bUrl=()=>new URL(window.__BOARD_URL__||location.href);let q=byId.get(_bUrl().searchParams.get('character'))||roster[0], scope=fromURL(), edit=null;
const kinds=new Set(), groups=new Set(), statuses=new Set(), scopes=new Set(scope?[scope]:[]);
const toggle=(set,id)=>set.has(id)?set.delete(id):set.add(id);
const categories={portrait:'立绘与边框',motion:'动作帧',projectile:'弹道与锚点',effect:'技能专属特效材质',skill:'技能与分镜'};
const category=a=>a.group==='skill'?'skill':a.key.startsWith('atlas.')?'motion':a.key.startsWith('projectile.')?'projectile':a.key.startsWith('vfx.')?'effect':'portrait';
const keyOf=a=>a.key??a.id;
const chip=(attr,key,label,on)=>'<button type="button" data-'+attr+'="'+esc(key)+'" aria-pressed="'+on+'">'+esc(label)+'</button>';
function fromURL(){const asset=_bUrl().searchParams.get('asset');return assets(q).some(a=>a.key===asset)?asset:null}
const date=s=>new Date(s).toLocaleString('zh-CN',{dateStyle:'short',timeStyle:'short'});
const now=()=>new Date().toISOString();
// The browser and the local Agent may both write this file. Check for intervening edits.
const maxFileSize=4*1024*1024;
const payload=data=>JSON.stringify(data,null,2)+'\n';
const fileOptions={types:[{description:'美术修改记录',accept:{'application/json':['.json']}}],excludeAcceptAllOption:true};
let boundFile=null,lastFileText=null,busy=false;
const bindButton=$('#bind-open'), createButton=$('#bind-create'),reloadButton=$('#bind-reload'),closeButton=$('#bind-close');
bindButton.hidden=typeof window.showOpenFilePicker!=='function';
createButton.hidden=typeof window.showSaveFilePicker!=='function';
function showBinding(){
 $('#file-mode').textContent=boundFile?'正在使用：'+boundFile.name:'浏览器本地记录';
 reloadButton.hidden=closeButton.hidden=!boundFile;
}
function assertFree(){
 if(busy){say('正在写入记录，请稍等。');return false}
 return true;
}
async function readFile(handle){
 const f=await handle.getFile();
 if(f.size>maxFileSize)throw Error('记录文件超过 4 MiB。');
 return f.text();
}
function retain(data,msg,authoritative=false){
 try{localStorage.setItem(key,JSON.stringify(data))}
 catch(e){if(!authoritative)throw e;msg+='（浏览器缓存未更新）'}
 db=data;say(msg);
}
async function writeBound(handle,expected,data){
 const nextText=payload(data);
 if(new Blob([nextText]).size>maxFileSize)throw Error('记录文件超过 4 MiB。请先导出归档。');
 const changed='共享文件已被更新。未覆盖现有内容，请重新读取后再保存。';
 if(await readFile(handle)!==expected)throw Error(changed);
 const w=await handle.createWritable();
 try{
  await w.write(nextText);
  if(await readFile(handle)!==expected)throw Error(changed);
  await w.close();
 }catch(e){try{await w.abort()}catch{}throw e}
 return nextText;
}
// Only merge the rows changed in this tab. Exact record comparison also
// detects external completion, status changes and removals.
const sameRecord=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function mergeLocal(base,next,latest){
 const out=empty();
 for(const [field,id,label] of [['descriptions','characterId','角色描述'],['feedback','id','批注']]){
  const before=new Map(base[field].map(v=>[v[id],v]));
  const after=new Map(next[field].map(v=>[v[id],v]));
  const current=new Map(latest[field].map(v=>[v[id],v]));
  for(const k of new Set([...before.keys(),...after.keys()])){
   if(sameRecord(before.get(k),after.get(k)))continue;
   if(!sameRecord(before.get(k),current.get(k)))
    throw Error('另一标签页已更新或删除这条'+label+'。未覆盖，输入仍在本页；请先复制草稿，再刷新核对。');
   if(after.has(k))current.set(k,after.get(k));else current.delete(k);
  }
  out[field]=[...current.values()];
 }
 return validate(out);
}
function writeLocal(base,next,msg,replace){
 const write=()=>{
  const raw=localStorage.getItem(key),latest=localLedger(raw);
  if(replace&&!sameRecord(base,latest))throw Error('另一标签页已更新记录。未覆盖，请刷新核对后再导入。');
  const then=replace?next:mergeLocal(base,next,latest);
  if(localStorage.getItem(key)!==raw)throw Error('另一标签页正在保存。未覆盖，请再试一次。');
  retain(then,msg);
 };
 const locks=navigator.locks;
 return locks?.request?locks.request(key+':write',write):write();
}
async function saved(next,msg,{replace=false}={}){
 if(!assertFree())return false;
 busy=true;try{
  const data=validate(next);
  if(boundFile){
   if(boundFile.requestPermission&&await boundFile.requestPermission({mode:'readwrite'})!=='granted')
    throw Error('没有记录文件的写入权限，可解除绑定后使用浏览器记录。');
   lastFileText=await writeBound(boundFile,lastFileText,data);
   retain(data,msg+' 已同步到记录文件。',true);
  }else await writeLocal(db,data,msg,replace);
  return true;
 }catch(e){say('没有保存：'+e.message);return false}
 finally{busy=false}
}
bindButton.onclick=async()=>{
 if(!assertFree())return;
 busy=true;try{
  const [h]=await showOpenFilePicker({...fileOptions,multiple:false});
  const raw=await readFile(h),data=validate(JSON.parse(raw.replace(/^\uFEFF/,'')));
  if((db.descriptions.length||db.feedback.length)&&payload(data)!==payload(db)
   &&!confirm('用此文件里的记录替换本页当前记录？建议先导出备份。'))return;
  boundFile=h;lastFileText=raw;retain(data,'已绑定，可和 Agent 共用此文件。',true);edit=null;showBinding();detail();
 }catch(e){if(e.name!=='AbortError')say('绑定失败：'+e.message)}
 finally{busy=false}
};
createButton.onclick=async()=>{
 if(!assertFree())return;
 busy=true;try{
  const h=await showSaveFilePicker({...fileOptions,suggestedName:'character-art-review.json'});
  const expected=await readFile(h);if(expected.trim())throw Error('此文件已有内容。请选择绑定已有文件，或换一个新文件名。');
  lastFileText=await writeBound(h,expected,db);boundFile=h;showBinding();say('已建立共享记录文件。');
 }catch(e){if(e.name!=='AbortError')say('新建失败：'+e.message)}
 finally{busy=false}
};
reloadButton.onclick=async()=>{
 if(!boundFile||!assertFree())return;
 busy=true;try{
  const raw=await readFile(boundFile),data=validate(JSON.parse(raw.replace(/^\uFEFF/,'')));
  lastFileText=raw;retain(data,'已读取共享文件的最新记录。',true);edit=null;detail();
 }catch(e){say('读取失败：'+e.message+' 可重新绑定记录文件。')}
 finally{busy=false}
};
closeButton.onclick=()=>{
 if(!assertFree())return;boundFile=lastFileText=null;showBinding();say('已解除绑定，后续记录仅保存到当前浏览器。');
};
function chars(){
 const term=$('#search').value.trim().toLowerCase(), list=roster.filter(p=>(!kinds.size||kinds.has(p.kind))&&[p.name,p.id,p.meta,p.detail].some(t=>t.toLowerCase().includes(term)));
 $('#count').textContent=list.length+' / '+roster.length+' 位角色';
 $('#characters').innerHTML=list.map(p=>'<a class="char-link" href="?character='+encodeURIComponent(p.id)+'" data-character="'+esc(p.id)+'" '+(p.id===q.id?'aria-current="page"':'')+'><span>'+esc(p.name)+'</span><small>'+esc(p.kind==='hero'?'英雄':nameTier[p.q.tier])+'</small></a>').join('')||'<div>没有匹配的角色</div>';
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind==='all'?!kinds.size:kinds.has(b.dataset.kind))));
}
const zoom=$('#skill-zoom');
let zoomTarget=null,largeSkills=false;
function revealReview(){
 const input=$('#note-text'),box=input.getBoundingClientRect();
 if(box.top<12||box.bottom>innerHeight-12)$('#review').scrollIntoView({block:'start'});
 input.focus({preventScroll:true});
}
function focusReview(asset){
 scope=asset||null;scopes.clear();if(scope)scopes.add(scope);statuses.clear();edit=null;review();revealReview();
}
function skillsFor(q){
 const library=typeof PaperSkillLibrary==='undefined'?null:PaperSkillLibrary;
 if(!library)return [];
 const aa=new Map(library.assets(q.id).map(a=>[a.id,a]));
 return library.forCharacter(q.id).map(s=>({...s,icon:aa.get(s.iconId),copyAsset:aa.get(s.copyId),overview:aa.get(s.overviewId),
  frames:s.frames.map(f=>({...aa.get(f.id),...f,alt:s.name+' · '+f.label}))}));
}
// Shared live icon path, including the separate basic-attack slot.
function publishedSkillArt(q,id){
 const slot=/^skill\.(leader|main|passive|skill|ult)\.icon$/.exec(id)?.[1];
 return slot&&typeof PaperRoleArt!=='undefined'?PaperRoleArt.url(q.id,slot):null;
}

function skillSection(q){
 const skills=skillsFor(q);
 const pathFor=s=>q.kind==='hero'?PaperSkillPreview.url(q.slug,s.slot):null;
 const playback=s=>{
  const url=pathFor(s);if(!url)return '';
  const id=s.overviewId.replaceAll('.','-')+'-playback',files=PaperSkillPreview.assets(q.slug,s.slot);
  return '<button type="button" class="skill-note skill-preview-button" data-play-skill="'+esc(url)+'" data-preview-title="'+esc(s.name)+'" aria-controls="'+esc(id)+'" aria-expanded="false">实战预览</button>'+
   (files.length?'<details class="skill-preview-assets"><summary>现役实战素材 · '+files.length+'</summary><div class="vfx-current-grid">'+files.map(f=>'<a target="_blank" rel="noopener" href="'+esc(f)+'">'+(f.endsWith('.webp')?'<img loading="lazy" decoding="async" src="'+esc(f)+'" alt="'+esc(f.split('/').pop())+'">':'')+'<small>'+esc(f==='live-vfx-alchemy.js'?'分层特效绘制源文件':f.split('/').pop())+'</small></a>').join('')+'</div></details>':'');
 };
 const playbackHost=s=>pathFor(s)?'<div hidden class="skill-playback-host" id="'+esc(s.overviewId.replaceAll('.','-'))+'-playback"></div>':'';

 if(!skills.length)return '';
 const zoomButton=a=>{
  const url=a?.id&&publishedSkillArt(q,a.id);
  return url?'<button class="skill-art-focus" type="button" data-zoom="'+esc(a.id)+'" aria-label="放大 '+esc(a.alt||a.label)+'"><img loading="lazy" decoding="async" src="'+url+'" alt="'+esc(a.alt||a.label)+'"></button>':
   '<span class="skill-art-wait">待精绘</span>';
 };
 const frameNotes=s=>'<details class="skill-review-frames"><summary>分镜批注</summary><div class="skill-frames">'+s.frames.map(f=>
  '<figure class="skill-frame" data-asset="'+esc(f.id)+'"><figcaption><span>'+esc(f.label)+'</span>'+feedback(f,'批注此帧')+
  (f.description?'<p>'+esc(f.description)+'</p>':'')+'</figcaption></figure>').join('')+'</div></details>';
 const mechanics=s=>{
  if(!s.mechanic)return '';
  const levels=(s.levels??[]).filter(v=>v.level>0);
  return '<p class="skill-mechanic"><b>机制设计</b> · '+(levels.length?'基础（Lv.0） · ':'')+esc(s.mechanic)+'</p>'+
   (levels.length?'<details class="skill-levels"><summary>查看 Lv.1–'+levels.at(-1).level+' 效果</summary>'+levels.map(v=>
    '<p><strong>Lv.'+v.level+'</strong>　'+(v.unchanged?'<span class="skill-no-change">效果同上一阶，不单独作为奖励掉落。</span>':esc(v.mechanic))+'</p>').join('')+'</details>':'');
 };
 const feedback=(a,l)=>a?.id?'<button class="skill-note" data-scope="'+esc(a.id)+'" data-jump="yes" type="button">'+esc(l)+'</button>':'';
 return '<section id="skill-section" data-asset-group="skill"'+(largeSkills?' class="skill-expanded"':'')+' aria-labelledby="skills-title"><header class="skills-header"><div><p>角色档案 / 战斗能力</p><h2 id="skills-title">角色技能</h2></div><div class="skills-header-actions"><a class="skill-standards-link" href="workbench.html#standards?section=skills" target="_blank" rel="noopener">通用出图标准 ↗</a><a class="skill-standards-link" href="index.html?balance=official&amp;skillLab=1">全英雄测试台 ↗</a><a class="skill-standards-link" href="workbench.html#vfx?hero='+esc(q.slug)+'">现役／历史特效 ↗</a></div></header>'+skills.map(s=>'<article class="skill-panel" id="'+esc(s.overview.id.replaceAll('.','-'))+'" data-asset="'+esc(s.overview.id)+'"><div class="skill-top"><div class="skill-icon"'+(s.icon?.id?' data-asset="'+esc(s.icon.id)+'"':'')+'>'+zoomButton(s.icon)+feedback(s.icon,'批注图标')+'</div><div class="skill-copy"'+(s.copyAsset?.id?' data-asset="'+esc(s.copyAsset.id)+'"':'')+'><div class="skill-class">'+esc(s.label)+' <span class="skill-status">'+(s.status==='concept'?'美术概念 · 尚未实装':q.kind==='hero'?'实战图标 · 分镜可批注':'现役机制 · 特效示意')+'</span></div><div class="skill-title-row"><h3>'+esc(s.name)+'</h3><button class="skill-overview" type="button" data-scope="'+esc(s.overview.id)+'" data-jump="yes" aria-label="批注技能：'+esc(s.label+' · '+s.name)+'">批注技能<span class="skill-review-count" hidden></span></button></div><p>'+esc(s.copy)+'</p>' +mechanics(s)+feedback(s.copyAsset,'批注文案')+playback(s)+'</div></div>'+playbackHost(s)+frameNotes(s)+'</article>').join('')+'</section>';
}
function showZoom(id){
 const target=assets(q).find(a=>keyOf(a)===id);
 const selectedUrl=target?.group==='skill'?publishedSkillArt(q,target.id):target?.url;
 if(!selectedUrl||target.kind==='anchor'||target.kind==='avatar'||target.kind==='bookmark')return;
 zoomTarget=target.id;
 $('#zoom-title').textContent=target.label;
 const image=new Image();image.id='zoom-image';image.alt=target.label;image.src=selectedUrl;
 $('#zoom-media').replaceChildren(image);
 if(target.motionKind&&target.timing?.length>1){
  const m=$('#zoom-media'),fig=document.createElement('figure'),slider=document.createElement('input'),out=document.createElement('output'),lab=document.createElement('a');
  const view=document.createElement('div');
  view.style.cssText='width:min(100%,760px);aspect-ratio:512/360;margin:0 auto;position:relative';
  fig.style.cssText='position:absolute;left:50%;bottom:6%;margin:0;width:75%;aspect-ratio:512/320;background-repeat:no-repeat;transform-origin:50% 93.75%;transform:translateX(-50%) translate(var(--rig-x,0%),var(--rig-y,0%)) scale(var(--rig-size,1))';
  view.append(fig);
  slider.type='range';slider.min='0';slider.max=String(target.timing.length-2);slider.setAttribute('aria-label','逐帧查看动作');slider.value='0';
  lab.href=target.enemyMotion?'workbench.html#motion-enemy?enemy='+encodeURIComponent(q.slug)+'&mode='+encodeURIComponent(target.motionKind):target.motionKind==='walk'?'workbench.html#motion-hero':'./?balance=official&skillLab=1&skillPreview='+encodeURIComponent(q.slug+'.'+(target.motionKind==='basic'?'main':target.motionKind));lab.textContent=target.motionKind==='walk'?' 步态播放 ↗':' 实战播放 ↗';
  const draw=()=>{const n=Number(slider.value),f=target.channelMotion?PaperEnemyMotion.channelFrame(q.slug,target.motionKind,target.timing[n]):(target.enemyMotion?PaperEnemyMotion:PaperDuo).frame(q.slug,target.motionKind,target.timing[n]);if(!f)return;const cw=f.cellWidth||512;fig.style.width=(75*cw/512)+'%';fig.style.aspectRatio=cw+'/320';PaperMotionRig.apply(fig,f.src,f.cell);fig.style.backgroundImage='url('+JSON.stringify(f.src)+')';fig.style.backgroundSize=(f.cols*100)+'% '+(f.rows*100)+'%';fig.style.backgroundPosition=(f.cols>1?100*(f.cell%f.cols)/(f.cols-1):0)+'% '+(f.rows>1?100*Math.floor(f.cell/f.cols)/(f.rows-1):0)+'%';out.textContent='第'+(n+1)+'/'+(target.timing.length-1)+'帧 · '+target.timing[n].toFixed(2)+'秒 · '+(target.phaseLabels?.[n]||'');};
  slider.oninput=draw;m.replaceChildren(view,slider,out,lab);draw();
 }
 const original=$('#zoom-original');
 original.href=selectedUrl;original.download=selectedUrl.startsWith('data:')?target.id+'.svg':'';
 original.textContent=selectedUrl.startsWith('data:')?'保存源图':'打开源图';
 zoom.showModal();$('#zoom-close').focus();
}
$('#zoom-close').onclick=()=>zoom.close();
$('#zoom-feedback').onclick=()=>{zoom.close();focusReview(zoomTarget)};
zoom.addEventListener('click',e=>{if(e.target===zoom)zoom.close()});
function detail(){
 const aa=assets(q).filter(a=>!a.legacyShared), d=db.descriptions.find(d=>d.characterId===q.id);
 const thumb=a=>a.kind==='anchor'?'<span class="library-anchor'+(a.sheet?' library-anchor-sheet':'')+'"'+(a.sheet?' style="background-image:url('+esc(a.image)+');background-size:'+(a.cols*100)+'% 100%;background-position:'+(100*a.cell/(a.cols-1))+'% 0"':'')+'>'+(a.sheet?'':'<img alt="发射位置预览" src="'+esc(a.image)+'">')+'<i aria-label="发射点" style="--anchor-x:'+Number(a.point.x)*100+'%;--anchor-y:'+Number(a.point.y)*100+'%"></i></span>':a.kind==='avatar'||a.kind==='bookmark'?PaperPortrait.miniature(q.slug,a.kind):'<img loading="lazy" decoding="async" alt="'+esc(a.label)+'" src="'+esc(a.url)+'"'+(a.fallbackUrl?' data-fallback-src="'+esc(a.fallbackUrl)+'"':'')+'>';
 const tiles=aa.filter(a=>a.group!=='skill');
 const tile=a=>{
  const area='<div class="asset-visual '+esc(a.kind)+'">';
  const visual=['anchor','avatar','bookmark'].includes(a.kind)
   ?'<a href="'+esc(a.url)+'" target="_blank" rel="noopener" title="查看源文件">'+thumb(a)+'</a>'
   :'<button class="asset-preview" type="button" data-zoom="'+esc(a.key)+'" aria-label="放大 '+esc(a.label)+'">'+thumb(a)+'</button>';
  return '<article class="asset-tile" data-asset="'+esc(a.key)+'">'+area+visual+'</div><div class="tile-foot"><div><h3>'+esc(a.label)+'</h3><small>'+esc(a.key)+(a.shared?' · 共用':'')+(a.point?' · X '+(100*a.point.x).toFixed(1)+'% / Y '+(100*a.point.y).toFixed(1)+'%':'')+'</small></div><button type="button" data-scope="'+esc(a.key)+'" data-jump="yes" aria-label="批注 '+esc(a.label)+'">批注</button></div></article>';
 };
 const present=Object.keys(categories).filter(k=>aa.some(a=>category(a)===k));
 $('#library-detail').innerHTML='<section class="character-top"><img alt="" src="'+esc(aa[0].url)+'"><div><small>'+esc(q.meta)+' · '+esc(q.id)+'</small><h2>'+esc(q.name)+'</h2><p>'+esc(q.detail)+'</p><a href="workbench.html#audio?character='+encodeURIComponent(q.id)+'">试听该角色音效 ↗</a></div><button type="button" data-open-review>批注</button></section>'+
 '<div class="workbench"><div class="asset-workspace"><div class="asset-toolbar"><strong>资产</strong><span id="asset-count" aria-live="polite"></span><div class="chips" role="group" aria-label="资产类型（可多选）">'+chip('group','all','全部',!groups.size)+Object.keys(categories).map(k=>chip('group',k,categories[k],groups.has(k))).join('')+'</div></div>'+
 '<p id="no-assets" hidden>此角色没有符合所选类型的资产。</p>'+present.filter(k=>k!=='skill').map(k=>{const list=tiles.filter(a=>category(a)===k);return '<section class="asset-group" data-asset-group="'+k+'"><h3>'+categories[k]+' <small>'+list.length+'</small></h3><div class="asset-grid">'+list.map(tile).join('')+'</div></section>'}).join('')+skillSection(q)+'</div>'+
 '<aside class="side-panel"><details class="description-box"><summary>角色美术描述</summary><form id="description"><label for="desc" class="visually-hidden">角色美术描述</label><textarea id="desc" maxlength="4000" placeholder="角色定位、风格和保留项">'+esc(d?.text)+'</textarea><button>保存描述</button>'+(d?' <small>更新于 '+esc(date(d.updatedAt))+'</small>':'')+'</form></details><section class="review-pane" id="review" aria-label="美术批注"></section></aside></div>';
 assetFilter();review();
}
function assetFilter(){
 const show=k=>!groups.size||groups.has(k);
 document.querySelectorAll('[data-asset-group]').forEach(el=>{el.hidden=!show(el.dataset.assetGroup)});
 document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group==='all'?!groups.size:groups.has(b.dataset.group))));
 const all=assets(q).filter(a=>a.kind!=='skill-overview'&&!a.legacyShared),visible=all.filter(a=>show(category(a))).length;
 $('#asset-count').textContent=visible+' / '+all.length+' 项';$('#no-assets').hidden=visible>0;
}
function setRouteAsset(){
 scope=fromURL();scopes.clear();if(scope){scopes.add(scope);if(groups.size)groups.add(category(assets(q).find(a=>a.key===scope)))}
}

function review(keepDraft=false){
 const draft=keepDraft&&$('#note-text')?{$text:$('#note-text').value,$target:$('#target').value}:null;
 const filterOpen=keepDraft&&$('#scope-options')?.open;
 const aa=assets(q), notes=db.feedback.filter(f=>f.characterId===q.id);
 const list=notes.filter(f=>(!scopes.size||scopes.has(f.assetId??'character'))&&(!statuses.size||statuses.has(f.status))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const open=notes.filter(f=>f.status==='open').length;
 const current=db.feedback.find(f=>f.id===edit&&f.characterId===q.id);
 const assetOptions=aa.filter(a=>!a.legacyShared||notes.some(n=>n.assetId===a.key)).concat(db.feedback.filter(f=>f.characterId===q.id&&f.assetId&&!aa.some(a=>a.key===f.assetId)).map(f=>({key:f.assetId,label:'已下架：'+f.assetId})));
 const options=[...new Map(assetOptions.map(a=>[a.key,a])).values()];
 const scopeLabel=scopes.size?' · 已选 '+scopes.size+' 项':' · 全部';
 const selected=current?current.assetId:scope;
 $('#review').innerHTML='<header class="review-head"><h3>美术批注</h3><small>'+notes.length+' 条</small></header>'+
 '<div class="chips" role="group" aria-label="批注状态（可多选）">'+chip('status','all','全部',!statuses.size)+chip('status','open','待修改 '+open,statuses.has('open'))+chip('status','done','已修改 '+(notes.length-open),statuses.has('done'))+'</div>'+
 '<details id="scope-options"'+(filterOpen?' open':'')+'><summary>筛选批注范围'+scopeLabel+'</summary><div class="scope chips" role="group" aria-label="批注范围（可多选）">'+chip('scope','','全部范围',!scopes.size)+chip('scope','character','整个角色',scopes.has('character'))+options.map(a=>chip('scope',a.key,a.label,scopes.has(a.key))).join('')+'</div></details>'+
 '<form id="feedback-form"><label for="target">批注对象</label><select id="target"><option value="">整个角色</option>'+options.filter(a=>!a.legacyShared||current?.assetId===a.key).map(a=>'<option value="'+esc(a.key)+'" '+(selected===a.key?'selected':'')+'>'+esc(a.label)+'</option>').join('')+'</select><label for="note-text" class="visually-hidden">批注内容</label><textarea id="note-text" required maxlength="4000" placeholder="写下要改什么、保留什么">'+esc(current?.text)+'</textarea><button type="submit">'+(current?'保存修改':'添加批注')+'</button>'+(current?' <button type="button" data-note="cancel">取消编辑</button>':'')+'</form>'+
 '<div class="review-notes">'+(list.length?list.map(f=>'<article class="note" data-status="'+f.status+'"><div class="note-title"><span class="state">'+(f.status==='open'?'待修改':'已修改')+'</span> <small>'+esc(options.find(a=>a.key===f.assetId)?.label||(f.assetId??'整个角色'))+'</small></div><p>'+esc(f.text)+'</p><small>更新于 '+esc(date(f.updatedAt))+'</small>'+(f.completion?'<p class="completion">'+esc(f.completion.summary)+' · '+esc(f.completion.changeRef)+' · '+esc(date(f.completion.at))+(f.completion.assetIds?.length?' · '+esc(f.completion.assetIds.join('、')):'')+'</p>':'')+'<div class="note-actions"><button data-note="edit" data-id="'+esc(f.id)+'">编辑</button><button data-note="toggle" data-id="'+esc(f.id)+'">'+(f.status==='open'?'标记已修改':'重开批注')+'</button><button data-note="delete" data-id="'+esc(f.id)+'">删除</button></div></article>').join(''):'<p class="no-notes">'+(notes.length?'没有符合筛选的批注。':'还没有批注。点击资产旁的「批注」可直接选中它。')+'</p>')+'</div>';
 if(draft){$('#note-text').value=draft.$text;$('#target').value=draft.$target}
 const chosen=$('#target').value;
 document.querySelectorAll('.skill-overview').forEach(b=>{
  const n=notes.filter(f=>f.assetId===b.dataset.scope).length,badge=b.querySelector('.skill-review-count');
  badge.hidden=n===0;badge.textContent=n;badge.title=n+' 条整招批注';
 });
 document.querySelectorAll('[data-asset]').forEach(el=>el.classList.toggle('review-target',el.dataset.asset===chosen));
}
function restoreFilterFocus(attr,value){document.querySelector('#review [data-'+attr+'="'+CSS.escape(value)+'"]')?.focus({preventScroll:true})}

$('#characters').onclick=e=>{const a=e.target.closest('[data-character]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();q=byId.get(a.dataset.character);scope=edit=null;scopes.clear();if(window.__BOARD_PUSH__)window.__BOARD_PUSH__(a.getAttribute('href'));else history.pushState(null,'',a.href);chars();detail();$('.roster-pane').classList.remove('roster-open');$('#roster-toggle').setAttribute('aria-expanded','false');$('.character-top').scrollIntoView({block:'start'});};
addEventListener('popstate',()=>{q=byId.get(_bUrl().searchParams.get('character'))||roster[0];setRouteAsset();edit=null;chars();detail()});
$('#search').oninput=chars;$('.kind').onclick=e=>{if(e.target.dataset.kind){const f=e.target.dataset.kind;if(f==='all')kinds.clear();else toggle(kinds,f);chars()}};
$('#roster-toggle').onclick=e=>{e.target.setAttribute('aria-expanded',String($('.roster-pane').classList.toggle('roster-open')))};
$('#library-detail').onclick=async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.playSkill){
  const host=document.getElementById(b.getAttribute('aria-controls')),closing=!host.hidden;
  for(const el of document.querySelectorAll('.skill-playback-host:not([hidden])')){
   el.hidden=true;el.replaceChildren();
   const control=document.querySelector('[aria-controls="'+el.id+'"]');
   control.setAttribute('aria-expanded','false');control.textContent='实战预览';
  }
  if(!closing){
   const frame=document.createElement('iframe');
   frame.title=b.dataset.previewTitle+' · 实战预览';frame.src=b.dataset.playSkill;
   host.append(frame);host.hidden=false;b.setAttribute('aria-expanded','true');b.textContent='关闭预览';
  }
  return;
 }
 if(b.hasAttribute('data-open-review')){revealReview();return}
 if(b.dataset.group){if(b.dataset.group==='all')groups.clear();else toggle(groups,b.dataset.group);assetFilter();return}
 if(b.dataset.status){if(b.dataset.status==='all')statuses.clear();else toggle(statuses,b.dataset.status);review(true);restoreFilterFocus('status',b.dataset.status);return}
 if(b.hasAttribute('data-skill-expand')){
  largeSkills=!largeSkills;$('#skill-section').classList.toggle('skill-expanded',largeSkills);
  b.setAttribute('aria-pressed',String(largeSkills));return
 }
 if(b.dataset.zoom){showZoom(b.dataset.zoom);return}
 if(b.dataset.scope!==undefined){if(b.dataset.jump)focusReview(b.dataset.scope);else{if(!b.dataset.scope)scopes.clear();else toggle(scopes,b.dataset.scope);review(true);restoreFilterFocus('scope',b.dataset.scope)}return}
 const f=db.feedback.find(f=>f.id===b.dataset.id&&f.characterId===q.id);
 const action=b.dataset.note;if(action==='cancel'){edit=null;review();return}if(!f)return;
 if(action==='edit'){edit=f.id;review();$('#note-text').focus();return}
 const next=structuredClone(db),i=next.feedback.findIndex(n=>n.id===f.id), n=next.feedback[i];
 if(action==='delete'){if(!confirm('删除这条批注？此操作无法撤销。'))return;next.feedback.splice(i,1)}
 else if(action==='toggle'){n.status=n.status==='open'?'done':'open';n.updatedAt=now();delete n.completion}
 else return;
 if(await saved(next,'已更新批注。')){edit=null;review()}
};
$('#library-detail').onchange=e=>{if(e.target.id==='target')document.querySelectorAll('[data-asset]').forEach(el=>el.classList.toggle('review-target',el.dataset.asset===e.target.value))};
$('#library-detail').onsubmit=async e=>{
 e.preventDefault();
 const next=structuredClone(db), t=now();
 if(e.target.id==='description'){
  const text=$('#desc').value.trim();
  next.descriptions=next.descriptions.filter(d=>d.characterId!==q.id);
  if(text)next.descriptions.push({characterId:q.id,text,updatedAt:t});
  if(await saved(next,text?'角色描述已保存。':'已清除角色描述。'))detail();
 }else if(e.target.id==='feedback-form'){
  const text=$('#note-text').value.trim();if(!text){say('请输入批注内容。');return}
  const id=$('#target').value||null, prior=next.feedback.find(n=>n.id===edit&&n.characterId===q.id);
  if(prior){
   if(prior.text!==text||prior.assetId!==id){prior.text=text;prior.assetId=id;prior.updatedAt=t;prior.status='open';delete prior.completion}
  }else next.feedback.push({id:globalThis.crypto?.randomUUID?.()??'note-'+Date.now()+'-'+Math.random().toString(36).slice(2),characterId:q.id,assetId:id,text,status:'open',createdAt:t,updatedAt:t});
  if(await saved(next,'批注已保存。')){edit=null;if(scope!==null){scopes.delete(scope);scope=id;if(id)scopes.add(id)}review()}
 }
};
$('#export').onclick=()=>{
 try{
  const data=boundFile?db:localLedger();
  const u=URL.createObjectURL(new Blob([payload(data)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='character-art-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);say('已导出当前浏览器的完整批注。');
 }catch(e){say('导出失败：'+e.message)}
};
$('#import').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>maxFileSize)throw Error('文件太大。');
  const data=validate(JSON.parse(await f.text()));
  if(!confirm('导入 '+data.descriptions.length+' 条角色描述和 '+data.feedback.length+' 条批注，'+(boundFile?'替换共享记录文件和本浏览器记录？':'替换本浏览器现有记录？')+'建议先导出备份。'))return;
  if(await saved(data,'已导入批注。',{replace:true})){edit=null;detail()}
 }catch(e){say('导入失败：'+e.message)}
};
chars();detail();if(scope)requestAnimationFrame(()=>{const t=document.querySelector('[data-asset="'+CSS.escape(scope)+'"]');const d=t?.closest('.skill-review-frames');if(d)d.open=true;t?.scrollIntoView({block:'center'})});
})();

// Reuse the archived projectile only if a material thumbnail cannot load.
document.addEventListener('error', event=>{
 const img=event.target;
 if(!(img instanceof HTMLImageElement)||!img.dataset.fallbackSrc)return;
 const fallback=img.dataset.fallbackSrc;
 delete img.dataset.fallbackSrc;
 img.src=fallback;
},true);

const _bHash=window.__BOARD_HASH__||location.hash;if(/^#skill-(leader|main|passive|skill|ult)-overview$/.test(_bHash))requestAnimationFrame(()=>document.getElementById(_bHash.slice(1))?.scrollIntoView({block:'start'}));
