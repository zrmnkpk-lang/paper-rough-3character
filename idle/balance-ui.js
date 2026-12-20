'use strict';
(() => {
 const el=id=>document.getElementById(id);
 const fields=['hp','power','reach','delay','projectileSpeed'];
 const labels={hp:'生命',power:'攻击',reach:'攻击射程',delay:'配置间隔',projectileSpeed:'弹道速度'};
 const tiers={weak:'弱敌',strong:'强敌',boss:'首领'};
 const names={hero:'英雄',enemy:'敌人'};
 const collation=new Intl.Collator('zh-CN',{numeric:true});
 const scale=typeof Paper!=='undefined'?Paper.attackIntervalScale:undefined;
 function status(message,error=false){
  el('notice').textContent=message;el('notice').dataset.error=String(error);
 }
 if(typeof PaperBalance==='undefined'||typeof Paper==='undefined'||!Number.isFinite(scale)){
  status('数值资料未加载。请刷新后重试。',true);
  for(const k of ['save','reset-all','copy','auto-apply'])el(k).disabled=true;
  el('play').removeAttribute('href');el('play').setAttribute('aria-disabled','true');
  return;
 }
 const baseline=PaperBalance.baseline(Paper);
 const metadata={
  hero:Object.entries(Paper.heroes).map(([id,a])=>({id,label:a.title,sub:a.name+' · '+a.role,range:a.reach<2?'melee':a.reach===2.2?'semi':'ranged'})),
  enemy:Object.entries(Paper.enemies.cards).map(([id,a])=>({id,label:a.name,sub:'第'+(a.ch+1)+'章 · '+(a.semi?'半远程':a.far?'远程':'近战'),tier:a.tier,chapter:a.ch,range:a.semi?'semi':a.far?'ranged':'melee'}))
 };
 const byId=Object.fromEntries(Object.entries(metadata).map(([side,rows])=>[side,Object.fromEntries(rows.map(x=>[x.id,x]))]));
 const blank=()=>({hero:{},enemy:{}});
 let startError='';
 function read(){
  try{const found=PaperBalance.inspectDraft(Paper); if(found.state==='invalid')startError='旧草稿无法读取，已显示正式数值；保存新的调整后可替换。'; return found.draft;}
  catch(e){startError='无法读取浏览器草稿：'+String(e.message||e);return blank();}
 }
 let saved=read(),draft=structuredClone(saved);
 let autoSaved=PaperBalance.inspectAutoApply(),autoChoice=autoSaved??true,autoTouched=false;
 const autoBox=el('auto-apply');autoBox.checked=autoChoice;
 const invalid=new Map();
 let side='hero',sort={key:'',reverse:false},externalDirty=false;
 const opts=Array.from(document.querySelectorAll('[data-side]'));
 const sorters=Array.from(document.querySelectorAll('[data-sort]'));
 const key=(side,id,field)=>[side,id,field].join(':');
 const get=(id,field,s=side)=>draft[s][id]?.[field]??baseline[s][id][field];
 const delta=(id,field,s=side)=>get(id,field,s)!==baseline[s][id][field];
 const size=(s)=>Object.keys(draft[s]).length;
 const changed=()=>size('hero')+size('enemy');
 function fingerprint(value){
  return JSON.stringify(Object.keys(metadata).flatMap(s=>metadata[s].flatMap(({id})=>fields.map(f=>value[s][id]?.[f]??null))));
 }
 const dataDirty=()=>invalid.size>0||fingerprint(saved)!==fingerprint(draft);
 const hasSaved=()=>Object.keys(saved.hero).length+Object.keys(saved.enemy).length>0;
 const prefDirty=()=>autoTouched&&autoChoice!==autoSaved;
 const isDirty=()=>dataDirty()||prefDirty();
 function prettify(num,digits=4){return Number(num.toFixed(digits)).toString();}
 function battleInterval(n){return (Math.round(n*scale*1000)/1000).toFixed(3);}
 function refresh(){
  const dirty=isDirty(), total=changed();
  el('draft-state').textContent=invalid.size?'数值有误':dirty?'未保存':hasSaved()?'草稿已保存':'与正式版一致';
  el('draft-detail').textContent=total+' 个角色已调整 · '+(invalid.size?invalid.size+' 个输入待修正':dirty?'仅本浏览器':hasSaved()&&autoSaved?'下次打开游戏生效':hasSaved()?'仅手动试玩':'仅本浏览器');
  el('save').disabled=(!dirty&&!(hasSaved()&&autoChoice!==(autoSaved??false)))||!!invalid.size;
  el('reset-all').disabled=!total&&!invalid.size;
  el('copy').disabled=!total||!!invalid.size;
  const p=el('play');
  p.textContent=dataDirty()?'保存并试玩 ↗':total?'用草稿试玩 ↗':'用正式数值试玩 ↗';
  p.setAttribute('aria-disabled',String(!!invalid.size));
  p.title='新标签打开独立试玩，不覆盖正式进度';
 }
 function node(tag,cls,txt){
  const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;
 }
 function displayAttributes(input,record,field){
  const cellKey=key(side,record.id,field), bad=invalid.has(cellKey);
  input.dataset.change=String(delta(record.id,field));
  input.setAttribute('aria-invalid',String(bad));
  const base='线上 '+baseline[side][record.id][field];
  input.title=bad?invalid.get(cellKey).error:base;
  const hint=input.nextElementSibling;
  if(hint)hint.hidden=!delta(record.id,field)&&!bad;
 }
 function update(record,field,input,output,reset){
  const id=record.id,s=side,raw=input.value,cur=Number(raw),limits=PaperBalance.fieldLimits[field], k=key(s,id,field);
  let error='';
  if(!raw||!Number.isFinite(cur))error='请输入数字';
  else if(cur<limits.min||cur>limits.max)error='请输入 '+limits.min+' 到 '+limits.max+' 之间的值';
  else if(!PaperBalance.validate(field,cur))error='最多输入四位小数';
  if(error){
   invalid.set(k,{raw,error});
   input.setCustomValidity(error);
   status(record.label+' · '+labels[field]+'：'+error,true);
  }else{
   invalid.delete(k);input.setCustomValidity('');
   const patch=draft[s][id]??(draft[s][id]={});
   if(cur===baseline[s][id][field])delete patch[field];else patch[field]=cur;
   if(!Object.keys(patch).length)delete draft[s][id];
   if(!invalid.size)status('');
  }
  displayAttributes(input,record,field);
  if(field==='delay')output.textContent=error?'—':battleInterval(cur);
  reset.disabled=!draft[s][id]&&!fields.some(f=>invalid.has(key(s,id,f)));
  refresh();
 }
 function displayRow(record){
  const s=side,id=record.id,tr=node('tr');tr.dataset.id=id;
  const meta=node('td'),unit=node('div','unit');unit.append(node('strong','',record.label),node('small','',record.sub));
  if(record.tier)unit.append(node('span','tag',tiers[record.tier]||record.tier));
  unit.title=record.label+' · '+id;meta.append(unit);tr.append(meta);
  const interval=node('td','derived',invalid.has(key(s,id,'delay'))?'—':battleInterval(get(id,'delay')));
  interval.title='配置间隔 × '+scale.toFixed(2)+'；未计入主将与状态';
  const reset=node('button','row-reset','恢复');reset.type='button';reset.setAttribute('aria-label','恢复 '+record.label+' 的正式数值');
  reset.disabled=!draft[s][id]&&!fields.some(f=>invalid.has(key(s,id,f)));
  reset.onclick=()=>{
   delete draft[s][id];for(const f of fields)invalid.delete(key(s,id,f));render();
   status(record.label+' 已恢复正式数值。'+(isDirty()?'点「保存草稿」后生效。':''));
  };
  for(const f of fields){
   const td=node('td');
   if(f==='projectileSpeed'&&!Object.hasOwn(baseline[s][id],f)){
    td.append(node('span','unavailable','—'));tr.append(td);continue;
   }
   const input=node('input','value');
   input.type='number';input.inputMode='decimal';input.step='any';
   input.min=PaperBalance.fieldLimits[f].min;input.max=PaperBalance.fieldLimits[f].max;
   input.value=invalid.get(key(s,id,f))?.raw??get(id,f);input.dataset.field=f;
   input.setAttribute('aria-label',record.label+' '+labels[f]);
   if(invalid.has(key(s,id,f)))input.setCustomValidity(invalid.get(key(s,id,f)).error);
   td.append(input);
   if(f==='reach'||f==='projectileSpeed'){
    const hint=node('small','default-value','默认 '+(f==='reach'&&s==='hero'&&id==='gunslinger'?'全场（10）':baseline[s][id][f]));td.append(hint);
   }
   displayAttributes(input,record,f);
   input.addEventListener('input',()=>update(record,f,input,interval,reset));
   tr.append(td);
  }
  const end=node('td');end.append(reset);tr.append(interval,end);return tr;
 }
 function render(){
  const q=el('search').value.trim().toLocaleLowerCase(), ch=el('chapter').value, tier=el('tier').value, range=el('range').value;
  const list=metadata[side].filter(r=>{
   const id=r.id;
   if(q&&!(r.label+' '+r.sub+' '+id+' '+(tiers[r.tier]||'')).toLocaleLowerCase().includes(q))return false;
   if(side==='enemy'&&((ch!==''&&Number(ch)!==r.chapter)||(tier&&tier!==r.tier)))return false;
   if(range&&range!==r.range)return false;
   if(el('only-changed').checked&&!draft[side][id]&&!fields.some(f=>invalid.has(key(side,id,f))))return false;
   return true;
  });
  if(sort.key)list.sort((a,b)=>{
   let n=sort.key==='name'?collation.compare(a.label,b.label):get(a.id,sort.key==='derived'?'delay':sort.key)-get(b.id,sort.key==='derived'?'delay':sort.key);
   if(sort.key==='projectileSpeed'){
    const va=get(a.id,'projectileSpeed'),vb=get(b.id,'projectileSpeed');
    if(va===undefined&&vb!==undefined)return 1;
    if(va!==undefined&&vb===undefined)return -1;
   }
   if(!n)n=collation.compare(a.label,b.label);return sort.reverse?-n:n;
  });
  const output=el('rows');const frag=document.createDocumentFragment();
  for(const a of list)frag.append(displayRow(a));
  if(!list.length){const row=node('tr'),cell=node('td','empty','没有符合条件的角色。');cell.colSpan=8;row.append(cell);frag.append(row);}
  output.replaceChildren(frag);
  for(const id of ['chapter','tier'])el(id).closest('label').hidden=side==='hero';
  el('count').textContent=names[side]+' · 显示 '+list.length+' / '+metadata[side].length+' 位';
  for(const b of opts)b.setAttribute('aria-pressed',String(b.dataset.side===side));
  for(const b of sorters){
   const active=b.dataset.sort===sort.key, text=active?(sort.reverse?'↓':'↑'):'';
   b.querySelector('span').textContent=text;
   b.closest('th').setAttribute('aria-sort',active?(sort.reverse?'descending':'ascending'):'none');
  }
  refresh();
 }
 function save(){
  if(invalid.size){status('请先修正无效输入，再保存或试玩。',true);return false;}
  try{
   if(externalDirty&&!confirm('另一个页面更改了此浏览器的数值草稿。确定用当前修改覆盖？'))return false;
   saved=PaperBalance.writeDraft(Paper,draft);draft=structuredClone(saved);externalDirty=false;
   try{autoSaved=PaperBalance.setAutoApply(autoChoice);autoTouched=false;}catch(e){
    autoTouched=true;refresh();status('数值草稿已保存，但无法保存自动应用设置。你仍可用草稿试玩。',true);return false;
   }
   refresh();status(autoSaved&&hasSaved()?'草稿已保存。下次打开游戏会生效，当前战斗不变。':'已保存到此浏览器。正式游戏数值未改动。');return true;
  }catch(e){status('未能保存到当前浏览器：'+String(e.message||e),true);return false;}
 }
 function changeList(){
  const out=['《旅者之书：戈多雷的酒馆》基础数值变更','对比正式版；以下只涉及基础数值。'];
  for(const s of ['hero','enemy'])for(const [id,item] of Object.entries(draft[s])){
   const info=byId[s][id];if(!info)continue;
   out.push(names[s]+' '+info.label+' ('+id+')：'+fields.filter(f=>f in item).map(f=>labels[f]+' '+prettify(baseline[s][id][f])+' → '+prettify(item[f])+(f==='delay'?' 秒':f==='projectileSpeed'?' 单位/秒':'')).join('；'));
  }
  return out.join('\n');
 }
 el('copy').onclick=()=>{
  if(!changed()||invalid.size)return;
  el('copy-text').value=changeList();
  el('copy-dialog').showModal();el('copy-text').select();
 };
 el('copy-now').onclick=async()=>{
  const box=el('copy-text');box.select();
  let copied=false;
  try{await navigator.clipboard.writeText(box.value);copied=true;}
  catch{try{copied=document.execCommand('copy');}catch{}}
  if(copied){el('copy-dialog').close();status('已复制数值变更，可发给维护者审核。');}
  else{box.focus();box.select();el('copy-now').textContent='按 Ctrl/Cmd+C 复制';}
 };
 el('save').onclick=save;
 autoBox.onchange=()=>{autoChoice=autoBox.checked;autoTouched=true;refresh();};
 el('reset-all').onclick=()=>{
  if(!confirm('把英雄和敌人的全部输入恢复为正式数值？保存后会覆盖当前草稿。'))return;
  draft=blank();invalid.clear();render();status(isDirty()?'已恢复为正式数值，点「保存草稿」后生效。':'输入已恢复为正式数值。');
 };
 el('play').onclick=e=>{
  if(invalid.size||(dataDirty()&&!save())){e.preventDefault();return;}
 };
 for(const b of opts)b.onclick=()=>{side=b.dataset.side;render();};
 for(const s of ['chapter','tier','range','only-changed'])el(s).onchange=()=>render();
 el('search').oninput=()=>render();
 for(const b of sorters)b.onclick=()=>{const k=b.dataset.sort;sort={key:k,reverse:k===sort.key?!sort.reverse:false};render();};
 window.addEventListener('beforeunload',e=>{if(isDirty()){e.preventDefault();e.returnValue='';}});
 window.addEventListener('storage',e=>{
  if(e.key!==PaperBalance.key&&e.key!==PaperBalance.autoApplyKey&&e.key!==null)return;
  if(isDirty()){externalDirty=true;status('另一个页面更新了草稿。保存前会确认是否覆盖。',true);return;}
  saved=read();draft=structuredClone(saved);autoSaved=PaperBalance.inspectAutoApply();autoChoice=autoSaved??true;autoTouched=false;autoBox.checked=autoChoice;render();status('已同步此浏览器里的最新草稿。');
 });
 el('hero-count').textContent=metadata.hero.length;el('enemy-count').textContent=metadata.enemy.length;
 render();if(startError) status(startError,true);
})();
