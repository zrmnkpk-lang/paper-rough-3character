'use strict';
/* The small report portraits use individually placed face anchors on the canonical enemy cutouts.
   [face x / source width, face y / source height, visible span / source height]. */
const PaperEnemyPortrait=(()=>{
 const map=Object.freeze({
  'lantern-guard':Object.freeze([0.642,0.222,0.52]),
  'hound':Object.freeze([0.895,0.458,0.52]),
  'briarling':Object.freeze([0.618,0.179,0.52]),
  'rootstalker':Object.freeze([0.763,0.292,0.52]),
  'archer':Object.freeze([0.627,0.214,0.52]),
  'spore-moth':Object.freeze([0.833,0.473,0.57]),
  'rime-carver':Object.freeze([0.46,0.308,0.52]),
  'marsh-caller':Object.freeze([0.751,0.299,0.52]),
  'thorn-vicar':Object.freeze([0.579,0.349,0.52]),
  'alpha-hound':Object.freeze([0.746,0.558,0.52]),
  'root-pikeman':Object.freeze([0.447,0.23,0.52]),
  'mire-wraith':Object.freeze([0.693,0.224,0.52]),
  'crow-bow':Object.freeze([0.579,0.234,0.52]),
  'moonwing':Object.freeze([0.825,0.564,0.57]),
  'sap-hermit':Object.freeze([0.684,0.239,0.52]),
  'wood-oracle':Object.freeze([0.654,0.333,0.52]),
  'knight':Object.freeze([0.676,0.171,0.52]),
  'gutter-hound':Object.freeze([0.851,0.41,0.52]),
  'lancer':Object.freeze([0.5,0.161,0.52]),
  'rag-blade':Object.freeze([0.602,0.179,0.52]),
  'roof-crossbow':Object.freeze([0.518,0.197,0.52]),
  'soot-moth':Object.freeze([0.816,0.611,0.57]),
  'apothecary':Object.freeze([0.616,0.214,0.52]),
  'bell-minder':Object.freeze([0.551,0.239,0.52]),
  'city-halberd':Object.freeze([0.526,0.225,0.52]),
  'chain-mastiff':Object.freeze([0.851,0.384,0.52]),
  'gate-shield':Object.freeze([0.519,0.188,0.52]),
  'tar-wraith':Object.freeze([0.711,0.222,0.52]),
  'sealed-bow':Object.freeze([0.43,0.172,0.52]),
  'copper-wing':Object.freeze([0.825,0.36,0.57]),
  'seer':Object.freeze([0.585,0.231,0.52]),
  'town-chorister':Object.freeze([0.599,0.239,0.52]),
  'ashen-guard':Object.freeze([0.617,0.179,0.52]),
  'crypt-hound':Object.freeze([0.833,0.477,0.52]),
  'tomb-spear':Object.freeze([0.421,0.192,0.52]),
  'wraith':Object.freeze([0.833,0.19,0.52]),
  'sepulcher-bow':Object.freeze([0.518,0.299,0.52]),
  'moth':Object.freeze([0.754,0.547,0.57]),
  'vestal':Object.freeze([0.646,0.256,0.52]),
  'lilac-scribe':Object.freeze([0.605,0.223,0.52]),
  'crown-knight':Object.freeze([0.75,0.214,0.52]),
  'grave-lancer':Object.freeze([0.632,0.334,0.52]),
  'velvet-hound':Object.freeze([0.842,0.302,0.52]),
  'throne-wraith':Object.freeze([0.482,0.179,0.52]),
  'violet-bow':Object.freeze([0.43,0.277,0.52]),
  'crown-moth':Object.freeze([0.86,0.444,0.57]),
  'crypt-abbess':Object.freeze([0.526,0.304,0.57]),
  'shroud-seer':Object.freeze([0.623,0.381,0.57]),
  'demon-assassin':Object.freeze([0.603,0.138,0.31]),
  'swamp-witch':Object.freeze([0.558,0.151,0.334]),
  'bastion':Object.freeze([0.487,0.137,0.57]),
  'boss':Object.freeze([0.593,0.316,0.57]),
  'regent':Object.freeze([0.59,0.188,0.57])
 });
 const palette=['#464436','#453f3e','#493e54'];
 function miniature(card,sprite){
  const [x,y,span]=map[card.id]??[.5,.27,.55];
  const top=46-y*100/span;
  const boss=card.tier==='boss';
  const tone=boss?'#684b34':palette[card.ch]??palette[0];
  return '<span class="paper-mini paper-mini-avatar enemy-mini'+(boss?' enemy-mini-boss':'')+'" aria-hidden="true" style="--portrait-bg:'+tone+';--head-x:'+x*100+'%;--source-scale:'+100/span+'%;--source-top:'+top+'%"><img alt="" draggable="false" decoding="async" src="'+sprite(card)+'"></span>';
 }
 return {map,miniature};
})();
if(typeof module!=='undefined')module.exports=PaperEnemyPortrait;
