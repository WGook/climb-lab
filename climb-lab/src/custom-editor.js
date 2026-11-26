import { exerciseById, exercises, variants, gateMessages, searchExercises } from './domain.js';
import { buildCustomPlan, customModeLabels } from './custom-domain.js';
import { readStore, saveCustomGroup, deleteCustomGroup } from './athlete.js';
import { esc, icon, modal, notify } from './ui.js';
import { targetLoadLabel } from './load-targets.js';
import { intensityGuide } from './data/intensity.js';

const sideLabels = {
  bilateral: '양측 함께',
  perSide: '좌우 각각',
  perDirection: '방향별',
  alternatingTotal: '좌우 교대 합계'
};
const loadLabels = { '': '지정 안 함', external: '기구 중량', added: '가중', assisted: '보조 중량', bodyweight: '맨몸' };
const blockHints = {
  reps: '각 운동의 세트를 마친 뒤 다음 운동으로 이동합니다.',
  time: '설정한 시간만큼 수행하고 세트 사이에 쉽니다.',
  superset: '두 운동 이상을 연달아 수행하고 한 라운드가 끝나면 쉽니다.',
  circuit: '운동을 순서대로 한 바퀴씩 반복합니다.',
  wod: '정한 라운드를 마치는 데 걸린 시간을 기록합니다. 휴식도 기록 시간에 포함됩니다.'
};
const draftPrefix = 'clab.custom-draft.';
const timedExercises = new Set(['bike','warm','fore','hollow','march']);
const uid = prefix => prefix + '-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));
const copy = value => JSON.parse(JSON.stringify(value));
const listOfGroups = () => readStore().customGroups || [];
const roundBased = mode => ['superset', 'circuit', 'wod'].includes(mode);
const capLabel = block => block.mode === 'wod' && block.timeCapSec ? ' · 타임캡 ' + block.timeCapSec + '초' : '';

function optionList(values, selected) {
  return Object.entries(values).map(([value, label]) =>
    '<option value="' + esc(value) + '"' + (value === selected ? ' selected' : '') + '>' + esc(label) + '</option>'
  ).join('');
}

