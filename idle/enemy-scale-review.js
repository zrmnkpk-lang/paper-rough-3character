'use strict';
const E=PaperEnemies,$=id=>document.getElementById(id);
const chapters=['森林与村庄','城市','城堡与宫殿'];
const types={human:'人形',beast:'普通野兽',flying:'飞行或悬浮',large:'大型',boss:'首领'};
const tiers={weak:'弱怪池',strong:'强怪池',boss:'首领'};
const sizes=E.bodyRatios(1,PaperSize.blossom/PaperSize.paladin);
const hero='assets/heroes/paladin-idle.webp?e1';
const controls=['scale-chapter','scale-size','scale-tier'].map($);
const pretty=(n,k)=>k==='beast'&&Math.abs(n-2/3)<.0001?'约 ⅔':Number(n.toFixed(2)).toString();
const pair=q=>{
 const k=E.bodyClass(q),src=E.sprite(q);
 const ratio=sizes[k];
 const subtitle=(k==='boss'?types[k]:types[k]+' · '+tiers[q.tier])+' · '+pretty(ratio,k)+'×'+(k==='flying'?'（花仙子尺寸）':'');
 return '<article class="scale-pair" data-id="'+q.id+'" data-size="'+k+'" data-tier="'+q.tier+'"><figure>'+
 '<div class="scale-stage" style="--enemy-ratio:'+ratio+'">'+
 '<span class="scale-ruler" aria-hidden="true">1×</span>'+
 '<a class="scale-fit is-hero" href="'+hero+'" target="_blank" rel="noopener" aria-label="打开圣骑士透明原图">'+
 '<img src="'+hero+'" alt="圣骑士待机剪纸" loading="lazy" decoding="async"></a>'+
 '<a class="scale-fit is-enemy" href="'+src+'" target="_blank" rel="noopener" aria-label="打开'+q.name+'透明原图">'+
 '<img src="'+src+'" alt="'+q.name+'待机剪纸" loading="lazy" decoding="async"></a></div>'+
 '<figcaption class="scale-meta"><div><strong>圣骑士</strong><small>身高基准 · 1×</small></div>'+
 '<div><strong>'+q.name+'</strong><small>'+subtitle+'</small></div></figcaption></figure></article>';
};
function render(){
 const [chapter,size,tier]=controls.map(x=>x.value);
 const all=Object.values(E.cards);
 const filtered=all.filter(q=>(chapter==='all'||q.ch===+chapter)&&(size==='all'||E.bodyClass(q)===size)&&(tier==='all'||q.tier===tier));
 $('scale-count').textContent='显示 '+filtered.length+' / '+all.length;
 $('scale-results').innerHTML=chapters.map((name,i)=>{
  const rows=filtered.filter(q=>q.ch===i);
  return rows.length?'<section class="chapter"><h2>'+['Ⅰ','Ⅱ','Ⅲ'][i]+'　'+name+'</h2><div class="scale-grid">'+rows.map(pair).join('')+'</div></section>':'';
 }).join('')||'<p class="empty-state">这个组合没有敌人，试试放宽筛选。</p>';
}
const initial=new URL(window.__BOARD_URL__||location.href).searchParams;
for(const [i,c] of controls.entries()){
 const v=initial.get(['chapter','size','tier'][i]);
 if([...c.options].some(o=>o.value===v))c.value=v;
 c.addEventListener('change',render);
}
render();
