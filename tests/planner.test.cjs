// Run from the repository root with node --test tests/planner.test.cjs (Node 20+).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {recommend, hasPlausiblePhone, encodeRequest} = require('../js/recommendation-engine.js');

const home = {office:false,priority:'Budget / streamlined',items:[],access:'Stairs',size:'Studio'};
const options = ['TVs / electronics','Artwork / antiques','Piano / safe','Full packing / unpacking','Oversized furniture'];
const priorities = ['Budget / streamlined','Extra care','Premium / specialty'];

test('Each combination of priority and special items produces one explained match', () => {
  for (const priority of priorities) {
    for (let mask = 0; mask < 32; mask++) {
      const items = options.filter((_,i) => (1 << i) & mask);
      const result = recommend({...home,items,priority});
      const expected = priority === priorities[2] || mask & 14 ? 'White Glove'
        : priority === priorities[1] || mask & 17 ? 'Protected' : 'Essential';
      assert.equal(result.style,expected);
      assert.ok(result.reason.length && result.tasks.length >= 3);
      assert.ok(result.tasks.some(t => t.includes('stairs')));
      if (mask & 1) assert.ok(result.tasks.some(t => t.includes('TV')));
      if (mask & 4) assert.ok(result.tasks.some(t => t.includes('piano')));
    }
  }
});

test('Office requests always require an on-site estimate, even after switching from home', () => {
  const result = recommend({...home,office:true,items:options,access:'Elevator / loading dock',timing:'Weekend'});
  assert.equal(result.style,'Office / Commercial');
  assert.equal(result.consultation,'On-site estimate only');
  assert.ok(result.tasks.some(t => t.includes('weekend')));
  assert.ok(result.tasks.some(t => t.includes('loading dock')));
  assert.ok(!result.tasks.some(t => t.includes('piano')));
});

test('Accept common domestic, international and extension formats and reject incomplete data', () => {
  for (const v of ['(415) 555-0100','+1 415 555 0100','4155550100 ext. 55','0044 20 7946 0000'])
    assert.ok(hasPlausiblePhone(v));
  for (const v of ['', '123','++14155550100','555/abcd','+1 123','4155550100spam'])
    assert.ok(!hasPlausiblePhone(v));
});

for (const office of [false,true]) {
  test((office ? 'Office' : 'Home') + ' payload keeps form name, print tracking and legacy phone notification fields', () => {
    const data = new FormData();
    const campaign = office ? 'headrest_sign' : 'business_card';
    const fields = {'form-name':'move-request',move_type:office ? 'Office / Commercial' : 'Residential',
      customer_name:' Example & Co ',customer_phone:' +1 415 555 0100 ',customer_email:'user@example.com',
      'customer-name':'','phone':'','move-type':'',source:'uber',campaign,'bot-field':''};
    if (office) Object.assign(fields,{office_visit_date:'2027-04-02',office_site_address:'1 Example St',move_date:'2027-04-10'});
    else Object.assign(fields,{home_size:'2 bedrooms',flexible_date:'Yes'});
    Object.entries(fields).forEach(([name,value]) => data.append(name,value));
    const body = new URLSearchParams(encodeRequest(data));
    assert.equal(body.get('form-name'),'move-request');
    assert.equal(body.get('customer-name'),'Example & Co');
    assert.equal(body.get('phone'),'+1 415 555 0100');
    assert.deepEqual(body.getAll('move-type'),[office ? 'Office / Commercial Space' : '2 bedrooms']);
    assert.equal(body.get('campaign'),campaign);
    assert.equal(body.get('source'),'uber');
    assert.equal(body.get('move_date'),office ? '2027-04-10' : 'Flexible');
    assert.equal(body.get('office_visit_date'),office ? '2027-04-02' : null);
  });
}

test('Static Netlify form declares all original fields and matches the planner options', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const tag = html.match(/<form [^>]*>/)[0];
  assert.match(tag,/name="move-request"/);
  assert.match(tag,/data-netlify="true"/);
  assert.match(tag,/netlify-honeypot="bot-field"/);
  for (const name of ['form-name','bot-field','customer-name','phone','move-type','source','campaign',
    'recommended_style','consultation_type','site_version','move_type','move_date','pickup_zip',
    'destination_zip','home_size','office_size','office_site_address','priority','special_items',
    'office_visit_date','office_access','office_moving_window','customer_name','customer_phone',
    'customer_email','notes','consent_to_contact','home_access','flexible_date'])
    assert.ok(html.includes('name="' + name + '"'),name);
  for (const v of [...options,...priorities]) assert.ok(html.includes('value="' + v + '"'),v);
});
