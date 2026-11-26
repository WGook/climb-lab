import { requireWriter,canWrite } from './storage-owner.js';
import { dateOf, linkedSession, localDay, sessionDay, validEntryId, validateCalendarEntry } from './calendar-domain.js';
import { normalizeReferenceUrl } from './reference-url.js';
import {validateIntensityOverride} from './data/intensity.js';
import {defaultMuscleTargets,sameMuscleTargets,validateMuscleOverride} from './data/muscles.js';
import { sequence, exerciseById } from './domain.js';
import { isCustomId,validTargetLoad,validateCustomGroup,customModeLabels } from './custom-domain.js';

const KEY = 'climblab-athlete-v2';
const BEFORE_IMPORT = 'climblab-before-import';
const LEGACY = 'climblab-v1';
const GROUPS = ['A', 'B', 'C'];
const LOAD_TYPES = ['external', 'bodyweight', 'assisted', 'added', 'none'];
const SIDES = ['both', 'left', 'right'];
const TERMINAL = ['completed', 'adjusted', 'partial'];
const prefs = {
  timeBudget:60, loadUnit:'kg', playbackSpeed:1, reducedMotion:false, sound:false,
  vibration:false, wakeLock:false, autoAdvance:false, readiness:'정상', theme:'light',
  locale:'ko', profile:{}, safetyAcknowledgements:{}, equipmentAvailable:''
};
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const finite = v => typeof v === 'number' && Number.isFinite(v);
const str = (v, max=500) => typeof v === 'string' && v.length <= max;
const bounded = (v,min,max) => finite(v) && v >= min && v <= max;
const check = (ok, msg='백업의 데이터 형식을 확인해 주세요.') => { if (!ok) throw new Error(msg); };
const clone = o => JSON.parse(JSON.stringify(o));
const fresh = () => ({version:2, prefs:clone(prefs), exerciseNotes:{}, intensityOverrides:{}, muscleOverrides:{}, customGroups:[], calendarEntries:[], history:[], active:null, favorites:[], recent:[], legacy:null});
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
let warning='';
export const storageWarning = () => warning;

