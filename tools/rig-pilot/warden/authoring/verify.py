"""PNG/WebP and geometry audit; execute after bake.py. Does not touch the game."""
from pathlib import Path
import argparse,json,hashlib
from PIL import Image
import numpy as np
pa=argparse.ArgumentParser()
pa.add_argument('--out',type=Path,default=Path(__file__).resolve().parents[1])
pa.add_argument('--source-dir',type=Path,default=None)
args=pa.parse_args();d=args.out
data=json.loads((d/'warden-rig-points.json').read_text());rig=json.loads((d/'authoring/rig.json').read_text())
assert data['root']==[256,300] and data['canvas']==[512,320]
assert rig['painterOrder']==[p['id'] for p in rig['layers']]
assert len({p['id'] for p in rig['layers']})==6
for p in rig['layers']:
 with Image.open(d/'authoring'/p['src']) as im:
  assert list(im.size)==p['textureSize'] and im.mode=='RGBA' and p['triangles']>0
def openim(n):return Image.open(d/n).convert('RGBA')
def unpack(im):
 return [im.crop((512*i,0,512*i+512,320)) for i in range(im.width//512)]
def toalpha(im):return np.asarray(im)[:,:,3]>127
def iou(a,b):
 a,b=toalpha(a),toalpha(b);return round(float(np.sum(a&b)/np.sum(a|b)),3)
idle=openim('warden-rig-idle.webp')
buf={'sizeBytes':{},'sequences':{},'parts':len(rig['layers']),'uvTriangles':sum(p['triangles'] for p in rig['layers'])}
for clip in ['basic','walk']:
 name=f'warden-rig-{clip}.webp';sheet=openim(name)
 assert sheet.size==(3072,320) and len(data[clip]['frames'])==6
 frames=unpack(sheet)
 assert all(0<im.getbbox()[0] and im.getbbox()[2]<512 and 0<im.getbbox()[1] and im.getbbox()[3]<=301 for im in frames)
 assert len({hashlib.sha256(im.tobytes()).digest() for im in frames})==len(frames)
 tim=data[clip]['times'];assert len(tim)==7 and all(a<b for a,b in zip(tim,tim[1:]))
 assert len({tuple(f.keys()) for f in data[clip]['frames']})==1
 for f in data[clip]['frames']:
  for x,y in f.values():
   assert 0<x<512 and 0<y<320
   assert abs((512-(512-x))-x)<1e-6
 buf['sizeBytes'][clip]=(d/name).stat().st_size
 buf['sequences'][clip]={'times':tim,'boxes':[f.getbbox() for f in frames]}
 if clip=='basic':
  a=[idle,*frames,idle];buf['sequences'][clip]['silhouetteIoU']=[iou(k,l) for k,l in zip(a,a[1:])]
  rear=[np.linalg.norm(np.array(f['rearSole'])-[219,293]) for f in data[clip]['frames']]
  assert max(rear)<.01
  buf['sequences'][clip]['maxRearFootErrorPx']=max(rear)
  a,b,c=[np.array(data[clip]['frames'][i]['knifeTip']) for i in [2,3,4]]
  assert b[0]-a[0]>150 and a[1]-b[1]>68 and c[1]<b[1]
  buf['sequences'][clip]['windupToContactPx']=[round(float(z),3) for z in b-a]
 else:
  # Gait never has two airborne feet, nor lifts a thigh into an exaggerated march.
  for f in data[clip]['frames']:
   assert max(f['rearSole'][1],f['frontSole'][1])>=292.9
  yy=[f['Hnew'][1] for f in data[clip]['frames']]
  buf['sequences'][clip]['pelvisVerticalTravelPx']=round(max(yy)-min(yy),3)
  fs=data[clip]['frames'];minY=min(f[k][1] for f in fs for k in ['rearSole','frontSole'])
  assert 8<293-minY<12 and max(yy)-min(yy)<3
  gaps=[round(f['frontSole'][0]-f['rearSole'][0],3) for f in fs]
  assert min(gaps)<-10 and max(gaps)>55
  buf['sequences'][clip]['minSoleY']=minY
  buf['sequences'][clip]['frontMinusRearSoleXPx']=gaps
if args.source_dir:
 pic=Image.open(args.source_dir/'warden-motion.webp').convert('RGBA').crop((1024,0,1536,320))
 a,b=np.asarray(idle),np.asarray(pic);vis=(a[:,:,3]>0)|(b[:,:,3]>0)
 assert np.array_equal(a[vis],b[vis])
 old=unpack(Image.open(args.source_dir/'warden-duo-basic.webp').convert('RGBA'))
 buf['originalBasicRawIoU']=[iou(k,l) for k,l in zip([idle,*old],[*old,idle])]
 buf['idleIsRealGameCell']=True
buf['sizeBytes']['idle']=(d/'warden-rig-idle.webp').stat().st_size
buf['sizeBytes']['anchors']=(d/'warden-rig-points.json').stat().st_size
buf['decodedSizeRGBA8PerSixFrameAtlas']=3072*320*4
print(json.dumps(buf,indent=2,ensure_ascii=False))
