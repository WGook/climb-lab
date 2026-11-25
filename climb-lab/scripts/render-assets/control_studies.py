"""Floor support, whole-body power, anti-rotation and complex transition studies."""
from movement import *
from equipment import PAD,IRON,STEEL,ACCENT
from motions import tgu

@clip('half',8,'누워서 벨 준비|반대 팔꿈치 지지|손바닥 지지|팔꿈치 거쳐 눕기','abs obliques shoulder',FLOOR,[0,1.8,3.45,4.6])
def half(h,e,t,_):
    # Use the same authored get-up preparation and grounded return, stopping before the bridge.
    source=4.5*ease(min(t/.45,1)) if t<.55 else 4.5*(1-ease((t-.55)/.45))
    g,R=tgu(h,source);e.bell(g,R)

@clip('roll',5,'무릎과 휠 지지|휠 앞으로 굴리기|몸통 길이 유지|무릎 쪽으로 복귀','abs obliques',SIDE)
def rollout(h,e,t,_):
    p=pulse(t)
    from lower_studies import lower_fk
    z=-.13+.39*p
    thigh=np.linalg.norm(h.head['lowerleg01.R']-h.head['upperleg01.R'])
    knee_y=.067
    height=knee_y+np.sqrt(thigh**2-z**2-.014**2)
    h.pose([0,height,z],rot(X,65+15*p),rot(X,35+36*p))
    for s,sg in SIDES:
        shin_length=np.linalg.norm(h.head['foot.'+s]-h.head['lowerleg01.'+s])
        dy=h.foot_height(s,103)-knee_y
        lower_fk(h,s,[sg*.014,knee_y-height,-z],[0,dy,-np.sqrt(shin_length**2-dy**2)],rot(X,103))
    # The axle follows the arc of a nearly straight arm as the shoulder advances.
    direction=unit(V([0,-1,.14]))
    wrist,along,ac,_,offset=h.handinfo('L');handR=orient(along,ac,direction,X)
    sh=upper(h,'L');elbow=h.head['lowerarm01.L']
    reach=np.linalg.norm(elbow-h.head['upperarm01.L'])+np.linalg.norm(wrist-elbow)-.004
    offset=handR@offset;dx=.104-offset[0]-sh[0];dy=.115-offset[1]-sh[1]
    cz=sh[2]+offset[2]+np.sqrt(max(0,reach**2-dx**2-dy**2))
    center=V([0,.115,cz]);e.disc(center,.115,.061)
    spoke=rot(X,-(center[2]-.32)/.115*180/np.pi)@Y*.087
    for sg in (-1,1):e.rod(center+sg*.032*X,center+sg*.032*X+spoke,.006,STEEL)
    e.rod(center-.162*X,center+.162*X,.018)
    for s,sg in SIDES:arm(h,s,center+sg*.104*X,[0,-1,.14],X,[sg*.28,-.27,-.6])

@clip('crunch',5,'무릎 굽혀 준비|골반 말아 올리기|골반 후방경사|천천히 복귀','abs',FLOOR)
def crunch(h,e,t,_):
    p=pulse(t)
    # Keep the shoulders on the floor as the pelvis rolls towards the rib cage.
    h.pose([0,.092+.076*p,-.048*p],rot(X,-88-9*p),rot(X,-87-29*p))
    for s,sg in SIDES:h.leg(s,[sg*.13,.41+.12*p,.36-.21*p],[sg*.05,.96,-.19],rot(X,-32))
    floor_arms(h)

@clip('deadbug',6,'양팔과 무릎 준비|반대 팔과 다리 뻗기|중앙 복귀|반대쪽 교대','abs obliques',FLOOR,[0,.55,2.8,3.56])
def deadbug(h,e,t,_):
    h.pose([0,.091,0],rot(X,-89))
    for s,sg in SIDES:
        a=pulse((t*2)%1) if (t<.5)==(sg<0) else 0.
        b=pulse((t*2)%1) if (t<.5)==(sg>0) else 0.
        theta=np.deg2rad(88*a)
        axis=V([sg*.035,np.cos(theta),-np.sin(theta)])
        arm(h,s,hand_at_extension(h,s,axis),axis,X,[sg*.7,.15,.2],False)
        h.leg(s,[sg*.14,.50-.31*b,.41+.39*b],[sg*.05,1,.1],rot(X,-45))

@clip('hollow',7,'무릎 굽혀 준비|팔과 다리 뻗기|할로우 자세 3초 유지|무릎 굽혀 복귀','abs',FLOOR,[0,.65,1.8,5.])
def hollow(h,e,t,_):
    p=window(t,.08,.25)*(1-window(t,.72,.95))
    h.pose([0,.091,0],rot(X,-78),rot(X,-91))
    for s,sg in SIDES:
        h.leg(s,[sg*.112,.39-.17*p,.41+.38*p],[sg*.05,.95,.25],rot(X,-49))
        d=unit(V([sg*.1,.60-.29*p,-.68-.32*p]))
        arm(h,s,hand_at_extension(h,s,d),d,X,[sg*.65,.3,.2],False)

