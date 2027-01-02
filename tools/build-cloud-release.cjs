'use strict';
// Production build deliberately excludes the old game, frozen Beta and dev HTML
// entry points. The raw idle/ files remain fully usable without a server.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),src=path.join(root,'idle'),out=path.join(root,'dist','cloud-public');
// Only this dedicated, generated build output is replaced.
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const item of fs.readdirSync(src,{withFileTypes:true})){
 if(item.isFile()&&/\.(?:js|css)$/.test(item.name))fs.copyFileSync(path.join(src,item.name),path.join(out,item.name));
}
for(const dir of ['assets','vendor']){
 fs.cpSync(path.join(src,dir),path.join(out,dir),{recursive:true,filter:p=>!p.replace(/\\/g,'/').includes('/assets/releases')});
}
for(const f of ['guest-client.js','guest.css'])fs.copyFileSync(path.join(root,'cloud',f),path.join(out,f));
for(const page of ['index.html','en.html']){
 const html=fs.readFileSync(path.join(src,page),'utf8');
 const app=html.match(/<script src="(app\.js[^"]*)"><\/script>/);if(!app)throw Error('Missing app entry');
 const production=html.replace('</head>','<link rel="stylesheet" href="guest.css?v=1"></head>').replace(app[0],'<script src="guest-client.js?v=1"></script><script>PaperGuest.start('+JSON.stringify(app[1])+')</script>');
 fs.writeFileSync(path.join(out,page),production);
}
fs.copyFileSync(path.join(root,'PAPERTRAILS-LICENSE.txt'),path.join(out,'PAPERTRAILS-LICENSE.txt'));
fs.writeFileSync(path.join(out,'_headers'),'/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: same-origin\n  X-Frame-Options: SAMEORIGIN\n/api/*\n  Cache-Control: no-store\n');
fs.writeFileSync(path.join(out,'_routes.json'),JSON.stringify({version:1,include:['/api/*'],exclude:[]}));
console.log('Official build:',out);
