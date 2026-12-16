'use strict';
/* Normal-attack art only. x/y are inside full, unmirrored source cells/images. */
const PaperProjectiles=(()=>{
 const freeze=spec=>Object.freeze(Object.fromEntries(Object.entries(spec).map(([id,row])=>[id,Object.freeze(row)])));
 const types=freeze({
 "arrow":{"src":"assets/projectiles/arrow.svg","label":"箭矢","width":64,"anchorX":0.95833,"anchorY":0.5,"arc":0,"color":"#c6c98c"},
 "bolt":{"src":"assets/projectiles/bolt.svg","label":"重弩矢","width":66,"anchorX":0.95833,"anchorY":0.5,"arc":0,"color":"#c7caaa"},
 "shot":{"src":"assets/projectiles/shot.svg","label":"铅弹","width":37,"anchorX":0.86667,"anchorY":0.5,"arc":0,"color":"#e2a766"},
 "vial":{"src":"assets/projectiles/vial.svg","label":"炼金投瓶","width":41,"anchorX":0.45,"anchorY":0.5,"arc":19,"color":"#a2c790"},
 "tool":{"src":"assets/projectiles/tool.svg","label":"旋转扳手","width":48,"anchorX":0.48333,"anchorY":0.5,"arc":16,"color":"#d29d73"},
 "thorn":{"src":"assets/projectiles/thorn.svg","label":"荆刺","width":56,"anchorX":0.93333,"anchorY":0.5,"arc":0,"color":"#a2c685"},
 "fire":{"src":"assets/projectiles/fire.svg","label":"焰弹","width":57,"anchorX":0.91667,"anchorY":0.54688,"arc":0,"color":"#ff8e59"},
 "ice":{"src":"assets/projectiles/ice.svg","label":"冰棱","width":58,"anchorX":0.94167,"anchorY":0.48438,"arc":0,"color":"#afe7f7"},
 "light":{"src":"assets/projectiles/light.svg","label":"圣言光矢","width":53,"anchorX":0.875,"anchorY":0.5,"arc":0,"color":"#f5db91"},
 "note":{"src":"assets/projectiles/note.svg","label":"声符","width":43,"anchorX":0.53333,"anchorY":0.5,"arc":0,"color":"#e7a9d4"},
 "spore":{"src":"assets/projectiles/spore.svg","label":"孢子团","width":47,"anchorX":0.50833,"anchorY":0.51562,"arc":10,"color":"#c9b079"},
 "wind":{"src":"assets/projectiles/wind.svg","label":"风刃","width":58,"anchorX":0.90833,"anchorY":0.48438,"arc":0,"color":"#b8e7df"},
 "void":{"src":"assets/projectiles/void.svg","label":"幽能裂片","width":54,"anchorX":0.90833,"anchorY":0.5,"arc":0,"color":"#c48ed4"},
 "petal":{"src":"assets/projectiles/petal.svg","label":"花瓣","width":46,"anchorX":0.78333,"anchorY":0.46875,"arc":8,"color":"#eba7bd"},
 "soulfire":{"src":"assets/projectiles/soulfire.svg","label":"灵火","width":55,"anchorX":0.90833,"anchorY":0.5,"arc":0,"color":"#a6dcae"}
 });
 const heroes=freeze({
 "hunter":{"x":0.65234375,"y":0.375,"facing":1,"note":"Arrow shaft travels from bow arrow-rest, not rear draw hand.","weapon":"arrow"},
 "ember":{"x":0.705078125,"y":0.421875,"facing":1,"note":"Use the glowing crown of the forward fire staff.","weapon":"fire"},
 "gunslinger":{"x":0.658203125,"y":0.253125,"facing":1,"note":"Use the metal muzzle just before the baked muzzle flash.","weapon":"shot"},
 "frostmage":{"x":0.720703125,"y":0.446875,"facing":1,"note":"Start from the forward blue crystal head.","weapon":"ice"},
 "cleric":{"x":0.58203125,"y":0.334375,"facing":1,"note":"Open casting palm above the spellbook, not detached paper light.","weapon":"light"},
 "druid":{"x":0.712890625,"y":0.428125,"facing":1,"note":"The floral/seed head of the horizontal living staff.","weapon":"thorn"},
 "bard":{"x":0.546875,"y":0.38125,"facing":1,"note":"The lute strings near the plucking hand, not the detached musical note.","weapon":"note"},
 "alchemist":{"x":0.587890625,"y":0.309375,"facing":1,"note":"Center of the extended throwing palm, not the already airborne flask.","weapon":"vial"},
 "blossom":{"x":0.68359375,"y":0.29375,"facing":1,"note":"Flower tip of the wand, not the detached petal.","weapon":"petal"},
 "witchdoctor":{"x":0.712890625,"y":0.415625,"facing":1,"note":"Glowing forward orb in the crown of the staff.","weapon":"soulfire"},
 "tinkerer":{"x":0.587890625,"y":0.384375,"facing":1,"note":"Extended throwing palm, not the already-airborne wrench.","weapon":"tool"},
 "stormcaller":{"x":0.708984375,"y":0.371875,"facing":1,"note":"Center of the forward golden spiral staff head.","weapon":"wind"}
 });
 const enemies=freeze({
 "archer":{"x":0.785,"y":0.53,"weapon":"arrow","facing":1},
 "spore-moth":{"x":0.85,"y":0.43,"weapon":"spore","facing":1},
 "rime-carver":{"x":0.205,"y":0.08,"weapon":"vial","facing":1},
 "marsh-caller":{"x":0.93,"y":0.54,"weapon":"thorn","facing":1},
 "crow-bow":{"x":0.92,"y":0.36,"weapon":"arrow","facing":1},
 "moonwing":{"x":0.87,"y":0.535,"weapon":"spore","facing":1},
 "sap-hermit":{"x":0.885,"y":0.445,"weapon":"fire","facing":1},
 "wood-oracle":{"x":0.915,"y":0.325,"weapon":"thorn","facing":1},
 "roof-crossbow":{"x":0.945,"y":0.255,"weapon":"bolt","facing":1},
 "soot-moth":{"x":0.865,"y":0.59,"weapon":"spore","facing":1},
 "apothecary":{"x":0.925,"y":0.25,"weapon":"vial","facing":1},
 "bell-minder":{"x":0.875,"y":0.565,"weapon":"note","facing":1},
 "sealed-bow":{"x":0.915,"y":0.245,"weapon":"bolt","facing":1},
 "copper-wing":{"x":0.89,"y":0.305,"weapon":"note","facing":1},
 "seer":{"x":0.885,"y":0.115,"weapon":"void","facing":1},
 "town-chorister":{"x":0.865,"y":0.28,"weapon":"note","facing":1},
 "sepulcher-bow":{"x":0.955,"y":0.375,"weapon":"arrow","facing":1},
 "moth":{"x":0.775,"y":0.56,"weapon":"void","facing":1},
 "vestal":{"x":0.885,"y":0.63,"weapon":"fire","facing":1},
 "lilac-scribe":{"x":0.765,"y":0.73,"weapon":"void","facing":1},
 "violet-bow":{"x":0.87,"y":0.44,"weapon":"arrow","facing":1},
 "crown-moth":{"x":0.88,"y":0.395,"weapon":"void","facing":1},
 "crypt-abbess":{"x":0.905,"y":0.48,"weapon":"light","facing":1},
 "shroud-seer":{"x":0.875,"y":0.105,"weapon":"void","facing":1},
 "boss":{"x":0.965,"y":0.11,"weapon":"void","facing":1},
 "regent":{"x":0.825,"y":0.47,"weapon":"void","facing":1}
 });
 return Object.freeze({types,heroes,enemies});
})();
if(typeof module!=='undefined')module.exports=PaperProjectiles;
