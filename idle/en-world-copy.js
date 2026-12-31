'use strict';
// English presentation only. IDs, rules and reward positions come from the combat engine.
const PaperEnglishWorld=(()=>{
 const foes={
  'lantern-guard':['Lantern Watchman','Lantern Ward','Barricade'],
  hound:['Gloom Hound','Snap','Throat Bite'],
  briarling:['Briarwood Cutter','Branch Hook','Splinter Sweep'],
  rootstalker:['Root Lurker','Ankle Snare','Root Cage'],
  archer:['Woodland Archer','Trial Shot','Shadowseeker'],
  'spore-moth':['Sporelight Moth','Spore Shake','Spore Cloud'],
  'rime-carver':['Herb Slinger','Quick Poultice','Field Remedy'],
  'marsh-caller':['Mossmire Caller','Wet Mist','Mire Haze'],
  'thorn-vicar':['Thorn Deacon','Briarseed Armor','Thorn Bastion'],
  'alpha-hound':['Blackthorn Hound','Rending Fangs','Bloodtrail Pounce'],
  'root-pikeman':['Root Pikeguard','Rootskewer','Twisted Javelin'],
  'mire-wraith':['Mire Wraith','Rot Siphon','Nightmare Snare'],
  'crow-bow':['Crowbranch Marksman','Crowfeather Cut','Severing Arrow'],
  moonwing:['Moonwing Moth','Falling Scales','Moon Dust'],
  'sap-hermit':['Resin Hermit','Draw Sap','Spring Sap'],
  'wood-oracle':['Deepwood Oracle','Knock on Wood','Cry of the Old Wood'],
  knight:['Iron Guard','Raise Shield','Iron Wall'],
  'gutter-hound':['Gutter Hound','Quick Bite','Scent of Blood'],
  lancer:['City Spearman','Spear Thrust','Cobblestone Skewer'],
  'rag-blade':['Alley Knifeman','Grazing Blade','Alley Slash'],
  'roof-crossbow':['Rooftop Crossbowman','Draw String','Roofbreaker Bolt'],
  'soot-moth':['Soot Moth','Soot Burst','Rolling Black Cloud'],
  apothecary:['Backstreet Apothecary','Reviving Needle','Midnight Remedy'],
  'bell-minder':['Bell Attendant','Offbeat Chime','Echo of the Silent Bell'],
  'city-halberd':['Iron Patrol Captain','Iron Fang','Break the Line'],
  'chain-mastiff':['Chained Mastiff','Rattle Chain','Marked Pounce'],
  'gate-shield':['Graygate Shieldbearer','Double Rivets','Shut the Gate'],
  'tar-wraith':['Tar Wraith','Cinder Feast','Silence the Streets'],
  'sealed-bow':['Tithehouse Crossbow Guard','Lead Etching','Tether Bolt'],
  'copper-wing':['Copperbell Moth','Bell Strike','Clashing Chimes'],
  seer:['Silent Seer','Hush','Seal of Silence'],
  'town-chorister':['Night Chorister','Clear Voice','Song of the Closed City'],
  'ashen-guard':['Ashen Guard','Salvaged Plate','Court Defense'],
  'crypt-hound':['Crypt Hound','Gnaw Bone','Soul Drag'],
  'tomb-spear':['Tomb Spearman','Snuff the Lamp','Coffin Piercer'],
  wraith:['Court Wraith','Cold Soul','Revenant Sweep'],
  'sepulcher-bow':['Sepulcher Archer','Mothflight Arrow','Lightless Arrow'],
  moth:['Night Moth','Stardust','Night Beneath the Wings'],
  vestal:['Candle Priest','Tend the Flame','Restore the Flame'],
  'lilac-scribe':['Violet Scribe','Ink Drop','Binding Seal'],
  'crown-knight':['Broken-Crown Knight','Gravestone Armor','Broken-Crown Bulwark'],
  'grave-lancer':['Last Oath Halberdier','Raise the Coffin','Falling Rampart'],
  'velvet-hound':['Velvet Hound','Silent Fangs','Twilight Hunt'],
  'throne-wraith':['Empty-Throne Wraith','Steal Warmth','Echo of the Empty Throne'],
  'violet-bow':['Bow of the Twilight King','Violet Etching','Pierce the Throne'],
  'crown-moth':['Cinder-Crown Moth King','Splintered Light','Falling Constellation'],
  'crypt-abbess':['Royal Crypt Abbess','Tend the Dead','Prayer Against Dawn'],
  'shroud-seer':['Crown Oracle','Fold the Stars','Hymn of the Last Night'],
  'demon-assassin':['Demon Hunter','Silencing Strike','Throatseeker Darts'],
  'swamp-witch':['Swamp Witch','Venomous Touch','Witch’s Brew'],
  bastion:['Gate Captain','Shield Slam','Bulwark Charge'],
  boss:['Duskmoon Bishop','Moonbind','Duskmoon Judgment'],
  regent:['Sun-Crowned Regent','Royal Brand','Coronation of Ash']
 };
 const gifts=[
  ['Everlasting Lantern','Party Max HP'],['Blade of the Sun','Party Attack'],
  ['Moth Dance','Party Rage Gain'],['Distant Starblade','Ranged Hero Attack'],
  ['Bladefront Oath','Melee Hero Attack'],['Heart of the Wall','Melee Hero Max HP'],
  ['Windchaser String','Ranged Hero Attack Speed']
 ];
 const guide=`<section class="how-to-play" aria-label="How to Play">
<p><strong>1. Gather your party.</strong> Open the book and enter the tavern. Pick three of the six travelers. The first pick becomes your leader. Use the crown to change leaders; only that hero’s leader skill is active. Select the gold arrow by the door to set out.</p>
<p><strong>2. Set your formation.</strong> Select a hero on the battlefield or their card, then select an allied tile. Select a teammate to swap their positions. You can also drag heroes to allied tiles. Put tougher heroes up front and ranged heroes behind them.</p>
<p><strong>3. Fight automatically.</strong> Select <b>Start Battle</b>. Heroes move, attack and cast on their own. Green shows health and gold shows Rage. Heroes normally gain 4.5 Rage per second, 3 per basic attack and 1.5 per damaging hit they take. At 100 Rage, they cast their ultimate when able. Select a hero card to pause and inspect their skills.</p>
<p><strong>4. Turn the page.</strong> After a win, the party regains 20% of max HP and fallen allies return. Choose an upgrade or blessing when offered. Recruit a fourth hero at Chapter 1, Stage 11, and a fifth at Chapter 2, Stage 9. Each chapter has 19 regular pages (14 battles and 5 events), followed by a boss. Choose between risks and rewards in story encounters; spend earned gold on blessings and relics at four caravan shops during your journey. If you lose, change your formation and retry.</p>
<p><strong>Your progress is saved in this browser.</strong> Use <b>Continue</b> on the cover to return. If you leave during a battle, you’ll resume at that stage’s formation screen.</p>
</section>`;
 return Object.freeze({
  chapters:Object.freeze(['Outer Woods','Palace City Plaza','Court of the Cinder Crown']),
  enemies:Object.freeze(Object.fromEntries(Object.entries(foes).map(([id,[name,skill,ult]])=>[id,Object.freeze({name,skill,ult})]))),
  blessings:Object.freeze(gifts.map(([name,label])=>Object.freeze({name,label}))),
  guide
 });
})();
if(typeof module!=='undefined')module.exports=PaperEnglishWorld;
