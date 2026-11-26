"""Usage: python render.py bottom halo --preview /tmp/studies.jpg
Full render writes 24fps portrait silent H.264, WebP posters and metadata."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import numpy as np
from PIL import Image, ImageDraw
from motions import media_subdir,MOTIONS,CLIPS
from rig import Human
from studio import Studio
from tgu_studio import Athlete, TguStudio

ROOT=Path(__file__).resolve().parents[2]

def run():
    parser=argparse.ArgumentParser()
    parser.add_argument('exercises',nargs='+',choices=CLIPS)
    parser.add_argument('--preview')
    parser.add_argument('--width',type=int,default=576)
    args=parser.parse_args()
    sheets=[]
    for name in args.exercises:
        duration,cam,center,scale,labels,starts=CLIPS[name]
        w=240 if args.preview else args.width
        h=w*5//4
        if name=='tgu':
            model=Athlete()
            rw=(w*5//4)//4*4
            studio=TguStudio(name,model,rw,rw*5//4,cam,center,scale)
        else:
            model=Human()
            studio=Studio(name,model,w,h,cam,center,scale)
        def render(t):
            grip,orientation=MOTIONS[name](model,t)
            frame=Image.fromarray(studio.frame(model.finish(),grip,orientation))
            return frame.resize((w,h),Image.Resampling.LANCZOS) if name=='tgu' else frame
        if args.preview:
            times=[(a+b)*.5 for a,b in zip(starts,starts[1:]+[duration])]
            sheet=Image.new('RGB',(w*len(times),h+20),'white')
            for i,t in enumerate(times):
                sheet.paste(render(t),(i*w,0));ImageDraw.Draw(sheet).text((i*w+4,h),f'{name} {t:.1f}s',fill='black')
            sheets.append(sheet);continue
        d=ROOT/'public/media/exercises'/media_subdir(name)
        d.mkdir(parents=True,exist_ok=True)
        output=d/'demo.mp4'
        proc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r','24','-i','-','-vcodec','libx264','-threads','2','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an',str(output)],stdin=subprocess.PIPE)
        for frame in range(int(24*duration)):
            img=render(frame/24)
            proc.stdin.write(img.tobytes())
            if frame==round(24*(6. if name=='tgu' else starts[min(2,len(starts)-1)])):img.save(d/'poster.webp',quality=88,method=6)
        proc.stdin.close()
        if proc.wait():raise RuntimeError(output)
        print(name,output.stat().st_size,flush=True)
    if sheets:
        combined=Image.new('RGB',(max(s.width for s in sheets),sum(s.height for s in sheets)),'white')
        y=0
        for s in sheets:combined.paste(s,(0,y));y+=s.height
        combined.save(args.preview)

if __name__=='__main__':run()
