/* Shared deterministic rules. Board cells are numbered row-major from the far edge. */
const Paper = (() => {
 const enemies=typeof module==='undefined'?PaperEnemies:require('./enemy-data.js');
 const {chapterSize}=enemies;
 const heroes = {};
 function hero(id,name,title,role,hp,power,delay,reach,leader,basic,...moves){
   heroes[id]={id,name,title,role,hp,power,delay,reach,leader,basic,moves};
 }
 hero('warden','薇拉·诺克特','夜巡者','近战 · 收割',430,40,.85,1.15,'夜行令｜全队对半血以下目标伤害 +25%','弯月斩',
 ['血月','造成伤害回复 8% 生命，每级 +3%','同时治疗最虚弱友军'],
 ['折影','突袭血量最低的敌人，造成 170% 伤害，每级 +30%','命中后获得 2 秒无敌'],
 ['夜幕终曲','对残血敌人造成 380% 伤害，每级 +60%','击杀后立即再斩另一人']);
 hero('hunter','伊莱恩·星枝','星弦猎手','远程 · 连击',310,34,.85,4.3,'林间回声｜全队普攻间隔缩短 12%','星矢',
 ['引弦','每第 3 次普攻伤害 +60%，每级 +20%','同时眩晕目标 1 秒'],
 ['穿星','射出 180% 强击，每级 +30%','星矢跳向另一个敌人'],
 ['落星雨','连发 4 次 95% 星矢，每级每支 +15%','每箭溅射周边敌人 50% 伤害']);
 hero('ember','皮平·温斯洛','烬火祭司','远程 · 爆发',300,45,1.18,3.8,'余烬誓言｜全队技能伤害提高 20%','孤焰',
 ['蓄火','每次普攻额外回怒 3 点，每级 +2','每次普攻同时为另一位队友回怒 8 点'],
 ['弹焰','火球爆炸造成 135% 范围伤害，每级 +25%','弹向另一人并再次爆炸'],
 ['焚天','烈焰覆盖全场敌人，造成 200% 伤害，每级 +35%','点燃全场，2 秒后再爆燃 100%']);
 hero('paladin','洛岑·维岚','圣骑士','前排 · 守护',725,29,1.1,1.16,'晨光礼赞｜全队入场获得 15% 生命护盾','盾锋',
 ['铁誓','受到伤害降低 14%，每级 +4%','为其他友军分担 20% 伤害'],
 ['裂日','造成 140% 伤害并晕眩 1 秒，每级 +25%','扩展至附近所有敌人'],
 ['晨誓壁垒','全队获得 18% 生命护盾，每级 +4%','全队额外无敌 2 秒']);
 hero('gunslinger','伊凡·铎林','火枪手','远程 · 破甲',345,51,1.25,4.4,'齐鸣序曲｜全队伤害 +12%','单发',
 ['烬纹','对生命高于一半的敌人伤害 +20%，每级 +6%','目标降至半血以下时也生效'],
 ['碎铜','造成 160% 伤害并使目标易伤 15% 持续 4 秒，每级 +30% 伤害','易伤扩散至全体敌人'],
 ['三烬齐鸣','连续 3 次 145% 攻击，每级每发 +20%','每次击杀额外追加一发']);
 hero('frostmage','塞蕾娜·霜镜','冰法师','后排 · 控场',330,32,1.03,4,'初霜｜全队初始怒气 25','冰棱',
 ['冰脉','小技能冷却缩短 0.5 秒，每级再减 0.4 秒','入场立即施放小技能'],
 ['霜锁','锁定攻击最高的敌人，造成 150% 伤害并眩晕 1.5 秒，每级 +25%','同时锁定攻击次高者'],
 ['永冬','全体敌人受到 130% 伤害并眩晕 1.5 秒，每级 +25%','清空全体敌人的怒气']);
 hero('cleric','苔纱·艾温','神官','后排 · 治愈',350,31,1,3.8,'新芽｜全队最大生命 +12%','圣言',
 ['滋养','每次普攻治疗最虚弱友军，数值为攻击的 22%，每级 +6%','改为治疗全队'],
 ['祷告','治疗最虚弱友军，回复攻击力的 200%，每级 +35%','同时为其附加等量护盾'],
 ['春日回响','全队回复攻击力的 185%，每级 +35%','额外复苏一位阵亡友军至 40% 生命']);
 hero('axeman','格伦·断岩','巨斧手','前排 · 破防',610,41,1.24,1.2,'破城鼓｜全队对易伤敌人额外造成 30% 伤害','劈斩',
 ['凿痕','每次普攻施加易伤 15%，持续 1 秒，每级延长 0.3 秒','向周边敌人扩散易伤'],
 ['山崩','造成 170% 伤害，每级 +30%','刷新目标易伤 6 秒并眩晕 2 秒'],
 ['碎城','对附近敌人造成 240% 伤害，每级 +45%','额外为自己附加 30% 生命护盾']);
 hero('swordsman','岚·渡川','剑客','近战 · 单体',410,33,.74,1.17,'先声｜全队首次普攻伤害翻倍','斜切',
 ['剑意','每次普攻叠加 3% 伤害，每级多 1%，最多 5 层','叠满后每击回复 6 点怒气'],
 ['飞白','单体造成 190% 伤害，每级 +35%','立即追加一次等额斩击'],
 ['归鞘','单体造成 420% 伤害，每级 +60%','斩杀后回怒 75 点']);
 hero('druid','茵萝·林深','德鲁伊','后排 · 续航',385,33,1.08,3.6,'森息｜全队普攻回复自身最大生命的 2%','棘刺',
 ['叶衣','普攻获得攻击力 25% 的护盾，每级 +8%','同时保护血量最低的其他队友'],
 ['藤缚','造成 130% 伤害并束缚 1.5 秒，每级 +25%','同时束缚周边敌人'],
 ['常青','全队每秒恢复攻击力 60% 的生命，持续 4 秒，每级 +10%','每次治疗同时生成等量护盾']);
 hero('bard','弥音·夏尔','吟游诗人','远程 · 增益与治疗',335,31,1.05,4.1,'晨曦序曲｜全队受到的治疗 +20%','拨弦',
 ['余音','每两次普攻治疗最虚弱友军，回复攻击力的 60%，每级 +15%','同时为其回复 12 点怒气'],
 ['鼓舞','令攻击最高的队友伤害 +25%，持续 3 秒，每级延长 0.5 秒','扩展至全队'],
 ['群星和声','全队回复攻击力的 135%，每级 +30%，伤害 +25% 持续 4 秒','同时为全队回复 25 点怒气']);
 hero('nightwatch','奥伦·长灯','守夜人','近战 · 控制与前排',755,28,1.14,1.18,'守望誓约｜全队近战最大生命 +15%','灯杖击',
 ['不眠','每三次普攻获得最大生命 7% 的护盾，每级 +2%','同时眩晕目标 1 秒'],
 ['鸣钟','单体造成 145% 伤害，每级 +25%，嘲讽目标 3 秒','嘲讽扩展至全体敌人'],
 ['长夜禁行','周围敌人受到 170% 伤害，每级 +30%，眩晕 2 秒','额外获得最大生命 25% 的护盾']);
 hero('captain','罗安·潮生','船长','近战 · 控制与减伤',620,35,1.13,1.2,'同舟｜全队受到的伤害降低 10%','浪斩',
 ['稳舵','自身受到伤害降低 10%，每级 +3%','半血以下再降低 20%'],
 ['抛锚','命中目标造成 150% 伤害，每级 +30%，眩晕 1.5 秒','伤害与眩晕扩展至目标周围'],
 ['破浪号令','全队受到的伤害降低 30%，持续 3 秒，每级延长 0.5 秒','额外眩晕全体敌人 1 秒']);
 hero('alchemist','妮珂·铜蓝','炼金学徒','短距离远程 · 增益与控制',425,33,1,2.35,'催化剂｜全队首次小技能提前 2 秒','试剂弹',
 ['回流','普攻为怒气最低的队友恢复 4 点怒气，每级 +2','额外鼓舞该队友 1 秒，伤害 +25%'],
 ['凝胶瓶','单体造成 135% 伤害，眩晕 1 秒，每级延长 0.3 秒','眩晕扩散至目标周围'],
 ['金色蒸馏','全队恢复 18 点怒气，每级 +5，伤害 +25% 持续 3 秒','眩晕全体敌人 1 秒']);
 hero('blossom','莉露·露蕊','精灵花仙','远程 · 减益与治疗',320,30,.98,4.1,'花信｜全队攻击易伤目标时回复实际伤害的 12%','花针',
 ['萎香','普攻施加 15% 易伤，持续 1 秒，每级延长 0.4 秒','同时治疗最虚弱友军，回复攻击力的 40%'],
 ['荆花','攻击生命比例最高的敌人造成 140% 伤害，每级 +30%，施加易伤 4 秒','同时为全体敌人施加易伤 4 秒'],
 ['百花归梦','全体敌人易伤 5 秒，全队回复攻击力的 155%，每级 +30%','另为最虚弱友军回复其最大生命的 20%']);
 hero('witchdoctor','乌铎·雾骨','巫医','远程 · 治疗与控制',365,32,1.08,3.9,'护魂｜全队生命低于一半时受到的治疗 +35%','灵火',
 ['汲魂','普攻按实际伤害的 35% 治疗最虚弱友军，每级 +10%','同时治疗第二虚弱的友军'],
 ['缄魂','对怒气最高的敌人造成 130% 伤害，每级 +25%，眩晕 1.5 秒','同时清空该目标的怒气'],
 ['回魂鼓','治疗生命比例最低的两名友军，回复攻击力的 260%，每级 +45%，眩晕怒气最高的敌人 2 秒','眩晕扩展至全体敌人']);
 hero('tinkerer','拜伦·铜齿','巧匠','半远程 · 防御与控制',500,32,1.14,2.85,'精工｜全队技能与被动产生的护盾 +25%','铆钉',
 ['补片','每两次普攻为最虚弱友军附加攻击力 60% 的护盾，每级 +15%','自己若不是目标也获得同额护盾'],
 ['棘轮夹','对目标造成 145% 伤害，每级 +30%，眩晕 1.2 秒','同时眩晕攻击最高的另一名敌人'],
 ['折叠城垒','全队获得攻击力 165% 的护盾，每级 +35%','全队额外减伤 30% 持续 3 秒']);
 hero('stormcaller','席岚·云脊','飓风术士','远程 · 控制与输出',315,39,1.15,4.2,'风眼｜全队攻击眩晕目标时伤害 +25%','风刃',
 ['积风','每第三次普攻伤害 +55%，每级 +15%','同时眩晕目标 1 秒'],
 ['逆卷','对目标及附近敌人造成 120% 伤害，每级 +25%，眩晕 0.8 秒','同时清空这些敌人的怒气'],
 ['暴风之眼','全体敌人受到 170% 伤害，每级 +35%，眩晕 1 秒','对仍存活的攻击最高者追加 180% 伤害']);
 const ids=Object.keys(heroes),chapters=['宫外林地','宫城石板广场','烬冠王庭'],team=['生命','伤害','回怒'],tracks=['被动','小技能','大招'];
 const stages=chapters.flatMap((name,ch)=>Array.from({length:chapterSize},(_,i)=>Object.freeze({
  name,ch,n:i+1,boss:i===chapterSize-1,eventType:'battle'
 })));
 // Retain original tile IDs and world centers; only the playable mask changes.
 const legacyCells=[];
 const addCell=(row,depth)=>legacyCells.push(Object.freeze({
  id:legacyCells.length,row,depth,ally:depth>=3,col:7-(depth+1),
  x:row*.87,y:depth+.25-(row&1)*.5
 }));
 for(let depth=0;depth<6;depth++)for(let row=0;row<5;row++)addCell(row,depth);
 for(const depth of [-1,6])for(let row=0;row<5;row++)addCell(row,depth);
 for(let depth=-1;depth<=6;depth++)addCell(5,depth);
 // Neutral border tiles are traversable in combat, but no unit can deploy on them.
 const cells=Object.freeze(legacyCells.filter(c=>c.row>0&&c.depth!==6&&!((c.row&1)&&c.depth===-1))
  .map(c=>(c.row===2||c.row===4)&&c.depth===2?Object.freeze({...c,neutral:true}):c));
 const deployCells=cells.filter(c=>!c.neutral),legalIds=new Set(deployCells.map(c=>c.id));
 const isAllyCell=i=>legalIds.has(i)&&legacyCells[i].ally;
 const pos=i=>({x:legacyCells[i].x,y:legacyCells[i].y});
 const arena=Object.freeze({x0:.87,x1:5*.87,y0:-.75,y1:6.25});
 function nearestFree(original,ally,taken){
  if(legalIds.has(original)&&legacyCells[original].ally===ally&&!taken.has(original))return original;
  const from=legacyCells[original]||{x:2.61,y:ally?4:1};
  return deployCells.filter(c=>c.ally===ally&&!taken.has(c.id))
   .sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y)||a.id-b.id)[0].id;
 }
 function repairPartyCells(r){
  if(!Array.isArray(r?.party))return;
  const taken=new Set(),fix=[];
  for(const q of r.party)if(isAllyCell(q.cell)&&!taken.has(q.cell))taken.add(q.cell);else fix.push(q);
  for(const q of fix){q.cell=nearestFree(q.cell,true,taken);taken.add(q.cell)}
 }
 const HEX_X=.58;
 const outline=[[-HEX_X,0],[-HEX_X*.5,.5],[HEX_X*.5,.5],[HEX_X,0],[HEX_X*.5,-.5],[-HEX_X*.5,-.5]];
 function insideArena(x,y){
  return cells.some(c=>{const v=Math.abs(y-c.y),u=Math.abs(x-c.x);return v<=.500001&&u+HEX_X*v<=HEX_X+.000001});
 }
 function constrainArena(u){
  if(insideArena(u.x,u.y))return;
  let best=Infinity,px=u.x,py=u.y;
  for(const c of cells)for(let i=0;i<outline.length;i++){
   const [ax,ay]=outline[i],[bx,by]=outline[(i+1)%outline.length],dx=bx-ax,dy=by-ay;
   const t=Math.max(0,Math.min(1,((u.x-c.x-ax)*dx+(u.y-c.y-ay)*dy)/(dx*dx+dy*dy)));
   const x=c.x+ax+t*dx,y=c.y+ay+t*dy,d=(x-u.x)**2+(y-u.y)**2;
   if(d<best){best=d;px=x+(c.x-x)*.00001;py=y+(c.y-y)*.00001}
  }
  u.x=px;u.y=py;
 }
 // Preserve completed chapters, active reward choices and already recruited allies.
 function migrate(r){
  if(!r||!Number.isInteger(r.stage)||!Array.isArray(r.party))return r;
  repairPartyCells(r);
  if(r.campaign===3)return r;
  const oldLengths=r.campaign===2?[13,13,13]:[11,9,9];
  const convert=index=>{
   if(!Number.isInteger(index)||index<0)return index;
   let rem=index;
   for(let ch=0;ch<oldLengths.length;ch++){
    const length=oldLengths[ch];
    if(rem<length)return ch*chapterSize+(rem===length-1?chapterSize-1:rem);
    rem-=length;
   }
   return index;
  };
  r.stage=convert(r.stage);
  if(Array.isArray(r.reports))r.reports.forEach(q=>{q.stage=convert(q.stage)});
  const final=r.stage===stages.length-1&&r.phase==='reward';
  if(final){r.phase='end';r.offer=[]}
  r.wins=r.stage+Number(['reward','end'].includes(r.phase));
  r.enemySeed=seedForRun();r.campaign=3;
  return r;
 }
 const seedForRun=()=>Math.floor(Math.random()*4294967296);
 const isLate=r=>r.party.length===4&&r.phase==='recruit';
 function run(lead,excluded=[]){return {campaign:3,enemySeed:seedForRun(),lead,party:[],excluded:[...new Set((excluded||[]).filter(id=>heroes[id]&&id!==lead))],boost:[0,0,0],stage:0,phase:'recruit',offer:[],wins:0};}
 const maxHP=(r,p)=>Math.round(heroes[p.id].hp*(1+r.boost[0]*.1+(r.lead==='cleric'?.12:r.lead==='nightwatch'&&heroes[p.id].reach<2?.15:0)));
 function pick(a,rng=Math.random,count=3){
  a=a.slice();const out=[];while(a.length&&out.length<count)out.push(a.splice(Math.floor(rng()*a.length),1)[0]);return out;
 }
 const drawLeads=rng=>pick(ids,rng,6);
 const recruitPool=r=>{
  const skip=new Set([...r.party.map(p=>p.id),...(Array.isArray(r.excluded)?r.excluded:[])]);
  return ids.filter(x=>!skip.has(x));
 };
 function addMember(r,id){
  const p={id,skills:Array(3).fill(isLate(r)?1:0)};
  repairPartyCells(r);
  p.cell=(heroes[id].reach<2?[17,16,18,15,19]:[26,28,22,25,29]).find(c=>isAllyCell(c)&&!r.party.some(q=>q.cell===c))
   ??nearestFree(heroes[id].reach<2?17:26,true,new Set(r.party.map(q=>q.cell)));
  p.hp=maxHP(r,p);r.party.push(p);
 }
 function startSquad(lead,members,offer=[]){
  const unique=[...new Set((members||[]).filter(id=>heroes[id]))];
  if(!heroes[lead]||unique.length!==3||!unique.includes(lead))return null;
  if(Array.isArray(offer)&&offer.length&&!unique.every(id=>offer.includes(id)))return null;
  const excluded=Array.isArray(offer)?offer.filter(id=>heroes[id]&&!unique.includes(id)):[];
  const r=run(lead,excluded);
  for(const id of [lead,...unique.filter(id=>id!==lead)])addMember(r,id);
  r.phase='deploy';r.offer=[];
  return r;
 }
 function join(r,id,rng){
  if(!heroes[id]||r.party.length>=5||r.party.some(p=>p.id===id)||r.phase!=='recruit'||(r.party.length?r.offer.indexOf(id)<0:id!==r.lead))return false;
  addMember(r,id);
  if(r.party.length<3)r.offer=pick(recruitPool(r),rng);
  else{r.phase='deploy';r.offer=[]}return true;
 }
 function place(r,id,cell){
  if(r.phase!=='deploy'||!isAllyCell(cell))return false;
  const p=r.party.find(q=>q.id===id),other=r.party.find(q=>q.cell===cell);
  if(!p)return false;if(other)other.cell=p.cell;p.cell=cell;return true;
 }
 function pool(r){return [{id:'team',skills:r.boost},...r.party].flatMap(p=>p.skills.flatMap((lv,i)=>lv<(p.id==='team'?5:3)?[{id:p.id,i,lv:lv+1}]:[]))}
 function win(r,b,rng){
  if(r.phase!=='deploy'||b.result!=='win'||b.stage!==r.stage)return false;
  r.wins++;
  if(r.stage===stages.length-1){r.party.forEach((p,i)=>{p.hp=Math.ceil(b.units[i].hp)});r.phase='end';r.offer=[];return true}
  r.party.forEach((p,i)=>{const hp=maxHP(r,p);p.hp=Math.min(hp,Math.ceil(b.units[i].hp+.2*hp))});
  r.phase='reward';r.offer=pick(pool(r),rng);return true;
 }
 function choose(r,index,rng){
  if(r.phase!=='reward'||!r.offer[index])return false;
  const {id,i}=r.offer[index],a=id==='team'?r.boost:r.party.find(p=>p.id===id).skills;
  const hp=r.party.map(p=>maxHP(r,p));a[i]++;r.party.forEach((p,j)=>p.hp+=maxHP(r,p)-hp[j]);
  r.offer=[];if(r.wins===stages.length)r.phase='end';
  else{r.stage++;r.phase='deploy';if((r.wins===8&&r.party.length===3)||(r.wins===chapterSize+6&&r.party.length===4)){r.phase='recruit';r.offer=pick(recruitPool(r),rng)}}
  return true;
 }
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),by=f=>(a,b)=>f(a)-f(b),low=by(a=>a.hp/a.max);
 const names=Object.fromEntries(Object.values(enemies.cards).map(q=>[q.id,q.name]));
 const baseRageScale=.5; // Basic contacts and being hit only; flat skill grants are not base gains.
 const attackIntervalScale=1.3,castTime=Object.freeze({basic:.8,skill:1.2,ult:1.8});
 function summarizeFight(b){
  if(!b?.result)return null;
  return {stage:b.stage,result:b.result,time:Math.round(b.time*10)/10,
   rows:b.units.map(u=>({id:u.id,ally:u.ally,alive:u.hp>0,
    damage:u.stats.damage,healing:u.stats.healing,hpLost:u.stats.hpLost,shieldLost:u.stats.shieldLost}))};
 }
 function battle(r,{preview=false}={}){
  repairPartyCells(r);
  const s=r.stage,st=stages[s];
  if(st?.eventType!=='battle')throw new Error('Current stage is not a battle');
  const {n}=st;
  let t=0,result='',units=[],events=[],later=[],action='',cast=0;
  function spawn(id,ally,cell,hp,power,delay,reach,big=false){
   const u={id,ally,cell,...pos(cell),key:units.length,stats:{damage:0,healing:0,hpLost:0,shieldLost:0},max:hp,hp,power,delay:delay*attackIntervalScale,reach,big,anthem:0,brace:0,taunt:0,forced:null,shield:0,rage:0,cd:.2,skill:3.5,stun:0,immune:0,marked:0,hits:0,pose:'idle',until:0,skills:[0,0,0]};
   units.push(u);return u;
  }
  for(const p of r.party){
   const h=heroes[p.id],u=spawn(p.id,true,p.cell,maxHP(r,p),h.power*(1+.1*r.boost[1]+(r.lead==='gunslinger'?.12:0)),h.delay*(r.lead==='hunter'?.88:1),h.reach);
   u.hp=p.hp;u.skills=p.skills.slice();
   // Do not read temporary battle resources from saved party data.
   // Opening bonuses are granted afresh only when combat starts, never on the formation screen.
   if(!preview&&r.lead==='paladin')u.shield=.15*u.max;
   if(!preview&&r.lead==='frostmage')u.rage=25;
   if(r.lead==='alchemist')u.skill-=2;
   if(p.id==='frostmage'&&p.skills[0]===3)u.skill=0;
  }
  const occupiedEnemy=new Set(), rng=enemies.seeded(r.enemySeed??101,s);
  const roll=enemies.draw(st,r.party.length,rng);
  const scale=enemies.multiplier(n);
  const lines=[2,4,1,5,3];
  let close=0,far=0;
  for(const card of roll){
   const line=lines[((card.far?far++:close++)+s)%lines.length];
   const cell=nearestFree(deployCells.find(q=>!q.ally&&q.row===line&&q.depth===(card.far?0:1)).id,false,occupiedEnemy);
   occupiedEnemy.add(cell);
   spawn(card.id,false,cell,card.hp*scale,card.power*scale,card.delay,card.reach,card.tier==='boss');
  }
  const alive=side=>units.filter(q=>q.ally===side&&q.hp>0);
  function emit(kind,u,v,amount=0,shieldDelta=0){events.push({kind,u:u.key,v:v.key,amount:Math.round(amount),shieldDelta,delta:kind==='hit'?-amount:['heal','revive','vitals'].includes(kind)?amount:0,action,cast,at:t,src:{x:u.x,y:u.y},dst:{x:v.x,y:v.y}})}
  function boon(kind,u,v,seconds){v[kind]=Math.max(v[kind],t+seconds);emit(kind,u,v)}
  function taunt(u,v){v.forced=u.key;boon('taunt',u,v,3)}
  function gift(u,v,x){rage(v,x);emit('gift',u,v,x)}
  function mark(u,v,until){v.marked=until;emit('mark',u,v)}
  function stun(u,v,until){v.stun=until;emit('stun',u,v)}
  function immune(u,v,until){v.immune=until;emit('ward',u,v)}
  function shield(u,v,x){if(r.lead==='tinkerer'&&v.ally)x*=1.25;v.shield+=x;emit('shield',u,v,x,x)}
  function heal(u,v,x){if(!v||!v.hp)return;let d=Math.min(v.max-v.hp,x*(r.lead==="bard"&&v.ally?1.2:r.lead==="witchdoctor"&&v.ally&&v.hp<v.max*.5?1.35:1));v.hp+=d;u.stats.healing+=d;if(d>=1)emit('heal',u,v,d);else{if(d>0)emit('vitals',u,v,d);if(action==='ult'||!action)emit('blessing',u,v)}}
  function rage(u,a){if(u&&u.hp>0)u.rage=Math.min(100,u.rage+a*(u.ally?1+.1*r.boost[2]:1))}
  function damage(u,v,x,split=false){
   if(!v||!v.hp||v.immune>t)return;
   if(!split&&u.anthem>t)x*=1.25;
   if(v.brace>t&&!split)x*=.7;
   if(v.ally&&!split){
    if(r.lead==='captain')x*=.9;
    const guardian=alive(true).find(q=>q.id==='paladin'&&q.skills[0]===3&&q!==v);
    if(guardian){damage(u,guardian,x*.2,true);x*=.8}
   }
   if(v.id==='captain')x*=(.9-.03*v.skills[0])*(v.skills[0]===3&&v.hp<v.max*.5?.8:1);
   if(v.id==='paladin')x*=.86-.04*v.skills[0];
   if(v.marked>t)x*=1.15;
   if(t>45)x*=1+(t-45)*.2;
   const absorb=Math.min(x,v.shield);v.shield-=absorb;
   const actual=Math.min(x-absorb,v.hp);v.hp-=actual;
   v.stats.hpLost+=actual;v.stats.shieldLost+=absorb;u.stats.damage+=actual+absorb;
   rage(v,9*baseRageScale);emit('hit',u,v,actual,-absorb);
   if(u.id==='warden'&&u.hp>0){
    const leech=actual*(.08+.03*u.skills[0]);heal(u,u,leech);
    if(u.skills[0]===3)heal(u,alive(true).filter(q=>q!==u).sort(low)[0],leech);
   }
  }
  function act(u,v,kind){
   const [p,m,z]=u.skills,id=u.id,foes=()=>alive(!u.ally),team=()=>alive(u.ally),weak=()=>team().sort(low)[0];
   const power=u.power*(u.ally&&r.lead==='ember'&&kind!=='basic'?1.2:1);
   function hit(q,mult){
    if(!q)return;
    let x=power*mult;
    if(id==='gunslinger'&&(q.hp>q.max*.5||p===3))x*=1.2+.06*p;
    if(u.ally&&r.lead==='warden'&&q.hp<q.max*.5)x*=1.25;
    if(u.ally&&r.lead==='axeman'&&q.marked>t)x*=1.3;
    if(u.ally&&r.lead==='swordsman'&&kind==='basic'&&u.hits===1)x*=2;
    if(id==='swordsman')x*=1+Math.min(5,u.hits)*(.03+.01*p);
    if(u.ally&&r.lead==='stormcaller'&&q.stun>t)x*=1.25;
    const before=q.hp;
    damage(u,q,x);
    if(u.ally&&r.lead==='blossom'&&q.marked>t)heal(u,u,(before-q.hp)*.12);
    return before-q.hp;
   }
   const area=(a,k)=>foes().filter(q=>gap(q,a)<1.6).forEach(q=>hit(q,k));
   u.pose=kind==='ult'?'ult':'attack';u.until=t+castTime[kind];u.cd=Math.max(u.delay,castTime[kind]);
   action=kind;cast++;emit(kind,u,v);
   if(!u.ally){
    const card=enemies.cards[id];
    function effect(m){
     const stop=q=>{if(q.hp)stun(u,q,Math.max(q.stun,t+m.seconds))};
     switch(m.kind){
      case 'hit':hit(v,m.value);break;
      case 'weak':hit(foes().sort(low)[0],m.value);break;
      case 'mark':if(m.value)hit(v,m.value);if(v.hp)mark(u,v,Math.max(v.marked,t+m.seconds));break;
      case 'stun':hit(v,m.value);stop(v);break;
      case 'all':foes().forEach(q=>hit(q,m.value));break;
      case 'allstun':foes().forEach(q=>{hit(q,m.value);stop(q)});break;
      case 'area':foes().filter(q=>gap(q,v)<m.seconds).sort(by(q=>gap(q,v))).slice(0,m.count).forEach(q=>hit(q,m.value));break;
      case 'shield':shield(u,u,u.max*m.value);break;
      case 'heal':team().sort(low).slice(0,m.count).forEach(q=>heal(u,q,power*m.value));break;
      case 'selfheal':heal(u,u,power*m.value);break;
      case 'anthem':team().forEach(q=>boon('anthem',u,q,m.seconds));break;
     }
    }
    if(kind==='basic'){
     u.hits++;
     const passive=card.skill.every&&u.hits%card.skill.every===0;
     // Bonus damage is part of the same hit, so it doesn't double the target's rage gain.
     if(passive&&card.skill.kind==='hit')hit(v,1+card.skill.value);
     else{hit(v,1);if(passive)effect(card.skill)}
     rage(u,21*baseRageScale);
    }else if(kind==='skill'){u.skill=6;effect(card.skill)}
    else{u.rage=0;effect(card.ult)}
    return;
   }
   if(kind==='basic'){
    u.hits++;const crit=id==='hunter'&&u.hits%3===0;
    const gust=id==='stormcaller'&&u.hits%3===0;
    const dealt=hit(v,crit?1.6+.2*p:gust?1.55+.15*p:1);
    if(gust&&p===3)stun(u,v,t+1);
    if(id==='alchemist'){const w=team().filter(q=>q!==u).sort(by(q=>q.rage))[0];if(w){gift(u,w,4+2*p);if(p===3)boon('anthem',u,w,1)}}
    if(id==='blossom'){mark(u,v,Math.max(v.marked,t+1+.4*p));if(p===3)heal(u,weak(),power*.4)}
    if(id==='witchdoctor')team().sort(low).slice(0,p===3?2:1).forEach(q=>heal(u,q,dealt*(.35+.1*p)));
    if(id==='tinkerer'&&u.hits%2===0){const w=weak(),x=power*(.6+.15*p);shield(u,w,x);if(p===3&&w!==u)shield(u,u,x)}
    if(crit&&p===3)stun(u,v,t+1);
    if(u.ally&&r.lead==='druid')heal(u,u,.02*u.max);
    if(id==='axeman')(p===3?foes().filter(q=>gap(q,v)<1.6):[v]).forEach(q=>mark(u,q,Math.max(q.marked,t+1+.3*p)));
    if(id==='swordsman'&&p===3&&u.hits>=5)rage(u,6);
    if(id==='druid'){const x=power*(.25+.08*p);shield(u,u,x);const w=team().filter(q=>q!==u).sort(low)[0];if(p===3&&w)shield(u,w,x)}
    rage(u,21*baseRageScale+(id==='ember'?3+2*p:0));
    if(id==='ember'&&p===3){const q=team().filter(q=>q!==u).sort(by(q=>q.rage))[0];if(q){rage(q,8);emit('gift',u,q)}}
    if(id==='bard'&&u.hits%2===0){const w=weak();heal(u,w,power*(.6+.15*p));if(p===3)gift(u,w,12)}
    if(id==='nightwatch'&&u.hits%3===0){shield(u,u,u.max*(.07+.02*p));if(p===3)stun(u,v,t+1)}
    if(id==='cleric')(p===3?team():[weak()]).forEach(q=>heal(u,q,power*(.22+.06*p)));
   }else if(kind==='skill'){
    u.skill=id==='frostmage'?5.5-.4*p:6;
    switch(id){
     case 'alchemist':hit(v,1.35);(m===3?foes().filter(q=>gap(v,q)<1.6):[v]).forEach(q=>stun(u,q,Math.max(q.stun,t+1+.3*m)));break;
     case 'blossom':{const w=foes().sort(low).pop();hit(w,1.4+.3*m);(m===3?foes():[w]).forEach(q=>mark(u,q,Math.max(q.marked,t+4)));break}
     case 'witchdoctor':{const w=foes().sort(by(q=>-q.rage))[0];hit(w,1.3+.25*m);stun(u,w,Math.max(w.stun,t+1.5));if(m===3){w.rage=0;emit('drain',u,w)}break}
     case 'tinkerer':{hit(v,1.45+.3*m);stun(u,v,Math.max(v.stun,t+1.2));if(m===3){const w=foes().filter(q=>q!==v).sort(by(q=>-q.power))[0];if(w)stun(u,w,Math.max(w.stun,t+1.2))}break}
     case 'stormcaller':foes().filter(q=>gap(v,q)<1.6).forEach(q=>{hit(q,1.2+.25*m);stun(u,q,Math.max(q.stun,t+.8));if(m===3){q.rage=0;emit('drain',u,q)}});break;
     case 'bard':{const target=team().filter(q=>q!==u).sort(by(q=>-q.power))[0]||u;(m===3?team():[target]).forEach(q=>boon('anthem',u,q,3+.5*m));break}
     case 'nightwatch':hit(v,1.45+.25*m);(m===3?foes():[v]).forEach(q=>taunt(u,q));break;
     case 'captain':(m===3?foes().filter(q=>gap(q,v)<1.6):[v]).forEach(q=>{hit(q,1.5+.3*m);stun(u,q,t+1.5)});break;
     case 'axeman':hit(v,1.7+.3*m);if(m===3){mark(u,v,t+6);stun(u,v,t+2)}break;
     case 'swordsman':hit(v,1.9+.35*m);if(m===3)hit(v,1.9+.35*m);break;
     case 'druid':hit(v,1.3+.25*m);(m===3?foes().filter(q=>gap(q,v)<1.6):[v]).forEach(q=>stun(u,q,t+1.5));break;
     case 'warden':hit(foes().sort(by(q=>q.hp))[0],1.7+.3*m);if(m===3)immune(u,u,t+2);break;
     case 'hunter':hit(v,1.8+.3*m);if(m===3)hit(foes().find(q=>q!==v),1.8+.3*m);break;
     case 'ember':area(v,1.35+.25*m);if(m===3){const w=foes().find(q=>q!==v);if(w)area(w,1.35+.25*m)}break;
     case 'paladin':(m===3?foes().filter(q=>gap(q,v)<1.6):[v]).forEach(q=>{hit(q,1.4+.25*m);stun(u,q,t+1)});break;
     case 'gunslinger':hit(v,1.6+.3*m);(m===3?foes():[v]).forEach(q=>mark(u,q,t+4));break;
     case 'frostmage':foes().sort(by(q=>-q.power)).slice(0,m===3?2:1).forEach(q=>{hit(q,1.5+.25*m);stun(u,q,t+1.5)});break;
     case 'cleric':{const w=weak(),x=power*(2+.35*m);heal(u,w,x);if(m===3)shield(u,w,x);break}
    }
   }else{
    u.rage=0;
    switch(id){
     case 'alchemist':team().forEach(q=>{gift(u,q,18+5*z);boon('anthem',u,q,3)});if(z===3)foes().forEach(q=>stun(u,q,Math.max(q.stun,t+1)));break;
     case 'blossom':foes().forEach(q=>mark(u,q,Math.max(q.marked,t+5)));team().forEach(q=>heal(u,q,power*(1.55+.3*z)));if(z===3){const w=weak();heal(u,w,w.max*.2)}break;
     case 'witchdoctor':team().sort(low).slice(0,2).forEach(q=>heal(u,q,power*(2.6+.45*z)));foes().sort(by(q=>-q.rage)).slice(0,z===3?Infinity:1).forEach(q=>stun(u,q,Math.max(q.stun,t+2)));break;
     case 'tinkerer':team().forEach(q=>{shield(u,q,power*(1.65+.35*z));if(z===3)boon('brace',u,q,3)});break;
     case 'stormcaller':foes().forEach(q=>{hit(q,1.7+.35*z);stun(u,q,Math.max(q.stun,t+1))});if(z===3)hit(foes().sort(by(q=>-q.power))[0],1.8);break;
     case 'bard':team().forEach(q=>{heal(u,q,power*(1.35+.3*z));boon('anthem',u,q,4);if(z===3)gift(u,q,25)});break;
     case 'nightwatch':foes().filter(q=>gap(q,u)<2).forEach(q=>{hit(q,1.7+.3*z);stun(u,q,t+2)});if(z===3)shield(u,u,.25*u.max);break;
     case 'captain':team().forEach(q=>boon('brace',u,q,3+.5*z));if(z===3)foes().forEach(q=>stun(u,q,t+1));break;
     case 'axeman':area(v,2.4+.45*z);if(z===3)shield(u,u,.3*u.max);break;
     case 'swordsman':hit(v,4.2+.6*z);if(z===3&&!v.hp)rage(u,75);break;
     case 'druid':team().forEach(q=>emit('bloom',u,q));for(let i=1;i<=4;i++)later.push({at:t+i,run:()=>team().forEach(q=>{const x=power*(.6+.1*z);heal(u,q,x);if(z===3)shield(u,q,x)})});break;
     case 'warden':{const w=foes().sort(low)[0];hit(w,3.8+.6*z);if(z===3&&!w.hp)hit(foes().sort(low)[0],3.8+.6*z);break}
     case 'hunter':for(let i=0;i<4;i++){const w=foes()[0];if(!w)break;hit(w,.95+.15*z);if(z===3)foes().filter(q=>q!==w&&gap(q,w)<1.6).forEach(q=>hit(q,.7))}break;
     case 'ember':foes().forEach(q=>hit(q,2+.35*z));if(z===3)later.push({at:t+2,run:()=>foes().forEach(q=>hit(q,1))});break;
     case 'paladin':team().forEach(q=>{shield(u,q,q.max*(.18+.04*z));if(z===3)immune(u,q,t+2)});break;
     case 'gunslinger':for(let i=3;i>0;i--){const w=v.hp?v:foes()[0];if(!w)break;hit(w,1.45+.2*z);if(z===3&&!w.hp)i++}break;
     case 'frostmage':foes().forEach(q=>{hit(q,1.3+.25*z);stun(u,q,t+1.5);if(z===3){q.rage=0;emit('drain',u,q)}});break;
     case 'cleric':{team().forEach(q=>heal(u,q,power*(1.85+.35*z)));const dead=units.find(q=>q.ally&&!q.hp);if(z===3&&dead){dead.hp=.4*dead.max;u.stats.healing+=dead.hp;emit('revive',u,dead,dead.hp)}break}
    }
   }
  }
  function step(dt=.05){
   if(result)return;events.length=0;t+=dt;
   later=later.filter(e=>{if(e.at>t)return true;e.run();return false});
   for(const u of units){
    if(t>=u.until-1e-7)u.pose='idle';
    u.cd-=dt;u.skill-=dt;u.walk=false;
    if(!u.hp||u.stun>t)continue;
    const forced=units[u.forced];
    if(u.taunt>t&&!forced?.hp)u.taunt=0;
    const v=u.taunt>t?forced:alive(!u.ally).sort(by(q=>gap(u,q)))[0];if(!v)continue;
    const d=gap(u,v);
    if(d>u.reach){
     // Voluntary pursuit must not pull a casting hero after a retreating target.
     // Keep the timers advancing; there is no deferred travel to catch up later.
     if(u.ally&&u.pose!=='idle')continue;
     const k=Math.min(d-u.reach+.01,dt*(u.reach<2?1.45:1))/d;
     u.x+=(v.x-u.x)*k;u.y+=(v.y-u.y)*k;u.walk=true;
    }else if(u.cd<=0){act(u,v,u.rage>=100?'ult':u.skill<=0&&(u.ally||!enemies.cards[u.id].skill.every)?'skill':'basic');action=''}
    // Check again after act(): overlap separation also moved the caster on
    // the *first* tick. Do not undo explicit ability effects or move other units.
    if(u.ally&&u.pose!=='idle')continue;
    for(const q of units)if(q!==u&&q.hp){
     const a=gap(u,q);if(a<.74){
      const k=(.74-a)*.3/(a||1);u.x+=(a?u.x-q.x:u.key>q.key?1:-1)*k;u.y+=(u.y-q.y)*k;
     }
    }
    constrainArena(u);
   }
   if(!alive(false).length)result='win';else if(!alive(true).length||t>=90)result='loss';
  }
  return {stage:s,units,step,events,get time(){return t},get result(){return result}};
 }
 return {enemies,chapterSize,attackIntervalScale,castTime,drawLeads,startSquad,recruitPool,summarizeFight,migrate,isLate,heroes,ids,chapters,names,team,tracks,stages,run,join,place,pool,battle,win,choose,maxHP,pos,cells,isAllyCell,insideArena,arena};
})();
if(typeof module!=='undefined')module.exports=Paper;
