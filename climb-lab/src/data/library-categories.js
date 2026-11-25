import { exercises, variants } from './catalog.js';

export const libraryAxes={region:'운동 부위',tool:'운동 도구',activity:'운동 유형'};
export const categoryLabels={
  region:{full:'전신',shoulders:'어깨·견갑',back:'등',chest:'가슴',arms:'팔',forearms:'전완·손목',core:'코어',hips:'둔근·고관절',thighs:'허벅지',ankles:'종아리·발목'},
  tool:{body:'맨몸',kettlebell:'케틀벨',dumbbell:'덤벨',barbell:'바벨',plate:'플레이트',machine:'웨이트 머신',cable:'케이블',band:'저항 밴드',mat:'매트',bench:'벤치',box:'박스',support:'벽·지지대',pullbar:'풀업 바',dipbar:'평행봉',trx:'TRX',wheel:'AB 휠',ball:'메디신볼',landmine:'랜드마인',bike:'실내 사이클',step:'발판'},
  activity:{warmup:'워밍업',dynamic:'동적 스트레칭',static:'정적 스트레칭',strength:'근력',power:'파워·반응성',control:'안정성·균형',coordination:'협응',iso:'등척성',mobility:'가동성',cardio:'유산소'}
};

// The first tag is the exercise's home section. Additional tags are available
// when narrowing the catalog. Training group membership is kept in the plan.
const movementTags={
  bike:['thighs hips','cardio warmup'],
  halo:['shoulders','warmup mobility'], pull:['back arms','strength'],
  dip:['chest arms','strength'], rdl:['hips thighs','strength'],
  bottom:['shoulders arms','control strength'], roll:['core','control strength'],
  extrot:['shoulders','strength control'], reverse:['forearms','strength'],
  wrist:['forearms','strength'], pron:['forearms','strength'], sup:['forearms arms','strength'],
  raise:['shoulders','warmup mobility'], pogo:['ankles','power'],
  seatedjump:['thighs hips ankles','power'], swing:['hips thighs','power'],
  oneswing:['hips thighs core','power'], clean:['full hips thighs','power'],
  throw:['full core hips','power coordination'], tgu:['full shoulders core hips','control coordination'],
  half:['core shoulders','control'], wind:['hips core shoulders','control mobility'],
  gtoh:['full hips thighs shoulders','coordination'], trx:['back core arms','control strength coordination'],
  fore:['ankles','iso control'], boxsq:['thighs hips','strength'],
  legext:['thighs','strength'], legcurl:['thighs','strength'],
  abduct:['hips','strength'], adduct:['thighs hips','strength'],
  calf:['ankles','strength'], tib:['ankles','strength'], back:['hips thighs back','strength'],
  side:['core','control'], crunch:['core','strength'], tantrum:['thighs','coordination'],
  single:['hips thighs','control'], march:['core','control'], airplane:['hips','control mobility'],
  row:['back arms','strength'], bench:['chest arms shoulders','strength'],
  deadbug:['core','control'], hollow:['core','iso control'], pallof:['core','control'],
  landmine:['core hips','control'], drag:['core shoulders','control'],
  standbottom:['shoulders arms','control strength'], standwind:['hips core shoulders','control mobility'],
  warm:['full hips shoulders ankles','warmup dynamic mobility'],
  bodypull:['back arms','strength'], assistpull:['back arms','strength'], latpulldown:['back arms','strength'],
  assistdip:['chest arms','strength'], landpress:['shoulders chest arms','strength'],
  hipthrust:['hips thighs','strength'], pullthrough:['hips thighs','strength'],
  bodysaw:['core','control'], bandrotation:['shoulders','strength control'], cablerotation:['core hips','control']
};
const toolIds=new Map(Object.entries(categoryLabels.tool).map(([id,label])=>[label,id]));
for(const name of ['레그 익스텐션 머신','레그 컬 머신','고관절 머신','보조 풀업 머신','랫풀다운 머신','보조 딥스 머신'])toolIds.set(name,'machine');
for(const name of ['벽','지지대'])toolIds.set(name,'support');
toolIds.set('45도 백 익스텐션 벤치','bench');

const catalog=[...exercises,...variants];
const tags=new Map(catalog.map(ex=>{
  const [region,activity]=movementTags[ex.id];
  const tool=ex.equipment.split('·').map(name=>toolIds.get(name.trim()));
  if(tool.includes(undefined))throw new Error('라이브러리 도구 분류 누락 · '+ex.id);
  // A mat or wall can support an otherwise unloaded exercise.
  if(['side','crunch','deadbug','hollow','tib','calf','bodypull','dip'].includes(ex.id))tool.push('body');
  return [ex.id,{region:region.split(' '),activity:activity.split(' '),tool}];
}));
export const libraryTags=id=>tags.get(id);
const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[\s·_-]/g,'');
export function libraryMatches(ex,criteria,query=''){
  const entry=tags.get(ex.id);
  if(!entry || !Object.keys(libraryAxes).every(axis=>!criteria[axis] || entry[axis].includes(criteria[axis])))return false;
  const words=query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if(!words.length)return true;
  const labels=Object.keys(libraryAxes).flatMap(axis=>entry[axis].map(id=>categoryLabels[axis][id]));
  const terms=[ex.id,ex.nameKo,ex.nameEn,...ex.aliases,ex.equipment,ex.purpose,ex.movementPattern,...ex.primaryMuscles,...labels].map(normalize);
  return words.every(word=>terms.some(term=>term.includes(word)));
}
export function librarySections(items,axis,selected){
  if(selected)return items.length?[[selected,items]]:[];
  const sections=new Map(Object.keys(categoryLabels[axis]).map(key=>[key,[]]));
  for(const ex of items)sections.get(tags.get(ex.id)[axis][0]).push(ex);
  return [...sections].filter(([,entries])=>entries.length);
}
