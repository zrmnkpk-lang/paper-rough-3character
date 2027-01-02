'use strict';
const P=Paper,L=PaperI18n,A=document.querySelector('#app'),D=document.querySelector('#help');
const English=typeof PaperEnglishUI==='undefined'?null:PaperEnglishUI,EN=!!English;
const Sound=typeof PaperGameAudio==='undefined'?null:PaperGameAudio;
const guest=window.PaperGuest?.isProduction?window.PaperGuest:null;
let skillPreview=guest?null:PaperSkillPreview.parse(location.search);
let previewHero=null,previewStart=0,previewEnd=0,previewRank=0,previewArmed=false,previewCastDone=false,previewStats=null;
const balanceOption=guest||EN?'official':new URLSearchParams(location.search).get('balance');
const manualBalance=balanceOption==='draft';
const selectedBalance=manualBalance||balanceOption===null&&PaperBalance.getAutoApply()?PaperBalance.inspectDraft(P):null;
const autoBalance=balanceOption===null&&selectedBalance?.state==='ok'&&
 Object.values(selectedBalance.draft).some(group=>Object.keys(group).length>0);
const balanceMode=manualBalance||autoBalance;
const changedBalance=balanceMode?PaperBalance.applyDraft(P,selectedBalance.draft):0;
// Keep the legacy combat snapshot and isolate every draft from official play.
// Visual projectile speeds can change without changing this campaign key.
const balanceStamp=autoBalance?JSON.stringify(PaperBalance.baseline(P,{includeProjectileSpeed:false})):'';
const balanceNamespace=autoBalance?'paper-dawn/balance-story-v1/'+
 [...balanceStamp].reduce((hash,c)=>Math.imul(hash^c.charCodeAt(0),16777619),2166136261).toString(36)+'/':'';
const storyStorage=(which)=>{
 if(guest)return guest.storage(which);
 if(skillPreview){const cache=new Map();return {getItem:key=>cache.get(key)??null,setItem:(key,value)=>cache.set(key,value),removeItem:key=>cache.delete(key)};}
 if(!balanceMode)return {
  getItem:key=>window[which].getItem(key),setItem:(key,value)=>window[which].setItem(key,value),removeItem:key=>window[which].removeItem(key)
 };
 if(autoBalance){
  const load=key=>{try{return JSON.parse(window[which].getItem(balanceNamespace+key))}catch{return null}};
  return {
   getItem:key=>{const a=load(key);return a?.stamp===balanceStamp?a.value:null},
   setItem:(key,value)=>window[which].setItem(balanceNamespace+key,JSON.stringify({stamp:balanceStamp,value})),
   removeItem:key=>{if(load(key)?.stamp===balanceStamp)window[which].removeItem(balanceNamespace+key)}
  };
 }
 const cache=new Map();
 return {getItem:key=>cache.get(key)??null,setItem:(key,value)=>cache.set(key,value),removeItem:key=>cache.delete(key)};
};
const storyLocal=storyStorage('localStorage'),storySession=storyStorage('sessionStorage');
if(balanceMode){
 const {state}=selectedBalance;
 const banner=document.createElement('aside');
 banner.className='balance-trial-banner';
 banner.setAttribute('aria-label',L.t('balanceBannerAria'));
 const label=document.createElement('strong');
 label.textContent=changedBalance?L.t(autoBalance?'balanceAutoApplied':'balanceManualApplied',{n:changedBalance}):state==='invalid'?L.t('balanceInvalid'):L.t('balanceNone');
 banner.append(label);
 for(const [href,text] of [['workbench.html#balance',L.t('balanceLinkBoard')],['./?balance=official',L.t('balanceLinkOfficial')]]){
  const a=document.createElement('a');a.href=href;a.textContent=text;banner.append(a);
 }
 document.body.prepend(banner);
}
const key=EN&&!guest?'paper-dawn/party-en-v1':'paper-dawn/party-v1',drawKey=key+'/lead-offer',squadKey=key+'/squad-draft',stageKey=key+'/book-stage',H=P.heroes;
const heroInfo=id=>L.hero(id,H[id]);
const heroName=id=>L.heroTitle(id,H[id]?.title||'');
const enemyTitle=id=>L.enemyName(id,P.names[id]||'');
const chapterTitle=st=>L.chapterName(st.ch,st.name);
let leadOffer=[],squadPicks=[],squadLeader=null,focusedHero=null,bookStage='cover',flipTimer=0,enteringTavern=false;
function saveDraft(){
 try{storyLocal.setItem(squadKey,JSON.stringify({picks:squadPicks,lead:squadLeader}))}catch{}
}
function rollLeads(){
 leadOffer=P.drawLeads();squadPicks=[];squadLeader=null;focusedHero=null;selected=leadOffer[0];
 try{storyLocal.setItem(drawKey,JSON.stringify(leadOffer))}catch{}
 saveDraft();
}
function setBookStage(s){bookStage=s;try{if(s==='cover')storySession.removeItem(stageKey);else storySession.setItem(stageKey,s)}catch{}}
try{const saved=storySession.getItem(stageKey);if(saved==='prologue'||saved==='tavern')bookStage=saved}catch{}
// Safe foot anchors on the painted right-hand floor, measured in book space.
const tavernSpots=Object.freeze([
 {x:53.4,y:68.1,mx:17,my:47,facing:1},
 {x:64.4,y:66.3,mx:50,my:45,facing:-1},
 {x:77.5,y:64.8,mx:82,my:48,facing:-1},
 {x:58.8,y:76.9,mx:18,my:88,facing:1},
 {x:70.7,y:77.0,mx:50,my:90,facing:1},
 {x:83.3,y:75.1,mx:82,my:87,facing:-1}
]);
function tavernPose(id,idx){
 const s=tavernSpots[idx]||tavernSpots[0];
 // Stable per deal: selecting a guest or reloading the same deal never moves them.
 let seed=0;
 for(const char of leadOffer.join('|')+'|'+id+'|'+idx)seed=(Math.imul(seed,31)+char.charCodeAt(0))>>>0;
 const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const y=s.y+(roll()-.5)*1.15,my=s.my+(roll()-.5)*2;
 return {x:s.x+(roll()-.5)*1.7,y,mx:s.mx+(roll()-.5)*2,my,
  roomDepth:.60+(y-64)*.021,depth:.80+(my-45)*.0045,
  facing:roll()<.25?-s.facing:s.facing,lean:(roll()-.5)*3.6,
  z:2+Math.round(y-64),delay:-roll()*3,dur:2.85+roll()*.95};
}
const forestFireflies=Object.freeze([[23,58,0],[29,64,.8],[35,53,1.5],[42,66,.4],[47,57,1.9],[53,62,1.1],[57,49,.6]]);
const crownSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 17.6L5.1 8.4L9.4 12L12 5.5L14.6 12L18.9 8.4L20.6 17.6H3.4Z"/><path d="M4.2 20H19.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="4.2" r="1.25"/><circle cx="4.8" cy="7.4" r="1.05"/><circle cx="19.2" cy="7.4" r="1.05"/></svg>';
const checkSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.8 12.6L9.7 17.4L19.4 7.1" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const exitArrowSvg='<svg viewBox="0 0 44 28" aria-hidden="true"><path d="M3 14H33" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M23 5L35 14L23 23" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14L13 10.5L18 14L13 17.5Z"/></svg>';
const signBracketSvg='<svg class="sign-ironwork" viewBox="0 0 280 68" aria-hidden="true"><path d="M12 24 C24 8, 44 8, 54 24 H226 C236 8, 256 8, 268 24" fill="none" stroke="#221914" stroke-width="7" stroke-linecap="round"/><path d="M12 24 C24 8, 44 8, 54 24 H226 C236 8, 256 8, 268 24" fill="none" stroke="#cfa35d" stroke-width="1.7" stroke-linecap="round" opacity=".78"/><path d="M120 24 C126 6, 154 6, 160 24" fill="none" stroke="#221914" stroke-width="5.5"/><circle cx="140" cy="12" r="4.8" fill="#ecc06a" stroke="#20150f" stroke-width="1.6"/><g stroke="#241a15" stroke-width="4.4" fill="none"><line x1="74" y1="24" x2="74" y2="63"/><line x1="206" y1="24" x2="206" y2="63"/></g><g stroke="#d8b06a" stroke-width="1.5" stroke-dasharray="6 4" fill="none"><line x1="74" y1="26" x2="74" y2="61"/><line x1="206" y1="26" x2="206" y2="61"/></g><circle cx="74" cy="24" r="4.8" fill="#cfa056" stroke="#1c120c" stroke-width="1.6"/><circle cx="206" cy="24" r="4.8" fill="#cfa056" stroke="#1c120c" stroke-width="1.6"/><circle cx="74" cy="61" r="4.2" fill="#e2b96c" stroke="#1c120c" stroke-width="1.5"/><circle cx="206" cy="61" r="4.2" fill="#e2b96c" stroke="#1c120c" stroke-width="1.5"/></svg>';
const gearSvg='<svg class="settings-gear-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.4 2.4h3.2l.6 2.3a7.6 7.6 0 0 1 1.9.8l2-1.2 2.3 2.3-1.2 2c.3.6.6 1.2.8 1.9l2.3.6v3.2l-2.3.6a7.6 7.6 0 0 1-.8 1.9l1.2 2-2.3 2.3-2-1.2a7.6 7.6 0 0 1-1.9.8l-.6 2.3h-3.2l-.6-2.3a7.6 7.6 0 0 1-1.9-.8l-2 1.2-2.3-2.3 1.2-2a7.6 7.6 0 0 1-.8-1.9l-2.3-.6v-3.2l2.3-.6c.2-.7.5-1.3.8-1.9l-1.2-2L5.9 4.3l2 1.2c.6-.3 1.2-.6 1.9-.8l.6-2.3Z"/><circle cx="12" cy="12" r="3.4" fill="#171b27"/></svg>';
const headerVineSvg=s=>'<svg class="header-vine-svg" viewBox="0 0 260 64" fill="none" aria-hidden="true"><defs><linearGradient id="vineGold-'+s+'" x1="0" y1="0" x2="260" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f7df9d"/><stop offset=".48" stop-color="#d8ac5d"/><stop offset="1" stop-color="#9e7230"/></linearGradient></defs><g stroke="#140e08" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity=".68"><path d="M258 34 C230 34, 214 14, 184 18 C154 22, 138 42, 104 38 C72 34, 54 18, 26 24 C14 27, 7 33, 4 38"/><path d="M226 24 C216 8, 198 6, 184 12"/><path d="M168 24 C156 10, 136 8, 118 18"/><path d="M126 37 C108 50, 84 52, 62 42"/><path d="M78 30 C64 16, 44 12, 24 14"/></g><g stroke="url(#vineGold-'+s+')" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M258 34 C230 34, 214 14, 184 18 C154 22, 138 42, 104 38 C72 34, 54 18, 26 24 C14 27, 7 33, 4 38"/><path d="M226 24 C216 8, 198 6, 184 12"/><path d="M168 24 C156 10, 136 8, 118 18"/><path d="M126 37 C108 50, 84 52, 62 42"/><path d="M78 30 C64 16, 44 12, 24 14"/><path d="M242 32 C232 45, 214 48, 202 42 C194 38, 196 31, 204 32" stroke-width="1.6"/><path d="M148 30 C140 44, 122 50, 112 45 C106 42, 109 36, 116 37" stroke-width="1.5"/><path d="M54 24 C44 36, 28 42, 16 37 C11 35, 13 30, 19 31" stroke-width="1.4"/></g><g fill="url(#vineGold-'+s+')" stroke="#1b1209" stroke-width=".9"><path d="M244 28 C236 16, 224 12, 214 16 C222 24, 232 30, 244 28Z"/><path d="M214 19 C206 7, 192 4, 182 9 C191 17, 202 22, 214 19Z"/><path d="M196 22 C188 33, 174 38, 164 34 C172 25, 184 20, 196 22Z"/><path d="M168 21 C159 9, 144 6, 134 11 C143 19, 155 24, 168 21Z"/><path d="M142 33 C131 44, 116 49, 104 45 C115 36, 128 31, 142 33Z"/><path d="M114 35 C105 23, 91 19, 80 23 C89 32, 101 37, 114 35Z"/><path d="M90 36 C80 46, 66 50, 55 46 C64 38, 76 34, 90 36Z"/><path d="M68 25 C59 14, 46 10, 35 14 C44 22, 55 27, 68 25Z"/><path d="M40 24 C32 16, 20 15, 11 20 C20 26, 30 28, 40 24Z"/><circle cx="250" cy="24" r="2.2"/><circle cx="177" cy="11" r="2"/><circle cx="122" cy="14" r="1.9"/><circle cx="72" cy="17" r="1.8"/><circle cx="24" cy="31" r="1.6"/><circle cx="6" cy="37" r="1.5"/></g></svg>';
const titleSwirlSvg='<svg class="title-swirl" viewBox="0 0 64 20" fill="none" aria-hidden="true"><path d="M62 10 H24 C16 10, 12 4, 6 6 C2 7.5, 2.5 13, 7 13.5 C11 14, 13 10.5, 10 8.8" stroke="#e4bf76" stroke-width="1.45" stroke-linecap="round"/><path d="M42 10 C36 10, 32 16, 25 15.5 C21 15.2, 20 12.2, 23 11.4" stroke="#c89c52" stroke-width="1.15" stroke-linecap="round"/><circle cx="51" cy="10" r="1.8" fill="#f3d68e"/></svg>';
const progressCurlSvg='<svg class="progress-curl" viewBox="0 0 38 18" fill="none" aria-hidden="true"><path d="M36 9 H14 C9 9, 6 4, 3 5.8 C1 7, 1.5 11.5, 5 12 C8 12.5, 9.5 9.6, 7.2 8.4" stroke="#d3a85d" stroke-width="1.4" stroke-linecap="round"/><circle cx="23" cy="9" r="1.6" fill="#edd08b"/></svg>';
const settingsCornerSvg='<svg class="settings-corner-svg" viewBox="0 0 212 128" fill="none" aria-hidden="true"><defs><linearGradient id="brassGear" x1="140" y1="16" x2="210" y2="120" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f5dc9b"/><stop offset=".5" stop-color="#c99a4d"/><stop offset="1" stop-color="#7c5522"/></linearGradient><linearGradient id="cornerBg" x1="0" y1="0" x2="212" y2="112" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#282321" stop-opacity=".92"/><stop offset=".6" stop-color="#191c28" stop-opacity=".95"/><stop offset="1" stop-color="#2c2219" stop-opacity=".94"/></linearGradient></defs><path d="M16 0 H212 V114 L198 100 V80 C198 68, 190 60, 178 60 H42 C24 60, 14 48, 14 30 V14 L2 0 Z" fill="url(#cornerBg)" stroke="#c79b52" stroke-width="1.6"/><path d="M22 4 H207 V94 C202 88, 195 72, 182 55 H44 C28 55, 19 46, 19 29 V12 Z" fill="none" stroke="#856330" stroke-width="1" opacity=".8"/><g transform="translate(178 72)" fill="url(#brassGear)" stroke="#23160c" stroke-width="1.2"><path d="M-4-23 h8 l1.8 5.4 a18 18 0 0 1 4.4 1.8 l4.8-2.8 5.6 5.6-2.8 4.8 a18 18 0 0 1 1.8 4.4 l5.4 1.8 v8 l-5.4 1.8 a18 18 0 0 1-1.8 4.4 l2.8 4.8-5.6 5.6-4.8-2.8 a18 18 0 0 1-4.4 1.8 l-1.8 5.4 h-8 l-1.8-5.4 a18 18 0 0 1-4.4-1.8 l-4.8 2.8-5.6-5.6 2.8-4.8 a18 18 0 0 1-1.8-4.4 l-5.4-1.8 v-8 l5.4-1.8 a18 18 0 0 1 1.8-4.4 l-2.8-4.8 5.6-5.6 4.8 2.8 a18 18 0 0 1 4.4-1.8 Z"/><circle r="11.5" fill="#1b1922" stroke="#dcb368" stroke-width="1.5"/><path d="M-11 0 H11 M0-11 V11 M-8-8 L8 8 M8-8 L-8 8" stroke="#c89a4d" stroke-width="2"/><circle r="4.2" fill="#f3d68f" stroke="#22150b" stroke-width="1.1"/></g><g transform="translate(198 106)" fill="url(#brassGear)" stroke="#23160c" stroke-width="1.1"><path d="M-3-14 h6 l1.2 3.4 a11 11 0 0 1 2.8 1.2 l3-1.8 3.6 3.6-1.8 3 a11 11 0 0 1 1.2 2.8 l3.4 1.2 v6 l-3.4 1.2 a11 11 0 0 1-1.2 2.8 l1.8 3-3.6 3.6-3-1.8 a11 11 0 0 1-2.8 1.2 l-1.2 3.4 h-6 l-1.2-3.4 a11 11 0 0 1-2.8-1.2 l-3 1.8-3.6-3.6 1.8-3 a11 11 0 0 1-1.2-2.8 l-3.4-1.2 v-6 l3.4-1.2 a11 11 0 0 1 1.2-2.8 l-1.8-3 3.6-3.6 3 1.8 a11 11 0 0 1 2.8-1.2 Z"/><circle r="6" fill="#1b1922" stroke="#d5ab60" stroke-width="1.2"/><circle r="2.5" fill="#f3d68f"/></g><g transform="translate(196 36)" fill="url(#brassGear)" stroke="#23160c" stroke-width="1"><path d="M-2.5-11 h5 l1 2.6 a8.5 8.5 0 0 1 2.2.9 l2.4-1.4 2.8 2.8-1.4 2.4 a8.5 8.5 0 0 1 .9 2.2 l2.6 1 v5 l-2.6 1 a8.5 8.5 0 0 1-.9 2.2 l1.4 2.4-2.8 2.8-2.4-1.4 a8.5 8.5 0 0 1-2.2.9 l-1 2.6 h-5 l-1-2.6 a8.5 8.5 0 0 1-2.2-.9 l-2.4 1.4-2.8-2.8 1.4-2.4 a8.5 8.5 0 0 1-.9-2.2 l-2.6-1 v-5 l2.6-1 a8.5 8.5 0 0 1 .9-2.2 l-1.4-2.4 2.8-2.8 2.4 1.4 a8.5 8.5 0 0 1 2.2-.9 Z"/><circle r="4.2" fill="#1b1922" stroke="#d7ae62" stroke-width="1"/></g><circle cx="28" cy="14" r="2.2" fill="#e6be72"/><circle cx="32" cy="48" r="2" fill="#c79b52"/></svg>';
const pedestalWingSvg=s=>'<svg class="pedestal-wing-svg" viewBox="0 0 48 86" preserveAspectRatio="none" fill="none" aria-hidden="true"><defs><linearGradient id="pedWood-'+s+'" x1="0" y1="0" x2="48" y2="86" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#644429"/><stop offset=".42" stop-color="#362214"/><stop offset="1" stop-color="#150d08"/></linearGradient><linearGradient id="pedBrass-'+s+'" x1="0" y1="0" x2="44" y2="80" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff0bc"/><stop offset=".45" stop-color="#d7ab5b"/><stop offset="1" stop-color="#7c5422"/></linearGradient></defs><path d="M48 4 H29 C20 4, 16 11, 15 23 L10 64 C8 75, 4 81, 0 85 H48 Z" fill="url(#pedWood-'+s+')" stroke="#d8ae60" stroke-width="1.8"/><path d="M48 10 H31 C24 10, 20 16, 19 26 L14 65 C13 73, 9 78, 5 82 H48" fill="none" stroke="#855e2e" stroke-width="1.15"/><path d="M46 9 C32 9, 23 16, 21 30 C19 42, 15 57, 7 73 C14 71, 21 64, 24 55 C26 48, 23 42, 18 44 C15 46, 16 51, 20 51" stroke="url(#pedBrass-'+s+')" stroke-width="2.2" stroke-linecap="round"/><path d="M45 19 C35 19, 29 25, 28 35 C27 42, 32 45, 36 42" stroke="#f0cd80" stroke-width="1.45" stroke-linecap="round"/><path d="M45 76 H17" stroke="#c89a4d" stroke-width="1.2" opacity=".72"/><circle cx="34" cy="13" r="2.4" fill="#fff0b8" stroke="#22140b" stroke-width=".95"/><circle cx="39" cy="28" r="1.7" fill="#e5be70" stroke="#22140b" stroke-width=".8"/><circle cx="15" cy="76" r="2.5" fill="#f0cb7e" stroke="#22140b" stroke-width=".95"/></svg>';
const loadingLoreTips=Object.freeze([
 {title:'执灯同行，方破永夜',body:'翻开每一页残章皆可择取赐福，留意角色站位与大招翻转时机，以暖火驱散长夜。'},
 {title:'唯主将可鸣全队之令',body:'酒馆中推举的领队会点亮全队主将技；布阵时轻点两位队友即可直接互换站位。'},
 {title:'怒盈百点，残页绽金',body:'每秒回怒、普攻与受击皆会积蓄怒气，满百自动绽放大招，把握前排承伤节奏。'},
 {title:'页末回春，故友归列',body:'每战获胜后全队恢复两成最大生命，阵亡伙伴亦会随书页翻动重返冒险队列。'}
]);
let loadingRaf=0,loadingTipIdx=0,loadingStep=null;
const demonSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 3.6C3.7 6.5 4.4 9.2 6.3 10.8C5.6 11.9 5.3 13.3 5.6 14.8C6.1 18.2 8.8 20.6 12 20.6C15.2 20.6 17.9 18.2 18.4 14.8C18.7 13.3 18.4 11.9 17.7 10.8C19.6 9.2 20.3 6.5 19.4 3.6C17.8 5.7 16.1 6.9 14.3 7.3C13.6 7.1 12.8 7 12 7C11.2 7 10.4 7.1 9.7 7.3C7.9 6.9 6.2 5.7 4.6 3.6Z"/><path d="M8.1 13.1L11.1 14.4L8.6 15.5Z" fill="#1c0808"/><path d="M15.9 13.1L12.9 14.4L15.4 15.5Z" fill="#1c0808"/><path d="M9.6 17.4L10.8 16.5L12 17.5L13.2 16.5L14.4 17.4" fill="none" stroke="#1c0808" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let departTimers=[],pendingRun=null;
function clearDepartTimers(){departTimers.forEach(t=>clearTimeout(t));departTimers=[];cancelAnimationFrame(loadingRaf);loadingRaf=0;loadingStep=null;}
const bodySize=PaperSize;
const enemyScaleVars=Object.entries(P.enemies.bodyRatios(bodySize.paladin,bodySize.blossom)).map(([k,v])=>'--enemy-'+k+':'+v).join(';');
function skillNames(u,k){
 if(!u.ally){const m=P.enemies.cards[u.id]?.[k];return m?L.enemyMoveTitle(u.id,k,m.title):'';}
 const h=H[u.id];if(!h)return '';
 if(k==='leader')return L.heroLeaderName(u.id,h.leader.split('｜')[0]);
 const i=k==='ult'?2:k==='passive'?0:1;
 return L.heroSkillName(u.id,i,h.moves[i][0]);
}

const enemyArt=u=>P.enemies.cards[u.id].art;
const enemyURL=u=>P.enemies.sprite(P.enemies.cards[u.id]);
const figureStyle=id=>'--hero-size:'+(bodySize[id]||1)+(id==='blossom'?';--hover-lift:6cqh':'');

