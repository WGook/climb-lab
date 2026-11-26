"""Authored world-space targets for five distinct study clips."""
import numpy as np
from rig import I, X, Y, Z, V, rot, unit, orient

CLIPS = {
    'bottom': (5.,[-.72,.16,1.], [0,.88,.02],2.0, ['랙 준비','위로 프레스','오버헤드 유지','통제된 복귀'],[0,.65,2.3,3.05]),
    'wind': (6.,[-.35,.15,1.],[.045,.84,.005],1.96, ['하프 닐링 지지','옆으로 힌지','도달 위치','몸통 복귀'],[0,.7,2.65,3.6]),
    'oneswing': (3.,[-1.,.18,-.24],[0,.90,.17],2.13,['백스윙','고관절 신전','전방 부유','힌지 복귀'],[0,.42,1.05,1.55]),
    'halo': (8.,[-.36,.23,1.],[0,.995,.03],2.18,['얼굴 앞 준비','옆과 머리 뒤','반대쪽에서 앞으로','반대 방향 순환'],[0,.6,2.3,4.]),
    'tgu': (27.,[.80,.30,.72],[0,.91,.025],2.38,['누워서 양손 준비','케틀벨 한 손 고정','반대 팔꿈치 지지','손바닥 지지','엉덩이 들기','다리 스윕','하프 닐링','일어서기','런지와 지지 복귀','누운 자세로 복귀'],[0,1.4,3.0,4.5,6.0,7.5,9.,11.,14.1,22.5])
}


def ease(x):
    x=np.clip(x,0.,1.)
    return x*x*(3.-2.*x)


def window(t,a,b):
    return ease((t-a)/(b-a))


def kneel(h,lean=0):
    h.pose([.025*lean,.474,-.025],rot(Z,-48*lean)@rot(X,20*lean)@rot(Y,-17*lean),rot(Z,-7*lean))
    h.leg('L',[.154,.073,.34],[.12,0,1])
    h.leg('R',[-.132,h.foot_height('R',115),-.403],[-.06,-1,.20],rot(X,115))


def upper(h,s):
    return h.joint('upperarm01.'+s)


def free_arm(h,s,hand,pole,along=None):
    h.arm(s,hand,V(along if along is not None else [0,-1,.1]),V([0,.2,1]),V(pole),False)


def bottom(h,t):
    kneel(h)
    p=window(t,.5,2.35)*(1-window(t,3.05,4.86))
    shoulder=upper(h,'R')
    grip=(1-p)*(shoulder+V([-.045,.018,.185]))+p*h.extended('R',[-.045,1,0],[-.12,1,.015],X)
    grip=h.arm('R',grip,V([-.12,1,.015]),X,V([-.42,-.8,.15]))
    free_arm(h,'L',[.163,.52,.313],[.18,-1,-.05])
    return grip,rot(Z,180)


def wind(h,t):
    p=window(t,.55,2.75)*(1-window(t,3.55,5.85))
    kneel(h,p)
    shoulder=upper(h,'R')
    grip=h.arm('R',h.extended('R',[-.025,1,0],[0,1,.1],X),V([0,1,.1]),X,V([-.5,.13,-.25]))
    hand=(1-p)*V([.18,.50,.23])+p*V([.32,.11,.23])
    free_arm(h,'L',hand,[.27,-.35,-.62])
    return grip,rot(Z,-39)


def oneswing(h,t):
    rise=window(t,.23,1.16)
    fall=window(t,1.38,2.81)
    p=rise*(1-fall)
    # The hips extend ahead of the bell on ascent, then hinge after the bell falls.
    hip=window(t,.17,.82)*(1-window(t,1.8,2.75))
    h.pose([0,.725+.18*hip,-.135+.145*hip],rot(X,55*(1-hip)),rot(X,25*(1-hip)))
    h.leg('L',[.178,.073,.025],[.16,.12,1.])
    h.leg('R',[-.178,.073,.025],[-.16,.12,1.])
    angle=np.deg2rad(-39+127*p)
    dir=V([0.,-np.cos(angle),np.sin(angle)])
    target=h.extended('R',unit(dir+V([.215*(1-p),0,0])),dir,X)
    grip=h.arm('R',target,dir,X,V([-.4,-.3,-.3]))
    free_arm(h,'L',upper(h,'L')+V([.13,-.38+.15*p,-.21+.62*p]),[.55,-.48,-.39],along=[.06,-.65,.52])
    return grip,rot(X,-np.rad2deg(angle))


def halo(h,t):
    h.pose([0,.905,0],I)
    for s,sg in [('L',1),('R',-1)]:
        h.leg(s,[sg*.143,.073,.01],[sg*.08,.1,1])
    a=2*np.pi*(window(t,.30,3.84) if t<4 else 1-window(t,4.16,7.75))
    plate=rot(X,-74*np.sin(a)**2)
    pos=V([.091*np.sin(a),1.50+.16*(1-np.cos(a))*.5+.286*abs(np.sin(a))**.73,.042+.242*np.cos(a)])
    for s,sg in [('L',1),('R',-1)]:
        target=pos+plate@V([sg*.125,0,.003])
        h.arm(s,target,unit(Y-.18*sg*X),Z*sg,V([sg*.85,.25-.6*np.cos(a),.9*np.cos(a)]))
    return pos,plate


