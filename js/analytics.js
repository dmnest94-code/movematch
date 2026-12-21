(() => {
  'use strict';
  const id = window.MOVEMATCH_CONFIG?.analyticsMeasurementId;
  const site = window.MOVEMATCH_CONFIG?.siteUrl;
  if (!/^G-[A-Z0-9]+$/.test(id || '') || !site || location.origin !== site) return;
  const controls = document.getElementById('analytics-preference');
  const toggle = document.getElementById('analytics-toggle');
  if (!controls || !toggle) return;

  const key = 'movematch-analytics-v1';
  let allowed = false, started = false, viewed = false;
  const params = new URLSearchParams(location.search);
  const named = (params.get('utm_source') || params.get('source') || '').toLowerCase();
  let host = '';
  try { host = new URL(document.referrer).hostname; } catch {}
  const print = named === 'uber' && ['business_card','headrest_sign'].includes(params.get('utm_campaign'));
  const source = ['chatgpt_ads','openai_ads'].includes(named) ? 'chatgpt_ads'
    : named === 'reddit' || /(^|\.)reddit\.com$/.test(host) ? 'reddit'
    : print || ['qr','business_card','headrest'].includes(named) ? 'qr'
    : /(^|\.)chatgpt\.com$/.test(host) ? 'chatgpt'
    : host && host !== location.hostname ? 'other_referral' : 'direct_or_unknown';
  const seen = new Set();

  function send(event,fields = {}) {
    if (!allowed || !started) return;
    window.gtag('event', event, {...fields, send_to:id, traffic_origin:source, transport_type:'beacon'});
  }

  function start() {
    if (started) return;
    started = true;
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent','default',{
      analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',
      ad_personalization:'denied'
    });
    window.gtag('js',new Date());
    window.gtag('config',id,{
      send_page_view:false,
      page_location:site + '/',
      page_referrer:'',
      page_title:'MoveMatch SF',
      campaign_source:source,
      campaign_medium:source === 'chatgpt_ads' ? 'paid' : 'website',
      campaign_name:'movematch',
      ignore_referrer:true,
      allow_google_signals:false,
      allow_ad_personalization_signals:false,
      cookie_domain:location.hostname,
      cookie_expires:7776000
    });
    document.head.append(script);
  }

  function choose(on) {
    allowed = on;
    window['ga-disable-' + id] = !on;
    toggle.textContent = on ? 'Turn off optional analytics' : 'Allow optional analytics';
    toggle.setAttribute('aria-pressed', String(on));
    if (on) {
      start();
      if (!viewed) { viewed = true; send('page_view'); }
    } else if (started) {
      // Do not load or ping Google on opt-out; stop collection and clear our GA cookies.
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.split('=')[0].trim();
        if (name !== '_ga' && name !== '_ga_' + id.slice(2)) continue;
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
        document.cookie = name + '=; Max-Age=0; Path=/; Domain=' + location.hostname + '; Secure; SameSite=Lax';
      }
      window.location.reload();
    }
  }

  controls.hidden = false;
  let prior = null;
  try { prior = localStorage.getItem(key); } catch {}
  choose(prior === 'on');
  toggle.addEventListener('click', () => {
    const next = !allowed;
    try { localStorage.setItem(key,next ? 'on' : 'off'); }
    catch { if (!next) { window['ga-disable-' + id] = true; allowed = false; toggle.textContent = 'Allow optional analytics'; toggle.setAttribute('aria-pressed','false'); return; } }
    choose(next);
  });

  window.MoveMatchAnalytics = Object.freeze({
    open() {
      if (!allowed || seen.has('planner_open')) return;
      seen.add('planner_open');
      send('planner_open');
    },
    step(n) {
      if (!allowed || n !== 2) return;
      const event = 'planner_step_' + n;
      if (seen.has(event)) return;
      seen.add(event);
      send(event);
    },
    contact(channel) {
      // Only these constant event names leave the page. Never pass a link or draft.
      if (channel === 'phone') send('phone_click');
      if (channel === 'text') send('text_click');
      if (channel === 'email') send('email_click');
    },
    plan(action, choice) {
      if (!['Essential','Protected','White Glove'].includes(choice)) return;
      if (action === 'open') send('plan_open',{plan_name:choice});
      if (action === 'choose') send('plan_select',{plan_name:choice});
    },
    submitted() { send('generate_lead'); }
  });
})();
