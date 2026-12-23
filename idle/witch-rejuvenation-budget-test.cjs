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

// Mirror the actual one-cast skill lab and its rank-aware cutoff. Damage
// owned by the active caster in previewCapture includes borrowed poison,
// but excludes the supporting ally's own ordinary attacks.
for(const rank of [0,1,2,3,4,5]){
 const b=P.battle(V.create(P,'witchdoctor','skill',rank),{skipCaptainOpening:true});
 const u=V.arrange(b,'witchdoctor','skill'),ally=b.units.find(q=>q.ally&&q!==u);
 const end=b.time+V.duration('witchdoctor','skill',rank,P.heroBudget);
 let cast=false,casts=0,stacks=0,ticks=0,damage=0;
 while(!b.result&&b.time<end-1e-8){
  b.step();
  for(const e of b.events){
   V.afterEvent('witchdoctor','skill',u,b.units,e);
   if(e.kind==='skill'&&e.u===u.key){casts++;if(!cast){cast=true;u.cd=200;u.skill=200;}}
   if(e.kind==='witchPoison'&&e.u===ally.key)stacks++;
   if(e.kind==='hit'&&e.dot&&e.u===u.key){ticks++;damage+=Math.max(0,-(e.delta||0))+Math.max(0,-(e.shieldDelta||0));}
  }
 }
 const duration=rank===5?W.poisonCapDuration:W.poisonDuration;
 assert.equal(casts,1);assert.equal(stacks,3);assert.equal(ally.hits,3);assert.equal(ticks,3*duration);
 near(damage,3*duration*u.power*W.basicPoisonTick(rank),'full preview damage');
 assert(!b.units.some(q=>q.witchPoisons?.some(p=>p.source===u)),'all layers settled at preview end');
}
console.log('Single-cast lab: all 18/24 poison ticks settled and shown before rank-aware cutoff');
