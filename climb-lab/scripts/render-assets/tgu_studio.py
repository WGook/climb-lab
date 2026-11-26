"""Textured, articulated Turkish get-up studio. All maps follow the skinned mesh."""
from pathlib import Path

import cv2
import numpy as np
from numba import njit
from PIL import Image

from rig import Human, V, Y, unit
from studio import Studio, draw

MATERIALS = Path(__file__).resolve().parent / 'tgu-materials'


def normals(vertices, faces):
    tri = vertices[faces]
    area = np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    n = np.zeros_like(vertices)
    for column in faces.T:
        np.add.at(n,column,area)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)


def smooth(a, b, value):
    t = np.clip((value-a)/(b-a),0.,1.)
    return t*t*(3.-2.*t)


def torso_relief():
    """Rest-space recesses and ridges for the anterior torso, sampled on the moving skin."""
    y,x=np.mgrid[0:.64:384j,0:.32:256j]
    relief=np.zeros_like(x)
    for yc,width in ((.32,.047),(.263,.046),(.205,.043),(.148,.039)):
        distance=((x-.044)/width)**2+((y-yc-.11*(x-.04))/.030)**2
        relief+=.010*np.exp(-distance**1.5)
    pectoral=((x-.083)/.085)**2+((y-.405-.10*x)/.052)**2
    relief+=.011*np.exp(-pectoral**1.5)
    relief-=.006*np.exp(-(x/.008)**2)*smooth(.10,.19,y)*(1-smooth(.43,.51,y))
    for yc in (.202,.248,.294,.340):
        oblique=((x-.119)/.038)**2+((y-yc-.66*(x-.119))/.017)**2
        relief+=.0038*np.exp(-oblique)
    dy,dx=np.gradient(relief,.64/(len(y)-1),.32/(x.shape[1]-1))
    shade=1.+.34*dy-.17*dx+.028*np.tanh(relief/.008)
    return np.clip(shade,.74,1.19)


def surface_details(rest, faces):
    """Shallow paired forms in model coordinates. The shorts cover the pelvis."""
    x,y,z=rest.T
    a=np.abs(x)
    front=smooth(.018,.112,z)
    # Lower pec edge, sternum and abdominal heads. They lie on the anterior surface.
    abs_form=np.zeros_like(x)
    for cy,cx,wx,wy in [( .310,.045,.047,.040),(.255,.042,.047,.036),(.202,.039,.044,.033),(.145,.035,.040,.040)]:
        ellipse=((a-cx)/wx)**2+((y-cy-.12*(a-cx))/wy)**2
        abs_form+=np.exp(-1.10*ellipse**1.5)
    pec=np.exp(-(((a-.080)/.079)**2+((y-.414-.09*(a-.08))/.062)**2)**1.4)
    side=np.exp(-(((a-.115)/.052)**2+((y-.235+.67*(a-.115))/.112)**2)*1.55)
    deltoid=np.exp(-(((a-.199)/.067)**2+((y-.492+.85*(a-.199))/.078)**2+((z-.018)/.112)**2)*1.20)
    # biceps, quadriceps and rear calf tracts read in the three-quarter view.
    arm=np.exp(-(((a-.272+.35*(y-.420))/.061)**2+((y-.420)/.082)**2+((z-.081)/.064)**2)*1.6)
    leg=np.exp(-(((a-.129)/.062)**2+((y+.245)/.151)**2+((z-.084)/.102)**2)*1.42)
    displacement=(.010*abs_form+.006*pec+.0044*side)*front+.007*deltoid+.004*arm+.004*leg
    # Mildly raised waistband and legs give the garment a separate edge from skin.
    waistband=.083
    hem=-.182+.012*np.clip((a-.085)/.13,-1,1)
    cloth=smooth(hem-.009,hem+.006,y)*(1-smooth(waistband-.003,waistband+.002,y))*(a<.27)
    displacement+=cloth*(.005+.005*np.exp(-((y-hem-.006)/.010)**2)+.003*np.exp(-((y-waistband+.014)/.009)**2))
    rest_normals=normals(rest,faces)
    # Gentle, muscle-shaped washes. The overlying fabric retains its own colour.
    core=np.clip(.49*abs_form+.65*side,0,.74)*smooth(.006,.105,z)
    shoulder=deltoid*(.82+.13*(x<0))
    activation=np.clip(np.maximum(core*1.2,shoulder),0,.93)
    albedo=(1-activation[:,None])*np.array([.97,.963,.953])+activation[:,None]*np.array([.96,.51,.46])
    # Delineate muscle junctions without hard red discs or contour lines.
    depth=np.clip((.085*abs_form+.05*pec+.031*side)*front+.04*deltoid,0,.13)
    return rest_normals*displacement[:,None],albedo*(.966+depth[:,None]),hem,waistband


