"""Regenerate the player's complete media inventory after encoding and pose QA."""
import json
import subprocess
from pathlib import Path
from motions import media_subdir,CLIPS
from extra_render import CATALOG

ROOT=Path(__file__).resolve().parents[2]
IDS='bike halo pull dip rdl bottom roll extrot reverse wrist pron sup raise pogo seatedjump swing oneswing clean throw tgu half wind gtoh trx fore boxsq legext legcurl abduct adduct calf tib back side crunch tantrum single march airplane row bench deadbug hollow pallof landmine drag standbottom standwind warm'.split()
NOTES={
    'bottom':'역방향 케틀벨의 중심과 손목 정렬, 팔을 올릴 때 견갑 움직임은 코치 검수 전입니다.',
    'wind':'하프 닐링에서 앞발 바깥쪽으로 손을 뻗는 변형입니다. 지지와 회전 범위는 개인차가 있습니다.',
    'oneswing':'한 손 러시안 스윙의 단계 초안입니다. 힌지 타이밍과 손가락 접촉은 전문 검수 전입니다.',
    'halo':'양방향으로 한 바퀴씩 도는 동작입니다. 플레이트 파지와 양팔 경로는 코치 검수 전입니다.',
    'tgu':'오른손 케틀벨과 왼손 지지를 사용한 단계 예시입니다. 손·발의 지지 압력과 체중 이동은 실측하지 않았습니다. 영상 속도는 실제 수행 시간과 다를 수 있습니다.',
}
CAMS={'bottom':'정면 사선','halo':'정면 사선','oneswing':'후면 사선','wind':'정면 사선','tgu':'지지 팔 쪽 사선'}
# Only technically inspected files belong in this tuple.
DRAFTS=('bottom','wind','oneswing','tgu','halo')
LIC='MakeHuman 핵심 에셋 CC0 1.0. 장비·모션·렌더는 프로젝트 자체 제작.'
source='https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data'
VARIANTS={'bike':'등받이형 좌식 사이클','gtoh':'높은 박스 터치 후 오버헤드','fore':'낮은 원판을 이용한 전족부 유지 · 외란 없음','side':'전완 지지 리치스루','throw':'벽 반발을 받아 리셋하는 회전 스로우','clean':'바닥 시작 · 프런트랙 캐치 후 바닥 리셋','roll':'무릎 지지 AB 휠','half':'눕기에서 손바닥 지지까지','wrist':'전완 지지 · 손바닥 위','reverse':'전완 지지 · 손바닥 아래','pron':'편심 중량으로 회내','sup':'편심 중량으로 회외','warm':'어깨 돌리기 · 힌지 · 발목 이동','hollow':'짧은 할로우 홀드','tgu':'오른손 케틀벨 전체 겟업','wind':'하프 닐링 바깥쪽 리치','oneswing':'한 손 러시안 스윙','bottom':'하프 닐링 역방향 케틀벨','halo':'양방향 플레이트 헤일로'}
def build():
    entries={}
    for name in IDS:
        pending=dict(id=name+'-media',exerciseId=name,status='pending',src=None,fallbackSrc=None,fallbackSize=0,poster=None,format=None,aspectRatio='4:5',duration=0,fileSize=0,posterSize=0,phases=[],mirroredSupported=False,reviewNotes='운동 영상 제작 및 동작 검수 예정',source=None,license=None,author=None,version=None,muscleOverlayMode=None)
        entries[name]=pending
        if name not in DRAFTS and name not in CATALOG:continue
        d=ROOT/'public/media/exercises'/media_subdir(name)
        video=d/'demo.mp4';poster=d/'poster.webp'
        assert video.is_file() and poster.is_file(),name
        probe=subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_name,pix_fmt,width,height,r_frame_rate,nb_frames','-of','json',str(video)],capture_output=True)
        probe.check_returncode()
        streams=json.loads(probe.stdout)['streams']
        if name in CATALOG:
            _,dur,labels,starts,_,cam=CATALOG[name]
        else:
            dur,cam,center,scale,labels,starts=CLIPS[name]
        assert len(streams)==1 and streams[0]['codec_name']=='h264' and streams[0]['pix_fmt']=='yuv420p'
        assert int(streams[0]['nb_frames'])==round(dur*24)
        entries[name]={**pending,'status':'draft','src':f'./media/exercises/{media_subdir(name)}/demo.mp4','poster':f'./media/exercises/{media_subdir(name)}/poster.webp','format':'video/mp4','fileSize':video.stat().st_size,'posterSize':poster.stat().st_size,'duration':dur,'phases':[{'label':l,'start':a,'end':b} for l,a,b in zip(labels,starts,starts[1:]+[dur])],'mirroredSupported':True,'variant':VARIANTS.get(name,labels[0]+' → '+labels[-1]),'camera':'전신과 손목 확대' if name in ('pron','sup','reverse','wrist') else CAMS.get(name,'고정 사선'),'muscleOverlayMode':'baked-qualitative','license':LIC,'source':source,'author':'MakeHuman contributors · CLIMB / LAB','reviewNotes':NOTES.get(name,VARIANTS.get(name,'명세의 기본 동작')+' 시연 초안입니다. 관절 정렬과 기구 접촉은 코치 검수 전입니다.'),'version':'1.0-draft','width':streams[0]['width'],'height':streams[0]['height']}
        if name=='tgu':
            entries[name].update(version='2.0-draft',license='MakeHuman 인체·피부·헤어·근육 체형 CC0 1.0. 운동 장면과 표면 강조는 자체 제작.',source='https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html')
        fallback=d/'demo.webm'
        if fallback.is_file():
            result=subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,pix_fmt,width,height,r_frame_rate:format=duration','-of','json',str(fallback)])
            web=json.loads(result)
            assert len(web['streams'])==1 and web['streams'][0]['codec_name']=='vp8'
            assert abs(float(web['format']['duration'])-dur)<.045
            assert web['streams'][0]['width']==streams[0]['width'] and web['streams'][0]['height']==streams[0]['height']
            entries[name].update(fallbackSrc=f'./media/exercises/{media_subdir(name)}/demo.webm',fallbackSize=fallback.stat().st_size)
    # Keep the browser module small by sharing the pending defaults.
    active={k:v for k,v in entries.items() if v['status']=='draft'}
    common={k:v for k,v in entries['pogo'].items() if k not in ['id','exerciseId']}
    common['reviewNotes']='정확한 변형을 확인할 원본 동작 자료를 기다리고 있습니다.'
    fields=('status','format','aspectRatio','mirroredSupported','muscleOverlayMode','license','source','author','version','width','height')
    shared={k:active['halo'][k] for k in fields}
    active={key:{k:v for k,v in data.items() if (k not in shared or v!=shared[k]) and k not in ('id','exerciseId')} for key,data in active.items()}
    module='// Generated by scripts/render-assets/manifest.py\n'
    module+='const pending = '+json.dumps(common,ensure_ascii=False,indent=2)+';\n'
    module+='const shared = '+json.dumps(shared,ensure_ascii=False)+';\n'
    module+='const draft = '+json.dumps(active,ensure_ascii=False,indent=2)+';\n'
    module+='const ids = '+json.dumps(' '.join(IDS))+".split(' ');\n"
    module+='export const mediaById = Object.fromEntries(ids.map(id => [id, { ...(draft[id] ? {...shared,...draft[id]} : pending), id: id + "-media", exerciseId: id }]));\n'
    (ROOT/'src/media.js').write_text(module)
    print(len(entries),'IDs,',list(active),'drafts')
if __name__=='__main__':build()
