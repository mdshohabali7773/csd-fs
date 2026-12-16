'use strict';
/* ===== OUTSOURCING SALARY MODULE (5 SECTIONS) + CUSTOM POL SHEETS + SHEET/COLUMN EDITOR ===== */

const SAL_SECTIONS = [
  { id: 'fs', name: 'CSD Filling Station', nameBn: 'সিএসডি ফিলিং স্টেশন' },
  { id: 'workshop', name: 'CSD Trust Automobile Workshop', nameBn: 'সিএসডি ট্রাস্ট অটোমোবাইল ওয়ার্কশপ' },
  { id: 'parts', name: 'CSD Motor Parts Shop', nameBn: 'সিএসডি মোটর পার্টস শপ' },
  { id: 'mt', name: 'CSD MT Section', nameBn: 'সিএসডি এমটি সেকশন' },
  { id: 'security', name: 'CSD Security Section', nameBn: 'সিএসডি সিকিউরিটি সেকশন' }
];
const getSalSection = sec => SAL_SECTIONS.find(s => s.id === sec) || SAL_SECTIONS[0];

function salComputeRow(r, pct) {
  const has = v => v !== undefined && v !== null && v !== '';
  const days = n(r.days) || 30, basic = n(r.basic);
  const houseRent = has(r.houseRent) ? n(r.houseRent) : (basic * pct / 100);
  const mobile = n(r.mobile), edn = n(r.edn), conveyance = n(r.conveyance), medical = n(r.medical), utility = n(r.utility), experties = n(r.experties);
  const gross = basic + houseRent + mobile + edn + conveyance + medical + utility + experties;
  const doDays = n(r.doDays), otherDoDays = n(r.otherDoDays), totalDo = doDays + otherDoDays;
  const arear = has(r.arear) ? n(r.arear) : ((basic / 30) * totalDo);
  const deduction = n(r.deduction);
  const total = gross + arear - deduction;
  return { days, basic, houseRent, hrOver: has(r.houseRent), mobile, edn, conveyance, medical, utility, experties, gross, deduction, doDays, otherDoDays, totalDo, arear, arOver: has(r.arear), total };
}

let SAL_YM = '', SAL_SEC = 'fs', SAL_DATA = null, SAL_SAVE_T = null, SAL_SAVING_CTX = null;
async function doSalarySave(ym, sec, data) {
  if (!ym || !data) return;
  try {
    await api(`salary/${ym}?sec=${encodeURIComponent(sec || 'fs')}`, { method: 'PUT', body: data });
    saveFloat('saved');
  } catch (e) { saveFloat(''); toast(e.message, 1); }
}
async function flushSalarySave() {
  if (SAL_SAVE_T) {
    clearTimeout(SAL_SAVE_T);
    SAL_SAVE_T = null;
    const ctx = SAL_SAVING_CTX;
    SAL_SAVING_CTX = null;
    if (ctx) await doSalarySave(ctx.ym, ctx.sec, ctx.data);
  }
}
async function loadSalary(ym, sec = 'fs') {
  await flushSalarySave();
  SAL_YM = ym;
  SAL_SEC = getSalSection(sec).id;
  SAL_DATA = await api(`salary/${ym}?sec=${encodeURIComponent(SAL_SEC)}`);
  SAL_DATA.rows = SAL_DATA.rows || [];
  SAL_DATA.signers = SAL_DATA.signers || ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'];
}
function touchSalary() {
  if (!canEdit()) return;
  saveFloat('saving');
  clearTimeout(SAL_SAVE_T);
  const ymSnap = SAL_YM, secSnap = SAL_SEC, dataSnap = SAL_DATA;
  SAL_SAVING_CTX = { ym: ymSnap, sec: secSnap, data: dataSnap };
  SAL_SAVE_T = setTimeout(async () => {
    SAL_SAVE_T = null;
    SAL_SAVING_CTX = null;
    await doSalarySave(ymSnap, secSnap, dataSnap);
  }, 600);
}

const SAL_HDR_BN = ['ক্রম', 'আইডি', 'কর্মচারীর নাম', 'পদবি', 'দিন', 'মূল বেতন', 'বাড়ি ভাড়া', 'মোবাইল', 'শিক্ষা', 'যাতায়াত', 'ইউটিলিটি', 'চিকিৎসা', 'দক্ষতা', 'মোট বেতন', 'কর্তন', 'ডি/ও', 'অন্যান্য ডি/ও', 'মোট ডি/ও', 'বকেয়া', 'নিট বেতন'];
const SAL_HDR_EN = ['Sl', 'ID', 'Employee', 'Position', 'Days', 'Basic', 'House Rent', 'Mobile', 'Edn', 'Conv.', 'Util.', 'Med.', 'Exp.', 'Gross Salary', 'Deduction', 'D/O', 'Other D/O', 'Total D/O', 'Arear', 'Net Salary'];

function salaryExportHtml(sal, ym, sec = 'fs') {
  const secInfo = getSalSection(sec);
  const pct = n(sal.houseRentPct) || 50;
  const label = typeof periodLabel === 'function' ? periodLabel(ym) : new Date(ym + '-01T00:00:00Z').toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const comp = sal.rows.map((r, i) => ({ r, c: salComputeRow(r, pct), sl: i + 1 }));
  const sumK = k => comp.reduce((a, x) => a + n(x.c[k]), 0);
  const sigs = (sal.signers && sal.signers.length) ? sal.signers : ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'];
  const bnFmt = v => (typeof toBnNum === 'function' ? toBnNum(v) : String(v ?? ''));
  const f0 = v => Math.round(n(v)) === n(v) ? bnFmt(n(v).toLocaleString('en-IN')) : fm(n(v));
  const H = lang === 'bn' ? SAL_HDR_BN : SAL_HDR_EN;
  const subTxt = lang === 'bn' ? `(মাস: ${label})` : `(For the Month of ${label})`;
  const unitName = secInfo.id === 'fs' ? (S.company || secInfo.name) : (lang === 'bn' ? secInfo.nameBn : secInfo.name);
  return `<section class="ps">
    <div class="ph1">${S.logo ? `<img class="p-logo" src="${esc(S.logo)}">` : ''}<div><b class="p-comp" style="font-size:16px">${esc(unitName)}</b><div><small class="p-addr">${esc(subTxt)}</small></div></div></div>
    <h2 class="p-title">${esc(sal.title || (lang === 'bn' ? 'চুক্তিভিত্তিক জনবলের বেতন শিট' : 'Salary Sheet for Contractual Basis Manpower'))}</h2>
    <table>
      <thead><tr>${H.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>
        ${comp.map(({ r, c, sl }) => `<tr><td>${bnFmt(sl)}</td><td>${esc(r.empId || '')}</td><td>${esc(r.name || '')}</td><td>${esc(r.position || '')}</td><td style="text-align:right">${bnFmt(c.days)}</td><td style="text-align:right">${f0(c.basic)}</td><td style="text-align:right">${f0(c.houseRent)}</td><td style="text-align:right">${f0(c.mobile)}</td><td style="text-align:right">${f0(c.edn)}</td><td style="text-align:right">${f0(c.conveyance)}</td><td style="text-align:right">${f0(c.utility)}</td><td style="text-align:right">${f0(c.medical)}</td><td style="text-align:right">${f0(c.experties)}</td><td style="text-align:right"><b>${f0(c.gross)}</b></td><td style="text-align:right">${f0(c.deduction)}</td><td style="text-align:right">${bnFmt(c.doDays)}</td><td style="text-align:right">${bnFmt(c.otherDoDays)}</td><td style="text-align:right">${bnFmt(c.totalDo)}</td><td style="text-align:right">${f0(c.arear)}</td><td style="text-align:right"><b>${f0(c.total)}</b></td></tr>`).join('')}
        <tr class="tot"><td colspan="4">${t('total')}</td><td style="text-align:right">${bnFmt(sumK('days'))}</td><td style="text-align:right">${f0(sumK('basic'))}</td><td style="text-align:right">${f0(sumK('houseRent'))}</td><td style="text-align:right">${f0(sumK('mobile'))}</td><td style="text-align:right">${f0(sumK('edn'))}</td><td style="text-align:right">${f0(sumK('conveyance'))}</td><td style="text-align:right">${f0(sumK('utility'))}</td><td style="text-align:right">${f0(sumK('medical'))}</td><td style="text-align:right">${f0(sumK('experties'))}</td><td style="text-align:right">${f0(sumK('gross'))}</td><td style="text-align:right">${f0(sumK('deduction'))}</td><td style="text-align:right">${bnFmt(sumK('doDays'))}</td><td style="text-align:right">${bnFmt(sumK('otherDoDays'))}</td><td style="text-align:right">${bnFmt(sumK('totalDo'))}</td><td style="text-align:right">${f0(sumK('arear'))}</td><td style="text-align:right">${f0(sumK('total'))}</td></tr>
      </tbody>
    </table>
    ${sal.note ? `<p style="margin-top:10px;font-weight:700;font-size:11px">${esc(sal.note)}</p>` : ''}
    <div class="sal-sigs">${sigs.map(sg => `<div class="sal-sig-box">${esc(sg)}</div>`).join('')}</div>
  </section>`;
}

