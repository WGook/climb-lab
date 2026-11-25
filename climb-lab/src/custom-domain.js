import { exerciseById, gateMessages } from './domain.js';

export const customModeLabels = {
  reps: '횟수', time: '시간', superset: '슈퍼세트', circuit: '서킷', wod: 'WOD · For Time'
};
const sides = {bilateral:'',perSide:'/측',perDirection:'/방향',alternatingTotal:' (총 교대)'};
const inRange = (value,min,max) => Number.isFinite(value) && value >= min && value <= max;
const integer = (value,min,max) => Number.isInteger(value) && inRange(value,min,max);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const ensure = (ok,message) => { if (!ok) throw new Error(message); };
export const isCustomId = id => typeof id === 'string' && /^custom-[a-zA-Z0-9_-]{1,100}$/.test(id);

export function validTargetLoad(load) {
  if (load == null) return true;
  if (!isObject(load) || !['kg','lb'].includes(load.unit)) return false;
  if (load.type === 'bodyweight') return load.value == null;
  return ['external','added','assisted'].includes(load.type) && inRange(load.value,0,3000);
}

export function validateCustomGroup(group) {
  ensure(isObject(group) && isCustomId(group.id),'개인 그룹 ID를 확인해 주세요.');
  ensure(typeof group.name === 'string' && group.name.trim().length && group.name.length <= 80,'그룹 이름을 1~80자로 입력하세요.');
  ensure(group.revision == null || integer(group.revision,0,Number.MAX_SAFE_INTEGER),'그룹의 저장 버전을 확인해 주세요.');
  ensure(Array.isArray(group.blocks) && integer(group.blocks.length,1,50),'그룹에 1~50개의 블록을 구성하세요.');
  const ids = new Set();
  let totalSteps = 0;
  group.blocks.forEach((block, index) => {
    const prefix = (index+1)+'번째 블록 · ';
    ensure(isObject(block) && typeof block.id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(block.id) &&
      !Object.hasOwn(Object.prototype,block.id) && !ids.has(block.id),prefix+'블록 ID를 확인해 주세요.');
    ids.add(block.id);
    ensure(Object.hasOwn(customModeLabels,block.mode),prefix+'진행 방식을 선택하세요.');
    ensure(integer(block.rounds,1,100),prefix+'세트 또는 라운드는 1~100 사이 정수로 입력하세요.');
    ensure(integer(block.restSec,0,3600),prefix+'휴식은 0~3600초 사이 정수로 입력하세요.');
    ensure(block.timeCapSec == null || block.mode==='wod' && integer(block.timeCapSec,1,36000),prefix+'WOD 타임캡은 1~36000초 사이로 입력하세요.');
    const minimum = block.mode === 'superset' ? 2 : 1;
    ensure(Array.isArray(block.exercises) && integer(block.exercises.length,minimum,49),prefix+'운동을 '+minimum+'개 이상 선택하세요 (최대 49개).');
    totalSteps += block.rounds*block.exercises.length;
    for (const entry of block.exercises) {
      ensure(isObject(entry) && typeof entry.exerciseId==='string' && Object.hasOwn(exerciseById,entry.exerciseId),prefix+'운동 라이브러리에서 종목을 선택하세요.');
      ensure(entry.countType === 'time' || entry.countType === 'rep',prefix+'횟수 또는 시간을 지정하세요.');
      ensure(block.mode !== 'reps' || entry.countType === 'rep',prefix+'횟수 블록에는 반복 횟수를 지정하세요.');
      ensure(block.mode !== 'time' || entry.countType === 'time',prefix+'시간 블록에는 수행 시간을 지정하세요.');
      if (entry.countType === 'rep') ensure(integer(entry.reps,1,10000),prefix+'목표 횟수는 1~10000회 사이 정수로 입력하세요.');
      else ensure(integer(entry.durationSec,1,36000),prefix+'목표 시간은 1~36000초 사이 정수로 입력하세요.');
      ensure(Object.hasOwn(sides,entry.sideMode),prefix+'좌우 수행 방식을 확인하세요.');
      ensure(entry.rpe == null || inRange(entry.rpe,0,10),prefix+'목표 RPE는 비워 두거나 0~10으로 입력하세요.');
      ensure(validTargetLoad(entry.targetLoad),prefix+'목표 중량과 단위를 확인하세요. 중량은 0~3000 사이로 입력하세요.');
      ensure(!Object.hasOwn(gateMessages,entry.exerciseId) || entry.safetyAcknowledged === true,prefix+'선택한 운동의 수행 조건을 확인하세요.');
    }
  });
  ensure(totalSteps<=600,'그룹의 전체 수행 세트 수는 최대 600개입니다.');
  return group;
}

function makePrescription(block,entry,index) {
  const timed = entry.countType === 'time';
  const grouped = ['superset','circuit','wod'].includes(block.mode);
  const target = timed ? entry.durationSec+'초' : entry.reps+'회';
  const reps = timed ? null : entry.reps;
  const duration = timed ? entry.durationSec : null;
  const rpe = entry.rpe ?? null;
  return {
    exerciseId:entry.exerciseId,occurrenceId:block.id+'-'+(index+1),
    sets:block.rounds,setMin:block.rounds,setMax:block.rounds,
    repMin:reps,repMax:reps,countType:entry.countType,sideMode:entry.sideMode,
    durationSec:duration,durationMaxSec:duration,rpeMin:rpe,rpeMax:rpe,rpeType:'perceivedEffort',
    targetLoad:entry.targetLoad ? {...entry.targetLoad} : null,
    safetyAcknowledged:entry.safetyAcknowledged === true,
    restMinSec:block.restSec,restMaxSec:block.restSec,warmupSets:false,
    label:block.rounds+' × '+target+sides[entry.sideMode],
    rpeLabel:rpe === null ? '미지정' : String(rpe),
    restLabel:block.restSec ? (grouped?'라운드 사이 ':'세트 사이 ')+block.restSec+'초':'필요시',
    notes:''
  };
}

export function buildCustomPlan(group) {
  validateCustomGroup(group);
  let minutes = 0;
  const blocks = group.blocks.map(source => {
    const grouped = ['superset','circuit','wod'].includes(source.mode);
    const prescriptions = source.exercises.map((e,i)=>makePrescription(source,e,i));
    const workSec = prescriptions.reduce((sum,p) => {
      const sidesPerSet = ['perSide','perDirection'].includes(p.sideMode) ? 2 : 1;
      return sum+(p.durationSec ?? p.repMin*3)*sidesPerSet;
    },0)*source.rounds;
    const restCount = grouped ? source.rounds-1 : prescriptions.length*source.rounds-1;
    const estimate = Math.max(1,Math.ceil((workSec+restCount*source.restSec)/60));
    const startMin = minutes;
    minutes += estimate;
    return {
      id:source.id,title:customModeLabels[source.mode],mode:source.mode,type:grouped?source.mode:'straight',
      rounds:source.rounds,roundRest:grouped?source.restSec:null,restAfterRound:grouped?source.restSec:null,
      timeCapSec:source.timeCapSec ?? null,startMin,endMin:minutes,minutes:estimate,
      options:[],prescriptions,selectedOptionId:null
    };
  });
  return {
    routineId:group.id,kind:'custom',name:group.name.trim(),revision:group.revision || 1,
    plannedMinutes:minutes,targetMinutes:minutes,budget:minutes,blocks,choices:{},adjustments:[],readiness:[]
  };
}
