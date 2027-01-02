'use strict';
// Fixture only: combat decisions, animation and drawing remain in the game.
const PaperSkillPreview=(()=>{
 // Freeze test dummies without teaching the renderer that a gameplay stun
 // lasts 200 s. Real stun applications still carry their own authored expiry.
 const holdUntil=200,parked=new WeakSet();
 const stunForDisplay=u=>parked.has(u)&&u.stun===holdUntil?Math.min(u.stun,u.statusOrigins?.stun?.until||0):u.stun;
 const scenes=Object.freeze({
  warden:'live-vfx-duo.js',hunter:'live-vfx-duo.js',ember:'ember-wave.js',
  paladin:'live-vfx-support.js',gunslinger:'live-vfx-ranged-roles.js',axeman:'live-vfx-axeman.js',
  frostmage:'live-vfx-ice.js',cleric:'live-vfx-support.js',swordsman:'live-vfx-swordsman.js',
  druid:'live-vfx-grove.js',bard:'live-vfx-bard.js',nightwatch:'live-vfx-nightwatch.js',captain:'live-vfx-captain.js',
  alchemist:'live-vfx-alchemy.js',blossom:'live-vfx-grove.js',witchdoctor:'live-vfx-witchdoctor.js',
  tinkerer:'live-vfx-mech.js',stormcaller:'live-vfx-wind.js'
 });
 const files={
  'ember.ult':['ember-wave.js','assets/skill-production/ember-plume-cels.webp'],
  'warden.skill':['assets/vfx/warden-v2/depart.webp','assets/vfx/warden-v2/residue.webp'],
  'warden.ult':['depart','sweep','reverse','impact','break','residue'].map(x=>'assets/vfx/warden-v2/'+x+'.webp'),
  'swordsman.ult':['assets/heroes/swordsman-flash-1.webp','assets/heroes/swordsman-flash-2.webp'],
  'frostmage.ult':['assets/heroes/frostmage-ult-channel.webp',...['wind-leading','wind-trailing','ground-cracks','spear','impact','splinters'].map(x=>'assets/ice-storm/'+x+'.webp')],
  'captain.leader':['assets/heroes/captain-rum-throw.webp',...['tankard','splash','bubbles'].map(x=>'assets/vfx/captain-rum/'+x+'.webp')],
  'captain.skill':['assets/heroes/captain-rum-throw.webp',...['tankard','splash','bubbles'].map(x=>'assets/vfx/captain-rum/'+x+'.webp')],
  'captain.ult':['assets/combat-vfx/captain-fleet-hull.webp',...['tankard','splash','bubbles'].map(x=>'assets/vfx/captain-rum/'+x+'.webp')],
  'hunter.ult':['assets/heroes/hunter-rain-release.webp'],
  'alchemist.main':['live-vfx-alchemy.js','assets/vfx/alchemy-fluid-v5.webp'],
  'alchemist.skill':['live-vfx-alchemy.js','assets/vfx/alchemy-fluid-v5.webp'],
  'alchemist.ult':['live-vfx-alchemy.js','assets/vfx/alchemy-fluid-v5.webp'],
  'tinkerer.skill':['assets/constructs/guard.webp'],
  'tinkerer.ult':['assets/constructs/tower.webp']
 };
 const dynamic={tinkerer:['mech-deploy','mech-muzzle'],hunter:[null,'hunter-rain-land']};
 const enhanced={axeman:['live-vfx-axeman.js','live-vfx-v7.js'],paladin:['live-vfx-support.js','live-vfx-guard.js'],nightwatch:['live-vfx-nightwatch.js'],ember:['ember-wave.js','live-vfx.js','live-vfx-v7.js'],frostmage:['live-vfx-ice.js'],stormcaller:['live-vfx-wind.js','live-vfx-v7.js'],hunter:['live-vfx-ranged-roles.js','live-vfx-duo.js'],gunslinger:['live-vfx-ranged-roles.js','live-vfx-v7.js'],druid:['live-vfx-grove.js','live-vfx-v7.js'],blossom:['live-vfx-grove.js','live-vfx-v7.js'],cleric:['live-vfx-support.js'],witchdoctor:['live-vfx-witchdoctor.js','live-vfx-v7.js'],bard:['live-vfx-bard.js'],captain:['live-vfx-captain.js','live-vfx-v7.js']};
 const assets=(id,slot)=>{const index=slot==='skill'?0:1,name=['skill','ult'].includes(slot)?dynamic[id]?.[index]:null;return [...new Set([...(files[id+'.'+slot]||[]),...(['skill','ult'].includes(slot)?enhanced[id]||[]:[]),...(name?['assets/vfx/material-v2/'+name+'.webp']:[])])]};
 const leaderFX=new Set(['warden','hunter','nightwatch','captain','stormcaller','cleric']);
 const slots=Object.freeze(['main','skill','ult','passive','leader']);
 const canPlay=(id,slot)=>Object.hasOwn(scenes,id)&&slots.includes(slot);
 const url=(id,slot)=>canPlay(id,slot)?'index.html?balance=official&skillPreview='+id+'.'+slot:null;
 const parse=search=>{
  const params=new URLSearchParams(search),[id,slot,extra]=(params.get('skillPreview')||'').split('.');
  if(!extra&&canPlay(id,slot))return {id,slot,manual:params.get('skillLab')==='1'};
  return params.get('skillLab')==='1'?{id:'stormcaller',slot:'skill',manual:true}:null;
 };
 const isObservation=slot=>slot==='passive'||slot==='leader';
 const borrowedInterval=2,borrowedSwings=3;
 function create(P,id,slot,level){
  const allies=[id,...['hunter','warden','blossom'].filter(x=>x!==id)].slice(0,3);
  // With non-leader demonstrations, avoid opening effects from unrelated leaders.
  if(slot!=='leader')allies[1]=id==='swordsman'?'gunslinger':'swordsman';
  const r=P.startSquad(slot==='leader'?id:allies[1],allies);
  r.enemySeed=82;r.party.forEach(p=>{p.skills=p.id===id?[level,level,level]:[1,1,1]});
  return r;
 }
 function arrange(b,id,slot){
  const hero=b.units.find(q=>q.ally&&q.id===id);
  const friends=b.units.filter(q=>q.ally&&q!==hero);
  const foes=b.units.filter(q=>!q.ally);
  const close=['warden','axeman','nightwatch','swordsman','paladin'].includes(id);
  for(const q of b.units){
   Object.assign(q,{max:3200,hp:q.ally?2100:3200,cd:200,skill:200,rage:0,stun:q===hero?0:holdUntil,reach:8});
   if(q.ally&&q.id==='paladin'&&!(q===hero&&slot==='skill'))q.nextGuard=200;
   if(q.ally&&q.id==='druid')q.nextFoliage=200;
  }
  Object.assign(hero,{x:2.58,y:close?2.9:4.06});
  friends.forEach((q,i)=>Object.assign(q,{x:1.69+i*1.78,y:3.15+i*.34}));
  foes.forEach((q,i)=>Object.assign(q,{x:[2.55,1.62,3.52][i]??3.6,y:[1.85,1.1,1.05][i]??.75}));
  if(id==='witchdoctor'&&slot==='skill'&&friends.length){
   // Rejuvenation must visibly demonstrate its actual borrowed poison.
   // Only this ally attacks; enemies stay passive and the other ally is frozen.
   Object.assign(friends[0],{hp:1000,stun:0,cd:borrowedInterval,delay:borrowedInterval,skill:200,rage:0});
  }
  if(id==='cleric'&&slot==='leader'){
   // Build real effective healing, then start just before the real 30s Reckoning.
   hero.cd=0;hero.skill=0;b.step();
   hero.cd=200;hero.skill=200;hero.stun=holdUntil;
   while(b.time<29.25-1e-6)b.step();
  }else if(slot==='leader'){
   if(leaderFX.has(id))hero.stun=holdUntil;
   else{
    // Always-on leadership effects are observed with an allied action/normal
    // combat sample; they are not fabricated as active casts.
    hero.cd=.53;hero.skill=.53;
    if(id==='alchemist'&&friends[0]){friends[0].stun=0;friends[0].cd=.53;friends[0].rage=100;}
    if(id==='paladin')hero.nextGuard=.53;
    if(id==='druid')hero.nextFoliage=.53;
   }
  }else if(slot==='passive'){
   hero.cd=.53;hero.skill=200;
   // On-hit / on-damage / threshold effects need their genuine triggering action.
   if(['warden','paladin','nightwatch','axeman'].includes(id)&&foes[0]){
    Object.assign(foes[0],{x:hero.x,y:hero.y-1,stun:0,cd:.65,skill:200,rage:0});
   }
   if(id==='nightwatch')hero.skill=.53;
   if(id==='druid')hero.nextFoliage=.53;
   if(id==='captain')hero.skill=.53;
   if(id==='gunslinger')hero.heat=90;
   if(id==='frostmage'&&foes[0]){foes[0].chill=90;foes[0].chillUntil=b.time+15;}
  }else if(!(id==='paladin'&&slot==='skill')){
   hero.cd=.53;
   if(slot==='skill')hero.skill=.53;
  }
  for(const q of b.units)if(q.stun===holdUntil)parked.add(q);
  return hero;
 }
 const pops={frostmage:9,cleric:12,captain:12,tinkerer:32,bard:7,ember:8,witchdoctor:10,paladin:10};
 const smalls={frostmage:8,paladin:10,nightwatch:12,druid:12,captain:12,tinkerer:32,alchemy:12,alchemist:12,swordsman:11,blossom:9};
 // A single Rejuvenation cast borrows three real ally basics at 2, 4, 6s.
 // Finish only AFTER the last poison layer settles, with a short visual tail.
 const duration=(id,slot,rank=5,budget)=>id==='witchdoctor'&&slot==='skill'?
  borrowedInterval*borrowedSwings+(rank>=5?(budget?.witchdoctor.poisonCapDuration??8):(budget?.witchdoctor.poisonDuration??6))+.5:
  slot==='ult'?pops[id]||6:slot==='skill'?smalls[id]||6:slot==='passive'?12:slot==='leader'?9:4;
 function afterEvent(id,slot,hero,units,event){
  if(id!=='witchdoctor'||slot!=='skill'||event.kind!=='basic')return;
  const ally=units[event.u];
  // End the supporting actor's attack demonstration after its three eligible
  // attacks; leave the enemy and existing poison layers alive to tick out.
  if(ally?.ally&&ally!==hero&&ally.hits>=borrowedSwings){ally.cd=200;ally.skill=200;ally.stun=holdUntil;parked.add(ally);}
 }
 return Object.freeze({canPlay,url,parse,create,arrange,duration,afterEvent,stunForDisplay,scenes,assets,slots,isObservation,leaderFX});
})();
if(typeof module!=='undefined')module.exports=PaperSkillPreview;