async function pgSalary(targetEl, secOverride) {
  if (!SAL_YM) SAL_YM = curYM();
  if (secOverride) SAL_SEC = getSalSection(secOverride).id;
  const v = targetEl || $('#viewIn') || $('#view');
  v.innerHTML = t('loading');
  await loadSalary(SAL_YM, SAL_SEC);
  const secInfo = getSalSection(SAL_SEC);
  const ed = canEdit(), pct = n(SAL_DATA.houseRentPct) || 50;
  const bnFmt = val => (typeof toBnNum === 'function' ? toBnNum(val) : String(val ?? ''));
  const f0 = val => Math.round(n(val)) === n(val) ? bnFmt(n(val).toLocaleString('en-IN')) : fm(n(val));
  const disA = ed ? '' : 'disabled';
  const fileTag = SAL_SEC === 'fs' ? `Salary-${SAL_YM}` : `Salary-${SAL_SEC}-${SAL_YM}`;
  const H = lang === 'bn' ? [
    'ক্রম', 'আইডি', 'কর্মচারীর নাম', 'পদবি', 'দিন', 'মূল বেতন', `বাড়ি ভাড়া (${bnFmt(pct)}%)`,
    'মোবাইল', 'শিক্ষা', 'যাতায়াত', 'ইউটিলিটি', 'চিকিৎসা', 'দক্ষতা',
    'মোট বেতন', 'কর্তন', 'ডি/ও (দিন)', 'অন্যান্য ডি/ও', 'মোট (দিন)', 'বকেয়া (টাকা)', 'নিট বেতন'
  ] : [
    'Sl', 'ID', 'Employee', 'Position', 'Days', 'Basic', `House Rent (${pct}%)`,
    'Mobile', 'Edn', 'Conv.', 'Util.', 'Med.', 'Exp.',
    'Gross Salary', 'Deduction', 'D/O (Days)', 'Other D/O', 'Total (Days)', 'Arear (Tk)', 'Net Salary'
  ];

  v.innerHTML = `<div class="card">
    <div class="tabs" style="margin-bottom:12px">
      ${SAL_SECTIONS.map(sc => `<button type="button" data-salsec="${sc.id}" class="${SAL_SEC === sc.id ? 'on' : ''}">${esc(lang === 'bn' ? sc.nameBn : sc.name)}</button>`).join('')}
    </div>
    <div class="row" style="align-items:flex-end">
      <div class="fit"><label>${t('month')}</label><div style="display:flex;align-items:center;gap:6px"><input type="month" id="salYm" value="${SAL_YM}" style="width:auto">${typeof monthBnHint === 'function' ? monthBnHint(SAL_YM) : ''}</div></div>
      <div><label>${t('sal_title_lbl')}</label><input id="salTitle" value="${esc(SAL_DATA.title || '')}" ${disA}></div>
      <div class="fit" style="max-width:120px"><label>${lang === 'bn' ? 'বাড়ি ভাড়া %' : 'House Rent %'}</label><input id="salHrPct" type="number" step="any" value="${pct}" ${disA}></div>
      <div class="fit" style="display:flex;gap:6px;flex-wrap:wrap">
        ${ed ? `<button class="btn" id="salCopyPrev">${t('sal_copy_prev')}</button>
        <button class="btn" id="salImportStaff">${t('sal_imp_staff')}</button>
        <button class="btn pri" id="salAddRow">＋ ${t('sal_add_row')}</button>` : ''}
        <button class="btn" id="salBx">${em('⬇ ')}${t('excel')}</button>
        <button class="btn" id="salBpdf">${em('📄 ')}${t('pdf')}</button>
        <button class="btn" id="salBp">${em('🖨 ')}${t('print')}</button>
      </div>
      <div class="fit save-slot" id="salSaveState">${ed ? '' : t('view_only')}</div>
    </div>
  </div>
  <div class="tw mt"><table id="salTbl">
    <thead><tr>${H.map(h => `<th>${esc(h)}</th>`).join('')}${ed ? '<th></th>' : ''}</tr></thead>
    <tbody id="salBody"></tbody>
  </table></div>
  <div class="card mt">
    <div class="grid g2">
      <div><label>${lang === 'bn' ? 'নোট / মন্তব্য (প্রিন্টে দেখাবে)' : 'Note (shown on print & Excel)'}</label><input id="salNote" value="${esc(SAL_DATA.note || '')}" ${disA}></div>
      <div><label>${lang === 'bn' ? 'স্বাক্ষরকারী পদবি (কমা দিয়ে)' : 'Signatory Labels (comma separated)'}</label><input id="salSigs" value="${esc((SAL_DATA.signers || []).join(', '))}" ${disA}></div>
    </div>
  </div>`;

  $$('[data-salsec]', v).forEach(b => b.onclick = () => {
    location.hash = '#/salary/' + b.dataset.salsec;
  });

  const drawBody = () => {
    const pNow = n(SAL_DATA.houseRentPct) || 50;
    const body = $('#salBody');
    const totals = { days: 0, basic: 0, houseRent: 0, mobile: 0, edn: 0, conveyance: 0, medical: 0, utility: 0, experties: 0, gross: 0, deduction: 0, doDays: 0, otherDoDays: 0, totalDo: 0, arear: 0, total: 0 };
    const rowsHtml = SAL_DATA.rows.map((r, i) => {
      const c = salComputeRow(r, pNow);
      Object.keys(totals).forEach(k => totals[k] += n(c[k]));
      const numIn = (k, val, ph = '', hi = false) => `<td class="${hi ? 'hi' : ''}"><input type="number" step="any" data-sr="${i}" data-sk="${k}" value="${esc(val ?? '')}" placeholder="${esc(ph)}" style="min-width:68px" ${disA}></td>`;
      return `<tr data-rsl="${i}">
        <td class="${ed ? 'sl-btn' : ''}" data-sl="${i}" title="${ed ? esc(t('sl_move_hint')) : ''}">${bnFmt(i + 1)}</td>
        <td><input data-sr="${i}" data-sk="empId" value="${esc(r.empId || '')}" style="min-width:65px" ${disA}></td>
        <td><input class="w" data-sr="${i}" data-sk="name" value="${esc(r.name || '')}" style="min-width:165px" ${disA}></td>
        <td><input class="w" data-sr="${i}" data-sk="position" value="${esc(r.position || '')}" style="min-width:130px" ${disA}></td>
        ${numIn('days', r.days ?? 30)}
        ${numIn('basic', r.basic)}
        ${numIn('houseRent', r.houseRent, Math.round(c.houseRent * 100) / 100, c.hrOver)}
        ${numIn('mobile', r.mobile)}
        ${numIn('edn', r.edn)}
        ${numIn('conveyance', r.conveyance)}
        ${numIn('utility', r.utility)}
        ${numIn('medical', r.medical)}
        ${numIn('experties', r.experties)}
        <td class="calc n" data-sc="gross:${i}"><b>${f0(c.gross)}</b></td>
        ${numIn('deduction', r.deduction)}
        ${numIn('doDays', r.doDays)}
        ${numIn('otherDoDays', r.otherDoDays)}
        <td class="calc n" data-sc="totalDo:${i}">${bnFmt(c.totalDo)}</td>
        ${numIn('arear', r.arear, Math.round(c.arear * 100) / 100, c.arOver)}
        <td class="calc n" data-sc="total:${i}"><b>${f0(c.total)}</b></td>
        ${ed ? `<td><button class="btn sm danger" data-sdel="${i}">✕</button></td>` : ''}
      </tr>`;
    }).join('');
    const totHtml = `<tr class="tot"><td colspan="4">${t('total')}</td>
      <td class="n" data-st="days">${bnFmt(totals.days)}</td><td class="n" data-st="basic">${f0(totals.basic)}</td>
      <td class="n" data-st="houseRent">${f0(totals.houseRent)}</td><td class="n" data-st="mobile">${f0(totals.mobile)}</td>
      <td class="n" data-st="edn">${f0(totals.edn)}</td><td class="n" data-st="conveyance">${f0(totals.conveyance)}</td>
      <td class="n" data-st="utility">${f0(totals.utility)}</td><td class="n" data-st="medical">${f0(totals.medical)}</td>
      <td class="n" data-st="experties">${f0(totals.experties)}</td><td class="n" data-st="gross">${f0(totals.gross)}</td>
      <td class="n" data-st="deduction">${f0(totals.deduction)}</td><td class="n" data-st="doDays">${bnFmt(totals.doDays)}</td>
      <td class="n" data-st="otherDoDays">${bnFmt(totals.otherDoDays)}</td><td class="n" data-st="totalDo">${bnFmt(totals.totalDo)}</td>
      <td class="n" data-st="arear">${f0(totals.arear)}</td><td class="n" data-st="total">${f0(totals.total)}</td>
      ${ed ? '<td></td>' : ''}
    </tr>`;
    body.innerHTML = (rowsHtml || `<tr><td colspan="21" class="muted" style="text-align:center;padding:24px">${t('no_data')}</td></tr>`) + totHtml;
    $$('[data-sdel]', body).forEach(b => b.onclick = async () => {
      if (!(await uiConfirm(t('confirm_del')))) return;
      SAL_DATA.rows.splice(+b.dataset.sdel, 1); drawBody(); touchSalary();
    });
  };
  drawBody();
  if (ed && typeof enableRowReorder === 'function') {
    enableRowReorder($('#salTbl', v), {
      rowSelector: 'tbody tr[data-rsl]',
      slSelector: '[data-sl]',
      isEditable: () => canEdit(),
      onMove: (fromIdx, toIdx) => {
        const [moved] = SAL_DATA.rows.splice(fromIdx, 1);
        SAL_DATA.rows.splice(toIdx, 0, moved);
        drawBody();
        touchSalary();
        toast(lang === 'bn' ? `SL ${bnFmt(fromIdx + 1)} → SL ${bnFmt(toIdx + 1)}-এ নেওয়া হয়েছে` : `Moved SL ${fromIdx + 1} → SL ${toIdx + 1}`);
      }
    });
  }

  const refreshCalcOnly = () => {
    const pNow = n(SAL_DATA.houseRentPct) || 50;
    const totals = { days: 0, basic: 0, houseRent: 0, mobile: 0, edn: 0, conveyance: 0, medical: 0, utility: 0, experties: 0, gross: 0, deduction: 0, doDays: 0, otherDoDays: 0, totalDo: 0, arear: 0, total: 0 };
    SAL_DATA.rows.forEach((r, i) => {
      const c = salComputeRow(r, pNow);
      Object.keys(totals).forEach(k => totals[k] += n(c[k]));
      const hrIn = $(`[data-sr="${i}"][data-sk="houseRent"]`);
      if (hrIn) { hrIn.placeholder = String(Math.round(c.houseRent * 100) / 100); if (hrIn.parentElement) hrIn.parentElement.classList.toggle('hi', c.hrOver); }
      const arIn = $(`[data-sr="${i}"][data-sk="arear"]`);
      if (arIn) { arIn.placeholder = String(Math.round(c.arear * 100) / 100); if (arIn.parentElement) arIn.parentElement.classList.toggle('hi', c.arOver); }
      const g = $(`[data-sc="gross:${i}"]`); if (g) g.innerHTML = `<b>${f0(c.gross)}</b>`;
      const td = $(`[data-sc="totalDo:${i}"]`); if (td) td.textContent = bnFmt(c.totalDo);
      const tt = $(`[data-sc="total:${i}"]`); if (tt) tt.innerHTML = `<b>${f0(c.total)}</b>`;
    });
    Object.entries(totals).forEach(([k, val]) => {
      const e = $(`[data-st="${k}"]`);
      if (e) e.textContent = ['days', 'doDays', 'otherDoDays', 'totalDo'].includes(k) ? bnFmt(val) : f0(val);
    });
  };

  $('#salBody').addEventListener('input', e => {
    const i = e.target.dataset.sr, k = e.target.dataset.sk;
    if (i === undefined || !k) return;
    const val = e.target.type === 'number' ? (e.target.value === '' ? '' : +e.target.value) : e.target.value;
    SAL_DATA.rows[+i][k] = val;
    if (k === 'doDays' || k === 'otherDoDays' || k === 'basic') {
      SAL_DATA.rows[+i].arear = '';
      const arIn = $(`[data-sr="${i}"][data-sk="arear"]`);
      if (arIn) { arIn.value = ''; if (arIn.parentElement) arIn.parentElement.classList.remove('hi'); }
    }
    refreshCalcOnly();
    touchSalary();
  });

  $('#salYm').onchange = async e => { if (!e.target.value) return; SAL_YM = e.target.value; pgSalary(v, SAL_SEC); };
  $('#salTitle').oninput = e => { SAL_DATA.title = e.target.value; touchSalary(); };
  $('#salHrPct').oninput = e => { SAL_DATA.houseRentPct = +e.target.value || 50; drawBody(); touchSalary(); };
  $('#salNote').oninput = e => { SAL_DATA.note = e.target.value; touchSalary(); };
  $('#salSigs').oninput = e => { SAL_DATA.signers = e.target.value.split(',').map(x => x.trim()).filter(Boolean); touchSalary(); };

  const addBtn = $('#salAddRow');
  if (addBtn) addBtn.onclick = () => {
    const newRow = SAL_SEC === 'fs'
      ? { empId: '', name: '', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 0, otherDoDays: 0, arear: '' }
      : { empId: '', name: '', position: '', days: 30, basic: '', houseRent: '', mobile: '', edn: '', conveyance: '', medical: '', utility: '', experties: '', deduction: 0, doDays: 0, otherDoDays: 0, arear: '' };
    SAL_DATA.rows.push(newRow);
    drawBody(); touchSalary();
  };
  const cpBtn = $('#salCopyPrev');
  if (cpBtn) cpBtn.onclick = async () => {
    try { SAL_DATA = await api(`salary/${SAL_YM}/copy-prev?sec=${encodeURIComponent(SAL_SEC)}`, { method: 'POST' }); toast(t('saved_ok')); pgSalary(v, SAL_SEC); }
    catch (e) { toast(e.message, 1); }
  };
  const impBtn = $('#salImportStaff');
  if (impBtn) impBtn.onclick = async () => {
    try {
      const st = await api('staff');
      const existing = new Set(SAL_DATA.rows.map(r => (r.name || '').trim().toLowerCase()));
      let added = 0;
      st.forEach(s => {
        if (!s.name || existing.has(s.name.trim().toLowerCase())) return;
        SAL_DATA.rows.push({ empId: s.code || '-', name: s.name, position: s.designation || 'Staff', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 0, otherDoDays: 0, arear: '' });
        added++;
      });
      if (added) { drawBody(); touchSalary(); toast(`${added} staff added`); } else toast('All staff already in sheet');
    } catch (e) { toast(e.message, 1); }
  };

  $('#salBx').onclick = async () => {
    try {
      toast(t('downloading'));
      const r = await fetch('/api/salary/export', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() }, body: JSON.stringify({ ym: SAL_YM, sec: SAL_SEC, sal: SAL_DATA }) });
      if (!r.ok) throw new Error('Export failed');
      triggerBlobDownload(await r.blob(), `${fileTag}.xlsx`);
    } catch (e) { toast(e.message, 1); }
  };
  $('#salBpdf').onclick = async () => {
    const html = salaryExportHtml(SAL_DATA, SAL_YM, SAL_SEC);
    const hasBn = lang === 'bn' || /[\u0980-\u09FF]/.test(html);
    if (hasBn && typeof downloadHtmlAsPdf === 'function') {
      return downloadHtmlAsPdf(html, `${fileTag}.pdf`, 'landscape');
    }
    try {
      toast(t('downloading') || 'PDF...');
      const r = await fetch('/api/salary/pdf', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() }, body: JSON.stringify({ ym: SAL_YM, sec: SAL_SEC, sal: SAL_DATA }) });
      if (!r.ok) throw new Error('PDF failed');
      triggerBlobDownload(await r.blob(), `${fileTag}.pdf`, true);
      toast(t('saved_ok'));
    } catch (e) {
      if (typeof downloadHtmlAsPdf === 'function') return downloadHtmlAsPdf(html, `${fileTag}.pdf`, 'landscape');
      toast(e.message, 1);
    }
  };
  $('#salBp').onclick = () => {
    const html = salaryExportHtml(SAL_DATA, SAL_YM, SAL_SEC);
    openSheetPrint(html, 'landscape', `${fileTag} — ${secInfo.name}`);
  };
}

