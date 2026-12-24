"""Warden pilot: identical painted master through a layered UV rig. No generated cels.
Usage: python authoring/bake.py --source ../assets/heroes/warden-idle.webp --out .
Requires Pillow, NumPy and SciPy. Counter-clockwise is negative in screen coordinates.
All pivots and controls use the game's 512x320 cell, foot origin (256,300).
"""
from pathlib import Path
import argparse, math, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator

P=argparse.ArgumentParser()
P.add_argument('--source',type=Path,default=Path('anchor-fix/natural/runtime/testroot/assets/heroes/warden-idle.webp'))
P.add_argument('--out',type=Path,default=Path('anchor-fix/rig-pilot'))
P.add_argument('--proof',action='store_true')
arg=P.parse_args(); out=arg.out;out.mkdir(parents=True,exist_ok=True)
S=2; W,H=512,320
master=Image.open(arg.source).convert('RGBA').resize((322,488),Image.Resampling.LANCZOS)
src=Image.new('RGBA',(W*S,H*S));src.paste(master,(176*S,56*S))
src=np.asarray(src).copy()
# Peel only the outside light paper edge. Restore a continuous paper cut after posing,
# so pieces expose NO white cut line at a joint.
rgb=src[:,:,:3].astype(float); al=src[:,:,3]/255.
light=(rgb[:,:,0]>150)&(rgb[:,:,1]>132)&(rgb[:,:,2]>104)&((rgb[:,:,0]-rgb[:,:,2])<78)
extent=al>.18
depth=nd.distance_transform_edt(extent)/S
edgezone=light&(depth<8)
paper=nd.binary_propagation(~extent,mask=(~extent)|edgezone)
paint=extent&~paper
# Interpolate the tiny antialiased separator between ink & rim (only at final export).
paint=nd.binary_closing(paint,iterations=1)&extent
def clean(m,min_area):
 lbl,n=nd.label(m,np.ones((3,3),int)); sizes=np.bincount(lbl.ravel())
 if len(sizes):sizes[0]=0
 return (sizes>=min_area)[lbl]
paint=clean(paint,65)
# Regions include the original ink on the SAME sheet; hidden portions are underpainted
# from the neighbouring sleeve/leather textile, never taken from independent poses.
def polygon(points):
 m=Image.new('L',(W*S,H*S));ImageDraw.Draw(m).polygon([(round(x*S),round(y*S)) for x,y in points],fill=255)
 return np.asarray(m)>0
M={}
def region(name,pts):
 M[name]=polygon(pts)&paint
# lower layers first; subsequent explicit ownership removes overlap.
region('rearLeg',[(225,215),(239,214),(249,210),(260,207),(261,213),(253,224),(245,235),(240,255),(241,305),(195,305),(195,253),(209,230)])
region('foreLeg',[(282,195),(289,183),(296,178),(310,182),(313,211),(318,245),(342,302),(278,304),(279,256),(279,230),(283,219),(275,213)])
region('foreArm',[(287,133),(294,138),(310,142),(342,175),(346,227),(309,230),(309,202),(297,195),(296,181),(290,172),(284,166),(280,155),(282,145)])
region('knifeArm',[(248,148),(255,142),(258,141),(260,150),(254,162),(246,175),(235,186),(228,202),(227,217),(216,236),(175,236),(169,196),(196,194),(211,189),(219,181),(228,174),(230,165),(235,158)])
# Cape lies on top of the quiet proximal arm, as it does in the original illustration.
region('cape',[(255,126),(270,121),(276,126),(267,131),(258,137),(246,142),(240,147),(234,149),(234,154),(229,159),(224,165),(218,170),(219,177),(215,183),(207,191),(203,181),(197,184),(187,193),(181,172),(187,143),(220,128),(238,123)])
# Anatomical core including the face and collar; weights preserve the face silhouette rigidly.
owner=np.zeros(paint.shape,dtype=np.uint8)
names=['body','rearLeg','foreLeg','foreArm','knifeArm','cape']
for i,name in enumerate(names[1:],1):owner[M[name]]=i
masks={name:clean(paint&(owner==i),38) for i,name in enumerate(names)}
# Build original textile under a cloak/hip/arm pivot, after separation.
def extend(name,pts,dx,dy,guard=None):
 mask=masks[name]; target=polygon(pts)&~mask
 if guard is not None:target&=guard
 # nearest texel from a visible swatch, selected along the original limb.
 iy,ix=np.where(target)
 if not len(iy):return
 sy=np.clip(iy+round(dy*S),0,H*S-1);sx=np.clip(ix+round(dx*S),0,W*S-1)
 _,indices=nd.distance_transform_edt(~mask,return_indices=True)
 t=colors[name];t[iy,ix]=src[indices[0,sy,sx],indices[1,sy,sx],:3]
 masks[name]=mask|target
