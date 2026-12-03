'use strict';
/* ===== OUTSOURCING SALARY MODULE + CUSTOM POL SHEETS + SHEET/COLUMN EDITOR ===== */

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

let SAL_YM = '', SAL_DATA = null, SAL_SAVE_T = null;
async function loadSalary(ym) {
  SAL_YM = ym;
  SAL_DATA = await api('salary/' + ym);
  SAL_DATA.rows = SAL_DATA.rows || [];
  SAL_DATA.signers = SAL_DATA.signers || ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'];
}
function touchSalary() {
  if (!canEdit()) return;
  const s = $('#salSaveState'); if (s) s.textContent = t('saving');
  clearTimeout(SAL_SAVE_T);
  SAL_SAVE_T = setTimeout(async () => {
    SAL_SAVE_T = null;
    try { await api('salary/' + SAL_YM, { method: 'PUT', body: SAL_DATA }); const st = $('#salSaveState'); if (st) st.textContent = '✓ ' + t('saved'); }
    catch (e) { toast(e.message, 1); }
  }, 600);
}

function salaryExportHtml(sal, ym) {
  const pct = n(sal.houseRentPct) || 50;
  const label = new Date(ym + '-01T00:00:00Z').toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const comp = sal.rows.map((r, i) => ({ r, c: salComputeRow(r, pct), sl: i + 1 }));
  const sumK = k => comp.reduce((a, x) => a + n(x.c[k]), 0);
  const sigs = (sal.signers && sal.signers.length) ? sal.signers : ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'];
  const f0 = v => Math.round(n(v)) === n(v) ? n(v).toLocaleString('en-IN') : fm(n(v));
  return `<section class="ps">
    <div class="ph1">${S.logo ? `<img class="p-logo" src="${esc(S.logo)}">` : ''}<div><b class="p-comp" style="font-size:16px">${esc(S.company || 'CSD Filling Station')}</b><div><small class="p-addr">(For the Month of ${esc(label)})</small></div></div></div>
    <h2 class="p-title">${esc(sal.title || 'Salary Sheet for Contractual Basis Manpower')}</h2>
    <table>
      <thead><tr><th>Sl</th><th>ID</th><th>Employee</th><th>Position</th><th>Days</th><th>Basic</th><th>House Rent</th><th>Mobile</th><th>Edn</th><th>Conv.</th><th>Med.</th><th>Util.</th><th>Exp.</th><th>Gross Salary</th><th>Deduction</th><th>D/O</th><th>Other D/O</th><th>Total D/O</th><th>Arear</th><th>Net Salary</th></tr></thead>
      <tbody>
        ${comp.map(({ r, c, sl }) => `<tr><td>${sl}</td><td>${esc(r.empId || '')}</td><td>${esc(r.name || '')}</td><td>${esc(r.position || '')}</td><td style="text-align:right">${c.days}</td><td style="text-align:right">${f0(c.basic)}</td><td style="text-align:right">${f0(c.houseRent)}</td><td style="text-align:right">${f0(c.mobile)}</td><td style="text-align:right">${f0(c.edn)}</td><td style="text-align:right">${f0(c.conveyance)}</td><td style="text-align:right">${f0(c.medical)}</td><td style="text-align:right">${f0(c.utility)}</td><td style="text-align:right">${f0(c.experties)}</td><td style="text-align:right"><b>${f0(c.gross)}</b></td><td style="text-align:right">${f0(c.deduction)}</td><td style="text-align:right">${c.doDays}</td><td style="text-align:right">${c.otherDoDays}</td><td style="text-align:right">${c.totalDo}</td><td style="text-align:right">${f0(c.arear)}</td><td style="text-align:right"><b>${f0(c.total)}</b></td></tr>`).join('')}
        <tr class="tot"><td colspan="4">Total</td><td style="text-align:right">${sumK('days')}</td><td style="text-align:right">${f0(sumK('basic'))}</td><td style="text-align:right">${f0(sumK('houseRent'))}</td><td style="text-align:right">${f0(sumK('mobile'))}</td><td style="text-align:right">${f0(sumK('edn'))}</td><td style="text-align:right">${f0(sumK('conveyance'))}</td><td style="text-align:right">${f0(sumK('medical'))}</td><td style="text-align:right">${f0(sumK('utility'))}</td><td style="text-align:right">${f0(sumK('experties'))}</td><td style="text-align:right">${f0(sumK('gross'))}</td><td style="text-align:right">${f0(sumK('deduction'))}</td><td style="text-align:right">${sumK('doDays')}</td><td style="text-align:right">${sumK('otherDoDays')}</td><td style="text-align:right">${sumK('totalDo')}</td><td style="text-align:right">${f0(sumK('arear'))}</td><td style="text-align:right">${f0(sumK('total'))}</td></tr>
      </tbody>
    </table>
    ${sal.note ? `<p style="margin-top:10px;font-weight:700;font-size:11px">${esc(sal.note)}</p>` : ''}
    <div class="sal-sigs">${sigs.map(sg => `<div class="sal-sig-box">${esc(sg)}</div>`).join('')}</div>
  </section>`;
}

