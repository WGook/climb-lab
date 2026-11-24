import {buildPlan, exercises, sequence} from '../src/domain.js';
import {readStore} from '../src/athlete.js';
type SetPrescription={exerciseId:string;occurrenceId:string;sets:number;rpeMin:number;rpeMax:number};
type Exercise={id:string;nameKo:string;nameEn:string;aliases:string[];equipment:string};
const allExercises:Exercise[]=exercises;
const planned:SetPrescription[]=sequence(buildPlan('A',{budget:40} as any));
const favorites:string[]=readStore().favorites;
void [allExercises,planned,favorites];
