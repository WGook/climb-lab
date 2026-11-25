"""Reusable anatomical poses and catalog metadata for the additional motion studies."""
import numpy as np
from rig import V,I,X,Y,Z,unit,rot,orient
from motions import ease,window,upper

SIDES=(('R',-1),('L',1))
CATALOG={}
SIDE=(-1,.20,.58)
FRONT=(-.42,.18,1)
FLOOR=(-.95,.64,.43)

def clip(ids,seconds,labels,muscles,camera=SIDE,starts=None):
    def register(fn):
        for ident in ids.split():
            names=labels.split('|')
            stages=starts or [round(seconds*f,3) for f in (0,.12,.46,.62)]
            assert len(names)==len(stages)
            CATALOG[ident]=(fn,seconds,names,stages,muscles,camera)
        return fn
    return register

def pulse(t):
    return window(t,.10,.47)*(1-window(t,.59,.94))

def foot(h,s,sign,z=.01,x=.16,angle=0,base=0):
    h.leg(s,[sign*x,h.foot_height(s,angle)+base,z],[sign*.08,.1,1],rot(X,angle))

def standing(h,height=.905,tilt=0,z=0,width=.16,turn=0):
    h.pose([0,height,z],rot(Y,turn)@rot(X,tilt),rot(Y,turn*.55)@rot(X,tilt*.48))
    for s,sign in SIDES:foot(h,s,sign,x=width)

def arm(h,s,grip,direction=-Y,across=X,pole=None,closed=True):
    sign=1 if s=='L' else -1
    if pole is None:pole=[sign*.43,-.75,-.38]
    return h.arm(s,V(grip),V(direction),V(across),V(pole),closed)

def free(h,s,offset=None):
    sg=1 if s=='L' else -1
    return arm(h,s,upper(h,s)+V(offset or [sg*.052,-.53,.06]),closed=False)

def open_arm_fk(h,s,upper_direction,fore_direction,across):
    """Stable open arm for unloaded reaches. Orient both segments directly."""
    sg=1 if s=='L' else -1
    arm_bone,fore_bone,hand_bone=(key+'.'+s for key in ('upperarm01','lowerarm01','wrist'))
    sh=h.joint(arm_bone)
    a=h.head[fore_bone]-h.head[arm_bone];b=h.head[hand_bone]-h.head[fore_bone]
    u,v=unit(V(upper_direction)),unit(V(fore_direction))
    elbow=sh+u*np.linalg.norm(a)
    h.segment(arm_bone,orient(a,Z,u,across),sh)
    h.segment(fore_bone,orient(b,Z,v,across),elbow)
    _,along,transverse,_,_=h.handinfo(s)
    h.segment(hand_bone,orient(along,transverse,v,sg*V(across)),elbow+v*np.linalg.norm(b))

def sit(h,e,height=.53,back=False,turn=0):
    h.pose([0,height,0],rot(Y,turn))
    for s,sign in SIDES:foot(h,s,sign,z=.37)
    e.pad(height-.086,.42,.09)
    if back:e.box([0,height+.14,-.13],[.38,.45,.055])

def hinge(h,p):
    standing(h,.905-.13*p,52*p,-.19*p,.175)

def lying(h,height=.137,tilt=0):
    h.pose([0,height,0],rot(X,-89+tilt),rot(X,-84))
    for s,sign in SIDES:
        h.leg(s,[sign*.14,.074,.54],[sign*.14,1,.3])

def lunge_stance(h):
    for s,sg in SIDES:foot(h,s,sg,z=.27 if sg<0 else -.26,x=.135)

def floor_arms(h):
    for s,sg in SIDES:arm(h,s,[sg*.235,.046,-.043],Z,X,[sg*.6,.13,-.2],False)

def barbell(h,e,goals):
    grips=[arm(h,s,g,-Y,X) for (s,_),g in zip(SIDES,goals)]
    e.bar(np.mean(grips,axis=0))

def hand_at_extension(h,s,axis):
    return h.extended(s,axis,axis,X)

def plank(h,offset=0,yaw=0):
    trunk=rot(Z,0)@rot(Y,yaw)@rot(X,80)
    h.pose([0,.44+offset,-.04],trunk,rot(X,77))
    for s,sg in SIDES:
        h.leg(s,[sg*.18,h.foot_height(s,60),-.77],[sg*.12,-1,.25],rot(X,60))

MUSCLES={
    'shoulder':(.175,.505,.031,.07,.091,.081),'triceps':(.25,.424,-.008,.071,.10,.064),
    'chest':(.091,.43,.104,.105,.085,.06),'lats':(.12,.34,-.049,.098,.155,.067),
    'biceps':(.248,.397,.048,.058,.104,.054),'forearm':(.393,.33,.082,.094,.088,.10),
    'glutes':(.10,-.005,-.078,.108,.124,.08),'hamstrings':(.141,-.18,-.034,.087,.21,.074),
    'quads':(.14,-.14,.067,.086,.20,.083),'abductors':(.157,.008,-.028,.072,.110,.085),
    'adductors':(.082,-.145,.025,.053,.19,.078),'calves':(.176,-.485,-.03,.067,.137,.067),
    'shins':(.182,-.52,.036,.055,.145,.055),'abs':(.047,.239,.107,.059,.130,.062),
    'obliques':(.11,.222,.048,.063,.118,.086),'back':(.051,.28,-.068,.050,.16,.05),
    'rotators':(.134,.467,-.033,.070,.061,.057),
}
def tinted_skin(model,groups):
    from studio import skin_colors
    # Retain the studio fabric and eye shading without another exercise's highlight.
    colors=skin_colors(model.color_vertices,'neutral')
    v=model.color_vertices
    coverage=np.zeros(len(v))
    for key in groups.split():
        x,y,z,rx,ry,rz=MUSCLES[key]
        d=((abs(v[:,0])-x)/rx)**2+((v[:,1]-y)/ry)**2+((v[:,2]-z)/rz)**2
        coverage=np.maximum(coverage,np.clip((1-d)/.36,0,1))
    w=coverage[:,None]
    return colors*(1-w)+V([181,74,67])*w

