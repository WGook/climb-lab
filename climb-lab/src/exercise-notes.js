import {readStore,saveExerciseNote} from './athlete.js';
import {exerciseById} from './domain.js';
import {esc,icon,modal,notify} from './ui.js';

export function referenceBadge(entry,name){
  if(!entry?.url)return '';
  const label=name+' 참고 영상 열기 (새 탭)';
  return '<a class="reference-badge" href="'+esc(entry.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+icon('link',18)+'</a>';
}

export function attachExerciseNotes(playerRoot,id){
  const name=exerciseById[id].nameKo;
  const panel=document.createElement('section');
  panel.className='exercise-journal info-panel';
  playerRoot.append(panel);
  const stage=playerRoot.querySelector('.player-stage, .player.pending');
  function draw(){
    const entry=readStore().exerciseNotes[id];
    stage?.querySelector('.reference-badge')?.remove();
    stage?.insertAdjacentHTML('beforeend',referenceBadge(entry,name));
    panel.innerHTML='<div class="journal-heading"><h3>내 운동 메모</h3><button class="soft-btn" data-edit-note>'+icon('edit',15)+(entry?'편집':'메모 · 링크 추가')+'</button></div>'+
      (entry?.note?'<p class="journal-text">'+esc(entry.note)+'</p>':'')+
      (entry?.url?'<a class="journal-link" href="'+esc(entry.url)+'" target="_blank" rel="noopener noreferrer">'+icon('link',15)+'참고 영상 · '+esc(new URL(entry.url).host)+'</a>':'');
    panel.querySelector('[data-edit-note]').onclick=()=>edit(entry);
  }
  function edit(entry){
    modal(name+' · 내 운동 메모','<form class="journal-form"><label class="field-label">운동 메모<textarea name="note" rows="4" maxlength="4000" placeholder="자세, 기구 설정, 다음에 기억할 점">'+esc(entry?.note)+'</textarea></label>'+
      '<label class="field-label">참고 영상 링크<input name="videoUrl" type="url" inputmode="url" maxlength="4096" autocapitalize="none" spellcheck="false" placeholder="https://…" value="'+esc(entry?.url)+'"></label>'+
      '<p class="journal-help">링크를 저장하면 운동 썸네일에 바로가기가 표시됩니다.</p><p role="alert" data-journal-error></p>'+
      '<button class="primary-btn wide" type="submit">저장</button></form>',dialog=>{
      const form=dialog.querySelector('form');
      form.onsubmit=e=>{
        e.preventDefault();
        try{saveExerciseNote(id,form.elements.note.value,form.elements.videoUrl.value);}
        catch(err){form.querySelector('[data-journal-error]').textContent=err.message;return;}
        dialog.close();draw();notify('운동 메모와 참고 링크를 저장했습니다.');
      };
    });
  }
  draw();
}

