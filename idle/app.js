'use strict';
const P=Paper,A=document.querySelector('#app'),D=document.querySelector('#help');
const balanceOption=new URLSearchParams(location.search).get('balance');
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
 banner.setAttribute('aria-label','数值草稿状态');
 const label=document.createElement('strong');
 label.textContent=changedBalance?(autoBalance?'已自动应用草稿 · ':'草稿试玩 · ')+changedBalance+' 位已调整':state==='invalid'?'草稿无效 · 使用正式数值':'未检测到数值变更 · 使用正式数值';
 banner.append(label);
 for(const [href,text] of [['balance.html','返回数值看板'],['./?balance=official','进入正式版']]){
  const a=document.createElement('a');a.href=href;a.textContent=text;banner.append(a);
 }
 document.body.prepend(banner);
}
const key='paper-dawn/party-v1',drawKey=key+'/lead-offer',squadKey=key+'/squad-draft',stageKey=key+'/book-stage',H=P.heroes;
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
const tavernSpots=Object.freeze([
 {x:54.5,y:55.5,depth:.84,facing:1,z:4,mx:18,my:49,delay:0,dur:3.1},
 {x:67,y:54.5,depth:.84,facing:1,z:4,mx:50,my:48,delay:-1.1,dur:3.5},
 {x:78.5,y:55.5,depth:.84,facing:-1,z:4,mx:82,my:49,delay:-2.2,dur:2.9},
 {x:56.5,y:89,depth:1.0,facing:1,z:7,mx:18,my:91,delay:-.6,dur:3.3},
 {x:69,y:90,depth:1.02,facing:1,z:7,mx:50,my:92,delay:-1.7,dur:3.0},
 {x:81.5,y:89,depth:1.0,facing:-1,z:7,mx:82,my:91,delay:-2.5,dur:3.4}
]);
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
const pedestalWingSvg=s=>'<svg class="pedestal-wing-svg" viewBox="0 0 48 86" preserveAspectRatio="none" fill="none" aria-hidden="true"><defs><linearGradient id="pedWood-'+s+'" x1="0" y1="0" x2="48" y2="86" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5c3f26"/><stop offset=".45" stop-color="#332114"/><stop offset="1" stop-color="#1b110b"/></linearGradient><linearGradient id="pedBrass-'+s+'" x1="0" y1="0" x2="44" y2="80" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f7de9c"/><stop offset=".5" stop-color="#c89a4d"/><stop offset="1" stop-color="#7c5422"/></linearGradient></defs><path d="M48 6 H30 C21 6, 17 13, 16 24 L11 64 C9 75, 4 81, 0 85 H48 Z" fill="url(#pedWood-'+s+')" stroke="#b88d48" stroke-width="1.6"/><path d="M48 11 H31 C24 11, 21 17, 20 26 L15 65 C14 73, 10 78, 6 82 H48" fill="none" stroke="#6f4e28" stroke-width="1.1"/><path d="M46 10 C32 10, 24 17, 22 30 C20 42, 16 56, 8 72 C14 70, 21 64, 24 55 C26 48, 23 43, 19 45 C16 47, 17 51, 20 51" stroke="url(#pedBrass-'+s+')" stroke-width="2.1" stroke-linecap="round"/><path d="M44 21 C34 21, 29 27, 28 36" stroke="#e4bc72" stroke-width="1.4" stroke-linecap="round"/><circle cx="34" cy="14" r="2.2" fill="#f3d68f" stroke="#22140b" stroke-width=".9"/><circle cx="15" cy="76" r="2.4" fill="#dcb368" stroke="#22140b" stroke-width=".9"/></svg>';
const coverBookIconSvg='<svg class="guide-book-icon" viewBox="0 0 28 22" fill="none" aria-hidden="true"><path d="M2 4.5 C6 3, 11 3.5, 14 6 C17 3.5, 22 3, 26 4.5 V18.5 C22 17, 17 17.5, 14 20 C11 17.5, 6 17, 2 18.5 Z" stroke="#3c2313" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 6 V19.5 M5.5 8.5 H11 M5.5 11.8 H11 M5.5 15 H10 M17 8.5 H22.5 M17 11.8 H22.5 M18 15 H22.5" stroke="#5a361d" stroke-width="1.2" stroke-linecap="round"/></svg>';
const coverWatchSvg='<svg class="cover-watch-svg" viewBox="0 0 132 132" fill="none" aria-hidden="true"><defs><linearGradient id="watchRim" x1="16" y1="14" x2="116" y2="118" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2bf"/><stop offset=".35" stop-color="#d7a855"/><stop offset=".7" stop-color="#8c5e22"/><stop offset="1" stop-color="#e8c273"/></linearGradient><radialGradient id="watchGlass" cx="42%" cy="34%" r="64%"><stop offset="0" stop-color="#3a332b"/><stop offset=".55" stop-color="#1d1a1a"/><stop offset="1" stop-color="#0f0d10"/></radialGradient></defs><circle cx="66" cy="64" r="56" stroke="#ffdf8a" stroke-opacity=".42" stroke-width="1.4"/><path d="M26 101 C18 109, 20 120, 29 124 C38 127, 47 121, 46 112" stroke="url(#watchRim)" stroke-width="4.2" stroke-linecap="round"/><circle cx="66" cy="64" r="48" fill="#171311" stroke="url(#watchRim)" stroke-width="5.5"/><circle cx="66" cy="64" r="41" fill="url(#watchGlass)" stroke="#a87c38" stroke-width="1.5"/><circle cx="66" cy="64" r="35" stroke="#c89a4d" stroke-opacity=".55" stroke-width="1" stroke-dasharray="3 4"/><g transform="translate(66 64)"><g class="watch-gears-outer"><g fill="url(#watchRim)" stroke="#23160a" stroke-width=".95"><path d="M-4-27 h8 l1.8 5.4 a21 21 0 0 1 5.2 2.2 l5.2-3 5.6 5.6-3 5.2 a21 21 0 0 1 2.2 5.2 l5.4 1.8 v8 l-5.4 1.8 a21 21 0 0 1-2.2 5.2 l3 5.2-5.6 5.6-5.2-3 a21 21 0 0 1-5.2 2.2 l-1.8 5.4 h-8 l-1.8-5.4 a21 21 0 0 1-5.2-2.2 l-5.2 3-5.6-5.6 3-5.2 a21 21 0 0 1-2.2-5.2 l-5.4-1.8 v-8 l5.4-1.8 a21 21 0 0 1 2.2-5.2 l-3-5.2 5.6-5.6 5.2 3 a21 21 0 0 1 5.2-2.2 Z"/><circle r="15.5" fill="#1b1817" stroke="#e2ba6d" stroke-width="1.4"/></g><path d="M-15 0 H15 M0-15 V15 M-10.6-10.6 L10.6 10.6 M10.6-10.6 L-10.6 10.6" stroke="#c99b4d" stroke-width="2.1"/></g><g class="watch-gears-inner"><path d="M-2.2-10 h4.4 l.9 2.6 a7.5 7.5 0 0 1 2 .8 l2.2-1.3 3.1 3.1-1.3 2.2 a7.5 7.5 0 0 1 .8 2 l2.6.9 v4.4 l-2.6.9 a7.5 7.5 0 0 1-.8 2 l1.3 2.2-3.1 3.1-2.2-1.3 a7.5 7.5 0 0 1-2 .8 l-.9 2.6 h-4.4 l-.9-2.6 a7.5 7.5 0 0 1-2-.8 l-2.2 1.3-3.1-3.1 1.3-2.2 a7.5 7.5 0 0 1-.8-2 l-2.6-.9 v-4.4 l2.6-.9 a7.5 7.5 0 0 1 .8-2 l-1.3-2.2 3.1-3.1 2.2 1.3 a7.5 7.5 0 0 1 2-.8 Z" fill="#f7de9a" stroke="#241509" stroke-width=".9"/><circle r="4.2" fill="#231912" stroke="#f2cf7e" stroke-width="1.2"/></g></g><path d="M35 42 A36 36 0 0 1 82 30" stroke="#fff7d4" stroke-opacity=".35" stroke-width="2.6" stroke-linecap="round"/></svg>';
const coverRibbonSvg='<svg class="cover-ribbon-svg" viewBox="0 0 340 84" fill="none" aria-hidden="true"><defs><linearGradient id="ribGold" x1="20" y1="12" x2="320" y2="70" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c9933c"/><stop offset=".18" stop-color="#f7de99"/><stop offset=".5" stop-color="#fff0bc"/><stop offset=".82" stop-color="#e3b65d"/><stop offset="1" stop-color="#b9812e"/></linearGradient><linearGradient id="ribTail" x1="0" y1="0" x2="0" y2="80" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9b6722"/><stop offset="1" stop-color="#5d390e"/></linearGradient></defs><path d="M12 12 L58 24 L48 56 L6 46 L22 30 Z" fill="url(#ribTail)" stroke="#f5d588" stroke-width="1.4" stroke-linejoin="round"/><path d="M328 12 L282 24 L292 56 L334 46 L318 30 Z" fill="url(#ribTail)" stroke="#f5d588" stroke-width="1.4" stroke-linejoin="round"/><path d="M46 21 C116 40, 224 40, 294 21 L286 64 C220 82, 120 82, 54 64 Z" fill="url(#ribGold)" stroke="#fff3c4" stroke-width="1.8" stroke-linejoin="round"/><path d="M54 27 C120 44, 220 44, 286 27 M59 58 C123 74, 217 74, 281 58" stroke="#8f5d1e" stroke-opacity=".55" stroke-width="1.15" stroke-linecap="round"/></svg>';
const loadingCornerSvg='<svg class="loading-corner-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M2 2 H60 L48 14 H14 V48 L2 60 Z" fill="#8b6935" stroke="#e4c17a" stroke-width="1.6"/><path d="M6 6 H50 L42 14 H14 V42 L6 50 Z" fill="#5e431e" stroke="#b98d48" stroke-width="1"/><circle cx="10" cy="10" r="2.8" fill="#f3d68f" stroke="#241509" stroke-width="1"/><circle cx="42" cy="8" r="2" fill="#e6be72"/><circle cx="8" cy="42" r="2" fill="#e6be72"/></svg>';
const loadingGothicSvg='<svg class="loading-gothic-svg" viewBox="0 0 220 220" fill="none" aria-hidden="true"><path d="M6 216 V46 C6 20, 24 6, 52 6 H216" stroke="#c8a05a" stroke-width="1.6" opacity=".88"/><path d="M14 216 V52 C14 28, 30 14, 56 14 H216" stroke="#9d793e" stroke-width="1" opacity=".75"/><path d="M14 148 C28 96, 66 56, 120 34 C94 58, 72 96, 60 144 C46 112, 28 118, 14 148 Z" stroke="#cfa861" stroke-width="1.25" opacity=".78"/><path d="M54 14 C84 24, 114 44, 140 72 C110 56, 78 52, 46 58" stroke="#cfa861" stroke-width="1.2" opacity=".72"/><g transform="translate(50 50)" stroke="#dfb96e" stroke-width="1.35" opacity=".85"><circle r="24"/><circle r="19" stroke-width=".9" opacity=".7"/><path d="M0-16 C8-16, 10-6, 4-4 C10-2, 16 0, 16 0 C16 8, 6 10, 4 4 C2 10, 0 16, 0 16 C-8 16, -10 6, -4 4 C-10 2, -16 0, -16 0 C-16-8, -6-10, -4-4 C-2-10, 0-16, 0-16 Z"/></g><g transform="translate(106 32)" stroke="#d5ae63" stroke-width="1.15" opacity=".78"><circle r="13"/><path d="M0-9 C5-9,6-3,2-2 C6-1,9 0,9 0 C9 5,3 6,2 2 C1 6,0 9,0 9 C-5 9,-6 3,-2 2 C-6 1,-9 0,-9 0 C-9-5,-3-6,-2-2 C-1-6,0-9,0-9 Z"/></g><g transform="translate(32 106)" stroke="#d5ae63" stroke-width="1.15" opacity=".78"><circle r="13"/><path d="M0-9 C5-9,6-3,2-2 C6-1,9 0,9 0 C9 5,3 6,2 2 C1 6,0 9,0 9 C-5 9,-6 3,-2 2 C-6 1,-9 0,-9 0 C-9-5,-3-6,-2-2 C-1-6,0-9,0-9 Z"/></g></svg>';
const loadingSprigSvg='<svg class="loading-sprig-svg" viewBox="0 0 120 34" fill="none" aria-hidden="true"><path d="M118 17 C92 17, 74 8, 48 13 C30 16, 16 24, 4 19" stroke="#dcb368" stroke-width="1.6" stroke-linecap="round"/><path d="M84 14 C74 5, 58 3, 46 8" stroke="#c89d52" stroke-width="1.2" stroke-linecap="round"/><path d="M58 14 C46 25, 28 28, 14 23" stroke="#c89d52" stroke-width="1.15" stroke-linecap="round"/><g fill="#e6c074"><path d="M102 15 C96 7, 86 5, 79 9 C85 15, 93 18, 102 15Z"/><path d="M76 11 C69 4, 59 3, 52 7 C59 13, 68 15, 76 11Z"/><path d="M62 16 C55 24, 45 27, 38 23 C45 17, 54 14, 62 16Z"/><path d="M40 15 C33 9, 23 9, 16 14 C23 19, 32 19, 40 15Z"/><circle cx="110" cy="12" r="1.8"/><circle cx="10" cy="18" r="1.6"/></g></svg>';
const loadingWaxSvg='<svg class="loading-wax-svg" viewBox="0 0 56 56" fill="none" aria-hidden="true"><defs><radialGradient id="lwOuter" cx="34%" cy="30%" r="70%"><stop offset="0" stop-color="#d44234"/><stop offset=".55" stop-color="#961c18"/><stop offset="1" stop-color="#530b0a"/></radialGradient><radialGradient id="lwInner" cx="42%" cy="38%" r="60%"><stop offset="0" stop-color="#a8241d"/><stop offset="1" stop-color="#610f0e"/></radialGradient></defs><path d="M28 3 C33 2.5,36 6,40 6.5 C44 7,46 11,48.5 13.5 C51.5 16.5,51.5 21,53 25 C54.5 29,52 33,51.5 37 C51 41.5,47.5 44,44.5 47 C41.5 50.5,37 51,33.5 52.5 C29.5 54.5,25 54.5,21 53 C17 51.5,13 50.5,9.8 47.5 C6.5 44.5,5 40.5,3.5 36.5 C1.8 32.5,2.5 27.5,3.8 23.5 C5 19.5,5.8 15,9 12 C12 9.2,16 7.2,20 5.4 C23.5 3.8,24.8 3.2,28 3Z" fill="url(#lwOuter)" stroke="#3d0707" stroke-width="1.4"/><circle cx="28" cy="28" r="18.2" fill="url(#lwInner)" stroke="#df6d5a" stroke-opacity=".7" stroke-width="1.6"/><circle cx="28" cy="28" r="15.5" fill="none" stroke="#420909" stroke-opacity=".65" stroke-width="1"/><path d="M31.5 17.8 A10.6 10.6 0 1 0 31.5 38.2 A8.4 8.4 0 1 1 31.5 17.8 Z" fill="#f5d58c" stroke="#5c130f" stroke-width=".6"/></svg>';
const loadingMoonPhaseSvgs=Object.freeze([
 '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#17141a" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.5 A9.5 9.5 0 0 0 12 21.5 A5.8 9.5 0 0 1 12 2.5 Z" fill="currentColor"/></svg>',
 '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#17141a" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.5 A9.5 9.5 0 0 0 12 21.5 A2.2 9.5 0 0 1 12 2.5 Z" fill="currentColor"/></svg>',
 '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#17141a" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.5 A9.5 9.5 0 0 0 12 21.5 Z" fill="currentColor"/></svg>',
 '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="#fff6cf" stroke-width="1.5"/></svg>',
 '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#17141a" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.5 A9.5 9.5 0 0 1 12 21.5 Z" fill="currentColor"/></svg>',
 '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#17141a" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.5 A9.5 9.5 0 0 1 12 21.5 A2.2 9.5 0 0 0 12 2.5 Z" fill="currentColor"/></svg>',
 '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#17141a" stroke="currentColor" stroke-width="1.5"/><path d="M12 2.5 A9.5 9.5 0 0 1 12 21.5 A5.8 9.5 0 0 0 12 2.5 Z" fill="currentColor"/></svg>'
]);
const loadingLoreTips=Object.freeze([
 '长夜秘闻：每翻过一页残章，戈多雷酒馆的炉火便为同行者多留一分暖意。',
 '长夜秘闻：只有推举为「主将」的英雄会点亮全队主将技，布阵时点队友即可互换站位。',
 '长夜秘闻：每场战斗怒气满百自动绽放大招，留意克制与前排承伤站位。',
 '长夜秘闻：胜出后全队恢复两成生命，阵亡伙伴亦会随书页翻动重返队列。'
]);
let loadingRaf=0;
const demonSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 3.6C3.7 6.5 4.4 9.2 6.3 10.8C5.6 11.9 5.3 13.3 5.6 14.8C6.1 18.2 8.8 20.6 12 20.6C15.2 20.6 17.9 18.2 18.4 14.8C18.7 13.3 18.4 11.9 17.7 10.8C19.6 9.2 20.3 6.5 19.4 3.6C17.8 5.7 16.1 6.9 14.3 7.3C13.6 7.1 12.8 7 12 7C11.2 7 10.4 7.1 9.7 7.3C7.9 6.9 6.2 5.7 4.6 3.6Z"/><path d="M8.1 13.1L11.1 14.4L8.6 15.5Z" fill="#1c0808"/><path d="M15.9 13.1L12.9 14.4L15.4 15.5Z" fill="#1c0808"/><path d="M9.6 17.4L10.8 16.5L12 17.5L13.2 16.5L14.4 17.4" fill="none" stroke="#1c0808" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let departTimers=[],pendingRun=null;
function clearDepartTimers(){departTimers.forEach(t=>clearTimeout(t));departTimers=[];cancelAnimationFrame(loadingRaf);loadingRaf=0;}
const bodySize=PaperSize;
const enemyScaleVars=Object.entries(P.enemies.bodyRatios(bodySize.paladin,bodySize.blossom)).map(([k,v])=>'--enemy-'+k+':'+v).join(';');
const skillNames=(u,k)=>u.ally?H[u.id].moves[k==='ult'?2:1][0]:P.enemies.cards[u.id][k].title;

