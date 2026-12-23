'use strict';
const assert=require('node:assert/strict'),P=require('./engine'),V=require('./skill-live-preview'),W=P.heroBudget.witchdoctor;
const near=(a,b,msg)=>assert(Math.abs(a-b)<1e-6,msg+' '+a+' != '+b);
for(const rank of [0,1,5])for(const self of [false,true]){
 const b=P.battle(V.create(P,'witchdoctor','skill',rank),{skipCaptainOpening:true});
 const u=V.arrange(b,'witchdoctor','skill'),ally=b.units.find(q=>q.ally&&q!==u);
 if(self){u.hp=500;ally.hp=2000;ally.stun=200;}
 for(const q of b.units.filter(q=>!q.ally))q.max=q.hp=50000;
 const target=self?u:ally,expect=u.power*(self?W.rejuvenationSelfHeal:W.rejuvenationHeal)[rank]*6;
 let applications=[],borrowed=[],own=[],ticks=[];
 for(let i=0;i<190;i++){b.step();for(const e of b.events){
  if(e.kind==='witchHeal')applications.push(e);
  if(e.kind==='witchPoison'){
   (e.u===ally.key?borrowed:own).push(e);
   const layer=b.units[e.v].witchPoisons.at(-1);
   assert(layer.source===u,'borrowed poison owner');
   near(layer.amount,u.power*W.basicPoisonTick(rank),'borrowed poison equals own');
  }
  if(e.kind==='hit'&&e.dot&&e.u===u.key)ticks.push(e);
 }}
 assert.equal(applications.length,1);
 assert.equal(applications[0].v,target.key);
 near(u.stats.healing,expect,'actual unrounded six-second healing');
 assert.equal(borrowed.length,self?0:3);
 assert(own.length>0&&ticks.length>0,'actual poison ticks');
}
console.log('Rejuvenation: real allied hits, self-cast, ranks 0/1/5, exact healing and poison source verified');
