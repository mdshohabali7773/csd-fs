'use strict';
/* Period picker (daily/weekly/monthly/yearly/custom), Dashboard, and the 6 editable audit sheets */
const isoL = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayS = () => isoL(new Date());
let PER = JSON.parse(localStorage.getItem('per') || 'null') || { type: 'month', date: todayS(), month: todayS().slice(0, 7), year: String(new Date().getFullYear()), from: todayS().slice(0, 8) + '01', to: todayS() };
function perRange(p = PER) {
  if (p.type === 'day') return { from: p.date, to: p.date };
  if (p.type === 'week') { const d = new Date(p.date + 'T00:00:00'), a = new Date(d); a.setDate(d.getDate() - ((d.getDay() + 1) % 7)); const b = new Date(a); b.setDate(a.getDate() + 6); return { from: isoL(a), to: isoL(b) }; } // Saturday–Friday
  if (p.type === 'month') { const [y, m] = p.month.split('-').map(Number); return { from: p.month + '-01', to: p.month + '-' + String(new Date(y, m, 0).getDate()).padStart(2, '0') }; }
  if (p.type === 'year') return { from: p.year + '-01-01', to: p.year + '-12-31' };
  return { from: p.from, to: p.to };
}
function perLabel() {
  const r = perRange();
  if (PER.type === 'day') return fd(r.from);
  if (PER.type === 'month') return new Date(PER.month + '-01T00:00:00').toLocaleString('en-US', { month: 'long', year: 'numeric' });
  if (PER.type === 'year') return PER.year;
  return `${fd(r.from)} – ${fd(r.to)}`;
}
function perBar() {
  const L = { day: 'Daily', week: 'Weekly', month: 'Monthly', year: 'Yearly', custom: 'Custom range' }, ty = PER.type, w = 'style="width:auto" data-ok';
  return `<select id="pt" ${w}>${Object.keys(L).map(k => `<option value="${k}" ${k === ty ? 'selected' : ''}>${t(L[k])}</option>`).join('')}</select>` +
    (ty === 'day' || ty === 'week' ? `<input type="date" id="pd" ${w} value="${PER.date}">` : ty === 'month' ? `<input type="month" id="pm" ${w} value="${PER.month}">` : ty === 'year' ? `<input type="number" id="py" data-ok min="2000" max="2100" style="width:90px" value="${PER.year}">` :
      `<label style="margin:0">${t('From')}</label><input type="date" id="pf" ${w} value="${PER.from}"><label style="margin:0">${t('To')}</label><input type="date" id="pto" ${w} value="${PER.to}">`) +
    (ty === 'week' ? `<span class="saved">${fd(perRange().from)} – ${fd(perRange().to)}</span>` : '');
}
function bindPer(cb) {
  const per0 = JSON.stringify(PER), go = () => { localStorage.setItem('per', JSON.stringify(PER)); cb(per0); };
  $('#pt').onchange = e => { PER.type = e.target.value; go(); };
  [['pd', 'date'], ['pm', 'month'], ['py', 'year'], ['pf', 'from'], ['pto', 'to']].forEach(([id, k]) => { const el = $('#' + id); if (el) el.onchange = e => { if (e.target.value) { PER[k] = e.target.value; go(); } }; });
}
async function loadPeriod() {
  const { from, to } = perRange();
  if (PER.type === 'month') { ym = PER.month; localStorage.setItem('ym', ym); M = await api('month/' + ym); window.PL = ym; window.REAL = true; }
  else { if (to < from) throw new Error('"To" তারিখ "From"-এর আগে হতে পারে না'); M = (await api(`period?from=${from}&to=${to}`)).M; window.PL = { from, to }; window.REAL = false; }
  C = Calc.compute(M, window.PL);
}

