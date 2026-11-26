# 운동 영상과 라이선스

같은 MakeHuman 전신 인체 리그를 사용해 46개 운동의 동작, 카메라, 기구와 조명을 개별 제작했다. 각 클립은 576 × 720, 초당 24프레임, 무음이다. iPhone용 H.264 MP4는 yuv420p와 fast start를 사용하며, VP8 WebM과 WebP 포스터도 제공한다. 동영상, 포스터, 검수 상태와 바이트 수는 `src/media.js`에 기록한다.

우선 제작한 다섯 동작은 다음과 같다.

| 운동 | 시간 | 확인한 동작 | 추가 검수 사항 |
| --- | --- | --- | --- |
| 하프 닐링 바텀업 프레스 | 5초 | 랙에서 프레스한 뒤 복귀, 역방향 벨 유지 | 손목과 견갑의 연동 |
| 하프 닐링 윈드밀 | 6초 | 무릎과 앞발 지지, 수직 팔을 유지한 바깥쪽 리치 | 개인별 고관절과 흉추 가동범위 |
| 원암 스윙 | 3초 | 다리 사이 백스윙, 고관절 신전, 가슴 높이 도달 후 복귀 | 실제 부하에서의 손가락 접촉 및 타이밍 |
| 플레이트 헤일로 | 8초 | 양손으로 얼굴 앞, 옆, 뒤를 거쳐 양방향 순환 | 견갑 회전, 파지와 항시 머리 여유 |
| 터키시 겟업 | 27초 | 누운 시작, 양손 준비, 팔꿈치·손바닥 지지, 힙 브리지와 스윕, 하프 닐링, 기립과 하강 | 지지 압력, 균형, 시작과 마무리의 중량 인계 |

46개 영상의 상태는 모두 `draft`다. 각도는 가상의 관절 목표점에서 계산했으며 실제 선수에게서 측정하지 않았다. 붉은 부위는 정성적인 표면 강조다. 근육별 활성 수치와 수축 유형은 측정하지 않았다. 현재 오버레이는 영상에 포함되어 있다. 운동 관련 근육과 역할은 운동 상세의 글로도 확인할 수 있다. 박스 포고 점프, 시티드 리액티브 점프, 밴드 햄스트링 탄트럼은 사용자가 보류한 세 동작이다. 이 항목의 미디어 상태는 `pending`이다. Forefoot ISO는 외란을 추가하지 않고 낮은 원판에서 뒤꿈치를 들어 유지하는 변형이다.

추가한 41개에서는 머신의 축과 패드, 케이블과 TRX 고정점, 고정 반경의 랜드마인, 회전하는 자전거 페달, 지면·박스 접촉, 볼 방출과 수신을 각 동작에 맞게 구성했다. 회내·회외와 손목 컬 두 종은 한 화면에 전신과 손목 확대를 함께 보여 준다. 등척성은 준비 및 복귀 사이에 유지 구간이 있다. 각 영상의 동작 단계와 시간은 `src/media.js`에서 확인할 수 있다.

## 원본과 제작 이력

