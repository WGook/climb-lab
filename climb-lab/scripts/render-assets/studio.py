"""Original orthographic studio and software mesh rasterizer for pre-rendered clips."""
import numpy as np
import cv2
cv2.setNumThreads(1)
from numba import njit
from rig import unit, V, X, Y, Z


@njit(cache=True)
def draw(img,zbuf,screen,xyz,faces,albedo):
    normals=np.zeros_like(xyz)
    for i,j,k in faces:
        a,b=xyz[j]-xyz[i],xyz[k]-xyz[i]
        n=np.array((a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]))
        normals[i]+=n;normals[j]+=n;normals[k]+=n
    colors=np.empty_like(albedo)
    for i in range(len(normals)):
        n=normals[i]
        n/=max(1e-9,np.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]))
        main=max(0.,n[0]*-.45+n[1]*.76+n[2]*.47)
        rim=max(0.,n[0]*.66+n[1]*.3-n[2]*.67)
        soft=(n[1]+1)*.5
        lighting=.45+.49*main+.19*rim+.09*soft
        for c in range(3):
            colors[i,c]=min(255.,albedo[i,c]*lighting+5.*rim)
    h,w=img.shape[:2]
    for i,j,k in faces:
        a,b,c=screen[i],screen[j],screen[k]
        det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(det)<.001:continue
        for py in range(max(0,int(np.ceil(min(a[1],b[1],c[1])))), min(h-1,int(max(a[1],b[1],c[1])))+1):
            for px in range(max(0,int(np.ceil(min(a[0],b[0],c[0])))), min(w-1,int(max(a[0],b[0],c[0])))+1):
                u=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/det
                v=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/det
                q=1.-u-v
                if min(u,v,q)<-.00001:continue
                depth=u*a[2]+v*b[2]+q*c[2]
                if depth<=zbuf[py,px]:continue
                zbuf[py,px]=depth
                for ch in range(3):
                    img[py,px,ch]=int(u*colors[i,ch]+v*colors[j,ch]+q*colors[k,ch])


def skin_colors(verts,mode):
    x,y,z=verts.T
    colors=np.tile([213.,218.,221.],(len(x),1))
    # Fitted training shorts, including a high waistband.
    shorts=(y<.073)&(y>-.185)&(abs(x)<.28)
    colors[shorts]=[94,101,107]
    band=shorts&(y>.05)
    colors[band]=[57,67,75]
    face=(y>.655)&(abs(x)<.14)
    colors[face]=[217,220,221]
    eye=(y>.718)&(y<.755)&(abs(x)>.018)&(abs(x)<.065)&(z>.135)
    colors[eye]=[168,177,183]
    if mode=='neutral':return colors
    def region(center,radii):
        return ((x-center[0])/radii[0])**2+((y-center[1])/radii[1])**2+((z-center[2])/radii[2])**2
    areas=[]
    if mode=='oneswing':
        for sign in (-1,1):
            areas.extend([region([sign*.101,-.005,-.081],[.103,.127,.082]),region([sign*.134,-.19,-.032],[.088,.22,.091])])
    elif mode=='bottom':
        areas.extend([region([-.177,.498,.036],[.065,.082,.072]),region([-.24,.427,.010],[.063,.09,.071])])
    elif mode=='halo':
        for sign in (-1,1):
            areas.append(region([sign*.174,.5,.027],[.072,.075,.084]))
    else:
        for sign in (-1,1):
            areas.extend([region([sign*.109,.215,.035],[.054,.104,.109]),region([sign*.098,.01,-.073],[.097,.083,.063])])
        areas.append(region([-.173,.497,.036],[.066,.068,.073]))
    weight=np.clip((1-np.minimum.reduce(areas))/.36,0,1)[:,None]
    return colors*(1-weight)+np.array([181,74,67])*weight