/* ---------------- Dashboard ---------------- */
async function pDash2(main) {
  await loadPeriod(); const { from, to } = perRange();
  const W = await api(`workshop-stats?from=${from}&to=${to}`).catch(() => null);
  const { st, stock, gp, pt, short } = C, mx = Math.max(1, ...C.S.map(x => x.gross));
  const k = (l, v, c = '') => `<div class="card kpi"><div class="l">${t(l)}</div><div class="v ${c}">${v}</div></div>`;
  main.innerHTML = `<h2>${t('Dashboard')} — ${perLabel()}</h2><div class="bar noprint">${perBar()}</div>
  <div class="grid">${k('Total Fuel Sale (Tk)', fmt(st.gross))}${k('Octane Sold (Ltr)', fmt(st.oct))}${k('Diesel Sold (Ltr)', fmt(st.dsl))}${k('Motor Parts Sale (Tk)', fmt(st.mTotal))}
  ${k('Total Purchase (Tk)', fmt(pt.total))}${k('Cash Collected (Tk)', fmt(st.cash))}${k('Total Credit (Tk)', fmt(st.totalCredit))}${k('Closing Stock Value (Tk)', fmt(stock.fuel.closingTk))}
  ${k('Gross Profit (Tk)', fmt(gp.gp), cls(gp.gp))}${k('Net Profit (Daily Statement)', fmt(st.profit), cls(st.profit))}${k('Octane Short/Surplus (Ltr)', fmt(short.oct.net), cls(short.oct.net))}${k('Diesel Short/Surplus (Ltr)', fmt(short.dsl.net), cls(short.dsl.net))}
  ${W ? `${k('Total Customer', W.customers)}${k('Total Vehicle', W.vehicles)}${k('Total Job Card', W.jobcards)}${k('Total Sales (Invoices)', W.invoices)}${k('Workshop Sales (Tk)', fmt(W.sales))}${k('Customer Due (Tk)', fmt(W.due), W.due > 0 ? 'neg' : '')}${k('Inventory Items / Out of Stock', W.parts + ' / ' + W.out, W.out ? 'neg' : '')}${k('Total Revenue (Fuel+Parts Shop+Workshop)', fmt(st.gross + st.mTotal + W.sales))}${k('Total Cost (Fuel+Parts Shop COGS)', fmt(gp.cogs + n(M.motorCogs)))}${k('Revenue per Customer (Workshop)', fmt(W.customers ? W.sales / W.customers : 0))}${k('Revenue per Order (Workshop)', fmt(W.invoices ? W.sales / W.invoices : 0))}` : ''}
  ${k('Avg Daily Sale (Tk)', fmt(C.avg.gross))}</div>
  <div class="card" style="margin-top:14px"><b>Daily Fuel Sale</b><div class="chart">${C.S.map(x => `<div title="${fd(x.date)}: ${fmt(x.gross)}" style="height:${(x.gross / mx) * 100}%"></div>`).join('')}</div></div>`;
  bindPer(() => pDash2(main));
}

/* ---------------- 6 sheets ---------------- */
let SHEET = 'p', EDIT = false, SNAP = '', DIRTY = false; const SEL = new Set(['p', 'a', 'g', 's', 'm', 'f']);
window.markDirty = () => { DIRTY = true; const e = $('#sv'); if (e) e.textContent = '● Unsaved changes — Save চাপুন'; };
const gv = p => p.split('.').reduce((o, k) => (o == null ? o : o[k]), M);
const inAttr = (type) => type === 'number' ? 'step="any" placeholder="0.00"' : '';
const IN = (ed, path) => ed ? `<input type="number" step="any" placeholder="0.00" data-path="${path}" value="${esc(gv(path) ?? '')}">` : fmt(gv(path));
const IP = (ed, i, k, type = 'number') => { const v = M.purchases[i][k]; return ed ? `<input type="${type}" ${inAttr(type)} data-p="purchases" data-i="${i}" data-k="${k}" value="${esc(v ?? '')}">` : type === 'number' ? (k === 'lorry' ? esc(v ?? '') : fmt(v)) : esc(type === 'date' ? fd(v) : v ?? ''); };
const IS = (ed, d, k, type = 'number') => { const v = ((M.sales || {})[d] || {})[k]; return ed ? `<input type="${type}" ${inAttr(type)} data-p="sales" data-d="${d}" data-k="${k}" value="${esc(v ?? '')}">` : type === 'number' ? (v === undefined || v === '' ? '' : fmt(v)) : esc(v ?? ''); };
const cc = (p, x = '') => `<td class="c" data-calc="${p}" ${x}></td>`;
const head3 = title => `<h3>${esc(ST.company || PUB.company)}</h3><h4>${esc(ST.address || '')}</h4><h4>${title} — ${perLabel()}</h4>`;
const TOT = (cols) => cols.map(c => c === null ? '<td></td>' : cc(c)).join('');