/* ===== CUSTOM EXCEL / POL SHEET RENDERER (in POL State & Sidebar Menubar) ===== */
function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Failed to read file'));
    fr.onload = () => resolve(String(fr.result || ''));
    fr.readAsDataURL(file);
  });
}

function renderCustomPolSheet(cs, M, period, ed) {
  const cols = cs.columns || [];
  M.customSheets = M.customSheets || {};
  if (!Array.isArray(M.customSheets[cs.id])) M.customSheets[cs.id] = [];
  const rowsData = M.customSheets[cs.id];

  const renderHtml = () => {
    const evalRows = rowsData.map((rObj, ri) => {
      const vals = Calc.evalCustomRow(cols, rObj, ri + 5);
      return { rObj, vals };
    });
    const totRow = cols.map((col, ci) => {
      if (ci === 0) return t('total');
      if (!col.total) return '';
      const L = Calc.colIndexToLetter(ci + 1);
      return fm(evalRows.reduce((a, x) => a + n(x.vals[L]), 0));
    });
    return `<div class="row" style="margin-bottom:10px;align-items:center">
      <div><b>${esc(lang === 'bn' && cs.nameBn ? cs.nameBn : cs.name)}</b> <span class="muted" style="font-size:12px">(${cols.map((c, i) => `${Calc.colIndexToLetter(i + 1)}=${esc(c.title)}`).join(', ')})</span></div>
      ${ed ? `<div class="fit" style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn sm" id="csImpRows">↑ ${lang === 'bn' ? 'Excel ডাটা আনুন' : 'Import Excel Rows'}</button>
        <input type="file" id="csImpFile" accept=".xlsx,.xlsm,.csv" style="display:none">
        <button class="btn sm pri" id="csAddRow">＋ ${lang === 'bn' ? 'সারি যোগ করুন' : 'Add Row'}</button>
      </div>` : ''}
    </div>
    <div class="tw"><table id="csTbl">
      <thead><tr><th>#</th>${cols.map((c, i) => `<th title="${Calc.colIndexToLetter(i + 1)}">${esc(c.title)} <small style="opacity:.6">(${Calc.colIndexToLetter(i + 1)})</small></th>`).join('')}${ed ? '<th></th>' : ''}</tr></thead>
      <tbody>
        ${evalRows.map(({ rObj, vals }, ri) => `<tr data-rsl="${ri}"><td class="${ed ? 'sl-btn' : ''}" data-sl="${ri}" title="${ed ? esc(t('sl_move_hint')) : ''}">${typeof toBnNum === 'function' ? toBnNum(ri + 1) : (ri + 1)}</td>${cols.map((col, ci) => {
          const L = Calc.colIndexToLetter(ci + 1);
          if (col.type === 'formula') return `<td class="calc n" data-csf="${ri}:${L}">${fm(n(vals[L]))}</td>`;
          if (col.type === 'number') return `<td><input type="text" inputmode="decimal" data-tk="1" data-csr="${ri}" data-csk="${esc(col.key)}" value="${esc(tkVal(rObj[col.key]))}" ${ed ? '' : 'disabled'}></td>`;
          if (col.type === 'date') return `<td><input type="date" data-csr="${ri}" data-csk="${esc(col.key)}" value="${esc(rObj[col.key] || '')}" ${ed ? '' : 'disabled'}></td>`;
          return `<td><input class="w" data-csr="${ri}" data-csk="${esc(col.key)}" value="${esc(rObj[col.key] ?? '')}" ${ed ? '' : 'disabled'}></td>`;
        }).join('')}${ed ? `<td><button class="btn sm danger" data-csdel="${ri}">✕</button></td>` : ''}</tr>`).join('') || `<tr><td colspan="${cols.length + 2}" class="muted" style="text-align:center;padding:20px">${t('no_data')}</td></tr>`}
        ${evalRows.length && cols.some(c => c.total) ? `<tr class="tot"><td></td>${totRow.map((tv, ci) => `<td class="${ci > 0 && cols[ci].total ? 'n' : ''}" data-cst="${ci}">${esc(tv)}</td>`).join('')}${ed ? '<td></td>' : ''}</tr>` : ''}
      </tbody>
    </table></div>`;
  };

  const sh = $('#sh');
  const bind = () => {
    sh.innerHTML = renderHtml();
    const addB = $('#csAddRow', sh);
    if (addB) addB.onclick = () => {
      const blank = {};
      cols.forEach(c => { if (c.type === 'date') blank[c.key] = todayStr(); else if (c.type !== 'formula') blank[c.key] = ''; });
      rowsData.push(blank);
      touch(); bind();
    };
    const impBtn = $('#csImpRows', sh), impFile = $('#csImpFile', sh);
    if (impBtn && impFile) {
      impBtn.onclick = () => impFile.click();
      impFile.onchange = async () => {
        const f = impFile.files[0];
        if (!f) return;
        impFile.value = '';
        try {
          toast(t('loading'));
          const base64 = await readFileAsBase64(f);
          const parsed = await api('parse-excel-template', { method: 'POST', body: { filename: f.name, base64 } });
          const ps = (parsed.sheets || []).find(s => (s.rows || []).length) || (parsed.sheets || [])[0];
          if (!ps || !ps.rows || !ps.rows.length) return toast(lang === 'bn' ? 'Excel ফাইলে কোনো ডাটা পাওয়া যায়নি' : 'No data rows found in Excel file', 1);
          const mappedRows = ps.rows.map(srcRow => {
            const out = {};
            cols.forEach((col, ci) => {
              if (col.type === 'formula') return;
              let srcCol = ps.columns.find(sc => sc.title.trim().toLowerCase() === col.title.trim().toLowerCase());
              if (!srcCol) srcCol = ps.columns[ci];
              const rawVal = srcCol ? srcRow[srcCol.key] : '';
              out[col.key] = col.type === 'number' ? (rawVal === '' || rawVal === undefined ? '' : n(rawVal)) : (rawVal ?? '');
            });
            return out;
          });
          let replace = false;
          if (rowsData.length > 0) {
            replace = await uiConfirm(lang === 'bn'
              ? `আগের ${rowsData.length}টি সারি মুছে নতুন ${mappedRows.length}টি সারি বসাবেন? (Cancel দিলে নিচে যোগ হবে)`
              : `Replace existing ${rowsData.length} rows with ${mappedRows.length} imported rows? (Cancel to append)`);
          }
          if (replace) rowsData.splice(0, rowsData.length, ...mappedRows);
          else rowsData.push(...mappedRows);
          touch(); bind();
          toast(lang === 'bn' ? `${mappedRows.length}টি সারি যুক্ত হয়েছে` : `Imported ${mappedRows.length} rows`);
        } catch (e) { toast(e.message, 1); }
      };
    }
    $$('[data-csdel]', sh).forEach(b => b.onclick = async () => {
      if (!(await uiConfirm(t('confirm_del')))) return;
      rowsData.splice(+b.dataset.csdel, 1);
      touch(); bind();
    });
    const tbl = $('#csTbl', sh);
    if (tbl) {
      tbl.addEventListener('input', e => {
        const ri = e.target.dataset.csr, k = e.target.dataset.csk;
        if (ri === undefined || !k) return;
        const col = cols.find(c => c.key === k);
        rowsData[+ri][k] = col && col.type === 'number' ? parseTk(e.target.value) : e.target.value;
        const evalRows = rowsData.map((rObj, idx) => Calc.evalCustomRow(cols, rObj, idx + 5));
        cols.forEach((c, ci) => {
          const L = Calc.colIndexToLetter(ci + 1);
          if (c.type === 'formula') {
            const cell = $(`[data-csf="${ri}:${L}"]`, sh);
            if (cell) cell.textContent = fm(n(evalRows[+ri][L]));
          }
          if (c.total && ci > 0) {
            const tc = $(`[data-cst="${ci}"]`, sh);
            if (tc) tc.textContent = fm(evalRows.reduce((a, v) => a + n(v[L]), 0));
          }
        });
        touch();
      });
      if (ed && typeof enableRowReorder === 'function') {
        enableRowReorder(tbl, {
          rowSelector: 'tbody tr[data-rsl]',
          slSelector: '[data-sl]',
          isEditable: () => canEdit(),
          onMove: (fromIdx, toIdx) => {
            const [moved] = rowsData.splice(fromIdx, 1);
            rowsData.splice(toIdx, 0, moved);
            touch();
            bind();
            toast(lang === 'bn' ? `SL ${typeof toBnNum === 'function' ? toBnNum(fromIdx + 1) : (fromIdx + 1)} → SL ${typeof toBnNum === 'function' ? toBnNum(toIdx + 1) : (toIdx + 1)}-এ নেওয়া হয়েছে` : `Moved SL ${fromIdx + 1} → SL ${toIdx + 1}`);
          }
        });
      }
    }
  };
  bind();
}