let r=null,b=null,selected=null,speed=1,paused=false,tick=0,last=0,carry=0,drag=null,draggedAt=-Infinity,visited=false;
const art=(id,pose='idle')=>'assets/heroes/'+id+'-'+pose+'.webp?e1';
const PM=PaperMotion;
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)');
const qualityKey='paper-dawn/stage-quality';
const ultGlassKey='paper-dawn/ult-stage-glass';
function initialQuality(){
 let saved;
 try{saved=localStorage.getItem(qualityKey)}catch{}
 if(saved==='high'||saved==='low')return saved;
 return navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4?'low':'high';
}
function initialUltGlass(){
 try{return localStorage.getItem(ultGlassKey)!=='off'}catch{return true}
}
let ultStageGlass=initialUltGlass();
const Stage=window.StageEngine||null;
if(Stage){
 Stage.init({reducedMotion:lessMotion.matches,quality:initialQuality()});
 lessMotion.addEventListener?.('change',e=>Stage.setReducedMotion(e.matches));
}
const stageCancel=()=>{if(Stage)Stage.cancelTransition();else window.PaperTurn?.cancel()};
const stageTurn=(host,opts)=>{
 if(Stage)return Stage.turnPage(null,null,{...opts,host});
 if(window.PaperTurn)return PaperTurn.play(host,opts);
 opts.onReveal?.();opts.onDone?.();return null;
};
// E atlas, four columns and two rows. Last cell is a transparent gutter.
const artSlots=Object.freeze({ready:0,strike:1,idle:2,'skill-cast':3,charge:4,cast:5,settle:6,'skill-ready':0,'skill-settle':6});
const basicSlots=Object.freeze({ready:0,windup:1,strike:2});
function poseSlot(id,pose,type){
 if(type==='basic'&&Object.hasOwn(basicSlots,pose))return basicSlots[pose];
 if(pose==='skill-windup')return id==='ember'?5:4;
 return artSlots[pose];
}
const webglUlts=new Set();
const swordGhostUntil=new Map();
const captainThrows=new Map(),captainTossArt='assets/heroes/captain-rum-throw.webp?v=rum-throw1';
const captainTossHand=Object.freeze({x:.665,y:.218});
const rumFlight=e=>Math.min(.66,.40+.045*Math.hypot(e.dst.x-e.src.x,e.dst.y-e.src.y));
const swordGhostArt=Object.freeze(['assets/heroes/swordsman-flash-1.webp?v=two-strikes1','assets/heroes/swordsman-flash-2.webp?v=two-strikes1']);
// The two specialist sword afterimages have anatomy-based registration in PaperMotionRig.
// Stable visual-only pseudo-randomness; never consumes combat RNG.
function swordPose(cast,beat){let seed=(Math.imul((cast||1),0x9e3779b1)^Math.imul(beat||1,0x85ebca6b))>>>0;seed=Math.imul(seed^(seed>>>16),0x7feb352d)>>>0;seed=Math.imul(seed^(seed>>>15),0x846ca68b)>>>0;return (seed^(seed>>>16))&1;}
// These casts already have a full battlefield performance; the banner stays
// in the roster so it cannot cover the volley, shields or the start of a storm.
const inRosterUlt=new Set(['frostmage','hunter','captain','cleric','paladin']);
let visual=0,acting=new Map,recovering=new Map,hitFlashes=new Map,scheduled=[],present=[],shown=[],endAt=null,strikes=new Map,ultCards=new Map;
const CF=typeof PaperCombatFeel==='undefined'?null:PaperCombatFeel;
const atlas=id=>'assets/heroes/'+id+'-motion.webp?e1';
const hunterRainRelease='assets/heroes/hunter-rain-release.webp?v=1';
const hunterUpBow=Object.freeze({x:333/512,y:78/320}),hunterFollowBow=Object.freeze({x:333/512,y:69/320});
// Hand-measured muzzle of gunslinger-motion.webp: charge cell 4, fire cell 5.
const sniperScopeMuzzle=Object.freeze({x:339/512,y:49/320});
const sniperReleaseMuzzle=Object.freeze({x:398/512,y:122/320});
const sniperAimMuzzles=Object.freeze([[333,224],[359,136],[376,125]].map(([x,y])=>Object.freeze({x:x/512,y:y/320})));
const basicAtlas=id=>PaperDuo.frame(id,'basic',0)?.src||'assets/heroes/'+id+'-basic.webp';
const castArt=(id,kind)=>PaperDuo.frame(id,kind,0)?.src;
function validHeroSheet(f,img){return !!(f&&motionIsReady(img)&&img.naturalWidth===(f.cellWidth||512)*f.cols&&img.naturalHeight===320*f.rows);}
function castReady(f){return f&&validHeroSheet(f,motionImages.get(f.src)||motionSheet(f.src))?f:null;}
const walkAtlas=id=>PaperDuo.frame(id,'walk',0)?.src;
const frostHoldAtlas='assets/heroes/frostmage-ult-channel.webp?v=1';
const frostTimes=new WeakMap();
function frostPose(field,sample,still){
 if(still)return 1;
 const start=frostTimes.get(field)??sample,age=Math.max(0,sample-start);
 if(age<.12)return 0;
 const beat=(age-.12)%.84;
 // Reach → press into the blizzard → briefly gather before the next push.
 return beat<.32?1:beat<.72?2:0;
}
const walkTracks=new WeakMap(), motionImages=new Map(), maxHeroSheets=32;
function motionSheet(src,priority='auto'){
 if(!src)return null;
 let img=motionImages.get(src);
 if(!img){
  img=new Image;img.decoding='async';img.fetchPriority=priority;
  img.src=src;
 }else{
  motionImages.delete(src);
  if(priority==='auto'&&img.fetchPriority==='low')img.fetchPriority='auto';
 }
 // Do not pin an entire roster's decoded images after repeated recruits or restarts.
 motionImages.set(src,img);
 if(motionImages.size>maxHeroSheets)motionImages.delete(motionImages.keys().next().value);
 return img
}
const motionIsReady=img=>Boolean(img?.complete&&img.naturalWidth>0);
const EM=typeof PaperEnemyMotion==='undefined'?null:PaperEnemyMotion;
const enemyFrames=new Map();
function enemySheet(src){if(!src)return null;let img=enemyFrames.get(src);if(!img){img=new Image;img.decoding='async';img.src=src;enemyFrames.set(src,img)}return img}
function warmEnemies(units){enemyFrames.clear();if(!EM)return;for(const u of units)if(!u.ally){for(const k of ['basic','skill','ult'])enemySheet(EM.frame(u.id,k,0)?.src);if(u.id==='boss')enemySheet(EM.channelFrame?.('boss','ult',0)?.src)}}
const warmParty=(ids,walk=!lessMotion.matches)=>ids.flatMap(id=>[
 motionSheet(atlas(id)),motionSheet(basicAtlas(id)),...['skill','ult'].map(kind=>castArt(id,kind)).filter(Boolean).map(src=>motionSheet(src)),...(walk?[motionSheet(walkAtlas(id))]:[]),
 ...(id==='frostmage'?[motionSheet(frostHoldAtlas)]:[]),
 ...(id==='swordsman'?swordGhostArt.map(src=>motionSheet(src)):[]),
 ...(id==='captain'?[motionSheet(captainTossArt)]:[])
]).filter(Boolean);
function warmTavern(){
 if(!lessMotion.matches)for(const id of new Set([...squadPicks,focusedHero]))if(id)motionSheet(walkAtlas(id),'low');
}
const warmAtlas=(ids,source)=>ids.map(id=>{const img=new Image;img.decoding='async';img.src=source(id);return img});
const bookPreloaded=warmAtlas(['desk-bg.webp?v=desk-remaster1','book-cover-traveler.webp',...(EN?['book-cover-traveler-en.webp']:[]),'interface-ui/wax-seal-ring.webp?v=1','interface-ui/guide-parchment-note.webp?v=3','interface-ui/settings-watch.webp?v=1','interface-ui/loading-tip-note.webp?v=1','interface-ui/loading-bar-frame.webp?v=1','interface-ui/loading-bar-fill.webp?v=1','interface-ui/loading-bar-spark.webp?v=1','book-open-shell.webp','spread-forest-art.webp','popup-pine-left.webp','popup-pine-right.webp','tavern-building.webp','spread-tavern-room.webp','popup-tavern-bar.webp','tavern-keeper.webp?v=2','loading-book-spread.webp?v=2','vista-woods.webp'],f=>'assets/'+f);
if(window.PaperTurn)PaperTurn.preload(['assets/spread-forest-art.webp','assets/tavern-building.webp','assets/spread-tavern-room.webp','assets/popup-tavern-bar.webp','assets/loading-book-spread.webp']);
const keeperQuotes=Object.freeze({
 frostmage:'「<strong>冰法师塞蕾娜</strong>？她的霜镜魔法可帮了我大忙——大热天连冰窖都省了，弹指就能帮我冻冻酒杯！」',
 warden:'「<strong>夜巡者薇拉</strong>脚步轻得像猫，上回地窖溜进偷酒贼，她弯月刃一闪，贼人全乖乖把酒桶扛回来了。」',
 hunter:'「<strong>星弦猎手伊莱恩</strong>眼力准得吓人！大堂高处蜡烛灭了，她随手一箭擦着烛芯飞过，顺带帮我点着了灯。」',
 ember:'「<strong>烬火祭司皮平</strong>点壁炉是一把好手，可喝高了总爱抛火球助兴，我这橡木房梁至今还留着三块焦印呢！」',
 paladin:'「<strong>圣骑士洛岑</strong>往吧台边一站就没人敢闹事，上回暴风雪压歪门廊，硬是他举着晨光盾帮我撑了一宿。」',
 gunslinger:'「<strong>火枪手伊凡</strong>枪法绝了！新酒桶的木塞卡死撬不开，他三步外『砰』地一枪——木塞飞出，酒却一滴没洒！」',
 cleric:'「<strong>神官苔纱</strong>心善得很。醉汉们摔青了膝盖或是宿醉哀嚎，她轻念一句圣言就全好，比我的醒酒汤灵十倍！」',
 axeman:'「<strong>巨斧手格伦</strong>一顿能喝三大桶黑麦啤，不过后院硬得像铁的橡木柴，他抡斧两下就劈齐了——就是差点劈坏门槛。」',
 swordsman:'「<strong>剑客岚</strong>出剑快得看不清！我正切不动陈年风干火腿，她走过轻弹剑鞘——『咔嗒』归鞘，火腿已切得薄如蝉翼。」',
 druid:'「<strong>德鲁伊茵萝</strong>只要在窗台边坐一会儿，我那几盆快枯的啤酒花藤就蹭蹭抽新芽，酿出的麦酒都香甜三分！」',
 bard:'「<strong>吟游诗人弥音</strong>一弹琴，我这酒馆生意立马翻倍，壮汉旅人都听得眉开眼笑——就是大家太入迷，老忘了结账！」',
 nightwatch:'「<strong>守夜人奥伦</strong>最爱跟长夜较劲。打烊前他提着灯杖往门口一站、轻敲铜钟，连暗林里的饿狼都夹着尾巴绕道走。」',
 captain:'「<strong>船长罗安</strong>浑身都是海盐与朗姆酒味儿。真碰上硬茬子，他一声号令稳得像压舱铁锚，跟他出海准保心里踏实。」',
 alchemist:'「<strong>炼金学徒妮珂</strong>总拿我的苹果酒做蒸馏，配出的气泡饮喝完浑身冒劲儿——就是上回打翻凝胶瓶，把我靴子粘了一天。」',
 blossom:'「<strong>精灵花仙莉露</strong>爱飘在吊灯旁抿蜂蜜露。别看她娇小爱撒花瓣，那些花粉落进坏蛋眼里，可比辣椒酒还呛人！」',
 witchdoctor:'「<strong>巫医乌铎</strong>上回拿一把草叶帮伙计敷伤，转身又把同一片林子的孢子拿来驱走讨债的。那只装孢子的布袋，我可不让他拎进厨房。」',
 tinkerer:'「<strong>巧匠拜伦</strong>简直是戈多雷酒馆的救星！吱呀响的楼梯、漏酒的铜龙头，他敲几颗铆钉就修得比新还牢，说是在练手呢。」',
 stormcaller:'「<strong>飓风术士席岚</strong>一进门，满屋烟味灰尘就被清风卷个干净，省了我不少打扫工夫——可千万别惹她在酒架边生气！」'
});
const img=(id,pose='idle')=>'<img alt="" draggable="false" '+(pose==='idle'?'class="hero-art'+(id==='blossom'?' flying':'')+'" style="'+figureStyle(id)+'" ':'')+'src="'+art(id,pose)+'">';
const btn=(cmd,text,c='')=>'<button type="button" class="'+c+'" data-cmd="'+cmd+'">'+text+'</button>';
const resumablePhases=new Set(['deploy','reward','recruit','event']);
function readCampaign(){
 try{
  const saved=JSON.parse(storyLocal.getItem(key));
  if(!saved||!Object.hasOwn(H,saved.lead)||!Number.isInteger(saved.stage)||
     !Array.isArray(saved.party)||!saved.party.every(p=>p&&Object.hasOwn(H,p.id)&&Array.isArray(p.skills))||
     !Array.isArray(saved.offer))return null;
  const a=P.migrate?P.migrate(saved):saved;
  return P.stages[a.stage]&&(a.phase==='end'||resumablePhases.has(a.phase))?a:null;
 }catch{return null}
}
function writeCampaign(run){
 try{storyLocal.setItem(key,JSON.stringify(run));return true}catch{return false}
}
function save(){return r?writeCampaign(r):false}
function unfinishedCampaign(){
 const a=readCampaign();
 return a&&resumablePhases.has(a.phase)?a:null;
}
// Returning to the cover or refreshing must not erase an existing slot.
if(readCampaign())bookStage='cover';
{
 try{leadOffer=JSON.parse(storyLocal.getItem(drawKey))||[]}catch{}
 if(!Array.isArray(leadOffer)||new Set(leadOffer).size!==6||leadOffer.length!==6||!leadOffer.every(id=>H[id]))rollLeads();
 else{
  selected=leadOffer[0];
  try{
   const d=JSON.parse(storyLocal.getItem(squadKey));
   if(d&&Array.isArray(d.picks)){
    squadPicks=[...new Set(d.picks.filter(id=>leadOffer.includes(id)))].slice(0,3);
    squadLeader=squadPicks.includes(d.lead)?d.lead:(squadPicks[0]||null);
   }
  }catch{}
 }
}
const settingsBtn=()=>'<button type="button" class="plain settings-btn" data-cmd="settings" aria-label="'+L.t('settingsBtnAria')+'" title="'+L.t('settingsBtnTitle')+'">'+settingsCornerSvg+'<span class="settings-face">'+gearSvg+'<span class="settings-label">'+L.t('settingsBtnLabel')+'</span></span></button>';
const header=(title,subtitle,extra='')=>'<header class="game-header"><div class="header-core"><div class="header-sub-wrap"><span class="header-vine vine-l" aria-hidden="true">'+headerVineSvg('l')+'</span><small>'+subtitle+'</small><span class="header-vine vine-r" aria-hidden="true">'+headerVineSvg('r')+'</span></div><div class="header-banner"><span class="banner-tail tail-l" aria-hidden="true"></span><span class="banner-tail tail-r" aria-hidden="true"></span><div class="header-banner-plate"><span class="swirl-l" aria-hidden="true">'+titleSwirlSvg+'</span><h2>'+title+'</h2><span class="swirl-r" aria-hidden="true">'+titleSwirlSvg+'</span></div></div>'+(extra?'<div class="header-progress-cradle'+(extra.includes('role="progressbar"')?' has-stage-progress':'')+'"><span class="curl-l" aria-hidden="true">'+progressCurlSvg+'</span>'+extra+'<span class="curl-r" aria-hidden="true">'+progressCurlSvg+'</span></div>':'')+'</div>'+settingsBtn()+'</header>';
const progressAttr=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function stageTip(n,eventType,ch,bossSlotId){
 const stem=L.t('progressStageTip',{n});
 if(bossSlotId){
  const slot=P.enemies.bossSlot(ch,bossSlotId),card=slot&&P.enemies.cards[slot.cardId];
  return stem+L.t('progressBossSuffix')+(card?' · '+enemyTitle(card.id):'')+(slot?.placeholder?' · '+L.t('progressBossPlaceholder',{n:slot.slot}):'');
 }
 return stem+(eventType!=='battle'?L.t('progressEventSuffix'):'');
}
function stageProgress(st){
 const list=P.stages.filter(x=>x.ch===st.ch),total=list.length,win=3,regular=total-1;
 const hasMoreLeft=st.n>win+1,hasMoreRight=st.n+win<regular;
 const firstCol=Math.max(0,win-(st.n-1)),lastCol=Math.min(win*2,win+(regular-st.n));
 const trackLeft=hasMoreLeft?0:((firstCol+.5)/(win*2+1))*100;
 const trackRight=hasMoreRight?100:((lastCol+.5)/(win*2+1))*100;
 const trackW=Math.max(0,trackRight-trackLeft);
 const fillPct=trackW>0?Math.max(0,Math.min(100,((50-trackLeft)/trackW)*100)):0;
 const slots=[];
 for(let d=-win;d<=win;d++){
  const targetN=st.n+d,dist=Math.abs(d);
  if(targetN<1||targetN>regular){
   slots.push('<span class="stage-slot is-empty" aria-hidden="true"></span>');
   continue;
  }
  const x=list[targetN-1],special=x.eventType!=='battle';
  const cls='stage-dot dist-'+dist+(x.n<st.n?' done':x.n===st.n?' now':'')+(special?' is-event':'');
  const tip=progressAttr(stageTip(x.n,x.eventType,st.ch));
  slots.push('<span class="stage-slot"><span class="'+cls+'" data-stage-n="'+x.n+'" data-event-type="'+x.eventType+'" title="'+tip+'" aria-label="'+tip+'"'+(x.n===st.n?' aria-current="step"':'')+'>'+(special?'<img class="event-question-icon" alt="" src="assets/interface-ui/event-question.svg">':'')+'</span></span>');
 }
 const chosen=P.chapterBoss(r,st.ch),card=P.enemies.cards[chosen.cardId];
 const bossTip=progressAttr(stageTip(total,'battle',st.ch,chosen.id));
 const boss='<span class="stage-boss-endpoint" data-boss-ch="'+st.ch+'"><span class="stage-dot is-boss'+(st.boss?' now':'')+'" data-stage-n="'+total+'" data-event-type="battle" data-boss-slot="'+chosen.id+'" data-boss-card="'+card.id+'" title="'+bossTip+'" aria-label="'+bossTip+'"'+(st.boss?' aria-current="step"':'')+'>'+
  PaperEnemyPortrait.miniature(card,P.enemies.sprite)+(chosen.placeholder?'<b class="boss-slot-index" aria-hidden="true">'+chosen.slot+'</b>':'')+'</span></span>';
 const cls='stage-progress'+(hasMoreLeft?' has-more-left':'')+(hasMoreRight?' has-more-right':'');
 return '<div class="'+cls+'" role="progressbar" aria-label="'+L.t('progressAria')+'" aria-valuemin="1" aria-valuemax="'+total+'" aria-valuenow="'+st.n+'">'+
  '<span class="progress-window"><span class="progress-track" aria-hidden="true" style="left:'+trackLeft.toFixed(3)+'%;width:'+trackW.toFixed(3)+'%"><i style="width:'+fillPct.toFixed(3)+'%"></i></span>'+
  '<span class="progress-dots">'+slots.join('')+'</span></span>'+boss+'</div>';
}
A.addEventListener('error',e=>{
 const el=e.target,src=el.dataset?.fallback;if(!src)return;
 delete el.dataset.fallback;el.src=src;
},true);
const paperCard=(id,turn=false)=>turn?PaperPortrait.battle(id):'<span class="card-face">'+PaperPortrait.miniature(id)+'</span>';
const bookmark=(id,cmd,meta='',c='')=>'<button data-cmd="'+cmd+':'+id+'" data-hero="'+id+'" class="bookmark '+c+'" aria-label="'+heroName(id)+'">'+paperCard(id,cmd==='slot')+meta+'</button>';
const HERO_SKILL_CAP=P.skillCap;
const escapeSkillText=value=>String(value??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function skillUi(id,slot,level,ctx){
 const text=typeof PaperSkillCopy==='undefined'?P.heroBudget.describe(id,slot,level)?.mechanic:
  PaperSkillCopy.brief(P.heroBudget,id,slot,level,ctx);
 return escapeSkillText(text||L.t('infoSkillUnavailable')).replace(/\n/g,'<br>');
}
const heroSkillBadge=(id,slot)=>{
 const url=typeof PaperRoleArt==='undefined'?null:PaperRoleArt.url(id,slot);
 return url?'<img width="23" height="23" class="inline-skill-badge" alt="" src="'+url+'">':'';
};
const fmtStatNum=(x,digits=1)=>String(+Number(x).toFixed(digits));
function heroStatsMarkup(st){
 if(!st)return '';
 const hpDiff=st.maxHp-st.baseHp,atkDiff=st.atk-st.baseAtk,delayDiff=st.baseDelay-st.delay,reachDiff=st.fullBoard?0:st.reach-st.baseReach;
 const chip=(label,val,boosted,delta='')=>'<li'+(boosted?' class="is-boosted"':'')+'><span>'+label+'</span><strong>'+val+'</strong>'+(delta?'<em>'+delta+'</em>':'')+'</li>';
 const hpVal=st.hp<st.maxHp?st.hp+'/'+st.maxHp:String(st.maxHp);
 const atkVal=fmtStatNum(st.atk,1);
 const delayVal=fmtStatNum(st.delay,3)+(L.isEn()?'s':'秒');
 const reachVal=st.fullBoard?L.t('infoFullBoard'):fmtStatNum(st.reach,2);
 const mods=typeof PaperSkillCopy==='undefined'?[]:PaperSkillCopy.modifierTags(st,L.isEn());
 const modHtml=mods.length?'<div class="hero-mod-tags"><small>'+L.t('infoActiveMods')+(L.isEn()?': ':'：')+'</small>'+mods.map(m=>'<span>'+escapeSkillText(m)+'</span>').join('')+'</div>':'';
 return '<ul class="hero-live-stats">'+
  chip(L.t('infoStatHp'),hpVal,hpDiff>0,hpDiff>0?'+'+hpDiff:'')+
  chip(L.t('infoStatAtk'),atkVal,atkDiff>.05,atkDiff>.05?'+'+fmtStatNum(atkDiff,1):'')+
  chip(L.t('infoStatDelay'),delayVal,delayDiff>.001,delayDiff>.001?'−'+fmtStatNum(delayDiff,2)+(L.isEn()?'s':'秒'):'')+
  chip(L.t('infoStatReach'),reachVal,reachDiff>.01,reachDiff>.01?'+'+fmtStatNum(reachDiff,1):'')+
  '</ul>'+modHtml;
}
function info(id,skills=[0,0,0],opts={}){
 const st=P.heroStats(opts.run||null,id,{skills,unit:opts.unit,lead:opts.lead});
 const h=heroInfo(id),leaderText=typeof PaperSkillCopy==='undefined'?h.leader:PaperSkillCopy.leader(id,H[id].leader,P.heroBudget,st),quote=L.keeperQuote(id,keeperQuotes[id]),memo=quote?'<p class="keeper-memo"><small>'+L.t('infoGossip')+'</small>'+quote+'</p>':'';
 const stats=balanceMode?'<p class="hero-balance-stats">'+L.t('infoBalanceStats',{hp:h.hp,power:h.power,reach:id==='gunslinger'&&h.reach===P.fullBoardReach?L.t('infoFullBoard'):h.reach,delay:Number((h.delay*P.attackIntervalScale).toFixed(4))})+'</p>':'';
 const rankBar=opts.previewable?'<div class="hero-rank-bar" role="group" aria-label="'+L.t('infoRankPreviewAria')+'"><small>'+L.t('infoRankPreview')+'</small>'+Array.from({length:HERO_SKILL_CAP+1},(_,lv)=>'<button type="button" data-cmd="preview-rank:'+id+':'+lv+'" aria-pressed="'+((skills[0]??0)===lv)+'">Lv.'+lv+'</button>').join('')+'</div>':'';
 const basicDesc=typeof PaperSkillCopy==='undefined'?(L.t('infoBasic',{name:h.basic})+' '+(L.isEn()?'Base attack interval: ':'基础攻击间隔：')+Number((h.delay*P.attackIntervalScale).toFixed(3))+(L.isEn()?'s.':'秒。')+' '+(L.isEn()?'Base damage: 100% ATK; range: ':'基础伤害：100%攻击力；射程：')+(id==='gunslinger'?L.t('infoFullBoard'):h.reach)):escapeSkillText(PaperSkillCopy.basic(P,id,st));
 const leaderLabel=L.isEn()?'Leader':'队长技',basicLabel=L.isEn()?'Basic':'普攻';
 const slotKinds=['passive','skill','ult'],slotNames=L.isEn()?['Passive','Skill','Ultimate']:['被动','技能','终结技'];
 const skillCards=h.moves.map(([title],i)=>{
  const level=skills[i]??0,kind=slotKinds[i];
  return '<article class="hero-skill-card is-'+kind+'" data-skill-slot="'+i+'"><div class="hero-skill-head">'+heroSkillBadge(id,kind)+'<span class="hero-skill-kind">'+slotNames[i]+'</span><strong class="hero-skill-title">'+title+'</strong><span class="hero-skill-lv">Lv.'+level+' / '+HERO_SKILL_CAP+'</span></div><p class="hero-skill-desc">'+skillUi(id,i,level,st)+'</p></article>';
 }).join('');
 return '<div class="hero-dossier" data-hero-id="'+id+'">'+
  '<div class="hero-dossier-head">'+
   '<div class="hero-dossier-stage"><span class="hero-dossier-role-pill">'+h.role+'</span><img class="hero-dossier-figure" src="'+art(id,'idle')+'" alt="'+h.title+'" draggable="false"><span class="hero-dossier-floor" aria-hidden="true"></span></div>'+
   '<div class="hero-dossier-meta"><small class="hero-dossier-role">'+h.role+'</small><h1>'+h.title+'</h1><h3>'+h.name+'</h3>'+heroStatsMarkup(st)+stats+memo+'</div>'+
  '</div>'+
  rankBar+
  '<div class="hero-skills-list">'+
   '<article class="hero-skill-card is-leader"><div class="hero-skill-head">'+heroSkillBadge(id,'leader')+'<span class="hero-skill-kind">'+leaderLabel+'</span><strong class="hero-skill-title">'+L.t('infoLeader').replace(/[：:]\s*$/,'')+'</strong></div><p class="hero-skill-desc">'+escapeSkillText(leaderText).replace(/\n/g,'<br>')+'</p></article>'+
   '<article class="hero-skill-card is-basic"><div class="hero-skill-head">'+heroSkillBadge(id,'main')+'<span class="hero-skill-kind">'+basicLabel+'</span><strong class="hero-skill-title">'+h.basic+'</strong></div><p class="hero-skill-desc">'+basicDesc+'</p></article>'+
   skillCards+
  '</div>'+
  (id==='tinkerer'&&!guest?'<p class="hero-mech-link"><a href="workbench.html#mechanical" target="_blank" rel="noopener">'+L.t('infoMechLink')+'</a></p>':'')+
 '</div>';
}
function tavernSignMarkup(showSub=true){
 return '<span class="tavern-hanging-sign" aria-hidden="true">'+signBracketSvg+
 '<span class="hanging-sign-sway"><span class="hanging-sign-board"><i class="sign-rivet r1"></i><i class="sign-rivet r2"></i><i class="sign-rivet r3"></i><i class="sign-rivet r4"></i>'+
 '<span class="sign-inner"><strong>'+L.t('prologueSignTitle')+'</strong>'+(showSub?'<small>'+L.t('prologueSignSub')+'</small>':'')+'</span></span></span></span>';
}
function forestDioramaMarkup(opts={}){
 const departing=!!opts.departing;
 const fireflies=forestFireflies.map(([x,y,d])=>'<i class="firefly" style="left:'+x+'%;top:'+y+'%;--delay:'+d+'s"></i>').join('');
 const tavernBody='<span class="tavern-card-shadow" aria-hidden="true"></span>'+
  '<span class="tavern-card-popup"><span class="tavern-bustle-sway">'+
  '<img class="tavern-card-img" src="assets/tavern-building.webp" alt="" draggable="false">'+
  '<span class="tavern-window-aura" aria-hidden="true"></span>'+
  (departing?'<span class="open-door-spill" aria-hidden="true"></span>':'<span class="door-beacon" aria-hidden="true"></span>')+
  '</span>'+tavernSignMarkup(!departing)+'</span>';
 const tavernEl=departing
  ?'<div class="tavern-hotspot is-departing" aria-hidden="true">'+tavernBody+'</div>'
  :'<button type="button" class="tavern-hotspot" data-cmd="enter-tavern" aria-label="'+L.t('prologueTavernAria')+'">'+tavernBody+'</button>';
 return '<div class="tavern-exterior-glow'+(departing?' is-open-door':'')+'" aria-hidden="true"></div>'+
 '<div class="forest-fireflies" aria-hidden="true">'+fireflies+'</div>'+
 '<div class="origami-piece origami-pine pine-mid" aria-hidden="true"><span class="origami-fold"><span class="pine-sway"><img src="assets/popup-pine-right.webp" alt="" draggable="false"></span></span></div>'+
 tavernEl+
 '<div class="origami-piece origami-pine pine-left" aria-hidden="true"><span class="origami-fold"><span class="pine-sway"><img src="assets/popup-pine-left.webp" alt="" draggable="false"></span></span></div>'+
 '<div class="origami-piece origami-pine pine-right" aria-hidden="true"><span class="origami-fold"><span class="pine-sway"><img src="assets/popup-pine-right.webp" alt="" draggable="false"></span></span></div>'+
 (opts.trail||'');
}
function frontCoverMarkup(){
 return '<div class="book-front-cover"><div class="cover-face cover-outside" data-cmd="open-book">'+
 '<span class="cover-page-edge" aria-hidden="true"></span>'+
 (EN?'<div class="english-bookplate" aria-hidden="true"><span>TRAVELER’S BOOK</span><small>GODORE’S TAVERN</small></div>':'')+
 '<img class="cover-front-img" src="'+(EN?'assets/book-cover-traveler.webp':L.coverAsset())+'" alt="'+L.t('coverAlt')+'" draggable="false">'+
 '<button type="button" class="wax-seal-hit" data-cmd="open-book" aria-label="'+L.t('waxSealAria')+'"></button>'+
 '<button type="button" class="cover-ribbon" data-cmd="open-book" aria-label="'+L.t('coverRibbonAria')+'"></button>'+
 '<span class="wax-ring wax-halo" aria-hidden="true"><img class="wax-ring-img" src="assets/interface-ui/wax-seal-ring.webp?v=1" alt="" draggable="false"></span>'+
 '</div><div class="cover-face cover-inside" aria-hidden="true"></div></div>';
}
function coverDeskPropsMarkup(){
 const hasSave=!!unfinishedCampaign();
 return '<div class="cover-desk-props">'+
 '<span class="desk-candle-glow c-l" aria-hidden="true"></span><span class="desk-candle-glow c-r" aria-hidden="true"></span>'+
 '<button type="button" class="desk-prop-guide" data-cmd="guide" aria-label="'+L.t('coverGuideAria')+'">'+
 '<img class="guide-note-bg" src="assets/interface-ui/guide-parchment-note.webp?v=3" alt="" aria-hidden="true" draggable="false">'+
 '<span class="guide-label">'+L.t('coverGuideLabel')+'</span>'+
 '</button>'+
 '<button type="button" class="desk-prop-settings" data-cmd="settings" aria-label="'+L.t('coverSettingsAria')+'">'+
 '<span class="watch-halo" aria-hidden="true"></span>'+
 '<img class="cover-watch-img" src="assets/interface-ui/settings-watch.webp?v=1" alt="" aria-hidden="true" draggable="false">'+
  '<span class="watch-label">'+L.t('coverSettingsLabel')+'</span>'+
  '</button>'+
  '<button type="button" class="desk-prop-continue" data-cmd="continue-game"'+
  (hasSave?'':' disabled title="'+L.t('coverContinueDisabled')+'"')+'>'+
  '<img class="continue-key-img" src="assets/interface-ui/continue-key.webp?v=1" alt="" draggable="false">'+
  '<span class="continue-label">'+L.t('coverContinueLabel')+'</span></button></div>';
}
function cover(){
 clearTimeout(flipTimer);enteringTavern=false;stageCancel();Stage?.setScene('cover');Sound?.enter('cover');Stage?.releaseUnused();
 A.innerHTML='<section class="book-desk book-cover"><div class="desk-bar is-cover-hidden"><div class="bar-group"></div><div class="bar-group bar-right"></div></div>'+
 '<div class="desk-camera cam-cover"><div class="desk-surface" aria-hidden="true"></div>'+
 '<div class="interactive-book is-closed"><div class="book-desk-shadow" aria-hidden="true"></div>'+
 '<div class="book-body"><div class="book-open-base"><img class="book-shell-img" src="assets/book-open-shell.webp" alt="" draggable="false"><div class="book-spread-art spread-forest" aria-hidden="true"></div><div class="book-spine-crease" aria-hidden="true"></div></div>'+
 '<div class="book-diorama is-folded"></div>'+frontCoverMarkup()+'</div></div></div>'+
 coverDeskPropsMarkup()+(EN?'<nav class="english-entry" aria-label="Languages and start"><a href="./?balance=official" lang="zh-CN">简体中文</a><button type="button" class="gold" data-cmd="open-book">Open the Book</button><small>FREE BROWSER PROTOTYPE</small></nav>':'')+'</section>';
}
function bookNavArrow(dir,cmd,label){
 return '<button type="button" class="book-nav-arrow is-'+dir+'" data-cmd="'+cmd+'" aria-label="'+label+'" title="'+label+'">'+
 '<span class="nav-arrow-glow" aria-hidden="true"></span>'+
 '<span class="nav-arrow-badge">'+exitArrowSvg+'</span>'+
 '<span class="nav-arrow-label">'+label+'</span></button>';
}
function prologueStoryMarkup(hidden=false){
 return '<div class="prologue-footer'+(hidden?' is-hidden':'')+'"><article class="prologue-story"><span class="prologue-wax-seal" aria-hidden="true"></span><small>'+L.t('prologueKicker')+'</small><h3>'+L.t('prologueTitle')+'</h3><p>'+L.t('prologueBody')+'</p></article></div>';
}
function continueFromCover(){
 if(r||!A.querySelector('.book-cover:not(.is-opening)'))return;
 const saved=unfinishedCampaign();
 if(!saved){cover();return}
 r=saved;selected=null;setBookStage('cover');render();
}
function beginNewCampaign(fromCover){
 const existing=r||readCampaign();
 if(existing){
  try{storyLocal.removeItem(key)}catch{
   noticeDialog(L.t('noticeEraseTitle'),L.t('noticeEraseBody'));return;
  }
 }
 if(D.open)D.close();
 r=null;selected=null;
 if(existing||!fromCover)rollLeads();
 if(fromCover)openBookFromCover();
 else{setBookStage('tavern');render({flip:'turn'})}
}
function startNewFromCover(){
 if(r||bookStage!=='cover'||!A.querySelector('.book-cover'))return;
 if(unfinishedCampaign()){
  confirmDialog(L.t('confirmNewTitle'),L.t('confirmNewBody'),'confirm-new',L.t('confirmNewBtn'));
 }else beginNewCampaign(true);
}
function openBookFromCover(){
 if(r)return;
 setBookStage('prologue');
 const sec=A.querySelector('.book-cover');
 if(!sec||lessMotion.matches){prologue();return}
 clearTimeout(flipTimer);stageCancel();enteringTavern=false;Stage?.setScene('prologue');Sound?.enter('prologue');
 // Measure the exact closed cover screen box BEFORE switching classes so WebGL hinges seamlessly from frame 0!
 const closedCoverRect=Stage?.syncAnchorBox(sec.querySelector('.book-front-cover'))||null;
 const sealRect=Stage?.syncAnchorBox(sec.querySelector('.wax-seal-hit'))||null;
 const halo=sec.querySelector('.wax-ring');
 if(halo)halo.classList.add('is-unsealing');
 // Keep the EXACT SAME independent 3D book & desk DOM node: pitch camera from vertical -> horizontal & swing cover 180deg!
 sec.classList.remove('book-cover');
 sec.classList.add('book-prologue','is-book-opening');
 const bar=sec.querySelector('.desk-bar');
 if(bar){bar.classList.add('is-cover-hidden');bar.innerHTML=''}
 const props=sec.querySelector('.cover-desk-props');
 if(props)props.classList.add('is-fading');
 const dio=sec.querySelector('.book-diorama');
 if(dio)dio.innerHTML=forestDioramaMarkup();
 sec.insertAdjacentHTML('beforeend',
  bookNavArrow('prev','cover',L.t('prologueBackCover'))+
  bookNavArrow('next','enter-tavern',L.t('prologueEnterTavern'))+
  prologueStoryMarkup(true));
 sec.querySelectorAll('.book-nav-arrow').forEach(el=>el.classList.add('is-hidden'));
 const cam=sec.querySelector('.desk-camera');
 const bk=sec.querySelector('.interactive-book');
 const revealOpen=()=>{
  dio?.classList.remove('is-folded');
  sec.classList.add('is-revealed','is-ready');
  sec.querySelector('.prologue-footer')?.classList.remove('is-hidden');
  sec.querySelectorAll('.book-nav-arrow').forEach(el=>el.classList.remove('is-hidden'));
 };
 const finishOpen=()=>{
  sec.classList.remove('is-book-opening');
  sec.querySelector('.book-front-cover')?.remove();
  props?.remove();
 };
 if(Stage?.mode==='webgl'){
  // Snap hidden .book-open-base immediately to final open coordinates so WebGL interpolates closedCoverRect -> exact openRect!
  bk?.classList.remove('is-closed');bk?.classList.add('is-open');
  cam?.classList.remove('cam-cover');cam?.classList.add('cam-open');
  Stage.burstWaxSeal({rect:sealRect});
  Stage.openBook({bookEl:sec.querySelector('.book-open-base'),coverEl:sec.querySelector('.book-front-cover'),closedCoverRect,duration:.98,onReveal:revealOpen,onDone:finishOpen});
 }else{
  void sec.offsetWidth;
  requestAnimationFrame(()=>{
   cam?.classList.remove('cam-cover');cam?.classList.add('cam-open');
   bk?.classList.remove('is-closed');bk?.classList.add('is-open');
  });
  departTimers.push(setTimeout(revealOpen,420));
  departTimers.push(setTimeout(finishOpen,1060));
 }
}
function prologue(opts={}){
 clearTimeout(flipTimer);clearDepartTimers();enteringTavern=false;stageCancel();Stage?.setScene('prologue');Sound?.enter('prologue');
 const flip=!lessMotion.matches&&opts.flip?opts.flip:'';
 const opening=flip==='back';
 A.innerHTML='<section class="book-desk book-prologue'+(opening?' is-opening':' is-ready')+'">'+
 '<div class="desk-bar is-cover-hidden"></div>'+
 '<div class="desk-camera cam-open"><div class="desk-surface" aria-hidden="true"></div>'+
 '<div class="interactive-book is-open"><div class="book-desk-shadow" aria-hidden="true"></div>'+
 '<div class="book-body"><div class="book-open-base"><img class="book-shell-img" src="assets/book-open-shell.webp" alt="" draggable="false"><div class="book-spread-art spread-forest" aria-hidden="true"></div><div class="book-spine-crease" aria-hidden="true"></div></div>'+
 '<div class="book-diorama'+(opening?' is-folded':'')+'">'+forestDioramaMarkup()+'</div></div></div></div>'+
 bookNavArrow('prev','cover',L.t('prologueBackCover'))+
 bookNavArrow('next','enter-tavern',L.t('prologueEnterTavern'))+
 prologueStoryMarkup(opening)+'</section>';
 if(flip){
  const sec=A.querySelector('.book-prologue'),dio=sec?.querySelector('.book-diorama');
  const unveil=()=>{dio?.classList.remove('is-folded');sec?.classList.remove('is-opening');sec?.classList.add('is-revealed','is-ready');sec?.querySelector('.prologue-footer')?.classList.remove('is-hidden')};
  stageTurn(sec,{mode:flip,revealAt:.64,onReveal:unveil});
 }
}
function enterTavern(){
 if(r||enteringTavern)return;
 if(lessMotion.matches){setBookStage('tavern');book();return}
 const sec=A.querySelector('.book-prologue');
 if(!sec){setBookStage('tavern');book({flip:'enter'});return}
 enteringTavern=true;clearTimeout(flipTimer);clearDepartTimers();
 sec.classList.add('is-entering');
 flipTimer=setTimeout(()=>{
  enteringTavern=false;setBookStage('tavern');book({flip:'enter'});
 },240);
}
function keeperStatus(){
 const n=squadPicks.length,lead=squadLeader?heroName(squadLeader):'';
 if(n===0)return {text:L.t('tavernStatus0'),ready:false};
 if(n<3)return {text:L.t('tavernStatusPartial',{n,lead}),ready:false};
 return {text:L.t('tavernStatusReady'),ready:true};
}
function keeperSpeech(freshTurn=false){
 if(focusedHero&&keeperQuotes[focusedHero])return L.keeperQuote(focusedHero,keeperQuotes[focusedHero]);
 const n=squadPicks.length,lead=squadLeader?heroName(squadLeader):'';
 if(freshTurn)return L.t('tavernSpeechFresh');
 if(n===0)return L.t('tavernSpeech0');
 if(n===1)return L.t('tavernSpeech1',{lead});
 if(n===2)return L.t('tavernSpeech2',{lead});
 return L.t('tavernSpeech3',{lead});
}
function heroNoteMarkup(id){
 if(!id||!H[id])return '<div class="bar-note is-empty"><small>'+L.t('tavernNoteTitle')+'</small><p>'+L.t('tavernNoteEmpty')+'</p></div>';
 const h=heroInfo(id),isLead=squadLeader===id,isPicked=squadPicks.includes(id);
 const badge=isLead?'<em class="note-badge is-lead">'+L.t('tavernBadgeLead')+'</em>':isPicked?'<em class="note-badge is-pick">'+L.t('tavernBadgePick')+'</em>':'';
 return '<div class="bar-note"><div class="bar-note-head"><div><small>'+h.role+'</small><strong>'+h.title+'</strong><span>'+h.name+'</span>'+badge+'</div>'+btn('inspect:'+id,L.t('tavernSkillDetail'),'plain bar-detail-btn')+'</div><p class="bar-note-leader">'+L.t('tavernLeaderPrefix')+h.leader+'</p></div>';
}
function tavernFigure(id,idx){
 const h=heroInfo(id),s=tavernPose(id,idx);
 const picked=squadPicks.includes(id),lead=squadLeader===id,focused=focusedHero===id,full=squadPicks.length>=3&&!picked;
 const style='--tx:'+s.x+'%;--ty:'+s.y+'%;--mx:'+s.mx+'%;--my:'+s.my+'%;--depth:'+s.depth+';--room-depth:'+s.roomDepth+';--facing:'+s.facing+';--tz:'+s.z+';--stance-lean:'+s.lean+'deg;--pop-i:'+idx+';--sway-delay:'+s.delay+'s;--sway-dur:'+s.dur+'s;'+figureStyle(id);
 const cls='tavern-hero'+(picked?' picked':'')+(lead?' is-lead':'')+(focused?' focused':'')+(id==='blossom'?' airborne':'');
 return '<div class="'+cls+'" data-hero="'+id+'" style="'+style+'">'+
 '<div class="hero-actions" role="group" aria-label="'+L.t('tavernHeroActionsAria',{title:h.title})+'">'+
 '<button type="button" class="hero-icon-btn icon-lead'+(lead?' active':'')+'" data-cmd="set-lead:'+id+'" aria-label="'+L.t('tavernSetLeadAria',{title:h.title})+'" title="'+L.t('tavernSetLeadTitle')+'" aria-pressed="'+lead+'"'+(full?' disabled':'')+'>'+crownSvg+'</button>'+
 '<button type="button" class="hero-icon-btn icon-pick'+(picked?' active':'')+'" data-cmd="toggle-pick:'+id+'" aria-label="'+L.t(picked?'tavernUnpickAria':'tavernPickAria',{title:h.title})+'" title="'+L.t(picked?'tavernUnpickTitle':'tavernPickTitle')+'" aria-pressed="'+picked+'"'+(full?' disabled':'')+'>'+checkSvg+'</button>'+
 '</div>'+
 '<span class="hero-status-crest" aria-hidden="true">'+(lead?crownSvg:picked?checkSvg:'')+'</span>'+
 '<button type="button" class="tavern-card-btn" data-cmd="focus:'+id+'" aria-pressed="'+(picked||focused)+'" aria-label="'+L.t('tavernCardAria',{title:h.title,role:h.role})+'">'+
 '<span class="tavern-spot" aria-hidden="true"></span>'+
 '<span class="tavern-standee"><span class="standee-bounce"><span class="standee-sway"><img alt="" draggable="false" class="hero-art'+(id==='blossom'?' flying':'')+'" src="'+art(id,'idle')+'"></span></span></span>'+
 '<span class="tavern-tag"><b>'+h.title+'</b></span>'+
 '</button></div>';
}
function finishDeparture(){
 clearDepartTimers();stageCancel();
 if(!pendingRun)return;
 const next=pendingRun;pendingRun=null;
 r=next;selected=null;render();
 if(!lessMotion.matches){
  const scene=A.querySelector('.scene');
  if(scene)stageTurn(scene,{mode:'arrive',chapter:P.stages[r.stage]?.ch??0});
 }
}
function collectBattlePreloadUrls(next){
 const st=P.stages[next.stage],urls=new Set(['assets/loading-book-spread.webp?v=2','assets/interface-ui/loading-tip-note.webp?v=1','assets/interface-ui/loading-bar-frame.webp?v=1','assets/interface-ui/loading-bar-fill.webp?v=1','assets/interface-ui/loading-bar-spark.webp?v=1']);
 urls.add(st.ch===1?'assets/vista-city-nocturne.webp?grid2':st.ch===2?'assets/vista-throne-ruins.webp?v=1':'assets/vista-woods.webp');
 for(const p of next.party){
  const cache=p.id==='swordsman'?'?proportion2':'';
  urls.add(art(p.id,'idle'));
  urls.add(atlas(p.id));
  urls.add(basicAtlas(p.id));
  for(const kind of ['skill','ult']){const src=castArt(p.id,kind);if(src)urls.add(src);}
  const walk=!lessMotion.matches&&walkAtlas(p.id);if(walk)urls.add(walk);
  urls.add('assets/battle-portraits/'+p.id+'-normal.webp'+cache);
  urls.add('assets/battle-portraits/'+p.id+'-ultimate.webp'+cache);
 }
 try{
  const preview=P.battle(next,{preview:true});
  for(const u of preview.units)if(!u.ally)urls.add(enemyURL(u));
 }catch{}
 return [...urls];
}
const loadingNodes=new WeakMap();
function applyLoadingProgress(sec,pct){
 const clamped=Math.max(0,Math.min(100,pct));
 if(!loadingNodes.has(sec))loadingNodes.set(sec,['.loading-pct','.loading-bar-wrap','.loading-bar-fill-img','.loading-bar-spark'].map(key=>sec.querySelector(key)));
 const [pctEl,barEl,fillEl,sparkEl]=loadingNodes.get(sec);
 if(pctEl)pctEl.textContent=Math.round(clamped)+'%';
 if(barEl)barEl.setAttribute('aria-valuenow',String(Math.round(clamped)));
 if(fillEl)fillEl.style.clipPath='inset(0 '+(100-clamped).toFixed(2)+'% 0 0)';
 if(sparkEl){
  sparkEl.style.left=clamped.toFixed(2)+'%';
  sparkEl.classList.toggle('is-hidden',clamped<=0.5||clamped>=99.5);
 }
 Stage?.setLoadingProgress(clamped);
}
function stageAssets(run){
 const chapter=P.stages[run.stage].ch;
 const vista=['woods','city-nocturne','throne-ruins'][chapter];
 return ['assets/vista-'+vista+'.webp',...run.party.flatMap(({id})=>['normal','ultimate'].map(face=>
  'assets/battle-portraits/'+id+'-'+face+'.webp'+(id==='swordsman'?'?proportion2':'')))];
}
function showLoadingPage(fade=false){
 if(!pendingRun)return;
 clearDepartTimers();stageCancel();Stage?.setScene('loading');Sound?.enter('loading');syncBuildHud();
 const next=pendingRun,st=P.stages[next.stage];
 const tips=L.loadingTips(loadingLoreTips),tip=tips[loadingTipIdx%tips.length];loadingTipIdx++;
 const fireflies=[[28,58,0],[35,48,.7],[42,64,1.3],[54,54,.4],[63,62,1.8]].map(([x,y,d])=>'<i class="firefly" style="left:'+x+'%;top:'+y+'%;--delay:'+d+'s"></i>').join('');
 // 5-layer assembly: Layer 0 pure spread -> Layer 1 tip note -> Layer 2 empty bar frame -> Layer 3 clipped gold fill -> Layer 4 spark bead.
 A.innerHTML='<section class="book-desk book-loading'+(fade?' is-entering':'')+'" aria-busy="true" aria-label="'+L.t('loadingAria')+'">'+
 '<div class="loading-backdrop" aria-hidden="true"><img class="loading-bg-img" src="assets/loading-book-spread.webp?v=2" alt="" draggable="false"><span class="loading-lantern-glow"></span><div class="loading-fireflies">'+fireflies+'</div></div>'+
 '<div class="desk-bar"><div class="bar-group"></div><div class="bar-group bar-right">'+btn('skip-depart',L.t('departSkip'),'plain')+'</div></div>'+
 '<aside class="loading-tip-note" aria-label="'+L.t('loadingTipTitle')+'">'+
 '<img class="loading-tip-bg" src="assets/interface-ui/loading-tip-note.webp?v=1" alt="" aria-hidden="true" draggable="false">'+
 '<div class="loading-tip-content"><small>'+L.t('loadingTipTitle')+'</small><h3>'+tip.title+'</h3><p>'+tip.body+'</p></div>'+
 '</aside>'+
 '<div class="loading-bar-wrap" role="progressbar" aria-label="'+L.t('loadingProgressAria',{chapter:chapterTitle(st)})+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">'+
 '<img class="loading-bar-frame-img" src="assets/interface-ui/loading-bar-frame.webp?v=1" alt="" aria-hidden="true" draggable="false">'+
 '<div class="loading-bar-caption"><span class="loading-status-text">'+L.t('loadingCaption')+' <b class="loading-pct">0%</b></span></div>'+
 '<div class="loading-bar-track" aria-hidden="true">'+
 '<img class="loading-bar-fill-img" src="assets/interface-ui/loading-bar-fill.webp?v=1" alt="" draggable="false" style="clip-path:inset(0 100% 0 0)">'+
 '<img class="loading-bar-spark is-hidden" src="assets/interface-ui/loading-bar-spark.webp?v=1" alt="" draggable="false" style="left:0%">'+
 '</div></div></section>';
 const sec=A.querySelector('.book-loading');
 const urls=collectBattlePreloadUrls(next);
 const assets=stageAssets(next);
 Stage?.preload(['assets/loading-book-spread.webp',...assets]);
 window.PaperTurn?.preload([assets[0]]);
 let loaded=0;const total=Math.max(1,urls.length);
 const markDone=()=>{loaded=Math.min(total,loaded+1)};
 for(const src of urls){
  const im=new Image();im.decoding='async';
  const settle=()=>{im.onload=im.onerror=null;markDone()};
  im.onload=settle;im.onerror=settle;im.src=src;
  if(im.complete)settle();
 }
 const minDuration=1650,maxWait=3200,startAt=performance.now();
 let finished=false,previous=0;
 const step=now=>{
  if(!sec.isConnected||!pendingRun||finished){loadingStep=null;return}
  if(document.hidden||D.open)return;
  const interval=1000/(Stage?.quality==='low'?30:60);
  if(now-previous<interval-.5){loadingRaf=requestAnimationFrame(step);return}
  previous=now;
  const elapsed=now-startAt;
  const tFrac=Math.min(1,elapsed/minDuration);
  const eased=1-Math.pow(1-tFrac,2.4);
  const aFrac=elapsed>=maxWait?1:loaded/total;
  const frac=Math.min(eased,.22+.78*aFrac);
  applyLoadingProgress(sec,frac*100);
  if(elapsed>=minDuration&&(aFrac>=1||elapsed>=maxWait)){
   finished=true;loadingStep=null;
   applyLoadingProgress(sec,100);
   sec.classList.add('is-finishing');
   departTimers.push(setTimeout(finishDeparture,180));
   return;
  }
  loadingRaf=requestAnimationFrame(step);
 };
 loadingStep=step;
 if(!document.hidden&&!D.open)loadingRaf=requestAnimationFrame(step);
}
function departFromTavern(){
 if(r||pendingRun||squadPicks.length!==3||!squadLeader||!squadPicks.includes(squadLeader))return;
 const next=P.startSquad(squadLeader,squadPicks,leadOffer);
 if(!next)return;
 // Save at departure, before any optional animation or loading.
 writeCampaign(next);
 if(lessMotion.matches){r=next;selected=null;render();return}
 clearTimeout(flipTimer);clearDepartTimers();stageCancel();enteringTavern=false;Stage?.setScene('departure');Sound?.enter('departure');
 pendingRun=next;syncBuildHud();
 const trio=next.party.map(p=>p.id);
 const march=distance=>trio.map((id,i)=>{
  const cell=PaperDuo.frame(id,'walk',0);
  const steps=cell
   ?'<span class="depart-walk depart-steps is-waiting" style="background-image:url('+cell.src+');--steps:'+cell.cols+';--ratio:'+PaperGrid.aspect+';--factor:'+PaperGrid.factor+';--empty:'+PaperGrid.empty+'"></span><img class="depart-standby" alt="" draggable="false" src="'+art(id,'idle')+'">'
   :'<span class="depart-walk"><img alt="" draggable="false" src="'+art(id,'idle')+'"></span>';
  return '<span class="depart-hero depart-'+distance+(i===0?' is-lead':'')+(id==='blossom'?' airborne':'')+'" data-hero="'+id+'" style="--i:'+i+';'+figureStyle(id)+'">'+steps+'</span>';
 }).join('');
 const nearMarch=march('near'),farMarch=march('far');
 const trail='<div class="depart-trail" aria-label="'+L.t('departTrailAria')+'">'+nearMarch+farMarch+'</div>';
 A.innerHTML='<section class="book-desk book-prologue book-departure is-ready">'+
 '<div class="desk-bar"><div class="bar-group"></div><div class="bar-group bar-right">'+btn('skip-depart',L.t('departSkip'),'plain')+'</div></div>'+
 '<div class="desk-camera cam-open"><div class="desk-surface" aria-hidden="true"></div>'+
 '<div class="interactive-book is-open"><div class="book-desk-shadow" aria-hidden="true"></div>'+
 '<div class="book-body"><div class="book-open-base"><img class="book-shell-img" src="assets/book-open-shell.webp" alt="" draggable="false"><div class="book-spread-art spread-forest" aria-hidden="true"></div><div class="book-spine-crease" aria-hidden="true"></div></div>'+
 '<div class="book-diorama is-folded">'+forestDioramaMarkup({departing:true,trail})+'</div></div></div></div>'+
 '<div class="depart-caption"><p>'+L.t('departCaption',{trio:trio.map(heroName).join(' · ')})+'</p></div></section>';
 const sec=A.querySelector('.book-departure');
 // Match the battle's per-role, non-uniform frame holds on the book's walk.
 sec.querySelectorAll('.depart-steps').forEach(node=>{
  const id=node.parentNode.dataset.hero,times=PaperDuo.times(id,'walk');
  const img=motionSheet(walkAtlas(id)),seconds=times.at(-1);
  const reveal=()=>{if(validHeroSheet(PaperDuo.frame(id,'walk',0),img)&&node.isConnected){node.classList.remove('is-waiting');node.parentNode.querySelector('.depart-standby')?.remove()}};
  if(motionIsReady(img))reveal();else img.addEventListener('load',reveal,{once:true});
  node.style.transformOrigin='50% 93.75%';
  node.animate(times.map((t,k)=>{
   const cell=k===times.length-1?0:k,[s,dx,dy]=PaperMotionRig.registration(walkAtlas(id),cell);
   return {offset:t/seconds,backgroundPosition:100*cell/(times.length-2)+'% 0',transform:'scaleX(-1) translate('+dx/512*100+'%,'+dy/320*100+'%) scale('+s+')',easing:'steps(1,end)'};
  }),{duration:seconds*1000,iterations:Infinity,delay:-110*Number(node.parentNode.style.getPropertyValue('--i'))});
 });
 const dioDep=sec.querySelector('.book-diorama');
 stageTurn(sec,{mode:'depart',revealAt:.62,onReveal:()=>dioDep?.classList.remove('is-folded')});
 departTimers.push(setTimeout(()=>sec?.classList.add('phase-near'),780));
 departTimers.push(setTimeout(()=>sec?.classList.add('phase-far'),1980));
 departTimers.push(setTimeout(()=>{
  sec?.classList.add('phase-flip');
  stageTurn(sec,{mode:'to-loading',onDone:()=>showLoadingPage(true)});
 },3000));
 departTimers.push(setTimeout(()=>{if(A.querySelector('.book-departure'))showLoadingPage(true)},3750));
}
function exitArrowMarkup(){
 const ready=squadPicks.length===3&&squadLeader&&squadPicks.includes(squadLeader);
 return '<button type="button" class="tavern-exit-arrow'+(ready?' is-ready':'')+'" data-cmd="depart" aria-label="'+L.t('tavernExitAria')+'" title="'+L.t('tavernExitTitle')+'"'+(ready?'':' hidden disabled')+'>'+
 '<span class="exit-arrow-glow" aria-hidden="true"></span>'+
 '<span class="exit-arrow-badge">'+exitArrowSvg+'</span>'+
 '<span class="exit-arrow-label">'+L.t('tavernExitLabel')+'</span></button>';
}
function book(opts={}){
 warmTavern();
 clearTimeout(flipTimer);clearDepartTimers();stageCancel();enteringTavern=false;Stage?.setScene('tavern');Sound?.enter('tavern');Stage?.releaseUnused();
 const flip=!lessMotion.matches&&opts.flip?opts.flip:'';
 const opening=flip==='open'||flip==='enter';
 const noteHero=focusedHero||squadLeader||null;
 const st=keeperStatus();
 A.innerHTML='<section class="book-desk book-tavern'+(opening?' is-opening':flip==='turn'?' is-turning':' is-ready')+'">'+
 '<div class="desk-bar tavern-topbar"><div class="bar-group"></div><div class="bar-group bar-right">'+btn('reset',L.t('tavernReroll'),'plain')+'</div></div>'+
 '<div class="desk-camera cam-open"><div class="desk-surface" aria-hidden="true"></div>'+
 '<div class="interactive-book is-open tavern-book"><div class="book-desk-shadow" aria-hidden="true"></div>'+
 '<div class="book-body"><div class="book-open-base"><img class="book-shell-img" src="assets/book-open-shell.webp" alt="" draggable="false"><div class="book-spread-art spread-tavern-floor" aria-hidden="true"></div><div class="book-spine-crease" aria-hidden="true"></div></div>'+
 '<div class="book-diorama tavern-diorama'+(opening?' is-folded':'')+'">'+
 '<div class="tavern-keeper-wrap" aria-hidden="true"><span class="origami-fold"><img class="tavern-keeper-img" src="assets/tavern-keeper.webp?v=2" alt="" draggable="false"></span></div>'+
 '<div class="origami-piece origami-tavern-bar" aria-hidden="true"><span class="origami-fold"><img src="assets/popup-tavern-bar.webp" alt="" draggable="false"></span></div>'+
 '<div class="tavern-cast" role="group" aria-label="'+L.t('tavernCastAria')+'">'+leadOffer.map(tavernFigure).join('')+'</div>'+
 exitArrowMarkup()+
 '<aside class="keeper-bubble" aria-live="polite"><img class="keeper-mini-avatar" src="assets/tavern-keeper.webp?v=2" alt="" draggable="false" aria-hidden="true"><div class="keeper-bubble-body"><div class="keeper-bubble-head"><small>'+L.t('tavernKeeperLabel')+'</small><span class="keeper-status-pill'+(st.ready?' is-ready':'')+'">'+st.text+'</span></div><p class="keeper-quote">'+keeperSpeech(flip==='turn')+'</p></div></aside>'+
 '<div class="bar-note-wrap">'+heroNoteMarkup(noteHero)+'</div>'+
 '</div></div></div></div>'+
 bookNavArrow('prev','prologue',L.t('tavernBackPrologue'))+'</section>';
 if(flip){
  const sec=A.querySelector('.book-tavern'),dio=sec?.querySelector('.book-diorama');
  const unveil=()=>{dio?.classList.remove('is-folded');sec?.classList.remove('is-opening','is-turning');sec?.classList.add('is-popped','is-ready')};
  stageTurn(sec,{mode:flip,revealAt:flip==='turn'?.58:.66,onReveal:unveil});
 }
}
function bounceHero(id){
 const card=A.querySelector('.tavern-hero[data-hero="'+id+'"] .standee-bounce');
 if(!card||lessMotion.matches)return;
 card.classList.remove('is-bouncing');void card.offsetWidth;card.classList.add('is-bouncing');
}
function pulseKeeperTalk(){
 if(lessMotion.matches)return;
 const q=A.querySelector('.keeper-quote'),k=A.querySelector('.tavern-keeper-wrap');
 if(q){q.classList.remove('is-fresh');void q.offsetWidth;q.classList.add('is-fresh')}
 if(k){k.classList.remove('is-talking');void k.offsetWidth;k.classList.add('is-talking')}
}
function syncTavernUI(bouncedId=''){
 saveDraft();warmTavern();
 const sec=A.querySelector('.book-tavern');
 if(!sec){book();return}
 const bubble=sec.querySelector('.keeper-quote');
 if(bubble)bubble.innerHTML=keeperSpeech();
 const pill=sec.querySelector('.keeper-status-pill');
 if(pill){const st=keeperStatus();pill.textContent=st.text;pill.classList.toggle('is-ready',st.ready)}
 const noteWrap=sec.querySelector('.bar-note-wrap');
 if(noteWrap)noteWrap.innerHTML=heroNoteMarkup(focusedHero||squadLeader||null);
 sec.querySelectorAll('.tavern-hero').forEach(el=>{
  const id=el.dataset.hero,picked=squadPicks.includes(id),lead=squadLeader===id,focused=focusedHero===id,full=squadPicks.length>=3&&!picked;
  el.classList.toggle('picked',picked);el.classList.toggle('is-lead',lead);el.classList.toggle('focused',focused);
  const cardBtn=el.querySelector('.tavern-card-btn');
  if(cardBtn)cardBtn.setAttribute('aria-pressed',String(picked||focused));
  const leadBtn=el.querySelector('.icon-lead'),pickBtn=el.querySelector('.icon-pick');
  if(leadBtn){leadBtn.classList.toggle('active',lead);leadBtn.setAttribute('aria-pressed',String(lead));leadBtn.disabled=full}
  if(pickBtn){pickBtn.classList.toggle('active',picked);pickBtn.setAttribute('aria-pressed',String(picked));pickBtn.setAttribute('aria-label',L.t(picked?'tavernUnpickAria':'tavernPickAria',{title:heroName(id)}));pickBtn.title=L.t(picked?'tavernUnpickTitle':'tavernPickTitle');pickBtn.disabled=full}
  const crest=el.querySelector('.hero-status-crest');
  if(crest)crest.innerHTML=lead?crownSvg:picked?checkSvg:'';
 });
 const exitBtn=sec.querySelector('.tavern-exit-arrow');
 if(exitBtn)exitBtn.outerHTML=exitArrowMarkup();
 if(bouncedId){bounceHero(bouncedId);pulseKeeperTalk()}
}
function focusHero(id){
 if(r||!leadOffer.includes(id))return;
 focusedHero=id;selected=id;
 syncTavernUI(id);
}
function togglePick(id){
 if(r||!leadOffer.includes(id))return;
 focusedHero=id;selected=id;
 const idx=squadPicks.indexOf(id);
 if(idx>=0){
  squadPicks.splice(idx,1);
  if(squadLeader===id)squadLeader=squadPicks[0]||null;
 }else if(squadPicks.length<3){
  squadPicks.push(id);
  if(!squadLeader)squadLeader=id;
 }
 syncTavernUI(id);
}
function setSquadLead(id){
 if(r||!leadOffer.includes(id))return;
 focusedHero=id;selected=id;
 if(!squadPicks.includes(id)){
  if(squadPicks.length>=3)return;
  squadPicks.push(id);
 }
 squadLeader=id;
 syncTavernUI(id);
}
const blessingPercent=amount=>+(amount*100).toFixed(4)+'%';
const rewardTierLabel={common:'普通',uncommon:'罕见',rare:'稀有'};
// Temporary illustrations from the skill production board, by upgrade slot.
const rewardSkillEffects={
 paladin:['paladin-passive','bulwark','paladin-ult'],
 nightwatch:['nightwatch-passive','nightwatch-skill','lantern-quake'],
 ember:['ember-smolder',null,'fire-wave'],
 druid:['druid-passive','druid-skill','thorn-vines'],
 blossom:['blossom-passive','blossom-skill','sleep-mist'],
 cleric:['cleric-passive','cleric-skill','holy-heal']
};
function rewardIllustration(id,j,blessing){
 if(blessing)return '<span class="paper-mini paper-mini-bookmark blessing-art"><img alt="" src="assets/'+blessing.icon+'.webp"></span>';
 const finalIcon=typeof PaperRoleArt==='undefined'?null:PaperRoleArt.url(id,['passive','skill','ult'][j]);
 if(finalIcon)return PaperPortrait.miniature(id)+'<span aria-hidden="true" class="reward-skill painted"><img alt="" src="'+finalIcon+'"></span>';
 const painted=id==='hunter'||id==='warden'||(id==='tinkerer'&&(j===1||j===2)),effect=rewardSkillEffects[id]?.[j];
 const src=painted?'skill-icons-painted/'+id+'-'+['passive','skill','ult'][j]:
  id==='ember'&&j===1?'projectiles/fire-storybook':effect?'skill-production/'+effect:null;
 const icon=src?'<img alt="" src="assets/'+src+'.webp">':H[id].moves[j][0][0];
 return PaperPortrait.miniature(id)+'<span aria-hidden="true" class="reward-skill'+(painted?' painted':'')+'">'+icon+'</span>';
}
function rewardCard(o,index){
 const {id,i:j,lv}=o,team=id==='team',rawBlessing=team?P.blessings[j]:null,blessing=team?L.blessing(j,rawBlessing):null;
 const capstone=!team&&lv===HERO_SKILL_CAP,tier=P.offerRarity(o),delta=team?P.blessingDelta(j,tier):0;
 const from=team?P.boostValue(r,j):r.party.find(p=>p.id===id)?.skills?.[j]??0;
 const upgrade=team?null:P.heroBudget.nextUpgrade(id,j,from);
 const st=team?null:P.heroStats(r,id);
 const growth=team?[blessing.label+' '+blessingPercent(from)+' → '+blessingPercent(from+delta)]:
  typeof PaperSkillCopy==='undefined'?[]:PaperSkillCopy.changes(P.heroBudget,id,j,upgrade,st);
 const growthMarkup=growth.map(line=>'<span class="reward-change">'+escapeSkillText(line)+'</span>').join('');
 const title=team?blessing.name:L.heroSkillName(id,j,H[id].moves[j][0]);
 const content='<span class="reward-tier">'+L.rewardTier(tier)+'</span>'+
  '<span class="reward-window">'+rewardIllustration(id,j,rawBlessing)+'</span>'+
  '<aside><small>'+(team?L.t('rewardTeamPrefix')+blessing.label:heroName(id)+' · '+L.trackName(j,P.tracks[j]))+'</small>'+
  '<h2>'+title+'</h2><p class="reward-changes">'+growthMarkup+'</p></aside>';
 return '<div class="reward-choice reward-'+tier+'">'+btn('choose:'+index,content,'pick'+(capstone?' capstone':''))+'</div>';
}
const artForShopHero=id=>'assets/heroes/'+id+'-idle.webp?e1';
function describeShopOffer(o){
 if(!o)return {name:PaperEventUI.word('empty'),subtitle:'',text:'',art:''};
 const {id,i:j,lv}=o,team=id==='team',raw=team?P.blessings[j]:null,blessing=team?L.blessing(j,raw):null,tier=P.offerRarity(o);
 const from=team?P.boostValue(r,j):r.party.find(p=>p.id===id)?.skills?.[j]??0;
 const delta=team?P.blessingDelta(j,tier):0,upgrade=team?null:P.heroBudget.nextUpgrade(id,j,from);
 const st=team?null:P.heroStats(r,id);
 const growth=team?[blessing.label+' '+blessingPercent(from)+' → '+blessingPercent(from+delta)]:
  typeof PaperSkillCopy==='undefined'?[]:PaperSkillCopy.changes(P.heroBudget,id,j,upgrade,st);
 const art=team?'<img class="shop-blessing-icon" draggable="false" alt="" src="assets/'+raw.icon+'.webp">':
  '<span class="shop-hero-art"><img class="shop-hero-cutout" draggable="false" alt="" src="'+artForShopHero(id)+'"><img class="shop-skill-icon" draggable="false" alt="" src="'+buildSkillIconUrl(id,j)+'"></span>';
 return {name:team?blessing.name:L.heroSkillName(id,j,H[id].moves[j][0]),text:growth.join(' · '),subtitle:L.rewardTier(tier),art};
}
function rewardPage(st){
 const progress=L.t('rewardProgress',{wins:r.wins,total:P.stages.length});
 const next=P.stages[r.stage+1],isEvent=next&&next.eventType!=='battle';
 const recruitNext=next?.eventType==='recruit'&&r.party.length<5;
 A.innerHTML='<section class="cards reward-page">'+
  header(L.t('rewardTitle'),L.t('rewardSub',{chapter:chapterTitle(st),stage:st.boss?L.t('rewardBoss'):st.n}),progress)+
   (r.eventRewardProgress?'<p class="economy-reward-progress">'+escapeSkillText(PaperEventUI.eventRewardTitle(r))+'</p>':PaperEventUI.rewardLoot(r))+
  (isEvent?'<p class="reward-camp-next">'+L.t(recruitNext?'rewardRecruitNotice':'rewardEventNotice')+'</p>':'')+
  '<div class="picks">'+r.offer.map(rewardCard).join('')+'</div></section>';
 if(reports().length)A.querySelector('.game-header').insertAdjacentHTML('beforeend',btn('report',L.t('rewardReport'),'plain reward-report'));
}
let shopJustBought=false;
function cards(){
 Stage?.setScene('cards');Sound?.enter('cards');Stage?.releaseUnused();
 const st=P.stages[r.stage];
 if(r.phase==='reward'){rewardPage(st);syncBuildHud();return;}
 const event=P.eventDefinitions[st.eventId],recruit=r.phase==='recruit';
 const late=P.isLate(r);
 if(!recruit&&P.ensureEvent){
  P.ensureEvent(r);save();
  const isShop=r.activeEvent?.type==='shop';
  PaperEventUI.show(A,{header:header(PaperEventUI.word(isShop?'shop':'story'),L.stageSubtitle(st,P.chapterSize),stageProgress(st)),party:r.party,offer:[],hero:H,late,lead:r.lead,event,recruit:false,r,describeOffer:describeShopOffer,justBought:shopJustBought});
  shopJustBought=false;
 }else PaperCampRecruit.show(A,{header:header(L.t(recruit?'campHeaderTitle':'eventHeaderTitle'),L.stageSubtitle(st,P.chapterSize)+' · '+L.t('campHeaderSub',{count:r.party.length}),stageProgress(st)),party:r.party,offer:recruit?r.offer:[],hero:H,late,lead:r.lead,event,recruit});
 syncBuildHud();
}
// Pointed hexagons: one tile per column, three quarters of a tile per row.
const TILE_HEIGHT=20.8,ROW_STEP=TILE_HEIGHT*.75,FIELD_CENTER=87.8;
const renderPosition=u=>PaperWindKnockMotion.sample(u,visual,lessMotion.matches);
const xy=u=>{const p=renderPosition(u);return [50+(2.5-p.y)*11.4,FIELD_CENTER+(p.x/.87-3)*ROW_STEP];};
const depth=u=>Math.round(10+renderPosition(u).x*10);
const unitLoc=u=>{const [x]=xy(u);return loc(u)+';z-index:'+depth(u)+';--sprite-safe:'+Math.max(12,2*Math.min(x,100-x)-1)+'cqw'+(u.ally?';'+figureStyle(u.id):';--board-from-center:'+(x-50)+'cqw')};
const loc=u=>{let [x,y]=xy(u);return 'left:'+x+'%;top:'+y+'%'};
const shieldMeter=u=>'<span class="meter shield-meter" '+(u.shield>0?'':'hidden ')+'role="meter" aria-label="'+L.t('battleShieldAria')+'" aria-valuemin="0" aria-valuemax="'+Math.max(1,Math.ceil(u.shield))+'" aria-valuenow="'+Math.ceil(u.shield)+'"><i style="width:'+(u.shield>0?100:0)+'%"></i></span>';
const meter=(cls,value)=>'<span class="meter '+cls+'"><i style="width:'+value+'%"></i></span>';
function scenery(ch){
 if(ch!==1&&ch!==2)return '';
 const theme=ch===1?'city':'palace';
 return '<div class="stage-props" aria-hidden="true">'+['left','right'].map(side=>
  '<img class="prop prop-'+side+'" src="assets/scenery/'+theme+'-'+side+'.webp" alt="" draggable="false" decoding="async">').join('')+'</div>';
}
const mechAsset=type=>'assets/constructs/'+type+'.webp?v=1';
function ensureMech(u,board=A.querySelector('.board')){
 let node=document.getElementById('u'+u.key);
 if(node||!u.summon||!board)return node;
 const type=u.summon, name=type==='guard'?L.t('mechGuard'):L.t('mechTower'), art=mechAsset(type);
 node=document.createElement('div');node.id='u'+u.key;
 node.className='unit friend mech-unit mech-'+type;node.dataset.mech=type;
 node.style.cssText=unitLoc(u);node.setAttribute('aria-label',name);
 const head=type==='tower'?'<span class="mech-head"><img alt="" draggable="false" src="'+art+'"><i class="mech-muzzle-anchor"></i></span>':'';
 node.innerHTML='<div class="actor mech-body"><img class="mech-base" draggable="false" alt="'+name+'" src="'+art+'">'+head+'</div>'+
  meter('life',100)+shieldMeter(u)+'<em class="unit-statuses"></em><span class="mech-label">'+name+'</span>';
 board.append(node);shown[u.key]={...u,shieldPeak:u.shield};
 return node;
}
function syncMechArt(u,node,t){
 const aim=u.mechAim;
 if(!aim)return;
 const p=xy(u),d=aim.dest,dy=d[1]-p[1],dx=d[0]-p[0],shot=aim.shot,elapsed=shot===null?0:t-shot;
 const active=shot===null?'aim':elapsed<.17?'recoil':elapsed<.36?'return':'idle';
 const effort=active==='aim'?.52:active==='recoil'?1:active==='return'?Math.max(0,(.36-elapsed)/.19):0;
 const recoil=active==='recoil'||active==='return'?Math.max(0,1-elapsed/.36)*7:0;
 node.dataset.mechPose=active;node.dataset.mechFacing=dx<0?'left':'right';
 node.style.setProperty('--mech-face',dx<0?-1:1);
 node.style.setProperty('--mech-tilt',Math.max(-.27,Math.min(.27,Math.atan2(dy,Math.max(3,Math.abs(dx)))))*effort+'rad');
 node.style.setProperty('--mech-kick',(dx<0?1:-1)*(lessMotion.matches?0:recoil)+'px');
}
// A preview session owns an isolated campaign. Changing selections rebuilds
// the sandbox but never starts a cast until the player chooses Release.
function startSkillPreview(play=true){
 const {id,slot}=skillPreview;
 cancelAnimationFrame(tick);
 r=PaperSkillPreview.create(P,id,slot,previewRank);field(true);
 previewHero=PaperSkillPreview.arrange(b,id,slot);
 previewStart=b.time;visual=b.time;previewEnd=b.time+PaperSkillPreview.duration(id,slot,previewRank,P.heroBudget);
 previewArmed=false;previewCastDone=false;previewStats={hit:0,damage:0,heal:0,shield:0};paused=play!==true;
 if(paused){cancelAnimationFrame(tick);Stage?.pause();}else Stage?.resume();
 for(const q of b.units) shown[q.key]={...q,shieldPeak:q.shield};
 paint();sync();
 refreshPreviewControls(paused?'ready':'playing');
}
const previewSlotKeys={main:'previewSlotMain',leader:'previewSlotLeader',passive:'previewSlotPassive',skill:'previewSlotSkill',ult:'previewSlotUlt'};
function previewSkillName(id,slot){
 if(slot==='main')return heroInfo(id).basic;
 if(slot==='leader')return heroInfo(id).leader.split(/[｜:：]/)[0];
 const i={passive:0,skill:1,ult:2}[slot];
 return L.heroSkillName(id,i,H[id].moves[i][0]);
}
function refreshPreviewControls(state){
 const bar=document.querySelector('.skill-playback-bar');if(!bar)return;
 const {id,slot}=skillPreview,observe=PaperSkillPreview.isObservation(slot);
 bar.querySelector('#live-preview-rank').disabled=slot==='leader'; // passive level may modify basic attacks
 bar.querySelector('#live-preview-play').textContent=L.t(state==='ready'?(observe?'previewObserve':'previewRelease'):'previewReplay');
 bar.querySelector('#live-preview-pause').disabled=state==='ready'||state==='done';
 bar.querySelector('#live-preview-pause').textContent=L.t(paused?'battleResume':'battlePause');
 bar.querySelector('#live-preview-state').textContent=L.t(state==='ready'?'previewReady':state==='done'?'previewDone':'previewPlaying');
 const st=P.heroStats(r,id,{skills:[previewRank,previewRank,previewRank],unit:previewHero});
 bar.querySelector('#live-preview-detail').style.whiteSpace='pre-line';
 bar.querySelector('#live-preview-detail').textContent=slot==='leader'?PaperSkillCopy.leader(id,H[id].leader,P.heroBudget,st):slot==='main'?L.t('infoBasicName',{name:heroInfo(id).basic})+PaperSkillCopy.basic(P,id,st):PaperSkillCopy.brief(P.heroBudget,id,{passive:0,skill:1,ult:2}[slot],previewRank,st);
 const f=bar.querySelector('#live-preview-stats'),z=previewStats;
 f.textContent=z?L.t('previewStats',{hit:z.hit,damage:Math.round(z.damage),heal:Math.round(z.heal),shield:Math.round(z.shield)}):'';
}
function installSkillPreview(){
 document.body.classList.add('skill-playback');
 const bar=document.createElement('div');bar.className='skill-playback-bar';bar.setAttribute('aria-label',L.t('previewAria'));
 bar.innerHTML='<div class="skill-lab-head"><strong>'+L.t('previewLabTitle')+'</strong><span class="skill-playback-label">'+L.t('previewLabel')+'</span><a href="workbench.html">'+L.t('previewBack')+'</a></div>'+
  '<div class="skill-lab-controls"><label>'+L.t('previewHeroLabel')+'<select id="live-preview-hero" aria-label="'+L.t('previewHeroLabel')+'"></select></label>'+
  '<label>'+L.t('previewSkillLabel')+'<select id="live-preview-slot" aria-label="'+L.t('previewSkillLabel')+'"></select></label>'+
  '<label>'+L.t('previewRankLabel')+'<select id="live-preview-rank" aria-label="'+L.t('previewRankAria')+'">'+Array.from({length:P.skillCap+1},(_,i)=>'<option value="'+i+'">Lv.'+i+'</option>').join('')+'</select></label>'+
  '<label>'+L.t('previewSpeed')+'<select id="live-preview-speed" aria-label="'+L.t('previewSpeed')+'"><option value=".5">×0.5</option><option value="1" selected>×1</option><option value="2">×2</option></select></label>'+
  '<button type="button" id="live-preview-play"></button><button type="button" id="live-preview-pause"></button></div>'+
  '<div class="skill-lab-meta"><span id="live-preview-state" aria-live="polite"></span><span id="live-preview-stats"></span></div>'+
  '<details class="skill-lab-detail"><summary>'+L.t('previewDetails')+'</summary><p id="live-preview-detail"></p></details>';
 document.body.append(bar);
 const hero=bar.querySelector('#live-preview-hero'),slot=bar.querySelector('#live-preview-slot'),rank=bar.querySelector('#live-preview-rank');
 for(const id of P.ids){const opt=new Option(heroName(id),id);hero.append(opt);}
 hero.value=skillPreview.id;rank.value=String(previewRank);
 function options(){
  slot.replaceChildren(...PaperSkillPreview.slots.map(s=>new Option(L.t(previewSlotKeys[s])+' · '+previewSkillName(hero.value,s),s)));
  slot.value=skillPreview.slot;
 }
 options();
 function select(){
  skillPreview={...skillPreview,id:hero.value,slot:slot.value};
  previewRank=Number(rank.value);startSkillPreview(false);
 }
 hero.onchange=()=>{options();select();};slot.onchange=select;rank.onchange=select;
 bar.querySelector('#live-preview-speed').onchange=e=>{speed=Number(e.target.value);Stage?.setSpeed(speed);};
 bar.querySelector('#live-preview-play').onclick=()=>startSkillPreview(true);
 bar.querySelector('#live-preview-pause').onclick=()=>{
  paused=!paused;if(paused){Stage?.pause();cancelAnimationFrame(tick);}else resumeClock();
  bar.querySelector('#live-preview-pause').textContent=L.t(paused?'battleResume':'battlePause');
 };
 // Existing direct hero links keep autoplay; independent tester waits for Release.
 startSkillPreview(!skillPreview.manual);
}
function previewCapture(e){
 if(!skillPreview||!previewHero||!previewStats)return;
 PaperSkillPreview.afterEvent(skillPreview.id,skillPreview.slot,previewHero,b.units,e);
 const u=b.units[e.u];if(e.u!==previewHero.key&&u?.ownerKey!==previewHero.key)return;
 if(e.kind==='hit'){previewStats.hit++;previewStats.damage+=Math.max(0,-(e.delta||0))+Math.max(0,-(e.shieldDelta||0));}
 if(e.kind==='heal'||e.kind==='vitals')previewStats.heal+=Math.max(0,e.delta||0);
 if(e.kind==='shield')previewStats.shield+=Math.max(0,e.shieldDelta||0);
 if(PaperSkillPreview.isObservation(skillPreview.slot)||previewCastDone||e.u!==previewHero.key)return;
 const kind=skillPreview.slot==='main'?'basic':skillPreview.slot;
 if(e.kind===kind){
  previewCastDone=true;previewHero.cd=200;previewHero.skill=200;previewHero.nextGuard=200;
 }
}
function field(fight=false){
 warmParty(r.party.map(p=>p.id));
 window.PaperMaterialVFX?.warmParty(r.party.map(p=>p.id));
 if(r.party.some(p=>p.id==='warden'))window.WardenVfxV2?.load().catch(()=>{});
 const st=P.stages[r.stage];Stage?.clearBattleFX?.();Stage?.setScene('battle',{chapter:st.ch});Sound?.enter(fight?'battle':'deploy');
 const battleAssets=stageAssets(r);
 Stage?.releaseUnused(battleAssets);
 Stage?.preload(battleAssets);
 b=P.battle(r,{preview:!fight,skipCaptainOpening:Boolean(skillPreview)});paused=false;warmEnemies(b.units);
 if(fight)Sound?.prime(b.units,P.enemies.cards);
 visual=0;PaperWindKnockMotion.clear();acting.clear();recovering.clear();hitFlashes.clear();strikes.clear();ultCards.clear();webglUlts.clear();swordGhostUntil.clear();captainThrows.clear();scheduled=[];present=[];shown=b.units.map(u=>({...u,shieldPeak:u.shield}));endAt=null;
 if(fight||!r.party.some(p=>p.id===selected))selected=null;
 const cells=P.cells.map(c=>{
  const side=c.neutral?'neutral':c.ally?'ally':'enemy';
  const name=L.cellAria(c);
  return '<button class="cell '+side+'" data-cmd="cell:'+c.id+'" data-cell="'+c.id+'" aria-label="'+name+'" style="'+loc(c)+';height:'+TILE_HEIGHT+'%" '+(side==='ally'?'':'disabled')+'></button>';
 }).join('');
 A.innerHTML='<section class="scene ch'+st.ch+(fight?' battle':'')+'">'+header(chapterTitle(st),L.stageSubtitle(st,P.stages.filter(x=>x.ch===st.ch).length),stageProgress(st))+
 '<div class="world"><div class="plate"></div><div class="board" style="'+enemyScaleVars+'">'+(fight?'':cells)+
 b.units.map(u=>'<div id="u'+u.key+'" class="unit '+(u.ally?'friend':'foe')+(u.big?' giant':'')+(u.ally&&u.id==='blossom'?' airborne':'')+'" data-hero="'+u.id+'"'+(u.ally?'':' data-enemy-art="'+enemyArt(u)+'" data-size="'+P.enemies.bodyClass(P.enemies.cards[u.id])+'" data-tier="'+P.enemies.cards[u.id].tier+'"')+' style="'+unitLoc(u)+'"><div class="actor"><img draggable="false" alt="'+(u.ally?heroName(u.id):enemyTitle(u.id))+'" src="'+(u.ally?art(u.id):enemyURL(u))+'"></div>'+(u.ally&&!fight?'<button type="button" class="unit-hit" data-cmd="field-hero:'+u.id+'" data-hero="'+u.id+'" aria-label="'+L.t('battleSelectHeroAria',{hero:heroName(u.id)})+'"></button>':'')+meter('life',u.hp/u.max*100)+shieldMeter(u)+(u.ally?'':meter('enemy-rage',u.rage))+'<em class="unit-statuses"></em></div>').join('')+
 '</div>'+scenery(st.ch)+'</div><div class="tray"><div class="controls">'+(fight?btn('pause',L.t('battlePause'),'plain')+'<strong id="time">0:00</strong>'+btn('speed','×'+speed,'plain'):'<span id="hint"></span>'+(reports().length?btn('report',L.t('deployReport'),'plain'):'')+btn('fight',L.t('deployStart'),'gold'))+'</div><nav class="roster"><div class="roster-pedestal" aria-hidden="true"><span class="pedestal-wing wing-l">'+pedestalWingSvg('l')+'</span><span class="pedestal-body"><i class="pedestal-trim"></i></span><span class="pedestal-wing wing-r">'+pedestalWingSvg('r')+'</span></div>'+r.party.map((p,i)=>bookmark(p.id,'slot','<b>'+heroName(p.id)+'</b>'+meter('life',p.hp/P.maxHP(r,p)*100)+meter('rage',b.units[i].rage)+'<small>'+Math.round(b.units[i].rage)+'</small>',(i===0?'lead ':'')+'slot')).join('')+'</nav></div></section>';
 syncBuildHud();
 if(fight){last=performance.now();carry=0;tick=requestAnimationFrame(loop)}
 else highlight();
}
function highlight(){
 const p=selected?r?.party.find(q=>q.id===selected):null;
 const sec=A.querySelector('.scene');
 if(sec)sec.classList.toggle('has-selection',!!p);
 document.querySelectorAll('.slot').forEach(el=>el.classList.toggle('chosen',!!p&&el.dataset.hero===p.id));
 document.querySelectorAll('.unit.friend').forEach(el=>el.classList.toggle('is-selected',!!p&&el.dataset.hero===p.id));
 document.querySelectorAll('.cell').forEach(el=>el.classList.toggle('here',!!p&&+el.dataset.cell===p.cell));
 const hint=document.getElementById('hint');
 if(hint)hint.textContent=p?L.t('deployHintSelected',{hero:heroName(p.id)}):L.t('deployHintEmpty');
}
const stageViews=Object.freeze({battle:field});
function showStage(active=false){
 const type=P.stages[r.stage].eventType;
 const view=stageViews[type];
 if(!view)throw new Error('Unsupported stage event: '+type);
 view(active);
}
let buildHudEl=null,enemyHudEl=null,buildPopoverEl=null,buildHudSig='',enemyHudSig='',enemyHudCollapsed=null,activeBuildTarget=null,buildPopoverPinned=false,lastBuildPopoverTick=-Infinity;
const rankPipsMarkup=(lv,cap=HERO_SKILL_CAP)=>'<span class="rank-pips'+(lv>=cap?' is-max':'')+'" data-lv="'+lv+'" aria-hidden="true">'+Array.from({length:cap},(_,k)=>'<i class="rank-pip'+(k<lv?' is-on':'')+'"></i>').join('')+'</span>';
function buildHudVisible(){
 return Boolean(r&&!skillPreview&&!pendingRun&&['deploy','reward','recruit','event'].includes(r.phase));
}
function enemyHudVisible(){
 return Boolean(r&&b&&!skillPreview&&!pendingRun&&r.phase==='deploy'&&A.querySelector('.scene'));
}
function enemySkillEntries(card){
 if(!card)return [];
 const out=[];
 if(card.passive){
  out.push({key:'passive',tag:L.isEn()?'Passive':'被动',kind:'passive',title:L.enemyMoveTitle(card.id,'passive',card.passive.title),detail:L.isEn()?L.enemyMoveDetailEN(card.passive):card.passive.detail});
 }
 if(card.skill){
  const isPass=Number(card.skill.every)>0;
  const cdNote=!isPass&&card.skill.cooldown?(L.isEn()?' · CD '+card.skill.cooldown+'s':' · 冷却'+card.skill.cooldown+'秒'):'';
  out.push({key:'skill',tag:isPass?(L.isEn()?'Passive':'被动'):(L.isEn()?'Skill':'技能'),kind:isPass?'passive':'skill',title:L.enemyMoveTitle(card.id,'skill',card.skill.title)+cdNote,detail:L.isEn()?L.enemyMoveDetailEN(card.skill):card.skill.detail});
 }
 if(card.ult){
  out.push({key:'ult',tag:L.isEn()?'Ult':'大招',kind:'ult',title:L.enemyMoveTitle(card.id,'ult',card.ult.title),detail:L.isEn()?L.enemyMoveDetailEN(card.ult):card.ult.detail});
 }
 return out;
}
function enemyGroups(){
 if(!b?.units)return [];
 const map=new Map();
 for(const u of b.units){
  if(u.ally||u.summon)continue;
  const card=P.enemies.cards[u.id];if(!card)continue;
  if(!map.has(u.id))map.set(u.id,{id:u.id,card,units:[]});
  map.get(u.id).units.push(u);
 }
 const tierRank=c=>c.tier==='boss'?0:c.tier==='strong'?1:2;
 return [...map.values()].sort((a,c)=>tierRank(a.card)-tierRank(c.card)||c.units[0].max-a.units[0].max);
}
function syncEnemyHudVitals(){
 if(!enemyHudEl||enemyHudEl.hidden||!b)return;
 for(const cardEl of enemyHudEl.querySelectorAll('.enemy-hud-card')){
  const id=cardEl.dataset.enemyId;
  const list=b.units.filter(u=>!u.ally&&!u.summon&&u.id===id);
  if(!list.length)continue;
  let cur=0,max=0,alive=0;
  for(const u of list){
   const vis=shown[u.key]||u;
   const hp=Math.max(0,Number(vis.hp)||0);
   cur+=hp;max+=Math.max(1,Number(u.max)||1);
   if(hp>.001)alive++;
  }
  const fill=cardEl.querySelector('.enemy-hud-hp i');
  if(fill)fill.style.width=(100*Math.max(0,Math.min(1,cur/Math.max(1,max)))).toFixed(1)+'%';
  const countEl=cardEl.querySelector('.enemy-hud-badge.is-count');
  if(countEl&&list.length>1)countEl.textContent=alive+'/'+list.length;
  cardEl.classList.toggle('is-down',alive===0);
 }
}
function syncEnemyHud(){
 ensureBuildHudNodes();
 if(!enemyHudVisible()){
  enemyHudEl.hidden=true;
  enemyHudSig='';
  return;
 }
 enemyHudEl.hidden=false;
 const compact=window.innerWidth<=980||window.innerHeight<=560;
 const collapsed=enemyHudCollapsed===null?compact:enemyHudCollapsed;
 enemyHudEl.classList.toggle('is-collapsed',collapsed);
 enemyHudEl.setAttribute('aria-label',L.isEn()?'Enemy intel':'敌方情报');
 const groups=enemyGroups();
 const sig=L.lang()+'|'+(collapsed?1:0)+'|'+r.stage+'|'+groups.map(g=>g.id+':'+g.units.length+':'+Math.round(g.units[0].max)+':'+Math.round(g.units[0].power)).join(';');
 if(sig!==enemyHudSig){
  enemyHudSig=sig;
  const heading=L.isEn()?'Enemy Intel':'敌方情报';
  const toggleAria=collapsed?(L.isEn()?'Expand enemy intel':'展开敌方情报'):(L.isEn()?'Collapse enemy intel':'收起敌方情报');
  const cardsHtml=groups.map(g=>{
   const {id,card,units}=g,u0=units[0],isBoss=card.tier==='boss';
   const roleTag=card.far?(L.isEn()?'Ranged':'远程'):(L.isEn()?'Melee':'近战');
   const intro=L.isEn()?(isBoss?'Chapter Boss · '+roleTag:roleTag+' Foe'):(card.design||card.model||'');
   const skillsHtml=enemySkillEntries(card).map(s=>
    '<div class="enemy-hud-skill"><div class="enemy-hud-skill-head"><span class="enemy-skill-tag is-'+s.kind+'">'+escapeSkillText(s.tag)+'</span><span class="enemy-hud-skill-name">'+escapeSkillText(s.title)+'</span></div><p class="enemy-hud-skill-desc">'+escapeSkillText(s.detail)+'</p></div>'
   ).join('');
   return '<button type="button" class="enemy-hud-card'+(isBoss?' is-boss':'')+'" data-build-kind="enemy" data-enemy-id="'+id+'" aria-label="'+escapeSkillText(enemyTitle(id))+'">'+
    '<div class="enemy-hud-card-head">'+
     '<span class="enemy-hud-avatar">'+PaperEnemyPortrait.miniature(card,P.enemies.sprite)+'</span>'+
     '<div class="enemy-hud-meta">'+
      '<div class="enemy-hud-name-row"><span class="enemy-hud-name">'+escapeSkillText(enemyTitle(id))+'</span>'+
       (isBoss?'<span class="enemy-hud-badge is-boss">'+(L.isEn()?'Boss':'首领')+'</span>':'<span class="enemy-hud-badge">'+roleTag+'</span>')+
       (units.length>1?'<span class="enemy-hud-badge is-count">'+units.length+'/'+units.length+'</span>':'')+
      '</div>'+
      '<div class="enemy-hud-stats"><span>'+(L.isEn()?'HP ':'血 ')+Math.round(u0.max)+'</span><span>'+(L.isEn()?'ATK ':'攻 ')+Math.round(u0.power)+'</span></div>'+
      '<span class="enemy-hud-hp" aria-hidden="true"><i style="width:100%"></i></span>'+
     '</div>'+
    '</div>'+
    (intro?'<p class="enemy-hud-intro">'+escapeSkillText(intro)+'</p>':'')+
    '<div class="enemy-hud-skills">'+skillsHtml+'</div>'+
   '</button>';
  }).join('');
  enemyHudEl.innerHTML='<div class="enemy-hud-bar"><span class="enemy-hud-title"><i>◆</i>'+heading+'</span><button type="button" class="enemy-hud-toggle" data-enemy-toggle aria-label="'+toggleAria+'" aria-expanded="'+(!collapsed)+'">'+(collapsed?'‹':'›')+'</button></div><div class="enemy-hud-list">'+cardsHtml+'</div>';
 }
 syncEnemyHudVitals();
}
function ensureBuildHudNodes(){
 if(!buildHudEl){
  buildHudEl=document.createElement('aside');
  buildHudEl.id='build-hud';
  buildHudEl.className='build-hud';
  buildHudEl.hidden=true;
  document.body.append(buildHudEl);
  buildHudEl.addEventListener('pointerover',e=>{
   if(e.pointerType==='touch')return;
   const item=e.target.closest?.('[data-build-kind]');
   if(!item||!buildHudEl.contains(item))return;
   showBuildPopover(item,false);
  });
  buildHudEl.addEventListener('pointerout',e=>{
   if(e.pointerType==='touch'||buildPopoverPinned)return;
   if(e.relatedTarget&&buildHudEl.contains(e.relatedTarget))return;
   hideBuildPopover();
  });
  buildHudEl.addEventListener('focusin',e=>{
   const item=e.target.closest?.('[data-build-kind]');
   if(item&&buildHudEl.contains(item))showBuildPopover(item,false);
  });
  buildHudEl.addEventListener('focusout',e=>{
   if(buildPopoverPinned)return;
   if(e.relatedTarget&&buildHudEl.contains(e.relatedTarget))return;
   hideBuildPopover();
  });
  buildHudEl.addEventListener('click',e=>{
   const item=e.target.closest?.('[data-build-kind]');
   if(!item||!buildHudEl.contains(item))return;
   if(buildPopoverPinned&&activeBuildTarget===item){hideBuildPopover();return;}
   showBuildPopover(item,true);
  });
  buildHudEl.addEventListener('scroll',()=>{if(activeBuildTarget&&!buildPopoverEl?.hidden)positionBuildPopover(activeBuildTarget);},{passive:true});
 }
 if(!enemyHudEl){
  enemyHudEl=document.createElement('aside');
  enemyHudEl.id='enemy-hud';
  enemyHudEl.className='enemy-hud';
  enemyHudEl.hidden=true;
  document.body.append(enemyHudEl);
  enemyHudEl.addEventListener('pointerover',e=>{
   if(e.pointerType==='touch')return;
   const item=e.target.closest?.('[data-build-kind="enemy"]');
   if(!item||!enemyHudEl.contains(item))return;
   showBuildPopover(item,false);
  });
  enemyHudEl.addEventListener('pointerout',e=>{
   if(e.pointerType==='touch'||buildPopoverPinned)return;
   if(e.relatedTarget&&enemyHudEl.contains(e.relatedTarget))return;
   hideBuildPopover();
  });
  enemyHudEl.addEventListener('focusin',e=>{
   const item=e.target.closest?.('[data-build-kind="enemy"]');
   if(item&&enemyHudEl.contains(item))showBuildPopover(item,false);
  });
  enemyHudEl.addEventListener('focusout',e=>{
   if(buildPopoverPinned)return;
   if(e.relatedTarget&&enemyHudEl.contains(e.relatedTarget))return;
   hideBuildPopover();
  });
  enemyHudEl.addEventListener('click',e=>{
   if(e.target.closest?.('[data-enemy-toggle]')){
    const compact=window.innerWidth<=980||window.innerHeight<=560;
    const cur=enemyHudCollapsed===null?compact:enemyHudCollapsed;
    enemyHudCollapsed=!cur;
    hideBuildPopover();
    syncEnemyHud();
    return;
   }
   const item=e.target.closest?.('[data-build-kind="enemy"]');
   if(!item||!enemyHudEl.contains(item))return;
   if(buildPopoverPinned&&activeBuildTarget===item){hideBuildPopover();return;}
   showBuildPopover(item,true);
  });
  enemyHudEl.addEventListener('scroll',()=>{if(activeBuildTarget&&!buildPopoverEl?.hidden)positionBuildPopover(activeBuildTarget);},{passive:true});
 }
 if(!buildPopoverEl){
  buildPopoverEl=document.createElement('div');
  buildPopoverEl.id='build-popover';
  buildPopoverEl.className='build-popover';
  buildPopoverEl.setAttribute('role','tooltip');
  buildPopoverEl.hidden=true;
  document.body.append(buildPopoverEl);
  buildPopoverEl.addEventListener('click',e=>{
   const child=e.target.closest?.('.resource-all-list [data-resource-id]');
   if(!child||!activeBuildTarget)return;
   const html=PaperEventUI.resourceTooltip(r,child);
   if(html){buildPopoverEl.dataset.resourceSubKind=child.dataset.buildKind;buildPopoverEl.dataset.resourceSubId=child.dataset.resourceId;buildPopoverEl.innerHTML=html;buildPopoverPinned=true;buildPopoverEl.classList.add('is-pinned');}
  });
  buildPopoverEl.addEventListener('error',e=>{
   const el=e.target,src=el.dataset?.fallback;if(!src)return;
   delete el.dataset.fallback;el.src=src;
  },true);
 }
}
function hideBuildPopover(){
 if(activeBuildTarget){activeBuildTarget.classList.remove('is-hovered');activeBuildTarget=null;}
 buildPopoverPinned=false;
 if(buildPopoverEl){buildPopoverEl.hidden=true;buildPopoverEl.classList.remove('is-pinned');delete buildPopoverEl.dataset.resourceSubKind;delete buildPopoverEl.dataset.resourceSubId;}
}
function buildSkillIconUrl(id,slot){
 const painted=typeof PaperRoleArt==='undefined'?null:PaperRoleArt.url(id,['passive','skill','ult'][slot]);
 if(painted)return painted;
 const effect=rewardSkillEffects[id]?.[slot];
 return effect?'assets/skill-production/'+effect+'.webp':art(id,'idle');
}
function positionBuildPopover(anchor){
 if(!buildHudEl||!buildPopoverEl||!anchor||!anchor.isConnected)return;
 const hudRect=buildHudEl.getBoundingClientRect(),anchorRect=anchor.getBoundingClientRect();
 const inEnemy=Boolean(enemyHudEl&&enemyHudEl.contains(anchor));
 const outside=!buildHudEl.contains(anchor);
 const vw=window.innerWidth,vh=window.innerHeight,gap=10;
 const popRect=buildPopoverEl.getBoundingClientRect();
 let left;
 if(inEnemy){
  const enemyRect=enemyHudEl.getBoundingClientRect();
  left=Math.max(8,enemyRect.left-popRect.width-gap);
 }else{
  left=Math.max(8,Math.min(vw-popRect.width-8,outside?(anchorRect.right+gap+popRect.width<=vw?anchorRect.right+gap:anchorRect.left-popRect.width-gap):hudRect.right+gap));
 }
 const idealTop=outside&&!inEnemy&&!anchor.closest('.shop-item')?anchorRect.bottom+gap:anchorRect.top+anchorRect.height*.5-popRect.height*.35;
 const top=Math.max(8,Math.min(vh-popRect.height-8,idealTop));
 buildPopoverEl.style.left=Math.round(left)+'px';
 buildPopoverEl.style.top=Math.round(top)+'px';
}
function renderBuildPopoverContent(item){
 if(!r||!item||!buildPopoverEl)return false;
 const kind=item.dataset.buildKind;
 if(['gold','relic','modifier','resources-all','shop'].includes(kind)){
  buildPopoverEl.dataset.mode='economy';
  const shopItem=kind==='shop'&&r.activeEvent?.shopItems?.find(x=>x.id===item.dataset.shopId);
  buildPopoverEl.innerHTML=kind==='shop'?(shopItem?PaperEventUI.shopTooltip(r,shopItem,describeShopOffer,buildPopoverPinned):''):PaperEventUI.resourceTooltip(r,kind==='resources-all'&&buildPopoverEl.dataset.resourceSubKind?{dataset:{buildKind:buildPopoverEl.dataset.resourceSubKind,resourceId:buildPopoverEl.dataset.resourceSubId}}:item);
  return !!buildPopoverEl.innerHTML;
 }
 if(kind==='enemy'){
  const eid=item.dataset.enemyId,card=P.enemies.cards[eid];
  if(!card||!b?.units)return false;
  const list=b.units.filter(u=>!u.ally&&!u.summon&&u.id===eid);
  const u0=list[0];if(!u0)return false;
  const isBoss=card.tier==='boss';
  const roleTag=card.far?(L.isEn()?'Ranged':'远程'):(L.isEn()?'Melee':'近战');
  const tierTag=isBoss?(L.isEn()?'Chapter Boss':'章节首领'):card.tier==='strong'?(L.isEn()?'Elite Foe':'强敌'):(L.isEn()?'Regular Foe':'普通敌人');
  const alive=list.filter(u=>((shown[u.key]||u).hp||0)>.001).length;
  const delaySec=Number((card.delay*P.attackIntervalScale).toFixed(2));
  const lore=L.isEn()?(card.tier==='boss'?'Authored chapter boss with dedicated combat mechanics.':roleTag+' combatant encountered in this chapter.'):(card.design||card.model||'');
  const skillsHtml=enemySkillEntries(card).map(s=>
   '<div class="enemy-pop-skill"><div class="enemy-pop-skill-head"><span class="enemy-skill-tag is-'+s.kind+'">'+escapeSkillText(s.tag)+'</span><strong>'+escapeSkillText(s.title)+'</strong></div><p>'+escapeSkillText(s.detail)+'</p></div>'
  ).join('');
  buildPopoverEl.dataset.mode='enemy';
  buildPopoverEl.innerHTML='<div class="enemy-pop-layout">'+
   '<div class="enemy-pop-art"><img alt="'+escapeSkillText(enemyTitle(eid))+'" draggable="false" src="'+P.enemies.sprite(card)+'"></div>'+
   '<div class="enemy-pop-info">'+
    '<div class="build-pop-title"><div class="build-pop-kicker"><span>'+tierTag+' · '+roleTag+'</span>'+(list.length>1?'<span class="build-pop-pill is-muted">'+alive+' / '+list.length+'</span>':'')+'</div><h4>'+escapeSkillText(enemyTitle(eid))+'</h4></div>'+
    '<ul class="hero-live-stats">'+
     '<li><span>'+L.t('infoStatHp')+'</span><strong>'+Math.round(u0.max)+'</strong></li>'+
     '<li><span>'+L.t('infoStatAtk')+'</span><strong>'+Math.round(u0.power)+'</strong></li>'+
     '<li><span>'+L.t('infoStatDelay')+'</span><strong>'+delaySec+(L.isEn()?'s':'秒')+'</strong></li>'+
     '<li><span>'+L.t('infoStatReach')+'</span><strong>'+card.reach+'</strong></li>'+
    '</ul>'+
    (lore?'<p class="enemy-pop-lore">'+escapeSkillText(lore)+'</p>':'')+
   '</div></div>'+
   '<div class="enemy-pop-skills">'+skillsHtml+'</div>';
  return true;
 }
 const inBattle=Boolean(b&&A.querySelector('.battle'));
 if(kind==='blessing'){
  const idx=Number(item.dataset.blessingIndex),raw=P.blessings[idx];
  if(!raw)return false;
  const loc=L.blessing(idx,raw),val=P.boostValue(r,idx);
  const scope=raw.role==='melee'?L.t('buildScopeMelee'):raw.role==='ranged'?L.t('buildScopeRanged'):L.t('buildScopeAll');
  const allies=r.party.filter(p=>!raw.role||(raw.role==='melee'?H[p.id].reach<2:H[p.id].reach>=2)).map(p=>heroName(p.id));
  buildPopoverEl.dataset.mode='blessing';
  buildPopoverEl.innerHTML='<div class="build-pop-head">'+
   '<span class="build-pop-badge is-blessing"><img alt="" draggable="false" src="assets/'+raw.icon+'.webp"></span>'+
   '<div class="build-pop-title"><div class="build-pop-kicker">'+L.t('buildHudBlessings')+'</div><h4>'+escapeSkillText(loc.name)+'</h4><span class="build-pop-sub">'+escapeSkillText(loc.label)+'</span></div></div>'+
   '<div class="build-pop-blessing-val'+(val>0?'':' is-zero')+'"><span>'+L.t('buildBlessingCurrent')+'</span><strong>'+(val>0?'+'+blessingPercent(val):L.t('buildBlessingNone'))+'</strong></div>'+
   '<p class="build-pop-scope">'+escapeSkillText(scope)+'</p>'+
   (allies.length?'<div class="build-pop-allies"><small>'+L.t('buildBlessingAffected')+(L.isEn()?': ':'：')+'</small>'+allies.map(n=>'<span>'+escapeSkillText(n)+'</span>').join('')+'</div>':'');
  return true;
 }
 const id=item.dataset.hero,member=r.party.find(p=>p.id===id);
 if(!member||!H[id])return false;
 const unit=inBattle?b.units.find(q=>q.ally&&!q.summon&&q.id===id)||null:null;
 const st=P.heroStats(r,id,{skills:member.skills,unit});
 const h=heroInfo(id);
 if(kind==='hero'){
  const isLead=r.lead===id;
  const cache=id==='swordsman'?'?proportion2':'';
  const portraitUrl='assets/battle-portraits/'+id+'-normal.webp'+cache;
  const leaderText=typeof PaperSkillCopy==='undefined'?h.leader:PaperSkillCopy.leader(id,H[id].leader,P.heroBudget,st);
  const basicText=typeof PaperSkillCopy==='undefined'?L.t('infoBasic',{name:h.basic}):escapeSkillText(PaperSkillCopy.basic(P,id,st));
  const quote=L.keeperQuote(id,keeperQuotes[id]);
  buildPopoverEl.dataset.mode='hero';
  buildPopoverEl.innerHTML='<div class="build-pop-hero-layout">'+
   '<div class="build-pop-portrait"><img alt="'+escapeSkillText(h.title)+'" draggable="false" src="'+portraitUrl+'" data-fallback="'+art(id,'idle')+'"></div>'+
   '<div class="build-pop-profile">'+
    '<div class="build-pop-title">'+
     '<div class="build-pop-kicker"><span>'+escapeSkillText(h.role)+'</span>'+
      (isLead?'<span class="build-pop-pill is-lead">'+L.t('buildLeaderActive')+'</span>':'')+
      (inBattle?'<span class="build-pop-pill is-live">'+L.t('buildLiveCombatTag')+'</span>':'')+
     '</div>'+
     '<h4>'+escapeSkillText(h.title)+'</h4><span class="build-pop-sub">'+escapeSkillText(h.name)+'</span>'+
    '</div>'+
    heroStatsMarkup(st)+
    '<div class="build-pop-block '+(isLead?'is-leader-on':'is-leader-off')+'">'+
     '<div class="build-pop-block-head">'+heroSkillBadge(id,'leader')+'<span>'+L.t('infoLeader').replace(/[：:]\s*$/,'')+'</span>'+(isLead?'':'<span class="build-pop-pill is-muted">'+L.t('buildLeaderInactive')+'</span>')+'</div>'+
     '<div>'+escapeSkillText(leaderText).replace(/\n/g,'<br>')+'</div>'+
    '</div>'+
    '<div class="build-pop-block">'+
     '<div class="build-pop-block-head">'+heroSkillBadge(id,'main')+'<span>'+escapeSkillText(L.t('infoBasicName',{name:h.basic}).replace(/[：:]\s*$/,''))+'</span></div>'+
     '<div>'+basicText+'</div>'+
    '</div>'+
    (quote?'<p class="build-pop-quote"><small>'+L.t('infoGossip')+'</small>'+quote+'</p>':'')+
   '</div></div>';
  return true;
 }
 if(kind==='skill'){
  const slot=Number(item.dataset.slot);
  if(!Number.isInteger(slot)||slot<0||slot>2)return false;
  const lv=P.heroBudget.level(member.skills[slot]??0);
  const slotName=L.trackName(slot,P.tracks[slot]);
  const title=h.moves[slot][0];
  const nextUp=P.heroBudget.nextUpgrade(id,slot,lv);
  const nextLines=nextUp&&typeof PaperSkillCopy!=='undefined'?PaperSkillCopy.changes(P.heroBudget,id,slot,nextUp,st):[];
  const mods=typeof PaperSkillCopy==='undefined'?[]:PaperSkillCopy.modifierTags(st,L.isEn());
  buildPopoverEl.dataset.mode='skill';
  buildPopoverEl.innerHTML='<div class="build-pop-head">'+
   '<span class="build-pop-badge"><img alt="" draggable="false" src="'+buildSkillIconUrl(id,slot)+'"></span>'+
   '<div class="build-pop-title">'+
    '<div class="build-pop-kicker"><span>'+escapeSkillText(h.title)+' · '+escapeSkillText(slotName)+'</span>'+(inBattle?'<span class="build-pop-pill is-live">'+L.t('buildLiveCombatTag')+'</span>':'')+'</div>'+
    '<h4>'+escapeSkillText(title)+'</h4>'+
    '<div class="build-pop-rank-row"><span>Lv.'+lv+' / '+HERO_SKILL_CAP+'</span>'+rankPipsMarkup(lv)+'</div>'+
   '</div></div>'+
   '<p class="build-pop-body">'+skillUi(id,slot,lv,st)+'</p>'+
   (mods.length?'<div class="hero-mod-tags" style="margin-top:8px"><small>'+L.t('infoActiveMods')+(L.isEn()?': ':'：')+'</small>'+mods.map(m=>'<span>'+escapeSkillText(m)+'</span>').join('')+'</div>':'')+
   (lv>=HERO_SKILL_CAP
    ?'<div class="build-pop-cap-pill">✦ '+L.t('buildMaxRank')+'</div>'
    :(nextLines.length?'<div class="build-pop-next"><small>'+L.t('buildNextRank',{next:nextUp.to})+'</small><ul>'+nextLines.map(line=>'<li>'+escapeSkillText(line)+'</li>').join('')+'</ul></div>':''));
  return true;
 }
 return false;
}
function showBuildPopover(item,pinned=false){
 ensureBuildHudNodes();
 if(!buildHudVisible()||!item)return;
 if(activeBuildTarget&&activeBuildTarget!==item){activeBuildTarget.classList.remove('is-hovered');delete buildPopoverEl.dataset.resourceSubKind;delete buildPopoverEl.dataset.resourceSubId;}
 activeBuildTarget=item;
 activeBuildTarget.classList.add('is-hovered');
 buildPopoverPinned=pinned;
 buildPopoverEl.classList.toggle('is-pinned',pinned);
 if(!renderBuildPopoverContent(item)){hideBuildPopover();return;}
 buildPopoverEl.hidden=false;
 positionBuildPopover(item);
 lastBuildPopoverTick=performance.now();
}
function syncBuildHudVitals(){
 if(!buildHudEl||buildHudEl.hidden||!r)return;
 const inBattle=Boolean(b&&A.querySelector('.battle'));
 for(const card of buildHudEl.querySelectorAll('.build-hero-card')){
  const id=card.dataset.hero;
  const member=r.party.find(p=>p.id===id);
  if(!member)continue;
  const unit=inBattle?b.units.find(q=>q.ally&&!q.summon&&q.id===id):null;
  const vis=unit?shown[unit.key]:null;
  const maxHp=unit?unit.max:P.maxHP(r,member);
  const curHp=vis?vis.hp:member.hp;
  const pct=100*Math.max(0,Math.min(1,curHp/Math.max(1,maxHp)));
  const fill=card.querySelector('.build-avatar-hp i');
  if(fill)fill.style.width=pct.toFixed(1)+'%';
  card.classList.toggle('is-down',curHp<=.001);
 }
 if(inBattle&&activeBuildTarget&&activeBuildTarget.isConnected&&buildPopoverEl&&!buildPopoverEl.hidden){
  const now=performance.now();
  if(now-lastBuildPopoverTick>=250){
   lastBuildPopoverTick=now;
   renderBuildPopoverContent(activeBuildTarget);
   positionBuildPopover(activeBuildTarget);
  }
 }
 syncEnemyHudVitals();
}
function showResourcePopover(item,pinned){
 if(buildPopoverPinned&&!pinned)return;
 if(pinned&&buildPopoverPinned&&activeBuildTarget===item){hideBuildPopover();return;}
 showBuildPopover(item,pinned);
}
function hideResourcePopover(){if(!buildPopoverPinned)hideBuildPopover();}
function syncBuildHud(){
 ensureBuildHudNodes();
 if(!buildHudVisible()){
  buildHudEl.hidden=true;
  buildHudSig='';
  if(enemyHudEl){enemyHudEl.hidden=true;enemyHudSig='';}
  PaperEventUI.syncHud(r,false,buildHudEl,showResourcePopover,hideResourcePopover);
  hideBuildPopover();
  return;
 }
 buildHudEl.hidden=false;
 PaperEventUI.syncHud(r,true,buildHudEl,showResourcePopover,hideResourcePopover);
 buildHudEl.setAttribute('aria-label',L.t('buildHudAria'));
 const roles=new Set(r.party.map(p=>H[p.id]?.reach<2?'melee':'ranged'));
 const blessingList=P.blessings.map((bl,i)=>({bl,i,val:P.boostValue(r,i)})).filter(({bl,val})=>!bl.role||roles.has(bl.role)||val>0);
 const sig=L.lang()+'|'+r.lead+'|'+blessingList.map(x=>x.i+':'+x.val).join(',')+'|'+r.party.map(p=>p.id+':'+p.skills.join(',')).join(';');
 if(sig!==buildHudSig){
  buildHudSig=sig;
  hideBuildPopover();
  const blessingsHtml=blessingList.map(({bl,i,val})=>{
   const loc=L.blessing(i,bl),active=val>0;
   const rolePip=bl.role?'<i class="build-role-pip is-'+bl.role+'" aria-hidden="true">'+L.t(bl.role==='melee'?'buildRoleMelee':'buildRoleRanged')+'</i>':'';
   const pct=active?'+'+blessingPercent(val):'+0%';
   return '<button type="button" class="build-blessing" data-build-kind="blessing" data-blessing-index="'+i+'" data-active="'+active+'" aria-label="'+escapeSkillText(loc.name+' '+loc.label+' '+pct)+'">'+
    '<span class="build-blessing-icon"><img alt="" draggable="false" src="assets/'+bl.icon+'.webp">'+rolePip+'</span>'+
    '<span class="build-blessing-meta"><small>'+escapeSkillText(L.t('buildBlessingShort'+i))+'</small><b>'+pct+'</b></span></button>';
  }).join('');
  const heroesHtml=r.party.map(p=>{
   const id=p.id,isLead=r.lead===id,title=heroName(id);
   const avatarCell='<button type="button" class="build-cell build-avatar" data-build-kind="hero" data-hero="'+id+'" aria-label="'+escapeSkillText(L.t('buildHeroAria',{hero:title}))+'">'+
    '<span class="build-avatar-frame">'+PaperPortrait.miniature(id,'avatar')+(isLead?'<i class="build-lead-crown" aria-hidden="true">♛</i>':'')+'</span>'+
    '<span class="build-avatar-hp" aria-hidden="true"><i style="width:100%"></i></span></button>';
   const skillCells=[0,1,2].map(slot=>{
    const lv=P.heroBudget.level(p.skills[slot]??0);
    const slotName=L.trackName(slot,P.tracks[slot]);
    return '<button type="button" class="build-cell build-skill" data-build-kind="skill" data-hero="'+id+'" data-slot="'+slot+'" data-lv="'+lv+'" aria-label="'+escapeSkillText(L.t('buildRankAria',{hero:title,slot:slotName,lv,cap:HERO_SKILL_CAP}))+'">'+
     '<span class="build-skill-ring"><img alt="" draggable="false" src="'+buildSkillIconUrl(id,slot)+'"><i class="build-slot-tag" aria-hidden="true">'+escapeSkillText(L.t('buildSlotShort'+slot))+'</i></span>'+
     rankPipsMarkup(lv)+'</button>';
   }).join('');
   return '<div class="build-hero-card'+(isLead?' is-lead':'')+'" data-hero="'+id+'">'+avatarCell+skillCells+'</div>';
  }).join('');
  buildHudEl.innerHTML='<div class="build-section-head"><span>'+L.t('buildHudBlessings')+'</span></div>'+
   '<div class="build-blessings">'+blessingsHtml+'</div>'+
   '<div class="build-divider" aria-hidden="true"></div>'+
   '<div class="build-section-head"><span>'+L.t('buildHudSquad')+'</span></div>'+
   '<div class="build-heroes">'+heroesHtml+'</div>';
 }
 syncBuildHudVitals();
 syncEnemyHud();
}
window.addEventListener('resize',()=>{if(buildHudVisible())PaperEventUI.layoutResource(r,buildHudEl);if(enemyHudVisible())syncEnemyHud();if(activeBuildTarget&&buildPopoverEl&&!buildPopoverEl.hidden)positionBuildPopover(activeBuildTarget);},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&buildPopoverEl&&!buildPopoverEl.hidden)hideBuildPopover();});
function render(opts){
 cancelAnimationFrame(tick);stageCancel();b=null;paused=false;if(r)P.chapterBoss(r);save();
 if(!r){if(bookStage==='tavern')book(opts);else if(bookStage==='prologue')prologue(opts);else cover()}else if(r.phase==='deploy')showStage();
 else if(r.phase==='end'){Stage?.setScene('finale');Sound?.enter('finale');Stage?.releaseUnused();A.innerHTML='<section class="cards finale"><small>'+L.t('finaleKicker',{total:P.stages.length})+'</small><h1>'+L.t('finaleTitle')+'</h1><p>'+L.t('finaleBody')+'</p><nav class="roster">'+r.party.map(p=>'<span class="bookmark" data-hero="'+p.id+'" aria-label="'+heroName(p.id)+'">'+paperCard(p.id,false)+'</span>').join('')+'</nav>'+reportStrip()+btn('reset',L.t('finaleRestart'),'gold')+'</section>';}
 else cards();
 syncBuildHud();
}
const bookDivider='<div class="book-dialog-rule" aria-hidden="true"><i></i><b>☽</b><i></i></div>';
function bookDialogButton(cmd,label,tone='gold'){
 return '<button type="button" class="book-dialog-btn is-'+tone+'" data-cmd="'+cmd+'">'+label+'</button>';
}
function bookDialogFrame(contents){
 return '<section class="book-dialog-frame"><span class="book-dialog-wax" aria-hidden="true"></span>'+contents+'</section>';
}
function bookDialogActions(...buttons){return '<div class="book-dialog-actions">'+buttons.join('')+'</div>'}
function popup(markup, closeMarkup=bookDialogButton('close',L.t('dialogReturn')), variant='reading'){
 hideBuildPopover();
 const alreadyOpen=D.open;
 if(!alreadyOpen){visited=paused;paused=true;Stage?.pause();cancelAnimationFrame(tick);cancelAnimationFrame(loadingRaf);A.querySelector('.battle')?.classList.add('is-paused')}
 D.dataset.bookDialog=variant;
 D.innerHTML=bookDialogFrame('<div class="book-dialog-copy">'+markup+'</div>'+(closeMarkup?bookDialogActions(closeMarkup):''));
 const heading=D.querySelector('h1,h2,h3');
 if(heading){heading.id||='book-dialog-heading';heading.tabIndex=-1;D.setAttribute('aria-labelledby',heading.id)}
 else {D.removeAttribute('aria-labelledby');}
 const safe=D.querySelector(variant==='confirm'?'[data-cmd=close]':'[autofocus]');
 if(!alreadyOpen)D.showModal();
 (safe||heading)?.focus({preventScroll:true});
 if(alreadyOpen)D.scrollTop=0;
}
function confirmDialog(title,message,cmd,label){
 popup('<h2>'+title+'</h2>'+bookDivider+'<p>'+message+'</p>'+bookDialogActions(bookDialogButton(cmd,label,'red'),bookDialogButton('close',L.t('dialogReturn'))),'','confirm');
}
function noticeDialog(title,message){
 popup('<h2>'+title+'</h2>'+bookDivider+'<p>'+message+'</p>',bookDialogButton('close',L.t('dialogReturn')),'notice');
}
function resumeClock(){
 if(paused||document.hidden||D.open)return;
 last=performance.now();
 Stage?.resume();
 if(loadingStep){cancelAnimationFrame(loadingRaf);loadingRaf=requestAnimationFrame(loadingStep)}
 const battle=A.querySelector('.battle');
 battle?.classList.remove('is-paused');
 if(b&&battle&&!A.querySelector('.loss')){
  cancelAnimationFrame(tick);
  tick=requestAnimationFrame(loop);
 }
}
D.onclose=()=>{paused=visited&&!!A.querySelector('.battle');resumeClock()};
window.addEventListener('storage',e=>{
 if(e.key!==null&&e.key!==(balanceNamespace+key))return;
 const button=A.querySelector('.desk-prop-continue');
 if(r||bookStage!=='cover'||!button)return;
 button.disabled=!unfinishedCampaign();
 if(button.disabled)button.title=L.t('coverContinueDisabled');
 else button.removeAttribute('title');
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelAnimationFrame(tick);cancelAnimationFrame(loadingRaf)}
 else resumeClock();
});
function reports(){return Array.isArray(r?.reports)?r.reports:[]}
const stat=n=>L.formatNumber(n);
function reportStrip(showButton=true){
 const z=reports().at(-1);if(!z)return '';
 const rows=z.rows.filter(u=>u.ally), sum=key=>rows.reduce((a,u)=>a+(Number(u[key])||0),0);
 return '<div class="report-strip"><span>'+L.t('reportStripDamage')+'<b>'+stat(sum('damage'))+'</b></span><span>'+L.t('reportStripHeal')+'<b>'+stat(sum('healing'))+'</b></span><span>'+L.t('reportStripTaken')+'<b>'+stat(sum('hpLost')+sum('shieldLost'))+'</b></span>'+(showButton?btn('report',L.t('reportStripBtn'),'plain'):'')+'</div>';
}
function reportView(index=reports().length-1){
 const list=reports(),z=list[index],stage=z&&P.stages[z.stage];if(!stage)return;
 const stageName=st=>L.reportStageName(st);
 const choices=list.map((q,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+'>'+L.t('reportBattleOption',{i:i+1,stage:stageName(P.stages[q.stage]||stage),result:q.result==='win'?L.t('reportWinShort'):L.t('reportLossShort')})+'</option>').reverse().join('');
 const columns=[
  ['damage',L.t('reportColDamage'),u=>u.damage],['heal',L.t('reportColHeal'),u=>u.healing],
  ['taken',L.t('reportColTaken'),u=>(+u.hpLost||0)+(+u.shieldLost||0)]
 ];
 const clean=n=>Math.max(0,Number.isFinite(+n)?+n:0);
 const value=n=>L.formatNumber(clean(n));
 // A common scale for both sides makes the same amount the same length.
 const maxima=columns.map(([,_,measure])=>z.rows.reduce((m,u)=>Math.max(m,clean(measure(u))),0));
 const metric=(u,[type,_,measure],i)=>{
  const n=clean(measure(u)),share=maxima[i]?100*n/maxima[i]:0;
  const hpShield=L.t('reportHpShield',{hp:value(u.hpLost),shield:value(u.shieldLost)});
  const detail=i===2?'<small>'+hpShield+'</small>':'';
  return '<td'+(i===2?' title="'+hpShield+'"':'')+'><div class="report-metric report-metric-'+type+'"><span class="report-track" aria-hidden="true"><i style="--report-fill:'+share.toFixed(2)+'%"></i></span><b>'+value(n)+'</b></div>'+detail+'</td>';
 };
 const rows=ally=>z.rows.filter(u=>u.ally===ally).map(u=>{
  const foe=ally?null:P.enemies.cards[u.id],name=(ally?heroName(u.id):foe?enemyTitle(u.id):'')||L.t('reportUnknown');
  const portrait=ally&&H[u.id]?PaperPortrait.miniature(u.id,'avatar'):foe?PaperEnemyPortrait.miniature(foe,P.enemies.sprite):'';
  const captain=ally&&u.id===(z.lead??r.lead);
  return '<tr><th scope="row"><span class="report-unit"><span class="report-avatar">'+portrait+
   (captain?'<span class="report-captain" aria-label="'+L.t('reportLeader')+'" title="'+L.t('reportLeader')+'">♛</span>':'')+'</span><span>'+name+
   (foe?.tier==='boss'?'<small>'+L.t('reportBoss')+'</small>':'')+(u.alive?'':'<small>'+L.t('reportFallen')+'</small>')+
   '</span></span></th>'+columns.map((column,i)=>metric(u,column,i)).join('')+'</tr>';
 }).join('');
 const table=(ally)=>'<section class="report-side '+(ally?'is-ally':'is-foe')+'"><h3><span>'+L.t(ally?'reportSideAlly':'reportSideFoe')+'</span></h3>'+
  '<div class="report-scroll"><table class="report-table" aria-label="'+L.t(ally?'reportTableAllyAria':'reportTableFoeAria')+'"><colgroup><col class="report-unit-col"><col span="3"></colgroup>'+
  '<thead><tr><th scope="col">'+L.t(ally?'reportUnitHero':'reportUnitEnemy')+'</th>'+columns.map(([,label])=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+rows(ally)+'</tbody></table></div></section>';
 const win=z.result==='win';
 const result=EN?'<span class="report-result english-report-result">'+(win?'Victory':'Defeat')+'</span>':win?'<img src="assets/report/victory.webp" alt="'+L.t('reportWinAlt')+'" class="report-result">':'<span class="report-result report-defeat" aria-label="'+L.t('reportLossAria')+'">'+L.t('reportLossStamp')+'</span>';
 const close='<button type="button" class="report-close" data-cmd="close">'+L.t('reportClose')+'</button>';
 const markup='<section class="report" aria-labelledby="report-heading"><header class="report-head"><div class="report-title">'+
  '<div><h2 id="report-heading" tabindex="-1">'+L.t('reportHeading')+'</h2><p>'+stageName(stage)+' · '+L.t('reportDuration',{time:value(z.time)})+'</p></div>'+result+'</div>'+
  '<label class="report-history"><span class="report-visually-hidden">'+L.t('reportSelectLabel')+'</span><select id="report-index">'+choices+'</select></label></header>'+
  '<div class="report-paper">'+table(true)+table(false)+'</div>'+
  '<footer class="report-foot"><p class="report-note">'+L.t('reportNote')+'</p>'+close+'</footer></section>';
 popup(markup,'','report');
}
const settingsIcon=(path)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const settingsIcons={
 restart:settingsIcon('<path d="M4 13a8 8 0 1 1 2.3 5.7M4 7v6h6"/>'),
 home:settingsIcon('<path d="M3 10l9-7 9 7M5 9v11h14V9M10 20v-6h4v6"/>'),
 book:settingsIcon('<path d="M5 4h12a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2m-2 13c0-1 1-2 2-2h13M8 8h7m-7 3h5"/>'),
 report:settingsIcon('<path d="M4 4v16h16M8 15l4-6 4 3 3-6"/>')
};
function canRestartStage(){return !skillPreview&&r?.phase==='deploy'&&!!A.querySelector('.scene')}
function openSettings(){
 const st=r&&P.stages[r.stage]?P.stages[r.stage]:null;
 const sub=L.settingsRibbon(st,st?P.stages.filter(x=>x.ch===st.ch).length:0);
 const langSegment=!EN?'<div class="settings-lang"><span id="settings-lang-label">'+L.t('settingsLangLabel')+'</span><div class="settings-segments" role="group" aria-labelledby="settings-lang-label">'+
  ['zh','en'].map(code=>'<button type="button" data-cmd="set-lang:'+code+'" aria-pressed="'+(L.lang()===code)+'">'+L.t(code==='zh'?'settingsLangZh':'settingsLangEn')+'</button>').join('')+'</div></div>':'';
 const ultGlassSegment='<div class="settings-ult-glass" title="'+L.t('settingsUltGlassHint')+'"><span id="settings-ult-glass-label">'+L.t('settingsUltGlassLabel')+'</span><div class="settings-segments" role="group" aria-labelledby="settings-ult-glass-label">'+
  [['on',true,'settingsUltGlassOn'],['off',false,'settingsUltGlassOff']].map(([code,val,k])=>'<button type="button" data-cmd="ult-glass:'+code+'" aria-pressed="'+(ultStageGlass===val)+'">'+L.t(k)+'</button>').join('')+'</div></div>';
 const segment=Stage?'<div class="settings-quality"><span id="settings-quality-label">'+L.t('settingsQualityLabel')+'</span><div class="settings-segments" role="group" aria-labelledby="settings-quality-label">'+
  ['high','low'].map((q,i)=>'<button type="button" data-cmd="stage-quality:'+q+'" aria-pressed="'+(Stage.quality===q)+'">'+L.t(i===0?'settingsQualityHigh':'settingsQualityLow')+'</button>').join('')+'</div></div>':'';
 const restartable=canRestartStage();
 const actions=r?'<div class="settings-actions'+(restartable?'':' settings-single')+'">'+
  (restartable?'<button type="button" class="settings-action settings-reset" data-cmd="restart-stage">'+settingsIcons.restart+L.t('settingsRestartStage')+'</button>':'')+
  '<button type="button" class="settings-action settings-home" data-cmd="exit-cover">'+settingsIcons.home+L.t('settingsHome')+'</button></div>'
  :'<div class="settings-actions settings-single"><button type="button" class="settings-action settings-reset" data-cmd="reroll-cover">'+settingsIcons.restart+L.t('settingsRerollCover')+'</button></div>';
 const links=!guest&&!r&&!EN?'<nav class="settings-resources" aria-label="'+L.t('settingsDevAria')+'"><a href="workbench.html#enemies" target="_blank" rel="noopener">'+L.t('settingsLinkEnemy')+'</a><a href="workbench.html#art" target="_blank" rel="noopener">'+L.t('settingsLinkArt')+'</a><a href="workbench.html#balance" target="_blank" rel="noopener">'+L.t('settingsLinkBalance')+'</a></nav>':'';
 const shortcut=(cmd,copy,icon)=>'<button type="button" class="settings-shortcut" data-cmd="'+cmd+'">'+icon+copy+'<span aria-hidden="true">›</span></button>';
 popup('<section class="settings-modal" aria-labelledby="settings-heading">'+
  '<h2 id="settings-heading" tabindex="-1">'+L.t('settingsHeading')+'</h2><div class="settings-ribbon"><span>'+sub+'</span></div>'+
  '<div class="settings-inset"><h3>'+L.t('settingsSection')+'</h3>'+segment+ultGlassSegment+langSegment+(Sound?.settings(L.isEn())??'')+
  (guest?guest.settingsMarkup():'')+shortcut('guide',L.t('settingsGuideShortcut'),settingsIcons.book)+
  (reports().length?shortcut('report',L.t('settingsReportShortcut'),settingsIcons.report):'')+'</div>'+
  '<div class="settings-divider" aria-hidden="true"><span>☽</span><i></i><span>☾</span></div>'+
  actions+links+'<button type="button" class="settings-action settings-back" data-cmd="close">'+L.t('settingsBack')+'</button></section>','','settings');
 D.querySelector('#settings-heading')?.focus({preventScroll:true});
}
function guide(){
 let intro=L.guideIntro({naturalRage:P.rageBudget.natural,autoBalance,manualBalance,saveNote:guest?.saveNote()||window.travelerSaveNote});
 if(guest){const template=document.createElement('template');template.innerHTML=intro;template.content.querySelectorAll('a[href^="workbench.html"]').forEach(a=>a.remove());intro=template.innerHTML.replace(/ · (?=<\/p>)/g,'');}
 popup(intro+(r?'<h3>'+L.t('guidePartyBonuses')+'</h3><p>'+P.blessings.map((b,i)=>L.blessing(i,b).label+' +'+blessingPercent(P.boostValue(r,i))).join(L.isEn()?' · ':'　')+'</p>'+r.party.map(p=>'<details><summary>'+heroName(p.id)+(p.id===r.lead?L.t('guideLeaderTag'):'')+'</summary>'+info(p.id,p.skills,{run:r})+'</details>').join(''):''));
}
// The basic strike uses its authored launcher. For skills only time clearly
// authored flying attacks; freezes, sigils, floor eruptions and ambiguous VFX
// retain the old timing and rendering.
const missileSkills=Object.freeze({hunter:['skill','ult'],gunslinger:['skill','ult'],alchemist:['skill']});
function skillProjectile(a,action,source){
 if(!source||!['skill','ult'].includes(action))return false;
 if(a.ally)return missileSkills[a.id]?.includes(action)??false;
 const card=P.enemies.cards[a.id];
 return card?.art==='archer'&&['hit','weak','mark'].includes(card[action]?.kind)&&PaperProjectileSpeed.category(source.weapon)==='arrow';
}
// Authored layers follow simulation time, not an independent CSS clock.
const skillPaint=Object.freeze({bulwark:'bulwark',quake:'lantern-quake',vines:'thorn-vines',sleep:'sleep-mist',healing:'holy-heal'});
const visualInk=id=>'url("assets/skill-production/'+id+'.webp?v=frames1")';
function skillLayer(board,type,p,at,{dst=null,seconds=.55,strip=null,drop=null,track=null,image=null,arc=0}={}){
 const n=document.createElement('span');
 n.className='live-skill-art live-skill-'+type;n.dataset.skillFx=type;n.setAttribute('aria-hidden','true');
 n.style.left=p[0]+'%';n.style.top=p[1]+'%';
 n.style.setProperty('--live-skill-image',image?'url('+image+')':visualInk(strip?.[0]||skillPaint[type]||type));
 board.append(n);
 const still=lessMotion.matches;
 const frames=dst?[
  {left:p[0]+'%',top:p[1]+'%',opacity:.96,offset:0},
  {left:(p[0]+dst[0])/2+'%',top:((p[1]+dst[1])/2-arc)+'%',opacity:1,offset:.5},
  {left:dst[0]+'%',top:dst[1]+'%',opacity:.45,offset:1}
 ]:strip?[
  {opacity:1},{opacity:1,offset:.84},{opacity:.55}
 ]:still?[{opacity:1},{opacity:.94},{opacity:.56}]:[
  {opacity:.38,scale:'.78'},{opacity:1,scale:'1.02',offset:1/3},{opacity:.38,scale:'1.06'}
 ];
 const a=n.animate(frames,{duration:seconds*1000,fill:'both',easing:dst?'linear':'steps(1,end)'});
 a.pause();a.currentTime=0;
 let last=-1;
 const follow=()=>{
  const phase=still&&drop?2:Math.min(2,Math.floor((a.currentTime||0)/(seconds*1000)*3));
  if(phase!==last){n.dataset.fxFrame=String(phase+1);if(strip)n.style.setProperty('--live-skill-image',visualInk(strip[phase]));last=phase;}
  if(track||drop){const at=track?.()||p;n.style.left=at[0]+'%';const y=at[1]+(drop?.[phase]||0);n.style.top=(drop&&phase<2?Math.max(20,y):y)+'%';}
 };
 follow();
 return {node:n,a,t:at,end:at+seconds,follow};
}

// Measure the same optical height used by the actual standee, not a separate
// viewport clamp. The idle atlas is 242 visible pixels in a 320px cell.
function unitOpticalHeight(el){
 const actor=el?.querySelector('.actor'),atlas=actor?.querySelector('.motion-frame');
 if(atlas){const h=parseFloat(getComputedStyle(atlas).height);
  if(h>0)return h*(el.dataset.hero==='swordsman'?242/320:1/PaperGrid.factor);}
 const img=actor?.querySelector('img'),h=img?.getBoundingClientRect().height;
 return h>0?h*(el?.dataset.hero==='swordsman'?634/640:1):0;
}
function swordOpticalHeight(board){return unitOpticalHeight(board.querySelector('[data-hero=swordsman].unit'));}
window.PaperFootAnchor=Object.freeze({
 // ROOT = projected logical foot, H = the actual optical standee height.
 root:xy, height:unitOpticalHeight,
 offset(root,H,lateral,up,facing=1){return [root[0]+lateral*H*facing,root[1]-up*H];},
});
// A detached paper impression reuses the hero's authored strike frame; it never changes unit placement or cadence.
function swordReflection(board,point,dir,t,beat,counter=false,variant=0){
 const node=document.createElement('span'),seconds=counter?.27:.19,frame=PaperDuo.frame('swordsman','basic',.327);
 node.className='sword-reflection'+(counter?' counter':'');node.dataset.swordGhost=counter?'counter':'flash';node.dataset.beat=String(beat??0);
 node.setAttribute('aria-hidden','true');node.style.left=point[0]+'%';node.style.top=point[1]+'%';node.style.setProperty('--ghost-facing',dir);
 const ghostSrc=swordGhostArt[variant],optical=swordOpticalHeight(board);
 let bounds={height:242/320,foot:300/320},ghostRig=null,flashRig=null;
 if(!counter&&motionIsReady(motionImages.get(ghostSrc)||motionSheet(ghostSrc))){
  node.style.backgroundImage='url("'+ghostSrc+'")';
  node.style.backgroundSize='100% 100%';node.style.backgroundPosition='center bottom';
  node.style.setProperty('--ghost-ratio','640 / 460');node.dataset.swordArt='strike-'+(variant+1);node.dataset.swordPose=String(variant+1);flashRig=PaperMotionRig.swordFlash[variant];
 }else if(frame&&motionIsReady(motionImages.get(frame.src)||motionSheet(frame.src))){
  node.style.backgroundImage='url("'+frame.src+'")';
  node.style.backgroundSize=(100*frame.cols)+'% '+(100*frame.rows)+'%';
  node.style.backgroundPosition=(frame.cell%frame.cols)*100/Math.max(1,frame.cols-1)+'% '+(frame.rows===1?0:Math.floor(frame.cell/frame.cols)*100/(frame.rows-1))+'%';
  node.style.setProperty('--ghost-ratio',PaperGrid.aspect);node.dataset.swordArt='strike-frame';ghostRig=PaperMotionRig.registration(frame.src,frame.cell);
 }else{
  node.style.backgroundImage='url("'+art('swordsman')+'")';
  node.style.backgroundSize='contain';node.style.backgroundPosition='center bottom';node.dataset.swordArt='paper-fallback';bounds={height:634/640,foot:637/640};
 }
 if(optical>0){
  const unit=optical/242; // CSS pixels for one pixel of the idle 512×320 frame.
  let h=optical/bounds.height,foot=bounds.foot,dx=0,dy=0;
  if(flashRig){
   h=flashRig.height*flashRig.scale*unit;foot=flashRig.footY/flashRig.height;
   dx=(PaperMotionRig.swordIdle.pelvisX-256)-(flashRig.pelvisX-flashRig.width/2)*flashRig.scale;
  }else if(ghostRig){h*=ghostRig[0];dx=ghostRig[1];dy=ghostRig[2];}
  node.style.height=h+'px';node.style.setProperty('--ghost-foot',(100*foot)+'%');
  node.style.left='calc('+point[0]+'% + '+(dx*unit*dir)+'px)';node.style.top='calc('+point[1]+'% + '+(dy*unit)+'px)';
  node.dataset.visibleHeight=String(optical);node.dataset.bodyRig=flashRig?'anatomical-flash':(ghostRig?.join(',')||'static');
 }
 board.appendChild(node);
 const still=lessMotion.matches,max=counter?.79:.87;
 const a=node.animate(still?[{opacity:max*.64},{opacity:max*.69,offset:.48},{opacity:0}]:[
  {opacity:max*.82},{opacity:max,offset:.10},{opacity:max*.65,offset:.55},{opacity:0}
 ],{duration:seconds*1000,fill:'both',easing:'ease-out'});
 a.pause();a.currentTime=0;
 return {node,a,t,end:t+seconds};
}
// An actual dodge snapshots the defender's own paper silhouette, clipped to a
// translucent upper-body echo. It is presentation-only, never a second unit.
function dodgeReflection(board,u,p,dir,t){
 const node=document.createElement('span'),pic=document.createElement('img'),seconds=.48;
 node.className='dodge-impression';node.dataset.dodgeGhost=u.id;node.setAttribute('aria-hidden','true');
 node.style.left=p[0]+'%';node.style.top=p[1]+'%';node.style.setProperty('--echo-dir',String(dir));
 node.style.setProperty('--echo-facing',String(-Math.sign(u.facingY)||1));node.style.setProperty('--echo-size',String((bodySize[u.id]||1)*1.18));
 const optical=unitOpticalHeight(board.querySelector('#u'+u.key));if(optical>0)node.style.height=(optical*1.18)+'px';
 pic.src=art(u.id);pic.alt='';pic.draggable=false;node.append(pic);board.appendChild(node);
 const still=lessMotion.matches;
 const anim=node.animate(still?[{opacity:.75},{opacity:.85,offset:.28},{opacity:0}]:[
  {opacity:.78,translate:(dir*12)+'px -1px'},{opacity:.95,translate:(dir*20)+'px -3px',offset:.16},
  {opacity:.72,translate:(dir*28)+'px -5px',offset:.48},{opacity:0,translate:(dir*42)+'px -8px'}
 ],{duration:seconds*1000,fill:'both',easing:'ease-out'});
 anim.pause();anim.currentTime=0;
 return {node,a:anim,t,end:t+seconds};
}
const liveStatusSpec=[
 ['silenced','沉默','silence'],
 ['polymorph','变形','polymorph.svg'],['witchVenom','中毒：剧毒之触','poison'],['witchPotion','魔药 · 持续治疗','steady-heal.svg'],['witchPotionAttack','魔药 · 攻击提高','attack-up.svg'],
 ['frozen','冻结','freeze'],['chillUntil','寒意','chill.svg'],['iceCooling','极速冷却','ice-cooling.svg'],['stun','眩晕','stun'],['sleep','沉睡','sleep'],['taunt','嘲讽','taunt'],['root','缠绕','root'],
 ['overheat','过热','overheat.svg'],['wounded','重伤','wounded.svg'],['marked','易伤','vulnerable'],['weakness','虚弱','weakness'],['burn','灼烧','burn'],
 ['swordGuardUntil','反击架势','sword-guard.svg'],['haste','急速','haste'],['bardAttack','攻击提高','attack-up.svg'],['moveSlow','移动减速','slow'],['attackSlow','攻击速度降低','attack-slow.svg'],['rageSuppressed','自然回怒每秒 −3','rage-suppressed.svg'],['stealthUntil','潜行','stealth'],['immune','无敌','invulnerable.svg'],['brace','减伤','damage-reduction.svg'],['anthem','鼓舞','damage-up.svg'],['thorns','荆棘庇护','thorn-ward.svg'],['regen','持续治疗','steady-heal.svg']
];
const alchemyPotionSpec=Object.freeze({
 corrosive:{name:P.heroBudget.alchemy.names.corrosive,art:'shield-erosion.svg',tip:n=>'获得护盾量 −'+Math.round(n*100)+'%'},
 toxin:{name:P.heroBudget.alchemy.names.toxin,art:'poison',tip:n=>'每秒造成 '+Number(n.toFixed(1))+' 点毒伤'},
 adhesive:{name:P.heroBudget.alchemy.names.adhesive,art:'slow',tip:n=>'移动和攻击速度 −'+Math.round(n*100)+'%'},
 frailty:{name:P.heroBudget.alchemy.names.frailty,art:'weakness',tip:n=>'普攻伤害 −'+Math.round(n*100)+'%（不影响技能）'},
 coolant:{name:P.heroBudget.alchemy.names.coolant,art:'rage-drain.svg',tip:n=>'每秒失去 '+n+' 点怒气'}
});
// Counters stay at the leading edge; the other statuses keep their existing priority.
const STATUS_COUNTER_ORDER=new Map(['demonStacks','bishopCorrosionStacks','overheat','heat','chillUntil','rum','poison','burn','stealthUntil'].map((key,i)=>[key,i]));
// Keep the eight-slot header compact, but never silently discard live effects.
function closeStatusInspector(restore=true){
 const panel=A.querySelector('#status-inspector');if(!panel)return;
 const row=panel.statusRow,trigger=row?.querySelector('.status-more');
 trigger?.setAttribute('aria-expanded','false');
 panel.remove();
 if(restore){if(trigger?.isConnected)trigger.focus({preventScroll:true});else if(row?.isConnected){row.tabIndex=-1;row.focus({preventScroll:true});}}
}
function refreshStatusInspector(panel,row,u,active){
 const en=L.isEn(),name=u.ally?heroName(u.id):enemyTitle(u.id);
 panel.querySelector('h3').textContent=name+' · '+(en?'Active effects':'当前状态')+' ('+active.length+')';
 const list=panel.querySelector('.status-inspector-list'),top=list.scrollTop;
 list.replaceChildren(...active.map(s=>{
  const item=document.createElement('li'),pic=document.createElement('img'),description=document.createElement('span');
  item.dataset.status=s.k;if(s.id)item.dataset.skillIcon=s.id+':'+s.slot;
  pic.src=s.src;pic.alt='';description.textContent=s.name;
  const text=document.createElement('div');text.append(description);
  if(s.id&&s.slot){
   const slot=s.slot==='basic'?'main':s.slot,card=P.enemies.cards[s.id];
   const skill=P.heroes[s.id]&&Object.hasOwn(previewSlotKeys,slot)?previewSkillName(s.id,slot):card?(slot==='main'?L.t('previewSlotMain'):L.enemyMoveTitle(s.id,slot,card[slot]?.title||'')):'';
   if(skill){const source=document.createElement('small');source.textContent=(en?'Source skill: ':'来源技能：')+skill;text.append(source);}
  }
  item.append(pic,text);return item;
 }));
 if(!active.length){const item=document.createElement('li');item.textContent=en?'No active effects':'无生效状态';list.append(item);}
 list.scrollTop=top;
}
function openStatusInspector(row,u){
 closeStatusInspector(false);
 const panel=document.createElement('section'),head=document.createElement('header'),h=document.createElement('h3'),close=document.createElement('button'),list=document.createElement('ul');
 panel.id='status-inspector';panel.className='status-inspector';panel.statusRow=row;
 panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','status-inspector-title');panel.setAttribute('aria-modal','false');
 h.id='status-inspector-title';close.type='button';close.className='status-inspector-close';close.textContent='×';close.setAttribute('aria-label',L.isEn()?'Close effects':'关闭状态详情');
 close.onclick=()=>closeStatusInspector();list.className='status-inspector-list';head.append(h,close);panel.append(head,list);
 A.append(panel);row.querySelector('.status-more')?.setAttribute('aria-expanded','true');
 refreshStatusInspector(panel,row,u,row.statusActive||[]);close.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!D.open&&A.querySelector('#status-inspector')){e.preventDefault();closeStatusInspector();}});
