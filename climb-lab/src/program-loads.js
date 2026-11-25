import {exerciseById} from './domain.js';
import {validTargetLoad} from './custom-domain.js';
import {readStore,updatePrefs} from './athlete.js';
import {programLoadKey,targetLoadLabel} from './load-targets.js';
import {esc,modal,notify} from './ui.js';

export function editProgramLoad(plan,onSaved){
  const choices=plan.blocks.flatMap(block=>block.prescriptions.map(p=>({p,title:block.title})));
  const options=choices.map(({p,title},i)=>'<option value="'+i+'">'+esc(exerciseById[p.exerciseId].nameKo)+' · '+esc(title)+'</option>').join('');
  modal('목표 중량 설정',
    '<form class="program-load-form"><label class="field-label">운동<select name="targetExercise">'+options+'</select></label>'+
    '<label class="field-label">중량 종류<select name="targetType"><option value="">미지정</option><option value="external">외부 중량</option><option value="added">가중</option><option value="assisted">보조</option><option value="bodyweight">맨몸</option></select></label>'+
    '<div class="program-load-fields"><label class="field-label">목표 중량<input type="number" name="weight" min="0" max="3000" step="any" inputmode="decimal"></label><label class="field-label">단위<select name="unit"><option>kg</option><option>lb</option></select></label></div>'+
    '<small data-load-basis></small><button class="primary-btn wide" type="submit">목표 저장</button></form>',dialog=>{
      const form=dialog.querySelector('form');
      const {targetExercise,targetType,weight,unit}=form.elements;
      const controls=form.querySelector('.program-load-fields');
      function toggle(){
        const weighted=['external','added','assisted'].includes(targetType.value);
        controls.hidden=!weighted;weight.required=weighted;weight.disabled=!weighted;unit.disabled=!weighted;
      }
      function choose(){
        const p=choices[Number(targetExercise.value)].p,current=p.targetLoad;
        targetType.value=current?.type||'';weight.value=current?.value??'';unit.value=current?.unit||readStore().prefs.loadUnit;
        form.querySelector('[data-load-basis]').textContent=exerciseById[p.exerciseId].loadBasis||'';
        toggle();
      }
      targetExercise.onchange=choose;targetType.onchange=toggle;choose();
      form.onsubmit=event=>{
        event.preventDefault();
        const p=choices[Number(targetExercise.value)].p;
        const load=targetType.value?{type:targetType.value,value:targetType.value==='bodyweight'?null:Number(weight.value),unit:unit.value}:null;
        if(!validTargetLoad(load)){notify('목표 중량과 단위를 확인하세요.');return;}
        const saved={...readStore().prefs.programLoads};
        if(load)saved[programLoadKey(p)]=load;else delete saved[programLoadKey(p)];
        try{updatePrefs({programLoads:saved});}catch(e){notify(e.message);return;}
        dialog.close();onSaved();notify(exerciseById[p.exerciseId].nameKo+' · 목표 중량 '+targetLoadLabel(load));
      };
    });
}
