"""Strength, wrist, shoulder and cable motion studies. t is normalized phase."""
from movement import *
from equipment import STEEL,IRON,PAD,ACCENT

@clip('pull',5,'매달림|몸통 당기기|바 위로 상승|통제된 하강','lats biceps',FRONT)
def pull(h,e,t,_):
    p=pulse(t)
    h.pose([0,1.02+.42*p,-.023-.025*p],rot(X,-6*p))
    for s,sg in SIDES:
        arm(h,s,[sg*.272,2.02,.08],Y,X,[sg*.7,-.6,-.12])
        h.leg(s,[sg*.103,.32+.42*p,-.34],[sg*.03,-.08,1],rot(X,24))
    e.rod([-.58,2.02,.08],[.58,2.02,.08],.017)
    for sg in (-1,1):e.rod([sg*.55,2.02,.08],[sg*.55,2.13,-.14],.023)
    hip=h.origin_world
    belt=hip+Y*.07
    e.box(belt,[.286,.045,.164],IRON)
    disk=hip-Y*.21+Z*.10
    for sg in (-1,1):e.rod(belt+sg*X*.13+Z*.072,disk,.005)
    e.disc(disk,.083,.03,Z)

@clip('dip',5,'평행봉 지지|팔꿈치 굽히기|통제된 깊이|봉을 밀어 복귀','chest triceps',SIDE)
def dip(h,e,t,_):
    p=pulse(t)
    h.pose([0,1.10-.19*p,-.02],rot(X,8+11*p))
    for s,sg in SIDES:
        arm(h,s,[sg*.236,1.012,.039],-Y,Z,[sg*.15,-.34,-1])
        h.leg(s,[sg*.135,.35-.19*p,-.32],[sg*.03,.02,1],rot(X,32))
        e.rod([sg*.236,1.01,-.25],[sg*.236,1.01,.32],.021)
        for zz in (-.21,.28):e.rod([sg*.236,.015,zz],[sg*.236,1.01,zz],.023)

@clip('rdl',5,'선 자세|고관절 힌지|정강이 앞 도달|고관절 신전','glutes hamstrings',SIDE)
def rdl(h,e,t,_):
    p=pulse(t);hinge(h,p)
    grips=[]
    for s,sg in SIDES:
        shoulder=upper(h,s)
        grips.append(arm(h,s,shoulder+V([sg*.03,-.55,-.025-.12*p]),-Y,X,[sg*.32,-.12,-.75]))
    e.bar(np.mean(grips,axis=0))

@clip('boxsq',5.5,'바벨 지지|박스로 하강|박스 가볍게 접촉|발로 밀어 기립','quads glutes',SIDE)
def squat(h,e,t,_):
    p=pulse(t);standing(h,.905-.352*p,8+22*p,-.165*p,.18)
    center=np.mean([upper(h,s) for s,_ in SIDES],axis=0)+h.trunk@V([0,.049,-.083])
    e.bar(center,r=.138)
    for s,sg in SIDES:arm(h,s,center+sg*.32*X,V([sg*.4,.55,.7]),X,[sg*.36,-.72,-.4])
    e.box([0,.224,-.255],[.60,.448,.39])

@clip('bench',5,'벤치에 누워 준비|덤벨 밀기|상단 제어|가슴 옆으로 복귀','chest triceps',(-.78,.56,.80))
def bench(h,e,t,_):
    p=pulse(t);h.pose([0,.532,0],rot(X,-88))
    e.pad(.426,1.08,-.24,.29)
    for s,sg in SIDES:
        foot(h,s,sg,z=.42,x=.22)
        sh=upper(h,s)
        g=arm(h,s,sh+V([sg*(.17-.11*p),.16+.385*p,.03]),Y,X,[sg*.8,-.45,.40])
        e.dumbbell(g,X)

@clip('row',5,'시트에 앉아 준비|그립을 몸쪽으로|등과 팔꿈치 제어|팔을 앞으로','lats biceps')
def row(h,e,t,_):
    p=pulse(t);h.pose([0,.45,0],rot(X,8-11*p))
    e.pad(.35,.38,0)
    grips=[]
    for s,sg in SIDES:
        h.leg(s,[sg*.145,.15,.70],[sg*.07,1,.36],rot(X,-22))
        e.box([sg*.145,.137,.77],[.16,.25,.05],PAD,rot(X,-22))
        grips.append(arm(h,s,[sg*.056,.77-.054*p,.55-.395*p],Z,Y,[sg*.3,-.25,-.95]))
    e.rod(*grips,.015)
    e.pulley([0,.66,1.04],np.mean(grips,axis=0))

@clip('extrot',5,'옆구리에 팔꿈치 고정|전완을 바깥으로|외회전 제어|천천히 복귀','rotators',FRONT)
def extrot(h,e,t,_):
    p=pulse(t);standing(h)
    sh=upper(h,'R');el=sh+V([-.016,-.236,.00]);v=rot(Y,26-72*p)@Z
    g=arm(h,'R',el+.30*v,v,Y,[-.04,-1,-.3]);free(h,'L')
    e.pulley([.67,g[1],-.04],g)
    e.rod(g-.035*Y,g+.043*Y,.015,IRON)

