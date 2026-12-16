'use strict';
const P=Paper,A=document.querySelector('#app'),D=document.querySelector('#help');
const key='paper-dawn/party-v1',drawKey=key+'/lead-offer',H=P.heroes;
let leadOffer=[];
function rollLeads(){leadOffer=P.drawLeads();selected=leadOffer[0];try{localStorage.setItem(drawKey,JSON.stringify(leadOffer))}catch{}}
const bodySize=PaperSize;
const enemyScaleVars=Object.entries(P.enemies.bodyRatios(bodySize.paladin,bodySize.blossom)).map(([k,v])=>'--enemy-'+k+':'+v).join(';');
const skillNames=(u,k)=>u.ally?H[u.id].moves[k==='ult'?2:1][0]:P.enemies.cards[u.id][k].title;

const enemyArt=u=>P.enemies.cards[u.id].art;
const enemyURL=u=>P.enemies.sprite(P.enemies.cards[u.id]);
const figureStyle=id=>'--hero-size:'+(bodySize[id]||1)+(id==='blossom'?';--hover-lift:6cqh':'');

let r=null,b=null,selected='warden',speed=1,paused=false,tick=0,last=0,carry=0,drag=null,visited=false;
const art=(id,pose='idle')=>'assets/heroes/'+id+'-'+pose+'.webp?e1';
const PM=PaperMotion;
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)');
// E atlas, four columns and two rows. Last cell is a transparent gutter.
const artSlots=Object.freeze({ready:0,strike:1,idle:2,'skill-cast':3,charge:4,cast:5,settle:6,'skill-ready':0,'skill-settle':6});
const basicSlots=Object.freeze({ready:0,windup:1,strike:2});
function poseSlot(id,pose,type){
 if(type==='basic'&&Object.hasOwn(basicSlots,pose))return basicSlots[pose];
 if(pose==='skill-windup')return id==='ember'?5:4;
 return artSlots[pose];
}
let visual=0,acting=new Map,scheduled=[],present=[],shown=[],endAt=null,strikes=new Map,ultCards=new Map;
const atlas=id=>'assets/heroes/'+id+'-motion.webp?e1';
const basicAtlas=id=>'assets/heroes/'+id+'-basic.webp';
const warmAtlas=(ids,source)=>ids.map(id=>{const img=new Image;img.decoding='async';img.src=source(id);return img});
const preloaded=warmAtlas(Object.keys(PaperSize),atlas);
const basicPreloaded=warmAtlas(Object.keys(PaperSize),basicAtlas);
const img=(id,pose='idle')=>'<img alt="" draggable="false" '+(pose==='idle'?'class="hero-art'+(id==='blossom'?' flying':'')+'" style="'+figureStyle(id)+'" ':'')+'src="'+art(id,pose)+'">';
const btn=(cmd,text,c='')=>'<button type="button" class="'+c+'" data-cmd="'+cmd+'">'+text+'</button>';
function save(){try{if(r)localStorage.setItem(key,JSON.stringify(r));else localStorage.removeItem(key)}catch{}}
try{let a=JSON.parse(localStorage.getItem(key));if(a&&P.migrate)a=P.migrate(a);if(a&&H[a.lead]&&a.party.every(p=>H[p.id])&&P.stages[a.stage]){r=a;selected=r.lead}}catch{}
if(!r){try{leadOffer=JSON.parse(localStorage.getItem(drawKey))||[]}catch{}if(!Array.isArray(leadOffer)||new Set(leadOffer).size!==5||leadOffer.length!==5||!leadOffer.every(id=>H[id]))rollLeads();else selected=leadOffer[0]}
const header=(title,subtitle)=>'<header>'+btn('guide','玩法','plain')+'<div><small>'+subtitle+'</small><h2>'+title+'</h2></div>'+btn('reset','重开','plain')+'</header>';
A.addEventListener('error',e=>{
 const el=e.target,src=el.dataset?.fallback;if(!src)return;
 delete el.dataset.fallback;el.src=src;
},true);
const paperCard=(id,turn=false)=>turn?PaperPortrait.battle(id):'<span class="card-face">'+PaperPortrait.miniature(id)+'</span>';
const bookmark=(id,cmd,meta='',c='')=>'<button data-cmd="'+cmd+':'+id+'" data-hero="'+id+'" class="bookmark '+c+'" aria-label="'+H[id].title+'">'+paperCard(id,cmd==='slot')+meta+'</button>';
function info(id,skills=[0,0,0]){
 const h=H[id];return '<small>'+h.role+'</small><h1>'+h.title+'</h1><h3>'+h.name+'</h3><p class="leader">主将 · '+h.leader+'</p><p>普攻 · '+h.basic+'　单体伤害</p>'+h.moves.map(([title,desc,final],i)=>'<details><summary>'+P.tracks[i]+' · '+title+(skills[i]?'　Lv.'+skills[i]:'')+'</summary><p>'+desc+'。<br>Ⅲ · '+final+'</p></details>').join('');
}
function book(){
 A.innerHTML='<section class="book">'+header('折昼残章','同 行 之 书　 /　五 选 一　·　选 择 主 将')+'<div class="spread"><article>'+info(selected)+'</article><figure>'+img(selected)+'</figure></div><nav class="shelf">'+leadOffer.map(id=>bookmark(id,'select','<span class="hero-tag">'+H[id].title+'</span>',selected===id?'chosen':'')).join('')+'</nav>'+btn('start','以'+H[selected].title+'为主将　›','gold')+'</section>';
}
function cards(){
 const recruit=r.phase==='recruit',late=P.isLate?P.isLate(r):r.wins===16,st=P.stages[r.stage];
 A.innerHTML='<section class="cards">'+header(recruit?'招募同行者':'拾取残页',recruit?'队 伍　'+r.party.length+' / 5':'胜 利　·　'+st.name+' '+(st.boss?'首领':st.n))+'<p>'+(recruit?(late?'新伙伴的三条专属成长均从 Lv.1 起步':'从三位英雄中选择一位加入队伍'):'全队恢复最大生命的 20%　·　选择一份赐福')+'</p>'+(!recruit?reportStrip():'')+'<div class="picks">'+r.offer.map((o,i)=>{
  if(recruit){const h=H[o];return btn('join:'+o,img(o)+'<aside><small>'+h.role+'</small><h2>'+h.title+'</h2><p>'+h.name+'</p><b>'+h.moves[2][0]+'</b></aside>','pick')}
  const {id,i:j,lv}=o,team=id==='team',m=team?null:H[id].moves[j];
  return btn('choose:'+i,(team?'<img alt="" src="assets/'+['lantern','sunpillar','moth'][j]+'.webp">':img(id))+'<aside><small>'+(team?'全队 · '+P.team[j]:H[id].title+' · '+P.tracks[j])+'</small><h2>'+(team?['长明灯','日之锋','蝶之舞'][j]:m[0])+'</h2><b>Lv.'+lv+' / '+(team?5:3)+'</b><p>'+(team?['最大生命','伤害','攻击和受伤获得的怒气'][j]+' +10%（累计 +'+lv*10+'%）':lv===3?'质变 · '+m[2]:m[1])+'</p></aside>','pick'+(!team&&lv===3?' rare':''));
 }).join('')+'</div><footer>'+(recruit?'已同行　'+r.party.map(p=>H[p.id].title).join(' · '):'已过 '+r.wins+' / '+P.stages.length+' 关')+'</footer></section>';
}
// Pointed hexagons: one tile per column, three quarters of a tile per row.
const TILE_HEIGHT=20.8,ROW_STEP=TILE_HEIGHT*.75,FIELD_CENTER=87.8;
const xy=u=>[50+(2.5-u.y)*11.4,FIELD_CENTER+(u.x/.87-3)*ROW_STEP];
const depth=u=>Math.round(10+u.x*10);
const unitLoc=u=>{const [x]=xy(u);return loc(u)+';z-index:'+depth(u)+';--sprite-safe:'+Math.max(12,2*Math.min(x,100-x)-1)+'cqw'+(u.ally?';'+figureStyle(u.id):';--board-from-center:'+(x-50)+'cqw')};
const loc=u=>{let [x,y]=xy(u);return 'left:'+x+'%;top:'+y+'%'};
const shieldMeter=u=>'<span class="meter shield-meter" '+(u.shield>0?'':'hidden ')+'role="meter" aria-label="护盾" aria-valuemin="0" aria-valuemax="'+Math.max(1,Math.ceil(u.shield))+'" aria-valuenow="'+Math.ceil(u.shield)+'"><i style="width:'+(u.shield>0?100:0)+'%"></i></span>';
const meter=(cls,value)=>'<span class="meter '+cls+'"><i style="width:'+value+'%"></i></span>';
function scenery(ch){
 if(ch!==1&&ch!==2)return '';
 const theme=ch===1?'city':'palace';
 return '<div class="stage-props" aria-hidden="true">'+['left','right'].map(side=>
  '<img class="prop prop-'+side+'" src="assets/scenery/'+theme+'-'+side+'.webp" alt="" draggable="false" decoding="async">').join('')+'</div>';
}
function field(fight=false){
 const st=P.stages[r.stage];b=P.battle(r,{preview:!fight});paused=false;
 visual=0;acting.clear();strikes.clear();ultCards.clear();scheduled=[];present=[];shown=b.units.map(u=>({...u,shieldPeak:u.shield}));endAt=null;
 if(!r.party.some(p=>p.id===selected))selected=r.lead;
 const cells=P.cells.map(c=>{
  const side=c.neutral?'neutral':c.ally?'ally':'enemy';
  const name=c.neutral?'中立地块，不可布阵':(c.ally?'我方':'敌方')+'第'+c.row+'排第'+(1+c.col%4)+'列';
  return '<button class="cell '+side+'" data-cmd="cell:'+c.id+'" data-cell="'+c.id+'" aria-label="'+name+'" style="'+loc(c)+';height:'+TILE_HEIGHT+'%" '+(side==='ally'?'':'disabled')+'></button>';
 }).join('');
 A.innerHTML='<section class="scene ch'+st.ch+(fight?' battle':'')+'">'+header(st.name,'第'+['一','二','三'][st.ch]+'章　·　第 '+st.n+' / '+P.stages.filter(x=>x.ch===st.ch).length+' 关'+(st.boss?'　·　首领战':''))+
 '<div class="world"><div class="plate"></div><div class="board" style="'+enemyScaleVars+'">'+(fight?'':cells+'<div class="line"></div><div class="side-label ally-label">我方</div><div class="side-label foe-label">敌方</div>')+
 b.units.map(u=>'<div id="u'+u.key+'" class="unit '+(u.ally?'friend':'foe')+(u.big?' giant':'')+(u.ally&&u.id==='blossom'?' airborne':'')+'" data-hero="'+u.id+'"'+(u.ally?'':' data-enemy-art="'+enemyArt(u)+'" data-size="'+P.enemies.bodyClass(P.enemies.cards[u.id])+'" data-tier="'+P.enemies.cards[u.id].tier+'"')+' style="'+unitLoc(u)+'"><div class="actor"><img draggable="false" alt="'+(u.ally?H[u.id].title:P.names[u.id])+'" src="'+(u.ally?art(u.id):enemyURL(u))+'"></div>'+meter('life',u.hp/u.max*100)+shieldMeter(u)+(u.ally?'':meter('enemy-rage',u.rage))+'<em></em></div>').join('')+
 '</div>'+scenery(st.ch)+'</div><div class="tray"><div class="controls">'+(fight?btn('pause','暂停','plain')+'<strong id="time">0:00</strong>'+btn('speed','×'+speed,'plain'):'<span id="hint"></span>'+(reports().length?btn('report','战报','plain'):'')+btn('fight','开始战斗','gold'))+'</div><nav class="roster">'+r.party.map((p,i)=>bookmark(p.id,'slot','<b>'+H[p.id].title+'</b>'+meter('life',p.hp/P.maxHP(r,p)*100)+meter('rage',b.units[i].rage)+'<small>'+Math.round(b.units[i].rage)+'</small>',(i===0?'lead ':'')+'slot')).join('')+Array.from({length:5-r.party.length},()=>'<div class="empty">◇</div>').join('')+'</nav></div></section>';
 if(fight){last=performance.now();carry=0;tick=requestAnimationFrame(loop)}
 else highlight();
}
function highlight(){
 const p=r.party.find(q=>q.id===selected);
 document.querySelectorAll('.slot').forEach(el=>el.classList.toggle('chosen',el.dataset.hero===selected));
 document.querySelectorAll('.cell').forEach(el=>el.classList.toggle('here',+el.dataset.cell===p.cell));
 document.getElementById('hint').textContent=H[selected].title+' · 拖动书签或点选左侧绿格';
}
const stageViews=Object.freeze({battle:field});
function showStage(active=false){
 const type=P.stages[r.stage].eventType;
 const view=stageViews[type];
 if(!view)throw new Error('Unsupported stage event: '+type);
 view(active);
}
function render(){
 cancelAnimationFrame(tick);b=null;paused=false;save();
 if(!r)book();else if(r.phase==='deploy')showStage();
 else if(r.phase==='end')A.innerHTML='<section class="cards finale"><small>全 三 章　·　'+P.stages.length+' / '+P.stages.length+'</small><h1>长夜终明</h1><p>最后一页落定，同行者的名字留在晨光里。</p><nav class="roster">'+r.party.map(p=>bookmark(p.id,'bio')).join('')+'</nav>'+reportStrip()+btn('reset','重写旅程','gold')+'</section>';
 else cards();
}
function popup(markup){
 visited=paused;paused=true;D.innerHTML=markup+btn('close','返回','gold');D.showModal();
}
D.onclose=()=>{paused=visited;last=performance.now()};
function reports(){return Array.isArray(r?.reports)?r.reports:[]}
const stat=n=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1}).format(Number(n)||0);
function reportStrip(){
 const z=reports().at(-1);if(!z)return '';
 const rows=z.rows.filter(u=>u.ally), sum=key=>rows.reduce((a,u)=>a+(Number(u[key])||0),0);
 return '<div class="report-strip"><span>我方伤害 <b>'+stat(sum('damage'))+'</b></span><span>治疗 <b>'+stat(sum('healing'))+'</b></span><span>承伤 <b>'+stat(sum('hpLost')+sum('shieldLost'))+'</b></span>'+btn('report','查看战报','plain')+'</div>';
}
function reportView(index=reports().length-1){
 const list=reports(),z=list[index];if(!z||!P.stages[z.stage])return;
 const title=(st,i)=>'第 '+(st.ch+1)+' 章 · '+(st.boss?'首领':('第 '+st.n+' 关'))+' · '+(i.result==='win'?'胜':'败');
 const stage=P.stages[z.stage];
 const options=list.map((q,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+'>第 '+(i+1)+' 场　'+title(P.stages[q.stage]||stage,q)+'</option>').reverse().join('');
 const cell=(a,b='')=>'<td><b>'+stat(a)+'</b>'+b+'</td>';
 const rows=(ally)=>z.rows.filter(q=>q.ally===ally).map(q=>{
  const name=(ally?H[q.id]?.title:P.names[q.id])||'未知';
  return '<tr><th scope="row">'+name+(q.alive?'':'<small>倒地</small>')+'</th>'+cell(q.damage)+cell(q.healing)+cell(q.hpLost+q.shieldLost,'<small>生命 '+stat(q.hpLost)+' · 护盾 '+stat(q.shieldLost)+'</small>')+'</tr>';
 }).join('');
 const render=(i)=>{
  const table=(side,ally)=>'<h3>'+side+'</h3><div class="report-scroll"><table class="report-table"><thead><tr><th scope="col">角色</th><th scope="col">造成伤害</th><th scope="col">有效治疗</th><th scope="col">承受伤害</th></tr></thead><tbody>'+rows(ally)+'</tbody></table></div>';
  return '<section class="report"><h2>战斗数据</h2><label>选择战斗 <select id="report-index">'+options+'</select></label><p>'+title(stage,i)+' · '+stat(i.time)+' 秒</p>'+table('我方',true)+table('敌方',false)+'<p class="report-note">造成伤害计入打掉的护盾，不计过量伤害。治疗只计实际恢复（含复起），不计战后 20% 回复。</p></section>';
 };
 if(D.open)D.innerHTML=render(z)+btn('close','返回','gold');else popup(render(z));
}
function guide(){
 const intro='<h2>同行之书</h2><p>从随机抽出的五位英雄中选一位主将，再招募两人。仅主将的主将技能生效。第一章第八关、第二章第六关获胜后再各招一人。每章 15 个小关与 1 场首领战。<a href="enemy-review.html" target="_blank" rel="noopener">查看敌人图鉴</a> · <a href="character-art.html" target="_blank" rel="noopener">角色美术资产库</a>。</p><p>拖动下方书签到绿色格子，或点书签再点格子。占用时两人交换。五排共 32 格：绿格为我方、红格为敌方，各 15 格；两处无色地块不可布阵。战斗自动索敌、移动和施法；绿条为生命，金条为怒气，满 100 自动施放大招。点击战斗书签可暂停查看详情。×1 时，普攻 0.8 秒、小技能 1.2 秒、大招 1.8 秒；普攻三帧：0–0.15 秒起手，0.15–0.30 秒前摇，0.30–0.80 秒出手；待机不计入。小技能有独立前摇帧。大招期间对应卡牌放大并闪金 2 秒。</p><p>胜利后全队恢复最大生命的 20%，阵亡者复苏。打败第三章首领后直接进入结局，不再选择战利品。每小关布阵时怒气、护盾清零；开场主将技在本场开战时重新触发。失利可重新布阵。每次选择后自动保存至本浏览器。</p>';
 popup(intro+(r?'<h3>队伍加成</h3><p>'+P.team.map((n,i)=>n+' +'+r.boost[i]*10+'%').join('　')+'</p>'+r.party.map(p=>'<details><summary>'+H[p.id].title+(p.id===r.lead?' · 主将':'')+'</summary>'+info(p.id,p.skills)+'</details>').join(''):''));
}
function feedback(e){
 const a=b.units[e.u],q=b.units[e.v],el=document.getElementById('u'+q.key),board=el.parentNode;
 const fxId=a.ally?a.id:enemyArt(a);
 const {at,action,kind}=e,off=PM.release(action);
 const anchor=action==='basic'?PaperNormalShot.source(a):null;
 const travel=anchor||PM.travel(fxId,action),where=xy(e.dst);
 const still=lessMotion.matches,flight=anchor&&still?.12:travel&&!still?PM.flight(action):0;
 const chest=([x,y],u)=>[x,y-13*(u.ally?(bodySize[u.id]||1):1)-(u.ally&&u.id==='blossom'?6:0)],feet=([x,y])=>[x,y-.4];
 let startAt=at+(action?off:0);
 if(['basic','skill','ult'].includes(kind)){
  if(a.ally||kind==='basic')acting.set(a.key,{type:kind,at,dir:xy(e.src)[0]>where[0]?-1:1});
  if(a.ally&&kind==='ult')ultCards.set(a.key,at);
  if(kind==='skill'||kind==='ult')scheduled.push({at:startAt,draw:t=>castName(board,a,kind,t)});
  return;
 }
 if(kind==='hit'&&action==='ult'&&['gunslinger','hunter'].includes(a.id)){
  const key=e.cast+':'+q.key, n=strikes.get(key)||0;strikes.set(key,n+1);startAt+=Math.min(n,3)*.075;
 }
 const from=chest(xy(e.src),a),toward=chest(where,q);
 if(kind==='hit'&&travel)scheduled.push({at:startAt,draw:t=>{
  const source=document.getElementById('u'+a.key);
  const pic=source?.querySelector('.actor > img');
  let shot=null;
  if(anchor&&pic){
   // Use the visible character at release, not the logic coordinates cached at damage resolution.
   // Sample the exact strike cell even if a fast playback tick steps past its boundary.
   source.style.cssText=unitLoc(a);
   const seq=acting.get(a.key);
   if(a.ally&&seq?.type==='basic')frame(a,source,pic,t+.0001);
   if(!a.ally)enemyBeat(a,source,t+.0001);
   const sprite=a.ally?source.querySelector('.motion-frame'):pic;
   const origin=PaperNormalShot.point(sprite,board,anchor);
   shot=PaperNormalShot.shoot(board,origin,()=>chest(xy(q),q),anchor,t,flight,still);
  }else if(!anchor)shot=PM.shoot(board,fxId,action,from,toward,t);
  if(shot){shot.node.dataset.source=a.key;shot.node.dataset.target=q.key}
  return shot;
 }});
 if(kind==='hit'&&action&&a.reach<2){
  const slashKey='blade:'+e.cast+':'+e.v;
  if(!scheduled.some(task=>task.key===slashKey))scheduled.push({at:startAt,key:slashKey,draw:t=>PM.slash(board,fxId,action,from,toward,t)});
 }
 const arrival=startAt+(kind==='hit'?flight:0);
 if(e.delta||e.shieldDelta)scheduled.push({at:arrival,draw:()=>{
  const visible=shown[e.v];visible.hp+=e.delta;
  if(e.shieldDelta){visible.shield=Math.max(0,visible.shield+e.shieldDelta);if(e.shieldDelta>0)visible.shieldPeak=visible.shield}
 }});
 if(kind==='vitals')return;
 const lowFX=PM.isGround(fxId,action||'pulse',kind);
 // Hit events can share a target in a multi-shot. Keep the damage labels,
 // but only one target effect per matching cast and target on a tick.
 const signature=kind+':'+e.cast+':'+e.v+':'+startAt;
 if(!(kind==='stun'&&a.id==='frostmage')&&!scheduled.some(task=>task.key===signature))scheduled.push({at:arrival,key:signature,
  draw:t=>PM.burst(board,fxId,action||'pulse',kind,lowFX?feet(where):chest(where,q),t)});
 if(['heal','hit','revive'].includes(kind))scheduled.push({at:arrival,draw:t=>label(board,e,q,t)});
}
function castName(board,u,kind,at){
 const n=document.createElement('span'),actor=document.getElementById('u'+u.key);
 if(!actor)return null;
 n.className='cast-name '+kind;
 n.dataset.actor=String(u.key);n.textContent=skillNames(u,kind);board.appendChild(n);
 const dur=kind==='ult'?1.05:.82;
 const follow=()=>{
  // Read after units have been positioned and the paper scale for this frame is final.
  const bounds=board.getBoundingClientRect(),body=actor.querySelector('.life').getBoundingClientRect();
  const growing=PM.ultScale(kind,visual-at+PM.release(kind))-1;
  n.style.left=(body.left-bounds.left+body.width*.5)+'px';
  n.style.top=(body.top-bounds.top-(actor.classList.contains('has-shield')?16:7)-(lessMotion.matches?0:growing*board.clientHeight*.26))+'px';
 };
 follow();
 const a=n.animate([{opacity:1,transform:'translate(-50%,-100%)'},{opacity:1,transform:'translate(-50%,-100%)',offset:.74},{opacity:0,transform:'translate(-50%,-100%)'}],{duration:dur*1000,fill:'both'});
 a.pause();a.currentTime=0;
 return {node:n,a,t:at,end:at+dur,follow};
}
function label(board,e,w,at){
 const heal=e.kind==='heal'||e.kind==='revive',n=document.createElement('span');
 n.className='float '+(heal?'heal':'hit');n.style.cssText=loc(e.dst);
 n.style.marginLeft=((e.u%3)-1)*12+'px';
 n.textContent=heal?'+'+e.amount:e.amount||'格挡';
 board.appendChild(n);
 const frames=lessMotion.matches?[{opacity:1},{opacity:0}]:[
 {transform:'translate(-50%,-17cqh)',opacity:1},{transform:'translate(-50%,-30cqh)',opacity:0}];
 const a0=n.animate(frames,{duration:640,fill:'both'});a0.pause();a0.currentTime=0;
 return {node:n,a:a0,t:at,end:at+.64};
}
function paint(){
 const pending=[];
 for(const task of scheduled.sort((a,b)=>a.at-b.at)){
  if(task.at>visual){pending.push(task);continue}
  const p=task.draw(task.at);if(p)present.push(p);
 }
 scheduled=pending;
 present=present.filter(p=>{if(visual>=p.end){p.a.cancel();p.node.remove();return false}p.a.currentTime=(visual-p.t)*1000;return true});
}
function frame(u,el,pic,sample=visual){
 const seq=acting.get(u.key),pose=seq?PM.pose(seq.type,sample-seq.at):'idle';
 if(seq&&pose==='idle')acting.delete(u.key);
 el.classList.toggle('is-acting',pose!=='idle');
 let layer=el.querySelector('.motion-frame');
 if(!layer){
  layer=document.createElement('span');layer.className='motion-frame';layer.setAttribute('aria-hidden','true');
  layer.style.setProperty('--atlas-ratio',PaperGrid.aspect);
  layer.style.setProperty('--atlas-empty',PaperGrid.empty);
  layer.style.setProperty('--atlas-scale',PaperGrid.factor);
  pic.classList.add('static-frame');pic.parentNode.appendChild(layer);
 }
 const dir=pose==='idle'?Number(layer.dataset.facing||1):seq.dir;
 if(layer.dataset.motion!==pose||layer.dataset.facing!==String(dir)||layer.dataset.action!==(seq?.type||'')){
  const n=poseSlot(u.id,pose,seq?.type),isBasic=seq?.type==='basic'&&pose!=='idle';
  const cols=isBasic?3:PaperGrid.cols,rows=isBasic?1:PaperGrid.rows;
  layer.style.backgroundImage='url("'+(isBasic?basicAtlas(u.id):atlas(u.id))+'")';
  layer.style.backgroundSize=(100*cols)+'% '+(100*rows)+'%';
  layer.dataset.sheet=isBasic?'basic':'motion';
  layer.dataset.attackMode=u.reach<2?'melee':'ranged';
  layer.dataset.motion=pose;layer.dataset.facing=dir;layer.dataset.action=seq?.type||'';
  layer.dataset.cell=String(n);
  layer.style.backgroundPosition=(n%cols)*100/(cols-1)+'% '+(rows===1?0:Math.floor(n/cols)*100/(rows-1))+'%';
  layer.style.setProperty('--facing',dir);
 }
 const scale=seq&&!lessMotion.matches?PM.ultScale(seq.type,visual-seq.at):1;
 if(scale!==1)layer.style.setProperty('--ult-scale',scale);else layer.style.removeProperty('--ult-scale');

}
function enemyBeat(u,el,sample=visual){
 const seq=acting.get(u.key);
 const pose=seq?.type==='basic'?PM.pose('basic',sample-seq.at):'idle';
 el.dataset.enemyBeat=pose;
 if(pose==='idle'&&seq?.type==='basic')acting.delete(u.key);
}
function sync(){
 for(const u of b.units){
  const el=document.getElementById('u'+u.key),pic=el.querySelector('img');
  el.style.cssText=unitLoc(u);
  const visible=shown[u.key];
  const live=visible.hp>.001;
  el.classList.toggle('dead',!live);el.classList.toggle('moving',u.walk&&live);
  if(u.ally)frame(u,el,pic);else enemyBeat(u,el);
  const hp=100*Math.max(0,Math.min(1,visible.hp/u.max))+'%';
  el.querySelector('.life i').style.width=hp;
  const shieldBar=el.querySelector('.shield-meter'),hasShield=visible.shield>.001;
  shieldBar.hidden=!hasShield;
  shieldBar.querySelector('i').style.width=hasShield?Math.min(100,100*visible.shield/Math.max(.001,visible.shieldPeak))+'%':'0%';
  shieldBar.setAttribute('aria-valuemax',Math.max(1,Math.ceil(visible.shieldPeak)));
  shieldBar.setAttribute('aria-valuenow',hasShield?Math.ceil(visible.shield):0);
  shieldBar.title='护盾 '+Math.ceil(visible.shield)+' / '+Math.ceil(visible.shieldPeak);
  el.classList.toggle('has-shield',hasShield);
  if(!u.ally)el.querySelector('.enemy-rage i').style.width=u.rage+'%';
  el.querySelector('em').textContent=u.stun>b.time?'眩晕':u.immune>b.time?'无敌':u.taunt>b.time?'挑衅':u.brace>b.time?'减伤':u.marked>b.time?'易伤':u.anthem>b.time?'鼓舞':'';
  if(u.ally){
   const s=document.querySelectorAll('.slot')[u.key];s.querySelector('.life i').style.width=hp;
   s.querySelector('.rage i').style.width=u.rage+'%';s.querySelector('small').textContent=Math.floor(u.rage);s.classList.toggle('down',!live);
   const start=ultCards.get(u.key),elapsed=visual-start,shine=elapsed>=0&&elapsed<2;
   s.classList.toggle('ulting',shine);
   if(shine){
    const flicker=.63+.37*(.5+.5*Math.cos(elapsed*Math.PI*6));
    s.style.setProperty('--cast-shine',String(flicker));
    // Both directions follow the existing two-second battle-clock cue, including pause and speed.
    const ramp=Math.min(1,elapsed/.24,(2-elapsed)/.24),flip=ramp*ramp*(3-2*ramp);
    s.style.setProperty('--card-flip',180*flip+'deg');
    s.style.setProperty('--ult-card-scale',String(lessMotion.matches?(flip>=.5?1.5:1):1+.5*flip));
    s.classList.toggle('glass-up',flip>=.5);
   }else{
    s.style.removeProperty('--cast-shine');s.style.removeProperty('--card-flip');s.style.removeProperty('--ult-card-scale');
    s.classList.remove('glass-up');ultCards.delete(u.key);
   }
  }
 }
 document.getElementById('time').textContent=Math.floor(b.time/60)+':'+String(Math.floor(b.time%60)).padStart(2,'0')+(b.time>=45?' · 决战':'');
}
function loop(now){
 if(!b)return;
 A.querySelector('.battle')?.classList.toggle('is-paused',paused);
 if(!paused){
  const dt=Math.min(.15,(now-last)/1000)*speed;
  if(endAt===null){
   carry+=dt;
   while(carry>=.05&&!b.result){b.step();b.events.forEach(feedback);carry-=.05}
   visual=b.time+carry;
   if(b.result)endAt=Math.max(visual+.63,...scheduled.map(x=>x.at+.38),...[...ultCards.values()].map(at=>at+2),...[...acting.values()].map(seq=>seq.at+PM.duration(seq.type)));
  }else visual+=dt;
  paint();sync();for(const prop of present)prop.follow?.();
 }
 last=now;
 if(endAt===null||visual<endAt){tick=requestAnimationFrame(loop);return}
 const result=P.summarizeFight(b);if(result){r.reports=[...reports(),result];save()}
 if(P.win(r,b)){if(D.open)D.close();render()}
 else{A.querySelector('.scene').insertAdjacentHTML('beforeend','<div class="loss"><h1>此页未竟</h1><p>本关进度已保留，试试调整前排站位。</p>'+reportStrip()+btn('retry','重新布阵','gold')+'</div>')}
}
function put(cell){if(P.place(r,selected,cell))render()}
D.addEventListener('change',e=>{if(e.target.id==='report-index'){reportView(+e.target.value);D.querySelector('#report-index')?.focus()}});
document.addEventListener('click',e=>{
 const cmd=e.target.closest('[data-cmd]')?.dataset.cmd;if(!cmd)return;
 const [action,id]=cmd.split(':');
 switch(action){
  case 'select':if(!r&&leadOffer.includes(id)){selected=id;book()}break;
  case 'start':if(!r&&leadOffer.includes(selected)){r=P.run(selected);P.join(r,selected);render()}break;
  case 'join':if(P.join(r,id))render();break;
  case 'choose':if(P.choose(r,+id))render();break;
  case 'cell':put(+id);break;
  case 'slot':if(!A.querySelector('.battle')){selected=id;highlight();break}
  case 'bio':popup(info(id,r.party.find(p=>p.id===id).skills));break;
  case 'fight':if(r?.phase==='deploy'&&!A.querySelector('.battle'))showStage(true);break;
  case 'pause':paused=!paused;e.target.textContent=paused?'继续':'暂停';break;
  case 'speed':speed=speed===1?2:speed===2?3:1;e.target.textContent='×'+speed;break;
  case 'retry':render();break;
  case 'guide':guide();break;
  case 'report':reportView();break;
  case 'reset':if(r)popup('<h2>重写旅程？</h2><p>当前冒险记录将被替换。</p>'+btn('erase','确认重开','plain'));else{rollLeads();book()}break;
  case 'erase':D.close();r=null;rollLeads();render();break;
  case 'close':D.close();break;
 }
});
A.addEventListener('pointerdown',e=>{
 const s=e.target.closest('.slot');if(!s||A.querySelector('.battle')||e.button!==0)return;
 selected=s.dataset.hero;highlight();s.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,p:e.pointerId};
});
// During a drag, the friendly tile can be reached beneath the floating card artwork.
function target(e){return document.elementsFromPoint(e.clientX,e.clientY).find(el=>el.matches('.cell.ally'))}
document.addEventListener('pointermove',e=>{
 if(!drag||drag.p!==e.pointerId)return;
 if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
  drag.ghost=new Image();drag.ghost.className='ghost';drag.ghost.src=art(selected);document.body.appendChild(drag.ghost);
 }
 if(drag.ghost){drag.ghost.style.cssText='left:'+e.clientX+'px;top:'+e.clientY+'px';drag.focus?.classList.remove('over');drag.focus=target(e);drag.focus?.classList.add('over')}
});
function release(e){
 if(drag&&drag.p===e.pointerId){const old=drag;drag=null;old.focus?.classList.remove('over');old.ghost?.remove();const c=target(e);if(e.type==='pointerup'&&old.ghost&&c)put(+c.dataset.cell)}
}
document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release);
document.addEventListener('error',e=>{
 const el=e.target;if(el.tagName!=='IMG'||!el.src.includes('/heroes/'))return;
 el.alt=H[el.src.split('/').pop().split('-')[0]]?.title||'';el.classList.add('draft')
},true);
render();
