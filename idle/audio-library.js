'use strict';
(() => {
 const $=id=>document.getElementById(id), el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
 const groups={hero:['英雄','英雄招式','每位英雄的三种施放音来自实战绑定；有施放音的队长技沿用小技能音色。'],enemy:['敌人与首领','敌方招式','敌人按战斗类型共用音色，而非每人一份录音。这里按每一位敌人及其技能名称列出实际绑定。'],world:['场景','场景声景','非战斗场景共用一段不断句的冒险乐句；酒馆等场景在这层底色上变化。'],shared:['通用','战斗反馈与界面','命中、恢复、结算与交互反馈可由不同角色触发，不归入任何一位英雄名下。']};
 const slotNames={basic:'普攻',skill:'小技能',ult:'大招'};
 const shared={hit:['命中','攻击命中并造成生命伤害'],shield:['护盾','护盾获得或吸收伤害'],heal:['治疗','实际恢复生命'],evade:['闪避','闪避、反击或朗姆酒躲避'],victory:['胜利','战斗胜利结算'],defeat:['失败','战斗失败结算'],page:['翻页','打开书册、继续旅程或领取奖励'],select:['选择','选择英雄、领队或开始战斗'],door:['推门','进入酒馆或出门冒险']};
 const worlds={desk:['书桌与残页','封面、战后结算、奖励与终章'],forest:['冒险途中','序章、出发、旅途与战前布阵'],tavern:['戈多雷酒馆','招募英雄时的室内场景'],battle:['战场','实际开战时淡入']};
 const data={hero:[],enemy:[],world:[],shared:[]}, byKey=new Map();
 function actor(id,unit,card,name,about,art,names){
  const type=unit.ally?'hero':'enemy',owner=type+':'+id;
  const sounds=Object.keys(slotNames).map((slot,i)=>{const p=PaperGameAudio.castProfile(unit,slot,card);return {key:owner+':'+slot,id:p.id,rate:p.rate,gain:p.gain,title:names[i],label:slotNames[slot],owner:name}}).filter(s=>!(card?.skill.every&&s.label===slotNames.skill));
  data[type].push({name,slug:id,about,art,character:owner,sounds});
 }
 for(const id of Paper.ids){const h=Paper.heroes[id];actor(id,{id,ally:true},null,h.title,h.name+' · '+h.role,'assets/battle-portraits/'+id+'-normal.webp',[h.basic,h.moves[1][0],h.moves[2][0]])}
 for(const card of Object.values(Paper.enemies.cards)){actor(card.id,{id:card.id,ally:false,big:card.tier==='boss'},card,card.name,['普通敌人','精英','首领'][['weak','strong','boss'].indexOf(card.tier)]+' · 第 '+(card.ch+1)+' 章 · 共享音色'+(card.skill.every?' · '+card.skill.title+'随普攻触发，无独立施放音':''),Paper.enemies.sprite(card),['普通攻击',card.skill.title,card.ult.title])}
 for(const [id,[name,about]] of Object.entries(worlds))data.world.push({name,slug:id,about,sounds:[{key:'world:'+id,id,world:true,title:name,label:'场景循环',owner:'场景'}]});
 for(const [id,[name,about]] of Object.entries(shared))data.shared.push({name,slug:id,about,sounds:[{key:'shared:'+id,id,title:name,label:'共享音效',gain:({page:.42,select:.33,door:.52,hit:.38,shield:.42,heal:.35,evade:.40,victory:.72,defeat:.72})[id],rate:1,owner:'通用'}]});
 for(const recs of Object.values(data))for(const card of recs)for(const item of card.sounds)byKey.set(item.key,item);
 const route=new URL(window.__BOARD_URL__||location.href).searchParams, character=route.get('character')||'';
 let group=character.startsWith('enemy:')?'enemy':character.startsWith('hero:')?'hero':Object.hasOwn(groups,route.get('group'))?route.get('group'):'hero';
 if(character && data[group].some(c=>c.character===character))$('query').value=character;
 let ctx,master,src,voiceGain,bed,current='',token=0,bufferCache=new Map();
 function resetSound(status='尚未播放'){++token;current='';if(src){src.onended=null;try{src.stop()}catch{};src.disconnect();src=null}if(voiceGain){voiceGain.disconnect();voiceGain=null}if(bed){bed.stop();bed=null}$('now').textContent=status;$('stop').disabled=true;mark()}
 function mark(){document.querySelectorAll('[data-sound]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sound===current)))}
 async function buffer(url){if(!bufferCache.has(url)){bufferCache.set(url,fetch(url).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(x=>ctx.decodeAudioData(x)).catch(e=>{bufferCache.delete(url);throw e}))}return bufferCache.get(url)}
 async function play(item){
  if(current===item.key){resetSound('已停止');return}resetSound();const t=token;current=item.key;mark();$('stop').disabled=false;$('now').textContent='准备试听…';
  try{
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error();
   if(!ctx){ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);master.gain.value=+$('volume').value/100}
   await ctx.resume();if(t!==token)return;
   if(item.world && item.id!=='battle'){bed=PaperAdventureBed.mount(ctx,master);bed.set(item.id)}
   else {
    const b=await buffer(item.world?'assets/audio-v1/ambience/battle.mp3':'assets/audio-v1/cues/sprite.mp3');if(t!==token)return;
    const voice=ctx.createBufferSource(),gain=ctx.createGain();voice.buffer=b;voice.connect(gain);gain.connect(master);gain.gain.value=item.world?.88:item.gain*.82;voice.playbackRate.value=item.rate||1;src=voice;voiceGain=gain;
    voice.onended=()=>{if(t===token)resetSound('已播完 · '+item.title)};
    if(item.world){voice.loop=true;voice.start()}else{const clip=PaperAudioSprites.cues[item.id];voice.start(0,clip.start,clip.duration)}
   }
   $('now').textContent=item.owner+' · '+item.title;
  }catch{if(t===token)resetSound('未能播放，请检查音频加载后重试。')}
 }
 function render(){
  const q=$('query').value.trim().toLowerCase(),results=$('results');results.replaceChildren();$('section').textContent=groups[group][1];$('hint').textContent=groups[group][2];let count=0,clips=0;
  for(const c of data[group]){
   const recText=[c.character,c.name,c.slug,c.about].join(' ').toLowerCase();
   const matches=c.sounds.filter(s=>!q||recText.includes(q)||[s.title,s.label,s.id].join(' ').toLowerCase().includes(q));if(!matches.length)continue;count++;clips+=matches.length;
   const wrap=el('article','record'+(c.character?'':' single')),head=el('div','identity');if(c.art){const img=el('img','avatar');img.src=c.art;img.alt='';img.loading='lazy';head.append(img)}
   const d=el('div');d.append(el('small','',c.character?c.about:groups[group][0]),el('h3','',c.name));head.append(d);
   if(c.character){const a=el('a','character-link','角色资产 ↗');a.href='workbench.html#art?character='+encodeURIComponent(c.character);head.append(a)}
   wrap.append(head);if(!c.character)wrap.append(el('p','',c.about));
   const bank=el('div',c.character?'sounds':'');for(const s of matches){const b=el('button','sound');b.type='button';b.dataset.sound=s.key;b.setAttribute('aria-label','试听 '+s.owner+' '+s.title);b.title=s.world?'点击试听，再次点击停止':s.id+' · '+PaperAudioSprites.cues[s.id].duration.toFixed(2)+' 秒 · 实战基准音高 '+s.rate.toFixed(2)+'×';b.append(el('span','','▷ '+s.label));if(c.character)b.append(el('b','',s.title));bank.append(b)}
   wrap.append(bank);results.append(wrap);
  }
  if(!count)results.append(el('p','','没有匹配的音效。试试角色名、技能名，或清除搜索。'));
  $('count').textContent=countext(count,clips);mark();for(const t of $('tabs').children)t.setAttribute('aria-pressed',String(t.dataset.group===group))
 }
 function countext(n,k){return group==='hero'||group==='enemy'?n+' 位角色 · '+k+' 项绑定':n+' 项声音'}
 for(const [id,[title]] of Object.entries(groups)){const b=el('button','',title);b.dataset.group=id;b.type='button';b.onclick=()=>{resetSound();group=id;$('query').value='';const u=new URL(window.__BOARD_URL__||location.href);u.search='';u.searchParams.set('group',id);if(window.__BOARD_REPLACE__)window.__BOARD_REPLACE__(u.href);else history.replaceState(null,'',u);render()};$('tabs').append(b)}
 $('results').addEventListener('click',e=>{const b=e.target.closest('[data-sound]');if(b)play(byKey.get(b.dataset.sound))});$('volume').oninput=()=>{if(master)master.gain.setTargetAtTime(+$('volume').value/100,ctx.currentTime,.025)};$('stop').onclick=()=>resetSound('已停止');$('query').oninput=render;$('controls').onsubmit=e=>e.preventDefault();$('controls').onreset=e=>{e.preventDefault();$('query').value='';render();$('query').focus()};document.addEventListener('visibilitychange',()=>{if(document.hidden)resetSound()});addEventListener('pagehide',()=>resetSound());render();
})();