function defaultBlock(mode = 'reps') {
  return { id: uid('b'), mode, rounds: 1, restSec: mode === 'wod' ? 0 : 60, timeCapSec: null, exercises: [] };
}
function newExercise(id, mode) {
  const exercise = exerciseById[id];
  const timed = mode === 'time' || (roundBased(mode) && timedExercises.has(id));
  const general = exercise.generalPrescription || '';
  const suggestedCount = /×(\d+)/.exec(general)?.[1];
  const sideMode = general.includes('/방향') ? 'perDirection' : general.includes('/측') ? 'perSide' : id === 'tantrum' ? 'alternatingTotal' : 'bilateral';
  return {
    exerciseId: id, countType: timed ? 'time' : 'rep',
    reps: timed ? null : (/초|분/.test(general) ? 5 : Number(suggestedCount || 5)),
    durationSec: timed ? 30 : null, sideMode, rpe: null, targetLoad: null, safetyAcknowledged: false
  };
}
function changeCount(ex, type) {
  if (ex.countType === type) return;
  ex.countType = type;
  ex.reps = type === 'rep' ? 5 : null;
  ex.durationSec = type === 'time' ? 30 : null;
}
function numericField(label, scope, name, value, min, max, options = {}) {
  const step = options.decimal ? 'any' : '1';
  return '<label class="cg-field"><span>' + esc(label) + '</span><input type="number" inputmode="' +
    (options.decimal ? 'decimal' : 'numeric') + '" data-' + scope + '-field="' + name +
    '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + esc(value) +
    '" ' + (options.optional ? 'placeholder="선택"' : 'required') + '></label>';
}
function selectField(label, attr, values, value) {
  return '<label class="cg-field"><span>' + esc(label) + '</span><select ' + attr + '>' + optionList(values, value) + '</select></label>';
}
function orderButtons(kind, index, total, name) {
  return '<div class="cg-order"><button type="button" data-order-' + kind + '="-1" aria-label="' + esc(name) + ' 위로 이동" ' +
    (index === 0 ? 'disabled' : '') + '>↑</button><button type="button" data-order-' + kind + '="1" aria-label="' +
    esc(name) + ' 아래로 이동" ' + (index + 1 === total ? 'disabled' : '') + '>↓</button><button type="button" class="cg-remove" data-remove-' +
    kind + ' aria-label="' + esc(name) + ' 삭제">' + icon('close', 15) + '</button></div>';
}
function showExercise(ex, index, block, savedGuides) {
  const info = exerciseById[ex.exerciseId];
  const target = ex.targetLoad;
  const isTime = ex.countType === 'time';
  const inputFields = [
    ...(roundBased(block.mode) ? [selectField('수행 기준', 'data-ex-field="countType"', {rep:'횟수', time:'시간'}, ex.countType)] : []),
    isTime ? numericField('수행 시간 (초)', 'ex', 'durationSec', ex.durationSec, 1, 36000) :
      numericField('반복 횟수', 'ex', 'reps', ex.reps, 1, 10000),
    selectField('횟수 · 시간 집계', 'data-ex-field="sideMode"', sideLabels, ex.sideMode),
    numericField('목표 RPE', 'ex', 'rpe', ex.rpe, 0, 10, {optional:true, decimal:true}),
    selectField('목표 중량 종류', 'data-ex-field="loadType"', loadLabels, target?.type || '')
  ];
  if (target && target.type !== 'bodyweight') {
    inputFields.push(numericField('목표 중량', 'ex', 'loadValue', target.value, 0, 3000, {decimal:true}));
    inputFields.push(selectField('중량 단위', 'data-ex-field="loadUnit"', { kg:'kg', lb:'lb' }, target.unit));
  }
  const gate = gateMessages[ex.exerciseId];
  return '<section class="cg-exercise" data-ex-index="' + index + '"><div class="cg-row-heading"><div><strong>' +
    esc(info.nameKo) + '</strong><small>' + esc(info.nameEn) + ' · ' + esc(info.equipment) + '</small></div>' +
    orderButtons('exercise', index, block.exercises.length, info.nameKo) + '</div><div class="cg-fields">' + inputFields.join('') +
    '</div>' + (target && target.type !== 'bodyweight' ? '<small class="cg-load-basis">' + esc(info.loadBasis) + '</small>' : '') +
    (savedGuides.has(ex.exerciseId) && (roundBased(block.mode) || (block.mode==='time')===timedExercises.has(ex.exerciseId))?
      '<button class="soft-btn" type="button" data-use-level>'+icon('book',15)+'내 강도 설정 불러오기</button>':'')+
    (gate ? '<label class="cg-gate"><input type="checkbox" data-ex-field="safetyAcknowledged" ' + (ex.safetyAcknowledged?'checked ':'') +
      'required><span>' + esc(gate) + ' 선택 조건을 확인했습니다.</span></label>' : '') + '</section>';
}
function showBlock(block, i, count, savedGuides) {
  const group = roundBased(block.mode);
  return '<section class="cg-block" data-block-index="' + i + '"><div class="cg-block-head"><div class="cg-block-title"><span>' +
    icon(group ? 'cycle' : block.mode === 'time' ? 'clock' : 'dumbbell',18) + '</span><h3>블록 ' + (i+1) + '</h3></div>' +
    orderButtons('block',i,count,'블록 ' + (i+1)) + '</div><div class="cg-block-settings">' +
    selectField('진행 방식','data-block-mode',customModeLabels,block.mode) +
    numericField(group?'라운드 수':'세트 수','block','rounds',block.rounds,1,100) +
    numericField(group?'라운드 후 휴식 (초)':'세트 간 휴식 (초)','block','restSec',block.restSec,0,3600) +
    (block.mode==='wod'?numericField('타임캡 (초)','block','timeCapSec',block.timeCapSec,1,36000,{optional:true}):'')+
    '</div><p class="cg-block-hint">' + blockHints[block.mode] + '</p><div class="cg-exercises">' +
    block.exercises.map((ex, pos)=>showExercise(ex,pos,block,savedGuides)).join('') + '</div><button class="cg-add-exercise" type="button" data-add-exercise>' +
    icon('library',16) + ' 운동 선택</button></section>';
}
function picker(onPick) {
  const dialog = modal('운동 선택',
    '<label class="cg-search">' + icon('search',18) + '<input type="search" data-search-exercises aria-label="운동 검색" placeholder="운동명, 별칭, 장비 검색" autocomplete="off"></label>' +
    '<div class="cg-search-options"><p class="cg-search-count" role="status"></p><label><input type="checkbox" data-include-variants>대체 운동 포함</label></div><div class="cg-picker-list"></div>');
  const input = dialog.querySelector('[data-search-exercises]');
  const includeVariants = dialog.querySelector('[data-include-variants]');
  const draw = () => {
    const found = searchExercises(input.value, includeVariants.checked ? [...exercises, ...variants] : exercises);
    dialog.querySelector('.cg-search-count').textContent = found.length ? '운동 ' + found.length + '개' : '검색 결과가 없습니다. 다른 이름이나 장비로 검색하세요.';
    dialog.querySelector('.cg-picker-list').innerHTML = found.map(ex =>
      '<button type="button" data-pick-exercise="' + esc(ex.id) + '"><span><strong>' + esc(ex.nameKo) +
      '</strong><small>' + esc(ex.nameEn) + ' · ' + esc(ex.equipment) + '</small></span>' + icon('chev',15) + '</button>').join('');
  };
  input.oninput = draw;
  includeVariants.onchange = draw;
  dialog.querySelector('.cg-picker-list').onclick = event => {
    const pick = event.target.closest('[data-pick-exercise]');
    if (pick) { dialog.close(); onPick(pick.dataset.pickExercise); }
  };
  draw();
  input.focus();
}
function move(items, pos, direction) {
  const destination = pos + direction;
  if (destination < 0 || destination >= items.length) return;
  [items[pos],items[destination]] = [items[destination],items[pos]];
}
function forgetDraft(key) {
  try { sessionStorage.removeItem(key); } catch { /* the saved group is independent of the tab draft */ }
}
function readDraft(key, group) {
  try {
    const draft=JSON.parse(sessionStorage.getItem(key));
    if(draft && (group==null || draft.id===group.id && draft.revision===group.revision) &&
      typeof draft.name==='string' && Array.isArray(draft.blocks) &&
      draft.blocks.every(b=>b && Object.hasOwn(blockHints,b.mode) && Array.isArray(b.exercises) &&
        b.exercises.every(ex=>Object.hasOwn(exerciseById,ex.exerciseId)))) return draft;
  } catch { /* an unreadable draft leaves the saved routine available */ }
  return null;
}
function confirmation(title, text, action, onConfirm) {
  modal(title,'<p>' + esc(text) + '</p><div class="cg-dialog-actions"><button class="soft-btn" data-cancel>취소</button>' +
    '<button class="primary-btn" data-confirm-custom>' + esc(action) + '</button></div>', dlg=>{
    dlg.querySelector('[data-cancel]').onclick=()=>dlg.close();
    dlg.querySelector('[data-confirm-custom]').onclick=()=>{dlg.close();onConfirm();};
  });
}
function editor(root, ctx, group) {
  const overrides=readStore().intensityOverrides;
  const savedGuides=new Set(Object.keys(overrides).map(key=>key.split('/')[0]));
  const key=draftPrefix+(group?.id||'new');
  const recovered=readDraft(key,group);
  const draft=recovered || (group ? copy(group) : {id:uid('custom'),name:'',blocks:[defaultBlock()]});
  let dirty=!!recovered;
  let draftStored=true;
  function preserve() {
    dirty=true;
    try { sessionStorage.setItem(key,JSON.stringify(draft)); }
    catch { draftStored=false; }
    const status=root.querySelector('[data-draft-status]');
    if(status)status.textContent=draftStored ? '이 탭에 임시 저장됨' : '현재 화면에서 편집 중';
  }
  const imported=exerciseById[ctx.addExerciseId];
  function addFromLibrary(){
    if(!imported)return;
    const mode=timedExercises.has(imported.id)?'time':'reps';
    const add=block=>{
      if(!block){block=defaultBlock(mode);draft.blocks.push(block);}
      block.exercises.push(newExercise(imported.id,block.mode));preserve();draw();
    };
    if(!recovered && !group){
      draft.blocks[0].mode=mode;add(draft.blocks[0]);return;
    }
    const targets=draft.blocks.map((b,i)=>'<button type="button" data-library-block="'+i+'" '+(b.exercises.length>=49?'disabled':'')+'><span><strong>블록 '+(i+1)+' · '+esc(customModeLabels[b.mode])+'</strong><small>'+
      esc(b.exercises.map(ex=>exerciseById[ex.exerciseId].nameKo).join(' · ')||'운동 없음')+'</small></span>'+icon('chev',15)+'</button>').join('');
    modal('운동을 넣을 블록 선택','<p>'+esc(imported.nameKo)+'</p><div class="option-list cg-destinations">'+targets+
      (draft.blocks.length<50?'<button type="button" data-library-block="new"><strong>새 블록에 추가</strong>'+icon('plus',15)+'</button>':'')+'</div>',dlg=>{
      dlg.querySelectorAll('[data-library-block]').forEach(button=>button.onclick=()=>{
        dlg.close();add(button.dataset.libraryBlock==='new'?null:draft.blocks[Number(button.dataset.libraryBlock)]);
      });
    });
  }
  function draw() {
    root.innerHTML='<div class="cg-editor"><a class="back-link" href="'+(group?'#custom/'+esc(group.id):'#program/mine')+'">' +
      icon('back',15)+(group?'그룹 상세':'내 그룹')+'</a><header class="page-lead"><div class="eyebrow"><i></i>PERSONAL PROGRAM</div><h1>' +
      (group?'그룹 편집':'새 그룹 만들기')+'</h1><p>운동과 진행 방식을 블록별로 구성하세요.</p></header>' +
      '<form data-custom-form><label class="cg-name cg-field"><span>그룹 이름</span><input name="groupName" maxlength="80" required ' +
      'placeholder="예: 주말 파워 훈련" value="'+esc(draft.name)+'"></label><div class="section-heading cg-heading"><h2>훈련 구성</h2><span>' +
      draft.blocks.length+'개 블록</span></div><div class="cg-blocks">'+draft.blocks.map((b,index)=>showBlock(b,index,draft.blocks.length,savedGuides)).join('')+
      '</div><button type="button" class="soft-btn cg-add-block" data-add-block>'+icon('layers',16)+' 블록 추가</button>' +
      '<div class="cg-footer"><span data-draft-status aria-live="polite">'+(dirty?(draftStored?'이 탭에 임시 저장됨':'현재 화면에서 편집 중'):'')+
      '</span><button type="button" class="soft-btn" data-discard>취소</button><button class="primary-btn" data-save-custom type="submit">'+
      icon('check',16)+'그룹 저장</button></div><div role="alert" class="cg-error" data-custom-error></div></form></div>';
  }
  function change(event) {
    const el=event.target;
    if(el.name==='groupName') {draft.name=el.value;preserve();return;}
    const bEl=el.closest('[data-block-index]');
    if(!bEl)return;
    const block=draft.blocks[Number(bEl.dataset.blockIndex)];
    const exEl=el.closest('[data-ex-index]');
    const ex=exEl?block.exercises[Number(exEl.dataset.exIndex)]:null;
    const numeric=el.type==='number'?(el.value===''?null:el.valueAsNumber):null;
    let redraw=false;
    if(el.hasAttribute('data-block-mode')){
      block.mode=el.value;
      if(!roundBased(el.value))block.exercises.forEach(item=>changeCount(item,el.value==='time'?'time':'rep'));
      if(el.value!=='wod')block.timeCapSec=null;
      redraw=true;
    } else if(el.dataset.blockField){ block[el.dataset.blockField]=numeric; }
    else if(ex && el.dataset.exField){
      const field=el.dataset.exField;
      if(field==='countType'){changeCount(ex,el.value);redraw=true;}
      else if(field==='loadType'){
        ex.targetLoad=el.value ? {type:el.value,unit:ex.targetLoad?.unit||readStore().prefs.loadUnit||'kg',
          value:el.value==='bodyweight'?null:ex.targetLoad?.value??null} : null;
        redraw=true;
      } else if(field==='loadUnit'){ex.targetLoad.unit=el.value;}
      else if(field==='loadValue'){ex.targetLoad.value=numeric;}
      else ex[field]=el.type==='checkbox'?el.checked:el.type==='number'?numeric:el.value;
    } else return;
    preserve();
    if(redraw){
      const index=bEl.dataset.blockIndex;
      const exIndex=exEl?.dataset.exIndex;
      const selector=el.hasAttribute('data-block-mode')?'[data-block-mode]':'[data-ex-index="'+exIndex+'"] [data-ex-field="'+el.dataset.exField+'"]';
      draw();root.querySelector('[data-block-index="'+index+'"] '+selector)?.focus({preventScroll:true});
    }
  }
  function click(event) {
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-discard')){
      const exit=()=>{forgetDraft(key);ctx.navigate(group?'custom/'+group.id:'program/mine');};
      if(dirty)confirmation('편집을 취소할까요?','이번 편집에서 변경한 내용을 버립니다.','변경 내용 버리기',exit);else exit();
      return;
    }
    if(button.hasAttribute('data-add-block')){
      if(draft.blocks.length>=50){notify('블록은 최대 50개까지 구성할 수 있습니다.');return;}
      draft.blocks.push(defaultBlock());preserve();draw();
      root.querySelector('[data-block-index="'+(draft.blocks.length-1)+'"] [data-block-mode]').focus();
      return;
    }
    const blockIndex=button.closest('[data-block-index]')?.dataset.blockIndex;
    if(blockIndex===undefined)return;
    const bi=Number(blockIndex),block=draft.blocks[bi];
    const rowIndex=button.closest('[data-ex-index]')?.dataset.exIndex;
    const ei=rowIndex===undefined?-1:Number(rowIndex);
    if(button.hasAttribute('data-use-level')){
      const ex=block.exercises[ei],guide=intensityGuide(ex.exerciseId,overrides);
      const levels=guide.levels.filter(row=>Object.hasOwn(overrides,ex.exerciseId+'/'+row.key));
      const single=block.exercises.length===1 && !roundBased(block.mode);
      modal('내 강도 설정 불러오기','<p>'+esc(exerciseById[ex.exerciseId].nameKo)+' · 범위는 시작값으로 채웁니다.'+
        (single?'':' 세트와 라운드 수는 블록에서 정합니다.')+'</p><div class="option-list">'+levels.map((row,i)=>
        '<button type="button" data-copy-tier="'+i+'"><span><strong>'+esc(row.label)+'</strong><small>'+row.amount[0]+guide.unit+
        (single?' × '+row.sets[0]+'세트':'')+' · RPE '+row.effort[0]+' · '+esc(targetLoadLabel(row.targetLoad))+'</small></span>'+icon('chev',14)+'</button>').join('')+'</div>',dialog=>{
        dialog.querySelectorAll('[data-copy-tier]').forEach(b=>b.onclick=()=>{
          const row=levels[Number(b.dataset.copyTier)],timed=guide.unit!=='회';
          ex.countType=timed?'time':'rep';ex.reps=timed?null:row.amount[0];
          ex.durationSec=timed?Math.round(row.amount[0]*(guide.unit==='분'?60:1)):null;
          ex.sideMode=guide.sideMode;ex.rpe=row.effort[0];ex.targetLoad=copy(row.targetLoad);
          if(single)block.rounds=row.sets[0];
          dialog.close();preserve();draw();
          root.querySelector('[data-block-index="'+bi+'"] [data-ex-index="'+ei+'"] [data-use-level]').focus({preventScroll:true});
        });
      });
      return;
    }
    if(button.hasAttribute('data-add-exercise')){
      if(block.exercises.length>=49){notify('한 블록에는 최대 49개 운동을 추가할 수 있습니다.');return;}
      picker(id=>{block.exercises.push(newExercise(id,block.mode));preserve();draw();
        root.querySelector('[data-block-index="'+bi+'"] [data-ex-index="'+(block.exercises.length-1)+'"] input')?.focus({preventScroll:true});});
      return;
    }
    if(button.hasAttribute('data-order-block'))move(draft.blocks,bi,Number(button.dataset.orderBlock));
    else if(button.hasAttribute('data-order-exercise'))move(block.exercises,ei,Number(button.dataset.orderExercise));
    else if(button.hasAttribute('data-remove-exercise'))block.exercises.splice(ei,1);
    else if(button.hasAttribute('data-remove-block')){
      const remove=()=>{draft.blocks.splice(bi,1);preserve();draw();};
      if(block.exercises.length)confirmation('블록을 삭제할까요?','이 블록에 담긴 운동도 함께 제거합니다.','블록 삭제',remove);
      else remove();
      return;
    } else return;
    preserve();draw();
  }
  function submit(event) {
    event.preventDefault();
    try {
      const saved=saveCustomGroup({...draft,name:draft.name.trim()});
      forgetDraft(key);notify('내 그룹에 저장했습니다.');ctx.navigate('custom/'+saved.id);
    } catch(error) {
      const status=root.querySelector('[data-custom-error]');status.textContent=error.message;status.scrollIntoView({block:'nearest'});
    }
  }
  const input = e=>{if(e.target.matches('input:not([type="checkbox"])'))change(e);};
  const select = e=>{if(e.target.matches('select,input[type="checkbox"]'))change(e);};
  draw();
  root.addEventListener('input',input);root.addEventListener('change',select);
  root.addEventListener('click',click);root.addEventListener('submit',submit);
  addFromLibrary();
  return ()=>{root.removeEventListener('input',input);root.removeEventListener('change',select);root.removeEventListener('click',click);root.removeEventListener('submit',submit);};
}