/* ===== SETTINGS: SHEET NAMES, COLUMN HEADERS & CUSTOM SHEET BUILDER ===== */
function renderSheetColEditor(container, sheetNames, sheetColNames) {
  container.innerHTML = Calc.ORDER.map(k => {
    const defHeads = Calc.HEADS[k] || [];
    const curCols = sheetColNames[k] || [];
    const curName = sheetNames[k] || {};
    return `<details class="cs-card" ${k === 'g' ? 'open' : ''}>
      <summary style="cursor:pointer;font-weight:700;display:flex;align-items:center;justify-content:space-between">
        <span>${esc(Calc.getTitle(k, { sheetNames }, lang))} <span class="pill">${k.toUpperCase()}</span></span>
        <span class="muted" style="font-size:12px">${defHeads.length} columns</span>
      </summary>
      <div class="grid g2 mt">
        <div><label>Sheet Name (EN)</label><input data-sn="${k}:en" placeholder="${esc(Calc.TITLES[k])}" value="${esc(curName.en || '')}"></div>
        <div><label>Sheet Name (বাংলা)</label><input data-sn="${k}:bn" placeholder="${esc(t('sheet_' + k))}" value="${esc(curName.bn || '')}"></div>
      </div>
      <div class="row mt" style="justify-content:space-between;align-items:center">
        <b style="font-size:12px">Column Letters & Names</b>
        <button type="button" class="btn sm" data-rstcol="${k}">${lang === 'bn' ? 'ডিফল্ট রিসেট' : 'Reset Columns'}</button>
      </div>
      <div class="col-edit-grid">
        ${defHeads.map((dh, idx) => `<div class="col-edit-item">
          <span class="cl-badge">${Calc.colIndexToLetter(idx + 1)}</span>
          <input data-sc="${k}:${idx}" placeholder="${esc(dh)}" value="${esc(curCols[idx] || '')}">
        </div>`).join('')}
      </div>
    </details>`;
  }).join('');

  $$('[data-sn]', container).forEach(inp => inp.oninput = () => {
    const [k, l] = inp.dataset.sn.split(':');
    sheetNames[k] = sheetNames[k] || {};
    sheetNames[k][l] = inp.value;
  });
  $$('[data-sc]', container).forEach(inp => inp.oninput = () => {
    const [k, idx] = inp.dataset.sc.split(':');
    sheetColNames[k] = sheetColNames[k] || [];
    sheetColNames[k][+idx] = inp.value;
  });
  $$('[data-rstcol]', container).forEach(btn => btn.onclick = () => {
    const k = btn.dataset.rstcol;
    delete sheetColNames[k];
    delete sheetNames[k];
    renderSheetColEditor(container, sheetNames, sheetColNames);
  });
}