function syncUnitStatuses(u,el,t){
 const en=L.isEn(),eps=1e-8,active=[],row=el.querySelector('.unit-statuses'),unit=k=>b?.units?.[k],
  pct=v=>Number.isFinite(v)?Number((v*100).toFixed(2))+'%':null,
  number=v=>Number.isFinite(v)?String(Number(v.toFixed(1))):null,
  label=(k,n)=>L.statusLabel(k,n),
  fixed=(id,artSlot)=>({sourceId:id,artSlot}),
  perSecond=v=>Number.isFinite(v)?number(v)+'/s':null;
 const fmtSource=(origin={})=>{
  const src=typeof origin.source==='object'?origin.source:unit(origin.source);
  return [origin.sourceId||src?.id,origin.artSlot||origin.action];
 };
 function add(k,name,asset,origin,until,value,count,sourceKey,full=false){
  if(until!=null&&!(until>t+eps))return;
  const [id,slot]=fmtSource(origin||{}),skillArt=id&&slot&&typeof PaperRoleArt!=='undefined'?PaperRoleArt.url(id,slot==='basic'?'main':slot):null,
   src=skillArt||(asset==='stealth'?'assets/duo-skill-fx/polished/stealth-icon.webp':'assets/combat-status/polished/icons/'+(asset||'overheat.svg')+(/\.(webp|svg)$/.test(asset||'overheat.svg')?'':'.webp')),
   seconds=Number.isFinite(until)?Math.max(1,Math.ceil(until-t-eps)):null;
  const sourceName=skillArt?(P.heroes[id]?heroName(id):P.enemies.cards[id]?enemyTitle(id):id):'';
  const descriptive=[name,sourceName,value, count==null?'':(en?'Stacks: ':'层数：')+count,seconds==null?'':(en?'Remaining: '+seconds+'s':'剩余 '+seconds+' 秒')].filter(Boolean).join(' · ');
  active.push({k,name:descriptive,src,id:skillArt?id:'',slot:skillArt?slot:'',seconds,value,count,sourceKey,full});
 }
 const pctStatus=new Set(['weakness','bardAttack','moveSlow','attackSlow','haste','brace','anthem','marked']);
 for(const [key,cn,asset] of liveStatusSpec){
  const until=key==='stun'?displayStunUntil(u):u[key],title=label(key,cn),timed=u.timed?.[key];
  if(Array.isArray(timed)){
   // Independent sources, but repeated rank changes of a single max-rule
   // effect should display its strongest currently applicable value only.
   const bySource=new Map();
   for(const x of timed){if(!(x.until>t+eps&&x.strength>0))continue;
    const k=x.sourceKey??[x.source??'legacy',x.artSlot??x.action??''].join(':');
    if(!bySource.has(k)||bySource.get(k).strength<x.strength)bySource.set(k,x);
   }
   for(const [keyId,x] of bySource)add(key,title,asset,x,x.until,pctStatus.has(key)?pct(x.strength):key==='rageSuppressed'?perSecond(x.strength):null,null,keyId);
   continue;
  }
  if(key==='burn'){
   const layers=u.burns?.filter(x=>x.until>t+eps)||[];
   if(layers.length||u.burnStacks>0||until>t)add(key,title,asset,layers[0]||fixed('ember','passive'),layers.length?Math.min(...layers.map(x=>x.until)):until||null,
    layers.length&&layers.every(x=>Number.isFinite(x.tickAmount))?perSecond(layers.reduce((s,x)=>s+x.tickAmount*(P.heroBudget.rules.emberBurnTicks/(x.until-x.start)),0)):null,layers.length||u.burnStacks||null);continue;
  }
  if(!(until>t+eps)||((key==='polymorph')&&!u.hp))continue;
  let o=u.statusOrigins?.[key],v=null,count=null;
  switch(key){
   case 'silenced':o={...u.silenceEffect,artSlot:'skill'};break;
   case 'polymorph':o=u.polymorphEffect;break;
   case 'witchVenom':o={...u.witchVenomEffect,artSlot:'skill'};v=perSecond(o.damage);break;
   case 'witchPotion':case 'witchPotionAttack':o={...u.witchPotionEffect,artSlot:'ult'};v=key==='witchPotion'?perSecond(o.healTick):pct(o.attack);break;
   case 'iceCooling':o={...u.iceCoolingEffect,artSlot:'skill'};if(unit(o.source))v=pct(P.heroBudget.iceTick('skill',unit(o.source).skills[1]));break;
   case 'frozen':case 'chillUntil':o=o||fixed('frostmage','passive');if(key==='chillUntil')v=number(u.chill);break;
   case 'sleep':o=u.sleepEffect;break;
   case 'root':o=u.vine;break;
   case 'taunt':o=u.taunts?.find(x=>x.source===u.forced)||o;break;
   case 'stealthUntil':v=pct(P.heroBudget.duo.stealthRate(until-t));break;
   case 'overheat':o=fixed('gunslinger','passive');break;
   case 'swordGuardUntil':o=fixed('swordsman','skill');v=pct(P.heroBudget.swordsman.counterChance[P.heroBudget.level(u.skills[1])]);break;
   case 'thorns':o={...u.thornEffect,artSlot:'skill'};v=number(o.amount);break;
   case 'regen':o=u.regenEffect;v=perSecond(o?.amount/P.heroBudget.rules.clericHealTick);break;
  }
  add(key,title,asset,o,until,v,count);
 }
 if(u.hp>0&&u.bishopTainted)add('bishopTainted',label('bishopTainted','玷污 · 受到治疗降低'),'bishop-taint.svg',fixed('boss','passive'),null,pct(P.enemies.cards.boss.passive.healingReduction));
 if(u.hp>0&&u.bishopCorrosionStacks>0){const stacks=u.bishopCorrosionStacks;add('bishopCorrosionStacks',label('bishopCorrosionStacks','腐蚀'),'bishop-corrosion.svg',fixed('boss','skill'),null,pct(Math.min(1,stacks*P.enemies.cards.boss.skill.reduction)),stacks)}
 if(u.id==='demon-assassin'&&u.hp>0&&u.demonStacks>0)add('demonStacks',label('demonStacks','击弱攻击叠层'),'demon-stacks.svg',fixed(u.id,'passive'),null,pct(P.enemies.cards[u.id].passive.stackGain*u.demonStacks),u.demonStacks);
 if(u.swordFlurry&&!(u.immune>t))add('immune',label('immune','无敌'),'invulnerable.svg',fixed(u.id,'ult'),u.swordFlurry.end);
 if(u.heat>0&&!(u.overheat>t))add('heat',L.statusDetails.heat(u.heat,P.heroBudget.gunslinger.heatCap),'overheat.svg',fixed('gunslinger','passive'),null,number(u.heat));
 const poisons=u.witchPoisons?.filter(x=>x.until>t+eps)||[];
 if(poisons.length){
  const groups=new Map();for(const x of poisons){const k=x.source.key+':'+x.artSlot;const list=groups.get(k)||[];list.push(x);groups.set(k,list)}
  for(const [key,list] of groups)add('poison',L.statusDetails.witchPoison(list.length,false),'poison',list[0],Math.min(...list.map(q=>q.until)),perSecond(list.reduce((n,q)=>n+q.amount,0)),list.length,key);
 }else if(u.witchPoisonUntil>t&&u.witchPoisonStacks>0)add('poison',L.statusDetails.witchPoison(u.witchPoisonStacks,false),'poison',fixed('witchdoctor','passive'),u.witchPoisonUntil,null,u.witchPoisonStacks);
 if(u.witchRegen?.until>t)add('witchRegen',L.statusDetails.witchRegen(),'steady-heal.svg',{...u.witchRegen,artSlot:'skill'},u.witchRegen.until,perSecond(u.witchRegen.amount));
 for(const [potion,rawSpec] of Object.entries(alchemyPotionSpec)){
  const x=u.alchemyEffects?.[potion];if(!x||!(x.until>t+eps))continue;
  const spec=L.potionSpec(potion,rawSpec);
  add('alchemy-'+potion,spec.name+(en?': ':'：')+spec.tip(x.amount),spec.art,x,x.until,potion==='toxin'||potion==='coolant'?perSecond(x.amount):pct(x.amount));
 }
 const layers=u.rum?.filter(x=>x.until>t+eps)||[],rumCount=layers.length;
 if(rumCount)add('rum',L.statusDetails.rum(rumCount,P.heroBudget.captain.rumCap),'rum.svg',u.statusOrigins?.rum||fixed('captain','passive'),layers[0].until,
   layers.every(q=>q.source&&Number.isFinite(q.rank))?perSecond(layers.reduce((a,q)=>a+q.source.power*P.heroBudget.captain.healPerSecond[q.rank],0)):null,rumCount,null,rumCount>=P.heroBudget.captain.rumCap&&!u.summon);
 const wards=new Map();
 for(const x of u.wards||[]){if(!(x.left>eps&&x.until>t+eps))continue;const k=(x.source??'')+':'+(x.artSlot??x.key??'');const g=wards.get(k)||[];g.push(x);wards.set(k,g)}
 for(const [k,g] of wards)add('shield',en?'Shield':'护盾','shield.svg',g[0],Math.min(...g.map(x=>x.until)),number(g.reduce((n,x)=>n+x.left,0)),g[0].stackable?g.length:null,k);
 const rank=k=>STATUS_COUNTER_ORDER.get(k)??(k==='marked'?STATUS_COUNTER_ORDER.size:Infinity);
 active.sort((a,b)=>rank(a.k)-rank(b.k));
 const signature=JSON.stringify(active);if(u.hp<=0&&A.querySelector('#status-inspector')?.statusRow===row)closeStatusInspector(false);if(row.dataset.statuses===signature)return;
 row.dataset.statuses=signature;row.setAttribute('role','group');row.setAttribute('aria-label',active.map(x=>x.name).join(L.statusDetails.joinSep()));
 const limit=active.length>8?7:8,hidden=Math.max(0,active.length-limit);
 row.dataset.hiddenStatuses=String(hidden);row.statusActive=active;
 let more=row.querySelector('.status-more');
 // Countdown updates replace only artwork nodes, never the focusable overflow button.
 for(const child of [...row.children])if(child!==more)child.remove();
 const badges=active.slice(0,limit).map(s=>{
  const badge=document.createElement('span'),pic=document.createElement('img');
  badge.className='source-status';badge.dataset.status=({stealthUntil:'stealth',chillUntil:'chill'})[s.k]||s.k;
  if(s.sourceKey!=null)badge.dataset.sourceKey=s.sourceKey;
  if(s.id)badge.dataset.skillIcon=s.id+':'+s.slot;
  if(s.k==='rum')badge.dataset.full=String(!!s.full);
  badge.setAttribute('role','img');badge.setAttribute('aria-label',s.name);badge.title=s.name;
  pic.src=s.src;pic.alt='';pic.draggable=false;badge.append(pic);
  for(const [name,content] of [['stacks',s.count],['value',s.value],['time',s.seconds==null?null:s.seconds+'s']]){
   if(content==null||content==='')continue;const n=document.createElement('b');n.className='status-'+name;n.textContent=content;n.setAttribute('aria-hidden','true');badge.append(n);
  }
  badge.style.setProperty('--badge-label-chars',(s.value?.length||0)+(s.seconds==null?0:String(s.seconds).length+1));
  return badge;
 });
 if(hidden){
  if(!more){more=document.createElement('button');more.type='button';more.className='status-more';more.setAttribute('aria-controls','status-inspector');more.setAttribute('aria-expanded',String(A.querySelector('#status-inspector')?.statusRow===row));more.onclick=e=>{e.stopPropagation();openStatusInspector(row,u)};row.append(more);}
  more.textContent='+'+hidden;
  more.setAttribute('aria-label',en?hidden+' more effects; inspect all '+active.length:hidden+' 项额外状态，查看全部 '+active.length+' 项');
  more.title=more.getAttribute('aria-label');
 }else if(more){
  if(document.activeElement===more){const panel=A.querySelector('#status-inspector');if(panel?.statusRow===row)panel.querySelector('.status-inspector-close').focus({preventScroll:true});else{row.tabIndex=-1;row.focus({preventScroll:true});}}
  more.remove();more=null;
 }
 for(const badge of badges)row.insertBefore(badge,more);
 const panel=A.querySelector('#status-inspector');
 if(panel?.statusRow===row){if(u.hp<=0)closeStatusInspector(false);else refreshStatusInspector(panel,row,u,active);}
}
// Map actual battle events to in-world layers. No gameplay checks live here.
function liveBattleEffect(draw,a,q,e){
 const {kind,action}=e,id=a.id;
 const track=(u,gate)=>({anchor:()=>xy(u),active:()=>u.hp>0&&(!gate||gate())});
 const target=(cue,seconds=.66,opts={})=>draw(cue,q,seconds,{...(opts.follow===false?{}:track(q)),...opts});
 const source=(cue,seconds=.66,opts={})=>draw(cue,a,seconds,{...track(a),...opts});
 const hold=(cue,stat)=>target(cue,Math.max(.12,(e.until||e.at+.65)-e.at),{
  lingering:true,
  ...track(q,()=>stat==='burn'?q.burnStacks>0:q[stat]>b.time-1e-7),replace:stat+':'+q.key,settle:['thorns','root'].includes(stat)
 });
 if(kind==='thorns-hit'){source('druid-thorn-snap',.62,{to:xy(q)});return true}
 if(kind==='dodge'){source('warden-dodge',.34,{to:xy(q),follow:false});return true}
 if(kind==='crit'){if(a.ally)target('hunter-critical',.44,{bonus:action==='ult'?1:0});return false}
 if(!a.ally)return false;
 if(id==='swordsman'&&['hit','rumMiss'].includes(kind)&&e.swordStrike)return true;
 if(id==='bard'&&(kind==='haste'&&action==='skill'||['heal','gift'].includes(kind)&&['basic','ult'].includes(action)))return true;
 if(id==='witchdoctor'){
  if(kind==='heal'){target('witch-heal-pulse',.40,{replace:'witch-pulse:'+q.key});return true;}
  if(kind==='hit'&&(e.dot||action==='ult'))return true;
 }
 if(id==='axeman'&&(kind==='heal'||(kind==='mark'&&action==='skill')||(kind==='hit'&&['skill','ult'].includes(action))))return true;
 if(id==='captain'&&((['hit','stun'].includes(kind)&&action==='ult')||kind==='heal'))return true;
 if(id==='alchemist'&&kind==='hit'&&(e.alchemyPotion||action==='ult')){
  if(action==='ult'&&!e.dot&&!e.reflect&&!e.alchemyPotion)target('alchemy-blast-contact',.44,{p:xy(e.dst),follow:false,bonus:e.shieldDelta<0?1:0});
  return true;
 }
 if(id==='frostmage'){
  if(kind==='ice-chill'){if(e.fresh)target('ice-chill',.52);return true;}
  if(kind==='ice-freeze'){hold('ice-freeze','frozen');return true;}
  if(kind==='ice-shatter'){target('ice-shatter',.72,{follow:false});return true;}
  if(kind==='ice-cooling'){hold('ice-cooling','iceCooling');return true;}
  if(kind==='ice-cooling-tick'){target('ice-cooling-tick',.49,{follow:false});return true;}
  if(kind==='ice-field'){
   const field=a.iceChannel;
   if(field)frostTimes.set(field,e.at);
   const active=()=>a.hp>0&&a.iceChannel===field;
   draw('ice-field',a,e.duration,{p:xy(e.dst),radius:e.radius,follow:false,overscan:true,lingering:true,active});
   source('ice-channel-body',e.duration,{p:xy(a),lingering:true,active,replace:'ice-channel-body:'+a.key});
   return true;
  }
  if(kind==='ice-field-tick'){target('ice-field-tick',.50,{follow:false});return true;}
  if(kind==='ice-field-end'){
   endCastMotion(a,e);
   return true;
  }
  if(kind==='hit'&&['skill','ult'].includes(action))return true;
 }
 if(id==='stormcaller'){
  if(kind==='wind-opening'){source('wind-opening',1.4,{screen:true,follow:false});return true}
  if(kind==='haste'){target('wind-haste',.82);return true}
  if(kind==='moveSlow'){target('wind-slow',.78);return true}
  if(kind==='attackSlow'){if(e.fresh)target('wind-attack-slow',.68);return true}
  if(kind==='wind-line'){draw('wind-line',a,e.travel,{follow:false,moving:true,overscan:true,worldLength:e.length,worldWidth:e.width});return true}
  if(kind==='wind-knock'){target('wind-knock',.58,{p:xy(e.src),from:xy(e.src),to:xy(e.dst),replace:'wind-knock:'+q.key});return true}
  if(kind==='wind-vortex'){draw('wind-vortex',q,e.duration,{p:xy(e.dst),radius:e.radius,follow:false});return true}
  if(kind==='wind-burst'){draw('wind-burst',q,.92,{p:xy(e.dst),radius:e.radius,follow:false});return true}
  if(kind==='wind-exhaust'){target('wind-exhaust',.78,{follow:false});return true}
  if(kind==='wind-drain'||kind==='hit'&&['skill','ult'].includes(action)||kind==='stun'&&action==='ult')return true;
 }
 if(id==='warden'){
  if(kind==='stealth'){hold('warden-stealth','stealthUntil');return true}
  if(kind==='haste')return true; // The shadowstep itself shows the buff; the status stays in the HUD.
  if(kind==='teleport'){
   const exec=e.skill==='ult';
   const seq=acting.get(a.key);if(seq)seq.dir=Math.sign(xy(q)[0]-xy(e.dst)[0])||seq.dir;
   const victim=xy(q),landing=xy(e.dst);
   draw(exec?'warden-execution':'warden-step',a,exec?.81:.67,{p:exec?victim:landing,overscan:exec,
    dir:exec?(Math.sign(victim[0]-landing[0])||seq?.dir||1):undefined,follow:false});
   return true;
  }
  if(kind==='execution-chain'){
   // The next victim already gets a slash from its real teleport. The shedding
   // plumage belongs to the previous, confirmed kill, not a second phantom hit.
   if(e.previousDst)target('warden-execution-kill',.58,{p:xy(e.previousDst),follow:false});
   return true;
  }
  if(kind==='hit'&&action==='ult')return true;
 }
 if(id==='hunter'){
  if(kind==='haste'){hold('hunter-haste','haste');return true}
  if(kind==='hit'&&['skill','ult'].includes(action)){target(action==='ult'?'hunter-rain-land':'hunter-impact',action==='ult'?.62:.48,{follow:false});return true}
 }
 if(id==='gunslinger'){
  if(kind==='overheat'){source('gunslinger-overheat',Math.max(.12,e.until-e.at),{...track(a,()=>a.overheat>b.time),lingering:true,replace:'heat:'+a.key});return true}
  if(kind==='wounded'){hold('gunslinger-wound','wounded');return true}
  if(kind==='hit'&&e.ammo&&['skill','ult'].includes(action)){
   if(e.ammo==='armor-piercing'){
    let contact;
    target('gunslinger-impact',.65,{bonus:e.shieldDelta<0?3:2,anchor:()=>contact??=projectileChest(xy(q),q),active:()=>true});
   }else target('gunslinger-impact',.61,{bonus:e.shieldDelta<0?1:0,active:()=>true});
   return true;
  }
 }
 if(id==='ember'){
  if(kind==='burn'){hold('ember-burn','burn');return true}
  if(kind==='hit'&&action==='skill'&&e.projectileResolved){target('ember-orb-hit',.88,{follow:false});return true}
 }
 if(id==='paladin'){
  if(kind==='shield'){if(e.shieldDelta>0){
   const group=e.shieldSource==='paladin-ult';
   target(group?'paladin-dome':'paladin-ward',group?1.58:1.17,{dir:-Math.sign(q.facingY)||1,replace:'palward:'+q.key});
  }
  if(e.shieldSource==='paladin-ult'&&e.until>e.at){
   const ward=q.wards.find(w=>w.key==='paladin-ult'&&Math.abs(w.until-e.until)<1e-7),version=ward?.generation;
   if(ward?.left>0)target('paladin-ward-keep',e.until-e.at,{lingering:true,dir:-Math.sign(q.facingY)||1,
    replace:'paladin-ward-keep:'+q.key,...track(q,()=>q.wards.includes(ward)&&ward.left>1e-7&&ward.generation===version&&ward.until>b.time-1e-7)});
  }
  return true}
  if(kind==='ward'){hold('paladin-invulnerable','immune');return true;}
  if(['heal','vitals'].includes(kind)&&action==='ult'){if(e.delta>0)target('paladin-mend',.64,{replace:'paladin-tick:'+q.key});return true}
 }
 if(id==='nightwatch'){
  if(kind==='leader'){source('nightwatch-opening',1.26,{fullTail:true});return true}
  if(kind==='taunt'){target('nightwatch-mark',action==='ult'?.55:.80);return true}
  if(kind==='shield'){if(e.shieldDelta>0)target('nightwatch-shield',.82,{replace:'nwshield:'+q.key});return true}
  if(kind==='hit'&&action==='ult'){target('nightwatch-quake-hit',.82,{follow:false});return true}
  if(kind==='stun'&&action==='ult'){target('nightwatch-stun-latch',.48,{follow:false});return true;}
 }
 if(id==='druid'){
  if(kind==='root'){hold('druid-vines','root');return true}
  if(kind==='hit'&&action==='ult'&&e.dot){
   target('druid-vines-strain',.38,{follow:q.hp>0,replace:'druid-vines-strain:'+q.key});return true;
  }
  if(kind==='thorns'){hold('druid-thorn-aura','thorns');return true}
  if(kind==='shield'&&e.shieldSource==='druid-foliage'){if(e.shieldDelta>0)target('druid-shield',1.05);return true}
  if(kind==='heal'&&['passive','skill'].includes(action)){target('druid-heal',.80);return true}
 }
 if(id==='blossom'){
  if(kind==='mark'&&action==='basic'){target('blossom-petal-mark',.56,{p:xy(e.dst),replace:'petal-mark:'+q.key});return true;}
  if(kind==='weakness'&&action==='skill'){target('blossom-weak',.9);return true}
  if(kind==='sleep'&&action==='ult'){
   target('blossom-sleep-pollen',.72,{p:xy(e.dst),replace:'blossom-sleep-pollen:'+q.key,...track(q,()=>q.sleep>b.time-1e-7)});
   hold('blossom-sleep-target','sleep');return true;
  }
 }
 if(id==='cleric'){
  if(kind==='hit'&&action==='leader'){target('cleric-verdict',1.05,{follow:false});return true}
  if(['heal','vitals'].includes(kind)&&action==='basic'){if(e.delta>0)target('cleric-passive',.42);return true}
  if(['heal','vitals','cleanse'].includes(kind)&&action==='skill'){if(e.delta>0||kind==='cleanse')target('cleric-skill',.92,{replace:'cleric-quick:'+q.key});return true}
  if(kind==='regen'){
   target('cleric-prayer-thread',.76,{p:xy(e.dst),replace:'cleric-prayer-thread:'+q.key,...track(q,()=>q.regen>b.time-1e-7)});
   hold('cleric-regen','regen');return true;
  }
  if(['heal','vitals','blessing'].includes(kind)&&action==='ult'){if((kind==='heal'||kind==='vitals')&&e.delta>0)target('cleric-regen-pulse',.42);return true;}
 }
 return false;
}
function projectileChest([x,y],u){if(u.polymorph>b?.time&&u.animal)return [x,y-4];return [x,y-13*(u.ally?(bodySize[u.id]||1):1)-(u.ally&&u.id==='blossom'?6:0)];}
function feedback(e){
 if(e.kind==='relic'){PaperEventUI.pulseRelic(e.relicId);return;}
 const a=b.units[e.u],q=b.units[e.v];if(!a||!q)return;
 const board=A.querySelector('.board');if(!board)return;
 const el=ensureMech(q,board);ensureMech(a,board);if(!el)return;
 const fxId=a.ally?a.id:enemyArt(a);
 if(e.kind==='wind-knock')PaperWindKnockMotion.enqueue(q,e);
 const {at,action,kind}=e,off=e.swordStrike||e.delayed||!["basic","skill","ult"].includes(action)?0:PM.release(action);
 const missile=PaperNormalShot.source(a),anchor=action==='basic'||e.fired?missile:null;
 const travel=Boolean(!e.swordStrike&&!e.alchemyPotion&&action!=='leader'&&(!e.delayed||e.fired)&&!e.projectileResolved&&(anchor||PM.travel(fxId,action))),where=xy(e.dst);
 const still=lessMotion.matches;
 const emberOpt={low:Stage?.quality==='low',still};
 const chest=projectileChest,feet=([x,y])=>[x,y-.4];
 const boardPtToPx=pt=>{const br=board.getBoundingClientRect();return [br.left+br.width*(pt[0]/100),br.top+br.height*(pt[1]/100)]};
 const trailTheme=(unit,act,k)=>{
  if(k==='fireball'||unit.id==='ember')return 'fire';
  if(unit.id==='frostmage')return 'frost';
  if(unit.id==='cleric'||unit.id==='paladin'||unit.id==='nightwatch')return 'holy';
  if(unit.id==='druid'||unit.id==='blossom')return 'nature';
  if(unit.id==='stormcaller'||unit.id==='hunter')return 'wind';
  if(unit.id==='witchdoctor'||unit.id==='warden')return 'arcane';
  return act==='ult'?'holy':'steel';
 };
 let startAt=(Number.isFinite(e.visualAt)?e.visualAt:at)+(action?off:0);
 // Cast announcements are independent of VFX dispatch. A tick or target impact
 // is not a new cast; periodic enemy basics carry the actual triggered slot.
 const castSlot=kind==='skill'||kind==='ult'||kind==='leader'?kind:
  kind==='basic'&&e.triggeredSlot?e.triggeredSlot:
  a.ally&&action==='basic'&&((kind==='bardNote'&&a.id==='bard')||(kind==='swordRenew'&&a.id==='swordsman'))?'passive':null;
 if(castSlot&&!a.summon){
  const title=skillNames(a,castSlot),rank=castSlot==='ult'?3:castSlot==='passive'||e.triggeredSlot?1:2;
  if(title)scheduled.push({at:startAt,draw:t=>castName(board,a,castSlot,t,title,e.cast,rank)});
 }
 if(Sound&&['basic','skill','ult','leader'].includes(kind)){
  const soundKind=kind==='leader'?'skill':kind;
  scheduled.push({at:kind==='basic'?startAt:at+.11,draw:()=>{Sound.cast(a,soundKind,P.enemies.cards[a.id],xy(e.src)[0],e.cast);}});
 }
 if(Sound&&['dodge','swordCounter'].includes(kind))scheduled.push({at:startAt,draw:()=>{Sound.contact(e,where[0]);}});
 const duoArt=id=>'assets/duo-skill-fx/polished/'+id+'.webp';
 const impactKey='flight:'+e.cast+':'+e.u+':'+e.v;
 const ink=(cue,u,seconds,opts={},when=startAt)=>{
  if(cue==='blossom-petal-mark'||['burn','crit','attackSlow','ice-chill','ice-freeze','ice-shatter'].includes(kind)||kind==='witchPoison')when=Math.max(when,strikes.get(impactKey)||0);
  if(cue==='gunslinger-impact'&&e.fired&&missile)when+=PaperProjectileSpeed.sample(missile.weapon,e.src,e.dst,{cast:e.cast,source:'hero:'+a.id+':'+a.key,override:H[a.id]?.projectileSpeed,reduced:still}).seconds;
  if(cue==='gunslinger-wound')when=Math.max(when,strikes.get(impactKey)||0);
  const snapshot=opts.p??xy(u===a?e.src:e.dst),from=opts.from??xy(e.src),to=opts.to??xy(e.dst);
  const dir=opts.dir||Math.sign(to[0]-from[0])||1;
  const anchor=opts.follow===false?null:opts.anchor;
  scheduled.push({at:when,inkEnd:opts.lingering?0:when+(opts.fullTail?seconds:Math.min(1.18,seconds)),draw:t=>{
   PaperBattleInk.add(board,{p:snapshot,from,to,dir,anchor,toAnchor:opts.toAnchor,active:opts.active,replace:opts.replace,settle:opts.settle,screen:opts.screen,overscan:opts.overscan||action==='ult',moving:opts.moving,radius:opts.radius,worldLength:opts.worldLength,worldWidth:opts.worldWidth,actorKey:u.key,size:u.ally?(bodySize[u.id]||1):1,
    cue,id:a.id,potion:opts.potion,bonus:opts.bonus,key:(e.cast||0)*641+u.key*7+(e.index??e.step??0),finish:!opts.lingering,t,end:t+seconds});
  }});
 };
 // Successful stun application only: one head burst and stronger hit recoil.
 // The engine emits no stun event when the target is immune. Deduplicate only
 // an identical cast/target/tick, not a later real reapplication.
 if(kind==='stun'&&CF){
  const when=Math.max(startAt,strikes.get(impactKey)||0),key='stun-head:'+e.cast+':'+e.u+':'+e.v+':'+at;
  if(!scheduled.some(task=>task.key===key))scheduled.push({at:when,key,inkEnd:when+.78,draw:t=>{
   if(q.hp<=0)return null;
   const dir=Math.sign(where[0]-xy(e.src)[0])||(q.ally?-1:1);
   hitFlashes.set(q.key,CF.makeStunFlash(t,dir));
   for(const prior of present){if(prior.node.dataset.fx==='stun-head-pulse'&&prior.node.dataset.actor===String(q.key)){prior.end=t;prior.node.remove();}}
   return CF.stunHead(board,q,t,still);
  }});
 }
 // All of the following are emitted by the swamp witch combat rule at actual
 // release, contact, tick or restoration. No visual timer grants an effect.
 if(kind==='witchPolymorph'||kind==='witchPolymorphEnd'){
  acting.delete(q.key);recovering.delete(q.key);
  if(kind==='witchPolymorph'||e.reason!=='death')
   ink(kind==='witchPolymorph'?'swamp-transmute':'swamp-revert',q,.68,{p:where,anchor:()=>xy(q),fullTail:true,replace:'swamp-transform:'+q.key},at);
  return;
 }
 if(!a.ally&&a.id==='swamp-witch'){
  if(kind==='witchShot'){
   const seconds=Math.max(.06,e.travel||.3);
   scheduled.push({at,inkEnd:at+seconds,draw:t=>{
    const actor=board.querySelector('#u'+a.key),source=PaperNormalShot.source(a),fallback=chest(xy(e.src),a),aim=Math.sign(where[0]-fallback[0])||-1;
    if(actor)enemyBeat(a,actor,t+.0001);
    const sprite=actor?.querySelector('.enemy-motion-frame:not([hidden])')||actor?.querySelector('.actor > img');
    const from=source&&sprite?.getBoundingClientRect().width?PaperNormalShot.point(sprite,board,source):[fallback[0]+aim*2.1,fallback[1]-4.2];
    const to=chest(xy(q),q);
    PaperBattleInk.add(board,{cue:'swamp-shot',p:from,from,to,toAnchor:()=>chest(xy(q),q),dir:aim,id:a.id,actorKey:a.key,size:1,key:e.cast*641+a.key*7,t,end:t+seconds,finish:true});
   }});
   return;
  }
  if(kind==='witchSnake'){
   ink('swamp-snake',q,.90,{p:where,anchor:()=>xy(q),active:()=>q.hp>0,dir:Math.sign(where[0]-xy(e.src)[0])||-1,fullTail:true},at);
   return;
  }
  if(kind==='witchPoisonTick'){
   ink('swamp-venom-tick',q,.54,{p:where,anchor:()=>xy(q),active:()=>q.hp>0,replace:'swamp-venom:'+q.key},at);return;
  }
  if(kind==='witchPotion'){
   ink('swamp-potion-serve',q,.73,{p:where,from:chest(xy(e.src),a),to:where,toAnchor:()=>xy(q),potion:e.boon,fullTail:true},at);return;
  }
  if(kind==='witchPotionTick'){
   ink('swamp-potion-mend',q,.55,{p:where,anchor:()=>xy(q),active:()=>q.hp>0,replace:'swamp-mend:'+q.key},at);return;
  }
  if(kind==='hit'&&action==='basic'&&e.projectileResolved&&!e.dot)
   ink('swamp-contact',q,.40,{p:where,follow:false},at);
 }
 if(!a.ally&&a.id==='boss'){
  const dir=Math.sign(where[0]-xy(e.src)[0])||-Math.sign(a.facingY)||-1;
  if(kind==='bishopCorrosion'){
   ink('bishop-corrosion',q,.76,{p:where,anchor:()=>xy(q),active:()=>q.hp>0,dir,bonus:e.stacks,fullTail:true,replace:'bishop-corrosion-release:'+q.key},at);return;
  }
  if(kind==='bishopMoonStart'){
   ink('bishop-moon-rise',a,.52,{p:xy(a),anchor:()=>xy(a),active:()=>a.hp>0&&!!a.bishopMoon,dir},at);return;
  }
  if(kind==='bishopMoonTick'){
   ink('bishop-moon-chant',a,.54,{p:xy(a),anchor:()=>xy(a),active:()=>a.hp>0,dir,bonus:e.multiplier,replace:'bishop-chant:'+a.key},at);return;
  }
  if(kind==='bishopMoonHit'){
   ink('bishop-moon-strike',q,.62,{p:where,follow:false,dir,bonus:e.multiplier,replace:'bishop-moon-hit:'+q.key,fullTail:true},at);return;
  }
  if(kind==='bishopMoonEnd'){
   const old=acting.get(a.key);
   if(old?.type==='ult')acting.delete(a.key);
   if(e.reason==='completed'&&!visuallyStopped(a)){
    const times=EM?.times(a.id,'ult');
    if(times?.length>2)acting.set(a.key,{type:'ult',enemyVariant:'ult',at:at-(EM?.channel?.(a.id,'ult')?.exit??times.at(-3)),dir:old?.dir||-Math.sign(a.facingY)||dir});
   }
   return;
  }
 }
 if(!a.ally&&a.id==='demon-assassin'){
  const dir=Math.sign(where[0]-xy(e.src)[0])||-Math.sign(a.facingY)||-1;
  if(kind==='demonAmbush'){
   const from=xy(e.src),land=xy(e.dst),face=Math.sign(xy(e.target||q)[0]-land[0])||dir;
   ink('demon-ambush',a,.72,{p:land,from,to:land,dir:face,fullTail:true,overscan:true},at);
   return;
  }
  if(kind==='demonStack'){
   ink('demon-stack-gain',a,.32,{p:xy(a),anchor:()=>xy(a),active:()=>a.hp>0,replace:'demon-stack:'+a.key},startAt);return;
  }
  if(kind==='demonSilence'){
   ink('demon-silence-seal',q,.55,{p:where,anchor:()=>xy(q),active:()=>q.hp>0,replace:'demon-silence:'+q.key},at);return;
  }
  if(kind==='demonDart'){
   // The physical homing dart is authoritative. An initial art-space offset
   // places the carrier at the throwing wrist; then the offset converges to
   // the target's upper-body height while its base follows the swept path.
   const find=()=>b.demonDarts?.find(d=>d.sourceKey===a.key&&d.targetKey===q.key&&d.index===e.index&&d.cast===e.cast);
   scheduled.push({at,draw:t=>{
    const d=find();if(!d)return;
    const actor=board.querySelector('#u'+a.key),aim=Math.sign(where[0]-xy(e.src)[0])||-1;
    if(actor)enemyBeat(a,actor,t+.0001);
    const sprite=actor?.querySelector('.enemy-motion-frame:not([hidden])')||actor?.querySelector('.actor > img');
    const wrist=sprite?.getBoundingClientRect().width?PaperNormalShot.point(sprite,board,{x:.73,y:.417}):chest(xy(e.src),a);
    const root0=xy({x:d.startX,y:d.startY}),dx=wrist[0]-root0[0],dy=wrist[1]-root0[1];
    const live=()=>{const item=find()||d,base=xy(item),tar=xy(q),dst=chest(tar,q),walk=Math.hypot(item.x-d.startX,item.y-d.startY),left=Math.hypot(q.x-item.x,q.y-item.y),ratio=walk/Math.max(.001,walk+left);
     const ramp=Math.min(1,ratio*2.4);
     return [base[0]+dx*(1-ramp),base[1]+dy*(1-ratio)+(dst[1]-tar[1])*ratio];};
    PaperBattleInk.add(board,{cue:'demon-dart-flight',p:wrist,from:wrist,to:chest(xy(q),q),toAnchor:()=>chest(xy(q),q),anchor:live,
     dir:aim,id:a.id,actorKey:a.key,size:1,key:e.cast*641+a.key*7+e.index,replace:'demon-dart:'+a.key+':'+e.cast+':'+e.index,
     active:()=>!!find(),t,end:t+60});
   }});
   return;
  }
  if(kind==='demonDartHit'){
   ink('demon-dart-impact',q,.48,{p:where,follow:false,dir,bonus:e.rageSnapshot,fullTail:true},at);return;
  }
  if(kind==='demonDartEnd')return;
  if(kind==='hit'&&!e.dot&&!e.reflect&&['basic','skill'].includes(action))
   ink(action==='skill'?'demon-silence-strike':'demon-edge',q,action==='skill'?.62:.40,{p:where,follow:false,dir},action==='skill'?at:startAt);
 }
 // Boss-only event cues are driven by collision/redirect events, not by provisional targets.
 if(!a.ally&&a.id==='bastion'&&kind.startsWith('bastion')){
  const stay=()=>xy(a),dir=Math.sign(where[0]-xy(e.src)[0])||-Math.sign(a.facingY)||-1;
  if(kind==='bastionGuard'){
   ink('gate-guard-link',a,.35,{from:xy(e.dst),to:xy(e.src),replace:'gate-guard:'+a.key+':'+q.key},at);
  }else if(kind==='bastionSlam'){
   ink('gate-shield-slam',a,.85,{p:xy(e.src),follow:false,radius:e.radius,dir},at);
  }else if(kind==='bastionChargeStart'){
   const from=xy({x:e.sx,y:e.sy}),to=xy({x:e.ex,y:e.ey}),leg=e.leg,face=Math.sign(to[0]-from[0])||dir;
   // A dash may outlast the normal eight animation cells. Display the shield on the live feet
   // until the leg actually ends; do not approximate the trip with a fixed-duration tween.
   ink('gate-charge',a,60,{from,to,dir:face,bonus:leg,anchor:stay,lingering:true,radius:e.radius,
    replace:'gate-charge:'+a.key,active:()=>!visuallyStopped(a)&&a.bastionRush?.phase==='dash'&&a.bastionRush.leg===leg},at);
  }else if(kind==='bastionChargeStop'){
   const leg=e.leg,rush=a.bastionRush;
   if(e.reason==='arrival'){
    ink('gate-brake',a,.40,{p:xy(e.src),follow:false,dir,bonus:leg},at);
    if(leg<P.enemies.cards.bastion.ult.charges&&rush?.leg===leg&&rush.phase==='pause'){
     // Hold exactly the same shield and facing through the half-second rest.
     // Braking debris may settle, but the forward pressure and wake stop immediately.
     const from=xy({x:rush.sx,y:rush.sy}),to=xy({x:rush.ex,y:rush.ey});
     ink('gate-charge-pause',a,P.enemies.cards.bastion.ult.pause+.08,
      {from,to,dir:Math.sign(to[0]-from[0])||dir,bonus:leg,anchor:stay,lingering:true,
       replace:'gate-charge:'+a.key,active:()=>!visuallyStopped(a)&&a.bastionRush===rush&&rush.phase==='pause'&&rush.leg===leg},at);
    }else if(leg===P.enemies.cards.bastion.ult.charges&&acting.get(a.key)?.type==='ult')acting.delete(a.key);
   }else if(acting.get(a.key)?.type==='ult')acting.delete(a.key);
  }
  // Confirmed damaging hits have their own material cue on the actual 'hit' event
  // so a prevention/dodge never masquerades as a successful strike.
  return;
 }
 if(kind==='swordRenew')return;
 if(kind==='swordGuard'){
  ink('sword-guard',a,.80,{p:xy(a),anchor:()=>xy(a),active:()=>a.hp>0},at);return;
 }
 if(kind==='swordCounter'){
  const launch=xy(e.src),dir=Math.sign(where[0]-launch[0])||-Math.sign(a.facingY)||1;
  const echo=[launch[0]+dir*1.65,launch[1]];
  scheduled.push({at,inkEnd:at+.28,draw:t=>swordReflection(board,echo,dir,t,0,true)});
  ink('sword-counter',a,.36,{p:launch,dir,follow:false},at);
  ink('sword-counter-cut',q,.36,{p:where,dir,follow:false},at);
  return;
 }
 if(kind==='swordFlurry'){
  const channel=a.swordFlurry;
  ink('sword-flurry',a,e.duration,{p:xy(a),anchor:()=>xy(a),active:()=>a.hp>0&&a.swordFlurry===channel,
   replace:'sword-flurry:'+a.key,lingering:true},at);
  return;
 }
 if(kind==='swordFlash'){
  const launch=xy(e.from||e.src),land=e.landing?xy(e.landing):[where[0]-(Math.sign(where[0]-launch[0])||1)*3.1,where[1]+.68],
   dir=Math.sign(where[0]-land[0])||Math.sign(where[0]-launch[0])||1;
  const variant=swordPose(e.cast,e.index);
  swordGhostUntil.set(a.key,Math.max(swordGhostUntil.get(a.key)||0,at+.19));
  scheduled.push({at,inkEnd:at+.19,draw:t=>swordReflection(board,land,dir,t,e.index,false,variant)});
  ink('sword-flash',q,.19,{p:where,from:launch,to:land,dir,bonus:variant+1,follow:false},at);
  return;
 }
 if(kind==='swordFlurryEnd'){
  endCastMotion(a,e);
  return;
 }
 if(kind==='bardChord'){
  const chord=a.bardChord;
  ink('bard-chord',a,e.duration,{p:xy(a),anchor:()=>xy(a),active:()=>a.hp>0&&a.bardChord===chord,
   replace:'bard-chord:'+a.key,lingering:true},at);
  return;
 }
 if(kind==='bardChordEnd'){
  endCastMotion(a,e);
  ink('bard-chord-coda',a,e.interrupted?.32:.64,{p:xy(e.src),follow:false,bonus:e.interrupted?1:0},at);
  return;
 }
 if(a.ally&&a.id==='bard'&&kind==='cleanse'&&action==='ult'){
  ink('bard-cleanse',q,.52,{p:chest(where,q),anchor:()=>chest(xy(q),q),active:()=>q.hp>0},at);return;
 }
 if(kind==='bardNote'&&['attack','heal','rage'].includes(e.tone)){
  const chord=action==='ult',seconds=chord?.68:.83,noteAt=chord?at:startAt;
  if(chord){
   const key='bard-beat:'+a.key+':'+e.cast+':'+at;
   if(!scheduled.some(task=>task.key===key)){
    // Mark the beat on the scheduling queue, not once per recipient.
    ink('bard-chord-beat',a,.31,{p:xy(e.src),anchor:()=>xy(a),active:()=>a.hp>0,
     bonus:['attack','heal','rage'].indexOf(e.tone),replace:'bard-chord-beat:'+a.key},at);
    scheduled[scheduled.length-1].key=key;
   }
  }
  scheduled.push({at:noteAt,inkEnd:noteAt+seconds,draw:t=>{
   const actor=document.getElementById('u'+a.key),pic=actor?.querySelector('.actor > img');
   if(actor&&pic&&acting.has(a.key))frame(a,actor,pic,t+.0001);
   const sprite=actor?.querySelector('.motion-frame:not(.sheet-pending)')||pic,fallback=chest(xy(e.src),a);
   const to=chest(xy(q),q),dir=Math.sign(to[0]-fallback[0])||1;
   const from=sprite?.getBoundingClientRect().width&&missile?PaperNormalShot.point(sprite,board,missile):[fallback[0]+dir*1.5,fallback[1]];
   PaperBattleInk.add(board,{cue:'bard-note-'+e.tone,p:to,from,to,toAnchor:()=>q.hp>0?chest(xy(q),q):to,
    dir,active:()=>q.hp>0,id:a.id,key:(e.cast||0)*991+q.key*71,size:bodySize[q.id]||1,t,end:t+seconds,finish:true});
   return null;
  }});
  return;
 }
 if(kind==='bardMarch'){
  ink('bard-march',q,.80,{p:where,anchor:()=>xy(q),active:()=>q.hp>0,dir:-Math.sign(q.facingY)||1,replace:'bard-march:'+q.key},at);return;
 }
 if(kind==='witchPoison'){
  // The ultimate bloom is the visible impact for its own reapplied stacks.
  if(action!=='ult'){
   ink('witch-poison',q,.63,{p:where,anchor:()=>xy(q),
    active:()=>q.hp>0,replace:'witch-venom:'+q.key},startAt);
  }
  return;
 }
 if(kind==='witchHeal'){
  const buff=q.witchRegen;
  ink('witch-rejuvenation',q,e.duration||6,{p:where,anchor:()=>xy(q),active:()=>q.hp>0&&q.witchRegen===buff,
   replace:'witch-rejuvenation:'+q.key,lingering:true},at);
  return;
 }
 if(kind==='witchBurst'){ink('witch-burst',q,1.18,{p:where,bonus:e.stacks,follow:false},at);return;}
 if(kind==='axeCleave'){
  ink('axe-cleave',q,.94,{p:where,follow:false},at);return;
 }
 if(kind==='axeSpin'){
  const spin=a.axeSpin,dir=acting.get(a.key)?.dir||-Math.sign(a.facingY)||1;
  ink('axe-spin',a,e.duration,{p:xy(a),radius:e.radius,dir,anchor:()=>xy(a),active:()=>a.hp>0&&a.axeSpin===spin,replace:'axe-spin:'+a.key,lingering:true},at);
  return;
 }
 if(kind==='axeSpinTick'){
  ink('axe-spin-tick',a,.46,{p:xy(e.src),radius:e.radius,bonus:e.bonus,follow:false},at);return;
 }
 if(kind==='axeSpinEnd'){
  endCastMotion(a,e);
  return;
 }
 if(kind==='axeLifesteal'){
  ink('axe-lifesteal',q,.45,{p:where,anchor:()=>xy(q),replace:'axe-heal:'+q.key},startAt);return;
 }
 if(kind==='captainShip'){
  const {start,end,width,length,hull,duration,warningRadius}=e,from=xy(start),to=xy(end);
  const dx=end.x-start.x,dy=end.y-start.y,n=Math.hypot(dx,dy)||1;
  const project=(along,cross)=>xy({x:start.x+(dx*along+dy*cross)/n,y:start.y+(dy*along-dx*cross)/n});
  const edge=project(0,width/2),stern=project(-length,0),footprint=hull.map(([along,cross])=>project(along,cross));
  const dir=Math.sign(to[0]-from[0])||1;
  scheduled.push({at,inkEnd:at+duration,draw:t=>{
   PaperBattleInk.add(board,{cue:'captain-ship-warning',id:a.id,key:e.cast,p:to,radius:warningRadius,overscan:true,t,end:t+duration});
   PaperBattleInk.add(board,{cue:'captain-ship',id:a.id,key:e.cast,size:1,p:from,from,to,edge,stern,footprint,
    dir,moving:true,overscan:true,t,end:t+duration,finish:true});
   return null;
  }});
  // Keep the world-space centre, size and direction continuous on arrival.
  scheduled.push({at:at+duration,inkEnd:at+duration+1.12,draw:t=>{
   PaperBattleInk.add(board,{cue:'captain-ship-sink',id:a.id,key:e.cast,size:1,p:to,from,to,edge,stern,footprint,
    radius:e.radius,dir,overscan:true,t,end:t+1.12,finish:true});
   return null;
  }});
  return;
 }
 if(kind==='captainShipHit'){ink('captain-ship-hit',q,.72,{p:where,follow:false},at);return;}
 if(kind==='rumChant')return; // Actual applications below drive each individual cup.
 if(kind==='rumApply'){
  const fleet=action==='ult',source=xy(e.src),target=chest(where,q),seconds=rumFlight(e);
  const dir=Math.sign(target[0]-source[0])||-Math.sign(a.facingY)||1;
  // The captain's personal opening/chant throws use a bespoke one-frame gesture.
  // A passing ghost ship throws its own cup, without interrupting the captain's ship pose.
  if(!fleet){
   const current=captainThrows.get(a.key);
   if(!current||q!==a||current.until<at)captainThrows.set(a.key,{from:at,until:at+.28,dir});
  }
  scheduled.push({at,inkEnd:at+seconds,draw:t=>{
   const el=document.getElementById('u'+a.key),pic=el?.querySelector('.actor > img');
   if(!fleet&&el&&pic)frame(a,el,pic,t+.0001);
   const spr=el?.querySelector('.motion-frame:not(.sheet-pending)'),fallback=chest(source,a);
   const from=fleet?[target[0]-dir*6,target[1]-3]:
    spr?.dataset.sheet==='rum-throw'&&spr.getBoundingClientRect().width?PaperNormalShot.point(spr,board,captainTossHand):[fallback[0]+dir*2.2,fallback[1]-1.3];
   PaperBattleInk.add(board,{cue:'captain-rum-cup',id:a.id,key:(e.cast||0)*991+q.key*37,p:from,from,to:target,toAnchor:()=>q.hp>0?chest(xy(q),q):target,dir,size:bodySize[q.id]||1,t,end:t+seconds,finish:true});
   return null;
  }});
  if(!e.burst)ink(fleet?'captain-ship-rum':'captain-rum',q,.82,{p:target,anchor:()=>chest(xy(q),q),replace:'rum:'+q.key},at+seconds);
  return;
 }
 if(kind==='rumRage'){scheduled.push({at:at+rumFlight(e),draw:t=>label(board,{...e,dst:q},q,t)});return;}
 if(kind==='rumBurst'){
  ink('captain-rum-burst',q,.69,{p:chest(where,q),anchor:()=>chest(xy(q),q),replace:'rum:'+q.key},at+rumFlight(e));return;
 }
 if(kind==='alchemyMix'||kind==='alchemyBottle'||kind==='alchemyBomb'){
  const mixing=kind==='alchemyMix',bomb=kind==='alchemyBomb';
  const seconds=Math.max(.10,Number(mixing?e.duration:e.flight)||.24);
  const cue=mixing?'alchemy-mix':bomb?'alchemy-bomb':'alchemy-bottle';
  scheduled.push({at,inkEnd:at+seconds,draw:t=>{
   const actor=document.getElementById('u'+a.key),pic=actor?.querySelector('.actor > img');
   const source=PaperNormalShot.source(a),aim=()=>bomb?xy(q):chest(xy(q),q),to=aim();
   if(actor&&pic&&acting.has(a.key))frame(a,actor,pic,t+.0001);
   const hand=()=>{
    const sprite=actor?.querySelector('.motion-frame:not(.sheet-pending)')||pic;
    const fallback=chest(xy(a),a);
    return sprite?.getBoundingClientRect().width&&source?PaperNormalShot.point(sprite,board,source):
     [fallback[0]+(to[0]>=fallback[0]?2:-2),fallback[1]];
   };
   const from=hand(),dir=Math.sign(to[0]-from[0])||1;
   PaperBattleInk.add(board,{cue,p:from,from,to,dir,actorKey:a.key,anchor:mixing?hand:null,toAnchor:()=>q.hp>0?aim():to,
    potion:e.potion,potions:e.potions,index:e.index,batchSize:e.batchSize,
    active:mixing?()=>a.hp>0&&Math.max(a.stun||0,a.frozen||0,a.sleep||0)<=b.time:null,
    replace:mixing?'alchemy-mix:'+a.key:null,
    id:a.id,key:(e.cast||0)*13+q.key+(e.index??0)*47,size:bodySize[a.id]||1,t,end:t+seconds,finish:!mixing});
   return null;
  }});
  return;
 }
 if(kind==='alchemyApply'){
  // The Lv.5 blast applies all recipes at once: one shared impact per enemy, not five full-screen splashes.
  if(action!=='ult'){const salvo=action==='skill';ink(salvo?'alchemy-salvo-hit':'alchemy-apply',q,salvo?1.44:1.08,{p:where,to:chest(where,q),potion:e.potion,follow:false,fullTail:salvo},at);}
  ink('alchemy-potion-hold',q,Math.max(.12,(e.until||at+.65)-at),{
   potion:e.potion,anchor:()=>xy(q),active:()=>q.hp>0&&q.alchemyEffects?.[e.potion]?.until>b.time,
   replace:'alchemy-pot:'+q.key+':'+e.potion,lingering:true
  },at);
  return;
 }
 if(kind==='alchemyBlast'){ink('alchemy-blast',q,2.05,{p:where,radius:e.radius,follow:false,fullTail:true},at);return;}
 if(kind==='alchemyRefund'){ink('alchemy-refund',q,.62,{anchor:()=>xy(q),active:()=>q.hp>0},at);return;}
 if(kind==='alchemyDrain'){ink('alchemy-coolant-tick',q,.40,{anchor:()=>xy(q),active:()=>q.hp>0,replace:'alchemy-drain:'+q.key},at);return;}
 if(kind==='alchemyBrew')return;
 if(kind==='mech-spawn'){ink('mech-deploy',q,.8,{follow:false,bonus:e.type==='tower'?1:0},at);return;}
 if(kind==='mech-expire'){
  scheduled.push({at,draw:()=>{if(shown[a.key])shown[a.key].hp=0;}});
  if(e.reason==='expired')ink('mech-expire',a,.68,{follow:false},at);
  return;
 }
 if(kind==='mech-burst'){ink('mech-burst',a,.93,{follow:false,radius:e.radius},at);return;}
 if(kind==='mech-taunt-pulse'){ink('mech-taunt',a,.81,{follow:false,radius:e.radius},at);return;}
 if(kind==='taunt'&&a.summon){ink('mech-impact',q,.44,{p:chest(where,q),follow:false},at);return;}
 if(kind==='mech-aim'){a.mechAim={dest:where,shot:null};return;}
 if(kind==='mech-shot'){
  a.mechAim={dest:where,shot:at};
  scheduled.push({at,inkEnd:at+e.travel+.38,draw:t=>{
   const actor=document.getElementById('u'+a.key);
   if(!actor)return null;
   syncMechArt(a,actor,visual);
   const muzzle=actor.querySelector('.mech-muzzle-anchor').getBoundingClientRect(),br=board.getBoundingClientRect();
   const origin=[(muzzle.left-br.left)*100/br.width,(muzzle.top-br.top)*100/br.height],to=chest(xy(q),q);
   const common={id:a.id,key:e.cast,from:origin,to,dir:Math.sign(to[0]-origin[0]),size:.75,t,finish:true};
   PaperBattleInk.add(board,{...common,cue:'mech-muzzle',p:origin,end:t+.28});
   PaperBattleInk.add(board,{...common,cue:'mech-shot',p:origin,moving:true,toAnchor:()=>chest(xy(q),q),end:t+e.travel});
   return null;
  }});
  return;
 }
 if(kind==='mech-impact'){ink('mech-impact',q,.44,{p:chest(where,q),follow:false},at);return;}
 if(kind==='dodge'&&a.ally&&!a.summon){
  const p=xy(e.src),enemy=xy(e.dst),dir=Math.sign(p[0]-enemy[0])||-Math.sign(a.facingY)||1;
  scheduled.push({at:startAt,inkEnd:startAt+.48,draw:t=>dodgeReflection(board,a,p,dir,t)});
 }
 if(kind==='hit'&&e.shieldDelta<0&&q.ally&&!q.summon)ink('ward-absorb-v6',q,.38,{p:where,anchor:()=>xy(q),dir:-Math.sign(q.facingY)||1},at);
 const bossContact=!a.ally&&(a.id==='bastion'&&['skill','ult'].includes(action)&&['hit','stun','shield'].includes(kind)||a.id==='swamp-witch'&&['hit','heal','vitals','gift'].includes(kind)||a.id==='demon-assassin'&&kind==='hit'&&!e.dot&&!e.reflect||a.id==='boss'&&kind==='hit'&&['skill','ult'].includes(action));
 const owned=bossContact||(a.summon&&kind==='hit')||liveBattleEffect(ink,a,q,e);
 if(['haste','stealth','dodge','crit','execution-chain','teleport','thorns-hit','overheat'].includes(kind))return;
 if(kind==='pierce-arrow'||kind==='rain-arrow'){
  const dst=chest(where,q),seconds=Number(e.travel)||.4;
  scheduled.push({at:startAt,draw:t=>{
   const source=document.getElementById('u'+a.key),rain=kind==='rain-arrow',index=e.index||0;
   const picture=source?.querySelector('.actor > img');
   if(source&&picture&&acting.has(a.key))frame(a,source,picture,t+.0001);
   const sprite=source?.querySelector('.motion-frame'),anchor=rain&&sprite?.dataset.sheet==='rain-release'?(sprite.dataset.cell==='5'?hunterFollowBow:hunterUpBow):PaperNormalShot.source(a);
   const src=sprite&&anchor?PaperNormalShot.point(sprite,board,anchor):chest(xy(e.src),a);
   const rect=board.getBoundingClientRect(),world=board.closest('.world')?.getBoundingClientRect();
   const peak=rain&&!still?PaperRainPath.worldPeak(rect,world,src,dst,index):null;
   const shot=skillLayer(board,'duo-'+kind,src,t,{dst,seconds,image:duoArt(rain?'rain-arrow':'piercing-arrow')});
   shot.node.classList.add('hunter-bow-carrier');shot.node.dataset.source=String(a.key);shot.node.dataset.target=String(q.key);
   const direction=Math.sign(dst[0]-src[0])||1,existing=shot.follow;
   if(peak!==null)shot.a.effect.setKeyframes(Array.from({length:61},(_,i)=>{
    const u=i/60,[px,py]=PaperRainPath.point(src,dst,peak,u);
    return {left:px+'%',top:py+'%',opacity:1-u*u*.20,offset:u};
   }));
   if(rain)shot.node.dataset.rainPeak=peak===null?'straight':String(peak);
   shot.node.style.setProperty('--duo-arrow-facing',String(direction));
   shot.follow=()=>{
    existing?.();
    const progress=Math.max(0,Math.min(1,(shot.a.currentTime||0)/(seconds*1000)));
    const [tx,ty]=PaperRainPath.tangent(src,dst,peak,progress),angle=Math.atan2(ty*rect.height,Math.max(.1,Math.abs(tx)*rect.width));
    shot.node.style.setProperty('--duo-arrow-angle',angle*180/Math.PI+'deg');
    if(rain){
     const glint=still?.62:.34+.60*Math.abs(Math.cos(angle+.45+index*.32))**3;
     shot.node.style.setProperty('--rain-tip-glint',glint.toFixed(3));
    }
   };
   shot.follow();
   PaperBattleInk.add(board,{cue:rain?'hunter-rain':'hunter-pierce',id:a.id,p:src,from:src,to:dst,dir:direction,
    key:(e.cast||0)*37+index,rainPeak:peak,worldWidth:rain?undefined:(e.width??P.heroBudget.duo.pierceHalfWidth*2),
    laneSide:rain?undefined:PaperPierceLane.project(e.src,e.dst,e.width??P.heroBudget.duo.pierceHalfWidth*2,xy),size:bodySize[a.id]||1,t,end:t+seconds,overscan:true});
   if(index===0)PaperBattleInk.add(board,{cue:'hunter-bow-twang',id:a.id,p:src,from:src,to:dst,dir:direction,key:e.cast||0,
    size:bodySize[a.id]||1,bonus:rain?1:0,t,end:t+.31,overscan:true,finish:true});
   return shot;
  }});
  return;
 }
 if(kind==='fireball'){
  const aim=e.dst,dur=Math.max(.08,Number(e.travel)||.25);
  scheduled.push({at:startAt,draw:t=>{
   const qPos=chest(xy(q),q),source=PaperNormalShot.source(a);
   const actor=document.getElementById('u'+a.key),pic=actor?.querySelector('.actor > img');
   if(actor&&pic&&acting.has(a.key))frame(a,actor,pic,t+.0001);
   const sprite=actor?.querySelector('.motion-frame');
   const fallback=chest(xy(e.src),a);
   const origin=sprite&&source?PaperNormalShot.point(sprite,board,source):[fallback[0]+(qPos[0]>=fallback[0]?1.85:-1.85),fallback[1]];
   PaperBattleInk.add(board,{cue:'ember-orb',id:a.id,p:origin,from:origin,to:qPos,toAnchor:()=>chest(xy(q),q),dir:Math.sign(qPos[0]-origin[0]),size:1,key:e.cast*19+q.key,t,end:t+dur});
   if(!still)Stage?.playProjectileTrail({fromPx:boardPtToPx(origin),toPx:boardPtToPx(qPos),duration:dur,theme:'fire',width:22,startClock:t});
   const shot=PaperNormalShot.shoot(board,origin,()=>chest(xy(q),q),source,t,dur,still);
   shot.node.classList.add('ink-fireball-carrier');shot.node.dataset.spell='fireball';shot.node.dataset.source=String(a.key);shot.node.dataset.target=String(q.key);
   return shot;
  }});
  return;
 }
 if(kind==='firewave'){
  const p=xy(e.src),end=xy(e.dst),worldWidth=2*(Number(e.radius)||P.heroBudget.rules.emberWaveRadius);
  const span=Math.abs(xy({x:e.src.x+worldWidth,y:e.src.y})[1]-p[1]);
  scheduled.push({at:startAt,draw:t=>PaperEmberWave.attach(board,'wave',t,{...emberOpt,src:p,dst:end,width:span,alongWidth:Math.abs(xy({x:e.src.x,y:e.src.y-worldWidth})[0]-p[0]),seconds:Number(e.travel)>0?Number(e.travel):.62})});
  return;
 }
 if(a.ally&&a.id==='ember'&&kind==='hit'&&action==='ult'&&e.projectileResolved&&!e.dot&&!e.reflect){
  scheduled.push({at:startAt,draw:t=>{
   q.emberRim=t+.42;
   return PaperEmberWave.attach(board,'impact',t,{...emberOpt,src:xy(q),width:17,seconds:.57,dir:Math.sign(where[0]-xy(e.src)[0])||1});
  }});
 }

 if(a.ally&&a.id==='nightwatch'&&kind==='leader'){
  acting.set(a.key,{type:'skill',at,dir:1});
  return;
 }
 if(['basic','skill','ult'].includes(kind)){
  const layer=document.querySelector('#u'+a.key+' .motion-frame');
  const aim=Math.sign(where[0]-xy(e.src)[0]);
  const dir=aim||Number(layer?.dataset.facing)||-Math.sign(a.facingY)||1;
  const old=acting.get(a.key),oldPlaying=old&&at<old.at+PM.duration(old.type)-1e-7;
  const periodicGuard=a.ally&&a.id==='paladin'&&kind==='skill'&&a.key===q.key;
  let started=false;
  if(a.ally||kind==='basic'||EM?.has(a.id,kind)){
   // Self-aimed support skills must NOT face right by comparing a position
   // against itself. Preserve the direction of attack/locomotion.
   // Paladin's periodic self-shield is an innate proc, with no movement lock.
   // It must not replace an actual sword swing or visually stride while casting.
   if(periodicGuard&&a.walk){/* the shield VFX still plays at full strength */}
   else if(!(periodicGuard&&oldPlaying)){
    recovering.delete(a.key);
    const every=!a.ally&&kind==='basic'&&P.enemies.cards[a.id]?.skill.every;
    const variant=every&&a.hits%every===0&&EM?.has(a.id,'skill')?'skill':kind;
    acting.set(a.key,{type:kind,at,dir,enemyVariant:!a.ally?variant:undefined});started=true;
   }
  }
  if(CF&&!still&&!a.summon&&!(periodicGuard&&!started)&&!(a.ally&&kind==='ult'&&['swordsman','axeman','frostmage','bard'].includes(a.id))){
   const prof=CF.profileFor(a,a.ally?null:P.enemies.cards[a.id]);
   const sDur=prof.smearDur*(kind==='ult'?1.2:kind==='skill'?1.1:1);
   ink('attack-smear',a,sDur,{
    p:xy(e.src),anchor:()=>xy(a),active:()=>a.hp>0,dir,lingering:true,
    potion:PM.colors[a.id]||(a.big?'#ffc488':'#f0d8b2'),
    bonus:kind==='ult'?2:kind==='skill'?1:0,
    worldWidth:prof.melee?1:0,worldLength:prof.arc
   },at+PM.release(kind));
  }
  if(!a.ally&&a.id==='swamp-witch'&&['skill','ult'].includes(kind))
   ink('swamp-cauldron',a,PM.release(kind),{p:xy(e.src),anchor:()=>xy(a),active:()=>a.hp>0&&!visuallyStopped(a)&&!(a.polymorph>b.time),dir,potion:kind==='skill'?'venom':'potion'},at);
  if(!a.ally&&a.id==='demon-assassin'&&kind==='ult')ink('demon-dart-ready',a,PM.release('ult'),{p:xy(e.src),anchor:()=>xy(a),active:()=>a.hp>0&&!visuallyStopped(a),dir},at);
  // Telegraph on the caster, never on the action's provisional aim unit.
  if(!a.ally&&kind==='ult'){
   const cue=window.PaperEnemyUltimateInk?.selector(P.enemies.cards[a.id],'wind');
   if(cue)ink(cue,a,PM.release('ult'),{p:xy(e.src),anchor:()=>xy(a),active:()=>a.id==='bastion'?!visuallyStopped(a)&&a.bastionRush?.phase==='windup':a.hp>0},at);
  }
  if(a.ally&&kind==='ult'){
   if(a.id==='hunter')motionSheet(hunterRainRelease);
   let played=false;
   if(ultStageGlass&&!inRosterUlt.has(a.id)&&!still&&Stage?.mode==='webgl'){
    const slotEl=document.querySelectorAll('.slot')[a.key];
    const cache=a.id==='swordsman'?'?proportion2':'';
    played=Stage.playUltimateCard({
     id:a.id,
     title:heroName(a.id),
     skillName:skillNames(a,'ult'),
     normalUrl:'assets/battle-portraits/'+a.id+'-normal.webp'+cache,
     ultimateUrl:'assets/battle-portraits/'+a.id+'-ultimate.webp'+cache,
     sourceRect:slotEl?Stage.syncAnchorBox(slotEl):null,
     duration:1.0
    });
   }
   ultCards.set(a.key,at);
   if(played)webglUlts.add(a.key);else webglUlts.delete(a.key);
  }
  if(kind==='ult'&&a.ally&&a.id==='ember')scheduled.push({at:at+.12,draw:t=>{
   const p=xy(a),actor=document.getElementById('u'+a.key);
   const sprite=actor?.querySelector('.motion-frame'),weapon=PaperNormalShot.source(a);
   const anchor=sprite&&weapon?PaperNormalShot.point(sprite,board,weapon):[p[0]+3,p[1]-11];
   return PaperEmberWave.attach(board,'charge',t,{...emberOpt,src:p,anchor,width:21,seconds:.50});
  }});
  if(a.ally&&a.id==='nightwatch'){
   if(kind==='skill')ink('nightwatch-challenge',a,1.04,{p:xy(e.src),to:xy(e.dst),fullTail:true});
   if(kind==='ult')ink('nightwatch-quake',a,1.56,{p:xy(e.src),radius:P.heroBudget.rules.nightwatchQuakeRadius,fullTail:true});
  }
  if(a.ally&&kind==='ult'&&a.id==='blossom')
   ink('blossom-sleep',a,1.16,{p:xy(e.src),anchor:()=>xy(a),active:()=>a.hp>0},at);
  if(a.ally&&kind==='ult'&&a.id==='druid')
   ink('druid-vines-release',a,.81,{p:xy(e.src),anchor:()=>xy(a),active:()=>a.hp>0},at);
  if(a.ally&&['cleric','paladin'].includes(a.id)&&['skill','ult'].includes(kind))
   ink(a.id+(kind==='ult'?'-release-group':'-release-single'),a,kind==='ult'?.75:.48,{
    p:xy(e.src),anchor:()=>xy(a),active:()=>a.hp>0,dir:-Math.sign(a.facingY)||1
   },at+(kind==='ult'?.25:.14));
  if(a.ally&&a.id==='axeman'&&kind==='skill')ink('axe-windup',a,.43,{anchor:()=>xy(a),active:()=>a.hp>0&&Math.max(a.stun||0,a.frozen||0,a.sleep||0)<=b.time},at+.025);
  if(a.ally&&a.id==='ember'&&kind==='skill')ink('ember-orb-cast',a,.52,{p:xy(e.src)},at+.09);
  if(a.ally&&a.id==='gunslinger'&&['skill','ult'].includes(kind)){
   const aim=kind==='ult';
   const muzzle=()=>{
    if(!aim)return xy(a);
    const sprite=document.querySelector('#u'+a.key+' .motion-frame');
    return sprite?.dataset.motion==='charge'?PaperNormalShot.point(sprite,board,sprite.dataset.sheet==='cast-frames'?(sniperAimMuzzles[Number(sprite.dataset.cell)]||sniperScopeMuzzle):sniperScopeMuzzle):chest(xy(a),a);
   };
   ink(aim?'gunslinger-sniper':'gunslinger-silver',a,P.heroBudget.gunslinger.charge[kind],{
    anchor:muzzle,active:()=>a.hp>0&&Math.max(a.stun||0,a.frozen||0,a.sleep||0)<=b.time
   },at);
  }
  return;
 }
 if(kind==='hit'&&action==='ult'&&!e.projectileResolved&&a.id==='hunter'){
  const key=e.cast+':'+q.key, n=strikes.get(key)||0;strikes.set(key,n+1);startAt+=Math.min(n,3)*.075;
 }
 const projectile=['hit','rumMiss'].includes(kind)&&travel,from=chest(xy(e.src),a),toward=chest(where,q);
 const material=projectile&&(anchor||!still&&skillProjectile(a,action,missile))?missile.weapon:null;
 const override=(a.ally?H[a.id]:P.enemies.cards[a.id])?.projectileSpeed;
 const shotTiming=material?PaperProjectileSpeed.sample(material,e.src,e.dst,{cast:e.cast,source:(a.ally?'hero:':'enemy:')+a.id+':'+a.key,override,reduced:still}):null;
 const flight=shotTiming?.seconds??(projectile&&!still?PM.flight(action):0);
 if(kind==='hit'&&flight>0){
  strikes.set(impactKey,startAt+flight);
  if(strikes.size>384)strikes.delete(strikes.keys().next().value);
 }
 if(projectile)scheduled.push({at:startAt,draw:t=>{
  const source=document.getElementById('u'+a.key);
  const pic=source?.querySelector('.actor > img');
  let shot=null;
  if(anchor&&pic){
   // Use the visible character at release, not the logic coordinates cached at damage resolution.
   // Sample the exact strike cell even if a fast playback tick steps past its boundary.
   source.style.cssText=unitLoc(a);
   const seq=acting.get(a.key);
   const sniper=a.ally&&a.id==='gunslinger'&&e.ammo==='armor-piercing';
   if(a.ally&&(seq?.type==='basic'||sniper))frame(a,source,pic,t+.0001);
   if(!a.ally)enemyBeat(a,source,t+.0001);
   const sprite=a.ally?(source.querySelector('.motion-frame')||pic):(source.querySelector('.enemy-motion-frame:not([hidden])')||pic);
   const origin=PaperNormalShot.point(sprite,board,sniper&&sprite.dataset.motion==='cast'?sniperReleaseMuzzle:anchor);
   if(!sniper&&!still&&flight>=.08)Stage?.playProjectileTrail({fromPx:boardPtToPx(origin),toPx:boardPtToPx(chest(xy(q),q)),duration:flight,theme:trailTheme(a,action,kind),width:action==='ult'?30:22,startClock:t});
   shot=PaperNormalShot.shoot(board,origin,()=>chest(xy(q),q),anchor,t,flight,still);
   if(a.ally&&a.id==='gunslinger'&&e.fired){
    const to=chest(xy(q),q),heavy=e.ammo==='armor-piercing';
    PaperBattleInk.add(board,{cue:heavy?'gunslinger-muzzle-heavy':'gunslinger-muzzle-silver',id:a.id,p:origin,from:origin,to,
     dir:Math.sign(to[0]-origin[0])||1,key:(e.cast||0)*17,size:bodySize[a.id]||1,t,end:t+(heavy?.32:.22),finish:true});
    if(heavy&&flight>=.08&&!still)PaperBattleInk.add(board,{cue:'gunslinger-heavy-flight',id:a.id,p:origin,from:origin,to,
     toAnchor:()=>chest(xy(q),q),size:bodySize[a.id]||1,key:(e.cast||0)*17,t,end:t+flight,overscan:true});
   }
  }else if(!anchor){
   if(!still&&flight>=.08)Stage?.playProjectileTrail({fromPx:boardPtToPx(from),toPx:boardPtToPx(toward),duration:flight,theme:trailTheme(a,action,kind),width:action==='ult'?30:24,startClock:t});
   shot=PM.shoot(board,fxId,action,from,toward,t,flight);
  }
  if(shot){
   if(e.ammo)shot.node.dataset.ammo=e.ammo;
   shot.node.dataset.source=a.key;shot.node.dataset.target=q.key;
   if(shotTiming){
    shot.node.dataset.speed=shotTiming.speed;
    shot.node.dataset.category=shotTiming.category;
   }
  }
  return shot;
 }});
 if(!owned&&['hit','rumMiss'].includes(kind)&&action&&a.reach<2&&!(a.ally&&['nightwatch','warden'].includes(a.id)&&action==='ult')){
  const slashKey='blade:'+e.cast+':'+e.v;
  if(!scheduled.some(task=>task.key===slashKey))scheduled.push({at:startAt,key:slashKey,draw:t=>PM.slash(board,fxId,action,from,toward,t)});
 }
 const sword=a.ally&&a.id==='cleric'&&kind==='hit'&&action==='leader';
 const bardMend=a.ally&&a.id==='bard'&&['basic','ult'].includes(action)&&['heal','vitals'].includes(kind);
 let arrival=(bardMend&&action==='ult'?at:startAt)+(['hit','rumMiss'].includes(kind)?flight:0)+(sword?1.05*.58:0)+(bardMend?(action==='ult'?.68:.83)*.43:0);
 if(kind==='rumMiss'){
  ink('captain-rum-miss',q,.43,{p:xy(q),anchor:()=>xy(q)},arrival);
  scheduled.push({at:arrival,draw:t=>{Sound?.contact(e,where[0]);return label(board,{...e,amount:L.t('battleMiss'),dst:q},q,t);}});
  return;
 }
 const followsLive=Boolean(anchor&&kind==='hit');
 if(e.delta||e.shieldDelta){
  // Apply vitals in resolution order for each target. A fast second impact
  // must not show HP loss while the earlier shield-breaking shot is in flight.
  // Preserve each cast's motion; only the conflicting impact feedback waits.
  const visible=shown[e.v];
  arrival=Math.max(arrival,visible.vitalsAt??0);
  visible.vitalsAt=arrival;
  const recoilDir=Math.sign(where[0]-xy(e.src)[0])||(q.ally?-1:1);
  scheduled.push({at:arrival,draw:()=>{
   Sound?.contact(e,where[0]);
   visible.hp+=e.delta;
   if(e.shieldDelta){visible.shield=Math.max(0,visible.shield+e.shieldDelta);if(e.shieldDelta>0)visible.shieldPeak=visible.shield}
   if(CF&&(e.delta<0||e.shieldDelta<0)){
    const nextFlash=CF.makeHitFlash(e,arrival,recoilDir,q.max);
    const prevFlash=hitFlashes.get(q.key);
    if(nextFlash&&!(prevFlash?.kind==='stun'&&arrival<prevFlash.until)&&(!prevFlash||nextFlash.kind!=='dot'||arrival>=prevFlash.until||prevFlash.kind==='dot'))hitFlashes.set(q.key,nextFlash);
   }
  }});
 }
 // Enemy contacts use the same resolved time as the visible vitals, including arrow flight.
 // A prevented hit / blocked grant never generates a success cue; original HUD, slash and projectile remain.
 if(!a.ally&&action==='ult'){
  const cue=window.PaperEnemyUltimateInk?.contact(P.enemies.cards[a.id],e);
  if(cue)ink(cue,q,a.big?.80:.53,{p:where,anchor:()=>xy(q)},arrival);
 }
 if(['vitals','shield-expire','sleep-end','burn-end','wounded'].includes(kind))return;
 const lowFX=PM.isGround(fxId,action||'pulse',kind);
 // Hit events can share a target in a multi-shot. Keep the damage labels,
 // but only one target effect per matching cast and target on a tick.
 const cue=owned||a.ally&&a.id==='ember'&&kind==='hit'&&action==='ult'?false:null;
 const signature=(cue||kind)+':'+e.cast+':'+e.v+':'+startAt;
 if(cue!==false&&!(kind==='stun'&&a.id==='frostmage')&&!scheduled.some(task=>task.key===signature))scheduled.push({at:sword?startAt:arrival,key:signature,
  draw:t=>{
   const hitAt=followsLive?xy(q):where;
   return PM.burst(board,fxId,action||'pulse',kind,lowFX?feet(hitAt):chest(hitAt,q),t);
  }});
 if(['heal','hit','revive'].includes(kind))scheduled.push({at:arrival,draw:t=>label(board,followsLive?{...e,dst:q}:e,q,t)});
}
function castName(board,u,kind,at,caption,cast,rank){
 const n=document.createElement('span'),actor=document.getElementById('u'+u.key);
 if(!actor)return null;
 // Per-caster priority: an incidental proc cannot displace an ultimate.
 for(const previous of present){
  if(previous.node.matches('.cast-name[data-actor="'+u.key+'"]')){
   if(previous.end>at&&(previous.node.dataset.cast===String(cast)&&previous.node.dataset.slot===kind||Number(previous.node.dataset.priority)>rank))return null;
   previous.end=at;
   previous.node.remove();
  }
 }
 n.className='cast-name '+kind;
 n.dataset.actor=String(u.key);n.dataset.slot=kind;n.dataset.cast=String(cast);n.dataset.priority=String(rank);n.textContent=caption;board.appendChild(n);
 const dur=kind==='ult'?1.45:rank===1?.9:1.14;
 const follow=()=>{
  // Read after units have been positioned and the paper scale for this frame is final.
  const bounds=board.getBoundingClientRect(),body=actor.querySelector('.life').getBoundingClientRect();
  const top=Math.min(body.top,...Array.from(actor.querySelectorAll('.shield-meter:not([hidden]), em.unit-statuses:not(:empty)'),el=>el.getBoundingClientRect().top));
  const sx=board.clientWidth/(bounds.width||1),sy=board.clientHeight/(bounds.height||1);
  const world=board.closest('.world')?.getBoundingClientRect()||bounds;
  const half=n.offsetWidth/(2*sx),y=Math.max(world.top+n.offsetHeight/sy+2,top-5/sy);
  const x=Math.max(world.left+half+2,Math.min(world.right-half-2,body.left+body.width*.5));
  n.style.left=((x-bounds.left)*sx)+'px';n.style.top=((y-bounds.top)*sy)+'px';
 };
 follow();
 const a=n.animate([{opacity:1,transform:'translate(-50%,-100%)'},{opacity:1,transform:'translate(-50%,-100%)',offset:.74},{opacity:0,transform:'translate(-50%,-100%)'}],{duration:dur*1000,fill:'both'});
 a.pause();a.currentTime=0;
 return {node:n,a,t:at,end:at+dur,follow};
}
function label(board,e,w,at){
 const heal=e.kind==='heal'||e.kind==='revive',n=document.createElement('span');
 n.className='float '+(e.kind==='rumRage'?'rum-rage':heal?'heal':e.kind==='rumMiss'?'rum-miss':'hit')+(e.kind==='hit'&&e.critical&&e.amount>0?' critical':'');n.style.cssText=loc(e.dst);
 n.style.marginLeft=((e.u%3)-1)*12+'px';
 n.textContent=e.kind==='rumRage'?'+'+e.amount+' '+(L.lang()==='en'?'Rage':'怒气'):heal?'+'+e.amount:e.amount||L.t('battleBlock');
 board.appendChild(n);
 const frames=lessMotion.matches?[{opacity:1},{opacity:0}]:[
 {transform:'translate(-50%,-17cqh)',opacity:1},{transform:'translate(-50%,-30cqh)',opacity:0}];
 const a0=n.animate(frames,{duration:640,fill:'both'});a0.pause();a0.currentTime=0;
 return {node:n,a:a0,t:at,end:at+.64};
}
function paint(){
 const pending=[];
 for(const task of scheduled.sort((a,b)=>a.at-b.at)){
  if(task.at>visual){pending.push(task);continue}
  const p=task.draw(task.at);
  if(p){present.push(p);if(endAt!==null&&p.node.dataset.emberFx==='wave')endAt=Math.max(endAt,p.end);}
 }
 scheduled=pending;
 present=present.filter(p=>{if(visual>=p.end){p.a.cancel();p.node.remove();return false}p.a.currentTime=(visual-p.t)*1000;return true});
}
function visuallyStopped(u){return u.hp<=0||u.frozen>b.time||u.stun>b.time||u.sleep>b.time;}
function endCastMotion(u,event){
 const active=acting.get(u.key);
 if(active?.type==='ult')acting.delete(u.key);
 recovering.delete(u.key);
 if(event.interrupted||visuallyStopped(u)||active&&active.type!=='ult')return;
 const layer=document.querySelector('#u'+u.key+' .motion-frame');
 const dir=active?.dir||Number(layer?.dataset.facing)||-Math.sign(u.facingY)||1;
 // When the swordsman remains transparent for the final strike, the recovery
 // starts only when he becomes visible. A new action or movement always wins.
 const at=u.id==='swordsman'?Math.max(event.at,swordGhostUntil.get(u.key)||0):event.at;
 const times=PaperDuo.times(u.id,'ult');if(!times)return;
 // Do not invent another frame: keep the already-authored settle drawing
 // for its own final exposure, without modifying any engine cast/step clock.
 recovering.set(u.key,{at,end:at+times.at(-1)-times.at(-2),dir});
}
function frame(u,el,pic,sample=visual){
 if(visuallyStopped(u)){acting.delete(u.key);recovering.delete(u.key);}
 let seq=acting.get(u.key);
 let pose=seq?PM.pose(seq.type,sample-seq.at):'idle';
 if(seq&&pose==='idle'){acting.delete(u.key);seq=null}
 el.classList.toggle('is-acting',!!seq);
 let layer=el.querySelector('.motion-frame');
 if(!layer){
  layer=document.createElement('span');layer.className='motion-frame';layer.setAttribute('aria-hidden','true');
  layer.style.setProperty('--atlas-ratio',PaperGrid.aspect);
  layer.style.setProperty('--atlas-empty',PaperGrid.empty);
  layer.style.setProperty('--atlas-scale',PaperGrid.factor);
  pic.parentNode.appendChild(layer);
 }
 let dir=seq?seq.dir:Number(layer.dataset.facing||1),drawing=null;
 if(PaperDuo.has(u.id)){
  // Use projected motion on the board, not world X; ignore tiny sideways drift
  // on vertical steps. The same simulation clock drives playback, pause and speed.
  const x=xy(u)[0],track=walkTracks.get(u)||{x:xy(P.pos(u.cell))[0]};
  if(!seq&&u.walk&&!visuallyStopped(u)&&!b.result&&!lessMotion.matches){
   track.start??=sample;
   if(Math.abs(x-track.x)>.04)dir=Math.sign(x-track.x);
   drawing=PaperDuo.frame(u.id,'walk',sample-track.start);
  }else{
   track.start=null;
   if(seq?.type==='basic'){
    drawing=PaperDuo.frame(u.id,'basic',sample-seq.at);
    const im=drawing&&(motionImages.get(drawing.src)||motionSheet(drawing.src));
    if(im?.complete&&!validHeroSheet(drawing,im)){
     const age=sample-seq.at,legacy=drawing?.redraw&&PaperDuo.legacyFrame(u.id,'basic',age);drawing=legacy||{src:'assets/heroes/'+u.id+'-basic.webp',cols:3,rows:1,cell:age<.15?0:age<.30?1:2,pose:age<.15?'ready':age<.30?'windup':'strike'};
    }
   }
   else if(seq){const desired=PaperDuo.frame(u.id,seq.type,sample-seq.at);drawing=castReady(desired);if(!drawing&&desired?.redraw&&(motionImages.get(desired.src)?.complete))drawing=castReady(PaperDuo.legacyFrame(u.id,seq.type,sample-seq.at));}
  }
  track.x=x;walkTracks.set(u,track);
  if(drawing)pose=drawing.pose;
 }
 const spin=u.id==='axeman'&&u.hp>0?u.axeSpin:null,actor=layer.parentElement,still=lessMotion.matches;
 if(u.id==='axeman'){
  el.classList.toggle('is-axe-spinning',Boolean(spin));
  if(spin){
   const angle=(sample-spin.start)*Math.PI*4,side=seq?.dir||Number(layer.dataset.facing)||-Math.sign(u.facingY)||1;
   drawing=castReady(PaperDuo.held(u.id,sample-spin.start,spin.until-sample,still));
   if(drawing){dir=side;pose=drawing.pose;actor.style.removeProperty('--axe-squeeze');actor.style.removeProperty('--axe-lean');}
   else{
    if(!still)dir=Math.cos(angle)>=0?side:-side;
    pose=still||Math.sin(angle)>=-.60?'cast':'charge';
    actor.style.setProperty('--axe-squeeze',String(still?1:.75+.25*Math.abs(Math.cos(angle))));
    actor.style.setProperty('--axe-lean',(still?0:3.8*Math.sin(angle)*side).toFixed(2)+'deg');
   }
  }else{
   actor.style.removeProperty('--axe-squeeze');actor.style.removeProperty('--axe-lean');
  }
 }
 const heldChord=u.id==='bard'&&u.bardChord&&u.hp>0;
 if(u.iceChannel||heldChord){pose='cast';drawing=heldChord?castReady(PaperDuo.held(u.id,sample-u.bardChord.start,u.bardChord.end-sample,still)):null;}
 const heldIce=u.id==='frostmage'&&u.hp>0&&u.iceChannel;
 if(heldIce){
  pose='cast';
  drawing=castReady(PaperDuo.held(u.id,sample-(frostTimes.get(heldIce)??sample),heldIce.end-sample,still))||{src:frostHoldAtlas,cols:4,rows:1,cell:frostPose(heldIce,sample,still)};
 }
 // Frost's natural channel completion has no end event; observe the exit
 // from the previous painted channel. It shares the same authored recovery.
 if(u.id==='frostmage'&&!heldIce&&!seq&&!u.walk&&!visuallyStopped(u)&&
    layer.dataset.sheet==='channel'&&!recovering.has(u.key)){
  endCastMotion(u,{at:sample});
 }
 if(seq||heldIce||heldChord||spin||u.walk||visuallyStopped(u))recovering.delete(u.key);
 let settling=false;const recovery=recovering.get(u.key);
 if(recovery&&sample>=recovery.end)recovering.delete(u.key);
 else if(recovery&&sample>=recovery.at){
  const times=PaperDuo.times(u.id,'ult');
  drawing=castReady(PaperDuo.frame(u.id,'ult',times.at(-2)+.001));
  if(drawing){pose=drawing.pose;dir=recovery.dir;settling=true;}
 }
 const toss=captainThrows.get(u.key),heldToss=u.id==='captain'&&!visuallyStopped(u)&&toss&&sample>=toss.from-1e-8&&sample<toss.until&&(!seq||seq.type!=='skill'||drawing?.cols!==7||drawing.cell===4||drawing?.redraw&&drawing.pose==='skill-cast');
 if(heldToss){pose='cast';if(!drawing?.redraw)drawing={src:captainTossArt,cols:1,rows:1,cell:0};dir=toss.dir;}
 const action=heldToss?'skill':u.iceChannel||spin||heldChord||settling?'ult':seq?.type||(drawing?'walk':'');
 const rainBow=u.id==='hunter'&&action==='ult'&&pose==='cast';const upcast=rainBow&&!drawing;
  const n=upcast?0:(drawing?.cell??poseSlot(u.id,pose,seq?.type)),isBasic=action==='basic';
  const cols=upcast?1:(drawing?.cols??(isBasic?3:PaperGrid.cols)),rows=upcast?1:(drawing?.rows??(isBasic?1:PaperGrid.rows));
  const src=upcast?hunterRainRelease:(drawing?.src||(isBasic?basicAtlas(u.id):atlas(u.id)));
  const cellWidth=drawing?.cellWidth||512;
  layer.style.setProperty('--atlas-ratio',cellWidth+'/320');
  const sheet=heldToss?'rum-throw':heldIce?'channel':rainBow?'rain-release':action==='walk'?'walk':isBasic?'basic':drawing&&['ult','skill'].includes(action)?'cast-frames':'motion';
  if(layer.dataset.motion!==pose||layer.dataset.facing!==String(dir)||layer.dataset.action!==action||layer.dataset.sheet!==sheet||layer.dataset.src!==src||layer.dataset.cell!==String(n)){
  if(layer.dataset.src!==src){
   layer.dataset.src=src;layer.style.backgroundImage='url("'+src+'")';motionSheet(src);
  }
  layer.style.backgroundSize=(100*cols)+'% '+(100*rows)+'%';
  layer.dataset.sheet=sheet;
  layer.dataset.attackMode=u.reach<2?'melee':'ranged';
  layer.dataset.motion=pose;layer.dataset.facing=dir;layer.dataset.action=action;
  layer.dataset.cell=String(n);
  layer.style.backgroundPosition=(cols===1?0:(n%cols)*100/(cols-1))+'% '+(rows===1?0:Math.floor(n/cols)*100/(rows-1))+'%';
  layer.style.setProperty('--facing',dir);
  PaperMotionRig.apply(layer,src,n);
 }
 // Keep a static paper figure until a slow request resolves, without
 // hiding the atlas box used for launch-anchor geometry.
 const image=motionImages.get(layer.dataset.src)||motionSheet(layer.dataset.src);
 const ready=drawing&&PaperDuo.has(u.id)&&['walk','basic','cast-frames'].includes(sheet)?validHeroSheet({cols,rows,cellWidth},image):motionIsReady(image);
 layer.classList.toggle('sheet-pending',!ready);pic.classList.toggle('static-frame',ready);
 // Character scale is fixed to idle. Card enlargement and world VFX are separate.
 // A grounded preparation and forceful forward bellow; preserve the atlas pose and foot anchor.
 if(u.id==='nightwatch'){
  const age=seq&&seq.type==='skill'&&!still&&!drawing?sample-seq.at:-1;
  const lean=age<0?0:age<.53?-7*Math.sin(Math.PI*.5*Math.max(0,age)/.53):age<.72?9*Math.sin(Math.PI*(age-.53)/.38):age<1.15?9*Math.max(0,(1.15-age)/.43):0;
  if(lean)layer.style.setProperty('--recover-lean',(lean*dir).toFixed(2)+'deg');else layer.style.removeProperty('--recover-lean');
 }
 const kin=CF&&seq&&!drawing?.redraw&&!spin&&!heldIce&&!heldChord&&!heldToss&&!still?CF.attackKinetic(seq.type,sample-seq.at,PM.beats[seq.type],CF.profileFor(u),still):null;
 const customLean=u.id==='nightwatch'&&seq?.type==='skill';
 if(kin&&(kin.tx||kin.ty||kin.lean||kin.sx!==1||kin.sy!==1)){
  layer.style.setProperty('--atk-x',kin.tx.toFixed(2)+'%');
  layer.style.setProperty('--atk-y',kin.ty.toFixed(2)+'%');
  if(!customLean)layer.style.setProperty('--atk-lean',kin.lean.toFixed(2)+'deg');else layer.style.removeProperty('--atk-lean');
  layer.style.setProperty('--atk-sx',kin.sx.toFixed(3));
  layer.style.setProperty('--atk-sy',kin.sy.toFixed(3));
 }else{
  layer.style.removeProperty('--atk-x');layer.style.removeProperty('--atk-y');layer.style.removeProperty('--atk-lean');
  layer.style.removeProperty('--atk-sx');layer.style.removeProperty('--atk-sy');
 }
 let smearEl=actor.querySelector('.attack-smear');
 if(kin&&kin.smear>.02&&ready&&!still){
  if(!smearEl){
   smearEl=document.createElement('span');smearEl.className='attack-smear';smearEl.setAttribute('aria-hidden','true');
   smearEl.style.setProperty('--atlas-ratio',PaperGrid.aspect);
   smearEl.style.setProperty('--atlas-empty',PaperGrid.empty);
   smearEl.style.setProperty('--atlas-scale',PaperGrid.factor);
   actor.insertBefore(smearEl,layer);
  }
  smearEl.style.backgroundImage=layer.style.backgroundImage;
  smearEl.style.backgroundSize=layer.style.backgroundSize;
  smearEl.style.backgroundPosition=layer.style.backgroundPosition;
  smearEl.style.setProperty('--facing',dir);
  PaperMotionRig.apply(smearEl,src,n);
  smearEl.style.setProperty('--atk-x',kin.tx.toFixed(2)+'%');
  smearEl.style.setProperty('--atk-y',kin.ty.toFixed(2)+'%');
  smearEl.style.setProperty('--smear-alpha',(kin.smear*.34).toFixed(3));
  smearEl.style.setProperty('--smear-skew',kin.smearSkew.toFixed(2)+'deg');
 }else if(smearEl){smearEl.remove();}

}
function enemyBeat(u,el,sample=visual){
 if(visuallyStopped(u))acting.delete(u.key);
 const seq=acting.get(u.key);
 const age=seq?sample-seq.at:-1;
 const done=seq&&age>=(EM?.duration(u.id,seq.enemyVariant||seq.type)||PM.duration(seq.type))-1e-7;
 if(done)acting.delete(u.key);
 const rush=u.id==='bastion'&&!visuallyStopped(u)&&u.bastionRush;
 // Reuse the authored full-body release drawing during each charge. Turn the actor as
 // well as the shield; the generic enemy sequence otherwise ends mid-ultimate.
 const holdsShield=['dash','pause'].includes(rush?.phase);
 const moon=u.id==='boss'&&!visuallyStopped(u)&&u.bishopMoon;
 const activeSeq=holdsShield||moon?{type:'ult',enemyVariant:'ult',dir:-Math.sign(u.facingY)||seq?.dir||-1}:done?null:seq;
 const sampleAge=holdsShield ? .77 : moon ? .62 : age;
 const pose=activeSeq?.type==='basic'?PM.pose('basic',age):'idle';
 el.dataset.enemyBeat=pose;
 const actor=el.querySelector('.actor');
 if(!actor)return;
 const picture=actor.querySelector('img'),desired=moon?(EM?.channelFrame?.('boss','ult',Math.max(0,sample-moon.start))||EM?.frame(u.id,'ult',.62)):activeSeq&&EM?.frame(u.id,activeSeq.enemyVariant||activeSeq.type,sampleAge);
 let sprite=actor.querySelector('.enemy-motion-frame');
 const image=desired&&enemySheet(desired.src),drawn=desired&&validHeroSheet(desired,image);
 if(drawn){
  if(!sprite){sprite=document.createElement('span');sprite.className='enemy-motion-frame';sprite.setAttribute('aria-hidden','true');actor.append(sprite);}
  sprite.hidden=false;picture.classList.add('enemy-motion-hidden');
  if(sprite.dataset.src!==desired.src){sprite.dataset.src=desired.src;sprite.style.backgroundImage='url("'+desired.src+'")';}
  sprite.dataset.cell=String(desired.cell);sprite.dataset.motion=desired.pose;sprite.dataset.facing=String(activeSeq.dir||-1);
  sprite.style.backgroundSize=desired.cols*100+'% 100%';sprite.style.backgroundPosition=(desired.cell*100/(desired.cols-1))+'% 0';
  const neutral=Math.max(1,desired.neutralHeight||244);
  sprite.style.setProperty('--enemy-atlas-factor',320/neutral);sprite.style.aspectRatio=(desired.cellWidth||512)+'/320';sprite.style.setProperty('--enemy-facing',activeSeq.dir||-1);
 }else{if(sprite)sprite.hidden=true;picture?.classList.remove('enemy-motion-hidden');}
 const kin=CF&&activeSeq&&!drawn&&!lessMotion.matches?CF.attackKinetic(activeSeq.type,age,PM.beats[activeSeq.type],CF.profileFor(u,P.enemies.cards[u.id]),false):null;
 if(kin&&(kin.tx||kin.ty||kin.lean||kin.sx!==1||kin.sy!==1)){
  actor.style.setProperty('--atk-dir',String(activeSeq.dir||-1));
  actor.style.setProperty('--atk-x',kin.tx.toFixed(2)+'%');
  actor.style.setProperty('--atk-y',kin.ty.toFixed(2)+'%');
  actor.style.setProperty('--atk-lean',kin.lean.toFixed(2)+'deg');
  actor.style.setProperty('--atk-sx',kin.sx.toFixed(3));
  actor.style.setProperty('--atk-sy',kin.sy.toFixed(3));
 }else{
  actor.style.removeProperty('--atk-dir');actor.style.removeProperty('--atk-x');actor.style.removeProperty('--atk-y');actor.style.removeProperty('--atk-lean');
  actor.style.removeProperty('--atk-sx');actor.style.removeProperty('--atk-sy');
 }
}
 const witchAnimals=Object.freeze({frog:['青蛙','Frog'],rabbit:['兔子','Rabbit'],sparrow:['麻雀','Sparrow']});
 function syncWitchAnimal(u,el){
  const actor=el.querySelector('.actor'),form=u.hp>0&&u.polymorph>b.time&&witchAnimals[u.animal],prior=el.classList.contains('is-polymorphed');
  let pic=actor?.querySelector('.witch-animal-form');
  if(!form){if(prior){el.classList.remove('is-polymorphed');delete el.dataset.animal;pic?.remove();}return false;}
  if(!actor)return false;
  if(!pic){pic=document.createElement('img');pic.className='witch-animal-form';pic.draggable=false;actor.append(pic);}
  el.classList.add('is-polymorphed');
  if(el.dataset.animal!==u.animal){
   el.dataset.animal=u.animal;pic.src='assets/combat-vfx/witch-'+u.animal+'.webp?v=witch1';pic.alt=form[L.isEn()?1:0];
  }
  const face=-Math.sign(u.facingY)||Number(pic.dataset.facing)||(!u.ally?-1:1);
  pic.dataset.facing=String(face);pic.style.setProperty('--animal-face',String(face));
  const hop=u.walk&&!lessMotion.matches?((1-Math.cos(visual*(u.animal==='frog'?18:22)))*(.75+(u.animal==='sparrow'?.25:1.2))):0;
  pic.style.setProperty('--animal-hop',hop.toFixed(2));
  acting.delete(u.key);recovering.delete(u.key);
  return true;
 }
