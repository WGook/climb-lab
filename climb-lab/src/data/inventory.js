// Original inventory identifiers and text. Joint coordinates are excluded.
export const inventory = [
  {
    "id": "bike",
    "name": "실내·좌식 사이클",
    "en": "Stationary cycle",
    "group": "AC",
    "sets": "4~5분 / C 마무리 15분",
    "rpe": "3~4",
    "rest": "연속",
    "why": "저충격 워밍업 및 전신 유산소.",
    "cues": [
      "안장 높이를 맞춘다.",
      "저항은 가볍게 시작한다.",
      "문장으로 대화할 수 있는 강도."
    ],
    "labels": [
      "페달 회전",
      "반대쪽 페달",
      "반복"
    ],
    "warning": "무릎 불편 시 저항과 시간을 줄인다.",
    "conditional": false
  },
  {
    "id": "halo",
    "name": "플레이트 헤일로",
    "en": "Plate halo",
    "group": "AB",
    "sets": "A 2×6/방향 · B 1×8/방향",
    "rpe": "4",
    "rest": "30초",
    "why": "어깨 가동성과 움직이는 중량 제어.",
    "cues": [
      "가벼운 원판을 머리 가까이 이동.",
      "갈비뼈를 들지 않고 목은 편안하게.",
      "양방향을 같은 횟수로 수행."
    ],
    "labels": [
      "가슴·얼굴 앞",
      "옆으로 이동",
      "머리 뒤",
      "반대쪽",
      "시작 자세"
    ],
    "warning": "뒤쪽 궤적은 2D에서 단순화해 표현.",
    "conditional": false
  },
  {
    "id": "pull",
    "name": "가중 풀업",
    "en": "Weighted pull-up",
    "group": "A",
    "sets": "3×3~5",
    "rpe": "8",
    "rest": "2~3분",
    "why": "상체 상대근력과 수직 당기기 능력.",
    "cues": [
      "반동 없이 당긴다.",
      "목을 억지로 내밀지 않는다.",
      "2회 정도 반복 여유를 남긴다."
    ],
    "labels": [
      "매달리기",
      "당기기",
      "제어하며 하강"
    ],
    "warning": "맨몸 목표 반복을 안정적으로 수행하지 못하면 가중하지 않는다.",
    "conditional": false
  },
  {
    "id": "dip",
    "name": "딥스",
    "en": "Parallel-bar dip",
    "group": "A",
    "sets": "3×5~8",
    "rpe": "7~8",
    "rest": "2분",
    "why": "밀기 근력과 맨틀링의 일반적 기반.",
    "cues": [
      "어깨가 편안한 깊이까지만.",
      "팔꿈치를 과도하게 벌리지 않는다.",
      "반동 없이 올라온다."
    ],
    "labels": [
      "지지",
      "하강",
      "밀어 올라오기"
    ],
    "warning": "어깨 앞쪽 또는 팔꿈치 통증 시 대체.",
    "conditional": false
  },
  {
    "id": "rdl",
    "name": "루마니안 데드리프트",
    "en": "Romanian deadlift",
    "group": "A",
    "sets": "3×6~8",
    "rpe": "7~8",
    "rest": "2~3분",
    "why": "햄스트링·둔근·척추기립근의 후면 사슬 근력.",
    "cues": [
      "무릎을 살짝 굽힌 채 엉덩이를 뒤로.",
      "바벨은 몸 가까이.",
      "허리가 아니라 고관절에서 움직인다."
    ],
    "labels": [
      "준비",
      "고관절 힌지",
      "일어서기"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "bottom",
    "name": "바텀업 프레스",
    "en": "Half-kneeling bottoms-up press",
    "group": "A",
    "sets": "2×5/측",
    "rpe": "5~6",
    "rest": "60~90초",
    "why": "어깨와 손목의 불안정한 중량 제어.",
    "cues": [
      "케틀벨의 무거운 부분을 위로.",
      "손목과 팔꿈치를 중량 아래 정렬.",
      "가벼운 무게로 흔들림을 제어."
    ],
    "labels": [
      "랙 자세",
      "위로 밀기",
      "천천히 내리기"
    ],
    "warning": "무릎 지지가 불편하면 스탠딩 변형으로.",
    "conditional": false
  },
  {
    "id": "roll",
    "name": "AB 롤아웃",
    "en": "Ab wheel rollout",
    "group": "A",
    "sets": "2×8~10",
    "rpe": "7",
    "rest": "60초",
    "why": "몸통 신전 저항과 바디텐션.",
    "cues": [
      "골반과 갈비뼈의 관계 유지.",
      "허리가 꺾이기 전까지만 전진.",
      "복부로 복귀."
    ],
    "labels": [
      "시작",
      "몸통을 길게",
      "복귀"
    ],
    "warning": "무릎 지지 불편 시 데드버그.",
    "conditional": false
  },
  {
    "id": "extrot",
    "name": "케이블 어깨 외회전",
    "en": "Cable external rotation",
    "group": "A",
    "sets": "1~2×12/측",
    "rpe": "6",
    "rest": "30~60초",
    "why": "회전근개의 부하 적응.",
    "cues": [
      "팔꿈치를 옆구리에 둔다.",
      "몸통 회전 없이 전완만 이동.",
      "가벼운 저항."
    ],
    "labels": [
      "팔꿈치 고정",
      "바깥으로 회전",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "reverse",
    "name": "리버스 리스트 컬",
    "en": "Reverse wrist curl",
    "group": "A",
    "sets": "2×12",
    "rpe": "5~6",
    "rest": "30~60초",
    "why": "손목 신전근 보강.",
    "cues": [
      "손바닥 아래 방향.",
      "전완을 지지하고 손목만 움직인다.",
      "심한 피로 이전 종료."
    ],
    "labels": [
      "손목 중립",
      "손등 들어 올리기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "wrist",
    "name": "리스트 컬",
    "en": "Wrist curl",
    "group": "A",
    "sets": "1~2×12/측 · 교대",
    "rpe": "5~6",
    "rest": "30~60초",
    "why": "손목 굴곡근의 보완적 부하.",
    "cues": [
      "손바닥 위 방향.",
      "전완을 지지한다.",
      "클라이밍 피로가 크면 생략."
    ],
    "labels": [
      "손목 중립",
      "손바닥 쪽 굴곡",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "pron",
    "name": "전완 회내",
    "en": "Forearm pronation",
    "group": "A",
    "sets": "1×10/측",
    "rpe": "5~6",
    "rest": "필요시",
    "why": "전완 회내근의 저항 적응.",
    "cues": [
      "팔꿈치를 고정.",
      "가벼운 레버를 이용.",
      "손목을 꺾지 않는다."
    ],
    "labels": [
      "엄지 위",
      "손바닥 아래로 회전",
      "복귀"
    ],
    "warning": "회전은 확대 인셋으로 표현.",
    "conditional": false
  },
  {
    "id": "sup",
    "name": "전완 회외",
    "en": "Forearm supination",
    "group": "A",
    "sets": "1×10/측",
    "rpe": "5~6",
    "rest": "필요시",
    "why": "전완 회외근의 저항 적응.",
    "cues": [
      "팔꿈치를 고정.",
      "가벼운 저항으로 회전.",
      "팔 전체가 따라가지 않게."
    ],
    "labels": [
      "엄지 위",
      "손바닥 위로 회전",
      "복귀"
    ],
    "warning": "회전은 확대 인셋으로 표현.",
    "conditional": false
  },
  {
    "id": "raise",
    "name": "플레이트 오버헤드 레이즈",
    "en": "Fixed-elbow plate overhead raise",
    "group": "B",
    "sets": "1~2×8",
    "rpe": "4~5",
    "rest": "30초",
    "why": "팔꿈치 각도를 유지하는 어깨 움직임 제어.",
    "cues": [
      "팔꿈치 굽힘 각도 고정.",
      "프레스처럼 팔꿈치를 펴지 않는다.",
      "허리 과신전 없이 들어 올린다."
    ],
    "labels": [
      "가슴 앞",
      "어깨관절 굴곡",
      "머리 위",
      "복귀"
    ],
    "warning": "사용자 설명 기반의 동작 도식. 정확한 각도는 미확인.",
    "conditional": false
  },
  {
    "id": "pogo",
    "name": "박스 포고 점프",
    "en": "Box pogo jump",
    "group": "B",
    "sets": "2×10",
    "rpe": "5~6",
    "rest": "60~90초",
    "why": "발목 반응성 및 근건 탄성 활용.",
    "cues": [
      "낮은 높이에서 시작.",
      "지면 접촉을 짧고 조용하게.",
      "속도·자세 저하 시 중단."
    ],
    "labels": [
      "지면 접촉",
      "짧은 반발",
      "다시 접촉"
    ],
    "warning": "사진 기반 변형 추정. 무릎·아킬레스건 상태 및 착지 능력 확인 전 보류.",
    "conditional": true
  },
  {
    "id": "seatedjump",
    "name": "시티드 리액티브 점프",
    "en": "Seated reactive jump (GCT)",
    "group": "B",
    "sets": "3×3",
    "rpe": "5~6",
    "rest": "60~90초",
    "why": "짧은 지면 접촉에서 힘을 발휘하는 능력.",
    "cues": [
      "낮은 강도부터.",
      "안정적인 착지를 먼저 확보.",
      "충분히 휴식하고 반복."
    ],
    "labels": [
      "박스에 앉기",
      "발 접촉",
      "도약",
      "착지"
    ],
    "warning": "스크린샷 기반 동작 순서 추정. 일반적인 시티드 박스 점프와 다를 수 있음. 무릎 확인 전 보류.",
    "conditional": true
  },
  {
    "id": "swing",
    "name": "양손 케틀벨 스윙",
    "en": "Two-hand kettlebell swing",
    "group": "B",
    "sets": "3×8~10",
    "rpe": "6~7",
    "rest": "90~120초",
    "why": "고관절 폭발력과 힘 전달.",
    "cues": [
      "스쿼트가 아닌 힙 힌지.",
      "팔로 들어 올리지 않는다.",
      "가슴 높이 정도에서 제어."
    ],
    "labels": [
      "백스윙",
      "고관절 신전",
      "다시 힌지"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "oneswing",
    "name": "원암 케틀벨 스윙",
    "en": "One-arm kettlebell swing",
    "group": "B",
    "sets": "3×6/측",
    "rpe": "6~7",
    "rest": "90~120초",
    "why": "비대칭 부하에서 고관절 파워와 몸통 제어.",
    "cues": [
      "몸통이 과도하게 비틀리지 않게.",
      "손이 아니라 고관절로 가속.",
      "양쪽을 동일하게."
    ],
    "labels": [
      "백스윙",
      "폭발적 신전",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "clean",
    "name": "파워 클린",
    "en": "Barbell power clean",
    "group": "B",
    "sets": "4×2",
    "rpe": "6~7",
    "rest": "90~120초 이상",
    "why": "전신의 빠른 힘 발휘와 중량 받아내기.",
    "cues": [
      "지도자에게 기술을 먼저 배운다.",
      "바벨을 몸 가까이 유지.",
      "속도보다 안전한 캐치를 우선."
    ],
    "labels": [
      "바닥 시작",
      "신전·가속",
      "프런트 랙 캐치",
      "일어서기",
      "리셋"
    ],
    "warning": "역도 기술 습득 및 무릎 상태 확인 후. 영상 속 1m/s를 일률 적용하지 않는다.",
    "conditional": true
  },
  {
    "id": "throw",
    "name": "메디신볼 회전 스로우",
    "en": "Medicine ball rotational throw",
    "group": "B",
    "sets": "3×5/측",
    "rpe": "6~7",
    "rest": "90초",
    "why": "회전 파워와 탄도성 힘 전달.",
    "cues": [
      "가벼운 공으로 빠르게.",
      "발과 고관절이 자연스럽게 회전.",
      "허용된 투척 공간 사용."
    ],
    "labels": [
      "몸통 준비",
      "회전하며 방출",
      "리셋"
    ],
    "warning": "무릎을 고정한 채 억지로 비틀지 않는다.",
    "conditional": false
  },
  {
    "id": "tgu",
    "name": "터키시 겟업",
    "en": "Turkish get-up",
    "group": "B",
    "sets": "2×2/측",
    "rpe": "5~6",
    "rest": "90초",
    "why": "전신 자세 전환과 오버헤드 안정성.",
    "cues": [
      "무중량부터 단계별 연습.",
      "중량을 어깨 위에 유지.",
      "일어나는 과정과 내려오는 과정을 모두 제어."
    ],
    "labels": [
      "누운 자세",
      "팔꿈치 지지",
      "손 지지",
      "다리 스윕",
      "하프 닐링",
      "일어서기",
      "다시 무릎",
      "손 지지",
      "앉기",
      "팔꿈치",
      "복귀"
    ],
    "warning": "무릎·어깨에 증상이 있으면 하프 겟업 또는 중단. 도식은 중간 단계의 개념 표현.",
    "conditional": false
  },
  {
    "id": "half",
    "name": "하프 터키시 겟업",
    "en": "Half Turkish get-up",
    "group": "B",
    "sets": "2×3/측",
    "rpe": "5~6",
    "rest": "60~90초",
    "why": "무릎 지지를 줄인 자세 전환 및 어깨 제어.",
    "cues": [
      "먼저 무중량.",
      "손 지지까지 천천히.",
      "역순으로 복귀."
    ],
    "labels": [
      "누운 자세",
      "팔꿈치 지지",
      "손 지지",
      "하강",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "wind",
    "name": "하프 닐링 윈드밀",
    "en": "Half-kneeling kettlebell windmill",
    "group": "B",
    "sets": "2×5/측",
    "rpe": "5~6",
    "rest": "60~90초",
    "why": "흉추 회전과 오버헤드 안정성.",
    "cues": [
      "골반과 흉추를 제어.",
      "가동범위는 편안한 범위.",
      "중량 아래 어깨를 정렬."
    ],
    "labels": [
      "세운 자세",
      "몸통 회전·힌지",
      "복귀"
    ],
    "warning": "무릎 지지가 불편하면 스탠딩 또는 생략.",
    "conditional": false
  },
  {
    "id": "gtoh",
    "name": "플레이트 그라운드 투 오버헤드",
    "en": "Plate ground to overhead",
    "group": "B",
    "sets": "2×6",
    "rpe": "6",
    "rest": "60~90초",
    "why": "하체에서 상체로 이어지는 전신 협응.",
    "cues": [
      "가벼운 원판.",
      "허리를 과도하게 굽히지 않는다.",
      "무릎 부담이 있으면 높은 박스 터치."
    ],
    "labels": [
      "바닥·박스 터치",
      "일어서기",
      "머리 위",
      "하강",
      "복귀"
    ],
    "warning": "사용자가 설명한 기본 수직형으로 구현. 회전 여부는 원본 영상 미확인.",
    "conditional": false
  },
  {
    "id": "trx",
    "name": "TRX 파워 풀",
    "en": "TRX power pull",
    "group": "B",
    "sets": "2×8/측",
    "rpe": "6~7",
    "rest": "60초",
    "why": "당기기와 몸통 회전 및 체중 이동.",
    "cues": [
      "몸 전체를 통제한다.",
      "어깨를 으쓱하지 않는다.",
      "발 위치로 난도를 조절."
    ],
    "labels": [
      "팔을 뻗고 열기",
      "당기며 회전",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "fore",
    "name": "Forefoot ISO",
    "en": "Split-stance forefoot isometric",
    "group": "B",
    "sets": "2×20~30초/측",
    "rpe": "5~6",
    "rest": "60초",
    "why": "발목·전족부의 등척성 지지 및 외란 대응.",
    "cues": [
      "앞발 발볼을 안정된 낮은 원판에 둔다.",
      "처음에는 무중량으로 유지.",
      "발목과 골반 위치를 제어."
    ],
    "labels": [
      "발볼 지지",
      "중량 이동 중 유지",
      "자세 유지"
    ],
    "warning": "이전 영상 설명을 토대로 단순화. 무릎·아킬레스건 증상에 유의.",
    "conditional": false
  },
  {
    "id": "boxsq",
    "name": "박스 스쿼트",
    "en": "Box squat",
    "group": "C",
    "sets": "3×5",
    "rpe": "6~7",
    "rest": "90~120초",
    "why": "무릎·고관절 신전 근력.",
    "cues": [
      "안전핀과 안정적인 박스 사용.",
      "통제하며 터치하고 반동 없이 일어선다.",
      "높이와 부하는 개인에 맞춘다."
    ],
    "labels": [
      "준비",
      "박스 터치",
      "일어서기"
    ],
    "warning": "무릎 증상 확인 후 도입. 박스가 무릎 부하를 없애지는 않는다.",
    "conditional": true
  },
  {
    "id": "legext",
    "name": "레그 익스텐션",
    "en": "Leg extension",
    "group": "C",
    "sets": "3×12",
    "rpe": "6~7",
    "rest": "90초",
    "why": "대퇴사두근 강화.",
    "cues": [
      "무릎축을 기구 회전축과 맞춘다.",
      "통증 없는 가동범위.",
      "급격히 차 올리지 않는다."
    ],
    "labels": [
      "무릎 굽힘",
      "무릎 펴기",
      "제어하며 하강"
    ],
    "warning": "무릎 앞쪽 통증이 있으면 부하·범위를 재평가.",
    "conditional": false
  },
  {
    "id": "legcurl",
    "name": "시티드 레그 컬",
    "en": "Seated leg curl",
    "group": "C",
    "sets": "3×10~12",
    "rpe": "7~8",
    "rest": "90초",
    "why": "햄스트링 무릎 굴곡 근력.",
    "cues": [
      "골반과 허벅지를 패드에 고정.",
      "천천히 복귀.",
      "반동 없이 수행."
    ],
    "labels": [
      "무릎 펴기",
      "무릎 굽힘",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "abduct",
    "name": "힙 어브덕션",
    "en": "Hip abduction",
    "group": "C",
    "sets": "2×12~15",
    "rpe": "7",
    "rest": "어덕션 후 60초",
    "why": "고관절 외전 근력과 골반 제어.",
    "cues": [
      "골반을 좌석에 고정.",
      "통제 가능한 범위.",
      "반동 금지."
    ],
    "labels": [
      "다리 모음",
      "바깥으로 벌리기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "adduct",
    "name": "힙 어덕션",
    "en": "Hip adduction",
    "group": "C",
    "sets": "2×12~15",
    "rpe": "7",
    "rest": "60초",
    "why": "내전근 근력 보완.",
    "cues": [
      "무리하게 벌리지 않는다.",
      "골반을 고정한다.",
      "천천히 복귀."
    ],
    "labels": [
      "다리 벌림",
      "안쪽으로 모으기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "calf",
    "name": "카프 레이즈",
    "en": "Standing calf raise",
    "group": "C",
    "sets": "2×15",
    "rpe": "7~8",
    "rest": "티비알리스 후 60초",
    "why": "종아리 근력 및 발끝 지지.",
    "cues": [
      "지지대를 가볍게 잡는다.",
      "발목을 안팎으로 꺾지 않는다.",
      "통제된 범위에서 반복."
    ],
    "labels": [
      "뒤꿈치 낮춤",
      "발볼로 상승",
      "하강"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "tib",
    "name": "티비알리스 레이즈",
    "en": "Tibialis raise",
    "group": "C",
    "sets": "2×20",
    "rpe": "7",
    "rest": "60초",
    "why": "발목 배측굴곡 근력.",
    "cues": [
      "등을 벽에 기대고 발을 앞으로.",
      "뒤꿈치를 바닥에 유지.",
      "발끝을 들어 올린다."
    ],
    "labels": [
      "발 전체 지지",
      "발끝 들어 올리기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "back",
    "name": "백 익스텐션",
    "en": "45° back extension",
    "group": "C",
    "sets": "2×12",
    "rpe": "7",
    "rest": "서킷 후 60초",
    "why": "후면 사슬과 몸통 신전 근력.",
    "cues": [
      "고관절을 중심으로 움직인다.",
      "몸통이 다리와 일직선에서 멈춘다.",
      "허리를 과신전하지 않는다."
    ],
    "labels": [
      "고관절 굴곡",
      "몸통 정렬",
      "하강"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "side",
    "name": "사이드 플랭크 리치스루",
    "en": "Side plank reach-through",
    "group": "C",
    "sets": "2×8/측",
    "rpe": "6~7",
    "rest": "서킷 후 60초",
    "why": "측면 코어와 회전 제어.",
    "cues": [
      "지지 팔꿈치를 어깨 아래.",
      "골반이 떨어지지 않도록.",
      "작은 회전 범위부터."
    ],
    "labels": [
      "측면 지지",
      "아래로 뻗기",
      "열기"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "crunch",
    "name": "리버스 크런치",
    "en": "Reverse crunch",
    "group": "C",
    "sets": "2×12",
    "rpe": "7",
    "rest": "서킷 후 60초",
    "why": "복근 및 골반 제어.",
    "cues": [
      "다리 반동이 아닌 골반 후방경사.",
      "작은 범위에서 천천히.",
      "허리를 과도하게 젖히지 않는다."
    ],
    "labels": [
      "무릎 굽힘",
      "골반 말기",
      "천천히 복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "tantrum",
    "name": "햄스트링 탄트럼",
    "en": "Banded hamstring tantrums",
    "group": "C",
    "sets": "2×15~20 (총 교대 예시)",
    "rpe": "5~6",
    "rest": "60초",
    "why": "빠른 교대 수축과 이완.",
    "cues": [
      "가벼운 밴드로 시작.",
      "골반이 과하게 흔들리지 않게.",
      "햄스트링 피로 시 생략."
    ],
    "labels": [
      "한쪽 굽힘",
      "교대",
      "반복"
    ],
    "warning": "사진에 표시된 40×4는 단위가 미확인. 밴드 방향과 자세는 원본 영상 확인 필요.",
    "conditional": false
  },
  {
    "id": "single",
    "name": "싱글레그 RDL 투 니 드라이브",
    "en": "Single-leg RDL to knee drive",
    "group": "보완",
    "sets": "2×5~6/측",
    "rpe": "5~6",
    "rest": "60초",
    "why": "편측 지지와 무게중심 제어.",
    "cues": [
      "지지 무릎을 살짝 굽힌다.",
      "골반이 과하게 열리지 않도록.",
      "필요하면 지지대를 잡는다."
    ],
    "labels": [
      "준비",
      "한발 힌지",
      "무릎 들어 올리기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "march",
    "name": "수트케이스 마치",
    "en": "Suitcase march",
    "group": "보완",
    "sets": "2×30초/측",
    "rpe": "6",
    "rest": "60초",
    "why": "비대칭 하중과 측굴 저항.",
    "cues": [
      "몸통이 기울지 않게.",
      "천천히 무릎 교대.",
      "악력 피로 시 가벼운 중량."
    ],
    "labels": [
      "한 발 들기",
      "반대쪽 발 들기",
      "반복"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "airplane",
    "name": "힙 에어플레인",
    "en": "Hip airplane",
    "group": "보완",
    "sets": "2×5/측",
    "rpe": "4~5",
    "rest": "60초",
    "why": "고관절 회전과 한 발 균형.",
    "cues": [
      "지지대를 활용한다.",
      "골반을 작은 범위로 회전.",
      "무릎이 안쪽으로 무너지지 않게."
    ],
    "labels": [
      "한 발 힌지",
      "골반 열기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "row",
    "name": "케이블 로우",
    "en": "Seated cable row",
    "group": "보완",
    "sets": "3×8~12",
    "rpe": "7~8",
    "rest": "90~120초",
    "why": "수평 당기기 근력.",
    "cues": [
      "몸통 반동을 줄인다.",
      "견갑골을 자연스럽게 움직인다.",
      "클라이밍 당기기와 중복 관리."
    ],
    "labels": [
      "팔 뻗기",
      "당기기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "bench",
    "name": "덤벨 벤치프레스",
    "en": "Dumbbell bench press",
    "group": "보완",
    "sets": "3×6~10",
    "rpe": "7~8",
    "rest": "2분",
    "why": "수평 밀기 근력, 딥스 대체.",
    "cues": [
      "손목과 팔꿈치를 정렬.",
      "어깨가 편안한 깊이.",
      "천천히 하강."
    ],
    "labels": [
      "가슴 옆",
      "밀기",
      "하강"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "deadbug",
    "name": "데드버그",
    "en": "Dead bug",
    "group": "보완",
    "sets": "2×8/측",
    "rpe": "5~6",
    "rest": "60초",
    "why": "몸통 신전 저항, 롤아웃 대체.",
    "cues": [
      "갈비뼈와 골반 정렬.",
      "허리가 뜨지 않는 범위.",
      "반대쪽 교대."
    ],
    "labels": [
      "준비",
      "반대 손발 뻗기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "hollow",
    "name": "할로우 바디 홀드",
    "en": "Hollow body hold",
    "group": "보완",
    "sets": "2×20~30초",
    "rpe": "6~7",
    "rest": "60초",
    "why": "바디텐션 및 몸통 신전 저항.",
    "cues": [
      "허리가 과하게 뜨지 않게.",
      "필요시 무릎 굽힘.",
      "숨을 참지 않는다."
    ],
    "labels": [
      "자세 유지",
      "자세 유지"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "pallof",
    "name": "팔로프 프레스",
    "en": "Pallof press",
    "group": "보완",
    "sets": "2×10/측",
    "rpe": "6~7",
    "rest": "60초",
    "why": "몸통 회전 저항.",
    "cues": [
      "케이블에 옆으로 선다.",
      "골반을 정면 유지.",
      "몸통이 돌아가지 않게."
    ],
    "labels": [
      "가슴 앞",
      "팔 뻗기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "landmine",
    "name": "랜드마인 로테이션",
    "en": "Landmine rotation",
    "group": "보완",
    "sets": "2×8/측",
    "rpe": "6~7",
    "rest": "60~90초",
    "why": "다방향 회전 및 감속 제어.",
    "cues": [
      "바벨을 확실히 고정.",
      "고관절과 발이 자연스럽게 회전.",
      "가벼운 중량부터."
    ],
    "labels": [
      "한쪽",
      "중앙",
      "반대쪽",
      "중앙",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "drag",
    "name": "플랭크 케틀벨 드래그",
    "en": "Plank kettlebell drag",
    "group": "보완",
    "sets": "2×6/측",
    "rpe": "6~7",
    "rest": "60초",
    "why": "지지점 변화와 회전 저항.",
    "cues": [
      "발을 넓게 둔다.",
      "골반 회전을 최소화.",
      "손목 불편 시 대체."
    ],
    "labels": [
      "플랭크 지지",
      "중량 끌기",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "standbottom",
    "name": "스탠딩 바텀업 프레스",
    "en": "Standing bottoms-up press",
    "group": "보완",
    "sets": "2×5/측",
    "rpe": "5~6",
    "rest": "60~90초",
    "why": "무릎 지지 없는 바텀업 프레스 변형.",
    "cues": [
      "가벼운 케틀벨.",
      "손목 정렬.",
      "허리 과신전 방지."
    ],
    "labels": [
      "랙 자세",
      "프레스",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  },
  {
    "id": "standwind",
    "name": "스탠딩 윈드밀",
    "en": "Standing kettlebell windmill",
    "group": "보완",
    "sets": "2×4~5/측",
    "rpe": "5~6",
    "rest": "60~90초",
    "why": "무릎을 바닥에 대지 않는 윈드밀.",
    "cues": [
      "무중량부터.",
      "편안한 가동범위.",
      "중량은 어깨 위에 유지."
    ],
    "labels": [
      "준비",
      "고관절 힌지·회전",
      "복귀"
    ],
    "warning": "무릎이 불편하면 서는 변형도 증상에 맞게 판단.",
    "conditional": false
  },
  {
    "id": "warm",
    "name": "동적 워밍업",
    "en": "Dynamic warm-up",
    "group": "B",
    "sets": "3분",
    "rpe": "3",
    "rest": "-",
    "why": "체온 및 움직임 준비.",
    "cues": [
      "사이클 또는 걷기.",
      "고관절 힌지와 어깨 움직임.",
      "점진적으로 속도를 높인다."
    ],
    "labels": [
      "준비",
      "가벼운 힙 힌지",
      "복귀"
    ],
    "warning": "",
    "conditional": false
  }
]
