#!/usr/bin/env python3
"""Check revised whole-body action atlases. Optional Pillow comparison against a previous checkout.
The geometry checks do not replace a visual anatomical comparison."""
from pathlib import Path
from PIL import Image
import argparse,json,math
import numpy as np
p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path('.'));p.add_argument('--previous',type=Path);p.add_argument('--json',action='store_true');args=p.parse_args()
report={'hero':[],'enemy':[],'timing_only':[],'errors':[]}
for role,folder in [('hero','assets/heroes/redraw'),('enemy','assets/enemies/motion')]:
 d=args.root/'idle'/folder;m=json.loads((d/'manifest.json').read_text())
 old=None
 if args.previous:old=json.loads((args.previous/'idle'/folder/'manifest.json').read_text())
 for ident,row in m.items():
  acts=row if role=='hero' else row['actions']
  for kind,plan in acts.items():
   if not isinstance(plan,dict) or 'times' not in plan:continue
   frames=len(plan['times'])-1;cw=plan.get('cellWidth',512);path=args.root/'idle'/plan['file'] if plan.get('file') else d/f'{ident}-{kind}.webp'
   if plan.get('impactTiming'):report['timing_only'].append([ident,kind,plan['impactTiming']])
   try:im=Image.open(path).convert('RGBA')
   except Exception as e:report['errors'].append([ident,kind,str(e)]);continue
   if im.size!=(cw*frames,320) or max(im.size)>4096:report['errors'].append([ident,kind,'geometry',im.size])
   if not plan.get('impactTail'):continue
   hit=plan['releaseCell']
   if any(i<=hit or i>=frames for i in plan['impactTail']):report['errors'].append([ident,kind,'changed release/invalid cell'])
   rec={'id':ident,'kind':kind,'changed':plan['impactTail'],'cellWidth':cw,'bytes':path.stat().st_size}
   if old:
    oldp=old[ident] if role=='hero' else old[ident]['actions']
    o=oldp[kind];oldcw=o.get('cellWidth',512)
    if o['times'][hit]!=plan['times'][hit] or o['times'][-1]!=plan['times'][-1] or o['releaseCell']!=hit:report['errors'].append([ident,kind,'release/lock drift'])
    a=o['anchors'][hit];b=plan['anchors'][hit]
    if a is not None and (b is None or abs((a[0]-oldcw/2)-(b[0]-cw/2))>1e-5 or abs(a[1]-b[1])>1e-5):report['errors'].append([ident,kind,'release anchor drift',a,b])
    oldim=Image.open(args.previous/'idle'/folder/path.name).convert('RGBA')
    left=(cw-oldcw)//2
    if cw>=oldcw:
     a=np.asarray(oldim.crop((hit*oldcw,0,(hit+1)*oldcw,320)),dtype=np.int16);b=np.asarray(im.crop((hit*cw+left,0,hit*cw+left+oldcw,320)),dtype=np.int16)
     alpha=(a[:,:,3]>128)&(b[:,:,3]>128)
     mae=float(np.abs(a[:,:,:3]-b[:,:,:3])[alpha].mean()) if alpha.any() else math.inf
     rec['release_rgb_MAE']=round(mae,3)
     if mae>8:report['errors'].append([ident,kind,'release art changed',mae])
   report[role].append(rec)
print(json.dumps(report,ensure_ascii=False,indent=2) if args.json else {k:len(v) for k,v in report.items()})
raise SystemExit(bool(report['errors']))
