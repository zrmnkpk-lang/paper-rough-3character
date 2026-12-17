'use strict';
// The official definitions remain the defaults; drafts are opt-in, per origin and browser.
const PaperBalance = (() => {
 const key='paper-dawn/balance-draft-v1',autoApplyKey='paper-dawn/balance-auto-v1';
 const fields=Object.freeze(['hp','power','reach','delay','projectileSpeed']);
 const manifest=typeof module==='undefined'?PaperProjectiles:require('./projectile-manifest.js');
 const speeds=typeof module==='undefined'?PaperProjectileSpeed:require('./projectile-speed.js');
 const fieldLimits=Object.freeze({
  hp:Object.freeze({min:1,max:100000}),power:Object.freeze({min:1,max:100000}),
  reach:Object.freeze({min:.1,max:10}),delay:Object.freeze({min:.1,max:60}),projectileSpeed:Object.freeze({min:1,max:100})
 });
 const groups=['hero','enemy'];
 const empty=()=>({hero:{},enemy:{}});
 const isRecord=x=>x!==null&&typeof x==='object'&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
 const roster=paper=>({hero:paper.heroes,enemy:paper.enemies.cards});
 const shot=(group,id)=>manifest[group==='hero'?'heroes':'enemies'][id];
 function baseline(paper,{includeProjectileSpeed=true}={}){
  const table=roster(paper);
  return Object.fromEntries(groups.map(group=>[group,Object.fromEntries(Object.entries(table[group]).map(([id,c])=>{
   const {hp,power,reach,delay}=c,row={hp,power,reach,delay},weapon=shot(group,id)?.weapon;
   if(includeProjectileSpeed&&weapon)row.projectileSpeed=c.projectileSpeed??speeds.base(weapon);
   return [id,row];
  }))]));
 }
 function combatDraft(draft){
  const out=empty();
  for(const group of groups)for(const [id,{projectileSpeed,...stats}] of Object.entries(draft[group]||{}))
   if(Object.keys(stats).length)out[group][id]=stats;
  return out;
 }
 function validate(field,value){
  const limit=Object.hasOwn(fieldLimits,field)?fieldLimits[field]:null;
  return !!limit&&Number.isFinite(value)&&value>=limit.min&&value<=limit.max&&+value.toFixed(4)===value;
 }
 function normalize(paper,draft){
  if(!isRecord(draft)||Object.keys(draft).some(k=>!groups.includes(k)))throw new Error('草稿必须包含可识别的英雄或敌人数值');
  const table=roster(paper),clean=empty();
  for(const group of groups){
   if(!Object.hasOwn(draft,group))continue;
   if(!isRecord(draft[group]))throw new Error('草稿角色列表无效');
   for(const [id,patch] of Object.entries(draft[group])){
    if(!Object.hasOwn(table[group],id)||!isRecord(patch))throw new Error('草稿包含无法识别的角色');
    const changed={};
    for(const [field,value] of Object.entries(patch)){
     if(!validate(field,value))throw new Error('草稿包含超出范围的数值');
     const weapon=field==='projectileSpeed'?shot(group,id)?.weapon:null;
     if(field==='projectileSpeed'&&!weapon)throw new Error('该角色没有可调节的远程弹道');
     const current=table[group][id][field]??(weapon?speeds.base(weapon):undefined);
     if(value!==current)changed[field]=value;
    }
    if(Object.keys(changed).length)clean[group][id]=changed;
   }
  }
  return clean;
 }
 function inspectDraft(paper){
  try{
   const raw=localStorage.getItem(key);
   if(raw===null)return {state:'missing',draft:empty()};
   const draft=normalize(paper,JSON.parse(raw));
   return {state:'ok',draft};
  }catch{return {state:'invalid',draft:empty()}}
 }
 const readDraft=paper=>inspectDraft(paper).draft;
 function writeDraft(paper,draft){
  const clean=normalize(paper,draft);
  localStorage.setItem(key,JSON.stringify(clean));
  return clean;
 }
 function clearDraft(){localStorage.removeItem(key)}
 function inspectAutoApply(){
  try{
   const raw=localStorage.getItem(autoApplyKey);
   return raw==='1'?true:raw==='0'?false:null;
  }catch{return null}
 }
 const getAutoApply=()=>inspectAutoApply()===true;
 function setAutoApply(enabled){
  if(typeof enabled!=='boolean')throw new TypeError('自动应用开关必须为布尔值');
  localStorage.setItem(autoApplyKey,enabled?'1':'0');
  return enabled;
 }
 function applyDraft(paper,draft){
  const clean=normalize(paper,draft),table=roster(paper);
  for(const group of groups)for(const [id,patch] of Object.entries(clean[group]))Object.assign(table[group][id],patch);
  return Object.values(clean).reduce((n,rows)=>n+Object.keys(rows).length,0);
 }
 return Object.freeze({key,autoApplyKey,inspectAutoApply,getAutoApply,setAutoApply,fields,fieldLimits,validate,baseline,combatDraft,normalize,inspectDraft,readDraft,writeDraft,clearDraft,applyDraft});
})();
if(typeof module!=='undefined')module.exports=PaperBalance;
