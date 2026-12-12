// Shared by the browser preview and the intake worker. The worker always rechecks the input.
(() => {
  const services = ['replace','repair','storm','metal','fresh','exterior','radon','other'];
  const colors = ['Charcoal','Weathered oak','Slate blue','Pine green','Barn red'];
  function assess(input) {
    const read = key => typeof input?.[key] === 'string' ? input[key].trim() : '';
    const person = read('person').replace(/\s+/g, ' ');
    const town = read('town').replace(/\s+/g, ' ');
    const notes = read('notes');
    const phone = read('phone').replace(/[\s()+.\-]/g,'').replace(/^1(?=\d{10}$)/,'');
    const service = read('service');
    if (input?.website) return {error:'Unable to submit this request. Please call us.'};
    if (!services.includes(service)) return {error:'Please choose a project type.'};
    if (!/^[0-9]{10}$/.test(phone)) return {error:'Please enter a 10-digit phone number.'};
    if (!person || person.length>80) return {error:'Please enter your name.'};
    if (!town || town.length>80 || (/^\d+$/.test(town) && !/^\d{5}$/.test(town))) {
      return {error:'Please enter your property town or five-digit ZIP code.'};
    }
    if (notes.length>1200) return {error:'Keep the project details under 1,200 characters.'};

    // Route ambiguous offers for human review. Never reject on an isolated keyword or area code.
    const text = [person,town,notes].join(' ').normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
    const offer = /\b((?:we|i) (?:can |offer|help|provide|specialize|build|sell|develop|work with)|our (?:agency|team|company|software)|book (?:a |your )?(?:call|demo)|free (?:audit|trial)|interested in (?:a |more |our )|would you (?:like|be interested)|grow your|for roofers|more (?:jobs|leads)|schedule (?:a |your )?demo)/.test(text);
    const pitch = /\b(seo|leads?|lead generation|backlinks?|digital marketing|marketing (?:services|agency|campaign)|ai[ -](?:powered|agents?|assistants?|receptionists?|automation|chatbots?|services?|tools?|solutions?|systems?|phone|answering)|(?:offer|sell|provide) ai|(?:build|design|sell) websites?|web(?:site)? (?:design|development|traffic|rankings?|audit)|google (?:rankings?|ads)|rank (?:higher|your)|virtual assistants?|appointment setting|your website|digital agency|cold email|your business|roofing companies|more customers|sales (?:calls|team|automation)|more booked appointments)\b/.test(text);
    const link = /https?:\/\/|www\.|calendly\.com\//.test(text);
    const queue = (offer && pitch) || (link && (pitch || offer)) ? 'review' : 'inbox';
    const sample = colors.includes(read('sample')) ? read('sample') : '';
    const campaign = ['gbp_profile','chariton_farmhouse','roof_repair','roof_replacement'].includes(read('campaign')) ? read('campaign') : '';
    const variant = ['A','B'].includes(read('variant')) ? read('variant') : '';
    const source = [...services,'home','town','blog'].includes(read('source')) ? read('source') : '';
    return {queue, data:{person,town,phone,service,notes,sample,campaign,variant,source}};
  }
  globalThis.HackneyIntake = {assess};
})();
