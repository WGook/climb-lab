import { exercises, exerciseById, variants, gateMessages } from './data/catalog.js';

export { exercises, exerciseById, variants, gateMessages };
export const revision = '2026.11.24.1';
export const routines = {
  A: {id:'A',nameKo:'근력 · 구조적 역량',nameEn:'Strength & Structural Capacity',purpose:'최대근력 · 상대근력 · 어깨와 전완 보강',targetMinutes:55,difficulty:'중급',rpe:'7–8'},
  B: {id:'B',nameKo:'파워 · 동적 제어',nameEn:'Power & Dynamic Control',purpose:'전신 폭발력 · 동적 안정성 · 상하체 협응',targetMinutes:55,difficulty:'중급–상급',rpe:'5–7'},
  C: {id:'C',nameKo:'하체 · 컨디셔닝',nameEn:'Lower Body & Conditioning',purpose:'하체 근력 · 코어 · 일반 심폐지구력',targetMinutes:60,difficulty:'기초–중급',rpe:'6–8'}
};

function range(value) {
  return Array.isArray(value) ? value : [value, value];
}
function rangeText(min,max) {
  return min === max ? String(min) : min + '–' + max;
}
function dose(id,sets,reps,rpe,rest,settings={}) {
  const [setMin,setMax] = range(sets);
  const [repMin,repMax] = range(reps);
  const [rpeMin,rpeMax] = range(rpe);
  const [restMinSec,restMaxSec] = range(rest);
  return {exerciseId:id,sets:setMax,setMin,setMax,repMin,repMax,rpeMin,rpeMax,restMinSec,restMaxSec,
    sideMode:'bilateral',countType:'rep',durationSec:null,durationMaxSec:null,rpeType:'strengthRIR',
    notes:'',warmupSets:false,...settings};
}
const unilateral={sideMode:'perSide'};
const effort={rpeType:'perceivedEffort'};
const skill={rpeType:'quality'};
const unilateralSkill={...unilateral,...skill};
const direction={sideMode:'perDirection',...skill};
const heavy={warmupSets:true,notes:'이 블록에는 기구 준비와 가벼운 준비 세트가 포함됩니다. 준비와 회복에 더 많은 시간이 필요하면 뒤의 보강량을 줄이세요.'};

function timed(id,seconds,rpe,settings={}) {
  const [durationSec,durationMaxSec]=range(seconds);
  return dose(id,1,null,rpe,0,{countType:'time',durationSec,durationMaxSec,rpeType:'cardio',...settings});
}
function pick(id,prescriptions,settings={}) {
  return {id,label:exerciseById[id]?.nameKo || id,prescriptions:Array.isArray(prescriptions)?prescriptions:[prescriptions],
    gate:gateMessages[id]?id:null,gateMessage:gateMessages[id]||'',purpose:exerciseById[id]?.purpose||'',...settings};
}
function block(id,title,type,minutes,options,settings={}) {
  return {id,title,type,minutes,options,priority:2,roundRest:null,...settings};
}
function single(id,title,type,minutes,prescription,settings={}) {
  return block(id,title,type,minutes,[pick(prescription.exerciseId,prescription)],settings);
}

