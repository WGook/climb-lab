"""Lower-body, machine and aerobic motion studies with fixed pivots or contacts."""
from movement import *
from equipment import PAD,IRON,STEEL,ACCENT

@clip('bike',4,'페달 상단|앞쪽으로 밀기|하단 통과|반대발 교대','quads glutes calves',SIDE,[0,.5,1.,1.5])
def bike(h,e,t,_):
    h.pose([0,.62,-.21],rot(X,7))
    e.pad(.52,.32,-.24,.31)
    e.box([0,.73,-.35],[.32,.36,.06],PAD,rot(X,-9))
    center=V([0,.32,.34]);e.disc(center,.203,.115,X)
    e.rod([0,.09,-.27],center,.055)
    e.rod([0,.07,.46],[0,.81,.55],.033)
    e.box([0,.87,.53],[.24,.115,.055],IRON,rot(X,24))
    for zz in (-.30,.47):e.rod([-.23,.065,zz],[.23,.065,zz],.046)
    for s,sg in SIDES:
        phase=t*4*np.pi+(np.pi if sg>0 else 0)
        pedal=center+V([sg*.155,.14*np.cos(phase),.14*np.sin(phase)])
        e.rod(center+sg*X*.076,pedal,.018)
        e.box(pedal,[.108,.025,.082])
        h.leg(s,pedal+V([0,.08,-.112]),[sg*.09,.86,.5])
        g=arm(h,s,[sg*.207,.53,-.074],-Y,Z,[sg*.7,-.5,-.5])
        e.rod([sg*.205,.52,-.24],[sg*.205,.52,-.03],.015)

def lower_fk(h,s,thigh,shin,foot_rotation):
    hip=h.joint('upperleg01.'+s)
    a,b,c=(h.head[bone+'.'+s] for bone in ('upperleg01','lowerleg01','foot'))
    knee=hip+unit(V(thigh))*np.linalg.norm(b-a)
    ankle=knee+unit(V(shin))*np.linalg.norm(c-b)
    h.segment('upperleg01.'+s,orient(b-a,X,thigh,X),hip)
    h.segment('lowerleg01.'+s,orient(c-b,X,shin,X),knee)
    h.segment('foot.'+s,foot_rotation,ankle)
    return knee,ankle

@clip('legext',5,'패드와 무릎 정렬|무릎 펴기|신전 위치 제어|패드 복귀','quads')
@clip('legcurl',5,'허벅지 고정|무릎 굽히기|패드 아래로 당기기|천천히 펴기','hamstrings')
def knee_machine(h,e,t,kind):
    p=pulse(t);height=.625;h.pose([0,height,0],rot(X,-7))
    e.pad(height-.095,.51,.13)
    e.box([0,.78,-.145],[.41,.49,.065],PAD,rot(X,-9))
    if kind=='legcurl':e.rod([-.23,.686,.252],[.23,.686,.252],.047,PAD)
    for s,sg in SIDES:
        angle=np.deg2rad(8+70*p if kind=='legext' else 72-76*p)
        shin=V([sg*.02,-np.cos(angle),np.sin(angle)])
        knee,ankle=lower_fk(h,s,[sg*.04,-.12,1],shin,rot(X,-np.rad2deg(angle)*.75))
        pad=ankle-.08*shin+V([0,np.sin(angle),np.cos(angle)])*(.056 if kind=='legext' else -.056)
        if sg==1:
            pivot=V([.28,knee[1],knee[2]])
            outer=V([.28,pad[1],pad[2]])
            e.disc(pivot,.051,.047);e.rod([.28,.034,knee[2]],pivot,.029)
            e.rod(pivot,outer,.023);e.rod([-.213,pad[1],pad[2]],outer,.039,PAD)
        arm(h,s,[sg*.248,.55,.027],-Y,Z,[sg*.7,-.4,-.6])
        e.rod([sg*.248,.55,-.06],[sg*.248,.55,.10],.014)

@clip('abduct',5,'골반 고정|무릎 바깥으로|바깥 패드 밀기|시작 간격으로','abductors',FRONT)
@clip('adduct',5,'넓은 간격 준비|양다리 안쪽으로|안쪽 패드 모으기|천천히 벌리기','adductors',FRONT)
def hip_machine(h,e,t,kind):
    p=pulse(t)
    h.pose([0,.57,0],rot(X,-4));e.pad(.475,.41,.037)
    e.box([0,.72,-.138],[.37,.4,.058])
    a=np.deg2rad(8+38*(p if kind=='abduct' else 1-p))
    for s,sg in SIDES:
        thigh=V([sg*np.sin(a),-.14,np.cos(a)])
        knee,ankle=lower_fk(h,s,thigh,[sg*.05,-1,.06],rot(Y,sg*a*180/np.pi))
        outside=unit(V([sg*np.cos(a),0,-np.sin(a)]))
        pad=knee+outside*(.072 if kind=='abduct' else -.071)-thigh*.07
        e.box(pad,[.045,.14,.19],PAD,rot(Y,sg*np.rad2deg(a)))
        e.rod([sg*.09,.21,.05],[pad[0],.21,pad[2]],.024)
        e.rod([pad[0],.21,pad[2]],pad,.019)
        e.box(ankle+V([0,-.07,.055]),[.14,.027,.20],IRON,rot(Y,sg*np.rad2deg(a)))
        arm(h,s,[sg*.205,.61,.17],Z,Y,[sg*.5,-.65,-.5],False)

