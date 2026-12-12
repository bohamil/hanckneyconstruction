// HC1. Same URLs and assignment rules for all visitors. No paid services.
(() => {
  'use strict';
  const key = 'hc_roof_trial_1';
  const now = Date.now();
  const close = Date.parse('2027-02-06T00:00:00-06:00');
  const finish = close + 14*86400000;
  const args = new URLSearchParams(location.search);
  const preview = args.get('hc_preview');
  let staff=false;
  try { staff=/(?:^|;\s*)hc_staff=1(?:;|$)/.test(document.cookie || ''); } catch (_) {}
  const internal = ['A','B'].includes(preview) || args.has('debug_tracking') || staff;
  const live = ['hackney-construction.com','www.hackney-construction.com'].includes(location.hostname);
  let record = null;
  try {
    if (internal || !live) {
      record = {arm:preview==='B'?'B':'A'};
    } else if (now >= finish) {
      localStorage.removeItem(key);
    } else {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved && /^[AB]$/.test(saved.arm) && /^[0-9a-f]{12}$/.test(saved.ref) &&
          Number.isSafeInteger(saved.start) && saved.start < close && saved.start <= now) {
        record = saved;
      } else if (now < close) {
        const bytes=crypto.getRandomValues(new Uint8Array(7));
        const fresh={arm:bytes[0]<128?'A':'B',start:now,
          ref:Array.from(bytes.slice(1),n=>n.toString(16).padStart(2,'0')).join('')};
        localStorage.setItem(key,JSON.stringify(fresh));
        record=fresh;
      }
    }
  } catch (_) { record=null; } // Blocked storage keeps the default page and estimate flow intact.

  const test = window.hcRoof = {
    preview:internal || !live, arm:'', ref:'', start:0, key,
    mount(){
      const alt=document.getElementById('hc-redesign');
      const page=document.documentElement;
      try {
        if (record?.arm==='B') {
          if (!alt?.content?.querySelector('main')) return;
          document.body.replaceChildren(alt.content);
          document.body.className='';
          for (const style of document.querySelectorAll('link[data-design="A"]')) style.disabled=true;
          document.getElementById('hc-theme').media='all';
          const color=document.querySelector('meta[name="theme-color"]');
          if(color) color.content='#fffaef';
        } else alt?.remove();
        if(record?.ref) {
          test.arm=record.arm;
          test.ref=record.ref;
          test.start=record.start;
        }
        page.dataset.design=record?.arm || 'A';
        if(test.preview){
          const hint=document.createElement('div');
          hint.style.cssText='padding:8px 14px;background:#ffde97;color:#172c32;text-align:center;font:600 14px system-ui';
          hint.textContent='Preview '+page.dataset.design+' · Tracking and requests are off. ';
          const back=document.createElement('a');
          back.href=location.pathname+location.hash;
          back.style.color='inherit';back.textContent='Exit preview';
          hint.append(back);
          document.body.prepend(hint);
        }
      } finally {page.removeAttribute('data-switching');}
    }
  };
  if(record?.arm==='B') document.documentElement.setAttribute('data-switching','');
})();
