import {exerciseById,routines} from './domain.js';
import {isCustomId,validateCustomGroup} from './custom-domain.js';

const pad = value => String(value).padStart(2,'0');
export function localDay(value=Date.now()){
  const day=new Date(value);
  return day.getFullYear()+'-'+pad(day.getMonth()+1)+'-'+pad(day.getDate());
}
export function dateOf(key){
  if(typeof key!=='string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(key))return null;
  const [year,month,day]=key.split('-').map(Number);
  const value=new Date(year,month-1,day,12);
  return localDay(value)===key ? value : null;
}
export function moveMonth(key,offset){
  const day=dateOf(key);
  const end=new Date(day.getFullYear(),day.getMonth()+offset+1,0,12);
  end.setDate(Math.min(day.getDate(),end.getDate()));
  const next=localDay(end);
  return dateOf(next) ? next : key;
}
export function monthDays(key){
  const month=dateOf(key);
  month.setDate(1);
  const first=month.getDay();
  const last=new Date(month.getFullYear(),month.getMonth()+1,0,12).getDate();
  return Array.from({length:Math.ceil((first+last)/7)*7},(_,i)=>
    i<first || i>=first+last ? null : key.slice(0,8)+pad(i-first+1));
}
export const validEntryId=id=>typeof id==='string' && /^day-[A-Za-z0-9_-]{1,110}$/.test(id);
export function validateCalendarEntry(e){
  if(!e || !validEntryId(e.id) || !Number.isSafeInteger(e.revision) || e.revision<1 ||
     !dateOf(e.date) || !['planned','done'].includes(e.status) ||
     typeof e.title!=='string' || !e.title.trim() || e.title.length>160 ||
     typeof e.notes!=='string' || e.notes.length>1500 ||
     !(e.routineId===null || Object.hasOwn(routines,e.routineId) || isCustomId(e.routineId)) ||
     !Array.isArray(e.exerciseIds) || e.exerciseIds.length>Object.keys(exerciseById).length ||
     !e.exerciseIds.every(id=>typeof id==='string' && Object.hasOwn(exerciseById,id)) ||
     new Set(e.exerciseIds).size!==e.exerciseIds.length){
    throw new Error('달력의 날짜, 운동 이름과 항목을 확인하세요.');
  }
  if(isCustomId(e.routineId)){
    validateCustomGroup(e.groupSnapshot);
    if(e.groupSnapshot.id!==e.routineId)throw new Error('일정에 저장한 개인 그룹을 확인하세요.');
  }else if(e.groupSnapshot!=null)throw new Error('일정에 저장한 그룹 형식을 확인하세요.');
}
export const sessionDay=session=>session.calendarDay || localDay(session.startAt);
export function linkedSession(store,id){
  if(store.active?.calendarEntryId===id)return store.active;
  return store.history.find(s=>s.calendarEntryId===id);
}
// Logs are the source of performed movements, including partial sessions.
export function calendarDays(store){
  const days=new Map(),linked=new Map();
  const add=(date,item)=>{
    if(!days.has(date))days.set(date,[]);
    days.get(date).push(item);
  };
  const entries=new Map(store.calendarEntries.map(e=>[e.id,e]));
  for(const session of [store.active,...store.history]){
    if(!session)continue;
    const date=sessionDay(session),entry=entries.get(session.calendarEntryId);
    if(entry)linked.set(entry.id,session);
    add(date,{session,entry,kind:session.status==='active'?'active':'done'});
  }
  for(const entry of store.calendarEntries){
    const session=linked.get(entry.id);
    if(!session || sessionDay(session)!==entry.date)
      add(entry.date,{entry,linked:session,kind:entry.status});
  }
  return days;
}