@clip('calf',4,'발볼 지지|뒤꿈치 들어 올리기|상단 유지|뒤꿈치 내리기','calves')
@clip('tib',4,'벽에 기대기|발끝 들어 올리기|앞정강이 수축|발끝 내리기','shins')
def ankle(h,e,t,kind):
    p=pulse(t)
    calf=kind=='calf'
    a=(29 if calf else -22)*p
    floor=.06 if calf else 0
    ankle_y=h.foot_height('L',a)+floor
    # Preserve the forefoot or heel contact while the ankle rotates.
    contact=V([0,-.07,.16 if calf else -.042])
    dz=(contact-rot(X,a)@contact)[2]
    h.pose([0,.898+ankle_y-.072,-.11 if not calf else dz],rot(X,-9 if not calf else 0))
    for s,sg in SIDES:
        h.leg(s,[sg*.143,ankle_y,dz+.03],[sg*.06,.12,1],rot(X,a));free(h,s)
    if calf:e.box([0,.03,.18],[.57,.06,.16])
    else:e.box([0,.76,-.30],[.65,1.52,.043],(177,187,197))

@clip('fore',7,'스플릿 스탠스|앞발 뒤꿈치 들기|전족부 3초 유지|뒤꿈치 복귀','calves',SIDE,[0,.8,1.8,5.])
def fore(h,e,t,_):
    p=window(t,.11,.25)*(1-window(t,.72,.91));a=14+16*p
    h.pose([0,.836+.035*p,.047],rot(X,5))
    e.disc([-.145,.035,.438],.109,.07,Y)
    h.leg('R',[-.145,.07+h.foot_height('R',a),.261],[0,.24,1],rot(X,a))
    h.leg('L',[.14,h.foot_height('L',20),-.25],[.04,.19,1],rot(X,20))
    for s,_ in SIDES:free(h,s)

@clip('back',5,'패드에 골반 지지|고관절에서 굽히기|하단 제어|몸통 일직선 복귀','glutes back hamstrings')
def back(h,e,t,_):
    p=pulse(t)
    h.pose([0,.78,0],rot(X,45+44*p),rot(X,44+20*p))
    for s,sg in SIDES:
        ankle=V([sg*.132,.178,-.55])
        h.leg(s,ankle,[sg*.08,-.12,1],rot(X,38))
        arm(h,s,upper(h,s)+h.trunk@V([-sg*.18,-.065,.10]),h.trunk@X*(-sg),Y,[sg*.6,-.6,.1],False)
    e.box([0,.70,.00],[.39,.15,.26],PAD,rot(X,44))
    e.rod([0,.06,-.33],[0,.7,0],.042)
    e.rod([-.24,.20,-.59],[.24,.20,-.59],.055,PAD)
    e.box([0,.089,-.51],[.43,.065,.33],IRON,rot(X,38))
    for zz in (-.51,.11):e.rod([-.23,.032,zz],[.23,.032,zz],.029)
    e.rod([0,.04,-.51],[0,.04,.11],.029)

@clip('single',6,'한발 지지|반대 다리 뻗어 힌지|몸통과 다리 균형|무릎 드라이브','glutes hamstrings')
def single(h,e,t,_):
    hinge_p=window(t,.09,.40)*(1-window(t,.47,.72))
    knee_p=window(t,.51,.77)*(1-window(t,.83,.99))
    h.pose([-.075,.894-.094*hinge_p,-.14*hinge_p],rot(X,53*hinge_p),rot(X,30*hinge_p))
    foot(h,'R',-1,x=.105)
    h.leg('L',[.095,.096+.49*hinge_p+.31*knee_p,-.065-.72*hinge_p+.32*knee_p],[.03,.25,1],rot(X,42*hinge_p))
    for s,sg in SIDES:
        arm(h,s,upper(h,s)+V([sg*.13,-.47,.09+.15*hinge_p]),-Y,X,[sg*.6,-.6,-.4],False)

@clip('march',4,'한손 중량 지지|반대 무릎 들기|발 바꾸기|양발로 복귀','obliques glutes',FRONT,[0,.35,2.,3.55])
def march(h,e,t,_):
    h.pose([.023*np.sin(2*np.pi*t),.888,0],I)
    for s,sg in SIDES:
        lift=max(0,np.sin(2*np.pi*t)*sg)**2
        h.leg(s,[sg*.139,.074+.29*lift,.025+.22*lift],[sg*.05,.22,1])
        g=arm(h,s,upper(h,s)+V([sg*.075,-.534,.024+.09*lift]),-Y,Z,closed=s=='R')
        if s=='R':e.bell(g,rot(Y,90))

@clip('airplane',5.5,'한발 힌지 지지|골반 열기|열린 자세 제어|골반 닫기','glutes abductors',(-.68,.25,.95))
def airplane(h,e,t,_):
    p=pulse(t);angle=29*p
    trunk=rot(X,48)@rot(Y,-angle)
    h.pose([-.069,.823,-.122],trunk,rot(X,42)@rot(Y,-angle))
    foot(h,'R',-1,x=.131)
    h.leg('L',[.13+.19*p,.56+.09*p,-.81+.09*p],[.15,.20,1],rot(X,44))
    for s,sg in SIDES:
        open_arm_fk(h,s,trunk@V([sg,-.35,-.12]),trunk@V([sg,-.18,.16]),trunk@Z)

