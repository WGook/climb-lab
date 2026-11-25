"""Low-poly studio props in the same metric world as the athlete."""
from functools import lru_cache
import numpy as np
from rig import X,Y,Z,I,V,unit,orient
from studio import lathe,object_mesh

STEEL=(99,111,121)
IRON=(53,65,75)
PAD=(68,87,93)
ACCENT=(179,112,75)
CABLE=(82,88,95)

@lru_cache(None)
def cylinder():
    return lathe([(.001,-.5),(1,-.5),(1,.5),(.001,.5)],n=24)

@lru_cache(None)
def sphere():
    a=np.linspace(-np.pi/2,np.pi/2,15)
    return lathe(list(zip(np.maximum(.001,np.cos(a)),np.sin(a))),n=28)

@lru_cache(None)
def cube():
    vertices=V([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])*.5
    faces=V([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]])
    # Separate faces for crisp-edged upholstery and machine frames.
    return vertices[faces].reshape(-1,3),np.arange(36).reshape(-1,3)

@lru_cache(None)
def prop(name):
    return object_mesh(name)

class Equipment:
    def __init__(self):self.parts=[]
    def add(self,shape,pos,scale,color,rotation=I):
        v,f=shape
        points=(v*scale)@rotation.T+V(pos)
        self.parts.append((points,f,np.broadcast_to(color,points.shape).copy().astype(float)))
    def rod(self,a,b,r=.019,color=STEEL):
        a,b=V(a),V(b)
        delta=b-a
        if np.linalg.norm(delta)<.0001:return
        axis=unit(delta)
        cross=Z if abs(axis@Z)<.9 else X
        self.add(cylinder(),(a+b)*.5,[r,np.linalg.norm(delta),r],color,orient(Y,X,axis,cross))
    def disc(self,pos,r,length,axis=X,color=IRON):
        d=unit(V(axis))*length/2
        self.rod(V(pos)-d,V(pos)+d,r,color)
    def box(self,pos,dimensions,color=PAD,rotation=I):
        self.add(cube(),pos,dimensions,color,rotation)
    def ball(self,pos,r,color=ACCENT):
        self.add(sphere(),pos,r,color)
    def shaped(self,name,pos,rotation=I):
        v,f,c=prop(name)
        self.parts.append((v@rotation.T+pos,f,c))
    def bell(self,grip,R=I):self.shaped('bell',grip,R)
    def bar(self,center,span=1.45,r=.16):
        center=V(center)
        self.rod(center-X*span*.5,center+X*span*.5,.015)
        for sg in (-1,1):
            p=center+sg*X*(span/2-.08)
            self.disc(p,r,.055)
            self.disc(p+sg*.034*X,.035,.025,color=STEEL)
    def dumbbell(self,grip,axis=Z):
        axis=unit(V(axis));p=V(grip)
        self.rod(p-.105*axis,p+.105*axis,.015)
        for sign in (-1,1):self.disc(p+sign*.078*axis,.055,.045,axis)
    def pad(self,h=.46,depth=.42,z=0,width=.42):
        self.box([0,h-.032,z],[width,.064,depth])
        for zz in (z+depth*.32,z-depth*.32):
            self.rod([0,.035,zz],[0,h-.064,zz],.03)
            self.rod([-.19,.033,zz],[.19,.033,zz],.029)
    def pulley(self,anchor,grip):
        a=V(anchor)
        self.rod([a[0],.035,a[2]],a,.026)
        self.disc(a,.04,.04)
        self.rod(a,grip,.005,CABLE)
    def merged(self):
        if not self.parts:return None
        offsets=np.cumsum([0]+[len(v) for v,_,_ in self.parts[:-1]])
        return (np.vstack([p[0] for p in self.parts]),np.vstack([p[1]+i for p,i in zip(self.parts,offsets)]),np.vstack([p[2] for p in self.parts]))

