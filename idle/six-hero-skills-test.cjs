'use strict';
const assert=require('node:assert/strict'),P=require('./engine.js');
const TOL=1e-6;
const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<TOL,msg||a+' versus '+b);
function fixture(id,{captain=id,levels=[1,1,1],companions=['warden','hunter'],foeCount=companions.length+1}={}){
 const r=P.run(captain);r.enemySeed=242;
 r.party=[id,...companions].map((id,j)=>({id,cell:P.cells.filter(q=>q.ally)[j+3].id,hp:P.heroes[id].hp,skills:j===0?levels:[1,1,1]}));
 const b=P.battle(r),u=b.units[0],foes=b.units.filter(q=>!q.ally).slice(0,foeCount),others=b.units.filter(q=>q.ally&&q!==u);
 b.units.forEach((q,i)=>{if(!q.ally&&!foes.includes(q))q.hp=0;else if(!q.ally){q.hp=q.max=10000;q.x=2.61;q.y=1+i*.1;}
  else{q.x=2.61;q.y=4.25;}q.stun=200;q.cd=200;q.skill=200;});
 function cast(kind){u.stun=0;u.cd=0;u.skill=kind==='skill'?0:200;u.rage=kind==='ult'?100:0;const events=step(1);u.stun=200;return events;}
 function step(n){const events=[];for(let i=0;i<n;i++){b.step();events.push(...b.events);}return events;}
 return {r,b,u,foes,others,cast,step};
}
{
 const {u,others,cast,step}=fixture('paladin',{levels:[1,5,5]});others[0].hp=100;others[1].hp=200;
 const events=step(1);assert.equal(events.filter(e=>e.kind==='shield').length,2);
 close(u.shield,29*4*1.3*1.5*1.5);close(others[0].shield,29*1.3*1.5*1.5);close(others[1].shield,0);
 assert.equal(cast('ult').filter(e=>e.kind==='ward').length,3);
 const freshWard=u.wards.find(q=>q.key==='paladin-ult');assert.ok(freshWard?.left>0);
 const life=others[0].hp;step(40);close(others[0].hp-life,29*((20-2.4)/3/5*.9/4),'heal is not reduced when three targets are shielded');
 const wards=step(120);assert.equal(u.wards.includes(freshWard),false);
 assert.ok(wards.some(e=>e.kind==='shield-expire'&&e.u===u.key));
}
{
 const {u,foes,cast}=fixture('nightwatch',{captain:'warden'});
 foes[0].x=u.x;foes[0].y=u.y-2;
 foes[1].x=u.x;foes[1].y=u.y-2.7;
 foes[2].x=u.x;foes[2].y=u.y-2.81;
 const ev=cast('skill');assert.equal(ev.find(e=>e.kind==='taunt').v,foes[0].key);
 close(u.shield,28*(3.75*15/8-1.4)*1.5);assert.equal(foes[1].taunt,0);
 const ult=cast('ult');assert.equal(ult.filter(e=>e.kind==='hit').length,2);ult.filter(e=>e.kind==='hit').forEach(e=>close(-e.delta,28*(10*2/3-2.5*.14-2.5*.45)));assert.deepEqual(ult.filter(e=>e.kind==='stun').map(e=>e.v),[foes[0].key]);assert.ok(foes[1].taunt>0);assert.equal(foes[2].taunt,0);
 const opened=fixture('nightwatch');const lead=opened.step(1);assert.equal(lead.filter(e=>e.kind==='taunt').length,3);assert.ok(opened.foes.every(q=>q.taunt===5));
}
{
 const {b,u,others,foes,cast,step}=fixture('ember');
 step(20);close(u.rage,5.5);close(others[0].rage,5.5);close(foes[0].rage,4.5);
 const first=foes[0];first.y=2;foes[1].y=1;foes[2].y=.9;
 const small=cast('skill');assert.ok(small.some(e=>e.kind==='skill'));
 const fly=step(30);
 assert.equal(fly.filter(e=>e.kind==='fireball').length,3);
 assert.equal(fly.filter(e=>e.kind==='hit'&&!e.dot&&e.projectileResolved).length,3);
 assert.equal(fly.filter(e=>e.kind==='burn').length,3);
 const more=step(60);assert.equal(more.filter(e=>e.kind==='hit'&&e.dot).length+fly.filter(e=>e.kind==='hit'&&e.dot).length,6);assert.equal(first.burnStacks,0);
 first.x=u.x-2;foes[1].x=u.x+2.01;foes[2].y=u.y+.1;
 cast('ult');const wave=step(50);const event=wave.find(e=>e.kind==='firewave');assert.equal(event.width,4);assert.equal(event.src.x,event.dst.x);assert.ok(event.src.y>event.dst.y);
 close(event.travel,Math.max(.1,(event.src.y-event.dst.y)/4)/1.5);
 const hits=wave.filter(e=>e.kind==='hit'&&!e.dot);
 assert.deepEqual(hits.map(e=>e.v),[first.key]);
 const arrival=event.at+event.travel*(event.src.y-first.y)/(event.src.y-event.dst.y);
 assert.ok(hits[0].at>=arrival-1e-8&&hits[0].at<=arrival+.05+1e-8);
 assert.ok(b.time>0);
}
{
 const {u,others,foes,step,cast}=fixture('druid',{levels:[5,5,5]});
 others[0].y=1.5;others[0].hp-=100;others[1].y=4;u.y=2;
 const first=step(100);assert.equal(first.filter(e=>e.kind==='shield').length,1);
 close(others[0].shield,33*(2.5*2.5-.5)*1.5*1.5);close(u.shield,0);close(others[0].stats.healing,0);close(u.stats.healing,33*.45*1.5);
 assert.equal(cast('skill').filter(e=>e.kind==='thorns').length,2);
 const vine=cast('ult');assert.equal(vine.filter(e=>e.kind==='root').length,3);
 const targets=foes.map(q=>q.hp);const dots=step(61);assert.equal(dots.filter(e=>e.dot).length,9);
 foes.forEach((q,i)=>close(targets[i]-q.hp,33*(16*2/3-4*.375)*3/5*1.2));
}
{
 const {b,foes,cast}=fixture('blossom',{captain:'warden'});
 foes[1].power=999;
 const debuffs=cast('skill').filter(e=>e.kind==='weakness');
 assert.equal(debuffs.length,1);assert.equal(debuffs[0].v,foes[1].key);
 close(debuffs[0].strength,.40);close(debuffs[0].until-b.time,7);
 const Budget=require('./hero-combat-budget.js'),copy=require('./skill-player-copy.js');
 assert.match(copy.brief(Budget,'blossom','skill',1),/虚弱 7 秒.*伤害降低 40%/);
}
{
 const {u,foes,cast,step}=fixture('blossom',{levels:[5,5,4]});
 foes[1].power=999;const open=step(1);assert.equal(open.find(e=>e.kind==='weakness').v,foes[1].key);close(foes[1].weakness,8.75);close(open.find(e=>e.kind==='weakness').strength,.50);
 const sleep=cast('ult');assert.equal(sleep.filter(e=>e.kind==='sleep').length,3);assert.equal(sleep.filter(e=>e.kind==='hit').length,0);
 const improved=fixture('blossom',{levels:[1,1,5]});improved.cast('ult');close(improved.foes[0].sleep-improved.b.time,6,'Lv5 sleep capped at 6 even as captain');
 const until=foes[0].sleep;foes[0].y=2;cast('basic');assert.equal(foes[0].sleep,until);assert.ok(u.hp>0);
}
{
 const {u,others,cast,step}=fixture('cleric',{captain:'warden',levels:[0,0,0]});
 const target=others[0];target.hp=100;target.max=1500;
 const now=target.hp;const heal=cast('skill').find(e=>e.kind==='heal');
 assert.equal(heal.v,target.key);close(target.hp-now,u.power*2.7);
 [u,...others].forEach(q=>{q.hp=100;q.max=1500;});
 cast('ult');const events=step(200);
 for(const q of [u,...others]){
  const ticks=events.filter(e=>e.kind==='heal'&&e.u===u.key&&e.v===q.key);
  assert.equal(ticks.length,10);close(ticks.reduce((sum,e)=>sum+e.delta,0),u.power*2.4);
 }
}
{
 const {u,others,cast,step}=fixture('cleric',{levels:[5,5,1]});
 others[0].hp-=150;others[0].root=99;
 const clear=cast('skill');assert.ok(clear.some(e=>e.kind==='cleanse'));assert.equal(others[0].root,0);
 const ult=cast('ult');assert.equal(ult.filter(e=>e.kind==='regen').length,3);
 // Deliberately hand each recipient enough missing health to count ten full ticks.
 for(const q of [u,...others]){q.hp=100;q.max=10000;}
 const first=step(600);const earlyHealing=u.stats.healing;
 // An explicit second heal after the first snapshot raises the second wave.
 others[0].hp-=100;cast('skill');
 const events=[...first,...step(300)];const pulses=events.filter(e=>e.kind==='leader');assert.deepEqual(pulses.map(e=>e.second),[30,45]);assert.ok(events.filter(e=>e.kind==='hit'&&e.action==='leader').length===6);
 const strikes=events.filter(e=>e.kind==='hit'&&e.action==='leader');
 for(const e of strikes.slice(0,3))close(e.delta,-earlyHealing*.5/3);
 for(const e of strikes.slice(3))close(e.delta,-u.stats.healing*.5/3);
 assert.ok(strikes[3].amount>strikes[0].amount,'second cumulative snapshot includes intervening healing');
}
{
 const r=P.run('nightwatch');delete r.captainRedesignVersion;
 r.party=[{id:'nightwatch',hp:Math.round(P.heroes.nightwatch.hp*1.15/2),cell:18,skills:[1,2,3]}];
 P.migrate(r);assert.ok(Math.abs(r.party[0].hp-P.heroes.nightwatch.hp/2)<=1);const hp=r.party[0].hp;P.migrate(r);assert.equal(r.party[0].hp,hp);assert.deepEqual(r.party[0].skills,[1,2,3]);
}
// Actionable target selection: a fully healthy control victim can still need Lv.5 cleanse.
{
 const {u,others,cast}=fixture('cleric',{levels:[1,5,1]});
 others.forEach(q=>{q.stun=0;});others[1].sleep=40;others[1].sleepEffect={wakeAt:Infinity};
 const result=cast('skill');
 assert.equal(result.find(e=>e.kind==='cleanse').v,others[1].key);
 assert.equal(others[1].sleep,0);assert.equal(others[1].sleepEffect,null);
 assert.ok(!result.some(e=>e.kind==='heal'&&e.u===u.key));
}
{
 const {u,others,cast}=fixture('cleric',{levels:[1,4,1]});
 others.forEach(q=>{q.stun=0;});others[1].root=40;
 assert.ok(!cast('skill').some(e=>e.kind==='skill'&&e.u===u.key),'no full-health cast without a useful cleanse');
}
{
 const {u,others,foes,step}=fixture('nightwatch');
 const attacker=foes[0];
 // A legal enemy whose ult normally seeks the weakest hero.
 assert.equal(P.enemies.cards.hound.ult.kind,'weak');
 attacker.id='hound';attacker.cd=0;attacker.stun=0;attacker.rage=100;attacker.reach=10;
 others[0].hp=25;
 const ev=step(1);assert.ok(ev.some(e=>e.kind==='hit'&&e.u===attacker.key&&e.v===u.key));
 assert.ok(!ev.some(e=>e.kind==='hit'&&e.u===attacker.key&&e.v===others[0].key),'single-target ult cannot bypass taunt');
}
{
 const {u,foes,cast}=fixture('nightwatch');
 foes[0].x=u.x;foes[0].y=u.y-1.5;foes[0].stunImmune=true;
 const ult=cast('ult');
 assert.ok(ult.some(e=>e.kind==='taunt'&&e.v===foes[0].key));
 assert.ok(ult.some(e=>e.kind==='hit'&&e.v===foes[0].key));
 assert.ok(!ult.some(e=>e.kind==='stun'&&e.v===foes[0].key),'stun immunity is separate from taunt');
}
{
 const {b,u,foes,cast,step}=fixture('ember');
 const q=foes[0];q.x=u.x;q.y=u.y-.65;
 foes.slice(1).forEach(v=>v.y=u.y+.25);
 cast('ult');assert.ok(step(13).some(e=>e.kind==='firewave'));
 // Move through the old front between two ticks. Point-only collision misses it.
 q.y=u.y+.02;
 const crossing=step(1);
 assert.equal(crossing.filter(e=>e.kind==='hit'&&e.v===q.key&&!e.dot).length,1);
 assert.equal(step(6).filter(e=>e.kind==='hit'&&e.v===q.key&&!e.dot).length,0);
}
{
 const {b,u,others,cast}=fixture('paladin');
 others.forEach(q=>{q.hp-=99;});
 cast('ult');
 const ward=u.wards.find(w=>w.key==='paladin-ult');
 assert.ok(ward);
 b.step(8.5);
 const events=b.events.filter(e=>e.kind==='heal'&&e.v===others[0].key);
 assert.equal(events.length,4);[2,4,6,8].forEach((sec,i)=>close(events[i].at,ward.until-8+sec));
 const expiration=b.events.findIndex(e=>e.kind==='shield-expire'&&e.v===others[0].key);
 assert.ok(b.events.indexOf(events[3])<expiration,'terminal shield heal precedes its exact expiry');
}
{
 const {b,u,foes,cast}=fixture('ember');
 const q=foes[0];q.x=u.x;q.y=u.y-3;
 const trigger=cast('skill').find(e=>e.kind==='skill');
 const due=trigger.at+.53+3/8;
 q.shield=100;q.wards=[{key:'expiry-test',left:100,until:due,generation:1}];
 b.step(1);
 const expires=b.events.findIndex(e=>e.kind==='shield-expire'&&e.v===q.key);
 const impact=b.events.findIndex(e=>e.kind==='hit'&&e.v===q.key&&!e.dot);
 assert.ok(expires>=0&&impact>expires,'an equal-deadline projectile cannot consume an expiring ward');
 close(b.events[impact].at,due);
 assert.ok(b.events[impact].amount>0);assert.ok(b.events[impact].shieldDelta===0);
}
{
 const {u,others,step,cast}=fixture('druid',{levels:[5,5,1]});
 u.y=1.7;others[0].y=2.5;others[1].y=4;u.hp-=250;
 const passive=step(100);
 assert.ok(passive.some(e=>e.kind==='shield'&&e.u===u.key&&e.v===u.key));
 close(u.shield,33*(2.5*2.5-.5)*1.5*1.5);close(u.stats.healing,33*.45*1.5);
 const skill=cast('skill');
 assert.deepEqual(skill.filter(e=>e.kind==='thorns').map(e=>e.v),[u.key,others[0].key]);
 const heal=skill.find(e=>e.kind==='heal');
 assert.equal(heal.v,u.key);close(heal.delta,33*1.35*2*1.5*1.5);
 close(others[1].thorns,0);
}
{
 const {u,step,cast}=fixture('druid',{levels:[1,5,1],companions:[]});
 const passive=step(100);
 assert.ok(passive.some(e=>e.kind==='shield'&&e.v===u.key));
 assert.deepEqual(cast('skill').filter(e=>e.kind==='thorns').map(e=>e.v),[u.key]);
}
console.log('Six hero skill redesigns verified: shielding, taunt, fireball/wave, vines, sleep, healing pulses, and save migration.');