@clip('reverse wrist',4.5,'전완 지지|손목에서 들어 올리기|끝 위치 제어|손목 복귀','forearm',(-.94,.52,.59))
@clip('pron sup',5,'전완과 팔꿈치 지지|전완 회전|회전 끝 제어|중립으로 복귀','forearm',(-.64,.52,1))
def wrist_drill(h,e,t,kind):
    p=pulse(t);sit(h,e)
    # The forearm rests on a pad with the wrist clear of its edge.
    sh=upper(h,'R');el=sh+V([-.016,-.235,.074]);w=el+V([0,0,.255])
    h.limb('R',w,[-.12,-1,-.22],'upperarm01','lowerarm01','wrist',Z,X)
    w=h.joint('wrist.R')
    e.box([w[0],w[1]-.059,w[2]-.143],[.139,.054,.258],PAD)
    e.rod([w[0],.03,w[2]-.15],[w[0],w[1]-.075,w[2]-.15],.022)
    angle={'reverse':-8-37*p,'wrist':15-44*p,'pron':0,'sup':0}[kind]
    twist={'reverse':82,'wrist':-83,'pron':72*p,'sup':-72*p}[kind]
    direction=rot(X,angle)@Z
    across=rot(Z,twist)@Y
    w0,along,ac,_,offset=h.handinfo('R')
    handR=orient(along,ac,direction,across)
    goal=w+handR@offset
    grip=arm(h,'R',goal,direction,across,[-.15,-1,-.2])
    free(h,'L',[.05,-.375,.225])
    if kind in ('sup','pron'):
        lever=rot(Z,twist)@Y
        e.rod(grip-.045*lever,grip+.138*lever,.009)
        e.disc(grip+.116*lever,.036,.037,lever)
    else:e.dumbbell(grip,X)

@clip('raise',5,'플레이트 앞에 준비|팔꿈치 각도 유지|머리 위 도달|전방으로 내리기','shoulder',SIDE)
@clip('gtoh',5,'높은 박스에서 준비|엉덩이와 무릎 펴기|머리 위 지지|박스로 복귀','glutes quads shoulder',SIDE)
def plate_lift(h,e,t,kind):
    p=pulse(t)
    if kind=='raise':
        standing(h)
        ang=np.deg2rad(79+88*p)
    else:
        standing(h,.64+.265*p,47*(1-p),-.105*(1-p))
        ang=np.deg2rad(17+151*p)
        e.box([0,.1855,.462],[.45,.371,.352])
    axis=V([0,-np.cos(ang),np.sin(ang)])
    sh=(upper(h,'L')+upper(h,'R'))/2
    pos=sh+axis*.548
    for s,sg in SIDES:arm(h,s,pos+sg*.125*X,axis,X,[sg*.65,-.55,-.28])
    e.shaped('plate',pos,rot(X,90-np.rad2deg(ang)))

@clip('standbottom',5,'랙 위치|위로 프레스|뒤집은 벨 지지|랙으로 복귀','shoulder triceps forearm',FRONT)
def standbottom(h,e,t,_):
    p=pulse(t);standing(h);sh=upper(h,'R')
    target=(1-p)*(sh+V([-.04,.04,.17]))+p*hand_at_extension(h,'R',Y)
    grip=arm(h,'R',target,Y,X,[-.55,-.78,.08]);free(h,'L');e.bell(grip,rot(Z,180))

@clip('standwind',6,'양발 지지|고관절을 뒤로|반대 손으로 도달|몸통 세우기','obliques glutes shoulder',FRONT)
def standwind(h,e,t,_):
    p=pulse(t)
    h.pose([-.07*p,.89-.09*p,-.10*p],rot(Z,-39*p)@rot(X,36*p)@rot(Y,-31*p),rot(Z,-12*p)@rot(X,20*p))
    for s,sg in SIDES:foot(h,s,sg,x=.23)
    g=arm(h,'R',hand_at_extension(h,'R',Y),Y,X,[-.3,-.15,-.5]);e.bell(g,rot(Z,-35))
    arm(h,'L',upper(h,'L')+V([.045,-.525,.06]),-Y,X,[.5,-.35,-.3],False)

@clip('swing',3,'양손 백스윙|고관절 신전|가슴 높이 부유|힌지 복귀','glutes hamstrings',SIDE,[0,.45,1.08,1.55])
def swing(h,e,t,_):
    hip=window(t,.06,.30)*(1-window(t,.62,.94))
    rise=window(t,.08,.39)*(1-window(t,.48,.95))
    hinge(h,1-hip)
    a=np.deg2rad(-35+124*rise);axis=V([0,-np.cos(a),np.sin(a)])
    center=(upper(h,'L')+upper(h,'R'))*.5+.526*axis
    grips=[arm(h,s,center+sg*.04*X,axis,X,[sg*.6,-.3,-.5]) for s,sg in SIDES]
    e.bell(np.mean(grips,axis=0),rot(X,-np.rad2deg(a)))