const accessoryBasics = [
  dose('extrot',[1,2],12,6,[30,60],unilateral),
  dose('reverse',2,12,[5,6],[30,60],{notes:'처음에는 가벼운 중량을 사용합니다. 통증과 일반적인 피로를 구분하세요.'})
];
const template = {
  A:[
    single('a-bike','전신 워밍업','warmup',4,timed('bike',240,3),{priority:1}),
    single('a-halo','어깨 움직임 준비','warmup',3,dose('halo',2,6,4,30,direction),{priority:1}),
    block('a-pull','상체 당기기','straight',10,[
      pick('pull',dose('pull',3,[3,5],8,[120,180],heavy)),pick('bodypull',dose('bodypull',3,[3,5],8,[120,180],heavy)),
      pick('assistpull',dose('assistpull',3,[3,5],[7,8],[120,180],heavy)),pick('latpulldown',dose('latpulldown',3,[6,10],[7,8],[120,180],heavy)),
      pick('row',dose('row',3,[8,12],[7,8],[90,120],heavy))],{priority:1}),
    block('a-dip','상체 밀기','straight',8,[
      pick('dip',dose('dip',3,[5,8],[7,8],120,heavy)),pick('assistdip',dose('assistdip',3,[5,8],[7,8],120,heavy)),
      pick('bench',dose('bench',3,[6,10],[7,8],120,heavy)),pick('landpress',dose('landpress',3,[6,8],7,120,{...heavy,...unilateral}))],{priority:1}),
    block('a-hinge','후면 사슬 근력','straight',10,[
      pick('rdl',dose('rdl',3,[6,8],[7,8],[120,180],heavy)),
      pick('hipthrust',dose('hipthrust',3,[6,8],[7,8],[120,180],heavy)),
      pick('pullthrough',dose('pullthrough',3,[8,10],7,[120,180],heavy))],{priority:1}),
    block('a-press','어깨와 손목 안정성','straight',7,[
      pick('bottom',dose('bottom',2,5,[5,6],[60,90],unilateralSkill)),pick('standbottom',dose('standbottom',2,5,[5,6],[60,90],unilateralSkill))]),
    block('a-core','몸통 신전 저항','straight',5,[
      pick('roll',dose('roll',2,[8,10],7,60)),pick('deadbug',dose('deadbug',2,8,[5,6],60,unilateral)),
      pick('bodysaw',dose('bodysaw',2,8,[6,7],60)),
      pick('hollow',timed('hollow',[20,30],[6,7],{sets:2,setMin:2,setMax:2,restMinSec:60,restMaxSec:60,...effort})),
      pick('pallof',dose('pallof',2,10,[6,7],60,unilateral)),pick('drag',dose('drag',2,6,[6,7],60,unilateral))]),
    block('a-accessory','어깨 · 전완 보강','circuit',8,[
      pick('rotation',[...accessoryBasics,dose('pron',1,10,[5,6],0,{...unilateral,restMode:'asNeeded'}),dose('sup',1,10,[5,6],0,{...unilateral,restMode:'asNeeded'})],{label:'외회전 · 리버스 컬 · 회내/회외',purpose:'전완 회전 부하 적응'}),
      pick('wrist',[...accessoryBasics,dose('wrist',[1,2],12,[5,6],[30,60],unilateral)],{label:'외회전 · 리버스 컬 · 리스트 컬',purpose:'손목 굴곡 부하 적응'}),
      pick('bandrotation',[dose('bandrotation',[1,2],12,6,[30,60],unilateral),accessoryBasics[1],dose('pron',1,10,[5,6],0,{...unilateral,restMode:'asNeeded'}),dose('sup',1,10,[5,6],0,{...unilateral,restMode:'asNeeded'})],{label:'밴드 외회전 · 리버스 컬 · 회내/회외',purpose:'케이블 없이 회전근개 보강'}),
      pick('bandwrist',[dose('bandrotation',[1,2],12,6,[30,60],unilateral),accessoryBasics[1],dose('wrist',[1,2],12,[5,6],[30,60],unilateral)],{label:'밴드 외회전 · 리버스 컬 · 리스트 컬',purpose:'케이블 없이 손목 굴곡 보강'})
    ],{priority:3})
  ],
  B:[
    single('b-warm','움직임 준비','warmup',3,timed('warm',180,3,effort),{priority:1}),
    single('b-halo','어깨 워밍업','warmup',2,dose('halo',1,8,4,0,direction),{priority:1}),
    single('b-raise','팔꿈치 고정 어깨 굴곡','warmup',2,dose('raise',[1,2],8,[4,5],30,skill),{priority:1}),
    block('b-reactive','반응성 근력','choice',5,[
      pick('skip',timed('warm',300,[3,4],{...effort,notes:'제자리 걷기와 가벼운 발목·고관절 움직임을 이어갑니다. 점프는 생략합니다.'}),
        {label:'추가 워밍업 · 점프 생략',purpose:'저충격 움직임 준비'}),
      pick('pogo',dose('pogo',2,10,[5,6],[60,90],skill)),pick('seatedjump',dose('seatedjump',3,3,[5,6],[60,90],skill))
    ],{priority:1}),
    block('b-power','고관절 파워','choice',9,[
      pick('swing',dose('swing',3,[8,10],[6,7],[90,120],skill)),
      pick('oneswing',dose('oneswing',3,6,[6,7],[90,120],unilateralSkill)),
      pick('clean',dose('clean',4,2,[6,7],[90,120],{...heavy,...skill,openRest:true,
        notes:'준비 세트와 안정적인 프런트랙 캐치가 우선입니다. 속도와 자세가 떨어지면 종료하고 휴식을 연장하세요.'}),{minutes:11})
    ],{priority:1}),
    block('b-throw','회전 가속과 방출','straight',8,[
      pick('throw',dose('throw',3,5,[6,7],90,unilateralSkill)),
      pick('landmine',dose('landmine',2,8,[6,7],[60,90],{...unilateralSkill,notes:'회전 제어를 연습합니다. 메디신볼의 탄도성 방출과 다른 자극입니다.'}),{minutes:7}),
      pick('cablerotation',dose('cablerotation',2,8,6,[60,90],{...unilateralSkill,notes:'투척 공간이 없을 때 회전 제어로 대체합니다. 도구를 손에서 놓지 않습니다.'}),{minutes:7})
    ],{priority:2}),
    block('b-stability','오버헤드 안정성','choice',8,[
      pick('tgu',dose('tgu',2,2,[5,6],[60,90],unilateralSkill)),
      pick('half',dose('half',2,3,[5,6],[60,90],unilateralSkill),{minutes:6}),
      pick('wind',dose('wind',2,5,[5,6],[60,90],unilateralSkill),{minutes:7}),
      pick('standwind',dose('standwind',2,[4,5],[5,6],[60,90],unilateralSkill),{minutes:7})]),
    single('b-gtoh','상하체 협응','straight',6,dose('gtoh',2,6,6,[60,90],skill),{priority:3}),
    single('b-trx','당기기와 회전','straight',6,dose('trx',2,8,[6,7],60,unilateralSkill),{priority:3}),
    block('b-ankle','전족부 지지와 균형','choice',6,[
      pick('fore',timed('fore',[20,30],[5,6],{...unilateralSkill,sets:2,setMin:2,setMax:2,restMinSec:60,restMaxSec:60})),
      pick('single',dose('single',2,[5,6],[5,6],60,unilateralSkill)),
      pick('march',timed('march',30,6,{...unilateralSkill,sets:2,setMin:2,setMax:2,restMinSec:60,restMaxSec:60})),
      pick('airplane',dose('airplane',2,5,[4,5],60,unilateralSkill))
    ])
  ],
  C:[
    single('c-warm','좌식 사이클 워밍업','warmup',5,timed('bike',300,3),{priority:1}),
    block('c-knee','무릎 신전 근력','choice',9,[
      pick('legext',dose('legext',3,12,[6,7],[90,120],{notes:'통증 없는 범위에서 기구의 축과 무릎을 맞춥니다.'})),
      pick('boxsq',dose('boxsq',3,5,[6,7],[90,120],heavy),{minutes:11})],{priority:1}),
    single('c-curl','햄스트링 근력','straight',7,dose('legcurl',3,[10,12],[7,8],90),{priority:1}),
    block('c-hip','고관절 슈퍼세트','superset',6,[pick('hips',[dose('abduct',2,[12,15],7,60),dose('adduct',2,[12,15],7,60)])],{roundRest:60}),
    block('c-ankle','발목 슈퍼세트','superset',6,[pick('ankles',[dose('calf',2,15,[7,8],60),dose('tib',2,20,7,60)])],{roundRest:60}),
    block('c-core','코어 서킷','circuit',8,[pick('trunk',[dose('back',2,12,7,60),dose('side',2,8,[6,7],60,unilateral),dose('crunch',2,12,7,60)])],{roundRest:60}),
    single('c-tantrum','교대 수축과 이완','straight',4,dose('tantrum',2,[15,20],[5,6],60,{...skill,sideMode:'alternatingTotal',notes:'양쪽을 더한 총 교대 횟수입니다. 피로하거나 밴드 방향을 확인하기 어려우면 생략하세요.'}),{priority:3}),
    single('c-cardio','좌식 사이클 유산소','cardio',15,timed('bike',900,[3,4],{notes:'저항과 안장을 조절하고 문장으로 대화할 수 있는 강도를 유지하세요.'}))
  ]
};