function renderCustomSheetBuilder(container, customSheets, onRunAndSave) {
  const icons = [['sheet', 'Table / Sheet'], ['fuel', 'Fuel / POL'], ['calc', 'Calculator / Ledger'], ['box', 'Inventory / Parts'], ['cash', 'Cash / Accounts'], ['reports', 'Analytics / Chart']];
  const draw = () => {
    container.innerHTML = customSheets.map((cs, si) => {
      const pl = cs.placement || 'pol';
      const ic = cs.icon || 'sheet';
      const mr = cs.minRole || 'view';
      return `<div class="cs-card">
        <div class="row" style="align-items:flex-end;flex-wrap:wrap">
          <div><label>Software / Sheet Name (EN)</label><input data-csname="${si}:name" value="${esc(cs.name || '')}" placeholder="e.g. Lubricant Stock"></div>
          <div><label>Name (বাংলা)</label><input data-csname="${si}:nameBn" value="${esc(cs.nameBn || '')}" placeholder="যেমন: লুব্রিকেন্ট স্টক"></div>
          <div><label>${lang === 'bn' ? 'কোথায় বসবে (Placement)' : 'Placement'}</label><select data-csname="${si}:placement">
            <option value="pol" ${pl === 'pol' ? 'selected' : ''}>POL State Only</option>
            <option value="menu" ${pl === 'menu' ? 'selected' : ''}>Sidebar Menubar Only</option>
            <option value="both" ${pl === 'both' ? 'selected' : ''}>Both (POL State + Menubar)</option>
          </select></div>
          <div style="max-width:155px"><label>${lang === 'bn' ? 'মেনু আইকন' : 'Menu Icon'}</label><select data-csname="${si}:icon">
            ${icons.map(([k, lb]) => `<option value="${k}" ${ic === k ? 'selected' : ''}>${lb}</option>`).join('')}
          </select></div>
          <div style="max-width:155px"><label>${lang === 'bn' ? 'ব্যবহারকারী' : 'Access Role'}</label><select data-csname="${si}:minRole">
            <option value="view" ${mr === 'view' ? 'selected' : ''}>All Users</option>
            <option value="moderator" ${mr === 'moderator' ? 'selected' : ''}>Admin & Moderator</option>
            <option value="admin" ${mr === 'admin' ? 'selected' : ''}>Admin Only</option>
          </select></div>
          <label class="chk fit"><input type="checkbox" data-csname="${si}:active" ${cs.active !== false ? 'checked' : ''}><span>Active</span></label>
          <div class="fit" style="display:flex;gap:6px">
            <button type="button" class="btn sm pri" data-csrun="${si}">▶ ${lang === 'bn' ? 'সেভ ও ওপেন' : 'Save & Open'}</button>
            <button type="button" class="btn sm danger" data-csrm="${si}">✕</button>
          </div>
        </div>
        ${cs.sourceFile ? `<div class="muted" style="font-size:11.5px;margin-top:4px">Source Excel: <b>${esc(cs.sourceFile)}</b></div>` : ''}
        <div class="mt">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px">Columns (Use column letters like <code>B*C</code>, <code>D-E</code>, <code>SUM(B:D)</code>, <code>IF(C>0,B*C,0)</code> in Formula)</div>
          ${(cs.columns || []).map((col, ci) => `<div class="cs-col-row">
            <span class="cl-badge" style="padding:4px 8px;background:var(--soft);color:var(--pri);border-radius:6px;font-weight:800;text-align:center">${Calc.colIndexToLetter(ci + 1)}</span>
            <input data-cscol="${si}:${ci}:title" value="${esc(col.title || '')}" placeholder="Column Name">
            <select data-cscol="${si}:${ci}:type">
              <option value="text" ${col.type === 'text' ? 'selected' : ''}>Text</option>
              <option value="date" ${col.type === 'date' ? 'selected' : ''}>Date</option>
              <option value="number" ${col.type === 'number' ? 'selected' : ''}>Number</option>
              <option value="formula" ${col.type === 'formula' ? 'selected' : ''}>Formula (=)</option>
            </select>
            <input data-cscol="${si}:${ci}:formula" value="${esc(col.formula || '')}" placeholder="e.g. C*D or SUM(B:D)" ${col.type === 'formula' ? '' : 'disabled style="opacity:.45"'}>
            <label class="chk fit" title="Sum in Total row"><input type="checkbox" data-cscol="${si}:${ci}:total" ${col.total ? 'checked' : ''}><span>Total</span></label>
            <button type="button" class="btn sm danger" data-cscoldel="${si}:${ci}">✕</button>
          </div>`).join('')}
          <button type="button" class="btn sm mt" data-csaddcol="${si}">＋ ${lang === 'bn' ? 'কলাম যোগ করুন' : 'Add Column'}</button>
        </div>
      </div>`;
    }).join('') + `<div class="row mt" style="gap:8px">
        <button type="button" class="btn sm pri" id="csNewSheet">＋ ${lang === 'bn' ? 'নতুন কাস্টম শিট তৈরি করুন' : 'Create Blank Custom Sheet'}</button>
      </div>`;

    $$('[data-csname]', container).forEach(inp => inp.oninput = () => {
      const [si, k] = inp.dataset.csname.split(':');
      customSheets[+si][k] = inp.type === 'checkbox' ? inp.checked : inp.value;
    });
    $$('[data-cscol]', container).forEach(inp => inp.oninput = () => {
      const [si, ci, k] = inp.dataset.cscol.split(':');
      const col = customSheets[+si].columns[+ci];
      col[k] = inp.type === 'checkbox' ? inp.checked : inp.value;
      if (k === 'title') col.key = 'c' + ci + '_' + String(col.title).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
      if (k === 'type') {
        if (col.type === 'number' || col.type === 'formula') col.total = col.total !== false;
        draw();
      }
    });
    $$('[data-csaddcol]', container).forEach(b => b.onclick = () => {
      const si = +b.dataset.csaddcol;
      const idx = customSheets[si].columns.length;
      customSheets[si].columns.push({ key: 'col' + idx + '_' + Date.now().toString(36), title: 'Column ' + Calc.colIndexToLetter(idx + 1), type: 'number', formula: '', total: true });
      draw();
    });
    $$('[data-cscoldel]', container).forEach(b => b.onclick = () => {
      const [si, ci] = b.dataset.cscoldel.split(':').map(Number);
      customSheets[si].columns.splice(ci, 1);
      draw();
    });
    $$('[data-csrm]', container).forEach(b => b.onclick = async () => {
      if (!(await uiConfirm(t('confirm_del')))) return;
      customSheets.splice(+b.dataset.csrm, 1);
      draw();
    });
    $$('[data-csrun]', container).forEach(b => b.onclick = async () => {
      const cs = customSheets[+b.dataset.csrun];
      if (!cs.name || !cs.name.trim()) return toast(lang === 'bn' ? 'শিটের নাম দিন' : 'Enter sheet name', 1);
      await onRunAndSave(cs);
    });
    const newBtn = $('#csNewSheet', container);
    if (newBtn) newBtn.onclick = () => {
      customSheets.push({
        id: 's' + Date.now().toString(36),
        name: 'Custom Sheet ' + (customSheets.length + 1),
        nameBn: '',
        active: true,
        placement: 'pol',
        icon: 'sheet',
        minRole: 'view',
        columns: [
          { key: 'date', title: 'Date', type: 'date', formula: '', total: false },
          { key: 'item', title: 'Item / Particulars', type: 'text', formula: '', total: false },
          { key: 'qty', title: 'Qty', type: 'number', formula: '', total: true },
          { key: 'rate', title: 'Rate', type: 'number', formula: '', total: false },
          { key: 'amount', title: 'Total Amount', type: 'formula', formula: 'C*D', total: true }
        ]
      });
      draw();
    };
  };
  draw();
}

