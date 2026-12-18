'use strict';
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict'), A=require('../idle/combat-status-art.js');
const root=path.resolve(__dirname,'../idle/assets/combat-status'),check=process.argv.includes('--check');
function publish(name,value){const p=path.join(root,name);if(check)assert.equal(fs.readFileSync(p,'utf8'),value,name);else{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,value)}}
const meta=A.assets.map(({glyph,...row})=>{
 if(row.status)publish('icons/'+row.id+'.svg',A.icon(row.id));
 publish('cues/'+row.id+'.svg',A.cue(row.id));
 return {...row,icon:row.status?'icons/'+row.id+'.svg':null,cueAsset:'cues/'+row.id+'.svg',mode:'once',pivot:{x:.5,y:row.anchor==='GROUND_FX'?.60:.50}};
});
publish('manifest.json',JSON.stringify({schemaVersion:1,iconViewBox:[24,24],cueViewBox:[256,256],entries:meta},null,2)+'\n');
console.log(meta.filter(x=>x.status).length+' status icons and '+meta.length+' one-shot cues '+(check?'verified':'written'));