- 인체의 기본 메시, 스켈레톤, 스킨 웨이트와 체형 타깃은 MakeHuman Community의 핵심 CC0 1.0 에셋이다. 각 파일 헤더에서 Data Collection AB, Joel Palmius, Jonas Hauquier를 확인했다. 체형 타깃에는 원저작자 Manuel Bastioni와 권리 이전 이력도 있다. 내려받은 버전은 커밋 `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`다. [메시와 리그 원본](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) · [프로젝트 에셋 라이선스](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md) · [CC0 전문](https://creativecommons.org/publicdomain/zero/1.0/)
- CLIMB / LAB 제작 과정에서 단위 변환, 두 체형 타깃 적용, 스킨 변형, 손가락 자세, 운동별 움직임, 근육 부위 착색, 케틀벨·플레이트·머신·케이블 등 기구 모델링, 조명과 촬영을 수행했다. 파일별 SHA-256 체크섬은 `scripts/render-assets/rig.py`에 있다. 런타임에서 인체 모델을 다운로드할 필요가 없다.
- 제공된 스타일 참고 이미지와 기존 좌표는 제작 의도를 확인하는 데 사용했다. 공개 영상의 프레임·픽셀·캐릭터는 프로젝트에서 새로 렌더링했다. 운동 지도자의 전문 검수 일자는 미등록 상태다.

터키시 겟업 2판은 같은 리그에 회색 피부 텍스처, 짧은 헤어 메시, 근육 체형과 운동복을 적용했다. 케틀벨 손잡이와 손가락 방향, 지지 손, 다리 스윕과 시선 전환을 조정했다. 영상과 포스터는 같은 장면에서 출력한다. 피부·헤어 원본의 저작자와 체크섬은 `scripts/render-assets/tgu-materials/sources.json`에 있다. [MakeHuman CC0 시스템 에셋 팩](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)

## 재현

재생과 앱 빌드는 이미 포함된 미디어 파일을 사용한다. 영상을 다시 만들 때 Python 3.10, NumPy, SciPy, Numba, Pillow, OpenCV와 FFmpeg가 필요하다. FFmpeg에는 libx264, libvpx 인코더와 ffprobe가 필요하다. Blender와 GPU는 사용하지 않았다.

```sh
cd scripts/render-assets
python3 -m venv .venv
. .venv/bin/activate
python -m pip install numpy scipy numba pillow opencv-python-headless
python render.py bottom wind oneswing halo tgu --preview /tmp/climb-studies.jpg
OPENBLAS_NUM_THREADS=1 python render.py bottom wind oneswing halo tgu
python webm.py bottom wind oneswing halo tgu
python extra_render.py bike pull dip rdl roll extrot reverse wrist pron sup raise swing clean throw half gtoh trx fore boxsq legext legcurl abduct adduct calf tib back side crunch single march airplane row bench deadbug hollow pallof landmine drag standbottom standwind warm
python manifest.py
OPENBLAS_NUM_THREADS=1 python verify.py
```

첫 렌더링에서 CC0 원본 파일 5개를 내려받아 사용자 캐시에 보관한다. `CLIMB_MODEL_CACHE`로 캐시 위치를 정할 수 있다. `rig.py`는 이 파일들의 체크섬을 검증한다. `motions.py`에 관절 목표와 단계 시작 시간을 추가하고 `studio.py`에 장비 및 정성적 강조를 연결하면 동일 모델로 새 동작을 제작할 수 있다. 추가 41개의 모션은 `strength_studies.py`, `lower_studies.py`, `control_studies.py`에 있다. 장비 메시와 운동별 자세·카메라·단계는 `equipment.py`, `movement.py`, `extra_render.py`가 함께 사용한다. 파일별 코덱과 시간, 프레임 크기, 루프 경계, 관절과 장비가 화면 안에 있는지 검수한 뒤 `manifest.py`의 배포 대상에 추가한다.

## 검수 범위

제작 중 자세 전환의 접촉 시트와 포스터를 눈으로 확인했다. 스윙에서 화면을 벗어나던 케틀벨, 뒤발의 높이, 헤일로에서 팔과 머리가 겹치던 구간, 겟업의 팔꿈치 지지와 다리 스윕을 수정했다.

`verify.py`는 24 fps 모든 프레임에서 신체와 기구의 투영 범위, 시작·종료 자세의 일치, 매트 표면과의 높이 차이를 계산한다. 헤일로에서는 머리와 팔·기구 표면 사이의 샘플 거리도 검사한다. 이는 표면 정점 간 거리 검사이며 모든 자기 충돌, 실제 압력, 근육 움직임의 정확성을 보증하는 검사는 아니다. 모든 MP4를 끝까지 디코딩하고 fast start 위치를 확인한다. WebM은 코덱, 실제 디코딩된 프레임 수, 재생 시간, 해상도를 확인한다. 측정값은 `docs/media-qa.json`에 남긴다.

이 검수에서는 실물 기구를 사용한 동작 대조와 실제 iPhone의 저전력·잠금 상태 재생을 확인하지 못했다. 동작의 전문가 검수와 포스터·반전 상태의 좌우 교육 문구 확인 후 검수 상태를 갱신한다.

최종 파일 실측 합계는 MP4 6,968,027바이트, WebM 9,941,232바이트, WebP 포스터 472,732바이트로 총 17,381,991바이트다. 전체 46개 영상에서 6,420프레임을 검사했다. 추가 41개는 `verify_extra.py`에서 매 프레임 투영 여백과 지면 높이, 요청한 손 목표점과 실제 리그 도달점의 거리, 루프 연결 및 양 포맷의 전체 디코딩을 검사한다. 이 거리 값은 실제 기구 파지나 관절 내 하중을 측정하지 않는다. 겟업의 스윕과 파워 클린의 캐치 등 빠른 전환에는 실연 대조가 필요하다.
