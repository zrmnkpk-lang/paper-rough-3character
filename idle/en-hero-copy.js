'use strict';
// English hero glossary. Names are authored; all numeric values come from the live combat budget.
const PaperEnglishHeroes=(()=>{
 const names=[["warden","Vera Noct","Nightblade","Melee · Assassin","Stealth","Crescent Slash","Evasion","Shadowstep","Shadow Execution"],["hunter","Elaine Starbranch","Starbow Hunter","Ranged · Precision","Quickdraw","Star Arrow","Keen Eye","Piercing Arrow","Arrow Rain"],["ember","Pippin Winslow","Ember Priest","Ranged · Burst","Warmth","Lone Flame","Kindling","Threefold Fire","Wildfire Wave"],["paladin","Lozen Veylan","Paladin","Frontline · Protection","Hymn to the Dawn","Shield Edge","Close Guard","Stand Fast","Dawnward"],["gunslinger","Ivan Dorrin","Gunslinger","Ranged · Sniper","Long-Range Fire","Standard Round","Overheat","Silver Shot","Armor-Piercing Shot"],["frostmage","Selena Frostmirror","Frost Mage","Ranged · Control","Frost Law","Ice Shard","Chill","Flash Freeze","Deep Freeze"],["cleric","Tasha Elwyn","Cleric","Ranged · Healing","Reckoning","Sacred Word","Echo of Grace","Quick Heal","Lasting Blessing"],["axeman","Glenn Stonebreak","Axeman","Frontline · Lifesteal","Siegebreaker Drums","Cleave","Bloodlust","Axe Crush","Whirlwind"],["swordsman","Lan Rivercross","Swordmaster","Melee · Counterattacks","Blade Formation","Crosscut","Sword Spirit","Counter","Four-Star Slash"],["druid","Yinluo Deepwood","Druid","Mid-range · Support","Elven Ward","Briar Dart","Frontline Ward","Thorn Ward","Briar Bind"],["bard","Miyin Charr","Bard","Ranged · Buffs and Healing","Lingering Song","Pluck","Round of Songs","Battle Song","Chord"],["nightwatch","Oren Longlamp","Nightwatch","Frontline · Control","Opening Challenge","Lantern Strike","Nightwatch Bulwark","Challenge","Midnight Quake"],["captain","Roan Tideborn","Captain","Melee · Mitigation and Healing","Captain’s Orders","Tide Slash","Rum","Sea Shanty","Ghost Fleet"],["alchemist","Nico Copperblue","Alchemist’s Apprentice","Mid-range · Debuffs","Catalytic Refund","Reagent Flask","Brewcraft","Quick Brew","Catalyst Bomb"],["blossom","Lilu Dewpetal","Flower Fairy","Ranged · Debuffs and Control","First Gust","Petal Needle","Splitwing","Withering Wind","Dreamwind"],["witchdoctor","Udor Mistbone","Witch Doctor","Ranged · Poison and Healing","Toxic Arts","Spirit Flame","Deadly Poison","Rejuvenation","Venom Burst"],["tinkerer","Byron Coppertooth","Tinkerer","Mid-range · Summons and Protection","Masterwork","Rivet","Mechanical Ascension","Decoy Construct","Turret Construct"],["stormcaller","Shilan Cloudcrest","Stormcaller","Ranged · Buffs, Debuffs and Damage","Rising Gale","Wind Blade","Headwind","Driving Gale","Vortex"]];
 const locale=()=>typeof PaperI18n!=='undefined'?PaperI18n:require('./i18n.js');
 const live=()=>typeof PaperHeroBudget!=='undefined'?PaperHeroBudget:require('./hero-combat-budget.js');
 const pct=v=>Number((v*100).toFixed(2))+'%';
 // Live range, attack-class, and conditional details not represented by the primary numeric rows.
 function more(id,i,b,l){
  const r=b.rules;
  const rows={
   warden:['','',''],
   hunter:[()=> 'Skill critical chance: '+pct(b.duo.crit[l])+'.','',''],
   ember:[()=> 'Burn from skill damage: '+pct(b.emberBurnRatio(l,'skill'))+' of effective damage.',()=> 'Up to '+r.emberOrbCount+' fireballs; secondary target radius '+r.emberOrbRadius+'.',()=> 'Wave width: '+r.emberWaveWidth+'.'],
   paladin:[()=> 'Nearby radius: '+r.paladinGuardRadius+'.','',''],
   gunslinger:['',()=> 'Shield damage: '+pct(b.gunslinger.shieldMultiplier)+' of normal damage.',''],
   frostmage:[()=> 'Freeze at '+b.ice.chillThreshold+' Chill.','',()=> 'Radius: '+b.ice.fieldRadius+'. Interrupting the cast ends the blizzard.'],
   druid:['','',''],
   nightwatch:[()=> 'Taunted enemies deal '+pct(r.nightwatchReduction)+' less damage; shield chance: '+pct(r.nightwatchProcChance)+'.',()=> 'Taunt range: '+r.nightwatchTauntRange+'.',()=> 'Radius: '+r.nightwatchQuakeRadius+'.'],
   captain:[()=> 'At '+b.captain.rumCap+' stacks, basic attacks have a '+pct(b.captain.missChance)+' chance to miss.','',''],
   alchemist:['','',()=> 'Radius: '+b.alchemy.radius+'. Bonus damage per distinct brew: '+pct(b.alchemy.bonusPerType)+'.'],
   swordsman:['',()=> 'Counters attacks from within '+b.swordsman.counterRadius+' units.',''],
   witchdoctor:['','',()=> 'Up to '+b.witchdoctor.burstTargets+' distinct enemies.'],
   tinkerer:['',()=> 'Taunt radius: '+b.mech.guardRadius+'.',()=> 'Turret HP: '+pct(b.mech.towerHP)+' of your max HP.'],
   axeman:['','',()=> 'Spin radius: '+b.axeman.spinRadius+'.'],
   stormcaller:['',()=> 'Gust size: '+b.wind.gustLength+' × '+b.wind.gustWidth+'; knockback: '+b.wind.gustPush+' units.',()=> 'Radius: '+b.wind.vortexRadius+'; pulls '+b.wind.vortexPull+' unit/s.']
  };
  return rows[id]?.[i]?rows[id][i]():'';
 }
 function describe(id,i,rank,b){
  const l=b.level(rank),copy=locale().SKILL_COPY_EN;
  const values=b.skillNumbers(id,i,l).map(({label,value,unit})=>{
   const name=copy.ruleLabels[label];if(!name)throw Error('Missing English label: '+label);
   return name+': '+(unit==='%'?pct(value):Number(value.toFixed(2))+(copy.suffixes[unit]||''));
  });
  const cap=l===b.skillCap?b.capstoneSummary(id,i,true):'';
  return [copy.specs[id][i],values.length?values.join('; ')+'.':'',more(id,i,b,l),cap&&cap+'.',b.skillTiming(id,i,l,true)].filter(Boolean).join(' ');
 }
 return Object.freeze(Object.fromEntries(names.map(([id,name,title,role,leaderName,basic,...moves])=>[id,Object.freeze({
  name,title,role,basic,get leader(){return leaderName+'｜'+live().leaderSummary(id,true);},
  skills:Object.freeze(moves.map((name,i)=>Object.freeze({name,get description(){return describe(id,i,0,live());},describe:(rank,budget)=>describe(id,i,rank,budget)})))
 })])));
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperEnglishHeroes;