colors={n:src[:,:,:3].copy() for n in names}
extend('rearLeg',[(246,185),(258,181),(268,184),(261,208),(250,225),(238,220),(241,204)],-6,16)
extend('foreLeg',[(270,181),(285,179),(293,183),(304,207),(297,219),(286,215),(274,202)],5,14)
extend('knifeArm',[(251,136),(260,133),(265,139),(256,154),(246,165),(238,162),(239,154)],-7,13)
extend('foreArm',[(280,131),(288,130),(294,142),(296,155),(289,162),(283,151)],5,14)
# A few pixels of the tunic were hidden under the original hanging elbows and arms.
extend('body',[(281,139),(287,137),(291,146),(291,160),(285,171),(279,169)],-5,0)
extend('body',[(249,145),(257,139),(257,167),(245,181),(239,179),(245,161)],9,1)
# Hair, chest, hip, cloth and two joint chains authored in reference space.
V=lambda *x:np.asarray(x,float)
hip=V(268,179);neck=V(275,113);hipL=V(257,180);kneeL=V(234,233);ankL=V(220,276)
hipR=V(280,179);kneeR=V(297,228);ankR=V(303,276)
shL=V(254,140);elL=V(237,162);wrL=V(224,189)
shR=V(285,137);elR=V(295,158);wrR=V(305,183)
knifeTip=V(182,203);knifeTipR=V(316,214)
def rot(a):
 a=np.deg2rad(a);return np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
def tx(x,p,q,ang):return (x-p)@rot(ang).T+q
def angle(x):return np.rad2deg(np.arctan2(x[1],x[0]))
def angleDiff(x):return (x+180)%360-180
def mix(a,b,t):return a+(b-a)*t[...,None]
def smoothstep(z):z=np.clip(z,0,1);return z*z*(3-2*z)
def ik(a,b,c,A,C,side,stretch=1.0):
 u=np.linalg.norm(b-a)*stretch;v=np.linalg.norm(c-b)*stretch
 D=C-A;dist=np.linalg.norm(D);e=D/max(dist,1e-9)
 dist=np.clip(dist,abs(u-v)+.001,u+v-.001);C=A+e*dist
 k=(u*u-v*v+dist*dist)/(2*dist);height=np.sqrt(max(0,u*u-k*k))
 B=A+e*k+np.array([-e[1],e[0]])*height*side
 return B,C
def anatomySide(a,b,c):
 q=c-a;d=b-a;return 1 if q[0]*d[1]-q[1]*d[0]>0 else -1
def segmentMap(x,a,b,A,B):
 ra=angleDiff(angle(B-A)-angle(b-a))
 # A tiny ankle reach correction is longitudinal only, not global scaling.
 unit=(b-a)/np.linalg.norm(b-a)
 extension=(np.linalg.norm(B-A)/np.linalg.norm(b-a)-1)*((x-a)@unit)
 return tx(x+extension[:,None]*unit,a,A,ra)
