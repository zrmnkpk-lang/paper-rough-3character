'use strict';
const a=require('node:assert/strict'),P=require('./engine.js'),K=P.heroBudget.captain;
const near=(x,y,msg='')=>a.ok(Math.abs(x-y)<1e-6,msg+' '+x+' != '+y);
function scene({lead='captain',levels=[1,1,1],ids=['captain','cleric','ember'],preview=false,seed=23,skipCaptainOpening=true}={}){
 const r=P.startSquad(lead,ids);r.enemySeed=seed;
 r.party.find(x=>x.id==='captain').skills=levels.slice();
 const b=P.battle(r,{preview,skipCaptainOpening}),u=b.units.find(x=>x.id==='captain'),foes=b.units.filter(q=>!q.ally),friends=b.units.filter(q=>q.ally&&q!==u);
 for(const q of b.units)Object.assign(q,{hp:1e5,max:1e5,reach:20,cd:200,skill:200,rage:0});
 Object.assign(u,{x:2.6,y:4.2});
 friends.forEach((q,i)=>Object.assign(q,{x:2.6+i*.9,y:5.15+i*.4}));
 foes.forEach((q,i)=>Object.assign(q,{x:2.6+i*.2,y:3.2-i*.8}));
 const run=d=>{const out=[];for(let i=0;i<Math.round(d/.05);i++){b.step();out.push(...b.events);}return out};
 const cast=(kind,caster=u)=>{caster.cd=0;caster.rage=kind==='ult'?100:0;caster.skill=kind==='skill'?0:200;const events=run(.05);caster.cd=200;return events;};
 return {r,b,u,foes,friends,run,cast};
}
a.deepEqual(K.healPerSecond,[.15,.20,.25,.30,.35,.40]);
a.deepEqual(K.chantCooldown,[9,8,7,6,5,4]);
{ // Real opening cast at all ranks, not tied to the leader, nor fired during deployment.
 for(const lead of ['cleric','captain'])for(const rank of [0,1,2,3,4,5]){
  const {u,friends,run}=scene({lead,levels:[1,rank,1],skipCaptainOpening:false});
  friends[1].hp=40000;
  const ev=run(.05);a.equal(ev.filter(e=>e.kind==='skill'&&e.u===u.key).length,1);
  near(u.skill,K.chantCooldown[rank]-.05);
  const served=run(.5).filter(e=>e.kind==='rumApply'&&e.action==='skill');
  a.deepEqual(served.map(e=>e.v),[u.key,friends[1].key]);
  a.equal(run(.8).filter(e=>e.kind==='skill'&&e.u===u.key).length,0);
 }
 const setup=scene({preview:true,skipCaptainOpening:false});
 a.equal(setup.run(1).filter(e=>e.kind==='skill'&&e.u===setup.u.key).length,0);
}
{ // Opening is one-shot, absent in formation and under another leader.
 for(const [lead,preview,n] of [['captain',false,3],['captain',true,0],['cleric',false,0]]){
  const s=scene({lead,preview}),ev=s.run(.05);
  a.equal(ev.filter(e=>e.kind==='rumApply'&&e.action==='leader').length,n);
  a.equal(s.run(.9).filter(e=>e.kind==='rumApply').length,0);
 }
}
{
 const {b,u,friends,foes,run,cast}=scene();run(.05);
 const [weak,other]=friends;
 Object.assign(weak,{max:1e5,hp:5e4});Object.assign(other,{max:60000,hp:45000});
 const q=foes[0];q.power=40;q.cd=0;
 const old=u.hp;run(.05);near(old-u.hp,40,'Rum no longer mitigates damage');
 const begin=cast('skill');a.ok(begin.some(e=>e.kind==='skill'));near(u.skill,8);
 const chanted=run(.50);
 a.deepEqual(chanted.filter(e=>e.kind==='rumApply').map(e=>e.v),[u.key,weak.key]);
 a.equal(u.rum.length,2);a.equal(other.rum.length,1);
 near(u.rum[0].until,u.rum[1].until);a.ok(u.rum[1].until>10);
 const oldWeak=weak.hp;run(.55);near(weak.hp-oldWeak,2*u.power*K.healPerSecond[1],'one shared tick includes both active layers');
 Object.assign(weak,{stun:100,wounded:100,weakness:100});
 const getThird=cast('skill').concat(run(.55));
 a.equal(weak.stun,0);a.equal(weak.wounded,0);a.equal(weak.weakness,0);a.ok(getThird.some(e=>e.kind==='cleanse'&&e.v===weak.key));
 a.equal(getThird.filter(e=>e.kind==='rumBurst').length,2);
 const actual=getThird.find(e=>e.kind==='heal'&&e.v===weak.key&&e.action==='skill'&&e.amount>20);
 a.ok(actual);near(actual.delta,u.power*K.burstHeal[1],'third layer burst, unaffected by skill heal normalization');
 a.equal(u.rum.length,3);a.equal(weak.rum.length,3);
 const repeated=cast('skill').concat(run(.55));a.ok(!repeated.some(e=>e.kind==='rumBurst'||e.kind==='cleanse'),'refreshing a full stack cannot burst/cleanse again');a.ok(repeated.some(e=>e.kind==='rumRage'&&e.v===weak.key));
 a.equal(u.rum.length,3);a.ok(u.rum.every(x=>x.until===u.rum[0].until&&x.until>10));
 run(10.6);a.equal(u.rum.length,0);
}
for(const [lv,cd] of [[0,9],[1,8],[2,7],[3,6],[4,5],[5,4]]){
 const {u,cast,friends,run}=scene({levels:[5,lv,1]});friends.forEach(q=>q.hp=0);
 cast('skill');near(u.skill,cd);const chant=run(.55).filter(e=>e.kind==='rumApply'&&e.action==='skill');
 a.deepEqual(chant.map(e=>e.v),[u.key]);
}
{
 const {u,friends,foes,run,cast}=scene({levels:[1,1,5]});
 // Off-row captain, one enemy exactly tangent and one .01 beyond radius.
 Object.assign(u,{x:1.9,y:4.2});
 Object.assign(friends[0],{x:1.6,y:5.6});
 Object.assign(friends[1],{x:4.12,y:5.7});
 foes.forEach((f,i)=>Object.assign(f,{x:[1.6,4.10,4.11][i],y:[3.2,1.8,.8][i]}));
 cast('ult');const events=run(8),route=events.find(e=>e.kind==='captainShip');
 near(route.radius,2.5);near(route.warningRadius,2);near(route.length,5.6);
 near(route.start.x,1.6);near(route.end.x,1.6);near(route.start.y,6.2);near(route.end.y,1.2);
 const distance=route.start.y-route.end.y;
 near(route.duration,Math.max(1.2,distance/5.6)/.7);
 const speed=distance/route.duration;
 const hit=events.filter(e=>e.kind==='hit'&&e.action==='ult'),round=events.filter(e=>e.kind==='rumApply'&&e.action==='ult');
 a.deepEqual(hit.map(e=>e.v),foes.slice(0,2).map(q=>q.key),'2.5 tangent included, 2.51 excluded');
 a.ok(hit.every(e=>Math.abs(-e.delta-u.power*K.shipDamage[5])<1e-6));
 for(const [i,e] of hit.entries()){
  const xOffset=foes[i].x-route.start.x,alongReach=Math.sqrt(Math.max(0,route.radius**2-xOffset**2));
  const expected=route.at+(route.start.y-foes[i].y-alongReach)/speed;
  a.ok(e.at>=expected-1e-8&&e.at<=expected+.0500001,'first actual circle contact');
 }
 a.deepEqual(round.map(e=>e.v).sort(),[friends[0].key,u.key].sort());
 events.filter(e=>e.kind==='stun').forEach(e=>near(e.until-e.at,2.5));
}
{ // Small skill delivers ten shared-clock heals, using the shared passive amount.
 const {u,friends,run,cast}=scene({lead:'cleric',levels:[1,1,1]});
 u.hp=50000;friends[0].hp=40000;friends[1].hp=60000;
 const old=u.hp,partner=friends[0],oldPartner=partner.hp;
 cast('skill');run(10.6);
 near(u.hp-old,u.power*K.healPerSecond[1]*10);
 near(partner.hp-oldPartner,u.power*K.healPerSecond[1]*10);
}
{ // Crossing through the entire radius in one tick hits once. The ship never follows its target.
 const {u,foes,run,cast}=scene({lead:'cleric'});
 Object.assign(u,{x:2.6,y:4.2});foes.forEach((q,i)=>Object.assign(q,{x:[2.6,-.2,5.4][i],y:[3.5,6.1,6.1][i]}));
 cast('ult');const initial=run(.65),route=initial.find(e=>e.kind==='captainShip');a.ok(route);
 const sourceX=route.start.x;foes[0].x=4.3;foes[1].x=5.4;
 const cross=run(.05).filter(e=>e.kind==='captainShipHit'&&e.v===foes[1].key);a.equal(cross.length,1);
 near(route.end.x,sourceX);near(route.end.y,1.5);foes[1].x=sourceX;
 a.ok(!run(4).some(e=>e.kind==='captainShipHit'&&e.v===foes[1].key));
}
for(let seed=1;seed<=16;seed++){
 const {cast,run,u,foes}=scene({seed});run(.05);
 for(let i=0;i<2;i++){cast('skill');run(.5);}
 a.equal(u.rum.length,3);const q=foes[0],old=q.hp,ev=cast('basic');
 a.ok(!ev.some(e=>e.kind==='rumMiss'));near(old-q.hp,u.power);
}
for(const rank of [0,1,2,3,4,5]){
 const {u,friends,run,cast}=scene({lead:'cleric',levels:[rank,1,1]});run(.05);
 u.rage=0;friends[0].hp=50000;friends[0].rage=0;
 cast('skill');const out=run(.5).filter(e=>e.kind==='rumRage');
 a.equal(out.length,2);out.forEach(e=>near(e.amount,K.rageGain[rank]));
 near(u.rage,K.rageGain[rank]+.55*4.5);
 cast('skill');u.rage=99;const capped=run(.5).filter(e=>e.kind==='rumRage'&&e.v===u.key);
 // No artificial over-cap or extra periodic rage. A naturally full bar gets no cue.
 a.ok(u.rage<=100);a.ok(capped.every(e=>e.amount<=1));
}
{
 const {b,u,friends,run,cast}=scene({ids:['captain','tinkerer','cleric']});
 const [tink,cleric]=friends;cast('ult',tink);run(.7);const tower=b.units.find(q=>q.summon==='tower');a.ok(tower);
 Object.assign(tower,{x:u.x,y:5.5,hp:1,cd:200});cleric.hp-=1000;
 cast('skill');const chant=run(.55).filter(e=>e.kind==='rumApply'&&e.action==='skill');a.deepEqual(chant.map(e=>e.v),[u.key,cleric.key]);
 cast('ult');const out=run(2.25);
 a.ok(!out.some(e=>e.kind==='rumApply'&&e.v===tower.key));
 a.equal(tower.hp,1);a.ok(!out.some(e=>e.kind==='heal'&&e.v===tower.key));
}
console.log('Captain: opener, shared 10 s layer expiry/healing, one burst and cleanse on stacking, scaled rage and no basic miss, cooldown progression, exact moving route, and unhealable constructs passed.');