function describe(p,block) {
  const sideSuffix={bilateral:'',perSide:'/측',perDirection:'/방향',alternatingTotal:' (양쪽 합계)'}[p.sideMode];
  if (p.countType==='time') {
    const unit = p.durationSec>=60 && p.durationSec%60===0 && p.durationSec===p.durationMaxSec ? '분':'초';
    const t=unit==='분'?String(p.durationSec/60):rangeText(p.durationSec,p.durationMaxSec);
    p.label=(p.sets>1?p.sets+' × ':'')+t+unit+sideSuffix;
  } else {
    p.label=rangeText(p.setMin,p.setMax)+' × '+rangeText(p.repMin,p.repMax)+'회'+sideSuffix;
  }
  p.rpeLabel=rangeText(p.rpeMin,p.rpeMax);
  if (block.roundRest!==null && block.type!=='straight') p.restLabel='라운드 후 '+block.roundRest+'초';
  else if (p.restMode==='asNeeded') p.restLabel='필요시';
  else if (!p.restMaxSec) p.restLabel=p.countType==='time'?'연속':'다음 동작으로';
  else if (p.restMinSec>=120 && p.restMinSec%60===0 && p.restMaxSec%60===0) p.restLabel=rangeText(p.restMinSec/60,p.restMaxSec/60)+'분';
  else p.restLabel=rangeText(p.restMinSec,p.restMaxSec)+'초'+(p.openRest?' 이상':'');
}
// Library guidance uses the original slot doses, before personal or session adjustments.
export function templateDosesFor(exerciseId) {
  const doses=[];
  for (const blocks of Object.values(template)) for (const block of blocks) {
    const original=block.options.flatMap(o=>o.prescriptions).find(p=>p.exerciseId===exerciseId);
    if(original){
      const p={...original};
      describe(p,block);
      doses.push({blockId:block.id,...p});
    }
  }
  return doses;
}
const hasReadiness=(readiness,pattern)=>readiness.some(item=>pattern.test(item));
export function recommend(history=[],readiness=[]) {
  const flags=Array.isArray(readiness)?readiness:[];
  if (hasReadiness(flags,/전완|이두|엘보|팔꿈치|forearm|elbow|biceps/i)) return 'C';
  const finished=history.filter(entry=>['completed','adjusted','complete','adjusted-complete','adjustedCompleted','adjusted_completed'].includes(entry.status) && Object.hasOwn(routines,entry.routineId));
  const latest=finished.sort((a,b)=>new Date(b.endAt||b.completedAt||b.startAt||0)-new Date(a.endAt||a.completedAt||a.startAt||0))[0];
  return latest?{A:'B',B:'C',C:'A'}[latest.routineId]:'A';
}
export function readinessAdvice(readiness=[]) {
  const advice=[];
  if (hasReadiness(readiness,/전완|이두|forearm|biceps/i)) advice.push('전완·이두 피로가 있으면 악력 부담이 낮은 그룹 C를 먼저 고려하세요.');
  if (hasReadiness(readiness,/무릎|knee/i)) advice.push('점프와 무릎에 증상이 생기는 동작은 보류합니다. 다른 지지 자세도 편안한 범위에서 확인하세요.');
  if (hasReadiness(readiness,/엘보|팔꿈치|elbow/i)) advice.push('풀업·스윙·캐리·바텀업처럼 악력이 필요한 동작의 부하를 재평가하고 불편하면 건너뛰세요.');
  if (hasReadiness(readiness,/수면|전신|sleep|fatigue/i)) advice.push('전신 피로가 심하면 오늘은 쉬어도 됩니다. 다음 방문에 순환을 이어갈 수 있습니다.');
  if (hasReadiness(readiness,/다음 날|다음날|climbing/i)) advice.push('다음 날 강한 클라이밍을 위해 보조 운동량을 줄이거나 오늘 세션을 쉬세요.');
  if (hasReadiness(readiness,/장비|equipment/i)) advice.push('사용 가능한 기구에 맞는 대체 운동을 선택하세요. 투척 공간이 없으면 회전 제어 운동을 선택할 수 있습니다.');
  return advice;
}

