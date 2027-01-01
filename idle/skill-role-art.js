'use strict';
// Live skill-art index. Character archives, rewards and status HUD use the same file.
// An enemy attack-triggered small skill has one illustration, even if also listed as a passive.
// Enemy design-only passives and nonexistent slots must never masquerade as live artwork.
const PaperRoleArt=(()=>{
 const heroes=new Set(["warden","hunter","ember","paladin","gunslinger","frostmage","cleric","axeman","swordsman","druid","bard","nightwatch","captain","alchemist","blossom","witchdoctor","tinkerer","stormcaller"]),enemies=new Set(["lantern-guard","hound","briarling","rootstalker","archer","spore-moth","rime-carver","marsh-caller","thorn-vicar","alpha-hound","root-pikeman","mire-wraith","crow-bow","moonwing","sap-hermit","wood-oracle","knight","gutter-hound","lancer","rag-blade","roof-crossbow","soot-moth","apothecary","bell-minder","city-halberd","chain-mastiff","gate-shield","tar-wraith","sealed-bow","copper-wing","seer","town-chorister","ashen-guard","crypt-hound","tomb-spear","wraith","sepulcher-bow","moth","vestal","lilac-scribe","crown-knight","grave-lancer","velvet-hound","throne-wraith","violet-bow","crown-moth","crypt-abbess","shroud-seer","demon-assassin","swamp-witch","bastion","boss","regent"]);
 const independentPassives=new Set(['bastion','swamp-witch','demon-assassin','boss']);
 const procPassives=new Set(["hound","spore-moth","thorn-vicar","mire-wraith","crow-bow","gutter-hound","chain-mastiff","gate-shield","tar-wraith","sealed-bow","crypt-hound","lilac-scribe","crown-knight","velvet-hound","throne-wraith","violet-bow"]);
 const slots=Object.freeze(['leader','main','passive','skill','ult']);
 const formats=Object.freeze(Object.fromEntries([...heroes,...enemies].map(id=>[id,'webp'])));
 function url(id,slot){
  const match=/^(?:(hero|enemy):)?([a-z][a-z0-9-]*)$/.exec(String(id));if(!match||!slots.includes(slot))return null;
  const [,kind,key]=match,isHero=heroes.has(key),isEnemy=enemies.has(key);
  if((kind==='hero'&&!isHero)||(kind==='enemy'&&!isEnemy)||(!isHero&&!isEnemy))return null;
  if(isEnemy){
   if(slot==='leader')return null;
   if(slot==='passive'&&!independentPassives.has(key)){if(!procPassives.has(key))return null;slot='skill';}
  }
  return 'assets/skill-icons-role/'+key+'-'+slot+'.webp'+(key==='swamp-witch'&&slot==='main'?'?v=swampcorrupt1':'');
 }
 return Object.freeze({formats,slots,url});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperRoleArt;
