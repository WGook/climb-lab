import {exerciseById} from '../domain.js';

export const muscleGroups = [
  {id:'cardio',label:'심폐 · 유산소'},
  {id:'upperFront',label:'가슴 · 어깨'},
  {id:'back',label:'등 · 견갑'},
  {id:'arms',label:'팔 · 전완'},
  {id:'core',label:'코어'},
  {id:'lower',label:'하체 · 종아리 · 발목'}
];

export const muscleRegions = [
  {id:'cardio',group:'cardio',label:'심폐 · 심장 (유산소)',short:'심폐(심장)'},
  {id:'chest',group:'upperFront',label:'대흉근 (가슴)',short:'대흉근'},
  {id:'front_delts',group:'upperFront',label:'전면 · 측면 삼각근',short:'전·측면 삼각근'},
  {id:'rear_delts',group:'upperFront',label:'후면 삼각근',short:'후면 삼각근'},
  {id:'rotator_cuff',group:'upperFront',label:'회전근개 (극하근·소원근)',short:'회전근개'},
  {id:'serratus',group:'upperFront',label:'전거근',short:'전거근'},
  {id:'upper_traps',group:'back',label:'상부 승모근',short:'상부 승모근'},
  {id:'mid_low_traps',group:'back',label:'중·하부 승모근 · 능형근',short:'중·하부 승모근/능형근'},
  {id:'lats',group:'back',label:'광배근 · 대원근',short:'광배근/대원근'},
  {id:'biceps',group:'arms',label:'이두근 · 상완근',short:'이두근/상완근'},
  {id:'triceps',group:'arms',label:'삼두근',short:'삼두근'},
  {id:'forearms',group:'arms',label:'전완 · 손목 · 손가락',short:'전완/손목'},
  {id:'abs',group:'core',label:'복직근 · 복횡근',short:'복직근/복횡근'},
  {id:'obliques',group:'core',label:'복사근 · 요방형근',short:'복사근/요방형근'},
  {id:'erectors',group:'core',label:'척추기립근 · 다열근',short:'척추기립근'},
  {id:'hip_flexors',group:'lower',label:'장요근 · 고관절 굴곡근',short:'고관절 굴곡근'},
  {id:'glutes',group:'lower',label:'대둔근',short:'대둔근'},
  {id:'glute_med',group:'lower',label:'중·소둔근 · 고관절 회전근',short:'중·소둔근'},
  {id:'quads',group:'lower',label:'대퇴사두근',short:'대퇴사두근'},
  {id:'adductors',group:'lower',label:'고관절 내전근',short:'내전근'},
  {id:'hamstrings',group:'lower',label:'햄스트링',short:'햄스트링'},
  {id:'calves',group:'lower',label:'비복근 · 가자미근 (종아리)',short:'종아리'},
  {id:'tibialis',group:'lower',label:'전경골근 (정강이)',short:'전경골근'},
  {id:'foot_ankle',group:'lower',label:'발 내재근 · 발목 안정화근',short:'발/발목 안정화근'}
];

export const muscleRegionById = Object.fromEntries(muscleRegions.map(r=>[r.id,r]));
const regionOrder = new Map(muscleRegions.map((r,i)=>[r.id,i]));