const enemyArt=u=>P.enemies.cards[u.id].art;
const enemyURL=u=>P.enemies.sprite(P.enemies.cards[u.id]);
const figureStyle=id=>'--hero-size:'+(bodySize[id]||1)+(id==='blossom'?';--hover-lift:6cqh':'');

let r=null,b=null,selected=null,speed=1,paused=false,tick=0,last=0,carry=0,drag=null,draggedAt=-Infinity,visited=false;
const art=(id,pose='idle')=>'assets/heroes/'+id+'-'+pose+'.webp?e1';
const PM=PaperMotion;
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)');
// E atlas, four columns and two rows. Last cell is a transparent gutter.
const artSlots=Object.freeze({ready:0,strike:1,idle:2,'skill-cast':3,charge:4,cast:5,settle:6,'skill-ready':0,'skill-settle':6});
const basicSlots=Object.freeze({ready:0,windup:1,strike:2});
function poseSlot(id,pose,type){
 if(type==='basic'&&Object.hasOwn(basicSlots,pose))return basicSlots[pose];
 if(pose==='skill-windup')return id==='ember'?5:4;
 return artSlots[pose];
}
let visual=0,acting=new Map,scheduled=[],present=[],shown=[],endAt=null,strikes=new Map,ultCards=new Map;
const atlas=id=>'assets/heroes/'+id+'-motion.webp?e1';
const basicAtlas=id=>PaperDuo.frame(id,'basic',0)?.src||'assets/heroes/'+id+'-basic.webp';
const walkAtlas=id=>PaperDuo.frame(id,'walk',0)?.src;
const walkTracks=new WeakMap(), motionImages=new Map(), maxHeroSheets=24;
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
const warmParty=(ids,walk=!lessMotion.matches)=>ids.flatMap(id=>[
 motionSheet(atlas(id)),motionSheet(basicAtlas(id)),...(walk?[motionSheet(walkAtlas(id))]:[])
]).filter(Boolean);
function warmTavern(){
 if(!lessMotion.matches)for(const id of new Set([...squadPicks,focusedHero]))if(id)motionSheet(walkAtlas(id),'low');
}
const warmAtlas=(ids,source)=>ids.map(id=>{const img=new Image;img.decoding='async';img.src=source(id);return img});
const bookPreloaded=warmAtlas(['desk-bg.webp?v=2','book-cover-front.webp?v=2','book-open-shell.webp','spread-forest-art.webp','popup-pine-left.webp','popup-pine-right.webp','tavern-building.webp','spread-tavern-floor.webp','popup-tavern-walls.webp','popup-tavern-bar.webp','tavern-keeper.webp?v=2','loading-book-spread.webp','vista-woods.webp'],f=>'assets/'+f);
if(window.PaperTurn)PaperTurn.preload(['assets/spread-forest-art.webp','assets/tavern-building.webp','assets/spread-tavern-floor.webp','assets/popup-tavern-walls.webp','assets/popup-tavern-bar.webp','assets/loading-book-spread.webp','assets/vista-woods.webp']);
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
 witchdoctor:'「<strong>巫医乌铎</strong>看着吓人，其实最靠谱——敲两下回魂鼓，既能把捣乱的孤魂震懵，还能把累趴的伙计拉回半条命。」',
 tinkerer:'「<strong>巧匠拜伦</strong>简直是戈多雷酒馆的救星！吱呀响的楼梯、漏酒的铜龙头，他敲几颗铆钉就修得比新还牢，说是在练手呢。」',
 stormcaller:'「<strong>飓风术士席岚</strong>一进门，满屋烟味灰尘就被清风卷个干净，省了我不少打扫工夫——可千万别惹她在酒架边生气！」'
});
const img=(id,pose='idle')=>'<img alt="" draggable="false" '+(pose==='idle'?'class="hero-art'+(id==='blossom'?' flying':'')+'" style="'+figureStyle(id)+'" ':'')+'src="'+art(id,pose)+'">';
const btn=(cmd,text,c='')=>'<button type="button" class="'+c+'" data-cmd="'+cmd+'">'+text+'</button>';
function save(){try{if(r)storyLocal.setItem(key,JSON.stringify(r));else storyLocal.removeItem(key)}catch{}}
try{let a=JSON.parse(storyLocal.getItem(key));if(a&&P.migrate)a=P.migrate(a);if(a&&H[a.lead]&&a.party.every(p=>H[p.id])&&P.stages[a.stage]){r=a;selected=null}}catch{}
if(!r){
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
const settingsBtn=()=>'<button type="button" class="plain settings-btn" data-cmd="settings" aria-label="设置" title="设置（玩法与退出）">'+settingsCornerSvg+'<span class="settings-face">'+gearSvg+'<span class="settings-label">设置</span></span></button>';
const header=(title,subtitle,extra='')=>'<header class="game-header"><div class="header-core"><div class="header-sub-wrap"><span class="header-vine vine-l" aria-hidden="true">'+headerVineSvg('l')+'</span><small>'+subtitle+'</small><span class="header-vine vine-r" aria-hidden="true">'+headerVineSvg('r')+'</span></div><div class="header-banner"><span class="banner-tail tail-l" aria-hidden="true"></span><span class="banner-tail tail-r" aria-hidden="true"></span><div class="header-banner-plate"><span class="swirl-l" aria-hidden="true">'+titleSwirlSvg+'</span><h2>'+title+'</h2><span class="swirl-r" aria-hidden="true">'+titleSwirlSvg+'</span></div></div>'+(extra?'<div class="header-progress-cradle"><span class="curl-l" aria-hidden="true">'+progressCurlSvg+'</span>'+extra+'<span class="curl-r" aria-hidden="true">'+progressCurlSvg+'</span></div>':'')+'</div>'+settingsBtn()+'</header>';
function stageProgress(st){
 const list=P.stages.filter(x=>x.ch===st.ch),total=list.length,win=3;
 const hasMoreLeft=st.n>win+1,hasMoreRight=st.n+win<total;
 const firstCol=Math.max(0,win-(st.n-1)),lastCol=Math.min(win*2,win+(total-st.n));
 const trackLeft=hasMoreLeft?0:((firstCol+.5)/(win*2+1))*100;
 const trackRight=hasMoreRight?100:((lastCol+.5)/(win*2+1))*100;
 const trackW=Math.max(0,trackRight-trackLeft);
 const fillPct=trackW>0?Math.max(0,Math.min(100,((50-trackLeft)/trackW)*100)):0;
 const slots=[];
 for(let d=-win;d<=win;d++){
  const targetN=st.n+d,dist=Math.abs(d);
  if(targetN<1||targetN>total){
   slots.push('<span class="stage-slot is-empty" aria-hidden="true"></span>');
   continue;
  }
  const x=list[targetN-1];
  const cls='stage-dot dist-'+dist+(x.n<st.n?' done':x.n===st.n?' now':'')+(x.boss?' is-boss':'');
  const tip='第 '+x.n+' 关'+(x.boss?' · 首领战':'');
  slots.push('<span class="stage-slot"><span class="'+cls+'" data-stage-n="'+x.n+'" title="'+tip+'"'+(x.n===st.n?' aria-current="step"':'')+'>'+(x.boss?demonSvg:'')+'</span></span>');
 }
 const cls='stage-progress'+(hasMoreLeft?' has-more-left':'')+(hasMoreRight?' has-more-right':'');
 return '<div class="'+cls+'" role="progressbar" aria-label="本章关卡进度" aria-valuemin="1" aria-valuemax="'+total+'" aria-valuenow="'+st.n+'">'+
  '<span class="progress-track" aria-hidden="true" style="left:'+trackLeft.toFixed(3)+'%;width:'+trackW.toFixed(3)+'%"><i style="width:'+fillPct.toFixed(3)+'%"></i></span>'+
  '<span class="progress-dots">'+slots.join('')+'</span></div>';
}
A.addEventListener('error',e=>{
 const el=e.target,src=el.dataset?.fallback;if(!src)return;
 delete el.dataset.fallback;el.src=src;
},true);
const paperCard=(id,turn=false)=>turn?PaperPortrait.battle(id):'<span class="card-face">'+PaperPortrait.miniature(id)+'</span>';
const bookmark=(id,cmd,meta='',c='')=>'<button data-cmd="'+cmd+':'+id+'" data-hero="'+id+'" class="bookmark '+c+'" aria-label="'+H[id].title+'">'+paperCard(id,cmd==='slot')+meta+'</button>';
const HERO_SKILL_CAP=P.skillCap;
const escapeSkillText=value=>String(value??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function skillUi(id,slot,level){
 // Use the same effect description as the combat rules, at the exact level
 // inspected or offered. Do not present design budgets as dealt damage.
 const detail=P.heroBudget?.describe?.(id,slot,level);
 return escapeSkillText(detail?.mechanic||'当前技能说明暂不可用。');
}
function info(id,skills=[0,0,0]){
 const h=H[id],memo=keeperQuotes[id]?'<p class="keeper-memo"><small>戈多雷闲话</small>'+keeperQuotes[id]+'</p>':'';
 const stats=balanceMode?'<p>试玩基础数值 · 生命 '+h.hp+' · 攻击 '+h.power+' · 射程 '+(id==='gunslinger'&&h.reach===P.fullBoardReach?'全场':h.reach)+' · 间隔 '+Number((h.delay*P.attackIntervalScale).toFixed(4))+' 秒</p>':'';
 return '<small>'+h.role+'</small><h1>'+h.title+'</h1><h3>'+h.name+'</h3>'+stats+memo+'<p class="leader">主将 · '+h.leader+'</p><p>普攻 · '+h.basic+'　对一个敌人造成 100% 攻击力伤害，不含被动和其他增益。</p>'+h.moves.map(([title],i)=>{
  const level=skills[i]??0;
  return '<details><summary>'+P.tracks[i]+' · '+title+'　Lv.'+level+' / '+HERO_SKILL_CAP+(level===HERO_SKILL_CAP?' · 质变':'')+'</summary><p>'+skillUi(id,i,level)+'</p></details>';
 }).join('');
}
function tavernSignMarkup(showSub=true){
 return '<span class="tavern-hanging-sign" aria-hidden="true">'+signBracketSvg+
 '<span class="hanging-sign-sway"><span class="hanging-sign-board"><i class="sign-rivet r1"></i><i class="sign-rivet r2"></i><i class="sign-rivet r3"></i><i class="sign-rivet r4"></i>'+
 '<span class="sign-inner"><strong>戈多雷酒馆</strong>'+(showSub?'<small>点击推门步入</small>':'')+'</span></span></span></span>';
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
  :'<button type="button" class="tavern-hotspot" data-cmd="enter-tavern" aria-label="点击黑暗森林中的立体折纸戈多雷酒馆，翻页推门步入酒馆">'+tavernBody+'</button>';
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
 '<img class="cover-front-img" src="assets/book-cover-front.webp?v=2" alt="折昼残章封面" draggable="false">'+
 '<button type="button" class="wax-seal-hit" data-cmd="open-book" aria-label="点击火漆印章，翻开书页开始游戏"><span class="wax-ring" aria-hidden="true"></span></button>'+
 '<button type="button" class="cover-ribbon" data-cmd="open-book" aria-label="点击火漆开始游戏">'+coverRibbonSvg+'<span class="cover-ribbon-text">点击火漆开始游戏</span></button>'+
 '</div><div class="cover-face cover-inside" aria-hidden="true"></div></div>';
}
function coverDeskPropsMarkup(){
 return '<div class="cover-desk-props">'+
 '<span class="desk-candle-glow c-l" aria-hidden="true"></span><span class="desk-candle-glow c-r" aria-hidden="true"></span>'+
 '<button type="button" class="desk-prop-guide" data-cmd="guide" aria-label="查看游戏玩法说明">'+
 '<span class="guide-note-pin" aria-hidden="true"></span>'+
 '<span class="guide-note-head">'+coverBookIconSvg+'<strong>玩法</strong></span>'+
 '<span class="guide-note-lines" aria-hidden="true"><i></i><i></i><i></i><i></i><em class="guide-note-glyph"></em></span>'+
 '</button>'+
 '<button type="button" class="desk-prop-settings" data-cmd="settings" aria-label="打开设置">'+
 '<span class="watch-halo" aria-hidden="true"></span>'+coverWatchSvg+
 '<span class="watch-label">设置</span>'+
 '</button></div>';
}
function cover(){
 clearTimeout(flipTimer);enteringTavern=false;window.PaperTurn?.cancel();
 A.innerHTML='<section class="book-desk book-cover"><div class="desk-bar is-cover-hidden"><div class="bar-group"></div><div class="bar-group bar-right"></div></div>'+
 '<div class="desk-camera cam-cover"><div class="desk-surface" aria-hidden="true"></div>'+
 '<div class="interactive-book is-closed"><div class="book-desk-shadow" aria-hidden="true"></div>'+
 '<div class="book-body"><div class="book-open-base"><img class="book-shell-img" src="assets/book-open-shell.webp" alt="" draggable="false"><div class="book-spread-art spread-forest" aria-hidden="true"></div><div class="book-spine-crease" aria-hidden="true"></div></div>'+
 '<div class="book-diorama is-folded"></div>'+frontCoverMarkup()+'</div></div></div>'+
 coverDeskPropsMarkup()+'</section>';
}
function openBookFromCover(){
 if(r)return;
 setBookStage('prologue');
 const sec=A.querySelector('.book-cover');
 if(!sec||lessMotion.matches){prologue();return}
 clearTimeout(flipTimer);window.PaperTurn?.cancel();enteringTavern=false;
 // Keep the EXACT SAME independent 3D book & desk DOM node: pitch camera from vertical -> horizontal & swing cover 180deg!
 sec.classList.remove('book-cover');
 sec.classList.add('book-prologue','is-book-opening');
 const bar=sec.querySelector('.desk-bar');
 if(bar){bar.classList.remove('is-cover-hidden');bar.innerHTML='<div class="bar-group">'+btn('cover','封面','plain')+btn('guide','玩法','plain')+'</div><div class="bar-group bar-right"></div>'}
 const props=sec.querySelector('.cover-desk-props');
 if(props)props.classList.add('is-fading');
 const dio=sec.querySelector('.book-diorama');
 if(dio)dio.innerHTML=forestDioramaMarkup();
 sec.insertAdjacentHTML('beforeend','<div class="prologue-footer is-hidden"><article class="prologue-story"><small>折 昼 纪 事　·　序 言</small><h3>白昼折断，暗林灯火未熄</h3><p>永夜漫过林地，唯有喧闹的<strong>戈多雷酒馆</strong>炉火尚温。轻触林间立体酒馆或中世纪吊牌，推门招募同行者。</p></article></div>');
 const cam=sec.querySelector('.desk-camera');
 const bk=sec.querySelector('.interactive-book');
 void sec.offsetWidth;
 requestAnimationFrame(()=>{
  cam?.classList.remove('cam-cover');cam?.classList.add('cam-open');
  bk?.classList.remove('is-closed');bk?.classList.add('is-open');
 });
 departTimers.push(setTimeout(()=>{
  dio?.classList.remove('is-folded');
  sec.classList.add('is-revealed','is-ready');
  sec.querySelector('.prologue-footer')?.classList.remove('is-hidden');
 },420));
 departTimers.push(setTimeout(()=>{
  sec.classList.remove('is-book-opening');
  sec.querySelector('.book-front-cover')?.remove();
  props?.remove();
 },1060));
}
function prologue(opts={}){
 clearTimeout(flipTimer);clearDepartTimers();enteringTavern=false;window.PaperTurn?.cancel();
 const flip=!lessMotion.matches&&opts.flip?opts.flip:'';
 const opening=flip==='back';
 A.innerHTML='<section class="book-desk book-prologue'+(opening?' is-opening':' is-ready')+'">'+
 '<div class="desk-bar"><div class="bar-group">'+btn('cover','封面','plain')+btn('guide','玩法','plain')+'</div><div class="bar-group bar-right"></div></div>'+
 '<div class="desk-camera cam-open"><div class="desk-surface" aria-hidden="true"></div>'+
 '<div class="interactive-book is-open"><div class="book-desk-shadow" aria-hidden="true"></div>'+
 '<div class="book-body"><div class="book-open-base"><img class="book-shell-img" src="assets/book-open-shell.webp" alt="" draggable="false"><div class="book-spread-art spread-forest" aria-hidden="true"></div><div class="book-spine-crease" aria-hidden="true"></div></div>'+
 '<div class="book-diorama'+(opening?' is-folded':'')+'">'+forestDioramaMarkup()+'</div></div></div></div>'+
 '<div class="prologue-footer'+(opening?' is-hidden':'')+'"><article class="prologue-story"><small>折 昼 纪 事　·　序 言</small><h3>白昼折断，暗林灯火未熄</h3><p>永夜漫过林地，唯有喧闹的<strong>戈多雷酒馆</strong>炉火尚温。轻触林间立体酒馆或中世纪吊牌，推门招募同行者。</p></article></div></section>';
 if(flip){
  const sec=A.querySelector('.book-prologue'),dio=sec?.querySelector('.book-diorama');
  const unveil=()=>{dio?.classList.remove('is-folded');sec?.classList.remove('is-opening');sec?.classList.add('is-revealed','is-ready');sec?.querySelector('.prologue-footer')?.classList.remove('is-hidden')};
  if(window.PaperTurn)PaperTurn.play(sec,{mode:flip,revealAt:.64,onReveal:unveil});
  else unveil();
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
 const n=squadPicks.length,lead=squadLeader?H[squadLeader].title:'';
 if(n===0)return {text:'待选 0 / 3 位',ready:false};
 if(n<3)return {text:'已选 '+n+' / 3 · 领队 '+lead,ready:false};
 return {text:'3 / 3 齐备 · 点右侧门箭出发',ready:true};
}
function keeperSpeech(freshTurn=false){
 if(focusedHero&&keeperQuotes[focusedHero])return keeperQuotes[focusedHero];
 const n=squadPicks.length,lead=squadLeader?H[squadLeader].title:'';
 if(freshTurn)return '「又来了一批避雨的夜行客！点点他们，听我戈多雷给你唠唠这六位都有什么绝活儿，挑<strong>三位同行者</strong>从右侧出门吧！」';
 if(n===0)return '「欢迎来到<strong>戈多雷酒馆</strong>！长夜漫漫、炉火尚温——点点右侧这六位夜行客听我介绍，选满<strong>三位同行者</strong>便可从右门启程！」';
 if(n===1)return '「<strong>'+lead+'</strong>已应召执灯领队！再点选<strong>两位</strong>同行者，便可从右侧门洞踏入暗林。」';
 if(n===2)return '「已有两位夜行客入列，由<strong>'+lead+'</strong>领队。再择<strong>最后一位</strong>伙伴，整支小队便齐备了。」';
 return '「三人小队已然集结，<strong>'+lead+'</strong>执灯在前！其余三位将留守酒馆——点击右侧门口金色箭头，推门出发吧！」';
}
function heroNoteMarkup(id){
 if(!id||!H[id])return '<div class="bar-note is-empty"><small>戈 多 雷 宾 客 簿</small><p>点击右侧任意英雄立绘听戈多雷介绍并查看技能，通过头顶图标推举领队或加入小队，选满三人后点击右侧金箭出门。</p></div>';
 const h=H[id],isLead=squadLeader===id,isPicked=squadPicks.includes(id);
 const badge=isLead?'<em class="note-badge is-lead">领队</em>':isPicked?'<em class="note-badge is-pick">已入队</em>':'';
 return '<div class="bar-note"><div class="bar-note-head"><div><small>'+h.role+'</small><strong>'+h.title+'</strong><span>'+h.name+'</span>'+badge+'</div>'+btn('inspect:'+id,'技能详情','plain bar-detail-btn')+'</div><p class="bar-note-leader">主将 · '+h.leader+'</p></div>';
}
function tavernFigure(id,idx){
 const h=H[id],s=tavernSpots[idx]||tavernSpots[0];
 const picked=squadPicks.includes(id),lead=squadLeader===id,focused=focusedHero===id,full=squadPicks.length>=3&&!picked;
 const style='--tx:'+s.x+'%;--ty:'+s.y+'%;--mx:'+s.mx+'%;--my:'+s.my+'%;--depth:'+s.depth+';--facing:'+s.facing+';--tz:'+s.z+';--pop-i:'+idx+';--sway-delay:'+s.delay+'s;--sway-dur:'+s.dur+'s;'+figureStyle(id);
 const cls='tavern-hero'+(picked?' picked':'')+(lead?' is-lead':'')+(focused?' focused':'')+(id==='blossom'?' airborne':'');
 return '<div class="'+cls+'" data-hero="'+id+'" style="'+style+'">'+
 '<div class="hero-actions" role="group" aria-label="'+h.title+'操作">'+
 '<button type="button" class="hero-icon-btn icon-lead'+(lead?' active':'')+'" data-cmd="set-lead:'+id+'" aria-label="将'+h.title+'设为领队" title="设为领队" aria-pressed="'+lead+'"'+(full?' disabled':'')+'>'+crownSvg+'</button>'+
 '<button type="button" class="hero-icon-btn icon-pick'+(picked?' active':'')+'" data-cmd="toggle-pick:'+id+'" aria-label="'+(picked?'取消选择':'选择')+h.title+'" title="'+(picked?'取消选择':'选择加入小队')+'" aria-pressed="'+picked+'"'+(full?' disabled':'')+'>'+checkSvg+'</button>'+
 '</div>'+
 '<span class="hero-status-crest" aria-hidden="true">'+(lead?crownSvg:picked?checkSvg:'')+'</span>'+
 '<button type="button" class="tavern-card-btn" data-cmd="focus:'+id+'" aria-pressed="'+(picked||focused)+'" aria-label="查看并选择'+h.title+'（'+h.role+'）">'+
 '<span class="tavern-spot" aria-hidden="true"></span>'+
 '<span class="tavern-standee"><span class="standee-bounce"><span class="standee-sway"><img alt="" draggable="false" class="hero-art'+(id==='blossom'?' flying':'')+'" src="'+art(id,'idle')+'"></span></span></span>'+
 '<span class="tavern-tag"><b>'+h.title+'</b></span>'+
 '</button></div>';
}
function finishDeparture(){
 clearDepartTimers();window.PaperTurn?.cancel();
 if(!pendingRun)return;
 const next=pendingRun;pendingRun=null;
 r=next;selected=null;render();
 if(!lessMotion.matches&&window.PaperTurn){
  const scene=A.querySelector('.scene');
  if(scene)PaperTurn.play(scene,{mode:'arrive'});
 }
}
function collectBattlePreloadUrls(next){
 const st=P.stages[next.stage],urls=new Set(['assets/loading-book-spread.webp']);
 urls.add(st.ch===1?'assets/vista-city-nocturne.webp?grid2':st.ch===2?'assets/vista-throne-ruins.webp?v=1':'assets/vista-woods.webp');
 for(const p of next.party){
  const cache=p.id==='swordsman'?'?proportion2':'';
  urls.add(art(p.id,'idle'));
  urls.add(atlas(p.id));
  urls.add(basicAtlas(p.id));
  const walk=walkAtlas(p.id);if(walk)urls.add(walk);
  urls.add('assets/battle-portraits/'+p.id+'-normal.webp'+cache);
  urls.add('assets/battle-portraits/'+p.id+'-ultimate.webp'+cache);
 }
 try{
  const preview=P.battle(next,{preview:true});
  for(const u of preview.units)if(!u.ally)urls.add(enemyURL(u));
 }catch{}
 return [...urls];
}
function showLoadingPage(){
 if(!pendingRun)return;
 clearDepartTimers();window.PaperTurn?.cancel();
 const next=pendingRun,st=P.stages[next.stage];
 const tip=loadingLoreTips[0];
 const moons=loadingMoonPhaseSvgs.map((svg,i)=>'<span class="loading-moon" data-moon="'+i+'">'+svg+'</span>').join('');
 const fireflies=[[28,58,0],[35,48,.7],[42,64,1.3],[54,54,.4],[63,62,1.8]].map(([x,y,d])=>'<i class="firefly" style="left:'+x+'%;top:'+y+'%;--delay:'+d+'s"></i>').join('');
 A.innerHTML='<section class="book-desk book-loading" aria-busy="true" aria-label="正在翻开残章加载战斗">'+
 '<div class="desk-bar"><div class="bar-group"></div><div class="bar-group bar-right">'+btn('skip-depart','跳过　›','plain')+'</div></div>'+
 '<div class="loading-folio">'+
 '<span class="folio-corner tl" aria-hidden="true">'+loadingCornerSvg+'</span><span class="folio-corner tr" aria-hidden="true">'+loadingCornerSvg+'</span>'+
 '<span class="folio-corner bl" aria-hidden="true">'+loadingCornerSvg+'</span><span class="folio-corner br" aria-hidden="true">'+loadingCornerSvg+'</span>'+
 '<span class="folio-gothic gothic-l" aria-hidden="true">'+loadingGothicSvg+'</span><span class="folio-gothic gothic-r" aria-hidden="true">'+loadingGothicSvg+'</span>'+
 '<header class="loading-brand"><div class="loading-brand-row"><span class="loading-sprig sprig-l" aria-hidden="true">'+loadingSprigSvg+'</span><h1>折昼残章 · 同行之书</h1><span class="loading-sprig sprig-r" aria-hidden="true">'+loadingSprigSvg+'</span></div><small>SHATTERED SOLSTICE</small></header>'+
 '<div class="loading-book-stage"><div class="loading-book-wrap"><img class="loading-book-img" src="assets/loading-book-spread.webp" alt="立体书加载插画" draggable="false"><span class="loading-lantern-glow" aria-hidden="true"></span><div class="loading-fireflies" aria-hidden="true">'+fireflies+'</div></div>'+
 '<div class="loading-progress-wrap"><div class="loading-caption-plate"><span class="loading-status-text">正在翻开残章 · '+st.name+'…… <b class="loading-pct">0%</b></span></div>'+
 '<div class="loading-bar-frame" role="progressbar" aria-label="章节加载进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="loading-bar-fill" style="width:0%"></span><div class="loading-moons" aria-hidden="true">'+moons+'</div></div></div></div>'+
 '<footer class="loading-lore-bar"><span class="loading-wax-seal" aria-hidden="true">'+loadingWaxSvg+'</span><div class="loading-lore-ribbon"><p>'+tip+'</p></div></footer>'+
 '</div></section>';
 const sec=A.querySelector('.book-loading');
 if(!lessMotion.matches&&window.PaperTurn)PaperTurn.play(sec,{mode:'arrive'});
 const urls=collectBattlePreloadUrls(next);
 let loaded=0;const total=Math.max(1,urls.length);
 const markDone=()=>{loaded=Math.min(total,loaded+1)};
 for(const src of urls){
  const im=new Image();im.decoding='async';
  const settle=()=>{im.onload=im.onerror=null;markDone()};
  im.onload=settle;im.onerror=settle;im.src=src;
  if(im.complete)settle();
 }
 const pctEl=sec.querySelector('.loading-pct');
 const fillEl=sec.querySelector('.loading-bar-fill');
 const barEl=sec.querySelector('.loading-bar-frame');
 const moonEls=[...sec.querySelectorAll('.loading-moon')];
 const minDuration=1650,maxWait=3200,startAt=performance.now();
 let finished=false;
 const step=now=>{
  if(!sec.isConnected||!pendingRun||finished)return;
  const elapsed=now-startAt;
  const tFrac=Math.min(1,elapsed/minDuration);
  const eased=1-Math.pow(1-tFrac,2.4);
  const aFrac=elapsed>=maxWait?1:loaded/total;
  const frac=Math.min(eased,.22+.78*aFrac);
  const pct=Math.min(100,Math.round(frac*100));
  if(pctEl)pctEl.textContent=pct+'%';
  if(fillEl)fillEl.style.width=pct+'%';
  if(barEl)barEl.setAttribute('aria-valuenow',String(pct));
  moonEls.forEach((m,i)=>m.classList.toggle('is-lit',pct>=((i+.45)/moonEls.length)*100));
  if(elapsed>=minDuration&&(aFrac>=1||elapsed>=maxWait)){
   finished=true;
   if(pctEl)pctEl.textContent='100%';
   if(fillEl)fillEl.style.width='100%';
   if(barEl)barEl.setAttribute('aria-valuenow','100');
   moonEls.forEach(m=>m.classList.add('is-lit'));
   departTimers.push(setTimeout(finishDeparture,180));
   return;
  }
  loadingRaf=requestAnimationFrame(step);
 };
 loadingRaf=requestAnimationFrame(step);
}
function departFromTavern(){
 if(r||pendingRun||squadPicks.length!==3||!squadLeader||!squadPicks.includes(squadLeader))return;
 const next=P.startSquad(squadLeader,squadPicks,leadOffer);
 if(!next)return;
 if(lessMotion.matches){r=next;selected=null;render();return}
 clearTimeout(flipTimer);clearDepartTimers();window.PaperTurn?.cancel();enteringTavern=false;
 pendingRun=next;
 const trio=next.party.map(p=>p.id);
 const march=distance=>trio.map((id,i)=>{
  const cell=PaperDuo.frame(id,'walk',0);
  const steps=cell
   ?'<span class="depart-walk depart-steps is-waiting" style="background-image:url('+cell.src+');--steps:'+cell.cols+';--ratio:'+PaperGrid.aspect+';--factor:'+PaperGrid.factor+';--empty:'+PaperGrid.empty+'"></span><img class="depart-standby" alt="" draggable="false" src="'+art(id,'idle')+'">'
   :'<span class="depart-walk"><img alt="" draggable="false" src="'+art(id,'idle')+'"></span>';
  return '<span class="depart-hero depart-'+distance+(i===0?' is-lead':'')+(id==='blossom'?' airborne':'')+'" data-hero="'+id+'" style="--i:'+i+';'+figureStyle(id)+'">'+steps+'</span>';
 }).join('');
 const nearMarch=march('near'),farMarch=march('far');
 const trail='<div class="depart-trail" aria-label="三人小队离开戈多雷酒馆踏入暗林">'+nearMarch+farMarch+'</div>';
 A.innerHTML='<section class="book-desk book-prologue book-departure is-ready">'+
 '<div class="desk-bar"><div class="bar-group"></div><div class="bar-group bar-right">'+btn('skip-depart','跳过　›','plain')+'</div></div>'+
 '<div class="desk-camera cam-open"><div class="desk-surface" aria-hidden="true"></div>'+
 '<div class="interactive-book is-open"><div class="book-desk-shadow" aria-hidden="true"></div>'+
 '<div class="book-body"><div class="book-open-base"><img class="book-shell-img" src="assets/book-open-shell.webp" alt="" draggable="false"><div class="book-spread-art spread-forest" aria-hidden="true"></div><div class="book-spine-crease" aria-hidden="true"></div></div>'+
 '<div class="book-diorama">'+forestDioramaMarkup({departing:true,trail})+'</div></div></div></div>'+
 '<div class="depart-caption"><p>门扉敞开，<strong>'+trio.map(id=>H[id].title).join(' · ')+'</strong> 依次步出戈多雷酒馆，踏上通往宫外林地的月夜石径……</p></div></section>';
 const sec=A.querySelector('.book-departure');
 // Match the battle's per-role, non-uniform frame holds on the book's walk.
 sec.querySelectorAll('.depart-steps').forEach(node=>{
  const id=node.parentNode.dataset.hero,times=PaperDuo.times(id,'walk');
  const img=motionSheet(walkAtlas(id)),seconds=times.at(-1);
  const reveal=()=>{if(node.isConnected){node.classList.remove('is-waiting');node.parentNode.querySelector('.depart-standby')?.remove()}};
  if(motionIsReady(img))reveal();else img.addEventListener('load',reveal,{once:true});
  node.animate(times.map((t,k)=>({
   offset:t/seconds,backgroundPosition:(k===times.length-1?0:100*k/(times.length-2))+'% 0',
   easing:'steps(1,end)'
  })),{duration:seconds*1000,iterations:Infinity,delay:-110*Number(node.parentNode.style.getPropertyValue('--i'))});
 });
 if(window.PaperTurn)PaperTurn.play(sec,{mode:'back'});
 departTimers.push(setTimeout(()=>sec?.classList.add('phase-near'),420));
 departTimers.push(setTimeout(()=>sec?.classList.add('phase-far'),1620));
 departTimers.push(setTimeout(()=>{
  sec?.classList.add('phase-flip');
  if(window.PaperTurn)PaperTurn.play(sec,{mode:'to-loading',onDone:showLoadingPage});
  else showLoadingPage();
 },2620));
 departTimers.push(setTimeout(()=>{if(A.querySelector('.book-departure'))showLoadingPage()},3480));
}
function exitArrowMarkup(){
 const ready=squadPicks.length===3&&squadLeader&&squadPicks.includes(squadLeader);
 return '<button type="button" class="tavern-exit-arrow'+(ready?' is-ready':'')+'" data-cmd="depart" aria-label="推门离开戈多雷酒馆，带领小队开启冒险" title="推门出发，开启冒险"'+(ready?'':' hidden disabled')+'>'+
 '<span class="exit-arrow-glow" aria-hidden="true"></span>'+
 '<span class="exit-arrow-badge">'+exitArrowSvg+'</span>'+
 '<span class="exit-arrow-label">推门出发</span></button>';
}
function book(opts={}){
 warmTavern();
 clearTimeout(flipTimer);clearDepartTimers();window.PaperTurn?.cancel();enteringTavern=false;
 const flip=!lessMotion.matches&&opts.flip?opts.flip:'';
 const opening=flip==='open'||flip==='enter';
 const noteHero=focusedHero||squadLeader||null;
 const st=keeperStatus();
 A.innerHTML='<section class="book-desk book-tavern'+(opening?' is-opening':flip==='turn'?' is-turning':' is-ready')+'">'+
 '<div class="desk-bar tavern-topbar"><div class="bar-group">'+btn('cover','封面','plain')+btn('prologue','序章','plain')+btn('guide','玩法','plain')+'</div><div class="bar-group bar-right">'+btn('reset','换一批','plain')+'</div></div>'+
 '<div class="desk-camera cam-open"><div class="desk-surface" aria-hidden="true"></div>'+
 '<div class="interactive-book is-open tavern-book"><div class="book-desk-shadow" aria-hidden="true"></div>'+
 '<div class="book-body"><div class="book-open-base"><img class="book-shell-img" src="assets/book-open-shell.webp" alt="" draggable="false"><div class="book-spread-art spread-tavern-floor" aria-hidden="true"></div><div class="book-spine-crease" aria-hidden="true"></div></div>'+
 '<div class="book-diorama tavern-diorama'+(opening?' is-folded':'')+'">'+
 '<div class="origami-piece origami-tavern-walls" aria-hidden="true"><span class="origami-fold"><img src="assets/popup-tavern-walls.webp" alt="" draggable="false"><span class="hearth-glow"></span><span class="lantern-glow"></span></span></div>'+
 '<div class="tavern-keeper-wrap" aria-hidden="true"><span class="origami-fold"><img class="tavern-keeper-img" src="assets/tavern-keeper.webp?v=2" alt="" draggable="false"></span></div>'+
 '<div class="origami-piece origami-tavern-bar" aria-hidden="true"><span class="origami-fold"><img src="assets/popup-tavern-bar.webp" alt="" draggable="false"></span></div>'+
 '<div class="tavern-cast" role="group" aria-label="戈多雷酒馆六位候选英雄">'+leadOffer.map(tavernFigure).join('')+'</div>'+
 exitArrowMarkup()+
 '<aside class="keeper-bubble" aria-live="polite"><img class="keeper-mini-avatar" src="assets/tavern-keeper.webp?v=2" alt="" draggable="false" aria-hidden="true"><div class="keeper-bubble-body"><div class="keeper-bubble-head"><small>戈多雷酒馆老板 · 戈多雷</small><span class="keeper-status-pill'+(st.ready?' is-ready':'')+'">'+st.text+'</span></div><p class="keeper-quote">'+keeperSpeech(flip==='turn')+'</p></div></aside>'+
 '<div class="bar-note-wrap">'+heroNoteMarkup(noteHero)+'</div>'+
 '</div></div></div></div></section>';
 if(flip){
  const sec=A.querySelector('.book-tavern'),dio=sec?.querySelector('.book-diorama');
  const unveil=()=>{dio?.classList.remove('is-folded');sec?.classList.remove('is-opening','is-turning');sec?.classList.add('is-popped','is-ready')};
  if(window.PaperTurn)PaperTurn.play(sec,{mode:flip,revealAt:flip==='turn'?.58:.66,onReveal:unveil});
  else unveil();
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
  if(pickBtn){pickBtn.classList.toggle('active',picked);pickBtn.setAttribute('aria-pressed',String(picked));pickBtn.setAttribute('aria-label',(picked?'取消选择':'选择')+H[id].title);pickBtn.title=picked?'取消选择':'选择加入小队';pickBtn.disabled=full}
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
function cards(){
 const recruit=r.phase==='recruit',late=P.isLate?P.isLate(r):r.wins===16,st=P.stages[r.stage];
 A.innerHTML='<section class="cards">'+header(recruit?'招募同行者':'拾取残页',recruit?'队 伍　'+r.party.length+' / 5':'胜 利　·　'+st.name+' '+(st.boss?'首领':st.n),stageProgress(st))+'<p>'+(recruit?(late?'新伙伴的三条专属成长均从 Lv.1 起步':'从三位英雄中选择一位加入队伍'):'全队恢复最大生命的 20%　·　选择一份'+(st.boss?'稀有':'')+'赐福')+'</p>'+(!recruit?reportStrip():'')+'<div class="picks">'+r.offer.map((o,i)=>{
  if(recruit){const h=H[o];return btn('join:'+o,img(o)+'<aside><small>'+h.role+'</small><h2>'+h.title+'</h2><p>'+h.name+'</p><b>'+h.moves[2][0]+'</b></aside>','pick')}
  const {id,i:j,lv}=o,team=id==='team',m=team?null:H[id].moves[j],blessing=team?P.blessings[j]:null;
  const capstone=!team&&lv===HERO_SKILL_CAP,tier=P.offerRarity(o),delta=team?P.blessingDelta(j,tier):0;
  const growth=team?blessing.label+' +'+blessingPercent(delta):skillUi(id,j,lv);
  const summary=team?'累计 +'+blessingPercent(P.boostValue(r,j)+delta):
    'Lv.'+lv+' / '+HERO_SKILL_CAP+(capstone?' · 质变':'');
  return btn('choose:'+i,(team?'<img alt="" src="assets/'+blessing.icon+'.webp">':img(id))+'<aside><span class="reward-tier">'+rewardTierLabel[tier]+'</span><small>'+(team?'队伍赐福 · '+blessing.label:H[id].title+' · '+P.tracks[j])+'</small><h2>'+(team?blessing.name:m[0])+'</h2><b>'+summary+'</b><p>'+growth+'</p></aside>','pick reward-'+tier+(capstone?' capstone':''));
 }).join('')+'</div><footer>'+(recruit?'已同行　'+r.party.map(p=>H[p.id].title).join(' · '):'已过 '+r.wins+' / '+P.stages.length+' 关')+'</footer></section>';
}
// Pointed hexagons: one tile per column, three quarters of a tile per row.
const TILE_HEIGHT=20.8,ROW_STEP=TILE_HEIGHT*.75,FIELD_CENTER=87.8;
const xy=u=>[50+(2.5-u.y)*11.4,FIELD_CENTER+(u.x/.87-3)*ROW_STEP];
const depth=u=>Math.round(10+u.x*10);
const unitLoc=u=>{const [x]=xy(u);return loc(u)+';z-index:'+depth(u)+';--sprite-safe:'+Math.max(12,2*Math.min(x,100-x)-1)+'cqw'+(u.ally?';'+figureStyle(u.id):';--board-from-center:'+(x-50)+'cqw')};
const loc=u=>{let [x,y]=xy(u);return 'left:'+x+'%;top:'+y+'%'};
const shieldMeter=u=>'<span class="meter shield-meter" '+(u.shield>0?'':'hidden ')+'role="meter" aria-label="护盾" aria-valuemin="0" aria-valuemax="'+Math.max(1,Math.ceil(u.shield))+'" aria-valuenow="'+Math.ceil(u.shield)+'"><i style="width:'+(u.shield>0?100:0)+'%"></i></span>';
const meter=(cls,value)=>'<span class="meter '+cls+'"><i style="width:'+value+'%"></i></span>';
function scenery(ch){
 if(ch!==1&&ch!==2)return '';
 const theme=ch===1?'city':'palace';
 return '<div class="stage-props" aria-hidden="true">'+['left','right'].map(side=>
  '<img class="prop prop-'+side+'" src="assets/scenery/'+theme+'-'+side+'.webp" alt="" draggable="false" decoding="async">').join('')+'</div>';
}
function field(fight=false){
 warmParty(r.party.map(p=>p.id));
 const st=P.stages[r.stage];b=P.battle(r,{preview:!fight});paused=false;
 visual=0;acting.clear();strikes.clear();ultCards.clear();scheduled=[];present=[];shown=b.units.map(u=>({...u,shieldPeak:u.shield}));endAt=null;
 if(fight||!r.party.some(p=>p.id===selected))selected=null;
 const cells=P.cells.map(c=>{
  const side=c.neutral?'neutral':c.ally?'ally':'enemy';
  const name=c.neutral?'中立地块，不可布阵':(c.ally?'我方':'敌方')+'第'+c.row+'排第'+(1+c.col%4)+'列';
  return '<button class="cell '+side+'" data-cmd="cell:'+c.id+'" data-cell="'+c.id+'" aria-label="'+name+'" style="'+loc(c)+';height:'+TILE_HEIGHT+'%" '+(side==='ally'?'':'disabled')+'></button>';
 }).join('');
 A.innerHTML='<section class="scene ch'+st.ch+(fight?' battle':'')+'">'+header(st.name,'第'+['一','二','三'][st.ch]+'章　·　第 '+st.n+' / '+P.stages.filter(x=>x.ch===st.ch).length+' 关'+(st.boss?'　·　首领战':''),stageProgress(st))+
 '<div class="world"><div class="plate"></div><div class="board" style="'+enemyScaleVars+'">'+(fight?'':cells)+
 b.units.map(u=>'<div id="u'+u.key+'" class="unit '+(u.ally?'friend':'foe')+(u.big?' giant':'')+(u.ally&&u.id==='blossom'?' airborne':'')+'" data-hero="'+u.id+'"'+(u.ally?'':' data-enemy-art="'+enemyArt(u)+'" data-size="'+P.enemies.bodyClass(P.enemies.cards[u.id])+'" data-tier="'+P.enemies.cards[u.id].tier+'"')+' style="'+unitLoc(u)+'"><div class="actor"><img draggable="false" alt="'+(u.ally?H[u.id].title:P.names[u.id])+'" src="'+(u.ally?art(u.id):enemyURL(u))+'"></div>'+(u.ally&&!fight?'<button type="button" class="unit-hit" data-cmd="field-hero:'+u.id+'" data-hero="'+u.id+'" aria-label="选中或交换'+H[u.id].title+'"></button>':'')+meter('life',u.hp/u.max*100)+shieldMeter(u)+(u.ally?'':meter('enemy-rage',u.rage))+'<em class="unit-statuses"></em></div>').join('')+
 '</div>'+scenery(st.ch)+'</div><div class="tray"><div class="controls">'+(fight?btn('pause','暂停','plain')+'<strong id="time">0:00</strong>'+btn('speed','×'+speed,'plain'):'<span id="hint"></span>'+(reports().length?btn('report','战报','plain'):'')+btn('fight','开始战斗','gold'))+'</div><nav class="roster"><div class="roster-pedestal" aria-hidden="true"><span class="pedestal-wing wing-l">'+pedestalWingSvg('l')+'</span><span class="pedestal-body"><i class="pedestal-trim"></i></span><span class="pedestal-wing wing-r">'+pedestalWingSvg('r')+'</span></div>'+r.party.map((p,i)=>bookmark(p.id,'slot','<b>'+H[p.id].title+'</b>'+meter('life',p.hp/P.maxHP(r,p)*100)+meter('rage',b.units[i].rage)+'<small>'+Math.round(b.units[i].rage)+'</small>',(i===0?'lead ':'')+'slot')).join('')+Array.from({length:5-r.party.length},()=>'<div class="empty">◇</div>').join('')+'</nav></div></section>';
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
 if(hint)hint.textContent=p?H[p.id].title+' · 点地块移动 / 点队友交换':'点英雄或卡片选中，再点地块布阵';
}
const stageViews=Object.freeze({battle:field});
function showStage(active=false){
 const type=P.stages[r.stage].eventType;
 const view=stageViews[type];
 if(!view)throw new Error('Unsupported stage event: '+type);
 view(active);
}
function render(opts){
 cancelAnimationFrame(tick);window.PaperTurn?.cancel();b=null;paused=false;save();
 if(!r){if(bookStage==='tavern')book(opts);else if(bookStage==='prologue')prologue(opts);else cover()}else if(r.phase==='deploy')showStage();
 else if(r.phase==='end')A.innerHTML='<section class="cards finale"><small>全 三 章　·　'+P.stages.length+' / '+P.stages.length+'</small><h1>长夜终明</h1><p>最后一页落定，同行者的名字留在晨光里。</p><nav class="roster">'+r.party.map(p=>bookmark(p.id,'bio')).join('')+'</nav>'+reportStrip()+btn('reset','重写旅程','gold')+'</section>';
 else cards();
}
function popup(markup){
 if(!D.open){visited=paused;paused=true}
 D.innerHTML=markup+btn('close','返回','gold');
 if(!D.open)D.showModal();
}
D.onclose=()=>{paused=visited;last=performance.now()};
function reports(){return Array.isArray(r?.reports)?r.reports:[]}
const stat=n=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1}).format(Number(n)||0);
function reportStrip(){
 const z=reports().at(-1);if(!z)return '';
 const rows=z.rows.filter(u=>u.ally), sum=key=>rows.reduce((a,u)=>a+(Number(u[key])||0),0);
 return '<div class="report-strip"><span>我方伤害 <b>'+stat(sum('damage'))+'</b></span><span>治疗 <b>'+stat(sum('healing'))+'</b></span><span>承伤 <b>'+stat(sum('hpLost')+sum('shieldLost'))+'</b></span>'+btn('report','查看战报','plain')+'</div>';
}
function reportView(index=reports().length-1){
 const list=reports(),z=list[index];if(!z||!P.stages[z.stage])return;
 const title=(st,i)=>'第 '+(st.ch+1)+' 章 · '+(st.boss?'首领':('第 '+st.n+' 关'))+' · '+(i.result==='win'?'胜':'败');
 const stage=P.stages[z.stage];
 const options=list.map((q,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+'>第 '+(i+1)+' 场　'+title(P.stages[q.stage]||stage,q)+'</option>').reverse().join('');
 const cell=(a,b='')=>'<td><b>'+stat(a)+'</b>'+b+'</td>';
 const rows=(ally)=>z.rows.filter(q=>q.ally===ally).map(q=>{
  const name=(ally?H[q.id]?.title:P.names[q.id])||'未知';
  return '<tr><th scope="row">'+name+(q.alive?'':'<small>倒地</small>')+'</th>'+cell(q.damage)+cell(q.healing)+cell(q.hpLost+q.shieldLost,'<small>生命 '+stat(q.hpLost)+' · 护盾 '+stat(q.shieldLost)+'</small>')+'</tr>';
 }).join('');
 const render=(i)=>{
  const table=(side,ally)=>'<h3>'+side+'</h3><div class="report-scroll"><table class="report-table"><thead><tr><th scope="col">角色</th><th scope="col">造成伤害</th><th scope="col">有效治疗</th><th scope="col">承受伤害</th></tr></thead><tbody>'+rows(ally)+'</tbody></table></div>';
  return '<section class="report"><h2>战斗数据</h2><label>选择战斗 <select id="report-index">'+options+'</select></label><p>'+title(stage,i)+' · '+stat(i.time)+' 秒</p>'+table('我方',true)+table('敌方',false)+'<p class="report-note">造成伤害计入打掉的护盾，不计过量伤害。治疗只计实际恢复（含复起），不计战后 20% 回复。</p></section>';
 };
 if(D.open)D.innerHTML=render(z)+btn('close','返回','gold');else popup(render(z));
}
function openSettings(){
 const st=r&&P.stages[r.stage]?P.stages[r.stage]:null;
 const sub=st?'当前：第'+['一','二','三'][st.ch]+'章 '+st.name+' · 第 '+st.n+' / '+P.stages.filter(x=>x.ch===st.ch).length+' 关':'折昼残章 · 同行之书';
 const items=[
  btn('guide','玩法说明与队伍详情','plain settings-item'),
  !r?btn('reroll-cover','重抽酒馆六位候选英雄','plain settings-item'):'',
  reports().length?btn('report','查看本局战斗数据','plain settings-item'):'',
  r?btn('reset','重新开始本局（返回酒馆）','plain settings-item'):'',
  r?btn('exit-cover','退出并返回封面书桌','plain settings-item danger'):''
 ].filter(Boolean).join('');
 const links=!r?'<p class="settings-links"><a href="enemy-review.html" target="_blank" rel="noopener">敌人图鉴</a> · <a href="character-art.html" target="_blank" rel="noopener">角色美术资产库</a> · <a href="balance.html" target="_blank" rel="noopener">数值看板</a></p>':'';
 popup('<div class="settings-modal"><h2>设置</h2><p class="settings-sub">'+sub+'</p><div class="settings-list">'+items+'</div>'+links+'</div>');
}
function guide(){
 const intro='<h2>同行之书</h2><p>在戈多雷酒馆从随机刷出的六位英雄中挑选三位组成初始小队，并推举其中一位担任领队（默认首位选中者为领队，仅领队的主将技生效）。选满三人后点击右侧门口金色箭头推门出发。酒馆中未被选中的三位英雄不会出现在后续招募流程。第一章第八关、第二章第六关获胜后再各招一人。每章 15 个小关与 1 场首领战。<a href="enemy-review.html" target="_blank" rel="noopener">查看敌人图鉴</a> · <a href="character-art.html" target="_blank" rel="noopener">角色美术资产库</a>。</p><p>点击场上英雄或下方卡片选中，再点左侧地块移动；选中时点另一位英雄可交换站位，再次点击当前角色可取消选中，也支持直接拖拽布阵。五排共 32 格：左侧 15 格为我方、右侧 15 格为敌方；两处无色地块不可布阵。战斗自动索敌、移动和施法；绿条为生命，金条为怒气：活着时每秒 +'+P.rageBudget.natural+'、普攻 +3、有效受击 +1.5，满 100 后下次可行动自动施放大招。点击战斗书签可暂停查看详情。×1 时，普攻 0.8 秒、小技能 1.2 秒、大招 1.8 秒；普攻 0.30 秒出手，0.80 秒结束；18 位英雄统一五帧普攻，0.67 秒收势；各自有六帧行走动作，精灵花仙用振翅代替步行。英雄出招时原地站定，收招后再追击。<a href="balance.html" target="_blank" rel="noopener">数值看板</a> · <a href="projectile-review.html" target="_blank" rel="noopener">弹道对照</a> · <a href="duo-motion-review.html" target="_blank" rel="noopener" style="color:inherit">对照查看全部英雄的动作</a>。小技能有独立前摇帧。大招期间对应卡牌放大并闪金 2 秒。</p><p>胜利后全队恢复最大生命的 20%，阵亡者复苏。打败第三章首领后直接进入结局，不再选择战利品。每小关布阵时怒气、护盾清零；开场主将技在本场开战时重新触发。失利可重新布阵。'+(autoBalance?'草稿试玩进度独立于正式版；仅改弹速不会重开这套草稿进度。':manualBalance?'草稿数值会保留；此局试玩进度不写入正式存档，重新打开会从头开始。':'每次选择后自动保存至本浏览器。')+'</p>';
 popup(intro+(r?'<h3>队伍加成</h3><p>'+P.blessings.map((b,i)=>b.label+' +'+blessingPercent(P.boostValue(r,i))).join('　')+'</p>'+r.party.map(p=>'<details><summary>'+H[p.id].title+(p.id===r.lead?' · 主将':'')+'</summary>'+info(p.id,p.skills)+'</details>').join(''):''));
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
const skillPaint=Object.freeze({bulwark:'bulwark',quake:'lantern-quake',firewave:'fire-wave',vines:'thorn-vines',sleep:'sleep-mist',healing:'holy-heal'});
const swordFrames=['cleric-verdict-1','cleric-verdict-2','cleric-verdict-3'];
const thornFrames=['druid-thorn-aura-1','druid-thorn-aura-2','druid-thorn-aura-3'];
function authoredBattleCue(a,kind,action,e){
 if(a.id==='ember'&&kind==='burn')return 'ember-smolder';
 if(a.id==='paladin'){
  if(kind==='shield')return e.shieldSource==='paladin-ult'?'paladin-ult':'bulwark';
  if(kind==='ward')return false;
 }
 if(a.id==='nightwatch'){
  if(kind==='shield'&&e.shieldSource==='nightwatch-hit')return false;
  if(kind==='shield'&&e.shieldSource==='nightwatch-act')return 'nightwatch-passive';
  if(kind==='taunt')return action==='leader'?'nightwatch-opening-mark':action==='skill'?'nightwatch-challenge-mark':false;
  if(kind==='hit'&&action==='ult')return 'nightwatch-quake-hit';
  if(kind==='stun'&&action==='ult')return false;
 }
 if(a.id==='druid'){
  if(kind==='root')return 'vines';
  if(kind==='thorns')return 'druid-thorn-aura';
  if(kind==='shield'&&action==='passive')return 'druid-passive';
 }
 if(a.id==='blossom'){
  if(kind==='mark'&&action==='basic')return false; // Arrow flight and shared 易伤 icon are the whole cue.
  if(kind==='weakness'&&action==='skill')return 'blossom-skill';
  if(kind==='sleep'&&action==='ult')return 'sleep';
 }
 if(a.id==='cleric'){
  if(kind==='hit'&&action==='leader')return 'cleric-verdict';
  if(kind==='heal'&&action==='basic')return 'cleric-passive';
  if(['heal','cleanse'].includes(kind)&&action==='skill')return 'cleric-skill';
  if(kind==='regen')return 'healing';
  if(kind==='heal'&&action==='ult')return false; // Low ongoing glow, not ten separate healing bursts.
 }
 return null;
}
const groundCue=new Set(['quake','vines','druid-thorn-aura','nightwatch-quake-hit','sleep','cleric-verdict','healing']);
const visualInk=id=>'url("assets/skill-production/'+id+'.webp?v=frames1")';
function skillLayer(board,type,p,at,{dst=null,width=0,seconds=.55,strip=null,drop=null,track=null}={}){
 const n=document.createElement('span');
 n.className='live-skill-art live-skill-'+type;n.dataset.skillFx=type;n.setAttribute('aria-hidden','true');
 n.style.left=p[0]+'%';n.style.top=p[1]+'%';
 n.style.setProperty('--live-skill-image',visualInk(strip?.[0]||skillPaint[type]||type));
 if(type==='firewave'){
  n.style.height=width+'%';n.style.setProperty('--wave-facing',dst[0]>=p[0]?'1':'-1');
 }
 board.append(n);
 const still=lessMotion.matches;
 const frames=dst?[
  {left:p[0]+'%',top:p[1]+'%',opacity:.96,offset:0},
  {left:(p[0]+dst[0])/2+'%',top:(p[1]+dst[1])/2+'%',opacity:1,offset:.5},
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

const liveStatusSpec=[
 ['stun','眩晕','stun'],['sleep','沉睡','sleep'],['taunt','嘲讽','taunt'],['root','缠绕','root'],
 ['marked','易伤','vulnerable'],['weakness','虚弱','weakness'],['burn','灼烧','burn'],
 ['immune','无敌',''],['brace','减伤',''],['anthem','鼓舞',''],['thorns','荆棘庇护',''],['regen','持续治疗','']
];
function syncUnitStatuses(u,el,t){
 const active=liveStatusSpec.filter(([k])=>k==='burn'
  ? (Number(u.burnStacks)>0||Number(u.burn)>t)
  : Number(u[k])>t);
 const row=el.querySelector('.unit-statuses');
 const signature=active.map(([k])=>k).join(' ');
 if(row.dataset.statuses===signature)return;
 row.dataset.statuses=signature;
 row.setAttribute('aria-label',active.map(([,name])=>name).join('、'));
 row.replaceChildren(...active.map(([key,name,asset])=>{
  const badge=document.createElement(asset?'img':'span');badge.dataset.status=key;badge.title=name;
  if(asset){badge.src='assets/combat-status/polished/icons/'+asset+'.webp';badge.alt=name;badge.draggable=false;}
  else{badge.textContent=name;badge.setAttribute('aria-label',name)}
  return badge;
 }));
}
function feedback(e){
 const a=b.units[e.u],q=b.units[e.v];if(!a||!q)return;
 const el=document.getElementById('u'+q.key),board=el?.parentNode;if(!board)return;
 const fxId=a.ally?a.id:enemyArt(a);
 const {at,action,kind}=e,off=e.delayed||!["basic","skill","ult"].includes(action)?0:PM.release(action);
 const missile=PaperNormalShot.source(a),anchor=action==='basic'?missile:null;
 const travel=Boolean(action!=='leader'&&!e.delayed&&!e.projectileResolved&&(anchor||PM.travel(fxId,action))),where=xy(e.dst);
 const still=lessMotion.matches;
 const chest=([x,y],u)=>[x,y-13*(u.ally?(bodySize[u.id]||1):1)-(u.ally&&u.id==='blossom'?6:0)],feet=([x,y])=>[x,y-.4];
 let startAt=at+(action?off:0);
 if(kind==='fireball'){
  const aim=e.dst,dur=Math.max(.08,Number(e.travel)||.25);
  scheduled.push({at:startAt,draw:t=>{
   const qPos=chest(xy(q),q),origin=chest(xy(e.src),a),source=PaperNormalShot.source(a);
   origin[0]+=qPos[0]>=origin[0]?1.85:-1.85;
   if(!source)return PM.shoot(board,'ember','skill',origin,chest(xy(aim),q),t,dur);
   const shot=PaperNormalShot.shoot(board,origin,()=>chest(xy(q),q),source,t,dur,still);
   shot.node.dataset.spell='fireball';shot.node.dataset.source=String(a.key);shot.node.dataset.target=String(q.key);
   return shot;
  }});
  return;
 }
 if(kind==='firewave'){
  const p=xy(e.src),end=xy(e.dst),worldWidth=Number(e.width)||4;
  const span=Math.abs(xy({x:e.src.x+worldWidth,y:e.src.y})[1]-p[1]);
  scheduled.push({at:startAt,draw:t=>skillLayer(board,'firewave',p,t,{dst:end,width:span,seconds:Math.max(.12,Number(e.travel)||.62)})});
  return;
 }

 if(a.ally&&a.id==='nightwatch'&&kind==='leader'){
  acting.set(a.key,{type:'skill',at,dir:1});
  scheduled.push({at:startAt,draw:t=>skillLayer(board,'nightwatch-leader',chest(xy(a),a),t,{seconds:.8})});
  scheduled.push({at:startAt+.12,draw:t=>castName(board,a,'skill',t,H[a.id].leader.split('｜')[0])});
  return;
 }
 if(a.ally&&kind==='thorns-hit'){
  scheduled.push({at:startAt,draw:t=>skillLayer(board,'druid-thorn-snap',feet(xy(a)),t,{seconds:.35,strip:[thornFrames[1],thornFrames[2],thornFrames[1]],track:()=>feet(xy(a))})});
  return;
 }
 if(['basic','skill','ult'].includes(kind)){
  if(a.ally||kind==='basic')acting.set(a.key,{type:kind,at,dir:xy(e.src)[0]>where[0]?-1:1});
  if(a.ally&&kind==='ult')ultCards.set(a.key,at);
  if(kind==='skill'||kind==='ult')scheduled.push({at:startAt,draw:t=>castName(board,a,kind,t)});
  if(kind==='skill'&&a.ally&&a.id==='nightwatch')scheduled.push({at:startAt,draw:t=>skillLayer(board,'nightwatch-skill',chest(xy(a),a),t,{seconds:.62})});
  if(kind==='ult'&&a.ally&&a.id==='nightwatch')scheduled.push({at:startAt,draw:t=>skillLayer(board,'quake',feet(xy(a)),t,{seconds:.68})});
  return;
 }
 if(kind==='hit'&&action==='ult'&&['gunslinger','hunter'].includes(a.id)){
  const key=e.cast+':'+q.key, n=strikes.get(key)||0;strikes.set(key,n+1);startAt+=Math.min(n,3)*.075;
 }
 const projectile=kind==='hit'&&travel,from=chest(xy(e.src),a),toward=chest(where,q);
 const material=projectile&&(anchor||!still&&skillProjectile(a,action,missile))?missile.weapon:null;
 const override=(a.ally?H[a.id]:P.enemies.cards[a.id])?.projectileSpeed;
 const shotTiming=material?PaperProjectileSpeed.sample(material,e.src,e.dst,{cast:e.cast,source:(a.ally?'hero:':'enemy:')+a.id+':'+a.key,override,reduced:still}):null;
 const flight=shotTiming?.seconds??(projectile&&!still?PM.flight(action):0);
 if(projectile)scheduled.push({at:startAt,draw:t=>{
  const source=document.getElementById('u'+a.key);
  const pic=source?.querySelector('.actor > img');
  let shot=null;
  if(anchor&&pic){
   // Use the visible character at release, not the logic coordinates cached at damage resolution.
   // Sample the exact strike cell even if a fast playback tick steps past its boundary.
   source.style.cssText=unitLoc(a);
   const seq=acting.get(a.key);
   if(a.ally&&seq?.type==='basic')frame(a,source,pic,t+.0001);
   if(!a.ally)enemyBeat(a,source,t+.0001);
   const sprite=a.ally?source.querySelector('.motion-frame'):pic;
   const origin=PaperNormalShot.point(sprite,board,anchor);
   shot=PaperNormalShot.shoot(board,origin,()=>chest(xy(q),q),anchor,t,flight,still);
  }else if(!anchor)shot=PM.shoot(board,fxId,action,from,toward,t,flight);
  if(shot){
   shot.node.dataset.source=a.key;shot.node.dataset.target=q.key;
   if(shotTiming){
    shot.node.dataset.speed=shotTiming.speed;
    shot.node.dataset.category=shotTiming.category;
   }
  }
  return shot;
 }});
 if(kind==='hit'&&action&&a.reach<2&&!(a.ally&&a.id==='nightwatch'&&action==='ult')){
  const slashKey='blade:'+e.cast+':'+e.v;
  if(!scheduled.some(task=>task.key===slashKey))scheduled.push({at:startAt,key:slashKey,draw:t=>PM.slash(board,fxId,action,from,toward,t)});
 }
 const sword=a.ally&&a.id==='cleric'&&kind==='hit'&&action==='leader';
 const arrival=startAt+(kind==='hit'?flight:0)+(sword?2/3:0);
 const followsLive=Boolean(anchor&&kind==='hit');
 if(e.delta||e.shieldDelta)scheduled.push({at:arrival,draw:()=>{
  const visible=shown[e.v];visible.hp+=e.delta;
  if(e.shieldDelta){visible.shield=Math.max(0,visible.shield+e.shieldDelta);if(e.shieldDelta>0)visible.shieldPeak=visible.shield}
 }});
 if(['vitals','shield-expire','sleep-end','burn-end'].includes(kind))return;
 const lowFX=PM.isGround(fxId,action||'pulse',kind);
 // Hit events can share a target in a multi-shot. Keep the damage labels,
 // but only one target effect per matching cast and target on a tick.
 const cue=a.ally?authoredBattleCue(a,kind,action,e):null;
 const signature=(cue||kind)+':'+e.cast+':'+e.v+':'+startAt;
 if(cue!==false&&!(kind==='stun'&&a.id==='frostmage')&&!scheduled.some(task=>task.key===signature))scheduled.push({at:sword?startAt:arrival,key:signature,
  draw:t=>{
   const hitAt=followsLive?xy(q):where;
   if(cue==='cleric-verdict')return skillLayer(board,cue,feet(hitAt),t,{seconds:1,strip:swordFrames,drop:[-28,-14,0],track:()=>feet(xy(q))});
   if(cue==='druid-thorn-aura')return skillLayer(board,cue,feet(hitAt),t,{seconds:.86,strip:[thornFrames[0],thornFrames[1],thornFrames[1]],track:()=>feet(xy(q))});
   if(cue)return skillLayer(board,cue,groundCue.has(cue)?feet(hitAt):chest(hitAt,q),t,{seconds:cue==='ember-smolder'?.7:cue==='healing'?1.04:.55});
   return PM.burst(board,fxId,action||'pulse',kind,lowFX?feet(hitAt):chest(hitAt,q),t);
  }});
 if(['heal','hit','revive'].includes(kind))scheduled.push({at:arrival,draw:t=>label(board,followsLive?{...e,dst:q}:e,q,t)});
}
function castName(board,u,kind,at,caption){
 const n=document.createElement('span'),actor=document.getElementById('u'+u.key);
 if(!actor)return null;
 // Only the latest cast owns the name slot for this actor.
 for(const previous of present){
  if(previous.node.matches('.cast-name[data-actor="'+u.key+'"]')){
   previous.end=at;
   previous.node.remove();
  }
 }
 n.className='cast-name '+kind;
 n.dataset.actor=String(u.key);n.textContent=caption||skillNames(u,kind);board.appendChild(n);
 const dur=kind==='ult'?1.05:.82;
 const follow=()=>{
  // Read after units have been positioned and the paper scale for this frame is final.
  const bounds=board.getBoundingClientRect(),body=actor.querySelector('.life').getBoundingClientRect();
  const top=Math.min(body.top,...Array.from(actor.querySelectorAll('.shield-meter:not([hidden]), em.unit-statuses:not(:empty)'),el=>el.getBoundingClientRect().top));
  const growing=PM.ultScale(kind,visual-at+PM.release(kind))-1;
  n.style.left=(body.left-bounds.left+body.width*.5)+'px';
  n.style.top=(top-bounds.top-7-(lessMotion.matches?0:growing*board.clientHeight*.26))+'px';
 };
 follow();
 const a=n.animate([{opacity:1,transform:'translate(-50%,-100%)'},{opacity:1,transform:'translate(-50%,-100%)',offset:.74},{opacity:0,transform:'translate(-50%,-100%)'}],{duration:dur*1000,fill:'both'});
 a.pause();a.currentTime=0;
 return {node:n,a,t:at,end:at+dur,follow};
}
function label(board,e,w,at){
 const heal=e.kind==='heal'||e.kind==='revive',n=document.createElement('span');
 n.className='float '+(heal?'heal':'hit');n.style.cssText=loc(e.dst);
 n.style.marginLeft=((e.u%3)-1)*12+'px';
 n.textContent=heal?'+'+e.amount:e.amount||'格挡';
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
  const p=task.draw(task.at);if(p)present.push(p);
 }
 scheduled=pending;
 present=present.filter(p=>{if(visual>=p.end){p.a.cancel();p.node.remove();return false}p.a.currentTime=(visual-p.t)*1000;return true});
}
function frame(u,el,pic,sample=visual){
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
  if(!seq&&u.walk&&u.hp>0&&!b.result&&!lessMotion.matches){
   track.start??=sample;
   if(Math.abs(x-track.x)>.04)dir=Math.sign(x-track.x);
   drawing=PaperDuo.frame(u.id,'walk',sample-track.start);
  }else{
   track.start=null;
   if(seq?.type==='basic')drawing=PaperDuo.frame(u.id,'basic',sample-seq.at);
  }
  track.x=x;walkTracks.set(u,track);
  if(drawing)pose=drawing.pose;
 }
 const action=seq?.type||(drawing?'walk':'');
 if(layer.dataset.motion!==pose||layer.dataset.facing!==String(dir)||layer.dataset.action!==action){
  const n=drawing?.cell??poseSlot(u.id,pose,seq?.type),isBasic=action==='basic';
  const cols=drawing?.cols??(isBasic?3:PaperGrid.cols),rows=drawing?.rows??(isBasic?1:PaperGrid.rows);
  const src=drawing?.src||(isBasic?basicAtlas(u.id):atlas(u.id));
  if(layer.dataset.src!==src){
   layer.dataset.src=src;layer.style.backgroundImage='url("'+src+'")';motionSheet(src);
  }
  layer.style.backgroundSize=(100*cols)+'% '+(100*rows)+'%';
  layer.dataset.sheet=action==='walk'?'walk':isBasic?'basic':'motion';
  layer.dataset.attackMode=u.reach<2?'melee':'ranged';
  layer.dataset.motion=pose;layer.dataset.facing=dir;layer.dataset.action=action;
  layer.dataset.cell=String(n);
  layer.style.backgroundPosition=(n%cols)*100/(cols-1)+'% '+(rows===1?0:Math.floor(n/cols)*100/(rows-1))+'%';
  layer.style.setProperty('--facing',dir);
 }
 // Keep a static paper figure until a slow request resolves, without
 // hiding the atlas box used for launch-anchor geometry.
 const ready=motionIsReady(motionImages.get(layer.dataset.src)||motionSheet(layer.dataset.src));
 layer.classList.toggle('sheet-pending',!ready);pic.classList.toggle('static-frame',ready);
 const scale=seq&&!lessMotion.matches?PM.ultScale(seq.type,visual-seq.at):1;
 if(scale!==1)layer.style.setProperty('--ult-scale',scale);else layer.style.removeProperty('--ult-scale');

}
function enemyBeat(u,el,sample=visual){
 const seq=acting.get(u.key);
 const pose=seq?.type==='basic'?PM.pose('basic',sample-seq.at):'idle';
 el.dataset.enemyBeat=pose;
 if(pose==='idle'&&seq?.type==='basic')acting.delete(u.key);
}
function sync(){
 for(const u of b.units){
  const el=document.getElementById('u'+u.key),pic=el.querySelector('img');
  el.style.cssText=unitLoc(u);
  const visible=shown[u.key];
  const live=visible.hp>.001;
  el.classList.toggle('dead',!live);el.classList.toggle('moving',u.walk&&live);
  if(u.ally)frame(u,el,pic);else enemyBeat(u,el);
  const hp=100*Math.max(0,Math.min(1,visible.hp/u.max))+'%';
  el.querySelector('.life i').style.width=hp;
  const shieldBar=el.querySelector('.shield-meter'),hasShield=visible.shield>.001;
  shieldBar.hidden=!hasShield;
  shieldBar.querySelector('i').style.width=hasShield?Math.min(100,100*visible.shield/Math.max(.001,visible.shieldPeak))+'%':'0%';
  shieldBar.setAttribute('aria-valuemax',Math.max(1,Math.ceil(visible.shieldPeak)));
  shieldBar.setAttribute('aria-valuenow',hasShield?Math.ceil(visible.shield):0);
  shieldBar.title='护盾 '+Math.ceil(visible.shield)+' / '+Math.ceil(visible.shieldPeak);
  el.classList.toggle('has-shield',hasShield);
  el.classList.toggle('is-smoldering',live&&u.burnStacks>0);
  el.classList.toggle('has-thorn-aura',live&&u.thorns>b.time);
  el.classList.toggle('has-slow-heal',live&&u.regen>b.time);
  if(!u.ally)el.querySelector('.enemy-rage i').style.width=u.rage+'%';
  syncUnitStatuses(u,el,b.time);
  if(u.ally){
   const s=document.querySelectorAll('.slot')[u.key];s.querySelector('.life i').style.width=hp;
   s.querySelector('.rage i').style.width=u.rage+'%';s.querySelector('small').textContent=Math.floor(u.rage);s.classList.toggle('down',!live);
   const start=ultCards.get(u.key),elapsed=visual-start,shine=elapsed>=0&&elapsed<2;
   s.classList.toggle('ulting',shine);
   if(shine){
    const flicker=.63+.37*(.5+.5*Math.cos(elapsed*Math.PI*6));
    s.style.setProperty('--cast-shine',String(flicker));
    // Both directions follow the existing two-second battle-clock cue, including pause and speed.
    const ramp=Math.min(1,elapsed/.24,(2-elapsed)/.24),flip=ramp*ramp*(3-2*ramp);
    s.style.setProperty('--card-flip',180*flip+'deg');
    s.style.setProperty('--ult-card-scale',String(lessMotion.matches?(flip>=.5?1.5:1):1+.5*flip));
    s.classList.toggle('glass-up',flip>=.5);
   }else{
    s.style.removeProperty('--cast-shine');s.style.removeProperty('--card-flip');s.style.removeProperty('--ult-card-scale');
    s.classList.remove('glass-up');ultCards.delete(u.key);
   }
  }
 }
 document.getElementById('time').textContent=Math.floor(b.time/60)+':'+String(Math.floor(b.time%60)).padStart(2,'0')+(b.time>=45?' · 决战':'');
}
function loop(now){
 if(!b)return;
 A.querySelector('.battle')?.classList.toggle('is-paused',paused);
 if(!paused){
  const dt=Math.min(.15,(now-last)/1000)*speed;
  if(endAt===null){
   carry+=dt;
   while(carry>=.05&&!b.result){b.step();b.events.forEach(feedback);carry-=.05}
   visual=b.time+carry;
   if(b.result)endAt=Math.max(visual+.63,...scheduled.map(x=>x.at+.38),...[...ultCards.values()].map(at=>at+2),...[...acting.values()].map(seq=>seq.at+PM.duration(seq.type)));
  }else visual+=dt;
  paint();sync();for(const prop of present)prop.follow?.();
 }
 last=now;
 if(endAt===null||visual<endAt){tick=requestAnimationFrame(loop);return}
 const result=P.summarizeFight(b);if(result){r.reports=[...reports(),result];save()}
 if(P.win(r,b)){if(D.open)D.close();render()}
 else{A.querySelector('.scene').insertAdjacentHTML('beforeend','<div class="loss"><h1>此页未竟</h1><p>本关进度已保留，试试调整前排站位。</p>'+reportStrip()+btn('retry','重新布阵','gold')+'</div>')}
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
document.addEventListener('click',e=>{
 if(draggedAt>=0&&performance.now()-draggedAt<120)return;
 const cmd=e.target.closest('[data-cmd]')?.dataset.cmd;if(!cmd)return;
 const [action,id]=cmd.split(':');
 switch(action){
  case 'open-book':if(!r)openBookFromCover();break;
  case 'prologue':if(!r){setBookStage('prologue');prologue({flip:'back'})}break;
  case 'enter-tavern':enterTavern();break;
  case 'cover':if(!r){setBookStage('cover');cover()}break;
  case 'focus':focusHero(id);break;
  case 'toggle-pick':togglePick(id);break;
  case 'set-lead':setSquadLead(id);break;
  case 'inspect':if(H[id])popup(info(id));break;
  case 'depart':
  case 'start':departFromTavern();break;
  case 'skip-depart':finishDeparture();break;
  case 'join':if(P.join(r,id)){selected=null;render()}break;
  case 'choose':if(P.choose(r,+id)){selected=null;render()}break;
  case 'cell':clickDeployCell(+id);break;
  case 'field-hero':pickDeployHero(id);break;
  case 'slot':if(!A.querySelector('.battle')){pickDeployHero(id);break}
  case 'bio':popup(info(id,r.party.find(p=>p.id===id).skills));break;
  case 'fight':if(r?.phase==='deploy'&&!A.querySelector('.battle')){selected=null;showStage(true)}break;
  case 'pause':paused=!paused;e.target.textContent=paused?'继续':'暂停';break;
  case 'speed':speed=speed===1?2:speed===2?3:1;e.target.textContent='×'+speed;break;
  case 'retry':selected=null;render();break;
  case 'settings':openSettings();break;
  case 'reroll-cover':if(!r){rollLeads();D.close()}break;
  case 'guide':guide();break;
  case 'report':reportView();break;
  case 'reset':if(r)popup('<h2>重写旅程？</h2><p>当前冒险记录将被替换，并返回酒馆重新挑选 3 位英雄。</p>'+btn('erase','确认重开','plain'));else{rollLeads();setBookStage('tavern');book({flip:'turn'})}break;
  case 'exit-cover':popup('<h2>退出至封面？</h2><p>将结束当前冒险并返回合拢的书本封面。</p>'+btn('erase-cover','确认退出','plain'));break;
  case 'erase':D.close();r=null;selected=null;rollLeads();setBookStage('tavern');render({flip:'turn'});break;
  case 'erase-cover':D.close();r=null;selected=null;rollLeads();setBookStage('cover');render();break;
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
 el.alt=H[el.src.split('/').pop().split('-')[0]]?.title||'';el.classList.add('draft')
},true);
render();
