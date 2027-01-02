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
  ],{
   spread:'assets/event-scenes/boulder-trap-spread.webp',
   diorama:{
    mood:'storm-slate',
    optionQuotes:{
     endure:T('巨石裹着碎岩直扑而来——若咬牙抵住冲击，岩缝下隐约闪着两张残页的光！','The boulder barrels straight down—brace against the impact, and two gleaming pages wait beneath the rubble!'),
     dodge:T('趁落石尚未封死山口，贴紧湿滑岩壁侧身翻滚，便可毫发无伤地避开这一劫。','Hug the wet cliff face and roll clear before the rockslide seals the pass—no harm, no prize.')
    },
    props:[
     {id:'cliff',src:'assets/event-scenes/boulder-trap-cliff.webp',x:79.5,y:76.5,h:52,z:30,delay:.05},
     {
      id:'boulder',src:'assets/event-scenes/boulder-trap-rock.webp',x:64,y:71,h:38,z:46,delay:.14,motion:'rumble',
      auras:[{id:'impact',x:48,y:54,size:40,color:'amber',forOption:'endure'}]
     }
    ],
    particles:'dust'
   }
  }),
  story('gilded_well',T('沉金古井','The Gilded Well'),T('古井深处泛着冷冽金光，湿滑井壁间传出隐约低鸣。几枚金币似乎就落在水面下。','Cold gold gleams at the bottom of an ancient well. A faint hum echoes from its slippery walls; coins shimmer just beneath the water.'),'◉',[
   option('dredge',T('冒险打捞','Risk the descent'),[tag('金币 +35–50','+35–50 gold'),tag('全队生命 −10%','Party loses 10% max HP','cost')],[gold(35,50),hp(-.10)],T('你们捞起沉金，井底的寒意却浸透了每个人。','You retrieve the buried gold, but the well’s chill takes its toll.')),
   option('wish',T('投币许愿','Cast in a wish'),[tag('金币 −25','−25 gold','cost'),tag('50% 遗物 / 50% 罕见祝福','50% relic / 50% Uncommon blessing','chance')],[gold(-25),branch([{weight:50,effects:[relic()],resultText:T('井中浮起一件古老的奇物。','An ancient curio rises from the well.')},{weight:50,effects:[bless(1,'uncommon')],resultText:T('水面漂来一张银蓝色残页。','A silver-blue page floats to the surface.')}])],T('金币沉入水中，井底亮起一道光。','The coin sinks and a light kindles below.'),25),
   option('rest',T('绕道休整','Rest and detour'),[tag('全队回复 10% 生命','Party heals 10% max HP')],[hp(.10)],T('你们放弃冒险，在井旁休息片刻。','You abandon the descent and rest by the well.'))
  ],{
   spread:'assets/event-scenes/gilded-well-spread.webp',
   diorama:{
    mood:'gold-mist',
    optionQuotes:{
     dredge:T('吊桶下沉，水面下成片的金币在寒雾中闪烁，只是刺骨井水会渗进骨缝。','Lower the bucket into the freezing mist—handfuls of sunken gold glint just below the surface.'),
     wish:T('将二十五枚金币抛入井口，古老回声仿佛在权衡你们的祈愿……会浮起奇物还是残页？','Drop twenty-five coins into the echoing dark—will an ancient curio or a silver-blue page answer?'),
     rest:T('暂且不去惊动井底之物，在覆苔石栏旁歇口气，让伤口稍稍缓和。','Leave the depths undisturbed and catch your breath beside the mossy stonework.')
    },
    props:[
     {
      id:'well',src:'assets/event-scenes/gilded-well-prop.webp',x:71.5,y:76,h:53,z:42,delay:.08,motion:'breathe',
      lights:[{x:51,y:62,size:30,color:'amber'}],
      auras:[
       {id:'well-gold',x:50,y:63,size:34,color:'gold',forOption:'dredge'},
       {id:'well-wish',x:52,y:58,size:36,color:'arcane',forOption:'wish'}
      ]
     }
    ],
    particles:'gold-mist'
   }
  }),
  story('forgotten_reliquary',T('尘封遗匣','The Forgotten Reliquary'),T('残破石龛内静卧一只黄铜锁匣。它周围散着银币，而匣上的封印尚未褪色。','A brass chest lies inside a shattered niche. Silver coins surround it, but its old seal has not faded.'),'✧',[
   option('pry',T('强行撬锁','Force the lock'),[tag('随机遗物 ×1','1 random relic'),tag('下1战承伤 +15%','+15% damage taken · next battle','cost')],[relic(),mod('reliquary_curse','debuff','allyDamageTakenMult',.15,1,T('古匣余祟','Lingering Curse'),T('全队受到伤害增加15%。','All allies take 15% more damage.'),'✥')],T('锁匣打开，古老的诅咒随遗物逸出。','The chest opens, releasing an ancient curse with its relic.')),
   option('offer',T('奉金启封','Offer gold to the seal'),[tag('金币 −60','−60 gold','cost'),tag('随机遗物 ×1','1 random relic')],[gold(-60),relic()],T('封印在金币的光泽中悄然消散。','The seal dissolves quietly in the coins’ gleam.'),60),
   option('coins',T('拾取散币','Collect the loose coins'),[tag('金币 +30','+30 gold')],[gold(30)],T('你们捡起散落的金币，没有触碰锁匣。','You take the scattered coins and leave the chest untouched.'))
  ],{
   spread:'assets/event-scenes/forgotten-reliquary-spread.webp',
   diorama:{
    mood:'violet-curse',
    optionQuotes:{
     pry:T('强行撬开黄铜暗锁能立刻夺走匣中遗物，但紫色的古老封条已在嘶嘶震颤。','Pry the brass clasp to claim the relic at once—yet the violet seal trembles with lingering malice.'),
     offer:T('将六十枚金币摆上石阶，紫纹便会温顺褪去，安然奉出匣内珍藏。','Lay sixty gold upon the mossy steps and the seal will unwind peacefully, sparing you its curse.'),
     coins:T('不去触碰危险的封印，只把石阶上散落的旧银币收入行囊。','Leave the sealed chest alone and quietly gather the scattered silver from the steps.')
    },
    props:[
     {
      id:'reliquary',src:'assets/event-scenes/forgotten-reliquary-chest.webp',x:71.5,y:76.5,h:54,z:42,delay:.08,
      lights:[{x:51,y:45,size:28,color:'violet'}],
      auras:[
       {id:'curse-glow',x:51,y:47,size:36,color:'violet',forOption:'pry'},
       {id:'seal-gold',x:51,y:49,size:34,color:'gold',forOption:'offer'},
       {id:'step-coins',x:54,y:78,size:28,color:'gold',forOption:'coins'}
      ]
     }
    ],
    particles:'curse'
   }
  }),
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
  ],{
   spread:'assets/event-scenes/ember-shrine-spread.webp',
   diorama:{
    mood:'warm-ember',
    optionQuotes:{
     heal:T('石龛里的炭火仍透着柔和暖意，围坐片刻便能驱散一路寒霜、抚平伤势。','The stone hearth still glows softly—sit beside its warmth to mend wounds and steady your breath.'),
     search:T('拨开温热的草木灰，半卷羊皮残页与一小袋遗落金币正静静躺在石沿边。','Part the warm ashes along the ledge to uncover a weathered page and a small pouch of gold.')
    },
    props:[
     {
      id:'shrine',src:'assets/event-scenes/ember-shrine-prop.webp',x:71.5,y:76,h:53,z:42,delay:.08,
      lights:[{x:52,y:53,size:34,color:'amber'}],
      auras:[
       {id:'hearth-heal',x:52,y:53,size:40,color:'amber',forOption:'heal'},
       {id:'ash-scroll',x:62,y:64,size:28,color:'gold',forOption:'search'}
      ]
     }
    ],
    particles:'embers'
   }
  }),
  story('moonlit_crossroads',T('月影岔路','Moonlit Crossroads'),T('月光分开了两条石径，一条弥漫凉雾，另一条散着幽蓝微光。路碑上的旅者铭文仍可辨认。','Moonlight splits two stone paths: one vanishes into mist, the other glimmers blue. An inscription on the marker is still legible.'),'☾',[
   option('vow',T('立下远行誓言','Swear the traveler’s vow'),[tag('金币 −20','−20 gold','cost'),tag('后2战攻击 +10%','+10% attack · next 2 battles')],[gold(-20),mod('moon_vow','buff','allyAttackMult',.10,2,T('月下誓言','Moonlit Vow'),T('全队攻击力增加10%。','All allies gain 10% attack.'),'☾')],T('你们在路碑前立誓，月光照亮前路。','You swear a vow before the stone, and the road brightens.'),20),
   option('shortcut',T('闯入雾径','Brave the mist'),[tag('金币 +25','+25 gold'),tag('全队生命 −8%','Party loses 8% max HP','cost')],[gold(25),hp(-.08)],T('雾里的荆棘划破斗篷，但路旁也留有遗失的钱袋。','Thorns tear your cloaks, but a lost purse waits by the trail.')),
   option('safe',T('沿旧路行进','Follow the old road'),[tag('安全离开','Leave safely','neutral')],[noop()],T('你们沿熟悉的石路继续前行。','You continue along the familiar stone road.'))
  ],{
   spread:'assets/event-scenes/moonlit-crossroads-spread.webp',
   diorama:{
    mood:'moon-silver',
    optionQuotes:{
     vow:T('在刻满古符的石碑前献上二十枚金币并立下誓言，月灯的清辉将淬亮全队锋芒。','Offer twenty coins before the runed waymarker—the moon lantern’s silver light will sharpen every strike.'),
     shortcut:T('雾中捷径暗藏荆棘，却常有慌乱旅人遗落鼓囊囊的钱袋。','Thorns hide within the misty shortcut, along with purses dropped by hurried travelers.'),
     safe:T('避开未知岔道，循着月下清晰的石板旧路平稳向前。','Skip the riddles of the fork and follow the well-worn moonlit cobbles.')
    },
    props:[
     {
      id:'waymarker',src:'assets/event-scenes/moonlit-crossroads-prop.webp',x:71.5,y:76.5,h:54,z:42,delay:.08,motion:'sway',
      lights:[{x:72,y:21,size:30,color:'arcane'}],
      auras:[
       {id:'moon-runes',x:50,y:74,size:34,color:'arcane',forOption:'vow'},
       {id:'mist-sign',x:28,y:26,size:30,color:'gold',forOption:'shortcut'}
      ]
     }
    ],
    particles:'moon'
   }
  }),
  story('wounded_courier',T('负伤的信使','The Wounded Courier'),T('一位纸偶信使倚在路边，折损的纸翼压住了未寄出的书信。你们可帮他整装，也可代送信件。','A paper courier leans against the roadside, a torn wing pinning down an undelivered letter. You can help him recover or carry the letter onward.'),'✉',[
   option('aid',T('分出补给救助','Share supplies'),[tag('金币 −15','−15 gold','cost'),tag('罕见祝福 ×1','1 Uncommon blessing')],[gold(-15),bless(1,'uncommon')],T('信使留下收藏的残页作为谢礼。','The courier thanks you with a treasured page.'),15),
   option('deliver',T('代为送信','Carry the letter'),[tag('金币 +40','+40 gold'),tag('全队生命 −10%','Party loses 10% max HP','cost')],[gold(40),hp(-.10)],T('绕远的旅途使众人疲惫，酬金却一分不少。','The detour exhausts the party, but the payment is generous.')),
   option('camp',T('就地歇息','Rest nearby'),[tag('全队回复 20% 生命','Party heals 20% max HP')],[hp(.20)],T('你们与信使一起在路边休整。','You rest with the courier at the roadside.'))
  ],{
   spread:'assets/event-scenes/wounded-courier-spread.webp',
   diorama:{
    mood:'courier-dusk',
    speaker:T('折翼纸偶信使','The Wounded Courier'),
    optionQuotes:{
     aid:T('「只要一点胶纸和伤药便够了……作为报答，请收下我珍藏的这张银蓝残页！」','“Just a little tape and salve will mend my wing… in return, please take this silver-blue page I kept!”'),
     deliver:T('「这封火漆急信耽搁不得！路远些，但收信人定会奉上四十枚金币酬劳。」','“This wax-sealed dispatch cannot wait! The detour is tiring, yet the recipient pays forty gold without fail.”'),
     camp:T('「多谢你们愿意停下来陪我喘口气……今晚的林风倒也不算太冷了。」','“Thank you for stopping to share the firelight… the forest wind feels gentler already.”')
    },
    props:[
     {
      id:'satchel',src:'assets/event-scenes/wounded-courier-satchel.webp',x:79.5,y:76,h:41,z:32,delay:.06,
      lights:[{x:76,y:75,size:26,color:'arcane'}],
      auras:[{id:'parcel',x:76,y:75,size:34,color:'arcane',forOption:'aid'}]
     }
    ],
    npc:{
     id:'courier',src:'assets/event-scenes/wounded-courier-npc.webp',x:63,y:76.5,h:47,z:46,delay:.14,
     auras:[
      {id:'letter',x:16,y:47,size:28,color:'gold',forOption:'deliver'}
     ]
    },
    particles:'feathers'
   }
  }),
  story('silent_bell',T('无声铜钟','The Silent Bell'),T('一口裂纹铜钟挂在荒废塔楼内。钟下刻着古老符文，似乎等待某个愿意唤醒它的人。','A cracked brass bell hangs in an abandoned tower. Old runes beneath it seem to await someone willing to awaken it.'),'♢',[
   option('ring',T('敲响铜钟','Ring the bell'),[tag('后2战开场怒气 +15','+15 starting rage · next 2 battles')],[mod('bell_echo','buff','allyStartRage',15,2,T('钟鸣余响','Bell Echo'),T('每场开战，全队获得15点怒气。','All allies start combat with 15 rage.'),'♢')],T('钟声无音，却在众人心间久久回荡。','The bell makes no sound, but its echo lingers in every heart.')),
   option('runes',T('抄录钟下铭文','Copy the runes'),[tag('金币 −20','−20 gold','cost'),tag('普通祝福 ×1','1 Common blessing')],[gold(-20),bless(1,'common')],T('咒文在书页间凝成新的赐福。','The runes settle into your book as a new blessing.'),20),
   option('leave',T('悄然离开','Leave in silence'),[tag('安全离开','Leave safely','neutral')],[noop()],T('你们没有惊扰这片古老的静寂。','You leave the ancient stillness undisturbed.'))
  ],{
   spread:'assets/event-scenes/silent-bell-spread.webp',
   diorama:{
    mood:'bell-resonance',
    optionQuotes:{
     ring:T('轻轻推响裂纹铜钟——听不见声浪，却有一股灼热战意直贯胸膛！','Set the cracked bronze bell swinging—no sound escapes, yet a silent surge of resolve floods your chest!'),
     runes:T('耗费二十枚金币添置墨粉与纸页，将钟座下完整的古铭文拓印进旅者之书。','Spend twenty gold on fine ink and parchment to rub the intact runes from the belfry plinth into your book.'),
     leave:T('放轻脚步退出塔楼，把这份沉睡百年的静谧留给夜风。','Step back quietly and leave the century-old silence to the night wind.')
    },
    props:[
     {
      id:'belfry',src:'assets/event-scenes/silent-bell-prop.webp',x:71.5,y:76.5,h:55,z:42,delay:.08,motion:'sway',
      lights:[{x:50,y:78,size:30,color:'arcane'}],
      auras:[
       {id:'bell-ring',x:50,y:45,size:44,color:'gold',forOption:'ring'},
       {id:'bell-runes',x:50,y:78,size:34,color:'arcane',forOption:'runes'}
      ]
     }
    ],
    particles:'moon'
   }
  }),
  story('ruined_armory',T('破旧军械库','The Ruined Armory'),T('腐朽的木架上挂着褪色的盾牌，角落里仍有几件可用的装备。铁皮间闪着微弱的咒光。','Faded shields hang from rotting racks, and a few serviceable pieces remain. Faint spell-light glimmers between the corroded plates.'),'⛨',[
   option('repair',T('修补旧盾','Repair the old shields'),[tag('金币 −25','−25 gold','cost'),tag('后2战开场护盾 10% 最大生命','10% max HP starting shield · next 2 battles')],[gold(-25),mod('salvaged_shields','buff','allyStartShieldPct',.10,2,T('旧盾庇护','Salvaged Shields'),T('开战获得10%最大生命的护盾。','At battle start, all allies gain a shield of 10% maximum HP.'),'⛨')],T('破旧的盾牌重新结实起来，守住了旅人的脚步。','The mended shields stand firm once more.'),25),
   option('break_seal',T('拆下诅咒铭牌','Break the cursed plates'),[tag('下1战敌人易伤 +15%','Enemies start vulnerable +15% · next battle'),tag('金币 +10','+10 gold')],[mod('armor_omen','buff','enemyStartVulnerable',.15,1,T('破甲预兆','Armor Omen'),T('开战时敌方陷入15%易伤。','Enemies start the battle with 15% vulnerability.'),'✥'),gold(10)],T('腐蚀铭牌失去力量，预兆在纸页上留下刻痕。','The corroded plates lose their power, leaving an omen in the book.')),
   option('sell',T('收集旧铁','Collect the scrap'),[tag('金币 +25','+25 gold')],[gold(25)],T('旧铁换成了可用于旅途的金币。','The scrap becomes useful coin for the road.'))
  ],{
   spread:'assets/event-scenes/ruined-armory-spread.webp',
   diorama:{
    mood:'armory-forge',
    optionQuotes:{
     repair:T('用二十五枚金币换些铆钉与皮带，把褪色鸢盾重新加固，足以在后两战替全队挡下头阵重击。','Spend twenty-five gold on rivets and straps to reinforce these kite shields for the next two battles.'),
     break_seal:T('撬下木架中央泛着幽紫咒光的腐蚀铭牌，顺带收走十枚旧币——敌人的防线将先一步裂开！','Pry the violet-cursed brass nameplate off the rack and pocket ten coins—your next foes will start exposed!'),
     sell:T('把散落角落的完好铁件打包收起，换得二十五枚实打实的路费。','Gather the sound ironwork from the corners to trade for twenty-five reliable coins.')
    },
    props:[
     {
      id:'armory',src:'assets/event-scenes/ruined-armory-rack.webp',x:72,y:76.5,h:55,z:42,delay:.08,
      lights:[{x:52,y:46,size:28,color:'violet'}],
      auras:[
       {id:'shield-gleam',x:38,y:62,size:34,color:'gold',forOption:'repair'},
       {id:'curse-plate',x:52,y:46,size:36,color:'violet',forOption:'break_seal'},
       {id:'scrap-crate',x:46,y:82,size:28,color:'gold',forOption:'sell'}
      ]
     }
    ],
    particles:'twilight'
   }
  })
 ];
 const shop={id:'shop_caravan',type:'shop',chapters:[0,1,2],weight:0,unique:false,title:T('戈多雷的行商马车','Godore’s Traveling Caravan'),description:T('暖灯摇曳的折纸货车停在道旁，木架上摆满古怪奇物与装订整齐的残页。','A lantern-lit paper wagon stands by the roadside, its wooden shelves filled with strange curiosities and carefully bound pages.'),scene:{icon:'⚖',spread:'assets/event-scenes/shop-caravan-spread.webp',diorama:{mood:'caravan-warm',particles:'embers'}},icon:'⚖',options:[]};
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

