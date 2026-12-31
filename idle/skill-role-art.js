'use strict';
// Drawn icons reuse the same authoritative path in character archives and battle rewards.
const PaperRoleArt=(()=>{
 const heroes=['warden','hunter','ember','paladin','gunslinger','frostmage','cleric','axeman','swordsman','druid','bard','nightwatch','captain','alchemist','blossom','witchdoctor','tinkerer','stormcaller','swamp-witch','demon-assassin','boss'];
 const formats=Object.freeze(Object.fromEntries(heroes.map(id=>[id,'webp'])));
 const slots=Object.freeze(['leader','main','passive','skill','ult']);
 function url(id,slot){
  const key=String(id).replace(/^(hero|enemy):/,'');
  if(!Object.hasOwn(formats,key)||!slots.includes(slot)||['swamp-witch','demon-assassin','boss'].includes(key)&&slot==='leader')return null;
  return 'assets/skill-icons-role/'+key+'-'+slot+'.'+formats[key]+(key==='swamp-witch'&&slot==='main'?'?v=swampcorrupt1':'');
 }
 return Object.freeze({formats,slots,url});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperRoleArt;