/* ===== SETTINGS: ADD AN EXCEL -> AUTO BUILD SOFTWARE MODULE ===== */
function renderExcelSoftwareImporter(container, onCreateModules) {
  let state = {
    filename: '',
    base64: '',
    loading: false,
    error: '',
    importRows: true,
    targetYm: YM || curYM(),
    drafts: []
  };

  const icons = [['sheet', 'Table / Sheet'], ['fuel', 'Fuel / POL'], ['calc', 'Calculator / Ledger'], ['box', 'Inventory / Parts'], ['cash', 'Cash / Accounts'], ['reports', 'Analytics / Chart']];

  const handleFile = async file => {
    if (!file) return;
    state.loading = true;
    state.error = '';
    draw();
    try {
      const base64 = await readFileAsBase64(file);
      const res = await api('parse-excel-template', { method: 'POST', body: { filename: file.name, base64 } });
      state.filename = res.filename || file.name;
      state.base64 = base64;
      state.drafts = (res.sheets || []).map((sh, i) => ({
        include: true,
        sheetName: sh.sheetName,
        id: 'xl' + Date.now().toString(36) + i,
        name: sh.suggestedTitle || sh.sheetName || ('Excel Software ' + (i + 1)),
        nameBn: '',
        placement: 'both',
        icon: 'sheet',
        minRole: 'view',
        headerRow: sh.headerRow || 1,
        columns: JSON.parse(JSON.stringify(sh.columns || [])),
        rows: JSON.parse(JSON.stringify(sh.rows || [])),
        ignoredSummaryRows: sh.ignoredSummaryRows || 0,
        rawPreview: sh.rawPreview || []
      }));
      state.importRows = state.drafts.some(d => d.rows.length > 0);
    } catch (e) {
      state.error = e.message || 'Failed to parse Excel file';
    } finally {
      state.loading = false;
      draw();
    }
  };

  const reparseHeaderRow = async di => {
    const d = state.drafts[di];
    if (!d || !state.base64) return;
    try {
      toast(t('loading'));
      const res = await api('parse-excel-template', {
        method: 'POST',
        body: { filename: state.filename, base64: state.base64, headerRowMap: { [d.sheetName]: d.headerRow } }
      });
      const updated = (res.sheets || []).find(s => s.sheetName === d.sheetName) || (res.sheets || [])[di];
      if (updated) {
        d.headerRow = updated.headerRow;
        d.columns = JSON.parse(JSON.stringify(updated.columns || []));
        d.rows = JSON.parse(JSON.stringify(updated.rows || []));
        d.ignoredSummaryRows = updated.ignoredSummaryRows || 0;
        d.rawPreview = updated.rawPreview || [];
        draw();
        toast(lang === 'bn' ? 'কলাম ও ফর্মুলা রি-স্ক্যান সম্পন্ন' : 'Re-parsed columns & rows');
      }
    } catch (e) { toast(e.message, 1); }
  };

  const renderPreviewTable = d => {
    const cols = d.columns || [];
    if (!cols.length) return '';
    const sample = d.rows.slice(0, 5);
    return `<details class="mt" open>
      <summary style="cursor:pointer;font-weight:700;font-size:12.5px">${lang === 'bn' ? `ডাটা ও ফর্মুলা প্রিভিউ (${d.rows.length}টি সারি)` : `Live Data & Formula Preview (${sample.length} of ${d.rows.length} rows)`}</summary>
      <div class="tw mt" style="max-height:240px"><table>
        <thead><tr><th>#</th>${cols.map((c, ci) => `<th>${esc(c.title)} <small style="opacity:.6">(${Calc.colIndexToLetter(ci + 1)})</small></th>`).join('')}</tr></thead>
        <tbody>${sample.map((rObj, ri) => {
          const vals = Calc.evalCustomRow(cols, rObj, ri + 5);
          return `<tr><td>${typeof toBnNum === 'function' ? toBnNum(ri + 1) : (ri + 1)}</td>${cols.map((c, ci) => {
            const L = Calc.colIndexToLetter(ci + 1);
            if (c.type === 'formula' || c.type === 'number') return `<td class="n ${c.type === 'formula' ? 'calc' : ''}">${fm(n(vals[L]))}</td>`;
            return `<td>${esc(rObj[c.key] ?? '')}</td>`;
          }).join('')}</tr>`;
        }).join('') || `<tr><td colspan="${cols.length + 1}" class="muted" style="text-align:center">${t('no_data')}</td></tr>`}</tbody>
      </table></div>
    </details>`;
  };

  const draw = () => {
    const existingList = (S.customSheets || []).map(cs => `<li><b>${esc((lang === 'bn' && cs.nameBn) ? cs.nameBn : cs.name)}</b> <span class="pill">${esc(cs.placement || 'pol')}</span> <a href="#/${cs.placement === 'menu' ? 'cs/' + esc(cs.id) : 'reports/custom_' + esc(cs.id)}" style="margin-left:6px;font-size:12px">${t('open')} →</a></li>`).join('');

    container.innerHTML = `<div class="xl-head">
        <div>
          <h3 style="margin:0 0 4px">＋ ${lang === 'bn' ? 'এক্সেল ফাইল থেকে নতুন সফটওয়্যার তৈরি করুন (Add an Excel)' : 'Add an Excel File → Auto-Build Software Module'}</h3>
          <p class="muted" style="margin:0">${lang === 'bn' ? 'আপনার কম্পিউটারের যেকোনো Excel (.xlsx, .xlsm, .csv) আপলোড করুন। কলাম, ফর্মুলা ও ডাটা রিড করে POL State অথবা বাম পাশের Menubar-এ নতুন সফটওয়্যার তৈরি করে দিবে।' : 'Upload any .xlsx, .xlsm, or .csv file. We automatically detect columns, Excel formulas, totals & rows, and build an interactive module in POL State, Sidebar Menubar, or Both.'}</p>
        </div>
      </div>

      <div class="xl-drop ${state.loading ? 'busy' : ''}" id="xlDrop">
        <input type="file" id="xlFileInp" accept=".xlsx,.xlsm,.csv" style="display:none">
        <div class="xl-drop-ic">📊</div>
        <div style="font-weight:700;font-size:15px">${state.loading ? (lang === 'bn' ? 'Excel ফাইল বিশ্লেষণ করা হচ্ছে…' : 'Analyzing Excel workbook…') : (state.filename ? `${lang === 'bn' ? 'আপলোডকৃত ফাইল:' : 'Loaded:'} ${esc(state.filename)}` : (lang === 'bn' ? 'এখানে Excel ফাইল টেনে ছাড়ুন অথবা ক্লিক করে বাছাই করুন' : 'Drag & drop your Excel file here, or click to browse'))}</div>
        <div class="muted" style="font-size:12px;margin-top:4px">.xlsx, .xlsm, .csv (Max 10 MB)</div>
        <button type="button" class="btn pri mt" id="xlPickBtn">＋ ${state.filename ? (lang === 'bn' ? 'অন্য Excel বাছাই করুন' : 'Choose Different Excel') : (lang === 'bn' ? 'Add an Excel (.xlsx / .csv)' : 'Add an Excel (.xlsx / .csv)')}</button>
      </div>
      ${state.error ? `<div class="card bad mt" style="border-color:var(--bad)">${esc(state.error)}</div>` : ''}

      ${state.drafts.length ? `<div class="card mt" style="background:var(--hov)">
        <div class="row" style="align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <label class="chk fit"><input type="checkbox" id="xlImpRowsChk" ${state.importRows ? 'checked' : ''}><span><b>${lang === 'bn' ? 'Excel-এর সারির ডাটা মাসে ইমপোর্ট করুন:' : 'Also import Excel rows into Month:'}</b></span></label>
            <input type="month" id="xlTargetYm" value="${esc(state.targetYm)}" style="width:auto" ${state.importRows ? '' : 'disabled'}>
          </div>
          <button type="button" class="btn pri" id="xlBuildBtn">✔ ${lang === 'bn' ? 'সফটওয়্যার তৈরি ও সেভ করুন' : 'Create & Open Software'}</button>
        </div>
      </div>
      <div class="mt">${state.drafts.map((d, di) => `<div class="cs-card" style="border-left:4px solid ${d.include ? 'var(--pri)' : 'var(--bd)'}">
        <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
          <label class="chk fit"><input type="checkbox" data-xd="${di}:include" ${d.include ? 'checked' : ''}><span><b style="font-size:15px">Sheet: ${esc(d.sheetName)}</b></span></label>
          <span class="pill">${d.columns.length} cols · ${d.rows.length} rows${d.ignoredSummaryRows ? ` · ${d.ignoredSummaryRows} total row skipped` : ''}</span>
        </div>
        ${d.include ? `<div class="row" style="align-items:flex-end;flex-wrap:wrap">
          <div><label>Software Name (EN)</label><input data-xd="${di}:name" value="${esc(d.name)}"></div>
          <div><label>Name (বাংলা)</label><input data-xd="${di}:nameBn" value="${esc(d.nameBn)}" placeholder="বাংলা নাম (ঐচ্ছিক)"></div>
          <div><label><b>${lang === 'bn' ? 'কোথায় তৈরি হবে? (Placement)' : 'Where to Add? (Placement)'}</b></label><select data-xd="${di}:placement">
            <option value="both" ${d.placement === 'both' ? 'selected' : ''}>Both (POL State + Sidebar Menubar)</option>
            <option value="menu" ${d.placement === 'menu' ? 'selected' : ''}>Sidebar Menubar Only (Standalone Software)</option>
            <option value="pol" ${d.placement === 'pol' ? 'selected' : ''}>POL State Only (Inside POL Reports)</option>
          </select></div>
          <div style="max-width:155px"><label>Sidebar Icon</label><select data-xd="${di}:icon">
            ${icons.map(([k, lb]) => `<option value="${k}" ${d.icon === k ? 'selected' : ''}>${lb}</option>`).join('')}
          </select></div>
          <div style="max-width:155px"><label>Access Role</label><select data-xd="${di}:minRole">
            <option value="view" ${d.minRole === 'view' ? 'selected' : ''}>All Users</option>
            <option value="moderator" ${d.minRole === 'moderator' ? 'selected' : ''}>Admin & Moderator</option>
            <option value="admin" ${d.minRole === 'admin' ? 'selected' : ''}>Admin Only</option>
          </select></div>
        </div>
        <div class="row mt" style="align-items:flex-end;background:var(--card);padding:8px 10px;border-radius:8px;border:1px solid var(--bd)">
          <div style="max-width:130px"><label>Header Row #</label><input type="number" min="1" max="30" data-xd="${di}:headerRow" value="${d.headerRow}"></div>
          <div class="fit"><button type="button" class="btn sm" data-xreparse="${di}">↻ ${lang === 'bn' ? 'হেডার সারি পরিবর্তন' : 'Re-apply Header Row'}</button></div>
          <div class="muted" style="font-size:12px">${lang === 'bn' ? 'কলামের নাম অন্য সারিতে থাকলে সারি নম্বর বদলে Re-apply দিন।' : 'If column headers are on another row, enter the row # and click Re-apply.'}</div>
        </div>
        ${d.rawPreview.length ? `<details class="mt"><summary style="cursor:pointer;font-size:12px;color:var(--mut)">${lang === 'bn' ? 'প্রথম কয়েকটি সারি দেখুন (Header সারি চিহ্নিত করতে)' : 'Inspect Top Raw Rows (find exact Header Row #)'}</summary>
          <div class="tw mt" style="max-height:170px"><table><tbody>${d.rawPreview.slice(0, 8).map(rp => `<tr style="${rp.rowNum === d.headerRow ? 'background:var(--soft);font-weight:700' : ''}"><td>Row ${rp.rowNum}</td>${rp.cells.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        </details>` : ''}
        <div class="mt">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px">${lang === 'bn' ? 'চিহ্নিত কলাম ও ফর্মুলা (প্রয়োজনে এডিট করুন)' : 'Detected Columns & Formulas (editable)'}</div>
          ${d.columns.map((col, ci) => `<div class="cs-col-row">
            <span class="cl-badge" style="padding:4px 8px;background:var(--soft);color:var(--pri);border-radius:6px;font-weight:800;text-align:center">${Calc.colIndexToLetter(ci + 1)}</span>
            <input data-xc="${di}:${ci}:title" value="${esc(col.title)}">
            <select data-xc="${di}:${ci}:type">
              <option value="text" ${col.type === 'text' ? 'selected' : ''}>Text</option>
              <option value="date" ${col.type === 'date' ? 'selected' : ''}>Date</option>
              <option value="number" ${col.type === 'number' ? 'selected' : ''}>Number</option>
              <option value="formula" ${col.type === 'formula' ? 'selected' : ''}>Formula (=)</option>
            </select>
            <input data-xc="${di}:${ci}:formula" value="${esc(col.formula || '')}" placeholder="e.g. C*D or SUM(B:D)" ${col.type === 'formula' ? '' : 'disabled style="opacity:.45"'}>
            <label class="chk fit"><input type="checkbox" data-xc="${di}:${ci}:total" ${col.total ? 'checked' : ''}><span>Total</span></label>
            <button type="button" class="btn sm danger" data-xcdel="${di}:${ci}">✕</button>
          </div>`).join('')}
          <button type="button" class="btn sm mt" data-xcadd="${di}">＋ ${lang === 'bn' ? 'কলাম যোগ' : 'Add Column'}</button>
        </div>
        ${renderPreviewTable(d)}` : ''}
      </div>`).join('')}</div>` : ''}

      ${existingList ? `<div class="set-sec mt">
        <div class="row" style="justify-content:space-between;align-items:center">
          <h4 style="margin:0">${lang === 'bn' ? 'বর্তমানে যুক্ত এক্সেল / কাস্টম সফটওয়্যারসমূহ' : 'Installed Custom & Excel Modules'}</h4>
          <button type="button" class="btn sm" id="xlGoMaster">⚙ ${lang === 'bn' ? 'এডিট / Placement বদলান' : 'Edit in Formulas & Menus'}</button>
        </div>
        <ul style="margin:8px 0 0 18px;display:grid;gap:6px">${existingList}</ul>
      </div>` : ''}`;

    const inp = $('#xlFileInp', container), drop = $('#xlDrop', container), pick = $('#xlPickBtn', container);
    if (pick && inp) pick.onclick = e => { e.stopPropagation(); inp.click(); };
    if (drop && inp) {
      drop.onclick = e => { if (e.target === drop || e.target.closest('.xl-drop-ic')) inp.click(); };
      drop.ondragover = e => { e.preventDefault(); drop.classList.add('drag'); };
      drop.ondragleave = () => drop.classList.remove('drag');
      drop.ondrop = e => { e.preventDefault(); drop.classList.remove('drag'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); };
      inp.onchange = () => { if (inp.files[0]) handleFile(inp.files[0]); };
    }
    const gm = $('#xlGoMaster', container);
    if (gm) gm.onclick = () => { SETTAB = 'master'; pgSettings(); };

    const impChk = $('#xlImpRowsChk', container), ymIn = $('#xlTargetYm', container);
    if (impChk) impChk.onchange = () => { state.importRows = impChk.checked; if (ymIn) ymIn.disabled = !state.importRows; };
    if (ymIn) ymIn.onchange = () => { state.targetYm = ymIn.value || curYM(); };

    $$('[data-xd]', container).forEach(el => el.oninput = () => {
      const [di, k] = el.dataset.xd.split(':');
      state.drafts[+di][k] = el.type === 'checkbox' ? el.checked : (k === 'headerRow' ? (+el.value || 1) : el.value);
      if (k === 'include') draw();
    });
    $$('[data-xreparse]', container).forEach(b => b.onclick = () => reparseHeaderRow(+b.dataset.xreparse));
    $$('[data-xc]', container).forEach(el => el.oninput = () => {
      const [di, ci, k] = el.dataset.xc.split(':');
      const col = state.drafts[+di].columns[+ci];
      col[k] = el.type === 'checkbox' ? el.checked : el.value;
      if (k === 'type') draw();
    });
    $$('[data-xcdel]', container).forEach(b => b.onclick = () => {
      const [di, ci] = b.dataset.xcdel.split(':').map(Number);
      state.drafts[di].columns.splice(ci, 1);
      draw();
    });
    $$('[data-xcadd]', container).forEach(b => b.onclick = () => {
      const di = +b.dataset.xcadd;
      const idx = state.drafts[di].columns.length;
      state.drafts[di].columns.push({ key: 'col' + idx + '_' + Date.now().toString(36), title: 'Column ' + Calc.colIndexToLetter(idx + 1), type: 'number', formula: '', total: true });
      draw();
    });

    const buildBtn = $('#xlBuildBtn', container);
    if (buildBtn) buildBtn.onclick = async () => {
      const selected = state.drafts.filter(d => d.include && d.columns.length);
      if (!selected.length) return toast(lang === 'bn' ? 'অন্তত একটি শিট বাছাই করুন' : 'Select at least one sheet with columns', 1);
      if (selected.some(d => !d.name.trim())) return toast(lang === 'bn' ? 'সফটওয়্যারের নাম দিন' : 'Enter a Software Name for each sheet', 1);
      const newSheets = selected.map(d => ({
        id: d.id,
        name: d.name.trim(),
        nameBn: d.nameBn.trim(),
        active: true,
        placement: d.placement || 'both',
        icon: d.icon || 'sheet',
        minRole: d.minRole || 'view',
        sourceFile: state.filename,
        columns: d.columns
      }));
      const rowsMap = {};
      if (state.importRows) {
        selected.forEach(d => { if (d.rows.length) rowsMap[d.id] = d.rows; });
      }
      buildBtn.disabled = true;
      try {
        await onCreateModules(newSheets, state.importRows ? state.targetYm : '', rowsMap);
      } finally {
        buildBtn.disabled = false;
      }
    };
  };
  draw();
}

