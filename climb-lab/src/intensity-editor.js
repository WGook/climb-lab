import {readStore,saveIntensityLevel} from './athlete.js';
import {amountLimits,intensityGuide} from './data/intensity.js';
import {exerciseById} from './domain.js';
import {targetLoadLabel} from './load-targets.js';
import {esc,icon,modal,notify} from './ui.js';

const formatRange=([min,max])=>min===max?String(min):min+'–'+max;
const sides={bilateral:'',perSide:' · 한쪽당',perDirection:' · 방향마다',alternatingTotal:' · 양쪽 합계'};
function rangeFields(name,label,{min,max,step}){
  const field=(end,required)=>'<input type="number" name="'+name+end+'" aria-label="'+label+' '+(required?'시작값':'끝값')+
    '" min="'+min+'" max="'+max+'" step="'+step+'" inputmode="'+(step===1?'numeric':'decimal')+'" '+
    (required?'required':'placeholder="선택"')+'>';
  return '<fieldset><legend>'+label+'</legend><div class="intensity-pair">'+field('Min',true)+'<span aria-hidden="true">–</span>'+field('Max',false)+'</div></fieldset>';
}

function openEditor(id,guide,key,previous,refresh){
  const base=intensityGuide(id).levels.find(l=>l.key===key);
  const row=guide.levels.find(l=>l.key===key);
  const title=exerciseById[id].nameKo+' · '+row.label;
  modal(title,'<form class="intensity-form"><p>한 값만 정할 때는 끝값을 비워 두세요.</p>'+
    '<div class="intensity-fields">'+rangeFields('amount','세트당 '+(guide.unit==='회'?'횟수':'시간')+' ('+guide.unit+')',amountLimits(guide.unit))+
    rangeFields('sets','세트 수',{min:1,max:100,step:1})+
    rangeFields('effort','목표 RPE',{min:0,max:10,step:'any'})+
    '<fieldset><legend>목표 중량</legend><div class="intensity-weight"><input aria-label="목표 중량" name="weight" type="number" min="0" max="3000" step="any" inputmode="decimal" placeholder="미지정">'+
    '<select aria-label="중량 단위" name="unit"><option>kg</option><option>lb</option></select></div></fieldset></div>'+
    '<label class="field-label">중량 종류<select name="loadType"><option value="external">기구 중량</option><option value="added">가중</option><option value="assisted">보조 중량</option><option value="bodyweight">맨몸</option></select></label>'+
    '<small>'+esc(exerciseById[id].loadBasis)+'</small>'+
    '<p class="intensity-error" role="alert"></p><div class="intensity-actions"><button class="soft-btn" type="button" data-default>기본값 불러오기</button>'+
    '<button class="primary-btn" type="submit">내 설정 저장</button></div></form>',dialog=>{
    const form=dialog.querySelector('form'),fields=form.elements;
    const error=form.querySelector('[role=alert]');
    function toggleWeight(){
      const body=fields.loadType.value==='bodyweight';
      fields.weight.disabled=fields.unit.disabled=body;
      fields.weight.required=['added','assisted'].includes(fields.loadType.value);
    }
    function fill(values){
      for(const name of ['amount','sets','effort']){
        const [lo,hi]=values[name];
        fields[name+'Min'].value=lo;
        fields[name+'Max'].value=lo===hi?'':hi;
      }
      fields.loadType.value=values.targetLoad?.type||'external';
      fields.weight.value=values.targetLoad?.value??'';
      fields.unit.value=values.targetLoad?.unit||readStore().prefs.loadUnit;
      toggleWeight();error.textContent='';
    }
    fill(row);
    fields.loadType.onchange=toggleWeight;
    form.querySelector('[data-default]').onclick=()=>fill(base);
    form.onsubmit=event=>{
      event.preventDefault();
      const values={};
      for(const name of ['amount','sets','effort']){
        const min=fields[name+'Min'].valueAsNumber,max=fields[name+'Max'];
        values[name]=[min,max.value===''?min:max.valueAsNumber];
        if(values[name][1]<min){
          error.textContent='끝값은 시작값과 같거나 커야 합니다.';max.focus();return;
        }
      }
      const type=fields.loadType.value,unit=fields.unit.value;
      values.targetLoad=type==='bodyweight'?{type,unit,value:null}:
        fields.weight.value===''?null:{type,unit,value:fields.weight.valueAsNumber};
      try{saveIntensityLevel(id,key,values,previous);}catch(e){error.textContent=e.message;return;}
      dialog.close();refresh(key);notify('이 운동의 강도 설정을 저장했습니다.');
    };
  });
}

export function mountIntensityPanel(panel,id,compact){
  function draw(focusKey){
    const overrides=readStore().intensityOverrides;
    const guide=intensityGuide(id,overrides);
    const amount=guide.unit==='회'?'횟수':guide.kind==='hold'?'유지 시간':'시간';
    const effort=['strength','controlled','accessory'].includes(guide.kind)?'목표 RPE':'체감 RPE';
    const rows=guide.levels.map(l=>{
      const personal=Object.hasOwn(overrides,id+'/'+l.key);
      return '<tr><th scope="row"><button type="button" class="intensity-edit" data-level="'+l.key+'" aria-label="'+
        esc(l.label)+' '+(personal?'내 설정':'기본값')+' 편집">'+icon('edit',13)+'<span>'+esc(l.label)+
        (personal?'<small>내 설정</small>':'')+'</span></button></th><td>'+formatRange(l.effort)+'</td><td>'+
        esc(targetLoadLabel(l.targetLoad))+'</td><td><strong>'+formatRange(l.amount)+guide.unit+'</strong></td><td>'+formatRange(l.sets)+'</td></tr>';
    }).join('');
    panel.innerHTML=(compact?'<summary>'+guide.title+'</summary>':'<h3>'+guide.title+'</h3>')+
      (guide.condition?'<p class="intensity-condition">'+esc(guide.condition)+'</p>':'')+
      '<table class="intensity-table"><caption>강도를 눌러 편집 · 한 세트 기준'+sides[guide.sideMode]+'</caption><thead><tr><th scope="col">강도</th>'+
      '<th scope="col">'+effort+'</th><th scope="col">중량</th><th scope="col">'+amount+'</th><th scope="col">세트 수</th></tr></thead><tbody>'+rows+'</tbody></table>'+
      '<div class="meta-row"><span>휴식</span><strong>'+esc(guide.rest)+'</strong></div><p>'+esc(guide.cue)+'</p>';
    panel.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{
      const key=b.dataset.level;
      openEditor(id,guide,key,overrides[id+'/'+key]??null,draw);
    });
    if(focusKey)panel.querySelector('[data-level="'+focusKey+'"]').focus({preventScroll:true});
  }
  draw();
}
