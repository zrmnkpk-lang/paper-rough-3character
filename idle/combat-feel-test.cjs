'use strict';
const assert=require('node:assert/strict');
const P=require('./engine.js');
const CF=require('./combat-feel.js');

const beats={
 basic:{windup:.15,release:.30,end:P.castTime.basic},
 skill:{windup:.19,release:.53,settle:.89,end:P.castTime.skill},
 ult:{release:.62,settle:1.36,end:P.castTime.ult}
};

// 1. Every hero & enemy role gets a valid kinetic profile and weight curve.
for(const id of P.ids){
 const prof=CF.profileFor({ally:true,id});
 assert.ok(prof&&prof.back<0&&prof.fwd>0&&prof.smearDur>0,'hero profile '+id);
 // Anticipation pulls back & squashes before release.
 const pre=CF.attackKinetic('basic',.26,beats.basic,prof,false);
 assert.ok(pre.tx<0&&pre.lean<0&&pre.sy<1&&pre.smear===0,id+' anticipation: '+JSON.stringify(pre));
 // Release snaps forward with an active smear frame.
 const rel=CF.attackKinetic('basic',.34,beats.basic,prof,false);
 assert.ok(rel.tx>0&&rel.smear>0,id+' release snap+smear: '+JSON.stringify(rel));
 // Follow-through settles cleanly rather than staying frozen at full lunge until 0.67s.
 const mid=CF.attackKinetic('basic',.58,beats.basic,prof,false);
 assert.ok(Math.abs(mid.tx)<Math.abs(rel.tx)*.5,id+' follow-through settles: '+JSON.stringify({rel,mid}));
 // End returns cleanly to neutral.
 const done=CF.attackKinetic('basic',beats.basic.end,beats.basic,prof,false);
 assert.deepEqual(done,{tx:0,ty:0,lean:0,sx:1,sy:1,smear:0,smearSkew:0});
 // Ultimate preserves vertical scale (sy === 1) so ultScale height invariants remain exact.
 const ultCast=CF.attackKinetic('ult',.64,beats.ult,prof,false);
 assert.equal(ultCast.sy,1,id+' ult keeps sy=1');
 assert.ok(ultCast.smear>0,id+' ult triggers smear');
 // Reduced motion yields strict neutral.
 assert.deepEqual(CF.attackKinetic('basic',.34,beats.basic,prof,true),done);
}

// 2. Enemies & bosses get melee/ranged/boss anticipation + lunge profiles.
for(const card of Object.values(P.enemies.cards)){
 const prof=CF.profileFor({ally:false,id:card.id,big:card.tier==='boss',reach:card.reach},card);
 const pre=CF.attackKinetic('basic',.25,beats.basic,prof,false);
 const rel=CF.attackKinetic('basic',.35,beats.basic,prof,false);
 assert.ok(pre.tx<0&&rel.tx>0&&rel.smear>0,'enemy '+card.id);
}

// 3. Hit flash & directional recoil classification: HP, heavy/crit, shield-only, DoT, reduced-motion.
const hpNormal=CF.makeHitFlash({delta:-45,shieldDelta:0,action:'basic',critical:false,dot:false},1.0,1,500);
assert.equal(hpNormal.kind,'hp');assert.equal(hpNormal.heavy,false);
const peak=CF.hitReaction(hpNormal,1.02,false);
assert.equal(peak.phase,'hp-peak');assert.ok(peak.rx>0&&peak.rlean>0);
const fade=CF.hitReaction(hpNormal,1.08,false);
assert.equal(fade.phase,'hp-fade');
const end=CF.hitReaction(hpNormal,1.30,false);
assert.equal(end.phase,'');assert.equal(end.rx,0);

// Reduced motion keeps readable flash color while suppressing recoil kick.
const reducedPeak=CF.hitReaction(hpNormal,1.02,true);
assert.equal(reducedPeak.phase,'hp-peak');assert.equal(reducedPeak.rx,0);assert.equal(reducedPeak.rlean,0);

// Critical / ultimate hit triggers heavy flash + stronger recoil.
const hpCrit=CF.makeHitFlash({delta:-90,shieldDelta:0,action:'basic',critical:true,dot:false},2.0,-1,500);
assert.equal(hpCrit.heavy,true);
const critPeak=CF.hitReaction(hpCrit,2.02,false);
assert.equal(critPeak.phase,'hp-heavy');assert.ok(critPeak.rx<0&&Math.abs(critPeak.rx)>Math.abs(peak.rx));

// Shield-absorbed hit triggers distinct shield flash.
const shHit=CF.makeHitFlash({delta:0,shieldDelta:-40,action:'basic',critical:false,dot:false},3.0,1,500);
assert.equal(shHit.kind,'shield');
assert.equal(CF.hitReaction(shHit,3.02,false).phase,'shield-peak');
assert.equal(CF.hitReaction(shHit,3.07,false).phase,'shield-fade');

// DoT tick triggers subtle pulse with zero recoil jitter.
const dotHit=CF.makeHitFlash({delta:-12,shieldDelta:0,action:'passive',dot:true},4.0,1,500);
const dotReact=CF.hitReaction(dotHit,4.02,false);
assert.equal(dotReact.phase,'dot');assert.equal(dotReact.rx,0);

// Zero damage creates no flash.
assert.equal(CF.makeHitFlash({delta:0,shieldDelta:0},5.0,1,500),null);

console.log('Combat feel unit tests passed: 18 heroes, 51 enemies, anticipation/snap/smear/follow-through curves, and HP/crit/shield/DoT/reduced-motion hit reactions verified.');
