import {gateMessages,templateDosesFor} from '../domain.js';
import {validTargetLoad} from '../custom-domain.js';

// Lighter-load examples are editorial choices for this program. The working
// prescription and its intensity ceiling come from the original routine.
const profiles=[
  // For heavier strength work, provide both a light and moderate alternative.
  {ids:['pull','bodypull','assistpull'],kind:'strength',light:[5,6],moderate:[4,6]},
  {ids:['dip','assistdip'],kind:'strength',light:[8,10],moderate:[6,8]},
  {ids:['rdl','hipthrust'],kind:'strength',light:[8,10],moderate:[6,8]},
  {ids:['row'],kind:'strength',light:[10,12],moderate:[8,10]},
  {ids:['bench','latpulldown'],kind:'strength',light:[10,12],moderate:[8,10]},
  {ids:['legcurl'],kind:'strength',light:[12,15],moderate:[10,12]},
  {ids:['calf'],kind:'strength',light:15,moderate:15},

  {ids:['landpress','pullthrough','boxsq'],kind:'controlled',light:5,effort:[4,5]},
  {ids:['legext','abduct','adduct','back','crunch'],kind:'controlled',light:[8,10],effort:[4,5]},
  {ids:['tib'],kind:'controlled',light:[10,12],effort:[4,5]},
  {ids:['roll','bodysaw','side','pallof','drag'],kind:'control',light:[4,6],effort:[4,5]},
  {ids:['deadbug'],kind:'control',light:4,effort:4},
  {ids:['extrot','bandrotation','wrist','reverse'],kind:'accessory',light:[8,10],effort:[4,5]},
  {ids:['pron','sup'],kind:'accessory',light:6,effort:4},
  {ids:['bottom','standbottom','wind','standwind','single'],kind:'control',light:3,effort:4},
  {ids:['tgu','half'],kind:'control',light:1,effort:[3,4]},
  {ids:['airplane'],kind:'control',light:3,effort:3},
  {ids:['gtoh','trx','cablerotation','landmine'],kind:'control',light:4,effort:[4,5]},
  {ids:['swing'],kind:'power',light:5,effort:5},
  {ids:['oneswing','throw'],kind:'power',light:3,effort:5},
  {ids:['clean'],kind:'power',light:1,effort:[4,5]},
  {ids:['pogo','seatedjump','tantrum'],kind:'conditional'},
  {ids:['raise'],kind:'warmup',light:5,effort:3},
  {ids:['halo'],kind:'warmup',light:4,effort:3},
  {ids:['fore','hollow'],kind:'hold',light:10,effort:4},
  {ids:['march'],kind:'carry',light:15,effort:4},
  {ids:['bike'],kind:'cardio'},
  {ids:['warm'],kind:'warmupTime'}
];
const byId=new Map(profiles.flatMap(profile=>profile.ids.map(id=>[id,profile])));

