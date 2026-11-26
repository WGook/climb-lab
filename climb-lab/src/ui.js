const shapes = {
  link:'<path d="m10 13 4-4m-6 1 3-3a4 4 0 0 1 6 6l-2 2m1-1-3 3a4 4 0 0 1-6-6l2-2"/>',
  edit:'<path d="m4 20 4-1L20 7l-3-3L5 16zM14 7l3 3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  home:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  program:'<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  library:'<path d="M4 4h4v16H4zM11 4h3v16h-3zM16 5l3-1 4 15-3 1z"/>',
  history:'<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3v5h5M12 7v5l3 2"/>',
  settings:'<path d="m10 3 4 0 .6 2.4 2 .9 2.3-.8 2 3.4-1.8 1.7v2.7l1.8 1.8-2 3.4-2.4-.7-2 .9L14 21h-4l-.7-2.3-2-.9-2.3.8-2-3.5 1.8-1.7v-2.7L3 9l2-3.5 2.3.8 2-.9z"/><circle cx="12" cy="12" r="3"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  pulse:'<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',upRight:'<path d="M6 18 18 6M6 6h12v12"/>',
  chev:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m6 9 6 6 6-6"/>', back:'<path d="m14 5-7 7 7 7"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  local:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  tune:'<path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  play:'<path d="M6 3.8a.6.6 0 0 1 .9-.5L21 11.5a.6.6 0 0 1 0 1L6.9 20.7a.6.6 0 0 1-.9-.5z" fill="currentColor" stroke="none"/>',
  dumbbell:'<path d="m8 16 8-8M3 14l7 7M14 3l7 7M2 17l5 5M17 2l5 5"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8L21 9h-8z"/>',
  mountain:'<path d="m2 20 8.5-15 5 9L18 10l5 10zM7.5 10.5l3 2 2-2"/>',
  bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m4 12 5 5L20 6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  signal:'<path d="M4 20v-4M10 20v-8m6 8V8m5 12V4"/>',
  cycle:'<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h14M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H4"/>',
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  book:'<path d="M3 4h6c2 0 3 1 3 2 0-1 1-2 3-2h6v15h-6c-2 0-3 1-3 2 0-1-1-2-3-2H3zM12 6v15"/>',
  expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  flip:'<path d="M12 3v18M8 7v10H2zm8 0v10h6z"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  flame:'<path d="M14 3c0 6 6 8 6 12a8 8 0 0 1-16 0c0-3 2-7 5-10 0 4 1 5 2 6 2-2 3-5 3-8z"/>',
  guide:'<circle cx="12" cy="12" r="9"/><path d="m9 15 2-4 4-2-2 4z"/>',
  layers:'<path d="m3 7 9-4 9 4-9 4zM3 12l9 4 9-4m-18 5 9 4 9-4"/>',
  cloud:'<path d="M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13-1 5.5 5.5 0 0 1 0 11z"/>',
  dot:'<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>'
};
export function icon(name,size=18){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(shapes[name]||'')+'</svg>';}
export const mark = '<svg viewBox="0 0 46 37" fill="none" aria-hidden="true"><path d="m0 31 15-26h8L8 31zM13 31 28 5h8L21 31zM28 31l8-14 8 14z" fill="currentColor"/></svg>';
export function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function notify(message){const el=document.querySelector('#notice');el.textContent=message;el.classList.add('show');clearTimeout(el._timeout);el._timeout=setTimeout(()=>el.classList.remove('show'),3200);}
export function dateText(value=Date.now(),long=false){const d=new Date(value);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',...(long?{weekday:'long'}:{})}).format(d):'—';}
export function modal(title,html,onMount){
 const d=document.querySelector('#dialog');
 if(d.open)d.close();
 d.setAttribute('aria-labelledby','dialog-title');
 d.innerHTML='<div class="modal-top"><h2 id="dialog-title">'+esc(title)+'</h2><button class="icon-btn" aria-label="닫기" data-close>'+icon('close')+'</button></div>'+html;
 d.showModal();d.querySelector('[data-close]').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d && (e.offsetX<0 || e.offsetY<0 || e.offsetX>d.clientWidth || e.offsetY>d.clientHeight))d.close();};
 onMount?.(d);return d;
}
