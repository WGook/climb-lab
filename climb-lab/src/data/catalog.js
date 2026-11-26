import { inventory } from './inventory.js';
import { technique } from './technique.js';

export const gateMessages = {
  pogo: '무릎·아킬레스건의 충격 부하와 안정적인 착지를 감당할 수 있고, 수행할 박스 포고 변형을 확인했을 때 선택하세요.',
  seatedjump: '무릎·아킬레스건의 부하와 착지를 확인하고 지도받은 리액티브 점프 변형이 있을 때 선택하세요.',
  clean: '당기기, 프런트랙 캐치, 바벨 복귀를 익혔고 무릎에 불편이 없을 때 선택하세요.',
  boxsq: '박스 높이와 안전핀을 맞추고, 준비 세트에서 무릎이 부하를 허용하는지 확인하세요.'
};
const groupOverrides = {
  single:['B','보완'], march:['B','보완'], airplane:['B','보완'], row:['A','보완'], bench:['A','보완'],
  deadbug:['A','보완'], landmine:['B','보완'], standbottom:['A','보완'], standwind:['B','보완']
};
const names = {
  bottom: '하프 닐링 바텀업 프레스', dip:'평행봉 딥스', clean:'바벨 파워 클린', back:'45도 백 익스텐션',
  calf:'스탠딩 카프 레이즈', tantrum:'밴드 햄스트링 탄트럼', wind:'하프 닐링 케틀벨 윈드밀', fore:'Forefoot ISO'
};
const alternatives = {
  pull:['bodypull','assistpull','latpulldown','row'], dip:['assistdip','bench','landpress'], rdl:['hipthrust','pullthrough'],
  bottom:['standbottom'], standbottom:['bottom'], roll:['deadbug','bodysaw'], extrot:['bandrotation'],
  reverse:[], pron:['wrist'],sup:['wrist'], wrist:['pron','sup'], raise:['halo'],
  pogo:['warm','seatedjump'], seatedjump:['warm','pogo'], swing:['oneswing','clean'], oneswing:['swing','clean'], clean:['swing','oneswing'],
  throw:['cablerotation','landmine'], tgu:['half','wind','standwind'],half:['tgu','wind','standwind'], wind:['standwind','half','tgu'],
  standwind:['wind','half','tgu'],trx:['row'], fore:['single','march','airplane'],boxsq:['legext'],legext:['boxsq'],
  single:['fore','march','airplane'],march:['fore','single','airplane'],airplane:['fore','single','march'],
  side:['pallof'],crunch:['deadbug'],hollow:['deadbug'],pallof:['drag'],drag:['pallof'],bench:['dip'],row:['pull'],deadbug:['roll'],landmine:['throw']
};
const overhead = new Set('halo bottom raise tgu half wind gtoh standbottom standwind'.split(' '));
const kneeling = new Set('bottom roll wind tgu'.split(' '));
const highGrip = new Set('pull rdl bottom swing oneswing clean tgu half wind trx march row drag standbottom standwind'.split(' '));
const technical = new Set('clean pogo seatedjump tgu bottom wind oneswing standbottom standwind'.split(' '));
const skills = new Set('halo raise swing oneswing clean throw tgu half wind fore standwind standbottom bottom pogo seatedjump gtoh trx tantrum single march airplane warm'.split(' '));
const uncertain = new Set(['pogo','seatedjump','fore','tantrum']);
const overrideCues = {
  halo:['가벼운 원판을 양손으로 잡고 가슴 위쪽에서 준비합니다.','얼굴 옆을 지나 머리 뒤로 천천히 보냅니다. 목과 원판 사이에 여유를 둡니다.','반대편을 거쳐 정면으로 돌아옵니다. 몸통을 세운 채 양방향을 같은 횟수로 반복합니다.'],
  tgu:['옆으로 누워 가벼운 케틀벨을 양손으로 가슴 가까이에 둔 뒤 등을 대고 눕습니다. 무중량으로 먼저 연습합니다.','양손의 도움으로 한 팔을 세우고 같은 쪽 무릎을 굽혀 발바닥을 댑니다.','반대쪽 팔꿈치, 이어서 손바닥으로 지지하며 몸통을 세웁니다.','지지 발과 손에 체중을 싣고 엉덩이를 들어 뻗은 다리를 뒤로 통과시킵니다.','뒤쪽 무릎을 바닥에 놓고 몸통을 세워 하프 닐링에 섭니다.','앞발로 밀어 일어서며 중량이 지지 어깨 위에 있도록 합니다.','뒤로 무릎을 내려 손 지지, 다리 되돌리기, 팔꿈치 지지, 눕기 순서로 복귀합니다.','누운 상태에서 두 손으로 중량을 가슴 가까이 내리고 옆으로 돌아 안전하게 놓습니다.'],
  bottom:['한쪽 무릎과 반대쪽 발바닥으로 바닥을 지지합니다. 가벼운 케틀벨 몸통이 손잡이 위로 오게 받칩니다.','손잡이 아래에 손목과 팔꿈치를 두고 흔들림이 가라앉을 때까지 기다립니다.','갈비뼈를 들지 않고 팔꿈치를 펴서 어깨 위로 밉니다.','손목이 꺾이지 않는 범위에서 랙 자세로 천천히 내립니다.'],
  wind:['한쪽 무릎과 반대쪽 발을 안정적으로 놓고 가벼운 케틀벨을 어깨 위에 고정합니다.','골반을 접고 흉추를 돌리면서 빈손을 바닥 쪽의 닿기 편한 지점으로 보냅니다.','중량과 지지 어깨를 정렬하고 허리나 무릎에 불편이 생기기 전에 멈춥니다.','골반과 몸통을 함께 되돌려 처음 자세를 회복합니다.'],
  oneswing:['발을 고정하고 힙 힌지로 케틀벨을 한 손에 잡습니다.','손잡이를 잡고 케틀벨을 허벅지 사이 뒤쪽으로 보냅니다.','고관절을 빠르게 펴며 벨이 가슴 높이 부근까지 떠오르게 합니다.','벨이 되돌아오면 고관절을 접어 받습니다. 세트가 끝나면 바닥에 안정적으로 놓고 손을 바꿉니다.'],
  warm:['제자리 걷기로 체온을 올립니다.','가벼운 힙 힌지와 어깨 돌리기를 편한 범위에서 연결합니다.','발목과 고관절을 움직이며 다음 운동을 준비합니다.'],
  pron:['팔꿈치를 굽혀 전완을 지지하고 손목은 중립으로 둡니다.','아주 가벼운 레버를 잡고 손바닥이 아래를 향하도록 전완을 돌립니다.','몸통과 팔꿈치를 유지하며 천천히 시작 위치로 되돌립니다.'],
  sup:['팔꿈치를 굽혀 전완을 지지하고 가벼운 레버의 저항 방향을 확인합니다.','손목을 꺾지 않고 손바닥이 위로 향하도록 전완을 돌립니다.','팔꿈치를 움직이지 않고 천천히 되돌립니다.']
};
const warningOverrides = {
  halo:'원판과 머리 사이 거리를 확보합니다. 목과 어깨가 불편하면 범위와 부하를 줄이거나 중단하세요.',
  pron:'손목과 팔꿈치에 통증이 생기면 중단하세요.',sup:'손목과 팔꿈치에 통증이 생기면 중단하세요.',
  tgu:'무릎 접촉과 런지 부하를 확인하세요. 불편하면 하프 겟업으로 바꾸거나 중단하세요.',
  gtoh:'기본은 수직 이동입니다. 무릎이 불편하면 증상 없는 높은 박스 터치를 선택하거나 중단하세요.',
  fore:'원본 영상의 케틀벨 외란 궤적은 미확인입니다. 낮고 안정된 지지면에서 무중량 유지부터 확인하세요.',
  reverse:'처음에는 가벼운 중량과 RPE 5~6을 사용합니다. 국소 피로와 다른 통증이 생기면 중단하세요.',
  clean:gateMessages.clean, pogo:gateMessages.pogo, seatedjump:gateMessages.seatedjump,
  tantrum:'밴드 고정점과 저항 방향이 원본 영상으로 확인되지 않았습니다. 익숙한 변형이 없거나 피로하면 생략하세요.',
  raise:'팔꿈치 각도를 고정하는 수직형입니다. 시작 각도와 가동범위는 개인에 맞춰 조절하세요.'
};
const stageOverrides = {
  tgu:['양손으로 안전하게 준비','누워서 팔 세우기','팔꿈치 지지','손바닥 지지','힙 리프트와 다리 스윕','하프 닐링','일어서기','무릎과 손으로 지지','앉아서 눕기','중량 내려놓기'],
  fore:['발볼 지지','뒤꿈치 높이 유지','양발로 복귀'],
  warm:['걷기','고관절 힌지','어깨 가동','발목과 고관절 준비']
};
const split = text => text ? text.split(',') : [];
const generalBreathing = '동작을 통제할 수 있게 일정하게 호흡하고 반복 사이에 호흡을 정돈합니다.';
const generalLimit = '보조 능력의 훈련 목표입니다. 개별 운동의 변화가 벽에서의 경기력 향상으로 직접 이어지는 정도는 확인되지 않았습니다.';
const generalStop = '동작 중 통증, 붓기 또는 불안정감이 생기면 중단합니다. 심하거나 지속되는 증상은 평가를 받으세요.';

