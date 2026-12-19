'use strict';
const enemyPortraitList=document.getElementById('enemy-portrait-list');
const enemyArtwork=PaperEnemies;
const allEnemyPortraits=Object.values(enemyArtwork.cards);
for(const [chapter,title] of ['林地','夜城','王陵'].entries()){
 const entries=allEnemyPortraits.filter(q=>q.ch===chapter);
 const section=document.createElement('section');
 const h=document.createElement('h2');
 h.textContent=title+' · '+entries.length+' 张';
 const grid=document.createElement('div');grid.className='avatar-grid';
 for(const card of entries){
  const figure=document.createElement('figure');figure.dataset.enemy=card.id;figure.dataset.tier=card.tier;
  figure.innerHTML=PaperEnemyPortrait.miniature(card,enemyArtwork.sprite);
  const caption=document.createElement('figcaption');caption.textContent=card.name+(card.tier==='boss'?' · 首领':'');
  figure.append(caption);grid.append(figure);
 }
 section.append(h,grid);enemyPortraitList.append(section);
}