function groupDetail(root,ctx,group) {
  const plan=buildCustomPlan(group);
  const exerciseCount=group.blocks.reduce((total,b)=>total+b.exercises.length,0);
  root.innerHTML='<div class="cg-detail"><a class="back-link" href="#program/mine">'+icon('back',15)+'내 그룹</a>' +
    '<header class="page-lead"><div class="eyebrow"><i></i>PERSONAL PROGRAM</div><h1>'+esc(group.name)+'</h1></header>' +
    '<section class="cg-overview"><div class="cg-stats"><span>'+icon('clock',18)+'예상 '+plan.plannedMinutes+'분</span><span>'+
    icon('layers',18)+group.blocks.length+'개 블록</span><span>'+icon('dumbbell',18)+exerciseCount+'개 운동</span></div>' +
    '<button type="button" class="primary-btn" data-custom-start>'+icon('play',14)+'훈련 시작하기</button></section>' +
    '<div class="section-heading cg-heading"><h2>훈련 구성</h2><a class="soft-btn" data-custom-edit href="#custom/edit/'+esc(group.id)+'">'+icon('tune',15)+'편집</a></div>'+
    group.blocks.map((block,bi)=>{
      const round=roundBased(block.mode);
      const units=block.rounds+(round?'라운드':'세트');
      return '<section class="cg-plan-block"><header><div><span class="cg-plan-type">'+esc(customModeLabels[block.mode])+
        '</span><h3>블록 '+(bi+1)+'</h3></div><span>'+units+' · '+(round?'라운드 후':'세트 간')+' 휴식 '+block.restSec+'초'+capLabel(block)+'</span></header>' +
        block.exercises.map((ex,ei)=>{
          const info=exerciseById[ex.exerciseId];
          const amount=ex.countType==='time'?ex.durationSec+'초':ex.reps+'회';
          return '<button type="button" class="cg-plan-row" data-detail-ex="'+bi+','+ei+'"><span><strong>'+esc(info.nameKo)+
            '</strong><small>'+esc(info.equipment)+' · '+amount+(ex.sideMode==='bilateral'?'':' · '+esc(sideLabels[ex.sideMode]))+'</small></span><span class="cg-plan-values">' +
            '<b>목표 중량 '+esc(targetLoadLabel(ex.targetLoad))+'</b><small>목표 RPE '+(ex.rpe==null?'미지정':esc(ex.rpe))+'</small></span>'+icon('chev',14)+'</button>';
        }).join('')+'</section>';
    }).join('')+'<div class="cg-detail-end"><button type="button" class="soft-btn cg-delete" data-custom-delete>그룹 삭제</button></div></div>';
  root.querySelector('[data-custom-start]').onclick=()=>ctx.start(plan);
  root.querySelectorAll('[data-detail-ex]').forEach(b=>b.onclick=()=>{
    const [bi,ei]=b.dataset.detailEx.split(',').map(Number);
    const rx=plan.blocks[bi].prescriptions[ei];
    ctx.openExercise(rx.exerciseId,rx);
  });
  root.querySelector('[data-custom-delete]').onclick=()=>confirmation(
    '그룹을 삭제할까요?',group.name+' 그룹을 내 그룹 목록에서 삭제합니다. 수행한 세션은 기록에서 계속 확인할 수 있습니다.',
    '그룹 삭제',()=>{
      try{deleteCustomGroup(group.id);forgetDraft(draftPrefix+group.id);notify('그룹을 삭제했습니다.');ctx.navigate('program/mine');}
      catch(error){notify(error.message);}
    });
}
export function renderCustom(root,ctx,arg) {
  if(arg==='new')return editor(root,ctx,null);
  const editing=arg?.startsWith('edit/');
  const id=editing?arg.slice(5):arg;
  const group=listOfGroups().find(g=>g.id===id);
  if(!group){
    root.innerHTML='<div class="empty-panel"><h2>그룹을 찾을 수 없습니다</h2><p>이 기기에 저장된 그룹을 확인하세요.</p><a class="soft-btn" href="#program/mine">내 그룹으로</a></div>';
    return;
  }
  return editing?editor(root,ctx,group):groupDetail(root,ctx,group);
}
