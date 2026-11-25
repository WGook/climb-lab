"""Offline MakeHuman skinning, two-link inverse kinematics and grip posing.
Coordinates in metres, x towards model left, y up, z forward.
"""
import hashlib
import json
import os
import urllib.request
from pathlib import Path

import numpy as np
from numba import njit
from scipy.spatial.transform import Rotation

REVISION = 'a8bc2d54ff0ac92e78ff71431b1023eda42bf482'
SOURCE = f'https://raw.githubusercontent.com/makehumancommunity/makehuman/{REVISION}/makehuman/'
FILES = {
    'data/targets/macrodetails/universal-male-young-maxmuscle-averageweight.target': 'c171ff9cc95e96273beb3e3b1969a01988c2d4982ebc6fe04bf81cf72ee3b295',
    'data/targets/macrodetails/caucasian-male-young.target': '70e228ba7164737dae664454394536fc5935fa48d333c1a97d77e2dc6eacc5f5',
    'data/3dobjs/base.obj': '8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c',
    'data/rigs/default.mhskel': '99f179bce0aa850b45d4191a1d0d234c5851f881c057439470ded3bddf729a24',
    'data/rigs/default_weights.mhw': '0f3641d651ae3d00ad6b4ccee43142edb109d3bd909d27d9e4139ef1beed8625',
}
I = np.eye(3)
X, Y, Z = I
V = np.array


def unit(v):
    return v / max(1e-9, np.linalg.norm(v))


def rot(axis, degrees):
    return Rotation.from_rotvec(unit(V(axis)) * np.deg2rad(degrees)).as_matrix()


def basis(along, across):
    a = unit(along)
    b = unit(across - a * np.dot(a, across))
    return np.stack((a, b, np.cross(a, b)), axis=1)


def orient(a, b, to_a, to_b):
    return basis(to_a, to_b) @ basis(a, b).T


def towards(a, b, hint):
    return orient(a, hint, b, hint)


def source_files():
    d = Path(os.environ.get('CLIMB_MODEL_CACHE', str(Path.home() / '.cache/climb-lab/model')))
    d.mkdir(parents=True, exist_ok=True)
    for rel, expected in FILES.items():
        file = d / Path(rel).name
        if not file.exists():
            with urllib.request.urlopen(SOURCE + rel, timeout=30) as r:
                file.write_bytes(r.read())
        if hashlib.sha256(file.read_bytes()).hexdigest() != expected:
            raise ValueError(f'Asset checksum mismatch: {file}')
    return d


@njit(cache=True)
def qmul(a,b):
    x,y,z,w=a
    u,v,s,t=b
    return np.array((w*u+x*t+y*s-z*v,w*v-x*s+y*t+z*u,w*s+x*v-y*u+z*t,w*t-x*u-y*v-z*s))


@njit(cache=True)
def skin(points, offsets, indices, weights, quats, translations):
    output = np.empty_like(points)
    dual=np.empty_like(quats)
    for b in range(len(quats)):
        t=translations[b]
        dual[b]=qmul(np.array((t[0],t[1],t[2],0.)),quats[b])*.5
    for i in range(len(points)):
        real,imag=np.zeros(4),np.zeros(4)
        ref=quats[indices[offsets[i]]]
        for j in range(offsets[i],offsets[i+1]):
            b=indices[j]
            w=weights[j] if np.dot(ref,quats[b])>=0 else -weights[j]
            real+=w*quats[b];imag+=w*dual[b]
        norm=max(1e-8,np.sqrt(np.dot(real,real)))
        real/=norm;imag/=norm
        conjugate=real.copy();conjugate[:3]*=-1
        pt=points[i]
        q=qmul(qmul(real,np.array((pt[0],pt[1],pt[2],0.)))+2.*imag,conjugate)
        output[i]=q[:3]
    return output


