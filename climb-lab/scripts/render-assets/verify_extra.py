"""Verify every authored frame, closed loops, camera bounds, reachable grips and both encodings."""
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
import json
import subprocess
import numpy as np
from extra_render import CATALOG,ROOT,FPS,camera,sample
from rig import Human,V
from studio import Studio

class MeasuredHuman(Human):
    def arm(self,s,grip,*args,**kwargs):
        reached=super().arm(s,grip,*args,**kwargs)
        self.max_grip_error=max(self.max_grip_error,float(np.linalg.norm(reached-grip)))
        return reached

@lru_cache(None)
def human():return MeasuredHuman()

def verify_clip(ident):
    h=human();h.max_grip_error=0
    fn,seconds,labels,starts,_,cam=CATALOG[ident]
    center,scale=camera(h,fn,ident,cam)
    studio=Studio(ident,h,576,720,cam,center,scale)
    n=round(seconds*FPS);floor=10.;edge=1000;peak=0.;last=None
    for i in range(n+1):
        body,gear=sample(h,fn,i/n,ident)
        points=body if gear is None else np.vstack((body,gear[0]))
        if i==0:first=points
        if last is not None:peak=max(peak,float(np.max(np.linalg.norm(body-last,axis=1))))
        floor=min(floor,float(body[:,1].min()))
        pix=studio.project(points)[:,:2]
        edge=min(edge,float(pix.min()),float((V([576,720])-pix).min()))
        last=body
    assert np.max(np.abs(first-points))<.002,(ident,'loop')
    assert floor>-.008 and edge>1,(ident,floor,edge)
    assert h.max_grip_error<.020,(ident,'hand IK',h.max_grip_error)
    assert len(labels)==len(starts) and starts[0]==0 and starts==sorted(starts) and starts[-1]<seconds
    dest=ROOT/'public/media/exercises'/ident
    for ext,codec in (('mp4','h264'),('webm','vp8')):
        path=dest/('demo.'+ext)
        probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_entries',
            'stream=codec_name,pix_fmt,width,height,r_frame_rate,nb_read_frames:format=duration','-of','json',str(path)]))
        assert len(probe['streams'])==1
        stream=probe['streams'][0]
        assert (stream['codec_name'],stream['pix_fmt'],stream['width'],stream['height'],stream['r_frame_rate'],int(stream['nb_read_frames']))==(codec,'yuv420p',576,720,'24/1',n)
        assert abs(float(probe['format']['duration'])-seconds)<.045
        subprocess.run(['ffmpeg','-xerror','-v','error','-threads','1','-i',str(path),'-f','null','-'],check=True)
    mp4=(dest/'demo.mp4').read_bytes();assert mp4.index(b'moov')<mp4.index(b'mdat')
    return ident,dict(frames=n,bytes=len(mp4),webmBytes=(dest/'demo.webm').stat().st_size,posterBytes=(dest/'poster.webp').stat().st_size,
        minEdgePx=round(edge,1),floorMinMm=round(floor*1000,1),maxMeshStepMm=round(peak*1000,1),maxGripTargetErrorMm=round(h.max_grip_error*1000,1))

def verify_all():
    with ProcessPoolExecutor(max_workers=5) as pool:results=dict(pool.map(verify_clip,CATALOG))
    return results

if __name__=='__main__':
    results=verify_all();path=ROOT/'docs/media-qa.json'
    current=json.loads(path.read_text());current.update(results)
    path.write_text(json.dumps(current,indent=2)+'\n')
    print(len(results),'additional clips passed',flush=True)