async function pgSalary() {
  if (!SAL_YM) SAL_YM = curYM();
  const v = $('#viewIn') || $('#view');
  v.innerHTML = t('loading');
  await loadSalary(SAL_YM);
  const ed = canEdit(), pct = n(SAL_DATA.houseRentPct) || 50;
  const f0 = v => Math.round(n(v)) === n(v) ? n(v).toLocaleString('en-IN') : fm(n(v));
  const disA = ed ? '' : 'disabled';

  v.innerHTML = `<div class="card">
    <div class="row" style="align-items:flex-end">
      <div class="fit"><label>${t('month')}</label><input type="month" id="salYm" value="${SAL_YM}" style="width:auto"></div>
      <div><label>${lang === 'bn' ? 'শিরোনাম' : 'Sheet Title'}</label><input id="salTitle" value="${esc(SAL_DATA.title || '')}" ${disA}></div>
      <div class="fit" style="max-width:110px"><label>House Rent %</label><input id="salHrPct" type="number" step="any" value="${pct}" ${disA}></div>
      <div class="fit" style="display:flex;gap:6px;flex-wrap:wrap">
        ${ed ? `<button class="btn" id="salCopyPrev">${lang === 'bn' ? 'আগের মাস কপি' : 'Copy Prev Month'}</button>
        <button class="btn" id="salImportStaff">${lang === 'bn' ? 'স্টাফ থেকে আনুন' : 'Import Staff'}</button>
        <button class="btn pri" id="salAddRow">＋ ${lang === 'bn' ? 'স্টাফ যুক্ত' : 'Add Row'}</button>` : ''}
        <button class="btn" id="salBx">${em('⬇ ')}${t('excel')}</button>
        <button class="btn" id="salBpdf">${em('📄 ')}${t('pdf')}</button>
        <button class="btn" id="salBp">${em('🖨 ')}${t('print')}</button>
      </div>
      <div class="fit muted" id="salSaveState" style="margin-left:auto;font-size:12px;padding-bottom:6px">${ed ? '' : t('view_only')}</div>
    </div>
  </div>
  <div class="tw mt"><table id="salTbl">
    <thead><tr>
      <th>Sl</th><th>ID</th><th>Employee</th><th>Position</th><th>Days</th><th>Basic</th><th>House Rent (${pct}%)</th>
      <th>Mobile</th><th>Edn</th><th>Conv.</th><th>Med.</th><th>Util.</th><th>Exp.</th>
      <th>Gross Salary</th><th>Deduction</th><th>D/O (Days)</th><th>Other D/O</th><th>Total (Days)</th><th>Arear (Tk)</th><th>Net Salary</th>
      ${ed ? '<th></th>' : ''}
    </tr></thead>
    <tbody id="salBody"></tbody>
  </table></div>
  <div class="card mt">
    <div class="grid g2">
      <div><label>${lang === 'bn' ? 'নোট / মন্তব্য (প্রিন্টে দেখাবে)' : 'Note (shown on print & Excel)'}</label><input id="salNote" value="${esc(SAL_DATA.note || '')}" ${disA}></div>
      <div><label>${lang === 'bn' ? 'স্বাক্ষরকারী পদবি (কমা দিয়ে)' : 'Signatory Labels (comma separated)'}</label><input id="salSigs" value="${esc((SAL_DATA.signers || []).join(', '))}" ${disA}></div>
    </div>
  </div>`;

  const drawBody = () => {
    const pNow = n(SAL_DATA.houseRentPct) || 50;
    const body = $('#salBody');
    const totals = { days: 0, basic: 0, houseRent: 0, mobile: 0, edn: 0, conveyance: 0, medical: 0, utility: 0, experties: 0, gross: 0, deduction: 0, doDays: 0, otherDoDays: 0, totalDo: 0, arear: 0, total: 0 };
    const rowsHtml = SAL_DATA.rows.map((r, i) => {
      const c = salComputeRow(r, pNow);
      Object.keys(totals).forEach(k => totals[k] += n(c[k]));
      const numIn = (k, val, ph = '', hi = false) => `<td class="${hi ? 'hi' : ''}"><input type="number" step="any" data-sr="${i}" data-sk="${k}" value="${esc(val ?? '')}" placeholder="${esc(ph)}" style="min-width:68px" ${disA}></td>`;
      return `<tr>
        <td>${i + 1}</td>
        <td><input data-sr="${i}" data-sk="empId" value="${esc(r.empId || '')}" style="min-width:65px" ${disA}></td>
        <td><input class="w" data-sr="${i}" data-sk="name" value="${esc(r.name || '')}" style="min-width:165px" ${disA}></td>
        <td><input class="w" data-sr="${i}" data-sk="position" value="${esc(r.position || '')}" style="min-width:130px" ${disA}></td>
        ${numIn('days', r.days ?? 30)}
        ${numIn('basic', r.basic)}
        ${numIn('houseRent', r.houseRent, Math.round(c.houseRent * 100) / 100, c.hrOver)}
        ${numIn('mobile', r.mobile)}
        ${numIn('edn', r.edn)}
        ${numIn('conveyance', r.conveyance)}
        ${numIn('medical', r.medical)}
        ${numIn('utility', r.utility)}
        ${numIn('experties', r.experties)}
        <td class="calc n" data-sc="gross:${i}"><b>${f0(c.gross)}</b></td>
        ${numIn('deduction', r.deduction)}
        ${numIn('doDays', r.doDays)}
        ${numIn('otherDoDays', r.otherDoDays)}
        <td class="calc n" data-sc="totalDo:${i}">${c.totalDo}</td>
        ${numIn('arear', r.arear, Math.round(c.arear * 100) / 100, c.arOver)}
        <td class="calc n" data-sc="total:${i}"><b>${f0(c.total)}</b></td>
        ${ed ? `<td><button class="btn sm danger" data-sdel="${i}">✕</button></td>` : ''}
      </tr>`;
    }).join('');
    const totHtml = `<tr class="tot"><td colspan="4">${t('total')}</td>
      <td class="n" data-st="days">${totals.days}</td><td class="n" data-st="basic">${f0(totals.basic)}</td>
      <td class="n" data-st="houseRent">${f0(totals.houseRent)}</td><td class="n" data-st="mobile">${f0(totals.mobile)}</td>
      <td class="n" data-st="edn">${f0(totals.edn)}</td><td class="n" data-st="conveyance">${f0(totals.conveyance)}</td>
      <td class="n" data-st="medical">${f0(totals.medical)}</td><td class="n" data-st="utility">${f0(totals.utility)}</td>
      <td class="n" data-st="experties">${f0(totals.experties)}</td><td class="n" data-st="gross">${f0(totals.gross)}</td>
      <td class="n" data-st="deduction">${f0(totals.deduction)}</td><td class="n" data-st="doDays">${totals.doDays}</td>
      <td class="n" data-st="otherDoDays">${totals.otherDoDays}</td><td class="n" data-st="totalDo">${totals.totalDo}</td>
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
      const td = $(`[data-sc="totalDo:${i}"]`); if (td) td.textContent = c.totalDo;
      const tt = $(`[data-sc="total:${i}"]`); if (tt) tt.innerHTML = `<b>${f0(c.total)}</b>`;
    });
    Object.entries(totals).forEach(([k, val]) => {
      const e = $(`[data-st="${k}"]`);
      if (e) e.textContent = ['days', 'doDays', 'otherDoDays', 'totalDo'].includes(k) ? val : f0(val);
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

  $('#salYm').onchange = async e => { if (!e.target.value) return; SAL_YM = e.target.value; pgSalary(); };
  $('#salTitle').oninput = e => { SAL_DATA.title = e.target.value; touchSalary(); };
  $('#salHrPct').oninput = e => { SAL_DATA.houseRentPct = +e.target.value || 50; drawBody(); touchSalary(); };
  $('#salNote').oninput = e => { SAL_DATA.note = e.target.value; touchSalary(); };
  $('#salSigs').oninput = e => { SAL_DATA.signers = e.target.value.split(',').map(x => x.trim()).filter(Boolean); touchSalary(); };

  const addBtn = $('#salAddRow');
  if (addBtn) addBtn.onclick = () => {
    SAL_DATA.rows.push({ empId: '', name: '', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 0, otherDoDays: 0, arear: '' });
    drawBody(); touchSalary();
  };
  const cpBtn = $('#salCopyPrev');
  if (cpBtn) cpBtn.onclick = async () => {
    try { SAL_DATA = await api(`salary/${SAL_YM}/copy-prev`, { method: 'POST' }); toast(t('saved_ok')); pgSalary(); }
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
      const r = await fetch('/api/salary/export', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() }, body: JSON.stringify({ ym: SAL_YM, sal: SAL_DATA }) });
      if (!r.ok) throw new Error('Export failed');
      triggerBlobDownload(await r.blob(), `Salary-${SAL_YM}.xlsx`);
    } catch (e) { toast(e.message, 1); }
  };
  $('#salBpdf').onclick = async () => {
    try {
      toast('PDF...');
      const r = await fetch('/api/salary/pdf', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() }, body: JSON.stringify({ ym: SAL_YM, sal: SAL_DATA }) });
      if (!r.ok) throw new Error('PDF failed');
      triggerBlobDownload(await r.blob(), `Salary-${SAL_YM}.pdf`);
    } catch (e) { toast(e.message, 1); }
  };
  $('#salBp').onclick = () => {
    const html = salaryExportHtml(SAL_DATA, SAL_YM);
    openSheetPrint(html, 'landscape', `Salary-${SAL_YM}`);
  };
}

/* ===== CUSTOM POL SHEET RENDERER (in Reports / POL State) ===== */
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
      ${ed ? `<div class="fit"><button class="btn sm pri" id="csAddRow">＋ ${lang === 'bn' ? 'সারি যোগ করুন' : 'Add Row'}</button></div>` : ''}
    </div>
    <div class="tw"><table id="csTbl">
      <thead><tr><th>#</th>${cols.map((c, i) => `<th title="${Calc.colIndexToLetter(i + 1)}">${esc(c.title)} <small style="opacity:.6">(${Calc.colIndexToLetter(i + 1)})</small></th>`).join('')}${ed ? '<th></th>' : ''}</tr></thead>
      <tbody>
        ${evalRows.map(({ rObj, vals }, ri) => `<tr><td>${ri + 1}</td>${cols.map((col, ci) => {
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
    $$('[data-csdel]', sh).forEach(b => b.onclick = async () => {
      if (!(await uiConfirm(t('confirm_del')))) return;
      rowsData.splice(+b.dataset.csdel, 1);
      touch(); bind();
    });
    const tbl = $('#csTbl', sh);
    if (tbl) tbl.addEventListener('input', e => {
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
  const draw = () => {
    container.innerHTML = customSheets.map((cs, si) => `
      <div class="cs-card">
        <div class="row" style="align-items:flex-end">
          <div><label>Sheet Name (EN)</label><input data-csname="${si}:name" value="${esc(cs.name || '')}" placeholder="e.g. Lubricant Stock"></div>
          <div><label>Sheet Name (বাংলা)</label><input data-csname="${si}:nameBn" value="${esc(cs.nameBn || '')}" placeholder="যেমন: লুব্রিকেন্ট স্টক"></div>
          <label class="chk fit"><input type="checkbox" data-csname="${si}:active" ${cs.active !== false ? 'checked' : ''}><span>Active in POL State</span></label>
          <div class="fit" style="display:flex;gap:6px">
            <button type="button" class="btn sm pri" data-csrun="${si}">▶ ${lang === 'bn' ? 'সেভ ও রান করুন' : 'Save & Run in POL'}</button>
            <button type="button" class="btn sm danger" data-csrm="${si}">✕</button>
          </div>
        </div>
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
      </div>`).join('') + `<div class="row mt" style="gap:8px">
        <button type="button" class="btn sm pri" id="csNewSheet">＋ ${lang === 'bn' ? 'নতুন কাস্টম শিট তৈরি করুন' : 'Create New Custom Sheet'}</button>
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
