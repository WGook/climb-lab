import {buildPlan,exerciseById} from './domain.js';
import {programLoadKey} from './load-targets.js';
const selections=new Map();
export function planSettings(id){
 if(selections.has(id))return selections.get(id);
 let options={};
 try{const saved=JSON.parse(sessionStorage.getItem('clab.plan.'+id)||'{}');if(saved&&typeof saved==='object')options=saved;}catch{}
 const state={choices:options.choices||{},gates:options.gates||{},straightBlocks:Array.isArray(options.straightBlocks)?options.straightBlocks:[],order:Array.isArray(options.order)?options.order:[]};
 selections.set(id,state);return state;
}
export function persistPlan(id){try{sessionStorage.setItem('clab.plan.'+id,JSON.stringify(planSettings(id)));}catch{}}
export function dayKey(){const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');}
export function readiness(prefs){
 if(prefs.readinessDate&&prefs.readinessDate!==dayKey())return ['정상'];
 return Array.isArray(prefs.readiness)?prefs.readiness:[prefs.readiness||'정상'];
}
export const availableBudget=prefs=>[40,50,60].includes(+prefs.timeBudget)?+prefs.timeBudget:60;
export function applyProgramLoads(plan,prefs){
 if(prefs.programLoads){
  for(const block of plan.blocks)for(const p of block.prescriptions){
   const load=prefs.programLoads[programLoadKey(p)];
   if(load)p.targetLoad={...load};
  }
 }
 return plan;
}
export function todayPlan(id,prefs){return applyProgramLoads(buildPlan(id,{...planSettings(id),budget:availableBudget(prefs),readiness:readiness(prefs)}),prefs);}
export function compatibleSlots(exId,prefs){
 const slots=[];
 for(const id of ['A','B','C']){
  const plan=todayPlan(id,prefs);
  for(const b of plan.blocks){
   if(b.options.length){
    for(const opt of b.options){
     const state=planSettings(id);
     const candidate=buildPlan(id,{...state,budget:availableBudget(prefs),readiness:readiness(prefs),choices:{...state.choices,[b.id]:opt.id},gates:{...state.gates,[opt.id]:true}});
     const picked=candidate.blocks.find(x=>x.id===b.id);
     if(picked?.selectedOptionId===opt.id&&picked.prescriptions.some(p=>p.exerciseId===exId))slots.push({id,block:b.id,option:opt.id,label:opt.label,title:b.title,gate:opt.gate,gateMessage:opt.gateMessage});
    }
   }else if(b.prescriptions.some(p=>p.exerciseId===exId))slots.push({id,block:b.id,option:b.selectedOptionId,label:exerciseById[exId].nameKo,title:b.title});
  }
 }
 return slots;
}
