// English playtest presentation only. No game data or save writes.
const PaperEnglishUI=(()=>{
 const title="Traveler’s Book: Godore’s Tavern";
 const words=Object.fromEntries(`
旅者之书：戈多雷的酒馆|Traveler’s Book: Godore’s Tavern
旅者之书：戈多雷的酒馆封面|Traveler’s Book cover
戈多雷酒馆|Godore’s Tavern
戈多雷酒馆老板 · 戈多雷|Godore, Innkeeper
戈 多 雷 宾 客 簿|The Guest Book
戈多雷闲话|From the Innkeeper
折昼纪事 · 序言|The Broken Day • Prologue
白昼折断，暗林灯火未熄|When daylight broke, one lamp stayed lit
永夜漫过林地，唯有喧闹的|Night swallowed the forest. Only the fire at
炉火尚温。轻触林间立体酒馆或中世纪吊牌，推门招募同行者。|still burns. Step inside to recruit your companions.
点击推门步入|Enter the Tavern
点击黑暗森林中的立体折纸戈多雷酒馆，翻页推门步入酒馆|Enter the pop-up tavern
点击火漆印章，翻开书页开始游戏|Break the seal to start
点击火漆开始游戏|Open the Book
查看游戏玩法说明|How to Play
打开设置|Open Settings
设置（玩法与退出）|Settings: how to play and save
玩法|How to Play
设置|Settings
没有未完成的存档|No unfinished adventure
继续游戏|Continue
返回封面|Back to Cover
返回序言|Back to Prologue
步入酒馆|Enter the Tavern
换一批|New Guests
推门出发，开启冒险|Leave the tavern and begin your adventure
推门离开戈多雷酒馆，带领小队开启冒险|Lead your party out of the tavern
推门出发|Set Out
戈多雷酒馆六位候选英雄|Six adventurers at Godore’s Tavern
点击右侧任意英雄立绘听戈多雷介绍并查看技能，通过头顶图标推举领队或加入小队，选满三人后点击右侧金箭出门。|Select a guest to learn about them. Use the crown to choose your leader and the check mark to add a guest. Recruit three, then follow the gold arrow.
技能详情|Skills
设为领队|Make Leader
设为领队（主将技生效）|Make Leader (enables their leader skill)
选择加入小队|Add to Party
取消选择|Remove
选择|Select
已入队|Recruited
操作| actions
领队|Leader
主将|Leader
队长技|Leader Skill
普攻|Basic Attack
被动|Passive
小技能|Skill
大招|Ultimate
造成 100% 攻击力伤害。|Deals 100% ATK damage.
当前技能说明暂不可用。|Skill description unavailable.
执灯同行，方破永夜|Light a Path Through the Night
翻开每一页残章皆可择取赐福，留意角色站位与大招翻转时机，以暖火驱散长夜。|Choose a blessing after winning a battle. A strong front line gives your ranged heroes time to use their ultimates.
唯主将可鸣全队之令|Only the Leader Calls the Shots
酒馆中推举的领队会点亮全队主将技；布阵时轻点两位队友即可直接互换站位。|Only your chosen leader’s leader skill activates. Select one hero and then another to swap their positions.
怒盈百点，残页绽金|Save Up 100 Rage
每秒回怒、普攻与受击皆会积蓄怒气，满百自动绽放大招，把握前排承伤节奏。|Rage builds over time, when heroes attack, and when they take a hit. At 100 Rage they cast their ultimate automatically.
页末回春，故友归列|A New Page, a Second Chance
每战获胜后全队恢复两成最大生命，阵亡伙伴亦会随书页翻动重返冒险队列。|After a win, the party recovers 20% of max HP and fallen heroes return.
长夜贴士|Tavern Tips
跳过|Skip
正在翻开残章加载战斗|Loading the next battle
正在翻开残章|Turning the page
三人小队离开戈多雷酒馆踏入暗林|Three adventurers leave the tavern
门扉敞开，|The door swings open.
依次步出戈多雷酒馆，踏上通往宫外林地的月夜石径……|step out onto the moonlit path.
普通|Common
罕见|Uncommon
稀有|Rare
队伍赐福|Party Blessing
队伍加成|Party Bonuses
拾取残页|Claim a Blessing
选完赐福后，前往篝火招募第五位同行者。|Choose a blessing, then recruit your fifth companion at the campfire.
查看战报|Battle Report
战报|Report
篝火旁的同行者|Companions at the Campfire
队 伍|Party
立体书里的篝火营地|Pop-up campfire
远方来了三位冒险者，选择一位加入你的队伍|Three travelers have arrived. Invite one to join your party.
新伙伴的三项技能从 Lv.1 开始|The new companion’s skills start at Lv. 1.
篝火 · 己方小队|Campfire • Your Party
现有小队|Current Party
可招募的同行者|Available Companions
加入队伍。| joined your party.
中立地块，不可布阵|Neutral tile (unavailable)
点英雄或卡片选中，再点地块布阵|Select a hero or card, then choose a tile
点地块移动 / 点队友交换|Choose a tile to move, or a hero to swap
选中或交换|Select or swap
开始战斗|Start Battle
暂停|Pause
继续|Resume
重播|Replay
技能演练控制|Skill preview controls
实战演练 · 不写存档|Combat Preview • No Save
演练技能等级|Preview skill rank
等级|Rank
播放结束|Playback complete
播放|Play
首领战|Boss Battle
首领|Boss
长夜终明|The Long Night Ends
最后一页落定，同行者的名字留在晨光里。|The last page falls. Your companions’ names live on in the morning light.
此页未竟|Defeat
本关进度已保留，试试调整前排站位。|This stage is saved. Try a different front line and fight again.
重新布阵|Change Formation
战斗结果|Battle Result
返回|Back
我方伤害|Party Damage
治疗|Healing
承伤|Damage Taken
造成伤害|Damage Dealt
有效治疗|Effective Healing
承受伤害|Damage Taken
护盾|Shield
生命|HP
战斗数据|Battle Report
选择战斗|Choose a Battle
胜利|Victory
败北|Defeat
败|Loss
胜|Win
未知|Unknown
倒地|Fallen
阵营战绩|Battle Stats
我方战绩|Party Battle Stats
敌方战绩|Enemy Battle Stats
我方|Party
敌方|Enemies
英雄|Hero
敌人|Enemy
造成伤害计入打掉的护盾，不计过量伤害。治疗只计实际恢复（含复起），不计战后 20% 回复。|Damage includes shields broken, but excludes overkill. Healing counts actual HP restored, including revives, but excludes the 20% post-battle recovery.
画面品质|Graphics Quality
高清|High
流畅|Performance
重开本关|Restart Stage
重新开始本关？|Restart this stage?
沿用当前阵容和入关时的生命，从头重打这一关。此前的关卡和强化都会保留。|Replay this stage with the same party and the HP you had when you entered. Cleared stages and upgrades are kept.
回到首页|Save & Return to Cover
重抽酒馆候选英雄|Refresh Tavern Guests
当前：|Current:
画面与辅助|Graphics & Help
玩法说明与队伍详情|How to Play & Party Details
本局战斗数据|Battle History
重写旅程？|Restart this adventure?
重写旅程|Restart Adventure
当前冒险记录将被替换，并返回酒馆重新挑选 3 位英雄。|This replaces your current run and sends you back to the tavern to choose three heroes.
确认重开|Restart
开始新游戏？|Start a new adventure?
开始后会覆盖当前未完成的冒险，旧进度无法恢复。|A new adventure will replace your unfinished run. Your previous progress cannot be restored.
确认开始新游戏|Start New Adventure
暂时无法覆盖存档|Can’t replace your save
浏览器无法清除现有存档，原进度未改动。|Your browser couldn’t clear your save. Your progress is unchanged.
进度未能保存|Progress not saved
浏览器没有写入当前进度，本局仍保持打开。|Your browser couldn’t save your progress. The current game remains open.
本章关卡进度|Chapter Progress
冻结|Frozen
寒意|Chill
极速冷却|Flash Freeze
眩晕|Stun
沉睡|Sleep
嘲讽|Taunt
缠绕|Entangled
过热|Overheat
重伤|Grievous Wound
易伤|Vulnerability
虚弱|Weakness
灼烧|Burning
反击架势|Riposte Stance
急速|Haste
攻击提高|ATK Up
移动减速|Slowed Movement
攻击速度降低|Attack Speed Down
自然回怒每秒 −3|Passive Rage −3/sec
潜行|Stealth
无敌|Invulnerable
减伤|Damage Reduction
鼓舞|Rally
荆棘庇护|Thorn Ward
持续治疗|Regeneration
获得护盾量|Shield Gain
移动和攻击速度|Movement and Attack Speed
普攻伤害|Basic Attack Damage
不影响技能|skills unaffected
点毒伤| poison damage
点怒气| Rage
每秒造成|Deals
每秒失去|Loses each second:
热量|Heat
中毒：巫医毒素|Poison • Witch Doctor
另有毒性药剂（独立结算）|Alchemist poison tracked separately
回春：持续治疗，普攻命中可施加致命毒药|Rejuvenation: heals over time; basic hits apply Deadly Poison
朗姆酒|Rum
伤害减免|Damage Reduction
机械不回血|constructs cannot heal
持续回复|Regeneration
普攻有|Basic attacks have a
概率打空，技能不受影响|chance to miss; skills unaffected
剩余|Time left:
满层冻结|Freezes at 100
闪避率|Dodge
个百分点|percentage points
打空|Miss
格挡|Blocked
决战|Sudden Death
嘲讽机甲|Decoy Automaton
炮台机甲|Turret Automaton
蚀盾药剂|Shieldbreaker Brew
毒性药剂|Poison Brew
粘着药剂|Tangle Brew
虚弱药剂|Frailty Brew
冷却药剂|Calming Brew
`.trim().split('\n').map(row=>row.split('|')));
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const select=new RegExp(Object.keys(words).sort((a,b)=>b.length-a.length).map(esc).join('|'),'g');
 const hasHan=/[\u3400-\u9fff]/;
 const chapter=['一','二','三'];
 const chapterNumber=key=>chapter.indexOf(key)+1;
 function text(value){
  if(!value||!hasHan.test(value))return value;
  return value
   .replace(/第([一二三])章\s*·\s*第\s*(\d+)\s*\/\s*(\d+)\s*关/g,(_,ch,n,max)=>'Chapter '+chapterNumber(ch)+' • Stage '+n+' / '+max)
   .replace(/第([一二三])章/g,(_,ch)=>'Chapter '+chapterNumber(ch))
   .replace(/第\s*(\d+)\s*章/g,'Chapter $1').replace(/第\s*(\d+)\s*\/\s*(\d+)\s*关/g,'Stage $1 / $2')
   .replace(/第\s*(\d+)\s*关/g,'Stage $1').replace(/第\s*(\d+)\s*场/g,'Battle $1')
   .replace(/第(\d+)排第(\d+)列/g,' row $1, column $2')
   .replace(/全\s*三\s*章/g,'All Three Chapters').replace(/胜\s*利/g,'Victory')
   .replace(/待选 0 \/ 3 位/g,'Choose 3 heroes').replace(/已选 (\d+) \/ 3 · 领队/g,'$1 / 3 • Leader:')
   .replace(/3 \/ 3 齐备 · 点右侧门箭出发/g,'3 / 3 • Ready to go')
   .replace(/已过 (\d+) \/ (\d+) 关/g,'$1 / $2 stages cleared')
   .replace(/邀请 (\d+)，([^，]+)，([^ ]+) 加入/g,'Invite $2 ($3)')
   .replace(/将(.*?)设为领队/g,'Make $1 Leader').replace(/查看并选择/g,'Inspect ')
   .replace(/(\d+)\s*秒/g,'$1 s').replace(/(\d+)\s*层/g,'$1 stacks')
   .replace(select,k=>words[k])
   .replace(/（/g,' (').replace(/）/g,')').replace(/；/g,'; ').replace(/：/g,': ').replace(/，/g,', ');
 }
 const changeLabels=Object.fromEntries(`
伤害|Damage
普攻暴击率|Basic Crit Chance
每箭伤害|Damage per Arrow
普攻灼烧总伤害|Total Basic Attack Burn
每颗火球伤害|Damage per Fireball
火浪伤害|Fire Wave Damage
自身护盾|Self Shield
每人护盾（3 人以上）|Shield per Ally (3+ allies)
每次治疗|Healing per Tick
过热时间|Overheat Duration
每击寒意|Chill per Hit
冻结时间|Freeze Duration
每人每跳|Damage per Target per Tick
引导时间|Channel Duration
治疗量|Healing
每秒治疗|Healing per Second
最高吸血率|Max Lifesteal
最高攻击加成|Max ATK Bonus
易伤|Vulnerability
每次旋斧伤害|Damage per Spin Hit
自身治疗量|Self-Heal
回血所需出手|Attacks to Trigger Healing
反击概率|Counter Chance
护盾量|Shield
荆棘反伤|Thorn Retaliation Damage
缠绕时间|Entangle Duration
每人总伤害|Total Damage per Target
缠绕人数|Targets
攻击音符|Attack Note
治疗音符|Healing Note
怒气音符|Rage Note
攻速|Attack Speed
演奏时间|Performance Duration
演奏拍数|Note Pulses
受击护盾|Shield on Hit
嘲讽成功护盾|Shield on Taunt
震击伤害|Shockwave Damage
每层减免剩余伤害|Reduction per Stack
三层即时治疗|Healing on Full Stacks
冷却|Cooldown
撞击伤害|Impact Damage
眩晕时间|Stun Duration
蚀盾|Shield Reduction
每秒毒伤|Poison Damage per Second
攻速与移速降低|Attack and Move Speed Reduction
普攻伤害降低|Basic Attack Damage Reduction
每秒扣怒|Rage Drain per Second
瓶数|Bottles
爆炸伤害|Explosion Damage
造成的伤害降低|Damage Reduction
沉睡时间|Sleep Duration
每层持续|Stack Duration
直接伤害|Direct Damage
生命与攻击提升|HP and ATK Increase
机甲生命|Automaton HP
炮台攻击力|Turret ATK
攻速降低|Attack Speed Reduction
劲风伤害|Gust Damage
每次牵引伤害|Damage per Pull
爆炸扣怒|Explosion Rage Drain
开战自动施放一次|Casts once at battle start
击杀后最多追加一斩|A kill can trigger one extra strike
攻击最高的另一名友军获得 15% 暴击率|The other ally with the highest ATK gains 15% Crit Chance
贯穿命中后眩晕 2 秒|Pierced enemies are stunned for 2 seconds
每支落箭额外 +20 个百分点暴击率|Each arrow gains +20 percentage points of Crit Chance
额外为生命最低的队友套盾|Also shields the lowest-HP ally
全队获得 2 秒无敌|All allies become invulnerable for 2 seconds
冻结时额外造成 200% 攻击力伤害|Freezing also deals 200% ATK damage
自身治疗效果额外提高 15%|Healing done increases by 15%
治疗前清除目标的全部可净化减益|Removes all cleansable debuffs before healing
攻击加成改为常驻，不再受生命比例影响|The ATK bonus no longer depends on current HP
旋斧每次击杀后，后续伤害额外提高 20%|Each spin kill adds 20% base damage to later hits
套盾时额外回复 45% 攻击力的生命|Shielding also heals for 45% ATK
额外保护第二名最靠前的友军|Also protects the second-farthest-forward ally
扩展覆盖但总伤害不变|Entangles more enemies without increasing total damage
同一种音符送给两名不同的友军|Each note now targets two different allies
不再连续投出同种药剂|No longer throws the same potion twice in a row
爆炸后给存活目标补上全部五种药剂|Surviving targets gain all five potion effects
普攻额外分裂给两名敌人，每发伤害减半|Basic attacks split to two extra enemies; each hit deals half damage
引爆后给仍存活的目标各补三层毒|Detonation adds three new poison stacks to each survivor
召唤物各延长 5 秒|All summons last 5 seconds longer
机甲消失时额外造成范围伤害|The automaton deals area damage when it disappears
炮台数量 1 → 2；每座持续 25 → 15 秒|Turrets: 1 → 2; duration per turret: 25 → 15 s
同时使敌人每秒少回 3 点自然怒气|Targets also gain 3 less passive Rage per second
命中时额外扣除最多 30 点怒气|Hits also drain up to 30 Rage
怒气被扣至 0 时，额外伤害并眩晕 3 秒|Targets drained to 0 Rage take extra damage and are stunned for 3 seconds
`.trim().split('\n').map(row=>row.split('|')));
 function upgrades(P,H,id,j,from,to,upgrade,copy){
  if(!upgrade)return [];
  const delta=copy.changes(P.heroBudget,id,j,upgrade).map(line=>{
   if(changeLabels[line])return changeLabels[line];
   const match=line.match(/^(.*?) ([-+\d.].* → .*)$/);
   if(!match||!changeLabels[match[1]])return null;
   return changeLabels[match[1]]+' '+match[2].replace(/ 秒/g,' s').replace(/ 点/g,'').replace(/ (?:名|人|次|瓶)/g,'');
  });
  const spec=H[id].skills[j];
  return delta.length&&delta.every(Boolean)?delta:[spec.describe?.(to,P.heroBudget)??spec.description];
 }
 function observe(){
  const attrs=['alt','title','aria-label'];
  const edit=(node,key)=>{const value=key?node.getAttribute(key):node.nodeValue;const translated=text(value);
   if(translated!==value){if(key)node.setAttribute(key,translated);else node.nodeValue=translated;}
  };
  const walk=node=>{
   if(node.nodeType===3){edit(node);return;}
   if(node.nodeType!==1||/^(SCRIPT|STYLE|CANVAS)$/.test(node.tagName))return;
   for(const key of attrs)if(node.hasAttribute(key))edit(node,key);
   // Most battle DOM nodes are small. Limit work to newly inserted nodes.
   for(const child of node.childNodes)walk(child);
  };
  const listener=new MutationObserver(records=>{
   for(const m of records){
    if(m.type==='attributes')edit(m.target,m.attributeName);
    else if(m.type==='characterData')edit(m.target);
    else for(const node of m.addedNodes)walk(node);
   }
  });
  for(const target of [document.querySelector('#app'),document.querySelector('#help')]){
   walk(target);
   listener.observe(target,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
  }
 }
 return Object.freeze({title,text,observe,upgrades});
})();