@clip('side',6,'팔꿈치 측면 지지|윗팔을 아래로|가슴 아래로 리치|가슴 열기','obliques abs shoulder',(1,.40,.22))
def side(h,e,t,_):
    p=pulse(t)
    # Body length runs along Z. Right shoulder and right forearm face the mat.
    base=rot(X,77)@rot(Y,88)
    # Keep the supporting shoulder directly over its planted elbow throughout rotation.
    trunk=base@rot(Y,-38*p)
    fixed_sh=V([.015,.269,.47])
    hip=fixed_sh-trunk@(h.head['upperarm01.R']-h.origin)
    h.pose(hip,trunk,base@rot(Y,-12*p))
    for s,sg in SIDES:
        ankle=V([.022*sg,.106+.09*(sg>0),-.744+.04*sg])
        h.leg(s,ankle,[.04,.18,1],rot(X,6)@rot(Z,sg*62))
    # Right forearm extends forward on the mat perpendicular to the long body axis.
    arm(h,'R',[-.29,.040,.47],-X,Z,[0,-1,0],'support')
    # Different elbow and forearm arcs take the fingertips around the chest and underneath.
    a,b=np.deg2rad([173*p**1.25,276*p**.82])
    upper_dir=unit(V([np.sin(a),np.cos(a),-.20*p]))
    lower_dir=unit(V([np.sin(b),np.cos(b),-.23*p]))
    open_arm_fk(h,'L',upper_dir,lower_dir,Z)

@clip('pallof',5,'가슴 앞에 그립|양손 앞으로 밀기|회전 저항 유지|가슴으로 복귀','obliques abs',FRONT)
def pallof(h,e,t,_):
    p=pulse(t);standing(h,.88,0,0,.20)
    grips=[arm(h,s,[sg*.029,1.24,.16+.36*p],Z,Y,[sg*.6,-.45,-.6]) for s,sg in SIDES]
    mid=np.mean(grips,axis=0)
    e.rod(*grips,.018,IRON);e.pulley([-.78,1.24,.08],mid)

@clip('landmine',5.5,'한쪽 상단 준비|고정축 따라 중앙으로|반대쪽에 도달|원호 따라 복귀','obliques shoulder',FRONT)
def landmine(h,e,t,_):
    p=pulse(t);sweep=np.deg2rad(-28+56*p)
    standing(h,.871,0,0,.24,turn=-20+40*p)
    origin=V([0,.062,.86])
    axis=unit(V([np.sin(sweep)*.48,1-.12*abs(np.sin(sweep)),-.65]))
    grip=origin+1.40*axis
    e.box(origin,[.18,.09,.18],IRON)
    e.rod(origin,origin+1.55*axis,.018)
    e.disc(origin+1.47*axis,.114,.043,axis)
    for s,sg in SIDES:arm(h,s,grip+sg*.031*axis,axis,X,[sg*.55,-.65,-.3])

@clip('drag',6,'플랭크 지지|반대 손으로 잡기|케틀벨 가로 당기기|반대편 반복','obliques abs shoulder',(-.35,.63,1),[0,.65,1.6,3.0])
def drag(h,e,t,_):
    plank(h);first=(t%1)<.5;sub=(2*t)%1
    side=1 if first else -1
    shift=window(sub,.28,.67)
    bell=V([side*(.175-.35*shift),.199,.37])
    e.bell(bell)
    for s,sg in SIDES:
        contact=V([sg*.20,.051,.44])
        reach=window(sub,.015,.25)*(1-window(sub,.69,.97)) if sg==-side else 0
        hand=(1-reach)*contact+reach*bell+Y*.048*np.sin(np.pi*reach)
        arm(h,s,hand,unit((1-reach)*Z-reach*.72*Y),X,[sg*.8,-.25,-.5],float(reach))

@clip('trx',5,'스트랩 한 손 지지|몸통 열어 리치|스트랩 당기기|가슴 정면 복귀','lats obliques',(-.8,.25,.78))
def trx(h,e,t,_):
    p=pulse(t)
    h.pose([0,.824-.13*p,-.15-.18*p],rot(X,-20-14*p)@rot(Y,37*p),rot(X,-20-12*p))
    for s,sg in SIDES:foot(h,s,sg,z=.20,x=.157)
    anchor=V([-.13,1.929,.609])
    angle=np.deg2rad(25+11*p)
    target=anchor+V([0,-np.cos(angle),-np.sin(angle)])*.872
    g=arm(h,'R',target,Z,X,[-.42,-.36,-1])
    junction=g+unit(anchor-g)*.11
    e.rod(anchor,junction,.011,IRON);e.disc(anchor,.039,.045)
    for sign in (-1,1):e.rod(junction,g+sign*.051*X,.008,IRON)
    mount=V([-.12,2.01,.83]);e.rod(mount,anchor,.022);e.rod([mount[0],.02,mount[2]],mount,.030)
    e.rod(g-.051*X,g+.051*X,.012)
    d=unit(V([.35+.44*p,-.13-.35*p,.77-1.38*p]))
    arm(h,'L',upper(h,'L')+.54*d,d,Y,[.6,-.7,-.12],False)