class Athlete(Human):
    def __init__(self):
        super().__init__()
        self.material=np.load(MATERIALS/'athlete.npz')
        offset,self.tint,self.hem,self.waist=surface_details(self.color_vertices,self.faces)
        self.vertices=self.vertices+self.material['delta']+offset

    def finish(self):
        body=super().finish()
        # Compress soft surface vertices at the mat while the knee takes support.
        body[:,1]=np.maximum(body[:,1],0.)
        return body


@njit(cache=True)
def textured(img, zbuf, screen, faces, uv, tf, texture, n, albedo, rest, kinds, key, fill, halfv, relief, hair):
    """Per-pixel UV sampling and normal interpolation. Alpha-tested hair cards."""
    h,w=img.shape[:2]
    th,tw=texture.shape[:2]
    for fi in range(len(faces)):
        i,j,k=faces[fi]
        a,b,c=screen[i],screen[j],screen[k]
        det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(det)<.002:continue
        ti,tj,tk=tf[fi]
        for py in range(max(0,int(np.ceil(min(a[1],b[1],c[1])))), min(h-1,int(max(a[1],b[1],c[1])))+1):
            for px in range(max(0,int(np.ceil(min(a[0],b[0],c[0])))), min(w-1,int(max(a[0],b[0],c[0])))+1):
                p=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/det
                q=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/det
                r=1-p-q
                if min(p,q,r)<-.0001:continue
                zz=p*a[2]+q*b[2]+r*c[2]
                if zz<=zbuf[py,px]:continue
                tx=min(tw-1,max(0,int((p*uv[ti,0]+q*uv[tj,0]+r*uv[tk,0])*(tw-1))))
                ty=min(th-1,max(0,int((1.-p*uv[ti,1]-q*uv[tj,1]-r*uv[tk,1])*(th-1))))
                if hair and texture[ty,tx,1]<91:continue
                zbuf[py,px]=zz
                nx=p*n[i,0]+q*n[j,0]+r*n[k,0]
                ny=p*n[i,1]+q*n[j,1]+r*n[k,1]
                nz=p*n[i,2]+q*n[j,2]+r*n[k,2]
                inv=1./max(1e-6,np.sqrt(nx*nx+ny*ny+nz*nz))
                nx*=inv;ny*=inv;nz*=inv
                diffuse=max(0.,nx*key[0]+ny*key[1]+nz*key[2])
                bounce=max(0.,nx*fill[0]+ny*fill[1]+nz*fill[2])
                highlight=max(0.,nx*halfv[0]+ny*halfv[1]+nz*halfv[2])**23
                light=.49+.50*diffuse+.15*bounce+.042*ny
                lum=float(texture[ty,tx,0])
                if hair:
                    # A dark, neutral studio treatment still preserves individual locks.
                    v=(26+.71*lum)*(.65+.35*diffuse)+5*highlight
                    img[py,px,0]=min(245.,v)
                    img[py,px,1]=min(245.,v*.986)
                    img[py,px,2]=min(245.,v*.97)
                    continue
                x=abs(p*rest[i,0]+q*rest[j,0]+r*rest[k,0])
                y=p*rest[i,1]+q*rest[j,1]+r*rest[k,1]
                z=p*rest[i,2]+q*rest[j,2]+r*rest[k,2]
                hem=-.182+.012*min(1.,max(-1.,(x-.085)/.13))
                if hem<y<.083 and x<.27:
                    band=y>.062
                    hemseam=abs(y-hem-.007)<.002
                    side_seam=abs(z-.006+.13*(y+.05))<.0035 and x>.162
                    grain=np.cos(x*1280.+z*510.)*.7+np.cos(y*885.)*.7
                    creases=4*np.cos(y*88.+x*31.+z*21.)*np.exp(-((y+.095)/.09)**2)
                    v=(52+8*(not band)+grain+creases+7*(hemseam or side_seam))*light+3*highlight
                    img[py,px,0]=min(255.,v)
                    img[py,px,1]=min(255.,v*1.025)
                    img[py,px,2]=min(255.,v*1.036)
                    continue
                if kinds[fi]:
                    for ch in range(3):
                        img[py,px,ch]=min(249.,(p*albedo[i,ch]+q*albedo[j,ch]+r*albedo[k,ch])*light+12*highlight)
                else:
                    base=44.+lum*.94
                    if .09<y<.57 and x<.23 and z>.032:
                        front=min(1.,(z-.032)/.064)
                        tone=relief[int(y/.64*(relief.shape[0]-1)),int(x/.32*(relief.shape[1]-1))]
                        base*=1.+(tone-1.)*front
                    for ch in range(3):
                        tint=p*albedo[i,ch]+q*albedo[j,ch]+r*albedo[k,ch]
                        img[py,px,ch]=min(252.,max(0.,base*light*tint+10.5*highlight))


