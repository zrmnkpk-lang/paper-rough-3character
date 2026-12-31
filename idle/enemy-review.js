'use strict';
const E=Paper.enemies, $=id=>document.getElementById(id);
const labels=['森林与村庄','城市','城堡与宫殿'];
const tiers={weak:'弱怪池',strong:'强怪池',boss:'首领'};
const round=n=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2}).format(n);
$('stage').innerHTML=Array.from({length:E.chapterSize},(_,i)=>'<option value="'+(i+1)+'">'+(i===E.chapterSize-1?'第 '+E.chapterSize+' 关 · 首领':'第 '+(i+1)+' 关')+'</option>').join('');
function card(q,scale){
 const url=E.sprite(q);
 const move=(kind,{title,detail})=>'<p class="move"><span>'+kind+'</span><b>'+title+'</b>　'+detail+'</p>';
 const i18n=typeof PaperI18n==='undefined'?null:PaperI18n;
 const english=q.passive&&i18n?.enemyMoveDetailEN?.(q.passive)?'<details class="move"><summary lang="en">English skill descriptions</summary>'+
  ['passive','skill','ult'].map((slot,i)=>move(['Passive','Skill','Ultimate'][i],{title:i18n.ENEMIES_EN[q.id][slot],detail:i18n.enemyMoveDetailEN(q[slot])})).join('')+'</details>':'';
 if(q.fixedChapterStats)scale=1;
 return '<article class="card" data-id="'+q.id+'" data-tier="'+q.tier+'" data-chapter="'+q.ch+'">'+
 '<a class="figure" href="'+url+'" target="_blank" rel="noopener" aria-label="打开'+q.name+'透明原图">'+
 '<img src="'+url+'" alt="'+q.name+'全身剪纸" loading="lazy" decoding="async"></a>'+
 '<div class="meta"><h3>'+q.name+'</h3><span class="badge">'+(q.semi?'半远程':q.far?'远程':'近战')+' · '+tiers[q.tier]+'</span>'+
 '<p class="design">'+q.design+'</p><dl class="stats">'+
 '<div><dt>生命</dt><dd>'+round(q.hp*scale)+'</dd></div>'+
 '<div><dt>攻击</dt><dd>'+round(q.power*scale)+'</dd></div>'+
 '<div><dt>射程</dt><dd>'+round(q.reach)+'</dd></div></dl>'+
 (q.passive?move('被动',q.passive):'')+move(q.skill.every?'小技能 · 被动':'小技能 · 主动',q.skill)+move('大招 · 100 怒气',q.ult)+english+'</div></article>';
}
function render(){
 const stage=+$('stage').value,scale=E.multiplier(stage);
 const ch=$('chapter').value,tier=$('tier').value,range=$('range').value;
 const visible=Object.values(E.cards).filter(q=>(ch==='all'||q.ch===+ch)&&(tier==='all'||q.tier===tier)&&(range==='all'||q.far===(range==='far')));
 $('rule').textContent='普通敌人生命与攻击 +' + Math.round((scale-1)*100) + '% · 普通敌人抽到强怪 ' + round(100*E.probability(stage)) + '%';
 $('match').textContent='显示 '+visible.length+' / '+Object.keys(E.cards).length;
 $('results').innerHTML=Paper.chapters.map((name,i)=>{
  const rows=visible.filter(q=>q.ch===i);if(!rows.length)return '';
  return '<section class="chapter"><h2>'+['Ⅰ','Ⅱ','Ⅲ'][i]+'　'+labels[i]+'<small>'+name+'</small></h2>'+
   Object.entries(tiers).map(([key,label])=>{
    const list=rows.filter(q=>q.tier===key);return list.length?'<h3 class="group">'+label+' · '+list.length+'</h3><div class="cards">'+list.map(q=>card(q,scale)).join('')+'</div>':'';
   }).join('')+'</section>';
 }).join('')||'<p class="empty-state">这个组合没有敌人，试试放宽筛选。</p>';
}
['chapter','tier','range','stage'].forEach(id=>$(id).addEventListener('change',render));
render();
