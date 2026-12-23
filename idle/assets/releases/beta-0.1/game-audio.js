'use strict';
// Presentation only. Events are consumed by the player, never by the simulator.
const PaperGameAudio=(()=>{
 const sceneBeds={cover:'desk',prologue:'forest',departure:'forest',loading:'forest',tavern:'tavern',cards:'desk',deploy:'forest',result:'desk',battle:'battle',finale:'desk'};
 const heroFamilies={warden:'shadow',hunter:'bow',ember:'fire',paladin:'holy',gunslinger:'firearm',frostmage:'ice',cleric:'cleric',axeman:'heavy',swordsman:'sword',druid:'nature',bard:'music',nightwatch:'nightwatch',captain:'captain',alchemist:'potion',blossom:'blossom',witchdoctor:'poison',tinkerer:'mechanical',stormcaller:'wind'};
 const timbre={paladin:[.87,1,.89],cleric:[1.18,1.12,1.21],nightwatch:[.86,.79,.76],axeman:[1.02,1.09,1.03],captain:[.88,.83,.78],druid:[.88,.91,.87],blossom:[1.23,1.16,1.21],swordsman:[1.09,1.14,1.15]};
 const ix={basic:0,skill:1,ult:2};
 const storage='traveler-beta/0.1/audio-v1';
 const win=typeof window==='undefined'?null:window;
 const prefs=(()=>{try{return JSON.parse(win.localStorage.getItem(storage))??{}}catch{return {}}})();
 const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
 let muted=!!prefs.muted,volume=prefs.volume==null?.7:clamp(prefs.volume),ctx,master,busAmb,busCue,current=null,wanted='desk',generation=0,pendingBed=null,adventure=null,started=false,hidden=false,closed=false;
 const loaded=new Map(),active=new Set(),played=new Map();
 const save=()=>{try{win.localStorage.setItem(storage,JSON.stringify({muted,volume}))}catch{}};
 function load(group,id){
  const key=group+'/'+id;
  if(!loaded.has(key)){
   const promise=fetch('assets/audio-v1/'+key+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(buf=>ctx.decodeAudioData(buf)).catch(()=>{loaded.delete(key);return null;});
   loaded.set(key,promise);
  }
  return loaded.get(key);
 }
 function update(){
  if(ctx)master.gain.setTargetAtTime(muted||hidden||closed?0:volume,ctx.currentTime,.07);
 }
 function start(){
  if(!win)return;
  if(!ctx){
   const AC=win.AudioContext||win.webkitAudioContext;if(!AC)return;
   try{
    ctx=new AC();master=ctx.createGain();busAmb=ctx.createGain();busCue=ctx.createGain();
    master.gain.value=0;busAmb.gain.value=.9;busCue.gain.value=.82;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.16;
    busAmb.connect(master);busCue.connect(master);master.connect(limiter);limiter.connect(ctx.destination);
   }catch{return;}
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  if(!started){started=true;setBed(wanted);load('cues','sprite');}
  update();
 }
 function fadeOut(item){if(!item||!ctx)return;
  item.gain.gain.cancelScheduledValues(ctx.currentTime);item.gain.gain.setTargetAtTime(0,ctx.currentTime,.16);
  try{item.src.stop(ctx.currentTime+.85)}catch{}
 }
 function setBed(id){
  wanted=id;if(!ctx||!started)return;
  if(!adventure&&id!=='battle')adventure=PaperAdventureBed.mount(ctx,busAmb);
  adventure?.set(id);
  if(id!=='battle'){
   ++generation;pendingBed=null;fadeOut(current);current=null;return;
  }
  if(current?.id===id||pendingBed===id)return;
  const token=++generation;pendingBed=id;
  load('ambience',id).then(buffer=>{
   if(token!==generation)return;
   pendingBed=null;if(!buffer||wanted!==id)return;
   const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buffer;src.loop=true;gain.gain.value=0;
   src.connect(gain);gain.connect(busAmb);
   gain.gain.setTargetAtTime(.98,ctx.currentTime,.33);
   src.onended=()=>{src.disconnect();gain.disconnect();};
   src.start();current={id,src,gain};
  });
 }
 function enter(scene){const id=sceneBeds[scene]??'desk';if(id!==wanted||(id==='battle'&&!current&&!pendingBed))setBed(id);}
 function family(unit,enemy){
  if(unit.ally)return heroFamilies[unit.id]??'sword';
  if(unit.big)return enemy?.far?'shadow':'heavy';
  if(enemy?.art==='beast'||enemy?.size==='beast')return 'nature';
  return enemy?.far?'bow':'sword';
 }
 function prime(units,enemyCards){
  if(!ctx)return;
  load('cues','sprite');
 }
 function cue(id,{gain=.55,pan=0,rate=1,key='',gap=.095}={}){
  if(!ctx||!started||muted||hidden||closed||volume<=0)return;
  const now=ctx.currentTime;
  const throttle=key||id;
  if(now-(played.get(throttle)??-10)<gap||active.size>=13&&gain<.64)return;
  played.set(throttle,now);
  const clip=PaperAudioSprites.cues[id];if(!clip)return;
  load('cues','sprite').then(buffer=>{
   if(!buffer||hidden||closed||muted||ctx.currentTime-now>.27||active.size>=16)return;
   const src=ctx.createBufferSource(),fader=ctx.createGain();
   src.buffer=buffer;src.playbackRate.value=rate;fader.gain.value=gain;src.connect(fader);
   let panner=null;
   if(ctx.createStereoPanner){panner=ctx.createStereoPanner();panner.pan.value=pan;fader.connect(panner);panner.connect(busCue);}
   else fader.connect(busCue);
   active.add(src);src.onended=()=>{active.delete(src);src.disconnect();fader.disconnect();panner?.disconnect();};src.start(0,clip.start,clip.duration);
  });
 }
 const panFor=x=>Math.max(-.72,Math.min(.72,Number.isFinite(x)?(x-50)/66:0));
 function castProfile(unit,k,enemy){
  if(!Object.hasOwn(ix,k))return null;
  const u=typeof unit==='string'?{id:unit,ally:true}:unit;
  const rate=timbre[u.id]?.[ix[k]]??1;
  const gain=(k==='basic'?.43:k==='skill'?.61:.79)*(u.ally?1:.69);
  return {id:family(u,enemy)+'-'+k,rate,gain};
 }
 function cast(u,k,enemy,x,serial=0){
  const profile=castProfile(u,k,enemy);if(!profile)return;
  cue(profile.id,{gain:profile.gain,rate:profile.rate*(1+((serial%7)-3)*.011),pan:panFor(x),key:'cast:'+u.key+':'+k,gap:.13});
 }
 function contact(e,x){
  const pan=panFor(x),rate=.94+(e.cast%8)*.018;
  if(e.kind==='hit'&&!e.dot&&(e.delta<0||e.shieldDelta<0)){
   cue(e.delta>=0?'shield':'hit',{gain:e.action==='ult'?.52:.38,pan,rate,key:'contact',gap:.066});
  }else if(e.kind==='heal'&&e.delta>0)cue('heal',{gain:.35,pan,rate,key:'heal',gap:.19});
  else if(e.kind==='shield'&&e.shieldDelta>0)cue('shield',{gain:.42,pan,rate,key:'ward',gap:.18});
  else if(e.kind==='dodge'||e.kind==='rumMiss'||e.kind==='swordCounter')cue('evade',{gain:.40,pan,rate,key:'evade',gap:.12});
 }
 function settings(en){
  return '<div class="audio-settings"><label><input data-sound-mute type="checkbox" '+(muted?'checked':'')+'>'+(en?'Mute sound':'静音')+'</label>'+
   '<label><span>'+(en?'Sound Volume':'音效音量')+'</span><input data-sound-volume type="range" min="0" max="100" value="'+Math.round(volume*100)+'"></label></div>';
 }
 if(win&&!document.documentElement.hasAttribute('data-audio-library')){
  document.addEventListener('pointerdown',start,{passive:true});
  document.addEventListener('keydown',start,{passive:true});
  document.addEventListener('visibilitychange',()=>{hidden=document.hidden;update();});
  win.addEventListener('pagehide',()=>{closed=true;update()});
  win.addEventListener('pageshow',()=>{closed=false;update()});
  document.addEventListener('input',e=>{
   if(e.target.matches('[data-sound-volume]')){volume=clamp(e.target.value/100);save();update();}
   if(e.target.matches('[data-sound-mute]')){muted=e.target.checked;save();update();}
  });
  const pageTurn=new Set(['open-book','continue-game','cover','prologue','skip-depart','choose']);
  const select=new Set(['focus','toggle-pick','set-lead','join','fight','retry']);
  document.addEventListener('click',e=>{
   const key=e.target.closest('[data-cmd]')?.dataset.cmd.split(':')[0];
   if(pageTurn.has(key))cue('page',{gain:.42});
   if(select.has(key))cue('select',{gain:.33});
   if(key==='enter-tavern'||key==='depart')cue('door',{gain:.52});
  });
 }
 return Object.freeze({enter,prime,cast,castProfile,contact,cue,settings,heroFamilies,sceneBeds});
})();
if(typeof module!=='undefined')module.exports=PaperGameAudio;