function shP(ed) {
  const rows = M.purchases.map((p, i) => `<tr><td>${i + 1}</td><td>${IP(ed, i, 'date', 'date')}</td><td>${IP(ed, i, 'checkNo', 'text')}</td><td>${IP(ed, i, 'checkAmount')}</td><td>${IP(ed, i, 'poNo', 'text')}</td><td>${IP(ed, i, 'dLtr')}</td><td>${IP(ed, i, 'dRate')}</td>${cc(`p:${i}:dT`)}<td>${IP(ed, i, 'oLtr')}</td><td>${IP(ed, i, 'oRate')}</td>${cc(`p:${i}:oT`)}${cc(`p:${i}:ltr`)}${cc(`p:${i}:total`)}${cc(`p:${i}:diff`)}<td class="mk" data-calc="mk:${i}" style="text-align:center;font-weight:800"></td><td>${IP(ed, i, 'depot', 'text')}</td><td>${IP(ed, i, 'lorry')}</td>${ed ? `<td><button class="btn red sm" data-delp="${i}">✕</button></td>` : ''}</tr>`).join('');
  return `${head3('Purchase Report')}<div class="tw"><table class="sh"><thead><tr><th rowspan="2">Sl</th><th rowspan="2">Date</th><th rowspan="2">Check No</th><th rowspan="2">Check Amount (Tk)</th><th rowspan="2">Pay Order No</th><th colspan="3">Diesel</th><th colspan="3">Octane</th><th rowspan="2">Total Oil (Ltr)</th><th rowspan="2">Total Purchase (Tk)</th><th rowspan="2">Difference (-/+)</th><th rowspan="2">✗ / ✓</th><th rowspan="2">Depot Name</th><th rowspan="2">Total Lorry</th>${ed ? '<th rowspan="2"></th>' : ''}</tr><tr><th>Ltr</th><th>Rate</th><th>Total Tk</th><th>Ltr</th><th>Rate</th><th>Total Tk</th></tr></thead>
  <tbody>${rows}<tr class="tot"><td colspan="3">Total</td>${TOT(['pt:check', null, 'pt:dLtr', null, 'pt:dT', 'pt:oLtr', null, 'pt:oT', 'pt:ltr', 'pt:total', 'pt:diff', null, null])}<td class="c" data-calc="pt:lorry" data-int></td>${ed ? '<td></td>' : ''}</tr></tbody></table></div>${ed ? '<button class="btn noprint" data-addp style="margin-top:10px">＋ Add Purchase row</button>' : ''}`;
}
const AK = ['oct', 'dsl', 'tbl', 'ebl', 'city', 'credit', '*totalCredit', 'cash', '*total', 'mTbl', 'mEbl', 'mCity', 'mCredit', 'mCash', '*mTotal'];
function shA(ed) {
  const rows = C.S.map((s, i) => `<tr><td>${s.sl}</td><td>${fd(s.date)}</td>${AK.map(k => k[0] === '*' ? cc(`s:${i}:${k.slice(1)}`) : `<td>${IS(ed, s.date, k)}</td>`).join('')}<td>${IS(ed, s.date, 'rmk', 'text')}</td></tr>`).join('');
  const tot = (tp, l) => `<tr class="tot"><td colspan="2">${l}</td>${AK.map(k => cc(`${tp}:${k.replace('*', '')}`)).join('')}<td></td></tr>`;
  return `${head3('Daily Sales Report')}<div class="tw"><table class="sh"><thead><tr><th rowspan="2">Ser</th><th rowspan="2">Date</th><th colspan="9" class="g1">CSD Filling Station</th><th colspan="6" class="g2">CSD Motor Parts Shop</th><th rowspan="2">Remarks</th></tr>
  <tr><th>Octane (Ltr)</th><th>Diesel (Ltr)</th><th>TBL</th><th>EBL</th><th>City</th><th>Credit</th><th>Total Credit</th><th>Cash</th><th>Total Sale</th><th>TBL</th><th>EBL</th><th>City</th><th>Credit</th><th>Cash</th><th>Total Sale</th></tr></thead>
  <tbody>${rows}${tot('st', 'Total')}${tot('av', 'Daily Avg')}</tbody></table></div>`;
}
function shG(ed) {
  const R = (a, b, c) => `<tr><td colspan="6">${a}</td>${b}</tr>`;
  const row = (prod, part, qo, qp, tq, price, amt) => `<tr><td>${prod}</td><td>${part}</td><td class="c">${qo}</td><td class="c">${qp}</td>${tq}<td class="c">${price}</td>${amt}</tr>`;
  return `${head3('Gross Profit')}<div class="tw"><table class="sh"><thead><tr><th>Product Name</th><th>Particulars</th><th>Qty<br>(Opening)</th><th>Qty<br>(Purchase)</th><th>Total Stock Qty</th><th>Price</th><th>Total Amount</th></tr></thead><tbody>
  ${row('Octane', 'Opening', IN(ed, 'opening.octane.ltr'), '', cc('c:stock.oct.open'), IN(ed, 'opening.octane.rate'), cc('c:gp.oOpenAmt'))}
  ${row('', 'Purchase', '', '<span data-calc="pt:oLtr"></span>', cc('pt:oLtr'), '<span data-calc="c:gp.oPurRate"></span>', cc('c:gp.oPurAmt'))}
  ${row('Diesel', 'Opening', IN(ed, 'opening.diesel.ltr'), '', cc('c:stock.dsl.open'), IN(ed, 'opening.diesel.rate'), cc('c:gp.dOpenAmt'))}
  ${row('', 'Purchase', '', '<span data-calc="pt:dLtr"></span>', cc('pt:dLtr'), '<span data-calc="c:gp.dPurRate"></span>', cc('c:gp.dPurAmt'))}
  <tr class="tot"><td colspan="2">Total Stock Amount</td>${cc('c:stock.fuel.open')}${cc('c:stock.fuel.recv')}${cc('c:gp.totalStockQty')}<td class="c">-</td>${cc('c:gp.totalStockAmt')}</tr>
  ${R('Less: Closing Stock', cc('c:gp.closing'))}<tr class="tot"><td colspan="6">Cost</td>${cc('c:gp.cost')}</tr>
  ${R('Add: P/O &amp; BC Charge', `<td class="c">${IN(ed, 'poCharge')}</td>`)}<tr class="tot"><td colspan="6">Cost of Goods Sold</td>${cc('c:gp.cogs')}</tr>
  ${R('Sale', cc('c:gp.sale'))}${R('Cost of Goods Sold', cc('c:gp.cogs'))}<tr class="tot"><td colspan="6">Gross Profit</td>${cc('c:gp.gp')}</tr></tbody></table></div>
  <h4 style="text-align:left;margin-top:14px">Note:</h4><div class="tw" style="max-width:520px"><table class="sh"><thead><tr><th></th><th>Litre</th><th>Taka</th></tr></thead><tbody>
  <tr><td>Octane Shortage</td>${cc('c:gp.note.ltr')}${cc('c:gp.note.taka')}</tr><tr><td>Add: PO Charge</td><td></td>${cc('c:gp.note.po')}</tr><tr class="tot"><td>GP Difference</td><td></td>${cc('c:gp.note.total')}</tr></tbody></table></div>`;
}
function shS(ed) {
  const fuel = (nm, key, o, sell, buy, rcv) => `<tr><td>${nm}</td><td class="c">${IN(ed, 'opening.' + o + '.ltr')}</td>${cc(rcv)}${cc(`c:stock.${key}.total`)}${cc(`c:stock.${key}.sale`)}<td class="c">${IN(ed, 'rates.' + sell)}</td>${cc(`c:stock.${key}.saleTk`)}<td class="c">${IN(ed, 'rates.' + buy)}</td>${cc(`c:stock.${key}.cogs`)}${cc(`c:stock.${key}.closing`)}${cc(`c:stock.${key}.closingTk`)}${cc(`c:stock.${key}.gp`)}</tr>`;
  const sh = (l, o, d, rowN) => `<tr><td>${l}</td>${o}${d}</tr>`;
  return `${head3('Monthly Stock Report')}<div class="tw"><table class="sh"><thead><tr><th>Particular</th><th>Opening Stock (Ltr)</th><th>Received (Ltr)</th><th>Total (Ltr)</th><th>Total Sale (Ltr)</th><th>Sale Price</th><th>Total Sale Tk</th><th>Purchase Price</th><th>Cost of Goods Sold</th><th>Closing Stock (Ltr)</th><th>Closing Stock Tk</th><th>Gross Profit</th></tr></thead><tbody>
  ${fuel('OCTANE', 'oct', 'octane', 'octSell', 'octBuy', 'pt:oLtr')}${fuel('DIESEL', 'dsl', 'diesel', 'dslSell', 'dslBuy', 'pt:dLtr')}
  <tr class="tot"><td>Total Octane+Diesel</td>${TOT(['c:stock.fuel.open', 'c:stock.fuel.recv', 'c:stock.fuel.total', 'c:stock.fuel.sale', null, 'c:stock.fuel.saleTk', null, 'c:stock.fuel.cogs', 'c:stock.fuel.closing', 'c:stock.fuel.closingTk', 'c:stock.fuel.gp'])}</tr>
  <tr><td>Motor Parts</td><td></td><td></td><td></td><td></td><td></td>${cc('c:stock.motor.sale')}<td></td><td class="c">${IN(ed, 'motorCogs')}</td><td></td><td></td>${cc('c:stock.motor.gp')}</tr>
  <tr class="tot"><td>Grand Total</td>${TOT([null, null, null, null, null, 'c:stock.grand.saleTk', null, 'c:stock.grand.cogs', null, 'c:stock.grand.closingTk', 'c:stock.grand.gp'])}</tr></tbody></table></div>
  <h4 style="text-align:left;margin-top:14px">Shortage / Surplus</h4><div class="tw" style="max-width:560px"><table class="sh"><thead><tr><th></th><th>Octane (Ltr)</th><th>Diesel (Ltr)</th></tr></thead><tbody>
  <tr><td>Book closing</td>${cc('c:short.oct.book')}${cc('c:short.dsl.book')}</tr><tr><td>On ground (actual)</td><td class="c">${IN(ed, 'onGround.octane')}</td><td class="c">${IN(ed, 'onGround.diesel')}</td></tr>
  <tr><td>This month Short(-) / Surplus(+)</td>${cc('c:short.oct.diff')}${cc('c:short.dsl.diff')}</tr><tr><td>Previous month balance</td><td class="c">${IN(ed, 'prevAdj.octane')}</td><td class="c">${IN(ed, 'prevAdj.diesel')}</td></tr>
  <tr class="tot"><td>Net Shortage / Surplus</td>${cc('c:short.oct.net')}${cc('c:short.dsl.net')}</tr></tbody></table></div>`;
}
function shM(ed) {
  const rows = C.S.map((s, i) => `<tr><td>${s.sl}</td><td>${fd(s.date)}</td>${cc(`s:${i}:oct`)}${cc(`s:${i}:ro`)}${cc(`s:${i}:oTk`)}${cc(`s:${i}:dsl`)}${cc(`s:${i}:rd`)}${cc(`s:${i}:dTk`)}${cc(`s:${i}:gross`)}<td>${IS(ed, s.date, 'rmk', 'text')}</td></tr>`).join('');
  return `${head3('Daily Sales Report')}<p class="ri"><b>Octane Rate:</b> ${IN(ed, 'rates.octSell')} &nbsp; <b>Diesel Rate:</b> ${IN(ed, 'rates.dslSell')}</p><div class="tw"><table class="sh"><thead><tr><th rowspan="2">Sl No</th><th rowspan="2">Date</th><th colspan="3" class="g1">Octane</th><th colspan="3" class="g2">Diesel</th><th rowspan="2">Gross Total</th><th rowspan="2">Rmk</th></tr><tr><th>Octane (L)</th><th>Rate</th><th>Total (Tk)</th><th>Diesel (L)</th><th>Rate</th><th>Total (Tk)</th></tr></thead>
  <tbody>${rows}<tr class="tot"><td colspan="2">Total</td>${TOT(['st:oct', null, 'st:oTk', 'st:dsl', null, 'st:dTk', 'st:gross'])}<td></td></tr></tbody></table></div>`;
}
function shF(ed) {
  const rows = C.S.map((s, i) => `<tr><td>${s.sl}</td><td>${fd(s.date)}</td>${cc(`s:${i}:oct`)}${cc(`s:${i}:ro`)}${cc(`s:${i}:oTk`)}${cc(`s:${i}:dsl`)}${cc(`s:${i}:rd`)}${cc(`s:${i}:dTk`)}${cc(`s:${i}:gross`)}${cc(`s:${i}:oct`)}${cc(`s:${i}:rbo`)}${cc(`s:${i}:oCost`)}${cc(`s:${i}:dsl`)}${cc(`s:${i}:rbd`)}${cc(`s:${i}:dCost`)}${cc(`s:${i}:profit`)}<td>${esc(s.rmk ?? '')}</td></tr>`).join('');
  return `${head3('Daily Sales &amp; Profit Statement')}<p class="ri"><b>Octane Buy Rate:</b> ${IN(ed, 'rates.octBuy')} &nbsp; <b>Diesel Buy Rate:</b> ${IN(ed, 'rates.dslBuy')}</p><div class="tw"><table class="sh"><thead><tr><th rowspan="3">Sl No</th><th rowspan="3">Date</th><th colspan="3" class="g1">Octane Sale</th><th colspan="3" class="g2">Diesel Sale</th><th rowspan="2">Gross Total</th><th colspan="3" class="g1">Octane Purchases</th><th colspan="3" class="g2">Diesel Purchases</th><th rowspan="2">Total Profit</th><th rowspan="3">Rmk</th></tr>
  <tr><th>Octane (L)</th><th>Rate</th><th>Total (Tk)</th><th>Diesel (L)</th><th>Rate</th><th>Total (Tk)</th><th>Purchases</th><th>Rate</th><th>Taka</th><th>Purchases</th><th>Rate</th><th>Taka</th></tr>
  <tr><th>A</th><th>B</th><th>C=A×B</th><th>D</th><th>E</th><th>F=D×E</th><th>G=C+F</th><th>H=A</th><th>I</th><th>J=H×I</th><th>K=D</th><th>L</th><th>M=K×L</th><th>N=G−J−M</th></tr></thead>
  <tbody>${rows}<tr class="tot"><td colspan="2">Total</td>${TOT(['st:oct', null, 'st:oTk', 'st:dsl', null, 'st:dTk', 'st:gross', 'st:oct', null, 'st:oCost', 'st:dsl', null, 'st:dCost', 'st:profit'])}<td></td></tr></tbody></table></div>`;
}
const SF = { p: shP, a: shA, g: shG, s: shS, m: shM, f: shF };
const clearedM = () => { const r = M.rates; return { rates: { ...r }, opening: { octane: { ltr: 0, rate: r.octBuy }, diesel: { ltr: 0, rate: r.dslBuy } }, poCharge: 0, motorCogs: 0, onGround: { octane: 0, diesel: 0 }, prevAdj: { octane: 0, diesel: 0 }, purchases: [], sales: {} }; };
const selKeys = () => SHEETS.map(x => x[0]).filter(k => SEL.has(k));

