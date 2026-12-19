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
 close(u.shield,29*4*1.3);close(others[0].shield,29*1.3);close(others[1].shield,0);
 assert.equal(cast('ult').filter(e=>e.kind==='ward').length,3);
 const freshWard=u.wards.find(q=>q.key==='paladin-ult');assert.ok(freshWard?.left>0);
 const life=others[0].hp;step(40);close(others[0].hp-life,29*.2,'heal is not reduced when three targets are shielded');
 const wards=step(80);assert.equal(u.wards.includes(freshWard),false);
 assert.ok(wards.some(e=>e.kind==='shield-expire'&&e.u===u.key));
}
{
 const {u,foes,cast}=fixture('nightwatch',{captain:'warden'});
 foes[0].x=u.x;foes[0].y=u.y-2;
 foes[1].x=u.x;foes[1].y=u.y-2.7;
 foes[2].x=u.x;foes[2].y=u.y-2.81;
 const ev=cast('skill');assert.equal(ev.find(e=>e.kind==='taunt').v,foes[0].key);
 close(u.shield,28);assert.equal(foes[1].taunt,0);
 const ult=cast('ult');assert.deepEqual(ult.filter(e=>e.kind==='stun').map(e=>e.v),[foes[0].key]);assert.ok(foes[1].taunt>0);assert.equal(foes[2].taunt,0);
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
 assert.deepEqual(wave.filter(e=>e.kind==='hit'&&!e.dot).map(e=>e.v),[first.key]);assert.ok(b.time>0);
}
{
 const {u,others,foes,step,cast}=fixture('druid',{levels:[5,5,5]});
 others[0].y=3;others[0].hp-=100;others[1].y=4;u.y=2;
 const first=step(100);assert.equal(first.filter(e=>e.kind==='shield').length,1);
 close(others[0].shield,33*2*1.5);close(u.shield,0);close(others[0].stats.healing,0);close(u.stats.healing,33*.45*1.5);
 assert.equal(cast('skill').filter(e=>e.kind==='thorns').length,2);
 const vine=cast('ult');assert.equal(vine.filter(e=>e.kind==='root').length,3);
 const targets=foes.map(q=>q.hp);const dots=step(61);assert.equal(dots.filter(e=>e.dot).length,9);
 foes.forEach((q,i)=>close(targets[i]-q.hp,33*.5));
}
{
 const {u,foes,cast,step}=fixture('blossom',{levels:[5,5,4]});
 foes[1].power=999;const open=step(1);assert.equal(open.find(e=>e.kind==='weakness').v,foes[1].key);close(foes[1].weakness,8.75);
 const sleep=cast('ult');assert.equal(sleep.filter(e=>e.kind==='sleep').length,3);assert.equal(sleep.filter(e=>e.kind==='hit').length,0);
 const improved=fixture('blossom',{levels:[1,1,5]});improved.cast('ult');close(improved.foes[0].sleep-improved.b.time,6,'Lv5 sleep capped at 6 even as captain');
 const until=foes[0].sleep;foes[0].y=2;cast('basic');assert.equal(foes[0].sleep,until);assert.ok(u.hp>0);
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
console.log('Six hero skill redesigns verified: shielding, taunt, fireball/wave, vines, sleep, healing pulses, and save migration.');
