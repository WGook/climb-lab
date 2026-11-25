const loadTypes = {external:'외부 중량', added:'가중', assisted:'보조', bodyweight:'맨몸'};

export function targetLoadLabel(load){
  if(!load)return '미지정';
  if(load.type==='bodyweight')return loadTypes.bodyweight;
  return (load.type==='external'?'':loadTypes[load.type]+' ')+load.value+' '+load.unit;
}

export function programLoadKey(prescription){
  return prescription.occurrenceId+'/'+prescription.exerciseId;
}