async function pReports(main, q) {
  window.MANUAL = true;
  if (q.get('s')) SHEET = q.get('s');
  if (q.get('edit')) { PER.type = 'month'; EDIT = canEdit(); } else EDIT = false;
  await reload(main);
}
async function reload(main) { await loadPeriod(); SNAP = JSON.stringify(M); DIRTY = false; if (!window.REAL) EDIT = false; render(main); }
function render(main) {
  const edOK = window.REAL && canEdit(), ed = EDIT && edOK, per0 = JSON.stringify(PER);
  main.innerHTML = `<h2 class="noprint">${t('Reports')}</h2>
  <div class="bar noprint">${perBar()}<span class="sp"></span>
   ${edOK ? `<button class="btn ${ed ? '' : 'sec'}" id="te" data-ok>${ed ? '👁 ' + t('View only') : '✏️ ' + t('Edit')}</button>` : ''}
   ${ed ? `<button class="btn green" id="rs">💾 ${t('Save')}</button><button class="btn sec" id="rr">↺ ${t('Reset')}</button><button class="btn red" id="rc">🗑 ${t('Clear')}</button>` : ''}<span class="saved" id="sv"></span></div>
  <div class="bar noprint"><b>${t('Sheets to download / print')}:</b>${SHEETS.map(([k, l]) => `<label style="margin:0;display:flex;gap:4px;align-items:center;color:var(--ink)"><input type="checkbox" data-ok data-sel="${k}" ${SEL.has(k) ? 'checked' : ''} style="width:auto">${l.slice(3)}</label>`).join('')}<span class="sp"></span>
   <button class="btn green" id="xl" data-ok>⬇️ ${t('Download Excel')}</button><button class="btn sec" id="pr" data-ok>🖨️ ${t('Print / PDF')}</button></div>
  ${!window.REAL ? '<p class="saved noprint">ℹ️ Daily / Weekly / Yearly / Custom রেঞ্জ দেখা, প্রিন্ট ও ডাউনলোডের জন্য। ডেটা Edit করতে <b>Monthly</b> বেছে নিন।</p>' : ''}
  <div class="tabs noprint" style="flex-wrap:wrap">${SHEETS.map(([k, l]) => `<button data-ok data-s="${k}" class="${k === SHEET ? 'on' : ''}" style="min-width:150px">${l}</button>`).join('')}</div>
  <div class="rep" id="sheetBox">${SF[SHEET](ed)}</div>`;
  const paint = () => { $('#sheetBox').innerHTML = SF[SHEET](EDIT && edOK); bindSheet(); recalc(); };
  const bindSheet = () => {
    $$('[data-addp]').forEach(b => b.onclick = () => { const l = M.purchases[M.purchases.length - 1]; M.purchases.push({ date: l?.date || ym + '-01', checkNo: '', checkAmount: '', poNo: '', dLtr: '', dRate: M.rates.dslBuy, oLtr: '', oRate: M.rates.octBuy, depot: '', lorry: '' }); markDirty(); paint(); });
    $$('[data-delp]').forEach(b => b.onclick = () => { if (confirm('এই লাইনটি মুছবেন?')) { M.purchases.splice(+b.dataset.delp, 1); markDirty(); paint(); } });
  };
  bindPer(per => { if (DIRTY && !confirm('সেভ না করা পরিবর্তন হারিয়ে যাবে। চালিয়ে যাবেন?')) { PER = JSON.parse(per); localStorage.setItem('per', per); render(main); return; } reload(main); });
  $$('.tabs [data-s]').forEach(b => b.onclick = () => { SHEET = b.dataset.s; $$('.tabs [data-s]').forEach(x => x.classList.toggle('on', x === b)); paint(); });
  $$('[data-sel]').forEach(c => c.onchange = () => { c.checked ? SEL.add(c.dataset.sel) : SEL.delete(c.dataset.sel); });
  if ($('#te')) $('#te').onclick = () => { EDIT = !EDIT; render(main); };
  if (ed) {
    $('#rs').onclick = async () => { try { await api('month/' + ym, { method: 'PUT', body: M }); SNAP = JSON.stringify(M); DIRTY = false; $('#sv').textContent = '✅ Saved'; toast('Saved ✓'); } catch (e) { toast(e.message); } };
    $('#rr').onclick = () => { if (!DIRTY || confirm('শেষ সেভ করা অবস্থায় ফিরে যাবেন?')) { M = JSON.parse(SNAP); DIRTY = false; render(main); } };
    $('#rc').onclick = () => { if (confirm('এই মাসের সব ঘর ফাঁকা (০) করবেন? Save না দেওয়া পর্যন্ত পুরোনো ডেটা Reset দিয়ে ফেরত পাবেন।')) { M = clearedM(); markDirty(); render(main); markDirty(); } };
  }
  $('#xl').onclick = async () => {
    const sheets = selKeys(); if (!sheets.length) return toast('অন্তত একটি শিট বাছুন');
    const { from, to } = perRange(), body = { sheets, M }; if (window.REAL) body.ym = ym; else { body.from = from; body.to = to; }
    try { const r = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Export failed');
      const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = `CSD-Audit-${window.REAL ? ym : from + '_to_' + to}.xlsx`; a.click(); } catch (e) { toast(e.message); }
  };
  $('#pr').onclick = () => {
    const keys = selKeys(); if (!keys.length) return toast('অন্তত একটি শিট বাছুন');
    const pa = document.createElement('div'); pa.id = 'pa'; pa.innerHTML = keys.map(k => `<div class="rep sheet">${SF[k](false)}</div>`).join('');
    document.body.appendChild(pa); document.body.classList.add('printing'); recalc(); printPage('landscape');
    setTimeout(() => { pa.remove(); document.body.classList.remove('printing'); }, 800);
  };
  bindSheet(); recalc(); if (DIRTY) markDirty();
}
window.addEventListener('beforeunload', e => { if (DIRTY && window.MANUAL) { e.preventDefault(); e.returnValue = ''; } });
Object.assign(window.PAGES || (window.PAGES = {}), { dashboard: pDash2, reports: pReports });
