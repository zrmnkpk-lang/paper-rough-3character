'use strict';
(()=>{const D=PaperEnemyMotion,E=PaperEnemies,ids=Object.keys(E.cards),q=new URLSearchParams(location.search),el=id=>document.getElementById(id),images=new Map();
const blocked=new Map([['briarling','关键帧已画，补帧未完成'],['rootstalker','关键帧已画，补帧未完成'],['archer','关键帧已画，补帧未完成'],['rime-carver','关键帧已画，补帧未完成'],['marsh-caller','关键帧已画，补帧未完成'],['sealed-bow','重绘受阻，保留原版']]);
let kind=['basic','skill','ult'].includes(q.get('mode'))?q.get('mode'):'basic',playing=true,rate=1,dir=-1,guide=true,t=-.15,last=0,dirty=true;
const load=s=>{let im=images.get(s);if(!im){im=new Image;im.src=s;im.onload=()=>dirty=true;images.set(s,im)}return im};
let visible=new Set(ids);
const cards=ids.map(id=>{const row=E.cards[id],card=document.createElement('article');card.className='card';card.dataset.id=id;card.innerHTML='<div class="title"><strong>'+row.name+'</strong><span class="status"></span></div><div class="twins"><div class="side">原待机<div class="panel"><canvas width="512" height="320"></canvas></div></div><div class="side">关键帧重绘<div class="panel"><canvas width="512" height="320"></canvas><span class="missing">待完成</span></div></div></div><div class="labels"></div>';el('cards').append(card);return {id,row,card,old:card.querySelectorAll('canvas')[0],next:card.querySelectorAll('canvas')[1],key:''}});
if('IntersectionObserver'in window){visible.clear();const io=new IntersectionObserver(xs=>{for(const x of xs)x.isIntersecting?visible.add(x.target.dataset.id):visible.delete(x.target.dataset.id);dirty=true},{rootMargin:'280px'});cards.forEach(v=>io.observe(v.card))}
function neutral(v){return D.hero(v.id)?.neutralHeight||({human:244,beast:162.67,flying:195.2,large:300,boss:300}[E.bodyClass(v.row)]||244)}
function draw(canvas,v,f){const c=canvas.getContext('2d');c.clearRect(0,0,512,320);c.save();c.translate(256,300);c.scale(dir,1);if(f){const im=load(f.src);if(im.complete&&im.naturalWidth)c.drawImage(im,f.cell*512,0,512,320,-256,-300,512,320)}
else{const im=load(E.sprite(v.row)),h=neutral(v);if(im.complete&&im.naturalWidth){const w=im.naturalWidth/im.naturalHeight*h;if(w>512){const k=512/w;c.drawImage(im,-256,-h*k,512,h*k)}else c.drawImage(im,-w/2,-h,w,h)}}
c.restore();if(guide){c.strokeStyle='#bf9c61a0';c.lineWidth=1;c.beginPath();c.moveTo(0,300.5);c.lineTo(512,300.5);c.moveTo(256.5,295);c.lineTo(256.5,305);c.stroke()}}
const period=()=>kind==='basic'?.8:kind==='skill'?1.2:1.8;
function layout(){const chap=el('chapter').value,focus=q.get('enemy');for(const v of cards){const done=D.has(v.id,kind),dur=D.duration(v.id,kind);v.card.style.display=(chap==='all'||String(v.row.ch)===chap)?'':'none';v.card.querySelector('.status').textContent=done?'已重绘':(blocked.get(v.id)||'待完成');const missing=v.card.querySelector('.missing');missing.style.display=done?'none':'grid';missing.textContent=blocked.get(v.id)||'待完成';v.card.querySelector('.labels').textContent=(kind==='basic'?'普攻':v.row[kind].title)+(kind==='skill'&&v.row.skill.every?' · 每'+v.row.skill.every+'次普攻触发 · 0.8秒':done?' · '+dur.toFixed(2)+'秒':'')+(done?' · '+D.times(v.id,kind).slice(0,-1).map(x=>x.toFixed(2)).join(' / '):'');v.key=''}
el('count').textContent=D.ids.filter(id=>D.has(id,kind)).length+'/'+ids.length+' 敌人已重绘';el('scrub').max=Math.round((period()+.15)*1000);document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));dirty=true}
function tick(now){if(playing){if(last)t+=(now-last)/1000*rate;if(t>=period()+.15)t=-.15}last=now;el('clock').textContent=t.toFixed(2)+'秒';el('scrub').value=Math.round(t*1000);
for(const v of cards){if(!visible.has(v.id)||v.card.style.display==='none')continue;const f=D.frame(v.id,kind,t),key=[kind,f?.cell,dir,guide].join('/');if(!dirty&&key===v.key)continue;v.key=key;draw(v.old,v,null);if(D.has(v.id,kind))draw(v.next,v,f)}dirty=false;requestAnimationFrame(tick)}
for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{kind=b.dataset.kind;t=-.15;layout()};
el('play').onclick=()=>{playing=!playing;el('play').textContent=playing?'暂停播放':'播放';el('play').setAttribute('aria-pressed',String(playing))};
el('speed').onclick=()=>{rate=rate===1?.5:1;el('speed').setAttribute('aria-pressed',String(rate===.5))};
el('flip').onclick=()=>{dir*=-1;el('flip').setAttribute('aria-pressed',String(dir===1));dirty=true};
el('guide').onclick=()=>{guide=!guide;el('guide').setAttribute('aria-pressed',String(guide));dirty=true};
el('scrub').oninput=e=>{t=+e.target.value/1000;playing=false;el('play').textContent='播放';dirty=true};
el('chapter').onchange=layout;if(E.cards[q.get('enemy')]){el('chapter').value=String(E.cards[q.get('enemy')].ch);setTimeout(()=>document.querySelector('[data-id="'+q.get('enemy')+'"]')?.scrollIntoView({block:'center'}),100)}layout();requestAnimationFrame(tick)})();