// Authoritative anatomical region map for all 59 exercises (49 core + 10 variants).
// Format: [primaryRegionIds, secondaryRegionIds]
const defaultTargets = {
  bike: [['cardio','quads','glutes','hamstrings'], []],
  halo: [['front_delts','rear_delts'], ['rotator_cuff','forearms','abs','obliques']],
  pull: [['lats'], ['biceps','mid_low_traps']],
  bodypull: [['lats'], ['biceps','mid_low_traps']],
  assistpull: [['lats'], ['biceps','mid_low_traps']],
  latpulldown: [['lats'], ['biceps']],
  dip: [['chest','triceps'], ['front_delts']],
  assistdip: [['chest','triceps'], ['front_delts']],
  rdl: [['hamstrings','glutes'], ['erectors','forearms']],
  hipthrust: [['glutes'], ['hamstrings','adductors']],
  pullthrough: [['glutes','hamstrings'], ['erectors']],
  bottom: [['front_delts','triceps'], ['rotator_cuff','forearms','abs','obliques']],
  standbottom: [['front_delts','triceps'], ['rotator_cuff','forearms','abs','obliques']],
  roll: [['abs','obliques'], ['lats','serratus']],
  bodysaw: [['abs','obliques'], ['serratus','lats']],
  extrot: [['rotator_cuff'], ['rear_delts']],
  bandrotation: [['rotator_cuff'], ['rear_delts']],
  reverse: [['forearms'], []],
  wrist: [['forearms'], []],
  pron: [['forearms'], []],
  sup: [['forearms','biceps'], []],
  raise: [['front_delts'], ['serratus','upper_traps','mid_low_traps']],
  pogo: [['calves'], ['quads','foot_ankle']],
  seatedjump: [['quads','glutes'], ['hamstrings','calves']],
  swing: [['glutes','hamstrings'], ['erectors','abs','forearms']],
  oneswing: [['glutes','hamstrings'], ['obliques','lats','forearms']],
  clean: [['glutes','quads','hamstrings'], ['upper_traps','calves','erectors']],
  throw: [['obliques','glutes'], ['chest','front_delts']],
  tgu: [['glutes','quads','obliques'], ['rotator_cuff','serratus','mid_low_traps']],
  half: [['obliques','abs'], ['rotator_cuff','serratus']],
  wind: [['obliques','glutes','glute_med'], ['rotator_cuff']],
  standwind: [['obliques','glutes','hamstrings'], ['rotator_cuff']],
  gtoh: [['glutes','quads','front_delts'], ['triceps','abs']],
  trx: [['lats','mid_low_traps','rear_delts'], ['biceps','obliques']],
  fore: [['calves'], ['foot_ankle']],
  boxsq: [['quads','glutes'], ['adductors','erectors']],
  legext: [['quads'], []],
  legcurl: [['hamstrings'], ['calves']],
  abduct: [['glute_med'], ['hip_flexors']],
  adduct: [['adductors'], ['hip_flexors']],
  calf: [['calves'], ['foot_ankle']],
  tib: [['tibialis'], ['foot_ankle']],
  back: [['erectors','glutes','hamstrings'], []],
  side: [['obliques'], ['glute_med']],
  crunch: [['abs'], ['obliques']],
  tantrum: [['hamstrings'], ['glutes','glute_med']],
  single: [['hamstrings','glutes','hip_flexors'], ['glute_med','abs']],
  march: [['obliques'], ['glute_med','hip_flexors','forearms']],
  airplane: [['glute_med','glutes'], ['hamstrings']],
  row: [['lats','mid_low_traps'], ['rear_delts','biceps']],
  bench: [['chest'], ['front_delts','triceps']],
  landpress: [['front_delts','chest'], ['serratus','triceps','abs','obliques']],
  deadbug: [['abs','obliques'], ['hip_flexors']],
  hollow: [['abs','obliques'], ['hip_flexors','quads']],
  pallof: [['obliques','abs'], ['glutes','erectors']],
  landmine: [['obliques'], ['glutes','front_delts']],
  cablerotation: [['obliques'], ['glutes','front_delts']],
  drag: [['obliques','abs'], ['serratus','lats']],
  warm: [[], ['cardio','front_delts','glute_med','hamstrings','calves']]
};

export function normalizeMuscleList(list) {
  return [...new Set(list)].sort((a,b)=>regionOrder.get(a)-regionOrder.get(b));
}

export function defaultMuscleTargets(exerciseId) {
  const pair = defaultTargets[exerciseId];
  if (!pair) throw new Error('타깃 근육 정의가 없는 운동입니다 · ' + exerciseId);
  return {
    primary: normalizeMuscleList(pair[0]),
    secondary: normalizeMuscleList(pair[1])
  };
}

export function validateMuscleOverride(exerciseId, value) {
  if (!Object.hasOwn(exerciseById, exerciseId) || !value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('타깃 근육 설정을 확인해 주세요.');
  }
  const keys = Object.keys(value);
  if (keys.some(k=>k!=='primary' && k!=='secondary') || !Array.isArray(value.primary) || !Array.isArray(value.secondary)) {
    throw new Error('주동근과 보조근 목록 형식을 확인해 주세요.');
  }
  const validList = list => list.every(id=>typeof id==='string' && Object.hasOwn(muscleRegionById, id));
  if (!validList(value.primary) || !validList(value.secondary)) {
    throw new Error('알 수 없는 근육 부위가 포함되어 있습니다.');
  }
  const primary = normalizeMuscleList(value.primary);
  const secondary = normalizeMuscleList(value.secondary);
  if (primary.length !== value.primary.length || secondary.length !== value.secondary.length) {
    throw new Error('중복된 근육 부위가 있습니다.');
  }
  if (primary.some(id=>secondary.includes(id))) {
    throw new Error('같은 부위를 메인과 보조에 동시에 지정할 수 없습니다.');
  }
  return {primary, secondary};
}

export function muscleTargetsFor(exerciseId, overrides={}) {
  const base = defaultMuscleTargets(exerciseId);
  const custom = Object.hasOwn(overrides, exerciseId) ? overrides[exerciseId] : null;
  if (!custom) return {...base, customized:false};
  return {
    primary: normalizeMuscleList(custom.primary),
    secondary: normalizeMuscleList(custom.secondary),
    customized: true
  };
}

export function sameMuscleTargets(a, b) {
  const ap = normalizeMuscleList(a.primary), bp = normalizeMuscleList(b.primary);
  const as = normalizeMuscleList(a.secondary), bs = normalizeMuscleList(b.secondary);
  return ap.length === bp.length && as.length === bs.length &&
    ap.every((id,i)=>id===bp[i]) && as.every((id,i)=>id===bs[i]);
}

// Sanity check on module load: every exercise in catalog must have a valid default target map.
for (const id of Object.keys(exerciseById)) {
  validateMuscleOverride(id, defaultMuscleTargets(id));
}