@clip('clean',7,'바닥 준비|첫 당기기|신전과 팔꿈치 전환|프런트랙 캐치|일어서기|허벅지와 바닥으로 리셋','glutes quads back',SIDE,[0,.75,2.06,2.83,3.64,4.65])
def clean(h,e,t,_):
    # Each row is a deliberate pose: pelvis height/depth, trunk angle, bar height/depth and rack fraction.
    phases=[0,.10,.29,.35,.405,.49,.62,.70,.80,.94,1.]
    poses=V([[.501,-.19,53,.18,.24,0],[.501,-.19,53,.18,.24,0],[.752,-.10,25,.57,.16,0],
       [.912,.0,1,.86,.145,0],[.76,-.08,6,1.247,.112,.97],[.77,-.08,6,1.256,.112,1],
       [.902,0,3,1.39,.115,1],[.902,0,3,1.39,.115,1],[.84,-.045,13,.76,.16,0],[.501,-.19,53,.18,.24,0],[.501,-.19,53,.18,.24,0]])
    i=min(len(poses)-2,np.searchsorted(phases,t,side='right')-1)
    f=window(t,phases[i],phases[i+1])
    y,z,tilt,by,bz,rack=(1-f)*poses[i]+f*poses[i+1]
    standing(h,y,tilt,z,.183)
    center=V([0,by,bz]);e.bar(center,1.46,.175)
    for s,sg in SIDES:
        arm(h,s,center+sg*.236*X,unit(V([0,-1+1.3*rack,-.8*rack])),X,
            [sg*(.35+.31*np.sin(np.pi*rack)),-.20+.33*rack,-.60+1.60*rack])

@clip('throw',6,'벽 옆에서 준비|골반과 몸통 회전|벽으로 볼 방출|반발한 볼 받기|다음 반복 준비','obliques glutes',(-.65,.23,1),[0,.78,1.85,2.82,3.84])
def throw(h,e,t,_):
    twist=window(t,.13,.31)*(1-window(t,.55,.85))
    absorb=window(t,.48,.60)*(1-window(t,.67,.89))
    standing(h,.85-.078*absorb,8+14*absorb,-.035*absorb,.208,turn=-24+82*twist)
    start=V([-.17,1.00,.24]);release=V([.46,1.14,.225]);hit=V([.993,1.20,.20]);catch=V([.29,1.01,.23]);soft=V([.17,.90,.195])
    if t<.31:ball=start+(release-start)*window(t,.13,.31)
    elif t<.395:
        u=(t-.31)/.085;ball=(1-u)*release+u*hit+Y*.021*np.sin(np.pi*u)
    elif t<.53:
        u=(t-.395)/.135;ball=(1-u)*hit+u*catch+Y*.033*np.sin(np.pi*u)
    elif t<.65:ball=catch+(soft-catch)*window(t,.53,.64)
    else:ball=soft+(start-soft)*window(t,.65,.96)
    aim=ball if t<=.31 or t>=.53 else release+(catch-release)*window(t,.33,.515)
    for s,sg in SIDES:
        arm(h,s,aim+V([sg*.05,0,sg*.056]),[.40,.07,.65],Y,[sg*.65,-.55,-.56],False)
    e.ball(ball,.092)
    e.box([1.12,.77,.18],[.07,1.54,.72],(174,185,190))

@clip('warm',9,'어깨 앞뒤로 돌리기|골반 접어 힌지|발목 앞뒤 이동|선 자세 복귀','shoulder glutes calves',SIDE,[0,3.,5.9,8.15])
def warm(h,e,t,_):
    tilt=28*pulse(np.clip((t-.32)/.34,0,1))
    ankle=pulse(np.clip((t-.64)/.34,0,1))
    standing(h,.898-.0024*tilt-.046*ankle,tilt,-.003*tilt+.076*ankle)
    a=2*np.pi*ease(np.clip(t/.32,0,1))
    for s,sg in SIDES:
        shoulder=h.joint('upperarm01.'+s)
        shoulderR=h.trunk@rot(X,-32*np.sin(a))@rot(Z,-sg*(24-11*(1-np.cos(a))))
        h.segment('upperarm01.'+s,shoulderR,shoulder)
        elbow=h.joint('lowerarm01.'+s)
        h.segment('lowerarm01.'+s,shoulderR@rot(X,-8),elbow)
