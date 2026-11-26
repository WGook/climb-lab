"""Encode the same silent frames for browsers without a licensed AVC decoder."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import subprocess
from pathlib import Path
from motions import media_subdir,CLIPS

ROOT=Path(__file__).resolve().parents[2]
def encode(name):
    d=ROOT/'public/media/exercises'/media_subdir(name)
    out=d/'demo.tmp.webm'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(d/'demo.mp4'),'-an','-c:v','libvpx','-pix_fmt','yuv420p','-b:v','350k','-crf','12','-deadline','good','-cpu-used','4','-threads','2',str(out)],check=True)
    out.replace(d/'demo.webm')
    print(name,(d/'demo.webm').stat().st_size,flush=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('exercises',nargs='+',choices=CLIPS)
    with ThreadPoolExecutor(max_workers=2) as pool:list(pool.map(encode,parser.parse_args().exercises))
