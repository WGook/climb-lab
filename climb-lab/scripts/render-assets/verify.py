"""Check every posed mesh, loop endpoints and encoded streams. Clinical review is external."""
import json
import argparse
import subprocess
import numpy as np
from scipy.spatial import cKDTree
from rig import Human
from studio import Studio
from motions import media_subdir,CLIPS,MOTIONS
from manifest import ROOT,DRAFTS
from tgu_studio import Athlete,TguStudio

def verify(selected):
    report=ROOT/'docs/media-qa.json'
    results=json.loads(report.read_text()) if selected else {}
    for name in selected or DRAFTS:
        h=Athlete() if name=='tgu' else Human()
        dur,cam,ctr,scale,*_=CLIPS[name]
        studio=(TguStudio if name=='tgu' else Studio)(name,h,576,720,cam,ctr,scale)
        low=np.array([576,720.]);high=np.zeros(2);ground=99;step=0;surface=99;obstacle=99
        first=None;last=None
        for frame in range(int(dur*24)+1):
            g,R=MOTIONS[name](h,frame/24)
            body=h.finish()
            obj=studio.obj[0]@R.T+g
            ground=min(ground,float(body[:,1].min()))
            geometry=[body,obj]
            if name=='tgu':
                hair=studio.head_mesh()
                studio.track(body,obj,hair)
                geometry.append(hair)
            coords=studio.project(np.vstack(geometry))[:,:2]
            low=np.minimum(low,coords.min(0));high=np.maximum(high,coords.max(0))
            if first is None:first=body.copy();initial=g.copy()
            if last is not None:step=max(step,float(np.linalg.norm(body-last,axis=1).max()))
            last=body
            if name=='halo':
                tree=cKDTree(body[h.vertices[:,1]>.68])
                arm=body[(abs(h.vertices[:,0])>.27)&(h.vertices[:,1]>.13)]
                surface=min(surface,float(tree.query(arm)[0].min()))
                obstacle=min(obstacle,float(tree.query(obj)[0].min()))
        assert np.all(low>0) and np.all(high<[576,720]),(name,low,high)
        assert np.allclose(first,last,atol=.001) and np.allclose(initial,g,atol=.001),name
        assert ground>-.008,(name,ground)
        if name=='halo':assert surface>.006 and obstacle>.02,(surface,obstacle)
        path=ROOT/'public/media/exercises'/media_subdir(name)/'demo.mp4'
        data=path.read_bytes()
        assert data.index(b'moov')<data.index(b'mdat'),name
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(path),'-f','null','-'],check=True)
        row={'frames':int(dur*24),'bytes':len(data),'minPixel':low.round().astype(int).tolist(),'maxPixel':high.round().astype(int).tolist(),'floorMinMm':round(ground*1000,1),'maxMeshStepMm':round(step*1000,1)}
        if name=='halo':row.update(handArmToHeadSampleMm=round(surface*1000,1),plateToHeadSampleMm=round(obstacle*1000,1))
        alt=path.with_suffix('.webm')
        probe=subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_entries','stream=codec_name,nb_read_frames,width,height,r_frame_rate:format=duration','-of','json',str(alt)])
        web=json.loads(probe)
        vs=web['streams'][0]
        assert len(web['streams'])==1 and vs['codec_name']=='vp8'
        assert int(vs['nb_read_frames'])==row['frames'] and vs['r_frame_rate']=='24/1'
        assert (vs['width'],vs['height'])==(576,720)
        assert abs(float(web['format']['duration'])-dur)<.045
        row.update(webmBytes=alt.stat().st_size,posterBytes=(path.parent/'poster.webp').stat().st_size)
        results[name]=row
        print(name,row,flush=True)
    if not selected:
        from verify_extra import verify_all
        results.update(verify_all())
    report.write_text(json.dumps(results,indent=2)+'\n')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('exercises',nargs='*',metavar='EXERCISE')
    selected=parser.parse_args().exercises
    if any(name not in DRAFTS for name in selected):parser.error('Select a primary study from '+', '.join(DRAFTS))
    verify(selected)
