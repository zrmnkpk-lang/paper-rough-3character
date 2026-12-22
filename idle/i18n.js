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

 const HEROES_EN={
  warden:{
   title:'Nightstalker',name:'Vera Nocte',role:'Melee · Finisher',basic:'Crescent Slash',
   leaderName:'Stealth',
   leaderBrief:'At battle start, all allies gain +60% Dodge, fading to 0% over 6s.',
   leaderDetailed:'Stealth | At battle start, all allies gain +60% Dodge, decaying by 10% per second until gone at 6s.',
   moves:['Evasion','Shadowstep','Shadow Execution']
  },
  hunter:{
   title:'Starbow',name:'Elaine Starbough',role:'Ranged · Crit Volley',basic:'Star Arrow',
   leaderName:'Quickstring',
   leaderBrief:'At battle start, all allies gain +20% Attack Speed for 8s.',
   leaderDetailed:'Quickstring | At battle start, all allies gain +20% Attack Speed for 8s.',
   moves:['Keen Aim','Piercing Shot','Arrow Rain']
  },
  ember:{
   title:'Ember Priest',name:'Pippin Winslow',role:'Ranged · Burst',basic:'Lone Flame',
   leaderName:'Kindled Warmth',
   leaderBrief:'Allies gain +1 extra natural Rage per second.',
   leaderDetailed:'Kindled Warmth | All allies gain +1 extra natural Rage per second.',
   moves:['Stacking Burn','Tri-Flame Orbs','Wildfire Wave']
  },
  paladin:{
   title:'Paladin',name:'Lorzen Veran',role:'Frontline · Guardian',basic:'Shield Edge',
   leaderName:'Dawnlit Hymn',
   leaderBrief:'All shields gained by allies are +30% stronger.',
   leaderDetailed:'Dawnlit Hymn | All shields gained by allies are +30% stronger.',
   moves:['Close Bulwark','Hold Fast','Radiant Aegis']
  },
  gunslinger:{
   title:'Gunslinger',name:'Ivan Dorin',role:'Ranged · Sniper',basic:'Lead Shot',
   leaderName:'Long-Range Fire',
   leaderBrief:'Ranged allies gain +1 Range and deal up to +15% more damage with distance.',
   leaderDetailed:'Long-Range Fire | Ranged allies (including self) gain +1 Range; damage scales linearly with distance, up to +15% at 5+ units.',
   moves:['Barrel Overheat','Silver Slug','Armor-Piercing Snipe']
  },
  frostmage:{
   title:'Frost Mage',name:'Serena Frostmirror',role:'Backline · Control',basic:'Ice Shard',
   leaderName:'Frost Law',
   leaderBrief:'Allies\' Skill cooldowns are reduced by 20%.',
   leaderDetailed:'Frost Law | All allies\' (including self) Skill cooldowns are reduced by 20%.',
   moves:['Chill','Flash Freeze','Permafrost Field']
  },
  cleric:{
   title:'Cleric',name:'Tessa Aewyn',role:'Backline · Healer',basic:'Holy Word',
   leaderName:'Reckoning of Grace',
   leaderBrief:'At 30s and 45s, converts 50% of effective party healing into damage split among enemies.',
   leaderDetailed:'Reckoning of Grace | At 30s and 45s, deals 50% of effective healing as damage split evenly among all enemies.',
   moves:['Echo of Grace','Swift Mend','Enduring Blessing']
  },
  axeman:{
   title:'Axeman',name:'Glenn Cragbreaker',role:'Frontline · Leech & Cleave',basic:'Heavy Cleave',
   leaderName:'Siege Drum',
   leaderBrief:'Allies deal +30% bonus damage to Vulnerable enemies.',
   leaderDetailed:'Siege Drum | As Leader, all allies deal +30% bonus damage to enemies with any Vulnerability effect.',
   moves:['Bloodlust','Keen Axe','Whirlwind Axes']
  },
  swordsman:{
   title:'Swordmaster',name:'Lan Duchuan',role:'Melee · Counter & Flurry',basic:'Diagonal Cut',
   leaderName:'Vanguard Blade',
   leaderBrief:'Allied melee heroes gain +20% Attack.',
   leaderDetailed:'Vanguard Blade | As Leader, allied melee heroes gain +20% Attack.',
   moves:['Sword Intent','Riposte','Four-Star Slash']
  },
  druid:{
   title:'Druid',name:'Inlo Deepwood',role:'Mid-Range · Sustain',basic:'Thorn Dart',
   leaderName:'Elven Shelter',
   leaderBrief:'Druid\'s healing and shields on Elves are +50% stronger.',
   leaderDetailed:'Elven Shelter | Druid\'s healing and shields on Elven allies are +50% stronger.',
   moves:['Frontline Moss','Thorn Ward','Bramble Bind']
  },
  bard:{
   title:'Bard',name:'Mion Shire',role:'Ranged · Buff & Heal',basic:'Plucked Note',
   leaderName:'Lingering Echo',
   leaderBrief:'Allied buff durations are extended by +25%.',
   leaderDetailed:'Lingering Echo | As Leader, allied positive status durations are extended by 25%.',
   moves:['Rondo','March of Valor','Harmonic Chord']
  },
  nightwatch:{
   title:'Nightwatch',name:'Orren Longlamp',role:'Melee · Tank & Control',basic:'Lantern Strike',
   leaderName:'Opening Challenge',
   leaderBrief:'Taunts all enemies for 5s at the start of battle.',
   leaderDetailed:'Opening Challenge | Immediately taunts all enemies for 5s at battle start.',
   moves:['Vigil Bulwark','Challenge','Nightfall Quake']
  },
  captain:{
   title:'Captain',name:'Rowan Tideborn',role:'Melee · Mitigation & Heal',basic:'Wave Slash',
   leaderName:'All Hands on Deck',
   leaderBrief:'Grants every ally 1 stack of Rum at battle start.',
   leaderDetailed:'All Hands on Deck | As Leader, grants all allies 1 stack of Rum at battle start.',
   moves:['Rum','Sea Shanty','Ghost Fleet']
  },
  alchemist:{
   title:'Alchemist',name:'Nico Verdigris',role:'Mid-Range · Brews & Debuffs',basic:'Reagent Vial',
   leaderName:'Catalytic Reflux',
   leaderBrief:'Whenever an allied hero casts an Ultimate, they recover 20 Rage.',
   leaderDetailed:'Catalytic Reflux | Each allied hero (including self) recovers 20 Rage after casting an Ultimate.',
   moves:['Alchemical Brew','Quick-Brew Toss','Catalytic Bomb']
  },
  blossom:{
   title:'Blossom Fae',name:'Lilu Dewpetal',role:'Ranged · Debuff & Control',basic:'Petal Needle',
   leaderName:'First Bloom',
   leaderBrief:'Control and debuffs applied by allies last +25% longer.',
   leaderDetailed:'First Bloom | Control and debuffs applied by allies last +25% longer.',
   moves:['Sundered Petals','Wither Wind','Slumber Breeze']
  },
  witchdoctor:{
   title:'Witch Doctor',name:'Udo Mistbone',role:'Ranged · Poison DoT & Heal',basic:'Spirit Fire',
   leaderName:'Way of Venom',
   leaderBrief:'Allied damage-over-time deals +35% bonus damage.',
   leaderDetailed:'Way of Venom | As Leader, all damage-over-time dealt by allies is increased by 35%.',
   moves:['Deadly Venom','Rejuvenation','Venom Detonation']
  },
  tinkerer:{
   title:'Tinkerer',name:'Byron Brasscog',role:'Mid-Range · Defense & Turrets',basic:'Rivet Throw',
   leaderName:'Mastercraft',
   leaderBrief:'Shields from allied skills and passives are +25% stronger.',
   leaderDetailed:'Mastercraft | Shields generated by allied skills and passives are +25% stronger.',
   moves:['Mechanical Ascension','Construct · Taunt Mech','Construct · Turret Mech']
  },
  stormcaller:{
   title:'Stormcaller',name:'Silan Cloudridge',role:'Ranged · Control & Burst',basic:'Wind Blade',
   leaderName:'Ride the Gale',
   leaderBrief:'For the first 6s of battle, allies gain +15% Attack Speed and enemies lose 15% Move Speed.',
   leaderDetailed:'Ride the Gale | An opening gale sweeps the field for 6s: allies gain +15% Attack Speed, enemies lose 15% Move Speed.',
   moves:['Headwind Erosion','Piercing Gale','Tempest Vortex']
  }
 };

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
  'bastion':{name:'Gatekeeper Captain',skill:'Gateward Brace',ult:'Street-Sealing Slam'},
  'boss':{name:'Duskmoon Prelate',skill:'Lunar Binding',ult:'Duskmoon Judgment'},
  'regent':{name:'Radiant Regent',skill:'Regal Blight',ult:'Ember Coronation'}
 };

 const SKILL_COPY_EN={
  specs:{
   warden:['Chance to dodge incoming hits.','Blinks behind the lowest-HP enemy and boosts Attack Speed.','Blinks behind the lowest-HP enemy for a heavy strike.'],
   hunter:['Increases own Critical Rate.','Fires a piercing arrow straight through multiple enemies.','Looses 8 arrows skyward, each resolving separately.'],
   ember:['Damage stacks Burn; each stack has an independent timer.','Launches a fireball at the current target and up to 2 nearby foes.','Sends a sweeping fire wave across the battlefield.'],
   paladin:['Takes reduced damage from nearby enemies.','Shields self at battle start and periodically thereafter for 8 seconds.','Shields all allies for 8 seconds; heals while the shield holds.'],
   gunslinger:['Full-board range. Consecutive shots build Heat, briefly slowing attacks on overheat.','Fires a silver slug dealing double damage to shields.','Snipes the lowest-HP enemy, briefly blocking healing and new shields.'],
   frostmage:['Damage builds Chill; freezes the target at 100 Chill.','Continuously damages and chills the 2 closest enemies.','Channels a blizzard in place, dealing damage over time and building Chill.'],
   cleric:['Basic attacks heal the lowest-HP% ally.','Instantly heals the lowest-HP% ally.','Heals all allies continuously over time.'],
   axeman:['Higher HP grants more Attack; lower HP grants stronger Lifesteal.','Applies Vulnerability, then cleaves the same enemy.','Spins while moving, repeatedly damaging nearby enemies.'],
   swordsman:['Basics, ripostes, and Four-Star Slash share a strike counter that heals on trigger.','Parries nearby attacks with a chance to instantly counter without resetting basic CD.','Vanishes while invulnerable, striking 7 times at random enemies through sword-wielding afterimages and gaining Rage per hit.'],
   druid:['Periodically shields the frontmost ally for 8 seconds (can include self).','Heals the frontmost ally and grants Thorns that retaliate against melee hits.','Roots several random enemies with thorns, disarming basics and dealing DoT.'],
   bard:['Every 3rd basic cycles Attack, Heal, and Rage notes.','Boosts Attack Speed for self and the highest-ATK other ally.','Channels in place, sending a pair of notes every 0.5s and cleansing 1 debuff each.'],
   nightwatch:['Takes less damage from taunted foes; chance to gain an 8-second shield when hit.','Taunts the closest enemy and shields self for 8 seconds on success.','Slams nearby foes and applies Taunt; already-taunted foes are stunned.'],
   captain:['Each Rum stack lasts 10s, reducing damage taken and healing over time. Reaching 3 stacks triggers a big heal, but basics may miss.','Grants 1 stack of Rum to self and the lowest-HP% ally.','A ghost ship pours Rum for allies it passes, then crashes into enemies for damage and Stun.'],
   alchemist:['Basic attacks brew one of 5 random potions; different types stack simultaneously.','Hurls multiple random potions at random enemies at once.','Throws a giant bomb dealing bonus damage per distinct Alchemist potion on the target.'],
   blossom:['Basic attacks make targets take increased damage.','Weakens the highest-ATK enemy for 7s.','Puts all enemies to sleep; taking damage does not wake them.'],
   witchdoctor:['Basic attacks stack Venom infinitely, each stack timed separately.','Heals the lowest-HP% ally over time; their basic attacks apply Deadly Venom.','Strikes up to 3 random enemies and instantly detonates own remaining Venom.'],
   tinkerer:['Increases own Max HP and Attack.','Deploys a Taunt Mech behind the nearest enemy.','Deploys a stationary Turret behind self with full-board range.'],
   stormcaller:['Hits reduce the target\'s Attack Speed.','A fierce gale sweeps the field, knocking back and damaging foes in its path.','A vortex pulls enemies inward, then explodes and drains Rage.']
  },
  additions:{
   warden:['','Auto-casts once at battle start','Up to 1 bonus slash on kill'],
   hunter:['Highest-ATK other ally gains +15% Crit Rate','Pierced targets are stunned for 2s','Each falling arrow gains +20% Crit Rate'],
   paladin:['','Also shields the lowest-HP ally','Whole party gains 2s Invulnerability'],
   frostmage:['Freezing deals +200% ATK bonus damage','Auto-casts once at battle start',''],
   cleric:['All own healing increased by +15%','Cleanses all dispellable debuffs before healing',''],
   axeman:['Attack bonus becomes permanent regardless of HP%','','Each whirlwind kill boosts subsequent spin hits by +20%'],
   druid:['Shielding also heals for 45% ATK','Also protects the 2nd frontmost ally','Wider target coverage for the same total damage'],
   bard:['Each note goes to 2 different allies','',''],
   alchemist:['Never brews the same potion twice in a row','','Applies all 5 potions to surviving blast targets'],
   blossom:['Basic splits to 2 extra enemies at 50% damage each','Auto-casts once at battle start',''],
   witchdoctor:['','','Reapplies 3 Venom stacks to surviving targets after detonation'],
   tinkerer:['Constructs last +5s longer','Mech explodes for AoE damage when removed','Turrets 1 → 2; duration 25s → 15s each'],
   stormcaller:['Also reduces target natural Rage by 3/s','Drains up to 30 extra Rage on hit','Draining Rage to 0 deals bonus damage and stuns for 3s']
  },
  ruleLabels:{
   '伤害':'Damage',
   '治疗量':'Healing',
   '冷却':'Cooldown',
   '闪避率':'Dodge',
   '攻速':'Attack Speed',
   '普攻暴击率':'Basic Crit Rate',
   '普攻暴伤':'Basic Crit DMG',
   '每箭伤害':'Damage/Arrow',
   '普攻灼烧总伤害':'Basic Burn DMG',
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
   '受击护盾':'On-Hit Shield',
   '嘲讽成功护盾':'Taunt Shield',
   '震击伤害':'Quake DMG',
   '每层减免剩余伤害':'DMG Cut/Stack',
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
   ' 瓶':''
  }
 };

 const LOADING_TIPS_EN=[
  {title:'Carry the Lantern to Break the Night',body:'Claim a page blessing after every victory. Watch your formation and stained-glass Ultimates to drive back the long dark.'},
  {title:'Only the Leader Commands the Aura',body:'The Leader chosen in the tavern activates their team-wide Leader Skill. Tap two deployed allies to swap their hexes instantly.'},
  {title:'At 100 Rage, Pages Bloom in Gold',body:'Passive regen, basic attacks, and taking hits all build Rage. At 100, heroes cast their Ultimate automatically—pace your frontline wisely.'},
  {title:'Fresh Pages, Fallen Friends Restored',body:'After each victory, the party recovers 20% Max HP and fallen companions return to the lineup for the next stage.'}
 ];

 const STATUS_LABELS_EN={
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
   confirmStageRestartBody:'沿用当前阵容和入关时的生命，从头重打这一关。此前的关卡和强化都会保留。',
   confirmStageRestartBtn:'重开本关',
   noticeEraseTitle:'暂时无法覆盖存档',
   noticeEraseBody:'浏览器无法清除现有存档，原进度未改动。',
   noticeSaveTitle:'进度未能保存',
   noticeSaveBody:'浏览器没有写入当前进度，本局仍保持打开。',
   dialogReturn:'返回',
   infoGossip:'戈多雷闲话',
   infoLeader:'主将 · ',
   infoBasic:'普攻 · {name}　造成 100% 攻击力伤害。',
   infoSkillUnavailable:'当前技能说明暂不可用。',
   infoMechLink:'查看两张机械造物卡',
   infoBalanceStats:'试玩基础数值 · 生命 {hp} · 攻击 {power} · 射程 {reach} · 间隔 {delay} 秒',
   infoFullBoard:'全场',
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
   previewSlotLeader:'队长技',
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
   confirmStageRestartBody:'Replay this stage from the beginning with your current party and stage-entry HP. Earlier stages and upgrades are kept.',
   confirmStageRestartBtn:'Restart Stage',
   noticeEraseTitle:'Unable to Overwrite Save',
   noticeEraseBody:'The browser could not clear the existing save. Your previous progress is unchanged.',
   noticeSaveTitle:'Could Not Save Progress',
   noticeSaveBody:'The browser failed to write your progress. Your current run remains open.',
   dialogReturn:'Back',
   infoGossip:"Gordoray's Gossip",
   infoLeader:'Leader · ',
   infoBasic:'Basic · {name} — Deals 100% ATK damage.',
   infoSkillUnavailable:'Skill description unavailable.',
   infoMechLink:'View both mechanical construct cards',
   infoBalanceStats:'Draft Stats · HP {hp} · ATK {power} · Range {reach} · Interval {delay}s',
   infoFullBoard:'Full Board',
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
   previewSlotLeader:'Leader',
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
  rum:(count,cap,reduction,summon,full,missPct)=>isEn()
   ? 'Rum '+count+' / '+cap+': '+reduction+'% DMG reduction'+(summon?' (constructs cannot heal)':'; heals over time')+(full&&!summon?'; '+missPct+'% basic miss chance (skills unaffected)':'')
   : '朗姆酒 '+count+' / '+cap+'：伤害减免 '+reduction+'%'+(summon?'（机械不回血）':'；持续回复')+(full&&!summon?'；普攻有 '+missPct+'% 概率打空，技能不受影响':''),
  joinSep:()=>isEn()?', ':'、'
 };
 function guideIntro({naturalRage,autoBalance,manualBalance,saveNote}){
  if(!isEn()){
   const saveLine=autoBalance?'草稿试玩进度独立于正式版；仅改弹速不会重开这套草稿进度。':manualBalance?'草稿数值会保留；此局试玩进度不写入正式存档，重新打开会从头开始。':(saveNote||'布阵、招募和结算进度会自动保存到当前浏览器。')+'回到封面可继续未通关的冒险；若在战斗中离开，回来会从本关布阵开始。';
   return '<h2>旅者之书：戈多雷的酒馆</h2><p>在戈多雷酒馆从随机刷出的六位英雄中挑选三位组成初始小队，并推举其中一位担任领队（默认首位选中者为领队，仅领队的主将技生效）。选满三人后点击右侧门口金色箭头推门出发。酒馆中未被选中的三位英雄不会出现在后续招募流程。第一章第八关、第二章第六关获胜后再各招一人。每章 15 个小关与 1 场首领战。<a href="enemy-review.html" target="_blank" rel="noopener">查看敌人图鉴</a> · <a href="character-art.html" target="_blank" rel="noopener">角色美术资产库</a>。</p><p>点击场上英雄或下方卡片选中，再点左侧地块移动；选中时点另一位英雄可交换站位，再次点击当前角色可取消选中，也支持直接拖拽布阵。五排共 32 格：左侧 15 格为我方、右侧 15 格为敌方；两处无色地块不可布阵。战斗自动索敌、移动和施法；绿条为生命，金条为怒气：活着时每秒 +'+naturalRage+'、普攻 +3、有效受击 +1.5，满 100 后下次可行动自动施放大招。点击战斗书签可暂停查看详情。×1 时，普攻 0.8 秒、小技能 1.2 秒、大招 1.8 秒；普攻 0.30 秒出手，0.80 秒结束；18 位英雄统一五帧普攻，0.67 秒收势；各自有六帧行走动作，精灵花仙用振翅代替步行。英雄出招时原地站定，收招后再追击。<a href="balance.html" target="_blank" rel="noopener">数值看板</a> · <a href="projectile-review.html" target="_blank" rel="noopener">弹道对照</a> · <a href="duo-motion-review.html" target="_blank" rel="noopener" style="color:inherit">对照查看全部英雄的动作</a>。小技能有独立前摇帧。大招期间对应卡牌放大并闪金 2 秒。</p><p>胜利后全队恢复最大生命的 20%，阵亡者复苏。打败第三章首领后直接进入结局，不再选择战利品。每小关布阵时怒气、护盾清零；开场主将技在本场开战时重新触发。失利可重新布阵。'+saveLine+'</p>';
  }
  const saveLine=autoBalance?'Draft trial progress is stored separately from official play; changing only projectile speed keeps your draft run.'
   :manualBalance?'Draft stat overrides remain active; this trial run is not saved to official storage and restarts on reload.'
   :(saveNote||'Deployment, recruitment, and reward progress auto-save in your current browser.')+' Return to the cover to continue an unfinished adventure; leaving mid-battle returns you to that stage\'s deployment phase.';
  return "<h2>The Traveler's Book: Gordoray's Tavern</h2>"+
   '<p>In Gordoray\'s Tavern, choose 3 heroes from 6 random candidates to form your starting squad, and crown one as Leader (defaults to your first pick; only the Leader\'s aura takes effect). Once 3 are chosen, tap the golden arrow by the door to depart. Unpicked tavern guests will not reappear during later recruitment. After clearing Ch. I Stage 8 and Ch. II Stage 6, you will recruit a 4th and 5th companion. Each chapter features 15 stages and 1 Boss battle. <a href="enemy-review.html" target="_blank" rel="noopener">Enemy Codex</a> · <a href="character-art.html" target="_blank" rel="noopener">Art Gallery</a>.</p>'+
   '<p>Tap a hero on the board or a card below to select, then tap a left-side hex to move; tap another ally while selected to swap positions, tap the same hero to deselect, or drag directly to deploy. Five rows form 32 hexes: 15 allied on the left, 15 enemy on the right, and 2 neutral tiles that cannot be deployed on. Combat runs automatically—green bars show HP and gold bars show Rage (+'+naturalRage+'/s alive, +3 per basic attack, +1.5 when hit; at 100 Rage the hero casts their Ultimate automatically). Tap any combat card to pause and inspect details. At ×1 speed, basic attacks take 0.8s, skills 1.2s, and Ultimates 1.8s. <a href="balance.html" target="_blank" rel="noopener">Balance Sheet</a> · <a href="projectile-review.html" target="_blank" rel="noopener">Projectiles</a> · <a href="duo-motion-review.html" target="_blank" rel="noopener" style="color:inherit">Hero Motion Review</a>. Ultimate cards flip into stained glass and gleam in gold for 2s.</p>'+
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
  enemyName,enemyMoveTitle,keeperQuote,loadingTips,
  statusLabel,potionSpec,statusDetails,
  formatNumber,stageSubtitle,settingsRibbon,reportStageName,cellAria,guideIntro,
  HEROES_EN,ENEMIES_EN,SKILL_COPY_EN
 });
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PaperI18n;