{ // Stagger grants eight seconds apart: the first stack must survive its
 // original expiration, and each refresh (even at max stacks) renews all.
 const {b,u,friends,run,cast}=scene({lead:'cleric',levels:[0,1,1]});u.hp=30000;friends[0].hp=30000;
 cast('skill');let one=run(.55).find(e=>e.kind==='rumApply'&&e.v===u.key);a.ok(one);near(u.rum[0].until,one.at+10);
 run(7.4);cast('skill');let two=run(.55).find(e=>e.kind==='rumApply'&&e.v===u.key);a.ok(two);a.equal(u.rum.length,2);a.ok(u.rum.every(s=>s.until===two.until));
 run(2.2);a.ok(b.time>one.until);a.equal(u.rum.length,2);const before=u.hp;run(1);near(u.hp-before,u.power*K.healPerSecond[0]*2,'both renewed stacks heal on shared cadence');
 cast('skill');const third=run(.55);a.equal(u.rum.length,3);a.equal(third.filter(e=>e.kind==='rumBurst'&&e.v===u.key).length,1);a.ok(u.rum.every(s=>s.until===u.rum[0].until));
 run(3);cast('skill');const full=run(.55);a.equal(full.filter(e=>e.kind==='rumBurst'&&e.v===u.key).length,0);a.equal(u.rum.length,3);a.ok(u.rum.every(s=>s.until===u.rum[0].until));
 const last=u.rum[0].until;run(1);const health=u.hp;run(Math.ceil((last-b.time+1)/.05)*.05);a.equal(u.rum.length,0);a.ok(u.hp>health);const done=u.hp;run(1);near(u.hp,done,'no ticking after expiry');
}
console.log('Staggered and capped refreshes preserve all stacks; shared ticks stop at expiry.');
