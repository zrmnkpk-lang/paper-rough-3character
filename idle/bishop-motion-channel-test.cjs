'use strict';
// End-to-end authoring registration contract: primary motion duration stays unchanged;
// only the explicit boss/ult preview and active-channel selector insert the 8-second hold.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),D=require('./enemy-motion.js');
const row=D.hero('boss').actions,hold=D.channel('boss','ult');
assert.deepEqual(row.skill.times,[0,.13,.25,.53,.7,.89,1.06,1.2]);
assert.equal(D.frame('boss','skill',.53).cell,3);
assert.deepEqual(D.point(D.frame('boss','skill',.53).src,3),{x:371/512,y:140/320});
assert.equal(D.duration('boss','ult'),1.8);
assert.equal(hold.duration,8);assert.equal(hold.times.at(-1),1.2);assert.equal(D.previewDuration('boss','ult'),9.53);
assert.equal(D.channelFrame('boss','ult',-1),null);assert.equal(D.channelFrame('boss','ult',8),null);
for(let i=0;i<hold.times.length-1;i++){
 const f=D.channelFrame('boss','ult',hold.times[i]+.00001);
 assert.equal(f.cell,i);assert.equal(f.cols,4);assert.equal(f.rows,1);assert.equal(f.cellWidth,512);
 assert.equal(D.channelFrame('boss','ult',hold.times[i]+1.2+.00001).cell,i);
 assert.deepEqual(D.point(f.src,i),{x:hold.anchors[i][0]/512,y:hold.anchors[i][1]/320});
 assert(fs.existsSync(path.join(__dirname,f.src.split('?')[0])));
}
assert.equal(D.previewFrame('boss','ult',.2).pose,'charge');
assert.equal(D.previewFrame('boss','ult',.62).pose,'channel-open');
assert.equal(D.previewFrame('boss','ult',8.619).pose,'channel-chant');
assert.equal(D.previewFrame('boss','ult',8.62).pose,'follow-through');
assert.equal(D.previewFrame('boss','ult',9.4).pose,'settle');
assert.equal(D.previewFrame('boss','ult',9.53),null);
assert.equal(D.channelFrame('swamp-witch','ult',.5),null);
assert.equal(D.previewDuration('swamp-witch','ult'),D.duration('swamp-witch','ult'));
assert.equal(D.previewDuration('boss','basic'),.8);assert.equal(D.previewDuration('boss','skill'),1.2);
console.log('Bishop corrosion/reused release, 4-frame looping channel, exactly 8 seconds, anchored release and unchanged non-channel durations verified');