// Presentation-only: these two states use the same fixed paper figure and sole
// pivot as the combat art. No whole-frame bounds fitting, redraw or gameplay timer.
const paperBodyTracks=new WeakMap();
const displayStunUntil=u=>PaperSkillPreview.stunForDisplay?.(u)??u.stun;
function syncPaperBody(u,el,live,knocked,animal){
 const now=visual,sim=b.time,still=lessMotion.matches;
 const off=!live||u.hp<=0||animal||b.result||el.classList.contains('is-sword-flurrying');
 const stunUntil=displayStunUntil(u),stunned=!off&&stunUntil>Math.max(now,sim)+1e-7;
 const mech=u.summon,shot=el.dataset.mechPose;
 const busy=off||knocked||u.walk||u.frozen>sim||u.sleep>sim||u.iceChannel||u.bardChord||u.swordFlurry||u.axeSpin||
   u.bishopMoon||u.bastionRush||u.bastionSlamCast||acting.has(u.key)||recovering.has(u.key)||
   (u.pose&&u.pose!=='idle'&&u.until>sim)||u.id==='captain'&&(captainThrows.get(u.key)?.until||0)>now||
   (mech&&(u.pending||shot&&shot!=='idle'))||el.dataset.hitFlash;
 const state=stunned?'stun':busy||still?'':mech?'standby':'idle';
 let track=paperBodyTracks.get(el);
 if(!state){if(track){delete el.dataset.bodyMotion;el.style.removeProperty('--paper-roll');el.style.removeProperty('--paper-fold');paperBodyTracks.delete(el);}return;}
 if(!track||track.mode!==state){
  let hash=(u.key+1)*43;for(const char of u.id)hash=(Math.imul(hash,31)+char.charCodeAt(0))>>>0;
  const heavy=el.dataset.size==='boss'||el.dataset.size==='large'||['axeman','paladin','nightwatch'].includes(u.id);
  track={mode:state,start:now,phase:(hash%101)/101,period:(state==='stun'?.91:state==='standby'?1.05:heavy?2.78:2.16)+(hash%19)/60};
  paperBodyTracks.set(el,track);el.dataset.bodyMotion=state;
 }
 const age=Math.max(0,now-track.start),side=(-Math.sign(u.facingY)||(u.ally?1:-1)),
  theta=2*Math.PI*(age/track.period+track.phase),a=Math.sin(theta),w=.5-.5*Math.cos(theta);
 const entry=Math.min(1,age/(stunned?.13:.17));
 // Inhale/settle: shallow forward pitch plus a weight shift, no whole-body
 // Y translation or changing the calibrated scale. Mechanical standby is a
 // tiny regulator pulse, not a biological breath or a competing firing pose.
 let roll,fold;
 if(stunned){
  // Sag, overshoot one side, check the fall, recover part way, repeat. A
  // reapplication extends the status; it never restarts the body's rhythm.
  const envelope=still?1:Math.min(entry,Math.max(0,(stunUntil-now)/.12));
  roll=side*(still?6:2.4+5.7*a+1.4*Math.sin(2*theta+.5))*envelope;
  fold=(still?11:10+10*w)*envelope;
 }else if(mech){roll=.38*a*entry;fold=1.4*(.5+.5*Math.sin(2*theta))*entry;}
 else{roll=side*(1.00*a+.2*Math.sin(2*theta-.4))*entry;fold=(1+6.8*w)*entry;}
 el.style.setProperty('--paper-roll',roll.toFixed(3)+'deg');
 el.style.setProperty('--paper-fold',fold.toFixed(3)+'deg');
}
function sync(){
 for(const u of b.units){
  const el=ensureMech(u);if(!el)continue;const pic=el.querySelector('img');
  el.style.cssText=unitLoc(u);
  const visible=shown[u.key];
  const live=visible.hp>.001;
  const slide=renderPosition(u),knocked=Boolean(live&&slide.sliding);
  el.classList.toggle('is-wind-knocked',knocked);
  if(knocked)el.style.setProperty('--wind-knock-lean',(slide.lean||0).toFixed(2)+'deg');
  el.classList.toggle('dead',!live);el.classList.toggle('moving',u.walk&&live&&!knocked);
  if(CF){
   const flash=hitFlashes.get(u.key);
   if(flash&&visual>=flash.until)hitFlashes.delete(u.key);
   const react=live?CF.hitReaction(hitFlashes.get(u.key),visual,lessMotion.matches):null;
   if(react?.phase)el.dataset.hitFlash=react.phase;else delete el.dataset.hitFlash;
   if(react&&(react.rx||react.ry||react.rlean||react.rsx!==1||react.rsy!==1)){
    el.style.setProperty('--hit-x',react.rx.toFixed(2)+'px');
    el.style.setProperty('--hit-y',react.ry.toFixed(2)+'px');
    el.style.setProperty('--hit-lean',react.rlean.toFixed(2)+'deg');
    el.style.setProperty('--hit-sx',react.rsx.toFixed(3));
    el.style.setProperty('--hit-sy',react.rsy.toFixed(3));
   }else{
    el.style.removeProperty('--hit-x');el.style.removeProperty('--hit-y');el.style.removeProperty('--hit-lean');
    el.style.removeProperty('--hit-sx');el.style.removeProperty('--hit-sy');
   }
  }
  if(u.id==='swordsman')el.classList.toggle('is-sword-flurrying',Boolean(live&&(u.swordFlurry||(!u.walk&&!acting.has(u.key)&&(swordGhostUntil.get(u.key)||0)>visual+1e-8))));
  const animal=syncWitchAnimal(u,el);
  if(!animal){if(u.summon)syncMechArt(u,el,visual);else if(u.ally)frame(u,el,pic);else enemyBeat(u,el);}
  syncPaperBody(u,el,live,knocked,animal);
  const hp=100*Math.max(0,Math.min(1,visible.hp/u.max))+'%';
  el.querySelector('.life i').style.width=hp;
  const shieldBar=el.querySelector('.shield-meter'),hasShield=visible.shield>.001;
  shieldBar.hidden=!hasShield;
  shieldBar.querySelector('i').style.width=hasShield?Math.min(100,100*visible.shield/Math.max(.001,visible.shieldPeak))+'%':'0%';
  shieldBar.setAttribute('aria-valuemax',Math.max(1,Math.ceil(visible.shieldPeak)));
  shieldBar.setAttribute('aria-valuenow',hasShield?Math.ceil(visible.shield):0);
  shieldBar.title=L.t('battleShieldTitle',{now:Math.ceil(visible.shield),peak:Math.ceil(visible.shieldPeak)});
  el.classList.toggle('has-shield',hasShield);
  const stealth=live&&u.ally?P.heroBudget.duo.stealthRate((u.stealthUntil||0)-b.time):0;
  el.classList.toggle('is-stealthy',stealth>0);
  if(stealth>0){const fade=stealth/.6;el.style.setProperty('--stealth-opacity',String(1-.33*fade));el.style.setProperty('--stealth-light',String(1-.36*fade));}
  el.classList.toggle('ember-rim',live&&u.emberRim>visual);
  el.classList.toggle('is-smoldering',live&&u.burnStacks>0);
  el.classList.toggle('has-thorn-aura',live&&u.thorns>b.time);
  el.classList.toggle('has-slow-heal',live&&u.regen>b.time);
  if(!u.ally)el.querySelector('.enemy-rage i').style.width=u.rage+'%';
  syncUnitStatuses(u,el,b.time);
  if(u.ally&&!u.summon){
   const s=document.querySelectorAll('.slot')[u.key];s.querySelector('.life i').style.width=hp;
   s.querySelector('.rage i').style.width=u.rage+'%';s.querySelector('small').textContent=Math.floor(u.rage);s.classList.toggle('down',!live);
   const ultDur=webglUlts.has(u.key)&&Stage?.mode==='webgl'&&!lessMotion.matches?1.08:2;
   const start=ultCards.get(u.key),elapsed=visual-start,shine=elapsed>=0&&elapsed<ultDur;
   s.classList.toggle('ulting',shine);
   s.classList.toggle('is-ult-ready',live&&u.rage>=82&&!shine);
   if(shine){
    const flicker=.63+.37*(.5+.5*Math.cos(elapsed*Math.PI*6));
    s.style.setProperty('--cast-shine',String(flicker));
    const edge=ultDur<1.5?.18:.24;
    const ramp=Math.min(1,elapsed/edge,(ultDur-elapsed)/edge),flip=ramp*ramp*(3-2*ramp);
    s.style.setProperty('--card-flip',180*flip+'deg');
    s.style.setProperty('--ult-card-scale',String(lessMotion.matches?(flip>=.5?1.5:1):1+.5*flip));
    s.classList.toggle('glass-up',flip>=.5);
   }else{
    s.style.removeProperty('--cast-shine');s.style.removeProperty('--card-flip');s.style.removeProperty('--ult-card-scale');
    s.classList.remove('glass-up');ultCards.delete(u.key);webglUlts.delete(u.key);
   }
  }
 }
 const board=A.querySelector('.board');if(board){const caster=b.units.find(u=>u.id==='boss'&&u.hp>0&&u.bishopMoon&&!visuallyStopped(u));
  window.PaperBishopSky?.sync(board,caster?.bishopMoon,visual,{still:lessMotion.matches,low:Stage?.quality==='low'});
  PaperBattleInk.draw(board,visual,lessMotion.matches,Stage?.quality==='low');}
 syncBuildHudVitals();
 document.getElementById('time').textContent=Math.floor(b.time/60)+':'+String(Math.floor(b.time%60)).padStart(2,'0')+(b.time>=45?L.t('battleSuddenDeath'):'');
}
function loop(now){
 if(!b||document.hidden||D.open||paused)return;
 const interval=1000/(Stage?.quality==='low'?30:60);
 if(now-last<interval-.5){tick=requestAnimationFrame(loop);return}
 const dt=Math.min(.15,(now-last)/1000)*speed;
 if(endAt===null){
  carry+=dt;
  while(carry>=.05&&!b.result){
   if(skillPreview&&previewHero&&!previewArmed&&b.time-previewStart>=.45){
    previewArmed=true;
    if(skillPreview.slot==='ult')previewHero.rage=100;
   }
   b.step();b.events.forEach(e=>{feedback(e);if(skillPreview)previewCapture(e);});carry-=.05;
  }
  visual=b.time+carry;
  const ultHold=key=>webglUlts.has(key)&&Stage?.mode==='webgl'&&!lessMotion.matches?1.12:2;
  if(b.result)endAt=Math.max(visual+.63,...present.filter(x=>x.node.dataset.emberFx==='wave').map(x=>x.end),...scheduled.map(x=>Math.max(x.at+.38,x.inkEnd||0)),...PaperBattleInk.endings(A.querySelector('.board'),visual),...[...ultCards].map(([key,at])=>at+ultHold(key)),...[...acting.values()].map(seq=>seq.at+PM.duration(seq.type)),...[...recovering.values()].map(r=>r.end));
 }else visual+=dt;
 paint();sync();for(const prop of present)prop.follow?.();
 Stage?.stepBattleClock(visual,paused,speed);
 last=now;
 if(skillPreview&&(visual>=previewEnd||b.result&&visual>=endAt)){
  paused=true;
  refreshPreviewControls('done');
  return;
 }
 if(endAt===null||visual<endAt){tick=requestAnimationFrame(loop);return}
 const result=P.summarizeFight(b);if(result){result.lead=r.lead;r.reports=[...reports(),result];save()}
 Sound?.cue(b.result==='win'?'victory':'defeat',{gain:.72,gap:.9});
 if(P.win(r,b)){if(D.open)D.close();render()}
 else{Sound?.enter('result');A.querySelector('.scene').insertAdjacentHTML('beforeend','<div class="loss book-dialog-loss" role="region" aria-label="'+L.t('lossAria')+'">'+bookDialogFrame('<h2>'+L.t('lossTitle')+'</h2>'+bookDivider+'<p>'+L.t('lossBody')+'</p>'+bookDialogActions(bookDialogButton('report',L.t('lossReport'),'blue'),bookDialogButton('retry',L.t('lossRetry'))) )+'</div>')}
}
function refreshLocaleUI(){
 const banner=document.querySelector('.balance-trial-banner');
 if(banner&&balanceMode){
  banner.setAttribute('aria-label',L.t('balanceBannerAria'));
  const stEl=banner.querySelector('strong'),links=banner.querySelectorAll('a');
  if(stEl)stEl.textContent=changedBalance?L.t(autoBalance?'balanceAutoApplied':'balanceManualApplied',{n:changedBalance}):selectedBalance.state==='invalid'?L.t('balanceInvalid'):L.t('balanceNone');
  if(links[0])links[0].textContent=L.t('balanceLinkBoard');
  if(links[1])links[1].textContent=L.t('balanceLinkOfficial');
 }
 if(b&&A.querySelector('.battle')){
  const st=P.stages[r.stage],total=P.stages.filter(x=>x.ch===st.ch).length;
  const h2=A.querySelector('.game-header h2'),sub=A.querySelector('.game-header small');
  if(h2)h2.textContent=chapterTitle(st);
  if(sub)sub.textContent=L.stageSubtitle(st,total);
  const sbtn=A.querySelector('.settings-btn');
  if(sbtn){
   sbtn.setAttribute('aria-label',L.t('settingsBtnAria'));sbtn.title=L.t('settingsBtnTitle');
   const lbl=sbtn.querySelector('.settings-label');if(lbl)lbl.textContent=L.t('settingsBtnLabel');
  }
  const prog=A.querySelector('.stage-progress');
  if(prog){
   prog.setAttribute('aria-label',L.t('progressAria'));
   prog.querySelectorAll('.stage-dot').forEach(dot=>{
    const n=Number(dot.dataset.stageN);
    dot.title=stageTip(n,dot.dataset.eventType,st.ch,dot.dataset.bossSlot);dot.setAttribute('aria-label',dot.title);
   });
  }
  const pbtn=A.querySelector('[data-cmd="pause"]');
  if(pbtn)pbtn.textContent=visited?L.t('battleResume'):L.t('battlePause');
  A.querySelectorAll('.roster .slot').forEach(el=>{
   const id=el.dataset.hero;if(!id)return;
   const title=heroName(id);
   el.setAttribute('aria-label',title);
   const bEl=el.querySelector('b');if(bEl)bEl.textContent=title;
  });
  for(const u of b.units){
   const el=document.getElementById('u'+u.key);if(!el)continue;
   const name=u.summon?(u.summon==='guard'?L.t('mechGuard'):L.t('mechTower')):(u.ally?heroName(u.id):enemyTitle(u.id));
   const imgEl=el.querySelector('.actor img');if(imgEl)imgEl.alt=name;
   if(u.summon){
    el.setAttribute('aria-label',name);
    const ml=el.querySelector('.mech-label');if(ml)ml.textContent=name;
   }
   const sm=el.querySelector('.shield-meter');if(sm)sm.setAttribute('aria-label',L.t('battleShieldAria'));
  }
  const loss=A.querySelector('.loss');
  if(loss){
   loss.setAttribute('aria-label',L.t('lossAria'));
   const lh2=loss.querySelector('h2'),lp=loss.querySelector('p'),lrep=loss.querySelector('[data-cmd="report"]'),lret=loss.querySelector('[data-cmd="retry"]');
   if(lh2)lh2.textContent=L.t('lossTitle');
   if(lp)lp.textContent=L.t('lossBody');
   if(lrep)lrep.textContent=L.t('lossReport');
   if(lret)lret.textContent=L.t('lossRetry');
  }
  syncBuildHud();
  sync();
  return;
 }
 if(pendingRun){
  if(A.querySelector('.book-loading'))showLoadingPage(false);
  return;
 }
 if(!r){
  if(bookStage==='tavern')book();
  else if(bookStage==='prologue')prologue();
  else cover();
 }else if(r.phase==='deploy')showStage(false);
 else if(r.phase==='end')render();
 else cards();
 syncBuildHud();
 if(D.open)Stage?.pause();
}
function put(cell){
 if(!selected)return;
 if(P.place(r,selected,cell)){selected=null;render()}
}
function pickDeployHero(id){
 if(!r||r.phase!=='deploy'||A.querySelector('.battle'))return;
 const hero=r.party.find(p=>p.id===id);
 if(!hero)return;
 if(!selected){selected=id;highlight();return}
 if(selected===id){selected=null;highlight();return}
 put(hero.cell);
}
function clickDeployCell(cell){
 if(!r||r.phase!=='deploy'||A.querySelector('.battle'))return;
 const occupant=r.party.find(p=>p.cell===cell);
 if(!selected){if(occupant){selected=occupant.id;highlight()}return}
 if(occupant&&occupant.id===selected){selected=null;highlight();return}
 put(cell);
}
D.addEventListener('change',e=>{if(e.target.id==='report-index'){reportView(+e.target.value);D.querySelector('#report-index')?.focus()}});
A.addEventListener('pointerover',e=>{
 const item=e.target.closest?.('.shop-item:not(:disabled)');
 if(item&&e.pointerType!=='touch'&&!buildPopoverPinned)showBuildPopover(item,false);
});
A.addEventListener('pointerout',e=>{
 const item=e.target.closest?.('.shop-item');
 if(item&&!item.contains(e.relatedTarget)&&!buildPopoverPinned&&activeBuildTarget===item)hideBuildPopover();
});
A.addEventListener('focusin',e=>{
 const item=e.target.closest?.('.shop-item:not(:disabled)');if(item&&!buildPopoverPinned)showBuildPopover(item,false);
});
A.addEventListener('focusout',e=>{
 const item=e.target.closest?.('.shop-item');if(item&&!buildPopoverPinned&&activeBuildTarget===item)hideBuildPopover();
});
document.addEventListener('click',e=>{
 if(buildPopoverPinned&&!e.target.closest?.('#build-hud,#enemy-hud,#build-popover,#resource-hud,.shop-item'))hideBuildPopover();
 if(draggedAt>=0&&performance.now()-draggedAt<120)return;
 const cmd=e.target.closest('[data-cmd]')?.dataset.cmd;if(!cmd)return;
 const [action,id,extra]=cmd.split(':');
 switch(action){
  case 'open-book':startNewFromCover();break;
  case 'confirm-new':if(!r&&bookStage==='cover')beginNewCampaign(true);break;
  case 'continue-game':continueFromCover();break;
  case 'prologue':if(!r){setBookStage('prologue');prologue({flip:'back'})}break;
  case 'enter-tavern':enterTavern();break;
  case 'cover':if(!r){setBookStage('cover');cover()}break;
  case 'focus':focusHero(id);break;
  case 'toggle-pick':togglePick(id);break;
  case 'set-lead':setSquadLead(id);break;
  case 'inspect':if(H[id])popup(info(id,[0,0,0],{previewable:true,lead:squadPicks.includes(id)?squadLeader:null}));break;
  case 'preview-rank':{
   if(!H[id])break;
   const lv=P.heroBudget.level(Number(extra));
   const prevScroll=D.querySelector('.book-dialog-copy')?.scrollTop||0;
   popup(info(id,[lv,lv,lv],{previewable:true,lead:squadPicks.includes(id)?squadLeader:null}));
   const copyEl=D.querySelector('.book-dialog-copy');
   if(copyEl)copyEl.scrollTop=prevScroll;
   D.querySelector('[data-cmd="preview-rank:'+id+':'+lv+'"]')?.focus({preventScroll:true});
   break;
  }
  case 'depart':
  case 'start':departFromTavern();break;
  case 'skip-depart':finishDeparture();break;
  case 'join':{
   const finish=()=>{selected=null;render()};
   if(!r||r.phase!=='recruit')break;
   if(!PaperCampRecruit.join(A,id,()=>{
    if(!P.join(r,id))return false;
    save(); // Resume in deploy even if the browser closes during the walking shot.
    return true;
   },finish)&&P.join(r,id))finish();
   break;
  }
   case 'event-option':if(r?.phase==='event'&&P.chooseEventOption(r,id)){selected=null;render()}break;
   case 'event-continue':if(r?.phase==='event'&&(!id||id===P.stages[r.stage]?.eventId)&&P.completeEvent(r)){selected=null;render()}break;
   case 'shop-item':{
    if(r?.phase!=='event'||r.activeEvent?.type!=='shop')break;
    const item=r.activeEvent.shopItems?.find(x=>String(x.id)===id),button=e.target.closest('.shop-item');
    if(!item||item.sold||item.empty||!button)break;
    if(r.gold<P.shopPrice(r,item)){PaperEventUI.shopFailure(A,id);hideBuildPopover();break}
    if(e.pointerType==='touch'||matchMedia('(pointer:coarse)').matches||e.detail===0){showBuildPopover(button,true);break}
    if(P.buyShopItem(r,id)){hideBuildPopover();shopJustBought=true;render()}
    else PaperEventUI.shopFailure(A,id);
    break;
   }
   case 'shop-confirm':{
    if(r?.phase==='event'&&P.buyShopItem(r,id)){hideBuildPopover();shopJustBought=true;render()}
    else{hideBuildPopover();PaperEventUI.shopFailure(A,id)}
    break;
   }
   case 'shop-leave':if(r?.phase==='event'&&P.leaveShop(r)){selected=null;render()}break;
  case 'choose':if(P.choose(r,+id)){selected=null;render()}break;
  case 'cell':clickDeployCell(+id);break;
  case 'field-hero':pickDeployHero(id);break;
  case 'slot':if(!A.querySelector('.battle'))pickDeployHero(id);break;
  case 'fight':if(r?.phase==='deploy'&&!A.querySelector('.battle')){selected=null;showStage(true)}break;
  case 'pause':paused=!paused;e.target.textContent=paused?L.t('battleResume'):L.t('battlePause');A.querySelector('.battle')?.classList.toggle('is-paused',paused);if(paused){Stage?.pause();cancelAnimationFrame(tick)}else resumeClock();break;
  case 'speed':speed=speed===1?2:speed===2?3:1;e.target.textContent='×'+speed;Stage?.setSpeed(speed);break;
  case 'retry':selected=null;render();break;
  case 'settings':openSettings();break;
  case 'guest-account':guest?.open(D,popup);break;
  case 'stage-quality':{
   if(!Stage||!['high','low'].includes(id))break;
   if(Stage.quality!==id)Stage.setQuality(id);
   try{localStorage.setItem(qualityKey,Stage.quality)}catch{}
   for(const button of D.querySelectorAll('[data-cmd^="stage-quality:"]'))button.setAttribute('aria-pressed',String(button.dataset.cmd==='stage-quality:'+Stage.quality));
   break;
  }
  case 'ult-glass':{
   if(!['on','off'].includes(id))break;
   ultStageGlass=id==='on';
   try{localStorage.setItem(ultGlassKey,id)}catch{}
   if(!ultStageGlass){Stage?.cancelTransition?.();webglUlts.clear();}
   for(const button of D.querySelectorAll('[data-cmd^="ult-glass:"]'))button.setAttribute('aria-pressed',String(button.dataset.cmd==='ult-glass:'+id));
   break;
  }
  case 'set-lang':{
   if(!['zh','en'].includes(id))break;
   if(L.lang()!==id){
    L.setLang(id);
    Stage?.preload?.([L.coverAsset()]);
    refreshLocaleUI();
   }
   openSettings();
   D.querySelector('[data-cmd="set-lang:'+L.lang()+'"]')?.focus({preventScroll:true});
   break;
  }
  case 'reroll-cover':if(!r){rollLeads();D.close()}break;
  case 'guide':guide();break;
  case 'report':reportView();break;
  case 'reset':if(r?.phase==='end')confirmDialog(L.t('confirmResetTitle'),L.t('confirmResetBody'),'erase',L.t('confirmResetBtn'));else if(!r){rollLeads();setBookStage('tavern');book({flip:'turn'})}break;
  case 'restart-stage':if(canRestartStage())confirmDialog(L.t('confirmStageRestartTitle'),L.t('confirmStageRestartBody'),'confirm-stage-restart',L.t('confirmStageRestartBtn'));break;
  case 'confirm-stage-restart':{
   if(!canRestartStage()||!D.open||D.dataset.bookDialog!=='confirm')break;
   // r is the stage-entry checkpoint; the live battle owns its own mutable units.
   // Rebuild from r, not the currently wounded actors, and keep the same enemy seed.
   // Restart returns to the deployment phase; only the Fight button starts combat.
   cancelAnimationFrame(tick);visited=false;D.close();selected=null;render();break;
  }
  case 'exit-cover':{
   if(!r)break;
   if(!save()){noticeDialog(L.t('noticeSaveTitle'),L.t('noticeSaveBody'));break}
   D.close();r=null;selected=null;setBookStage('cover');render();break;
  }
  case 'erase':if(r?.phase==='end')beginNewCampaign(false);break;
  case 'close':D.close();break;
 }
});
A.addEventListener('pointerdown',e=>{
 const s=e.target.closest('.slot,.unit-hit');if(!s||A.querySelector('.battle')||e.button!==0)return;
 s.setPointerCapture(e.pointerId);
 drag={id:s.dataset.hero,x:e.clientX,y:e.clientY,p:e.pointerId};
});
// During a drag, the friendly tile can be reached beneath the floating card artwork.
function target(e){return document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.matches('.cell.ally'))}
document.addEventListener('pointermove',e=>{
 if(!drag||drag.p!==e.pointerId)return;
 if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
  selected=drag.id;highlight();
  drag.ghost=new Image();drag.ghost.className='ghost';drag.ghost.src=art(drag.id);document.body.appendChild(drag.ghost);
 }
 if(drag.ghost){drag.ghost.style.cssText='left:'+e.clientX+'px;top:'+e.clientY+'px';drag.focus?.classList.remove('over');drag.focus=target(e);drag.focus?.classList.add('over')}
});
function release(e){
 if(!drag||drag.p!==e.pointerId)return;
 const old=drag;drag=null;old.focus?.classList.remove('over');old.ghost?.remove();
 if(!old.ghost)return;
 draggedAt=performance.now();
 const c=target(e),p=r?.party.find(q=>q.id===old.id);
 if(e.type==='pointerup'&&c&&p&&+c.dataset.cell!==p.cell){selected=old.id;put(+c.dataset.cell)}
 else{selected=null;highlight()}
}
document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release);
document.addEventListener('error',e=>{
 const el=e.target;if(el.tagName!=='IMG'||!el.src.includes('/heroes/'))return;
 el.alt=heroName(el.src.split('/').pop().split('-')[0]);el.classList.add('draft')
},true);
A.addEventListener('pointerover',e=>{
 if(e.target.closest?.('.tavern-hotspot:not(.is-departing)'))Stage?.setPopupHover('tavern-bldg',true);
 if(e.target.closest?.('.book-cover .cover-outside'))Stage?.setWaxHalo({hover:true});
});
A.addEventListener('pointerout',e=>{
 const hot=e.target.closest?.('.tavern-hotspot:not(.is-departing)');
 if(hot&&!hot.contains(e.relatedTarget))Stage?.setPopupHover('tavern-bldg',false);
 const cov=e.target.closest?.('.book-cover .cover-outside');
 if(cov&&!cov.contains(e.relatedTarget))Stage?.setWaxHalo({hover:false});
 const sl=e.target.closest?.('.scene .slot');
 if(sl&&!sl.contains(e.relatedTarget)){sl.style.removeProperty('--tilt-x');sl.style.removeProperty('--tilt-y');sl.style.removeProperty('--sheen-x')}
});
A.addEventListener('pointermove',e=>{
 if(drag||lessMotion.matches)return;
 const sl=e.target.closest?.('.scene .slot:not(.ulting)');
 if(!sl)return;
 const br=sl.getBoundingClientRect();
 if(br.width<20||br.height<20)return;
 const nx=((e.clientX-br.left)/br.width-.5)*2;
 const ny=((e.clientY-br.top)/br.height-.5)*2;
 sl.style.setProperty('--tilt-y',(nx*7.5).toFixed(2)+'deg');
 sl.style.setProperty('--tilt-x',(-ny*6.5).toFixed(2)+'deg');
 sl.style.setProperty('--sheen-x',((nx*.5+.5)*100).toFixed(1)+'%');
},{passive:true});
if(EN)English.observe();
if(skillPreview)installSkillPreview();else render();
