// Builds the Audit & Custom POL Excel workbook + Salary workbook with LIVE formulas.
const ExcelJS = require('exceljs');
const { dates, rates, sheetsModel, getHeads, getTitle, colIndexToLetter, SUB_KEYS } = require('./public/calc.js');
const NUM = '#,##0.00', ACCT = '#,##0.00;(#,##0.00);"-"', DT = 'dd-mmm-yy';
const n = v => Number(v) || 0;
const hasVal = v => v !== undefined && v !== null && v !== '';

function applyPageSetup(ws, opts = {}) {
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: opts.orientation || 'landscape',
    fitToPage: true,
    fitToWidth: opts.fitToWidth !== undefined ? opts.fitToWidth : 1,
    fitToHeight: opts.fitToHeight !== undefined ? opts.fitToHeight : 0,
    horizontalCentered: true,
    margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
  };
}

async function build(M, period, S, sheets, opts) {
  opts = opts || {};
  S = S || {};
  const P = M.purchases || [], ds = dates(period), D = ds.length || 1;
  const wb = new ExcelJS.Workbook(); wb.calcProperties = { fullCalcOnLoad: true };

  // Safe unique worksheet names (<=31 chars, no invalid Excel chars)
  const usedNames = new Set();
  const safeSheetName = raw => {
    let base = String(raw || 'Sheet').replace(/[\\/?*\[\]:]/g, ' ').trim().slice(0, 28) || 'Sheet';
    let cand = base, idx = 2;
    while (usedNames.has(cand.toLowerCase())) { cand = `${base.slice(0, 25)} ${idx++}`; }
    usedNames.add(cand.toLowerCase());
    return cand;
  };

  const N = {
    p: safeSheetName(getTitle('p', S, 'en')),
    a: safeSheetName(getTitle('a', S, 'en')),
    g: safeSheetName(getTitle('g', S, 'en')),
    s: safeSheetName(getTitle('s', S, 'en')),
    m: safeSheetName(getTitle('m', S, 'en')),
    f: safeSheetName(getTitle('f', S, 'en')),
    sp: safeSheetName(getTitle('sp', S, 'en')),
    b: safeSheetName(getTitle('b', S, 'en'))
  };
  const W = {}; Object.keys(N).forEach(k => W[k] = wb.addWorksheet(N[k]));
  const label = typeof period === 'string'
    ? new Date(period + '-01T00:00:00Z').toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    : `${period.from} to ${period.to}`;
  const q = name => `'${name.replace(/'/g, "''")}'!`, F = s => ({ formula: s });
  const rng = (c, a, b) => b >= a ? `SUM(${c}${a}:${c}${b})` : '0';
  const dt = d => new Date(d + 'T00:00:00Z');
  const border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  const fill = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
  const colL = colIndexToLetter;

  function head(ws, t, cols, headerRow = 4) {
    const endCol = colL(Math.max(1, cols.length));
    ws.mergeCells(`A1:${endCol}1`);
    ws.getCell('A1').value = S.company || 'CSD Filling Station';
    ws.getCell('A1').font = { bold: true, size: 15 };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.mergeCells(`A2:${endCol}2`);
    ws.getCell('A2').value = `${t}  —  ${label}`;
    ws.getCell('A2').font = { bold: true, size: 12 };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24; ws.getRow(2).height = 20;
    cols.forEach((c, i) => {
      const x = ws.getCell(headerRow, i + 1);
      x.value = c; x.font = { bold: true };
      x.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' };
      x.fill = fill('FFD9E2F3'); x.border = border;
      ws.getColumn(i + 1).width = i === 0 ? 8 : 15;
    });
    ws.getRow(headerRow).height = 30;
  }
  function group(ws, row, g) {
    g.forEach(([a, b, t, c]) => {
      ws.mergeCells(`${a}${row}:${b}${row}`);
      const x = ws.getCell(`${a}${row}`);
      x.value = t; x.font = { bold: true };
      x.alignment = { horizontal: 'center', vertical: 'middle' };
      x.fill = fill(c || 'FFFFF2CC'); x.border = border;
    });
  }
  function put(ws, r, arr, fm, bold, bg) {
    arr.forEach((v, i) => {
      const c = ws.getCell(r, i + 1);
      if (v !== null && v !== undefined && v !== '') c.value = v;
      if (fm && fm[i]) c.numFmt = fm[i];
      c.border = border;
      if (bold) c.font = { bold: true };
      if (bg) c.fill = fill(bg);
    });
  }

  // 1. Purchase
  let ws = W.p;
  const pH = getHeads('p', S);
  head(ws, N.p, pH);
  group(ws, 3, [['F', 'H', 'Diesel', 'FFFCE4D6'], ['I', 'K', 'Octane', 'FFE2EFDA']]);
  const pf = [null, DT, null, NUM, null, NUM, NUM, NUM, NUM, NUM, NUM, NUM, NUM, NUM, null, null, '0'];
  P.forEach((p, i) => {
    const r = 5 + i;
    put(ws, r, [i + 1, p.date ? dt(p.date) : null, p.checkNo || '', +p.checkAmount || 0, p.poNo || '', +p.dLtr || 0, +p.dRate || 0, F(`F${r}*G${r}`), +p.oLtr || 0, +p.oRate || 0, F(`I${r}*J${r}`), F(`F${r}+I${r}`), F(`H${r}+K${r}`), F(`M${r}-D${r}`), F(`IF(ROUND(N${r},2)=0,"✓","✗")`), p.depot || '', +p.lorry || 0], pf);
  });
  const pT = 5 + P.length, pl = pT - 1;
  put(ws, pT, ['Total', null, null, F(rng('D', 5, pl)), null, F(rng('F', 5, pl)), null, F(rng('H', 5, pl)), F(rng('I', 5, pl)), null, F(rng('K', 5, pl)), F(rng('L', 5, pl)), F(rng('M', 5, pl)), F(rng('N', 5, pl)), null, null, F(rng('Q', 5, pl))], pf, true, 'FFE2EFDA');
  ws.getColumn(16).width = 22;
  applyPageSetup(ws, { orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 });

  // 2. Daily Sale State
  ws = W.a;
  const aH = getHeads('a', S);
  head(ws, N.a, aH, 4);
  group(ws, 3, [['C', 'L', S.company || 'CSD Filling Station', 'FFDDEBF7'], ['M', 'S', 'CSD Motor Parts Shop', 'FFE2EFDA']]);
  put(ws, 5, SUB_KEYS.a, null, true, 'FFF2F4F8');
  const af = [null, DT, ...Array(17).fill(NUM), null], AC = 'CDEFGHIJKLMNOPQRS'.split('');
  ds.forEach((d, i) => {
    const r = 6 + i, s = (M.sales || {})[d] || {};
    const v = k => (s[k] === undefined || s[k] === '' ? null : +s[k]);
    put(ws, r, [i + 1, dt(d), v('oct'), v('dsl'), v('tbl'), v('ebl'), v('city'), v('bq'), v('credit'), F(`SUM(E${r}:I${r})`), v('cash'), F(`J${r}+K${r}`), v('mTbl'), v('mEbl'), v('mCity'), v('mBq'), v('mCredit'), v('mCash'), F(`SUM(M${r}:R${r})`), s.rmk || ''], af);
  });
  const aFirst = 6, aLast = 5 + D, aT = 6 + D;
  put(ws, aT, ['Total', null, ...AC.map(c => F(rng(c, aFirst, aLast))), null], af, true, 'FFE2EFDA');
  put(ws, aT + 1, ['Avg', null, ...AC.map(c => F(`${c}${aT}/${D}`)), null], af, true, 'FFF2F4F8');
  applyPageSetup(ws, { orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 });

  // 5. Daily Sale Report
  ws = W.m;
  const mH = getHeads('m', S);
  head(ws, N.m, mH, 4);
  ws.getCell('A3').value = 'Octane Sell Rate'; ws.getCell('B3').value = +M.rates.octSell;
  ws.getCell('D3').value = 'Diesel Sell Rate'; ws.getCell('E3').value = +M.rates.dslSell;
  ws.getCell('B3').font = ws.getCell('E3').font = { bold: true, color: { argb: 'FF0000FF' } };
  put(ws, 5, SUB_KEYS.m, null, true, 'FFF2F4F8');
  const mf = [null, DT, NUM, NUM, NUM, NUM, NUM, NUM, NUM, null], sm = q(N.m), aq = q(N.a), pq = q(N.p);
  ds.forEach((d, i) => {
    const r = 6 + i, rr = rates(M, (M.sales || {})[d] || {}), ro = rr.o !== (+M.rates.octSell || 0), rd = rr.d !== (+M.rates.dslSell || 0);
    put(ws, r, [i + 1, dt(d), F(`N(${aq}C${r})`), ro ? rr.o : F('$B$3'), F(`C${r}*D${r}`), F(`N(${aq}D${r})`), rd ? rr.d : F('$E$3'), F(`F${r}*G${r}`), F(`E${r}+H${r}`), ((M.sales || {})[d] || {}).rmk || ''], mf);
    if (ro) { ws.getCell(r, 4).font = { color: { argb: 'FF0000FF' } }; ws.getCell(r, 4).fill = fill('FFFFF2CC'); }
    if (rd) { ws.getCell(r, 7).font = { color: { argb: 'FF0000FF' } }; ws.getCell(r, 7).fill = fill('FFFFF2CC'); }
  });
  put(ws, aT, ['Total', null, F(rng('C', aFirst, aLast)), null, F(rng('E', aFirst, aLast)), F(rng('F', aFirst, aLast)), null, F(rng('H', aFirst, aLast)), F(rng('I', aFirst, aLast)), null], mf, true, 'FFE2EFDA');
  put(ws, aT + 1, ['Avg', null, F(`C${aT}/${D}`), null, F(`E${aT}/${D}`), F(`F${aT}/${D}`), null, F(`H${aT}/${D}`), F(`I${aT}/${D}`), null], mf, true, 'FFF2F4F8');
  applyPageSetup(ws, { orientation: 'portrait', fitToWidth: 1, fitToHeight: 1 });

  // 6. Daily Profit State
  ws = W.f;
  const fH = getHeads('f', S);
  head(ws, N.f, fH, 4);
  group(ws, 3, [['C', 'E', 'Octane Sale'], ['F', 'H', 'Diesel Sale'], ['J', 'L', 'Octane Purchases'], ['M', 'O', 'Diesel Purchases']]);
  ws.getCell('R1').value = 'Octane Buy Rate'; ws.getCell('S1').value = +M.rates.octBuy;
  ws.getCell('R2').value = 'Diesel Buy Rate'; ws.getCell('S2').value = +M.rates.dslBuy;
  ws.getCell('S1').font = ws.getCell('S2').font = { bold: true, color: { argb: 'FF0000FF' } };
  put(ws, 5, SUB_KEYS.f, null, true, 'FFF2F4F8');
  const ff = [null, DT, ...Array(14).fill(NUM), null], fq = q(N.f);
  ds.forEach((d, i) => {
    const r = 6 + i;
    put(ws, r, [i + 1, dt(d), F(`${sm}C${r}`), F(`${sm}D${r}`), F(`${sm}E${r}`), F(`${sm}F${r}`), F(`${sm}G${r}`), F(`${sm}H${r}`), F(`E${r}+H${r}`), F(`C${r}`), F('$S$1'), F(`J${r}*K${r}`), F(`F${r}`), F('$S$2'), F(`M${r}*N${r}`), F(`I${r}-L${r}-O${r}`), ((M.sales || {})[d] || {}).rmk || ''], ff);
  });
  put(ws, aT, ['Total', null, ...'CDEFGHIJKLMNOP'.split('').map(c => ['D', 'G', 'K', 'N'].includes(c) ? null : F(rng(c, aFirst, aLast))), null], ff, true, 'FFE2EFDA');
  put(ws, aT + 1, ['Avg', null, ...'CDEFGHIJKLMNOP'.split('').map(c => ['D', 'G', 'K', 'N'].includes(c) ? null : F(`${c}${aT}/${D}`)), null], ff, true, 'FFF2F4F8');
  applyPageSetup(ws, { orientation: 'landscape', fitToWidth: 1, fitToHeight: 1 });

  // 4. Stock Report (Audit Oct 2026 FIFO structure)
  ws = W.s;
  const sH = getHeads('s', S);
  head(ws, N.s, sH);
  const sf = [null, ...Array(11).fill(NUM)];
  const cl = M.closingOverride || {};
  const openOctL = +((M.opening || {}).octane || {}).ltr || 0, openOctR = +((M.opening || {}).octane || {}).rate || +M.rates.octBuy || 0;
  const openDslL = +((M.opening || {}).diesel || {}).ltr || 0, openDslR = +((M.opening || {}).diesel || {}).rate || +M.rates.dslBuy || 0;

  ws.getCell('B3').value = '(Blue = input)'; ws.getCell('B3').font = { italic: true, color: { argb: 'FF0000FF' } };
  // Row 5: OCTANE section header
  put(ws, 5, ['OCTANE'], null, true, 'FFF2F4F8');
  // Row 6: Octane (Opening)
  put(ws, 6, ['Octane (Opening)', openOctL, 0, F('B6+C6'), F(`MIN(D6,${aq}C${aT})`), F(`${sm}$B$3`), F(`IF(${aq}C${aT}=0,0,E6/${aq}C${aT}*${sm}E${aT})`), openOctR, F('E6*H6'), F('D6-E6'), F('J6*H6'), F('G6-I6')], sf);
  // Row 7: Octane (Current)
  put(ws, 7, ['Octane', 0, F(`${pq}I${pT}`), F('B7+C7'), F(`${aq}C${aT}-E6`), F(`${sm}$B$3`), F(`${sm}E${aT}-G6`), F(`${fq}$S$1`), F('E7*H7'), hasVal(cl.octane) ? (+cl.octane - (Math.max(0, openOctL - Math.min(openOctL, 0)))) : F('D7-E7'), F('J7*H7'), F('G7-I7')], sf);
  if (hasVal(cl.octane)) { ws.getCell('J7').value = F(`${+cl.octane}-J6`); ws.getCell('J7').font = { color: { argb: 'FF0000FF' } }; }
  // Row 8: Total Octane
  put(ws, 8, ['Total Octane', F('B6+B7'), F('C6+C7'), F('D6+D7'), F('E6+E7'), null, F('G6+G7'), null, F('I6+I7'), F('J6+J7'), F('K6+K7'), F('L6+L7')], sf, true, 'FFE2EFDA');
  // Row 9: Blank gap row
  // Row 10: DIESEL section header
  put(ws, 10, ['DIESEL'], null, true, 'FFF2F4F8');
  // Row 11: Diesel (Opening)
  put(ws, 11, ['Diesel (Opening)', openDslL, 0, F('B11+C11'), F(`MIN(D11,${aq}D${aT})`), F(`${sm}$E$3`), F(`IF(${aq}D${aT}=0,0,E11/${aq}D${aT}*${sm}H${aT})`), openDslR, F('E11*H11'), F('D11-E11'), F('J11*H11'), F('G11-I11')], sf);
  // Row 12: Diesel (Current)
  put(ws, 12, ['Diesel', 0, F(`${pq}F${pT}`), F('B12+C12'), F(`${aq}D${aT}-E11`), F(`${sm}$E$3`), F(`${sm}H${aT}-G11`), F(`${fq}$S$2`), F('E12*H12'), F('D12-E12'), F('J12*H12'), F('G12-I12')], sf);
  if (hasVal(cl.diesel)) { ws.getCell('J12').value = F(`${+cl.diesel}-J11`); ws.getCell('J12').font = { color: { argb: 'FF0000FF' } }; }
  // Row 13: Total Diesel
  put(ws, 13, ['Total Diesel', F('B11+B12'), F('C11+C12'), F('D11+D12'), F('E11+E12'), null, F('G11+G12'), null, F('I11+I12'), F('J11+J12'), F('K11+K12'), F('L11+L12')], sf, true, 'FFE2EFDA');
  // Row 14: Blank gap row
  // Row 15: Total Octane+Diesel
  put(ws, 15, ['Total Octane+Diesel', F('B8+B13'), F('C8+C13'), F('D8+D13'), F('E8+E13'), null, F('G8+G13'), null, F('I8+I13'), F('J8+J13'), F('K8+K13'), F('L8+L13')], sf, true, 'FFD9E2F3');
  // Row 16: Blank gap row
  // Row 17: Motor Parts
  put(ws, 17, ['Motor Parts', null, null, null, null, null, F(`${aq}S${aT}`), null, +M.motorCogs || 0, null, +M.motorClosing || null, F('G17-I17')], sf);
  // Row 18: Grand Total
  put(ws, 18, ['Grand Total', null, null, null, null, null, F('G15+G17'), null, F('I15+I17'), null, F('K15+N(K17)'), F('L15+L17')], sf, true, 'FFE2EFDA');

  const ymStr = typeof period === 'string' ? period : (period && period.to ? String(period.to).slice(0, 7) : '');
  const mTag = s => {
    if (!s || !/^\d{4}-\d{2}$/.test(s)) return 'Current';
    const [yy, mm] = s.split('-').map(Number);
    return new Date(Date.UTC(yy, mm - 1, 1)).toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
  };
  const pYmStr = s => {
    if (!s || !/^\d{4}-\d{2}$/.test(s)) return '';
    let [yy, mm] = s.split('-').map(Number);
    mm -= 1; if (mm < 1) { mm = 12; yy -= 1; }
    return `${yy}-${String(mm).padStart(2, '0')}`;
  };
  const curMon = mTag(ymStr), prevMon = ymStr ? mTag(pYmStr(ymStr)) : 'Prev';
  const boxCell = (r, c, val, bold = false, bg = null, blue = false) => {
    const cell = ws.getCell(r, c);
    cell.value = val;
    cell.border = border;
    cell.font = { bold, ...(blue ? { color: { argb: 'FF0000FF' } } : {}) };
    if (bg) cell.fill = fill(bg);
    if (typeof val === 'number' || (val && val.formula)) { cell.numFmt = ACCT; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
    else cell.alignment = { horizontal: c === 6 || c === 10 ? 'center' : 'left', vertical: 'middle' };
  };
  // Left Box (Cols E-F): Diesel Surplus | Tk.
  boxCell(21, 5, 'Diesel Surplus', true, 'FFF2F4F8'); boxCell(21, 6, 'Tk.', true, 'FFF2F4F8');
  boxCell(22, 5, 'Original Balance'); boxCell(22, 6, F('D13-E13'));
  boxCell(23, 5, 'On Ground'); boxCell(23, 6, +M.onGround.diesel || 0, false, null, true);
  boxCell(24, 5, `Diesel Surplus ${curMon}`); boxCell(24, 6, F('F23-F22'));
  boxCell(25, 5, `${prevMon} Surplus`); boxCell(25, 6, +M.prevAdj.diesel || 0, false, null, true);
  boxCell(26, 5, `Actual Sur ${curMon}`, true, 'FFE2EFDA'); boxCell(26, 6, F('F24+F25'), true, 'FFE2EFDA');
  // Right Box (Cols I-J): Octane shortage | Tk.
  boxCell(21, 9, 'Octane shortage', true, 'FFF2F4F8'); boxCell(21, 10, 'Tk.', true, 'FFF2F4F8');
  boxCell(22, 9, 'Original Balance'); boxCell(22, 10, F('D8-E8'));
  boxCell(23, 9, 'On Ground (Actual)'); boxCell(23, 10, +M.onGround.octane || 0, false, null, true);
  boxCell(24, 9, `Octane Short ${curMon}`); boxCell(24, 10, F('J23-J22'));
  boxCell(25, 9, `${prevMon} Shortage`); boxCell(25, 10, +M.prevAdj.octane || 0, false, null, true);
  boxCell(26, 9, `Actual Short ${curMon}`, true, 'FFE2EFDA'); boxCell(26, 10, F('J24+J25'), true, 'FFE2EFDA');

  ws.getColumn(1).width = 24;
  ws.getColumn(5).width = 22; ws.getColumn(6).width = 14;
  ws.getColumn(9).width = 22; ws.getColumn(10).width = 16;
  applyPageSetup(ws, { orientation: 'landscape', fitToWidth: 1, fitToHeight: 1 });

  // 3. Gross Profit (GP) — matches 3. GP Oct 206 (Audit) with gap rows + custom value support
  ws = W.g;
  const gH = getHeads('g', S);
  head(ws, N.g, gH);
  const gf = [null, null, NUM, NUM, NUM, NUM, NUM], sq = q(N.s);
  const gc = M.gpCustom || {}, gs = M.gpShortage || {};
  put(ws, 5, ['Octane', 'Opening', hasVal(gc.octOpenQty) ? +gc.octOpenQty : F(`${sq}B8`), null, F('C5+D5'), hasVal(gc.octOpenRate) ? +gc.octOpenRate : (+M.opening.octane.rate || 0), F('C5*F5')], gf);
  put(ws, 6, ['', 'Purchase', null, hasVal(gc.octPurQty) ? +gc.octPurQty : F(`${sq}C8`), F('C6+D6'), hasVal(gc.octPurRate) ? +gc.octPurRate : F('IF(D6=0,0,G6/D6)'), hasVal(gc.octPurAmt) ? +gc.octPurAmt : F(`${pq}K${pT}`)], gf);
  put(ws, 7, ['Diesel', 'Opening', hasVal(gc.dslOpenQty) ? +gc.dslOpenQty : F(`${sq}B13`), null, F('C7+D7'), hasVal(gc.dslOpenRate) ? +gc.dslOpenRate : (+M.opening.diesel.rate || 0), F('C7*F7')], gf);
  put(ws, 8, ['', 'Purchase', null, hasVal(gc.dslPurQty) ? +gc.dslPurQty : F(`${sq}C13`), F('C8+D8'), hasVal(gc.dslPurRate) ? +gc.dslPurRate : F('IF(D8=0,0,G8/D8)'), hasVal(gc.dslPurAmt) ? +gc.dslPurAmt : F(`${pq}H${pT}`)], gf);
  put(ws, 9, ['Total Stock Amount', '', F('C5+C7'), F('D6+D8'), F('SUM(E5:E8)'), '-', F('SUM(G5:G8)')], gf, true, 'FFE2EFDA');
  put(ws, 10, ['Less: Closing Stock', '', null, null, null, null, hasVal(gc.closingAmt) ? +gc.closingAmt : F(`${sq}K15`)], gf);
  put(ws, 11, ['Cost', '', null, null, null, null, F('G9-G10')], gf, true);
  put(ws, 12, ['Add: P/O & BC Charge', '', null, null, null, null, hasVal(gc.poCharge) ? +gc.poCharge : (+M.poCharge || 0)], gf);
  put(ws, 13, ['Cost of Goods Sold', '', null, null, null, null, F('G11+G12')], gf, true, 'FFF2F4F8');
  // Row 14: BLANK GAP ROW
  put(ws, 15, ['Sale', '', null, null, null, null, hasVal(gc.saleAmt) ? +gc.saleAmt : F(`${sm}I${aT}`)], gf);
  put(ws, 16, ['Cost of Goods Sold', '', null, null, null, null, F('G13')], gf);
  put(ws, 17, ['Gross Profit', '', null, null, null, null, F('G15-G16')], gf, true, 'FFE2EFDA');
  // Row 18: BLANK GAP ROW
  ws.getCell('A19').value = 'Note:'; ws.getCell('A19').font = { bold: true, underline: true };
  // Box 1 (4 columns): Particular | Liter/Qty | Rate | Total Taka
  put(ws, 20, ['Particular', 'Liter/Qty', 'Rate', 'Total Taka'], null, true, 'FFD9E2F3');
  ['A20', 'B20', 'C20', 'D20'].forEach(addr => { ws.getCell(addr).alignment = { horizontal: 'center', vertical: 'middle' }; });
  put(ws, 21, ['GP Difference', hasVal(gc.gpDiffQty) ? +gc.gpDiffQty : null, hasVal(gc.gpDiffRate) ? +gc.gpDiffRate : null, hasVal(gc.gpDiffAmt) ? +gc.gpDiffAmt : F('D27')], [null, ACCT, NUM, ACCT], true, 'FFE2EFDA');
  // Row 22: BLANK GAP ROW between Box 1 & Box 2
  // Box 2 (4 columns): '' | Liter | Taka | Taka
  put(ws, 23, ['', 'Liter', 'Taka', 'Taka'], null, true, 'FFD9E2F3');
  ['A23', 'B23', 'C23', 'D23'].forEach(addr => { ws.getCell(addr).alignment = { horizontal: 'center', vertical: 'middle' }; });
  const shDFormula = hasVal(gc.shDslQty) ? +gc.shDslQty : (hasVal(gs.diesel) ? +gs.diesel : F(`${sq}F26`));
  const shDPrice = hasVal(gc.shDslPrice) ? +gc.shDslPrice : F(`${fq}$S$2`);
  const shOFormula = hasVal(gc.shOctQty) ? +gc.shOctQty : (hasVal(gs.octane) ? +gs.octane : F(`${sq}J26`));
  const shOPrice = hasVal(gc.shOctPrice) ? +gc.shOctPrice : F(`${fq}$S$1`);
  put(ws, 24, ['Diesel Shortage / Surplus', shDFormula, shDPrice, hasVal(gc.shDslTk) ? +gc.shDslTk : F('-(B24*C24)')], [null, ACCT, NUM, ACCT]);
  put(ws, 25, ['Octane Shortage / Surplus', shOFormula, shOPrice, hasVal(gc.shOctTk) ? +gc.shOctTk : F('-(B25*C25)')], [null, ACCT, NUM, ACCT]);
  put(ws, 26, ['Add: PO Charge', hasVal(gc.shPoQty) ? +gc.shPoQty : 0, hasVal(gc.shPoRate) ? +gc.shPoRate : null, hasVal(gc.shPoAmt) ? +gc.shPoAmt : F('G12')], [null, ACCT, NUM, ACCT]);
  put(ws, 27, ['', hasVal(gc.shTotQty) ? +gc.shTotQty : F('SUM(B24:B26)'), hasVal(gc.shTotRate) ? +gc.shTotRate : null, hasVal(gc.shTotTk) ? +gc.shTotTk : F('SUM(D24:D26)')], [null, ACCT, NUM, ACCT], true, 'FFE2EFDA');
  ws.getColumn(1).width = 28;
  ws.getColumn(2).width = 16;
  ws.getColumn(3).width = 16;
  ws.getColumn(4).width = 18;
  applyPageSetup(ws, { orientation: 'landscape', fitToWidth: 1, fitToHeight: 1 });

  // 7. Sell & Profit State (Upper: CSD Filling Station, Lower: Motor Parts Shop)
  ws = W.sp;
  const spH = getHeads('sp', S), gq = q(N.g);
  const spFilter = ['fs', 'mp', 'both'].includes(opts.spFilter) ? opts.spFilter : 'both';
  const spSuffix = spFilter === 'fs' ? ' (CSD Filling Station)' : spFilter === 'mp' ? ' (Motor Parts Shop)' : '';
  head(ws, N.sp + spSuffix, spH);
  const spf = [null, NUM, NUM, NUM];
  let spR = 5;
  let fsTotR = 0, fsCogsR = 0, fsGpR = 0;
  let mpTotR = 0, mpCogsR = 0, mpGpR = 0;
  const spSec = title => {
    ws.mergeCells(`A${spR}:D${spR}`);
    const c = ws.getCell(spR, 1);
    c.value = title; c.font = { bold: true };
    c.alignment = { horizontal: 'left', vertical: 'middle' };
    for (let k = 1; k <= 4; k++) { ws.getCell(spR, k).fill = fill('FFF2F4F8'); ws.getCell(spR, k).border = border; }
    spR++;
  };
  if (spFilter === 'both' || spFilter === 'fs') {
    spSec('CSD Filling Station');
    const rOct = spR; put(ws, spR++, ['Octane Sale', F(`${aq}C${aT}`), F(`${sm}$B$3`), F(`${sm}E${aT}`)], spf);
    const rDsl = spR; put(ws, spR++, ['Diesel Sale', F(`${aq}D${aT}`), F(`${sm}$E$3`), F(`${sm}H${aT}`)], spf);
    fsTotR = spR; put(ws, spR++, ['Total Sell (Filling Station)', F(`B${rOct}+B${rDsl}`), null, F(`${gq}G15`)], spf, true, 'FFE2EFDA');
    put(ws, spR++, ['Fuel Cost (Opening + Purchase - Closing)', null, null, F(`${gq}G11`)], spf);
    put(ws, spR++, ['Add: P/O & BC Charge', null, null, F(`${gq}G12`)], spf);
    fsCogsR = spR; put(ws, spR++, ['Cost of Goods Sold (COGS)', null, null, F(`${gq}G13`)], spf);
    fsGpR = spR; put(ws, spR++, ['Gross Profit (CSD Filling Station)', null, null, F(`${gq}G17`)], spf, true, 'FFE2EFDA');
  }
  if (spFilter === 'both') spR++;
  if (spFilter === 'both' || spFilter === 'mp') {
    spSec('Motor Parts Shop');
    put(ws, spR++, ['Credit Sell (Bank / Card / Credit)', null, null, F(`SUM(${aq}M${aT}:${aq}Q${aT})`)], spf);
    put(ws, spR++, ['Cash Sell', null, null, F(`${aq}R${aT}`)], spf);
    mpTotR = spR; put(ws, spR++, ['Total Sell Taka', null, null, F(`${aq}S${aT}`)], spf, true, 'FFE2EFDA');
    mpCogsR = spR; put(ws, spR++, ['Cost of Goods Sold', null, null, F(`${sq}I17`)], spf);
    mpGpR = spR; put(ws, spR++, ['Gross Profit (Motor Parts Shop)', null, null, F(`D${mpTotR}-D${mpCogsR}`)], spf, true, 'FFE2EFDA');
  }
  if (spFilter === 'both') {
    spR++;
    spSec('Combined Summary (Filling Station + Motor Parts)');
    put(ws, spR++, ['Total Combined Sell Taka', null, null, F(`D${fsTotR}+D${mpTotR}`)], spf);
    put(ws, spR++, ['Total Combined Cost of Goods Sold', null, null, F(`D${fsCogsR}+D${mpCogsR}`)], spf);
    put(ws, spR++, ['Total Combined Gross Profit', null, null, F(`D${fsGpR}+D${mpGpR}`)], spf, true, 'FFE2EFDA');
  }
  ws.getColumn(1).width = 42; ws.getColumn(2).width = 16; ws.getColumn(3).width = 14; ws.getColumn(4).width = 20;
  applyPageSetup(ws, { orientation: 'portrait', fitToWidth: 1, fitToHeight: 1 });

  // 8. Balance Sheet
  ws = W.b;
  const bH = getHeads('b', S);
  head(ws, N.b, bH);
  const bf = [null, NUM, NUM, NUM, NUM, null];
  const bModel = sheetsModel(M, period).b;
  bModel.rows.forEach(row => {
    put(ws, row.x, row.c.map(v => v === '' ? null : v), bf, !!(row.sec || row.tot));
    if (row.sec) { for (let c = 1; c <= 6; c++) ws.getCell(row.x, c).fill = fill('FFF2F4F8'); }
    else if (row.tot) { for (let c = 1; c <= 6; c++) ws.getCell(row.x, c).fill = fill('FFE2EFDA'); }
  });
  ws.getColumn(1).width = 38; ws.getColumn(2).width = 16; ws.getColumn(3).width = 16; ws.getColumn(4).width = 16; ws.getColumn(5).width = 20; ws.getColumn(6).width = 34;
  applyPageSetup(ws, { orientation: 'portrait', fitToWidth: 1, fitToHeight: 1 });

  // Extra custom formula columns on base sheets
  const HC = { p: 17, a: 20, m: 10, f: 17 };
  (S.customCols || []).slice(0, 20).forEach(cc => {
    const k = cc && cc.sheet; if (!HC[k]) return;
    const f = String(cc.formula || '').replace(/^\s*=/, '').trim();
    if (!f || f.length > 200 || !/^[\w\s+\-*\/().,:$!'<>=&"%{}^;]*$/.test(f)) return;
    const w = W[k], idx = ++HC[k];
    const first = k === 'p' ? 5 : 6;
    const last = k === 'p' ? pT - 1 : aT - 1;
    const tot = k === 'p' ? pT : aT;
    const hdrRow = 4;
    const h = w.getCell(hdrRow, idx); h.value = String(cc.title || 'Custom').slice(0, 40); h.font = { bold: true }; h.fill = fill('FFFCE4D6'); h.border = border; h.alignment = { wrapText: true, horizontal: 'center', vertical: 'middle' }; w.getColumn(idx).width = 16;
    for (let r = first; r <= last; r++) { const c = w.getCell(r, idx); c.value = F(f.replace(/\{r\}/g, r)); c.numFmt = NUM; c.border = border; }
    if (cc.total) { const c = w.getCell(tot, idx); c.value = F(rng(colL(idx), first, last)); c.numFmt = NUM; c.border = border; c.font = { bold: true }; }
  });

  // Custom POL Sheets defined by Admin in Master Settings
  const customSheets = (S.customSheets || []).filter(cs => cs && cs.active !== false && Array.isArray(cs.columns) && cs.columns.length);
  const customMap = {};
  customSheets.forEach(cs => {
    const ck = 'custom_' + cs.id;
    const title = cs.name || 'Custom Sheet';
    const wsName = safeSheetName(title);
    const cws = wb.addWorksheet(wsName);
    customMap[ck] = cws;
    const cols = cs.columns;
    head(cws, title, cols.map(c => c.title || c.key));
    const rowsData = (M.customSheets && Array.isArray(M.customSheets[cs.id])) ? M.customSheets[cs.id] : [];
    const colFmt = cols.map(c => c.type === 'number' || c.type === 'formula' ? NUM : (c.type === 'date' ? DT : null));
    rowsData.forEach((rowObj, ri) => {
      const r = 5 + ri;
      const arr = cols.map(col => {
        if (col.type === 'formula') {
          let f = String(col.formula || '').replace(/^\s*=/, '').replace(/\$/g, '').trim();
          if (!f) return 0;
          f = f.replace(/\{r\}/gi, String(r));
          f = f.replace(/\b(SUM|AVERAGE|MAX|MIN)\s*\(\s*([A-Z]{1,2})\d*\s*:\s*([A-Z]{1,2})\d*\s*\)/gi, (_, fn, a, b) => `${fn.toUpperCase()}(${a.toUpperCase()}${r}:${b.toUpperCase()}${r})`);
          f = f.replace(/\b([A-Z]{1,2})\b(?!\d|\()/gi, (m, L) => ['SUM', 'AVERAGE', 'ABS', 'ROUND', 'MAX', 'MIN', 'IF', 'AND', 'OR'].includes(L.toUpperCase()) ? m : `${L.toUpperCase()}${r}`);
          return F(f);
        }
        if (col.type === 'number') return n(rowObj[col.key]);
        if (col.type === 'date') return rowObj[col.key] ? dt(rowObj[col.key]) : '';
        return rowObj[col.key] || '';
      });
      put(cws, r, arr, colFmt);
    });
    const lastR = 4 + rowsData.length;
    if (rowsData.length > 0 && cols.some(c => c.total)) {
      const totArr = cols.map((col, ci) => ci === 0 ? 'Total' : (col.total ? F(rng(colL(ci + 1), 5, lastR)) : null));
      put(cws, lastR + 1, totArr, colFmt, true, 'FFE2EFDA');
    }
    applyPageSetup(cws, { orientation: 'landscape', fitToWidth: 1, fitToHeight: 0 });
  });

  const hc = opts.hideCols || {}, hr = opts.hideRows || {};
  Object.keys(N).forEach(k => {
    (Array.isArray(hc[k]) ? hc[k] : []).forEach(i => { if (Number.isInteger(i) && i > 0 && i < 100) W[k].getColumn(i).hidden = true; });
    (Array.isArray(hr[k]) ? hr[k] : []).forEach(r => { if (Number.isInteger(r) && r >= 5 && r < 3000) W[k].getRow(r).hidden = true; });
  });

  if (sheets && sheets.length) {
    const allKeys = [...Object.keys(N), ...Object.keys(customMap)];
    const keep = sheets.filter(k => W[k] || customMap[k]);
    if (keep.length) {
      Object.keys(W).forEach(k => { if (!keep.includes(k)) W[k].state = 'hidden'; });
      Object.keys(customMap).forEach(k => { if (!keep.includes(k)) customMap[k].state = 'hidden'; });
      const first = allKeys.findIndex(k => keep.includes(k));
      wb.views = [{ activeTab: Math.max(0, first) }];
    }
  }
  return wb;
}

async function buildSalaryXlsx(sal, ym, S, secInfo) {
  sal = sal || {};
  S = S || {};
  const wb = new ExcelJS.Workbook();
  wb.calcProperties = { fullCalcOnLoad: true };
  const label = new Date(ym + '-01T00:00:00Z').toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const tabPrefix = secInfo && secInfo.id !== 'fs' ? secInfo.id.toUpperCase() : 'Salary';
  const ws = wb.addWorksheet(`${tabPrefix} ${label}`.slice(0, 31));
  const F = s => ({ formula: s });
  const border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  const fill = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

  ws.mergeCells('A1:T1');
  ws.getCell('A1').value = (secInfo && secInfo.id !== 'fs') ? secInfo.name : (S.company || 'CSD Filling Station');
  ws.getCell('A1').font = { bold: true, size: 15 };
  ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('A2:T2');
  ws.getCell('A2').value = sal.title || 'Salary Sheet for Contractual Basis Manpower';
  ws.getCell('A2').font = { bold: true, size: 12 };
  ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('A3:T3');
  ws.getCell('A3').value = `(For the Month of ${label})`;
  ws.getCell('A3').font = { bold: true, size: 11 };
  ws.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };

  const headers = ['Sl', 'ID', 'Employee', 'Position', 'Days', 'Basic', 'House Rent', 'Mobile', 'Edn', 'Conveyance', 'Utility', 'Medical', 'Experties', 'Gross Salary', 'Deduction Salary', 'D/O (Days)', 'Other D/O (Days)', 'Total (Days)', 'Arear (Amount)', 'Net Salary'];
  headers.forEach((h, i) => {
    const c = ws.getCell(5, i + 1);
    c.value = h; c.font = { bold: true, size: 10 };
    c.alignment = { wrapText: true, horizontal: 'center', vertical: 'middle' };
    c.fill = fill('FFD9E2F3'); c.border = border;
    ws.getColumn(i + 1).width = i === 0 ? 5 : i === 1 ? 9 : i === 2 ? 26 : i === 3 ? 20 : 11;
  });
  ws.getRow(5).height = 30;

  const pct = n(sal.houseRentPct) || 50;
  const rows = Array.isArray(sal.rows) ? sal.rows : [];
  rows.forEach((row, idx) => {
    const r = 6 + idx;
    const days = n(row.days) || 30;
    const hrVal = hasVal(row.houseRent) ? n(row.houseRent) : F(`F${r}*${pct / 100}`);
    const arearVal = hasVal(row.arear) ? n(row.arear) : F(`(F${r}/30)*R${r}`);
    const vals = [
      idx + 1, row.empId || '', row.name || '', row.position || '', days,
      n(row.basic), hrVal, n(row.mobile), n(row.edn), n(row.conveyance), n(row.utility), n(row.medical), n(row.experties),
      F(`SUM(F${r}:M${r})`), n(row.deduction), n(row.doDays), n(row.otherDoDays),
      F(`P${r}+Q${r}`), arearVal, F(`N${r}+S${r}-O${r}`)
    ];
    vals.forEach((v, i) => {
      const c = ws.getCell(r, i + 1);
      c.value = v;
      c.border = border;
      if (i >= 5 && i !== 15 && i !== 16 && i !== 17) c.numFmt = '#,##0';
      if (i === 13 || i === 19) c.font = { bold: true };
    });
  });

  const totR = 6 + rows.length;
  const lastR = Math.max(6, totR - 1);
  ws.mergeCells(`A${totR}:D${totR}`);
  ws.getCell(`A${totR}`).value = 'Total';
  ws.getCell(`A${totR}`).font = { bold: true };
  ws.getCell(`A${totR}`).alignment = { horizontal: 'center', vertical: 'middle' };
  for (let c = 1; c <= 20; c++) {
    const cell = ws.getCell(totR, c);
    if (c >= 5) {
      const L = colIndexToLetter(c);
      cell.value = rows.length ? F(`SUM(${L}6:${L}${lastR})`) : 0;
      if (c >= 6 && c !== 16 && c !== 17 && c !== 18) cell.numFmt = '#,##0';
    }
    cell.font = { bold: true };
    cell.fill = fill('FFE2EFDA');
    cell.border = border;
  }

  if (sal.note) {
    const nr = totR + 2;
    ws.mergeCells(`A${nr}:T${nr}`);
    ws.getCell(`A${nr}`).value = sal.note;
    ws.getCell(`A${nr}`).font = { bold: true, italic: true };
  }

  const sigs = Array.isArray(sal.signers) && sal.signers.length ? sal.signers : ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'];
  const sr = totR + 7;
  const span = Math.max(1, Math.floor(20 / sigs.length));
  sigs.forEach((sg, i) => {
    const col = Math.min(20, 1 + i * span);
    const cell = ws.getCell(sr, col);
    cell.value = sg;
    cell.font = { bold: true, size: 10 };
    cell.alignment = { horizontal: 'center' };
  });

  applyPageSetup(ws, { orientation: 'landscape', fitToWidth: 1, fitToHeight: 1 });
  return wb;
}

build.buildSalaryXlsx = buildSalaryXlsx;
module.exports = build;
