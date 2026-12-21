'use strict';
/* Art direction data: one flat backdrop and one source-head anchor per hero. */
const PaperPortrait=(()=>{
 const palette=Object.freeze({
  warden:['#4B3B5B',.59,.01,.425],hunter:['#365345',.53,.01,.415],ember:['#654032',.55,.01,.425],
  paladin:['#3C4A61',.56,.02,.405],gunslinger:['#523F45',.41,.015,.405],frostmage:['#445D77',.63,.005,.39],
  cleric:['#5C4B56',.59,.01,.405],axeman:['#59473D',.47,.13,.39],swordsman:['#47515D',.57,.015,.41],
  druid:['#3D4C3B',.43,.005,.405],bard:['#564063',.50,.01,.405],nightwatch:['#414951',.50,.02,.425],
  captain:['#3C505D',.44,.01,.405],alchemist:['#63503E',.48,.01,.405],blossom:['#614258',.66,.10,.39],
  witchdoctor:['#39534F',.58,.02,.42],tinkerer:['#5B4941',.55,.015,.445],stormcaller:['#4C4A68',.55,.01,.415]
 });
 for(const row of Object.values(palette))Object.freeze(row);
 // Per-window adjustments from the original paper cutouts, independent of palette.
 const cropOverrides=Object.freeze({
  axeman:{avatar:[.49,-.008,.34],bookmark:[.47,-.012,.46]},
  swordsman:{bookmark:[.66,-.025,.455]},
  nightwatch:{bookmark:[.62,-.023,.475]},
  blossom:{bookmark:[.69,-.009,.435]},
  tinkerer:{bookmark:[.54,-.023,.48]}
 });
 const source=(id,pose)=>'assets/heroes/'+id+'-'+pose+'.webp?e1';
 function miniature(id,mode='bookmark'){
  const [color,cx,top,h]=palette[id],avatar=mode==='avatar';
  const [x,rise,span]=cropOverrides[id]?.[mode]??[cx,avatar?Math.max(0,top-.009):top,avatar?h*.79:h];
  return '<span class="paper-mini paper-mini-'+mode+'" style="--portrait-bg:'+color+';--head-x:'+x*100+'%;--source-scale:'+100/span+'%;--source-top:'+(-rise*100/span)+'%"><img alt="" draggable="false" decoding="async" src="'+source(id,'idle')+'"></span>';
 }
 const battleImg=(id,face)=>'<img alt="" draggable="false" decoding="async" src="assets/battle-portraits/'+id+'-'+face+'.webp'+(id==='swordsman'?'?proportion2':'')+'" data-fallback="'+(face==='normal'?source(id,'portrait'):'assets/glass/ult-'+id+'.webp')+'">';
 function battle(id){return '<span class="card-face"><span class="card-turn"><span class="card-front">'+battleImg(id,'normal')+'</span><span class="card-back" aria-hidden="true">'+battleImg(id,'ultimate')+'</span></span></span>';}
 function fullBody(id,title){
  const url=source(id,'idle');
  const tip=typeof PaperI18n!=='undefined'?PaperI18n.t('portraitFullTitle'):'打开透明全身原图';
  const alt=typeof PaperI18n!=='undefined'?PaperI18n.t('portraitFullAlt',{title}):title+' 全身白边剪纸立绘';
  return '<a class="paper-full-preview" href="'+url+'" target="_blank" rel="noopener" title="'+tip+'"><img src="'+url+'" alt="'+alt+'" decoding="async" draggable="false"></a>';
 }
 return {palette,miniature,battle,fullBody};
})();
if(typeof module!=='undefined')module.exports=PaperPortrait;
