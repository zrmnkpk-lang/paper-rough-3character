#!/usr/bin/env python3
"""Offline actor-motion shipping audit (no Pillow or network). From a game checkout:
python3 tools/audit-motion-assets.py --root . --basic 6 --json
Exit nonzero on missing art or geometry that does not match the production layout.
"""
import argparse, collections, json, re, subprocess, sys
from pathlib import Path


def webp_dimensions(path):
    with path.open('rb') as f:
        if f.read(4) != b'RIFF': raise ValueError('not a RIFF file')
        f.read(4)
        if f.read(4) != b'WEBP': raise ValueError('not WebP')
        while hdr:=f.read(8):
            if len(hdr)<8: break
            kind,n=hdr[:4],int.from_bytes(hdr[4:8],'little')
            data=f.read(min(n,10)); f.seek(n-len(data)+(n&1),1)
            if kind==b'VP8X' and len(data)>=10:
                return tuple(int.from_bytes(data[j:j+3],'little')+1 for j in (4,7))
            if kind==b'VP8 ' and len(data)>=10 and data[3:6]==b'\x9d\x01\x2a':
                return tuple(int.from_bytes(data[j:j+2],'little')&16383 for j in (6,8))
            if kind==b'VP8L' and len(data)>=5 and data[0]==47:
                v=int.from_bytes(data[1:5],'little'); return (1+(v&16383),1+((v>>14)&16383))
    raise ValueError('no WebP image header')


def runtime_layout(root):
    # Read the same active exports as the game, never enumerate archived filenames.
    js=r"""
const path=require('node:path'),dir=process.argv[1];
const d=require(path.join(dir,'duo-motion.js'));const h=require(path.join(dir,'skill-hero-data.js'));
const actual=Object.keys(h).filter(k=>k.startsWith('hero:')).map(k=>k.slice(5)).sort();
if(JSON.stringify(actual)!==JSON.stringify([...d.ids].sort()))throw Error('motion and hero rosters differ');
const out={};for(const id of actual){const row={motion:['assets/heroes/'+id+'-motion.webp',4,2,8,512]};
for(const k of ['basic','walk','skill','ult']){const times=d.times(id,k);if(!times||times.length<2)throw Error(id+': no '+k+' plan');const frames=times.slice(0,-1).map((t,i)=>d.frame(id,k,(t+times[i+1])/2));if(!frames.every((f,i)=>f&&f.src===frames[0].src&&f.cols===frames[0].cols&&f.rows===frames[0].rows&&f.cell===i))throw Error(id+': invalid '+k+' atlas mapping');let f=frames[0];row[k]=[f.src.split('?')[0],f.cols,f.rows,frames.length,f.cellWidth||512];}out[id]=row;}console.log(JSON.stringify(out));
"""
    proc=subprocess.run(['node','-e',js,str((root/'idle').resolve())],capture_output=True,text=True,check=False)
    if proc.returncode:raise ValueError('could not load game motion metadata: '+proc.stderr.strip())
    return json.loads(proc.stdout)


def audit(root,basic=None,allow_five=()):
    lay=runtime_layout(root);ids=list(lay);errors=[];data={};by_family=collections.defaultdict(int);counts={}
    for typo in sorted(set(allow_five)-set(ids)): errors.append(f'unknown --allow-five hero: {typo}')
    for hero in ids:
        e=d=0
        for name,(src,cx,cy,cells,cw) in lay[hero].items():
            if '..' in Path(src).parts or not re.fullmatch(r'assets/heroes/(?:redraw(?:-abc)?/)?[a-z0-9-]+\.webp',src): raise ValueError('unexpected runtime art URL: '+src)
            path=root/'idle'/src
            if name=='basic':counts[hero]=cells
            expect=5 if hero in allow_five else basic
            if (name=='basic' and expect and cells!=expect) or (name=='skill' and cells!=7) or (name=='ult' and cells!=8) or cells>cx*cy: errors.append(f'{hero}:{name}: unexpected runtime cell count {cells}')
            try: w,height=webp_dimensions(path)
            except (OSError,ValueError) as ex: errors.append(f'{path.name}: {ex}');continue
            if (w,height)!=(cw*cx,320*cy) or max(w,height)>4096: errors.append(f'{path.name}: {w}x{height}, expected {cw*cx}x{320*cy}, edge cap 4096')
            size=path.stat().st_size;e+=size;d+=w*height*4;by_family[name]+=size
        data[hero]=(e,d)
    party=lambda k: [sum(sorted(v[0] for v in data.values())[:k]), sum(sorted(v[0] for v in data.values())[-k:])]
    all_shipped=[p for p in (root/'idle').rglob('*') if p.is_file() and not p.relative_to(root).as_posix().startswith('idle/assets/releases/') and ((x:=p.relative_to(root).as_posix()).startswith(('idle/assets/','idle/vendor/')) or re.fullmatch(r'idle/[^/]+\.(?:html|js|css)',x))]
    return {'heroes':len(ids),'files_expected':sum(map(len,lay.values())),'basic_cells_by_hero':counts,'legacy_five_basics':[h for h,c in counts.items() if c==5],'walk_cells_by_hero':{h:r['walk'][3] for h,r in lay.items()},'encoded_bytes_by_family':dict(by_family),'actor_encoded_bytes':sum(v[0] for v in data.values()),'actor_rgba8_bytes_full_roster':sum(v[1] for v in data.values()),'party_five_encoded_bytes_range':party(5),'party_five_rgba8_upper_estimate':sum(sorted(v[1] for v in data.values())[-5:]),'dev_idle_deploy_bytes_without_beta':sum(p.stat().st_size for p in all_shipped),'geometry_errors':errors}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path('.'));p.add_argument('--basic',type=int,choices=(5,6),default=None);p.add_argument('--allow-five',default='',help='comma-separated explicit exceptions to --basic 6');p.add_argument('--json',action='store_true');args=p.parse_args();r=audit(args.root,args.basic,tuple(filter(None,args.allow_five.split(','))));print(json.dumps(r,indent=2) if args.json else '\n'.join(f'{k}: {v}' for k,v in r.items()));sys.exit(bool(r['geometry_errors']))
