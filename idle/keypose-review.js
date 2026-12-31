'use strict';
(()=>{
const heroNames={paladin:'圣骑士',warden:'夜巡者',hunter:'星弦猎手',ember:'烬火祭司',gunslinger:'火枪手',axeman:'巨斧手',frostmage:'冰法师',cleric:'神官',swordsman:'剑客',druid:'德鲁伊',bard:'吟游诗人',nightwatch:'守夜人',captain:'船长',alchemist:'炼金学徒',blossom:'花仙子',witchdoctor:'巫医',tinkerer:'巧匠',stormcaller:'飓风术士'};
const aliases={blossom:'小花仙 小精灵 花仙'};
const bossIds=Object.values(PaperEnemies.cards).filter(q=>q.tier==='boss').map(q=>q.id),host=document.getElementById('cards'),el=id=>document.getElementById(id),cache=new Map();
const stages=['Idle · 常态参照','A · 刚启动','B · 最大特征','C · 接近待机'];let side='hero',kind='basic',dir=1,guide=true,views=[],shown=new Set(),observer=null,detail=null;
const data=window.PaperMotionKeys||{},q=new URL(window.__BOARD_URL__||location.href).searchParams;
if(['boss','enemy'].includes(q.get('side')))side=q.get('side');if(['basic','skill','ult'].includes(q.get('kind')))kind=q.get('kind');if(q.get('hero'))el('search').value=q.get('hero');
const name=id=>heroNames[id]||PaperEnemies.cards[id]?.name||id;
// Keep the design master and runtime atlas on the same per-action art revision.
const assetUrl=src=>/^assets\/keys\/(?:bard|tinkerer)-(?:basic|skill|ult)\.webp$/.test(src)?src+'?v=abc20261229b':/^assets\/keys\/(?:(?:axeman|gunslinger)-(?:basic|skill|ult)|(?:druid|nightwatch|blossom)-(?:skill|ult))\.webp$/.test(src)?src+'?v=abc20261229':/^assets\/keys\/(?:frostmage|hunter|warden)-(?:basic|skill|ult)\.webp$/.test(src)?src+'?v=abc20261228':src;
const load=src=>{src=assetUrl(src);if(cache.has(src))return cache.get(src);const im=new Image();const item={im,ready:false};cache.set(src,item);im.onload=()=>{item.ready=true;render()};im.onerror=()=>{item.error=true;render()};im.src=src;return item;};
function draw(canvas,id,row,i){if(!canvas)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,640,320);ctx.save();ctx.translate(320,300);ctx.scale(dir,1);
if(i===0){
 if(heroNames[id]){const st=load('assets/heroes/'+id+'-motion.webp?e1');if(st.ready)ctx.drawImage(st.im,1024,0,512,320,-256,-300,512,320)}
 else{const card=PaperEnemies.cards[id],st=load(PaperEnemies.sprite(card)),h=data[id]?.neutralHeight||224;if(st.ready){const w=st.im.naturalWidth/st.im.naturalHeight*h;ctx.drawImage(st.im,-w/2,-h,w,h)}}
}else if(row&&!row.blocked){
 const region=row.frames?.[i-1];
 if(region){const st=load(region.src);if(st.ready)ctx.drawImage(st.im,region.sx,region.sy||0,region.w,region.h||320,-region.w/2,-300,region.w,region.h||320);}
 else if(row.file){const st=load(row.file),cw=row.cellWidth||512,ch=row.cellHeight||320;if(st.ready)ctx.drawImage(st.im,(i-1)*cw,0,cw,ch,-cw/2,-300,cw,ch);}
}
ctx.restore();if(guide){ctx.strokeStyle='#d9b677b0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,300.5);ctx.lineTo(640,300.5);ctx.moveTo(320.5,292);ctx.lineTo(320.5,308);ctx.stroke();ctx.strokeStyle='#bba16a33';ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(320.5,0);ctx.lineTo(320.5,320);ctx.stroke();ctx.setLineDash([])}
}
function render(){for(const v of views){if(!shown.has(v.id))continue;v.canvases.forEach((c,i)=>draw(c,v.id,v.row,i));}if(detail){draw(el('detail').querySelector('canvas'),detail.id,detail.row,detail.i);}}
function openPose(id,row,i){detail={id,row,i};el('detail-title').textContent=name(id)+' · '+(row?.productionExempt&&i?'历史参考 · ':'')+stages[i];el('detail-note').textContent=i?row?.labels?.[i-1]||'待绘制':'现役待机原图，比例参照';el('detail').showModal();render()}
function layout(){observer?.disconnect();host.replaceChildren();shown.clear();views=[];const search=el('search').value.trim().toLowerCase(),all=side==='hero'?Object.keys(heroNames):side==='boss'?bossIds:Object.keys(PaperEnemies.cards).filter(i=>!bossIds.includes(i));
const ids=all.filter(id=>(name(id)+' '+id+' '+(aliases[id]||'')).toLowerCase().includes(search));let counts={implemented:0,pending:0,new:0,reference:0,review:0,special:0};for(const id of ids){const r=data[id]?.actions?.[kind];counts[r?.runtimeStatus==='implemented'?'implemented':'pending']++;if(r?.productionExempt)counts.special++;else if(['new','reference','review'].includes(r?.status))counts[r.status]++;}el('count').textContent='已实装 '+counts.implemented+' · 待完成 '+counts.pending+' ｜ 新绘关键帧 '+counts.new+' · 复用关键帧 '+counts.reference+' · 专属演出 '+counts.special+(counts.review?' · 待修关键帧 '+counts.review:'');
for(const id of ids){const row=data[id]?.actions?.[kind],done=!!((row?.file||row?.frames?.length)&&!row.blocked);const card=document.createElement('article');card.className='card';card.dataset.id=id;card.innerHTML='<div class="title"><div><strong></strong> <small></small></div><span class="badge"></span></div><div class="panels"></div><div class="note"><span></span></div>';card.querySelector('strong').textContent=name(id);card.querySelector('strong').className=side==='hero'?'hero':'boss';card.querySelector('small').textContent=id;const badge=card.querySelector('.badge');badge.classList.add(row?.status||'missing');badge.textContent=!done?'未完成 · 保留现役动作':row.designApproval==='revision_redrawn'?'批注已重绘 · 1张新绘':row.designApproval==='revision_requested'?'批注待重绘 · 临时参考':row.status==='reference'?(row.designApproval==='accepted_provisional'?'构图已认可 · 复用关键帧':'复用关键帧'):row.status==='review'?'新稿 · 待修正':row.designApproval==='accepted_provisional'?'构图已认可 · 新绘关键帧':'新绘关键帧';if(row?.productionExempt)badge.textContent='专属虚影 · 保留现役 · 免重绘 · 已实装';else if(row?.runtimeStatus)badge.textContent+=' · '+(row.runtimeStatus==='implemented'?'已实装':'补间待完成');const note=card.querySelector('.note span');note.textContent=row?.notes||'仅锁定三关键姿态。本页不变更战斗动画和技能判定。';if(done&&row.file){const a=document.createElement('a');a.href=assetUrl(row.file);a.textContent=row.productionExempt?'历史参考 ↗':row.status==='reference'?'原画选帧 ↗':'三帧原图 ↗';a.target='_blank';a.rel='noopener';card.querySelector('.note').append(a)}if(row?.productionExempt&&row.specialMotion==='sword-ghost-seven-strikes'){const a=document.createElement('a');a.href='index.html?balance=official&skillLab=1&skillPreview=swordsman.ult';a.textContent='查看实战闪斩 ↗';a.target='_blank';a.rel='noopener';card.querySelector('.note').append(a)}
const panels=card.querySelector('.panels'),canvases=[];
for(let i=0;i<4;i++){const div=document.createElement('div');div.className='pose'+(i===2&&!row?.productionExempt?' peak':'');const label=document.createElement('div');label.className='stage';label.textContent=row?.productionExempt&&i?'历史参考 · '+['','A','B','C'][i]:stages[i];if(i===2&&!row?.productionExempt){const b=document.createElement('span');b.textContent='幅度峰值';label.append(b)}div.append(label);
const c=document.createElement('canvas');c.width=640;c.height=320;c.setAttribute('aria-label',name(id)+' '+stages[i]);div.append(c);canvases.push(c);
const desc=document.createElement('div');desc.className='desc';desc.textContent=i?row?.labels?.[i-1]||(done?'关键姿态':'待绘制'):'人物比例参照';div.append(desc);
if(i===0||done){div.onclick=()=>openPose(id,row,i);}panels.append(div);}
host.append(card);views.push({id,row,canvases,card});}
if(!ids.length){host.innerHTML='<div class="empty">未找到角色。</div>';}
if('IntersectionObserver'in window){observer=new IntersectionObserver(rows=>{for(const r of rows){if(r.isIntersecting)shown.add(r.target.dataset.id);else shown.delete(r.target.dataset.id);}render()},{rootMargin:'250px'});views.forEach(v=>observer.observe(v.card));}else{views.forEach(v=>shown.add(v.id));render()}
document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));document.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.side===side)));
}
document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{kind=b.dataset.kind;layout()});document.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{side=b.dataset.side;el('search').value='';layout()});el('search').oninput=layout;
el('mirror').onclick=()=>{dir*=-1;el('mirror').setAttribute('aria-pressed',String(dir===-1));render()};el('guide').onclick=()=>{guide=!guide;el('guide').setAttribute('aria-pressed',String(guide));render()};el('close').onclick=()=>el('detail').close();el('detail').addEventListener('close',()=>{detail=null});layout()
})();
