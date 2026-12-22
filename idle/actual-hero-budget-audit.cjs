'use strict';
// Actual engine events, not a second version of the damage formula. 3 alive
// allies, 3 nearby enemies, enough HP/room to prevent overflow/kills.
const P=require('./engine.js'),Preview=require('./skill-live-preview.js'),A=require('node:assert/strict');
const round=v=>+v.toFixed(3);
function inspect(id,slot,rank=0){
 const r=Preview.create(P,id,slot,rank),b=P.battle(r,{skipCaptainOpening:true}),u=Preview.arrange(b,id,slot);
 const friends=b.units.filter(q=>q.ally),foes=b.units.filter(q=>!q.ally);
 for(const q of b.units)Object.assign(q,{max:100000,hp:q.ally?50000:100000,shield:0,wards:[],cd:200,skill:200,rage:0,reach:8});
 foes.forEach((q,i)=>Object.assign(q,{x:2.6+i*.15,y:3-i*.2,rage:60}));
 Object.assign(u,{x:2.6,y:4.05,cd:0,stun:0,skill:slot==='skill'?0:200,rage:slot==='ult'?100:0});
 if(id==='paladin'&&slot==='skill')u.nextGuard=0;
 if(id==='paladin'&&slot==='ult')u.nextGuard=200;
 if(id==='druid')u.nextFoliage=200;
 const events=[];
 for(let i=0;i<600;i++){
  b.step(.05);events.push(...b.events.map(e=>({...e})));
  if(i===1){u.cd=200;u.skill=200;u.nextGuard=200;}
 }
 const relevant=events.filter(e=>e.u===u.key&&(e.action===slot||(slot==='ult'&&e.swordStrike==='flash'))||slot==='ult'&&b.units[e.u]?.ownerKey===u.key);
 const sum=(arr,key)=>arr.reduce((n,e)=>n+(Number(e[key])||0),0);
 const direct=relevant.filter(e=>e.kind==='hit'&&!e.dot),dot=relevant.filter(e=>e.kind==='hit'&&e.dot),heal=relevant.filter(e=>e.kind==='heal'||e.kind==='vitals'),shield=relevant.filter(e=>e.kind==='shield'&&e.shieldDelta>0);
 const power=u.power;
 const distribution=es=>Object.fromEntries([...new Set(es.map(e=>e.v))].map(v=>[b.units[v]?.id||v,round(es.filter(e=>e.v===v).reduce((n,e)=>n+Math.abs(e.delta||0)/power,0))]));
 const absolute=es=>round(es.reduce((n,e)=>n+Math.abs(e.delta||0)/power,0));
 const cueCounts=Object.fromEntries([...new Set(relevant.map(e=>e.kind))].map(k=>[k,relevant.filter(e=>e.kind===k).length]));
 return {id,slot,rank,power,casts:relevant.filter(e=>e.kind===slot).length,damage:distribution(direct),dot:distribution(dot),heal:distribution(heal),shield:distribution(shield),sumDamage:absolute(direct)+absolute(dot),sumHeal:absolute(heal),sumShield:round(sum(shield,'shieldDelta')/power),eventCounts:cueCounts};
}
if(require.main===module){
 const rows=P.ids.flatMap(id=>['skill','ult'].map(slot=>inspect(id,slot)));
 A.equal(rows.length,36);A.ok(rows.every(r=>r.casts===1),'every fixture casts once');
 const find=(id,slot)=>rows.find(r=>r.id===id&&r.slot===slot);
 const close=(actual,want)=>A.ok(Math.abs(actual-want)<.01,actual+' != '+want);
 close(find('warden','ult').sumDamage,8);close(find('gunslinger','skill').sumDamage,3);close(find('gunslinger','ult').sumDamage,8);
 close(find('paladin','skill').sumShield,4.5);close(find('paladin','ult').sumShield,16);close(find('paladin','ult').sumHeal,7.872);
 close(find('cleric','skill').sumHeal,2.7);close(find('cleric','ult').sumHeal,28.8);
 close(find('frostmage','skill').sumDamage,8.775);close(find('frostmage','ult').sumDamage,22.4);
 close(find('stormcaller','ult').sumDamage,12.642);
 close(find('witchdoctor','ult').sumDamage,16);close(find('swordsman','ult').sumDamage,8.05);
 // The key issue: independently verify actual ten ticks and amounts at each rank.
 for(let l=0;l<=5;l++){
  const r=inspect('cleric','ult',l),expected=9.6*[1,1.25,1.5,1.75,2,2.5][l]*(l===5?1.15:1);
  A.equal(r.eventCounts.regen,3);A.equal(r.eventCounts.heal,30);
  for(const received of Object.values(r.heal))A.ok(Math.abs(received-expected)<.006,JSON.stringify(r));
 }
 console.log(JSON.stringify(rows,null,2));
}
module.exports={inspect};
