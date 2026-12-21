(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const config = window.MOVEMATCH_CONFIG;
  const engine = window.MoveMatchEngine;
  const modal = $('#planner');
  const form = $('#move-form');
  const field = name => form.elements.namedItem(name);
  const value = name => field(name).value.trim();
  const panel = $('.steps');
  const next = $('#next');
  const back = $('#back');
  const status = $('#status');
  const menu = $('#menu');
  const office = () => value('move_type') === 'Office / Commercial';
  const items = () => office() ? [] : $$('.chips input:checked').map(node => node.value);
  const date = field('move_date');
  const visit = field('office_visit_date');
  const flexible = field('flexible_date');
  const query = new URLSearchParams(location.search);
  const preview = ![config.siteUrl,'https://www.movematchsf.com'].includes(location.origin);
  const confirm = $('#confirmation');
  const contact = $('#message');
  const analytics = window.MoveMatchAnalytics;
  function attribute() {
    field('source').value = (query.get('utm_source') || query.get('source') || 'website').slice(0,120);
    field('campaign').value = (query.get('utm_campaign') || 'organic').slice(0,120);
  }
  attribute();
  $('#year').textContent = new Date().getFullYear();
  let step = 1;
  let sending = false;
  let opener;

  const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const mobile = isApple || /Android|Mobile/i.test(navigator.userAgent);
  const textBody = 'Hey Dmitry! I’m planning a move in the Bay Area. Could you help me get an estimate?';
  const photoBody = 'Hi Dmitry! I’m not sure which plan fits my move. Could you take a look at this photo?';
  const sms = body => 'sms:' + config.phoneE164 + (isApple ? '&' : '?') + 'body=' + encodeURIComponent(body);
  $$('[data-contact]').forEach(link => {
    const kind = link.dataset.contact;
    link.hidden = !(kind === 'email' ? config.email : config.phoneE164);
    if (kind === 'email') {
      link.href = 'mailto:' + config.email + '?subject=Help%20with%20my%20move';
      if (link.textContent.includes('@')) $('span',link).textContent = config.email;
    } else if (kind === 'phone') {
      link.href = 'tel:' + config.phoneE164;
      if (/\d/.test(link.textContent)) $('span',link).textContent = config.phoneDisplay;
      link.setAttribute('aria-label','Call Dmitry at ' + config.phoneDisplay);
    } else {
      link.href = sms(link.dataset.entry === 'photo' ? photoBody : textBody);
    }
    link.addEventListener('click', e => {
      analytics?.contact(kind);
      if (kind !== 'text' || mobile || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      $('#compose').href = link.href;
      $('.number',contact).textContent = config.phoneDisplay;
      $('.sms-code',contact).hidden = config.phoneE164 !== '+16506193715';
      $('#draft-help').textContent = $('.sms-code',contact).hidden
        ? 'Text me your moving date and the two neighborhoods. Photos welcome.'
        : 'Scan with your phone to start a text. You can add photos in your messaging app.';
      contact.showModal();
    });
  });
  $('.dismiss',contact).addEventListener('click',() => contact.close());
  $$('.plan-list details').forEach(card => card.addEventListener('toggle',() => {
    if (card.open) analytics?.plan('open',$('[data-plan]',card).dataset.plan);
  }));

  function toggleMenu(open) {
    $('#navigation').classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
  document.addEventListener('focusin', e => { if (!e.target.closest('.nav')) toggleMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      toggleMenu(false);
      menu.focus();
    }
  });

  function today() {
    // The service area uses Pacific calendar days, even for customers moving from out of state.
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'
    }).formatToParts(new Date());
    return ['year','month','day'].map(k => parts.find(p => p.type === k).value).join('-');
  }

  // Keep the original date controls for Netlify, constraints and desktop input.
  // Mobile users choose a day directly without opening the system picker.
  function installCalendar() {
    const picker = $('#calendar');
    const days = $('.calendar-days',picker);
    const prev = $('[data-shift="-1"]',picker);
    const nextMonth = $('[data-shift="1"]',picker);
    const triggers = new Map();
    const monthName = new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'});
    const dayName = new Intl.DateTimeFormat('en-US',{dateStyle:'full'});
    const pad = n => String(n).padStart(2,'0');
    let current, month;

    function refresh() {
      for (const [input,button] of triggers) {
        button.disabled = input.disabled;
        button.textContent = input.disabled ? 'Flexible' : input.value
          ? new Date(input.value + 'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
          : 'Select date';
        button.setAttribute('aria-label',button.dataset.title + ', ' + button.textContent);
      }
    }

    function paint() {
      const year = month.getFullYear();
      const m = month.getMonth();
      const prefix = year + '-' + pad(m + 1);
      const count = new Date(year,m + 1,0).getDate();
      $('#calendar-month').textContent = monthName.format(month);
      prev.disabled = prefix <= current.min.slice(0,7);
      nextMonth.disabled = !!current.max && prefix >= current.max.slice(0,7);
      days.replaceChildren();
      for (let n = 1; n <= count; n++) {
        const iso = prefix + '-' + pad(n);
        const day = document.createElement('button');
        day.type = 'button';
        day.textContent = n;
        day.dataset.date = iso;
        day.setAttribute('aria-label',dayName.format(new Date(year,m,n)));
        day.setAttribute('aria-pressed',String(iso === current.value));
        if (iso === current.min) day.setAttribute('aria-current','date');
        if (n === 1) day.style.gridColumnStart = month.getDay() + 1;
        day.disabled = iso < current.min || (!!current.max && iso > current.max);
        days.append(day);
      }
    }

    function choose(iso) {
      current.value = iso;
      current.dispatchEvent(new Event('input',{bubbles:true}));
      current.dispatchEvent(new Event('change',{bubbles:true}));
      refresh();
      picker.close();
    }

    for (const input of [date,visit]) {
      const label = input.parentElement;
      const button = document.createElement('button');
      button.type = 'button';
      button.id = input.name + '-trigger';
      button.className = 'date-trigger';
      button.dataset.title = label.textContent.trim();
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls','calendar');
      label.htmlFor = button.id;
      // Move the original control out of the label to prevent native activation.
      const container = document.createElement('div');
      if (label.dataset.for) {
        container.dataset.for = label.dataset.for;
        delete label.dataset.for;
      }
      container.className = 'date-container';
      label.before(container);
      input.hidden = true;
      container.append(label,input);
      label.append(button);
      triggers.set(input,button);
      button.addEventListener('click', () => {
        syncDates();
        current = input;
        $('#calendar-label').textContent = button.dataset.title;
        let start = current.value || current.min;
        if (current.max && start > current.max) start = current.max;
        if (start < current.min) start = current.min;
        month = new Date(start.slice(0,7) + '-01T12:00:00');
        paint();
        picker.showModal();
        const initial = $('button[aria-pressed="true"]:enabled',days) || $('button:enabled',days);
        initial?.focus({preventScroll:true});
      });
    }
    days.addEventListener('click',e => {
      const day = e.target.closest('button[data-date]');
      if (day && !day.disabled) choose(day.dataset.date);
    });
    for (const button of [prev,nextMonth]) {
      button.addEventListener('click',() => {
        month.setMonth(month.getMonth() + Number(button.dataset.shift));
        paint();
      });
    }
    $('#calendar-clear').addEventListener('click',() => choose(''));
    $('#calendar-cancel').addEventListener('click',() => picker.close());
    picker.addEventListener('click',e => { if (e.target === picker) picker.close(); });
    picker.addEventListener('close',() => triggers.get(current)?.focus({preventScroll:true}));
    return {refresh, target: input => triggers.get(input) || input};
  }

  const calendar = (navigator.maxTouchPoints > 0 || matchMedia('(max-width: 760px)').matches)
    ? installCalendar() : null;

  function syncDates() {
    date.min = visit.min = today();
    date.disabled = flexible.checked;
    date.required = !flexible.checked;
    visit.max = !date.disabled && date.value >= date.min ? date.value : '';
    calendar?.refresh();
  }

  function switchType() {
    const type = office() ? 'office' : 'home';
    $$('[data-for]',form).forEach(group => {
      group.hidden = group.dataset.for !== type;
      $$('input,select,textarea', group).forEach(el => el.disabled = group.hidden);
    });
    syncDates();
  }

  function channel() {
    const reply = value('preferred_reply');
    for (const key of ['customer_phone','customer_email']) {
      const active = (key === 'customer_email') === (reply === 'Email');
      const control = field(key);
      control.disabled = !active;
      control.required = active;
      control.closest('label').hidden = !active;
    }
    const mode = {Text:'text',Email:'email',Call:'phone'}[reply];
    $('#consent-text').textContent = 'I agree to be contacted by ' + mode + ' about this request.';
  }

  function plan() {
    return engine.recommend({
      office: office(), priority: value('priority'), items: items(),
      access: value(office() ? 'office_access' : 'home_access'),
      size: value(office() ? 'office_size' : 'home_size'), timing: value('office_moving_window')
    });
  }

  function populatePlan() {
    const result = plan();
    field('recommended_style').value = result.style;
    field('consultation_type').value = result.consultation;
    field('special_items').value = items().join(', ') || 'None selected';
    field('special_items').disabled = office();
    $('#match').textContent = result.title;
    $('#reason').textContent = result.reason;
    $('#tasks').replaceChildren(...result.tasks.map(item => {
      const li = document.createElement('li');
      li.textContent = item;
      return li;
    }));
    return result;
  }

  function saveList() {
    const result = plan();
    const text = ['MoveMatch SF', result.title, value(office() ? 'office_size' : 'home_size'),
      '', result.reason, '', ...result.tasks.map(task => '[ ] ' + task),
      '', 'Planning checklist only. Confirm scope and pricing with your provider.',
      config.siteUrl, config.phoneDisplay, config.email].join('\n');
    const url = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'MoveMatch-SF-' + result.style.split(' ')[0] + '-checklist.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url),60000);
  }

  function summary(result) {
    const formatted = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US',
      {month:'short',day:'numeric',year:'numeric'});
    const when = flexible.checked ? 'Flexible date' : formatted(date.value);
    $('#summary-route').textContent = value('moving_from') + ' to ' + value('moving_to');
    const lines = [when + ' · ' + value(office() ? 'office_size' : 'home_size')];
    if (office()) lines.push('Visit requested for ' + formatted(visit.value),value('office_site_address'));
    else {
      const selected = field('priority').selectedOptions[0].textContent;
      lines[0] += ' · ' + selected;
      if (selected !== result.style) lines.push('Suggested plan: ' + result.style);
      if (items().length) lines.push(items().join(', '));
    }
    $('#summary-type').textContent = lines.join('\n');
  }

  function clearErrors() {
    status.textContent = '';
    $('#fallback').hidden = true;
    $$('[aria-invalid]',form).forEach(el => {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
  }

  function submitText() {
    return office() ? 'Request an on-site visit' : 'Send my request';
  }

  function show(n) {
    step = n;
    clearErrors();
    $$('[data-step]',form).forEach(part => part.hidden = Number(part.dataset.step) !== n);
    switchType();
    channel();
    const result = populatePlan();
    const title = $('#wizard-title');
    if (n === 1) {
      title.textContent = office() ? 'Plan an office move' : 'Plan my move';
      next.textContent = 'Continue';
    } else {
      title.textContent = 'How can I reach you?';
      $('#preview-notice').hidden = !preview;
      summary(result);
      next.textContent = submitText();
      analytics?.step(n);
    }
    $('#progress-text').textContent = 'Step ' + n + ' of 2';
    back.hidden = n === 1;
    title.focus({preventScroll:true});
    modal.scrollTop = 0;
  }

  function open(button) {
    opener = button.closest('nav') && menu.offsetWidth ? menu : button;
    const type = button.dataset.start;
    const choice = button.dataset.plan;
    if (type !== 'resume') {
      const isOffice = type === 'office';
      if (isOffice !== office() || choice) {
        field('consent_to_contact').checked = false;
        $('#extras').open = $('#checklist').open = false;
        step = 1;
      }
      field('move_type').value = isOffice ? 'Office / Commercial' : 'Residential';
      if (choice) {
        field('priority').value = {
          Essential:'Budget / streamlined',Protected:'Extra care','White Glove':'Premium / specialty'
        }[choice];
        analytics?.plan('choose',choice);
      }
    }
    modal.showModal();
    analytics?.open();
    show(step);
  }

  function invalid(control) {
    const val = control.value.trim();
    if (control.type === 'checkbox' && control.required && !control.checked) return 'Please confirm we can contact you about this request.';
    if (control.required && !val) {
      if (control.type === 'date') return control === visit ? 'Choose a preferred visit date.' : 'Choose a moving date or mark it as flexible.';
      if (control.tagName === 'SELECT') return office() ? 'Choose your office size.' : 'Choose your home size.';
      if (control.name === 'moving_from') return 'Where are you moving from?';
      if (control.name === 'moving_to') return 'Where are you moving to?';
      return 'Please enter ' + control.closest('label').firstChild.textContent.toLowerCase().trim() + '.';
    }
    if (control.type === 'date' && val < control.min) return 'Please choose today or a future date.';
    if (control === visit && visit.max && val > visit.max) return 'The visit must be on or before the move date.';
    if (/^moving_(from|to)$/.test(control.name) && (val.length < 2 || (/^\d+$/.test(val) && val.length !== 5))) {
      return 'Enter a neighborhood, city or five-digit ZIP code.';
    }
    if (control.name === 'customer_phone' && !engine.hasPlausiblePhone(val)) return 'Enter a valid phone number, including the area or country code.';
    if (control.type === 'email' && !control.validity.valid) return 'Enter a valid email address.';
    if (!control.validity.valid) return 'Please check this field.';
  }

  function validate(n) {
    const section = $('[data-step="' + n + '"]');
    for (const input of $$('input,select,textarea',section)) {
      if (input.disabled) continue;
      const issue = invalid(input);
      if (!issue) continue;
      if (step !== n) show(n);
      status.textContent = issue;
      const target = calendar?.target(input) || input;
      target.setAttribute('aria-invalid','true');
      target.setAttribute('aria-describedby','status');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'center',behavior:'instant'});
      return false;
    }
    return true;
  }

  function setBusy(flag) {
    sending = flag;
    next.disabled = back.disabled = $('#close').disabled = flag;
    panel.inert = flag;
    next.textContent = flag ? 'Sending…' : submitText();
  }

  async function send() {
    if (preview) {
      status.textContent = 'Preview only. No information was sent.';
      return;
    }
    populatePlan();
    const body = engine.encodeRequest(new FormData(form));
    setBusy(true);
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(),18000);
    try {
      const response = await fetch('/', {
        method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body,signal:abort.signal
      });
      if (!response.ok) throw new Error('Submission failed');
    } catch {
      status.textContent = 'I couldn’t confirm delivery. Your details are still here. Try again or contact me directly.';
      $('#fallback').hidden = false;
      return;
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
    const reply = {Text:'text you',Email:'email you',Call:'give you a call'}[value('preferred_reply')];
    $('#next-steps').textContent = 'I’ll review the details and ' + reply +
      (office() ? ' to arrange an on-site visit.' : ' about the next steps for your move.');
    form.reset();
    field('move_type').value = 'Residential';
    attribute();
    $('#extras').open = $('#checklist').open = false;
    step = 1;
    modal.close();
    confirm.showModal();
    confirm.scrollTop = 0;
    analytics?.submitted();
  }

  $$('[data-start],[data-plan]').forEach(button => button.addEventListener('click', () => open(button)));
  $('#close').addEventListener('click', () => modal.close());
  modal.addEventListener('cancel',e => { if (sending) e.preventDefault(); });
  modal.addEventListener('close',() => { if (!confirm.open) opener?.focus({preventScroll:true}); });
  $$('button',confirm).forEach(el => el.addEventListener('click',() => confirm.close()));
  confirm.addEventListener('close',() => opener?.focus({preventScroll:true}));
  $('#download').addEventListener('click',saveList);
  back.addEventListener('click',() => show(1));
  $('#edit').addEventListener('click',() => show(1));
  form.addEventListener('input',clearErrors);
  form.addEventListener('change', e => {
    const control = e.target;
    if (control.name === 'preferred_reply') {
      field('consent_to_contact').checked = false;
      channel();
    }
    if (control === date || control === flexible) syncDates();
    if (step === 1) {
      field('consent_to_contact').checked = false;
      populatePlan();
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    clearErrors();
    syncDates();
    for (let n = 1; n <= step; n++) if (!validate(n)) return;
    if (step === 1) show(2);
    else await send();
  });

  if (location.hash === '#how') $('#how').open = true;
})();