export function buildPlan(groupId,{budget=60,choices={},gates={},straightBlocks=[],order=[],readiness=[]}={}) {
  const routine=routines[groupId];
  if (!Object.hasOwn(routines,groupId)) throw new RangeError('존재하지 않는 그룹입니다.');
  const flags=Array.isArray(readiness)?readiness:[];
  const requested=[40,50,55,60].includes(Number(budget))?Number(budget):60;
  const hasKnee=hasReadiness(flags,/무릎|knee/i);
  const tired=hasReadiness(flags,/다음 날|다음날|수면|전신|sleep|fatigue|climbing/i);
  const armsTired=hasReadiness(flags,/전완|이두|엘보|팔꿈치|forearm|biceps|elbow/i);
  const timeCap=tired?Math.min(40,requested):requested;
  const adjustments=[];
  if (tired && requested>40) adjustments.push('컨디션을 반영해 40분 구성으로 보강량을 줄였습니다. 전신 피로가 심하면 휴식을 선택하세요.');
  const blocks=template[groupId].map(source=>{
    const offered=source.options.map(({id,label,gate,gateMessage,purpose})=>({id,label,gate,gateMessage,purpose}));
    const chosen=source.options.find(option=>option.id===choices[source.id]);
    let selected=chosen || source.options[0];
    if (selected.gate && (gates[selected.gate]!==true || hasKnee)) {
      adjustments.push(selected.label+' 선택을 보류하고 기본 동작으로 구성했습니다.');
      selected=source.options[0];
    }
    if (hasKnee && !chosen) {
      const substitute={'a-press':'standbottom','a-core':'deadbug','b-stability':'half'}[source.id];
      if (substitute) {
        selected=source.options.find(option=>option.id===substitute);
        adjustments.push('무릎 접촉을 줄이도록 '+selected.label+' 선택. 불편하면 생략하세요.');
      }
    }
    const straight=straightBlocks.includes(source.id) && ['superset','circuit'].includes(source.type);
    const type=straight?'straight':source.type;
    if(straight) adjustments.push(source.title+'을 일반 세트 순서로 변경했습니다. 기구 이동과 휴식에 따라 실제 소요 시간이 달라집니다.');
    return {id:source.id,title:source.title,type,originalType:source.type,priority:source.priority,
      options:offered.length>1?offered:[],selectedOptionId:selected.id,
      minutes:selected.minutes??source.minutes,originalMinutes:source.minutes,roundRest:source.roundRest,restAfterRound:source.roundRest,
      prescriptions:selected.prescriptions.map((p,index)=>({...p,notes:p.notes||'',choiceId:selected.id,occurrenceId:source.id+'-'+(index+1)}))};
  });
  const get=id=>blocks.find(b=>b.id===id);
  function reduceSets(id,minutes,keepCount=null) {
    const b=get(id);
    if (!b || !b.minutes) return;
    b.minutes=Math.min(minutes,b.minutes);
    if (keepCount!==null) {
      b.prescriptions=b.prescriptions.slice(0,keepCount);
      // Forearm pairs are omitted together. The only remaining choice changes the shoulder equipment.
      b.selectedOptionId=b.prescriptions[0].exerciseId==='bandrotation'?'bandrotation':'rotation';
      b.options=b.options.filter(o=>['rotation','bandrotation'].includes(o.id)).map(o=>({
        ...o,label:o.id==='rotation'?'케이블 외회전 · 리버스 컬':'밴드 외회전 · 리버스 컬',
        purpose:'외회전과 손목 신전 보강'
      }));
    }
    for (const p of b.prescriptions) {p.sets=1;p.setMin=1;p.setMax=1;}
    adjustments.push(b.title+'을 1라운드로 줄였습니다.'+(keepCount?' 외회전과 손목 신전을 우선합니다.':''));
  }
  function omit(id,reason) {
    const b=get(id);
    if (b.minutes) adjustments.push(b.title+' 생략 · '+reason);
    b.minutes=0;
  }
  function trimCardio(minutes) {
    const b=get('c-cardio');
    if (b.minutes<=minutes) return;
    b.minutes=minutes;
    b.prescriptions[0].durationSec=b.prescriptions[0].durationMaxSec=minutes*60;
    adjustments.push('마무리 사이클을 '+minutes+'분으로 조정했습니다. 같은 대화 가능 강도를 유지하세요.');
  }
  if (groupId==='A') {
    if (timeCap<=40) {
      omit('a-press','주요 근력 운동의 준비 시간과 휴식 확보');
      omit('a-core','오늘의 보조 운동량 조절');
      reduceSets('a-accessory',5,2);
    } else if (timeCap<=50) {
      reduceSets('a-core',3);
      reduceSets('a-accessory',5,2);
    }
    if (armsTired) {
      omit('a-accessory','전완·엘보 회복 우선');
      if (get('a-press').minutes) omit('a-press','악력 부담이 큰 불안정 부하 생략');
    }
  }
  if (groupId==='B') {
    if (timeCap<=40) {
      omit('b-gtoh','고관절 파워 블록의 품질과 휴식 우선');
      omit('b-trx','선택 보강량 축소');
      reduceSets('b-stability',5);
    } else if (timeCap<=50) {
      reduceSets('b-trx',3);
      reduceSets('b-ankle',4);
    }
    if (armsTired) {
      omit('b-trx','악력 부담 축소');
      adjustments.push('케틀벨과 오버헤드 운동은 편안한 부하인지 확인하고 악력에 불편이 있으면 건너뛰세요.');
    }
    const excess=blocks.reduce((sum,b)=>sum+b.minutes,0)-timeCap;
    if (excess>0) {
      if (get('b-ankle').prescriptions[0].sets>1) reduceSets('b-ankle',Math.max(3,get('b-ankle').minutes-excess));
      else if (get('b-gtoh').minutes) reduceSets('b-gtoh',Math.max(3,get('b-gtoh').minutes-excess));
    }
  }
  if (groupId==='C') {
    if (timeCap<=50) {
      omit('c-tantrum','피로 시 생략 가능한 선택 보조');
      reduceSets('c-core',4);
      if (timeCap<=40) {
        reduceSets('c-hip',3);
        reduceSets('c-ankle',3);
        trimCardio(9);
      } else trimCardio(13);
    }
    const excess=blocks.reduce((sum,b)=>sum+b.minutes,0)-timeCap;
    if (excess>0) trimCardio(get('c-cardio').minutes-excess);
  }
  let ordered=blocks.filter(b=>b.minutes>0);
  if (order.length) {
    const orderedIds=[...new Set(order.filter(id=>ordered.some(b=>b.id===id)))];
    const requestedOrder=[...orderedIds,...ordered.map(b=>b.id).filter(id=>!orderedIds.includes(id))];
    if (ordered.some((b,i)=>b.id!==requestedOrder[i])) {
      ordered=requestedOrder.map(id=>get(id));
      adjustments.push('기구 상황에 맞춰 순서를 변경했습니다. 준비 운동을 먼저 하고 파워·기술 운동은 피로가 쌓이기 전에 진행하세요.');
    }
  }
  let cursor=0;
  for (const b of ordered) {
    b.startMin=cursor;
    cursor+=b.minutes;
    b.endMin=cursor;
    b.rounds=Math.max(...b.prescriptions.map(p=>p.sets));
    for (const p of b.prescriptions) describe(p,b);
  }
  return {routineId:groupId,revision,revisionSnapshot:revision,targetMinutes:routine.targetMinutes,plannedMinutes:cursor,budget:requested,
    blocks:ordered,adjustments,choices:Object.fromEntries(ordered.map(b=>[b.id,b.selectedOptionId])),readiness:[...flags]};
}

