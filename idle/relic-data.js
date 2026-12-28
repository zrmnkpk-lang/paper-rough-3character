/* Run-scoped relic definitions. Values are normalized so combat and UI share one source. */
const PaperRelicData=(()=>{
 const text=(zh,en)=>Object.freeze({zh,en});
 const relic=(id,zh,en,descZh,descEn,flavorZh,flavorEn,hook,effectType,value,icon,price=110)=>Object.freeze({
  id,name:text(zh,en),description:text(descZh,descEn),flavor:text(flavorZh,flavorEn),hook,effectType,value,icon,price,tier:'standard',placeholder:false
 });
 const list=[
  relic('old_wick','旧灯芯','Old Wick','全队最大生命 +10%。','All allies gain +10% maximum HP.','一盏旧灯仍温暖着来路。','An old flame still warms the road behind you.','stat','maxHpMult',.10,'🕯'),
  relic('iron_anvil','矮人锻锤','Dwarven Hammer','全队攻击力 +8%。','All allies gain +8% attack.','每一道缺口都刻着铁匠的誓言。','Each nick bears a smith’s vow.','stat','attackMult',.08,'⚒'),
  relic('brass_pocketwatch','铜壳怀表','Brass Pocketwatch','每场战斗开始时，全队获得 20 点怒气。','All allies gain 20 rage at battle start.','它永远比晨曦快上一拍。','It always runs one beat ahead of dawn.','battleStart','startRage',20,'◷'),
  relic('ash_amulet','灰烬护符','Ash Amulet','每场战斗开始时，全队获得自身最大生命 12% 的护盾。','At battle start, all allies gain a shield equal to 12% of their maximum HP.','微光从灰烬中守护远行的人。','A dim light protects those who wander.','battleStart','startShieldPct',.12,'⛨'),
  relic('cracked_chalice','裂纹银杯','Cracked Chalice','我方英雄每次释放终结技，全队回复 4% 最大生命。','Each allied hero ultimate heals all allies for 4% of their maximum HP.','杯壁的裂隙从来不曾漏下祝愿。','Its cracks have never spilled a blessing.','onUlt','ultHealPct',.04,'♜'),
  relic('paper_swallow','折纸飞燕','Paper Swallow','全队普攻攻速 +8%。','All allies gain +8% basic attack speed.','纸翼划过风声，比箭矢更轻。','Its paper wings whisper more softly than an arrow.','stat','attackSpeedMult',.08,'🕊'),
  relic('merchant_crest','商旅纹章','Merchant Crest','商店所有商品售价降低 15%。','All shop prices are reduced by 15%.','旧行会的印记，换得旅途中的善意。','An old guild mark buys goodwill on the road.','shopPrice','shopDiscount',.15,'⚖'),
  relic('greedy_pouch','贪婪钱袋','Greedy Pouch','战斗胜利获得的金币增加 25%。','Gain 25% more gold from battle victories.','摇动时，里面总多出一枚陌生硬币。','Shake it, and another unfamiliar coin appears.','battleWin','goldBonus',.25,'◉'),
  relic('hearth_key','酒馆旧钥匙','Hearth Key','战斗胜利后，全队额外回复 8% 最大生命。','After a victory, all allies heal an additional 8% of their maximum HP.','每个旅人都值得有一扇归家的门。','Every traveler deserves a door to return through.','battleWin','winHealPct',.08,'⚿'),
  relic('glimmer_hourglass','微光沙漏','Glimmer Hourglass','击杀敌人时，击杀者回复 15 点怒气。','On killing an enemy, the killer gains 15 rage.','最后一粒砂从不肯落下。','The last grain never quite falls.','onKill','killRage',15,'⌛')
 ];
 const relics=Object.freeze(Object.fromEntries(list.map(q=>[q.id,q])));
 const ownedIds=owned=>new Set((owned||[]).map(q=>typeof q==='string'?q:q?.id));
 const placeholder=id=>{
  id=String(id??'a');
  if(!id.startsWith('placeholder_relic_'))id='placeholder_relic_'+id.replace(/[^a-zA-Z0-9_-]/g,'_');
  return Object.freeze({...relic(id,'神秘尘封遗物','Dustbound Curio','全队攻击力 +4%。','All allies gain +4% attack.','被岁月尘封的无名奇物。','An unnamed curiosity sealed in dust.','stat','attackMult',.04,'✧',90),tier:'placeholder',placeholder:true});
 };
 const get=id=>relics[id]||(/^placeholder_relic_[A-Za-z0-9_-]+$/.test(id||'')?placeholder(id):null);
 const draw=(owned,rng=Math.random,excluded=[])=>{
  const skip=ownedIds([...owned||[],...excluded||[]]);
  const available=list.filter(q=>!skip.has(q.id));
  return available.length?available[Math.min(available.length-1,Math.max(0,Math.floor(rng()*available.length)))].id:null;
 };
 const value=(owned,effectType)=>[...ownedIds(owned)].reduce((sum,id)=>{
  const q=get(id);return sum+(q?.effectType===effectType?q.value:0);
 },0);
 const price=(basePrice,owned)=>Math.max(1,Math.round(basePrice*(1-value(owned,'shopDiscount'))));
 const placeholderFor=(stage,slot,owned=[],excluded=[])=>{
  let n=0,id='';const skip=ownedIds([...owned,...excluded]);
  do{id='placeholder_relic_'+(stage??0)+'_'+slot+'_'+n++;}while(skip.has(id));
  return placeholder(id);
 };
 return Object.freeze({relics,list:Object.freeze(list),get,draw,placeholder,placeholderFor,value,price,compensation:60});
})();
if(typeof module!=='undefined')module.exports=PaperRelicData;