const cues={
  strength:'중량이나 보조량을 조절해 마지막 반복에서 목표 RPE에 맞추세요. RPE 7은 약 3회, 8은 약 2회를 더 할 수 있는 정도입니다.',
  controlled:'가벼운 날은 중량을 낮추세요. 마지막 반복까지 같은 가동범위와 속도를 유지할 수 있는 무게를 고르세요.',
  control:'무중량이나 가벼운 부하로 연습하세요. 균형이나 몸통 정렬이 흐트러지면 세트를 마치세요.',
  accessory:'가벼운 저항으로 시작해 천천히 되돌리세요. 손목이나 팔꿈치에 통증이 느껴지면 멈추세요.',
  power:'속도와 자세가 일정한 반복만 세세요. 움직임이 눈에 띄게 느려지면 세트를 마치고 충분히 쉬세요.',
  warmup:'편하게 움직일 수 있는 무게와 범위로 어깨를 준비하세요.',
  hold:'안정된 자세로 호흡할 수 있는 시간까지 유지하세요. 다음 훈련에서 시간과 부하 중 한 가지만 조절하세요.',
  carry:'중량을 든 쪽의 시간을 재세요. 제자리걸음 중 몸통이 한쪽으로 기울면 세트를 마치세요.',
  cardio:'저항을 조절해 문장으로 대화할 수 있는 강도를 유지하세요.',
  warmupTime:'제자리 걷기와 발목·고관절 움직임을 편하게 이어가세요.'
};
const notes={
  pull:'맨몸으로 목표 횟수를 채우기 어려우면 보조 풀업으로 시작하세요.',
  bodypull:'반복 여유가 부족하면 밴드나 머신의 보조량을 늘리세요.',
  assistpull:'보조량을 늘리면 같은 횟수를 더 가볍게 수행할 수 있습니다.',
  assistdip:'보조량을 늘리면 같은 횟수를 더 가볍게 수행할 수 있습니다.',
  reverse:'처음에는 RPE 5–6 이내에서 손목을 천천히 펴세요. 일반적인 근육 피로와 통증을 구분하세요.',
  halo:'그룹 A는 방향마다 6회씩 2세트, 그룹 B는 방향마다 8회씩 1세트입니다.',
  fore:'낮은 플레이트에서 뒤꿈치를 띄운 기본형입니다. 앞발 지지와 높이가 유지되는 시간을 재세요.',
  tgu:'눕기부터 일어서기와 다시 눕기까지가 1회입니다. 첫 연습은 무중량으로 하세요.',
  pogo:'변형과 착지가 확인되기 전에는 5분간 발목·고관절 워밍업을 선택하세요.',
  seatedjump:'변형과 착지가 확인되기 전에는 5분간 발목·고관절 워밍업을 선택하세요.',
  tantrum:'밴드 고정점과 움직임을 확인한 경우의 예시입니다. 피로가 크면 생략하세요.'
};
function range(value){
  return Array.isArray(value) ? value : [value,value];
}
function level(key,label,effort,amount,sets){
  return {key,label,effort:range(effort),amount:range(amount),sets:range(sets),targetLoad:null};
}
function working(key,label,p){
  const amount=p.countType==='time'?[p.durationSec,p.durationMaxSec]:[p.repMin,p.repMax];
  return level(key,label,[p.rpeMin,p.rpeMax],amount,[p.setMin,p.setMax]);
}
export function intensityGuide(id,overrides={}){
  const profile=byId.get(id);
  if(!profile)return null;
  const doses=templateDosesFor(id),base=doses[0],kind=profile.kind;
  const levels=[];
  if(kind==='cardio' || kind==='warmupTime'){
    if(kind==='cardio'){
      const warmup=working('warmup','가벼운 워밍업',base);
      warmup.amount=[base.durationSec,doses.find(p=>p.blockId==='c-warm').durationSec];
      levels.push(warmup,working('cardio','지속 유산소',doses.find(p=>p.blockId==='c-cardio')));
    }else{
      levels.push(working('warmup','기본 워밍업',base),working('alternative','점프 대체 워밍업',doses.find(p=>p.blockId==='b-reactive')));
    }
  }else if(kind==='strength'){
    levels.push(level('light','낮은 강도',[5,6],profile.light,[1,2]),level('moderate','중간 강도',7,profile.moderate,2),
      level('heavy','높은 강도',base.rpeMax,[base.repMin,base.repMax],base.setMax));
  }else if(kind==='conditional'){
    levels.push(working('conditional','동작 확인 후',base));
  }else{
    levels.push(level('light',kind==='power'?'기술 연습':'낮은 강도',profile.effort,profile.light,1));
    const standard=working('standard',kind==='power'?'파워 훈련':'기본 강도',base);
    if(id==='halo'){
      const b=doses.find(p=>p.blockId==='b-halo');
      standard.amount=[base.repMin,b.repMax];
      standard.sets=[b.setMin,base.setMax];
    }
    levels.push(standard);
  }
  const duration=base.countType==='time';
  const unit=!duration?'회':['cardio','warmupTime'].includes(kind)?'분':'초';
  if(unit==='분') for(const row of levels)row.amount=row.amount.map(seconds=>seconds/60);
  return {levels:levels.map(row=>({...row,...overrides[id+'/'+row.key]})),unit,sideMode:base.sideMode,rest:base.restLabel,kind,
    title:'운동 강도별 추천 '+(!duration?'횟수':kind==='hold'?'유지 시간':'운동 시간'),
    cue:[cues[kind],notes[id]].filter(Boolean).join(' '),condition:gateMessages[id]||''};
}

export function amountLimits(unit){
  if(unit==='분')return {min:0.1,max:600,step:'any'};
  return {min:1,max:unit==='초'?36000:10000,step:1};
}

function validRange(pair,min,max,integer){
  return Array.isArray(pair) && pair.length===2 && pair.every(n=>Number.isFinite(n) && n>=min && n<=max && (!integer || Number.isInteger(n))) && pair[0]<=pair[1];
}

export function validateIntensityOverride(address,changes){
  const [id,key,...extra]=address.split('/');
  const guide=intensityGuide(id);
  const row=guide?.levels.find(r=>r.key===key);
  if(!row || extra.length || !changes || typeof changes!=='object' || Array.isArray(changes) ||
     Object.keys(changes).some(k=>!['amount','sets','effort','targetLoad'].includes(k))){
    throw new Error('운동과 강도 설정을 확인해 주세요.');
  }
  const limits=amountLimits(guide.unit);
  if('amount' in changes && !validRange(changes.amount,limits.min,limits.max,limits.step===1))
    throw new Error('횟수 또는 시간의 시작값과 끝값을 확인해 주세요.');
  if('sets' in changes && !validRange(changes.sets,1,100,true))
    throw new Error('세트 수는 1~100 사이에서 작은 값부터 입력해 주세요.');
  if('effort' in changes && !validRange(changes.effort,0,10,false))
    throw new Error('RPE는 0~10 사이에서 작은 값부터 입력해 주세요.');
  if('targetLoad' in changes && !validTargetLoad(changes.targetLoad))
    throw new Error('중량은 0~3000 사이로 입력하고 단위를 확인해 주세요.');
  return row;
}