export function sequence(plan) {
  const steps=[];
  for (const block of plan.blocks) {
    const grouped=['superset','circuit','wod'].includes(block.type);
    const firstStep=steps.length;
    const add=(p,setNo,restAfterSec)=>{
      steps.push({...p,blockId:block.id,blockTitle:block.title,blockType:block.type,setNo,round:setNo,restAfterSec});
    };
    if (grouped) {
      for (let round=1;round<=block.rounds;round++) {
        const participants=block.prescriptions.filter(p=>p.sets>=round);
        participants.forEach((p,index)=>{
          let rest=p.restMinSec;
          if (block.roundRest!==null) rest=index===participants.length-1?block.roundRest:0;
          add(p,round,rest);
        });
      }
    } else {
      for (const p of block.prescriptions) {
        for (let set=1;set<=p.sets;set++) add(p,set,p.restMinSec);
      }
    }
    if (plan.kind==='custom' && steps.length>firstStep) steps.at(-1).restAfterSec=0;
  }
  return steps;
}
export function searchExercises(query='',items=exercises) {
  const norm=value=>String(value).normalize('NFKC').toLowerCase().replace(/[\s_-]/g,'');
  const q=norm(query);
  return items.filter(e=>[e.id,e.nameKo,e.nameEn,...e.aliases,...e.tags,...e.primaryMuscles,...e.secondaryMuscles,...e.stabilizers].some(text=>norm(text).includes(q)));
}

