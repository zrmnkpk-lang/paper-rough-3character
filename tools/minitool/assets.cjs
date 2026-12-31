'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const crypto = require('node:crypto');
const os = require('node:os');

// Downsample all cells in a strip by the same integral ratio. The ember
// renderer uses absolute 64 x 92 crops, so its atlas stays at source size.
function budget(name) {
  if (name.endsWith('ember-plume-cels.webp') || /^(report\/panel|interface-ui\/dialog\/)/.test(name)) return null;
  if (name.startsWith('heroes/')) {
    // Legacy fallback strips are compressed more aggressively in the mobile
    // package only; current walk and whole-body redraws keep their budget.
    if (!name.includes('/redraw') && /-(?:duo-basic|motion|basic)\./.test(name))
      return {scale: 0.5, quality: 65};
    if (/(?:-duo-walk|-ult-channel)\./.test(name))
      return {scale: 0.625, quality: 69};
    return {edge: name.includes('portrait') ? 240 : 392, quality: 73};
  }
  if (/^(enemies\/|(?:archer|bastion|boss|hound|knight|lancer|moth|regent|seer|wraith)\.)/.test(name))
    return {edge: 320, quality: 69};
  if (name.startsWith('battle-portraits/')) return {edge: 360, quality: 72};
  if (/^(skill-icons-role|glass|combat-status|projectiles)\//.test(name))
    return {edge: name.startsWith('skill-icons') ? 100 : 160, quality: 66};
  // The CSS border-image slices are measured on the original 832 × 1248 frame.
  if (name.startsWith('interface-ui/reward-')) return {edge: 1248, quality: 80};
  // The new encounter spreads and standees are scene art, not tiny icons.
  if (/^event-scenes\/twilight-broker-spread\./.test(name)) return {edge: 800, quality: 66};
  if (/^event-scenes\/twilight-broker-(?:npc|stall)\./.test(name)) return {edge: 480, quality: 68};
  if (name.includes('/')) return {edge: /^(report|interface-ui|scenery)\//.test(name) ? 640 : 295, quality: 64};
  return {edge: /^(desk-bg|book|vista|spread|loading)/.test(name) ? 1120 : 680, quality: 66};
}

module.exports = async function assets(source, dest) {
  const cache = path.join(os.tmpdir(), 'traveler-webp-v1');
  fs.mkdirSync(cache, {recursive:true});
  // Old enemy key sheets are needed by the workbench, not the player.
  // Keep every exact runtime atlas, even when the old directory is still used.
  const enemyMotion = require(path.join(source, '..', 'enemy-motion.js'));
  const liveEnemySheets = new Set(enemyMotion.ids.flatMap(id =>
    ['basic','skill','ult'].map(kind => enemyMotion.frame(id,kind,0)?.src?.split('?')[0]?.replace(/^assets\//,''))));
  const queue = fs.readdirSync(source, {recursive:true}).map(p => p.split(path.sep).join('/'))
    .filter(p => /\.(webp|svg|png)$/.test(p) && !/^(review\/|releases\/|keys\/|book-cover-front\.|spread-tavern-floor\.|popup-tavern-walls\.)/.test(p))
    .filter(p => !p.startsWith('enemies/motion/') || liveEnemySheets.has(p));
  const sizes = {};
  async function worker() {
    while (queue.length) {
      const name = queue.pop();
      const target = path.join(dest, name.replace(/\.png$/, '.webp'));
      fs.mkdirSync(path.dirname(target), {recursive:true});
      const data = fs.readFileSync(path.join(source, name));
      const spec = budget(name);
      let result = data;
      if (spec && !name.endsWith('.svg')) {
        const hash = crypto.createHash('sha256').update(data).update(JSON.stringify(spec)).digest('hex');
        const file = path.join(cache, hash + '.webp');
        if (!fs.existsSync(file)) {
          const img = sharp(data);
          const {width, height} = await img.metadata();
          if (spec.scale) img.resize(Math.round(width * spec.scale), Math.round(height * spec.scale), {fit:'fill'});
          else img.resize(spec.edge, spec.edge, {fit:'inside', withoutEnlargement:true});
          const buf = await img.webp({quality:spec.quality, alphaQuality:73, effort:5}).toBuffer();
          fs.writeFileSync(file, buf);
        }
        result = fs.readFileSync(file);
        if (name.endsWith('.webp') && result.length > data.length) result = data;
      }
      fs.writeFileSync(target, result);
      const group = name.includes('/') ? name.split('/')[0] : 'root';
      sizes[group] = (sizes[group] || 0) + result.length;
    }
  }
  await Promise.all(Array.from({length:4}, worker));
  console.log('Artwork bytes', sizes, Object.values(sizes).reduce((a,b) => a+b, 0));
};