function migrateLegacy(data) {
  check(isObject(data));
  const s=fresh();
  s.legacy = {};
  for (const key of ['weights','done','chosen']) {
    if (data[key] !== undefined) check(isObject(data[key]));
    s.legacy[key]=Object.fromEntries(Object.entries(data[key] || {}).filter(([k,v]) =>
      /^[a-zA-Z0-9_-]{1,60}$/.test(k) && (str(v,120) || typeof v==='boolean' || finite(v))));
  }
  return s;
}
function validateClock(c) {
  check(isObject(c) && bounded(c.elapsed,0,1e14) && (c.start===null || bounded(c.start,0,1e14)));
}
function validatePersonalSnapshot(session) {
  const plan = session.plan;
  const blocks = plan.blocks.map(b => {
    const grouped = ['superset','circuit','wod'].includes(b.mode);
    check(b.type === (grouped ? b.mode : 'straight') && b.prescriptions.length);
    const restSec = grouped ? b.roundRest : b.prescriptions[0].restMinSec;
    const exercises = b.prescriptions.map(p => {
      check(p.sets === b.rounds && p.restMinSec === restSec && p.restMaxSec === restSec &&
        p.rpeMin === p.rpeMax && p.repMin === p.repMax && p.durationSec === p.durationMaxSec);
      return {
        exerciseId:p.exerciseId,countType:p.countType,reps:p.repMin,durationSec:p.durationSec,
        sideMode:p.sideMode,rpe:p.rpeMin,targetLoad:p.targetLoad,safetyAcknowledged:p.safetyAcknowledged
      };
    });
    return {id:b.id,mode:b.mode,rounds:b.rounds,timeCapSec:b.timeCapSec,restSec,exercises};
  });
  validateCustomGroup({id:session.routineId,name:plan.name,revision:plan.revision,blocks});
  const expected = sequence(plan);
  check(session.steps.length === expected.length && new Set(expected.map(stepKey)).size === expected.length);
  for (const [index,p] of expected.entries()) {
    const step = session.steps[index];
    check(['occurrenceId','exerciseId','setNo','blockId','blockType','sets','sideMode','countType','repMin',
      'repMax','durationSec','durationMaxSec','rpeMin','rpeMax','restAfterSec'].every(k=>p[k]===step[k]));
    check(['type','value','unit'].every(k=>p.targetLoad?.[k]===step.targetLoad?.[k]));
  }
}
function validateSession(s, active) {
  check(isObject(s) && str(s.id,128) && s.id);
  check(s.calendarDay===undefined || dateOf(s.calendarDay));
  check(s.calendarEntryId===undefined || validEntryId(s.calendarEntryId));
  const personal=isCustomId(s.routineId);
  const maxMinutes=personal?1000000:600;
  check(personal || GROUPS.includes(s.routineId));
  check(bounded(s.startAt,0,1e14) && isObject(s.plan) && s.plan.routineId===s.routineId &&
    Array.isArray(s.plan.blocks) && s.plan.blocks.length<=100 && bounded(s.plan.plannedMinutes,1,maxMinutes));
  if(personal) check(s.plan.kind==='custom' && str(s.plan.name,80) && s.plan.name.trim());
  for (const b of s.plan.blocks) {
    check(isObject(b) && str(b.id,150) && str(b.title) && Array.isArray(b.options) && Array.isArray(b.prescriptions));
    check(b.options.every(o=>isObject(o) && str(o.id,100) && str(o.label)));
    check(b.prescriptions.every(p=>isObject(p) && Object.hasOwn(exerciseById,p.exerciseId) && validTargetLoad(p.targetLoad)));
    if(personal) check(Object.hasOwn(customModeLabels,b.mode) && !Object.hasOwn(Object.prototype,b.id));
  }
  check(Array.isArray(s.steps) && s.steps.length>0 && s.steps.length<=600);
  for (const p of s.steps) check(isObject(p) && Object.hasOwn(exerciseById,p.exerciseId) && str(p.occurrenceId,150) &&
    str(p.blockId,150) && Number.isInteger(p.setNo) && bounded(p.setNo,1,100) &&
    bounded(p.sets,1,100) && bounded(p.restAfterSec,0,86400) && str(p.label,300) &&
    ['bilateral','perSide','perDirection','alternatingTotal'].includes(p.sideMode) &&
    validTargetLoad(p.targetLoad) && (!personal || p.rpeMin==null || bounded(p.rpeMin,0,10)));
  if(personal) validatePersonalSnapshot(s);
  check(Array.isArray(s.setLogs) && s.setLogs.length<=1500 && Array.isArray(s.skipped) && s.skipped.every(x=>isObject(x)&&str(x.key,400)&&str(x.reason,300)));
  const unique = new Set();
  for (const l of s.setLogs) {
    check(isObject(l) && str(l.id,128) && !unique.has(l.id) && s.steps.some(p=>stepKey(p)===stepKey(l)) && SIDES.includes(l.side) &&
      LOAD_TYPES.includes(l.loadType) && ['kg','lb'].includes(l.loadUnit) && bounded(l.completedAt,0,1e14));
    unique.add(l.id);
    for (const [k,max] of [['loadValue',3000],['reps',10000],['rpeActual',10],['durationSec',86400],['restActualSec',1e9]]) {
      check(l[k]==null || bounded(l[k],0,max));
    }
    check(l.notes==null || str(l.notes,1500));
    check(validTargetLoad(l.prescription?.targetLoad));
    check(l.qualityFlag==null || str(l.qualityFlag,120));
    check(l.metrics==null || isObject(l.metrics) && Object.entries(l.metrics).every(([k,v]) =>
      ['device','conditions','metricType'].includes(k) ? str(v,300) : bounded(v,0,1e6)));
  }
  check(Number.isInteger(s.cursor) && bounded(s.cursor,0,s.steps.length-1));
  check(isObject(s.rest)); validateClock(s.clock); validateClock(s.workClock); validateClock(s.rest.clock);
  if(s.wodClocks!==undefined) {
    check(personal && isObject(s.wodClocks));
    for(const [blockId,timer] of Object.entries(s.wodClocks)){
      check(s.plan.blocks.some(b=>b.id===blockId && b.mode==='wod') && isObject(timer));
      validateClock(timer.clock);
      check(timer.finishedAt===null || bounded(timer.finishedAt,s.startAt,1e14));
    }
  }
  check(isObject(s.rest) && bounded(s.rest.target,0,1e9) && typeof s.rest.shown==='boolean');
  check(isObject(s.drafts) && Object.entries(s.drafts).every(([k,d])=>str(k,400) && isObject(d) &&
    Object.values(d).every(v=>str(v,1500))) && isObject(s.choices) && Object.values(s.choices).every(v=>str(v,150)));
  check(isObject(s.pausedTimers) && Object.values(s.pausedTimers).every(v=>typeof v==='boolean'));
  check(Array.isArray(s.changes) && s.changes.length<=2000 && s.changes.every(c=>isObject(c)&&str(c.blockId,150)&&str(c.from,150)&&str(c.to,150)));
  check(s.plan.readiness===undefined||Array.isArray(s.plan.readiness)&&s.plan.readiness.every(v=>str(v,300)));
  check(Array.isArray(s.plan.adjustments)&&s.plan.adjustments.every(v=>str(v,600)));
  check(bounded(s.plan.targetMinutes,1,maxMinutes) && (personal?bounded(s.plan.budget,1,maxMinutes):[40,50,60].includes(s.plan.budget)));
  check(s.sessionRpe==null||bounded(s.sessionRpe,0,10));
  check(s.userNotes==null || str(s.userNotes,1500));
  check(s.readinessNotes==null || str(s.readinessNotes,1000));
  check(s.afterNotes==null || str(s.afterNotes,1500));
  if (active) check(s.status==='active' && s.endAt===null);
  else check(TERMINAL.includes(s.status) && bounded(s.endAt,s.startAt,1e14) && bounded(s.actualDuration,0,1e11));
}
function validateStore(s) {
  check(isObject(s) && s.version===2, '지원하지 않는 백업 버전입니다.');
  if(s.intensityOverrides===undefined)s.intensityOverrides={};
  check(isObject(s.intensityOverrides));
  for(const [address,value] of Object.entries(s.intensityOverrides))validateIntensityOverride(address,value);
  if(s.muscleOverrides===undefined)s.muscleOverrides={};
  check(isObject(s.muscleOverrides));
  for(const [id,value] of Object.entries(s.muscleOverrides))s.muscleOverrides[id]=validateMuscleOverride(id,value);
  if(s.exerciseNotes===undefined)s.exerciseNotes={};
  check(isObject(s.exerciseNotes));
  for(const [id,entry] of Object.entries(s.exerciseNotes)){
    check(Object.hasOwn(exerciseById,id) && isObject(entry) && str(entry.note,4000) && str(entry.url,4096));
    entry.url=normalizeReferenceUrl(entry.url);
  }
  if(s.calendarEntries===undefined)s.calendarEntries=[];
  check(Array.isArray(s.calendarEntries) && s.calendarEntries.length<=20000);
  s.calendarEntries.forEach(validateCalendarEntry);
  check(new Set(s.calendarEntries.map(e=>e.id)).size===s.calendarEntries.length,'중복된 달력 항목이 있습니다.');
  if(s.customGroups===undefined) s.customGroups=[]; // Additive migration of the original v2 record.
  check(Array.isArray(s.customGroups));
  s.customGroups.forEach(validateCustomGroup);
  check(new Set(s.customGroups.map(g=>g.id)).size===s.customGroups.length,'중복된 개인 그룹 ID가 있습니다.');
  check(isObject(s.prefs) && [40,50,60].includes(s.prefs.timeBudget) &&
    ['kg','lb'].includes(s.prefs.loadUnit) && [0.5,1,1.5].includes(s.prefs.playbackSpeed));
  for (const k of ['reducedMotion','sound','vibration','wakeLock','autoAdvance']) check(typeof s.prefs[k]==='boolean');
  check((str(s.prefs.readiness,300) || Array.isArray(s.prefs.readiness) && s.prefs.readiness.every(v=>str(v,300))) &&
    ['light','dark'].includes(s.prefs.theme) && (!s.prefs.nameLanguage || ['ko','en'].includes(s.prefs.nameLanguage)));
  check(isObject(s.prefs.profile) && Object.values(s.prefs.profile).every(v=>str(v,500)));
  check(isObject(s.prefs.safetyAcknowledgements) && Object.values(s.prefs.safetyAcknowledgements).every(v=>typeof v==='boolean'));
  if(s.prefs.programLoads!==undefined)check(isObject(s.prefs.programLoads) && Object.entries(s.prefs.programLoads).every(
    ([key,value])=>/^[a-zA-Z0-9_-]{1,150}\/[a-zA-Z0-9_-]{1,100}$/.test(key) && Object.hasOwn(exerciseById,key.split('/')[1]) && validTargetLoad(value)));
  check(str(s.prefs.equipmentAvailable,1500) && s.prefs.locale==='ko');
  if(s.legacy!==null)check(isObject(s.legacy) && ['weights','chosen','done'].every(k=>isObject(s.legacy[k]) &&
    Object.values(s.legacy[k]).every(v=>str(v,120)||typeof v==='boolean'||finite(v))));
  for (const k of ['favorites','recent']) check(Array.isArray(s[k]) && s[k].every(id=>Object.hasOwn(exerciseById,id)));
  check(Array.isArray(s.history) && s.history.length<=20000);
  s.history.forEach(h=>validateSession(h,false));
  if(s.active!==null) validateSession(s.active,true);
  const ids=s.history.map(h=>h.id);
  if(s.active)ids.push(s.active.id);
  check(new Set(ids).size===ids.length,'백업 안에 같은 세션 ID가 여러 번 포함되어 있습니다.');
  return s;
}
let cachedRaw, cached;
function load(strict=false) {
  try {
    const raw=localStorage.getItem(KEY), old=raw===null?localStorage.getItem(LEGACY):null;
    if(raw!==null && raw===cachedRaw && cached){warning='';return clone(cached);}
    const s=raw!==null ? validateStore(JSON.parse(raw)) : old ? migrateLegacy(JSON.parse(old)):fresh();
    if(raw!==null){cachedRaw=raw;cached=s;}
    warning=''; return clone(s);
  } catch(e) {
    warning='이 기기의 저장소를 읽을 수 없습니다. 설정에서 원본을 내려받아 보관해 주세요.';
    if(strict) throw new Error(warning);
    return fresh();
  }
}
export const readStore = () => load(false);
function save(s) {
  const raw=JSON.stringify(s);
  try { localStorage.setItem(KEY,raw); }
  catch { warning='이 기기에 저장할 공간이나 권한이 부족합니다. 기록을 내보낸 뒤 다시 시도해 주세요.'; throw new Error(warning); }
  cachedRaw=raw; cached=JSON.parse(raw); warning='';
}
function mutate(fn) {
  requireWriter();
  for(let attempt=0;attempt<3;attempt++){
    const before=localStorage.getItem(KEY),s=load(true),result=fn(s);
    // Older browsers without Web Locks still detect changes made during the edit.
    if(localStorage.getItem(KEY)!==before)continue;
    save(s);return result;
  }
  throw new Error('다른 탭에서 기록이 변경되었습니다. 다시 시도해 주세요.');
}
export function updatePrefs(patch) { return mutate(s=>Object.assign(s.prefs,patch)); }
export function saveCustomGroup(input) {
  check(isObject(input),'그룹 정보를 확인해 주세요.');
  const id=input.id ?? 'custom-'+uid();
  return mutate(s=>{
    const index=s.customGroups.findIndex(g=>g.id===id);
    const previous=s.customGroups[index];
    if(previous || input.revision>0) check(previous?.revision===input.revision,'다른 화면에서 그룹이 변경되었습니다. 다시 열어 주세요.');
    const candidate={...input,id,name:typeof input.name==='string'?input.name.trim():input.name,revision:(previous?.revision||0)+1};
    validateCustomGroup(candidate);
    const group=clone(candidate);
    if(previous)s.customGroups[index]=group;
    else s.customGroups.push(group);
    return group;
  });
}
export function deleteCustomGroup(id) {
  check(isCustomId(id),'개인 그룹 ID를 확인해 주세요.');
  return mutate(s=>{s.customGroups=s.customGroups.filter(group=>group.id!==id);});
}
export function saveCalendarEntry(input,at=Date.now()){
  return mutate(s=>{
    const previous=input.id ? s.calendarEntries.find(e=>e.id===input.id) : null;
    if(input.id){
      check(previous && previous.revision===input.revision,'달력 항목이 변경되었습니다. 다시 열어 주세요.');
      check(!linkedSession(s,input.id),'훈련 기록과 연결된 일정입니다.');
    }else check(s.calendarEntries.length<20000,'달력 저장 한도에 도달했습니다.');
    const routineId=input.routineId ?? null;
    let groupSnapshot=null;
    if(isCustomId(routineId)){
      groupSnapshot=previous?.routineId===routineId ? previous.groupSnapshot : s.customGroups.find(g=>g.id===routineId);
      check(groupSnapshot,'저장된 개인 그룹을 선택하세요.');
      check(input.groupRevision==null || groupSnapshot.revision===input.groupRevision,'개인 그룹이 변경되었습니다. 일정을 다시 열어 주세요.');
    }
    const entry={id:previous?.id || 'day-'+uid(),revision:(previous?.revision||0)+1,date:input.date,
      status:input.status,routineId,title:input.title?.trim(),notes:(input.notes??'').trim(),
      exerciseIds:[...(input.exerciseIds||[])],groupSnapshot};
    validateCalendarEntry(entry);
    check(entry.status!=='done' || entry.date<=localDay(at),'수행 기록은 오늘 또는 지난 날짜에 저장하세요.');
    if(previous)s.calendarEntries[s.calendarEntries.indexOf(previous)]=entry;
    else s.calendarEntries.push(entry);
    return entry;
  });
}
export function linkCalendarSession(id,revision,sessionId){
  return mutate(s=>{
    const entry=s.calendarEntries.find(e=>e.id===id),session=s.history.find(h=>h.id===sessionId);
    check(entry && entry.revision===revision && entry.status==='planned' && !linkedSession(s,id) &&
      session && !session.calendarEntryId && session.routineId===entry.routineId && sessionDay(session)===entry.date,
      '같은 날짜와 그룹의 연결 가능한 세션을 확인하세요.');
    session.calendarEntryId=id;
  });
}
export function deleteCalendarEntry(id,revision){
  return mutate(s=>{
    const entry=s.calendarEntries.find(e=>e.id===id);
    check(entry && entry.revision===revision,'달력 항목이 변경되었습니다. 다시 열어 주세요.');
    check(!linkedSession(s,id),'훈련 기록과 연결된 일정입니다.');
    s.calendarEntries=s.calendarEntries.filter(e=>e.id!==id);
  });
}
export function toggleFavorite(id) {
  check(Object.hasOwn(exerciseById,id));
  return mutate(s=>{s.favorites=s.favorites.includes(id)?s.favorites.filter(x=>x!==id):[...s.favorites,id];return s.favorites;});
}
export function markViewed(id) {
  if(!Object.hasOwn(exerciseById,id) || !canWrite())return;
  return mutate(s=>s.recent=[id,...s.recent.filter(x=>x!==id)].slice(0,49));
}
const clock = (start=null) => ({start,elapsed:0});
export const elapsedMs = (c, at=Date.now()) => c.elapsed + (c.start===null ? 0 : Math.max(0,at-c.start));
function pause(c,at) { c.elapsed=elapsedMs(c,at);c.start=null; }
function resume(c,at) { if(c.start===null)c.start=at; }
const restState = () => ({shown:false,clock:clock(),target:0,logId:null});
export function beginSession(plan, options={}, at=Date.now()) {
  return mutate(s=>{
    if(options.calendarEntryId){
      const entry=s.calendarEntries.find(e=>e.id===options.calendarEntryId);
      check(entry && entry.status==='planned' && entry.routineId===plan.routineId && entry.date<=localDay(at) &&
        entry.revision===options.calendarRevision,'일정이 변경되었거나 아직 시작할 날짜가 아닙니다.');
      check(!s.active && !linkedSession(s,entry.id),'이미 시작한 훈련이 있습니다.');
    }
    if(s.active) return s.active;
    const steps=sequence(plan);
    check(steps.length>0,'계획에 운동이 없습니다.');
    s.active={
      id:uid(),routineId:plan.routineId,revisionSnapshot:plan.revision,plan:clone(plan),steps,
      calendarDay:localDay(at),...(options.calendarEntryId?{calendarEntryId:options.calendarEntryId}:{}),
      status:'active',startAt:at,endAt:null,plannedDuration:plan.plannedMinutes*60,actualDuration:0,
      readinessNotes:[options.readiness ?? s.prefs.readiness].flat().join(' · '),
      choices:clone(options.choices || plan.choices || {}),changes:[],setLogs:[],skipped:[],cursor:0,drafts:{},
      clock:clock(at),workClock:clock(),rest:restState(),pausedTimers:{},userNotes:'',afterNotes:'',sessionRpe:null,
      ...(plan.kind==='custom'?{wodClocks:{}}:{})
    };
    return s.active;
  });
}
export const stepKey = p => JSON.stringify([p.occurrenceId,p.exerciseId,p.setNo]);
export function logsFor(a,p) { const key=stepKey(p);return a.setLogs.filter(l=>stepKey(l)===key); }
export const isSided = p => ['perDirection','perSide'].includes(p.sideMode);
export function stepDone(a,p) {
  const sides=new Set(logsFor(a,p).map(l=>l.side));
  return sides.has('both') || sides.has('left')&&sides.has('right');
}
export const doneCount = a => a.steps.filter(p=>stepDone(a,p)).length;
function changeActive(id,fn) {
  return mutate(s=>{check(s.active?.id===id,'세션이 변경되었습니다. 화면을 다시 열어 주세요.');return fn(s.active,s);});
}
function trackRest(a,at) {
  if(!a.rest.shown)return;
  const log=a.setLogs.find(l=>l.id===a.rest.logId);
  if(log) log.restActualSec=Math.floor(elapsedMs(a.rest.clock,at)/1000);
  a.rest=restState();
}
export function toggleSession(id,at=Date.now()) {
  return changeActive(id,a=>{
    const wod=a.wodClocks?.[a.steps[a.cursor].blockId];
    if(a.clock.start===null) {
      resume(a.clock,at);
      if(a.pausedTimers.work)resume(a.workClock,at);
      if(a.pausedTimers.rest) resume(a.rest.clock,at);
      if(a.pausedTimers.wod && wod && wod.finishedAt===null)resume(wod.clock,at);
      a.pausedTimers={};
    } else {
      a.pausedTimers={work:a.workClock.start!==null,rest:a.rest.clock.start!==null};
      if(wod?.clock.start!=null){a.pausedTimers.wod=true;pause(wod.clock,at);}
      [a.clock,a.workClock,a.rest.clock].forEach(c=>pause(c,at));
    }
  });
}
export function controlWod(id,blockId,action,at=Date.now()) {
  return changeActive(id,a=>{
    check(a.clock.start!==null,'먼저 세션을 재개하세요.');
    check(a.steps[a.cursor].blockId===blockId && a.plan.blocks.some(b=>b.id===blockId && b.mode==='wod'),'현재 WOD 블록을 확인하세요.');
    check(['start','pause','finish'].includes(action));
    const timers=a.wodClocks ??= {};
    if(action==='start'){
      check(a.steps.some(p=>p.blockId===blockId && !stepDone(a,p)),'모든 라운드를 기록했습니다.');
      const timer=timers[blockId] ??= {clock:clock(),finishedAt:null};
      resume(timer.clock,at);timer.finishedAt=null;
    }else{
      const timer=timers[blockId];
      check(timer,'먼저 WOD 타이머를 시작하세요.');
      pause(timer.clock,at);
      if(action==='finish')timer.finishedAt=at;
    }
  });
}
function pauseLeavingWod(session,nextIndex,at) {
  const blockId=session.steps[session.cursor].blockId;
  const timer=session.wodClocks?.[blockId];
  if(timer && session.steps[nextIndex].blockId!==blockId){
    pause(timer.clock,at);
    delete session.pausedTimers.wod;
  }
}
export function controlTimer(id,kind,action,seconds=0,at=Date.now()) {
  return changeActive(id,a=>{
    check(a.clock.start!==null,'세션을 재개한 뒤 타이머를 시작해 주세요.');
    const c=kind==='work'?a.workClock:a.rest.clock;
    if(kind==='rest'&&!a.rest.shown&&action!=='skip') {
      a.rest.shown=true; a.rest.target=seconds||a.steps[a.cursor].restAfterSec||60;
      a.rest.logId=logsFor(a,a.steps[a.cursor]).at(-1)?.id||null;
    }
    if(action==='start'){ if(kind==='work'){trackRest(a,at);}else{pause(a.workClock,at);} resume(c,at); }
    if(action==='pause')pause(c,at);
    if(action==='reset') {c.start=null;c.elapsed=0;}
    if(action==='extend')a.rest.target+=seconds;
    if(action==='skip')trackRest(a,at);
  });
}
export function moveTo(id,index,at=Date.now()) {
  return changeActive(id,a=>{
    check(Number.isInteger(index)&&index>=0&&index<a.steps.length);
    pauseLeavingWod(a,index,at);
    trackRest(a,at);a.cursor=index;a.workClock=clock();a.pausedTimers=a.pausedTimers.wod?{wod:true}:{};
  });
}
export function skipCurrent(id,reason='',at=Date.now()) {
  return changeActive(id,a=>{
    const key=stepKey(a.steps[a.cursor]);
    if(!a.skipped.some(x=>x.key===key))a.skipped.push({key,reason:String(reason).slice(0,300)});
    const next=Math.min(a.steps.length-1,a.cursor+1);
    pauseLeavingWod(a,next,at);
    trackRest(a,at);a.workClock=clock();a.pausedTimers=a.pausedTimers.wod?{wod:true}:{};
    a.cursor=next;
  });
}
export function saveDraft(id,key,data) {
  return changeActive(id,a=>{check(stepKey(a.steps[a.cursor])===key,'현재 세트가 변경되었습니다.');a.drafts[key]=data;});
}
const readNum = (v,min,max,label,integer=false) => {
  if(v===null || v===undefined || v==='')return null;
  const n=Number(v);
  check(bounded(n,min,max) && (!integer||Number.isInteger(n)),label+' 값을 확인해 주세요.');return n;
};
export function logSet(id,key,input,at=Date.now()) {
  return changeActive(id,(a,s)=>{
    const p=a.steps[a.cursor];
    check(stepKey(p)===key && a.clock.start!==null,'현재 세션과 세트를 확인해 주세요.');
    const side=isSided(p) ? input.side||'both':'both';
    check(SIDES.includes(side));
    const prior=logsFor(a,p);
    check(!stepDone(a,p) && !prior.some(l=>l.side===side) && !(prior.length && side==='both'),'이미 저장한 세트입니다.');
    const lt=input.loadType||'none';check(LOAD_TYPES.includes(lt));
    trackRest(a,at);
    const loadValue=['none','bodyweight'].includes(lt)?null:readNum(input.loadValue,0,3000,'중량');
    check(lt==='external' || lt==='none' || lt==='bodyweight' || loadValue!==null,'보조·가중 중량을 입력해 주세요.');
    const measured=Math.floor(elapsedMs(a.workClock,at)/1000);
    const loadUnit=input.loadUnit ?? s.prefs.loadUnit;
    check(['kg','lb'].includes(loadUnit),'실제 중량의 단위를 확인하세요.');
    const l={id:uid(), exerciseId:p.exerciseId,occurrenceId:p.occurrenceId,setNo:p.setNo,blockId:p.blockId,
      prescription:clone(p),side,reps:readNum(input.reps,0,10000,'횟수',true),loadValue,loadType:lt,loadUnit,
      rpeActual:readNum(input.rpeActual,0,10,'RPE'),durationSec:readNum(input.durationSec,0,86400,'수행 시간') ?? (measured || null),
      notes:String(input.notes||'').slice(0,1500),qualityFlag:String(input.qualityFlag||'').slice(0,100),
      metrics:{},completedAt:at,restActualSec:null};
    for(const k of ['velocityMean','velocityPeak','velocityLoss','gct','jumpHeight','watts'])
      if(input[k]!=='' && input[k]!=null) l.metrics[k]=readNum(input[k],0,k==='velocityLoss'?100:100000,k);
    for(const k of ['device','conditions','metricType'])if(input[k])l.metrics[k]=String(input[k]).slice(0,300);
    a.setLogs.push(l);a.skipped=a.skipped.filter(x=>x.key!==key); delete a.drafts[key];a.workClock=clock();
    const wod=a.wodClocks?.[p.blockId];
    if(wod && wod.finishedAt===null && a.steps.filter(step=>step.blockId===p.blockId).every(step=>stepDone(a,step))){
      pause(wod.clock,at);wod.finishedAt=at;
    }
    if(stepDone(a,p) && p.restAfterSec>0){a.rest={shown:true,target:p.restAfterSec,clock:clock(at),logId:l.id};}
    return l;
  });
}
export function replaceBlock(id,newPlan,blockId,at=Date.now()) {
  return changeActive(id,a=>{
    const old=a.plan.blocks.find(b=>b.id===blockId),newBlock=newPlan.blocks.find(b=>b.id===blockId);
    check(old && newBlock && newPlan.routineId===a.routineId);
    const touched = p => logsFor(a,p).length>0 || a.skipped.some(r=>r.key===stepKey(p));
    const beforeSteps=a.steps;
    const keep=beforeSteps.filter(p=>p.blockId===blockId && touched(p));
    const keptKeys=new Set(keep.map(stepKey));
    const candidates=sequence({...a.plan,blocks:[newBlock]});
    const accounted=candidates.filter(p=>keptKeys.has(stepKey(p))).length;
    const replacement=candidates.filter(p=>!keptKeys.has(stepKey(p))).slice(keep.length-accounted);
    check(replacement.length>0,'이 블록의 남은 세트가 없습니다.');
    const updatedBlocks=[],updatedSteps=[];
    for(const existing of a.plan.blocks){
      const next=newPlan.blocks.find(b=>b.id===existing.id);
      const past=beforeSteps.filter(p=>p.blockId===existing.id);
      if(existing.id===blockId){
        updatedBlocks.push(clone(newBlock));updatedSteps.push(...keep,...replacement);
      }else if(past.some(touched)){
        updatedBlocks.push(clone(existing));updatedSteps.push(...past);
      }else if(next){
        updatedBlocks.push(clone(next));updatedSteps.push(...sequence({...newPlan,blocks:[next]}));
      }
    }
    for(const b of newPlan.blocks){
      if(!updatedBlocks.some(x=>x.id===b.id)){
        updatedBlocks.push(clone(b));updatedSteps.push(...sequence({...newPlan,blocks:[b]}));
      }
    }
    let min=0;
    for(const b of updatedBlocks){b.startMin=min;min+=b.minutes;b.endMin=min;}
    a.changes.push({at,blockId,from:old.selectedOptionId,to:newBlock.selectedOptionId,previous:clone(old.prescriptions)});
    a.steps=updatedSteps;a.plan={...clone(newPlan),blocks:updatedBlocks,plannedMinutes:min};
    a.choices=Object.fromEntries(updatedBlocks.map(b=>[b.id,b.selectedOptionId]));a.plan.choices={...a.choices};
    a.plannedDuration=min*60;a.cursor=a.steps.indexOf(replacement[0]);
    trackRest(a,at);a.workClock=clock();a.pausedTimers={};
  });
}
export function finishSession(id,input={},at=Date.now()) {
  return mutate(s=>{
    if(s.active?.id!==id) return s.history.find(h=>h.id===id)||null;
    const a=s.active;trackRest(a,at);pause(a.clock,at);pause(a.workClock,at);
    for(const timer of Object.values(a.wodClocks||{}))pause(timer.clock,at);
    a.endAt=at;a.actualDuration=Math.floor(a.clock.elapsed/1000);
    a.status=doneCount(a)<a.steps.length?'partial':a.plan.plannedMinutes<a.plan.targetMinutes?'adjusted':'completed';
    a.userNotes=String(input.userNotes||'').slice(0,1500);a.afterNotes=String(input.afterNotes||'').slice(0,1500);
    a.sessionRpe=readNum(input.sessionRpe,0,10,'세션 RPE'); a.pausedTimers={};
    s.active=null;s.history=[a,...s.history.filter(h=>h.id!==id)];return a;
  });
}
export function reopenSession(id) {
  return mutate(s=>{check(!s.active,'진행 중인 세션을 먼저 마쳐 주세요.');
    const ix=s.history.findIndex(h=>h.id===id);check(ix>=0);
    const [a]=s.history.splice(ix,1);a.status='active';a.endAt=null;a.clock.start=null;a.workClock=clock();a.rest=restState();
    s.active=a;return a;});
}
export function updateHistory(id,input) {
  return mutate(s=>{const h=s.history.find(a=>a.id===id);check(h);for(const k of ['userNotes','afterNotes']) if(k in input) h[k]=String(input[k]).slice(0,1500);
    if('sessionRpe' in input) h.sessionRpe=readNum(input.sessionRpe,0,10,'세션 RPE');
    if(input.logId){const l=h.setLogs.find(x=>x.id===input.logId);check(l);
      l.reps=readNum(input.reps,0,10000,'횟수',true);l.rpeActual=readNum(input.rpeActual,0,10,'RPE');
      l.loadValue=['bodyweight','none'].includes(l.loadType)?null:readNum(input.loadValue,0,3000,'중량');
      check(!['added','assisted'].includes(l.loadType)||l.loadValue!==null,'보조·가중 중량을 입력해 주세요.');
      l.durationSec=readNum(input.durationSec,0,86400,'수행 시간');
    }});
}
export function deleteHistory(id){return mutate(s=>s.history=s.history.filter(x=>x.id!==id));}
export function rawBackup(){return localStorage.getItem(KEY)||localStorage.getItem(LEGACY)||JSON.stringify(fresh());}
export function saveIntensityLevel(id,key,values,previous){
  const address=id+'/'+key;
  const base=validateIntensityOverride(address,values);
  const changes=Object.fromEntries(Object.entries(values).filter(([field,value])=>
    Array.isArray(value)?value.some((n,i)=>n!==base[field][i]):value!==base[field]));
  return mutate(s=>{
    if(previous!==undefined)check(JSON.stringify(s.intensityOverrides[address]??null)===JSON.stringify(previous),
      '다른 화면에서 이 강도를 바꿨습니다. 편집 창을 닫고 다시 열어 주세요.');
    if(Object.keys(changes).length)s.intensityOverrides[address]=changes;
    else delete s.intensityOverrides[address];
  });
}
export function saveMuscleTargets(id,value,previous){
  const clean=validateMuscleOverride(id,value);
  const base=defaultMuscleTargets(id);
  return mutate(s=>{
    if(previous!==undefined)check(JSON.stringify(s.muscleOverrides[id]??null)===JSON.stringify(previous),
      '다른 화면에서 이 타깃 부위를 바꿨습니다. 편집 창을 닫고 다시 열어 주세요.');
    if(sameMuscleTargets(clean,base))delete s.muscleOverrides[id];
    else s.muscleOverrides[id]=clean;
  });
}
export function saveExerciseNote(id,note,reference){
  check(Object.hasOwn(exerciseById,id) && str(note,4000) && typeof reference==='string','운동과 메모 길이를 확인하세요.');
  const entry={note:note.trim(),url:normalizeReferenceUrl(reference)};
  return mutate(s=>{
    if(entry.note || entry.url)s.exerciseNotes[id]=entry;
    else delete s.exerciseNotes[id];
    return entry;
  });
}
export function preImportBackup(){return localStorage.getItem(BEFORE_IMPORT);}
export function importBackup(raw){
  requireWriter();
  check(str(raw,24_000_000),'백업 파일 크기를 확인해 주세요.');
  let data;try{data=JSON.parse(raw);}catch{throw new Error('JSON 파일을 읽을 수 없습니다.');}
  if(data?.version===undefined && isObject(data) && ['weights','done','chosen'].some(k=>k in data))data=migrateLegacy(data);
  validateStore(data);
  const current=load(false);
  const byId=new Map(current.history.map(s=>[s.id,s]));
  let added=0;
  for(const h of data.history) if(!byId.has(h.id) && current.active?.id!==h.id){byId.set(h.id,h);added++;}
  const groupIds=new Set(current.customGroups.map(g=>g.id));
  const calendarIds=new Set(current.calendarEntries.map(e=>e.id));
  const merged={...data,calendarEntries:[...current.calendarEntries,...data.calendarEntries.filter(e=>!calendarIds.has(e.id))],
    customGroups:[...current.customGroups,...data.customGroups.filter(g=>!groupIds.has(g.id))],
    exerciseNotes:{...data.exerciseNotes,...current.exerciseNotes},
    intensityOverrides:{...data.intensityOverrides,...current.intensityOverrides},
    muscleOverrides:{...data.muscleOverrides,...current.muscleOverrides},
    active:current.active || (byId.has(data.active?.id)?null:data.active),
    history:[...byId.values()].sort((a,b)=>b.endAt-a.endAt),favorites:[...new Set([...current.favorites,...data.favorites])],
    recent:[...new Set([...current.recent,...data.recent])].slice(0,49),legacy:current.legacy||data.legacy};
  if(data.prefs.programLoads===undefined && current.prefs.programLoads!==undefined) {
    merged.prefs.programLoads=current.prefs.programLoads;
  }
  localStorage.setItem(BEFORE_IMPORT,rawBackup());save(merged);return added;
}
export function clearLocal(){
  requireWriter();localStorage.removeItem(KEY);localStorage.removeItem(BEFORE_IMPORT);localStorage.removeItem(LEGACY);
  try{
    const drafts=globalThis.sessionStorage;
    for(let i=(drafts?.length||0)-1;i>=0;i--){const key=drafts.key(i);if(key?.startsWith('clab.custom-draft.'))drafts.removeItem(key);}
  }catch{/* Some private contexts disable sessionStorage. */}
  cached=null;cachedRaw=null;warning='';
}
export function exportCsv(store=readStore()){
  const columns=['sessionId','routineId','startAt','endAt','status','actualDurationSec','readiness','sessionRpe','sessionNotes','afterNotes','exerciseId','exercise','occurrence','set','side','loadType','load','unit','reps','durationSec','RPE','restSec','quality','notes','mean_m_s','peak_m_s','loss_pct','GCT_s','jump_cm','watts','device','conditions','metricType','groupName','blockMode','targetLoadType','targetLoad','targetLoadUnit','targetRpeMin','targetRpeMax','wodElapsedSec','wodFinishedAt','wodTimeCapSec'];
  const rows=[columns];
  for(const h of store.history)for(const l of h.setLogs.length?h.setLogs:[null]){
    const m=l?.metrics||{};
    const rx=l?.prescription,load=rx?.targetLoad,wod=h.wodClocks?.[l?.blockId],block=h.plan.blocks.find(b=>b.id===l?.blockId);
    rows.push([h.id,h.routineId,new Date(h.startAt).toISOString(),new Date(h.endAt).toISOString(),h.status,h.actualDuration,h.readinessNotes,h.sessionRpe,h.userNotes,h.afterNotes,l?.exerciseId,l&&exerciseById[l.exerciseId]?.nameKo,l?.occurrenceId,l?.setNo,l?.side,l?.loadType,l?.loadValue,l?.loadUnit,l?.reps,l?.durationSec,l?.rpeActual,l?.restActualSec,l?.qualityFlag,l?.notes,m.velocityMean,m.velocityPeak,m.velocityLoss,m.gct,m.jumpHeight,m.watts,m.device,m.conditions,m.metricType,
      h.plan.name ?? 'GROUP '+h.routineId,block?.mode ?? block?.type,load?.type,load?.value,load?.unit,rx?.rpeMin,rx?.rpeMax,
      wod?Math.floor(elapsedMs(wod.clock,h.endAt)/1000):null,wod?.finishedAt!=null?new Date(wod.finishedAt).toISOString():null,block?.timeCapSec]);
  }
  const cell=v=>{let t=String(v??'');if(/^[\s]*[=+@-]/.test(t)) t="'"+t;return '"'+t.replaceAll('"','""')+'"';};
  return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n');
}
