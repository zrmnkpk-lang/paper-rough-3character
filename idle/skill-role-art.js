'use strict';
// Drawn icons reuse the same authoritative path in character archives and battle rewards.
const PaperRoleArt=(()=>{
 const lead=['swordsman','axeman','paladin','nightwatch','captain','warden'];
 const painted=['ember','frostmage','stormcaller','witchdoctor','druid','hunter','gunslinger','alchemist','tinkerer','cleric','bard','blossom'];
 const formats=Object.freeze(Object.fromEntries([...lead.map(id=>[id,'svg']),...painted.map(id=>[id,'webp'])]));
 const slots=Object.freeze(['leader','main','passive','skill','ult']);
 function url(id,slot){
  const key=String(id).replace(/^hero:/,'');
  if(!Object.hasOwn(formats,key)||!slots.includes(slot))return null;
  return 'assets/skill-icons-role/'+key+'-'+slot+'.'+formats[key];
 }
 return Object.freeze({formats,slots,url});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperRoleArt;
