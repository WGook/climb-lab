// All mutations share one synchronous localStorage document. Web Locks grants a single
// visible writer across same-origin tabs while other tabs continue to read the log.
const supported = typeof document!=='undefined' && typeof navigator.locks?.request==='function';
let owner=!supported;
let release;
let requestInFlight=false;
let fallback=false;
async function claim() {
  if(!supported||fallback||document.hidden||owner||requestInFlight)return;
  requestInFlight=true;
  let settle;
  const attempted=new Promise(resolve=>{settle=resolve;});
  navigator.locks.request('climb-lab-personal-records-v2',{ifAvailable:true},async lock=>{
    requestInFlight=false;
    if(!lock || document.hidden){settle();return;}
    owner=true;settle();
    await new Promise(resolve=>{release=resolve;});
    release=null;owner=false;
  }).catch(()=>{requestInFlight=false;fallback=true;owner=true;settle();});
  await attempted;
}
function relinquish(){
  if(release){owner=false;release();}
}
if(supported){
  await claim();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)relinquish();else void claim();});
  window.addEventListener('pagehide',relinquish);
  window.addEventListener('pageshow',()=>void claim());
  window.addEventListener('focus',()=>void claim());
  // When two windows remain visible, acquire after the first writer closes.
  setInterval(()=>{if(!owner&&!document.hidden)void claim();},700);
}
export function requireWriter() {
  if(supported&&!owner&&!fallback){
    void claim();
    const message='다른 탭에서 기록을 사용 중입니다. 먼저 해당 탭을 닫고 다시 시도해 주세요.';
    if(globalThis.CustomEvent)window.dispatchEvent(new CustomEvent('climb-storage-message',{detail:message}));
    throw new Error(message);
  }
}
export const canWrite = ()=>!supported||owner||fallback;