# Controls: pelvis travel + crouch, torso pitch, head counter-pitch, front foot,
# near wrist in world coordinates, knife swivel relative to forearm, guard wrist,
# cape offset angle, delayed tail, front foot heel and offhand swivel.
schema=['hipX','hipY','lean','head','frontFootX','frontFootY','knifeX','knifeY','wrist','guardX','guardY','cape','skirt','frontBoot','guardWrist']
neutral=[0,0,0,0,0,0,224,189,0,305,183,0,0,0,0]
# Entries between samples shape the continuous authoring curve; exported cels
# (0,.08,.15,.30,.55,.67) follow the same master trajectory.
keys=[
 (-.15,neutral),
 (0,[0,4,2.5,-1.5,0,0,218,195,-2,306,185,1,1,0,0]),
 (.08,[-2,10,7,-3,2,-.5,212,197,-27,316,191,4,3,-1,3]),
 (.15,[2,17,12,-6,10,-1,209,202,-59,321,194,8,7,-3,6]),
 (.23,[8,13,15,-7,18,-1,246,201,-43,328,194,13,11,-2,7]),
 (.30,[14,6,15,-8,22,0,345,152,-60,326,194,14,10,0,11]),
 (.39,[12,3,9,-5,20,0,336,132,-46,317,185,12,8,0,8]),
 (.55,[6,2,4,-1,12,0,326,140,-47,310,184,4,3,0,3]),
 (.67,[1,1,1.5,0,3,0,237,184,-13,305.5,181,2,2,0,1]),
 (.80,neutral)]
def curveAt(keys,t):
 ts,data=zip(*keys);return np.asarray(PchipInterpolator(ts,np.asarray(data),axis=0)(np.clip(t,ts[0],ts[-1])))
def getRig(p):
 dx,dy,lean,hr,fx,fy,kx,ky,wa,gx,gy,ca,sk,br,gw=p[:15]
 Hnew=hip+V(dx,dy)
 pelvis=lambda x:tx(x,hip,Hnew,lean*.24)
 trunk=lambda x:tx(x,hip,Hnew,lean)
 A=trunk(shL)+V(np.clip((kx-300)*.095,0,4.25),0); E,K=ik(shL,elL,wrL,A,V(kx,ky),anatomySide(shL,elL,wrL))
 G=trunk(shR); J,Q=ik(shR,elR,wrR,G,V(gx,gy),anatomySide(shR,elR,wrR))
 rx,ry,rr=p[15:18] if len(p)>15 else (0,0,0); rearTarget=ankL+V(rx,ry)
 HL=pelvis(hipL); legReach=np.linalg.norm(hipL-kneeL)+np.linalg.norm(kneeL-ankL); stretch=max(1.,(np.linalg.norm(rearTarget-HL)+.002)/legReach); KL,FL=ik(hipL,kneeL,ankL,HL,rearTarget,anatomySide(hipL,kneeL,ankL),stretch)
 HR=pelvis(hipR); frontTarget=ankR+V(fx,fy); frontReach=np.linalg.norm(hipR-kneeR)+np.linalg.norm(kneeR-ankR); stFront=max(1.,(np.linalg.norm(frontTarget-HR)+.002)/frontReach); KR,FR=ik(hipR,kneeR,ankR,HR,frontTarget,anatomySide(hipR,kneeR,ankR),stFront)
 # Assign the contact at the reference sole, not at the extremal weapon bounds.
 return locals()