class Human:
    def __init__(self):
        d = source_files()
        coord, faces = [], []
        group = ''
        for line in (d / 'base.obj').read_text().splitlines():
            if line.startswith('v '):
                coord.append([float(s) for s in line.split()[1:]])
            elif line.startswith('g '):
                group = line.split()[1]
            elif line.startswith('f ') and group in ('body','helper-l-eye','helper-r-eye'):
                idx = [int(c.split('/')[0])-1 for c in line.split()[1:]]
                faces.extend([[idx[0],idx[i],idx[i+1]] for i in range(1,len(idx)-1)])
        coord = np.array(coord) * .1
        rest_color_coordinates=coord.copy()
        for target,factor in [('caucasian-male-young.target',.68),('universal-male-young-maxmuscle-averageweight.target',.85)]:
            for line in (d / target).read_text().splitlines():
                parts=line.split()
                if len(parts)==4 and parts[0].isdigit():
                    coord[int(parts[0])] += np.array(parts[1:],dtype=float)*.1*factor
        used, indices = np.unique(faces,return_inverse=True)
        self.vertices = coord[used]
        self.color_vertices=rest_color_coordinates[used]
        self.faces = indices.reshape(-1,3)
        skel = json.loads((d/'default.mhskel').read_text())
        self.head = {bone:coord[skel['joints'][spec['head']]].mean(axis=0) for bone,spec in skel['bones'].items()}
        self.tail = {bone:coord[skel['joints'][spec['tail']]].mean(axis=0) for bone,spec in skel['bones'].items()}
        self.origin = V([0.,self.head['upperleg01.L'][1],self.head['upperleg01.L'][2]])
        self.parents = {k:v['parent'] for k,v in skel['bones'].items()}
        self.names = list(self.head)
        weightdata = json.loads((d/'default_weights.mhw').read_text())['weights']
        byvert = [[] for _ in range(len(coord))]
        for n,name in enumerate(self.names):
            for vid,w in weightdata.get(name,[]):
                if w>0: byvert[vid].append((n,w))
        idx,ws,offs = [],[],[0]
        for src in used:
            influences = byvert[src] or [(self.names.index('head'),1)]
            denom=sum(w for _,w in influences)
            for bone,w in influences:idx.append(bone);ws.append(w/denom)
            offs.append(len(idx))
        self.weights = V(offs),V(idx),V(ws)

    def pose(self, origin, trunk, pelvis=None):
        self.R,self.T={},{}
        self.origin_world=V(origin)
        self.trunk=trunk
        self.segment('root',pelvis if pelvis is not None else trunk,origin,self.origin)
        self.segment('spine05',trunk,origin,self.origin)

    def segment(self,bone,R,joint,rest=None):
        self.R[bone] = R
        self.T[bone] = V(joint) - R @ (self.head[bone] if rest is None else rest)

    def joint(self,name):
        b=name
        while b not in self.R:b=self.parents[b]
        return self.R[b]@self.head[name]+self.T[b]

    def finish(self):
        rs,ts=[],[]
        for name in self.names:
            b=name
            while b not in self.R:b=self.parents[b]
            rs.append(self.R[b]);ts.append(self.T[b])
        return skin(self.vertices,*self.weights,Rotation.from_matrix(V(rs)).as_quat(),V(ts))

    def leg(self,s,ankle,pole,footR=I):
        self.limb(s,ankle,pole,'upperleg01','lowerleg01','foot',X,X)
        self.segment('foot.'+s,footR,self.joint('foot.'+s))

    def limb(self,s,goal,pole,upper,lower,end,rest_across,world_across,elbow_floor=None):
        b,k,d=[n+'.'+s for n in (upper,lower,end)]
        a=self.joint(b)
        l1,l2=(np.linalg.norm(self.head[q]-self.head[p]) for p,q in ((b,k),(k,d)))
        delta=V(goal)-a
        direct=unit(delta)
        dist=np.clip(np.linalg.norm(delta),abs(l1-l2)+.0001,l1+l2-.0001)
        bend=unit(V(pole)-direct*np.dot(pole,direct))
        h=(l1*l1-l2*l2+dist*dist)/(2*dist)
        radius=np.sqrt(max(0,l1*l1-h*h))
        center=a+direct*h
        if elbow_floor is not None and radius>1e-6 and (center+bend*radius)[1]<elbow_floor:
            vertical=Y-direct*np.dot(Y,direct)
            lateral=unit(np.cross(direct,vertical))
            if np.dot(lateral,bend)<0:lateral=-lateral
            component=np.clip((elbow_floor-center[1])/(radius*max(1e-6,np.linalg.norm(vertical))),-1.,1.)
            bend=component*unit(vertical)+np.sqrt(1-component*component)*lateral
        joint=center+bend*radius
        distal=a+dist*direct
        if upper=='upperarm01':
            rest_across=np.cross(self.head[k]-self.head[b],self.head[d]-self.head[k])
            world_across=np.cross(joint-a,distal-joint)
        for start,finish,src,dst in ((b,k,a,joint),(k,d,joint,distal)):
            r=orient(self.head[finish]-self.head[start],rest_across,dst-src,world_across)
            self.segment(start,r,src)
        return distal

    def handinfo(self,s):
        w=self.head['wrist.'+s]
        mid=self.head['finger3-1.'+s]
        along=unit(mid-w)
        across=unit(self.head['finger2-1.'+s]-self.head['finger5-1.'+s])
        palm=unit(np.cross(along,across)) * (1 if s=='L' else -1)
        if np.dot(palm,V([-1 if s=='L' else 1,-1,0]))<0:palm=-palm
        return w, along, across, palm, mid-w+palm*.014

    def extended(self,s,dir,palm,across):
        w,along,ac,_,offset=self.handinfo(s)
        r=orient(along,ac,palm,across)
        sh=self.joint('upperarm01.'+s)
        elbow=self.head['lowerarm01.'+s]
        length=np.linalg.norm(elbow-self.head['upperarm01.'+s])+np.linalg.norm(w-elbow)
        return sh+unit(V(dir))*(length-.0003)+r@offset

    def foot_height(self,s,angle):
        sign=1 if s=='L' else -1
        sel=(self.vertices[:,1]<-.65)&(sign*self.vertices[:,0]>0)
        local=self.vertices[sel]-self.head['foot.'+s]
        return float(-np.min((local@rot(X,angle).T)[:,1]))

    def arm(self,s,grip,direction,across,pole,closed=True,elbow_floor=None):
        w,along,ac,palm,offset=self.handinfo(s)
        r=orient(along,ac,unit(V(direction)),unit(V(across)))
        wrist=self.limb(s,V(grip)-r@offset,pole,'upperarm01','lowerarm01','wrist',Z,unit(V(pole)+V([0,.08,.1])),elbow_floor)
        # Distribute forearm twist towards the hand through the distal radius.
        distal='lowerarm02.'+s
        start=self.joint(distal)
        shaft=self.head['wrist.'+s]-self.head[distal]
        lowerR=orient(shaft,ac,wrist-start,r@ac)
        self.segment(distal,lowerR,start)
        self.segment('wrist.'+s,r,wrist)
        if closed=='support':
            for f in range(1,6):
                for j in range(1,4):
                    name=f'finger{f}-{j}.'+s
                    begin=self.joint(name)
                    delta=self.tail[name]-self.head[name]
                    direction=r@delta
                    direction[1]=np.clip((.013-begin[1]),-.006,.006)
                    self.segment(name,orient(delta,ac,direction,r@ac),begin)
        elif closed:
            for finger in range(1,6):
                accumulated=I
                for joint,angle in enumerate((54,66,34),1):
                    name=f'finger{finger}-{joint}.'+s
                    pos=self.joint(name)
                    tangent=unit(self.tail[name]-self.head[name])
                    axis=unit(np.cross(tangent,palm))
                    accumulated=accumulated@rot(axis,angle*float(closed)*(.48 if finger==1 else 1))
                    self.segment(name,r@accumulated,pos)
        return wrist + r@offset