def tgu(h,t):
    # Right-hand get-up. Interpolate targets in contact phases. Descent uses its
    # own timeline, allowing the supporting hand and rear knee to land first.
    keys=np.array([0.,1.4,3.,4.5,6.,7.5,9.,11.,13.,14.1,16.3,18.,19.6,21.1,22.5,24.,25.7,27.])
    indices=[0,1,2,3,4,5,6,7,8,8,7,6,5,4,3,2,1,0]
    i=min(len(keys)-2,np.searchsorted(keys,t,side='right')-1)
    f=window(t,keys[i],keys[i+1]);j,k=indices[i:i+2]
    # hip xyz / axial roll / recline / side bend / supporting hand xyz
    poses=np.array([
        [0,.103,.00, 0,-88,0, -.067,.264,-.296],
        [0,.103,.00, 0,-88,0, .34,.043,-.36],
        [.043,.116,.005, -12,-66,-15, .382,.038,-.28],
        [.061,.138,.017, -12,-42,-18, .408,.037,-.218],
        [.067,.203,.017, -15,-30,-18, .411,.034,-.136],
        [.055,.365,.006, -24,-16,-55, .438,.035,-.059],
        [.035,.473,-.028, -17,-7,-67, .46,.072,.028],
        [.00,.474,-.012,0,0,0, .213,.53,.131],
        [.00,.905,.196,0,0,0,.238,.815,.18],
    ])
    v=(1-f)*poses[j]+f*poses[k]
    trunk=rot(Z,v[5])@rot(Y,v[3])@rot(X,v[4])
    h.pose(v[:3],trunk,rot(X,v[4]*.65))
    # Left leg initially extended. The foot tucks behind the pelvis for kneeling.
    foot=np.array([[.17,.087,.841],[.17,.087,.841],[.17,.087,.841],[.17,.087,.838],[.173,.088,.824],[.166,.079,.58],[.146,.087,-.395],[.146,.087,-.397],[.139,.073,.175]])
    ankle=(1-f)*foot[j]+f*foot[k]
    pole=np.array([[.04,.9,.15]]*5+[[.3,.8,.25],[.13,-.75,.38],[.08,-.8,.23],[.02,.2,1.]])
    stage=(1-f)*j+f*k
    ankle_angle=np.interp(stage,[0,4,5,6,7,8],[-61,-61,-26,115,115,0])
    ankle[1]=h.foot_height('L',ankle_angle)
    knee_pole=(1-f)*pole[j]+f*pole[k]
    if 5<stage<6:
        # Fold the leg under the raised hip. Keep the knee directed forward
        # while the foot passes laterally under the body and behind the pelvis.
        sweep_arc=np.sin((stage-5)*np.pi)
        ankle+=V([.13*sweep_arc,.065*sweep_arc,0])
        knee_pole+=V([.14,.02,.80])*sweep_arc
    if 7<stage<8:
        ankle[1]+=.12*np.sin((stage-7)*np.pi)
    h.leg('L',ankle,knee_pole,rot(X,ankle_angle))
    h.leg('R',[-.148,.073,.342],[-.12,.58,.9])
    sh=upper(h,'R')
    stage=(1-f)*j+f*k
    reach=h.extended('R',[0,1,0],[0,1,.12],X)
    lift=ease(min(stage,1.))
    grip=h.arm('R',(1-lift)*(sh+V([-.03,.19,.03]))+lift*reach,V([0,1,.12]),X,V([-.6,.15,-.75]))
    # A fixed left palm supports the roll-to-hand, bridge and leg sweep.
    contact=V([.49,.023,-.117])
    reach_ground=np.clip(stage,0,1)*(1-np.clip(stage-6,0,1))
    palm=(1-reach_ground)*(grip+V([.054,-.028,-.021]) if stage<1 else v[6:9])+reach_ground*contact
    free_direction=V([-.83,.32,-.24]) if stage<1 else V([.03,-1,.15])
    handdir=unit(reach_ground*Z+(1-reach_ground)*free_direction)
    w,along,ac,normal,offset=h.handinfo('L')
    ground_across=orient(along,normal,Z,-Y)@ac
    free_across=V([.18,.06,-.98]) if stage<1 else V([-.85,.12,.22])
    across=unit((1.-reach_ground)*free_across+reach_ground*ground_across)
    # At the elbow-support stage the upper arm pivots down to the mat.
    release=ease(min(1,stage))
    prop=np.clip(stage-2,0,1)
    elbowpole=unit((1-release)*V([.70,.93,.48])+release*((1-prop)*V([.45,-.98,-.23])+prop*V([.60,-.15,-.82])))
    finger_curl=.48*(1-release)
    h.arm('L',palm,handdir,across,elbowpole,'support' if reach_ground>.98 else finger_curl,elbow_floor=.046)
    # The handle follows the line of the knuckles; the body rests behind the wrist.
    _,along,ac,palm,_=h.handinfo('R')
    hand=h.R['wrist.R']
    # Oppose the thumb across the grip toward the flexed index finger.
    for joint,(side,up,forward) in enumerate(((.35,.64,.70),(-.08,.78,.61),(-.75,.49,-.25)),1):
        bone=f'finger1-{joint}.R'
        aim=hand@unit(ac*side+along*up+palm*forward)
        origin=h.joint(bone)
        h.segment(bone,orient(h.tail[bone]-h.head[bone],ac,aim,hand@ac),origin)
    bell=orient(X,Y,hand@ac,unit(V([0,.70,1.02])))
    head=h.joint('head')
    look=trunk.T@unit(grip-head)
    gaze=1.-ease(max(0.,stage-6.)/2.)
    yaw=np.clip(np.rad2deg(np.arctan2(look[0],look[2])),-28.,28.)
    pitch=np.clip(-np.rad2deg(np.arcsin(np.clip(look[1],-1.,1.))),-17.,16.)
    h.segment('head',trunk@rot(Y,yaw*gaze)@rot(X,pitch*gaze),head)
    return grip+hand@(.006*palm-.004*along),bell


MOTIONS = {f.__name__:f for f in (bottom,wind,oneswing,halo,tgu)}


def media_subdir(name):
    return 'tgu/v2' if name == 'tgu' else name
