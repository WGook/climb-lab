import {exerciseById} from './domain.js';
import {esc, icon} from './ui.js';

const modes = {reps:'횟수', time:'시간', superset:'슈퍼세트', circuit:'서킷', wod:'WOD'};
export function sessionGroupName(session){
  return session.plan?.kind==='custom' ? session.plan.name : '그룹 '+session.routineId;
}
export function createGroupLink(){
  return '<a class="create-group-link" href="#custom/new">'+icon('plus',15)+'그룹 만들기</a>';
}
export function programTabs(current){
  const defaults=['A','B','C'].map(id=>{
    const active=current===id;
    return '<a class="group-tab group-'+id+(active?' active':'')+'" href="#program/'+id+'"'+(active?' aria-current="page"':'')+'>GROUP '+id+'</a>';
  });
  const mine='<a class="group-tab group-mine'+(current==='mine'?' active':'')+'" href="#program/mine"'+(current==='mine'?' aria-current="page"':'')+'>'+icon('user',14)+'내 그룹</a>';
  return '<nav class="group-tabs" aria-label="프로그램 그룹">'+defaults.join('')+mine+'</nav>';
}
export function personalGroupList(groups){
  return '<div class="personal-groups-list">'+groups.map(g=>{
    const ids=g.blocks.flatMap(b=>b.exercises.map(e=>e.exerciseId));
    const names=ids.slice(0,3).map(id=>exerciseById[id]?.nameKo).filter(Boolean);
    const types=[...new Set(g.blocks.map(b=>modes[b.mode]))];
    return '<a class="personal-group-link" href="#custom/'+encodeURIComponent(g.id)+'"><span class="personal-symbol">'+icon('layers',22)+'</span><span class="personal-description"><strong>'+esc(g.name)+'</strong><small>'+esc(names.join(' · '))+(ids.length>3?' 외 '+(ids.length-3)+'개':'')+'</small></span><span class="personal-modes">'+types.map(t=>'<span>'+esc(t)+'</span>').join('')+'</span>'+icon('chev',16)+'</a>';
  }).join('')+'</div>';
}
export function renderPersonalIndex(root,groups){
  root.innerHTML='<header class="page-lead"><div class="eyebrow"><i></i>TRAINING PROGRAM</div><h1>훈련 프로그램</h1><p>기본 프로그램을 선택하거나 내 운동 순서와 목표 중량을 설정하세요.</p></header>'+programTabs('mine')+
    '<div class="section-heading"><h2>내 그룹 <small>'+groups.length+'</small></h2>'+createGroupLink()+'</div>'+
    (groups.length?personalGroupList(groups):'<section class="personal-empty"><span class="personal-symbol">'+icon('layers',25)+'</span><h2>첫 번째 그룹 만들기</h2><p>운동을 골라 횟수, 시간, 슈퍼세트, 서킷, WOD를 원하는 순서로 구성하세요.</p><a href="#custom/new" class="primary-btn">'+icon('plus',16)+'새 그룹 만들기</a></section>');
}