def lathe(profile,axis=Y,n=48):
    axis=unit(axis); side=unit(np.cross(axis, X if abs(np.dot(axis,X))<.85 else Z)); front=np.cross(axis,side)
    verts=[];faces=[]
    for r,h in profile:
        for i in range(n):
            a=i/n*2*np.pi
            verts.append(axis*h+r*(np.cos(a)*side+np.sin(a)*front))
    for j in range(len(profile)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n;c=b+n;d=a+n
            faces.extend([(a,b,c),(a,c,d)])
    return V(verts),V(faces)


def tube(line,r=.011,n=12):
    verts=[];faces=[]
    for i,pt in enumerate(line):
        tangent=unit(line[min(len(line)-1,i+1)]-line[max(0,i-1)])
        across=unit(np.cross(tangent,Z if abs(np.dot(tangent,Z))<.97 else X))
        b=np.cross(tangent,across)
        for j in range(n):
            a=j/n*np.pi*2
            verts.append(pt+r*(np.cos(a)*across+np.sin(a)*b))
    for i in range(len(line)-1):
        for j in range(n):
            a=i*n+j;b=i*n+(j+1)%n;c=b+n;d=a+n
            faces.extend([(a,b,c),(a,c,d)])
    return V(verts),V(faces)


def object_mesh(kind):
    if kind=='plate':
        v,f=lathe([(.036,-.016),(.127,-.016),(.132,-.011),(.132,.011),(.127,.016),(.036,.016),(.032,.011),(.032,-.011),(.036,-.016)],axis=Z)
        return v,f,np.tile([72.,83.,91.],(len(v),1))
    v,f=lathe([(.001,-.199),(.043,-.199),(.064,-.185),(.08,-.165),(.085,-.14),(.083,-.116),(.068,-.094),(.048,-.080),(.023,-.076),(.001,-.075)])
    # Cast-iron bell. The straight center grip sits at local origin.
    bend=V([[-.045,-.099,0],[-.057,-.082,0],[-.065,-.056,0],[-.07,-.031,0],[-.069,-.013,0],[-.061,-.004,0],[-.047,0,0],[.047,0,0],[.061,-.004,0],[.069,-.013,0],[.07,-.031,0],[.065,-.056,0],[.057,-.082,0],[.045,-.099,0]])
    h,g=tube(bend,.011)
    return np.vstack((v,h)),np.vstack((f,g+len(v))),np.vstack((np.tile([56.,65.,72.],(len(v),1)),np.tile([97.,104.,108.],(len(h),1))))


class Studio:
    def __init__(self,exercise,model,width,height,cam,center,scale):
        self.w,self.h=width,height
        self.scale=height/scale
        self.center=V(center)
        self.normal=unit(V(cam))
        self.right=unit(np.cross(Y,self.normal))
        self.up=np.cross(self.normal,self.right)
        self.camera=np.stack([self.right,-self.up,self.normal])
        self.bodycolors=skin_colors(model.color_vertices,exercise)
        self.bodyfaces=model.faces
        self.obj=object_mesh('plate' if exercise=='halo' else 'bell')
        yy,xx=np.mgrid[:height,:width]
        t=.45*xx/width+.55*yy/height
        self.bg=((1-t[...,None])*V([226.,239.,244.])+t[...,None]*V([226.,225.,241.])).astype('uint8')
        self.xx=xx;self.yy=yy

    def project(self,v):
        p=(v-self.center)@self.camera.T
        p[:,:2]*=self.scale;p[:,:2]+=[self.w/2,self.h/2]
        return p

    def frame(self,body,grip=None,orient=None,equipment=None):
        img=self.bg.copy()
        zbuf=np.full((self.h,self.w),-100.)
        # Soft contact and cast shadows on a continuous studio floor.
        def shadow(points,shift,strength,blur):
            floor=points.copy()
            floor[:,0]+=floor[:,1]*shift[0];floor[:,2]+=floor[:,1]*shift[1];floor[:,1]=0.
            px=(self.project(floor)[:,:2]*.5).astype('int32')
            mask=np.zeros((self.h//2,self.w//2),dtype='uint8')
            cv2.fillConvexPoly(mask,cv2.convexHull(px),255)
            mask=cv2.GaussianBlur(mask,(0,0),max(1,blur*self.scale*.5))
            alpha=(cv2.resize(mask,(self.w,self.h)).astype(float)/255*strength)[...,None]
            return np.asarray(img*(1-alpha)+V([102.,115.,131.])*alpha,dtype='uint8')
        img=shadow(body,(.13,-.30),.13,.033)
        for side in (-1,1):
            contact=body[(body[:,1]<.07)&(body[:,0]*side>0)]
            if len(contact)>3: img=shadow(contact,(0.,0.),.32,.013)
        draw(img,zbuf,self.project(body),body,self.bodyfaces,self.bodycolors)
        if grip is not None:
            o,f,c=self.obj; op=o@orient.T+grip
            draw(img,zbuf,self.project(op),op,f,c)
        if equipment is not None:
            op,f,c=equipment
            draw(img,zbuf,self.project(op),op,f,c)
        return img
