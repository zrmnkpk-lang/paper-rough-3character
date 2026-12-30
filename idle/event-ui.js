'use strict';
/* Interactive encounter pages and compact economy rail; gameplay and ownership stay in Paper. */
const PaperEventUI=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const en=()=>PaperI18n.isEn();
 const loc=v=>typeof v==='string'?v:v?.[en()?'en':'zh']||v?.zh||v?.en||'';
 const W={
  story:['旅途抉择','Road encounter'],shop:['行商货摊','Travelling merchant'],relics:['奇珍遗物','Curios & relics'],
  blessings:['残页赐福','Blessed pages'],leave:['收起行囊 · 继续旅程','Pack up · continue'],continue:['继续旅程','Continue journey'],
  receive:['领取祝福','Claim blessings'],result:['抉择结果','Encounter resolved'],gold:['金币','Gold'],
  goldEarned:['本局累计获得','Earned this run'],goldSpent:['本局累计消耗','Spent this run'],goldMult:['战斗金币倍率','Battle gold multiplier'],
  relic:['遗物','Relic'],modifier:['临时状态','Journey modifier'],battles:['场战斗',' battles'],
  need:['需要 {n} 金币','Requires {n} gold'],sold:['已购','SOLD'],empty:['暂无货品','Out of stock'],
  placeholder:['占位','Placeholder'],purchase:['确认购买（{n} 金币）','Confirm purchase ({n} gold)'],
  noGold:['手头金币还差一点。','A little more gold is needed.'],bought:['好眼光，祝旅途顺利。','Good choice. Safe travels!'],
  merchant:['戈多雷的行商','Godore’s merchant'],greeting:['风霜赶路不易，挑件趁手的小玩意再启程吧。','The road is long. Take something useful for the journey.'],
  overflow:['更多遗物及状态','More relics & states'],close:['关闭','Close'],source:['来源','Source'],
  eventRewards:['事件赐福 · 第 {n} / {total} 次（{tier}）','Encounter blessing · {n} of {total} ({tier})'],
  hp:['全队生命','Party health'],benefit:['获得','Gained'],cost:['消耗','Spent'],goldFallback:['遗物已收齐，折算金币','Collection complete · compensation'],
  drop:['获得遗物','Relic acquired'],remaining:['剩余','Remaining'],continueHint:['每项抉择只能结算一次。','Each encounter choice can be resolved only once.'],
  openShop:['购买可用赐福与遗物','Purchase blessings & relics'],choose:['作出抉择','Choose your path']
 };
 function word(k,p={}){return (W[k]?.[en()?1:0]||k).replace(/\{(\w+)\}/g,(_,x)=>p[x]??'')}
 const goldIcon='<span class="economy-coin" aria-hidden="true">◆</span>';
 const sourceName=id=>loc(Paper.eventCatalog?.events[id]?.title)||id||'';
 const pct=v=>Math.round(Number(v||0)*10000)/100+'%';
 const plus=n=>Number(n)>=0?'+'+n:String(n);
 const relicShapes={
 old_wick:'<path fill="#ad6b3d" d="M16 31 Q19 27 25 29 Q31 25 34 30L34 49Q25 52 14 48Z"/><path fill="#e9c18b" d="M19 29H30V44H19Z"/><path fill="#f2a43b" d="M24 3Q43 21 25 28Q12 25 24 3Z"/><path fill="#fff1a7" d="M26 14Q33 22 24 25Q18 21 26 14Z"/><path d="M16 43L30 40M21 32V37" stroke="#f2d5a3"/>',
 iron_anvil:'<path fill="#85969a" d="M6 11L42 11L43 22L35 27H14L5 21Z"/><path fill="#50646a" d="M17 28L33 28L35 42L42 44V49H9V44L15 41Z"/><path fill="#d9b381" d="M9 14L40 14L38 18H11Z"/><path d="M13 32L32 48M34 33L17 46" stroke="#a3b7b6" opacity=".6"/>',
 brass_pocketwatch:'<path d="M24 2Q34 1 34 9Q34 14 24 14Q14 14 14 9Q14 2 24 2Z" fill="#bd9357"/><circle cx="25" cy="29" r="20" fill="#a97537"/><circle cx="25" cy="29" r="16" fill="#efd09a"/><circle cx="25" cy="29" r="13" fill="#49484a"/><path d="M25 16V20M25 39V42M12 29H16M35 29H38M25 29L17 23M25 29L31 20" fill="none" stroke="#f2d8a7" stroke-width="2"/><circle cx="25" cy="29" r="2" fill="#f3d095"/>',
 ash_amulet:'<path fill="#97683e" d="M25 5Q44 12 44 29Q40 42 25 51Q10 42 6 29Q6 12 25 5Z"/><path fill="#36434a" d="M25 12Q37 17 37 29Q34 37 25 45Q16 37 13 29Q13 17 25 12Z"/><path fill="#cf9254" d="M25 16Q37 29 25 37Q13 29 25 16Z"/><path fill="#ffe3a0" d="M25 22Q31 30 25 33Q19 30 25 22Z"/>',
 cracked_chalice:'<path fill="#bac5c3" d="M9 6Q25 2 41 6Q40 23 31 27L29 38L40 46V50H10V46L21 38L19 27Q10 22 9 6Z"/><path fill="#7a8987" d="M14 10Q25 13 36 10Q34 22 25 24Q16 22 14 10Z"/><path d="M30 9L25 18L29 28L23 36L29 44" fill="none" stroke="#744b35" stroke-width="2"/><path d="M13 8L20 8M14 47H36" stroke="#f6e8c1" stroke-width="2"/>',
 paper_swallow:'<path fill="#ded9b9" d="M3 10L22 18L29 11L49 4L39 22L27 27L36 46L25 40L17 48L19 30L8 24Z"/><path fill="#a8bcb3" d="M3 10L23 25L10 24Z M23 25L49 4L39 22Z M23 25L17 48L25 40L36 46Z"/><path fill="none" d="M23 25L27 27M19 30L23 25L22 18" stroke="#f5e3b3"/>',
 merchant_crest:'<path fill="#a4743d" d="M25 3L45 10L42 35L25 50L8 35L5 10Z"/><path fill="#6d4435" d="M25 9L39 14L37 32L25 44L13 32L11 14Z"/><path fill="none" d="M25 13V36M16 36H34M11 19H39M12 19L8 29H20L15 19M35 19L30 29H41L38 19" stroke="#f7d18c" stroke-width="2.4"/><path d="M8 29Q14 36 20 29M30 29Q35 36 41 29" fill="#e1ae59"/>',
 greedy_pouch:'<path fill="#905b36" d="M16 13L11 4Q25 0 39 4L34 13L43 33Q47 48 25 51Q3 48 7 33Z"/><path fill="#d6b067" d="M14 13Q25 17 36 13L35 20Q25 22 15 20Z"/><circle cx="25" cy="35" r="10" fill="#ce9740"/><circle cx="25" cy="35" r="7" fill="#f1d17e"/><path d="M25 30V40M21 35H29" stroke="#9d6a33" stroke-width="2"/>',
 hearth_key:'<circle cx="17" cy="16" r="13" fill="#c09a59"/><circle cx="17" cy="16" r="6" fill="#3b3330"/><path fill="#b98b4d" d="M25 21L47 39L43 44L37 39L34 44L28 39L31 34L21 26Z"/><path d="M24 23L44 40" stroke="#e6ca87" stroke-width="3"/>',
 glimmer_hourglass:'<path fill="#986a3e" d="M10 3H40V9H10ZM10 43H40V49H10Z"/><path fill="#9db0ae" d="M13 9H37Q37 19 27 26Q37 34 37 43H13Q13 34 23 26Q13 19 13 9Z"/><path fill="#e7bb64" d="M15 14H35L25 24Z M25 32L15 42H35Z" /><path d="M25 25V32" stroke="#ffe7ab" stroke-width="2"/><path d="M16 11V15M16 37V41" stroke="#dce7dc"/>'
 };
 function icon(v,id){
  const shape=relicShapes[id]||(id?.startsWith('placeholder_relic_')?'<path fill="#b89a61" d="M25 3L45 25L25 49L5 25Z"/><path fill="#3e3f49" d="M25 13L37 25L25 37L13 25Z"/><path fill="#f2d89c" d="M25 18L28 25L25 32L22 25Z"/>':null);
  return '<span class="economy-icon" aria-hidden="true">'+(shape?'<svg class="economy-relic-art" viewBox="0 0 52 52" role="presentation"><g stroke="#3f2c22" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">'+shape+'</g></svg>':esc(v||'✦'))+'</span>';
 }
 const relic=id=>Paper.relicCatalog?.get(id);
 const catalogEvent=(r)=>r.activeEvent?.type==='shop'?Paper.eventCatalog?.shop:Paper.eventCatalog?.events[r.activeEvent?.id];
 const labelTier=t=>PaperI18n.rewardTier(t||'common');
 function resultChange(change){
  switch(change.type){
   case 'gold':return goldIcon+esc(plus(change.amount)+' '+word('gold'));
   case 'hp':return icon('♥')+esc(word('hp')+' '+plus(Math.round(change.percent*100))+'%');
   case 'modifier':return icon(change.icon)+esc(loc(change.name)||change.id)+' · '+esc(change.remainingBattles+word('battles'));
   case 'relic':return icon(relic(change.id)?.icon,change.id)+esc(loc(relic(change.id)?.name)||change.id);
   case 'blessing':return icon('✦')+esc(change.count+' × '+labelTier(change.rarity)+' '+word('receive'));
   default:return '';
  }
 }
 function renderParticles(kind){
  if(!kind)return '';
  const specs=[
   [54,28,0,4.6,'gold'],[61,19,.8,5.2,'arcane'],[68,36,1.6,4.2,'gold'],
   [74,24,2.1,5.6,'gold'],[82,31,.4,4.9,'arcane'],[58,48,1.2,4.4,'gold'],
   [70,52,2.6,5.1,'arcane'],[85,46,1.9,4.7,'gold'],[65,14,3.1,5.8,'arcane'],
   [79,18,.9,4.5,'gold']
  ];
  return '<div class="diorama-particles is-'+esc(kind)+'" aria-hidden="true">'+specs.map(([x,y,d,dur,tone])=>
   '<i class="diorama-mote is-'+tone+'" style="--mx:'+x+'%;--my:'+y+'%;--md:'+d+'s;--mdur:'+dur+'s"></i>'
  ).join('')+'</div>';
 }
 function renderDiorama(r,definition){
  const a=r.activeEvent,d=definition?.scene?.diorama,done=!!a.resolved;
  const title=loc(definition?.title)||word('story'),desc=loc(definition?.description);
  const bubbleText=done?loc(a.resultSummary?.text)||desc:desc;
  const speaker=d?.speaker?loc(d.speaker):title;
  const propsHtml=(d?.props||[]).map(p=>
   '<div class="diorama-piece diorama-prop" data-prop="'+esc(p.id)+'" style="--dx:'+p.x+'%;--dy:'+p.y+'%;--dh:'+p.h+'%;--dz:'+(p.z||30)+';--ddelay:'+(p.delay||0)+'s">'+
    '<span class="diorama-shadow" aria-hidden="true"></span>'+
    '<span class="diorama-fold">'+
     '<img draggable="false" alt="" src="'+esc(p.src)+'">'+
     (p.lights||[]).map(l=>'<span class="diorama-light is-'+esc(l.color||'amber')+'" style="--lx:'+l.x+'%;--ly:'+l.y+'%;--ls:'+l.size+'%" aria-hidden="true"></span>').join('')+
    '</span>'+
   '</div>'
  ).join('');
  const npc=d?.npc;
  const npcHtml=npc?
   '<div class="diorama-piece diorama-npc" data-npc="'+esc(npc.id)+'" style="--dx:'+npc.x+'%;--dy:'+npc.y+'%;--dh:'+npc.h+'%;--dz:'+(npc.z||48)+';--ddelay:'+(npc.delay||.14)+'s">'+
    '<span class="diorama-shadow" aria-hidden="true"></span>'+
    '<span class="diorama-fold">'+
     '<span class="diorama-actor">'+
      '<img draggable="false" alt="'+esc(speaker)+'" src="'+esc(npc.src)+'">'+
      (npc.auras||[]).map(u=>'<span class="diorama-aura is-'+esc(u.color||'gold')+'" data-for-option="'+esc(u.forOption||'')+'" style="--ax:'+u.x+'%;--ay:'+u.y+'%;--as:'+u.size+'%" aria-hidden="true"></span>').join('')+
     '</span>'+
    '</span>'+
   '</div>':
   '<div class="diorama-piece diorama-fallback-card" style="--dx:72%;--dy:72%;--dh:44%;--dz:42;--ddelay:.1s">'+
    '<span class="diorama-shadow" aria-hidden="true"></span>'+
    '<span class="diorama-fold">'+
     '<span class="diorama-actor diorama-emblem-standee">'+
      '<span class="diorama-emblem-rim">'+icon(definition?.icon||'✧')+'<strong>'+esc(title)+'</strong></span>'+
     '</span>'+
    '</span>'+
   '</div>';
  const bubble='<aside class="diorama-bubble'+(npc?' has-npc':'')+'" aria-live="polite">'+
   '<span class="diorama-wax" aria-hidden="true"></span>'+
   '<div class="diorama-bubble-head"><small>'+esc(word('story'))+'</small><h2>'+esc(title)+'</h2></div>'+
   '<p class="diorama-bubble-copy">'+esc(bubbleText)+'</p>'+
  '</aside>';
  return '<div class="event-diorama is-folded'+(d?' has-bespoke':'')+(done?' is-resolved':'')+'" data-mood="'+esc(d?.mood||'default')+'"'+(done&&a.chosenOptionId?' data-resolved-option="'+esc(a.chosenOptionId)+'"':'')+'>'+
   renderParticles(d?.particles||'default')+propsHtml+npcHtml+bubble+
   '<span class="diorama-burst" aria-hidden="true"></span>'+
  '</div>';
 }
 function renderStory(r,definition){
  const a=r.activeEvent,preview=definition?.options||[],done=!!a.resolved;
  const content=done?
   '<div class="event-resolution" role="status"><span class="diorama-wax is-inline" aria-hidden="true"></span><div class="event-res-body"><h3>'+esc(word('result'))+'</h3><p>'+esc(loc(a.resultSummary?.text))+'</p><ul>'+((a.resultSummary?.changes||[]).map(c=>'<li class="is-'+esc(c.kind||(c.amount<0||c.percent<0?'cost':'reward'))+'">'+resultChange(c)+'</li>').join(''))+'</ul></div><button class="gold economy-next" data-cmd="event-continue">'+esc(word(r.pendingRewards?.length?'receive':'continue'))+'</button></div>':
   '<div class="event-options" aria-label="'+esc(word('choose'))+'">'+preview.map((o,idx)=>{
    const min=Number(o?.condition?.minGold||0),allowed=(Paper.eventCatalog?.eligible?.(o,r.gold)??r.gold>=min);
    return '<button type="button" class="event-choice" data-cmd="event-option:'+esc(o.id)+'" data-option-id="'+esc(o.id)+'" style="--card-tilt:'+([-1.1,.3,1.1][idx]||0)+'deg"'+(allowed?'':' disabled aria-disabled="true"')+'><strong>'+esc(loc(o.label))+'</strong><span class="event-tags">'+(o.previewTags||[]).map(t=>'<span class="event-tag is-'+esc(t.kind||'neutral')+'">'+esc(loc(t))+'</span>').join('')+'</span>'+(allowed?'':'<small>'+esc(word('need',{n:min}))+'</small>')+'</button>'
   }).join('')+'</div>';
  return '<div class="event-panel event-story-panel '+(done?'is-resolved':'')+'" aria-label="'+esc(loc(definition?.title)||word('story'))+'">'+content+'</div>';
 }
 function shopItemDetails(item,describeOffer){
  if(item.empty)return {name:word('empty'),subtitle:'',text:'',art:icon('–')};
  if(item.type==='relic'){
   const d=relic(item.relicId);return {name:loc(d?.name)||item.relicId,subtitle:d?.placeholder?word('placeholder'):word('relic'),text:loc(d?.description),art:icon(d?.icon||'✦',item.relicId),placeholder:!!d?.placeholder};
  }
  return describeOffer(item.offer);
 }
 // Sold cards are receipts; only available offers use today's discount.
 const displayedShopPrice=(r,item)=>item.sold&&Number.isSafeInteger(item.paidPrice)&&item.paidPrice>=0?item.paidPrice:Paper.shopPrice(r,item);
 function shopItem(r,item,describeOffer){
  const d=shopItemDetails(item,describeOffer),price=displayedShopPrice(r,item),sold=item.sold,empty=item.empty,poor=Number(r.gold||0)<price,tier=item.type==='relic'?'relic':item.rarity||Paper.offerRarity(item.offer||{id:'team',rarity:'common'});
  return '<button type="button" class="shop-item shop-'+esc(tier)+(sold?' is-sold':'')+(empty?' is-empty':'')+(poor?' is-unaffordable':'')+(d.placeholder?' is-placeholder':'')+'" data-cmd="shop-item:'+esc(item.id)+'" data-build-kind="shop" data-shop-id="'+esc(item.id)+'" '+(sold||empty?'disabled ':'')+'aria-label="'+esc(d.name+' '+(sold?word('sold'):empty?word('empty'):price+' '+word('gold')))+'"><span class="shop-rarity">'+esc(d.subtitle||labelTier(tier))+'</span><span class="shop-illustration">'+d.art+'</span><strong class="shop-name">'+esc(d.name)+'</strong><span class="shop-item-copy">'+esc(d.text)+'</span><span class="shop-price">'+(price<item.basePrice?'<del>'+item.basePrice+'</del>':'')+goldIcon+esc(price??'')+'</span>'+(sold?'<span class="shop-stamp">'+esc(word('sold'))+'</span>':'')+'</button>';
 }
 function shop(r,describeOffer){
  const all=r.activeEvent.shopItems||[],relics=all.filter(i=>i.type==='relic'),blessings=all.filter(i=>i.type==='blessing');
  return '<div class="event-panel event-shop-panel" aria-label="'+esc(word('shop'))+'"><div class="shop-upper"><div class="shop-section shop-relic-section"><h3><span>✦</span>'+esc(word('relics'))+'</h3><div class="shop-items shop-relic-items">'+relics.map(i=>shopItem(r,i,describeOffer)).join('')+'</div></div><aside class="shop-merchant"><span class="shop-merchant-medallion"><img alt="" draggable="false" src="assets/tavern-keeper.webp"></span><h3>'+esc(word('merchant'))+'</h3><p id="shop-message" role="status">'+esc(word('greeting'))+'</p></aside></div><section class="shop-section shop-bless-section"><h3><span>✦</span>'+esc(word('blessings'))+'</h3><div class="shop-items shop-blessing-items">'+blessings.map(i=>shopItem(r,i,describeOffer)).join('')+'</div></section><footer class="shop-footer"><span>'+goldIcon+'<strong>'+esc(r.gold||0)+'</strong> '+esc(word('gold'))+'</span><button type="button" class="gold economy-next" data-cmd="shop-leave">'+esc(word('leave'))+'</button></footer></div>';
 }
 const shopMessage=(root,key)=>{const p=root.querySelector('#shop-message');if(p)p.textContent=word(key)};
 function bindStoryDiorama(book,definition,resolved){
  const diorama=book.querySelector('.event-diorama');
  if(!diorama)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveal=()=>{if(diorama.isConnected)diorama.classList.remove('is-folded');};
  if(reduced)reveal();
  else requestAnimationFrame(()=>requestAnimationFrame(reveal));
  if(resolved)return;
  const bubbleCopy=diorama.querySelector('.diorama-bubble-copy');
  const npc=diorama.querySelector('.diorama-npc');
  const quotes=definition?.scene?.diorama?.optionQuotes||{};
  const baseText=loc(definition?.description);
  const pulseTalk=()=>{
   if(reduced||!npc)return;
   npc.classList.remove('is-talking');void npc.offsetWidth;npc.classList.add('is-talking');
  };
  const setFocus=optId=>{
   if(!optId){
    delete diorama.dataset.focusOption;
    if(bubbleCopy)bubbleCopy.textContent=baseText;
    return;
   }
   diorama.dataset.focusOption=optId;
   const q=quotes[optId]?loc(quotes[optId]):baseText;
   if(bubbleCopy&&bubbleCopy.textContent!==q){bubbleCopy.textContent=q;pulseTalk();}
  };
  for(const btn of book.querySelectorAll('.event-choice')){
   const optId=btn.dataset.optionId;
   btn.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')setFocus(optId);});
   btn.addEventListener('focus',()=>setFocus(optId));
   btn.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&diorama.dataset.focusOption===optId)setFocus(null);});
   btn.addEventListener('blur',()=>{if(diorama.dataset.focusOption===optId)setFocus(null);});
  }
 }
 function show(root,ctx){
  const {r,describeOffer}=ctx;
  const isShop=r.activeEvent?.type==='shop',def=catalogEvent(r);
  const spread=def?.scene?.spread||null;
  PaperCampRecruit.show(root,{...ctx,offer:[],recruit:false,squadSide:isShop?'right':'left',sceneBackground:spread});
  const shell=root.querySelector('.camp-recruit'),book=shell.querySelector('.camp-book');
  shell.classList.add('economy-event',isShop?'economy-shop':'economy-story');
  if(spread)shell.classList.add('has-custom-spread');
  const old=book.querySelector('.camp-callout');
  old?.remove();
  if(isShop){book.querySelector('.camp-members')?.setAttribute('aria-hidden','true');}
  if(!isShop)book.insertAdjacentHTML('beforeend',renderDiorama(r,def));
  book.insertAdjacentHTML('beforeend',isShop?shop(r,describeOffer):renderStory(r,def));
  if(!isShop)bindStoryDiorama(book,def,!!r.activeEvent?.resolved);
  if(isShop&&ctx.justBought)shopMessage(root,'bought');
 }
 function shopFailure(root,itemId){
  const button=[...root.querySelectorAll('[data-shop-id]')].find(b=>b.dataset.shopId===itemId);
  if(button){
   button.classList.remove('shop-denied');void button.offsetWidth;button.classList.add('shop-denied');
  }
  shopMessage(root,'noGold');
 }
 function shopTooltip(r,item,describeOffer,confirm){
  const d=shopItemDetails(item,describeOffer),price=displayedShopPrice(r,item);
  return '<div class="build-pop-head"><span class="build-pop-badge is-blessing">'+(item.type==='relic'?icon(relic(item.relicId)?.icon,item.relicId):icon('✦'))+'</span><div class="build-pop-title"><div class="build-pop-kicker">'+esc(d.subtitle||word('shop'))+'</div><h4>'+esc(d.name)+'</h4></div></div><p class="build-pop-body">'+esc(d.text)+'</p><div class="build-pop-blessing-val"><span>'+esc(word('gold'))+'</span><strong>'+price+'</strong></div>'+(confirm&&!item.sold&&!item.empty?'<button type="button" class="gold resource-confirm" data-cmd="shop-confirm:'+esc(item.id)+'">'+esc(word('purchase',{n:price}))+'</button>':'');
 }
 function rewardLoot(r){
  const loot=r.lastBattleLoot;if(!loot||r.eventRewardProgress)return '';
  if(loot.stage!=null&&loot.stage!==r.stage)return '';
  const d=loot.relicId&&relic(loot.relicId);
  return '<aside class="economy-loot" role="status">'+goldIcon+'<b>+'+esc(loot.gold)+' '+esc(word('gold'))+'</b>'+(d?'<span>'+icon(d.icon,loot.relicId)+esc(word('drop')+' · '+loc(d.name))+'</span>':'')+(loot.compensation?'<span>'+esc(word('goldFallback')+' +'+loot.compensation)+'</span>':'')+'</aside>';
 }
 function eventRewardTitle(r){const p=r.eventRewardProgress;if(!p)return '';const rarity=r.pendingRewards?.[0]?.rarity||r.offer?.[0]&&Paper.offerRarity(r.offer[0])||'common';return word('eventRewards',{n:Math.min(p.total,p.claimed+1),total:p.total,tier:labelTier(rarity)})}
 let resource=null,sig='',lastGold=null,lastLang=null;
 function resourceEntries(r){
  const entries=(r.relics||[]).map(id=>({id,kind:'relic',icon:relic(id)?.icon||'✦',name:loc(relic(id)?.name)||id}));
  for(const m of r.modifiers||[])entries.push({id:m.id,kind:'modifier',icon:m.icon||'⚠',name:loc(m.name||m.nameKey)||m.id,battles:m.remainingBattles,debuff:m.kind==='debuff'});
  return entries;
 }
 function entryButton(e){return '<button type="button" class="resource-entry'+(e.debuff?' is-debuff':'')+'" data-build-kind="'+e.kind+'" data-resource-id="'+esc(e.id)+'" aria-label="'+esc(e.name+(e.battles!=null?' '+e.battles+word('battles'):''))+'">'+icon(e.icon,e.kind==='relic'?e.id:null)+(e.battles!=null?'<b>'+e.battles+'</b>':'')+'</button>'}
 function ensureResource(onShow,onHide){
  if(resource)return resource;
  resource=document.createElement('aside');resource.id='resource-hud';resource.hidden=true;document.body.append(resource);
  const item=e=>e.target.closest?.('[data-build-kind]');
  resource.addEventListener('pointerover',e=>{if(e.pointerType!=='touch'&&item(e))onShow(item(e),false);});
  resource.addEventListener('pointerout',e=>{if(e.pointerType!=='touch'&&!resource.contains(e.relatedTarget))onHide(false);});
  resource.addEventListener('focusin',e=>{if(item(e))onShow(item(e),false);});
  resource.addEventListener('focusout',e=>{if(!resource.contains(e.relatedTarget))onHide(false);});
  resource.addEventListener('click',e=>{if(item(e))onShow(item(e),true);});
  return resource;
 }
 function layoutResource(r,rail){
  if(!resource||resource.hidden||!rail)return;
  // The optional mini-tool frame rotates the whole app 90° in portrait.
  // Convert header bounds back to logical playfield coordinates before reserving rail space.
  let rotated=false;try{const m=new DOMMatrix(getComputedStyle(document.querySelector('#app')).transform);rotated=Math.abs(m.b-1)<.001&&Math.abs(m.c+1)<.001}catch{}
  const vw=rotated?window.innerHeight:window.innerWidth,vh=rotated?window.innerWidth:window.innerHeight;
  const compact=vw<=860||vh<=560;
  const logicalRect=el=>{const b=el?.getBoundingClientRect();if(!b||!rotated)return b;return {left:b.top,right:b.bottom,top:window.innerWidth-b.right,bottom:window.innerWidth-b.left}};
  const coinW=compact?96:130,iconW=compact?24:30,gap=4, left=rotated?6:Math.max(6,resource.getBoundingClientRect().left);
  const header=document.querySelector('#app .game-header .header-core'),h=logicalRect(header);
    // The central title has priority. If no space beside it, place resources on
  // the next line and reserve independent vertical anchors for the build rail.
  const rewardReport=logicalRect(document.querySelector('.reward-report'));
  const beside=h&&h.left-left>=coinW+iconW+16&&!rewardReport;
  const top=beside?8:Math.max(8,(h?.bottom||0)+4,(rewardReport?.bottom||0)+4);
  const available=beside?Math.max(coinW,h.left-left-12):Math.min(vw-left-8,compact?coinW+5*(iconW+gap):coinW+8*(iconW+gap));
  const n=resourceEntries(r).length,max=Math.max(0,Math.floor((available-coinW-gap)/(iconW+gap)));
  const slots=Math.max(1,Math.min(compact?4:8,max));
  const direct=n<=slots?n:Math.max(0,slots-1);
  const slotSig=[direct,n,slots].join('|');
  if(resource.dataset.slotSig!==slotSig){
   resource.dataset.slotSig=slotSig;
   const arr=resourceEntries(r),more=n-direct;
   const extra=more>0?'<button type="button" class="resource-entry resource-more" aria-label="'+esc(word('overflow'))+'" data-build-kind="resources-all">+'+more+'</button>':'';
   resource.querySelector('.resource-icons').innerHTML=arr.slice(0,direct).map(entryButton).join('')+extra;
  }
  resource.style.setProperty('--resource-top',Math.round(top)+'px');
  resource.style.setProperty('--resource-w',coinW+'px');
  resource.style.setProperty('--resource-icon',iconW+'px');
  rail.style.setProperty('--resource-bottom',Math.round(top+Math.max(32,iconW+4)+6)+'px');
  document.body.style.setProperty('--economy-resource-bottom',Math.round(top+Math.max(32,iconW+4)+6)+'px');
  document.body.classList.toggle('resource-stacked',!beside);
 }
 function syncHud(r,visible,rail,onShow,onHide){
  const el=ensureResource(onShow,onHide);el.hidden=!visible;
  document.body.classList.toggle('has-resource-hud',!!visible);
  document.body.classList.toggle('economy-event-open',!!visible&&r.phase==='event');
  if(!visible){sig='';lastGold=null;lastLang=null;rail?.style.removeProperty('--resource-bottom');return;}
  const value=Math.max(0,Math.floor(r.gold||0)),entries=resourceEntries(r),lang=en()?'en':'zh';
  const next=lang+'|'+value+'|'+entries.map(e=>[e.id,e.kind,e.battles].join('/')).join('|');
  if(next!==sig){
   const d=lastGold==null?0:value-lastGold;sig=next;
   el.innerHTML='<button type="button" class="resource-gold" data-build-kind="gold" aria-label="'+esc(word('gold')+' '+value)+'">'+goldIcon+'<strong>'+value+'</strong><span>'+esc(word('gold'))+'</span>'+(d?'<i class="resource-delta '+(d<0?'is-cost':'')+'">'+plus(d)+'</i>':'')+'</button><div class="resource-icons"></div>';
   el.dataset.slotSig='';lastGold=value;lastLang=lang;
  }
  el.setAttribute('aria-label',word('gold')+' · '+word('relics')+' · '+word('modifier'));
  layoutResource(r,rail);
 }
 function resourceTooltip(r,item){
  const kind=item.dataset.buildKind,id=item.dataset.resourceId;
  if(kind==='gold'){
   const rate=1+(r.relics||[]).reduce((sum,k)=>sum+(relic(k)?.effectType==='goldBonus'?Number(relic(k).value)||0:0),0);
   return '<div class="build-pop-head">'+goldIcon+'<div class="build-pop-title"><h4>'+esc(word('gold'))+' · '+esc(r.gold||0)+'</h4></div></div>'+[[word('goldEarned'),r.goldStats?.earned||0],[word('goldSpent'),r.goldStats?.spent||0],[word('goldMult'),'×'+rate.toFixed(2)]].map(([n,v])=>'<div class="build-pop-blessing-val"><span>'+esc(n)+'</span><strong>'+esc(v)+'</strong></div>').join('');
  }
  if(kind==='relic'){
   const d=relic(id);if(!d)return '';
   return '<div class="build-pop-head"><span class="build-pop-badge is-blessing">'+icon(d.icon,id)+'</span><div class="build-pop-title"><div class="build-pop-kicker">'+esc(word(d.placeholder?'placeholder':'relic'))+'</div><h4>'+esc(loc(d.name))+'</h4></div></div><p class="build-pop-body">'+esc(loc(d.description))+'</p><p class="build-pop-quote">'+esc(loc(d.flavor))+'</p>';
  }
  if(kind==='modifier'){
   const m=(r.modifiers||[]).find(x=>x.id===id);if(!m)return '';
   return '<div class="build-pop-head"><span class="build-pop-badge">'+icon(m.icon||'⚠')+'</span><div class="build-pop-title"><div class="build-pop-kicker">'+esc(word('modifier'))+'</div><h4>'+esc(loc(m.name||m.nameKey)||m.id)+'</h4></div></div><p class="build-pop-body">'+esc(loc(m.description||m.descKey))+'</p><div class="build-pop-blessing-val"><span>'+esc(word('remaining'))+'</span><strong>'+esc(m.remainingBattles+word('battles'))+'</strong></div><p class="build-pop-scope">'+esc(word('source')+' · '+sourceName(m.sourceEventId))+'</p>';
  }
  if(kind==='resources-all')return '<h4>'+esc(word('overflow'))+'</h4><div class="resource-all-list">'+resourceEntries(r).map(e=>'<div>'+entryButton(e)+'<span>'+esc(e.name)+'</span></div>').join('')+'</div>';
  return '';
 }
 function pulseRelic(id){
  const e=[...resource?.querySelectorAll('[data-build-kind="relic"]')||[]].find(n=>n.dataset.resourceId===id)||resource?.querySelector('.resource-more');
  if(e){e.classList.remove('resource-trigger');void e.offsetWidth;e.classList.add('resource-trigger');}
 }
 return Object.freeze({show,shopFailure,shopTooltip,word,loc,rewardLoot,eventRewardTitle,syncHud,layoutResource,resourceTooltip,pulseRelic});
})();

