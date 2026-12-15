'use strict';
const P=Paper,A=document.querySelector('#app'),D=document.querySelector('#help');
const key='paper-dawn/party-v1',H=P.heroes;
let r=null,b=null,selected='warden',speed=1,paused=false,tick=0,last=0,carry=0,drag=null,visited=false;
const art=(id,pose='idle')=>'assets/heroes/'+id+'-'+pose+'.webp';
const img=(id,pose='idle')=>'<img alt="" draggable="false" src="'+art(id,pose)+'">';
const btn=(cmd,text,c='')=>'<button type="button" class="'+c+'" data-cmd="'+cmd+'">'+text+'</button>';
function save(){try{if(r)localStorage.setItem(key,JSON.stringify(r));else localStorage.removeItem(key)}catch{}}
try{let a=JSON.parse(localStorage.getItem(key));if(a&&H[a.lead]&&a.party.every(p=>H[p.id])&&P.stages[a.stage]){r=a;selected=r.lead}}catch{}
const header=(title,subtitle)=>'<header>'+btn('guide','玩法','plain')+'<div><small>'+subtitle+'</small><h2>'+title+'</h2></div>'+btn('reset','重开','plain')+'</header>';
const bookmark=(id,cmd,meta='',c='')=>'<button data-cmd="'+cmd+':'+id+'" data-hero="'+id+'" class="bookmark '+c+'" aria-label="'+H[id].title+'">'+img(id,'portrait')+meta+'</button>';
function info(id,skills=[0,0,0]){
 const h=H[id];return '<small>'+h.role+'</small><h1>'+h.title+'</h1><h3>'+h.name+'</h3><p class="leader">主将 · '+h.leader+'</p><p>普攻 · '+h.basic+'　单体伤害</p>'+h.moves.map(([title,desc,final],i)=>'<details><summary>'+P.tracks[i]+' · '+title+(skills[i]?'　Lv.'+skills[i]:'')+'</summary><p>'+desc+'。<br>Ⅲ · '+final+'</p></details>').join('');
}
function book(){
 A.innerHTML='<section class="book">'+header('折昼残章','同 行 之 书　 /　选 择 主 将')+'<div class="spread"><article>'+info(selected)+'</article><figure>'+img(selected)+'</figure></div><nav class="shelf">'+P.ids.map(id=>bookmark(id,'select','',selected===id?'chosen':'')).join('')+'</nav>'+btn('start','以'+H[selected].title+'为主将　›','gold')+'</section>';
}
function cards(){
 const recruit=r.phase==='recruit',late=r.wins===16,st=P.stages[r.stage];
 A.innerHTML='<section class="cards">'+header(recruit?'招募同行者':'拾取残页',recruit?'队 伍　'+r.party.length+' / 5':'胜 利　·　'+st.name+' '+(st.boss?'首领':st.n))+'<p>'+(recruit?(late?'新伙伴的三条专属成长均从 Lv.2 起步':'从三位英雄中选择一位加入队伍'):'全队恢复最大生命的 20%　·　选择一份赐福')+'</p><div class="picks">'+r.offer.map((o,i)=>{
  if(recruit){const h=H[o];return btn('join:'+o,img(o)+'<aside><small>'+h.role+'</small><h2>'+h.title+'</h2><p>'+h.name+'</p><b>'+h.moves[2][0]+'</b></aside>','pick')}
  const {id,i:j,lv}=o,team=id==='team',m=team?null:H[id].moves[j];
  return btn('choose:'+i,(team?'<img alt="" src="assets/'+['lantern','sunpillar','moth'][j]+'.webp">':img(id))+'<aside><small>'+(team?'全队 · '+P.team[j]:H[id].title+' · '+P.tracks[j])+'</small><h2>'+(team?['长明灯','日之锋','蝶之舞'][j]:m[0])+'</h2><b>Lv.'+lv+' / '+(team?5:3)+'</b><p>'+(team?['最大生命','伤害','攻击和受伤获得的怒气'][j]+' +10%（累计 +'+lv*10+'%）':lv===3?'质变 · '+m[2]:m[1])+'</p></aside>','pick'+(!team&&lv===3?' rare':''));
 }).join('')+'</div><footer>'+(recruit?'已同行　'+r.party.map(p=>H[p.id].title).join(' · '):'已过 '+r.wins+' / 29 关')+'</footer></section>';
}
// Rotate the display projection, not the rule-engine coordinates or saved slots.
const xy=u=>[89.5-(u.y-P.arena.y0)*(79/(P.arena.y1-P.arena.y0)),29+u.x*11.8];
const depth=u=>Math.round(10+u.x*10);
const unitLoc=u=>{const [x]=xy(u);return loc(u)+';z-index:'+depth(u)+';--sprite-safe:'+Math.max(12,2*Math.min(x,100-x)-1)+'cqw'};
const loc=u=>{let [x,y]=xy(u);return 'left:'+x+'%;top:'+y+'%'};
const meter=(cls,value)=>'<span class="meter '+cls+'"><i style="width:'+value+'%"></i></span>';
function field(fight=false){
 const st=P.stages[r.stage];b=P.battle(r);paused=false;
 if(!r.party.some(p=>p.id===selected))selected=r.lead;
 const cells=P.cells.map(c=>'<button class="cell '+(c.ally?'':'enemy')+'" data-cmd="cell:'+c.id+'" data-cell="'+c.id+'" aria-label="'+(c.ally?'我方':'敌方')+'第'+(1+c.row)+'排第'+(1+c.col%4)+'列" style="'+loc(c)+'" '+(c.ally?'':'disabled')+'></button>').join('');
 A.innerHTML='<section class="scene ch'+st.ch+(fight?' battle':'')+'">'+header(st.name,'第'+['一','二','三'][st.ch]+'章　·　'+(st.boss?'首领战':'第 '+st.n+' 关'))+
 '<div class="world"><div class="plate"></div><div class="board">'+(fight?'':cells+'<div class="line"></div><div class="side-label ally-label">我方</div><div class="side-label foe-label">敌方</div>')+
 b.units.map(u=>'<div id="u'+u.key+'" class="unit '+(u.ally?'friend':'foe')+(u.big?' giant':'')+'" style="'+unitLoc(u)+'"><div class="actor"><img draggable="false" alt="'+(u.ally?H[u.id].title:P.names[u.id])+'" src="'+(u.ally?art(u.id):'assets/'+u.id+'.webp')+'"></div>'+meter('life',u.hp/u.max*100)+'<em></em></div>').join('')+
 '</div></div><div class="tray"><div class="controls">'+(fight?btn('pause','暂停','plain')+'<strong id="time">0:00</strong>'+btn('speed','×'+speed,'plain'):'<span id="hint"></span>'+btn('fight','开始战斗','gold'))+'</div><nav class="roster">'+r.party.map((p,i)=>bookmark(p.id,'slot','<b>'+H[p.id].title+'</b>'+meter('life',p.hp/P.maxHP(r,p)*100)+meter('rage',b.units[i].rage)+'<small>'+Math.round(b.units[i].rage)+'</small>',(i===0?'lead ':'')+'slot')).join('')+Array.from({length:5-r.party.length},()=>'<div class="empty">◇</div>').join('')+'</nav></div></section>';
 if(fight){last=performance.now();carry=0;tick=requestAnimationFrame(loop)}
 else highlight();
}
function highlight(){
 const p=r.party.find(q=>q.id===selected);
 document.querySelectorAll('.slot').forEach(el=>el.classList.toggle('chosen',el.dataset.hero===selected));
 document.querySelectorAll('.cell').forEach(el=>el.classList.toggle('here',+el.dataset.cell===p.cell));
 document.getElementById('hint').textContent=H[selected].title+' · 拖动书签或点选左侧绿格';
}
function render(){
 cancelAnimationFrame(tick);b=null;paused=false;save();
 if(!r)book();else if(r.phase==='deploy')field();
 else if(r.phase==='end')A.innerHTML='<section class="cards finale"><small>全 三 章　·　29 / 29</small><h1>长夜终明</h1><p>最后一页落定，同行者的名字留在晨光里。</p><nav class="roster">'+r.party.map(p=>bookmark(p.id,'bio')).join('')+'</nav>'+btn('reset','重写旅程','gold')+'</section>';
 else cards();
}
function popup(markup){
 visited=paused;paused=true;D.innerHTML=markup+btn('close','返回','gold');D.showModal();
}
D.onclose=()=>{paused=visited;last=performance.now()};
function guide(){
 const intro='<h2>同行之书</h2><p>选择主将，再招募两人。仅主将的主将技能生效。首章第六关、次章第五关获胜后再各招一人。</p><p>拖动下方书签到绿色格子，或点书签再点格子。占用时两人交换。左右各 24 格；左侧绿格为我方，右侧红格为敌方。战斗自动索敌、移动和施法；绿条为生命，金条为怒气，满 100 自动施放大招。点击战斗书签可暂停查看详情。</p><p>胜利后全队恢复最大生命的 20%，阵亡者复苏。失利可重新布阵。每次选择后自动保存至本浏览器。</p>';
 popup(intro+(r?'<h3>队伍加成</h3><p>'+P.team.map((n,i)=>n+' +'+r.boost[i]*10+'%').join('　')+'</p>'+r.party.map(p=>'<details><summary>'+H[p.id].title+(p.id===r.lead?' · 主将':'')+'</summary>'+info(p.id,p.skills)+'</details>').join(''):''));
}
function feedback(e){
 const a=b.units[e.u],q=b.units[e.v],el=document.getElementById('u'+q.key),board=el.parentNode;
 if(e.kind==='hit'||e.kind==='heal'||e.kind==='ult'){
  const ult=e.kind==='ult',w=ult?a:q,label=document.createElement('span');
  label.className='float '+e.kind;label.style.cssText=loc(w)+(w.ally?';--float-start:-21cqh;--float-end:-41cqh':'');label.style.marginLeft=((e.u%3)-1)*9+'px';
  label.textContent=ult?(a.ally?H[a.id].moves[2][0]:P.names[a.id]+' · 狂怒'):e.kind==='heal'?'+'+e.amount:e.amount||'格挡';
  board.appendChild(label);setTimeout(()=>label.remove(),780);
  if(e.kind==='hit')el.querySelector('.actor').animate([{transform:'translateY(-4%) rotate(-5deg)'},{transform:'none'}],160);
 }else if(a.reach>2){
  const dot=document.createElement('i');dot.className='bolt '+a.id;board.appendChild(dot);
  const at=u=>({left:xy(u)[0]+'%',top:(xy(u)[1]-6)+'%'});
  dot.animate([at(a),at(q)],{duration:160/speed,fill:'forwards'}).onfinish=()=>dot.remove();
 }
}
function sync(){
 for(const u of b.units){
  const el=document.getElementById('u'+u.key),pic=el.querySelector('img'),hp=100*u.hp/u.max+'%';
  el.style.cssText=unitLoc(u);
  el.classList.toggle('dead',!u.hp);el.classList.toggle('moving',u.walk);el.classList.toggle('cast',u.pose==='ult');
  if(u.ally&&pic.dataset.pose!==u.pose){pic.dataset.pose=u.pose;pic.src=art(u.id,u.pose)}
  el.querySelector('.life i').style.width=hp;
  el.querySelector('em').textContent=u.stun>b.time?'眩晕':u.immune>b.time?'无敌':u.shield>0?'盾 '+Math.ceil(u.shield):u.marked>b.time?'易伤':'';
  if(u.ally){
   const s=document.querySelectorAll('.slot')[u.key];s.querySelector('.life i').style.width=hp;
   s.querySelector('.rage i').style.width=u.rage+'%';s.querySelector('small').textContent=Math.floor(u.rage);s.classList.toggle('down',!u.hp);
  }
 }
 document.getElementById('time').textContent=Math.floor(b.time/60)+':'+String(Math.floor(b.time%60)).padStart(2,'0')+(b.time>=45?' · 决战':'');
}
function loop(now){
 if(!b)return;
 if(!paused){
  carry+=Math.min(.15,(now-last)/1000)*speed;
  while(carry>=.05&&!b.result){b.step();b.events.forEach(feedback);carry-=.05}
  sync();
 }
 last=now;
 if(!b.result){tick=requestAnimationFrame(loop);return}
 if(P.win(r,b)){save();const final=b;setTimeout(()=>{if(b===final){if(D.open)D.close();render()}},650)}
 else{A.querySelector('.scene').insertAdjacentHTML('beforeend','<div class="loss"><h1>此页未竟</h1><p>本关进度已保留，试试调整前排站位。</p>'+btn('retry','重新布阵','gold')+'</div>')}
}
function put(cell){if(P.place(r,selected,cell))render()}
document.addEventListener('click',e=>{
 const cmd=e.target.closest('[data-cmd]')?.dataset.cmd;if(!cmd)return;
 const [action,id]=cmd.split(':');
 switch(action){
  case 'select':selected=id;book();break;
  case 'start':r=P.run(selected);P.join(r,selected);render();break;
  case 'join':if(P.join(r,id))render();break;
  case 'choose':if(P.choose(r,+id))render();break;
  case 'cell':put(+id);break;
  case 'slot':if(!A.querySelector('.battle')){selected=id;highlight();break}
  case 'bio':popup(info(id,r.party.find(p=>p.id===id).skills));break;
  case 'fight':field(true);break;
  case 'pause':paused=!paused;e.target.textContent=paused?'继续':'暂停';break;
  case 'speed':speed=speed===1?2:speed===2?3:1;e.target.textContent='×'+speed;break;
  case 'retry':render();break;
  case 'guide':guide();break;
  case 'reset':if(r)popup('<h2>重写旅程？</h2><p>当前冒险记录将被替换。</p>'+btn('erase','确认重开','plain'));else{selected='warden';book()}break;
  case 'erase':D.close();r=null;selected='warden';render();break;
  case 'close':D.close();break;
 }
});
A.addEventListener('pointerdown',e=>{
 const s=e.target.closest('.slot');if(!s||A.querySelector('.battle')||e.button!==0)return;
 selected=s.dataset.hero;highlight();s.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,p:e.pointerId};
});
function target(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell:not(.enemy)')}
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
 if(/-(attack|ult)\.webp$/.test(el.src))el.src=el.src.replace(/-(attack|ult)\.webp$/,'-idle.webp');
 else{el.alt=H[el.src.split('/').pop().split('-')[0]]?.title||'';el.classList.add('draft')}
},true);
render();
