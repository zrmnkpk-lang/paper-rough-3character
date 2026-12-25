'use strict';
(()=>{const names={paladin:'圣骑士',warden:'夜巡者',hunter:'星弦猎手',ember:'烬火祭司',gunslinger:'火枪手',axeman:'巨斧手',frostmage:'冰法师',cleric:'神官',swordsman:'剑客',druid:'德鲁伊',bard:'吟游诗人',nightwatch:'守夜人',captain:'船长',alchemist:'炼金学徒',blossom:'花仙子',witchdoctor:'巫医',tinkerer:'巧匠',stormcaller:'飓风术士'};
const el=id=>document.getElementById(id),host=el('cards'),cache=new Map();
let side='hero',kind='basic',time=-.15,rate=1,run=true,flip=1,guide=true,views=[],last=0,dirty=true;
const load=url=>{let im=cache.get(url);if(!im){im=new Image;im.src=url;im.onload=()=>dirty=true;cache.set(url,im)}return im;};
const duration=()=>kind==='basic'?.8:kind==='skill'?1.2:side==='hero'?1.5:1.8;
const source=(id,k,t)=>side==='hero'?PaperDuo.frame(id,k,t):PaperEnemyMotion.frame(id,k,t);
const name=id=>side==='hero'?names[id]||id:PaperEnemies.cards[id]?.name||id;
function shape(v,cv,old,t){const ctx=cv.getContext('2d'),{id,row}=v;ctx.clearRect(0,0,640,320);ctx.save();ctx.translate(320,300);ctx.scale(flip,1);
 const f=source(id,kind,t),changed=f&&row.cells.indexOf(f.cell);
 if(f&&old&&changed>=0){const im=load(row.before);if(im.complete&&im.naturalWidth)ctx.drawImage(im,(row.beforeX||0)+changed*512,row.beforeY||0,512,320,-256,-300,512,320);}
 else if(f){const im=load(f.src),cw=f.cellWidth||512;if(im.complete&&im.naturalWidth)ctx.drawImage(im,f.cell*cw,0,cw,320,-cw/2,-300,cw,320);}
 else if(side==='hero'){const im=load('assets/heroes/'+id+'-motion.webp?e1');if(im.complete&&im.naturalWidth){const [s,dx,dy]=PaperMotionRig.registration('assets/heroes/'+id+'-motion.webp?e1',2);ctx.translate(dx,dy);ctx.scale(s,s);ctx.drawImage(im,1024,0,512,320,-256,-300,512,320);}}
 else {const im=load(PaperEnemies.sprite(PaperEnemies.cards[id])),h=PaperEnemyMotion.hero(id)?.neutralHeight||244;if(im.complete&&im.naturalWidth){const w=im.naturalWidth/im.naturalHeight*h;ctx.drawImage(im,-w/2,-h,w,h);}}
 ctx.restore();if(guide){ctx.strokeStyle='#c9a35b9a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,300.5);ctx.lineTo(640,300.5);ctx.moveTo(320.5,292);ctx.lineTo(320.5,308);ctx.stroke();}
}
function layout(){host.replaceChildren();views=[];const rows=PaperImpactReviews[side].filter(r=>r.kind===kind);el('count').textContent=rows.length+'套动作完成末段重绘';el('scrub').max=Math.round((duration()+.15)*1000);
 for(const row of rows){const card=document.createElement('article');card.className='card';card.innerHTML='<div class="head"><b></b><span class="strong"></span></div><div class="pair"><div class="display"><canvas width="640" height="320"></canvas><label>上一个整身版</label></div><div class="display"><canvas width="640" height="320"></canvas><label>末段强化版</label></div></div><div class="meta"></div>';card.querySelector('b').textContent=name(row.id);card.querySelector('.strong').textContent='重绘帧 '+row.cells.map(n=>n+1).join(' / ');host.append(card);const [a,b]=card.querySelectorAll('canvas');views.push({card,row,id:row.id,a,b,prev:''});}
 if(!rows.length)host.innerHTML='<div class="empty">该分类本轮未新增末段图。原有动作仍可在角色验收页查看。</div>';
 dirty=true;time=-.15;document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));document.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.side===side)));
}
function tick(now){if(run&&last){time+=(now-last)/1000*rate;if(time>duration()+.15)time=-.15;}last=now;el('clock').textContent=time.toFixed(2)+'s';el('scrub').value=Math.round(time*1000);
 for(const v of views){const r=v.card.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;const f=source(v.id,kind,time),key=[f?.cell,side,kind,flip,guide].join('/');if(!dirty&&key===v.prev)continue;v.prev=key;shape(v,v.a,true,time);shape(v,v.b,false,time);v.card.querySelector('.meta').textContent=f?'第 '+(f.cell+1)+' 帧 · '+(v.row.cells.includes(f.cell)?'本轮整身重绘':'前段原帧保持'):'待机';}dirty=false;requestAnimationFrame(tick)}
for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{kind=b.dataset.kind;layout()};for(const b of document.querySelectorAll('[data-side]'))b.onclick=()=>{side=b.dataset.side;layout()};
el('play').onclick=()=>{run=!run;el('play').textContent=run?'暂停':'播放';el('play').setAttribute('aria-pressed',String(run))};el('slow').onclick=()=>{rate=rate===1?.5:1;el('slow').setAttribute('aria-pressed',String(rate===.5))};el('flip').onclick=()=>{flip*=-1;el('flip').setAttribute('aria-pressed',String(flip===-1));dirty=true};el('guide').onclick=()=>{guide=!guide;el('guide').setAttribute('aria-pressed',String(guide));dirty=true};el('scrub').oninput=e=>{time=+e.target.value/1000;run=false;el('play').textContent='播放';dirty=true};addEventListener('scroll',()=>dirty=true,{passive:true});layout();requestAnimationFrame(tick)
})();
