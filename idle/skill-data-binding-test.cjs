'use strict';
// Validate English & Chinese surfaces across the roster, including mutation probes so matching
// hard-coded numbers cannot accidentally count as data binding.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const P=require('./engine.js'),B=P.heroBudget,E=require('./en-hero-copy.js'),I=require('./i18n.js'),C=require('./skill-player-copy.js');
const pretty=(r)=>String(Number(((r.unit==='%'?100:1)*r.value).toFixed(2)))+(r.unit==='%'?'%':'');
const cjk=/[\u3400-\u9fff]/, invalid=/undefined|NaN|Infinity/;
const ids=P.ids;
assert.equal(ids.length,18);
assert.deepEqual(new Set(Object.keys(E)),new Set(ids));
let cases=0,upgradeCards=0;
for(const id of ids){
 assert.equal(I.HEROES_EN[id].leaderBrief,B.leaderSummary(id,true));
 assert(E[id].leader.includes(B.leaderSummary(id,true)));
 for(let i=0;i<3;i++)for(let l=0;l<=B.skillCap;l++){
  const full=E[id].skills[i].describe(l,B),rows=B.skillNumbers(id,i,l),key=id+'/'+i+'/'+l;
  assert(rows.length&&rows.every(r=>Number.isFinite(r.value)),key);
  assert(full.includes(B.skillTiming(id,i,l,true)),key+' timing');
  assert(!invalid.test(full)&&!cjk.test(full),key+' invalid EN');
  for(const r of rows){assert(I.SKILL_COPY_EN.ruleLabels[r.label],key+' missing translation '+r.label);assert(full.includes(I.SKILL_COPY_EN.ruleLabels[r.label]+': '+pretty(r)),key+' missing field '+r.label);}
  assert(!/\d+[- ]seconds? (?:cooldown|shield)/i.test(full),key+' duplicated prose timing');
  for(const lang of ['zh','en']){
   I.setLang(lang);const brief=C.brief(B,id,i,l);
   assert(brief.includes(B.skillTiming(id,i,l,lang==='en')),key+' brief timing '+lang);
   assert(!invalid.test(brief)&&!(lang==='en'&&cjk.test(brief)),key+' invalid brief '+lang);
   for(const r of rows)assert(brief.includes(pretty(r)),key+' all skill fields '+lang+' '+r.label);
   const upgrade=B.nextUpgrade(id,i,l);
   if(upgrade){
    const diff=C.changes(B,id,i,upgrade);
    assert(diff.length>0&&!invalid.test(diff.join(''))&&!(lang==='en'&&cjk.test(diff.join(''))),key+' invalid upgrade '+lang);
    const then=new Map(B.skillNumbers(id,i,l).map(r=>[r.label,r]));
    for(const r of B.skillNumbers(id,i,upgrade.to)){
     const old=then.get(r.label);
     if(old&&pretty(old)!==pretty(r))assert(diff.some(d=>d.includes(pretty(old)+' → '+pretty(r))),key+' missing real delta '+lang+' '+r.label);
    }
    upgradeCards++;
   }
  }
  cases++;
 }
}
const probe={...B,skillNumbers:(id,i,l)=>[{label:'劲风伤害',value:9.8765+Number(l),unit:'%'}],skillTiming:(_id,_i,_l,en)=>en?'CLOCK/EN':'CLOCK/ZH'};
const full=E.stormcaller.skills[1].describe(0,probe);
assert(full.includes('987.65%')&&full.includes('CLOCK/EN'));
for(const lang of ['zh','en']){
 I.setLang(lang);const out=C.brief(probe,'stormcaller',1,0);
 assert(out.includes('987.65%')&&out.includes('CLOCK/'+lang.toUpperCase()));
 assert(C.changes(probe,'stormcaller',1,{from:0,to:1,before:'',after:''})[0].includes('987.65% → 1087.65%'));
}
I.setLang('zh');
// Simulate browser script order: localization exists before combat config is registered.
const box=vm.createContext({});
vm.runInContext(fs.readFileSync(require.resolve('./i18n.js'),'utf8')+';globalThis.i18n=PaperI18n',box);
vm.runInContext('const PaperHeroBudget={leaderSummary:(id,en)=>"LIVE "+id+" "+en}',box);
assert.equal(box.i18n.HEROES_EN.stormcaller.leaderBrief,'LIVE stormcaller true');
console.log(cases+' roster/rank/slot combinations; '+upgradeCards+' bilingual upgrade previews; data and timing mutation probes passed.');