export const requiredIds='bike halo pull dip rdl bottom roll extrot reverse wrist pron sup raise pogo seatedjump swing oneswing clean throw tgu half wind gtoh trx fore boxsq legext legcurl abduct adduct calf tib back side crunch tantrum single march airplane row bench deadbug hollow pallof landmine drag standbottom standwind warm'.split(' ');
export function validateDomain() {
  const issues=[];
  const ids=new Set(exercises.map(e=>e.id));
  if (exercises.length!==49||ids.size!==49||requiredIds.some(id=>!ids.has(id))||ids.has('skip')) issues.push('기본 운동 ID 목록');
  if (new Set([...exercises,...variants].map(e=>e.id)).size!==exercises.length+variants.length) issues.push('대체 운동 ID 중복');
  for (const e of Object.values(exerciseById)) {
    if (!e.nameKo||!e.nameEn||!e.equipment||e.cues.length<3||!e.purpose) issues.push(e.id+' 필수 항목');
    if (e.alternativeIds.some(id=>!Object.hasOwn(exerciseById,id))) issues.push(e.id+' 대체 운동');
  }
  for (const [group,blocks] of Object.entries(template)) {
    const blockIds=new Set();
    let min=0;
    for (const b of blocks) {
      if (blockIds.has(b.id)||!b.options.length||b.minutes<=0) issues.push(b.id+' 블록');
      blockIds.add(b.id);
      min+=b.minutes;
      for (const o of b.options) {
        if (o.gate && !gateMessages[o.gate]) issues.push(o.id+' 조건');
        for (const p of o.prescriptions) {
          if (!exerciseById[p.exerciseId]||p.sets<1||p.rpeMax>10||p.rpeMin<0||p.rpeMin>p.rpeMax||p.restMaxSec<p.restMinSec||
            (p.countType==='time' && !(p.durationSec>0 && p.durationMaxSec>=p.durationSec))||
            (p.countType==='rep' && !(p.repMin>0 && p.repMax>=p.repMin))) issues.push(b.id+' / '+p.exerciseId+' 처방');
        }
      }
    }
    if(min!==routines[group].targetMinutes) issues.push(group+' 시간 예산');
  }
  return issues;
}
const domainErrors=validateDomain();
if(domainErrors.length) throw new Error('운동 데이터 검증 오류 · '+domainErrors.join(', '));