def deformer(name,x,r):
 p=r['p'];dx,dy,lean,hr,fx,fy,kx,ky,wa,gx,gy,ca,sk,br,gw=p[:15]
 tr=r['trunk'];pe=r['pelvis']
 if name in ('body','cape'):
  if name=='cape':
   pin=V(270,127);return mix(tr(x),tx(x,pin,tr(pin),lean+ca),smoothstep((270-x[:,0])/58))
  b=mix(tr(x),pe(x),smoothstep((x[:,1]-150)/35))
  face=tx(x,neck,tr(neck),lean+hr)
  b=mix(b,face,smoothstep((121-x[:,1])/12))
  b=mix(b,tx(x,hip,pe(hip),lean*.24+sk),smoothstep((x[:,1]-179)/42))
  return b
 if name in ('rearLeg','foreLeg'):
  isfront=name=='foreLeg';a,b,c=(hipR,kneeR,ankR) if isfront else (hipL,kneeL,ankL)
  A,B,C=(r['HR'],r['KR'],r['FR']) if isfront else (r['HL'],r['KL'],r['FL'])
  heel=br if isfront else r['rr']
  # The rear boot remains on the ground even at maximum crouch.
  return mix(mix(segmentMap(x,a,b,A,B),segmentMap(x,b,c,B,C),smoothstep((x[:,1]-b[1]+5)/10)),tx(x,c,C,heel),smoothstep((x[:,1]-c[1]+4)/7))
 else:
  near=name=='knifeArm';a,b,c=(shL,elL,wrL) if near else (shR,elR,wrR)
  A,B,C=(r['A'],r['E'],r['K']) if near else (r['G'],r['J'],r['Q'])
  fore=angleDiff(angle(C-B)-angle(c-b))
  upper=segmentMap(x,a,b,A,B);lower=segmentMap(x,b,c,B,C)
  arm=mix(upper,lower,smoothstep((x[:,1]-b[1]+4)/8))
  end=tx(x,c,C,fore+(wa if near else gw))
  return mix(arm,end,smoothstep((x[:,1]-c[1]+3)/6))
# Build a mesh per layer; triangles rasterize to a fixed canvas with original
# texture coordinates. Limb bends do not recenter, rescale or refit a silhouette.
class Patch:
 def __init__(self,name):
  self.name=name; m=masks[name]; yy,xx=np.where(m);pad=4
  x0=max(0,int(xx.min()/S)-pad);x1=min(W,int(xx.max()/S)+pad+1);y0=max(0,int(yy.min()/S)-pad);y1=min(H,int(yy.max()/S)+pad+1)
  xs=np.arange(x0,x1+4,4);ys=np.arange(y0,y1+4,4);gx,gy=np.meshgrid(xs,ys);self.xy=np.stack([gx.ravel(),gy.ravel()],axis=1).astype(float)
  self.tris=[]
  for j in range(len(ys)-1):
   for i in range(len(xs)-1):
    local=m[ys[j]*S:(ys[j+1]+1)*S,xs[i]*S:(xs[i+1]+1)*S]
    if np.any(local):
     a=j*len(xs)+i;b=a+1;c=a+len(xs);d=c+1
     self.tris.extend([[a,b,d],[a,d,c]])
  self.tris=np.array(self.tris);self.layer=np.dstack([colors[name],m.astype(np.uint8)*255])
 def render(self,r):
  dest=deformer(self.name,self.xy,r)*S; orig=self.xy*S
  # Each triangle is painted from its invariant source UVs. Overlap and ordering
  # are explicit (far hand, legs/bodies, near hand, cloak).
  result=np.zeros((H*S,W*S,4),np.uint8)
  for idx in self.tris:
   t=dest[idx];a,b,c=t;v=b-a;w=c-a;det=v[0]*w[1]-v[1]*w[0]
   if abs(det)<.01:continue
   lx,ly=np.maximum(np.floor(t.min(0)).astype(int),[0,0]);hx,hy=np.minimum(np.ceil(t.max(0)).astype(int),[W*S-1,H*S-1])
   if hx<lx or hy<ly:continue
   yy,xx=np.mgrid[ly:hy+1,lx:hx+1];vx=xx+.5-a[0];vy=yy+.5-a[1]
   u=(vx*w[1]-vy*w[0])/det;q=(v[0]*vy-v[1]*vx)/det
   inside=(u>=-1e-7)&(q>=-1e-7)&(u+q<=1+1e-7)
   if not inside.any():continue
   U,V,T=orig[idx]; yy=yy[inside];xx=xx[inside];uv=U+u[inside,None]*(V-U)+q[inside,None]*(T-U)
   sx=np.clip(np.floor(uv[:,0]).astype(int),0,W*S-1);sy=np.clip(np.floor(uv[:,1]).astype(int),0,H*S-1)
   rgba=self.layer[sy,sx];finite=rgba[:,3]>0
   result[yy[finite],xx[finite]]=rgba[finite]
  return result