function fromInventory(row) {
  const id = row.id;
  const [equipment,movementPattern,purpose,primary,secondary,stable,mistake,alias] = technique[id];
  const warning = warningOverrides[id] || row.warning || '반복 속도와 자세를 제어할 수 있는 범위로 수행하세요.';
  const tags = [purpose,movementPattern,equipment];
  if (kneeling.has(id)) tags.push('무릎 접촉');
  if (overhead.has(id)) tags.push('오버헤드');
  if (highGrip.has(id)) tags.push('악력 부하');
  if (technical.has(id)) tags.push('기술 숙련');
  const impactLevel = ['pogo','seatedjump'].includes(id) ? '충격 있음' : '점프 없음';
  tags.push(impactLevel);
  const progression = id === 'bike' ? '같은 기기에서 같은 출력의 체감 강도와 시간을 비교합니다. 회복을 확인한 뒤 지속 시간이나 출력을 한 번에 하나씩 조절하세요.'
    : ['fore','hollow','march'].includes(id) ? '자세와 호흡을 유지한 시간을 기록합니다. 다음에는 유지시간과 부하 중 한 가지만 조절하세요.'
    : skills.has(id) ? '같은 조건에서 속도, 균형과 반복 품질을 비교하세요. 속도가 떨어지거나 자세가 흐트러지면 세트를 마칩니다.'
    : '모든 세트에서 목표 반복 상단을 좋은 자세와 같은 RPE로 마치고 다음 날 회복을 확인한 뒤 소폭 증량을 고려하세요.';
  const loadBasis = equipment.includes('바벨') ? '바벨과 원판을 합한 총중량' : equipment.includes('덤벨') ? '덤벨 한 손 기준' : equipment.includes('케틀벨') ? '케틀벨 개당 중량' : equipment.includes('머신') || equipment.includes('케이블') ? '같은 기기의 스택 표시 중량' : equipment.includes('플레이트') ? '원판 한 장의 실제 중량' : id === 'pull' || id === 'dip' ? '맨몸 / 보조 / 추가 중량을 구분' : '사용한 외부 중량';
  return {id,slug:id,nameKo:names[id]||row.name,nameEn:row.en,aliases:[...new Set([row.name,...split(alias)])],
    groups:groupOverrides[id] || (row.group==='보완' ? ['보완'] : row.group.split('')),equipment,movementPattern,purpose,why:row.why,
    primaryMuscles:split(primary),secondaryMuscles:split(secondary),stabilizers:split(stable),tags,difficulty:technical.has(id)?'상급':skills.has(id)||highGrip.has(id)?'중급':'기초',
    cues:overrideCues[id] || row.cues,phases:stageOverrides[id] || row.labels,precautions:[warning],
    commonMistakes:[mistake],alternativeIds:alternatives[id] || [],conditional:id in gateMessages,techniqueRequired:technical.has(id),
    impactLevel,gripDemand:highGrip.has(id)?'높음':'보통 이하',kneeContact:kneeling.has(id),overheadLoad:overhead.has(id),
    generalPrescription:row.sets,rpeLabel:row.rpe,restLabel:row.rest,breathing:id==='bike'?'문장으로 대화할 수 있는 호흡을 유지하세요.':generalBreathing,
    stopCriteria:generalStop,progression,transferLimit:generalLimit,loadBasis,kind:id==='warm'?'warmup-complex':'exercise',
    evidenceStatus:uncertain.has(id)?'원본 동작 미확인':'사용자 명세 기반 · 전문 검수 전',sourceRefs:['사용자 제공 운동 목록','2026-11-24 훈련 명세'],
    lastReviewedAt:null,updatedAt:'2026-11-24',catalog:'core'};
}
export const exercises = inventory.map(fromInventory);

