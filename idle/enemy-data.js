/* Enemy families, cards and encounter composition shared by the game and review page. */
const PaperEnemies = (() => {
 // Fixed authoring reference, not the party's equipment or rolled stats.
 const bossStandards=Object.freeze({heroHP:1050,heroATK:35,chapterOneMultiplier:2,
  chapterMultipliers:Object.freeze([1,1.25,1.5]),skillReferenceLevels:Object.freeze([1,3,5])});
 const chapterSize=20, bosses=['bastion','boss','regent'];
 // Authoring slots are separate from combat cards. The four unfinished slots
 // deliberately borrow their chapter's existing boss until design/art arrives.
 // Keep slot IDs stable when replacing the cardId with a finished boss.
 const bossPools=Object.freeze(bosses.map((cardId,ch)=>Object.freeze([1,2,3].map(slot=>Object.freeze({
  id:'ch'+(ch+1)+'-boss-'+slot,ch,slot,cardId:ch===0?['bastion','swamp-witch','demon-assassin'][slot-1]:cardId,placeholder:ch>0&&slot!==1
 })))));
 const bossSlot=(ch,id)=>bossPools[ch]?.find(q=>q.id===id)||null;
 function chooseBoss(ch,seed){
  const pool=bossPools[ch];
  if(!pool)return null;
  const rng=seeded(((seed??101)^0x426f7373)>>>0,ch);
  return pool[Math.floor(rng()*pool.length)];
 }
 const stageGrowth=.013, strongRatio=1.10, chapterRatio=1.20;
 const cards={}, pools=Array.from({length:3},()=>({weak:[[],[]],strong:[[],[]]}));
 // The skill keys are interpreted by the same battle engine as player actions.
 // A triggered passive is budgeted separately from the normal 100% basic hit.
 // At one own attack's worth of value per basic, an every-N trigger spends N.
 const passivePerAttack=1,passiveBudget=every=>passivePerAttack*every;
 const healConversion=.9,shieldConversion=1.5,markExpectedAttackers=2,markAttackPeriod=2;
 const smallBudget=3,ultimateBudget=8,wide=2/3,benchmarkTargetAttack=206/6,stunWeight=1.2;
 const markRate=(budget,hit,seconds)=>(budget-hit)/(markExpectedAttackers*seconds/markAttackPeriod);
 const breakRate=markRate(smallBudget,1.5,6),punishRate=markRate(ultimateBudget,6.4,6);
 const anthemRate=ultimateBudget*wide/(10/markAttackPeriod);
 const pct=x=>+(x*100).toFixed(2)+'%';
 const furyEvery=3,wardEvery=3,venomEvery=2,drainEvery=2,venomSeconds=3;
 const furyDamage=passiveBudget(furyEvery),wardBudget=passiveBudget(wardEvery);
 const venomMark=passiveBudget(venomEvery)/(markExpectedAttackers*venomSeconds/markAttackPeriod);
 const drainHeal=passiveBudget(drainEvery)*healConversion;
 // AoE damagePerTarget uses maximum authored coverage, separate from live control and healing.
 const effects={
  cut:['单体 300% 伤害','hit',3],
  break:['单体 150% 伤害，附加 '+pct(breakRate)+' 易伤 6 秒','mark',1.5,6,1,0,{amount:breakRate}],
  stun:['','stun',0,.8],
  splash:['最多命中 2 个邻近目标，各受 225% 攻击力伤害','area',3,1.6,2,0,{damagePerTarget:3*.75}],
  guard:['自身获得攻击力 '+pct(3*shieldConversion)+' 的护盾，持续 8 秒','shield',3,0,1,0,{basis:'attack'}],
  rescue:['治疗最虚弱友军，回复攻击力的 270%','heal',2.7],
  fury:['每三次普攻额外造成攻击力 '+pct(furyDamage)+' 的伤害','hit',furyDamage,0,1,furyEvery],
  ward:['每三次普攻获得攻击力 '+pct(wardBudget*shieldConversion)+' 的自身护盾，持续 8 秒','shield',wardBudget,0,1,wardEvery,{basis:'attack'}],
  venom:['每两次普攻令目标易伤 '+pct(venomMark)+'，持续 '+venomSeconds+' 秒','mark',0,venomSeconds,1,venomEvery,{amount:venomMark}],
  drain:['每两次普攻按攻击力的 '+pct(drainHeal)+' 治疗自身','selfheal',drainHeal,0,1,drainEvery],
  execute:['优先打击生命比例最低的敌人，造成 800% 伤害','weak',8],
  punish:['单体 640% 伤害，附加约 '+pct(punishRate)+' 易伤 6 秒','mark',6.4,6,1,0,{amount:punishRate}],
  eclipse:['','stun',0,1.1],
  cleave:['攻击最多 3 名邻近敌人，各受约 533.3% 攻击力伤害','area',8,1.7,3,0,{damagePerTarget:8*(2/3)}],
  bulwark:['自身获得攻击力 '+pct(8*shieldConversion)+' 的护盾，持续 8 秒','shield',8,0,1,0,{basis:'attack'}],
  rally:['最多两名最虚弱友军；单体治疗 720% 攻击力，两人时各治疗 540%','heal',7.2,0,2],
  anthem:['全体友军伤害各提高约 '+pct(anthemRate)+'，持续 10 秒','anthem',0,10,1,0,{amount:anthemRate}],
  reckoning:['攻击全体敌人，各受约 533.3% 攻击力伤害','all',8,0,1,0,{damagePerTarget:8*(2/3)}],
  seal:['','allstun',0,10/9],
 };
 // Preserve the old per-role / slot ratios. Ch. I melee, with weak and strong
 // sampled equally and bosses excluded, is 60% of the new melee hero means.
 // Hero reference (reach < 2): HP 5326/6, base attack 206/6.
 const mixedRatio=(1+strongRatio)/2, ordinaryHeroShare=.60;
 const ordinaryHPScale=(5326/6*ordinaryHeroShare)/(242*mixedRatio);
 const ordinaryAttackScale=(206/6*ordinaryHeroShare)/(15*mixedRatio);
 const skin={
  knight:'灰甲盾卫、破损鸢盾', archer:'风帽巡弓、木弓与羽箭', hound:'猎犬轮廓、裂口皮革', wraith:'裂布斗篷、半透明幽影',
  lancer:'钢甲长卫、枪旗与长矛', seer:'缄默者、仪杖与遮面兜帽', moth:'层叠翅翼、荧光斑点',
  boss:'裂冠破月、空脸祭袍、歪曲法杖', bastion:'封闭重盔、锈蚀绿铜重甲与破败塔盾，单腿缠着少量荆棘，盔下只剩黑暗', regent:'碎王冠、兜帽下的空洞、紫裂纹层翼与破败丝绒'
 };
 const move=(title,key,small)=>{const [detail,kind,value,seconds=0,count=1,every=0,extra={}]=effects[key];return {title,detail,kind,value,seconds,count,every,...extra,...(small&&!every?{cooldown:8}:{})}};
 const rows=[
 // Chapter I • village, roots and moss
 [
 ['lantern-guard','提灯巡卒','knight','粗布旧甲、暗灯盾、苔根蔓过颈侧','翻灯护身/guard','封路盾/bulwark'],
 ['hound','暗犬','hound','村犬的瘦削轮廓，皮毛腐裂、前爪异化','追咬/fury','咬喉/execute'],
 ['briarling','荆皮伐木鬼','knight','粗布与旧斧，脸被裂开的木壳吞没','钩枝/break','断枝横扫/cleave'],
 ['rootstalker','根穴伏怪','wraith','露出地根一般的四肢、低伏身形','缠足/stun','地根合拢/eclipse'],
 ['archer','巡弓','archer','破旧短披、粗木弓、空洞眼窝','试羽/cut','逐影箭/execute'],
 ['spore-moth','孢灯蛾','moth','暗赭破翅、淡绿孢光','抖孢/venom','孢尘云/cleave'],
 ['rime-carver','草药投手','archer','残旧药囊和陶罐，皮肤生出菌纹','急敷/rescue','合药/rally'],
 ['marsh-caller','沼苔呼唤者','seer','麻布斗篷、简陋木杖、脸陷进苔泥','湿雾/splash','瘴沼/cleave'],
 ['thorn-vicar','荆棘执事','knight','大刺冠、藤壳重盾','棘籽护甲/ward','荆垒/bulwark'],
 ['alpha-hound','黑棘猎犬','hound','尖锐荆鬃、红耳裂口','撕牙/break','循血扑猎/execute'],
 ['root-pikeman','盘根卫','lancer','粗壮树根枪、地衣肩甲','穿根/cut','扭根投枪/punish'],
 ['mire-wraith','泥衣幽魂','wraith','泥水残袍、暗绿鬼焰','吸腐/drain','梦魇缠足/eclipse'],
 ['crow-bow','乌枝神射','archer','乌羽披肩、弓臂嵌黑骨','乌羽割伤/venom','断绳箭/punish'],
 ['moonwing','月斑巨蛾','moth','巨大月牙银斑、暗紫鳞粉','落鳞/splash','月尘三叠/cleave'],
 ['sap-hermit','树脂隐士','seer','树脂灯笼、蜂蜜色面具','引脂/rescue','春液回流/rally'],
 ['wood-oracle','林腹巫觋','seer','枯木鹿角、发白的菌菇','叩木/stun','旧林呼号/anthem']
 ],
 // Chapter II • the shuttered city
 [
 ['knight','铁卫','knight','无徽记的焦铁盔与缺口方盾，盔缝泛出腐火','架盾/guard','铁墙/bulwark'],
 ['gutter-hound','阴沟瘦犬','hound','细瘦焦灰皮毛、裂开的脸颊','急咬/fury','逐腥/execute'],
 ['lancer','长卫','lancer','旧钢枪、简陋甲片、盔下腐暗','推矛/cut','城砖直刺/punish'],
 ['rag-blade','巷尾刀客','wraith','破布、短刀、阴影吞没半张脸','擦刃/break','巷底斜斩/cleave'],
 ['roof-crossbow','屋脊弩手','archer','残破兜帽与木弩，铁灰裂纹沿着脸颊','上弦/cut','坠瓦箭/execute'],
 ['soot-moth','煤烟蛾','moth','煤灰薄翅、焦裂翼缘','煤灰/splash','黑云卷/cleave'],
 ['apothecary','街巷药师','seer','粗布罩衣与药囊，面罩后不见活人五官','回生针/rescue','夜方/rally'],
 ['bell-minder','小钟役','seer','朴素黑铜钟与破袍，四肢露出焦裂','敲偏/stun','哑铃回声/eclipse'],
 ['city-halberd','铸铁巡将','lancer','青钢面甲、斧刃长戟','铁戈/break','破列/cleave'],
 ['chain-mastiff','锁链獒','hound','厚颈毛、残链与铁牙','响链/fury','逐印猛扑/execute'],
 ['gate-shield','灰门盾卒','knight','双层方盾、灰金铆钉甲','层铆/ward','闭门/bulwark'],
 ['tar-wraith','焦油游魂','wraith','焦黑长衣、铜箍枷锁','噬烬/drain','焦街噤声/eclipse'],
 ['sealed-bow','税仓弩卫','archer','黑木弩、黯金令牌','铅纹箭/venom','钉索弩/punish'],
 ['copper-wing','铜铃蛾','moth','铜氧羽面、悬挂细铃','撞铃/splash','错钟连响/cleave'],
 ['seer','缄默者','seer','灰银面帘、残损封印卷','噤声/stun','闭口契印/eclipse'],
 ['town-chorister','夜巡唱诗者','seer','骨白风琴冠、褪色披帛','润声/rescue','关城调/anthem']
 ],
 // Chapter III • the ruined palace and its dim violet light
 [
 ['ashen-guard','灰烬残卫','knight','褪色粗铁片、裂盾与空洞眼窝','余甲/guard','废庭守势/bulwark'],
 ['crypt-hound','灵柩犬','hound','青黑瘦犬、旧布结、苍白枯骨轮廓','噬骨/fury','拖魂/execute'],
 ['tomb-spear','墓廊枪侍','lancer','旧枪与灰布，手臂被瓷裂吞没','挑灯/cut','棺椁穿刺/punish'],
 ['wraith','幽影','wraith','只剩裂布与影子的宫廷幽魂','冷魂/break','披衣返斩/cleave'],
 ['sepulcher-bow','陵庭弓侍','archer','破兜帽与朴素旧弓，灰雾遮去面孔','抛蛾箭/cut','无灯箭/execute'],
 ['moth','夜蛾','moth','破损冷灰翅、幽暗紫色眼斑','星屑/splash','翅下长夜/cleave'],
 ['vestal','余烛司祭','seer','褪成灰色的祭服，融蜡遮住面孔，手持幽紫灯笼','续烛/rescue','还火/rally'],
 ['lilac-scribe','紫印书记','seer','灰紫破袍、空白裂瓷面、蘸着紫墨的羽笔','滴墨/venom','封签/eclipse'],
 ['crown-knight','断冠重骑','knight','不完整的王室面甲、碎石塔盾','碑甲/ward','断冠壁垒/bulwark'],
 ['grave-lancer','余誓戟将','lancer','错银长戟、破碎的皇冠纹章','掀棺/break','城垣倾倒/cleave'],
 ['velvet-hound','紫绒猎兽','hound','紫黑毛冠、脱丝王纹披布','缄牙/fury','薄暮索命/execute'],
 ['throne-wraith','空座幽魂','wraith','悬空烂丝绒、裂瓷假脸','窃温/drain','空座回响/eclipse'],
 ['violet-bow','暮王之弓','archer','倒月弓、暗紫弦火','紫线刻伤/venom','穿王座/punish'],
 ['crown-moth','烬冠蛾王','moth','黑金翼骨、暗紫碎窗翅','裂辉/splash','倾巢星落/cleave'],
 ['crypt-abbess','王陵女执礼','seer','断月冠、垂灯环绕、薰衣草灰袍','续冥/rescue','黎明逆祷/rally'],
 ['shroud-seer','王冠预言家','seer','层叠残袍、巨大的紫色裂眼与星杖','折星咒/stun','末夜颂/anthem']
 ]];
 const read=(s,small=false)=>move(...s.split('/'),small);
 const precise=x=>+x.toFixed(4);
 rows.forEach((items,ch)=>items.forEach(([id,name,art,design,skill,ult],i)=>{
  const strong=i>=8, far=i%8>=4, slot=i%4, factor=chapterRatio**ch*(strong?strongRatio:1);
  const q=cards[id]={id,name,art,design,model:skin[art],ch,tier:strong?'strong':'weak',far,semi:far&&slot===1,
   hp:precise((far?188:242)*ordinaryHPScale*factor*[1.18,.91,1.03,.88][slot]),
   power:precise((far?17:15)*ordinaryAttackScale*factor*[.86,1.10,1.02,1.02][slot]),
   delay:(far?[1.25,1.21,1.3,1.24]:[1.28,1.04,1.24,1.15])[slot],reach:far?(slot===1?2.2:3.5):[1.15,1.1,1.2,1.16][slot],
   skill:read(skill,true),ult:read(ult)
  };
  pools[ch][q.tier][+far].push(q);
 }));
 [
  

  ['regent','辉日摄政王',true,1776,54,'王权蚀印/break','余烬加冕/seal']
 ].forEach(([id,name,far,hp,power,skill,ult])=>{
  const ch=bosses.indexOf(id);
  cards[id]={id,name,art:id,design:skin[id],model:skin[id],ch,tier:'boss',far,hp,power,delay:1.4,reach:far?3.5:1.24,skill:read(skill,true),ult:read(ult)};
 });
 // Other, as-yet unspecified, chapter bosses retain their live kits and balance.
 cards.bastion={id:'bastion',name:'城门卫队长',art:'bastion',design:skin.bastion,model:skin.bastion,ch:0,
  tier:'boss',far:false,hp:bossStandards.heroHP*bossStandards.chapterOneMultiplier,power:bossStandards.heroATK*bossStandards.chapterOneMultiplier,
  fixedChapterStats:true,skillReferenceLevel:bossStandards.skillReferenceLevels[0],delay:1.4,reach:1.24,
  passive:{title:'援护',kind:'bastionGuard',radius:2,reduction:.2,transfer:.2,
   detail:'自身受到的伤害降低20%；替自身半径2内的友军承担20%所受伤害。'},
  skill:{title:'盾击',kind:'bastionSlam',value:2,radius:2,seconds:2,cooldown:12,every:0,
   shieldPerHit:1,shieldSeconds:6,
   detail:'震击半径2内的敌人：各造成200%攻击力伤害并眩晕2秒。每命中一名敌人获得100%攻击力的护盾，持续6秒，可叠加。冷却12秒。'},
  ult:{title:'甲盾冲击',kind:'bastionCharge',value:3,radius:1.6,seconds:3,charges:3,pause:.5,speedMultiplier:3,every:0,
   detail:'举起巨盾，以3倍移动速度向最远敌人冲锋3次。每段对沿途半径1.6内的敌人造成300%攻击力伤害并眩晕3秒；每段结束停顿0.5秒，再重新选敌。'}
 };
 cards['swamp-witch']={id:'swamp-witch',name:'沼泽女巫',art:'swamp-witch',
  design:'病态而邪恶的美丽森林女巫，苍灰绿肤色、毒绿双眸、冷紫眼影和腐化血脉，鹿角藤冠、酒红花冠、蓝绿羽毛披肩、墨绿酒红金纹叶裙，持蛇形法杖与紫色魔药瓶',model:'腐化沼泽法师',ch:0,tier:'boss',far:true,
  hp:bossStandards.heroHP*bossStandards.chapterOneMultiplier*.8,power:bossStandards.heroATK*bossStandards.chapterOneMultiplier*1.2,
  fixedChapterStats:true,skillReferenceLevel:bossStandards.skillReferenceLevels[0],delay:1.35,reach:3.5,
  passive:{title:'变形术',kind:'witchPolymorph',chance:.2,poisonChance:.5,seconds:3,animals:Object.freeze(['frog','rabbit','sparrow']),
   detail:'普攻命中时有20%概率将敌人随机变为小青蛙、小兔子或小麻雀，持续3秒；若目标正受女巫自身的剧毒之触影响，则概率提高至50%。变形期间可移动，不能获得怒气、普攻或释放技能。'},
  skill:{title:'剧毒之触',kind:'witchVenom',value:.3,seconds:8,count:2,cooldown:10,every:0,
   detail:'召唤毒蛇撕咬距离最近的两名敌人，施加8秒中毒，每秒造成30%攻击力伤害。冷却10秒。'},
  ult:{title:'魔药',kind:'witchPotion',value:.5,seconds:10,every:0,rageGain:20,attackGain:.25,
   detail:'为全体友军提供魔药，持续10秒，每秒回复相当于女巫攻击力50%的生命。服用时随机获得一种效果：变为小动物3秒、立即获得20点怒气、攻击力提升25%直至魔药结束。'}
 };
 cards['demon-assassin']={id:'demon-assassin',name:'猎魔刺客',art:'demon-assassin',
  design:'炭黑旧皮甲、破酒红披襟、裂开的暗铁面具与空洞红眼；反握短匕首、腰间银符片和飞镖匣',model:'堕落的猎魔刺客',ch:0,tier:'boss',far:false,
  hp:bossStandards.heroHP*bossStandards.chapterOneMultiplier*.75,power:bossStandards.heroATK*bossStandards.chapterOneMultiplier,
  fixedChapterStats:true,skillReferenceLevel:bossStandards.skillReferenceLevels[0],delay:.9,reach:1.2,
  passive:{title:'击弱',kind:'demonAmbush',stackGain:.03,maxStacks:10,backstep:.8,
   detail:'开场瞬移至当前生命值最低的敌人身后并进行一次普攻。每次普攻额外永久提升自身3%攻击力，本场最多叠加10层。'},
  skill:{title:'禁默',kind:'demonSilence',value:2.8,seconds:4,cooldown:7,every:0,
   detail:'攻击最近的敌人，造成280%攻击力伤害，使其沉默4秒，不能释放小技能和终结技。冷却7秒。'},
  ult:{title:'封喉',kind:'demonDart',value:5,perRage:.015,count:2,speed:12,every:0,
   detail:'向最近的两名不同敌人投掷追踪飞镖，每枚造成500%攻击力伤害；命中时目标每有1点怒气，额外增加1.5个百分点伤害倍率。'}
 };
 // Chapter II's authored bishop inherits the fixed chapter multiplier, not
 // the chapter's ordinary foe growth.
 cards.boss={id:'boss',name:'暮月主教',art:'boss',design:skin.boss,model:skin.boss,ch:1,tier:'boss',far:true,
  hp:bossStandards.heroHP*bossStandards.chapterOneMultiplier*bossStandards.chapterMultipliers[1],
  power:bossStandards.heroATK*bossStandards.chapterOneMultiplier*bossStandards.chapterMultipliers[1],
  fixedChapterStats:true,skillReferenceLevel:bossStandards.skillReferenceLevels[1],delay:1.4,reach:3.5,
  passive:{title:'玷污',kind:'bishopTaint',healingReduction:.35,
   detail:'自身存活时，全场敌人受到的治疗量降低35%。护盾不受影响。'},
  skill:{title:'腐蚀',kind:'bishopCorrosion',value:2,reduction:.1,cooldown:7,every:0,
   detail:'随机攻击全场一名敌人，造成200%攻击力伤害。命中时附加一层永久腐蚀；每层使目标造成的所有伤害降低10%，线性叠加、最低降至0，持续至战斗结束且无法净化。冷却7秒。'},
  ult:{title:'暗月',kind:'bishopMoon',seconds:8,startValue:.8,endValue:1.4,perStack:.2,tick:1,every:0,
   detail:'持续施法8秒，对全场敌人每秒造成一次伤害，基础攻击力倍率从80%逐跳线性提升至140%；目标每层腐蚀额外增加20个百分点伤害倍率。施法期间不可移动，受到硬控或沉默时停止。'}
 };
 // Price prevented attacks against the documented reference hero, in this
 // caster's own base attack units. Preset at authoring; live HP, recipient
 // power, stage scaling and number of surviving targets never change the rate.
 for(const card of Object.values(cards))for(const [m,budget] of [[card.skill,smallBudget],[card.ult,ultimateBudget]]){
  if(m.kind!=='stun'&&m.kind!=='allstun')continue;
  const global=m.kind==='allstun',perTargetBudget=budget*(global?wide:1);
  const prevented=m.seconds/markAttackPeriod*benchmarkTargetAttack/card.power*stunWeight;
  m.value=perTargetBudget-prevented;
  if(global)m.damagePerTarget=m.value;
  m.detail=(global?'全体敌人各受':'单体受到')+'约 '+pct(m.value)+' 攻击力伤害，并眩晕 '+(+m.seconds.toFixed(2))+' 秒';
 }
 const probability=n=>n<=5?0:Math.min(1,.5+(n-6)/(2*(chapterSize-1-6)));
 // Boss uses the last regular page multiplier; event pages count toward the curve.
 const multiplier=n=>1+(Math.min(chapterSize-1,n)-1)*stageGrowth;
 // A single unit cannot satisfy both fractions. A solo normal encounter
 // keeps a melee minion; a lone chapter boss keeps its authored role.
 const rangedBounds=(count,crown=null)=>count<2?[count&&crown?.far?1:0,count&&crown?.far?1:0]:[Math.ceil(count/3),Math.floor(count/2)];
 function draw(stage,size,rng=Math.random,selection=null){
  const chosen=bossSlot(stage.ch,selection)||bossPools[stage.ch]?.[0];
  const crown=stage.boss?cards[chosen.cardId]:null;
  if(size<=0)return [];
  const [lo,hi]=rangedBounds(size,crown);
  const normalCount=size-Number(!!crown);
  const far=lo+Math.floor(rng()*(hi-lo+1))-Number(!!crown?.far);
  const out=Array.from({length:normalCount},(_,i)=>{
   const set=pools[stage.ch][rng()<probability(stage.n)?'strong':'weak'][+(i<far)];
   return set[Math.floor(rng()*set.length)];
  });
  return crown?[crown,...out]:out;
 }
 function seeded(seed,stage){
  let a=(seed+Math.imul(stage+1,0x9e3779b9))>>>0;
  return () => {
   a=(a+0x6D2B79F5)>>>0;
   let x=Math.imul(a^(a>>>15),1|a);
   x^=x+Math.imul(x^(x>>>7),61|x);
   return ((x^(x>>>14))>>>0)/4294967296;
  };
 }
 // A visual class only: winning encounter rolls and attack ranges never use it.
 const heavy=new Set(['alpha-hound','chain-mastiff','crown-knight','velvet-hound']);
 const flying=new Set(['wraith','throne-wraith','shroud-seer']);
 const bodyClass=q=>q.tier==='boss'?'boss':heavy.has(q.id)?'large':
  q.art==='moth'||flying.has(q.id)?'flying':q.art==='hound'||q.id==='rootstalker'?'beast':'human';
 // Visual ratios shared by combat and the scale review.
 const bodyRatios=(paladin,blossom)=>({human:paladin,beast:paladin*2/3,flying:blossom,large:paladin*1.25,boss:paladin*1.5});
 const sprite=q=>'assets/'+(q.art===q.id&&q.id!=='moth'?q.id:'enemies/'+q.id)+'.webp?'+(q.id==='swamp-witch'?'swampcorrupt1':'enemyart4');
 return {sprite,bodyClass,bodyRatios,cards,pools,bossStandards,bosses,bossPools,bossSlot,chooseBoss,chapterSize,probability,multiplier,rangedBounds,draw,seeded};
})();
if(typeof module!=='undefined')module.exports=PaperEnemies;