class TguStudio(Studio):
    def __init__(self,exercise,model,width,height,cam,center,scale):
        super().__init__(exercise,model,width,height,cam,center,scale)
        self.model=model
        self.key=unit(self.normal*.50-self.right*.72+Y*.92)
        self.fill=unit(-self.normal*.64+self.right*.46+Y*.57)
        self.halfv=unit(self.normal+self.key)
        self.relief=torso_relief()
        yy,xx=np.mgrid[:height,:width]
        radial=((xx/width-.36)**2*.75+(yy/height-.4)**2)
        tone=202.+9.*(1.-yy/height)-7.8*radial
        self.bg=np.stack([tone-.8,tone-.8,tone+1.3],axis=-1).astype('uint8')
        self.uv=model.material['uv'];self.tf=model.material['uvfaces']
        self.kinds=model.material['eyes'];self.tint=model.tint.copy()
        for side in (-1,1):
            keep=np.unique(model.faces[self.kinds.astype(bool)].flatten())
            keep=keep[model.color_vertices[keep,0]*side>0]
            eye=model.color_vertices[keep]
            center=eye.mean(axis=0)
            # The pupil and iris are painted independently from the body's UV map.
            dist=np.linalg.norm((eye[:,:2]-center[:2]-[0,.0015]),axis=1)
            color=194-108*np.exp(-(dist/.0068)**4)-52*np.exp(-(dist/.0035)**4)
            self.tint[keep]=color[:,None]
        skin=np.asarray(Image.open(MATERIALS/'skin.webp').convert('L'))
        self.skinmap=np.stack((skin,np.full_like(skin,255)),axis=2)
        hr=Image.open(MATERIALS/'hair.webp').convert('RGBA')
        self.hairmap=np.stack((np.array(hr.convert('L')),np.array(hr.getchannel('A'))),axis=2)
        self.hair=model.material['hair'].astype(float)
        self.hf=model.material['hairFaces'];self.ht=model.material['hairUv'];self.htf=model.material['hairUvFaces']
        self.hkind=np.zeros(len(self.hf),dtype='uint8')
        self.htint=np.ones_like(self.hair)
        v=model.color_vertices
        self.groups=[(abs(v[:,0])<.176)&(v[:,1]>.04)]
        for sign in [-1,1]:
            self.groups.extend([(sign*v[:,0]>.145)&(v[:,1]>.09),(v[:,0]*sign>0)&(v[:,1]<.10)])

    def head_mesh(self):
        m=self.model
        ancestor='head'
        while ancestor not in m.R:ancestor=m.parents[ancestor]
        return self.hair@m.R[ancestor].T+m.T[ancestor]

    def track(self,body,gear,hair):
        points=np.vstack([body,gear,hair])@self.camera.T
        low,high=points.min(axis=0),points.max(axis=0)
        # Frame both the grounded and standing phases at a consistent visual size.
        scale=min(self.w*.86/(high[0]-low[0]), self.h*.84/(high[1]-low[1]))
        self.scale=scale
        self.center=((low+high)*.5)@self.camera

    def ground_photo(self,body):
        sw,sh=self.w//2,self.h//2
        depthmap=np.zeros((sh,sw),dtype='uint8')
        contact=depthmap.copy()
        for subset in self.groups:
            a=body[subset]
            for ceiling,mask,cast in [(5.,depthmap,True),(.049,contact,False)]:
                points=a[a[:,1]<ceiling].copy()
                if len(points)<4:continue
                if cast:
                    points[:,0]+=.18*points[:,1]
                    points[:,2]-=.20*points[:,1]
                points[:,1]=0
                xy=(self.project(points)[:,:2]/2).astype('int32')
                cv2.fillConvexPoly(mask,cv2.convexHull(xy),255)
        shade=np.zeros((sh,sw),dtype='float32')
        for mask,sigma,amount in [(depthmap,.044,.18),(contact,.008,.33)]:
            shade+=cv2.GaussianBlur(mask,(0,0),max(.8,sigma*self.scale/2)).astype('float32')*(amount/255)
        shade=cv2.resize(shade,(self.w,self.h))[:,:,None]
        return np.asarray(self.bg*(1-shade)+np.array([74.,73.,77.])*shade,dtype='uint8')

    def frame(self,body,grip,orient):
        obj,faces,col=self.obj
        gear=obj@orient.T+grip
        hair=self.head_mesh()
        self.track(body,gear,hair)
        img=self.ground_photo(body)
        zbuf=np.full((self.h,self.w),-100.)
        common=(self.key,self.fill,self.halfv,self.relief)
        textured(img,zbuf,self.project(body),self.bodyfaces,self.uv,self.tf,self.skinmap,
                 normals(body,self.bodyfaces),self.tint,self.model.color_vertices,self.kinds,*common,False)
        textured(img,zbuf,self.project(hair),self.hf,self.ht,self.htf,self.hairmap,
                 normals(hair,self.hf),self.htint,self.hair,self.hkind,*common,True)
        draw(img,zbuf,self.project(gear),gear,faces,col)
        return img