// Extra equipment substitutions are separately identified so the 49 original items remain auditable.
const variantRows = [
  ['bodypull','pull','맨몸 풀업','Bodyweight pull-up','풀업 바','매달린 자세에서 반동 없이 당겨 통제하며 내려옵니다.','3×3~5','8'],
  ['assistpull','pull','보조 풀업','Assisted pull-up','보조 풀업 머신','보조 하중과 패드 높이를 조절하고 반동 없이 당깁니다.','3×3~5','7~8'],
  ['latpulldown','pull','뉴트럴 그립 랫풀다운','Neutral-grip lat pulldown','랫풀다운 머신','손바닥이 마주 보게 손잡이를 잡고 팔꿈치를 옆구리로 당깁니다.','3×6~10','7~8'],
  ['assistdip','dip','보조 딥스','Assisted dip','보조 딥스 머신','보조 하중을 설정하고 편안한 깊이까지 내려간 뒤 밀어 올립니다.','3×5~8','7~8'],
  ['landpress','bench','원암 랜드마인 프레스','One-arm landmine press','바벨 · 랜드마인','몸통을 세우고 고정된 바벨 끝을 한 손으로 앞과 위로 밉니다.','3×6~8/측','7'],
  ['hipthrust','rdl','힙 쓰러스트','Hip thrust','바벨 · 벤치','견갑 아래를 지지하고 양발로 바닥을 밀어 고관절을 폅니다.','3×6~8','7~8'],
  ['pullthrough','rdl','케이블 풀스루','Cable pull-through','케이블','낮은 케이블을 등지고 로프를 다리 사이로 잡아 힙 힌지에서 일어섭니다.','3×8~10','7'],
  ['bodysaw','roll','TRX 바디소','TRX body saw','TRX · 매트','발을 스트랩에 놓고 전완 플랭크에서 몸 전체를 작게 앞뒤로 옮깁니다.','2×8','6~7'],
  ['bandrotation','extrot','밴드 어깨 외회전','Band external rotation','저항 밴드','밴드를 옆쪽에 고정하고 팔꿈치를 몸 옆에 둔 채 전완을 바깥으로 돌립니다.','1~2×12/측','6'],
  ['cablerotation','landmine','케이블 회전','Cable rotation','케이블','케이블을 양손으로 잡고 발과 골반의 움직임을 허용하며 통제된 회전을 수행합니다.','2×8/측','6']
];
const variantGuides = {
  landpress:['한쪽 바벨 끝을 고정하고 가벼운 부하로 준비합니다.','손목을 세워 바벨 끝을 앞·위로 밉니다.','가슴 앞 시작 위치로 천천히 되돌립니다.'],
  hipthrust:['움직이지 않는 벤치에 등을 기대고 양발을 안정적으로 둡니다.','골반을 들어 엉덩이를 펴며 몸통을 다리와 정렬합니다.','허리를 젖히지 않고 골반을 천천히 내립니다.'],
  pullthrough:['낮게 설치한 로프를 다리 사이로 받아 몸에서 장력을 유지합니다.','무릎을 가볍게 굽히고 고관절을 접습니다.','발을 고정하고 둔근으로 일어서며 허리를 과하게 젖히지 않습니다.'],
  bodysaw:['발을 안정된 스트랩에 걸고 전완 플랭크로 준비합니다.','갈비뼈와 골반 관계를 유지해 짧은 범위에서 몸통을 뒤로 보냅니다.','허리가 꺾이기 전에 시작 위치로 돌아옵니다.'],
  cablerotation:['케이블을 몸 옆에 두고 양손으로 손잡이를 잡습니다.','발과 골반을 함께 돌려 손잡이를 반대편으로 보냅니다.','도구를 놓지 않고 장력을 유지하며 천천히 복귀합니다.']
};
const variantDetails = {
  bodypull:['매달리기','당기기','제어하며 내려오기'],assistpull:['보조 하중 설정','몸통 당기기','천천히 복귀'],
  latpulldown:['기구 높이 설정','팔꿈치 아래로 당기기','장력 유지하며 복귀'],assistdip:['보조 하중 설정','통제하며 하강','지지하며 밀기'],
  landpress:['바벨 고정','한 손으로 앞·위로 밀기','가슴 앞으로 복귀'],hipthrust:['벤치 지지','고관절 신전','내려오기'],
  pullthrough:['로프 잡기','고관절 접기','고관절 펴기'],bodysaw:['전완 지지','몸통 뒤로 이동','시작 위치 복귀'],
  bandrotation:['몸 옆 팔꿈치 고정','전완 바깥으로','천천히 복귀'],cablerotation:['옆으로 서기','회전','제어하며 복귀']
};
const variantNotes = {
  bodypull:'맨몸에서 목표 반복을 제어하기 어렵다면 보조 풀업을 선택하세요.',
  assistpull:'보조 중량이 커질수록 필요한 당기기 힘이 줄어듭니다. 해당 기기에서 표시한 보조량을 기록하세요.',
  latpulldown:'목 뒤로 당기거나 몸통을 크게 젖히지 마세요.',
  assistdip:'보조 중량과 어깨가 편안한 하강 범위를 확인하세요.',
  landpress:'바벨 반대쪽 끝의 고정을 확인하고 몸통을 비틀지 마세요.',
  hipthrust:'움직이지 않는 벤치와 편한 패드를 준비하고 무릎과 허리의 불편을 확인하세요.',
  pullthrough:'로프 장력을 잃지 않는 안정적인 거리를 먼저 확보하세요.',
  bodysaw:'스트랩 고정과 몸통 정렬을 확인하고 허리가 처지기 전에 멈추세요.',
  bandrotation:'밴드 고정점을 확인하고 가벼운 저항으로 시작하세요.',
  cablerotation:'투척 공간이 없을 때 회전 제어에 사용합니다. 공을 방출하는 자극과는 차이가 있습니다.'
};
const variantMuscles = {
  bodypull: [['광배근','대원근'],['이두근','상완근','하부 승모근'],[]],
  assistpull: [['광배근','대원근'],['이두근','상완근','하부 승모근'],[]],
  latpulldown: [['광배근','대원근'],['이두근','상완근'],[]],
  assistdip: [['대흉근','삼두근'],['전면 삼각근'],[]],
  landpress: [['전면 삼각근','대흉근 상부'],['전거근','삼두근'],['코어']],
  hipthrust: [['대둔근'],['햄스트링','대내전근'],[]],
  pullthrough: [['대둔근','햄스트링'],['척추기립근'],[]],
  bodysaw: [['복직근','복사근'],['전거근','광배근'],[]],
  bandrotation: [['극하근','소원근'],['후면 삼각근'],[]],
  cablerotation: [['복사근'],['둔근','삼각근'],[]]
};
export const variants = variantRows.map(([id,base,nameKo,nameEn,equipment,cue,generalPrescription,rpeLabel])=>{
  const original=exercises.find(item=>item.id===base);
  const phases=variantDetails[id];
  const guide=variantGuides[id] || [phases[0]+' 자세를 준비합니다.',cue,'시작 위치로 천천히 되돌립니다.'];
  const [primaryMuscles,secondaryMuscles,stabilizers]=variantMuscles[id];
  return {...original,id,slug:id,nameKo,nameEn,equipment,aliases:[nameKo,nameEn],phases,cues:guide,generalPrescription,
    rpeLabel,primaryMuscles,secondaryMuscles,stabilizers,catalog:'replacement',groups:['보완'],tags:['대체 운동',equipment,original.purpose],alternativeIds:[base],
    why:cue,precautions:[variantNotes[id]],conditional:false,impactLevel:'점프 없음',
    commonMistakes:[id==='hipthrust'?'골반을 올리며 허리를 과하게 젖힘':id==='bodysaw'?'몸통 이동 중 허리가 처짐':variantNotes[id]],
    kneeContact:id==='assistpull'||id==='assistdip',overheadLoad:false,
    loadBasis:equipment.includes('머신')||equipment.includes('케이블')?'같은 기기의 스택 표시 중량':equipment.includes('바벨')?'바벨과 원판을 합한 총중량':'사용한 외부 중량'};
});
export const exerciseById = Object.fromEntries([...exercises,...variants].map(ex=>[ex.id,ex]));
