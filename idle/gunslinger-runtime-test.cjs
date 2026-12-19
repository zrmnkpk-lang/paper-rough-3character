'use strict';
const assert=require('node:assert/strict'), P=require('./engine.js');
const config=P.heroBudget.gunslinger;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function fixture(lead='gunslinger',lv=0){
 const r=P.startSquad(lead,[...new Set([lead,'gunslinger','paladin','hunter'])].slice(0,3));
 const b=P.battle(r),gun=b.units.find(u=>u.id==='gunslinger'),enemies=b.units.filter(u=>!u.ally);
 const [near,far]=enemies;
 assert.ok(far);
 for(const u of b.units){Object.assign(u,{cd:99,skill:99,stun:99});if(!u.ally){u.max=15000;u.hp=enemies.indexOf(u)<2?15000:0;}}
 Object.assign(gun,{x:2,y:7,skills:[lv,lv,lv],stun:0});
 Object.assign(near,{x:2,y:4});Object.assign(far,{x:2,y:1});
 const seen=[];
 const step=(dt=.05)=>{b.step(dt);seen.push(...b.events);return b.events;};
 return {b,gun,near,far,step,seen};
}
{
 const {b,gun,near,far,step}=fixture();
 assert.equal(gun.reach,11);assert.equal(b.units.find(u=>u.id==='paladin').reach,P.heroes.paladin.reach);
 gun.cd=0;
 const hit=step().find(e=>e.kind==='hit'&&e.u===gun.key);
 assert.equal(hit.v,far.key);close(-hit.delta,gun.power*1.15);
 assert.equal(hit.ammo,'standard');assert.equal(gun.heat,15);
 Object.assign(near,{y:3,stun:99});Object.assign(far,{hp:0});
 gun.cd=gun.basicCd=0;
 const nearer=step().find(e=>e.kind==='hit'&&e.u===gun.key);
 close(-nearer.delta,gun.power*1.12);
}
{
 const {b,gun,near,far,step}=fixture('hunter');
 assert.equal(gun.reach,10);gun.cd=0;
 const hit=step().find(e=>e.kind==='hit'&&e.u===gun.key);
 assert.equal(hit.v,far.key);close(-hit.delta,gun.power);
 assert.equal(b.units[0].reach,4);
 assert.ok(near.hp>0);
}
for(const startingShield of [0,50,300]){
 const {gun,far,step,seen}=fixture();
 gun.cd=gun.skill=0;far.shield=startingShield;
 assert.ok(step().some(e=>e.kind==='skill'&&e.v===far.key));
 assert.equal(gun.heat,0);
 step(.5);assert.ok(!seen.some(e=>e.kind==='hit'));
 step(.03);
 const e=seen.find(e=>e.kind==='hit');
 assert.equal(e.ammo,'silver');assert.equal(gun.heat,20);assert.ok(e.fired);
 const nominal=3*gun.power*1.15,shield=Math.min(startingShield,nominal*2);
 close(-e.shieldDelta,shield);close(-e.delta,nominal-shield/2);
 close(gun.stats.damage,nominal+shield/2);
}
{
 const {gun,near,far,step,seen}=fixture();
 gun.cd=0;gun.rage=100;near.hp=800;far.hp=1100;
 assert.ok(step().some(e=>e.kind==='ult'&&e.v===near.key));
 far.hp=700;far.shield=40;
 step(.62);
 const hit=seen.find(e=>e.kind==='hit'),w=seen.find(e=>e.kind==='wounded');
 assert.equal(hit.v,far.key);assert.equal(hit.ammo,'armor-piercing');assert.equal(gun.heat,25);
 close(-hit.shieldDelta,40);close(-hit.delta,8*gun.power*1.15-40);
 close(far.wounded-w.at,5);assert.ok(!near.wounded);
}
for(const [lv,seconds] of [[0,7],[1,7],[2,6],[3,4],[4,3],[5,2]]){
 const {gun,step,b}=fixture('gunslinger',lv);
 gun.heat=90;gun.cd=0;gun.delay=.8;step(.05);
 close(gun.overheat-b.time,seconds);
 assert.equal(gun.heat,100);
 const started=b.time;
 step(1.59);assert.equal(gun.hits,1);
 step(.02);assert.equal(gun.hits,2);
 gun.cd=99;step(started+seconds-b.time);
 assert.equal(gun.overheat,0);assert.equal(gun.heat,0);
}
function attemptSupport(cardId,slot,expected){
 const {gun,far,near,step}=fixture();
 assert.ok(P.enemies.cards[cardId]);
 gun.cd=0;gun.rage=100;far.hp=1000;near.hp=1200;step();step(.62);
 if(slot==='ult')Object.assign(far,{id:cardId,rage:100,skill:99,cd:0,stun:0,reach:99});
 else Object.assign(far,{id:cardId,rage:0,skill:0,cd:0,stun:0,reach:99});
 gun.stun=99;const hp=far.hp;
 step();close(far.hp,hp);assert.equal(far.shield,0);
 far.cd=99;step(5);
 if(slot==='ult')far.rage=100;else{far.rage=0;far.skill=0;}
 far.cd=0;
 step();assert.ok(expected==='heal'?far.hp>hp:far.shield>0);
}
const cards=Object.values(P.enemies.cards);
const heal=cards.find(q=>q.ult.kind==='heal'&&q.ult.count>=2)||cards.find(q=>q.ult.kind==='selfheal');
const shield=cards.find(q=>q.ult.kind==='shield');
attemptSupport(heal.id,'ult','heal');attemptSupport(shield.id,'ult','shield');
console.log('Gunslinger: farthest-target lock, ranged aura, three ammunition types, charge, shield spillover, heat cooldowns, and wound recovery checked.');
