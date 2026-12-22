"""Offline optical material bake: seven local parcels x seven solutions, no whole-effect frames."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
N=144
y,x=np.mgrid[-1:1:complex(N),-1:1:complex(N)]
sat=lambda a:np.clip(a,0,1)
def bake(i,bright,dark):
 rng=np.random.default_rng(1782+i*129)
 def noise(n,xx=x,yy=y):
  return map_coordinates(rng.normal(0,1,(n,n)),[(yy+1)*n*.38+n*.08,(xx+1)*n*.38+n*.12],order=3,mode='wrap')
 w,v=noise(5),noise(6)
 n=noise(11,x+w*.07,y+v*.10)*.53+noise(22,x+w*.065,y+v*.07)*.28+noise(42)*.13+noise(80)*.055
 r=np.hypot(x,y);a=np.arctan2(y,x);bright=np.array(bright)[:,None,None];dark=np.array(dark)[:,None,None];sky=np.array([237,237,221])[:,None,None]
 if i in (2,3):
  density=sat((1-r**1.5)*1.15-.34+w*.14+n*.50);alpha=density**1.62*sat((1-r)*10)
  l=sat(.49+.26*v-.18*np.roll(density,-4,axis=0)+n*.17);rgb=dark*(1-l)+bright*l
 elif i in (4,6):
  edge=.79+.14*np.cos(a*3+1)+.10*np.sin(a*5-1.3)+w*.035+n*.055
  h=sat((edge-r)*7)*.40+np.exp(-((edge-r-.035)/.051)**2)*.54+n*.12
  alpha=sat((edge-r)*33)*.85;hx,hy=np.gradient(gaussian_filter(h,.85));l=sat((hx*-1.3+hy*1.1)*4+.05)*sat(.38+.62*n);rgb=dark*(1-l)+sky*l
 elif i in (0,1):
  strand=lambda cx,width,lo,hi:np.minimum(width-np.abs(x-cx),np.minimum((y-lo)*.75,(hi-y)*.82))
  u=sat((y+.9)/1.7);spine=.18*np.sin((u-.2)*5+i*.4)+.32*(u-.53)+w*.027
  d=strand(spine,.039+.096*u**1.1+.022*np.cos(5*u),-.79,.91)
  for j in range(3):
   pos=.24+j*.22;tc=sat((pos-y)/(.63-j*.057));cx=spine+(-1)**(j+i)*(.43+.08*j)*np.sin(tc*1.15)+.04*np.sin(tc*7+i)
   d=np.maximum(d,strand(cx,(.021+.062*(1-tc)**1.6)*(1+.19*np.sin(tc*8)),pos-.66+j*.057,pos+.12))
  d+=n*.014;alpha=sat(d*77)*.96
  dy,dx=np.gradient(gaussian_filter(sat(d*8)**.45*(1+v*.24)+n*.09,.85))
  norm=np.stack([-dx*13,-dy*13,np.full_like(x,.72)]);nx,ny,nz=norm/np.sqrt(np.sum(norm*norm,axis=0))
  refl=sat(1.12*np.exp(-((nx+.55)**2/.065+(ny+.36)**2/.15))+.58*np.exp(-((nx-.67)**2/.037+(ny-.21)**2/.24))+.37*(1-nz)**1.5)
  col=sat(.33+.32*nz+.15*v);rgb=(dark*(1-col)+bright*col)*(1-refl)+sky*refl
 else:
  rr=np.hypot(x*(1.05+.11*y),y*.94);h=np.sqrt(sat(1-(rr/.84)**2));alpha=sat((.85-rr)*55)*(.57+.4*h);nx=x/.85;ny=y/.85
  col=sat(.44+.22*h+.25*np.sin(ny*4.1+nx*.68)+.05*n);refl=sat(np.exp(-((nx+.36)**2/.021+(ny+.51)**2/.075))+.64*np.exp(-((nx-.58)**2/.014+(ny-.32)**2/.12))+.24*(1-h)**2)
  rgb=(dark*(1-col)+bright*col)*(1-refl)+sky*refl
 return Image.fromarray(np.uint8(np.dstack([rgb.transpose(1,2,0).clip(0,255),sat(alpha)*255])))
colors=[((219,169,85),(80,44,31)),((130,177,100),(36,56,42)),((114,174,187),(33,59,75)),((195,113,125),(71,41,51)),((162,145,192),(61,49,77)),((109,176,164),(24,65,68)),((229,157,85),(94,54,47))]
im=Image.new('RGBA',(N*7,N*7))
for row,(bright,dark) in enumerate(colors):
 for i in range(7):im.paste(bake(i,bright,dark),(i*N,row*N))
dst=Path(__file__).parent/'assets/vfx/alchemy-fluid-v5.webp';dst.parent.mkdir(exist_ok=True,parents=True);im.save(dst,method=6,quality=91)
