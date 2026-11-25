import {mediaById} from './media.js';
import {referenceBadge} from './exercise-notes.js';
import {routines,exerciseById} from './domain.js';
import {readStore,updatePrefs} from './athlete.js';
import {groupStyle,budgetSelect,availableBudget,studySrc} from './dashboard.js';
import {planSettings,todayPlan,persistPlan} from './planning.js';
import {icon,esc,modal,notify} from './ui.js';

import {programTabs,renderPersonalIndex,createGroupLink} from './group-browser.js';

import {editProgramLoad} from './program-loads.js';
import {targetLoadLabel} from './load-targets.js';

const types={warmup:'워밍업',straight:'일반 세트',choice:'택 1',superset:'슈퍼세트',circuit:'서킷',cardio:'유산소'};
export function renderProgram(root,ctx,id='A'){
 if(id==='mine'){renderPersonalIndex(root,readStore().customGroups||[]);return;}
 if(!Object.hasOwn(routines,id))id='A';
 const {prefs,exerciseNotes}=readStore(),style=groupStyle[id],state=planSettings(id);
 const plan=todayPlan(id,prefs);
 function refresh(){persistPlan(id);renderProgram(root,ctx,id);}
 root.innerHTML='<header class="page-lead program-lead"><div><div class="eyebrow"><i></i>TRAINING PROGRAM</div><h1>훈련 프로그램</h1><p>기본 그룹을 선택하거나 운동과 목표 중량을 직접 구성하세요.</p></div>'+createGroupLink()+'</header>'+programTabs(id)+
 '<section class="plan-head group-'+id+'"><div class="topography"></div><div><span class="group-tag">GROUP '+id+'</span><h2>'+esc(routines[id].nameEn)+'</h2><p>'+style.sub+'</p><div class="plan-meta"><span>'+icon('clock',16)+plan.plannedMinutes+'분</span><span>'+icon('signal',16)+'RPE '+style.rpe+'</span><span>'+icon('layers',16)+plan.blocks.length+'개 블록</span></div></div><button class="primary-btn" data-start>'+icon('play',14)+'훈련 시작하기</button></section>'+
 '<div class="plan-budget"><div><strong>운동 가능 시간</strong><small>기본 프로그램 '+routines[id].targetMinutes+'분</small></div>'+budgetSelect(availableBudget(prefs))+'</div>'+
 (plan.adjustments?.length?'<details class="adjustment"><summary>훈련량 조정 내역 · '+plan.adjustments.length+'건</summary><ul>'+plan.adjustments.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></details>':'')+
 '<div class="section-heading"><h2>세션 타임라인</h2><button class="soft-btn" data-edit-load>'+icon('dumbbell',15)+'목표 중량 설정</button></div><div class="timeline">'+plan.blocks.map((b,i)=>'<section class="time-block"><div class="time-rail"><strong>'+String(b.startMin).padStart(2,'0')+'</strong><span>'+String(b.endMin).padStart(2,'0')+'분</span></div><div class="time-body"><div class="time-header"><span class="type-label">'+esc(types[b.type]||b.type)+'</span><div class="block-actions">'+(b.options?.length?'<button data-options="'+i+'">'+icon('cycle',14)+'운동 선택</button>':'')+((b.type==='circuit'||b.type==='superset'||state.straightBlocks.includes(b.id))?'<button data-straight="'+b.id+'">'+(state.straightBlocks.includes(b.id)?'라운드로 복원':'일반 세트로')+'</button>':'')+'<button data-order="'+i+'" aria-label="'+esc(b.title)+' 순서 변경">'+icon('tune',15)+'</button></div></div>'+b.prescriptions.map((p,j)=>{
  const ex=exerciseById[p.exerciseId],img=studySrc(p.exerciseId)||mediaById[p.exerciseId]?.poster;
  const badge=referenceBadge(exerciseNotes[p.exerciseId],ex?.nameKo);
  return '<div class="rx-holder"><button class="rx-row" data-ex="'+i+','+j+'"><span class="rx-symbol">'+(img?'<img src="'+img+'" alt="">':icon(p.exerciseId==='skip'?'mountain':style.icon,23))+'</span><span class="rx-name"><strong>'+esc(p.choiceId==='skip'?'추가 워밍업 · 점프 생략':ex?.nameKo||'추가 발목·고관절 워밍업')+'</strong><small>'+esc(ex?.equipment||'맨몸')+' · '+esc(p.label)+(p.targetLoad?' · 목표 '+esc(targetLoadLabel(p.targetLoad)):'')+'</small></span><span class="rx-side"><b>'+esc(p.rpeLabel.toString().replace(/^RPE\s*/i,''))+' RPE</b><small>휴식 '+esc(p.restLabel)+'</small></span>'+icon('chev',15)+'</button>'+badge+'</div>';
 }).join('')+'</div></section>').join('')+'</div>';
 root.insertAdjacentHTML('beforeend','<details class="training-reference"><summary>강도와 진척 기준</summary><p>근력 RPE 7은 약 3회, 8은 약 2회 반복 여유를 뜻합니다. 파워는 속도와 동작 품질, 등척성은 자세와 유지시간, 사이클은 대화 가능한 호흡으로 조절하세요.</p><p>8주를 참고한다면 1~2주는 적응, 3~4주는 정상 훈련량, 5~7주는 회복을 확인하며 한 변수씩 진행하고 8주는 훈련량을 낮춰 평가합니다. 방문이 불규칙하면 달력보다 각 그룹을 실제 수행한 횟수를 기준으로 보세요.</p></details>');
 root.querySelector('[data-edit-load]').onclick=()=>editProgramLoad(plan,refresh);
 root.querySelector('[data-start]').onclick=()=>ctx.start(plan);
 root.querySelectorAll('[data-budget]').forEach(b=>b.onclick=()=>{try{updatePrefs({timeBudget:+b.dataset.budget});}catch(e){notify(e.message);return;}refresh();});
 root.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>{const [i,j]=b.dataset.ex.split(',').map(Number),p=plan.blocks[i].prescriptions[j];if(exerciseById[p.exerciseId])ctx.openExercise(p.exerciseId,p);else modal('추가 워밍업','<p>5분간 발목과 고관절을 편한 범위에서 움직입니다. 점프를 생략하는 기본 선택입니다.</p>');});
 root.querySelectorAll('[data-straight]').forEach(b=>b.onclick=()=>{const v=b.dataset.straight;state.straightBlocks=state.straightBlocks.includes(v)?state.straightBlocks.filter(x=>x!==v):[...state.straightBlocks,v];refresh();});
 root.querySelectorAll('[data-options]').forEach(b=>b.onclick=()=>{
  const block=plan.blocks[+b.dataset.options];
  modal(block.title||'운동 선택','<div class="option-list">'+block.options.map((o,i)=>'<button data-pick="'+i+'"><span><strong>'+esc(o.label)+'</strong><small>'+esc(o.purpose||'')+'</small></span>'+(o.id===block.selectedOptionId?icon('check'):icon('chev',15))+'</button>').join('')+'</div>',d=>{
   d.querySelectorAll('[data-pick]').forEach(bt=>bt.onclick=()=>{const o=block.options[+bt.dataset.pick];const apply=()=>{state.choices[block.id]=o.id;d.close();refresh();};
    if(o.gate&&!state.gates[o.gate]){
     modal('선택 조건 확인','<p>'+esc(o.gateMessage||'해당 운동의 기술과 부하를 감당할 수 있는지 확인하세요.')+'</p><label class="gate-check"><input type="checkbox" data-ack>조건을 확인했습니다.</label><button class="primary-btn wide" data-confirm disabled>이 운동 선택</button>',dlg=>{const btn=dlg.querySelector('[data-confirm]');dlg.querySelector('[data-ack]').onchange=e=>btn.disabled=!e.target.checked;btn.onclick=()=>{state.gates[o.gate]=true;apply();};});
    }else apply();
   });
  });
 });
 root.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{const i=+b.dataset.order;modal('블록 순서 변경','<p>기구 대기에 맞춰 조정하세요. 파워·기술 운동은 피로가 적은 초반에 배치하세요.</p><label class="field-label">이동할 위치<select data-position>'+plan.blocks.map((block,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+(j+1)+'. '+esc(block.title)+'</option>').join('')+'</select></label><button class="primary-btn wide" data-move>순서 적용</button>',d=>d.querySelector('[data-move]').onclick=()=>{const order=plan.blocks.map(bl=>bl.id);order.splice(+d.querySelector('[data-position]').value,0,order.splice(i,1)[0]);state.order=order;d.close();refresh();});});
}
