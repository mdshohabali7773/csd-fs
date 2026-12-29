/* Shared calculations (Node + Browser). Used by server.js, xlsx.js and the UI. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Calc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const n = v => Number(v) || 0;
  const hasVal = v => v !== undefined && v !== null && v !== '';
  const SKIP = ['rmk', 'mRmk', 'man', 'mo', 'md', '_r'];

  function dates(period) {
    let a, b;
    if (typeof period === 'string') { const [y, m] = period.split('-').map(Number); a = Date.UTC(y, m - 1, 1); b = Date.UTC(y, m, 0); }
    else { a = Date.parse(period.from + 'T00:00:00Z'); b = Date.parse(period.to + 'T00:00:00Z'); }
    const out = []; for (let t = a; t <= b; t += 864e5) out.push(new Date(t).toISOString().slice(0, 10)); return out;
  }

  function rates(M, s) {
    s = s || {}; const r = s._r || M.rates || {};
    return {
      o: s.man && hasVal(s.mo) ? n(s.mo) : n(r.octSell),
      d: s.man && hasVal(s.md) ? n(s.md) : n(r.dslSell),
      manO: !!(s.man && hasVal(s.mo)),
      manD: !!(s.man && hasVal(s.md))
    };
  }

  function day(M, d) {
    const s = (M.sales || {})[d] || {}, r = rates(M, s);
    const credit = n(s.tbl) + n(s.ebl) + n(s.city) + n(s.bq) + n(s.credit), cash = n(s.cash);
    const mCredit = n(s.mTbl) + n(s.mEbl) + n(s.mCity) + n(s.mBq) + n(s.mCredit), mCash = n(s.mCash);
    const octTk = n(s.oct) * r.o, dslTk = n(s.dsl) * r.d, parts = mCredit + mCash;
    const fuelMargin = octTk - n(s.oct) * n((M.rates || {}).octBuy) + dslTk - n(s.dsl) * n((M.rates || {}).dslBuy);
    const purchase = (M.purchases || []).filter(p => p.date === d).reduce((a, p) => a + ((n(p.dLtr) * n(p.dRate) + n(p.oLtr) * n(p.oRate)) || n(p.checkAmount)), 0);
    return {
      date: d, octLtr: n(s.oct), dslLtr: n(s.dsl), fuelLtr: n(s.oct) + n(s.dsl), octTk, dslTk, fuelTk: octTk + dslTk, parts,
      cash: cash + mCash, credit: credit + mCredit, fuelCash: cash, fuelCredit: credit, mCash, mCredit,
      fuelSale: credit + cash, purchase, revenue: octTk + dslTk + parts, rO: r.o, rD: r.d, manO: r.manO, manD: r.manD,
      fuelMargin, fuelGross: fuelMargin,
      hasData: Object.keys(s).some(k => !SKIP.includes(k) && n(s[k]) !== 0)
    };
  }

  const KEYS = ['purchase', 'cash', 'credit', 'gross', 'fuelCash', 'fuelCredit', 'fuelGross', 'fuelNet', 'fuelLtr', 'fuelTk', 'octLtr', 'octTk', 'dslLtr', 'dslTk', 'parts', 'motorCogs', 'motorGross', 'motorExp', 'motorNet', 'mpOpen', 'mpPur', 'mpTotStock', 'mpSale', 'mpClose', 'net', 'revenue', 'dataDays', 'days'];
  function addT(list) {
    const t = {}; KEYS.forEach(k => t[k] = list.reduce((a, x) => a + n(x[k]), 0));
    t.avg = t.revenue / (t.dataDays || 1);
    t.fuelAvg = t.fuelTk / (t.dataDays || 1);
    return t;
  }

  function motorPartsMeta(M, ds) {
    const sales = M.sales || {};
    let dailyCogsSum = 0, hasDailyCogs = false;
    ds.forEach(d => {
      const s = sales[d] || {};
      if (hasVal(s.mCogs) && s.mCogs !== '') {
        hasDailyCogs = true;
        dailyCogsSum += n(s.mCogs);
      }
    });
    const cogs = hasDailyCogs ? dailyCogsSum : n(M.motorCogs);
    const exp = n(M.motorExp);
    return { cogs, hasDailyCogs, dailyCogsSum, exp };
  }

  function motorStockSummary(M, totalSale) {
    const ms = (M && M.mpStock) || {};
    const hasOv = k => hasVal(ms[k]) && ms[k] !== '';
    const autoSale = n(totalSale);
    const opening = hasOv('opening') ? n(ms.opening) : n(M && M._prevMpClosing);
    const purchases = hasOv('purchases') ? n(ms.purchases) : 0;
    const autoTotalStock = opening + purchases;
    const totalStock = hasOv('totalStock') ? n(ms.totalStock) : autoTotalStock;
    const sale = hasOv('totalSale') ? n(ms.totalSale) : autoSale;
    const autoClosing = totalStock - sale;
    const closing = hasOv('closing') ? n(ms.closing) : autoClosing;
    return {
      opening, purchases, totalStock, sale, closing,
      autoTotalStock, autoSale, autoClosing,
      overridden: {
        opening: hasOv('opening'),
        purchases: hasOv('purchases'),
        totalStock: hasOv('totalStock'),
        totalSale: hasOv('totalSale'),
        closing: hasOv('closing')
      }
    };
  }

  function compute(M, period) {
    const ds = dates(period), D = ds.length || 1, days = ds.map(d => day(M, d));
    const sales = M.sales || {};
    const mpMeta = motorPartsMeta(M, ds);
    const partsTotal = days.reduce((a, x) => a + x.parts, 0), cogs = mpMeta.cogs, mpExp = mpMeta.exp;
    const mpStk = motorStockSummary(M, partsTotal);
    const gc = M.gpCustom || {};
    const po = hasVal(gc.poCharge) ? n(gc.poCharge) : n(M.poCharge);
    let cumMpSale = 0;
    const dailyMpPur = mpStk.purchases / D;
    days.forEach((x, idx) => {
      const s = sales[x.date] || {};
      const pc = mpMeta.hasDailyCogs ? n(s.mCogs) : (partsTotal > 0 ? cogs * x.parts / partsTotal : cogs / D);
      cumMpSale += x.parts;
      x.motorCogs = pc;
      x.motorGross = x.parts - pc;
      x.motorExp = mpExp / D;
      x.motorNet = x.motorGross - mpExp / D;
      x.mpOpen = mpStk.opening;
      x.mpPur = dailyMpPur;
      x.mpTotStock = mpStk.totalStock;
      x.mpSale = x.parts;
      x.mpClose = mpStk.opening + dailyMpPur * (idx + 1) - cumMpSale;
      x.fuelGross = x.fuelMargin;
      x.fuelNet = x.fuelGross - po / D;
      x.gross = x.fuelGross + x.motorGross;
      x.net = x.gross - po / D;
    });
    const t = addT(days.map(x => ({ ...x, dataDays: x.hasData ? 1 : 0, days: 1 })));
    const recv = k => (M.purchases || []).reduce((a, p) => a + n(p[k]), 0), op = M.opening || { octane: {}, diesel: {} };
    const cl = M.closingOverride || {};
    const mk = (open, rcv, sold, tk, buy, ov) => {
      const autoCl = n(open) + rcv - sold;
      return { opening: n(open), recv: rcv, total: n(open) + rcv, sold, closing: hasVal(ov) ? n(ov) : autoCl, autoClosing: autoCl, overridden: hasVal(ov), buy: n(buy), sellTk: tk };
    };
    const stock = {
      oct: mk(op.octane.ltr, recv('oLtr'), t.octLtr, t.octTk, (M.rates || {}).octBuy, cl.octane),
      dsl: mk(op.diesel.ltr, recv('dLtr'), t.dslLtr, t.dslTk, (M.rates || {}).dslBuy, cl.diesel)
    };
    t.motorCogs = cogs;
    t.motorGross = t.parts - cogs;
    t.motorExp = mpExp;
    t.motorNet = t.motorGross - mpExp;
    t.mpOpen = mpStk.opening;
    t.mpPur = mpStk.purchases;
    t.mpTotStock = mpStk.totalStock;
    t.mpSale = mpStk.sale;
    t.mpClose = mpStk.closing;
    if (stock.oct.overridden || stock.dsl.overridden || n(op.octane.ltr) > 0 || n(op.diesel.ltr) > 0) {
      const oPur = (M.purchases || []).reduce((a, p) => a + n(p.oLtr) * n(p.oRate), 0);
      const dPur = (M.purchases || []).reduce((a, p) => a + n(p.dLtr) * n(p.dRate), 0);
      const oOp = stock.oct.opening * n((op.octane || {}).rate), dOp = stock.dsl.opening * n((op.diesel || {}).rate);
      const oK = stock.oct.closing * stock.oct.buy, dK = stock.dsl.closing * stock.dsl.buy;
      const g11 = oOp + oPur + dOp + dPur - (oK + dK);
      t.fuelGross = t.fuelTk - g11;
      t.fuelNet = t.fuelGross - po;
      t.gross = t.fuelGross + t.motorGross;
      t.net = t.gross - po;
    }
    return { ds, days, t, stock, mpMeta, mpStk };
  }

  const HEADS = {
    p: ['Sl', 'Date', 'Check No', 'Check Amount', 'Pay Order No', 'Diesel (Ltr)', 'Diesel Rate', 'Diesel Total', 'Octane (Ltr)', 'Octane Rate', 'Octane Total', 'Total Oil (Ltr)', 'Total Purchase Amount', 'Difference (-/+)', 'Check ✗/✓', 'Depot Name', 'Total Lorry'],
    a: ['Ser', 'Date', 'Octane (Ltr)', 'Diesel (Ltr)', 'TBL', 'EBL', 'City', 'BN QR', 'Credit', 'Total Credit', 'Cash', 'Total Sale', 'Parts TBL', 'Parts EBL', 'Parts City', 'Parts BN QR', 'Parts Credit', 'Parts Cash', 'Parts Total Sale', 'Remarks'],
    g: ['Product Name', 'Particulars', 'Qty (Opening)', 'Qty (Purchase)', 'Total Stock Qty', 'Price', 'Total Amount'],
    s: ['Particular', 'Opening Stock (Ltr)', 'Received (Ltr)', 'Total (Ltr)', 'Total Sale (Ltr)', 'Sale Price', 'Total Sale Tk', 'Purchase Price', 'Cost of Goods Sold', 'Closing Stock (Ltr)', 'Closing Stock Tk', 'Gross Profit'],
    m: ['Sl No', 'Date', 'Octane (L)', 'Rate', 'Total (Tk)', 'Diesel (L)', 'Rate', 'Total (Tk)', 'Gross Total', 'Remarks'],
    f: ['Sl No', 'Date', 'Octane (L)', 'Rate', 'Total (Tk)', 'Diesel (L)', 'Rate', 'Total (Tk)', 'Gross Total', 'Octane Purch (L)', 'Rate', 'Taka', 'Diesel Purch (L)', 'Rate', 'Taka', 'Total Profit', 'Rmk'],
    sp: ['Particulars', 'Qty (Ltr)', 'Rate / Info', 'Amount (Tk)'],
    b: ['Section / Particulars', 'Octane (Ltr)', 'Diesel (Ltr)', 'Total Qty (Ltr)', 'Amount (Tk)', 'Remarks'],
    mp: ['Ser', 'Date', 'TBL', 'EBL', 'City', 'Bangla QR', 'Credit', 'Cash', 'Total Sale', 'Cost of Goods Sold', 'Total Profit', 'Rmk']
  };
  const HEADS_BN = {
    p: ['ক্রম', 'তারিখ', 'চেক নং', 'চেক এমাউন্ট', 'পে অর্ডার নং', 'ডিজেল (লিটার)', 'ডিজেল রেট', 'ডিজেল মোট', 'অকটেন (লিটার)', 'অকটেন রেট', 'অকটেন মোট', 'মোট তেল (লিটার)', 'মোট ক্রয় মূল্য', 'পার্থক্য (-/+)', 'চেক ✗/✓', 'ডিপোর নাম', 'মোট লরি'],
    a: ['ক্রম', 'তারিখ', 'অকটেন (লিটার)', 'ডিজেল (লিটার)', 'টিবিএল', 'ইবিএল', 'সিটি', 'বিএন কিউআর', 'ক্রেডিট', 'মোট ক্রেডিট', 'ক্যাশ', 'মোট বিক্রি', 'পার্টস টিবিএল', 'পার্টস ইবিএল', 'পার্টস সিটি', 'পার্টস বিএন কিউআর', 'পার্টস ক্রেডিট', 'পার্টস ক্যাশ', 'পার্টস মোট বিক্রি', 'মন্তব্য'],
    g: ['পণ্যের নাম', 'বিবরণ', 'পরিমাণ (ওপেনিং)', 'পরিমাণ (ক্রয়)', 'মোট স্টক পরিমাণ', 'দর', 'মোট টাকা'],
    s: ['বিবরণ', 'ওপেনিং স্টক (লিটার)', 'গ্রহণ (লিটার)', 'মোট (লিটার)', 'মোট বিক্রি (লিটার)', 'বিক্রয় মূল্য', 'মোট বিক্রি টাকা', 'ক্রয় মূল্য', 'বিক্রিত পণ্যের ব্যয়', 'সমাপনী স্টক (লিটার)', 'সমাপনী স্টক টাকা', 'গ্রস প্রফিট'],
    m: ['ক্রম', 'তারিখ', 'অকটেন (লি.)', 'রেট', 'মোট (টাকা)', 'ডিজেল (লি.)', 'রেট', 'মোট (টাকা)', 'সর্বমোট', 'মন্তব্য'],
    f: ['ক্রম', 'তারিখ', 'অকটেন (লি.)', 'রেট', 'মোট (টাকা)', 'ডিজেল (লি.)', 'রেট', 'মোট (টাকা)', 'সর্বমোট', 'অকটেন ক্রয় (লি.)', 'রেট', 'টাকা', 'ডিজেল ক্রয় (লি.)', 'রেট', 'টাকা', 'মোট লাভ', 'মন্তব্য'],
    sp: ['বিবরণ', 'পরিমাণ (লিটার)', 'রেট / তথ্য', 'টাকা'],
    b: ['বিভাগ / বিবরণ', 'অকটেন (লিটার)', 'ডিজেল (লিটার)', 'মোট পরিমাণ (লিটার)', 'টাকা', 'মন্তব্য'],
    mp: ['ক্রম', 'তারিখ', 'টিবিএল', 'ইবিএল', 'সিটি', 'বাংলা কিউআর', 'ক্রেডিট', 'ক্যাশ', 'মোট বিক্রি', 'বিক্রিত পণ্যের ব্যয়', 'মোট লাভ', 'মন্তব্য']
  };
  const ORDER = ['p', 'a', 'g', 's', 'm', 'f', 'sp', 'b'];
  const TITLES = { p: 'Purchase', a: 'Daily Sale State', g: 'Gross Profit (GP)', s: 'Stock Report', m: 'Daily Sale Report', f: 'Daily Profit State', sp: 'Sell & Profit State', b: 'Balance Sheet', mp: 'Motor Parts' };
  const TITLES_BN = { p: 'পারচেজ', a: 'ডেইলি সেল স্টেট', g: 'গ্রস প্রফিট (GP)', s: 'স্টক রিপোর্ট', m: 'ডেইলি সেল রিপোর্ট', f: 'ডেইলি প্রফিট স্টেট', sp: 'সেল ও প্রফিট স্টেট', b: 'ব্যালেন্স শিট', mp: 'মোটর পার্টস' };

  const SUB_KEYS = {
    a: ['', '', '', '', 'A', 'B', 'C', 'D', 'E', 'F=A+B+C+D+E', 'G', 'H=F+G', 'I', 'J', 'K', 'L', 'M', 'N', 'O=SUM(I:N)', ''],
    m: ['', '', 'A', 'B', 'C=AxB', 'D', 'E', 'F=DxE', 'G=C+F', ''],
    f: ['', '', 'A', 'B', 'C=AxB', 'D', 'E', 'F=DxE', 'G=C+F', 'H=A', 'I', 'J=HxI', 'K=D', 'L', 'M=KxL', 'N=G-J-M', ''],
    mp: ['', '', 'A', 'B', 'C', 'D', 'E', 'F', 'G=A+B+C+D+E+F', 'H', 'I=G-H', 'J']
  };

  function getHeads(k, S, lang) {
    const def = (lang === 'bn' && HEADS_BN[k]) ? HEADS_BN[k] : (HEADS[k] || []);
    const custom = S && S.sheetColNames && Array.isArray(S.sheetColNames[k]) ? S.sheetColNames[k] : null;
    if (!custom) return def;
    return def.map((h, i) => (custom[i] && String(custom[i]).trim()) ? String(custom[i]).trim() : h);
  }

  function getTitle(k, S, lang) {
    const custom = S && S.sheetNames && S.sheetNames[k];
    if (custom) {
      if (lang === 'bn' && custom.bn && String(custom.bn).trim()) return String(custom.bn).trim();
      if (lang !== 'bn' && custom.en && String(custom.en).trim()) return String(custom.en).trim();
      if (custom.en && String(custom.en).trim()) return String(custom.en).trim();
    }
    if (lang === 'bn' && TITLES_BN[k]) return TITLES_BN[k];
    return TITLES[k] || k;
  }

  function sheetsModel(M, period) {
    const c = compute(M, period), ds = c.ds, D = ds.length || 1, P = M.purchases || [], sales = M.sales || {}, R = M.rates || {};
    const sum = (arr, i) => arr.reduce((a, r) => a + n(r.c[i]), 0), o = {};

    // 1. Purchase
    const pr = P.map((p, i) => {
      const dT = n(p.dLtr) * n(p.dRate), oT = n(p.oLtr) * n(p.oRate), tot = dT + oT, diff = tot - n(p.checkAmount);
      return { x: 5 + i, c: [i + 1, p.date || '', p.checkNo || '', n(p.checkAmount), p.poNo || '', n(p.dLtr), n(p.dRate), dT, n(p.oLtr), n(p.oRate), oT, n(p.dLtr) + n(p.oLtr), tot, diff, Math.round(diff * 100) === 0 ? '✓' : '✗', p.depot || '', n(p.lorry)] };
    });
    o.p = { rows: pr, foot: [{ c: ['Total', '', '', sum(pr, 3), '', sum(pr, 5), '', sum(pr, 7), sum(pr, 8), '', sum(pr, 10), sum(pr, 11), sum(pr, 12), sum(pr, 13), '', '', sum(pr, 16)] }] };

    // 2. Daily Sale State (Audit)
    const v = (s, k) => s[k] === undefined || s[k] === '' || s[k] === null ? '' : n(s[k]);
    const ar = ds.map((d, i) => {
      const s = sales[d] || {}, tc = n(s.tbl) + n(s.ebl) + n(s.city) + n(s.bq) + n(s.credit), mt = n(s.mTbl) + n(s.mEbl) + n(s.mCity) + n(s.mBq) + n(s.mCredit) + n(s.mCash);
      return { x: 5 + i, c: [i + 1, d, v(s, 'oct'), v(s, 'dsl'), v(s, 'tbl'), v(s, 'ebl'), v(s, 'city'), v(s, 'bq'), v(s, 'credit'), tc, v(s, 'cash'), tc + n(s.cash), v(s, 'mTbl'), v(s, 'mEbl'), v(s, 'mCity'), v(s, 'mBq'), v(s, 'mCredit'), v(s, 'mCash'), mt, s.rmk || ''] };
    });
    const at = ['Total', '']; for (let i = 2; i <= 18; i++) at.push(sum(ar, i)); at.push('');
    o.a = { rows: ar, foot: [{ c: at }, { c: ['Avg', '', ...at.slice(2, 19).map(x => x / D), ''] }] };

    // 5. Daily Sale Report (with Total & Avg)
    const mr = c.days.map((x, i) => ({ x: 5 + i, hi: [x.manO ? 3 : -1, x.manD ? 6 : -1], c: [i + 1, x.date, x.octLtr, x.rO, x.octTk, x.dslLtr, x.rD, x.dslTk, x.fuelTk, (sales[x.date] || {}).rmk || ''] }));
    const mTot = ['Total', '', sum(mr, 2), '', sum(mr, 4), sum(mr, 5), '', sum(mr, 7), sum(mr, 8), ''];
    const mAvg = ['Avg', '', mTot[2] / D, '', mTot[4] / D, mTot[5] / D, '', mTot[7] / D, mTot[8] / D, ''];
    o.m = { rows: mr, foot: [{ c: mTot }, { c: mAvg }] };

    // 6. Daily Profit State (with Total & Avg)
    const fr = c.days.map((x, i) => {
      const oc = x.octLtr * n(R.octBuy), dc = x.dslLtr * n(R.dslBuy);
      return { x: 5 + i, hi: [x.manO ? 3 : -1, x.manD ? 6 : -1], c: [i + 1, x.date, x.octLtr, x.rO, x.octTk, x.dslLtr, x.rD, x.dslTk, x.fuelTk, x.octLtr, n(R.octBuy), oc, x.dslLtr, n(R.dslBuy), dc, x.fuelTk - oc - dc, (sales[x.date] || {}).rmk || ''] };
    });
    const ft = ['Total', '']; for (let i = 2; i <= 15; i++) ft.push([3, 6, 10, 13].includes(i) ? '' : sum(fr, i)); ft.push('');
    const fa = ['Avg', '']; for (let i = 2; i <= 15; i++) fa.push([3, 6, 10, 13].includes(i) ? '' : ft[i] / D); fa.push('');
    o.f = { rows: fr, foot: [{ c: ft }, { c: fa }] };

    // 4. Stock Report (Audit Oct 2026 FIFO split + Total Octane/Diesel + Motor Parts Closing + Shortage table)
    const so = c.stock.oct, sd = c.stock.dsl, mParts = c.t.parts, mCogs = c.t.motorCogs, mClosing = n(M.motorClosing);
    const oOpenRate = n((M.opening.octane || {}).rate) || so.buy;
    const dOpenRate = n((M.opening.diesel || {}).rate) || sd.buy;
    const oOpenSold = Math.min(so.sold, so.opening);
    const oCurSold = Math.max(0, so.sold - oOpenSold);
    const dOpenSold = Math.min(sd.sold, sd.opening);
    const dCurSold = Math.max(0, sd.sold - dOpenSold);

    // Maintain consistent totals with compute()
    const oOpenSellTk = so.sold > 0 ? (so.sellTk * (oOpenSold / so.sold)) : 0;
    const oCurSellTk = so.sellTk - oOpenSellTk;
    const dOpenSellTk = sd.sold > 0 ? (sd.sellTk * (dOpenSold / sd.sold)) : 0;
    const dCurSellTk = sd.sellTk - dOpenSellTk;

    const oOpenCost = oOpenSold * oOpenRate, oCurCost = oCurSold * so.buy;
    const dOpenCost = dOpenSold * dOpenRate, dCurCost = dCurSold * sd.buy;
    const oOpenClosing = Math.max(0, so.opening - oOpenSold);
    const oCurClosing = so.closing - oOpenClosing;
    const dOpenClosing = Math.max(0, sd.opening - dOpenSold);
    const dCurClosing = sd.closing - dOpenClosing;
    const oOpenClTk = oOpenClosing * oOpenRate, oCurClTk = oCurClosing * so.buy;
    const dOpenClTk = dOpenClosing * dOpenRate, dCurClTk = dCurClosing * sd.buy;

    const oCost = oOpenCost + oCurCost, dCost = dOpenCost + dCurCost;
    const oK = oOpenClTk + oCurClTk, dK = dOpenClTk + dCurClTk;

    const srows = [
      { x: 4, sec: 1, c: ['OCTANE', '', '', '', '', '', '', '', '', '', '', ''] },
      { x: 51, c: ['Octane (Opening)', so.opening, 0, so.opening, oOpenSold, n(R.octSell), oOpenSellTk, oOpenRate, oOpenCost, oOpenClosing, oOpenClTk, oOpenSellTk - oOpenCost] },
      { x: 5, c: ['Octane', 0, so.recv, so.recv, oCurSold, n(R.octSell), oCurSellTk, so.buy, oCurCost, oCurClosing, oCurClTk, oCurSellTk - oCurCost], clKey: 'octane', clFull: so.closing },
      { x: 52, tot: 1, c: ['Total Octane', so.opening, so.recv, so.total, so.sold, '', so.sellTk, '', oCost, so.closing, oK, so.sellTk - oCost] },
      { x: 53, gap: 1, c: Array(12).fill('') },
      { x: 54, sec: 1, c: ['DIESEL', '', '', '', '', '', '', '', '', '', '', ''] },
      { x: 61, c: ['Diesel (Opening)', sd.opening, 0, sd.opening, dOpenSold, n(R.dslSell), dOpenSellTk, dOpenRate, dOpenCost, dOpenClosing, dOpenClTk, dOpenSellTk - dOpenCost] },
      { x: 6, c: ['Diesel', 0, sd.recv, sd.recv, dCurSold, n(R.dslSell), dCurSellTk, sd.buy, dCurCost, dCurClosing, dCurClTk, dCurSellTk - dCurCost], clKey: 'diesel', clFull: sd.closing },
      { x: 62, tot: 1, c: ['Total Diesel', sd.opening, sd.recv, sd.total, sd.sold, '', sd.sellTk, '', dCost, sd.closing, dK, sd.sellTk - dCost] },
      { x: 63, gap: 1, c: Array(12).fill('') }
    ];
    const t7 = ['Total Octane+Diesel', so.opening + sd.opening, so.recv + sd.recv, so.total + sd.total, so.sold + sd.sold, '', so.sellTk + sd.sellTk, '', oCost + dCost, so.closing + sd.closing, oK + dK, so.sellTk + sd.sellTk - oCost - dCost];
    srows.push(
      { x: 7, tot: 1, c: t7 },
      { x: 71, gap: 1, c: Array(12).fill('') },
      { x: 8, c: ['Motor Parts', '', '', '', '', '', mParts, '', mCogs, '', mClosing || '', mParts - mCogs] },
      { x: 9, tot: 1, c: ['Grand Total', '', '', '', '', '', t7[6] + mParts, '', t7[8] + mCogs, '', t7[10] + mClosing, t7[11] + mParts - mCogs] }
    );
    const og = M.onGround || {}, pa = M.prevAdj || {}, bo = so.autoClosing, bd = sd.autoClosing;
    const dThis = n(og.diesel) - bd, oThis = n(og.octane) - bo;
    const nso = oThis + n(pa.octane), nsd = dThis + n(pa.diesel);
    const monTag = ymStr => {
      if (!ymStr || !/^\d{4}-\d{2}$/.test(String(ymStr))) return 'Current';
      const [yy, mm] = String(ymStr).split('-').map(Number);
      return new Date(Date.UTC(yy, mm - 1, 1)).toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    };
    const prevYmStr = ymStr => {
      if (!ymStr || !/^\d{4}-\d{2}$/.test(String(ymStr))) return '';
      let [yy, mm] = String(ymStr).split('-').map(Number);
      mm -= 1; if (mm < 1) { mm = 12; yy -= 1; }
      return `${yy}-${String(mm).padStart(2, '0')}`;
    };
    const ymPeriod = typeof period === 'string' ? period : (period && period.to ? String(period.to).slice(0, 7) : '');
    const curMon = monTag(ymPeriod), prevMon = ymPeriod ? monTag(prevYmStr(ymPeriod)) : 'Prev';
    o.s = {
      rows: srows, foot: [],
      extra: [
        ['Book closing (Ltr)', bo, bd],
        ['On ground (actual Ltr)', n(og.octane), n(og.diesel)],
        ['Shortage(-) / Surplus(+) this month', oThis, dThis],
        ['Previous month balance', n(pa.octane), n(pa.diesel)],
        ['Net Shortage / Surplus', nso, nsd]
      ],
      extraBoxes: {
        curMon, prevMon,
        diesel: {
          title: 'Diesel Surplus', unit: 'Tk.', fuel: 'diesel',
          rows: [
            { label: 'Original Balance', val: bd, type: 'calc' },
            { label: 'On Ground', val: n(og.diesel), type: 'og' },
            { label: `Diesel Surplus ${curMon}`, val: dThis, type: 'calc' },
            { label: `${prevMon} Surplus`, val: n(pa.diesel), type: 'pa' },
            { label: `Actual Sur ${curMon}`, val: nsd, type: 'tot' }
          ]
        },
        octane: {
          title: 'Octane shortage', unit: 'Tk.', fuel: 'octane',
          rows: [
            { label: 'Original Balance', val: bo, type: 'calc' },
            { label: 'On Ground (Actual)', val: n(og.octane), type: 'og' },
            { label: `Octane Short ${curMon}`, val: oThis, type: 'calc' },
            { label: `${prevMon} Shortage`, val: n(pa.octane), type: 'pa' },
            { label: `Actual Short ${curMon}`, val: nso, type: 'tot' }
          ]
        }
      }
    };

    // 3. Gross Profit (GP) — matches 3. GP Oct 206 (Audit) with editable custom values & gap rows
    const gc = M.gpCustom || {}, gs = M.gpShortage || {};
    const oPurAuto = P.reduce((a, p) => a + n(p.oLtr) * n(p.oRate), 0);
    const dPurAuto = P.reduce((a, p) => a + n(p.dLtr) * n(p.dRate), 0);

    const gOctOpenQty = hasVal(gc.octOpenQty) ? n(gc.octOpenQty) : so.opening;
    const gOctOpenRate = hasVal(gc.octOpenRate) ? n(gc.octOpenRate) : n((M.opening.octane || {}).rate);
    const gOctOpenAmt = gOctOpenQty * gOctOpenRate;

    const gOctPurQty = hasVal(gc.octPurQty) ? n(gc.octPurQty) : so.recv;
    const gOctPurAmt = hasVal(gc.octPurAmt) ? n(gc.octPurAmt)
      : (hasVal(gc.octPurRate) ? gOctPurQty * n(gc.octPurRate)
        : (hasVal(gc.octPurQty) ? gOctPurQty * (so.recv ? oPurAuto / so.recv : so.buy) : oPurAuto));
    const gOctPurRate = hasVal(gc.octPurRate) ? n(gc.octPurRate) : (gOctPurQty ? gOctPurAmt / gOctPurQty : 0);

    const gDslOpenQty = hasVal(gc.dslOpenQty) ? n(gc.dslOpenQty) : sd.opening;
    const gDslOpenRate = hasVal(gc.dslOpenRate) ? n(gc.dslOpenRate) : n((M.opening.diesel || {}).rate);
    const gDslOpenAmt = gDslOpenQty * gDslOpenRate;

    const gDslPurQty = hasVal(gc.dslPurQty) ? n(gc.dslPurQty) : sd.recv;
    const gDslPurAmt = hasVal(gc.dslPurAmt) ? n(gc.dslPurAmt)
      : (hasVal(gc.dslPurRate) ? gDslPurQty * n(gc.dslPurRate)
        : (hasVal(gc.dslPurQty) ? gDslPurQty * (sd.recv ? dPurAuto / sd.recv : sd.buy) : dPurAuto));
    const gDslPurRate = hasVal(gc.dslPurRate) ? n(gc.dslPurRate) : (gDslPurQty ? gDslPurAmt / gDslPurQty : 0);

    const g9 = gOctOpenAmt + gOctPurAmt + gDslOpenAmt + gDslPurAmt;
    const g10 = hasVal(gc.closingAmt) ? n(gc.closingAmt) : (oK + dK);
    const g11 = g9 - g10;
    const g12 = hasVal(gc.poCharge) ? n(gc.poCharge) : n(M.poCharge);
    const g13 = g11 + g12;
    const g15 = hasVal(gc.saleAmt) ? n(gc.saleAmt) : c.t.fuelTk;
    const g17 = g15 - g13;

    const shD = hasVal(gc.shDslQty) ? n(gc.shDslQty) : (hasVal(gs.diesel) ? n(gs.diesel) : nsd);
    const shDPrice = hasVal(gc.shDslPrice) ? n(gc.shDslPrice) : sd.buy;
    const shDTkAuto = -(shD * shDPrice);
    const shDTk = hasVal(gc.shDslTk) ? n(gc.shDslTk) : shDTkAuto;

    const shO = hasVal(gc.shOctQty) ? n(gc.shOctQty) : (hasVal(gs.octane) ? n(gs.octane) : nso);
    const shOPrice = hasVal(gc.shOctPrice) ? n(gc.shOctPrice) : so.buy;
    const shOTkAuto = -(shO * shOPrice);
    const shOTk = hasVal(gc.shOctTk) ? n(gc.shOctTk) : shOTkAuto;

    const shPoQty = hasVal(gc.shPoQty) ? n(gc.shPoQty) : 0;
    const shPoRate = hasVal(gc.shPoRate) ? n(gc.shPoRate) : '';
    const shPoAmt = hasVal(gc.shPoAmt) ? n(gc.shPoAmt) : g12;

    const shTotQtyAuto = shD + shO + shPoQty;
    const shTotQty = hasVal(gc.shTotQty) ? n(gc.shTotQty) : shTotQtyAuto;
    const shTotRate = hasVal(gc.shTotRate) ? n(gc.shTotRate) : '';
    const shTotTkAuto = shDTk + shOTk + shPoAmt;
    const shTotTk = hasVal(gc.shTotTk) ? n(gc.shTotTk) : shTotTkAuto;

    const gpDiffQty = hasVal(gc.gpDiffQty) ? n(gc.gpDiffQty) : '';
    const gpDiffRate = hasVal(gc.gpDiffRate) ? n(gc.gpDiffRate) : '';
    const gpDiff = hasVal(gc.gpDiffAmt) ? n(gc.gpDiffAmt) : shTotTk;

    const L = (x, lab, val, edit) => ({ x, c: [lab, '', '', '', '', '', val], ...(edit ? { edit } : {}) });
    o.g = {
      rows: [
        { x: 5, c: ['Octane', 'Opening', gOctOpenQty, '', gOctOpenQty, gOctOpenRate, gOctOpenAmt], edit: { 2: { k: 'octOpenQty', def: so.opening }, 5: { k: 'octOpenRate', def: n((M.opening.octane || {}).rate) } } },
        { x: 6, c: ['', 'Purchase', '', gOctPurQty, gOctPurQty, gOctPurRate, gOctPurAmt], edit: { 3: { k: 'octPurQty', def: so.recv }, 5: { k: 'octPurRate', def: gOctPurQty ? gOctPurAmt / gOctPurQty : so.buy }, 6: { k: 'octPurAmt', def: oPurAuto, tk: 1 } } },
        { x: 7, c: ['Diesel', 'Opening', gDslOpenQty, '', gDslOpenQty, gDslOpenRate, gDslOpenAmt], edit: { 2: { k: 'dslOpenQty', def: sd.opening }, 5: { k: 'dslOpenRate', def: n((M.opening.diesel || {}).rate) } } },
        { x: 8, c: ['', 'Purchase', '', gDslPurQty, gDslPurQty, gDslPurRate, gDslPurAmt], edit: { 3: { k: 'dslPurQty', def: sd.recv }, 5: { k: 'dslPurRate', def: gDslPurQty ? gDslPurAmt / gDslPurQty : sd.buy }, 6: { k: 'dslPurAmt', def: dPurAuto, tk: 1 } } },
        { x: 9, tot: 1, c: ['Total Stock Amount', '', gOctOpenQty + gDslOpenQty, gOctPurQty + gDslPurQty, gOctOpenQty + gDslOpenQty + gOctPurQty + gDslPurQty, '-', g9] },
        L(10, 'Less: Closing Stock', g10, { 6: { k: 'closingAmt', def: oK + dK, tk: 1 } }),
        { x: 11, tot: 1, c: ['Cost', '', '', '', '', '', g11] },
        L(12, 'Add: P/O & BC Charge', g12, { 6: { k: 'poCharge', def: n(M.poCharge), tk: 1 } }),
        { x: 13, tot: 1, c: ['Cost of Goods Sold', '', '', '', '', '', g13] },
        { x: 14, gap: 1, c: ['', '', '', '', '', '', ''] },
        L(15, 'Sale', g15, { 6: { k: 'saleAmt', def: c.t.fuelTk, tk: 1 } }),
        L(16, 'Cost of Goods Sold', g13),
        { x: 17, tot: 1, c: ['Gross Profit', '', '', '', '', '', g17] },
        { x: 18, gap: 1, c: ['', '', '', '', '', '', ''] },
        { x: 19, sec: 1, c: ['Particular', '', 'Liter/Qty', 'Total Taka', '', 'Rate', ''] },
        { x: 20, tot: 1, c: ['GP Difference', '', gpDiffQty, gpDiff, '', gpDiffRate, ''] },
        { x: 21, gap: 1, c: ['', '', '', '', '', '', ''] },
        { x: 22, c: ['Diesel Shortage / Surplus', '', shD, shDTk, '', shDPrice, ''] },
        { x: 23, c: ['Octane Shortage / Surplus', '', shO, shOTk, '', shOPrice, ''] },
        { x: 24, c: ['Add: PO Charge', '', shPoQty, shPoAmt, '', shPoRate, ''] },
        { x: 25, tot: 1, c: ['Total', '', shTotQty, shTotTk, '', shTotRate, ''] }
      ],
      noteBoxes: {
        box1: {
          head: ['Particular', 'Liter/Qty', 'Rate', 'Total Taka'],
          rows: [
            {
              x: 20, tot: 1,
              c: ['GP Difference', gpDiffQty, gpDiffRate, gpDiff],
              acct: [1, 3],
              edit: {
                1: { k: 'gpDiffQty', def: '', blankDef: 1 },
                2: { k: 'gpDiffRate', def: '', blankDef: 1 },
                3: { k: 'gpDiffAmt', def: shTotTk, tk: 1 }
              }
            }
          ]
        },
        box2: {
          head: ['', 'Liter', 'Taka', 'Taka'],
          rows: [
            {
              x: 22,
              c: ['Diesel Shortage / Surplus', shD, shDPrice, shDTk],
              acct: [1, 3],
              edit: {
                1: { k: 'shDslQty', def: hasVal(gs.diesel) ? n(gs.diesel) : nsd, legacyGs: 'diesel' },
                2: { k: 'shDslPrice', def: sd.buy },
                3: { k: 'shDslTk', def: shDTkAuto, tk: 1 }
              }
            },
            {
              x: 23,
              c: ['Octane Shortage / Surplus', shO, shOPrice, shOTk],
              acct: [1, 3],
              edit: {
                1: { k: 'shOctQty', def: hasVal(gs.octane) ? n(gs.octane) : nso, legacyGs: 'octane' },
                2: { k: 'shOctPrice', def: so.buy },
                3: { k: 'shOctTk', def: shOTkAuto, tk: 1 }
              }
            },
            {
              x: 24,
              c: ['Add: PO Charge', shPoQty, shPoRate, shPoAmt],
              acct: [1, 3],
              edit: {
                1: { k: 'shPoQty', def: 0 },
                2: { k: 'shPoRate', def: '', blankDef: 1 },
                3: { k: 'shPoAmt', def: g12, tk: 1 }
              }
            },
            {
              x: 25, tot: 1,
              c: ['', shTotQty, shTotRate, shTotTk],
              acct: [1, 3],
              edit: {
                1: { k: 'shTotQty', def: shTotQtyAuto },
                2: { k: 'shTotRate', def: '', blankDef: 1 },
                3: { k: 'shTotTk', def: shTotTkAuto, tk: 1 }
              }
            }
          ]
        }
      },
      foot: []
    };

    // 7. Sell & Profit State (CSD Filling Station upper box + Motor Parts Shop lower box)
    const mpCash = at[17], mpTotal = at[18], mpCredit = mpTotal - mpCash, mpGross = mpTotal - mCogs;
    const spFsRows = [
      { x: 5, sec: 1, box: 'fs', c: ['CSD Filling Station', '', '', ''] },
      { x: 6, box: 'fs', c: ['Octane Sale', so.sold, n(R.octSell), so.sellTk] },
      { x: 7, box: 'fs', c: ['Diesel Sale', sd.sold, n(R.dslSell), sd.sellTk] },
      { x: 8, tot: 1, box: 'fs', c: ['Total Sell (Filling Station)', so.sold + sd.sold, '', g15] },
      { x: 9, box: 'fs', c: ['Fuel Cost (Opening + Purchase - Closing)', '', '', g11] },
      { x: 10, box: 'fs', c: ['Add: P/O & BC Charge', '', '', g12] },
      { x: 11, box: 'fs', c: ['Cost of Goods Sold (COGS)', '', '', g13] },
      { x: 12, tot: 1, box: 'fs', c: ['Gross Profit (CSD Filling Station)', '', '', g17] }
    ];
    const spMpRows = [
      { x: 21, sec: 1, box: 'mp', c: ['Motor Parts Shop', '', '', ''] },
      { x: 22, box: 'mp', c: ['Credit Sell (Bank / Card / Credit)', '', '', mpCredit] },
      { x: 23, box: 'mp', c: ['Cash Sell', '', '', mpCash] },
      { x: 24, tot: 1, box: 'mp', c: ['Total Sell Taka', '', '', mpTotal] },
      { x: 25, box: 'mp', c: ['Cost of Goods Sold', '', '', mCogs], editCogs: 1 },
      { x: 26, tot: 1, box: 'mp', c: ['Gross Profit (Motor Parts Shop)', '', '', mpGross] }
    ];
    const spCombRows = [
      { x: 40, sec: 1, box: 'comb', c: ['Combined Summary (Filling Station + Motor Parts)', '', '', ''] },
      { x: 41, box: 'comb', c: ['Total Combined Sell Taka', '', '', g15 + mpTotal] },
      { x: 42, box: 'comb', c: ['Total Combined Cost of Goods Sold', '', '', g13 + mCogs] },
      { x: 43, tot: 1, box: 'comb', c: ['Total Combined Gross Profit', '', '', g17 + mpGross] }
    ];
    o.sp = {
      fsRows: spFsRows,
      mpRows: spMpRows,
      summaryRows: spCombRows,
      rows: [...spFsRows, { x: 20, gap: 1, box: 'gap', c: ['', '', '', ''] }, ...spMpRows],
      foot: spCombRows
    };

    // 7. Balance Sheet
    const chkTot = sum(pr, 3), purTot = oPurAuto + dPurAuto, purDiff = sum(pr, 13);
    const audCredit = at[9], audCash = at[11] - at[9], audFuel = at[11], audParts = at[18];
    const ogOct = n(og.octane), ogDsl = n(og.diesel);
    const dayPurCost = sum(fr, 11) + sum(fr, 14), dayProfit = sum(fr, 15);
    const B = (x, sec, tot, c0, c1, c2, c3, c4, c5) => ({ x, sec, tot, c: [c0, c1, c2, c3, c4, c5 || ''] });
    o.b = {
      rows: [
        B(5, 1, 0, '1. Purchase Summary', '', '', '', '', ''),
        B(6, 0, 0, 'Fuel Purchased (Ltr & Amount)', so.recv, sd.recv, so.recv + sd.recv, purTot, `Lorry: ${sum(pr, 16)}`),
        B(7, 0, 0, 'Check Amount & Difference (-/+)', '', '', '', chkTot, `Diff: ${purDiff.toFixed(2)}`),
        B(8, 1, 0, '2. Daily Sale State (Audit) Summary', '', '', '', '', ''),
        B(9, 0, 0, 'Fuel Audit: Credit / Cash / Total', '', '', '', audFuel, `Credit: ${audCredit.toFixed(2)} | Cash: ${audCash.toFixed(2)}`),
        B(10, 0, 0, 'Motor Parts Audit Total', '', '', '', audParts, ''),
        B(11, 0, 1, 'Total Audit Collection (Fuel + Parts)', '', '', '', audFuel + audParts, ''),
        B(12, 1, 0, '3. Gross Profit (GP) Summary', '', '', '', '', ''),
        B(13, 0, 0, 'Opening Stock', gOctOpenQty, gDslOpenQty, gOctOpenQty + gDslOpenQty, gOctOpenAmt + gDslOpenAmt, ''),
        B(14, 0, 0, 'Purchase Stock', gOctPurQty, gDslPurQty, gOctPurQty + gDslPurQty, gOctPurAmt + gDslPurAmt, `Total Stock Tk: ${g9.toFixed(2)}`),
        B(15, 0, 0, 'Less: Closing Stock', so.closing, sd.closing, so.closing + sd.closing, g10, so.overridden || sd.overridden || hasVal(gc.closingAmt) ? 'Edited Closing' : 'Auto Closing'),
        B(16, 0, 0, 'Cost of Goods Sold (incl. P/O & BC Charge)', '', '', '', g13, `P/O Charge: ${g12.toFixed(2)}`),
        B(17, 0, 1, 'Fuel Gross Profit (GP)', '', '', '', g17, `Sale: ${g15.toFixed(2)}`),
        B(18, 0, 0, 'Shortage / Surplus & GP Difference', shO, shD, shO + shD, gpDiff, `Oct: ${shOTk.toFixed(2)} | Dsl: ${shDTk.toFixed(2)}`),
        B(19, 1, 0, '4. Stock Report Summary', '', '', '', '', ''),
        B(20, 0, 0, 'Total Fuel Sold', so.sold, sd.sold, so.sold + sd.sold, t7[6], `COGS: ${t7[8].toFixed(2)}`),
        B(21, 0, 0, 'On Ground Actual Stock', ogOct, ogDsl, ogOct + ogDsl, ogOct * so.buy + ogDsl * sd.buy, ''),
        B(22, 0, 0, 'Net Shortage(-) / Surplus(+)', nso, nsd, nso + nsd, nso * so.buy + nsd * sd.buy, ''),
        B(23, 0, 0, 'Motor Parts Profit (Sale - COGS)', '', '', '', mParts - mCogs, `Sale: ${mParts.toFixed(2)} | COGS: ${mCogs.toFixed(2)} | Closing: ${mClosing.toFixed(2)}`),
        B(24, 1, 0, '5 & 6. Daily Sale & Daily Profit State', '', '', '', '', ''),
        B(25, 0, 0, 'Daily Sale Report Total', so.sold, sd.sold, so.sold + sd.sold, c.t.fuelTk, ''),
        B(26, 0, 0, 'Daily Profit State (Purchase Cost vs Profit)', '', '', '', dayProfit, `Day Cost: ${dayPurCost.toFixed(2)}`),
        B(27, 1, 0, '7. Overall Net Balance Summary', '', '', '', '', ''),
        B(28, 0, 0, 'Total Revenue (Fuel + Motor Parts)', '', '', '', c.t.fuelTk + mParts, ''),
        B(29, 0, 0, 'Total Cost (Fuel COGS + Parts COGS + P/O)', '', '', '', g13 + mCogs, ''),
        B(30, 0, 1, 'NET PROFIT / BALANCE', '', '', '', (g17) + (mParts - mCogs), '')
      ], foot: []
    };
    // 9. Motor Parts Daily Sale & Profit Report
    const mpRows = ds.map((d, i) => {
      const s = sales[d] || {};
      const totSale = n(s.mTbl) + n(s.mEbl) + n(s.mCity) + n(s.mBq) + n(s.mCredit) + n(s.mCash);
      const dCogs = n(s.mCogs);
      const dProf = totSale - dCogs;
      return {
        x: 6 + i,
        c: [i + 1, d, v(s, 'mTbl'), v(s, 'mEbl'), v(s, 'mCity'), v(s, 'mBq'), v(s, 'mCredit'), v(s, 'mCash'), totSale, dCogs, dProf, s.mRmk || '']
      };
    });
    const mpTotArr = ['Total', ''];
    for (let i = 2; i <= 10; i++) mpTotArr.push(sum(mpRows, i));
    mpTotArr.push('');
    const mpAvgArr = ['Avg', ''];
    for (let i = 2; i <= 10; i++) mpAvgArr.push(mpTotArr[i] / D);
    mpAvgArr.push('');
    const mpSumSale = mpTotArr[8];
    const mpSumCogs = c.mpMeta && c.mpMeta.hasDailyCogs ? mpTotArr[9] : mCogs;
    const mpSumGross = mpSumSale - mpSumCogs;
    const mpSumExp = n(M.motorExp);
    const mpSumNet = mpSumGross - mpSumExp;
    const mpStockSum = motorStockSummary(M, mpSumSale);
    o.mp = {
      rows: mpRows,
      foot: [{ c: mpTotArr }, { c: mpAvgArr }],
      hasDailyCogs: !!(c.mpMeta && c.mpMeta.hasDailyCogs),
      summary: {
        title: 'SUMMARY',
        totalSale: mpSumSale,
        cogs: mpSumCogs,
        grossProfit: mpSumGross,
        expenditure: mpSumExp,
        netProfit: mpSumNet,
        rows: [
          { label: 'Total Sale', val: mpSumSale, key: 'totalSale' },
          { label: 'Cost of Goods Sold', val: mpSumCogs, key: 'cogs' },
          { label: 'Gross Profit', val: mpSumGross, key: 'grossProfit' },
          { label: 'Expenditure', val: mpSumExp, key: 'expenditure', edit: 1 },
          { label: 'Net Profit', val: mpSumNet, key: 'netProfit', tot: 1 }
        ]
      },
      stockSummary: mpStockSum
    };

    o._c = c; return o;
  }

  // Custom POL Sheet formula evaluator (supports B*C, B{r}*C{r}, SUM(B:E), ABS, ROUND, MAX, MIN, IF)
  function colIndexToLetter(x) {
    let s = '';
    while (x > 0) { const m = (x - 1) % 26; s = String.fromCharCode(65 + m) + s; x = Math.floor((x - 1) / 26); }
    return s;
  }
  function letterToColIndex(l) {
    let idx = 0;
    for (let i = 0; i < l.length; i++) idx = idx * 26 + (l.charCodeAt(i) - 64);
    return idx - 1;
  }
  function evalCustomRow(columns, rowObj, rowNum) {
    const vals = {};
    columns.forEach((col, idx) => {
      const L = colIndexToLetter(idx + 1);
      vals[L] = col.type === 'formula' ? 0 : (col.type === 'number' ? n(rowObj[col.key]) : (rowObj[col.key] ?? ''));
    });
    // Compute formula columns in up to 2 passes (handles forward references too)
    for (let pass = 0; pass < 2; pass++) {
      columns.forEach((col, idx) => {
        if (col.type !== 'formula') return;
        const L = colIndexToLetter(idx + 1);
        let expr = String(col.formula || '').replace(/^\s*=/, '').trim();
        if (!expr) { vals[L] = 0; return; }
        try {
          expr = expr.replace(/\$/g, '').replace(/\{r\}/gi, String(rowNum));
          // SUM(A:D) / SUM(A5:D5) and AVERAGE(A:D)
          expr = expr.replace(/\b(SUM|AVERAGE)\s*\(\s*([A-Z]{1,2})\d*\s*:\s*([A-Z]{1,2})\d*\s*\)/gi, (_, fname, c1, c2) => {
            const a = letterToColIndex(c1.toUpperCase()), b = letterToColIndex(c2.toUpperCase());
            const lo = Math.min(a, b), hi = Math.max(a, b);
            let s = 0, cnt = 0;
            for (let k = lo; k <= hi; k++) { s += n(vals[colIndexToLetter(k + 1)]); cnt++; }
            return String(fname.toUpperCase() === 'AVERAGE' && cnt ? s / cnt : s);
          });
          // Replace column refs like B5, AB12, or bare column letters B, C
          expr = expr.replace(/\b([A-Z]{1,2})(\d+)?\b/g, (m, colRef) => {
            const up = colRef.toUpperCase();
            if (['SUM', 'AVERAGE', 'ABS', 'ROUND', 'MAX', 'MIN', 'IF'].includes(up)) return m;
            if (hasVal(vals[up]) || vals[up] === 0) return String(n(vals[up]));
            return '0';
          });
          const fn = {
            ABS: Math.abs,
            ROUND: (x, d = 2) => { const f = Math.pow(10, n(d)); return Math.round(n(x) * f) / f; },
            MAX: Math.max,
            MIN: Math.min,
            IF: (cond, a, b) => (cond ? a : b)
          };
          if (!/^[0-9+\-*/().,<>=!&|?: \tA-Z_]+$/i.test(expr)) { vals[L] = 0; return; }
          const jsExpr = expr.replace(/<>/g, '!==').replace(/(?<![<>!=])=(?!=)/g, '===');
          const out = Function('ABS', 'ROUND', 'MAX', 'MIN', 'IF', `"use strict"; return (${jsExpr});`)(fn.ABS, fn.ROUND, fn.MAX, fn.MIN, fn.IF);
          vals[L] = Number.isFinite(Number(out)) ? Number(out) : 0;
        } catch {
          vals[L] = 0;
        }
      });
    }
    return vals;
  }

  const SHEET_TEXT_BN = {
    'Total': 'মোট', 'Avg': 'গড়',
    'Octane': 'অকটেন', 'OCTANE': 'অকটেন', 'Diesel': 'ডিজেল', 'DIESEL': 'ডিজেল',
    'Opening': 'ওপেনিং', 'Purchase': 'ক্রয়',
    'Total Stock Amount': 'মোট স্টক পরিমাণ', 'Less: Closing Stock': 'বাদ: সমাপনী স্টক', 'Cost': 'খরচ',
    'Add: P/O & BC Charge': 'যোগ: পি/ও ও বিসি চার্জ', 'Cost of Goods Sold': 'বিক্রিত পণ্যের ব্যয়',
    'Sale': 'বিক্রি', 'Gross Profit': 'গ্রস প্রফিট',
    'Particular': 'বিবরণ', 'Litre': 'লিটার', 'Taka': 'টাকা', 'Rate / Price': 'দর / মূল্য',
    'Octane Shortage / Surplus': 'অকটেন ঘাটতি / উদ্বৃত্ত', 'Diesel Shortage / Surplus': 'ডিজেল ঘাটতি / উদ্বৃত্ত',
    'Add: PO Charge': 'যোগ: পিও চার্জ', 'GP Difference': 'জিপি পার্থক্য',
    'Octane (Opening)': 'অকটেন (ওপেনিং)', 'Total Octane': 'মোট অকটেন',
    'Diesel (Opening)': 'ডিজেল (ওপেনিং)', 'Total Diesel': 'মোট ডিজেল',
    'Total Octane+Diesel': 'মোট অকটেন+ডিজেল', 'Motor Parts': 'মোটর পার্টস', 'Grand Total': 'সর্বমোট',
    'Original Balance': 'মূল ব্যালেন্স', 'On Ground': 'মাঠে বাস্তব', 'On Ground (Actual)': 'মাঠে বাস্তব (প্রকৃত)',
    'Diesel Surplus': 'ডিজেল উদ্বৃত্ত', 'Octane shortage': 'অকটেন ঘাটতি', 'Tk.': 'টাকা',
    'Book closing (Ltr)': 'বই অনুযায়ী সমাপনী (লিটার)', 'On ground (actual Ltr)': 'মাঠে বাস্তব (প্রকৃত লিটার)',
    'Shortage(-) / Surplus(+) this month': 'চলতি মাসে ঘাটতি(-) / উদ্বৃত্ত(+)',
    'Previous month balance': 'আগের মাসের ব্যালেন্স', 'Net Shortage / Surplus': 'নিট ঘাটতি / উদ্বৃত্ত',
    '1. Purchase Summary': '১. ক্রয় সারসংক্ষেপ',
    'Fuel Purchased (Ltr & Amount)': 'জ্বালানি ক্রয় (লিটার ও টাকা)',
    'Check Amount & Difference (-/+)': 'চেকের পরিমাণ ও পার্থক্য (-/+)',
    '2. Daily Sale State (Audit) Summary': '২. ডেইলি সেল স্টেট (অডিট) সারসংক্ষেপ',
    'Fuel Audit: Credit / Cash / Total': 'জ্বালানি অডিট: ক্রেডিট / ক্যাশ / মোট',
    'Motor Parts Audit Total': 'মোটর পার্টস অডিট মোট',
    'Total Audit Collection (Fuel + Parts)': 'মোট অডিট সংগ্রহ (জ্বালানি + পার্টস)',
    '3. Gross Profit (GP) Summary': '৩. গ্রস প্রফিট (GP) সারসংক্ষেপ',
    'Opening Stock': 'ওপেনিং স্টক', 'Purchase Stock': 'ক্রয় স্টক',
    'Cost of Goods Sold (incl. P/O & BC Charge)': 'বিক্রিত পণ্যের ব্যয় (পি/ও ও বিসি চার্জসহ)',
    'Fuel Gross Profit (GP)': 'জ্বালানি গ্রস প্রফিট (GP)',
    'Shortage / Surplus & GP Difference': 'ঘাটতি / উদ্বৃত্ত ও জিপি পার্থক্য',
    '4. Stock Report Summary': '৪. স্টক রিপোর্ট সারসংক্ষেপ',
    'Total Fuel Sold': 'মোট জ্বালানি বিক্রি', 'On Ground Actual Stock': 'মাঠে প্রকৃত স্টক',
    'Net Shortage(-) / Surplus(+)': 'নিট ঘাটতি(-) / উদ্বৃত্ত(+)',
    'Motor Parts Profit (Sale - COGS)': 'মোটর পার্টস লাভ (বিক্রি - খরচ)',
    '5 & 6. Daily Sale & Daily Profit State': '৫ ও ৬. ডেইলি সেল ও ডেইলি প্রফিট স্টেট',
    'Daily Sale Report Total': 'ডেইলি সেল রিপোর্ট মোট',
    'Daily Profit State (Purchase Cost vs Profit)': 'ডেইলি প্রফিট স্টেট (ক্রয় খরচ বনাম লাভ)',
    '7. Overall Net Balance Summary': '৭. সামগ্রিক নিট ব্যালেন্স সারসংক্ষেপ',
    'Total Revenue (Fuel + Motor Parts)': 'মোট আয় (জ্বালানি + মোটর পার্টস)',
    'Total Cost (Fuel COGS + Parts COGS + P/O)': 'মোট খরচ (জ্বালানি + পার্টস + পি/ও)',
    'NET PROFIT / BALANCE': 'নিট লাভ / ব্যালেন্স',
    'Edited Closing': 'সম্পাদিত সমাপনী', 'Auto Closing': 'অটো সমাপনী',
    'Liter/Qty': 'লিটার/পরিমাণ', 'Total Taka': 'মোট টাকা', 'Rate': 'দর', 'Liter': 'লিটার',
    'CSD Filling Station': 'সিএসডি ফিলিং স্টেশন', 'Motor Parts Shop': 'মোটর পার্টস শপ',
    'Octane Sale': 'অকটেন বিক্রি', 'Diesel Sale': 'ডিজেল বিক্রি',
    'Total Sell (Filling Station)': 'মোট বিক্রি (ফিলিং স্টেশন)',
    'Fuel Cost (Opening + Purchase - Closing)': 'জ্বালানি খরচ (ওপেনিং + ক্রয় - সমাপনী)',
    'Cost of Goods Sold (COGS)': 'বিক্রিত পণ্যের ব্যয় (COGS)',
    'Gross Profit (CSD Filling Station)': 'গ্রস প্রফিট (সিএসডি ফিলিং স্টেশন)',
    'Credit Sell (Bank / Card / Credit)': 'ক্রেডিট বিক্রি (ব্যাংক / কার্ড / বাকি)',
    'Cash Sell': 'ক্যাশ বিক্রি', 'Total Sell Taka': 'মোট বিক্রি টাকা',
    'Gross Profit (Motor Parts Shop)': 'গ্রস প্রফিট (মোটর পার্টস শপ)',
    'Combined Summary (Filling Station + Motor Parts)': 'সমন্বিত সারসংক্ষেপ (ফিলিং স্টেশন + মোটর পার্টস)',
    'Total Combined Sell Taka': 'সর্বমোট বিক্রি টাকা', 'Total Combined Cost of Goods Sold': 'সর্বমোট বিক্রিত পণ্যের ব্যয়',
    'Total Combined Gross Profit': 'সর্বমোট গ্রস প্রফিট'
  };

  return { dates, rates, day, compute, addT, sheetsModel, motorStockSummary, getHeads, getTitle, colIndexToLetter, evalCustomRow, HEADS, HEADS_BN, ORDER, TITLES, TITLES_BN, SUB_KEYS, SHEET_TEXT_BN };
});
