'use strict';
/* Shared zh-CN / en localization for The Traveler's Book: Gordoray's Tavern. */
const PaperI18n=(()=>{
 const STORAGE_KEY='paper-dawn/language';
 const SUPPORTED=new Set(['zh','en']);
 const listeners=new Set();
 const readInitial=()=>{
  try{
   if(typeof location!=='undefined'){
    const param=new URLSearchParams(location.search).get('lang');
    if(SUPPORTED.has(param))return param;
   }
  }catch{}
  try{
   if(typeof document!=='undefined'&&document.documentElement?.lang==='en')return 'en';
  }catch{}
  try{
   if(typeof window!=='undefined'&&window.localStorage){
    const saved=window.localStorage.getItem(STORAGE_KEY);
    if(SUPPORTED.has(saved))return saved;
   }
  }catch{}
  return 'zh';
 };
 let current=readInitial();
 const lang=()=>current;
 const isEn=()=>current==='en';
 const GAME_TITLE={zh:'旅者之书：戈多雷的酒馆',en:"The Traveler's Book: Gordoray's Tavern"};
 const COVER_ASSET={zh:'assets/book-cover-traveler.webp',en:'assets/book-cover-traveler-en.webp'};

 const CHAPTERS_EN=['Outskirts Woodland','Flagstone Plaza','Ashen Crown Court'];
 const ROMAN=['I','II','III'];
 const TRACKS_EN=['Passive','Skill','Ultimate'];
 const REWARD_TIERS_EN={common:'Common',uncommon:'Uncommon',rare:'Rare'};
 const BLESSINGS_EN=[
  {name:'Everlit Lantern',label:'Party Max HP'},
  {name:'Sunblade Edge',label:'Party Attack'},
  {name:"Moth's Waltz",label:'Party Rage Gain'},
  {name:"Starfarer's Edge",label:'Ranged Hero Attack'},
  {name:'Vanguard Oath',label:'Melee Hero Attack'},
  {name:'Bulwark Heart',label:'Melee Hero Max HP'},
  {name:'Windchaser String',label:'Ranged Attack Speed'}
 ];

 // Localization may load before the simulation. Resolve the authoritative budget when displayed.
 const liveSkillBudget=()=>typeof PaperHeroBudget!=='undefined'?PaperHeroBudget:typeof require==='function'?require('./hero-combat-budget.js'):null;
 const HEROES_EN={
  warden:{
   title:'Nightstalker',name:'Vera Nocte',role:'Melee · Finisher',basic:'Crescent Slash',
   leaderName:'Stealth',
   moves:['Evasion','Shadowstep','Shadow Execution']
  },
  hunter:{
   title:'Starbow',name:'Elaine Starbough',role:'Ranged · Crit Volley',basic:'Star Arrow',
   leaderName:'Quickstring',
   moves:['Keen Aim','Piercing Shot','Arrow Rain']
  },
  ember:{
   title:'Ember Priest',name:'Pippin Winslow',role:'Ranged · Burst',basic:'Lone Flame',
   leaderName:'Kindled Warmth',
   moves:['Stacking Burn','Tri-Flame Orbs','Wildfire Wave']
  },
  paladin:{
   title:'Paladin',name:'Lorzen Veran',role:'Frontline · Guardian',basic:'Shield Edge',
   leaderName:'Dawnlit Hymn',
   moves:['Close Bulwark','Hold Fast','Radiant Aegis']
  },
  gunslinger:{
   title:'Gunslinger',name:'Ivan Dorin',role:'Ranged · Sniper',basic:'Lead Shot',
   leaderName:'Long-Range Fire',
   moves:['Barrel Overheat','Silver Slug','Armor-Piercing Snipe']
  },
  frostmage:{
   title:'Frost Mage',name:'Serena Frostmirror',role:'Backline · Control',basic:'Ice Shard',
   leaderName:'Frost Law',
   moves:['Chill','Flash Freeze','Permafrost Field']
  },
  cleric:{
   title:'Cleric',name:'Tessa Aewyn',role:'Backline · Healer',basic:'Holy Word',
   leaderName:'Reckoning of Grace',
   moves:['Echo of Grace','Swift Mend','Enduring Blessing']
  },
  axeman:{
   title:'Axeman',name:'Glenn Cragbreaker',role:'Frontline · Leech & Cleave',basic:'Heavy Cleave',
   leaderName:'Siege Drum',
   moves:['Bloodlust','Keen Axe','Whirlwind Axes']
  },
  swordsman:{
   title:'Swordmaster',name:'Lan Duchuan',role:'Melee · Counter & Flurry',basic:'Diagonal Cut',
   leaderName:'Vanguard Blade',
   moves:['Sword Intent','Riposte','Four-Star Slash']
  },
  druid:{
   title:'Druid',name:'Inlo Deepwood',role:'Mid-Range · Sustain',basic:'Thorn Dart',
   leaderName:'Elven Shelter',
   moves:['Frontline Moss','Thorn Ward','Bramble Bind']
  },
  bard:{
   title:'Bard',name:'Mion Shire',role:'Ranged · Buff & Heal',basic:'Plucked Note',
   leaderName:'Lingering Echo',
   moves:['Rondo','March of Valor','Harmonic Chord']
  },
  nightwatch:{
   title:'Nightwatch',name:'Orren Longlamp',role:'Melee · Tank & Control',basic:'Lantern Strike',
   leaderName:'Opening Challenge',
   moves:['Vigil Bulwark','Challenge','Nightfall Quake']
  },
  captain:{
   title:'Captain',name:'Rowan Tideborn',role:'Melee · Rage & Healing',basic:'Wave Slash',
   leaderName:'All Hands on Deck',
   moves:['Rum','Sea Shanty','Ghost Fleet']
  },
  alchemist:{
   title:'Alchemist',name:'Nico Verdigris',role:'Mid-Range · Brews & Debuffs',basic:'Reagent Vial',
   leaderName:'Catalytic Reflux',
   moves:['Alchemical Brew','Quick-Brew Toss','Catalytic Bomb']
  },
  blossom:{
   title:'Blossom Fae',name:'Lilu Dewpetal',role:'Ranged · Debuff & Control',basic:'Petal Needle',
   leaderName:'First Bloom',
   moves:['Sundered Petals','Wither Wind','Slumber Breeze']
  },
  witchdoctor:{
   title:'Witch Doctor',name:'Udo Mistbone',role:'Ranged · Poison DoT & Heal',basic:'Spirit Fire',
   leaderName:'Way of Venom',
   moves:['Deadly Venom','Rejuvenation','Venom Detonation']
  },
  tinkerer:{
   title:'Tinkerer',name:'Byron Brasscog',role:'Mid-Range · Defense & Turrets',basic:'Rivet Throw',
   leaderName:'Mastercraft',
   moves:['Mechanical Ascension','Construct · Taunt Mech','Construct · Turret Mech']
  },
  stormcaller:{
   title:'Stormcaller',name:'Silan Cloudridge',role:'Ranged · Control & Burst',basic:'Wind Blade',
   leaderName:'Ride the Gale',
   moves:['Headwind Erosion','Piercing Gale','Tempest Vortex']
  }
 };

 for(const [id,data] of Object.entries(HEROES_EN)){
  Object.defineProperties(data,{
   leaderBrief:{enumerable:true,get:()=>liveSkillBudget()?.leaderSummary(id,true)||''},
   leaderDetailed:{enumerable:true,get:()=>data.leaderName+' | '+data.leaderBrief}
  });
 }
 const KEEPER_QUOTES_EN={
  frostmage:'"<strong>Serena the Frost Mage</strong>? Her frost-mirror magic is a lifesaver—didn\'t even need an ice cellar all summer, she chills my tankards with a snap of her fingers!"',
  warden:'"<strong>Vera the Nightstalker</strong> walks lighter than a cat. Last time thieves crept into my cellar, one flash of her crescent blade had them hauling every keg right back."',
  hunter:'"<strong>Elaine the Starbow</strong> has an uncanny eye! When a high chandelier candle went out, she loosed an arrow that grazed the wick and lit it right back up."',
  ember:'"<strong>Pippin the Ember Priest</strong> lights the hearth like nobody else—though after a few mugs they love tossing fireballs for fun. My oak rafters still wear three scorch marks!"',
  paladin:'"Nobody starts a brawl with <strong>Paladin Lorzen</strong> by the bar. During last winter\'s blizzard, he braced our sagging porch all night with his dawn shield."',
  gunslinger:'"<strong>Ivan the Gunslinger</strong> is a deadeye! When a fresh keg\'s bung jammed tight, he stepped back three paces, went <em>bang</em>—cork popped clean, not a drop spilled!"',
  cleric:'"<strong>Cleric Tessa</strong> has a heart of gold. Scraped knees or awful hangovers—one gentle word of grace and everyone\'s brand new, ten times better than my sobering broth!"',
  axeman:'"<strong>Glenn the Axeman</strong> drinks three kegs of rye ale in a sitting, yet splits my iron-hard oak logs in two swings—just nearly took the doorstep with them."',
  swordsman:'"<strong>Lan the Swordmaster</strong> draws faster than the eye can follow! I couldn\'t slice a stubborn cured ham; she strolled past, flicked her hilt—<em>click</em>—paper-thin slices."',
  druid:'"Whenever <strong>Druid Inlo</strong> rests by the windowsill, my wilting hop vines sprout fresh shoots overnight. Makes the next batch of ale twice as sweet!"',
  bard:'"One strum from <strong>Bard Mion</strong> and my tavern packs to the rafters—even grim travelers grin ear to ear. Only trouble is, they get so entranced they forget their tab!"',
  nightwatch:'"<strong>Nightwatch Orren</strong> has a grudge against the dark. Before closing, he stands by the door with his lantern staff, rings his brass bell, and even forest wolves slink away."',
  captain:'"<strong>Captain Rowan</strong> reeks of sea salt and rum. When rough company shows up, one barked order from him anchors the whole room—you\'d feel safe sailing anywhere with him."',
  alchemist:'"<strong>Alchemist Nico</strong> keeps distilling my cider into fizzy tonics that pack a wallop—though last time she tipped a gel flask, my boots stayed glued to the floor all day."',
  blossom:'"<strong>Blossom Fae Lilu</strong> loves hovering by the chandeliers sipping honeydew. Don\'t let her tiny petals fool you—that pollen stings scoundrels\' eyes worse than peppered rum!"',
  witchdoctor:'"<strong>Witch Doctor Udo</strong> poulticed my barhand\'s wound with woodland herbs, then used spores from the same grove to chase off debt collectors. Still, that spore pouch stays out of my kitchen."',
  tinkerer:'"<strong>Tinkerer Byron</strong> is Gordoray\'s Tavern\'s savior! Creaking stairs, leaky brass taps—a few rivets and they\'re sturdier than new. Calls it \'warming up his hands.\'"',
  stormcaller:'"The moment <strong>Stormcaller Silan</strong> steps in, a crisp breeze sweeps every bit of smoke and dust clean out—saves me hours of sweeping. Just never upset her near the bottle rack!"'
 };

 const ENEMIES_EN={
  // Chapter I
  'lantern-guard':{name:'Lantern Patrol',skill:'Lantern Guard',ult:'Roadblock Aegis'},
  'hound':{name:'Gloom Hound',skill:'Relentless Bite',ult:'Throat Rip'},
  'briarling':{name:'Briar Woodsman',skill:'Snagging Hook',ult:'Splinter Sweep'},
  'rootstalker':{name:'Root Lurker',skill:'Snaring Roots',ult:'Closing Burrows'},
  'archer':{name:'Patrol Archer',skill:'Feather Shot',ult:'Shadowseeker'},
  'spore-moth':{name:'Spore Moth',skill:'Spore Shake',ult:'Spore Cloud'},
  'rime-carver':{name:'Herb Slinger',skill:'Quick Poultice',ult:'Field Brew'},
  'marsh-caller':{name:'Marsh Caller',skill:'Damp Mist',ult:'Miasma Mire'},
  'thorn-vicar':{name:'Thorn Deacon',skill:'Briar Plate',ult:'Thorn Bastion'},
  'alpha-hound':{name:'Blackbriar Hound',skill:'Rending Fangs',ult:'Bloodhound Pounce'},
  'root-pikeman':{name:'Root Pikeman',skill:'Root Thrust',ult:'Gnarled Javelin'},
  'mire-wraith':{name:'Mire Wraith',skill:'Rot Siphon',ult:'Nightmare Snare'},
  'crow-bow':{name:'Crowbow Marksman',skill:'Crowfeather Cut',ult:'Cordbreaker'},
  'moonwing':{name:'Moonwing Moth',skill:'Falling Scales',ult:'Triple Moondust'},
  'sap-hermit':{name:'Resin Hermit',skill:'Draw Sap',ult:'Spring Sapflow'},
  'wood-oracle':{name:'Deepwood Oracle',skill:'Timber Knock',ult:'Oldwood Howl'},
  // Chapter II
  'knight':{name:'Iron Guard',skill:'Raise Shield',ult:'Iron Wall'},
  'gutter-hound':{name:'Gutter Hound',skill:'Snap Bite',ult:'Scent of Blood'},
  'lancer':{name:'Halberdier',skill:'Spear Thrust',ult:'Rampart Skewer'},
  'rag-blade':{name:'Alley Cutthroat',skill:'Grazing Edge',ult:'Back-Alley Slash'},
  'roof-crossbow':{name:'Rooftop Arbalest',skill:'Draw String',ult:'Tilefall Bolt'},
  'soot-moth':{name:'Soot Moth',skill:'Cinder Ash',ult:'Black Cloud'},
  'apothecary':{name:'Street Apothecary',skill:'Reviving Needle',ult:'Night Remedy'},
  'bell-minder':{name:'Bell Minder',skill:'Off-Key Toll',ult:'Muffled Chime'},
  'city-halberd':{name:'Cast-Iron Captain',skill:'Iron Halberd',ult:'Linebreaker'},
  'chain-mastiff':{name:'Chain Mastiff',skill:'Rattling Chains',ult:'Branded Mauling'},
  'gate-shield':{name:'Ashengate Shield',skill:'Riveted Guard',ult:'Bar the Gate'},
  'tar-wraith':{name:'Tar Wraith',skill:'Ember Leech',ult:'Scorched Silence'},
  'sealed-bow':{name:'Vault Crossbow',skill:'Leaded Bolt',ult:'Pinning Quarrel'},
  'copper-wing':{name:'Copperbell Moth',skill:'Bell Strike',ult:'Discordant Peal'},
  'seer':{name:'The Silencer',skill:'Hush',ult:'Seal of Silence'},
  'town-chorister':{name:'Night Chorister',skill:'Clear Voice',ult:'Curfew Hymn'},
  // Chapter III
  'ashen-guard':{name:'Ashen Remnant',skill:'Remnant Plate',ult:'Ruined Stand'},
  'crypt-hound':{name:'Crypt Hound',skill:'Bone Gnaw',ult:'Soul Drag'},
  'tomb-spear':{name:'Tomb Lancer',skill:'Lantern Tilt',ult:'Casket Impale'},
  'wraith':{name:'Court Shade',skill:'Chill Spirit',ult:'Shroud Reap'},
  'sepulcher-bow':{name:'Sepulcher Archer',skill:'Moth-Arc Arrow',ult:'Lightless Shot'},
  'moth':{name:'Night Moth',skill:'Stardust',ult:'Long Night Wings'},
  'vestal':{name:'Taper Vestal',skill:'Relight Wick',ult:'Return Flame'},
  'lilac-scribe':{name:'Violet Scribe',skill:'Ink Drop',ult:'Sealed Writ'},
  'crown-knight':{name:'Broken-Crown Knight',skill:'Stele Armor',ult:'Shattered Bulwark'},
  'grave-lancer':{name:'Oathsworn Halberd',skill:'Lift the Lid',ult:'Falling Rampart'},
  'velvet-hound':{name:'Velvet Stalker',skill:'Silent Fangs',ult:'Dusk Claimer'},
  'throne-wraith':{name:'Hollow-Throne Wraith',skill:'Warmth Thief',ult:'Empty Throne Echo'},
  'violet-bow':{name:"Duskking's Bow",skill:'Violet Notch',ult:'Throne Piercer'},
  'crown-moth':{name:'Ashen Moth Sovereign',skill:'Shattered Gleam',ult:'Swarming Starfall'},
  'crypt-abbess':{name:'Mausoleum Abbess',skill:'Vigil Rite',ult:'Inverted Dawn Prayer'},
  'shroud-seer':{name:'Crown Oracle',skill:'Broken-Star Hex',ult:'Last-Night Anthem'},
  // Bosses
  'demon-assassin':{name:'Demon Hunter',passive:'Seek the Weak',skill:'Silencing Strike',ult:'Throatseeker Darts'},
  'swamp-witch':{name:'Swamp Witch',passive:'Polymorph',skill:'Venomous Touch',ult:'Witch’s Brew'},
  'bastion':{name:'Gate Captain',passive:'Interpose',skill:'Shield Slam',ult:'Bulwark Charge'},
  'boss':{name:'Duskmoon Prelate',passive:'Desecration',skill:'Corrosion',ult:'Dark Moon'},
  'regent':{name:'Radiant Regent',skill:'Regal Blight',ult:'Ember Coronation'}
 };

 const SKILL_COPY_EN={
  specs:{
   warden:['Chance to dodge incoming hits.','Blinks behind the lowest-HP enemy and boosts Attack Speed.','Blinks behind the lowest-HP enemy for a heavy strike.'],
   hunter:['Increases own Critical Rate.','Fires a piercing arrow straight through multiple enemies.','Looses a rain of arrows, each resolving separately.'],
   ember:['Damage stacks Burn; each stack has an independent timer.','Launches a fireball at the current target and nearby foes.','Summons a dragon-shaped fire wave that sweeps the battlefield, damaging foes it contacts.'],
   paladin:['Takes reduced damage from nearby enemies.','Shields self at battle start and periodically thereafter.','Shields all allies; heals while the shield holds.'],
   gunslinger:['Full-board range. Consecutive shots build Heat, briefly slowing attacks on overheat.','Fires a silver slug dealing bonus damage to shields.','Snipes the lowest-HP enemy, briefly blocking healing and new shields.'],
   frostmage:['Damage builds Chill; freezes the target when Chill reaches its threshold.','Continuously damages and chills the closest enemies.','Channels a blizzard in place, dealing damage over time and building Chill.'],
   cleric:['Basic attacks heal the ally with the lowest health percentage.','Instantly heals the ally with the lowest health percentage.','Heals all allies continuously over time.'],
   axeman:['Higher HP grants more Attack; lower HP grants stronger Lifesteal.','Applies Vulnerability, then cleaves the same enemy.','Spins while moving, repeatedly damaging nearby enemies.'],
   swordsman:['Basics, ripostes, and Four-Star Slash share a strike counter that heals on trigger.','Parries nearby attacks with a chance to instantly counter without resetting basic CD.','Vanishes while invulnerable, repeatedly striking random enemies through sword-wielding afterimages and gaining Rage per hit.'],
   druid:['Periodically shields the frontmost ally (can include self).','Heals the frontmost ally and grants Thorns that retaliate against melee hits.','Roots several random enemies with thorns, disarming basics and dealing DoT.'],
   bard:['Basic attacks periodically send alternating Attack, Heal, and Rage notes.','Boosts Attack Speed for self and the highest-ATK other ally.','Channels in place, sending a pair of notes per beat, each cleansing a debuff.'],
   nightwatch:['Takes less damage from taunted foes; chance to gain a shield when hit.','Taunts the closest enemy and shields self on success.','Slams nearby foes and applies Taunt; already-taunted foes are stunned.'],
   captain:['Rum stacks share a duration refreshed by each application. Each layer heals over time; gaining a stack restores Rage, and reaching three stacks heals and cleanses all dispellable debuffs.','Adds one Rum stack to self and the other lowest-health ally. Effects follow the passive rank.','A ghost ship sails along the target’s row, serving Rum to allies and damaging and stunning enemies it strikes. It sinks in a burst of water beyond the target.'],
   alchemist:['Basic attacks brew a random potion; different types stack simultaneously.','Hurls brews at random enemies across the battlefield; targets may repeat. Applies passive-rank brew effects, with no extra direct hit damage.','Throws a giant bomb dealing bonus damage per distinct Alchemist potion on the target.'],
   blossom:['Basic attacks make targets take increased damage.','Weakens the highest-ATK enemy.','Puts all enemies to sleep; taking damage does not wake them.'],
   witchdoctor:['Basic attacks stack Venom infinitely, each stack timed separately.','Heals the lowest-health non-mechanical ally over time; their basic hits apply Deadly Venom at the Witch Doctor\'s passive rank. Self-cast heals more without duplicating Venom.','Strikes random enemies and instantly detonates own remaining Venom.'],
   tinkerer:['Increases own Max HP and Attack.','Deploys a Taunt Mech behind the nearest enemy.','Deploys a stationary Turret behind self with full-board range.'],
   stormcaller:['Hits reduce the target\'s Attack Speed.','A fierce gale sweeps the field, knocking back and damaging foes in its path.','A vortex pulls enemies inward, then explodes and drains Rage.']
  },
  additions:{},
  ruleLabels:{
   '追加斩伤害':'Follow-up Slash DMG',
   '最多追加':'Max Follow-up',
   '技能暴击率':'Skill Crit Rate',
   '技能暴伤':'Skill Crit DMG',
   '友军额外暴击率':'Ally Bonus Crit Rate',
   '贯穿宽度':'Pierce Width',
   '箭矢数量':'Arrow Count',
   '额外箭雨暴击率':'Arrow Rain Bonus Crit Rate',
   '技能灼烧总伤害':'Skill Burn Total DMG',
   '每层灼烧跳数':'Burn Ticks/Stack',
   '最多火球':'Max Fireballs',
   '目标邻近半径':'Target Radius',
   '龙身碰撞半径':'Dragon Body Radius',
   '推进速度':'Wave Speed',
   '减伤半径':'Mitigation Radius',
   '额外友军护盾':'Additional Ally Shield',
   '最多治疗次数':'Max Heal Ticks',
   '普攻增热':'Basic Heat',
   '小技能增热':'Skill Heat',
   '大招增热':'Ultimate Heat',
   '过热阈值':'Overheat Threshold',
   '过热攻速降低':'Overheat ASPD Cut',
   '护盾伤害倍数':'Shield DMG Multiplier',
   '冻结阈值':'Freeze Threshold',
   '冻结额外伤害':'Freeze Bonus DMG',
   '最多目标':'Max Targets',
   '伤害间隔':'DMG Interval',
   '额外治疗增幅':'Bonus Healing',
   '治疗跳数':'Heal Ticks',
   '旋斧次数':'Spin Hits',
   '每次击杀后续增伤':'Damage per Spin Kill',
   '反击距离':'Counter Range',
   '反击普攻伤害':'Counter Basic DMG',
   '护盾附加治疗':'Shield Bonus Heal',
   '第二名友军反伤':'Second Ally Thorns',
   '音符目标数':'Note Targets',
   '每拍音符':'Notes/Beat',
   '每音符净化':'Cleanses/Note',
   '进攻增益时长':'Attack Buff Duration',
   '朗姆酒最大层数':'Max Rum Stacks',
   '每人朗姆酒层数':'Rum Stacks Each',
   '船体最宽':'Hull Width','冲撞半径':'Collision Radius',
   '药剂种类':'Brew Types',
   '首瓶药剂概率':'First Brew Chance per Type',
   '后续可选药剂概率':'Chance per Eligible Brew',
   '每种药剂概率':'Chance per Brew Type',
   '每种药剂增伤':'DMG Bonus/Brew',
   '最大药剂增伤':'Max Brew DMG Bonus',
   '普攻最多目标':'Max Basic Targets',
   '每发普攻伤害':'Basic DMG/Shot',
   '副目标易伤':'Secondary Vulnerability',
   '每层总毒伤':'Total Venom/Stack',
   '引爆后新增毒层':'Fresh Venom Stacks',
   '造物额外持续':'Extra Construct Life',
   '嘲讽半径':'Taunt Radius',
   '机甲爆炸半径':'Mech Blast Radius',
   '机甲爆炸伤害':'Mech Blast DMG',
   '炮台数量':'Turret Count',
   '炮台生命':'Turret HP',
   '自然回怒减少':'Natural Rage Cut',
   '劲风长度':'Gale Length',
   '劲风宽度':'Gale Width',
   '最大击退':'Max Knockback',
   '命中扣怒':'Rage Drain/Hit',
   '每秒牵引距离':'Pull Distance/sec',
   '牵引伤害次数':'Pull Hits',
   '清空怒气额外伤害':'Rage Exhaustion DMG',
   '伤害':'Damage',
   '治疗量':'Healing',
   '冷却':'Cooldown',
   '闪避率':'Dodge',
   '攻速':'Attack Speed',
   '暴击率':'Critical Chance',
   '暴击伤害':'Critical Damage',
   '普攻暴击率':'Basic Crit Rate',
   '普攻暴伤':'Basic Crit DMG',
   '每箭伤害':'Damage/Arrow',
   '每层灼烧总伤害':'Total Burn per Stack',
   '每颗火球伤害':'Fireball DMG',
   '火浪伤害':'Wave DMG',
   '近身减伤':'Close Mitigation',
   '自身护盾':'Self Shield',
   '每人护盾':'Shield Each',
   '每人护盾（3 人以上）':'Shield Each (3+)',
   '每次治疗':'Heal/Tick',
   '过热时间':'Overheat',
   '每击寒意':'Chill/Hit',
   '冻结时间':'Freeze',
   '每人每跳':'DMG/Tick',
   '引导时间':'Channel',
   '每秒治疗':'Heal/sec',
   '自施每秒治疗':'Self-cast heal/sec',
   '最高吸血率':'Max Lifesteal',
   '最高攻击加成':'Max ATK Bonus',
   '易伤':'Vulnerability',
   '每次旋斧伤害':'Spin DMG/Tick',
   '回血所需出手':'Hits to Heal',
   '自身治疗量':'Self Heal',
   '反击概率':'Counter Chance',
   '反击持续时间':'Counter Duration',
   '斩击次数':'Slashes',
   '每击伤害':'DMG/Slash',
   '护盾量':'Shield',
   '荆棘反伤':'Thorn Reflect',
   '缠绕人数':'Targets',
   '缠绕时间':'Root',
   '每人总伤害':'Total DMG Each',
   '攻击音符':'ATK Note',
   '治疗音符':'Heal Note',
   '怒气音符':'Rage Note',
   '和弦进攻音':'Chord ATK Note',
   '和弦治疗音':'Chord Heal Note',
   '和弦怒气音':'Chord Rage Note',
   '演奏时间':'Channel',
   '演奏拍数':'Pulses',
   '来自嘲讽敌人减伤':'Taunted Foe Mitigation',
   '受击护盾触发概率':'On-hit Shield Chance',
   '嘲讽距离':'Taunt Range',
   '作用半径':'Radius',
   '受击护盾':'On-Hit Shield',
   '嘲讽成功护盾':'Taunt Shield',
   '震击伤害':'Quake DMG',
   '每次获得回怒':'Rage per application',
   '三层即时治疗':'3-Stack Burst Heal',
   '撞击伤害':'Impact DMG',
   '眩晕时间':'Stun',
   '蚀盾':'Shield Cut',
   '每秒毒伤':'Poison/sec',
   '攻速与移速降低':'ASPD & Move Slow',
   '普攻伤害降低':'Basic DMG Cut',
   '每秒扣怒':'Rage Drain/sec',
   '瓶数':'Flasks',
   '爆炸伤害':'Blast DMG',
   '造成的伤害降低':'Damage Dealt Cut',
   '沉睡时间':'Sleep',
   '每层持续':'Stack Duration',
   '直接伤害':'Direct DMG',
   '生命与攻击提升':'HP & ATK',
   '机甲生命':'Mech HP',
   '炮台攻击力':'Turret ATK',
   '攻速降低':'Attack Slow',
   '劲风伤害':'Gale DMG',
   '每次牵引伤害':'Pull DMG/Tick',
   '爆炸扣怒':'Blast Rage Drain'
  },
  suffixes:{
   ' 秒':'s',
   ' 点':' pts',
   ' 次':'',
   ' 人':'',
   ' 瓶':'',
   ' 单位':' units',
   ' 格':' tiles',
   ' 单位/秒':' units/s',
   ' 点/秒':' pts/s', ' 倍':'×', ' 支':'', ' 颗':'', ' 个':'', ' 项':'', ' 层':'', ' 种':'', ' 座':''
  }
 };

 for(const id of Object.keys(HEROES_EN))Object.defineProperty(SKILL_COPY_EN.additions,id,{enumerable:true,get:()=>[0,1,2].map(i=>liveSkillBudget()?.capstoneSummary(id,i,true)||'')});

 const LOADING_TIPS_EN=[
  {title:'Carry the Lantern to Break the Night',body:'Claim a page blessing after every victory. Watch your formation and stained-glass Ultimates to drive back the long dark.'},
  {title:'Only the Leader Commands the Aura',body:'The Leader chosen in the tavern activates their team-wide Leader Skill. Tap two deployed allies to swap their hexes instantly.'},
  {title:'At 100 Rage, Pages Bloom in Gold',body:'Passive regen, basic attacks, and taking hits all build Rage. At 100, heroes cast their Ultimate automatically—pace your frontline wisely.'},
  {title:'Fresh Pages, Fallen Friends Restored',body:'After each victory, the party recovers 20% Max HP and fallen companions return to the lineup for the next stage.'}
 ];

 const STATUS_LABELS_EN={
  bishopTainted:'Desecration: healing received',bishopCorrosionStacks:'Corrosion',
  silenced:'Silenced',demonStacks:'Seek the Weak – ATK stacks',
  polymorph:'Polymorphed',witchVenom:'Venomous Touch',witchPotion:'Witch’s Brew (healing over time)',witchPotionAttack:'Witch’s Brew (Attack Up +25%)',
  frozen:'Frozen',
  chillUntil:'Chill',
  iceCooling:'Flash Freeze',
  stun:'Stunned',
  sleep:'Asleep',
  taunt:'Taunted',
  root:'Rooted',
  overheat:'Overheated',
  wounded:'Wounded',
  marked:'Vulnerable',
  weakness:'Weakened',
  burn:'Burn',
  swordGuardUntil:'Counter Stance',
  haste:'Haste',
  bardAttack:'Attack Up',
  moveSlow:'Move Slow',
  attackSlow:'Attack Slow',
  rageSuppressed:'Natural Rage −3/s',
  stealthUntil:'Stealth',
  immune:'Invulnerable',
  brace:'DMG Reduction',
  anthem:'Inspired',
  thorns:'Thorns',
  regen:'Regen'
 };

 const POTIONS_EN={
  corrosive:{name:'Corrosive Tonic',tip:n=>'New shields gained −'+Math.round(n*100)+'%'},
  toxin:{name:'Venom Vial',tip:n=>'Deals '+Number(n.toFixed(1))+' poison DMG/s'},
  adhesive:{name:'Adhesive Tar',tip:n=>'Move & Attack Speed −'+Math.round(n*100)+'%'},
  frailty:{name:'Frailty Draught',tip:n=>'Basic Attack DMG −'+Math.round(n*100)+'% (skills unaffected)'},
  coolant:{name:'Coolant Flask',tip:n=>'Loses '+n+' Rage/s'}
 };

 const UI={
  zh:{
   coverAlt:'旅者之书：戈多雷的酒馆封面',
   waxSealAria:'点击火漆印章，翻开书页开始游戏',
   coverRibbonAria:'点击火漆开始游戏',
   coverGuideAria:'查看游戏玩法说明',
   coverGuideLabel:'玩法',
   coverSettingsAria:'打开设置',
   coverSettingsLabel:'设置',
   coverContinueLabel:'继续游戏',
   coverContinueDisabled:'没有未完成的存档',
   settingsBtnAria:'设置',
   settingsBtnTitle:'设置（玩法与退出）',
   settingsBtnLabel:'设置',
   settingsHeading:'设置',
   settingsCurrentPrefix:'当前：',
   settingsSection:'画面与辅助',
   settingsQualityLabel:'画面品质',
   settingsQualityHigh:'高清',
   settingsQualityLow:'流畅',
   settingsLangLabel:'语言',
   settingsLangZh:'中文',
   settingsLangEn:'English',
   settingsUltGlassLabel:'终结技玻璃卡',
   settingsUltGlassOn:'开启',
   settingsUltGlassOff:'仅槽位',
   settingsUltGlassHint:'关闭释放终结技时屏幕中央的玻璃卡特写，仅保留底部卡牌槽位翻转效果',
   settingsGuideShortcut:'玩法说明与队伍详情',
   settingsReportShortcut:'本局战斗数据',
   settingsRestart:'重新开始',
   settingsRestartStage:'重开本关',
   settingsHome:'回到首页',
   settingsRerollCover:'重抽酒馆候选英雄',
   settingsBack:'返回',
   settingsDevAria:'开发查阅',
   settingsLinkEnemy:'敌人图鉴',
   settingsLinkArt:'美术资产库',
   settingsLinkBalance:'数值看板',
   prologueSignTitle:'戈多雷酒馆',
   prologueSignSub:'点击推门步入',
   prologueTavernAria:'点击黑暗森林中的立体折纸戈多雷酒馆，翻页推门步入酒馆',
   prologueBackCover:'返回封面',
   prologueEnterTavern:'步入酒馆',
   prologueKicker:'折昼纪事 · 序言',
   prologueTitle:'白昼折断，暗林灯火未熄',
   prologueBody:'永夜漫过林地，唯有喧闹的<strong>戈多雷酒馆</strong>炉火尚温。轻触林间立体酒馆或中世纪吊牌，推门招募同行者。',
   tavernReroll:'换一批',
   tavernBackPrologue:'返回序言',
   tavernCastAria:'戈多雷酒馆六位候选英雄',
   tavernKeeperLabel:'戈多雷酒馆老板 · 戈多雷',
   tavernExitAria:'推门离开戈多雷酒馆，带领小队开启冒险',
   tavernExitTitle:'推门出发，开启冒险',
   tavernExitLabel:'推门出发',
   tavernStatus0:'待选 0 / 3 位',
   tavernStatusPartial:'已选 {n} / 3 · 领队 {lead}',
   tavernStatusReady:'3 / 3 齐备 · 点右侧门箭出发',
   tavernSpeechFresh:'「又来了一批避雨的夜行客！点点他们，听我戈多雷给你唠唠这六位都有什么绝活儿，挑<strong>三位同行者</strong>从右侧出门吧！」',
   tavernSpeech0:'「欢迎来到<strong>戈多雷酒馆</strong>！长夜漫漫、炉火尚温——点点右侧这六位夜行客听我介绍，选满<strong>三位同行者</strong>便可从右门启程！」',
   tavernSpeech1:'「<strong>{lead}</strong>已应召执灯领队！再点选<strong>两位</strong>同行者，便可从右侧门洞踏入暗林。」',
   tavernSpeech2:'「已有两位夜行客入列，由<strong>{lead}</strong>领队。再择<strong>最后一位</strong>伙伴，整支小队便齐备了。」',
   tavernSpeech3:'「三人小队已然集结，<strong>{lead}</strong>执灯在前！其余三位将留守酒馆——点击右侧门口金色箭头，推门出发吧！」',
   tavernNoteTitle:'戈 多 雷 宾 客 簿',
   tavernNoteEmpty:'点击右侧任意英雄立绘听戈多雷介绍并查看技能，通过头顶图标推举领队或加入小队，选满三人后点击右侧金箭出门。',
   tavernBadgeLead:'领队',
   tavernBadgePick:'已入队',
   tavernSkillDetail:'技能详情',
   tavernLeaderPrefix:'主将 · ',
   tavernHeroActionsAria:'{title}操作',
   tavernSetLeadAria:'将{title}设为领队',
   tavernSetLeadTitle:'设为领队',
   tavernUnpickAria:'取消选择{title}',
   tavernPickAria:'选择{title}',
   tavernUnpickTitle:'取消选择',
   tavernPickTitle:'选择加入小队',
   tavernCardAria:'查看并选择{title}（{role}）',
   departSkip:'跳过　›',
   departTrailAria:'三人小队离开戈多雷酒馆踏入暗林',
   departCaption:'门扉敞开，<strong>{trio}</strong> 依次步出戈多雷酒馆，踏上通往宫外林地的月夜石径……',
   loadingAria:'正在翻开残章加载战斗',
   loadingTipTitle:'长夜贴士',
   loadingProgressAria:'正在翻开残章 · {chapter}',
   loadingCaption:'正在翻开残章……',
   deployHintSelected:'{hero} · 点地块移动 / 点队友交换',
   deployHintEmpty:'点英雄或卡片选中，再点地块布阵',
   deployStart:'开始战斗',
   deployReport:'战报',
   deployInspect:'查看技能',
   battlePause:'暂停',
   battleResume:'继续',
   battleSuddenDeath:' · 决战',
   battleSelectHeroAria:'选中或交换{hero}',
   battleShieldAria:'护盾',
   battleShieldTitle:'护盾 {now} / {peak}',
   battleMiss:'打空',
   battleBlock:'格挡',
   mechGuard:'嘲讽机甲',
   mechTower:'炮台机甲',
   progressAria:'本章关卡进度',
   progressStageTip:'第 {n} 关',
   progressBossSuffix:' · 首领战',
   progressBossPlaceholder:'候选 {n}（待设计，临时沿用现役首领）',
   progressEventSuffix:' · 旅途事件',
   progressRecruitSuffix:' · 招募同行者',
   eventHeaderTitle:'旅途见闻',
   eventPlaceholder:'小队在此稍作停留。本页的事件内容将在后续更新。',
   eventContinue:'继续旅程',
   rewardRecruitNotice:'选完赐福后，前往篝火招募同行者。',
   rewardEventNotice:'选完赐福后，进入下一页旅途事件。',
   lossAria:'战斗结果',
   lossTitle:'此页未竟',
   lossBody:'本关进度已保留，试试调整前排站位。',
   lossReport:'查看战报',
   lossRetry:'重新布阵',
   rewardTitle:'拾取残页',
   rewardSub:'胜 利　·　{chapter} {stage}',
   rewardBoss:'首领',
   rewardProgress:'已过 {wins} / {total} 关',
   rewardFifthNotice:'选完赐福后，前往篝火招募第五位同行者。',
   rewardReport:'查看战报',
   rewardTeamPrefix:'队伍赐福 · ',
   campHeaderTitle:'篝火旁的同行者',
   campHeaderSub:'队 伍　{count} / 5',
   campBookAria:'立体书里的篝火营地',
   campInvitation:'远方来了三位冒险者，选择一位加入你的队伍',
   campLateNote:'新伙伴的三项技能从 Lv.1 开始',
   campCrewLabel:'篝火 · 己方小队',
   campMembersAria:'现有小队',
   campCandidatesAria:'可招募的同行者',
   campInviteAria:'邀请 {title}，{name}，{role} 加入',
   campJoined:'{title}加入队伍。',
   finaleKicker:'全 三 章　·　{total} / {total}',
   finaleTitle:'长夜终明',
   finaleBody:'最后一页落定，同行者的名字留在晨光里。',
   finaleRestart:'重写旅程',
   confirmNewTitle:'开始新游戏？',
   confirmNewBody:'开始后会覆盖当前未完成的冒险，旧进度无法恢复。',
   confirmNewBtn:'确认开始新游戏',
   confirmResetTitle:'重写旅程？',
   confirmResetBody:'当前冒险记录将被替换，并返回酒馆重新挑选 3 位英雄。',
   confirmResetBtn:'确认重开',
   confirmStageRestartTitle:'重新开始本关？',
   confirmStageRestartBody:'返回本关布阵，沿用当前阵容和入关时的生命，可重新调整站位，再手动开始战斗。此前的关卡和强化都会保留。',
   confirmStageRestartBtn:'重开本关',
   noticeEraseTitle:'暂时无法覆盖存档',
   noticeEraseBody:'浏览器无法清除现有存档，原进度未改动。',
   noticeSaveTitle:'进度未能保存',
   noticeSaveBody:'浏览器没有写入当前进度，本局仍保持打开。',
   dialogReturn:'返回',
   infoGossip:'戈多雷闲话',
   infoLeader:'队长技能：',
   infoBasic:'普攻 · {name}　造成 100% 攻击力伤害。',
   infoBasicName:'普攻 · {name}：',
   infoStatHp:'生命',
   infoStatAtk:'攻击',
   infoStatDelay:'攻击间隔',
   infoStatReach:'射程',
   infoRankPreview:'等级预览',
   infoRankPreviewAria:'按技能等级预览动态数值',
   infoActiveMods:'当前生效加成',
   infoSkillUnavailable:'当前技能说明暂不可用。',
   infoMechLink:'查看两张机械造物卡',
   infoBalanceStats:'试玩基础数值 · 生命 {hp} · 攻击 {power} · 射程 {reach} · 间隔 {delay} 秒',
   infoFullBoard:'全场',
   buildHudAria:'常驻奖励与队伍技能预览',
   buildHudBlessings:'通用祝福',
   buildHudSquad:'队伍技能',
   buildHudCollapse:'收起奖励预览',
   buildHudExpand:'奖励预览',
   buildRoleMelee:'近',
   buildRoleRanged:'远',
   buildSlotShort0:'被',
   buildSlotShort1:'技',
   buildSlotShort2:'终',
   buildBlessingShort0:'全血',
   buildBlessingShort1:'全攻',
   buildBlessingShort2:'全怒',
   buildBlessingShort3:'远攻',
   buildBlessingShort4:'近攻',
   buildBlessingShort5:'近血',
   buildBlessingShort6:'远速',
   buildScopeAll:'全队英雄生效',
   buildScopeMelee:'仅近战英雄生效',
   buildScopeRanged:'仅远程英雄生效',
   buildBlessingCurrent:'当前累计加成',
   buildBlessingNone:'尚未获得此祝福',
   buildBlessingAffected:'受益队友',
   buildRankAria:'{hero} {slot} · Lv.{lv} / {cap}',
   buildHeroAria:'查看 {hero} 角色介绍与立绘',
   buildNextRank:'下级提升（Lv.{next}）',
   buildMaxRank:'已达满级 · 满级特效生效中',
   buildLeaderActive:'领队生效中',
   buildLeaderInactive:'非领队（主将技未生效）',
   buildLiveCombatTag:'战中实时数值',
   guidePartyBonuses:'队伍加成',
   guideLeaderTag:' · 主将',
   reportStripDamage:'我方伤害 ',
   reportStripHeal:'治疗 ',
   reportStripTaken:'承伤 ',
   reportStripBtn:'查看战报',
   reportHeading:'战斗数据',
   reportDuration:'{time} 秒',
   reportSelectLabel:'选择战斗',
   reportBattleOption:'第 {i} 场　{stage} · {result}',
   reportWinShort:'胜',
   reportLossShort:'败',
   reportWinAlt:'胜利',
   reportLossAria:'败北',
   reportLossStamp:'败',
   reportColDamage:'造成伤害',
   reportColHeal:'有效治疗',
   reportColTaken:'承受伤害',
   reportHpShield:'生命 {hp} · 护盾 {shield}',
   reportSideAlly:'我方 · 阵营战绩',
   reportSideFoe:'敌方 · 阵营战绩',
   reportTableAllyAria:'我方战绩',
   reportTableFoeAria:'敌方战绩',
   reportUnitHero:'英雄',
   reportUnitEnemy:'敌人',
   reportLeader:'领队',
   reportBoss:'首领',
   reportFallen:'倒地',
   reportUnknown:'未知',
   reportNote:'造成伤害计入打掉的护盾，不计过量伤害。治疗只计实际恢复（含复起），不计战后 20% 回复。',
   reportClose:'返回',
   balanceBannerAria:'数值草稿状态',
   balanceAutoApplied:'已自动应用草稿 · {n} 位已调整',
   balanceManualApplied:'草稿试玩 · {n} 位已调整',
   balanceInvalid:'草稿无效 · 使用正式数值',
   balanceNone:'未检测到数值变更 · 使用正式数值',
   balanceLinkBoard:'返回数值看板',
   balanceLinkOfficial:'进入正式版',
   previewAria:'技能演练控制',
   previewLabel:'实战演练 · 不写存档',
   previewRankLabel:'等级 ',
   previewRankAria:'演练技能等级',
   previewPlay:'播放',
   previewReplay:'重播',
   previewDone:'播放结束',
   previewSlotMain:'普攻',
   previewSlotLeader:'队长技观察',
   previewSlotPassive:'被动观察',
   previewLabTitle:'英雄技能测试台',previewHeroLabel:'英雄',previewSkillLabel:'技能',previewSpeed:'速度',previewBack:'返回工作台',previewRelease:'释放技能',previewObserve:'开始观察',previewReady:'就绪 · 等待释放',previewPlaying:'实战演练中',previewDetails:'技能说明',previewStats:'命中 {hit} · 伤害 {damage} · 治疗 {heal} · 护盾 {shield}',
   previewSlotSkill:'小技能',
   previewSlotUlt:'大招',
   portraitFullTitle:'打开透明全身原图',
   portraitFullAlt:'{title} 全身白边剪纸立绘',
   stageInsideTitle:'折 昼 残 章',
   stageInsideSub:'·  序  ·   暗 林 灯 火  ·'
  },
  en:{
   coverAlt:"The Traveler's Book: Gordoray's Tavern Cover",
   waxSealAria:'Tap the wax seal to open the book and start',
   coverRibbonAria:'Tap wax seal to play',
   coverGuideAria:'Open gameplay guide',
   coverGuideLabel:'Guide',
   coverSettingsAria:'Open settings',
   coverSettingsLabel:'Settings',
   coverContinueLabel:'Continue',
   coverContinueDisabled:'No unfinished adventure saved',
   settingsBtnAria:'Settings',
   settingsBtnTitle:'Settings (Guide & Exit)',
   settingsBtnLabel:'Settings',
   settingsHeading:'Settings',
   settingsCurrentPrefix:'Current: ',
   settingsSection:'Display & Guide',
   settingsQualityLabel:'Graphics',
   settingsQualityHigh:'High',
   settingsQualityLow:'Smooth',
   settingsLangLabel:'Language',
   settingsLangZh:'中文',
   settingsLangEn:'English',
   settingsUltGlassLabel:'Ult Glass Card',
   settingsUltGlassOn:'On',
   settingsUltGlassOff:'Slot Only',
   settingsUltGlassHint:'Turn off the center-screen glass card cut-in during ultimates, keeping only the bottom card slot flip',
   settingsGuideShortcut:'Guide & Party Details',
   settingsReportShortcut:'Battle Report',
   settingsRestart:'Restart',
   settingsRestartStage:'Restart Stage',
   settingsHome:'Title Screen',
   settingsRerollCover:'Reroll Tavern Heroes',
   settingsBack:'Back',
   settingsDevAria:'Developer References',
   settingsLinkEnemy:'Enemy Codex',
   settingsLinkArt:'Art Gallery',
   settingsLinkBalance:'Balance Sheet',
   prologueSignTitle:"Gordoray's Tavern",
   prologueSignSub:'Tap to enter',
   prologueTavernAria:"Tap the pop-up Gordoray's Tavern in the dark woods to turn the page and step inside",
   prologueBackCover:'Cover',
   prologueEnterTavern:'Tavern',
   prologueKicker:'Chronicles of the Broken Day · Prologue',
   prologueTitle:'The Day Fractured, Yet the Lanterns Burn',
   prologueBody:"Endless night creeps over the woods, yet the hearth of <strong>Gordoray's Tavern</strong> stays warm. Tap the pop-up tavern or its hanging sign to recruit your companions.",
   tavernReroll:'Reroll',
   tavernBackPrologue:'Prologue',
   tavernCastAria:"Six candidate heroes in Gordoray's Tavern",
   tavernKeeperLabel:'Innkeeper · Gordoray',
   tavernExitAria:"Step out of Gordoray's Tavern and begin your journey",
   tavernExitTitle:'Depart on your journey',
   tavernExitLabel:'Depart',
   tavernStatus0:'Pick 0 / 3',
   tavernStatusPartial:'Picked {n} / 3 · Lead: {lead}',
   tavernStatusReady:'3 / 3 Ready · Tap Exit Arrow',
   tavernSpeechFresh:'"Fresh night-travelers dodging the rain! Click them to hear what each can do, then pick <strong>three companions</strong> and head out the right door!"',
   tavernSpeech0:'"Welcome to <strong>Gordoray\'s Tavern</strong>! The night is long, the fire warm—click the six travelers on the right to hear my tales, pick <strong>three companions</strong>, and step out the right door!"',
   tavernSpeech1:'"<strong>{lead}</strong> takes up the lantern as Leader! Choose <strong>two more</strong> companions to step into the dark woods."',
   tavernSpeech2:'"Two travelers stand ready under <strong>{lead}</strong>\'s lead. Choose <strong>one final</strong> companion to complete your squad."',
   tavernSpeech3:'"Your trio is assembled with <strong>{lead}</strong> bearing the lantern! The other three will stay by the hearth—tap the golden arrow by the door to depart!"',
   tavernNoteTitle:"GORDORAY'S GUESTBOOK",
   tavernNoteEmpty:'Click any hero on the right to hear Gordoray\'s tale and preview skills. Use the icons above them to crown a Leader or join the party, then tap the golden arrow when 3 are chosen.',
   tavernBadgeLead:'Lead',
   tavernBadgePick:'Picked',
   tavernSkillDetail:'Skills',
   tavernLeaderPrefix:'Leader · ',
   tavernHeroActionsAria:'Actions for {title}',
   tavernSetLeadAria:'Set {title} as Leader',
   tavernSetLeadTitle:'Set as Leader',
   tavernUnpickAria:'Remove {title} from party',
   tavernPickAria:'Add {title} to party',
   tavernUnpickTitle:'Remove',
   tavernPickTitle:'Add to party',
   tavernCardAria:'Inspect and select {title} ({role})',
   departSkip:'Skip ›',
   departTrailAria:"The trio departs Gordoray's Tavern into the dark woods",
   departCaption:"The door swings wide as <strong>{trio}</strong> step out of Gordoray's Tavern onto the moonlit path toward Outskirts Woodland…",
   loadingAria:'Turning the pages to load battle',
   loadingTipTitle:'Nightfall Tips',
   loadingProgressAria:'Turning the pages · {chapter}',
   loadingCaption:'Turning the pages…',
   deployHintSelected:'{hero} · Tap a tile to move / Tap an ally to swap',
   deployHintEmpty:'Select a hero or card, then tap a tile to deploy',
   deployStart:'Battle',
   deployReport:'Report',
   deployInspect:'Skills',
   battlePause:'Pause',
   battleResume:'Resume',
   battleSuddenDeath:' · Frenzy',
   battleSelectHeroAria:'Select or swap {hero}',
   battleShieldAria:'Shield',
   battleShieldTitle:'Shield {now} / {peak}',
   battleMiss:'Miss',
   battleBlock:'Blocked',
   mechGuard:'Taunt Mech',
   mechTower:'Turret Mech',
   progressAria:'Chapter stage progress',
   progressStageTip:'Stage {n}',
   progressBossSuffix:' · Boss',
   progressBossPlaceholder:'Candidate {n} (design pending; temporary boss template)',
   progressEventSuffix:' · Journey event',
   progressRecruitSuffix:' · Recruit companion',
   eventHeaderTitle:'Along the Journey',
   eventPlaceholder:'The party pauses here. This event will receive its story and choices in a future update.',
   eventContinue:'Continue Journey',
   rewardRecruitNotice:'After choosing a blessing, head to the campfire to recruit a companion.',
   rewardEventNotice:'After choosing a blessing, turn the page to a journey event.',
   lossAria:'Battle Outcome',
   lossTitle:'Page Unfinished',
   lossBody:'Your stage progress is preserved. Try adjusting your frontline formation.',
   lossReport:'Battle Report',
   lossRetry:'Redeploy',
   rewardTitle:'Claim a Page',
   rewardSub:'Victory · {chapter} {stage}',
   rewardBoss:'Boss',
   rewardProgress:'Cleared {wins} / {total}',
   rewardFifthNotice:'After choosing a blessing, head to the campfire to recruit your 5th companion.',
   rewardReport:'Report',
   rewardTeamPrefix:'Party Blessing · ',
   campHeaderTitle:'Travelers by the Fire',
   campHeaderSub:'Party {count} / 5',
   campBookAria:'Campfire encounter inside the pop-up book',
   campInvitation:'Three travelers have arrived from afar—choose one to join your party.',
   campLateNote:"The new companion's three skills start at Lv.1.",
   campCrewLabel:'Campfire · Your Party',
   campMembersAria:'Current party',
   campCandidatesAria:'Recruitable travelers',
   campInviteAria:'Invite {title}, {name}, {role} to join',
   campJoined:'{title} joins the party.',
   finaleKicker:'ALL THREE CHAPTERS · {total} / {total}',
   finaleTitle:'Dawn Breaks',
   finaleBody:"The final page settles, and your companions' names remain in the morning light.",
   finaleRestart:'New Journey',
   confirmNewTitle:'Start a New Game?',
   confirmNewBody:'Starting a new run will overwrite your unfinished adventure and cannot be undone.',
   confirmNewBtn:'Start New Game',
   confirmResetTitle:'Rewrite Journey?',
   confirmResetBody:'Your current adventure will be replaced and you will return to the tavern to pick 3 heroes anew.',
   confirmResetBtn:'Confirm Restart',
   confirmStageRestartTitle:'Restart This Stage?',
   confirmStageRestartBody:'Return to this stage’s deployment screen with your current party and stage-entry HP. Rearrange your formation, then start the battle when ready. Earlier stages and upgrades are kept.',
   confirmStageRestartBtn:'Restart Stage',
   noticeEraseTitle:'Unable to Overwrite Save',
   noticeEraseBody:'The browser could not clear the existing save. Your previous progress is unchanged.',
   noticeSaveTitle:'Could Not Save Progress',
   noticeSaveBody:'The browser failed to write your progress. Your current run remains open.',
   dialogReturn:'Back',
   infoGossip:"Gordoray's Gossip",
   infoLeader:'Leader Skill: ',
   infoBasic:'Basic · {name} — Deals 100% ATK damage.',
   infoBasicName:'Basic · {name}: ',
   infoStatHp:'HP',
   infoStatAtk:'ATK',
   infoStatDelay:'Interval',
   infoStatReach:'Range',
   infoRankPreview:'Rank Preview',
   infoRankPreviewAria:'Preview dynamic skill values by rank',
   infoActiveMods:'Active Bonuses',
   infoSkillUnavailable:'Skill description unavailable.',
   infoMechLink:'View both mechanical construct cards',
   infoBalanceStats:'Draft Stats · HP {hp} · ATK {power} · Range {reach} · Interval {delay}s',
   infoFullBoard:'Full Board',
   buildHudAria:'Persistent rewards and squad skills preview',
   buildHudBlessings:'Blessings',
   buildHudSquad:'Squad Skills',
   buildHudCollapse:'Collapse preview',
   buildHudExpand:'Build',
   buildRoleMelee:'M',
   buildRoleRanged:'R',
   buildSlotShort0:'P',
   buildSlotShort1:'S',
   buildSlotShort2:'U',
   buildBlessingShort0:'HP',
   buildBlessingShort1:'ATK',
   buildBlessingShort2:'Rage',
   buildBlessingShort3:'R.ATK',
   buildBlessingShort4:'M.ATK',
   buildBlessingShort5:'M.HP',
   buildBlessingShort6:'R.SPD',
   buildScopeAll:'Applies to all party heroes',
   buildScopeMelee:'Applies to melee heroes only',
   buildScopeRanged:'Applies to ranged heroes only',
   buildBlessingCurrent:'Current Total Bonus',
   buildBlessingNone:'Not acquired yet',
   buildBlessingAffected:'Affected Allies',
   buildRankAria:'{hero} {slot} · Lv.{lv} / {cap}',
   buildHeroAria:'Preview {hero} profile and portrait',
   buildNextRank:'Next Rank (Lv.{next})',
   buildMaxRank:'Max Rank · Capstone Active',
   buildLeaderActive:'Leader Active',
   buildLeaderInactive:'Not Leader (Inactive)',
   buildLiveCombatTag:'Live Battle Stats',
   guidePartyBonuses:'Party Bonuses',
   guideLeaderTag:' · Leader',
   reportStripDamage:'Party DMG ',
   reportStripHeal:'Healing ',
   reportStripTaken:'Taken ',
   reportStripBtn:'Report',
   reportHeading:'Battle Report',
   reportDuration:'{time}s',
   reportSelectLabel:'Select battle',
   reportBattleOption:'#{i} · {stage} · {result}',
   reportWinShort:'Win',
   reportLossShort:'Loss',
   reportWinAlt:'Victory',
   reportLossAria:'Defeat',
   reportLossStamp:'LOSS',
   reportColDamage:'Damage',
   reportColHeal:'Healing',
   reportColTaken:'Taken',
   reportHpShield:'HP {hp} · Shield {shield}',
   reportSideAlly:'Allies · Battle Stats',
   reportSideFoe:'Enemies · Battle Stats',
   reportTableAllyAria:'Allied battle statistics',
   reportTableFoeAria:'Enemy battle statistics',
   reportUnitHero:'Hero',
   reportUnitEnemy:'Enemy',
   reportLeader:'Leader',
   reportBoss:'Boss',
   reportFallen:'Fallen',
   reportUnknown:'Unknown',
   reportNote:'Damage dealt includes absorbed shields, excluding overkill. Healing counts actual HP restored (including revives), excluding post-battle 20% recovery.',
   reportClose:'Back',
   balanceBannerAria:'Balance draft status',
   balanceAutoApplied:'Draft auto-applied · {n} modified',
   balanceManualApplied:'Draft trial · {n} modified',
   balanceInvalid:'Invalid draft · Using official stats',
   balanceNone:'No stat changes · Using official stats',
   balanceLinkBoard:'Back to Balance Sheet',
   balanceLinkOfficial:'Switch to Official',
   previewAria:'Skill playback controls',
   previewLabel:'Live Skill Preview · No Save',
   previewRankLabel:'Rank ',
   previewRankAria:'Preview skill rank',
   previewPlay:'Play',
   previewReplay:'Replay',
   previewDone:'Finished',
   previewSlotMain:'Basic',
   previewSlotLeader:'Leader observation',
   previewSlotPassive:'Passive observation',
   previewLabTitle:'Hero Skill Lab',previewHeroLabel:'Hero',previewSkillLabel:'Ability',previewSpeed:'Speed',previewBack:'Workbench',previewRelease:'Cast',previewObserve:'Observe',previewReady:'Ready · waiting for cast',previewPlaying:'Playing',previewDetails:'Ability details',previewStats:'Hits {hit} · Damage {damage} · Healing {heal} · Shield {shield}',
   previewSlotSkill:'Skill',
   previewSlotUlt:'Ultimate',
   portraitFullTitle:'Open full transparent cutout',
   portraitFullAlt:'{title} full-body paper cutout',
   stageInsideTitle:"THE TRAVELER'S BOOK",
   stageInsideSub:'· PROLOGUE · LANTERNS IN THE DARK WOODS ·'
  }
 };

 function t(key,params){
  const table=UI[current]||UI.zh;
  let s=Object.hasOwn(table,key)?table[key]:(UI.zh[key]??key);
  if(params)for(const [k,v] of Object.entries(params))s=s.replaceAll('{'+k+'}',String(v));
  return s;
 }
 const gameTitle=()=>GAME_TITLE[current]||GAME_TITLE.zh;
 const coverAsset=()=>COVER_ASSET[current]||COVER_ASSET.zh;
 const chapterName=(ch,fallback)=>isEn()?(CHAPTERS_EN[ch]??fallback):fallback;
 const trackName=(i,fallback)=>isEn()?(TRACKS_EN[i]??fallback):fallback;
 const rewardTier=tier=>isEn()?(REWARD_TIERS_EN[tier]??tier):({common:'普通',uncommon:'罕见',rare:'稀有'})[tier]??tier;
 const blessing=(i,raw)=>isEn()&&BLESSINGS_EN[i]?BLESSINGS_EN[i]:raw;
 function hero(id,raw){
  if(!isEn()||!HEROES_EN[id])return raw;
  const e=HEROES_EN[id];
  return {
   ...raw,
   title:e.title,
   name:e.name,
   role:e.role,
   basic:e.basic,
   leader:e.leaderDetailed,
   moves:raw.moves.map((m,i)=>[e.moves[i]??m[0],m[1],m[2]])
  };
 }
 const heroTitle=(id,fallback)=>isEn()&&HEROES_EN[id]?HEROES_EN[id].title:fallback;
 const heroSkillName=(id,slot,fallback)=>isEn()&&HEROES_EN[id]?.moves?.[slot]?HEROES_EN[id].moves[slot]:fallback;
 const heroLeaderName=(id,fallback)=>isEn()&&HEROES_EN[id]?HEROES_EN[id].leaderName:fallback;
 const enemyName=(id,fallback)=>isEn()&&ENEMIES_EN[id]?ENEMIES_EN[id].name:fallback;
 const enemyMoveTitle=(id,kind,fallback)=>isEn()&&ENEMIES_EN[id]?.[kind]?ENEMIES_EN[id][kind]:fallback;
 // English codex descriptions use the same numeric records the combat engine uses.
 const enemyMoveDetailEN=m=>{
  if(!m)return '';
  const pct=n=>+(n*100).toFixed(2)+'%';
  if(m.kind==='bishopTaint')return 'While the Prelate lives, all enemies receive '+pct(m.healingReduction)+' less healing. Shields are unaffected.';
  if(m.kind==='bishopCorrosion')return 'Deals '+pct(m.value)+' ATK to a random enemy anywhere on the battlefield and applies one permanent stack of Corrosion. Each stack lowers all outgoing damage by '+pct(m.reduction)+'; stacks endure for the battle, cannot be cleansed, and damage cannot go below zero. Cooldown: '+m.cooldown+'s.';
  if(m.kind==='bishopMoon')return 'Channels an eclipsed moon over the entire battlefield for '+m.seconds+'s. Every '+m.tick+'s, all enemies take damage: the base rises linearly from '+pct(m.startValue)+' to '+pct(m.endValue)+' ATK over the channel. Each Corrosion stack adds '+Number((m.perStack*100).toFixed(2))+' percentage points to that enemy’s damage each tick. The Prelate cannot move while channeling; hard control or Silence interrupts the cast.';
  if(m.kind==='demonAmbush')return 'At battle start, blinks behind the hero with the lowest current HP and immediately makes a basic attack. Each basic attack grants '+pct(m.stackGain)+' ATK, stacking up to '+m.maxStacks+' times until the battle ends.';
  if(m.kind==='demonSilence')return 'Strikes the nearest enemy for '+pct(m.value)+' ATK and Silences them for '+m.seconds+'s. Silenced targets can move, make basic attacks and gain Rage, but cannot cast skills or ultimates. Cooldown: '+m.cooldown+'s.';
  if(m.kind==='demonDart')return 'Throws homing darts at up to '+m.count+' nearest living enemies. On impact each deals '+pct(m.value)+' ATK, plus '+Number((m.perRage*100).toFixed(2))+' percentage points per point of the target’s current Rage ('+pct(m.value+m.perRage*100)+' ATK at 100 Rage).';
  if(m.kind==='witchPolymorph')return 'Basic hits have a '+pct(m.chance)+' chance to turn the target into a random frog, rabbit or sparrow for '+m.seconds+'s. The chance is '+pct(m.poisonChance)+' if the target is poisoned by her Venomous Touch. The animal can move, but cannot gain Rage, attack or cast.';
  if(m.kind==='witchVenom')return 'Summons snakes to bite the '+m.count+' nearest enemies, poisoning them for '+m.seconds+'s and dealing '+pct(m.value)+' ATK per second. Cooldown: '+m.cooldown+'s.';
  if(m.kind==='witchPotion')return 'Serves a potion to all allies, healing each for '+pct(m.value)+' of the Witch’s ATK every second for '+m.seconds+'s. On drinking, each randomly gets one effect: a 3s animal transformation, '+m.rageGain+' Rage immediately, or '+pct(m.attackGain)+' more ATK until the potion ends.';
  if(m.kind==='bastionGuard')return 'Takes '+pct(m.reduction)+' less damage. Bears '+pct(m.transfer)+' of the damage dealt to allies within '+m.radius+' units.';
  if(m.kind==='bastionSlam')return 'Slams the ground within '+m.radius+' units for '+pct(m.value)+' basic attack damage and stuns for '+m.seconds+'s. Each enemy hit grants a stackable shield worth '+pct(m.shieldPerHit)+' ATK for '+m.shieldSeconds+'s. Cooldown: '+m.cooldown+'s.';
  if(m.kind==='bastionCharge')return 'Enlarges his shield and charges '+m.charges+' times at '+m.speedMultiplier+'× move speed. Each charge targets the farthest enemy, deals '+pct(m.value)+' ATK to enemies within '+m.radius+' units of his path and stuns them for '+m.seconds+'s. Pauses '+m.pause+'s between charges.';
  return '';
 };
 const keeperQuote=(id,fallback)=>isEn()&&KEEPER_QUOTES_EN[id]?KEEPER_QUOTES_EN[id]:fallback;
 const loadingTips=zhTips=>isEn()?LOADING_TIPS_EN:zhTips;
 const statusLabel=(key,fallback)=>isEn()&&STATUS_LABELS_EN[key]?STATUS_LABELS_EN[key]:fallback;
 const potionSpec=(potion,fallback)=>isEn()&&POTIONS_EN[potion]?{...fallback,name:POTIONS_EN[potion].name,tip:POTIONS_EN[potion].tip}:fallback;
 const formatNumber=n=>new Intl.NumberFormat(isEn()?'en-US':'zh-CN',{maximumFractionDigits:1}).format(Number(n)||0);
 function stageSubtitle(st,total){
  if(isEn())return 'Ch. '+ROMAN[st.ch]+' · Stage '+st.n+' / '+total+(st.boss?' · Boss':'');
  return '第'+['一','二','三'][st.ch]+'章　·　第 '+st.n+' / '+total+' 关'+(st.boss?'　·　首领战':'');
 }
 function settingsRibbon(st,total){
  if(!st)return gameTitle();
  if(isEn())return t('settingsCurrentPrefix')+'Ch. '+ROMAN[st.ch]+' '+chapterName(st.ch,st.name)+' · '+st.n+' / '+total;
  return t('settingsCurrentPrefix')+'第'+['一','二','三'][st.ch]+'章 '+st.name+' · 第 '+st.n+' / '+total+' 关';
 }
 function reportStageName(st){
  if(isEn())return 'Ch. '+ROMAN[st.ch]+' · '+(st.boss?'Boss':'Stage '+st.n);
  return '第 '+(st.ch+1)+' 章 · '+(st.boss?'首领':('第 '+st.n+' 关'));
 }
 function cellAria(c){
  if(isEn()){
   if(c.neutral)return 'Neutral tile, cannot deploy';
   return (c.ally?'Allied':'Enemy')+' Row '+c.row+' Col '+(1+c.col%4);
  }
  return c.neutral?'中立地块，不可布阵':(c.ally?'我方':'敌方')+'第'+c.row+'排第'+(1+c.col%4)+'列';
 }
 const statusDetails={
  heat:(now,cap)=>isEn()?'Heat '+now+'/'+cap:'热量 '+now+'/'+cap,
  overheat:sec=>isEn()?'Overheated: '+sec+'s left':'过热：剩余 '+sec+' 秒',
  burn:stacks=>isEn()?'Burn: '+stacks+' stack'+(stacks===1?'':'s'):'灼烧：'+stacks+' 层',
  chill:now=>isEn()?'Chill '+now+' / 100 — freezes at max':'寒意 '+now+' / 100，满层冻结',
  stealth:pct=>isEn()?'Stealth: +'+pct+'% Dodge':'潜行：闪避率 +'+pct+' 个百分点',
  witchPoison:(stacks,hasToxin)=>isEn()
   ? 'Poison: '+stacks+' Witch Doctor stack'+(stacks===1?'':'s')+(hasToxin?'; also Venom Vial (separate)':'')
   : '中毒：巫医毒素 '+stacks+' 层'+(hasToxin?'；另有毒性药剂（独立结算）':''),
  witchRegen:()=>isEn()?'Rejuvenation: heals over time; basic hits apply Deadly Venom':'回春：持续治疗，普攻命中可施加致命毒药',
  rum:(count,cap)=>isEn()
   ? 'Rum '+count+' / '+cap+': heals over time; each application refreshes all stacks and restores Rage; reaching three stacks heals and cleanses'
   : '朗姆酒 '+count+' / '+cap+'：持续回复；每次获得刷新全部层数并回怒；叠满三层时大量回血并净化',
  joinSep:()=>isEn()?', ':'、'
 };
 function guideIntro({naturalRage,autoBalance,manualBalance,saveNote}){
  if(!isEn()){
   const saveLine=autoBalance?'草稿试玩进度独立于正式版；仅改弹速不会重开这套草稿进度。':manualBalance?'草稿数值会保留；此局试玩进度不写入正式存档，重新打开会从头开始。':(saveNote||'布阵、招募和结算进度会自动保存到当前浏览器。')+'回到封面可继续未通关的冒险；若在战斗中离开，回来会从本关布阵开始。';
   return '<h2>旅者之书：戈多雷的酒馆</h2><p>在戈多雷酒馆从随机刷出的六位英雄中挑选三位组成初始小队，并推举其中一位担任领队（默认首位选中者为领队，仅领队的主将技生效）。选满三人后点击右侧门口金色箭头推门出发。酒馆中未被选中的三位英雄不会出现在后续招募流程。每章 19 个常规关卡（14 场战斗、5 个事件）与 1 场首领战。第一章第 11 关、第二章第 9 关为招募同行者事件；途中可遭遇抉择事件、获得遗物并在行商处用金币购买赐福与遗物。每章至少一间商店，终章有两间。<a href="workbench.html#enemies" target="_blank" rel="noopener">查看敌人图鉴</a> · <a href="workbench.html#art" target="_blank" rel="noopener">角色美术资产库</a>。</p><p>点击场上英雄或下方卡片选中，再点左侧地块移动；选中时点另一位英雄可交换站位，再次点击当前角色可取消选中，也支持直接拖拽布阵。五排共 32 格：左侧 15 格为我方、右侧 15 格为敌方；两处无色地块不可布阵。战斗自动索敌、移动和施法；绿条为生命，金条为怒气：活着时每秒 +'+naturalRage+'、普攻 +3、有效受击 +1.5，满 100 后下次可行动自动施放大招。屏幕最左侧常驻显示通用祝福与各角色技能等级点，悬停头像或技能图标可随时查看角色立绘与动态技能详情。×1 时，普攻 0.8 秒、小技能 1.2 秒、普通终结技 1.5 秒（持续施法与特殊多段招式按实际时长）；普攻 0.30 秒出手，0.80 秒结束；0.55 秒随势、0.67 秒收势；各自有独立的行走动作，精灵花仙用振翅代替步行。英雄出招时原地站定，收招后再追击。<a href="workbench.html#balance" target="_blank" rel="noopener">数值看板</a> · <a href="workbench.html#projectile" target="_blank" rel="noopener">弹道对照</a> · <a href="workbench.html#motion-hero" target="_blank" rel="noopener" style="color:inherit">对照查看全部英雄的动作</a>。小技能7帧，普通终结技8帧；特殊招式保留专用循环与残影。大招期间对应卡牌放大并闪金 2 秒。</p><p>胜利后全队恢复最大生命的 20%，阵亡者复苏。打败第三章首领后直接进入结局，不再选择战利品。每小关布阵时怒气、护盾清零；开场主将技在本场开战时重新触发。失利可重新布阵。'+saveLine+'</p>';
  }
  const saveLine=autoBalance?'Draft trial progress is stored separately from official play; changing only projectile speed keeps your draft run.'
   :manualBalance?'Draft stat overrides remain active; this trial run is not saved to official storage and restarts on reload.'
   :(saveNote||'Deployment, recruitment, and reward progress auto-save in your current browser.')+' Return to the cover to continue an unfinished adventure; leaving mid-battle returns you to that stage\'s deployment phase.';
  return "<h2>The Traveler's Book: Gordoray's Tavern</h2>"+
   '<p>In Gordoray\'s Tavern, choose 3 heroes from 6 random candidates to form your starting squad, and crown one as Leader (defaults to your first pick; only the Leader\'s aura takes effect). Once 3 are chosen, tap the golden arrow by the door to depart. Unpicked tavern guests will not reappear during later recruitment. Each chapter has 19 regular pages (14 battles and 5 events) and one boss. Recruit a fourth companion at Chapter I Stage 11 and a fifth at Chapter II Stage 9. Choose how to handle road encounters, collect relics, and spend gold on blessings and relics at traveling shops. Every chapter has a shop; Chapter III has two. <a href="workbench.html#enemies" target="_blank" rel="noopener">Enemy Codex</a> · <a href="workbench.html#art" target="_blank" rel="noopener">Art Gallery</a>.</p>'+
   '<p>Tap a hero on the board or a card below to select, then tap a left-side hex to move; tap another ally while selected to swap positions, tap the same hero to deselect, or drag directly to deploy. Five rows form 32 hexes: 15 allied on the left, 15 enemy on the right, and 2 neutral tiles that cannot be deployed on. Combat runs automatically—green bars show HP and gold bars show Rage (+'+naturalRage+'/s alive, +3 per basic attack, +1.5 when hit; at 100 Rage the hero casts their Ultimate automatically). The persistent panel on the far left tracks party blessings and each hero\'s skill rank pips—hover any avatar or skill icon to preview their portrait and live skill values. At ×1 speed, basic attacks take 0.8s, skills 1.2s, and ordinary Ultimates 1.5s (channels and special multi-hit moves follow their actual durations). <a href="workbench.html#balance" target="_blank" rel="noopener">Balance Sheet</a> · <a href="workbench.html#projectile" target="_blank" rel="noopener">Projectiles</a> · <a href="workbench.html#motion-hero" target="_blank" rel="noopener" style="color:inherit">Hero Motion Review</a>. Skills have seven frames and ordinary ultimates eight; special channels and flash strikes keep their own sequences. Ultimate cards flip into stained glass and gleam in gold for 2s.</p>'+
   '<p>After each win, the party heals 20% Max HP and fallen allies revive. Defeating the Chapter III Boss leads directly to the finale. Rage and shields reset before each stage, while battle-start Leader Skills re-trigger every fight. On defeat, you can redeploy and retry. '+saveLine+'</p>';
 }
 function applyDocument(){
  if(typeof document==='undefined')return;
  document.documentElement.lang=isEn()?'en':'zh-CN';
  document.documentElement.dataset.lang=current;
  document.title=gameTitle();
  const og=document.querySelector('meta[property="og:title"]');
  if(og)og.setAttribute('content',gameTitle());
 }
 function setLang(next){
  if(!SUPPORTED.has(next))return current;
  const changed=next!==current;
  current=next;
  try{if(typeof window!=='undefined'&&window.localStorage)window.localStorage.setItem(STORAGE_KEY,current)}catch{}
  applyDocument();
  if(changed)for(const fn of listeners)try{fn(current)}catch{}
  return current;
 }
 function onChange(fn){
  if(typeof fn==='function')listeners.add(fn);
  return ()=>listeners.delete(fn);
 }
 applyDocument();
 return Object.freeze({
  STORAGE_KEY,lang,isEn,setLang,onChange,applyDocument,
  gameTitle,coverAsset,t,
  chapterName,trackName,rewardTier,blessing,
  hero,heroTitle,heroSkillName,heroLeaderName,
  enemyName,enemyMoveTitle,enemyMoveDetailEN,keeperQuote,loadingTips,
  statusLabel,potionSpec,statusDetails,
  formatNumber,stageSubtitle,settingsRibbon,reportStageName,cellAria,guideIntro,
  HEROES_EN,ENEMIES_EN,SKILL_COPY_EN
 });
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperI18n;
