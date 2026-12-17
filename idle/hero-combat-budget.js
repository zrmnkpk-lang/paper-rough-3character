'use strict';
// All coefficients are in the caster's unmodified base-attack units. Slot 0
// in old saves is the unenhanced base ability.
const PaperHeroBudget=(()=>{
 const EFFECT_BUDGET=Object.freeze({attack:1,hpAttackRatio:20,basicSeconds:2,mMulti:Object.freeze([0,1,1.5,2]),heal:.9,shield:1,stun: .45,markPerSecond:1,smallCooldown:8});
 // Triple the ordinary upgrade increment, not the underlying spell or
 // the distinct Lv.4 capstone allocation. Keep tables explicit for the UI.
 const tiers=Object.freeze({
  basic:Object.freeze([.50,.875,1.25,1.625,1.875]),
  skill:Object.freeze([2,3.5,5,6.5,7.5]),
  ult:Object.freeze([5,8.75,12.5,16.25,19])
 });
 const level=l=>Math.max(0,Math.min(4,Math.floor(Number(l)||0)));
 const total=(kind,l)=>(tiers[kind]||tiers.basic)[level(l)];
 const fourth=l=>level(l)===4;
 const cooldownSeconds=(id,lv)=>{if(typeof id==='object'){lv=id.skills[0];id=id.id}return id==='frostmage'?8-total('basic',lv):8};
 const wardenLeech=l=>.9*total('basic',l)*(fourth(l) ? .5:1);
 const damageTaken=(id,l,hpFraction)=>{
  const p=total('basic',l),four=fourth(l);
  // One own 2s attack cycle with two incoming 100% attacks. Lv4 Captain
  // allocates part of its mitigation budget to the half-health specialization.
  if(id==='captain')return 1-Math.min(.75,four?p*.4+(hpFraction<.5?p*.2:0):p*.5);
  if(id==='paladin')return 1-Math.min(.75,p*(four ? .35:.5));
  return 1;
 };
 const damageBonus=(id,l,hits,hpFraction,kind='basic')=>{
  if(kind!=='basic')return 1;
  const p=total('basic',l);
  if(id==='gunslinger')return 1+(fourth(l)?p:hpFraction>.5?2*p:0);
  if(id==='swordsman')return 1+Math.min(5,hits)/5*p*(fourth(l) ? .85:1);
  return 1;
 };
 const spread=n=>n<=0?0:n===1?1:n===2 ? .75:2/3;
 const H=EFFECT_BUDGET.heal,C=EFFECT_BUDGET.stun;
 function act(ctx){
  const {u,v,t,kind,power,foes,team,weak,hit,mark,stun,heal,shield,immune,boon,taunt,gift,later,emit,units,low,by,gap}=ctx;
  const {id}=u,[p,m,z]=u.skills;
  const schedule=ctx.schedule||((delay,run)=>later.push({at:t+delay,run}));
  const many=(list,fn)=>{
   const snapshot=[...new Set(list)].filter(q=>q?.hp);
   const f=spread(snapshot.length);snapshot.forEach(q=>fn(q,f));
  };
  const budget=total(kind,kind==='basic'?p:kind==='skill'?m:z);
  const ult=kind==='ult',f=fourth(kind==='basic'?p:kind==='skill'?m:z);
  const near=(a,dist=1.6)=>a?foes().filter(q=>gap(q,a)<dist):[];
  const other=()=>team().filter(q=>q!==u);
  const target=(xs,measure)=>xs.slice().sort(by(measure))[0];
  const cc=(q,amount)=>{
   if(q?.hp&&amount>0)stun(u,q,t+amount/C);
  };
  const strike=(q,d=budget)=>{if(q?.hp&&d>0)return hit(q,d);return 0};
  const life=(q,d)=>{if(q?.hp&&d>0)heal(u,q,power*d*H)};
  const guard=(q,d)=>{if(q?.hp&&d>0)shield(u,q,power*d)};
  const vuln=(q,d,seconds=6)=>{
   if(q?.hp&&d>0)mark(u,q,t+seconds,d/(seconds*EFFECT_BUDGET.markPerSecond));
  };
  const ant=(q,d,seconds=4)=>{if(q?.hp&&d>0)boon('anthem',u,q,seconds,d/(seconds/2))};
  const brace=(q,d,seconds=4)=>{if(q?.hp&&d>0)boon('brace',u,q,seconds,d/seconds)};
  const spendRage=(q,d)=>{
   // Rate benchmark: 500% ult per ~17.4s, equivalent value of
   // one rage point = .05 standard attacks. Subsequent boosts are excluded.
   if(q?.hp&&d>0)gift(u,q,Math.min(100,d/.05));
  };
  const drain=(q,limit)=>{if(q?.hp&&limit>0){q.rage=Math.max(0,q.rage-limit);emit('drain',u,q)}};
  const hitstun=(q,d,control)=>{strike(q,d);cc(q,control)};
  if(kind==='basic'){
   u.hits++;
   const proc=u.hits%3===0,even=u.hits%2===0;
   const flurry=(id==='hunter'||id==='stormcaller')&&proc;
   const dealt=hit(v,flurry?1+3*budget-(f ? .36:0):1)||0;
   if(flurry&&f)cc(v,.36);
   if(id==='alchemist'){
    const q=target(other(),w=>w.rage);
    if(q){spendRage(q,budget*(f ? .8:1));if(f)ant(q,budget*.2,2)}
   }
   if(id==='ember'){
    spendRage(u,budget*(f ? .72:1));
    if(f)spendRage(target(other(),q=>q.rage),budget*.28);
   }
   if(id==='blossom'||id==='axeman'){
    const share=f ? .75:1;
    many(id==='axeman'&&f?near(v):[v],(q,k)=>vuln(q,budget*(id==='blossom'?share:1)*k,2.5));
    if(id==='blossom'&&f)life(weak(),budget*(1-share));
   }
   if(id==='witchdoctor'){
    if(dealt>0)many(team().sort(low).slice(0,f?2:1),(q,k)=>heal(u,q,dealt*budget*H*k));
   }
   if(id==='tinkerer'&&even){
    const q=weak();many(f?[q,u]:[q],(w,k)=>guard(w,2*budget*k));
   }
   if(id==='swordsman'&&f&&u.hits>=5)spendRage(u,budget*.15);
   if(id==='druid'){
    const q=f?other().sort(low)[0]:null;
    many(q?[u,q]:[u],(w,k)=>guard(w,budget*k));
   }
   if(id==='bard'&&even){
    const q=weak();life(q,2*budget*(f ? .8:1));if(f)spendRage(q,2*budget*.2);
   }
   if(id==='nightwatch'&&proc){
    // HP-scaled guard expressed using the standard 20A benchmark.
    const x=3*budget*(f ? .8:1);shield(u,u,u.max*x/20);
    if(f)cc(v,3*budget*.2);
   }
   if(id==='cleric')many(f?team():[weak()],(q,k)=>life(q,budget*k));
   return;
  }
  if(!ult){
   u.skill=cooldownSeconds(u);
   switch(id){
    case 'alchemist':strike(v,budget*.62);many(f?near(v):[v],(q,k)=>cc(q,budget*.38*k));break;
    case 'blossom':{const q=target(foes(),w=>-w.hp/w.max);strike(q,budget*.65);many(f?foes():[q],(w,k)=>vuln(w,budget*.35*k));break}
    case 'witchdoctor':{const q=target(foes(),w=>-w.rage);hitstun(q,budget*(f ? .61:.70),budget*(f ? .24:.30));if(f)drain(q,budget*.15/.05);break}
    case 'tinkerer':{strike(v,budget*(f ? .65:.73));cc(v,budget*(f ? .22:.27));if(f)cc(target(foes().filter(q=>q!==v),q=>-q.power),budget*.13);break}
    case 'stormcaller':many(near(v),(q,k)=>{hitstun(q,budget*(f ? .68:.76)*k,budget*(f ? .20:.24)*k);if(f)drain(q,budget*.12*k/.05)});break;
    case 'bard':{const q=target(other(),w=>-w.power)||u;many(f?team():[q],(w,k)=>ant(w,budget*k,6));break}
    case 'nightwatch':strike(v,budget*.8);many(f?foes():[v],(q,k)=>taunt(u,q,budget*.2*k/.14));break;
    case 'captain':case 'paladin':
     many(f?near(v):[v],(q,k)=>hitstun(q,budget*.73*k,budget*.27*k));break;
    case 'axeman':strike(v,budget*(f ? .72:1));if(f){vuln(v,budget*.16);cc(v,budget*.12)}break;
    case 'swordsman':strike(v,budget*(f ? .6:1));if(f)strike(v,budget*.4);break;
    case 'druid':strike(v,budget*.65);many(f?near(v):[v],(q,k)=>cc(q,budget*.35*k));break;
    case 'warden':strike(target(foes(),q=>q.hp),budget*(f ? .82:1));if(f)immune(u,u,t+budget*.18);break;
    case 'hunter':strike(v,budget*(f ? .7:1));if(f){const q=foes().find(q=>q!==v);strike(q||v,budget*.30)}break;
    case 'ember':many(near(v),(q,k)=>strike(q,budget*k*(f ? .72:1)));
      if(f){const w=foes().find(q=>q!==v);many(near(w||v),(q,k)=>strike(q,budget*k*.28))}break;
    case 'gunslinger':strike(v,budget*.75);many(f?foes():[v],(q,k)=>vuln(q,budget*.25*k));break;
    case 'frostmage':many(foes().sort(by(q=>-q.power)).slice(0,f?2:1),(q,k)=>hitstun(q,budget*.66*k,budget*.34*k));break;
    case 'cleric':{const q=weak();life(q,budget*(f ? .72:1));if(f)guard(q,budget*.28);break}
   }
   return;
  }
  u.rage=0;
  switch(id){
   case 'alchemist':many(team(),(q,k)=>{spendRage(q,budget*(f ? .31:.4)*k);ant(q,budget*(f ? .44:.6)*k,6)});if(f)many(foes(),(q,k)=>cc(q,budget*.25*k));break;
   case 'blossom':many(foes(),(q,k)=>vuln(q,budget*.38*k));many(team(),(q,k)=>life(q,budget*(f ? .46:.62)*k));if(f)life(weak(),budget*.16);break;
   case 'witchdoctor':many(team().sort(low).slice(0,2),(q,k)=>life(q,budget*.72*k));many(foes().sort(by(q=>-q.rage)).slice(0,f?Infinity:1),(q,k)=>cc(q,budget*.28*k));break;
   case 'tinkerer':many(team(),(q,k)=>{guard(q,budget*(f ? .76:1)*k);if(f)brace(q,budget*.24*k)});break;
   case 'stormcaller':many(foes(),(q,k)=>hitstun(q,budget*(f ? .55:.76)*k,budget*.24*k));if(f)strike(target(foes(),q=>-q.power),budget*.21);break;
   case 'bard':many(team(),(q,k)=>{life(q,budget*(f ? .6:.72)*k);ant(q,budget*(f ? .22:.28)*k,6);if(f)spendRage(q,budget*.18*k)});break;
   case 'nightwatch':many(near(u,2),(q,k)=>hitstun(q,budget*(f ? .58:.73)*k,budget*.27*k));if(f)shield(u,u,u.max*budget*.15/20);break;
   case 'captain':many(team(),(q,k)=>brace(q,budget*(f ? .72:1)*k,6));if(f)many(foes(),(q,k)=>cc(q,budget*.28*k));break;
   case 'axeman':many(near(v),(q,k)=>strike(q,budget*(f ? .79:1)*k));if(f)shield(u,u,u.max*budget*.21/20);break;
   case 'swordsman':strike(v,budget*(f ? .86:1));if(f&&v&&!v.hp)spendRage(u,budget*.14);break;
   case 'druid':team().forEach(q=>emit('bloom',u,q));for(let i=1;i<=4;i++)schedule(i,()=>many(team(),(q,k)=>{life(q,budget*(f ? .72:1)*k/4);if(f)guard(q,budget*.28*k/4)}));break;
   case 'warden':{const w=foes().sort(low)[0];strike(w,budget*(f ? .78:1));if(f)strike(w&&!w.hp?foes().sort(low)[0]:w,budget*.22);break}
   case 'hunter':for(let i=0;i<4;i++){const w=foes()[0];if(!w)break;strike(w,budget*(f ? .76:1)/4);if(f)many(near(w).filter(q=>q!==w),(q,k)=>strike(q,budget*.24/4*k))}break;
   case 'ember':many(foes(),(q,k)=>strike(q,budget*(f ? .72:1)*k));if(f)schedule(2,()=>many(foes(),(q,k)=>strike(q,budget*.28*k)));break;
   case 'paladin':many(team(),(q,k)=>{shield(u,q,q.max*budget*(f ? .78:1)*k/20);if(f)immune(u,q,t+budget*.22*k)});break;
   case 'gunslinger':{const direct=budget*(f ? .8:1)/3;let reserve=f?budget*.2:0;for(let i=0;i<3;i++){const w=v?.hp?v:foes()[0];if(!w)break;strike(w,direct+(i===2?reserve:0));if(i<2&&reserve&&!w.hp){strike(foes()[0],reserve);reserve=0}}break}
   case 'frostmage':many(foes(),(q,k)=>{hitstun(q,budget*(f ? .56:.68)*k,budget*.32*k);if(f)drain(q,budget*.12*k/.05)});break;
   case 'cleric':{const dead=units.find(q=>q.ally&&!q.hp);many(team(),(q,k)=>life(q,budget*(f ? .66:1)*k));if(f&&dead){dead.hp=Math.min(dead.max,power*budget*.34*H);u.stats.healing+=dead.hp;emit('revive',u,dead,dead.hp)}else if(f)life(weak(),budget*.34);break}
  }
 }
 const motifs={
  warden: [['普攻造成实际生命伤害时为自己吸血','同时为最虚弱的其他友军吸血'],['突袭剩余生命最低的敌人','施放后短暂无敌'],['斩击生命比例最低的敌人','击杀后余力斩向下一人']],
  hunter: [['每第三次普攻释放强化星矢','强化星矢附带短暂眩晕'],['射出一支穿星箭','额外向另一名敌人跳射'],['连续射出四箭','每箭附带范围溅射']],
  ember: [['普攻使自身获得额外怒气','同时分享部分怒气给队友'],['火球命中后范围爆炸','火球跳向另一处并再次爆炸'],['以烈焰打击全场敌人','两秒后再爆燃']],
  paladin: [['自身被动减伤','为其他友军分担一部分伤害'],['打击并眩晕目标','打击及眩晕扩展到附近敌人'],['为全队提供最大生命比例护盾','全队短暂无敌']],
  gunslinger: [['普攻对半血以上目标额外增伤','所有血量区间均触发'],['打击目标并施加易伤','易伤扩散给全体敌人'],['连续三发火枪射击','提前击杀时追加一发追击']],
  frostmage: [['缩短小技能复用冷却','入场即可使用小技能'],['锁定攻击最高的敌人并眩晕','同时锁定攻击次高者'],['对全体敌人造成伤害并眩晕','同时削减其怒气']],
  cleric: [['普攻治疗最虚弱的队友','改为治疗全队'],['治疗最虚弱的队友','同时给予护盾'],['治疗全队','额外复苏一名阵亡友军，或追加单体治疗']],
  axeman: [['普攻使目标易伤','易伤扩散到附近敌人'],['对目标重击','附加易伤与眩晕'],['攻击目标周围的敌人','自身获得最大生命比例护盾']],
  swordsman: [['持续普攻累积剑意，最多五层','叠满后普攻额外获得怒气'],['对目标斩击','把伤害拆成两次连续斩击'],['对目标重斩','斩杀后回复怒气']],
  druid: [['普攻为自己制造护盾','同时保护最虚弱的其他队友'],['打击并束缚目标','束缚扩散到周围敌人'],['治疗全队，每秒一次共四次','持续治疗时也附加护盾']],
  bard: [['每两次普攻治疗最虚弱队友','同时为该队友回复怒气'],['提高攻击最高队友的伤害','鼓舞扩展到全队'],['治疗并鼓舞全队','同时回复队友怒气']],
  nightwatch: [['每三次普攻获得最大生命比例护盾','同时短暂眩晕普攻目标'],['打击并嘲讽目标','嘲讽扩展到全体敌人'],['打击并眩晕周围敌人','自身额外获得护盾']],
  captain: [['自身被动减伤','半血以下的减伤更强'],['抛锚打击并眩晕目标','伤害及眩晕扩展至周围'],['令全队短期减伤','同时眩晕全体敌人']],
  alchemist: [['普攻为怒气最低队友回复怒气','同时短暂提高其伤害'],['投出凝胶瓶伤害并眩晕目标','眩晕扩展至周围'],['为全队提供怒气和鼓舞','同时眩晕全体敌人']],
  blossom: [['普攻施加易伤','同时治疗最虚弱队友'],['攻击生命比例最高的敌人并施加易伤','易伤扩展到全场'],['给全场敌人施加易伤并治疗全队','额外治疗最虚弱友军']],
  witchdoctor: [['按普攻实际生命伤害治疗最虚弱友军','同时照顾第二虚弱友军'],['打击并眩晕怒气最高的敌人','同时削减该敌人怒气'],['治疗两名最虚弱友军并眩晕怒气最高敌人','眩晕扩展到全场']],
  tinkerer: [['每两次普攻给最虚弱友军加护盾','同时给自身加护盾'],['打击并眩晕目标','额外眩晕另一名攻击最高的敌人'],['为全队提供护盾','同时令全队短期减伤']],
  stormcaller: [['每第三次普攻释放强化风刃','强化风刃附带短暂眩晕'],['打击并眩晕目标及其周围敌人','同时削减受影响敌人怒气'],['打击并眩晕全场敌人','额外追击一名攻击最高的敌人']]
 };
 function describe(id,slot,lv){
  const i=typeof slot==='number'?slot:({basic:0,passive:0,skill:1,small:1,ult:2})[slot];
  if(!motifs[id]?.[i])return null;
  const [main,capstone]=motifs[id][i],kind=['basic','skill','ult'][i],l=level(lv),budget=total(kind,l);
  const label=i===0?'每次普攻的附加期望':i===1?'小技能单目标基准':'大招单目标基准';
  const pct=(+(budget*100).toFixed(2))+'%';
  return Object.freeze({mechanic:main+'。'+label+'：'+pct+' 普攻等效收益。'+(l===4?'四级质变：'+capstone+'。':''),capstone,budget,level:l});
 }
 return Object.freeze({EFFECT_BUDGET,tiers,total,spread,multiFactor:spread,smallCooldown:cooldownSeconds,wardenLeech,damageTaken,damageBonus,act,run:act,describe});
})();
const HeroCombatBudget=PaperHeroBudget;
if(typeof module!=='undefined')module.exports=PaperHeroBudget;
