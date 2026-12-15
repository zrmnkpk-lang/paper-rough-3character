/* Shared deterministic rules. Board cells are numbered row-major from the far edge. */
const Paper = (() => {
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
 const ids=Object.keys(heroes),chapters=['宫外林地','宫城石板广场','烬冠王庭'],team=['生命','伤害','回怒'],tracks=['被动','小技能','大招'];
 const stages=chapters.flatMap((name,ch)=>Array.from({length:ch?9:11},(_,i)=>({name,ch,n:i+1,boss:i===(ch?8:10)})));
 // Keep existing indices 0–29 stable for saved runs. Extra cells extend the actual movement bounds.
 const cells=[];
 const addCell=(row,depth)=>cells.push(Object.freeze({
  id:cells.length,row,depth,ally:depth>=3,col:7-(depth+1),
  x:row+((depth&1)*.5),y:depth*.87
 }));
 for(let depth=0;depth<6;depth++)for(let row=0;row<5;row++)addCell(row,depth);
 for(const depth of [-1,6])for(let row=0;row<5;row++)addCell(row,depth);
 for(let depth=-1;depth<=6;depth++)addCell(5,depth);
 Object.freeze(cells);
 const isAllyCell=i=>Number.isInteger(i)&&cells[i]?.ally===true;
 const pos=i=>({x:cells[i].x,y:cells[i].y});
 const arena=Object.freeze({x0:0,x1:5.5,y0:-.87,y1:6*.87});
 function run(lead){return {lead,party:[],boost:[0,0,0],stage:0,phase:'recruit',offer:[],wins:0};}
 const maxHP=(r,p)=>Math.round(heroes[p.id].hp*(1+r.boost[0]*.1+(r.lead==='cleric'?.12:0)));
 function pick(a,rng=Math.random){
  a=a.slice();const out=[];while(a.length&&out.length<3)out.push(a.splice(Math.floor(rng()*a.length),1)[0]);return out;
 }
 function join(r,id,rng){
  if(!heroes[id]||r.party.length>=5||r.party.some(p=>p.id===id)||r.phase!=='recruit'||(r.party.length?r.offer.indexOf(id)<0:id!==r.lead))return false;
  const p={id,skills:Array(3).fill(r.wins===16?2:0)};
  p.cell=(heroes[id].reach<2?[17,16,18,15,19]:[26,28,22,25,29]).find(c=>!r.party.some(q=>q.cell===c));
  p.hp=maxHP(r,p);r.party.push(p);
  if(r.party.length<3)r.offer=pick(ids.filter(x=>!r.party.some(q=>q.id===x)),rng);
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
  r.party.forEach((p,i)=>{const hp=maxHP(r,p);p.hp=Math.min(hp,Math.ceil(b.units[i].hp+.2*hp))});
  r.wins++;r.phase='reward';r.offer=pick(pool(r),rng);return true;
 }
 function choose(r,index,rng){
  if(r.phase!=='reward'||!r.offer[index])return false;
  const {id,i}=r.offer[index],a=id==='team'?r.boost:r.party.find(p=>p.id===id).skills;
  const hp=r.party.map(p=>maxHP(r,p));a[i]++;r.party.forEach((p,j)=>p.hp+=maxHP(r,p)-hp[j]);
  r.offer=[];if(r.wins===29)r.phase='end';
  else{r.stage++;r.phase='deploy';if([6,16].includes(r.wins)){r.phase='recruit';r.offer=pick(ids.filter(x=>!r.party.some(p=>p.id===x)),rng)}}
  return true;
 }
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),by=f=>(a,b)=>f(a)-f(b),low=by(a=>a.hp/a.max);
 const names={knight:'铁卫',archer:'巡弓',hound:'暗犬',wraith:'幽影',lancer:'长卫',seer:'缄默者',boss:'暮月主教',regent:'辉日摄政王',bastion:'城门卫长',moth:'夜蛾'};
 function battle(r){
  const {ch,n,boss}=stages[r.stage],s=r.stage;
  let t=0,result='',units=[],events=[],later=[];
  function spawn(id,ally,cell,hp,power,delay,reach,big=false){
   const u={id,ally,cell,...pos(cell),key:units.length,max:hp,hp,power,delay,reach,big,shield:0,rage:0,cd:.2,skill:3.5,stun:0,immune:0,marked:0,hits:0,pose:'idle',until:0,skills:[0,0,0]};
   units.push(u);return u;
  }
  for(const p of r.party){
   const h=heroes[p.id],u=spawn(p.id,true,p.cell,maxHP(r,p),h.power*(1+.1*r.boost[1]+(r.lead==='gunslinger'?.12:0)),h.delay*(r.lead==='hunter'?.88:1),h.reach);
   u.hp=p.hp;u.skills=p.skills.slice();if(r.lead==='paladin')u.shield=.15*u.max;if(r.lead==='frostmage')u.rage=25;
   if(p.id==='frostmage'&&p.skills[0]===3)u.skill=0;
  }
  const count=boss?3+ch:s<2?2:s<6?3:s<16?4:5;
  const waves=['hound','knight','archer','lancer','wraith','seer','moth'];
  for(let i=0;i<count;i++){
   const big=boss&&i===0,id=big?['boss','bastion','regent'][ch]:waves[(s*3+i*2+ch)%Math.min(3+ch*2,7)];
   const far=['archer','seer','moth','boss','regent'].includes(id);
   const cell=[[11,13,2,5,9],[12,6,8,1,3],[7,11,13,0,4]][(s+1)%3][i];
   spawn(id,false,cell,(255+13.8*s)*(big?2.7:far?.83:1),(14+.72*s)*(big?1.55:1),id==='hound'?.95:1.25,far?3.55:1.15,big);
  }
  const alive=side=>units.filter(q=>q.ally===side&&q.hp>0);
  function emit(kind,u,v,amount=0){events.push({kind,u:u.key,v:v.key,amount:Math.round(amount)})}
  function heal(u,v,x){if(!v||!v.hp)return;let d=Math.min(v.max-v.hp,x);v.hp+=d;if(d>=1)emit('heal',u,v,d)}
  function rage(u,a){if(u&&u.hp>0)u.rage=Math.min(100,u.rage+a*(u.ally?1+.1*r.boost[2]:1))}
  function damage(u,v,x,split=false){
   if(!v||!v.hp||v.immune>t)return;
   if(v.ally&&!split){
    const guardian=alive(true).find(q=>q.id==='paladin'&&q.skills[0]===3&&q!==v);
    if(guardian){damage(u,guardian,x*.2,true);x*=.8}
   }
   if(v.id==='paladin')x*=.86-.04*v.skills[0];
   if(v.marked>t)x*=1.15;
   if(t>45)x*=1+(t-45)*.2;
   const absorb=Math.min(x,v.shield);v.shield-=absorb;
   const actual=Math.min(x-absorb,v.hp);v.hp-=actual;
   rage(v,9);emit('hit',u,v,actual);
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
    damage(u,q,x);
   }
   const area=(a,k)=>foes().filter(q=>gap(q,a)<1.6).forEach(q=>hit(q,k));
   u.pose=kind==='ult'?'ult':'attack';u.until=t+(kind==='ult'?.72:.32);u.cd=u.delay;
   emit(kind,u,v);
   if(kind==='basic'){
    u.hits++;const crit=id==='hunter'&&u.hits%3===0;
    hit(v,crit?1.6+.2*p:1);if(crit&&p===3)v.stun=t+1;
    if(u.ally&&r.lead==='druid')heal(u,u,.02*u.max);
    if(id==='axeman')(p===3?foes().filter(q=>gap(q,v)<1.6):[v]).forEach(q=>q.marked=Math.max(q.marked,t+1+.3*p));
    if(id==='swordsman'&&p===3&&u.hits>=5)rage(u,6);
    if(id==='druid'){const x=power*(.25+.08*p);u.shield+=x;const w=team().filter(q=>q!==u).sort(low)[0];if(p===3&&w)w.shield+=x}
    rage(u,21+(id==='ember'?3+2*p:0));
    if(id==='ember'&&p===3)rage(team().filter(q=>q!==u).sort(by(q=>q.rage))[0],8);
    if(id==='cleric')(p===3?team():[weak()]).forEach(q=>heal(u,q,power*(.22+.06*p)));
   }else if(kind==='skill'){
    u.skill=id==='frostmage'?5.5-.4*p:6;
    switch(id){
     case 'axeman':hit(v,1.7+.3*m);if(m===3){v.marked=t+6;v.stun=t+2}break;
     case 'swordsman':hit(v,1.9+.35*m);if(m===3)hit(v,1.9+.35*m);break;
     case 'druid':hit(v,1.3+.25*m);(m===3?foes().filter(q=>gap(q,v)<1.6):[v]).forEach(q=>q.stun=t+1.5);break;
     case 'warden':hit(foes().sort(by(q=>q.hp))[0],1.7+.3*m);if(m===3)u.immune=t+2;break;
     case 'hunter':hit(v,1.8+.3*m);if(m===3)hit(foes().find(q=>q!==v),1.8+.3*m);break;
     case 'ember':area(v,1.35+.25*m);if(m===3){const w=foes().find(q=>q!==v);if(w)area(w,1.35+.25*m)}break;
     case 'paladin':(m===3?foes().filter(q=>gap(q,v)<1.6):[v]).forEach(q=>{hit(q,1.4+.25*m);q.stun=t+1});break;
     case 'gunslinger':hit(v,1.6+.3*m);(m===3?foes():[v]).forEach(q=>q.marked=t+4);break;
     case 'frostmage':foes().sort(by(q=>-q.power)).slice(0,m===3?2:1).forEach(q=>{hit(q,1.5+.25*m);q.stun=t+1.5});break;
     case 'cleric':{const w=weak(),x=power*(2+.35*m);heal(u,w,x);if(m===3)w.shield+=x;break}
    }
   }else{
    u.rage=0;
    if(!u.ally){if(u.big)foes().forEach(q=>hit(q,1.45));else hit(v,1.7);return}
    switch(id){
     case 'axeman':area(v,2.4+.45*z);if(z===3)u.shield+=.3*u.max;break;
     case 'swordsman':hit(v,4.2+.6*z);if(z===3&&!v.hp)rage(u,75);break;
     case 'druid':for(let i=1;i<=4;i++)later.push({at:t+i,run:()=>team().forEach(q=>{const x=power*(.6+.1*z);heal(u,q,x);if(z===3)q.shield+=x})});break;
     case 'warden':{const w=foes().sort(low)[0];hit(w,3.8+.6*z);if(z===3&&!w.hp)hit(foes().sort(low)[0],3.8+.6*z);break}
     case 'hunter':for(let i=0;i<4;i++){const w=foes()[0];if(!w)break;hit(w,.95+.15*z);if(z===3)foes().filter(q=>q!==w&&gap(q,w)<1.6).forEach(q=>hit(q,.7))}break;
     case 'ember':foes().forEach(q=>hit(q,2+.35*z));if(z===3)later.push({at:t+2,run:()=>foes().forEach(q=>hit(q,1))});break;
     case 'paladin':team().forEach(q=>{q.shield+=q.max*(.18+.04*z);if(z===3)q.immune=t+2});break;
     case 'gunslinger':for(let i=3;i>0;i--){const w=v.hp?v:foes()[0];if(!w)break;hit(w,1.45+.2*z);if(z===3&&!w.hp)i++}break;
     case 'frostmage':foes().forEach(q=>{hit(q,1.3+.25*z);q.stun=t+1.5;if(z===3)q.rage=0});break;
     case 'cleric':{team().forEach(q=>heal(u,q,power*(1.85+.35*z)));const dead=units.find(q=>q.ally&&!q.hp);if(z===3&&dead){dead.hp=.4*dead.max;emit('heal',u,dead,dead.hp)}break}
    }
   }
  }
  function step(dt=.05){
   if(result)return;events.length=0;t+=dt;
   later=later.filter(e=>{if(e.at>t)return true;e.run();return false});
   for(const u of units){
    if(t>=u.until)u.pose='idle';
    u.cd-=dt;u.skill-=dt;u.walk=false;
    if(!u.hp||u.stun>t)continue;
    const v=alive(!u.ally).sort(by(q=>gap(u,q)))[0];if(!v)continue;
    const d=gap(u,v);
    if(d>u.reach){
     const k=Math.min(d-u.reach+.01,dt*(u.reach<2?1.45:1))/d;
     u.x+=(v.x-u.x)*k;u.y+=(v.y-u.y)*k;u.walk=true;
    }else if(u.cd<=0)act(u,v,u.rage>=100?'ult':u.ally&&u.skill<=0?'skill':'basic');
    for(const q of units)if(q!==u&&q.hp){
     const a=gap(u,q);if(a<.74){
      const k=(.74-a)*.3/(a||1);u.x+=(a?u.x-q.x:u.key>q.key?1:-1)*k;u.y+=(u.y-q.y)*k;
     }
    }
    u.x=Math.max(arena.x0,Math.min(arena.x1,u.x));u.y=Math.max(arena.y0,Math.min(arena.y1,u.y));
   }
   if(!alive(false).length)result='win';else if(!alive(true).length||t>=90)result='loss';
  }
  return {stage:s,units,step,events,get time(){return t},get result(){return result}};
 }
 return {heroes,ids,chapters,names,team,tracks,stages,run,join,place,pool,battle,win,choose,maxHP,pos,cells,isAllyCell,arena};
})();
if(typeof module!=='undefined')module.exports=Paper;
