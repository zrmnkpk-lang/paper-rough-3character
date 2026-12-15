'use strict';
const PaperSize=Object.freeze({"warden":0.9,"hunter":0.9,"ember":0.8,"paladin":1,"gunslinger":1,"axeman":1.1,"frostmage":0.9,"cleric":0.9,"swordsman":1,"druid":1,"bard":0.9,"nightwatch":1,"captain":1,"alchemist":0.8,"blossom":0.8,"witchdoctor":0.95,"tinkerer":0.9,"stormcaller":0.9});
const PaperGrid=Object.freeze({"aspect":"512 / 320","empty":-0.0625,"factor":1.3114754098360655,"cols":4,"rows":2});
const PaperNeutralRatio=Object.freeze(Object.fromEntries(Object.keys(PaperSize).map(id=>[id,PaperGrid.factor])));
