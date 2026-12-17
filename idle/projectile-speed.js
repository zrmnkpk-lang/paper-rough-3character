'use strict';
// Visual travel only. Distances are in the battle engine's coordinates; the
// browser's projected scene dimensions must not make the same shot faster/slower.
const PaperProjectileSpeed=(()=>{
 const bases=Object.freeze({orb:10,bullet:30,arrow:15,throw:7});
 const category=weapon=>weapon==='shot'?'bullet':
  ['arrow','bolt','thorn'].includes(weapon)?'arrow':['vial','tool'].includes(weapon)?'throw':'orb';
 const base=weapon=>bases[category(weapon)];
 const nominal=(weapon,override)=>typeof override==='number'&&Number.isFinite(override)&&override>=1?override:base(weapon);
 function range(weapon,override){
  const n=nominal(weapon,override);
  return Object.freeze(category(weapon)==='orb'?[n-.5,n+1.5]:[n,n]);
 }
 // Independent of battle RNG and draw order. Stable for the same cast/source
 // so its arrival monitor and visual sample cannot disagree.
 function roll(cast,source){
  const key=String(cast)+'\u001f'+String(source);
  let h=2166136261;
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
  h=Math.imul(h^(h>>>16),0x85ebca6b);
  h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)/4294967296;
 }
 function speed(weapon,{cast=0,source=0,override}={}){
  const n=nominal(weapon,override);
  return category(weapon)==='orb'?n-.5+2*roll(cast,source):n;
 }
 const xy=p=>Array.isArray(p)?p:[p?.x,p?.y];
 function sample(weapon,from,to,options={}){
  const [x,y]=xy(from),[tx,ty]=xy(to),d=Math.hypot(tx-x,ty-y);
  const speedValue=speed(weapon,options);
  const distance=Number.isFinite(d)?d:0;
  const seconds=distance>0?distance/speedValue:.001;
  return {category:category(weapon),speed:speedValue,distance,seconds:options.reduced?Math.min(seconds,.12):seconds};
 }
 const flight=(weapon,from,to,options)=>sample(weapon,from,to,options).seconds;
 return Object.freeze({category,base,range,speed,flight,sample});
})();
if(typeof module!=='undefined')module.exports=PaperProjectileSpeed;