patches={n:Patch(n) for n in names}
def sample(p):
 r=getRig(p); canv=np.zeros((H*S,W*S,4),np.uint8)
 for n in ['foreArm','rearLeg','foreLeg','body','knifeArm','cape']:
  a=patches[n].render(r);valid=a[:,:,3]>0;canv[valid]=a[valid]
 ink=clean(nd.binary_opening(canv[:,:,3]>0,iterations=1),65)
 dist=nd.distance_transform_edt(~ink)/S
 # Cream edge with a hairline graphite/fibrous outer bevel. Keep this bound to
 # coverage instead of repainting the paper line in every layer's texture.
 yy,xx=np.mgrid[:H*S,:W*S];grain=1.4*np.sin(.57*xx+1.36*yy)+.9*np.sin(1.31*xx-.39*yy)
 # Reduce rim thickness in shallow closed recesses (underarm, separated cape
 # ribbons) so the joints do not resemble several independent paper stickers.
 crevice=nd.binary_fill_holes(nd.binary_closing(ink,iterations=6))&~ink
 width=np.where(crevice,1.55,3.12)
 A=np.clip((width-dist)*S+.5,0,1); ed=np.exp(-((dist-(width-.22))/.34)**2)
 shadow=np.exp(-((dist-.26)/.52)**2)
 for j,(base,k1,k2) in enumerate([(245,72,61),(226,80,62),(193,74,55)]):
  cl=np.clip(base-k1*ed-k2*shadow+grain-15*crevice,0,255);canv[:,:,j]=np.where(ink,canv[:,:,j],cl)
 canv[:,:,3]=(A*255).astype('uint8');fin=Image.fromarray(canv).resize((W,H),Image.Resampling.LANCZOS)
 points={k:r[k] for k in ['Hnew','A','E','K','G','J','Q','HL','KL','FL','HR','KR','FR']}
 points['neck']=r['trunk'](neck);points['rearSole']=r['FL']+(V(219,293)-ankL)@rot(r['rr']).T
 points['frontSole']=r['FR']+(V(302,293)-ankR)@rot(r['br']).T
 nearAngle=angleDiff(angle(r['K']-r['E'])-angle(wrL-elL))+r['wa']
 points['knifeTip']=tx(knifeTip,wrL,r['K'],nearAngle)
 points['guardTip']=tx(knifeTipR,wrR,r['Q'],angleDiff(angle(r['Q']-r['J'])-angle(wrR-elR))+r['gw'])
 return fin,{k:[round(float(z),3) for z in v] for k,v in points.items()}
def bake(name,times,curve):
 sheet=Image.new('RGBA',(len(times)*W,H));frames=[];metrics=[]
 for i,t in enumerate(times):
  im,pts=sample(curveAt(curve,t));frames.append(im);metrics.append(pts);sheet.paste(im,(i*W,0))
 sheet.save(out/f'warden-rig-{name}.webp',quality=94,method=6)
 return frames,metrics
rigNeutral,ip=sample(neutral)
# Reference cell 2: hold the actual game idle before/after the pilot. No fabricated
# first or final idle poses. Lossless WebP retains visible RGBA from source.
idleSheet=Image.open(arg.source.with_name('warden-motion.webp')).convert('RGBA')
idle=idleSheet.crop((2*W,0,3*W,H))
idle.save(out/'warden-rig-idle.webp',lossless=True,method=6)
basic,marks=bake('basic',[0,.08,.15,.30,.55,.67],keys)
# Tight, straight-legged scouting gait. Each boot travels backwards during 
# contact, forward on swing; there is never an airborne / running phase.
# The game movement controller (not this clip) translates the world root.
def walkPose(fx,fy,rx,ry,hipY,kSwing,gSwing,capeSwing,fheel,rheel):
 return [1.4,hipY,3.0,-2.2,fx-25,fy,224+kSwing,189+.25*kSwing,-.28*kSwing,
         305+gSwing,183+.18*gSwing,capeSwing,.45*capeSwing,fheel,-.28*gSwing,rx+32,ry,rheel]
