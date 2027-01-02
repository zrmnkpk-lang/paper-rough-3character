'use strict';
(()=>{const D=PaperEnemyMotion,E=PaperEnemies,ids=Object.keys(E.cards),q=new URL(window.__BOARD_URL__||location.href).searchParams,el=id=>document.getElementById(id),images=new Map();
const blocked=new Map([['briarling','关键帧已画，补帧未完成'],['rootstalker','关键帧已画，补帧未完成'],['archer','关键帧已画，补帧未完成'],['rime-carver','关键帧已画，补帧未完成'],['marsh-caller','关键帧已画，补帧未完成'],['sealed-bow','重绘受阻，保留原版']]);
let kind=['basic','skill','ult'].includes(q.get('mode'))?q.get('mode'):'basic',playing=true,rate=1,dir=-1,guide=true,t=-.15,last=0,dirty=true;
let channelFocus=q.get('enemy')==='boss',normalT=-.15;
const channelControl=document.createElement('button');
channelControl.type='button';channelControl.id='bishop-channel-preview';channelControl.textContent='主教·完整暗月引导';channelControl.title='专属8秒引导及结束收势；其他敌人保持原节奏';
el('clock').after(channelControl);channelControl.onclick=()=>{channelFocus=!channelFocus;kind='ult';if(channelFocus){el('chapter').value='1';setTimeout(()=>document.querySelector('[data-id="boss"]')?.scrollIntoView({block:'center'}),80)}t=normalT=-.15;layout()};
const load=s=>{let im=images.get(s);if(!im){im=new Image;im.src=s;im.onload=()=>dirty=true;images.set(s,im)}return im};
// The cut belongs to the cropped silhouette only, never to a guide or atlas neighbour.
const previewStyle=document.createElement('style');
previewStyle.textContent='.panel canvas{filter:url(#enemy-paper-cut) drop-shadow(1px 3px 1px #23160f6b)}.panel .contact-guide{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}body.hide-contact-guide .contact-guide{display:none}';
document.head.append(previewStyle);
const guideSVG='<svg viewBox="0 0 640 320" aria-hidden="true" class="contact-guide"><path d="M0 300.5H640 M320.5 295V305" fill="none" stroke="#bf9c61" stroke-opacity=".63"/></svg>';
let visible=new Set(ids);
const cards=ids.map(id=>{const row=E.cards[id],card=document.createElement('article');card.className='card';card.dataset.id=id;card.innerHTML='<div class="title"><strong>'+row.name+'</strong><span class="status"></span></div><div class="twins"><div class="side">原待机<div class="panel"><canvas width="640" height="320"></canvas>'+guideSVG+'</div></div><div class="side">关键帧重绘<div class="panel"><canvas width="640" height="320"></canvas>'+guideSVG+'<span class="missing">待完成</span></div></div></div><div class="labels"></div>';el('cards').append(card);return {id,row,card,old:card.querySelectorAll('canvas')[0],next:card.querySelectorAll('canvas')[1],key:''}});
if('IntersectionObserver'in window){visible.clear();const io=new IntersectionObserver(xs=>{for(const x of xs)x.isIntersecting?visible.add(x.target.dataset.id):visible.delete(x.target.dataset.id);dirty=true},{rootMargin:'280px'});cards.forEach(v=>io.observe(v.card))}
function neutral(v){return D.hero(v.id)?.neutralHeight||({human:244,beast:162.67,flying:195.2,large:300,boss:300}[E.bodyClass(v.row)]||244)}
function draw(canvas,v,f){const c=canvas.getContext('2d');c.clearRect(0,0,640,320);c.save();c.translate(320,300);c.scale(dir,1);if(f){const im=load(f.src);if(im.complete&&im.naturalWidth)c.drawImage(im,f.cell*(f.cellWidth||512),0,f.cellWidth||512,320,-(f.cellWidth||512)/2,-300,f.cellWidth||512,320)}
else{const im=load(E.sprite(v.row)),h=neutral(v);if(im.complete&&im.naturalWidth){const w=im.naturalWidth/im.naturalHeight*h;if(w>512){const k=512/w;c.drawImage(im,-256,-h*k,512,h*k)}else c.drawImage(im,-w/2,-h,w,h)}}
c.restore()}
const normalPeriod=()=>kind==='basic'?.8:kind==='skill'?1.2:1.8;
const previewingChannel=()=>kind==='ult'&&channelFocus&&!!D.channel?.('boss','ult');
const period=()=>previewingChannel()?D.previewDuration('boss','ult'):normalPeriod();
const fullCycle=(v)=>previewingChannel()&&v.id==='boss';
function layout(){const chap=el('chapter').value,focus=q.get('enemy');for(const v of cards){const done=D.has(v.id,kind),dur=D.duration(v.id,kind);v.card.style.display=(chap==='all'||String(v.row.ch)===chap)?'':'none';v.card.querySelector('.status').textContent=done?(D.hero(v.id)?.actions[kind]?.impactTail?'末段幅度重绘':D.hero(v.id)?.actions[kind]?.impactTiming?'随势停留优化':'已重绘'):(blocked.get(v.id)||'待完成');const missing=v.card.querySelector('.missing');missing.style.display=done?'none':'grid';missing.textContent=blocked.get(v.id)||'待完成';v.card.querySelector('.labels').textContent=(kind==='basic'?'普攻':v.row[kind].title)+(kind==='skill'&&v.row.skill.every?' · 每'+v.row.skill.every+'次普攻触发 · 0.8秒':done?' · '+dur.toFixed(2)+'秒':'')+(done?' · '+D.times(v.id,kind).slice(0,-1).map(x=>x.toFixed(2)).join(' / '):'');if(v.id==='boss'&&kind==='ult'&&D.channel?.('boss','ult')){const a=D.channel('boss','ult');v.card.querySelector('.labels').textContent=fullCycle(v)?'暗月 · 起势0.62秒 / 连续引导8秒 / 收势0.91秒 · 4帧真实循环 · 总'+D.previewDuration('boss','ult').toFixed(2)+'秒':'暗月 · 起势/收势8帧；持续引导4帧循环8秒（点上方“主教·完整暗月引导”验收）';v.card.querySelector('.status').textContent='专属持续施法已实装'}if(v.id==='boss'&&kind==='skill')v.card.querySelector('.status').textContent='复用原版专属掌心施咒';v.key='';v.card.removeAttribute('data-preview-phase');delete v.card.dataset.previewCell}
el('count').textContent=D.ids.filter(id=>D.has(id,kind)).length+'/'+ids.length+' 敌人已重绘';channelControl.hidden=kind!=='ult';channelControl.textContent=previewingChannel()?'退出主教完整引导':'主教·完整暗月引导';channelControl.setAttribute('aria-pressed',String(previewingChannel()));el('scrub').max=Math.round((period()+.15)*1000);document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));dirty=true}
function tick(now){if(playing){if(last){const delta=(now-last)/1000*rate;t+=delta;normalT+=delta}if(t>=period()+.15)t=-.15;if(normalT>=normalPeriod()+.15)normalT=-.15}last=now;el('clock').textContent=t.toFixed(2)+'秒';el('scrub').value=Math.round(t*1000);
for(const v of cards){if(!visible.has(v.id)||v.card.style.display==='none')continue;const f=fullCycle(v)?D.previewFrame(v.id,kind,t):D.frame(v.id,kind,previewingChannel()?normalT:t);
v.card.dataset.previewPhase=f?.pose||'idle';v.card.dataset.previewCell=f?String(f.cell):'idle';const key=[kind,f?.src,f?.cell,dir,guide].join('/');if(!dirty&&key===v.key)continue;v.key=key;draw(v.old,v,null);if(D.has(v.id,kind))draw(v.next,v,f)}dirty=false;requestAnimationFrame(tick)}
for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{kind=b.dataset.kind;t=normalT=-.15;layout()};
el('play').onclick=()=>{playing=!playing;el('play').textContent=playing?'暂停播放':'播放';el('play').setAttribute('aria-pressed',String(playing))};
el('speed').onclick=()=>{rate=rate===1?.5:1;el('speed').setAttribute('aria-pressed',String(rate===.5))};
el('flip').onclick=()=>{dir*=-1;el('flip').setAttribute('aria-pressed',String(dir===1));dirty=true};
el('guide').onclick=()=>{guide=!guide;document.body.classList.toggle('hide-contact-guide',!guide);el('guide').setAttribute('aria-pressed',String(guide));dirty=true};
el('scrub').oninput=e=>{t=+e.target.value/1000;normalT=(t+.15)%(normalPeriod()+.3)-.15;playing=false;el('play').textContent='播放';dirty=true};
el('chapter').onchange=()=>{if(el('chapter').value!=='all'&&el('chapter').value!=='1')channelFocus=false;t=normalT=-.15;layout()};if(E.cards[q.get('enemy')]){el('chapter').value=String(E.cards[q.get('enemy')].ch);setTimeout(()=>document.querySelector('[data-id="'+q.get('enemy')+'"]')?.scrollIntoView({block:'center'}),100)}layout();requestAnimationFrame(tick)})();
