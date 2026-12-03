'use strict';
/* Workshop modules: Customers & Vehicles, Job Card/Invoice, Parts & Services, Gatepass, E-Booking, SMS */
const CATS = ['Individual', 'Corporate', 'Government', 'Army / Defence', 'Other'];
const VTYPES = ['Car', 'Jeep / SUV', 'Microbus', 'Pickup', 'Truck', 'Bus', 'Motorcycle', 'Other'];
const FUELS = ['Octane', 'Petrol', 'Diesel', 'CNG', 'LPG', 'Hybrid', 'Electric'];
const docTotal = d => (d.items || []).reduce((s, i) => s + n(i.qty) * n(i.rate), 0);
const docDue = d => (d.type === 'invoice' ? docTotal(d) - n(d.paid) : 0);
const post = (c, b) => api(c, { method: 'POST', body: b });
const del = (c, id) => api(c + '/' + id, { method: 'DELETE' });
const opt = (arr, v) => arr.map(x => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
const inp = (label, attr, val, type = 'text', extra = '') => `<div><label>${label}</label><input type="${type}" ${attr} value="${esc(val ?? '')}" ${extra}></div>`;
const regOf = v => [v.regP, v.regN].filter(Boolean).join(' ');
const go = h => { location.hash = h; route(); };
let cdraft = null;

/* ---------- Customers & Vehicles ---------- */
async function pCustomers(main, q) {
  const [cs, docs] = await Promise.all([api('customers'), api('docs')]);
  const id = q.get('id'), term = (q.get('q') || '').toLowerCase();
  if (q.get('new') || q.get('edit')) return custForm(main, q.get('edit') ? cs.find(c => c.id === q.get('edit')) : null);
  if (id) return custHistory(main, cs.find(c => c.id === id), docs);
  const hay = c => [c.name, c.mobile, c.email, c.reference, c.attnName, ...(c.vehicles || []).flatMap(v => [regOf(v), v.chP, v.chN, v.enN, v.brand])].join(' ').toLowerCase();
  const list = cs.filter(c => !term || hay(c).includes(term));
  const dl = term ? docs.filter(d => [d.customer, d.mobile, d.reg, d.chassis, d.no].join(' ').toLowerCase().includes(term)) : [];
  main.innerHTML = `<h2>Customer Details</h2><div class="bar"><button class="btn" id="nc">＋ Add Customer / Vehicle</button>${term ? `<span class="pill">Search: ${esc(term)}</span>` : ''}</div>
  <div class="tw"><table><thead><tr><th>Sl</th><th>Image</th><th>Name</th><th>Unit / Company</th><th>Email</th><th>Call List</th><th>Vehicles</th><th></th></tr></thead><tbody>
  ${list.map((c, i) => `<tr><td>${i + 1}</td><td>${c.image ? `<img src="${c.image}" width="38" height="38" style="border-radius:50%;object-fit:cover">` : '<div class="av" style="background:#e5edfb">' + esc((c.name || '?')[0]) + '</div>'}</td>
  <td><a href="#/customers?id=${c.id}" style="font-weight:700;color:var(--blue)">${esc(c.name)}</a></td><td>${esc(c.category || '')}${c.attnName ? ' · ' + esc(c.attnName) : ''}</td><td>${esc(c.email)}</td><td>${esc(c.mobile)}</td>
  <td>${(c.vehicles || []).map(v => `<span class="pill">${esc(regOf(v) || v.brand)}</span>`).join(' ')}</td><td><a class="btn sm sec" href="#/customers?edit=${c.id}" style="text-decoration:none">Edit</a> <button class="btn sm red" data-dc="${c.id}">✕</button></td></tr>`).join('') || '<tr><td colspan="8" style="text-align:center;padding:18px">কিছু পাওয়া যায়নি</td></tr>'}</tbody></table></div>
  ${dl.length ? `<h3>মিলেছে — Job Card / Invoice</h3><div class="tw"><table><thead><tr><th>No</th><th>Customer</th><th>Reg</th><th>Date</th></tr></thead><tbody>${dl.map(d => `<tr><td>${esc(d.no)}</td><td>${esc(d.customer)}</td><td>${esc(d.reg)}</td><td>${fd(d.date)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  $('#nc').onclick = () => { cdraft = null; go('#/customers?new=1'); };
  $$('[data-dc]').forEach(b => b.onclick = async () => { if (confirm('কাস্টমার মুছবেন?')) { await del('customers', b.dataset.dc); route(); } });
}
const newVeh = () => ({ type: 'Car', brand: '', regP: '', regN: '', fuel: 'Octane', chP: '', chN: '', enP: '', enN: '', year: '', mileage: 0, color: '' });
function custForm(main, c) {
  if (!cdraft) cdraft = c ? JSON.parse(JSON.stringify(c)) : { category: 'Individual', country: 'Bangladesh', mobile: '+880', vehicles: [newVeh()] };
  const d = cdraft;
  const C1 = (l, k, t = 'text') => inp(l, `data-c="${k}"`, d[k], t);
  main.innerHTML = `<h2>${d.id ? 'Edit' : 'New'} Customer &amp; Vehicle</h2>
  <div class="card" style="margin-bottom:14px"><b>Customer Information</b><div class="form2">
  <div><label>Category</label><select data-c="category">${opt(CATS, d.category)}</select></div>${C1('Reference', 'reference')}${C1('Name / Company', 'name')}${C1('Mobile No (+880…)', 'mobile')}${C1('Email', 'email', 'email')}${C1('BIN (If any)', 'bin')}
  ${C1('Attn Name', 'attnName')}${C1('Attn Mobile No', 'attnMobile')}${C1('Country', 'country')}${C1('District', 'district')}${C1('Sub-District', 'subDistrict')}${C1('Full Address', 'address')}
  <div><label>Photo / Logo</label><input type="file" accept="image/*" id="cimg">${d.image ? `<img src="${d.image}" width="50" style="margin-top:6px;border-radius:8px">` : ''}</div></div></div>
  ${d.vehicles.map((v, i) => `<div class="card" style="margin-bottom:14px"><div class="bar" style="margin:0"><b>Car ${i + 1}</b><span class="sp"></span>${d.vehicles.length > 1 ? `<button class="btn sm red" data-rv="${i}">Remove</button>` : ''}</div><div class="form2">
  <div><label>Vehicle Type</label><select data-v="${i}" data-k="type">${opt(VTYPES, v.type)}</select></div>${inp('Vehicle Brand', `data-v="${i}" data-k="brand"`, v.brand)}
  ${inp('Reg. No — Prefix', `data-v="${i}" data-k="regP" placeholder="Dhaka Metro-GA"`, v.regP)}${inp('Reg. No', `data-v="${i}" data-k="regN"`, v.regN)}
  <div><label>Fuel Type</label><select data-v="${i}" data-k="fuel">${opt(FUELS, v.fuel)}</select></div>
  ${inp('Chassis — Prefix', `data-v="${i}" data-k="chP"`, v.chP)}${inp('Chassis No', `data-v="${i}" data-k="chN"`, v.chN)}${inp('Engine — Prefix', `data-v="${i}" data-k="enP"`, v.enP)}${inp('Engine No', `data-v="${i}" data-k="enN"`, v.enN)}
  ${inp('Year', `data-v="${i}" data-k="year"`, v.year, 'number')}${inp('Mileage', `data-v="${i}" data-k="mileage"`, v.mileage, 'number')}${inp('Vehicle Color', `data-v="${i}" data-k="color"`, v.color)}</div></div>`).join('')}
  <div class="bar"><button class="btn sec" id="av">＋ Add another car</button><button class="btn" id="sc">Save</button><button class="btn sec" id="cc">Cancel</button></div>`;
  main.oninput = e => { const t = e.target; if (t.dataset.c) d[t.dataset.c] = t.value; if (t.dataset.v !== undefined) d.vehicles[+t.dataset.v][t.dataset.k] = t.value; };
  main.onchange = main.oninput;
  $('#cimg').onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'), k = Math.min(1, 160 / Math.max(im.width, im.height)); cv.width = im.width * k; cv.height = im.height * k; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); d.image = cv.toDataURL('image/jpeg', .8); custForm(main, c); }; im.src = URL.createObjectURL(f); };
  $('#av').onclick = () => { d.vehicles.push(newVeh()); custForm(main, c); };
  $$('[data-rv]').forEach(b => b.onclick = () => { d.vehicles.splice(+b.dataset.rv, 1); custForm(main, c); });
  $('#cc').onclick = () => { cdraft = null; go('#/customers'); };
  $('#sc').onclick = async () => { if (!d.name) return toast('নাম দিন'); const r = await post('customers', d); cdraft = null; toast('Saved ✓'); go('#/customers?id=' + r.id); };
}
function custHistory(main, c, docs) {
  if (!c) { main.innerHTML = '<p>পাওয়া যায়নি</p>'; return; }
  const my = docs.filter(d => d.customerId === c.id), billed = my.filter(d => d.type === 'invoice').reduce((s, d) => s + docTotal(d), 0), due = my.reduce((s, d) => s + Math.max(0, docDue(d)), 0);
  main.innerHTML = `<div class="bar noprint"><a class="btn sec" href="#/customers" style="text-decoration:none">← Back</a><span class="sp"></span><a class="btn sec" href="#/customers?edit=${c.id}" style="text-decoration:none">Edit</a><button class="btn" id="nj">＋ New Job Card</button><button class="btn sec" id="ph">🖨️ Print / PDF</button></div>
  <div class="rep"><h3>${esc(ST.company)}</h3><h4>Customer History</h4>
  <div class="card" style="margin:12px 0"><b style="font-size:17px">${esc(c.name)}</b> <span class="pill">${esc(c.category || '')}</span><div class="form2" style="margin-top:6px">${[['Mobile', c.mobile], ['Email', c.email], ['Reference', c.reference], ['BIN', c.bin], ['Attn', [c.attnName, c.attnMobile].filter(Boolean).join(' · ')], ['Address', [c.address, c.subDistrict, c.district, c.country].filter(Boolean).join(', ')]].map(([l, v]) => `<div><label>${l}</label>${esc(v) || '—'}</div>`).join('')}</div></div>
  <h4 style="text-align:left">Vehicles (${(c.vehicles || []).length})</h4>${T(['#', 'Type', 'Brand', 'Reg No', 'Fuel', 'Chassis', 'Engine', 'Year', 'Mileage', 'Color'], (c.vehicles || []).map((v, i) => [i + 1, esc(v.type), esc(v.brand), esc(regOf(v)), esc(v.fuel), esc([v.chP, v.chN].join(' ')), esc([v.enP, v.enN].join(' ')), esc(v.year), esc(v.mileage), esc(v.color)]))}
  <h4 style="text-align:left;margin-top:14px">Job Cards &amp; Invoices</h4>${T(['No', 'Type', 'Date', 'Vehicle', 'Total', 'Paid', 'Due'], my.map(d => [esc(d.no), d.type === 'invoice' ? 'Invoice' : 'Job Card', fd(d.date), esc(d.reg), d.type === 'invoice' ? fmt(docTotal(d)) : '—', d.type === 'invoice' ? fmt(d.paid) : '—', d.type === 'invoice' ? `<span class="${docDue(d) > 0 ? 'neg' : ''}">${fmt(docDue(d))}</span>` : '—']), ['Total billed / Due', '', '', '', fmt(billed), '', `<span class="${due > 0 ? 'neg' : ''}">${fmt(due)}</span>`])}</div>`;
  $('#nj').onclick = () => { draft = blankDraft(); fillCustomer(draft, c, c.vehicles?.[0]); go('#/docs?new=1'); };
  $('#ph').onclick = () => printPage('portrait');
}

/* ---------- Job Card & Invoice ---------- */
const blankDraft = () => ({ type: 'jobcard', date: new Date().toISOString().slice(0, 10), customerId: '', vehicleId: '', customer: '', mobile: '', reg: '', model: '', chassis: '', notes: '', paid: 0, items: [{ desc: '', qty: 1, rate: '' }] });
function fillCustomer(d, c, v) { d.customerId = c?.id || ''; d.customer = c?.name || d.customer; d.mobile = c?.mobile || d.mobile; fillVehicle(d, v); }
function fillVehicle(d, v) { d.vehicleId = v ? String(c_idx(v)) : ''; if (v) { d.reg = regOf(v); d.model = [v.brand, v.type].filter(Boolean).join(' '); d.chassis = [v.chP, v.chN].join(' ').trim(); } }
const c_idx = v => v.__i ?? 0;
async function pDocs(main, q) {
  const [list, cs, parts, svcs] = await Promise.all([api('docs'), api('customers'), api('parts'), api('services')]);
  const term = (q.get('q') || '').toLowerCase();
  if (q.get('new') && !draft) draft = blankDraft();
  const shown = list.filter(d => !term || [d.customer, d.mobile, d.reg, d.chassis, d.no, d.model].join(' ').toLowerCase().includes(term));
  const cu = draft && cs.find(c => c.id === draft.customerId), vs = (cu?.vehicles || []).map((v, i) => ({ ...v, __i: i }));
  main.innerHTML = `<h2>Job Card &amp; Invoice</h2><div class="bar"><button class="btn" id="nw">＋ New</button>${term ? `<span class="pill">Search: ${esc(term)}</span>` : ''}</div>
  ${draft ? `<div class="card" style="margin-bottom:14px"><div class="form2">
   <div><label>Type</label><select data-d="type"><option value="jobcard" ${draft.type === 'jobcard' ? 'selected' : ''}>Job Card</option><option value="invoice" ${draft.type === 'invoice' ? 'selected' : ''}>Invoice</option></select></div>${inp('Date', 'data-d="date"', draft.date, 'date')}
   <div><label>Existing Customer</label><select id="pc"><option value="">— Walk-in / নিজে লিখব —</option>${cs.map(c => `<option value="${c.id}" ${c.id === draft.customerId ? 'selected' : ''}>${esc(c.name)} (${esc(c.mobile)})</option>`).join('')}</select></div>
   ${vs.length ? `<div><label>Vehicle</label><select id="pv">${vs.map(v => `<option value="${v.__i}" ${String(v.__i) === String(draft.vehicleId) ? 'selected' : ''}>${esc(regOf(v) || v.brand)}</option>`).join('')}</select></div>` : ''}
   ${inp('Customer / Company', 'data-d="customer"', draft.customer)}${inp('Mobile No', 'data-d="mobile"', draft.mobile)}${inp('Vehicle Reg. No', 'data-d="reg"', draft.reg)}${inp('Vehicle Brand / Model', 'data-d="model"', draft.model)}${inp('Chassis No', 'data-d="chassis"', draft.chassis)}</div>
   <datalist id="pl">${parts.map(p => `<option value="${esc(p.name)}">`).join('')}${svcs.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>
   <label>Work / Parts / Service</label><table><thead><tr><th>Description</th><th style="width:90px">Qty</th><th style="width:120px">Rate (Tk)</th><th></th></tr></thead><tbody>${draft.items.map((it, i) => `<tr><td><input type="text" list="pl" style="text-align:left" data-di="${i}" data-k="desc" value="${esc(it.desc)}"></td><td><input type="number" data-di="${i}" data-k="qty" value="${esc(it.qty)}"></td><td><input type="number" data-di="${i}" data-k="rate" value="${esc(it.rate)}"></td><td><button class="btn red sm" data-rm="${i}">✕</button></td></tr>`).join('')}</tbody></table>
   <button class="btn sm sec" id="ai" style="margin-top:8px">＋ Add line</button>
   <div class="form2">${inp('Paid so far (Tk) — Invoice', 'data-d="paid"', draft.paid, 'number')}</div><label>Notes</label><textarea data-d="notes" rows="2">${esc(draft.notes || '')}</textarea>
   <div class="bar" style="margin-top:12px"><button class="btn" id="sd">Save</button><button class="btn sec" id="cd">Cancel</button></div></div>` : ''}
  <div class="tw"><table><thead><tr><th>No</th><th>Type</th><th>Date</th><th>Customer</th><th>Reg No</th><th>Total</th><th>Paid</th><th>Due</th><th></th></tr></thead><tbody>
  ${shown.map(d => `<tr><td>${esc(d.no)}</td><td><span class="pill">${d.type === 'invoice' ? 'Invoice' : 'Job Card'}</span></td><td>${fd(d.date)}</td><td>${esc(d.customer)}</td><td>${esc(d.reg)}</td><td class="r">${fmt(docTotal(d))}</td><td class="r">${d.type === 'invoice' ? fmt(d.paid) : '—'}</td><td class="r ${docDue(d) > 0 ? 'neg' : ''}">${d.type === 'invoice' ? fmt(docDue(d)) : '—'}</td>
  <td><button class="btn sm" data-pr="${d.id}">Print</button> <button class="btn sm green" data-gp="${d.id}">Gatepass</button> <button class="btn sm sec" data-ed="${d.id}">Edit</button> <button class="btn sm red" data-rd="${d.id}">✕</button></td></tr>`).join('') || '<tr><td colspan="9" style="text-align:center;padding:18px">কিছু পাওয়া যায়নি</td></tr>'}</tbody></table></div>`;
  $('#nw').onclick = () => { draft = blankDraft(); go('#/docs?new=1'); };
  const again = () => pDocs(main, q);
  main.oninput = e => { const t = e.target; if (!draft) return;
    if (t.dataset.d) draft[t.dataset.d] = t.value;
    if (t.dataset.di !== undefined) { const it = draft.items[+t.dataset.di]; it[t.dataset.k] = t.value;
      if (t.dataset.k === 'desc') { const p = parts.find(x => x.name.toLowerCase() === t.value.toLowerCase()), s = svcs.find(x => x.name.toLowerCase() === t.value.toLowerCase()), r = (p && p.sell) || (s && s.rate);
        it.partId = p ? p.id : ''; if (r && !it.rate) { it.rate = r; main.querySelector(`[data-di="${t.dataset.di}"][data-k="rate"]`).value = r; } } } };
  main.onchange = e => { const t = e.target; if (!draft) return;
    if (t.dataset.d === 'type') draft.type = t.value;
    if (t.id === 'pc') { fillCustomer(draft, cs.find(c => c.id === t.value), (cs.find(c => c.id === t.value)?.vehicles || []).map((v, i) => ({ ...v, __i: i }))[0]); if (!t.value) draft.customerId = ''; again(); }
    if (t.id === 'pv') { fillVehicle(draft, vs[+t.value]); again(); } };
  if ($('#ai')) { $('#ai').onclick = () => { draft.items.push({ desc: '', qty: 1, rate: '' }); again(); };
    $$('[data-rm]').forEach(b => b.onclick = () => { draft.items.splice(+b.dataset.rm, 1); if (!draft.items.length) draft.items.push({ desc: '', qty: 1, rate: '' }); again(); });
    $('#cd').onclick = () => { draft = null; go('#/docs'); };
    $('#sd').onclick = async () => { await post('docs', draft); draft = null; toast('Saved ✓'); go('#/docs'); }; }
  $$('[data-ed]').forEach(b => b.onclick = () => { draft = JSON.parse(JSON.stringify(list.find(x => x.id === b.dataset.ed))); again(); });
  $$('[data-rd]').forEach(b => b.onclick = async () => { if (confirm('মুছে ফেলবেন?')) { await del('docs', b.dataset.rd); again(); } });
  $$('[data-pr]').forEach(b => b.onclick = () => printDoc(list.find(x => x.id === b.dataset.pr)));
  $$('[data-gp]').forEach(b => b.onclick = async () => { const d = list.find(x => x.id === b.dataset.gp); const rc = prompt('গাড়ি গ্রহণকারী / ড্রাইভারের নাম:', d.gate?.receiver || d.customer || ''); if (rc === null) return;
    d.gate = { receiver: rc, time: new Date().toLocaleString('en-GB'), no: 'GP-' + d.no }; await post('docs', d); printGate(d); });
}
const letterhead = () => ST.padMode ? '' : `<div class="hd"><h2 style="margin:0">${esc(ST.company)}</h2><div>${esc(ST.address || '')}${ST.phone ? ' · ' + esc(ST.phone) : ''}${ST.email ? ' · ' + esc(ST.email) : ''}</div></div>`;
const padStyle = () => ST.padMode ? `padding-top:${n(ST.padTopMm)}mm` : '';
const infoTbl = d => `<table style="margin-bottom:12px"><tr><td><b>No:</b> ${esc(d.no)}</td><td><b>Date:</b> ${fd(d.date)}</td></tr><tr><td><b>Customer:</b> ${esc(d.customer)}</td><td><b>Mobile:</b> ${esc(d.mobile)}</td></tr><tr><td><b>Vehicle:</b> ${esc(d.model)}</td><td><b>Reg No:</b> ${esc(d.reg)}</td></tr><tr><td colspan="2"><b>Chassis No:</b> ${esc(d.chassis)}</td></tr></table>`;
const sheetFrame = (inner, hint) => { $('#main').innerHTML = `<div class="bar noprint"><button class="btn" id="pp">🖨️ Print / Save PDF</button><button class="btn sec" id="bk">← Back</button><span class="saved">${hint}</span></div><div class="doc" style="${padStyle()}">${inner}</div>`; $('#pp').onclick = () => printPage('portrait'); $('#bk').onclick = () => route(); };
const padHint = () => ST.padMode ? 'Pad mode চালু: হেডার বাদ, উপরে ' + n(ST.padTopMm) + 'mm ফাঁকা' : 'Settings → Pad mode চালু করলে লেটারহেড প্যাডে ছাপা যাবে';
function printDoc(d) {
  const inv = d.type === 'invoice';
  sheetFrame(`${letterhead()}<h3 style="text-align:center;margin:6px 0">${inv ? 'INVOICE' : 'JOB CARD'}</h3>${infoTbl(d)}
  <table><thead><tr><th>#</th><th style="width:55%">Description</th>${inv ? '<th>Qty</th><th>Rate</th><th>Amount</th>' : '<th>Qty</th><th>Done ✓</th>'}</tr></thead><tbody>
  ${(d.items || []).map((it, i) => `<tr><td>${i + 1}</td><td style="white-space:normal">${esc(it.desc)}</td>${inv ? `<td class="r">${esc(it.qty)}</td><td class="r">${fmt(it.rate)}</td><td class="r">${fmt(n(it.qty) * n(it.rate))}</td>` : `<td class="r">${esc(it.qty)}</td><td></td>`}</tr>`).join('')}
  ${inv ? `<tr class="tot"><td colspan="4" class="r">Grand Total (Tk)</td><td class="r">${fmt(docTotal(d))}</td></tr><tr><td colspan="4" class="r">Paid</td><td class="r">${fmt(d.paid)}</td></tr><tr class="tot"><td colspan="4" class="r">Due</td><td class="r">${fmt(docDue(d))}</td></tr>` : ''}</tbody></table>
  ${d.notes ? `<p><b>Notes:</b> ${esc(d.notes)}</p>` : ''}<div class="sig"><div>${inv ? 'Customer' : 'Engineer'}</div><div>Checked by</div><div>Authorized</div></div>`, padHint());
}
function printGate(d) {
  sheetFrame(`${letterhead()}<h3 style="text-align:center;margin:6px 0">GATE PASS</h3>${infoTbl({ ...d, no: d.gate.no })}
  <table style="margin-bottom:12px"><tr><td><b>Job Card / Invoice:</b> ${esc(d.no)}</td><td><b>Out time:</b> ${esc(d.gate.time)}</td></tr><tr><td colspan="2"><b>Vehicle delivered to:</b> ${esc(d.gate.receiver)}</td></tr></table>
  <p>উপরোক্ত গাড়িটির সার্ভিস সম্পন্ন হয়েছে এবং ওয়ার্কশপ থেকে বের হওয়ার অনুমতি দেওয়া হলো।</p><div class="sig"><div>Receiver</div><div>Workshop In-charge</div><div>Gate Security</div></div>`, padHint());
}

/* ---------- Parts Inventory & Service Charges ---------- */
async function pParts(main) {
  const [parts, svcs] = await Promise.all([api('parts'), api('services')]);
  const out = parts.filter(p => n(p.qty) <= 0);
  const row = (coll, o, cols) => `<tr data-id="${o.id}">${cols.map(([k, t]) => `<td><input type="${t}" ${t === 'number' ? 'step="any"' : ''} data-coll="${coll}" data-k="${k}" value="${esc(o[k] ?? '')}"></td>`).join('')}${coll === 'parts' ? `<td class="st" style="text-align:center">${stTag(o)}</td>` : ''}<td><button class="btn red sm" data-x="${coll}">✕</button></td></tr>`;
  const stTag = p => n(p.qty) <= 0 ? '<b style="color:#fff;background:var(--bad);padding:3px 9px;border-radius:99px;font-size:11px">Out of Stock</b>' : '<span class="pill" style="background:#e6f4ea;color:var(--ok)">In Stock</span>';
  const PC = [['name', 'text'], ['qty', 'number'], ['size', 'text'], ['buy', 'number'], ['sell', 'number']], SC = [['name', 'text'], ['model', 'text'], ['rate', 'number']];
  main.innerHTML = `<h2>Parts Inventory</h2>${out.length ? `<div class="card" style="border-color:var(--bad);background:#fff1f1;margin-bottom:14px;color:var(--bad)"><b>⚠ ${out.length}টি পার্টস Out of Stock:</b> ${out.map(p => esc(p.name)).join(', ')}</div>` : ''}
  <div class="bar"><button class="btn" id="ap">＋ Add Part</button></div>
  <div class="tw"><table><thead><tr><th>Parts Name</th><th>Qty</th><th>Size</th><th>Buy Price</th><th>Sell Price</th><th>Status</th><th></th></tr></thead><tbody>${parts.map(p => row('parts', p, PC)).join('') || '<tr><td colspan="7" style="text-align:center;padding:16px">কোনো পার্টস নেই</td></tr>'}</tbody></table></div>
  <h2 style="margin-top:26px">Service Charges</h2><p class="saved">বিভিন্ন মডেলের গাড়ির ওয়াশ ও অন্যান্য সার্ভিসের নির্ধারিত রেট। Job Card-এ নাম লিখলেই রেট নিজে থেকে বসে যাবে।</p>
  <div class="bar"><button class="btn" id="as">＋ Add Service</button></div>
  <div class="tw"><table><thead><tr><th>Service Name</th><th>Vehicle Model / Type</th><th>Rate (Tk)</th><th></th></tr></thead><tbody>${svcs.map(s => row('services', s, SC)).join('') || '<tr><td colspan="4" style="text-align:center;padding:16px">কোনো সার্ভিস নেই</td></tr>'}</tbody></table></div>`;
  $('#ap').onclick = async () => { await post('parts', { name: 'New Part', qty: 0, size: '', buy: 0, sell: 0 }); pParts(main); };
  $('#as').onclick = async () => { await post('services', { name: 'New Service', model: '', rate: 0 }); pParts(main); };
  main.onchange = async e => { const t = e.target, tr = t.closest('tr'); if (!t.dataset.coll) return;
    const list = t.dataset.coll === 'parts' ? parts : svcs, o = list.find(x => x.id === tr.dataset.id); o[t.dataset.k] = t.value; await post(t.dataset.coll, o);
    if (t.dataset.coll === 'parts') { tr.querySelector('.st').innerHTML = stTag(o); pParts(main); } toast('Saved ✓'); };
  $$('[data-x]').forEach(b => b.onclick = async () => { if (confirm('মুছবেন?')) { await del(b.dataset.x, b.closest('tr').dataset.id); pParts(main); } });
}

/* ---------- Gatepass & E-Booking ---------- */
async function pServices(main, q) {
  const tab = q.get('t') || 'book';
  const [docs, books, cs, svcs] = await Promise.all([api('docs'), api('bookings'), api('customers'), api('services')]);
  const tabs = `<div class="tabs"><button class="${tab === 'book' ? 'on' : ''}" data-t="book">E-Booking</button><button class="${tab === 'gate' ? 'on' : ''}" data-t="gate">Gatepass</button></div>`;
  let body = '';
  if (tab === 'gate') {
    const g = docs.filter(d => d.gate);
    body = `<p class="saved">গেটপাস তৈরি করতে Job Card &amp; Invoice পেজে সংশ্লিষ্ট লাইনের <b>Gatepass</b> বাটন চাপুন।</p>` + T(['Gatepass No', 'Date / Time', 'Customer', 'Reg No', 'Delivered to', ''], g.map(d => [esc(d.gate.no), esc(d.gate.time), esc(d.customer), esc(d.reg), esc(d.gate.receiver), `<button class="btn sm" data-gp="${d.id}">Print</button>`]));
  } else {
    const bk = books.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    body = `<div class="card" style="margin-bottom:14px"><b>নতুন বুকিং</b><div class="form2" id="bf">
      ${inp('Date', 'data-b="date"', new Date().toISOString().slice(0, 10), 'date')}${inp('Time slot', 'data-b="time"', '10:00', 'time')}
      <div><label>Existing Customer</label><select data-b="cid"><option value="">— নতুন / নিজে লিখব —</option>${cs.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
      ${inp('Name', 'data-b="name"', '')}${inp('Mobile', 'data-b="mobile"', '+880')}${inp('Vehicle Reg No', 'data-b="reg"', '')}
      <div><label>Service</label><input list="sl" data-b="service"><datalist id="sl">${svcs.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist></div>${inp('Notes', 'data-b="notes"', '')}</div>
      <button class="btn" id="bb" style="margin-top:12px">Book Slot</button></div>` +
      T(['Date', 'Time', 'Name', 'Mobile', 'Reg No', 'Service', 'Status', ''], bk.map(b => [fd(b.date), esc(b.time), esc(b.name), esc(b.mobile), esc(b.reg), esc(b.service), `<select data-st="${b.id}">${opt(['Booked', 'Done', 'Cancelled'], b.status)}</select>`, `<button class="btn sm" data-jc="${b.id}">→ Job Card</button> <button class="btn sm red" data-db="${b.id}">✕</button>`]));
  }
  main.innerHTML = `<h2>Gatepass &amp; E-Booking</h2>${tabs}${body}`;
  $$('.tabs [data-t]').forEach(b => b.onclick = () => go('#/services?t=' + b.dataset.t));
  $$('[data-gp]').forEach(b => b.onclick = () => printGate(docs.find(x => x.id === b.dataset.gp)));
  if (tab === 'book') {
    $('[data-b="cid"]').onchange = e => { const c = cs.find(x => x.id === e.target.value); if (c) { $('[data-b="name"]').value = c.name; $('[data-b="mobile"]').value = c.mobile || ''; $('[data-b="reg"]').value = regOf(c.vehicles?.[0] || {}); } };
    $('#bb').onclick = async () => { const b = { status: 'Booked' }; $$('[data-b]').forEach(e => b[e.dataset.b] = e.value); if (!b.name || !b.date) return toast('নাম ও তারিখ দিন'); await post('bookings', b); toast('Booked ✓'); route(); };
    $$('[data-st]').forEach(s => s.onchange = async () => { const b = books.find(x => x.id === s.dataset.st); b.status = s.value; await post('bookings', b); toast('Updated'); });
    $$('[data-db]').forEach(b => b.onclick = async () => { if (confirm('বুকিং মুছবেন?')) { await del('bookings', b.dataset.db); route(); } });
    $$('[data-jc]').forEach(b => b.onclick = () => { const k = books.find(x => x.id === b.dataset.jc), c = cs.find(x => x.id === k.cid); draft = blankDraft(); draft.customerId = k.cid || ''; draft.customer = k.name; draft.mobile = k.mobile; draft.reg = k.reg; draft.items[0].desc = k.service || ''; if (c) fillCustomer(draft, c, (c.vehicles || []).map((v, i) => ({ ...v, __i: i }))[0]); go('#/docs?new=1'); });
  }
}

/* ---------- SMS & Scheduled Notifications ---------- */
async function pSms(main, q) {
  const tab = (q && q.get('t')) || 'send', adm = ['admin', 'ithead'].includes(user.role);
  const [tpls, dues, log, cs] = await Promise.all([api('templates'), api('sms/dues'), api('sms/log'), api('customers')]);
  const s = ST.sms || {}, hasUrl = !!s.url;
  const tabs = [['send', '✉️ Send SMS'], ['tpl', '📝 Templates'], ['auto', '⏰ Auto (Database)'], ['log', '📜 Log']];
  const gw = `<div class="card" style="margin-bottom:14px;${hasUrl ? 'border-color:var(--ok);background:#f1faf3' : 'border-color:#e0a800;background:#fff8e1'}">${hasUrl ? '✅ SMS Gateway সেট করা আছে — মেসেজ সত্যিই পাঠানো হবে।' : '⚠️ Gateway URL সেট করা নেই — মেসেজ শুধু Log-এ জমা হবে, আসলে যাবে না। <a href="#/sms?t=auto"><b>URL বসান →</b></a>'}</div>`;
  let body = '';
  if (tab === 'send') body = `${gw}<div class="card"><b>মেসেজ পাঠান</b><div class="form2">
    <div><label>Customer (ঐচ্ছিক)</label><select id="mc"><option value="">— নম্বর নিজে লিখব —</option>${cs.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
    ${inp('Mobile Number', 'id="mm"', '+880')}<div><label>Template</label><select id="mt"><option value="">— নিজে লিখব —</option>${tpls.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></div></div>
    <label>Message <span id="cnt" class="saved"></span></label><textarea id="mx" rows="4"></textarea><button class="btn" id="ms" style="margin-top:10px">📤 Send SMS</button></div>`;
  if (tab === 'tpl') body = `<div class="card"><b>SMS Templates</b> <span class="saved">ব্যবহারযোগ্য: {name} {reg} {due} {company}</span>
    <div class="tw" style="margin-top:8px"><table><thead><tr><th style="width:220px">Name</th><th>Message</th><th></th></tr></thead><tbody>${tpls.map(t => `<tr data-id="${t.id}"><td><input type="text" data-tk="name" value="${esc(t.name)}"></td><td><input type="text" style="min-width:460px;text-align:left" data-tk="text" value="${esc(t.text)}"></td><td><button class="btn red sm" data-dt="${t.id}">✕</button></td></tr>`).join('')}</tbody></table></div>
    <button class="btn sm sec" id="at" style="margin-top:8px">＋ Add Template</button></div>`;
  if (tab === 'auto') body = `${gw}<div class="card" style="margin-bottom:14px"><b>Gateway ও Auto Reminder সেটিং</b>
    <p class="saved">Invoice-এ Due থাকলে ডাটাবেস দেখে নির্দিষ্ট দিন পর পর কাস্টমারের মোবাইলে মেসেজ যাবে (সার্ভার চালু থাকলে)। পাঠানো ব্যর্থ হলে পরের ঘণ্টায় আবার চেষ্টা হবে।</p>
    <div class="form2">${inp('Gateway URL', 'id="su" placeholder="https://your-sms-provider/api?key=XXXX&to={to}&msg={msg}"', adm ? s.url || '' : '', 'text', adm ? '' : 'disabled')}
    <div><label>Auto reminder</label><select id="sa" ${adm ? '' : 'disabled'}><option value="false" ${!s.auto ? 'selected' : ''}>Off</option><option value="true" ${s.auto ? 'selected' : ''}>On</option></select></div>
    ${inp('কত দিন পর পর', 'id="si"', s.intervalDays || 7, 'number', adm ? '' : 'disabled')}
    <div><label>Due Template</label><select id="st" ${adm ? '' : 'disabled'}>${tpls.map(t => `<option value="${t.id}" ${t.id === s.dueTemplate ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div></div>
    <p class="saved">URL-এ <b>{to}</b> (মোবাইল নম্বর) ও <b>{msg}</b> (মেসেজ) লিখতে হবে — সিস্টেম নিজে এগুলো বদলে নেবে। Gateway URL শুধু Admin / IT Head দেখতে ও বদলাতে পারেন।</p>
    ${adm ? '<div class="bar" style="margin:12px 0 0"><button class="btn" id="ss2">💾 Save</button><button class="btn sec" id="sr2">এখনই সব বকেয়া কাস্টমারকে পাঠান</button></div>' : ''}</div>
    <h3>বকেয়া তালিকা (ডাটাবেস থেকে)</h3>${T(['Customer', 'Mobile', 'Invoices', 'Due (Tk)', 'Last reminder'], dues.map(d => [esc(d.name), esc(d.mobile), d.count, `<span class="neg">${fmt(d.due)}</span>`, d.last ? new Date(d.last).toLocaleString('en-GB') : '—']))}`;
  if (tab === 'log') body = T(['Time', 'To', 'Message', 'Status'], log.map(l => [new Date(l.at).toLocaleString('en-GB'), esc(l.to), `<span style="white-space:normal">${esc(l.text)}</span>`, esc(l.status)]));
  main.innerHTML = `<h2>SMS &amp; Scheduled Notifications</h2><div class="tabs">${tabs.map(([k, l]) => `<button data-ok class="${k === tab ? 'on' : ''}" data-tb="${k}">${l}</button>`).join('')}</div>${body}`;
  $$('[data-tb]').forEach(b => b.onclick = () => go('#/sms?t=' + b.dataset.tb));
  if (tab === 'auto' && adm) {
    $('#ss2').onclick = async () => { ST = await api('settings', { method: 'PUT', body: { sms: { url: $('#su').value.trim(), auto: $('#sa').value === 'true', intervalDays: n($('#si').value) || 7, dueTemplate: $('#st').value } } }); toast('Saved ✓'); pSms(main, q); };
    $('#sr2').onclick = async () => { if (!confirm('সব বকেয়া কাস্টমারকে এখনই মেসেজ যাবে। চালিয়ে যাবেন?')) return; const r = await api('sms/run', { method: 'POST' }); toast(r.sent + 'টি মেসেজ প্রসেস হয়েছে'); pSms(main, q); };
  }
  if (tab === 'tpl') {
    main.onchange = async e => { const t = e.target, tr = t.closest('tr'); if (!t.dataset.tk) return; const o = tpls.find(x => x.id === tr.dataset.id); o[t.dataset.tk] = t.value; await post('templates', o); toast('Saved ✓'); };
    $('#at').onclick = async () => { await post('templates', { name: 'New Template', text: '' }); pSms(main, q); };
    $$('[data-dt]').forEach(b => b.onclick = async () => { if (confirm('মুছবেন?')) { await del('templates', b.dataset.dt); pSms(main, q); } });
  }
  if (tab === 'send') {
    const cnt = () => { $('#cnt').textContent = `(${$('#mx').value.length} অক্ষর)`; }; $('#mx').oninput = cnt;
    main.onchange = e => { const c = cs.find(x => x.id === $('#mc').value), tp = tpls.find(x => x.id === $('#mt').value); if (e.target.id === 'mc' && c) $('#mm').value = c.mobile || '';
      if (tp) { $('#mx').value = tp.text.replace(/\{name\}/g, c?.name || '').replace(/\{reg\}/g, regOf(c?.vehicles?.[0] || {})).replace(/\{company\}/g, ST.company).replace(/\{due\}/g, fmt(dues.find(d => d.key === c?.id)?.due || 0)); cnt(); } };
    $('#ms').onclick = async () => { try { const r = await post('sms/send', { to: $('#mm').value, text: $('#mx').value }); toast(r.status); } catch (e) { toast(e.message); } };
  }
}

window.PAGES = { customers: pCustomers, docs: pDocs, parts: pParts, services: pServices, sms: pSms };
