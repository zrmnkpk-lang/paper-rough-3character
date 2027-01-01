"""Build the two transparent procedural material plates for the Duskmoon Bishop.
Original polar-flow shading; no sourced imagery. Run from any working directory
with python, Pillow and numpy. size 512, radius of the lunar limb = 128 px.
"""
from pathlib import Path
import numpy as n
from PIL import Image
out=Path(__file__).resolve().parents[1]/'idle/assets/combat-vfx'
sz=512
yy,xx=n.mgrid[:sz,:sz]; x=(xx+0.5-sz/2)/(sz/4); y=(yy+0.5-sz/2)/(sz/4)
def ss(t): return t*t*(3-2*t)
def clip(t):return n.clip(t,0,1)
def noise(x,y,seed):
    rng=n.random.default_rng(seed); tab=rng.random((256,256))
    ix=n.floor(x).astype('int32'); iy=n.floor(y).astype('int32')
    u,v=ss(x-ix),ss(y-iy)
    return ((1-v)*((1-u)*tab[iy%256,ix%256]+u*tab[iy%256,(ix+1)%256])+v*((1-u)*tab[(iy+1)%256,ix%256]+u*tab[(iy+1)%256,(ix+1)%256]))
def fb(x,y):
    return .53*noise(x,y,83)+.27*noise(x*2.17,y*2.17,84)+.13*noise(x*4.13,y*4.13,85)+.07*noise(x*8.21,y*8.21,86)
def save(name,c,a):
    im=n.dstack([clip(k)*255 for k in c]+[clip(a)*255]).astype(n.uint8)
    Image.fromarray(im).save(out/(name+'.webp'),quality=91,method=6,exact=True)
a=n.arctan2(y,x); rad=n.hypot(x,y); h=n.maximum(0,rad-1)
bend=a+(.125*n.sin(4*a+.6)+.19*n.cos(2*a-.5))*h+.025*n.sin(7*a+9*h)
u,v=n.cos(bend),n.sin(bend)
coarse=fb(u*4+h*1.2,v*4+h*1.2)
fine=fb(u*44+h*2,v*44-h*3)
stri=clip(.42+2.3*(fine-.48))
plumes=.12+.28*coarse**2+.49*(.5+.5*n.cos(3*a+.5))**5+.26*(.5+.5*n.sin(8*a-.35))**7
mist=n.exp(-(h/(plumes+.03))**1.23*3.6)
ridges=(1-n.abs(n.sin(130*bend+9*coarse+26*h+3*n.sin(bend*23))))**3
alpha=clip((.28+.49*stri+.23*ridges)*mist+.85*n.exp(-h*29)) * ss(clip((rad-.975)/.03)) *ss(clip((1.99-rad)*10))
heat=clip(.50+.52*n.cos(a+.65)+.16*n.sin(5*a+2*h))
hot=clip(.42+.55*stri+.25*ridges)
save('bishop-corona-plasma',[(.48+.48*heat)*(.64+.36*hot),(.30+.27*heat+.21*hot),(.86-.56*heat+.13*hot)],alpha)
# Veil: open, ragged streamers rendered with slow independent parallax, not a flat black wash.
u=xx/sz;v=yy/sz
bend=fb(u*4,v*2)
flow=.6*fb(u*3.2+.9*bend,v*6+2.8*bend)+.4*fb(u*6+1.5*bend,v*10+4*bend)
mask=ss(clip(u*9))*ss(clip((1-u)*9))*ss(clip(v*4))*ss(clip((1-v)*4))
density=clip((flow-.29)*3.2)**1.45
rim=clip((flow-.53)*3.8)
save('bishop-umbra-veil',[.13+.37*rim,.11+.18*rim,.21+.42*rim],mask*density*.78)