walkTS=[0,.105,.21,.315,.42,.525,.63]
walkKeys=list(zip(walkTS,[
 walkPose(22.,0,-22.,0,1.0,-8,8,-2.4,0,0),
 walkPose(7.33,0,-12.,-6.2,3.6,-6,6,.6,0,-9),
 walkPose(-7.33,0,11.5,-10.3,1.35,3,-3,2.8,0,5),
 walkPose(-22.,0,22.,0,1.0,8,-8,2.5,0,0),
 walkPose(-12.,-6.2,7.33,0,3.6,6,-6,-.6,-9,0),
 walkPose(11.5,-10.3,-7.33,0,1.35,-3,3,-2.8,5,0),
 walkPose(22.,0,-22.,0,1.0,-8,8,-2.4,0,0)]))
walk,walkMarks=bake('walk',walkTS[:-1],walkKeys)
meta={'character':'warden','canvas':[W,H],'root':[256,300],'basic':{'times':[0,.08,.15,.30,.55,.67,.80],'frames':marks},'walk':{'times':walkTS,'frames':walkMarks,'loop':True,'rootMotion':False},'idle':ip}
# Per-piece source-space bounds and straight-alpha RGBA cutouts make this a
# re-authorable rig, rather than a closed distributable composed only of cels.
pack=out/'authoring'/'parts';pack.mkdir(parents=True,exist_ok=True)
manifest={'version':1,'hero':'warden','cell':[W,H],'sourceOversample':S,'anchor':[256,300],
'origins':{name:list(map(float,globals()[name])) for name in ['neck','hip','hipL','hipR','kneeL','kneeR','ankL','ankR','shL','shR','elL','elR','wrL','wrR','knifeTip','knifeTipR']},
'controls':schema+['rearFootX','rearFootY','rearBoot'],'basic':keys,'walk':walkKeys,
'layers':[],'painterOrder':['foreArm','rearLeg','foreLeg','body','knifeArm','cape']}
for name in manifest['painterOrder']:
 tex=Image.fromarray(np.dstack([colors[name],masks[name].astype(np.uint8)*255]));bb=tex.getbbox()
 tex.crop(bb).save(pack/(name+'.webp'),lossless=True,method=4)
 manifest['layers'].append({'id':name,'src':'parts/'+name+'.webp','originIn512Cell':[bb[0]/S,bb[1]/S],
  'textureSize':[bb[2]-bb[0],bb[3]-bb[1]],'uvMeshStep':4,'triangles':len(patches[name].tris)})
(out/'authoring'/'rig.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
(out/'warden-rig-points.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')
if arg.proof:
 (out/'proof').mkdir(exist_ok=True)
 from PIL import ImageFont
 ims=[idle,*basic,idle]; sheet=Image.new('RGB',(4*360,2*298),'#302e33');d=ImageDraw.Draw(sheet)
 for i,im in enumerate(ims):
  crop=im.crop((111,40,471,320));x=(i%4)*360;y=(i//4)*298;sheet.paste(crop,(x,y),crop)
  d.text((x+8,y+275),['idle','ready','load','wind-up','UPPER CUT','follow through','recover','idle'][i],fill='white')
 sheet.save(out/'proof'/'poses.jpg',quality=92)
 for n in names:
  a=np.dstack([colors[n],masks[n].astype('uint8')*255]);Image.fromarray(a).crop((332,95,688,610)).save(out/'proof'/f'{n}.png')
 print('basic bbox',[i.getbbox() for i in basic]);print('knives',[f['knifeTip'] for f in marks]);print('rear-foot',[f['rearSole'] for f in marks])
