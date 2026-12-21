/* Pure planning rules shared by the on-screen plan and its downloadable checklist. */
(() => {
  'use strict';
  function recommend({office, priority, items, access, size, timing}) {
    if (office) {
      const tasks = [
        'Bring a floor plan or count the desks, monitors and meeting rooms at each site.',
        'List any equipment that needs a separate vendor for disconnection or setup.',
        access === 'Elevator / loading dock' ? 'Check freight elevator reservations and loading dock hours.' :
          access === 'Stairs / restricted access' ? 'Note stair flights, tight corners and restricted access hours.' :
          access === 'Multiple locations' ? 'List the stops in order and choose a point of contact at each one.' :
          'Ask building management about loading zones, elevator access and insurance requirements.',
        timing === 'Flexible' ? 'Set the maximum downtime for each team and decide who moves first.' :
          'Confirm that both buildings allow access during your preferred window (' + timing.toLowerCase() + ').',
        'Choose someone to walk through the space with the estimator.'
      ];
      return { style: 'Office / Commercial', consultation: 'On-site estimate only',
        title: 'Your office walkthrough', reason: 'An estimate requires an in-person visit. We’ll contact you to confirm a time after you send your request.', tasks };
    }
    const art = items.includes('Artwork / antiques');
    const piano = items.includes('Piano / safe');
    const packing = items.includes('Full packing / unpacking');
    const electronics = items.includes('TVs / electronics');
    const large = items.includes('Oversized furniture');
    const tasks = [];
    let style = 'Essential';
    let reason = 'You want to keep costs down. Start with a box count and a list of furniture you’ll need help moving.';
    if (priority === 'Premium / specialty' || art || piano || packing) {
      style = 'White Glove';
      const needs = [art && 'art or antiques', piano && 'a piano or safe', packing && 'full packing'].filter(Boolean);
      reason = needs.length
        ? 'You flagged ' + needs.join(' and ') + '. Confirm materials, handling and setup with the mover before choosing a crew.'
        : 'You want specialized care. Review packing, transport and placement for each piece with your mover.';
    } else if (priority === 'Extra care' || electronics || large) {
      style = 'Protected';
      reason = electronics || large
        ? 'Your ' + [electronics && 'electronics', large && 'oversized furniture'].filter(Boolean).join(' and ') + ' may need extra padding. Ask what protection is included.'
        : 'Extra care is your priority. Point out delicate surfaces and discuss wrapping before moving day.';
    }
    if (piano) tasks.push('Share dimensions, approximate weight and photos of the full access route for the piano or safe.');
    if (art) tasks.push('Photograph each valuable piece and ask about custom packing and coverage.');
    if (electronics) tasks.push('Record TV sizes, photograph cable connections and label cords by device.');
    if (large) tasks.push('Measure large pieces, doorway clearances and any tight turns. Ask about disassembly.');
    if (packing) tasks.push('Set aside documents and daily essentials. Make a room-by-room packing and unpacking list.');
    if (priority === 'Undecided' && !items.length) {
      style = 'Not sure yet';
      reason = 'Start with a list of what’s moving. Text me a photo of anything tricky and I’ll help you choose a plan.';
      tasks.push('List fragile items and decide what you want to pack yourself.');
    }
    if (style === 'Essential') tasks.push('Finish packing loose items and mark each box with its destination room.');
    if (style === 'Protected') tasks.push('List fragile furniture and mirrors. Confirm where pads, wrap or corner guards are needed.');
    if (style === 'White Glove') tasks.push('Agree on who will pack, unpack and place specialty items at the new address.');
    tasks.push(size.startsWith('3 ') || size.startsWith('4+') ? 'Include the garage, attic and storage areas in your room-by-room inventory.' : 'Count boxes and include items stored outside your unit.');
    tasks.push(access === 'Elevator' ? 'Check the elevator reservation window, dimensions and padding rules.' :
      access === 'Stairs' ? 'Count flights of stairs and measure the narrowest landing.' :
      access === 'Long walk or limited parking' ? 'Estimate the carry distance from the truck and check loading space at both ends.' :
      'Check truck parking and building access at both addresses.');
    return { style, consultation: 'Review and confirm consultation', title: 'Your match: ' + style, reason, tasks };
  }

  function hasPlausiblePhone(value) {
    const number = value.trim().replace(/\s*(?:ext\.?|x|#)\s*\d{1,6}$/i, '');
    if (!/^\+?[\d\s().-]+$/.test(number)) return false;
    const digits = number.replace(/\D/g, '');
    if (number.startsWith('+')) return /^[1-9]\d{6,14}$/.test(digits);
    if (digits.startsWith('00')) return /^[1-9]\d{6,14}$/.test(digits.slice(2));
    return digits.length >= 10 && digits.length <= 15;
  }

  // Keep existing Netlify and SMS field names stable across both paths.
  function aliases(data) {
    return {
      'customer-name': data.customer_name.trim(),
      'phone': (data.customer_phone || '').trim(),
      'move-type': data.move_type === 'Office / Commercial' ? 'Office / Commercial Space' : data.home_size
    };
  }
  function encodeRequest(data) {
    for (const key of ['customer_name','customer_phone','customer_email','notes','office_site_address','moving_from','moving_to']) {
      if (data.has(key)) data.set(key,data.get(key).trim());
    }
    // Keep previous ZIP fields for integrations when a postal code was supplied.
    for (const [from,to] of [['moving_from','pickup_zip'],['moving_to','destination_zip']]) {
      if (data.has(from)) data.set(to, data.get(from).match(/\b\d{5}\b/)?.[0] || '');
    }
    const mapped = aliases(Object.fromEntries(data));
    Object.entries(mapped).forEach(([name,v]) => data.set(name,v));
    if (data.get('flexible_date') === 'Yes') data.set('move_date','Flexible');
    return new URLSearchParams(data).toString();
  }
  const engine = { recommend, hasPlausiblePhone, encodeRequest };
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
  else window.MoveMatchEngine = engine;
})();
