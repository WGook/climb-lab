"""Render and inspect the exercise-specific studies. Run with one or more exercise IDs."""
import argparse,json,subprocess
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from rig import Human,V,Y,unit
from studio import Studio,skin_colors
from equipment import Equipment
from movement import CATALOG,tinted_skin
import strength_studies
import lower_studies
import control_studies

ROOT=Path(__file__).resolve().parents[2]
FPS=24
def sample(h,fn,t,ident):
    equipment=Equipment();fn(h,equipment,t,ident)
    body=h.finish()
    return body,equipment.merged()

def camera(h,fn,ident,cam):
    normal=unit(V(cam));right=unit(np.cross(Y,normal));up=np.cross(normal,right)
    axes=np.stack([right,up,normal])
    bounds=[]
    for t in np.linspace(0,1,21):
        body,equipment=sample(h,fn,t,ident)
        points=body if equipment is None else np.vstack((body,equipment[0]))
        proj=points@axes.T
        bounds.extend([proj.min(axis=0),proj.max(axis=0)])
    low=np.min(bounds,axis=0);high=np.max(bounds,axis=0)
    center=axes.T@((high+low)*.5)
    span=high-low
    return center,1.12*max(span[1],span[0]*1.25)

WRIST_STUDIES={'pron','sup','reverse','wrist'}

def wrist_detail(h,ident,w,height):
    # A second fixed orthographic view makes small wrist angles legible on mobile.
    cam=(-.34,.28,1) if ident in ('pron','sup') else (-1,.26,.36)
    center=[-.19,.765,.29]
    close=Studio(ident,h,w-16,round(height*.26),cam,center,.288)
    return close

def composite(studio,detail,body,gear):
    image=Image.fromarray(studio.frame(body,equipment=gear))
    if detail is None:return image
    w,h=image.size
    board=Image.new('RGB',(w,h),(229,233,241))
    main_h=round(h*.70)
    main_w=round(w*main_h/h)
    board.paste(image.resize((main_w,main_h),Image.Resampling.LANCZOS),((w-main_w)//2,0))
    magnified=Image.fromarray(detail.frame(body,equipment=gear))
    y=h-8-magnified.height
    board.paste(magnified,(8,y))
    ImageDraw.Draw(board).rectangle([7,y-1,w-8,h-8],outline=(159,173,185))
    return board

def render(h,ident,preview):
    fn,secs,labels,starts,muscles,cam=CATALOG[ident]
    center,scale=camera(h,fn,ident,cam)
    width=196 if preview else 576
    height=width*5//4
    studio=Studio(ident,h,width,height,cam,center,scale)
    studio.bodycolors=tinted_skin(h,muscles)
    detail=wrist_detail(h,ident,width,height) if ident in WRIST_STUDIES else None
    if detail:
        neutral=tinted_skin(h,'forearm')
        neutral[h.color_vertices[:,0]>0]=skin_colors(h.color_vertices,'neutral')[h.color_vertices[:,0]>0]
        studio.bodycolors=detail.bodycolors=neutral
    if preview:
        sheet=Image.new('RGB',(width*5,height+22),'white')
        for i,t in enumerate(np.linspace(0,.82,5)):
            body,equipment=sample(h,fn,t,ident)
            sheet.paste(composite(studio,detail,body,equipment),(i*width,0))
        ImageDraw.Draw(sheet).text((3,height+3),ident,fill='black')
        folder=Path(preview);folder.mkdir(exist_ok=True,parents=True)
        sheet.save(folder/(ident+'.jpg'))
        return
    dest=ROOT/'public/media/exercises'/ident
    dest.mkdir(exist_ok=True,parents=True)
    out=dest/'demo.part.mp4'
    cmd=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{width}x{height}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',str(out)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    count=round(secs*FPS);floor=10.;max_step=0.;edge=1000
    first=None;last=None
    try:
        for i in range(count+1):
            body,equipment=sample(h,fn,i/count,ident)
            if first is None:first=body
            if last is not None:max_step=max(max_step,float(np.max(np.linalg.norm(last-body,axis=1))))
            last=body
            points=body if equipment is None else np.vstack((body,equipment[0]))
            floor=min(floor,float(body[:,1].min()))
            pix=studio.project(points)[:,:2]
            edge=min(edge,pix.min(),(V([width,height])-pix).min())
            if i==count:break
            img=composite(studio,detail,body,equipment)
            proc.stdin.write(img.tobytes())
            if i==round(starts[min(2,len(starts)-1)]*FPS):img.save(dest/'poster.webp',quality=86)
    finally:
        proc.stdin.close();status=proc.wait()
    assert status==0 and edge>1,(ident,status,edge)
    assert np.max(np.abs(first-last))<.002,ident+' loop discontinuity'
    out.replace(dest/'demo.mp4')
    alt=dest/'demo.part.webm'
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(dest/'demo.mp4'),'-an','-c:v','libvpx','-b:v','330k','-crf','14','-deadline','good','-cpu-used','5','-threads','2',str(alt)],check=True)
    alt.replace(dest/'demo.webm')
    row={'frames':count,'edgeMarginPx':round(float(edge),1),'floorMinMm':round(floor*1000,1),'maxMeshStepMm':round(max_step*1000,1),'mp4Bytes':(dest/'demo.mp4').stat().st_size,'webmBytes':(dest/'demo.webm').stat().st_size}
    print(ident,json.dumps(row),flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('exercises',nargs='+',choices=CATALOG)
    parser.add_argument('--preview',metavar='DIRECTORY')
    args=parser.parse_args();human=Human()
    for exercise in args.exercises:render(human,exercise,args.preview)

