/* Deterministic chapter encounters, shop offers and localized catalog descriptions. */
const PaperEventData=(()=>{
 const Relic=typeof module==='undefined'?PaperRelicData:require('./relic-data.js');
 const T=(zh,en)=>({zh,en});
 const tag=(zh,en,kind='reward')=>({...T(zh,en),kind});
 const gold=(amount,max)=>max===undefined?{type:'deltaGold',amount}:{type:'deltaGold',min:amount,max};
 const bless=(count,rarity)=>({type:'grantBlessings',count,rarity,pickMode:'choose3'});
 const hp=percent=>({type:'partyHpPercent',percent,minHp:1});
 const relic=(count=1)=>({type:'grantRelic',count,tier:'any'});
 const mod=(id,kind,stat,value,battles,name,description,icon)=>({type:'applyModifier',id,kind,stat,effectType:stat,value,battles,name,description,nameKey:id+'.name',descKey:id+'.description',icon});
 const branch=outcomes=>({type:'randomBranch',outcomes});
 const noop=()=>({type:'noop'});
 const option=(id,label,previewTags,effects,resultText,minGold=0)=>({id,label,previewTags,condition:minGold?{minGold}:null,effects,resultText});
 const story=(id,title,description,icon,options,sceneExtra=null)=>({id,type:'story',chapters:[0,1,2],weight:1,unique:true,title,description,scene:{icon,...(sceneExtra||{})},icon,options});
 const list=[
  story('boulder_trap',T('崩崖滚石','The Falling Boulder'),T('山道上方岩壁突然坍塌，巨石裹挟枯枝疾滚而下。退路已被断木阻住，你们只能迎向它，或设法沿岩壁闪过。','The cliff breaks apart above the narrow trail. A boulder rushes down among splintered branches. With the road behind blocked, you can stand your ground or slip along the rock face.'),'⛰',[
   option('endure',T('硬抗滚石','Stand against the boulder'),[tag('普通祝福 ×2','2 Common blessings'),tag('后2战承伤 +20%','+20% damage taken · next 2 battles','cost')],[mod('crushed_armor','debuff','allyDamageTakenMult',.20,2,T('震伤裂甲','Cracked Armor'),T('全队受到伤害增加20%。','All allies take 20% more damage.'),'⛨'),bless(2,'common')],T('你们勉力撑过落石，却留下了斑驳裂甲。滚石之下露出两篇珍贵的残页。','You endure the rockslide with battered armor, uncovering two precious pages.')),
   option('dodge',T('侧身躲避','Slip aside'),[tag('安全离开','Leave safely','neutral')],[noop()],T('众人贴着岩壁滚过，落石坠入深谷。','You roll along the cliff as the boulder falls into the ravine.'))
  ]),
  story('gilded_well',T('沉金古井','The Gilded Well'),T('古井深处泛着冷冽金光，湿滑井壁间传出隐约低鸣。几枚金币似乎就落在水面下。','Cold gold gleams at the bottom of an ancient well. A faint hum echoes from its slippery walls; coins shimmer just beneath the water.'),'◉',[
   option('dredge',T('冒险打捞','Risk the descent'),[tag('金币 +35–50','+35–50 gold'),tag('全队生命 −10%','Party loses 10% max HP','cost')],[gold(35,50),hp(-.10)],T('你们捞起沉金，井底的寒意却浸透了每个人。','You retrieve the buried gold, but the well’s chill takes its toll.')),
   option('wish',T('投币许愿','Cast in a wish'),[tag('金币 −25','−25 gold','cost'),tag('50% 遗物 / 50% 罕见祝福','50% relic / 50% Uncommon blessing','chance')],[gold(-25),branch([{weight:50,effects:[relic()],resultText:T('井中浮起一件古老的奇物。','An ancient curio rises from the well.')},{weight:50,effects:[bless(1,'uncommon')],resultText:T('水面漂来一张银蓝色残页。','A silver-blue page floats to the surface.')}])],T('金币沉入水中，井底亮起一道光。','The coin sinks and a light kindles below.'),25),
   option('rest',T('绕道休整','Rest and detour'),[tag('全队回复 10% 生命','Party heals 10% max HP')],[hp(.10)],T('你们放弃冒险，在井旁休息片刻。','You abandon the descent and rest by the well.'))
  ]),
  story('forgotten_reliquary',T('尘封遗匣','The Forgotten Reliquary'),T('残破石龛内静卧一只黄铜锁匣。它周围散着银币，而匣上的封印尚未褪色。','A brass chest lies inside a shattered niche. Silver coins surround it, but its old seal has not faded.'),'✧',[
   option('pry',T('强行撬锁','Force the lock'),[tag('随机遗物 ×1','1 random relic'),tag('下1战承伤 +15%','+15% damage taken · next battle','cost')],[relic(),mod('reliquary_curse','debuff','allyDamageTakenMult',.15,1,T('古匣余祟','Lingering Curse'),T('全队受到伤害增加15%。','All allies take 15% more damage.'),'✥')],T('锁匣打开，古老的诅咒随遗物逸出。','The chest opens, releasing an ancient curse with its relic.')),
   option('offer',T('奉金启封','Offer gold to the seal'),[tag('金币 −60','−60 gold','cost'),tag('随机遗物 ×1','1 random relic')],[gold(-60),relic()],T('封印在金币的光泽中悄然消散。','The seal dissolves quietly in the coins’ gleam.'),60),
   option('coins',T('拾取散币','Collect the loose coins'),[tag('金币 +30','+30 gold')],[gold(30)],T('你们捡起散落的金币，没有触碰锁匣。','You take the scattered coins and leave the chest untouched.'))
  ]),
  story('twilight_broker',T('暮色典当客','The Twilight Broker'),T('披风旅人在篝火旁摇晃旧天平，拿出一张泛光的残页。他说，万事都有一个价格。','A cloaked traveler rocks an old brass scale beside a fire and holds up a luminous page. Everything has its price, he says.'),'⚖',[
   option('purchase',T('购买稀页','Buy the page'),[tag('金币 −40','−40 gold','cost'),tag('罕见祝福 ×1','1 Uncommon blessing')],[gold(-40),bless(1,'uncommon')],T('银蓝残页如约落进书中。','The silver-blue page slides into your book.'),40),
   option('wager',T('押注手气','Try your luck'),[tag('50% 金币 +75','50%: +75 gold','chance'),tag('50% 下1战攻击 −10%','50%: −10% attack next battle','cost')],[branch([{weight:50,effects:[gold(75)],resultText:T('天平向你倾斜，钱袋沉甸甸地落入手中。','The scale tips your way, and a heavy purse lands in your hand.')},{weight:50,effects:[mod('shaken_spirit','debuff','allyAttackMult',-.10,1,T('心神动摇','Shaken Resolve'),T('全队攻击力降低10%。','All allies lose 10% attack.'),'♠')],resultText:T('天平失衡，你们的斗志也被带走几分。','The scale falls against you, carrying away a little resolve.')}])],T('典当客在火光中拨动天平。','The broker tilts the scale in the firelight.')),
   option('leave',T('谢绝离去','Decline politely'),[tag('金币 +15','+15 gold')],[gold(15)],T('典当客笑着赠了几枚路费。','The broker smiles and offers a few coins for the road.'))
  ],{
   spread:'assets/event-scenes/twilight-broker-spread.webp',
   diorama:{
    mood:'twilight-amber',
    speaker:T('暮色典当客','The Twilight Broker'),
    optionQuotes:{
     purchase:T('「四十枚金币，换一张泛着银光的稀页。即便碰上行商马车，你也难找这般公道价。」','“Forty coins for a silver-lit page. Even at a caravan, you won’t find a fairer bargain.”'),
     wager:T('「敢不敢把运气放上天平？赢了便提走沉甸甸的钱袋……输了嘛，也只带走几分锐气。」','“Place your nerve on the brass scale? Win, and the heavy purse is yours… lose, and only a sliver of resolve slips away.”'),
     leave:T('「不愿买卖也无妨。夜路风凉，这几枚铜币权当讨杯热酒暖暖身子。」','“No bargain tonight? Take a few coins for the road anyway—the twilight air bites.”')
    },
    props:[
     {
      id:'stall',
      src:'assets/event-scenes/twilight-broker-stall.webp',
      x:78,y:75.5,h:48,z:32,delay:.06,
      lights:[
       {x:35,y:38,size:28,color:'amber'},
       {x:84,y:36,size:26,color:'amber'}
      ]
     }
    ],
    npc:{
     id:'broker',
     src:'assets/event-scenes/twilight-broker-npc.webp',
     x:62.5,y:76,h:46,z:48,delay:.15,
     auras:[
      {id:'scroll',x:64,y:50,size:26,color:'arcane',forOption:'purchase'},
      {id:'scale',x:22,y:38,size:26,color:'gold',forOption:'wager'}
     ]
    },
    particles:'twilight'
   }
  }),
  story('ember_shrine',T('余烬石龛','Ember Shrine'),T('石龛中残火尚存，暖光照亮半张羊皮纸。你们可以围火休养，也可以翻开灰烬中的旧书页。','A shrine still holds its last warm embers. The glow reveals half a parchment page: rest by the flames, or search the ashes for its secrets.'),'♨',[
   option('heal',T('围火疗伤','Rest by the embers'),[tag('全队回复 35% 生命','Party heals 35% max HP')],[hp(.35)],T('火光驱散寒意，众人的伤口慢慢愈合。','The warmth chases away the cold and mends your wounds.')),
   option('search',T('翻检灰烬','Search the ashes'),[tag('普通祝福 ×1','1 Common blessing'),tag('金币 +15','+15 gold')],[bless(1,'common'),gold(15)],T('灰烬中藏着残页与一小袋金币。','A lost page and a small purse hide among the ashes.'))
  ]),
  story('moonlit_crossroads',T('月影岔路','Moonlit Crossroads'),T('月光分开了两条石径，一条弥漫凉雾，另一条散着幽蓝微光。路碑上的旅者铭文仍可辨认。','Moonlight splits two stone paths: one vanishes into mist, the other glimmers blue. An inscription on the marker is still legible.'),'☾',[
   option('vow',T('立下远行誓言','Swear the traveler’s vow'),[tag('金币 −20','−20 gold','cost'),tag('后2战攻击 +10%','+10% attack · next 2 battles')],[gold(-20),mod('moon_vow','buff','allyAttackMult',.10,2,T('月下誓言','Moonlit Vow'),T('全队攻击力增加10%。','All allies gain 10% attack.'),'☾')],T('你们在路碑前立誓，月光照亮前路。','You swear a vow before the stone, and the road brightens.'),20),
   option('shortcut',T('闯入雾径','Brave the mist'),[tag('金币 +25','+25 gold'),tag('全队生命 −8%','Party loses 8% max HP','cost')],[gold(25),hp(-.08)],T('雾里的荆棘划破斗篷，但路旁也留有遗失的钱袋。','Thorns tear your cloaks, but a lost purse waits by the trail.')),
   option('safe',T('沿旧路行进','Follow the old road'),[tag('安全离开','Leave safely','neutral')],[noop()],T('你们沿熟悉的石路继续前行。','You continue along the familiar stone road.'))
  ]),
  story('wounded_courier',T('负伤的信使','The Wounded Courier'),T('一位纸偶信使倚在路边，折损的纸翼压住了未寄出的书信。你们可帮他整装，也可代送信件。','A paper courier leans against the roadside, a torn wing pinning down an undelivered letter. You can help him recover or carry the letter onward.'),'✉',[
   option('aid',T('分出补给救助','Share supplies'),[tag('金币 −15','−15 gold','cost'),tag('罕见祝福 ×1','1 Uncommon blessing')],[gold(-15),bless(1,'uncommon')],T('信使留下收藏的残页作为谢礼。','The courier thanks you with a treasured page.'),15),
   option('deliver',T('代为送信','Carry the letter'),[tag('金币 +40','+40 gold'),tag('全队生命 −10%','Party loses 10% max HP','cost')],[gold(40),hp(-.10)],T('绕远的旅途使众人疲惫，酬金却一分不少。','The detour exhausts the party, but the payment is generous.')),
   option('camp',T('就地歇息','Rest nearby'),[tag('全队回复 20% 生命','Party heals 20% max HP')],[hp(.20)],T('你们与信使一起在路边休整。','You rest with the courier at the roadside.'))
  ]),
  story('silent_bell',T('无声铜钟','The Silent Bell'),T('一口裂纹铜钟挂在荒废塔楼内。钟下刻着古老符文，似乎等待某个愿意唤醒它的人。','A cracked brass bell hangs in an abandoned tower. Old runes beneath it seem to await someone willing to awaken it.'),'♢',[
   option('ring',T('敲响铜钟','Ring the bell'),[tag('后2战开场怒气 +15','+15 starting rage · next 2 battles')],[mod('bell_echo','buff','allyStartRage',15,2,T('钟鸣余响','Bell Echo'),T('每场开战，全队获得15点怒气。','All allies start combat with 15 rage.'),'♢')],T('钟声无音，却在众人心间久久回荡。','The bell makes no sound, but its echo lingers in every heart.')),
   option('runes',T('抄录钟下铭文','Copy the runes'),[tag('金币 −20','−20 gold','cost'),tag('普通祝福 ×1','1 Common blessing')],[gold(-20),bless(1,'common')],T('咒文在书页间凝成新的赐福。','The runes settle into your book as a new blessing.'),20),
   option('leave',T('悄然离开','Leave in silence'),[tag('安全离开','Leave safely','neutral')],[noop()],T('你们没有惊扰这片古老的静寂。','You leave the ancient stillness undisturbed.'))
  ]),
  story('ruined_armory',T('破旧军械库','The Ruined Armory'),T('腐朽的木架上挂着褪色的盾牌，角落里仍有几件可用的装备。铁皮间闪着微弱的咒光。','Faded shields hang from rotting racks, and a few serviceable pieces remain. Faint spell-light glimmers between the corroded plates.'),'⛨',[
   option('repair',T('修补旧盾','Repair the old shields'),[tag('金币 −25','−25 gold','cost'),tag('后2战开场护盾 10% 最大生命','10% max HP starting shield · next 2 battles')],[gold(-25),mod('salvaged_shields','buff','allyStartShieldPct',.10,2,T('旧盾庇护','Salvaged Shields'),T('开战获得10%最大生命的护盾。','At battle start, all allies gain a shield of 10% maximum HP.'),'⛨')],T('破旧的盾牌重新结实起来，守住了旅人的脚步。','The mended shields stand firm once more.'),25),
   option('break_seal',T('拆下诅咒铭牌','Break the cursed plates'),[tag('下1战敌人易伤 +15%','Enemies start vulnerable +15% · next battle'),tag('金币 +10','+10 gold')],[mod('armor_omen','buff','enemyStartVulnerable',.15,1,T('破甲预兆','Armor Omen'),T('开战时敌方陷入15%易伤。','Enemies start the battle with 15% vulnerability.'),'✥'),gold(10)],T('腐蚀铭牌失去力量，预兆在纸页上留下刻痕。','The corroded plates lose their power, leaving an omen in the book.')),
   option('sell',T('收集旧铁','Collect the scrap'),[tag('金币 +25','+25 gold')],[gold(25)],T('旧铁换成了可用于旅途的金币。','The scrap becomes useful coin for the road.'))
  ])
 ];
 const shop={id:'shop_caravan',type:'shop',chapters:[0,1,2],weight:0,unique:false,title:T('戈多雷的行商马车','Godore’s Traveling Caravan'),description:T('暖灯摇曳的折纸货车停在道旁，木架上摆满古怪奇物与装订整齐的残页。','A lantern-lit paper wagon stands by the roadside, its wooden shelves filled with strange curiosities and carefully bound pages.'),scene:{icon:'⚖'},icon:'⚖',options:[]};
 const freeze=q=>{if(q&&typeof q==='object'&&!Object.isFrozen(q)){Object.values(q).forEach(freeze);Object.freeze(q);}return q};
 const events=freeze(Object.fromEntries([...list,shop].map(q=>[q.id,q])));
 const eventPages=freeze([
  {3:'story',7:'story',11:'recruit',15:'shop',18:'story'},
  {3:'story',6:'story',9:'recruit',13:'shop',17:'story'},
  {3:'story',7:'story',11:'shop',15:'story',18:'shop'}
 ]);
 const prices=Object.freeze({common:50,uncommon:65,rare:100});
 const eligible=(opt,amount)=>Number.isFinite(amount)&&amount>=Math.max(0,opt?.condition?.minGold||0);
 const randomIndex=(count,rng)=>Math.max(0,Math.min(count-1,Math.floor(rng()*count)));
 const drawStory=(ch,visited=[],rng=Math.random)=>{
  const skip=new Set(visited||[]);
  const options=list.filter(q=>q.chapters.includes(ch)&&(!q.unique||!skip.has(q.id)));
  let n=rng()*options.reduce((sum,q)=>sum+q.weight,0);
  return options.find(q=>(n-=q.weight)<0)||options[options.length-1]||null;
 };
 const shopItems=(pool,rng=Math.random,owned=[],stageIndex=0)=>{
  const out=[],excluded=[];
  for(let i=0;i<2;i++){
   const id=Relic.draw(owned,rng,excluded)||Relic.placeholderFor(stageIndex,i,owned,excluded).id;
   excluded.push(id);
   out.push({id:'relic-'+i,type:'relic',relicId:id,basePrice:Relic.get(id).price,sold:false});
  }
  const used=new Set(),key=o=>o.id+':'+o.i;
  function select(tier){
   const rows=(pool||[]).filter(o=>o.rarity===tier&&!used.has(key(o)));
   const o=rows[randomIndex(rows.length,rng)];
   if(o)used.add(key(o));
   return o?{...o}:null;
  }
  const tiers=['common','common','uncommon','uncommon','rare'];
  // Choose the rare slot before other slots so it cannot be starved by uncommon fallback.
  const rare=select('rare');
  for(let i=0;i<tiers.length;i++){
   const requested=tiers[i],offer=requested==='rare'?(rare||select('uncommon')):select(requested);
   const rarity=offer?.rarity||requested;
   out.push({id:'blessing-'+i,type:'blessing',offer,rarity,requestedRarity:requested,basePrice:prices[rarity],sold:false,empty:!offer});
  }
  return out;
 };
 return Object.freeze({eventPages,events,shop,list:Object.freeze(list),prices,drawStory,shopItems,eligible});
})();
if(typeof module!=='undefined')module.exports=PaperEventData;

