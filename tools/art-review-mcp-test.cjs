'use strict';
/* Set NODE_PATH to a temp install of @modelcontextprotocol/sdk@1 for the optional real-client smoke test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {openBridge,parseLedger}=require('./art-review-mcp.cjs');
const repo=path.resolve(__dirname,'..'),server=path.resolve(__dirname,'art-review-mcp.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'paper-review-test-')), file=path.join(dir,'reviews.json');
const old='2026-11-30T09:15:00.000Z';
const source={schemaVersion:1,descriptions:[{characterId:'hero:hunter',text:'保留弓身纸雕纹理',updatedAt:old}],feedback:[
 {id:'note-arrow',characterId:'hero:hunter',assetId:'projectile.basic',text:'弓箭应从搭箭点射出［只是验收数据］',status:'open',createdAt:old,updatedAt:old},
 {id:'note-character',characterId:'enemy:bastion',assetId:null,text:'保留绿铜色',status:'open',createdAt:old,updatedAt:old},
 {id:'note-motion',characterId:'hero:hunter',assetId:'atlas.walk',text:'核对步幅［验收数据］',status:'done',createdAt:old,updatedAt:old}
]};
(async()=>{
 try{
  fs.writeFileSync(file,JSON.stringify(source));
  const local=openBridge({repo,ledger:file});
  assert.equal(local.pending().total,2);
  assert.equal(local.pending({limit:1}).nextCursor,1);
  const q=local.context({feedbackId:'note-arrow'});
  assert.equal(q.index.characterId,'hero:hunter');
  assert.equal(q.index.assets[0].assetId,'projectile.basic');
  assert.match(q.index.assets[0].path,/idle\/assets\/projectiles\//);
  assert.match(q.index.assets[0].view,/character=hero%3Ahunter&asset=projectile\.basic/);
  assert.equal(q.index.assets[0].exists,true);
  assert.equal(q.characterDescription,source.descriptions[0].text);
  const walk=local.context({feedbackId:'note-motion'}).index.assets[0];
  assert.equal(walk.path,'idle/assets/heroes/hunter-duo-walk.webp');
  assert.equal(walk.exists,true);
  assert.ok(walk.relatedPaths.some(x=>x.path==='idle/duo-motion.js'&&x.exists===true));
  assert.throws(()=>local.complete({feedbackId:'note-arrow',expectedUpdatedAt:'2000-01-01T00:00:00.000Z',changeRef:'test',summary:'test'}),/已更新/);
  assert.throws(()=>local.complete({feedbackId:'note-arrow',expectedUpdatedAt:old,changeRef:'test',summary:'test',assetIds:['../invalid']}),/有效/);
  const call=spawnSync(process.execPath,[server,'--ledger',file,'complete','--feedback-id','note-arrow','--expected-updated-at',old,
   '--change-ref','abcdef0','--summary','调整箭头素材和搭箭点'],{encoding:'utf8'});
  assert.equal(call.status,0,call.stderr);
  const result=JSON.parse(call.stdout);
  assert.equal(result.status,'done');assert.equal(result.assetId,'projectile.basic');
  assert.equal(path.extname(result.changedAssets[0].path),'.webp');
  assert.ok(result.changedAssets[0].relatedPaths.some(q=>q.path==='idle/assets/projectiles/arrow.svg'&&q.exists));
  const after=parseLedger(fs.readFileSync(file,'utf8'));assert.equal(after.feedback[0].status,'done');
  assert.deepEqual(after.feedback[0].completion.assetIds,['projectile.basic']);
  assert.equal(local.pending().items[0].feedbackId,'note-character');
  const cli=spawnSync(process.execPath,[server,'--ledger',file,'pending'],{encoding:'utf8'});
  assert.equal(JSON.parse(cli.stdout).total,1);
  assert.throws(()=>parseLedger(JSON.stringify({...source,feedback:[source.feedback[0],source.feedback[0]]})),/重复/);
  let sdk;
  try{sdk=[require('@modelcontextprotocol/sdk/client/index.js'),require('@modelcontextprotocol/sdk/client/stdio.js')]}catch(e){
   if(e.code!=='MODULE_NOT_FOUND')throw e;
  }
  if(sdk){
   const client=new sdk[0].Client({name:'art-review-smoke-test',version:'1.0.0'});
   const transport=new sdk[1].StdioClientTransport({command:process.execPath,args:[server,'--ledger',file,'stdio']});
   try{
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length,3);
    const current=await client.callTool({name:'list_pending_art_reviews',arguments:{}});
    assert.equal(current.structuredContent.items[0].feedbackId,'note-character');
    const target=await client.callTool({name:'get_art_review_context',arguments:{feedbackId:'note-character'}});
    assert.equal(target.structuredContent.index.characterId,'enemy:bastion');
    const complete=await client.callTool({name:'complete_art_review',arguments:{feedbackId:'note-character',expectedUpdatedAt:old,
     changeRef:'abcdef0',summary:'核对卫长资产',assetIds:['standing']}});
    assert.equal(complete.structuredContent.status,'done');
    assert.match(complete.structuredContent.changedAssets[0].path,/idle\/assets\/bastion\.webp/);
    assert.equal(local.pending().total,0);
    console.log('Official SDK MCP stdio: initialize, list, read, resolve, persist.');
   }finally{await client.close()}
  }
  console.log('CLI, stable asset references, private ledger validation and stale update rejection passed.');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
