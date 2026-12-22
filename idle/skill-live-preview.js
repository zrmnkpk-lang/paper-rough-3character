'use strict';
// Fixture only: combat decisions, animation and drawing remain in the game.
const PaperSkillPreview=(()=>{
 const scenes=Object.freeze({
  warden:'live-vfx-duo.js',hunter:'live-vfx-duo.js',ember:'ember-wave.js',
  paladin:'live-vfx-support.js',gunslinger:'live-vfx-ranged-roles.js',axeman:'live-vfx-axeman.js',
  frostmage:'live-vfx-ice.js',cleric:'live-vfx-support.js',swordsman:'live-vfx-swordsman.js',
  druid:'live-vfx-grove.js',bard:'live-vfx-bard.js',nightwatch:'live-vfx-guard.js',captain:'live-vfx-captain.js',
  alchemist:'live-vfx-alchemy.js',blossom:'live-vfx-grove.js',witchdoctor:'live-vfx-witchdoctor.js',
  tinkerer:'live-vfx-mech.js',stormcaller:'live-vfx-wind.js'
 });
 const files={
  'warden.skill':['assets/vfx/warden-v2/depart.webp','assets/vfx/warden-v2/residue.webp'],
  'warden.ult':['depart','sweep','reverse','impact','break','residue'].map(x=>'assets/vfx/warden-v2/'+x+'.webp'),
  'swordsman.ult':['assets/heroes/swordsman-flash-1.webp','assets/heroes/swordsman-flash-2.webp'],
  'frostmage.ult':['assets/heroes/frostmage-ult-channel.webp',...['wind-leading','wind-trailing','ground-cracks','spear','impact','splinters'].map(x=>'assets/ice-storm/'+x+'.webp')],
  'captain.leader':['assets/heroes/captain-rum-throw.webp',...['tankard','splash','bubbles'].map(x=>'assets/vfx/captain-rum/'+x+'.webp')],
  'captain.skill':['assets/heroes/captain-rum-throw.webp',...['tankard','splash','bubbles'].map(x=>'assets/vfx/captain-rum/'+x+'.webp')],
  'captain.ult':['assets/combat-vfx/captain-fleet-hull.webp',...['tankard','splash','bubbles'].map(x=>'assets/vfx/captain-rum/'+x+'.webp')],
  'hunter.ult':['assets/heroes/hunter-rain-release.webp'],
  'tinkerer.skill':['assets/constructs/guard.webp'],
  'tinkerer.ult':['assets/constructs/tower.webp']
 };
 const dynamic={"axeman":["axe-cleave","axe-spin"],"paladin":["paladin-ward","paladin-dome"],"nightwatch":["nightwatch-challenge","nightwatch-quake"],"ember":["fire-impact","fire-front"],"frostmage":["ice-cooling","ice-blizzard"],"stormcaller":["wind-line","wind-vortex"],"hunter":["hunter-pierce","hunter-rain-land"],"gunslinger":["silver-impact","sniper-impact"],"alchemist":["alchemy-splash","alchemy-blast"],"druid":["druid-thorn","druid-vines"],"blossom":["blossom-weak","blossom-sleep"],"cleric":["cleric-quick","cleric-regen"],"witchdoctor":["witch-rejuvenate","witch-burst"],"bard":["bard-march","bard-chord"],"tinkerer":["mech-deploy","mech-muzzle"]};
 const assets=(id,slot)=>[...(files[id+'.'+slot]||[]),...((dynamic[id]&&['skill','ult'].includes(slot))?[('assets/vfx/material-v2/'+dynamic[id][slot==='skill'?0:1]+'.webp')]:[])];
 const leaderFX=new Set(['warden','hunter','nightwatch','captain','stormcaller','cleric']);
 const canPlay=(id,slot)=>Object.hasOwn(scenes,id)&&(['main','skill','ult'].includes(slot)||slot==='leader'&&leaderFX.has(id));
 const url=(id,slot)=>canPlay(id,slot)?'index.html?balance=official&skillPreview='+id+'.'+slot:null;
 const parse=search=>{const [id,slot,extra]=(new URLSearchParams(search).get('skillPreview')||'').split('.');
  return !extra&&canPlay(id,slot)?{id,slot}:null};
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
  const close=['warden','axeman','nightwatch','swordsman','paladin'].includes(id)&&slot!=='main';
  for(const q of b.units){
   Object.assign(q,{max:3200,hp:q.ally?2100:3200,cd:200,skill:200,rage:0,stun:q===hero?0:200,reach:8});
   if(q.ally&&q.id==='paladin'&&!(q===hero&&slot==='skill'))q.nextGuard=200;
   if(q.ally&&q.id==='druid')q.nextFoliage=200;
  }
  Object.assign(hero,{x:2.58,y:close?2.9:4.06});
  friends.forEach((q,i)=>Object.assign(q,{x:1.69+i*1.78,y:3.15+i*.34}));
  foes.forEach((q,i)=>Object.assign(q,{x:[2.55,1.62,3.52][i]??3.6,y:[1.85,1.1,1.05][i]??.75}));
  if(id==='cleric'&&slot==='leader'){
   // Build real effective healing, then start just before the real 30s Reckoning.
   hero.cd=0;hero.skill=0;b.step();
   hero.cd=200;hero.skill=200;hero.stun=200;
   while(b.time<29.25-1e-6)b.step();
  }else if(slot==='leader')hero.stun=200;
  else if(!(id==='paladin'&&slot==='skill')){
   hero.cd=.53;
   if(slot==='skill')hero.skill=.53;
  }
  return hero;
 }
 const pops={frostmage:8.5,cleric:11,captain:6,tinkerer:7,bard:6,ember:6,witchdoctor:7};
 const duration=(id,slot)=>slot==='ult'?pops[id]||5.8:slot==='skill'&&id==='frostmage'?8:5.8;
 return Object.freeze({canPlay,url,parse,create,arrange,duration,scenes,assets});
})();
if(typeof module!=='undefined')module.exports=PaperSkillPreview;
