/* ===== CSD CHECK PRINTER MODULE (Vanilla JS, 1:1 mm Precision) ===== */
(function () {
  const TBL_LOGO = '/assets/aistudio/download_a0dd9f98_a0dd9f98.png';
  const CAL_KEY = 'csd_tbl_cheque_calibration_v5';
  const REC_KEY = 'csd_tbl_cheque_records_v1';
  const DRAFT_KEY = 'csd_tbl_cheque_draft_v1';
  const PT_TO_MM = 25.4 / 72; // 1pt = 0.3527778mm exact

  // Exact measurements from the real Trust Bank PLC (CSD FILLING STATION) leaf (7.5" × 3.5" = 190.5 × 88.9 mm):
  // DATE: 8 uniform boxes 5.6 × 7.6 mm, pitch 6.3 mm (x = 134.3 .. 184.0 mm, y = 15.2 .. 22.8 mm)
  // Pay to line: 37.2 mm | Sum of Taka line 1: 46.2 mm (+9.0 mm) | Line 2: 55.2 mm (+9.0 mm)
  // Tk box: 57.0 × 13.0 mm at x = 127.0 mm, y = 39.5 mm (2.3 mm clear gap BELOW Pay to line!)
  const DEFAULT_CALIBRATION = {
    calVersion: 5,
    chequeWidthMm: 190.5,
    chequeHeightMm: 88.9,
    globalOffsetX: 0,
    globalOffsetY: 0,
    globalTextSize: 12.5,
    globalDateSize: 12.5,
    globalFontFamily: 'serif',
    globalBold: true,
    wrapPayeeWithStars: true,
    wrapWordsWithStars: true,
    activePrintType: 'physical-leaf',
    bankDetails: {
      bankName: 'Trust Bank PLC',
      bankNameBn: 'ট্রাস্ট ব্যাংক পিএলসি',
      branchName: 'PAYABLE AT ANY BRANCH IN BANGLADESH',
      accountName: 'CSD FILLING STATION',
      accountNumber: '0002-0210039973',
      signatoryTitle: 'PLEASE SIGN ABOVE THIS LINE',
      chequePrefix: 'TBL'
    },
    date: { enabled: true, x: 133.95, y: 16.8, fontSize: 12.5, digitSpacingMm: 6.3, uniformGap: true, fontFamily: 'mono' },
    acPayee: { enabled: true, x: 6.0, y: 27.2, fontSize: 8.5, orientation: 'straight', rotation: 0, fontFamily: 'mono' },
    payee: { enabled: true, x: 17.5, y: 31.6, fontSize: 12.5, fontFamily: 'serif' },
    amountWordsLine1: { enabled: true, x: 33.5, y: 40.7, fontSize: 12.5, fontFamily: 'serif' },
    amountWordsLine2: { enabled: true, x: 7.5, y: 49.7, fontSize: 12.5, fontFamily: 'serif' },
    amountFigure: { enabled: true, x: 134.5, y: 43.9, fontSize: 12.5, fontFamily: 'mono', letterSpacingEm: -0.05 }
  };

  const FONT_CSS = {
    serif: "'Times New Roman', Times, Georgia, serif",
    playfair: "'Playfair Display', Georgia, serif",
    garamond: "'EB Garamond', Garamond, Georgia, serif",
    sans: 'Arial, Helvetica, sans-serif',
    courier: "'Courier Prime', 'Courier New', Courier, monospace",
    mono: "'JetBrains Mono', 'Courier New', monospace"
  };

  const FONT_LABELS = [
    ['serif', 'Times New Roman (Serif)'],
    ['playfair', 'Playfair Display (Serif)'],
    ['garamond', 'EB Garamond (Serif)'],
    ['sans', 'Arial (Clean Sans)'],
    ['courier', 'Courier Prime (Typewriter)'],
    ['mono', 'JetBrains Mono (MICR)']
  ];

  /* ===== Number to Words (Bangladeshi Crore / Lac / Thousand / Taka / Paisa) ===== */
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = num => num < 20 ? ONES[num] : (num % 10 ? `${TENS[Math.floor(num / 10)]} ${ONES[num % 10]}` : TENS[Math.floor(num / 10)]);
  const threeDigits = num => {
    const h = Math.floor(num / 100), r = num % 100;
    return [h ? `${ONES[h]} Hundred` : '', r ? twoDigits(r) : ''].filter(Boolean).join(' ');
  };
  function intToWords(num) {
    if (num === 0) return 'Zero';
    if (num < 0) return 'Minus ' + intToWords(Math.abs(num));
    const parts = [];
    const crore = Math.floor(num / 10000000); let rem = num % 10000000;
    if (crore > 0) parts.push(`${intToWords(crore)} Crore`);
    const lac = Math.floor(rem / 100000); rem %= 100000;
    if (lac > 0) parts.push(`${twoDigits(lac)} Lac`);
    const th = Math.floor(rem / 1000); rem %= 1000;
    if (th > 0) parts.push(`${twoDigits(th)} Thousand`);
    if (rem > 0) parts.push(threeDigits(rem));
    return parts.join(' ').trim();
  }
  function amountToWords(amount) {
    const num = typeof amount === 'string' ? parseFloat(amount.replace(/,/g, '')) : Number(amount);
    if (!Number.isFinite(num) || num <= 0) return '';
    const [ip, dp] = num.toFixed(2).split('.');
    let out = intToWords(parseInt(ip, 10)) + ' Taka';
    const p = parseInt(dp, 10);
    if (p > 0) out += ` and ${twoDigits(p)} Paisa`;
    return out + ' Only';
  }
  function splitWords(text, maxChars = 58) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return { line1: '', line2: '' };
    if (trimmed.length <= maxChars) return { line1: trimmed, line2: '' };
    const words = trimmed.split(/\s+/);
    let line1 = '', line2 = '';
    for (let i = 0; i < words.length; i++) {
      const cand = line1 ? `${line1} ${words[i]}` : words[i];
      if (cand.length <= maxChars) line1 = cand;
      else { line2 = words.slice(i).join(' '); break; }
    }
    return { line1, line2 };
  }
  function fmtBdCommas(amount, preserveInput = true) {
    if (amount === '' || amount === null || amount === undefined) return '';
    const clean = String(amount).replace(/,/g, '').trim();
    if (!clean || clean === '.') return '';
    const groupInt = raw => {
      const s = (raw || '0').replace(/^0+(?=\d)/, '') || '0';
      const last3 = s.slice(-3);
      const other = s.slice(0, -3);
      return other ? `${other.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
    };
    if (preserveInput && typeof amount === 'string') {
      const m = clean.match(/^(-?)(\d*)(?:\.(\d*))?$/);
      if (m) {
        const sign = m[1] || '';
        const intPart = m[2] || '0';
        const hasDot = clean.includes('.');
        const decPart = m[3] !== undefined ? m[3] : '';
        return hasDot ? `${sign}${groupInt(intPart)}.${decPart}` : `${sign}${groupInt(intPart)}`;
      }
    }
    const num = parseFloat(clean);
    if (!Number.isFinite(num)) return '';
    const sign = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    if (Math.abs(abs - Math.round(abs)) < 1e-9) {
      return `${sign}${groupInt(String(Math.round(abs)))}`;
    }
    const [rawInt, rawDec] = abs.toFixed(2).split('.');
    return `${sign}${groupInt(rawInt)}.${rawDec}`;
  }
  function dateToBoxes(dateStr) {
    if (!dateStr) return ['', '', '', '', '', '', '', ''];
    let d = '', m = '', y = '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) { [y, m, d] = dateStr.split('-'); }
    else if (/^\d{2}[/-]\d{2}[/-]\d{4}$/.test(dateStr)) { [d, m, y] = dateStr.split(/[/-]/); d = d.padStart(2, '0'); m = m.padStart(2, '0'); }
    const s = `${d}${m}${y}`;
    return Array.from({ length: 8 }, (_, i) => s[i] || '');
  }

  /* ===== True Pixel-Measured 2-Line Auto-Fit Layout (Zero Gap on Line 1, Never Crosses Tk Box) ===== */
  const _mCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const _mCtx = _mCanvas ? _mCanvas.getContext('2d') : null;
  const REF_PX_MM = 10;

  function measureTextMm(text, pt, fontCss, weight, lsEm = 0, wsEm = 0) {
    if (!text) return 0;
    if (!_mCtx) return text.length * pt * PT_TO_MM * 0.48;
    const fontPx = pt * PT_TO_MM * REF_PX_MM;
    _mCtx.font = `${weight} ${fontPx}px ${fontCss}`;
    const base = _mCtx.measureText(text).width;
    const lsPx = lsEm * fontPx * Math.max(0, text.length - 1);
    const spaces = (text.match(/ /g) || []).length;
    const wsPx = wsEm * fontPx * spaces;
    return (base + lsPx + wsPx) / REF_PX_MM;
  }

  function layoutWords2Lines(text, cal) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    const basePt = Number(cal.amountWordsLine1.fontSize || cal.globalTextSize) || 13;
    const weight = cal.globalBold === false ? '400' : '700';
    const fontCss = getFont(cal.amountWordsLine1.fontFamily);
    if (!clean) return { line1: '', line2: '', fontPt: basePt, ls1: 0, ws1: 0, ls2: 0, ws2: 0, weight };

    const wMm = Number(cal.chequeWidthMm) || 190.5;
    const { lineRightMm } = getTkBox(wMm);
    const line1MaxMm = Math.max(40, lineRightMm - (Number(cal.amountWordsLine1.x) || 33.5));
    const line2MaxMm = Math.max(50, lineRightMm - (Number(cal.amountWordsLine2.x) || 6.5));
    const words = clean.split(' ');

    const tryPack = (pt, lsEm, wsEm) => {
      let i = 0, l1 = '';
      while (i < words.length) {
        const cand = l1 ? `${l1} ${words[i]}` : words[i];
        if (measureTextMm(cand, pt, fontCss, weight, lsEm, wsEm) <= line1MaxMm) {
          l1 = cand; i++;
        } else {
          if (!l1) { l1 = words[i]; i++; }
          break;
        }
      }
      const l2 = words.slice(i).join(' ');
      const w1 = measureTextMm(l1, pt, fontCss, weight, lsEm, wsEm);
      const w2 = l2 ? measureTextMm(l2, pt, fontCss, weight, lsEm, wsEm) : 0;
      return { l1, l2, w1, w2, fits: w1 <= line1MaxMm + 0.4 && w2 <= line2MaxMm + 0.4 };
    };

    const spacings = [
      [0, 0],
      [-0.015, -0.05],
      [-0.025, -0.09],
      [-0.035, -0.13]
    ];
    let chosen = null;
    for (const [ls, ws] of spacings) {
      const r = tryPack(basePt, ls, ws);
      if (r.fits) { chosen = { ...r, fontPt: basePt, ls1: ls, ws1: ws, ls2: ls, ws2: ws }; break; }
    }
    if (!chosen) {
      for (let pt = basePt - 0.5; pt >= 7.5; pt -= 0.5) {
        const r = tryPack(pt, -0.02, -0.06);
        if (r.fits) { chosen = { ...r, fontPt: pt, ls1: -0.02, ws1: -0.06, ls2: -0.02, ws2: -0.06 }; break; }
      }
    }
    if (!chosen) {
      const r = tryPack(7.5, -0.035, -0.12);
      chosen = { ...r, fontPt: 7.5, ls1: -0.035, ws1: -0.12, ls2: -0.035, ws2: -0.12 };
    }

    // Gently stretch word-spacing on Line 1 if wrapped to 2 lines so NO empty gap sits before the Tk box
    if (chosen.l2 && chosen.l1.includes(' ')) {
      const gapMm = line1MaxMm - chosen.w1;
      if (gapMm > 1.2 && gapMm < 32) {
        const fontPx = chosen.fontPt * PT_TO_MM * REF_PX_MM;
        const spaces = (chosen.l1.match(/ /g) || []).length;
        const extraWsMm = Math.min(gapMm / spaces, 2.8);
        chosen.ws1 = Number((chosen.ws1 + (extraWsMm * REF_PX_MM) / fontPx).toFixed(4));
      }
    }
    return {
      line1: chosen.l1,
      line2: chosen.l2,
      fontPt: chosen.fontPt,
      ls1: chosen.ls1,
      ws1: chosen.ws1,
      ls2: chosen.ls2,
      ws2: chosen.ws2,
      weight,
      line1MaxMm,
      line2MaxMm
    };
  }

  /* ===== Deep Merge Calibration Helper ===== */
  function mergeCal(raw) {
    const c = JSON.parse(JSON.stringify(DEFAULT_CALIBRATION));
    if (!raw || typeof raw !== 'object' || Number(raw.calVersion) !== 5) return c;
    ['calVersion', 'chequeWidthMm', 'chequeHeightMm', 'globalOffsetX', 'globalOffsetY', 'globalTextSize', 'globalDateSize', 'globalFontFamily', 'globalBold', 'wrapPayeeWithStars', 'wrapWordsWithStars', 'activePrintType'].forEach(k => {
      if (raw[k] !== undefined) c[k] = raw[k];
    });
    if (raw.bankDetails && typeof raw.bankDetails === 'object') {
      const { logoDataUrl, ...rest } = raw.bankDetails;
      Object.assign(c.bankDetails, rest);
    }
    ['date', 'acPayee', 'payee', 'amountWordsLine1', 'amountWordsLine2', 'amountFigure'].forEach(k => {
      if (raw[k] && typeof raw[k] === 'object') Object.assign(c[k], raw[k]);
    });
    if (!Number.isFinite(Number(c.amountFigure.letterSpacingEm))) c.amountFigure.letterSpacingEm = -0.05;
    return c;
  }

  /* ===== Exact Shared Leaf Geometry (Used identically in Studio Preview AND Print!) ===== */
  const clamp = (n, lo, hi, fb) => Number.isFinite(Number(n)) ? Math.max(lo, Math.min(hi, Number(n))) : fb;
  const sizeLabel = (w, h) => {
    const rw = Number(w), rh = Number(h);
    if (Math.abs(rw - 190.5) < 0.6 && Math.abs(rh - 88.9) < 0.6) return '7.5" × 3.5" BD BACH Standard';
    if (Math.abs(rw - 203) < 0.6 && Math.abs(rh - 89) < 0.6) return '8" × 3.5" Leaf';
    return 'Custom Size';
  };
  const getTkBox = wMm => {
    const tkW = Math.round(57.0 * (wMm / 190.5) * 100) / 100; // Matches real ~57.0 mm (2.25") Tk box
    const tkLeftMm = Math.round(127.0 * (wMm / 190.5) * 100) / 100; // Exact 5.0" (127.0 mm) from left
    const rightMargin = Math.max(2, Number((wMm - tkLeftMm - tkW).toFixed(2))); // 6.5 mm right margin
    return { tkW, rightMargin, tkLeftMm, lineRightMm: tkLeftMm - 2.5 };
  };
  const QR_MOCK_SVG = (() => {
    const s = 11, cells = [];
    const finder = (ox, oy) => {
      cells.push(`<rect x="${ox}" y="${oy}" width="3" height="3" fill="#1e293b"/>`);
      cells.push(`<rect x="${ox + 0.5}" y="${oy + 0.5}" width="2" height="2" fill="none" stroke="#faf8ee" stroke-width="0.45"/>`);
    };
    finder(0, 0); finder(8, 0); finder(0, 8);
    const seed = [
      [4,0],[6,0],[5,1],[6,2],[4,3],[5,3],[7,3],
      [0,4],[2,4],[4,4],[6,4],[8,4],[10,4],[1,5],[3,5],[5,5],[7,5],[9,5],
      [0,6],[2,6],[4,6],[6,6],[7,6],[9,6],[10,6],[5,7],[8,7],[10,7],
      [4,8],[6,8],[8,8],[9,8],[5,9],[7,9],[10,9],[4,10],[6,10],[8,10],[10,10]
    ];
    seed.forEach(([x, y]) => cells.push(`<rect x="${x}" y="${y}" width="0.92" height="0.92" fill="#1e293b"/>`));
    return `<svg viewBox="0 0 ${s} ${s}" style="width:14.2mm;height:14.2mm;display:block" xmlns="http://www.w3.org/2000/svg">${cells.join('')}</svg>`;
  })();

  /* ===== Authentic Inline SVG MICR E-13B Font Renderer (Exact Real Cheque Glyph Shapes) ===== */
  const MICR_E13B = {
    '0': '<rect x="1.6" y="1" width="10.8" height="16" rx="1.6" fill="none" stroke="#0f172a" stroke-width="2.1"/>',
    '1': '<rect x="2.6" y="2" width="4.2" height="2.2" fill="#0f172a"/><rect x="5.4" y="2" width="2.6" height="12.5" fill="#0f172a"/><rect x="3.2" y="11" width="8.2" height="6" rx="0.6" fill="#0f172a"/>',
    '2': '<path d="M1.2 1.2h10.8v7.6H2.8v6.2h9.6" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="miter"/><rect x="0.8" y="13.8" width="11.6" height="3.2" rx="0.5" fill="#0f172a"/><rect x="10.0" y="1.0" width="2.8" height="3.2" rx="0.5" fill="#0f172a"/>',
    '3': '<rect x="1.0" y="1.0" width="11.2" height="2.2" fill="#0f172a"/><rect x="3.6" y="7.8" width="8.6" height="2.2" fill="#0f172a"/><rect x="1.0" y="14.8" width="11.2" height="2.2" fill="#0f172a"/><rect x="8.8" y="1.0" width="3.8" height="8.6" rx="0.5" fill="#0f172a"/><rect x="8.8" y="8.6" width="3.8" height="8.4" rx="0.5" fill="#0f172a"/>',
    '4': '<rect x="1.0" y="1.0" width="2.2" height="9.2" fill="#0f172a"/><rect x="1.0" y="8.6" width="12.0" height="2.2" fill="#0f172a"/><rect x="8.8" y="5.6" width="4.0" height="11.4" rx="0.5" fill="#0f172a"/>',
    '5': '<rect x="1.0" y="1.0" width="11.6" height="2.2" fill="#0f172a"/><rect x="1.0" y="1.0" width="2.2" height="8.4" fill="#0f172a"/><rect x="1.0" y="7.6" width="11.4" height="2.2" fill="#0f172a"/><rect x="10.2" y="7.6" width="2.2" height="9.4" fill="#0f172a"/><rect x="1.0" y="14.8" width="11.4" height="2.2" fill="#0f172a"/>',
    '6': '<rect x="1.2" y="1.0" width="2.2" height="16" fill="#0f172a"/><rect x="1.2" y="1.0" width="9.2" height="2.2" fill="#0f172a"/><rect x="1.2" y="9.2" width="11.6" height="2.1" fill="#0f172a"/><rect x="10.4" y="9.2" width="2.4" height="7.8" fill="#0f172a"/><rect x="1.2" y="14.8" width="11.6" height="2.2" fill="#0f172a"/>',
    '7': '<rect x="0.8" y="1.0" width="12.4" height="2.4" fill="#0f172a"/><rect x="0.8" y="1.0" width="2.2" height="4.0" fill="#0f172a"/><rect x="9.6" y="1.0" width="3.0" height="8.2" rx="0.4" fill="#0f172a"/><rect x="5.4" y="7.6" width="4.6" height="2.1" fill="#0f172a"/><rect x="5.2" y="7.6" width="2.5" height="9.4" fill="#0f172a"/>',
    '8': '<rect x="1.5" y="1.0" width="11.0" height="8.0" rx="1.2" fill="none" stroke="#0f172a" stroke-width="2.1"/><rect x="0.9" y="8.6" width="12.2" height="8.4" rx="1.2" fill="none" stroke="#0f172a" stroke-width="2.4"/>',
    '9': '<rect x="1.0" y="1.0" width="11.8" height="2.2" fill="#0f172a"/><rect x="1.0" y="1.0" width="2.3" height="8.2" fill="#0f172a"/><rect x="1.0" y="7.6" width="11.8" height="2.2" fill="#0f172a"/><rect x="8.8" y="1.0" width="4.0" height="16.0" rx="0.5" fill="#0f172a"/>',
    'C': '<rect x="1.0" y="2.8" width="2.0" height="13.2" fill="#0f172a"/><rect x="5.0" y="2.8" width="2.0" height="13.2" fill="#0f172a"/><rect x="9.0" y="1.8" width="4.8" height="6.2" rx="0.6" fill="#0f172a"/>',
    'A': '<rect x="1.6" y="2.0" width="2.3" height="14.8" fill="#0f172a"/><rect x="7.4" y="1.8" width="5.2" height="5.8" rx="0.6" fill="#0f172a"/><rect x="7.4" y="11.0" width="5.2" height="5.8" rx="0.6" fill="#0f172a"/>',
    ' ': ''
  };
  function micrSvgHtml(chqDigits, routing, acDigits, tc) {
    const seq = `C${chqDigits}C  ${routing}A  ${acDigits}C  ${tc}`;
    const cellW = 19.2;
    const totalW = Math.max(100, seq.length * cellW);
    const body = Array.from(seq).map((ch, idx) => {
      const g = MICR_E13B[ch] || '';
      return g ? `<g transform="translate(${(idx * cellW).toFixed(1)},0)">${g}</g>` : '';
    }).join('');
    // Real E-13B band sits ~3.0 mm tall across bottom of cheque leaf
    return `<svg viewBox="0 0 ${totalW.toFixed(1)} 18" style="height:3.0mm;width:auto;display:block" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }

  function leafBgHtml(cal, wMm, hMm, chequeNo) {
    const bank = cal.bankDetails || {};
    const { tkW, tkLeftMm, rightMargin, lineRightMm } = getTkBox(wMm);
    const lineRightGap = (wMm - lineRightMm).toFixed(2);
    const rawAcDigits = String(bank.accountNumber || '').replace(/[^0-9]/g, '');
    const acDigits = rawAcDigits === '00020210039973' ? '0020210039973' : rawAcDigits;
    const leafNo = chequeNo ? String(chequeNo) : 'D 1567386';
    const micrChq = String(leafNo).replace(/\D/g, '') || '1567386';
    // Warm cream guilloche background + full-color Trust Bank PLC logo + exact real leaf geometry:
    // DATE boxes: 8 × (5.6 × 7.6 mm), uniform pitch 6.3 mm (x = 134.3 .. 184.0 mm, y = 15.2 .. 22.8 mm)
    // 3 horizontal lines evenly spaced by 9.0 mm: Pay to 37.2 mm | Sum of Taka 46.2 mm | Line 2 55.2 mm
    // Tk box: x = 127.0 mm, y = 39.5 mm, w = 57.0 mm, h = 13.0 mm (clear 2.3 mm gap BELOW Pay to line!)
    return `<div class="chk-bg-leaf" style="position:absolute;inset:0;width:${wMm}mm;height:${hMm}mm;pointer-events:none;box-sizing:border-box;background-color:#faf8ee;background-image:radial-gradient(#c2c89b .75px,transparent .75px),radial-gradient(#d4dba7 .75px,#faf8ee .75px);background-size:4.2mm 4.2mm;background-position:0 0,2.1mm 2.1mm">
      <div style="position:absolute;left:8.2mm;top:4.8mm;display:flex;flex-direction:column;align-items:flex-start;max-width:65mm">
        <div style="display:flex;align-items:center;gap:2.6mm">
          <div style="width:13.6mm;height:13.6mm;border-radius:1.4mm;overflow:hidden;display:flex;align-items:center;justify-content:center;flex:none">
            <img src="${TBL_LOGO}" alt="Logo" style="width:100%;height:100%;object-fit:contain">
          </div>
          <div>
            <div style="font-size:14.5pt;font-weight:800;font-style:italic;color:#022c22;font-family:Arial,sans-serif;line-height:1.02;letter-spacing:-0.15mm;white-space:nowrap">${esc(bank.bankName)}</div>
            ${bank.bankNameBn ? `<div style="font-size:10.8pt;color:#064e3b;font-weight:700;font-style:italic;font-family:'Noto Sans Bengali',sans-serif;line-height:1.12;margin-top:0.35mm;white-space:nowrap">${esc(bank.bankNameBn)}</div>` : ''}
          </div>
        </div>
        <div style="font-size:6.3pt;font-weight:600;color:#111827;text-transform:uppercase;letter-spacing:0.08mm;line-height:1.15;margin-top:0.9mm;margin-left:3.6mm;font-family:Arial,sans-serif;white-space:nowrap">${esc(bank.branchName)}</div>
      </div>

      <div style="position:absolute;left:81mm;top:4.2mm;display:flex;flex-direction:column;align-items:center">
        ${QR_MOCK_SVG}
        <div style="font-family:Arial,sans-serif;font-size:10.2pt;font-weight:700;color:#111827;letter-spacing:0.12mm;margin-top:0.6mm;line-height:1">240275358</div>
      </div>

      <div style="position:absolute;right:21mm;top:5.0mm;display:flex;align-items:center;gap:2.6mm;font-family:Arial,sans-serif;color:#111827">
        <div style="font-size:5.4pt;line-height:1.1;font-weight:800;text-align:center">
          <div>TBL</div>
          <div style="border-top:0.3mm solid #111827;margin:0.35mm 0"></div>
          <div>CAD</div>
        </div>
        <div style="font-size:6.4pt;font-weight:800">NO.</div>
        <div style="font-size:14.8pt;font-weight:800;letter-spacing:0.25mm;line-height:1">${esc(leafNo)}</div>
      </div>

      <div style="position:absolute;right:${rightMargin}mm;top:15.2mm;display:flex;align-items:flex-start">
        <span style="font-size:7.6pt;font-weight:700;color:#111827;font-family:Arial,sans-serif;margin-right:2.1mm;margin-top:2.1mm">DATE</span>
        <div style="display:flex;flex-direction:column">
          <div style="display:flex;align-items:center;width:49.7mm">
            ${Array.from({ length: 8 }).map((_, i) => `<div style="width:5.6mm;height:7.6mm;border:0.25mm solid #334155;background:#fff;margin-right:${i === 7 ? '0' : '0.7mm'};box-sizing:border-box;flex:none"></div>`).join('')}
          </div>
          <div style="display:flex;align-items:center;width:49.7mm;margin-top:0.55mm">
            ${['D','D','M','M','Y','Y','Y','Y'].map((ch, i) => `<div style="width:5.6mm;text-align:center;font-size:6.2pt;font-weight:700;color:#111827;font-family:Arial,sans-serif;line-height:1;margin-right:${i === 7 ? '0' : '0.7mm'};flex:none">${ch}</div>`).join('')}
          </div>
        </div>
      </div>

      <div style="position:absolute;left:1.5mm;top:51mm;transform:rotate(-90deg);transform-origin:left top;font-size:2.6pt;font-weight:600;color:#334155;font-family:Arial,sans-serif;letter-spacing:0.08mm;white-space:nowrap">TECHNOMEDIA_S/C0901_09-2024</div>

      <div style="position:absolute;left:6.0mm;right:${rightMargin}mm;bottom:${(hMm - 37.2).toFixed(2)}mm;display:flex;align-items:flex-end">
        <span style="font-size:9.8pt;font-weight:500;color:#111827;font-family:Arial,sans-serif;line-height:0.86;white-space:nowrap;padding-right:0.7mm">Pay to</span>
        <div style="flex:1;border-bottom:0.26mm solid #334155"></div>
      </div>
      <div style="position:absolute;right:${rightMargin}mm;bottom:${(hMm - 36.2).toFixed(2)}mm;font-size:8.4pt;font-weight:600;color:#111827;font-family:Arial,sans-serif;line-height:1;white-space:nowrap">or bearer</div>

      <div style="position:absolute;left:6.0mm;right:${lineRightGap}mm;bottom:${(hMm - 46.2).toFixed(2)}mm;display:flex;align-items:flex-end">
        <span style="font-size:10pt;font-weight:500;color:#111827;font-family:Arial,sans-serif;line-height:0.86;white-space:nowrap;padding-right:0.6mm">The Sum of Taka</span>
        <div style="flex:1;border-bottom:0.26mm solid #334155"></div>
      </div>
      <div style="position:absolute;left:6.0mm;right:${lineRightGap}mm;top:55.2mm;border-bottom:0.26mm solid #334155"></div>

      <div style="position:absolute;left:${tkLeftMm}mm;top:39.5mm;width:${tkW}mm;height:13.0mm;border:0.32mm solid #1e293b;background:#fff;box-sizing:border-box">
        <span style="position:absolute;left:1.5mm;top:3.8mm;font-size:11.5pt;font-weight:700;color:#111827;font-family:Arial,sans-serif;line-height:1">Tk</span>
      </div>

      <div style="position:absolute;left:8.2mm;top:59.2mm;color:#111827;line-height:1.38">
        <div style="font-family:Arial,sans-serif;font-size:10.2pt;font-weight:700;letter-spacing:0.15mm">${esc(bank.accountNumber)}</div>
        <div style="font-family:Arial,sans-serif;font-size:10.4pt;font-weight:800;text-transform:uppercase;letter-spacing:0.08mm;margin-top:0.4mm">${esc(bank.accountName)}</div>
      </div>

      <div style="position:absolute;left:${tkLeftMm}mm;right:${rightMargin}mm;top:71.2mm;border-top:0.24mm solid #334155"></div>
      <div style="position:absolute;left:2.5mm;right:2.5mm;top:72.0mm;height:1.45mm;background:#9ca3af"></div>
      <div style="position:absolute;right:20mm;top:72.05mm;font-size:4.7pt;font-family:Arial,sans-serif;color:#0f172a;font-weight:800;letter-spacing:0.1mm;line-height:1">PLEASE SIGN ABOVE THIS LINE</div>

      <div style="position:absolute;left:14mm;right:${rightMargin}mm;top:79.4mm;display:flex;align-items:center">${micrSvgHtml(micrChq, '240275358', acDigits, '11')}</div>
    </div>`;
  }

  /* ===== Draft Persistence (Keep last work; empty by default or after Reset) ===== */
  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      return d && typeof d === 'object' ? d : null;
    } catch { return null; }
  }
  const _initDraft = loadDraft();
  const _emptyDigits = () => ['', '', '', '', '', '', '', ''];

  /* ===== Module State ===== */
  const CHK = {
    tab: 'editor',
    previewMode: 'full', // 'full' | 'print-only'
    showSettings: false,
    settingsTab: 'bank', // 'bank' | 'offsets' | 'positions'
    selectedKey: null,
    cal: mergeCal((() => { try { return JSON.parse(localStorage.getItem(CAL_KEY) || 'null'); } catch { return null; } })()),
    records: (() => {
      try {
        const s = JSON.parse(localStorage.getItem(REC_KEY) || 'null');
        if (Array.isArray(s)) return s;
      } catch { }
      return [];
    })(),
    digits: _initDraft && Array.isArray(_initDraft.digits) && _initDraft.digits.length === 8 ? _initDraft.digits.map(x => String(x || '').slice(-1)) : (_initDraft && _initDraft.date ? dateToBoxes(_initDraft.date) : _emptyDigits()),
    date: _initDraft && typeof _initDraft.date === 'string' ? _initDraft.date : '',
    payee: _initDraft && typeof _initDraft.payee === 'string' ? _initDraft.payee : '',
    rawAmount: _initDraft && typeof _initDraft.rawAmount === 'string' ? _initDraft.rawAmount : '',
    amountWords: _initDraft && typeof _initDraft.amountWords === 'string' ? _initDraft.amountWords : '',
    chequeNumber: _initDraft && typeof _initDraft.chequeNumber === 'string' ? _initDraft.chequeNumber : '',
    purpose: _initDraft && typeof _initDraft.purpose === 'string' ? _initDraft.purpose : '',
    isAcPayee: _initDraft && typeof _initDraft.isAcPayee === 'boolean' ? _initDraft.isAcPayee : true,
    showOptional: false,
    search: '',
    statusFilter: 'all',
    calSaveTimer: null,
    loadedFromServer: false
  };

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        date: CHK.date,
        digits: CHK.digits,
        payee: CHK.payee,
        rawAmount: CHK.rawAmount,
        amountWords: CHK.amountWords,
        chequeNumber: CHK.chequeNumber,
        purpose: CHK.purpose,
        isAcPayee: CHK.isAcPayee
      }));
    } catch { }
  }
  function clearDraft() {
    CHK.date = '';
    CHK.digits = _emptyDigits();
    CHK.payee = '';
    CHK.rawAmount = '';
    CHK.amountWords = '';
    CHK.chequeNumber = '';
    CHK.purpose = '';
    CHK.isAcPayee = true;
    try { localStorage.removeItem(DRAFT_KEY); } catch { }
  }

  function persistCal(immediate) {
    try { localStorage.setItem(CAL_KEY, JSON.stringify(CHK.cal)); } catch { }
    clearTimeout(CHK.calSaveTimer);
    const send = () => api('cheque-calibration', { method: 'PUT', body: CHK.cal }).catch(() => { });
    if (immediate) send();
    else CHK.calSaveTimer = setTimeout(send, 450);
  }
  function persistRecsLocal() {
    try { localStorage.setItem(REC_KEY, JSON.stringify(CHK.records)); } catch { }
  }
  async function syncFromServer() {
    try {
      const [srvCal, srvRecs] = await Promise.all([api('cheque-calibration'), api('cheques')]);
      if (srvCal && typeof srvCal === 'object' && srvCal.bankDetails) {
        CHK.cal = mergeCal(srvCal);
        try { localStorage.setItem(CAL_KEY, JSON.stringify(CHK.cal)); } catch { }
      }
      if (Array.isArray(srvRecs) && srvRecs.length) {
        CHK.records = srvRecs;
        persistRecsLocal();
      }
      CHK.loadedFromServer = true;
    } catch { }
  }

  const getFont = fam => FONT_CSS[fam || CHK.cal.globalFontFamily || 'serif'] || FONT_CSS.serif;
  const wrapPayee = () => {
    const p = CHK.payee || '';
    return CHK.cal.wrapPayeeWithStars && p ? `**${p}**` : p;
  };
  const wrapWords = () => {
    const w = CHK.amountWords || '';
    return CHK.cal.wrapWordsWithStars && w ? `**${w}**` : w;
  };

  function exportRecordsCSV() {
    if (!CHK.records.length) return toast(lang === 'bn' ? 'কোনো রেকর্ড নেই' : 'No records to export', 1);
    const headers = ['Date', 'Cheque No', 'Payee', 'Amount (BDT)', 'In Words', 'Status', 'Purpose', 'Account', 'Branch'];
    const rows = CHK.records.map(r => [
      r.date, r.chequeNumber, r.payee, r.amountFormatted, r.amountWords, r.status, r.purpose || '', r.accountName, r.branchName
    ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `CSD_Cheque_Register_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ===== 1:1 Print Output (Uses App's Native #printArea + window.print()) ===== */
  function buildPrintHtml(mode) {
    const cal = CHK.cal, bank = cal.bankDetails;
    const wMm = Number(cal.chequeWidthMm) || 190.5;
    const hMm = Number(cal.chequeHeightMm) || 88.9;
    const gx = Number(cal.globalOffsetX) || 0;
    const gy = Number(cal.globalOffsetY) || 0;
    const dBoxes = CHK.digits.slice(0, 8);
    const amtFmt = fmtBdCommas(CHK.rawAmount) || '0';
    const pText = wrapPayee();
    const wl = layoutWords2Lines(wrapWords(), cal);
    const wt = cal.globalBold === false ? '400' : '700';

    const voucherBg = mode === 'full-voucher' ? leafBgHtml(cal, wMm, hMm, CHK.chequeNumber) : '';

    const gridBg = mode === 'test-grid' ? `
      <div style="position:absolute;inset:0;pointer-events:none">
        <div style="position:absolute;top:1.5mm;left:3mm;font-size:6.5pt;font-family:monospace;color:#475569">${esc(bank.accountName)} · Alignment Test (${wMm}mm × ${hMm}mm)</div>
        ${Array.from({ length: Math.floor(hMm / 10) }).map((_, i) => `<div style="position:absolute;top:${(i + 1) * 10}mm;left:0;right:0;border-bottom:0.25mm solid #94a3b8;font-size:5.5pt;color:#64748b;padding-left:1mm">${(i + 1) * 10}mm</div>`).join('')}
        ${Array.from({ length: Math.floor(wMm / 10) }).map((_, i) => `<div style="position:absolute;left:${(i + 1) * 10}mm;top:0;bottom:0;border-right:0.25mm solid #94a3b8;font-size:5.5pt;color:#64748b;padding-top:1mm">${(i + 1) * 10}mm</div>`).join('')}
      </div>` : '';

    const dateExtraGap = cal.date.uniformGap === false ? 1.4 : 0;
    const dHtml = cal.date.enabled ? `<div class="chk-pr-el" style="left:${cal.date.x + gx}mm;top:${cal.date.y + gy}mm;display:flex;align-items:center">${dBoxes.map((dg, i) => `<span style="display:inline-block;width:${cal.date.digitSpacingMm}mm;margin-right:${(i === 1 || i === 3) && dateExtraGap ? dateExtraGap + 'mm' : '0'};text-align:center;font-size:${cal.date.fontSize}pt;font-family:${getFont(cal.date.fontFamily)};font-weight:${wt};line-height:1;color:#000">${esc(dg)}</span>`).join('')}</div>` : '';

    const acHtml = (CHK.isAcPayee && cal.acPayee.enabled) ? `<div class="chk-pr-el" style="left:${cal.acPayee.x + gx}mm;top:${cal.acPayee.y + gy}mm;transform-origin:top left;transform:rotate(${cal.acPayee.orientation === 'diagonal' ? -25 : 0}deg);font-size:${cal.acPayee.fontSize}pt;font-family:${getFont('mono')};font-weight:700;color:#000;border-top:0.5mm solid #000;border-bottom:0.5mm solid #000;padding:0.8mm 2mm;line-height:1;white-space:nowrap">// A/C PAYEE ONLY //</div>` : '';

    const pyHtml = (cal.payee.enabled && pText) ? `<div class="chk-pr-el" style="left:${cal.payee.x + gx}mm;top:${cal.payee.y + gy}mm;font-size:${cal.payee.fontSize}pt;font-weight:${wt};font-family:${getFont(cal.payee.fontFamily)}">${esc(pText)}</div>` : '';
    const w1Html = (cal.amountWordsLine1.enabled && wl.line1) ? `<div class="chk-pr-el" style="left:${cal.amountWordsLine1.x + gx}mm;top:${cal.amountWordsLine1.y + gy}mm;font-size:${wl.fontPt}pt;font-weight:${wt};letter-spacing:${wl.ls1}em;word-spacing:${wl.ws1}em;font-family:${getFont(cal.amountWordsLine1.fontFamily)}">${esc(wl.line1)}</div>` : '';
    const w2Html = (cal.amountWordsLine2.enabled && wl.line2) ? `<div class="chk-pr-el" style="left:${cal.amountWordsLine2.x + gx}mm;top:${cal.amountWordsLine2.y + gy}mm;font-size:${wl.fontPt}pt;font-weight:${wt};letter-spacing:${wl.ls2}em;word-spacing:${wl.ws2}em;font-family:${getFont(cal.amountWordsLine2.fontFamily)}">${esc(wl.line2)}</div>` : '';
    const amtLs = Number.isFinite(Number(cal.amountFigure.letterSpacingEm)) ? Number(cal.amountFigure.letterSpacingEm) : -0.05;
    const amtHtml = (cal.amountFigure.enabled && CHK.rawAmount) ? `<div class="chk-pr-el" style="left:${cal.amountFigure.x + gx}mm;top:${cal.amountFigure.y + gy}mm;font-size:${cal.amountFigure.fontSize}pt;font-weight:${wt};letter-spacing:${amtLs}em;font-variant-numeric:tabular-nums;font-family:${getFont(cal.amountFigure.fontFamily)}">=${esc(amtFmt)}=</div>` : '';

    return `<div class="chk-print-leaf" style="width:${wMm}mm;height:${hMm}mm;background:${mode === 'full-voucher' ? '#faf8ee' : '#fff'};border:${mode === 'test-grid' ? '0.4mm solid #000' : 'none'}">${voucherBg}${gridBg}${dHtml}${acHtml}${pyHtml}${w1Html}${w2Html}${amtHtml}</div>`;
  }

  function triggerPrint(mode, saveRec) {
    const cal = CHK.cal;
    const wMm = Number(cal.chequeWidthMm) || 190.5;
    const hMm = Number(cal.chequeHeightMm) || 88.9;

    if (saveRec) {
      const num = parseFloat(String(CHK.rawAmount || '').replace(/,/g, '')) || 0;
      const rec = {
        id: 'chk-' + Date.now(),
        chequeNumber: CHK.chequeNumber || `${cal.bankDetails.chequePrefix || 'TBL'}-${Math.floor(100000 + Math.random() * 900000)}`,
        date: CHK.date,
        payee: wrapPayee(),
        amount: num,
        rawAmount: CHK.rawAmount,
        amountFormatted: fmtBdCommas(CHK.rawAmount) || '0',
        amountWords: wrapWords(),
        accountName: cal.bankDetails.accountName,
        bankName: cal.bankDetails.bankName,
        branchName: cal.bankDetails.branchName,
        purpose: CHK.purpose || 'Cheque Disbursement',
        status: 'Issued',
        createdAt: new Date().toISOString(),
        isAcPayee: CHK.isAcPayee
      };
      CHK.records.unshift(rec);
      persistRecsLocal();
      api('cheques', { method: 'POST', body: rec }).then(saved => {
        if (saved && saved.id) { rec.id = saved.id; persistRecsLocal(); }
      }).catch(() => { });
    }

    const leafHtml = buildPrintHtml(mode);
    const title = `Cheque - ${CHK.payee || cal.bankDetails.accountName}`;
    const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();

    // Inside iframe -> open full standalone preview tab via proven /api/print-view-form route
    if (inFrame) {
      const f = document.createElement('form');
      f.method = 'POST'; f.action = '/api/print-view-form'; f.target = '_blank'; f.style.display = 'none';
      const add = (n, val) => { const inp = document.createElement('input'); inp.type = 'hidden'; inp.name = n; inp.value = val; f.appendChild(inp); };
      add('mode', 'cheque'); add('token', getToken()); add('html', leafHtml); add('wMm', String(wMm)); add('hMm', String(hMm)); add('title', title); add('lang', lang);
      document.body.appendChild(f); f.submit(); f.remove();
      return;
    }

    // Outside iframe -> mount full-screen in-app Print Preview overlay with toolbar!
    const pa = $('#printArea'), ps = $('#pageStyle');
    if (!pa || !ps) return toast('Print container missing', 1);
    const isBn = lang === 'bn';
    let curMode = mode;
    let curPaper = 'leaf';
    pa.classList.add('pp-active');
    const setPageRule = () => {
      const hideBar = '.no-pr,.chk-pp-bar{display:none!important}.chk-pp-shell{height:auto!important;display:block!important;background:#fff!important}.chk-pp-stage{padding:0!important;margin:0!important;display:block!important;overflow:visible!important}.chk-pp-sheet{box-shadow:none!important;border:0!important;margin:0!important}';
      if (curPaper === 'a4-tl' || curPaper === 'a4-center') {
        ps.textContent = `@page{size:A4 portrait;margin:0mm!important}@media print{html,body{margin:0!important;padding:0!important;background:#fff!important}#printArea{margin:0!important;padding:0!important;position:static!important;overflow:visible!important;background:#fff!important}${hideBar}}`;
      } else if (curPaper === 'a4l-center') {
        ps.textContent = `@page{size:A4 landscape;margin:0mm!important}@media print{html,body{margin:0!important;padding:0!important;background:#fff!important}#printArea{margin:0!important;padding:0!important;position:static!important;overflow:visible!important;background:#fff!important}${hideBar}}`;
      } else {
        ps.textContent = `@page{size:${wMm}mm ${hMm}mm;margin:0mm!important}@media print{html,body{margin:0!important;padding:0!important;width:${wMm}mm!important;height:${hMm}mm!important;overflow:hidden!important;background:#fff!important}#printArea{margin:0!important;padding:0!important;position:static!important;overflow:hidden!important;background:#fff!important}${hideBar}}`;
      }
    };
    setPageRule();
    pa.innerHTML = `<div class="chk-pp-shell">
      <div class="chk-pp-bar no-pr">
        <b>${esc(title)}</b>
        <div class="chk-pp-grp">
          <label>${isBn ? 'মোড:' : 'Mode:'}</label>
          <select id="cppMode">
            <option value="physical-leaf" ${curMode === 'physical-leaf' ? 'selected' : ''}>${isBn ? 'আসল চেক পাতা (শুধু লেখা)' : 'Real Cheque Leaf (Text Only)'}</option>
            <option value="full-voucher" ${curMode === 'full-voucher' ? 'selected' : ''}>${isBn ? 'সম্পূর্ণ চেক (ভাউচার কপি)' : 'Full Cheque (Voucher Copy)'}</option>
            <option value="test-grid" ${curMode === 'test-grid' ? 'selected' : ''}>${isBn ? 'টেস্ট গ্রিড' : 'Test Alignment Grid'}</option>
          </select>
        </div>
        <div class="chk-pp-grp">
          <label>${isBn ? 'পেপার:' : 'Paper:'}</label>
          <select id="cppSize">
            <option value="leaf">${isBn ? `চেক পাতা (${wMm}×${hMm} mm)` : `Cheque (${wMm}×${hMm} mm)`}</option>
            <option value="a4-tl">${isBn ? 'A4 পোর্ট্রেট — বামে (1:1)' : 'A4 Portrait — Top-Left'}</option>
            <option value="a4-center">${isBn ? 'A4 পোর্ট্রেট — মাঝখানে (Center)' : 'A4 Portrait — Top-Center'}</option>
            <option value="a4l-center">${isBn ? 'A4 ল্যান্ডস্কেপ — মাঝখানে (Center)' : 'A4 Landscape — Top-Center'}</option>
          </select>
        </div>
        <div class="chk-pp-grp"><label>X (mm):</label><input type="number" step="0.5" id="cppOx" value="0"></div>
        <div class="chk-pp-grp"><label>Y (mm):</label><input type="number" step="0.5" id="cppOy" value="0"></div>
        <button type="button" class="btn pri sm" id="cppPrint" style="margin-left:auto">${isBn ? 'প্রিন্ট করুন' : 'Print Now'}</button>
        <button type="button" class="btn sm" id="cppClose">${isBn ? 'বন্ধ করুন' : 'Close'}</button>
      </div>
      <div class="chk-pp-stage">
        <div class="chk-pp-sheet leaf" id="cppSheet" style="width:${wMm}mm;height:${hMm}mm">
          <div id="cppLeaf">${leafHtml}</div>
        </div>
      </div>
    </div>`;
    const sheet = $('#cppSheet', pa), leafWrap = $('#cppLeaf', pa);
    const applyOff = () => {
      const x = Number($('#cppOx', pa).value) || 0, y = Number($('#cppOy', pa).value) || 0;
      const baseX = curPaper === 'a4-center' ? Math.max(0, (210 - wMm) / 2)
        : curPaper === 'a4l-center' ? Math.max(0, (297 - wMm) / 2) : 0;
      leafWrap.style.transform = `translate(${baseX + x}mm,${y}mm)`;
    };
    $('#cppMode', pa).onchange = e => { curMode = e.target.value; leafWrap.innerHTML = buildPrintHtml(curMode); };
    $('#cppSize', pa).onchange = e => {
      curPaper = e.target.value;
      if (curPaper === 'a4-tl' || curPaper === 'a4-center') { sheet.style.width = '210mm'; sheet.style.height = '297mm'; }
      else if (curPaper === 'a4l-center') { sheet.style.width = '297mm'; sheet.style.height = '210mm'; }
      else { sheet.style.width = wMm + 'mm'; sheet.style.height = hMm + 'mm'; }
      setPageRule();
      applyOff();
    };
    $('#cppOx', pa).oninput = applyOff;
    $('#cppOy', pa).oninput = applyOff;
    const runPrint = () => {
      const imgs = $$('#cppLeaf img', pa);
      const waitImgs = Promise.all(imgs.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
      const waitFonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      Promise.all([waitImgs, waitFonts]).then(() => setTimeout(() => window.print(), 120));
    };
    $('#cppPrint', pa).onclick = runPrint;
    $('#cppClose', pa).onclick = () => { pa.classList.remove('pp-active'); pa.innerHTML = ''; };
    runPrint();
  }

  /* ===== Live Preview DOM Patchers (Exact True mm/pt Units — 100% Identical to Print!) ===== */
  function patchPreviewCanvas(root) {
    const canvas = $('#chkCanvas', root);
    const leafBox = $('#chkLeafBox', root);
    if (!canvas || !leafBox) return;
    const cal = CHK.cal;
    const wMm = Number(cal.chequeWidthMm) || 190.5;
    const hMm = Number(cal.chequeHeightMm) || 88.9;
    const rect = canvas.getBoundingClientRect();

    // Keep exact true millimeter box scaled uniformly to fit preview width
    leafBox.style.width = wMm + 'mm';
    leafBox.style.height = hMm + 'mm';
    const natW = leafBox.offsetWidth || (wMm * 96 / 25.4);
    const scale = rect.width > 0 && natW > 0 ? (rect.width / natW) : 1;
    leafBox.style.transform = `scale(${scale})`;

    // Sync voucher background when bank details, size, or cheque no changes
    const bgWrap = $('#chkLeafBgWrap', leafBox);
    if (bgWrap && CHK.previewMode !== 'print-only') {
      const b = cal.bankDetails || {};
      const sig = `${wMm}|${hMm}|${b.bankName}|${b.bankNameBn}|${b.branchName}|${b.accountName}|${b.accountNumber}|${b.signatoryTitle}|${CHK.chequeNumber}`;
      if (bgWrap.dataset.sig !== sig) {
        bgWrap.dataset.sig = sig;
        bgWrap.innerHTML = leafBgHtml(cal, wMm, hMm, CHK.chequeNumber);
      }
    }

    const wt = cal.globalBold === false ? '400' : '700';

    // 1. Date (EXACT same mm/pt CSS as buildPrintHtml!)
    const dEl = $('[data-cel="date"]', leafBox);
    if (dEl) {
      dEl.style.display = cal.date.enabled ? 'flex' : 'none';
      dEl.style.left = cal.date.x + 'mm';
      dEl.style.top = cal.date.y + 'mm';
      const spans = dEl.querySelectorAll('span');
      const dFont = getFont(cal.date.fontFamily);
      const dateExtraGap = cal.date.uniformGap === false ? 1.4 : 0;
      spans.forEach((sp, i) => {
        sp.textContent = CHK.digits[i] || '·';
        sp.style.fontSize = cal.date.fontSize + 'pt';
        sp.style.fontWeight = wt;
        sp.style.width = cal.date.digitSpacingMm + 'mm';
        sp.style.marginRight = ((i === 1 || i === 3) && dateExtraGap) ? dateExtraGap + 'mm' : '0';
        sp.style.fontFamily = dFont;
        sp.style.lineHeight = '1';
      });
    }

    // 2. A/C Payee
    const acEl = $('[data-cel="acPayee"]', leafBox);
    if (acEl) {
      acEl.style.display = (CHK.isAcPayee && cal.acPayee.enabled) ? 'block' : 'none';
      acEl.style.left = cal.acPayee.x + 'mm';
      acEl.style.top = cal.acPayee.y + 'mm';
      acEl.style.transformOrigin = 'top left';
      acEl.style.transform = `rotate(${cal.acPayee.orientation === 'diagonal' ? -25 : 0}deg)`;
      acEl.style.fontSize = cal.acPayee.fontSize + 'pt';
      acEl.style.padding = '0.8mm 2mm';
      acEl.style.borderTopWidth = '0.5mm';
      acEl.style.borderBottomWidth = '0.5mm';
    }

    // 3. Payee
    const pyEl = $('[data-cel="payee"]', leafBox);
    if (pyEl) {
      pyEl.style.display = cal.payee.enabled ? 'block' : 'none';
      pyEl.style.left = cal.payee.x + 'mm';
      pyEl.style.top = cal.payee.y + 'mm';
      pyEl.style.fontSize = cal.payee.fontSize + 'pt';
      pyEl.style.fontWeight = wt;
      pyEl.style.fontFamily = getFont(cal.payee.fontFamily);
      pyEl.textContent = wrapPayee();
    }

    // 4 & 5. Amount Words Line 1 & Line 2
    const wl = layoutWords2Lines(wrapWords(), cal);
    const w1El = $('[data-cel="amountWordsLine1"]', leafBox);
    if (w1El) {
      w1El.style.display = (cal.amountWordsLine1.enabled && wl.line1) ? 'block' : 'none';
      w1El.style.left = cal.amountWordsLine1.x + 'mm';
      w1El.style.top = cal.amountWordsLine1.y + 'mm';
      w1El.style.fontSize = wl.fontPt + 'pt';
      w1El.style.fontWeight = wt;
      w1El.style.letterSpacing = wl.ls1 + 'em';
      w1El.style.wordSpacing = wl.ws1 + 'em';
      w1El.style.fontFamily = getFont(cal.amountWordsLine1.fontFamily);
      w1El.textContent = wl.line1;
    }
    const w2El = $('[data-cel="amountWordsLine2"]', leafBox);
    if (w2El) {
      w2El.style.display = (cal.amountWordsLine2.enabled && wl.line2) ? 'block' : 'none';
      w2El.style.left = cal.amountWordsLine2.x + 'mm';
      w2El.style.top = cal.amountWordsLine2.y + 'mm';
      w2El.style.fontSize = wl.fontPt + 'pt';
      w2El.style.fontWeight = wt;
      w2El.style.letterSpacing = wl.ls2 + 'em';
      w2El.style.wordSpacing = wl.ws2 + 'em';
      w2El.style.fontFamily = getFont(cal.amountWordsLine2.fontFamily);
      w2El.textContent = wl.line2;
    }

    // 6. Amount Figure
    const amtEl = $('[data-cel="amountFigure"]', leafBox);
    const amtLs = Number.isFinite(Number(cal.amountFigure.letterSpacingEm)) ? Number(cal.amountFigure.letterSpacingEm) : -0.05;
    if (amtEl) {
      amtEl.style.display = cal.amountFigure.enabled ? 'block' : 'none';
      amtEl.style.left = cal.amountFigure.x + 'mm';
      amtEl.style.top = cal.amountFigure.y + 'mm';
      amtEl.style.fontSize = cal.amountFigure.fontSize + 'pt';
      amtEl.style.fontWeight = wt;
      amtEl.style.letterSpacing = amtLs + 'em';
      amtEl.style.fontVariantNumeric = 'tabular-nums';
      amtEl.style.fontFamily = getFont(cal.amountFigure.fontFamily);
      amtEl.textContent = CHK.rawAmount ? `=${fmtBdCommas(CHK.rawAmount)}=` : '';
    }

    // Update subtle coordinate status bar (outside canvas)
    const coordEl = $('#chkCoordStat', root);
    if (coordEl) {
      if (CHK.selectedKey && cal[CHK.selectedKey]) {
        const el = cal[CHK.selectedKey];
        coordEl.textContent = `${CHK.selectedKey}: X=${Number(el.x).toFixed(1)}mm, Y=${Number(el.y).toFixed(1)}mm`;
      } else {
        coordEl.textContent = '';
      }
    }
    const sizeStat = $('#chkSizeStat', root);
    if (sizeStat) {
      const bLbl = cal.globalBold === false ? 'Normal' : 'Bold';
      const autoNote = wl.fontPt < (Number(cal.amountWordsLine1.fontSize) || 13) ? ` (Words auto: ${wl.fontPt}pt)` : '';
      sizeStat.textContent = `A/C: ${cal.bankDetails.accountName}  |  Text: ${cal.payee.fontSize}pt ${bLbl}${autoNote} · Date: ${cal.date.fontSize}pt · Amt: ${cal.amountFigure.fontSize}pt · Date Gap: ${Number(cal.date.digitSpacingMm).toFixed(1)}mm · Amt Gap: ${amtLs.toFixed(2)}em`;
    }
  }

  /* ===== Settings Panel Renderer ===== */
  function settingsHtml() {
    const cal = CHK.cal, bank = cal.bankDetails, st = CHK.settingsTab;
    const coordRow = (key, label) => {
      const o = cal[key];
      return `<tr>
        <td><b>${esc(label)}</b></td>
        <td><input type="number" step="0.5" data-ck="${key}" data-cf="x" value="${o.x}"></td>
        <td><input type="number" step="0.5" data-ck="${key}" data-cf="y" value="${o.y}"></td>
        <td><input type="number" step="0.5" data-ck="${key}" data-cf="fontSize" value="${o.fontSize}"></td>
        <td style="text-align:center"><input type="checkbox" data-ck="${key}" data-cf="enabled" ${o.enabled ? 'checked' : ''}></td>
      </tr>`;
    };
    return `<div class="card chk-settings">
      <div class="chk-set-hd">
        <div>
          <h3>${lang === 'bn' ? 'সেটিংস ও অ্যালাইনমেন্ট ক্যালিব্রেশন' : 'Settings & Alignment Calibration'}</h3>
          <small class="muted">${lang === 'bn' ? 'ব্যাংক বিবরণ ও প্রিন্টের মাপ (mm) পরিবর্তন করুন' : 'Customize bank details, account titles, and print coordinates.'}</small>
        </div>
        <div class="chk-set-acts">
          <button type="button" class="btn sm" id="chkExpJson">Export</button>
          <button type="button" class="btn sm" id="chkImpJson">Import</button>
          <input type="file" id="chkImpFile" accept=".json" hidden>
          <button type="button" class="btn sm bad" id="chkResetCal">Reset</button>
          <button type="button" class="btn sm" id="chkCloseSet">✕</button>
        </div>
      </div>
      <div class="tabs" style="margin:10px 0 12px">
        <button type="button" data-stab="bank" class="${st === 'bank' ? 'on' : ''}">${lang === 'bn' ? 'ব্যাংক ও একাউন্ট' : 'Bank & Account'}</button>
        <button type="button" data-stab="offsets" class="${st === 'offsets' ? 'on' : ''}">${lang === 'bn' ? 'অফসেট ও পেপার সাইজ' : 'Offsets & Size'}</button>
        <button type="button" data-stab="positions" class="${st === 'positions' ? 'on' : ''}">${lang === 'bn' ? 'কোঅর্ডিনেট (mm)' : 'Coordinates (mm)'}</button>
      </div>
      ${st === 'bank' ? `<div class="chk-grid2">
        <div><label>A/C Holder Name</label><input data-bk="accountName" value="${esc(bank.accountName)}"></div>
        <div><label>Bank Branch Name</label><input data-bk="branchName" value="${esc(bank.branchName)}"></div>
        <div><label>Account Number</label><input data-bk="accountNumber" value="${esc(bank.accountNumber)}"></div>
        <div><label>Signatory Title</label><input data-bk="signatoryTitle" value="${esc(bank.signatoryTitle)}"></div>
        <div><label>Bank Name (EN)</label><input data-bk="bankName" value="${esc(bank.bankName)}"></div>
        <div><label>Bank Name (বাংলা)</label><input data-bk="bankNameBn" value="${esc(bank.bankNameBn || '')}"></div>
        <div><label>Cheque Prefix / Code</label><input data-bk="chequePrefix" value="${esc(bank.chequePrefix)}"></div>
      </div>` : ''}
      ${st === 'offsets' ? `<div class="chk-grid4">
        <div><label>Global X Offset (mm)</label><input type="number" step="0.5" data-rt="globalOffsetX" value="${cal.globalOffsetX}"></div>
        <div><label>Global Y Offset (mm)</label><input type="number" step="0.5" data-rt="globalOffsetY" value="${cal.globalOffsetY}"></div>
        <div><label>Cheque Width (mm)</label><input type="number" step="1" data-rt="chequeWidthMm" value="${cal.chequeWidthMm}"></div>
        <div><label>Cheque Height (mm)</label><input type="number" step="1" data-rt="chequeHeightMm" value="${cal.chequeHeightMm}"></div>
      </div>` : ''}
      ${st === 'positions' ? `<div class="tw"><table class="chk-coord-tbl">
        <thead><tr><th>Element</th><th>X (mm)</th><th>Y (mm)</th><th>Font (pt)</th><th>Active</th></tr></thead>
        <tbody>
          ${coordRow('date', 'Date Digits')}
          ${coordRow('payee', 'Pay To')}
          ${coordRow('amountWordsLine1', 'Amount Words Line 1')}
          ${coordRow('amountWordsLine2', 'Amount Words Line 2')}
          ${coordRow('amountFigure', 'Amount Figures')}
          ${coordRow('acPayee', 'A/C Payee Stamp')}
        </tbody>
      </table></div>` : ''}
    </div>`;
  }

  /* ===== Register Tab Renderer ===== */
  function registerHtml() {
    const q = CHK.search.trim().toLowerCase();
    const list = CHK.records.filter(r => {
      const mQ = !q || String(r.payee || '').toLowerCase().includes(q) || String(r.chequeNumber || '').toLowerCase().includes(q) || String(r.purpose || '').toLowerCase().includes(q);
      const mS = CHK.statusFilter === 'all' || r.status === CHK.statusFilter;
      return mQ && mS;
    });
    const totAmt = CHK.records.filter(r => r.status !== 'Void').reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const issued = CHK.records.filter(r => r.status === 'Issued').length;
    const cleared = CHK.records.filter(r => r.status === 'Cleared').length;
    return `<div class="card chk-reg">
      <div class="chk-reg-hd">
        <div>
          <h3>${esc(CHK.cal.bankDetails.accountName)} — ${lang === 'bn' ? 'চেক রেজিস্টার' : 'Cheque Register & Voucher Book'}</h3>
          <small class="muted">${esc(CHK.cal.bankDetails.bankName)} · ${esc(CHK.cal.bankDetails.branchName)}</small>
        </div>
        <div class="fit" style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn sm" id="chkExpCsv">Export CSV</button>
          <button type="button" class="btn sm pri" id="chkNewBtn">+ ${lang === 'bn' ? 'নতুন চেক' : 'New Cheque'}</button>
        </div>
      </div>
      <div class="kpis" style="margin:14px 0">
        <div class="kpi" style="--c:#0f5132"><small>${lang === 'bn' ? 'মোট ইস্যু (BDT)' : 'Total Disbursed'}</small><b>৳ ${esc(fmtBdCommas(totAmt, false) || '0')}</b></div>
        <div class="kpi" style="--c:#d97706"><small>${lang === 'bn' ? 'ইস্যুকৃত চেক' : 'Issued Cheques'}</small><b>${issued}</b></div>
        <div class="kpi" style="--c:#16a34a"><small>${lang === 'bn' ? 'ক্লিয়ারকৃত চেক' : 'Cleared Cheques'}</small><b>${cleared}</b></div>
      </div>
      <div class="row" style="margin-bottom:12px;align-items:center">
        <div><input id="chkSearch" placeholder="${lang === 'bn' ? 'নাম, চেক নং খুঁজুন…' : 'Search payee, cheque no…'}" value="${esc(CHK.search)}" style="max-width:300px"></div>
        <div class="fit seg">${['all', 'Issued', 'Cleared', 'Void'].map(st => `<button type="button" data-rst="${st}" class="${CHK.statusFilter === st ? 'on' : ''}">${st === 'all' ? 'All' : st}</button>`).join('')}</div>
      </div>
      <div class="tw"><table>
        <thead><tr><th>Date</th><th>Cheque No</th><th>Payee</th><th>Amount (BDT)</th><th>Purpose</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${list.length ? list.map(r => `<tr>
            <td>${esc(r.date)}</td>
            <td><b>${esc(r.chequeNumber || '—')}</b></td>
            <td>${esc(r.payee)}</td>
            <td class="n"><b>৳ ${esc(r.amountFormatted || fmtBdCommas(r.amount, false) || '0')}</b></td>
            <td>${esc(r.purpose || '—')}</td>
            <td><select data-rsel="${esc(r.id)}" class="chk-st-${esc(r.status)}">
              <option value="Issued" ${r.status === 'Issued' ? 'selected' : ''}>Issued</option>
              <option value="Cleared" ${r.status === 'Cleared' ? 'selected' : ''}>Cleared</option>
              <option value="Void" ${r.status === 'Void' ? 'selected' : ''}>Void</option>
            </select></td>
            <td>
              <button type="button" class="btn sm" data-rload="${esc(r.id)}">Load</button>
              <button type="button" class="btn sm bad" data-rdel="${esc(r.id)}">${t('del')}</button>
            </td>
          </tr>`).join('') : `<tr><td colspan="7" style="text-align:center;padding:24px" class="muted">${lang === 'bn' ? 'কোনো চেক রেকর্ড নেই' : 'No cheque records found.'}</td></tr>`}
        </tbody>
      </table></div>
    </div>`;
  }

  /* ===== Main Page Render ===== */
  async function pgCheque(target) {
    const v = target || $('#viewIn') || $('#view');
    if (!CHK.loadedFromServer) {
      await syncFromServer();
    }
    const cal = CHK.cal, bank = cal.bankDetails;
    const render = () => {
      v.innerHTML = `<div class="chk-wrap">
        <div class="chk-top card">
          <div class="chk-brand">
            <img src="${TBL_LOGO}" alt="Logo" class="chk-logo">
            <div>
              <b>CSD Check Printer</b>
              <small>${esc(bank.bankName)} · A/C: <span class="chk-ac">${esc(bank.accountName)}</span></small>
            </div>
          </div>
          <div class="seg chk-tabs">
            <button type="button" data-ctab="editor" class="${CHK.tab === 'editor' ? 'on' : ''}">${lang === 'bn' ? 'স্টুডিও' : 'Studio'}</button>
            <button type="button" data-ctab="register" class="${CHK.tab === 'register' ? 'on' : ''}">${lang === 'bn' ? 'রেজিস্টার' : 'Register'}</button>
          </div>
          <div class="chk-acts">
            ${CHK.tab === 'editor' ? `<button type="button" class="btn sm danger" id="chkResetDraft">${lang === 'bn' ? 'রিসেট' : 'Reset'}</button>` : ''}
            <button type="button" class="btn sm ${CHK.showSettings ? 'on' : ''}" id="chkToggleSet">${lang === 'bn' ? 'সেটিংস' : 'Settings'}</button>
            <button type="button" class="btn sm" id="chkTestPrint">${lang === 'bn' ? 'টেস্ট শিট' : 'Test Sheet'}</button>
            <button type="button" class="btn sm pri" id="chkDoPrint">${lang === 'bn' ? 'চেক প্রিন্ট' : 'Print Cheque'}</button>
          </div>
        </div>

        ${CHK.tab === 'register' ? registerHtml() : `<div class="chk-grid">
          <div class="chk-left">
            <div class="card chk-form">
              <div class="chk-date-box">
                <div class="chk-row-between">
                  <label class="chk-lbl">${lang === 'bn' ? 'চেকের তারিখ (Date)' : 'Cheque Date'}</label>
                  <div class="chk-date-links">
                    <button type="button" id="chkCalBtn">${lang === 'bn' ? 'ক্যালেন্ডার' : 'Calendar'}</button>
                    <span>·</span>
                    <button type="button" id="chkTodayBtn">${t('today')}</button>
                    <input type="date" id="chkDatePick" value="${esc(CHK.date)}" style="position:absolute;opacity:0;width:1px;height:1px;pointer-events:none">
                  </div>
                </div>
                <div class="chk-digits-row" id="chkDigitsRow">
                  ${CHK.digits.map((dg, i) => `<input type="text" inputmode="numeric" maxlength="1" data-di="${i}" value="${esc(dg)}" placeholder="${i < 2 ? 'D' : i < 4 ? 'M' : 'Y'}" autocomplete="off">${i === 1 || i === 3 ? '<span class="chk-dash">-</span>' : ''}`).join('')}
                  <span class="chk-dmy">DD-MM-YYYY</span>
                </div>
                <div class="chk-gap-row">
                  <span>${lang === 'bn' ? 'তারিখের ফাঁকা (Gap):' : 'Date Box Spacing (Gap):'}</span>
                  <div class="chk-gap-ctl">
                    <button type="button" id="chkGapMin">-</button>
                    <input type="range" id="chkGapRange" min="4" max="8.5" step="0.1" value="${cal.date.digitSpacingMm}">
                    <button type="button" id="chkGapPlus">+</button>
                    <b id="chkGapVal">${Number(cal.date.digitSpacingMm).toFixed(1)}mm</b>
                  </div>
                </div>
              </div>

              <div class="chk-field">
                <div class="chk-row-between">
                  <label class="chk-lbl">Pay To (Payee Name)</label>
                  <label class="chk-star-lbl"><input type="checkbox" id="chkWrapPayee" ${cal.wrapPayeeWithStars ? 'checked' : ''}> Wrap with **</label>
                </div>
                <input type="text" id="chkPayee" value="${esc(CHK.payee)}" placeholder="e.g. WO Md Rafiqul Islam">
              </div>

              <div class="chk-amt-box">
                <div class="chk-row-between">
                  <label class="chk-lbl">Amount in Figures (BDT)</label>
                  <span class="chk-amt-pill" id="chkAmtBadge">Tk. =${esc(fmtBdCommas(CHK.rawAmount) || '0')}=</span>
                </div>
                <div class="chk-amt-in">
                  <span>৳</span>
                  <input type="text" inputmode="decimal" id="chkAmt" value="${esc(CHK.rawAmount)}" placeholder="e.g. 2356990 or 2356990.00">
                </div>
                <div class="chk-gap-row">
                  <span>${lang === 'bn' ? 'টাকার সংখ্যার ফাঁকা (Gap):' : 'Number Spacing (Gap):'}</span>
                  <div class="chk-gap-ctl">
                    <button type="button" id="chkAmtGapMin">-</button>
                    <input type="range" id="chkAmtGapRange" min="-0.15" max="0.25" step="0.01" value="${Number.isFinite(Number(cal.amountFigure.letterSpacingEm)) ? Number(cal.amountFigure.letterSpacingEm) : -0.05}">
                    <button type="button" id="chkAmtGapPlus">+</button>
                    <b id="chkAmtGapVal">${(Number.isFinite(Number(cal.amountFigure.letterSpacingEm)) ? Number(cal.amountFigure.letterSpacingEm) : -0.05).toFixed(2)}em</b>
                  </div>
                </div>
              </div>

              <div class="chk-field">
                <div class="chk-row-between">
                  <label class="chk-lbl">The Sum of Taka (In Words)</label>
                  <label class="chk-star-lbl"><input type="checkbox" id="chkWrapWords" ${cal.wrapWordsWithStars ? 'checked' : ''}> Wrap with **</label>
                </div>
                <textarea id="chkWords" rows="2" placeholder="Amount in words will auto-generate here">${esc(CHK.amountWords)}</textarea>
              </div>

              <div class="chk-ctl-box">
                <div class="chk-ctl-grid3">
                  <div class="chk-stepper">
                    <span>Text:</span>
                    <div><button type="button" id="chkTxtMin">-</button><b id="chkTxtVal">${cal.payee.fontSize}</b><button type="button" id="chkTxtPlus">+</button></div>
                  </div>
                  <div class="chk-stepper">
                    <span>Date:</span>
                    <div><button type="button" id="chkDtMin">-</button><b id="chkDtVal">${cal.date.fontSize}</b><button type="button" id="chkDtPlus">+</button></div>
                  </div>
                  <div class="chk-stepper">
                    <span>Amount:</span>
                    <div><button type="button" id="chkAmtSzMin">-</button><b id="chkAmtSzVal">${cal.amountFigure.fontSize}</b><button type="button" id="chkAmtSzPlus">+</button></div>
                  </div>
                </div>
                <div class="chk-ctl-grid">
                  <div>
                    <small class="chk-font-lbl">${lang === 'bn' ? 'টেক্সট ফন্ট (Pay To ও Words)' : 'Text Font (Pay To & Words)'}</small>
                    <select id="chkFontSel">${FONT_LABELS.map(([k, lb]) => `<option value="${k}" ${(cal.payee.fontFamily || cal.globalFontFamily || 'serif') === k ? 'selected' : ''}>${lb}</option>`).join('')}</select>
                  </div>
                  <div>
                    <small class="chk-font-lbl">${lang === 'bn' ? 'তারিখ ও টাকার ফন্ট' : 'Date & Amount Font'}</small>
                    <select id="chkNumFontSel">${FONT_LABELS.map(([k, lb]) => `<option value="${k}" ${(cal.amountFigure.fontFamily || cal.date.fontFamily || 'mono') === k ? 'selected' : ''}>${lb}</option>`).join('')}</select>
                  </div>
                </div>
                <div class="chk-ctl-grid">
                  <div class="chk-bold-row">
                    <span>${lang === 'bn' ? 'স্টাইল:' : 'Weight:'}</span>
                    <div class="chk-bold-toggle">
                      <button type="button" id="chkBoldOn" class="${cal.globalBold !== false ? 'on' : ''}"><b>Bold</b></button>
                      <button type="button" id="chkBoldOff" class="${cal.globalBold === false ? 'on' : ''}">Normal</button>
                    </div>
                  </div>
                  <div class="chk-ac-wrap">
                    <input type="checkbox" id="chkAcOn" ${CHK.isAcPayee ? 'checked' : ''} title="Toggle A/C Payee Only">
                    <button type="button" id="chkAcDir"><span>A/C Payee:</span> <b>${cal.acPayee.orientation === 'straight' ? 'STRAIGHT' : 'DIAGONAL'}</b></button>
                  </div>
                </div>
              </div>

              <div>
                <button type="button" class="chk-opt-btn" id="chkOptBtn">${CHK.showOptional ? '▾ Hide Optional Details' : '+ Optional: Cheque Leaf No & Notes'}</button>
                ${CHK.showOptional ? `<div class="chk-grid2" style="margin-top:8px">
                  <div><label>Cheque Leaf No.</label><input id="chkNo" value="${esc(CHK.chequeNumber)}" placeholder="e.g. TBL-784019"></div>
                  <div><label>Voucher / Notes</label><input id="chkPurp" value="${esc(CHK.purpose)}" placeholder="e.g. Procurement"></div>
                </div>` : ''}
              </div>
            </div>
            ${CHK.showSettings ? settingsHtml() : ''}
          </div>

          <div class="chk-right">
            <div class="chk-stage">
              <div class="chk-stage-hd">
                <div class="chk-stage-ttl">
                  <span>${esc((bank.bankName || 'CHEQUE').toUpperCase())} LIVE VIEW & DRAG ALIGNMENT</span>
                  <span class="chk-dim" id="chkDimBadge">${cal.chequeWidthMm} × ${cal.chequeHeightMm} mm (${sizeLabel(cal.chequeWidthMm, cal.chequeHeightMm)})</span>
                </div>
                <div class="seg chk-pmodes">
                  <button type="button" data-pm="full" class="${CHK.previewMode === 'full' ? 'on' : ''}">Full Cheque</button>
                  <button type="button" data-pm="print-only" class="${CHK.previewMode === 'print-only' ? 'on' : ''}">Print Alignment</button>
                </div>
              </div>

              <div class="chk-size-bar">
                <span class="chk-sz-lbl">${lang === 'bn' ? 'চেক সাইজ:' : 'Cheque Size:'}</span>
                <select id="chkSizePreset" aria-label="Cheque Size Preset">
                  <option value="bd" ${(Math.abs(cal.chequeWidthMm - 190.5) < 0.6 && Math.abs(cal.chequeHeightMm - 88.9) < 0.6) ? 'selected' : ''}>BD Standard (190.5×88.9 mm)</option>
                  <option value="leaf8" ${(Math.abs(cal.chequeWidthMm - 203) < 0.6 && Math.abs(cal.chequeHeightMm - 89) < 0.6) ? 'selected' : ''}>8" Leaf (203×89 mm)</option>
                  <option value="custom" ${!((Math.abs(cal.chequeWidthMm - 190.5) < 0.6 && Math.abs(cal.chequeHeightMm - 88.9) < 0.6) || (Math.abs(cal.chequeWidthMm - 203) < 0.6 && Math.abs(cal.chequeHeightMm - 89) < 0.6)) ? 'selected' : ''}>Custom (mm)</option>
                </select>
                <label class="chk-sz-in"><span>W</span><input type="number" step="0.5" min="120" max="280" id="chkWMm" value="${cal.chequeWidthMm}"><em>mm</em></label>
                <span class="chk-sz-x">×</span>
                <label class="chk-sz-in"><span>H</span><input type="number" step="0.5" min="60" max="150" id="chkHMm" value="${cal.chequeHeightMm}"><em>mm</em></label>
              </div>

              <div class="chk-canvas-wrap">
                <div id="chkCanvas" class="chk-canvas ${CHK.previewMode === 'print-only' ? 'plain' : 'guilloche'}" style="aspect-ratio:${cal.chequeWidthMm} / ${cal.chequeHeightMm}">
                  <div id="chkLeafBox" class="chk-leaf-box ${CHK.previewMode === 'print-only' ? '' : 'guilloche'}" style="width:${cal.chequeWidthMm}mm;height:${cal.chequeHeightMm}mm">
                    ${CHK.previewMode !== 'print-only' ? `<div id="chkLeafBgWrap" class="chk-leaf-bg-wrap"></div>` : ''}
                    <div class="chk-el" data-cel="date">${Array.from({ length: 8 }).map(() => '<span></span>').join('')}</div>
                    <div class="chk-el chk-el-ac" data-cel="acPayee">// A/C PAYEE ONLY //</div>
                    <div class="chk-el" data-cel="payee"></div>
                    <div class="chk-el" data-cel="amountWordsLine1"></div>
                    <div class="chk-el" data-cel="amountWordsLine2"></div>
                    <div class="chk-el" data-cel="amountFigure"></div>
                  </div>
                </div>
              </div>

              <div class="chk-stage-ft">
                <div><span>${lang === 'bn' ? 'টেক্সট টেনে জায়গামতো বসান (ক্লিক করলে কোনো সবুজ বক্স হবে না)।' : 'Drag text directly to align. Zero border/shift on click.'}</span> <b id="chkCoordStat" class="chk-coord-stat"></b></div>
                <div>Print Output: <button type="button" id="chkOutMode">${cal.activePrintType === 'physical-leaf' ? 'On Real Cheque Leaf (Text Only)' : 'Full Cheque (Voucher Copy)'}</button></div>
              </div>
            </div>

            <div class="card chk-status-bar">
              <span id="chkSizeStat"></span>
              <button type="button" id="chkOpenSetLink">${CHK.showSettings ? 'Hide Settings' : 'Edit Bank Details & Offsets →'}</button>
            </div>
          </div>
        </div>`}
      </div>`;

      // Bind top bar
      $$('[data-ctab]', v).forEach(b => b.onclick = () => { CHK.tab = b.dataset.ctab; render(); });
      const rdBtn = $('#chkResetDraft', v); if (rdBtn) rdBtn.onclick = () => { clearDraft(); render(); toast(lang === 'bn' ? 'ফর্ম রিসেট হয়েছে' : 'Form cleared'); };
      const ts = $('#chkToggleSet', v); if (ts) ts.onclick = () => { CHK.tab = 'editor'; CHK.showSettings = !CHK.showSettings; render(); };
      const tp = $('#chkTestPrint', v); if (tp) tp.onclick = () => triggerPrint('test-grid', false);
      const dp = $('#chkDoPrint', v); if (dp) dp.onclick = () => triggerPrint(CHK.cal.activePrintType || 'physical-leaf', true);

      if (CHK.tab === 'register') {
        $('#chkExpCsv', v).onclick = exportRecordsCSV;
        $('#chkNewBtn', v).onclick = () => {
          clearDraft();
          CHK.tab = 'editor'; render();
        };
        $('#chkSearch', v).oninput = e => {
          const pos = e.target.selectionStart || 0;
          CHK.search = e.target.value;
          render();
          const s = $('#chkSearch', v);
          if (s) { s.focus(); try { s.setSelectionRange(pos, pos); } catch { } }
        };
        $$('[data-rst]', v).forEach(b => b.onclick = () => { CHK.statusFilter = b.dataset.rst; render(); });
        $$('[data-rsel]', v).forEach(sel => sel.onchange = e => {
          const r = CHK.records.find(x => x.id === sel.dataset.rsel);
          if (!r) return;
          r.status = e.target.value; persistRecsLocal();
          api('cheques', { method: 'POST', body: r }).catch(() => { });
          render();
        });
        $$('[data-rload]', v).forEach(b => b.onclick = () => {
          const r = CHK.records.find(x => x.id === b.dataset.rload);
          if (!r) return;
          CHK.date = r.date; CHK.digits = dateToBoxes(r.date);
          CHK.payee = String(r.payee || '').replace(/^\*\*|\*\*$/g, '');
          CHK.rawAmount = r.rawAmount !== undefined ? String(r.rawAmount) : String(r.amountFormatted || r.amount || '').replace(/,/g, '');
          CHK.amountWords = String(r.amountWords || '').replace(/^\*\*|\*\*$/g, '');
          CHK.chequeNumber = r.chequeNumber || '';
          CHK.purpose = r.purpose || '';
          CHK.isAcPayee = r.isAcPayee !== false;
          saveDraft();
          CHK.tab = 'editor'; render();
        });
        $$('[data-rdel]', v).forEach(b => b.onclick = async () => {
          const id = b.dataset.rdel;
          CHK.records = CHK.records.filter(x => x.id !== id);
          persistRecsLocal();
          api('cheques/' + encodeURIComponent(id), { method: 'DELETE' }).catch(() => { });
          toast(t('saved_ok')); render();
        });
        return;
      }

      // Bind inline Cheque Size bar & Scan Background controls
      const szPreset = $('#chkSizePreset', v);
      const wIn = $('#chkWMm', v);
      const hIn = $('#chkHMm', v);
      const dimBadge = $('#chkDimBadge', v);
      const applyChequeSize = (w, h, syncInputs) => {
        const nw = Number(clamp(w, 120, 280, CHK.cal.chequeWidthMm || 190.5).toFixed(1));
        const nh = Number(clamp(h, 60, 150, CHK.cal.chequeHeightMm || 88.9).toFixed(1));
        CHK.cal.chequeWidthMm = nw;
        CHK.cal.chequeHeightMm = nh;
        if (syncInputs) {
          if (wIn) wIn.value = nw;
          if (hIn) hIn.value = nh;
        }
        const cv = $('#chkCanvas', v);
        if (cv) cv.style.aspectRatio = `${nw} / ${nh}`;
        if (dimBadge) dimBadge.textContent = `${nw} × ${nh} mm (${sizeLabel(nw, nh)})`;
        if (szPreset) {
          if (Math.abs(nw - 190.5) < 0.6 && Math.abs(nh - 88.9) < 0.6) szPreset.value = 'bd';
          else if (Math.abs(nw - 203) < 0.6 && Math.abs(nh - 89) < 0.6) szPreset.value = 'leaf8';
          else szPreset.value = 'custom';
        }
        persistCal();
        patchPreviewCanvas(v);
      };
      if (szPreset) {
        szPreset.onchange = e => {
          const val = e.target.value;
          if (val === 'bd') applyChequeSize(190.5, 88.9, true);
          else if (val === 'leaf8') applyChequeSize(203, 89, true);
          else if (wIn) { wIn.focus(); wIn.select(); }
        };
      }
      if (wIn) wIn.oninput = () => { const n = parseFloat(wIn.value); if (Number.isFinite(n) && n >= 120 && n <= 280) applyChequeSize(n, CHK.cal.chequeHeightMm, false); };
      if (hIn) hIn.oninput = () => { const n = parseFloat(hIn.value); if (Number.isFinite(n) && n >= 60 && n <= 150) applyChequeSize(CHK.cal.chequeWidthMm, n, false); };
      if (wIn) wIn.onchange = () => applyChequeSize(wIn.value, CHK.cal.chequeHeightMm, true);
      if (hIn) hIn.onchange = () => applyChequeSize(CHK.cal.chequeWidthMm, hIn.value, true);

      // Bind editor: BUG-FREE 8-box Date input (zero re-render, zero hang!)
      const dInputs = $$('#chkDigitsRow input[data-di]', v);
      const syncDateStr = () => {
        if (CHK.digits.every(x => /^\d$/.test(x))) {
          const d = CHK.digits[0] + CHK.digits[1];
          const m = CHK.digits[2] + CHK.digits[3];
          const y = CHK.digits.slice(4, 8).join('');
          const dn = +d, mn = +m, yn = +y;
          if (dn >= 1 && dn <= 31 && mn >= 1 && mn <= 12 && yn >= 1900 && yn <= 2199) {
            CHK.date = `${y}-${m}-${d}`;
            const pk = $('#chkDatePick', v); if (pk) pk.value = CHK.date;
          }
        }
        saveDraft();
        patchPreviewCanvas(v);
      };
      dInputs.forEach((inp, idx) => {
        inp.onfocus = () => inp.select();
        inp.oninput = e => {
          const clean = String(e.target.value || '').replace(/\D/g, '');
          const ch = clean.slice(-1);
          inp.value = ch;
          CHK.digits[idx] = ch;
          if (ch && idx < 7) dInputs[idx + 1].focus();
          syncDateStr();
        };
        inp.onkeydown = e => {
          if (e.key === 'Backspace') {
            e.preventDefault();
            if (inp.value) { inp.value = ''; CHK.digits[idx] = ''; }
            else if (idx > 0) { dInputs[idx - 1].value = ''; CHK.digits[idx - 1] = ''; dInputs[idx - 1].focus(); }
            syncDateStr();
          } else if (e.key === 'ArrowLeft' && idx > 0) { e.preventDefault(); dInputs[idx - 1].focus(); }
          else if (e.key === 'ArrowRight' && idx < 7) { e.preventDefault(); dInputs[idx + 1].focus(); }
        };
        inp.onpaste = e => {
          const txt = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
          if (txt.length >= 2) {
            e.preventDefault();
            for (let k = 0; k < Math.min(8 - idx, txt.length); k++) {
              CHK.digits[idx + k] = txt[k];
              dInputs[idx + k].value = txt[k];
            }
            const next = Math.min(7, idx + txt.length);
            dInputs[next].focus();
            syncDateStr();
          }
        };
      });

      const datePick = $('#chkDatePick', v);
      $('#chkCalBtn', v).onclick = () => { if (datePick.showPicker) datePick.showPicker(); else datePick.click(); };
      $('#chkTodayBtn', v).onclick = () => {
        const td = new Date().toISOString().slice(0, 10);
        CHK.date = td; CHK.digits = dateToBoxes(td); datePick.value = td;
        dInputs.forEach((inp, i) => inp.value = CHK.digits[i]);
        saveDraft(); patchPreviewCanvas(v);
      };
      datePick.onchange = e => {
        if (!e.target.value) return;
        CHK.date = e.target.value; CHK.digits = dateToBoxes(CHK.date);
        dInputs.forEach((inp, i) => inp.value = CHK.digits[i]);
        saveDraft(); patchPreviewCanvas(v);
      };

      // Date gap slider
      const setGap = val => {
        const g = Math.max(3.5, Math.min(9.0, Number(Number(val).toFixed(1))));
        CHK.cal.date.digitSpacingMm = g;
        $('#chkGapRange', v).value = g;
        $('#chkGapVal', v).textContent = g.toFixed(1) + 'mm';
        persistCal(); patchPreviewCanvas(v);
      };
      $('#chkGapRange', v).oninput = e => setGap(e.target.value);
      $('#chkGapMin', v).onclick = () => setGap(CHK.cal.date.digitSpacingMm - 0.2);
      $('#chkGapPlus', v).onclick = () => setGap(CHK.cal.date.digitSpacingMm + 0.2);

      // Payee, Amount, Words
      $('#chkPayee', v).oninput = e => { CHK.payee = e.target.value; saveDraft(); patchPreviewCanvas(v); };
      $('#chkWrapPayee', v).onchange = e => { CHK.cal.wrapPayeeWithStars = e.target.checked; persistCal(); patchPreviewCanvas(v); };
      $('#chkWrapWords', v).onchange = e => { CHK.cal.wrapWordsWithStars = e.target.checked; persistCal(); patchPreviewCanvas(v); };
      // Amount number gap slider (independent from Date gap!)
      const setAmtGap = val => {
        const g = Math.max(-0.15, Math.min(0.25, Number(Number(val).toFixed(2))));
        CHK.cal.amountFigure.letterSpacingEm = g;
        $('#chkAmtGapRange', v).value = g;
        $('#chkAmtGapVal', v).textContent = g.toFixed(2) + 'em';
        persistCal(); patchPreviewCanvas(v);
      };
      $('#chkAmtGapRange', v).oninput = e => setAmtGap(e.target.value);
      $('#chkAmtGapMin', v).onclick = () => setAmtGap((Number.isFinite(Number(CHK.cal.amountFigure.letterSpacingEm)) ? Number(CHK.cal.amountFigure.letterSpacingEm) : -0.05) - 0.01);
      $('#chkAmtGapPlus', v).onclick = () => setAmtGap((Number.isFinite(Number(CHK.cal.amountFigure.letterSpacingEm)) ? Number(CHK.cal.amountFigure.letterSpacingEm) : -0.05) + 0.01);

      $('#chkAmt', v).oninput = e => {
        let val = String(e.target.value || '').replace(/[^0-9.]/g, '');
        const parts = val.split('.');
        if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
        e.target.value = val;
        CHK.rawAmount = val;
        CHK.amountWords = amountToWords(val);
        $('#chkWords', v).value = CHK.amountWords;
        $('#chkAmtBadge', v).textContent = `Tk. =${fmtBdCommas(val) || '0'}=`;
        saveDraft(); patchPreviewCanvas(v);
      };
      $('#chkWords', v).oninput = e => { CHK.amountWords = e.target.value; saveDraft(); patchPreviewCanvas(v); };

      // Font & Size steppers (Text = Pay To & Words | Date = Date | Amount = Amount in Figures)
      const setTxtSize = d => {
        const s = Math.max(8, Math.min(24, Number(CHK.cal.payee.fontSize || CHK.cal.globalTextSize || 13) + d));
        CHK.cal.globalTextSize = s;
        CHK.cal.payee.fontSize = s;
        CHK.cal.amountWordsLine1.fontSize = s;
        CHK.cal.amountWordsLine2.fontSize = s;
        $('#chkTxtVal', v).textContent = s;
        persistCal(); patchPreviewCanvas(v);
      };
      const setDtSize = d => {
        const s = Math.max(8, Math.min(22, Number(CHK.cal.date.fontSize || 13) + d));
        CHK.cal.globalDateSize = s;
        CHK.cal.date.fontSize = s;
        $('#chkDtVal', v).textContent = s;
        persistCal(); patchPreviewCanvas(v);
      };
      const setAmtSize = d => {
        const s = Math.max(8, Math.min(26, Number(CHK.cal.amountFigure.fontSize || 13) + d));
        CHK.cal.amountFigure.fontSize = s;
        $('#chkAmtSzVal', v).textContent = s;
        persistCal(); patchPreviewCanvas(v);
      };
      $('#chkTxtMin', v).onclick = () => setTxtSize(-1);
      $('#chkTxtPlus', v).onclick = () => setTxtSize(1);
      $('#chkDtMin', v).onclick = () => setDtSize(-1);
      $('#chkDtPlus', v).onclick = () => setDtSize(1);
      $('#chkAmtSzMin', v).onclick = () => setAmtSize(-1);
      $('#chkAmtSzPlus', v).onclick = () => setAmtSize(1);
      $('#chkFontSel', v).onchange = e => {
        const f = e.target.value;
        CHK.cal.globalFontFamily = f;
        CHK.cal.payee.fontFamily = f;
        CHK.cal.amountWordsLine1.fontFamily = f;
        CHK.cal.amountWordsLine2.fontFamily = f;
        persistCal(); patchPreviewCanvas(v);
      };
      $('#chkNumFontSel', v).onchange = e => {
        const f = e.target.value;
        CHK.cal.date.fontFamily = f;
        CHK.cal.amountFigure.fontFamily = f;
        persistCal(); patchPreviewCanvas(v);
      };
      $('#chkAcOn', v).onchange = e => { CHK.isAcPayee = e.target.checked; saveDraft(); patchPreviewCanvas(v); };
      $('#chkAcDir', v).onclick = () => {
        const next = CHK.cal.acPayee.orientation === 'straight' ? 'diagonal' : 'straight';
        CHK.cal.acPayee.orientation = next;
        CHK.cal.acPayee.rotation = next === 'diagonal' ? -25 : 0;
        $('#chkAcDir b', v).textContent = next.toUpperCase();
        persistCal(); patchPreviewCanvas(v);
      };
      const setBold = b => {
        CHK.cal.globalBold = b;
        $('#chkBoldOn', v).classList.toggle('on', b);
        $('#chkBoldOff', v).classList.toggle('on', !b);
        persistCal(); patchPreviewCanvas(v);
      };
      $('#chkBoldOn', v).onclick = () => setBold(true);
      $('#chkBoldOff', v).onclick = () => setBold(false);

      // Optional
      $('#chkOptBtn', v).onclick = () => { CHK.showOptional = !CHK.showOptional; render(); };
      const cNo = $('#chkNo', v); if (cNo) cNo.oninput = e => { CHK.chequeNumber = e.target.value; saveDraft(); };
      const cPu = $('#chkPurp', v); if (cPu) cPu.oninput = e => { CHK.purpose = e.target.value; saveDraft(); };

      // Preview mode & print target toggle
      $$('[data-pm]', v).forEach(b => b.onclick = () => { CHK.previewMode = b.dataset.pm; render(); });
      $('#chkOutMode', v).onclick = () => {
        CHK.cal.activePrintType = CHK.cal.activePrintType === 'physical-leaf' ? 'full-voucher' : 'physical-leaf';
        $('#chkOutMode', v).textContent = CHK.cal.activePrintType === 'physical-leaf' ? 'On Real Cheque Leaf (Text Only)' : 'Full Cheque (Voucher Copy)';
        persistCal();
      };
      $('#chkOpenSetLink', v).onclick = () => { CHK.showSettings = !CHK.showSettings; render(); };

      // Settings panel events
      if (CHK.showSettings) {
        $('#chkCloseSet', v).onclick = () => { CHK.showSettings = false; render(); };
        $$('[data-stab]', v).forEach(b => b.onclick = () => { CHK.settingsTab = b.dataset.stab; render(); });
        $$('[data-bk]', v).forEach(inp => inp.oninput = e => {
          CHK.cal.bankDetails[inp.dataset.bk] = e.target.value;
          persistCal(); patchPreviewCanvas(v);
        });
        $$('[data-rt]', v).forEach(inp => inp.oninput = e => {
          const val = parseFloat(e.target.value);
          CHK.cal[inp.dataset.rt] = Number.isFinite(val) ? val : 0;
          persistCal(); patchPreviewCanvas(v);
        });
        $$('[data-ck]', v).forEach(inp => inp.oninput = e => {
          const k = inp.dataset.ck, f = inp.dataset.cf;
          CHK.cal[k][f] = f === 'enabled' ? e.target.checked : (parseFloat(e.target.value) || 0);
          persistCal(); patchPreviewCanvas(v);
        });
        $('#chkExpJson', v).onclick = () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify(CHK.cal, null, 2)], { type: 'application/json' }));
          a.download = `CSD_TrustBank_Calibration_${new Date().toISOString().slice(0, 10)}.json`;
          a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        };
        $('#chkImpJson', v).onclick = () => $('#chkImpFile', v).click();
        $('#chkImpFile', v).onchange = e => {
          const file = e.target.files[0]; if (!file) return;
          const rd = new FileReader();
          rd.onload = () => {
            try {
              CHK.cal = mergeCal(JSON.parse(rd.result));
              persistCal(true); toast(t('saved_ok')); render();
            } catch { toast('Invalid JSON file', 1); }
          };
          rd.readAsText(file);
        };
        $('#chkResetCal', v).onclick = () => {
          CHK.cal = mergeCal(null);
          persistCal(true); toast(t('saved_ok')); render();
        };
      }

      // ===== EXACT ZERO-SHIFT DRAG & DROP (NO GREEN HIGHLIGHT, NO PADDING/BORDER CHANGE) =====
      const canvas = $('#chkCanvas', v);
      let dragging = null;
      canvas.querySelectorAll('.chk-el').forEach(el => {
        el.onpointerdown = e => {
          e.preventDefault(); e.stopPropagation();
          const key = el.dataset.cel;
          CHK.selectedKey = key;
          const rect = canvas.getBoundingClientRect();
          const wMm = Number(CHK.cal.chequeWidthMm) || 190.5;
          const hMm = Number(CHK.cal.chequeHeightMm) || 88.9;
          const pxPerMmX = rect.width / wMm;
          const pxPerMmY = rect.height / hMm;
          const curMmX = (e.clientX - rect.left) / pxPerMmX;
          const curMmY = (e.clientY - rect.top) / pxPerMmY;
          dragging = {
            key, el,
            ox: curMmX - Number(CHK.cal[key].x),
            oy: curMmY - Number(CHK.cal[key].y)
          };
          try { el.setPointerCapture(e.pointerId); } catch { }
          patchPreviewCanvas(v);
        };
        el.onpointermove = e => {
          if (!dragging || dragging.el !== el) return;
          const rect = canvas.getBoundingClientRect();
          const wMm = Number(CHK.cal.chequeWidthMm) || 190.5;
          const hMm = Number(CHK.cal.chequeHeightMm) || 88.9;
          const tx = (e.clientX - rect.left) / (rect.width / wMm) - dragging.ox;
          const ty = (e.clientY - rect.top) / (rect.height / hMm) - dragging.oy;
          CHK.cal[dragging.key].x = Math.max(0, Math.min(wMm - 4, Number(tx.toFixed(1))));
          CHK.cal[dragging.key].y = Math.max(0, Math.min(hMm - 2, Number(ty.toFixed(1))));
          patchPreviewCanvas(v);
        };
        const stopDrag = e => {
          if (!dragging || dragging.el !== el) return;
          try { el.releasePointerCapture(e.pointerId); } catch { }
          dragging = null;
          persistCal();
          patchPreviewCanvas(v);
        };
        el.onpointerup = stopDrag;
        el.onpointercancel = stopDrag;
      });
      canvas.onclick = () => { CHK.selectedKey = null; patchPreviewCanvas(v); };

      // Arrow-key micro-nudge when an element is selected
      if (window._chkKeyHandler) window.removeEventListener('keydown', window._chkKeyHandler);
      window._chkKeyHandler = e => {
        if (VIEW !== 'cheque' || CHK.tab !== 'editor' || !CHK.selectedKey) return;
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
        const step = e.shiftKey ? 0.1 : 0.5;
        const el = CHK.cal[CHK.selectedKey];
        if (!el) return;
        if (e.key === 'ArrowLeft') el.x = Math.max(0, Number((el.x - step).toFixed(1)));
        else if (e.key === 'ArrowRight') el.x = Math.min(CHK.cal.chequeWidthMm - 4, Number((el.x + step).toFixed(1)));
        else if (e.key === 'ArrowUp') el.y = Math.max(0, Number((el.y - step).toFixed(1)));
        else if (e.key === 'ArrowDown') el.y = Math.min(CHK.cal.chequeHeightMm - 2, Number((el.y + step).toFixed(1)));
        else return;
        e.preventDefault();
        persistCal(); patchPreviewCanvas(v);
      };
      window.addEventListener('keydown', window._chkKeyHandler);

      // Keep 1:1 scaling synced on sidebar toggle / window resize
      if (window.ResizeObserver) {
        if (canvas._ro) canvas._ro.disconnect();
        canvas._ro = new ResizeObserver(() => patchPreviewCanvas(v));
        canvas._ro.observe(canvas);
      }

      // Initial exact layout pass
      requestAnimationFrame(() => patchPreviewCanvas(v));
    };

    render();
  }

  window.pgCheque = pgCheque;
})();
