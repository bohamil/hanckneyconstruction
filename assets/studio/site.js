(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const track = window.hackneyEvent || (() => {});
  const quote = $('#quote-form');
  const nav = $('#nav');
  if (nav) {
    const menu = $('.menu');
    const services = $('.services-menu');
    const updateMenu = open => {
      nav.classList.toggle('open',open);
      menu.setAttribute('aria-expanded',String(open));
      if (!open) services.open = false;
    };
    menu.onclick = () => updateMenu(!nav.classList.contains('open'));
    document.addEventListener('click', e => {
      if (!e.target.closest('.services-menu')) services.open = false;
      if (!e.target.closest('.bar') || e.target.closest('a')) updateMenu(false);
    });
    document.addEventListener('keydown',e => {
      if (e.key !== 'Escape') return;
      if (services.open) {
        services.open = false;
        services.querySelector('summary').focus();
      } else if (nav.classList.contains('open')) {
        updateMenu(false);
        menu.focus();
      }
    });

    const sticky = $('.sticky-call');
    function refreshSticky(){
      sticky.classList.toggle('visible',scrollY > 360 && (!quote || quote.getBoundingClientRect().top > innerHeight));
    }
    window.addEventListener('scroll',refreshSticky,{passive:true});
    window.addEventListener('resize',refreshSticky);
    refreshSticky();
  }
  if (!quote) return;

  const fields = quote.elements;
  const send = quote.querySelector('button[type=submit]');
  const status = $('#response');
  const params = new URLSearchParams(location.search);
  const save = (key,v) => { try { sessionStorage.setItem('hc_'+key,v); } catch {} };
  const read = key => { try { return sessionStorage.getItem('hc_'+key) || ''; } catch { return ''; } };
  const attribution = window.hackneyAttribution || {};
  const service = params.get('service') || attribution.service;
  if (service && [...fields.service.options].some(option => option.value === service)) fields.service.value = service;
  if (attribution.town) fields.town.value = attribution.town;
  all('[data-service]').forEach(a => {
    a.onclick = () => { fields.service.value = a.dataset.service; };
  });

  if ($('#quiz')) {
    function changeColor(btn,chosen){
      all('[data-tone]').forEach(b => b.setAttribute('aria-pressed', String(b===btn)));
      const label = btn.getAttribute('aria-label');
      $('.scene svg').style.fill = btn.dataset.tone;
      $('#shade').textContent = label;
      $('#sample-name').textContent = label;
      $('.sample').hidden = false;
      fields.sample.checked = true;
      fields.sample.value = label;
      if (chosen) {
        save('color', label);
        track('roof_color_preview',{roof_color:label});
      }
    }
    all('[data-tone]').forEach(btn => {
      btn.onclick = () => changeColor(btn,true);
      if (read('color') === btn.getAttribute('aria-label')) changeColor(btn,false);
    });
    fields.sample.onchange = () => save('color',fields.sample.checked ? fields.sample.value : '');

    const frames = [...all('.frames figure')];
    let frame = 0;
    all('[data-slide]').forEach(btn => btn.onclick = () => {
      frame = (frame + frames.length + Number(btn.dataset.slide)) % frames.length;
      frames.forEach((f,i) => {f.hidden = i !== frame;});
      track('gallery_view',{gallery_index:frame,click_location:'gallery'});
    });

    // The quiz suggests questions for an inspection, never a remote diagnosis.
    const quiz = $('#quiz');
    const steps = $('#steps');
    const questions = [
      ['What got you thinking about your roof?', ['A leak or ceiling stain','Recent hail or wind','Age or worn shingles','I want a new look']],
      ['How old is the roof?', ['Under 10 years','10 to 19 years','20 years or more','I’m not sure']],
      ['How much trouble have you noticed?', ['One spot','Several areas or repeat leaks','No visible damage','I can’t tell']]
    ];
    const results = {
      storm:['Start with storm photos.','Ask Cody to document the shingles, flashing and vents. Photos can help you compare isolated repairs with wider damage.','Request a storm inspection'],
      repair:['Start with a repair check.','Ask where the water entered and whether the surrounding shingles are still sound. A single problem can often be fixed locally.','Request a repair check'],
      replace:['Compare replacement options.','Ask for a shingle and a metal estimate, including tear-off, ventilation and the price per sheet if the decking needs work. Ask whether a repair could buy you time.','Compare new roofs'],
      other:['Get a baseline inspection.','Ask for photos of the roof’s condition and what changes to watch for. You may have time to plan before making a big decision.','Get a free inspection']
    };
    let answers=[];
    function renderQuiz(){
      const i=answers.length;
      if(i < questions.length) {
        const [title,options]=questions[i];
        steps.innerHTML = '<div class="label">Roof quiz · '+(i+1)+' of 3</div><h2 tabindex="-1" id="quiz-title">'+title+'</h2>';
        options.forEach((option,index) => {
          const button = document.createElement('button');
          button.className='answer';
          button.textContent=option;
          button.append($('#primary .icon').cloneNode(true));
          button.onclick=()=>{ answers.push(index); renderQuiz(); };
          steps.append(button);
        });
      } else {
        const [concern,age,extent]=answers;
        const recommend = concern===1 ? 'storm' :
          extent===1 || concern===3 || (age===2 && concern!==0) ? 'replace' :
          concern===0 || extent===0 ? 'repair' : 'other';
        const [title,body,label]=results[recommend];
        const extra=concern===0 ? '<p>For an active leak, <a href="tel:+16412038046">call Cody directly</a> so he can check availability.</p>' : '';
        steps.innerHTML='<div class="label">Your next step</div><h2 tabindex="-1" id="quiz-title">'+title+'</h2><p>'+body+'</p>'+extra+'<a class="btn" href="#quote">'+label+'</a>';
        steps.querySelector('.btn').onclick=()=>{
          fields.service.value=recommend;
          quiz.close();
          setTimeout(()=>fields.service.focus({preventScroll:true}),50);
        };
        track('roof_quiz_complete',{recommendation:recommend},'quiz_complete');
      }
      if(i) {
        const back=document.createElement('button');
        back.className='back';
        back.textContent='← Back';
        back.onclick=()=>{ answers.pop();renderQuiz(); };
        steps.append(back);
      }
      $('#quiz-title').focus();
    }
    all('[data-quiz]').forEach(button => button.onclick=()=>{
      answers=[];
      quiz.showModal();
      renderQuiz();
      track('roof_quiz_start');
    });
    $('.dismiss').onclick=()=>quiz.close();
    quiz.onclick=e=>{
      const bounds=quiz.getBoundingClientRect();
      if(e.target===quiz && (e.clientX<bounds.left || e.clientX>bounds.right || e.clientY<bounds.top || e.clientY>bounds.bottom)) quiz.close();
    };

  }
  // Use the business's existing Google Form. Only its confirmation page can acknowledge a receipt.
  const test=window.hcRoof || {};
  const preview=test.preview || !['hackney-construction.com','www.hackney-construction.com'].includes(location.hostname);
  let sending=false;
  const confirm=$('#property-check');
  const message=(text,warning=false)=>{
    status.textContent=text;
    status.classList.toggle('error',warning);
    if(text)status.focus();
  };
  if (preview) send.textContent='Check sample request';
  send.disabled=false;
  quote.addEventListener('input',()=>{
    track('quote_form_start',{},'quote_form_start');
    if(!sending)message('');
  });
  quote.addEventListener('submit',event=>{
    event.preventDefault();
    if(sending || !quote.reportValidity())return;
    const input=Object.fromEntries(new FormData(quote));
    Object.assign(input,{source:attribution.source || 'home',campaign:attribution.campaign});
    const result=HackneyIntake.assess(input);
    if(result.error) {message(result.error,true);return;}
    const held=result.queue==='review';
    if(held && !fields.property.checked){
      confirm.hidden=false;
      track('quote_pitch_check',{},'screen');
      message('We only take property requests here. If this is about work on a property, check the box above or call (641) 203-8046.',true);
      fields.property.focus();
      return;
    }
    if(preview){
      message('Preview only. No information was sent.');
      return;
    }
    const d=result.data;
    const lines=[held?'[REVIEW] Confirm a property project':'Property estimate',
      fields.service.selectedOptions[0].textContent+' in '+d.town];
    if(test.arm){
      const cohort=new Date(test.start).toLocaleDateString('sv-SE',{timeZone:'America/Chicago'});
      const day=Math.max(0,Math.floor((Date.now()-test.start)/86400000));
      lines.push('[HC1-'+test.arm+'-'+test.ref+'] First visit '+cohort+' | Day '+day);
    }
    if(d.source || d.campaign)lines.push([d.source,d.campaign].filter(Boolean).join(' / '));
    if(d.sample)lines.push('Compare physical samples in '+d.sample);
    if(d.notes)lines.push('','Customer notes',d.notes);
    const receipt=document.createElement('form');
    receipt.hidden=true;
    receipt.method='post';
    receipt.action=quote.action;
    for(const [name,value] of Object.entries({
      fvv:'1',pageHistory:'0','entry.1248655158':d.person,
      'entry.1015733403':d.phone,'entry.1791722024':lines.join('\n')
    })){
      const el=document.createElement('input');
      el.type='hidden';el.name=name;el.value=value;receipt.append(el);
    }
    sending=true;
    send.disabled=true;
    message('Opening Google Forms for confirmation. If it does not open, call (641) 203-8046.');
    track('quote_submit_attempt',{service:d.service});
    document.body.append(receipt);
    receipt.submit();
    receipt.remove();
    setTimeout(()=>{if(sending){
      sending=false;send.disabled=false;
      message('If you didn’t see a confirmation, please retry or call (641) 203-8046.',true);
    }},15000);
  });
  addEventListener('pageshow',event=>{
    if(event.persisted){sending=false;send.disabled=false;message('');}
  });
})();
