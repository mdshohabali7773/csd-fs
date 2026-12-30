'use strict';
/* ===== core ===== */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = v => Number(v) || 0;
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const BN_MONTHS_SHORT = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const EN_SHORT_MAP = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
const toBnNum = v => (typeof lang !== 'undefined' && lang === 'bn') ? String(v ?? '').replace(/[0-9]/g, d => BN_DIGITS[+d]) : String(v ?? '');
const fi = v => toBnNum(v);
const fm = v => typeof v === 'number' ? toBnNum(v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) : (v ?? '');
function periodLabel(p) {
  if (typeof p === 'string' && /^\d{4}-\d{2}$/.test(p)) {
    const [y, m] = p.split('-').map(Number);
    if (typeof lang !== 'undefined' && lang === 'bn') return `${BN_MONTHS[m - 1] || m} ${toBnNum(y)}`;
    return `${EN_MONTHS[m - 1] || m} ${y}`;
  }
  if (p && typeof p === 'object') {
    return (typeof lang !== 'undefined' && lang === 'bn') ? `${toBnNum(p.from)} → ${toBnNum(p.to)}` : `${p.from} → ${p.to}`;
  }
  return String(p || '');
}
const monthBnHint = ym => (typeof lang !== 'undefined' && lang === 'bn' && ym) ? `<span class="pill" style="white-space:nowrap">${esc(periodLabel(ym))}</span>` : '';
function trRole(r) {
  const nr = r === 'admin' ? 'admin' : (r === 'moderator' || r === 'staff' || r === 'ithead' || r === 'management' ? 'moderator' : 'view');
  return t('role_' + nr);
}
function trSheet(v) {
  if (typeof v !== 'string' || typeof lang === 'undefined' || lang !== 'bn') return v;
  if (window.Calc && Calc.SHEET_TEXT_BN && Calc.SHEET_TEXT_BN[v]) return Calc.SHEET_TEXT_BN[v];
  let m = /^([A-Za-z]{3})\s+(\d{2})\s+(Surplus|Shortage)$/i.exec(v.trim());
  if (m) {
    const mi = EN_SHORT_MAP[m[1].slice(0, 1).toUpperCase() + m[1].slice(1).toLowerCase()];
    const mon = mi !== undefined ? BN_MONTHS_SHORT[mi] : m[1];
    const lbl = m[3].toLowerCase() === 'surplus' ? 'উদ্বৃত্ত' : 'ঘাটতি';
    return `${mon} ${toBnNum(m[2])} ${lbl}`;
  }
  if (/^\d{2}-\d{2}$/.test(v) || /^\d{4}-\d{2}-\d{2}$/.test(v)) return toBnNum(v);
  if (/^(Lorry:|Diff:|Credit:|Total Stock Tk:|P\/O Charge:|Sale:|Oct:|COGS:|Day Cost:)/i.test(v)) {
    const rep = v
      .replace(/\bLorry:/g, 'লরি:')
      .replace(/\bDiff:/g, 'পার্থক্য:')
      .replace(/\bCredit:/g, 'ক্রেডিট:')
      .replace(/\bCash:/g, 'ক্যাশ:')
      .replace(/\bTotal Stock Tk:/g, 'মোট স্টক টাকা:')
      .replace(/\bP\/O Charge:/g, 'পি/ও চার্জ:')
      .replace(/\bSale:/g, 'বিক্রি:')
      .replace(/\bOct:/g, 'অকটেন:')
      .replace(/\bDsl:/g, 'ডিজেল:')
      .replace(/\bCOGS:/g, 'ব্যয়:')
      .replace(/\bClosing:/g, 'সমাপনী:')
      .replace(/\bDay Cost:/g, 'দৈনিক খরচ:');
    return toBnNum(rep);
  }
  return v;
}
const fmtInStr = (val, blur) => {
  const s = String(val ?? '').replace(/,/g, '');
  if (s === '') return '';
  if (blur) {
    const num = Number(s);
    return Number.isFinite(num) ? num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
  }
  const neg = s.startsWith('-') ? '-' : '';
  const body = (neg ? s.slice(1) : s).replace(/[^0-9.]/g, '');
  const parts = body.split('.');
  let intP = parts[0];
  if (intP.length > 3) intP = intP.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + intP.slice(-3);
  return neg + intP + (parts.length > 1 ? '.' + parts.slice(1).join('') : '');
};
const parseTk = v => { const s = String(v ?? '').replace(/,/g, '').trim(); return s === '' ? '' : (Number(s) || 0); };
const tkVal = v => v === '' || v === undefined || v === null ? '' : fmtInStr(v, true);
document.addEventListener('input', e => {
  const el = e.target;
  if (!el || !el.matches || !el.matches('[data-tk]')) return;
  const pos = el.selectionStart || 0;
  const rawBefore = el.value.slice(0, pos).replace(/,/g, '').length;
  const formatted = fmtInStr(el.value, false);
  if (formatted !== el.value) {
    el.value = formatted;
    let cnt = 0, np = 0;
    while (np < formatted.length && cnt < rawBefore) { if (formatted[np] !== ',') cnt++; np++; }
    try { el.setSelectionRange(np, np); } catch { }
  }
}, true);
document.addEventListener('focusin', e => {
  const el = e.target;
  if (!el || !el.matches || !el.matches('[data-tk]')) return;
  if (el.value.endsWith('.00')) el.value = el.value.slice(0, -3);
});
document.addEventListener('focusout', e => {
  const el = e.target;
  if (!el || !el.matches || !el.matches('[data-tk]')) return;
  if (el.value.trim() !== '') el.value = fmtInStr(el.value, true);
});
let S = {}, ME = null, lang = localStorage.getItem('csd_lang') || '', theme = localStorage.getItem('csd_theme') || '';
let VIEW_AS_ROLE = localStorage.getItem('csd_view_as') || 'admin';
const t = k => { const e = I18N[k]; return e ? e[lang === 'bn' ? 1 : 0] : k; };
const em = e => (S.showEmojis !== false ? e : '');
/* Clean line icons (replace cartoon emoji in navigation and hero buttons) */
const ICON_PATHS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  staff: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  purchase: '<path d="M3 22V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M3 22h12"/><path d="M15 10h2a2 2 0 0 1 2 2v6a2 2 0 0 0 4 0V8l-3-3"/><rect x="7" y="8" width="4" height="4"/>',
  audit: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  letter: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h8M8 9h2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  reports: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  services: '<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/>',
  contact: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01"/>',
  map: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16M16 6v16"/>',
  salary: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  fuel: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8.01" y2="11"/><line x1="12" y1="11" x2="12.01" y2="11"/><line x1="16" y1="11" x2="16.01" y2="11"/><line x1="8" y1="15" x2="8.01" y2="15"/><line x1="12" y1="15" x2="12.01" y2="15"/><line x1="16" y1="15" x2="16.01" y2="15"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  cash: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  cheque: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 10h8M6 14h5"/><path d="M16 14h2M16 10h2"/>',
  motorparts: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"/><circle cx="12" cy="12" r="7"/>'
};
const svgIcon = k => `<svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[k] || ''}</svg>`;

const normRole = r => (r === 'admin' ? 'admin' : r === 'accountant' ? 'accountant' : (r === 'moderator' || r === 'staff' || r === 'ithead' || r === 'management' ? 'moderator' : 'view'));
const currentRole = () => {
  if (!ME) return 'view';
  if (ME.role === 'admin') return VIEW_AS_ROLE;
  return normRole(ME.role);
};
const canEdit = () => ME && currentRole() !== 'view';
const isAdmin = () => ME && currentRole() === 'admin';
const isModerator = () => ME && (currentRole() === 'moderator' || currentRole() === 'admin');
const canAccessSettings = () => isAdmin();
const localDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const curYM = () => localDate(new Date()).slice(0, 7), todayStr = () => localDate(new Date());
const lastDay = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();

let memToken = '';
const getToken = () => { try { return localStorage.getItem('csd_token') || memToken; } catch { return memToken; } };
const setToken = tk => { memToken = tk || ''; try { localStorage.setItem('csd_token', memToken); } catch { } };
const clearToken = () => { memToken = ''; try { localStorage.removeItem('csd_token'); } catch { } };

async function api(p, o = {}) {
  const h = {}, tk = getToken(); if (tk) h.Authorization = 'Bearer ' + tk;
  if (o.body !== undefined) { h['Content-Type'] = 'application/json'; o = { ...o, body: JSON.stringify(o.body) }; }
  const r = await fetch('/api/' + p, { ...o, headers: h }); let j = {}; try { j = await r.json(); } catch (e) { }
  if (!r.ok) { if (r.status === 401 && tk && p !== 'login') logout(); throw new Error(j.error || r.statusText); }
  return j;
}
function toast(m, err) { const d = document.createElement('div'); d.className = 'toast' + (err ? ' err' : ''); d.textContent = m; $('#toasts').append(d); setTimeout(() => d.remove(), 3200); }

function triggerBlobDownload(blob, filename, forceOctet) {
  const isPdf = /\.pdf$/i.test(filename) || blob.type === 'application/pdf';
  const outBlob = (forceOctet || isPdf) ? new Blob([blob], { type: 'application/octet-stream' }) : blob;
  const url = URL.createObjectURL(outBlob);
  const safeName = String(filename || 'download').replace(/[\\/:*?"<>|]+/g, '-');
  const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const a = document.createElement('a');
  a.href = url; a.download = safeName; a.rel = 'noopener'; a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  // Some embedded / iOS browsers silently ignore a[download]; open the file in a tab so the user can still save it.
  if ((inFrame || ios) && isPdf) {
    const pdfUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
    try { window.open(pdfUrl, '_blank'); } catch { }
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 120000);
  }
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 120000);
}

/* Load the client-side PDF engine (local copy first, then CDNs). Resolves true/false. */
let _pdfLibP = null;
function loadPdfLib() {
  if (window.html2pdf) return Promise.resolve(true);
  if (_pdfLibP) return _pdfLibP;
  const srcs = ['/vendor/html2pdf.bundle.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.3/html2pdf.bundle.min.js', 'https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.3/dist/html2pdf.bundle.min.js'];
  const tryOne = src => new Promise(res => {
    const s = document.createElement('script'); let done = false;
    const fin = ok => { if (!done) { done = true; clearTimeout(tm); res(ok && !!window.html2pdf); } };
    const tm = setTimeout(() => fin(false), 12000);
    s.src = src; s.onload = () => fin(true); s.onerror = () => fin(false); document.head.appendChild(s);
  });
  _pdfLibP = (async () => { for (const s of srcs) { if (await tryOne(s)) return true; } return false; })().then(ok => { if (!ok) _pdfLibP = null; return ok; });
  return _pdfLibP;
}
window.loadPdfLib = loadPdfLib;

function postPrintForm(html, orient = 'portrait', title = 'Document', margin = '5mm') {
  const f = document.createElement('form');
  f.method = 'POST'; f.action = '/api/print-view-form'; f.target = '_blank'; f.style.display = 'none';
  const add = (name, val) => { const inp = document.createElement('input'); inp.type = 'hidden'; inp.name = name; inp.value = val; f.appendChild(inp); };
  add('token', getToken()); add('html', html); add('orient', orient); add('size', 'A4'); add('margin', margin); add('title', title); add('lang', lang);
  document.body.appendChild(f); f.submit(); f.remove();
}
function openSheetPrint(html, orient = 'landscape', title = 'Document') {
  const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();
  if (inFrame) {
    postPrintForm(html, orient, title, '5mm');
    return;
  }
  closeModal();
  const pa = $('#printArea');
  if (!pa || !window.PrintStudio) return printHtml(html, orient, '5mm');
  pa.classList.add('pp-active');
  window.__PP_PAGE_STYLE__ = $('#pageStyle');
  PrintStudio.mount(pa, {
    html,
    defaultOrient: orient,
    token: getToken(),
    lang,
    initPrefs: (S && S.printPrefs) || {},
    isOverlay: true,
    onCancel: () => { pa.classList.remove('pp-active'); pa.innerHTML = ''; }
  });
}

function uiConfirm(msg) {
  return new Promise(resolve => {
    const m = modal(`<div class="mh"><h3>${lang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}</h3><button class="btn sm" id="cfX">✕</button></div>
      <p style="margin:6px 0 16px;font-size:14px">${esc(msg)}</p>
      <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" id="cfNo">${t('cancel')}</button><button class="btn danger" id="cfYes">${t('del') || 'OK'}</button></div>`);
    const done = val => { closeModal(); resolve(val); };
    $('#cfX', m).onclick = $('#cfNo', m).onclick = () => done(false);
    $('#cfYes', m).onclick = () => done(true);
  });
}

async function downloadFile(url, fallbackName) {
  toast(t('downloading') || 'Downloading...');
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + getToken() } });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Download failed');
  const cd = r.headers.get('Content-Disposition') || '', m = /filename="?([^";]+)"?/.exec(cd);
  const b = await r.blob();
  triggerBlobDownload(b, m ? m[1] : fallbackName);
  toast(t('saved_ok') || 'Downloaded');
}

const PDF_CLONE_CSS = `
  *{box-sizing:border-box}
  body{font-family:"Noto Sans Bengali","Inter","Segoe UI",Arial,sans-serif;color:#000;background:#fff;margin:0;padding:0}
  .ps{width:100%;background:#fff;color:#000}
  .ps .ph1{display:flex;flex-direction:column;gap:3px;align-items:center;justify-content:center;text-align:center;margin-bottom:8px}
  .ps .ph1 img,.p-logo{height:44px;max-height:48px;object-fit:contain}
  .ps h2,.p-title{font-size:15px;margin:4px 0 8px;text-align:center;color:#000}
  table{width:100%;border-collapse:collapse;font-size:9.5px;background:#fff}
  th,td{padding:3px 5px;border:1px solid #444;color:#000;background:#fff}
  th{background:#d9e2f3;text-align:center;font-weight:700}
  tr.tot td{font-weight:800;background:#e2efda}
  tr.bs-sec td{font-weight:700;background:#f2f4f8}
  tr.gap-row td{border-left:none!important;border-right:none!important;height:10px;background:#fff!important}
  .g-fs{background:#ddebf7!important}.g-ps{background:#e2efda!important}
  .sub-k th{background:#f2f4f8;font-size:8.5px;font-weight:700}
  .gp-note-wrap{margin-top:10px}.gp-note-tbl{width:50%!important;margin:0!important}
  .gp-note-tbl th,.gp-note-tbl thead th{text-align:center!important}
  .stock-extra-grid{display:flex;gap:24px;justify-content:center;margin-top:12px}
  .stock-extra-tbl{width:auto!important;min-width:250px;border:1.5px solid #000}
  .stock-extra-tbl th{background:#f2f4f8}.stock-extra-tbl td:first-child{font-weight:600}.stock-extra-tbl td.n{text-align:right;font-weight:600}
  .sal-sigs{display:flex;justify-content:space-between;gap:10px;margin-top:34px;padding:0 10px}
  .sal-sig-box,.sal-sigs div{text-align:center;min-width:85px;border-top:1px solid #000;padding-top:4px;font-size:10px;font-weight:700}
  .paper{background:#fff;color:#000;font-family:"Noto Sans Bengali","Times New Roman",serif;font-size:13.5px;line-height:1.65;padding:24px 30px;background-size:100% 100%;background-repeat:no-repeat}
  .paper .lh{display:flex;align-items:center;gap:14px;border-bottom:3px solid #0f2a5c;padding-bottom:10px;margin-bottom:14px}
  .paper .lh img{width:64px;height:64px;object-fit:contain}
  .paper .lh h2{font-size:21px;font-weight:800;color:#0f2a5c;margin:0}
  .paper .lh small{color:#334155;font-size:11.5px;display:block}
  .paper .doc-badge{display:inline-block;border-radius:999px;background:#0f2a5c;color:#fff;padding:5px 20px;font-size:13px;font-weight:800;letter-spacing:1.2px;margin:10px auto}
  .paper .meta{display:flex;justify-content:space-between;margin:12px 0;padding:6px 0;border-bottom:1px solid #cbd5e1;font-size:12.5px;color:#334155}
  .paper .inv-box{border-left:4px solid #2563eb;background:#f1f5f9;padding:10px 14px;margin-bottom:12px;font-size:13px}
  .paper .inv-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px}
  .paper .inv-tbl{width:100%;border-collapse:collapse;margin:12px 0;font-size:12.5px}
  .paper .inv-tbl th{background:#0f2a5c;color:#fff;border:1px solid #0f2a5c;padding:6px 8px;text-align:left}
  .paper .inv-tbl td{border:1px solid #cbd5e1;padding:6px 8px;color:#000;background:#fff}
  .paper .inv-sum{margin-left:auto;width:270px;border-collapse:collapse;font-size:12.5px;margin-top:8px}
  .paper .inv-sum td{padding:5px 8px;border:1px solid #cbd5e1;color:#000;background:#fff}
  .paper .inv-sum tr.gt td{background:#0f2a5c;color:#fff;font-weight:800;font-size:13.5px}
  .paper .inv-codes{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:16px;padding-top:10px;border-top:1px dashed #cbd5e1}
  .paper .inv-bar img{max-height:50px}.paper .inv-qr img{width:80px;height:80px;border:1px solid #cbd5e1;padding:2px;background:#fff}
  .paper .body{white-space:pre-wrap;text-align:justify;margin:12px 0 22px;line-height:1.7}
  .paper .sigs{display:flex;gap:28px;flex-wrap:wrap;justify-content:flex-end;margin-top:34px}
  .paper .sg{text-align:center;min-width:140px;position:relative}
  .paper .sg .im{height:50px;display:flex;align-items:center;justify-content:center}.paper .sg img{max-height:50px;max-width:140px}
  .paper .sg .st{position:absolute;right:-16px;top:-6px;opacity:.85}.paper .sg .st img{max-height:68px;max-width:85px}
  .paper .sg hr{border:0;border-top:1px solid #0f2a5c;margin:4px 0}
`;

async function downloadHtmlAsPdf(elementOrHtml, filename = 'document.pdf', orient = 'portrait') {
  const fname = filename.endsWith('.pdf') ? filename : filename + '.pdf';
  await loadPdfLib();
  toast(t('downloading') || 'PDF...');
  if (window.html2pdf) {
    const wrap = document.createElement('div');
    const pxW = orient === 'landscape' ? 1080 : 794;
    wrap.style.cssText = `position:fixed;left:-12000px;top:0;width:${pxW}px;background:#fff;color:#000;padding:10px;z-index:-1`;
    let isTemp = false;
    if (typeof elementOrHtml === 'string') {
      wrap.innerHTML = elementOrHtml;
      document.body.appendChild(wrap);
      isTemp = true;
    } else {
      wrap.appendChild(elementOrHtml.cloneNode(true));
      document.body.appendChild(wrap);
      isTemp = true;
    }
    try {
      if (document.fonts) await document.fonts.ready;
      const imgs = $$('img', wrap).filter(im => im.getAttribute('src'));
      await Promise.all(imgs.map(im => im.complete ? 1 : new Promise(r => { im.onload = im.onerror = r; })));
      const target = typeof elementOrHtml === 'string' && elementOrHtml.trim().startsWith('<div class="paper"')
        ? (wrap.firstElementChild || wrap)
        : wrap;
      const blob = await window.html2pdf().set({
        margin: [6, 6, 6, 6],
        filename: fname,
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          windowWidth: pxW,
          onclone: clonedDoc => {
            clonedDoc.querySelectorAll('link[rel="stylesheet"]').forEach(l => l.remove());
            clonedDoc.querySelectorAll('style').forEach(st => {
              if (/color-mix/i.test(st.textContent || '')) st.remove();
            });
            const safeStyle = clonedDoc.createElement('style');
            safeStyle.textContent = PDF_CLONE_CSS;
            clonedDoc.head.appendChild(safeStyle);
          }
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: orient === 'landscape' ? 'landscape' : 'portrait' },
        pagebreak: { mode: ['css', 'legacy'] }
      }).from(target).outputPdf('blob');
      triggerBlobDownload(blob, fname, true);
      toast(t('saved_ok'));
      return true;
    } catch (e) {
      console.warn('html2pdf error:', e);
      toast(lang === 'bn' ? 'PDF তৈরি করা যায়নি' : 'Could not build the PDF', 1);
      return false;
    } finally {
      if (isTemp) wrap.remove();
    }
  }
  toast(lang === 'bn' ? 'PDF ইঞ্জিন লোড হয়নি (ইন্টারনেট দেখুন)' : 'PDF engine could not be loaded (check internet)', 1);
  return false;
}
window.downloadHtmlAsPdf = downloadHtmlAsPdf;
const downloadPdfFromHtml = (el, fname, orient) => downloadHtmlAsPdf(el, fname, orient);

function applyTheme() {
  const h = document.documentElement; h.dataset.theme = theme || S.theme || 'light'; h.lang = lang === 'bn' ? 'bn' : 'en';
  if (S.primary) h.style.setProperty('--pri', S.primary); if (S.accent) h.style.setProperty('--acc', S.accent);
  if (S.sidebar && h.dataset.theme === 'light') h.style.setProperty('--side', S.sidebar); else h.style.removeProperty('--side');
  document.title = S.title || S.company || 'CSD Filling Station';
  const fav = $('#favLink'); if (fav && S.favicon) fav.href = S.favicon;
}
const setLang = l => { lang = l; localStorage.setItem('csd_lang', l); applyTheme(); render(); if (window.refreshCalcLang) window.refreshCalcLang(); if (window.bnRefresh) window.bnRefresh(); };
const setTheme = m => { theme = m; localStorage.setItem('csd_theme', m); applyTheme(); render(); };
const logoHtml = (cls = '') => S.logo ? `<img class="logo ${cls}" src="${esc(S.logo)}" alt="logo">` : `<div class="logo-fb ${cls}">${esc((S.company || 'CSD').split(/\s+/).map(w => w[0]).join('').slice(0, 3).toUpperCase())}</div>`;
const userAvHtml = (cls = 'av', extraStyle = '') => ME && ME.photo
  ? `<img class="${cls}" src="${esc(ME.photo)}" alt="${esc(ME.name || 'User')}" style="${extraStyle}">`
  : `<div class="${cls}" style="${extraStyle}">${esc((ME && ME.name ? ME.name : '?')[0].toUpperCase())}</div>`;
const THEME_ICONS = {
  light: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  dark: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  white: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 3v18"/></svg>`
};
const switchers = (compact = false) => `
  ${ME && ME.role === 'admin' ? `<select id="viewAsSel" class="btn sm" style="font-weight:600;font-size:12px;padding:4px 8px;max-width:145px;background:var(--hov)" title="${t('view_as')}">
    <option value="admin" ${VIEW_AS_ROLE === 'admin' ? 'selected' : ''}>${t('view_admin')}</option>
    <option value="moderator" ${VIEW_AS_ROLE === 'moderator' ? 'selected' : ''}>${t('view_moderator')}</option>
    <option value="view" ${VIEW_AS_ROLE === 'view' ? 'selected' : ''}>${t('view_viewer')}</option>
  </select>` : ''}
  <div class="seg${compact ? ' seg-sm' : ''}">${['en', 'bn'].map(l => `<button class="${lang === l ? 'on' : ''}" data-lang="${l}">${l === 'en' ? 'EN' : 'বাং'}</button>`).join('')}</div>
  <div class="seg${compact ? ' seg-sm' : ''}">${['light', 'dark', 'white'].map(m => `<button class="${(theme || S.theme || 'light') === m ? 'on' : ''}" data-theme="${m}" title="${esc(t(m))}" aria-label="${esc(t(m))}" style="display:inline-flex;align-items:center;justify-content:center;padding:${compact ? '4px 7px' : '5px 9px'}">${THEME_ICONS[m]}</button>`).join('')}</div>`;

function bindSwitchers(root) {
  $$('[data-lang]', root).forEach(b => b.onclick = () => setLang(b.dataset.lang));
  $$('[data-theme]', root).forEach(b => b.onclick = () => setTheme(b.dataset.theme));
  const va = $('#viewAsSel', root);
  if (va) {
    va.onclick = e => e.stopPropagation();
    va.onchange = e => { VIEW_AS_ROLE = e.target.value; localStorage.setItem('csd_view_as', VIEW_AS_ROLE); render(); };
  }
}
function modal(html, big) { const m = $('#modal'); m.hidden = false; m.innerHTML = `<div class="modal ${big ? 'big' : ''}">${html}</div>`; m.onmousedown = e => { if (e.target === m) closeModal(); }; return m; }
const closeModal = () => { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; };

// image upload (client-side downscale -> /api/upload -> url)
function fileToDataUrl(file, max, forcePng) {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = () => rej(new Error('Read failed'));
    fr.onload = () => {
      if (!/^image\//.test(file.type) || file.type === 'image/gif' || file.type === 'image/svg+xml') return res(fr.result);
      const im = new Image(); im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL(forcePng || file.type === 'image/png' ? 'image/png' : 'image/jpeg', .9));
      }; im.onerror = () => rej(new Error('Bad image')); im.src = fr.result;
    }; fr.readAsDataURL(file);
  });
}
const DOC_MIME = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', pdf: 'application/pdf' };
async function uploadFile(file, max = 1400) { let data = await fileToDataUrl(file, max); if (!/^image\//.test(file.type)) { const mt = DOC_MIME[file.name.split('.').pop().toLowerCase()]; if (mt) data = data.replace(/^data:[^;]*;/, 'data:' + mt + ';'); } return (await api('upload', { method: 'POST', body: { data } })).url; }
function imgField(label, obj, key, opt = {}) {
  const id = 'f' + Math.random().toString(36).slice(2, 8); setTimeout(() => {
    const inp = $('#' + id), box = $('#' + id + 'b'), rm = $('#' + id + 'r'); if (!inp) return;
    const show = () => { box.style.backgroundImage = obj[key] ? `url("${obj[key]}")` : ''; box.textContent = obj[key] ? '' : t('upload'); };
    inp.onchange = async () => { if (!inp.files[0]) return; try { obj[key] = await uploadFile(inp.files[0], opt.max || 1400); show(); opt.onchange && opt.onchange(); } catch (e) { toast(e.message, 1); } };
    rm.onclick = () => { obj[key] = ''; show(); opt.onchange && opt.onchange(); }; show();
  });
  return `<div><label>${esc(label)}</label><div class="imgbox" id="${id}b"></div><div class="row mt" style="gap:6px"><input type="file" id="${id}" accept="image/*" class="fit" style="flex:1"><button type="button" class="btn sm fit" id="${id}r">${t('remove_img')}</button></div></div>`;
}

/* Broken / missing avatar image -> fall back to initials instead of alt text */
document.addEventListener('error', e => {
  const im = e.target;
  if (!im || im.tagName !== 'IMG' || !im.matches('.av,.staff-pub-av,.ph,.up-av-lg')) return;
  const d = document.createElement('div');
  d.className = im.className; d.style.cssText = im.style.cssText;
  d.textContent = (im.getAttribute('alt') || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  im.replaceWith(d);
}, true);

/* ===== boot / auth ===== */
async function boot() {
  try { S = await api('public'); } catch (e) { }
  if (!lang) lang = S.lang || 'bn';
  if (getToken()) { try { ME = await api('me'); S = { ...S, ...(await api('settings')) }; } catch (e) { ME = null; } }
  applyTheme(); render();
}
function logout() { clearToken(); ME = null; MD = null; location.hash = '#/home'; render(); }

/* ===== PUBLIC HOME PAGE ===== */
function renderHome() {
  const svcs = (S.homeServices || []).filter(x => x.active !== false);
  const pubStaff = S.staff || [];
  const showStaffSec = S.showStaffOnHome !== false;
  const staffSecTitle = (lang === 'bn' && S.homeStaffTitleBn) ? S.homeStaffTitleBn : (S.homeStaffTitle || t('our_management'));
  const heroTitle = lang === 'bn' && S.heroTitleBn ? S.heroTitleBn : (S.heroTitle || S.company || 'CSD Filling Station');
  const heroSub = lang === 'bn' && S.heroSubtitleBn ? S.heroSubtitleBn : (S.heroSubtitle || S.parentSub || '');
  const aboutTxt = lang === 'bn' && S.aboutTextBn ? S.aboutTextBn : (S.aboutText || '');
  const heroBg = S.heroBg || S.loginBg || '';
  const admHome = isAdmin();
  const reloadHome = async () => {
    try { S = { ...S, ...(await api('public')) }; } catch { }
    try { if (getToken()) ME = await api('me'); } catch { }
    renderHome();
  };

  $('#root').innerHTML = `<div class="pub-wrap">
    <header class="pub-nav">
      <a href="#/home" class="pub-brand">${logoHtml()}<div><b>${esc(S.company || 'CSD Filling Station')}</b><small>${esc(S.parentOrg || 'CSD Bangladesh')}</small></div></a>
      <nav class="pub-links">
        <a href="#/home">${t('home')}</a>
        <a href="#sec-services" data-scroll="sec-services">${t('services')}</a>
        ${showStaffSec ? `<a href="#sec-staff" data-scroll="sec-staff">${t('home_nav_mg')}</a>` : ''}
        <a href="#sec-contact" data-scroll="sec-contact">${t('contact')}</a>
      </nav>
      <div class="pub-actions">
        ${ME ? `<a href="#/dashboard" class="btn sm pri">${t('go_dash')}</a>` : `<a href="#/login" class="btn sm pri">${t('login')}</a>`}
        ${userMenuHtml(currentRole())}
      </div>
    </header>

    <section class="pub-hero" style="${heroBg ? `background-image:url('${esc(heroBg)}')` : ''}">
      <div class="pub-hero-in">
        <div>
          <div class="pub-badge">${S.parentLogo ? `<img src="${esc(S.parentLogo)}" style="height:20px;width:20px;object-fit:contain;border-radius:4px">` : svgIcon('building')} ${esc(S.parentOrg || 'CSD Bangladesh')} — ${esc(S.parentSub || '')}</div>
          <h1>${esc(heroTitle)}</h1>
          <p style="font-weight:600;opacity:.95;margin-bottom:8px">${esc(heroSub)}</p>
          <p>${esc(aboutTxt)}</p>
          <div class="row fit" style="gap:10px">
            <a href="#sec-services" data-scroll="sec-services" class="btn pri">${svgIcon('purchase')}<span style="margin-left:6px">${t('view_services')}</span></a>
            <a href="#sec-contact" data-scroll="sec-contact" class="btn" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)">${svgIcon('contact')}<span style="margin-left:6px">${t('contact')}</span></a>
            ${!ME ? `<a href="#/login" class="btn" style="background:#fff;color:#0f172a">${t('login')}</a>` : ''}
          </div>
        </div>
        <div class="pub-rates">
          ${S.showRatesOnHome && S.rates ? `<h3>${svgIcon('purchase')}${t('live_rates')}</h3>
          <div class="rate-row">
            <div class="rate-box"><small>${lang === 'bn' ? 'অকটেন' : 'Octane'}</small><b>৳ ${fm(n(S.rates.octSell))}</b><small>${t('per_ltr')}</small></div>
            <div class="rate-box"><small>${lang === 'bn' ? 'ডিজেল' : 'Diesel'}</small><b>৳ ${fm(n(S.rates.dslSell))}</b><small>${t('per_ltr')}</small></div>
          </div>` : ''}
          <div style="margin-top:14px;font-size:13px;line-height:1.7">
            <div>${svgIcon('clock')}<b>${t('open_hours')}:</b> ${esc(fi(S.openHours || '24/7'))}</div>
            ${S.managerPhone ? `<div>${svgIcon('phone')}<b>${t('manager_mobile')}:</b> ${esc(fi(S.managerPhone))}</div>` : ''}
            <div>${svgIcon('contact')}${esc(S.address || '')}</div>
          </div>
        </div>
      </div>
    </section>

    <section class="pub-sec" id="sec-services">
      <div class="pub-sec-h"><h2>${t('our_services')}</h2><p>${esc(S.company || 'CSD Filling Station')} — ${esc(S.address || '')}</p></div>
      <div class="svc-grid">
        ${svcs.map(s => `<div class="svc-card">
          <div class="svc-img" style="${s.image ? `background-image:url('${esc(s.image)}')` : ''}">${s.image ? '' : svgIcon('services')}</div>
          <div class="svc-body">
            <h3>${esc(lang === 'bn' && s.titleBn ? s.titleBn : s.title)}</h3>
            <p>${esc(lang === 'bn' && s.descBn ? s.descBn : s.desc)}</p>
          </div>
        </div>`).join('')}
      </div>
    </section>

    ${showStaffSec ? `<section class="pub-sec" id="sec-staff" style="padding-top:16px">
      <div class="pub-sec-h"><h2>${esc(staffSecTitle)}</h2><p>${esc(S.company || 'CSD Filling Station')}</p></div>
      ${admHome ? `<div class="home-mg-bar">
        <button type="button" class="btn pri sm" id="homeAddStaff">＋ ${t('staff_add')}</button>
        <span class="muted" style="font-size:12px">${lang === 'bn' ? 'হোম পেজ থেকেই ম্যানেজমেন্ট তথ্য যোগ, এডিট ও সিরিয়াল পরিবর্তন করতে পারবেন' : 'Add, edit, delete or reorder management directly from Home'}</span>
      </div>` : ''}
      ${pubStaff.length ? `<div class="staff-pub-grid">
        ${pubStaff.map((x, idx) => {
          const nm = (lang === 'bn' && x.nameBn) || x.name, ds = (lang === 'bn' && x.designationBn) || x.designation;
          const extras = Array.isArray(x.extra) ? x.extra.filter(e => e.k || e.v) : [];
          return `<article class="staff-pub-card">
          <div class="staff-pub-band"></div>
          ${x.photo ? `<img class="staff-pub-av" src="${esc(x.photo)}" alt="${esc(nm)}" loading="lazy">` : `<div class="staff-pub-av">${initials(nm)}</div>`}
          <h3 class="staff-pub-name">${esc(nm)}</h3>
          ${ds ? `<span class="staff-pub-role">${esc(ds)}</span>` : ''}
          <ul class="staff-pub-meta">
            ${x.phone ? `<li>${svgIcon('phone')}<a href="tel:${esc(String(x.phone).replace(/[^\d+]/g, ''))}">${esc(fi(x.phone))}</a></li>` : ''}
            ${x.email ? `<li>${svgIcon('mail')}<a href="mailto:${esc(x.email)}" data-nobn>${esc(x.email)}</a></li>` : ''}
            ${x.address ? `<li>${svgIcon('contact')}<span>${esc(x.address)}</span></li>` : ''}
          </ul>
          ${extras.length ? `<dl class="staff-pub-extra">${extras.map(e => `<div><dt>${esc(e.k)}</dt><dd>${esc(fi(e.v))}</dd></div>`).join('')}</dl>` : ''}
          ${admHome ? `<div class="staff-pub-actions">
            <button type="button" class="btn sm" title="${lang === 'bn' ? 'উপরে' : 'Move up'}" data-hsu="${idx}" ${idx === 0 ? 'disabled' : ''}>▲</button>
            <button type="button" class="btn sm" title="${lang === 'bn' ? 'নিচে' : 'Move down'}" data-hsdn="${idx}" ${idx === pubStaff.length - 1 ? 'disabled' : ''}>▼</button>
            <button type="button" class="btn sm" data-hse="${esc(x.id)}">${t('edit')}</button>
            <button type="button" class="btn sm danger" data-hsd="${esc(x.id)}">${t('del')}</button>
          </div>` : ''}
        </article>`; }).join('')}
      </div>` : `<div class="card muted" style="text-align:center;padding:24px">${t('no_staff')}</div>`}
    </section>` : ''}

    <section class="pub-sec" id="sec-contact" style="padding-top:10px">
      <div class="grid g2">
        <div class="card">
          <h3 style="margin-bottom:12px;color:var(--pri)">${svgIcon('contact')}${t('station_contact')}</h3>
          <p style="margin:6px 0"><b>${esc(S.company || 'CSD Filling Station')}</b></p>
          <p style="margin:6px 0" class="muted">${esc(S.address || '')}</p>
          ${S.managerPhone ? `<p style="margin:8px 0">${svgIcon('phone')}<b>${t('manager_mobile')}:</b> ${esc(fi(S.managerPhone))}</p>` : ''}
          ${S.email ? `<p style="margin:8px 0">${svgIcon('mail')}<b>${t('email')}:</b> ${esc(S.email)}</p>` : ''}
          ${S.openHours ? `<p style="margin:8px 0">${svgIcon('clock')}<b>${t('open_hours')}:</b> ${esc(fi(S.openHours))}</p>` : ''}
          ${S.mapUrl ? `<a target="_blank" rel="noopener" href="${esc(S.mapUrl)}" class="btn pri mt">${svgIcon('map')}${t('view_map')}</a>` : ''}
        </div>
        <div class="card">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
            ${S.parentLogo ? `<img src="${esc(S.parentLogo)}" style="width:48px;height:48px;object-fit:contain">` : ''}
            <div><h3 style="color:var(--pri)">${svgIcon('building')}${esc(S.parentOrg || 'CSD Bangladesh')}</h3><small class="muted">${esc(S.parentSub || '')}</small></div>
          </div>
          <p style="margin:8px 0"><b>${t('head_office')}:</b> ${esc(S.headOfficeAddress || '')}</p>
          ${S.headOfficePhone ? `<p style="margin:8px 0">${svgIcon('phone')}${esc(fi(S.headOfficePhone))}</p>` : ''}
          ${S.headOfficeEmail ? `<p style="margin:8px 0">${svgIcon('mail')}${esc(S.headOfficeEmail)}</p>` : ''}
        </div>
      </div>
    </section>

    <footer class="pub-foot">
      <div class="pub-foot-in">
        <div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            ${S.parentLogo ? `<img src="${esc(S.parentLogo)}" style="width:46px;height:46px;object-fit:contain;background:#fff;border-radius:8px;padding:3px">` : logoHtml()}
            <div><b style="font-size:16px">${esc(S.parentOrg || 'CSD Bangladesh')}</b><div style="font-size:12px;opacity:.85">${esc(S.company || '')}</div></div>
          </div>
          <p style="font-size:12.5px;opacity:.9;line-height:1.5">${esc(S.parentSub || '')}</p>
        </div>
        <div>
          <h4>${t('head_office')}</h4>
          <p style="font-size:13px;margin:4px 0">${svgIcon('home')}${esc(S.headOfficeAddress || '')}</p>
          ${S.headOfficePhone ? `<p style="font-size:13px;margin:4px 0">${svgIcon('phone')}${esc(fi(S.headOfficePhone))}</p>` : ''}
          ${S.headOfficeEmail ? `<p style="font-size:13px;margin:4px 0">${svgIcon('mail')}${esc(S.headOfficeEmail)}</p>` : ''}
        </div>
        <div>
          <h4>${t('links_label')}</h4>
          <a href="#/home">${t('home')}</a>
          <a href="#sec-services" data-scroll="sec-services">${t('services')}</a>
          ${showStaffSec ? `<a href="#sec-staff" data-scroll="sec-staff">${t('home_nav_mg')}</a>` : ''}
          <a href="#sec-contact" data-scroll="sec-contact">${t('contact')}</a>
          ${S.facebookUrl ? `<a target="_blank" rel="noopener" href="${esc(S.facebookUrl)}">Facebook</a>` : ''}
          ${S.instagramUrl ? `<a target="_blank" rel="noopener" href="${esc(S.instagramUrl)}">Instagram</a>` : ''}
          ${S.linkedinUrl ? `<a target="_blank" rel="noopener" href="${esc(S.linkedinUrl)}">LinkedIn</a>` : ''}
          <a href="#/login">${ME ? t('go_dash') : t('login')}</a>
        </div>
      </div>
      <div class="pub-foot-btm">${t('copyright_pre')} ${fi(new Date().getFullYear())} ${esc(S.company || 'CSD Filling Station')}. ${t('rights_res')} ${S.developer ? `| ${t('dev_by')} ${esc(S.developer)}` : ''}</div>
    </footer>
  </div>`;
  bindSwitchers($('#root')); bindUserMenu();
  $$('[data-scroll]').forEach(a => a.onclick = e => { e.preventDefault(); const el = $('#' + a.dataset.scroll); if (el) el.scrollIntoView({ behavior: 'smooth' }); });
  if (admHome) {
    const addB = $('#homeAddStaff');
    if (addB) addB.onclick = async () => { STAFF = await api('staff').catch(() => []); staffForm({}, reloadHome, true); };
    $$('[data-hse]', $('#root')).forEach(b => b.onclick = async () => {
      STAFF = await api('staff').catch(() => []);
      const item = STAFF.find(s => s.id === b.dataset.hse);
      if (item) staffForm(item, reloadHome, true);
    });
    $$('[data-hsd]', $('#root')).forEach(b => b.onclick = async () => {
      if (await uiConfirm(t('confirm_del'))) {
        await api('staff/' + b.dataset.hsd, { method: 'DELETE' });
        await reloadHome();
      }
    });
    $$('[data-hsu]', $('#root')).forEach(b => b.onclick = async () => {
      STAFF = await api('staff').catch(() => pubStaff);
      await moveStaff(+b.dataset.hsu, -1, reloadHome);
    });
    $$('[data-hsdn]', $('#root')).forEach(b => b.onclick = async () => {
      STAFF = await api('staff').catch(() => pubStaff);
      await moveStaff(+b.dataset.hsdn, 1, reloadHome);
    });
  }
}

function renderAuth() {
  let mode = S.hasUsers === false ? 'signup' : (hashPage() === 'signup' ? 'signup' : 'login');
  const draw = () => {
    $('#root').innerHTML = `<div class="auth">
    <div class="art" style="${S.loginBg ? `background-image:url('${esc(S.loginBg)}')` : ''}">${logoHtml()}<h1>${esc(S.company || 'CSD Filling Station')}</h1><p>${t('tagline')}</p></div>
    <div style="position:relative;display:flex">
      <div class="tl form-tl" style="position:absolute;top:16px;left:16px;right:16px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <a href="#/home" class="btn sm">← ${t('back_home')}</a>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${guestMenuHtml()}</div>
      </div>
      <form class="form" id="af" autocomplete="on"><h2 style="font-size:26px;margin-bottom:6px">${t(mode)}</h2><p class="muted" style="margin:0 0 12px">${esc(S.title || '')}</p>
      ${S.hasUsers === false ? `<div class="card" style="padding:10px 12px;margin-bottom:12px;background:var(--soft);border-color:var(--pri);font-size:12.5px">${lang === 'bn' ? 'প্রথমবার সেটআপ: কোনো ইউজার নেই, তাই প্রথমে Admin অ্যাকাউন্ট তৈরি (Sign up) করুন।' : 'First-time setup: No users yet. Please Sign up to create the Admin account.'}</div>` : ''}
      <div class="grid">
      ${mode === 'signup' ? `<div><label>${t('fullname')}</label><input name="name" required></div><div class="row"><div><label>${t('post')}</label><input name="post"></div><div><label>${t('rank')}</label><input name="rank"></div></div><div><label>${t('username')}</label><input name="username" required></div><div><label>${t('email')}</label><input name="email" type="email" required></div>` : `<div><label>${t('userOrEmail')}</label><input name="login" required autofocus></div>`}
      <div><label>${t('password')}</label><input name="password" type="password" minlength="${mode === 'signup' ? 6 : 1}" required></div>
      <button class="btn pri" style="justify-content:center;padding:11px">${t(mode)}</button>
      <a href="#" id="sw" style="text-align:center">${t(mode === 'login' ? 'signup' : 'login')}</a>
      <div id="authErr"></div></div></form>
    </div></div>`;
    bindSwitchers($('#root')); bindUserMenu(); $('#sw').onclick = e => { e.preventDefault(); mode = mode === 'login' ? 'signup' : 'login'; draw(); };
    $('#af').onsubmit = async e => {
      e.preventDefault(); const b = Object.fromEntries(new FormData(e.target));
      const errBox = $('#authErr'); if (errBox) errBox.innerHTML = '';
      try { const r = await api(mode, { method: 'POST', body: b }); if (r.pending) { toast(t('pending')); mode = 'login'; return draw(); } setToken(r.token); location.hash = '#/dashboard'; await boot(); }
      catch (er) {
        if (errBox) errBox.innerHTML = `<div class="auth-err-box">${esc(er.message)}</div>`;
      }
    };
  }; draw();
}

/* ===== shell & router ===== */
function guestMenuHtml() {
  return `<button type="button" class="calc-ico-btn" id="openCalcBtn" title="${esc(t('calc_open'))}" aria-label="${esc(t('calc_open'))}">${svgIcon('calc')}</button><div class="user-wrap" id="userWrap">
    <button type="button" class="user-btn guest" id="userBtn" title="${esc(t('language_label'))} / ${esc(t('theme_label'))}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></button>
    <div class="user-pop" id="userPop"><div class="up-ctrl">
      <div class="up-row"><label>${t('language_label')}</label><div class="seg seg-sm">${['en', 'bn'].map(l => `<button class="${lang === l ? 'on' : ''}" data-lang="${l}">${l === 'en' ? 'EN' : 'বাং'}</button>`).join('')}</div></div>
      <div class="up-row"><label>${t('theme_label')}</label><div class="seg seg-sm">${['light', 'dark', 'white'].map(m => `<button class="${(theme || S.theme || 'light') === m ? 'on' : ''}" data-theme="${m}" title="${esc(t(m))}" aria-label="${esc(t(m))}" style="display:inline-flex;align-items:center;justify-content:center;padding:4px 8px">${THEME_ICONS[m]}</button>`).join('')}</div></div>
    </div></div>
  </div>`;
}
function userMenuHtml(role) {
  if (!ME) return guestMenuHtml();
  return `<button type="button" class="calc-ico-btn" id="openCalcBtn" title="${esc(t('calc_open'))}" aria-label="${esc(t('calc_open'))}">${svgIcon('calc')}</button><div class="user-wrap" id="userWrap">
    <button type="button" class="user-btn" id="userBtn" title="${esc(ME.name)}">${userAvHtml('av')}<span>${esc(ME.name)}</span></button>
    <div class="user-pop" id="userPop">
      <div class="up-hd">${userAvHtml('up-av-lg')}<div><b>${esc(ME.name)}</b><small>${esc(ME.username || ME.email || '')} · ${esc(trRole(role))}</small></div></div>
      <div class="up-ctrl">
        ${ME && ME.role === 'admin' ? `<div class="up-row"><label>${t('view_as')}</label><select id="viewAsSel" class="btn sm" style="font-weight:600;font-size:12px;padding:4px 8px;max-width:145px;background:var(--hov)">
          <option value="admin" ${VIEW_AS_ROLE === 'admin' ? 'selected' : ''}>${t('view_admin')}</option>
          <option value="moderator" ${VIEW_AS_ROLE === 'moderator' ? 'selected' : ''}>${t('view_moderator')}</option>
          <option value="view" ${VIEW_AS_ROLE === 'view' ? 'selected' : ''}>${t('view_viewer')}</option>
        </select></div>` : ''}
        <div class="up-row"><label>${t('language_label')}</label><div class="seg seg-sm">${['en', 'bn'].map(l => `<button class="${lang === l ? 'on' : ''}" data-lang="${l}">${l === 'en' ? 'EN' : 'বাং'}</button>`).join('')}</div></div>
        <div class="up-row"><label>${t('theme_label')}</label><div class="seg seg-sm">${['light', 'dark', 'white'].map(m => `<button class="${(theme || S.theme || 'light') === m ? 'on' : ''}" data-theme="${m}" title="${esc(t(m))}" aria-label="${esc(t(m))}" style="display:inline-flex;align-items:center;justify-content:center;padding:4px 8px">${THEME_ICONS[m]}</button>`).join('')}</div></div>
      </div>
      <label class="up-item" style="cursor:pointer;margin:0"><input type="file" id="upPhotoInp" accept="image/*" style="display:none">${svgIcon('camera')}<span>${t('change_photo')}</span></label>
      <button type="button" class="up-item" id="chgPassBtn">${svgIcon('key')}<span>${t('change_password')}</span></button>
      <button type="button" class="up-item bad" id="lo">⏻ ${t('logout')}</button>
    </div>
  </div>`;
}
function bindUserMenu() {
  const btn = $('#userBtn'); if (!btn) return;
  $('#userBtn').onclick = e => { e.stopPropagation(); $('#userPop').classList.toggle('open'); };
  if (!window._userPopOut) { window._userPopOut = true; document.addEventListener('click', e => { const p = $('#userPop'); if (p && !e.target.closest('#userWrap')) p.classList.remove('open'); }); }
  const upPhoto = $('#upPhotoInp');
  if (upPhoto) upPhoto.onchange = async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const url = await fileToDataUrl(f, 360); // stored inside the user record, so it survives redeploys / ephemeral disks
      ME = await api('profile/photo', { method: 'POST', body: { photo: url } });
      toast(t('saved_ok'));
      render();
    } catch (er) { toast(er.message, 1); }
  };
  const openCalcBtn = $('#openCalcBtn');
  if (openCalcBtn) {
    if (window.isCalcOpen) openCalcBtn.classList.toggle('on', !!window.isCalcOpen());
    openCalcBtn.onclick = () => {
      const pop = $('#userPop'); if (pop) pop.classList.remove('open');
      if (window.toggleCalcWidget) window.toggleCalcWidget();
      else if (window.openCalcWidget) window.openCalcWidget();
    };
  }
  const chg = $('#chgPassBtn'); if (chg) chg.onclick = () => {
    $('#userPop').classList.remove('open');
    const m = modal(`<div class="mh"><h3>${t('change_password')}</h3><button class="btn sm" id="cpCl">✕</button></div>
    <div class="mt"><label>${lang === 'bn' ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}</label><input type="password" id="cpOld"></div>
    <div class="mt"><label>${lang === 'bn' ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'New Password (min 6 chars)'}</label><input type="password" id="cpNew"></div>
    <div class="mt"><label>${lang === 'bn' ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm New Password'}</label><input type="password" id="cpCfm"></div>
    <div class="row mt"><div class="fit" style="margin-left:auto"><button class="btn" id="cpCn">${t('cancel')}</button> <button class="btn pri" id="cpSv">${t('save')}</button></div></div>`);
    $('#cpCl', m).onclick = $('#cpCn', m).onclick = closeModal;
    $('#cpSv', m).onclick = async () => {
      const oldPassword = $('#cpOld', m).value, newPassword = $('#cpNew', m).value, cfm = $('#cpCfm', m).value;
      if (!oldPassword || newPassword.length < 6) return toast(lang === 'bn' ? 'কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড দিন' : 'New password must be at least 6 chars', 1);
      if (newPassword !== cfm) return toast(lang === 'bn' ? 'নতুন পাসওয়ার্ড মেলেনি' : 'Passwords do not match', 1);
      try { await api('change-password', { method: 'POST', body: { oldPassword, newPassword } }); toast(t('saved_ok')); closeModal(); } catch (er) { toast(er.message, 1); }
    };
  };
  const lo = $('#lo'); if (lo) lo.onclick = logout;
}

const MENUS = [['dashboard', '▦', 'm_dash'], ['staff', '☺', 'm_staff'], ['motorparts', '⚙', 'm_motorparts'], ['purchase', '⛽', 'm_purchase'], ['audit', '✎', 'm_audit'], ['cheque', '▤', 'm_cheque'], ['salary', '💰', 'm_salary'], ['letter', '✉', 'm_letter'], ['settings', '⚙', 'm_settings']];
const menuList = () => {
  const role = currentRole();
  const hid = S.menuHidden || [];
  const rm = S.roleMenus || {};

  const out = MENUS.filter(m => {
    const key = m[0];
    if (hid.includes(key)) return false;
    if (role === 'view') {
      if (key !== 'dashboard') return false;
    } else if (role === 'moderator') {
      if (key === 'settings') return false;
    } else if (role === 'accountant') {
      if (key === 'settings' || key === 'staff') return false;
    }
    if (rm[key] && rm[key] !== 'all') {
      if (rm[key] === 'admin' && role !== 'admin') return false;
      if (rm[key] === 'moderator' && role === 'view') return false;
    }
    return true;
  });

  return out;
};

const menuLabel = key => (S.menuLabels || {})[key] || t((MENUS.find(m => m[0] === key) || [])[2] || key);
let VIEW = 'home', polOpen = false, salOpen = false;
const hashPage = () => (location.hash.replace(/^#\/?/, '') || 'home');

function showForcePassword() {
  const m = modal(`<div class="mh"><h3>${lang === 'bn' ? 'নতুন পাসওয়ার্ড সেট করুন' : 'Set a new password'}</h3></div>
    <p class="muted">${lang === 'bn' ? 'নিরাপত্তার জন্য প্রথমবার login করে পাসওয়ার্ড বদলাতে হবে।' : 'For security, you must change your password before continuing.'}</p>
    <div class="mt"><label>${lang === 'bn' ? 'বর্তমান (অস্থায়ী) পাসওয়ার্ড' : 'Current (temporary) password'}</label><input type="password" id="fpOld"></div>
    <div class="mt"><label>${lang === 'bn' ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'New password (min 6 chars)'}</label><input type="password" id="fpNew"></div>
    <div class="mt"><label>${lang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}</label><input type="password" id="fpCfm"></div>
    <div class="row mt"><div class="fit" style="margin-left:auto"><button class="btn pri" id="fpSv">${t('save')}</button></div></div>`);
  $('#fpSv', m).onclick = async () => {
    const oldPassword = $('#fpOld', m).value, newPassword = $('#fpNew', m).value, cfm = $('#fpCfm', m).value;
    if (!oldPassword) return toast(lang === 'bn' ? 'বর্তমান পাসওয়ার্ড দিন' : 'Enter current password', 1);
    if (newPassword.length < 6) return toast(lang === 'bn' ? 'কমপক্ষে ৬ অক্ষর দিন' : 'At least 6 characters', 1);
    if (newPassword !== cfm) return toast(lang === 'bn' ? 'পাসওয়ার্ড মেলেনি' : 'Passwords do not match', 1);
    try {
      await api('change-password', { method: 'POST', body: { oldPassword, newPassword } });
    } catch (e) { return toast(e.message, 1); }
    ME.mustChange = false; closeModal(); toast(t('saved_ok')); render();
  };
}
const canSeeCustomSheet = cs => {
  if (!cs || cs.active === false) return false;
  const role = currentRole();
  const hid = S.menuHidden || [];
  const rm = S.roleMenus || {};
  const mKey = 'cs_' + cs.id;
  if (hid.includes(mKey)) return false;
  const reqRole = rm[mKey] || cs.minRole || 'view';
  if (reqRole === 'admin' && role !== 'admin') return false;
  if (reqRole === 'moderator' && role === 'view') return false;
  return true;
};

function render() {
  const raw = hashPage();
  if (raw === 'home') return renderHome();
  if (!ME) {
    if (raw === 'signup' || raw === 'login') return renderAuth();
    location.hash = '#/login';
    return renderAuth();
  }
  if (raw === 'login' || raw === 'signup') { location.hash = '#/dashboard'; return; }
  if (ME.mustChange) { if (!window._fpShown) { window._fpShown = true; showForcePassword(); } }
  else window._fpShown = false;

  let p = raw, repTab = null, csModule = null, salSec = null;
  const activeCustomSheets = (S.customSheets || []).filter(canSeeCustomSheet);
  const polCustomSheets = activeCustomSheets.filter(cs => (cs.placement || 'pol') !== 'menu');
  const menuCustomSheets = activeCustomSheets.filter(cs => cs.placement === 'menu' || cs.placement === 'both');
  if (raw.startsWith('reports/')) {
    const subTab = raw.split('/')[1];
    if (Calc.ORDER.includes(subTab) || (subTab.startsWith('custom_') && polCustomSheets.some(cs => 'custom_' + cs.id === subTab))) {
      p = 'reports'; repTab = subTab; RP.tab = repTab; polOpen = true;
    }
  } else if (raw === 'salary' || raw.startsWith('salary/')) {
    const reqSec = raw.split('/')[1] || 'fs';
    const validSec = typeof SAL_SECTIONS !== 'undefined' && SAL_SECTIONS.some(s => s.id === reqSec) ? reqSec : 'fs';
    p = 'salary'; salSec = validSec; SAL_SEC = validSec; salOpen = true;
  } else if (raw.startsWith('cs/')) {
    const cid = raw.slice(3);
    csModule = activeCustomSheets.find(cs => cs.id === cid) || null;
    if (csModule) p = 'custom_mod';
  }
  const items = menuList();
  if (p !== 'reports' && p !== 'custom_mod' && !items.some(m => m[0] === p)) { location.hash = '#/dashboard'; return; }
  VIEW = p; const cur = items.find(m => m[0] === p) || null;
  const csName = cs => (lang === 'bn' && cs.nameBn) ? cs.nameBn : cs.name;
  const activeCustom = repTab && repTab.startsWith('custom_') ? polCustomSheets.find(cs => 'custom_' + cs.id === repTab) : null;
  const repTitle = repTab ? (activeCustom ? csName(activeCustom) : Calc.getTitle(repTab, S, lang)) : '';
  const salSecObj = (typeof SAL_SECTIONS !== 'undefined' && SAL_SECTIONS.find(s => s.id === (salSec || SAL_SEC))) || null;
  const salSecLabel = salSecObj ? (lang === 'bn' ? salSecObj.nameBn : salSecObj.name) : '';
  const ttl = p === 'custom_mod' && csModule ? ((S.menuLabels || {})['cs_' + csModule.id] || csName(csModule))
    : (p === 'reports' && repTab ? `${t('m_pol')} — ${repTitle}`
      : (p === 'salary' && salSecLabel ? `${menuLabel('salary')} — ${salSecLabel}`
        : (cur ? menuLabel(cur[0]) : t('m_pol'))));

  const role = currentRole();
  const customSubLinks = polCustomSheets.map((cs, cIdx) => `<a href="#/reports/custom_${esc(cs.id)}" class="${p === 'reports' && RP.tab === 'custom_' + cs.id && repTab ? 'on' : ''}">${Calc.ORDER.length + cIdx + 1}. ${esc(csName(cs))}</a>`).join('');
  const polDrop = `<button type="button" class="nav-drop ${polOpen || p === 'reports' ? 'open' : ''}" id="polToggle"><i>${svgIcon('reports')}</i><span>${t('m_pol')}</span><span class="arr">▾</span></button>
    <div class="nav-sub ${polOpen || p === 'reports' ? 'open' : ''}" id="polSub">${Calc.ORDER.map((k, idx) => `<a href="#/reports/${k}" class="${p === 'reports' && RP.tab === k && repTab ? 'on' : ''}">${idx + 1}. ${esc(Calc.getTitle(k, S, lang))}</a>`).join('')}${customSubLinks}</div>`;

  const salList = typeof SAL_SECTIONS !== 'undefined' ? SAL_SECTIONS : [];
  const salDrop = `<button type="button" class="nav-drop ${salOpen || p === 'salary' ? 'open' : ''}" id="salToggle"><i>${svgIcon('salary')}</i><span>${esc(menuLabel('salary'))}</span><span class="arr">▾</span></button>
    <div class="nav-sub ${salOpen || p === 'salary' ? 'open' : ''}" id="salSub">${salList.map((sc, idx) => `<a href="#/salary/${esc(sc.id)}" class="${p === 'salary' && SAL_SEC === sc.id ? 'on' : ''}">${fi(idx + 1)}. ${esc(lang === 'bn' ? sc.nameBn : sc.name)}</a>`).join('')}</div>`;

  const csMenuLinks = menuCustomSheets.map(cs => {
    const lbl = (S.menuLabels || {})['cs_' + cs.id] || csName(cs);
    const ic = ICON_PATHS[cs.icon] ? cs.icon : 'sheet';
    const on = (p === 'custom_mod' && csModule && csModule.id === cs.id) ? 'on' : '';
    return `<a href="#/cs/${esc(cs.id)}" class="${on}"><i>${svgIcon(ic)}</i><span>${esc(lbl)}</span></a>`;
  }).join('');

  let csLinksInjected = false, polInjected = false;
  let navHtml = items.map(m => {
    if (m[0] === 'salary') return salDrop;
    const link = `<a href="#/${m[0]}" class="${m[0] === p && !repTab ? 'on' : ''}"><i>${svgIcon(m[0])}</i>${esc(menuLabel(m[0]))}</a>`;
    if (m[0] === 'settings') { csLinksInjected = true; return csMenuLinks + link; }
    if (m[0] === 'dashboard' && role === 'view') { polInjected = true; return link + polDrop; }
    if (m[0] === 'motorparts') { polInjected = true; return link + polDrop; }
    if (m[0] === 'purchase' && !polInjected) { polInjected = true; return polDrop + link; }
    return link;
  }).join('');

  if (!csLinksInjected && csMenuLinks) navHtml += csMenuLinks;
  if (!polInjected) navHtml += polDrop;

  const bannerHtml = (ME && ME.role === 'admin' && VIEW_AS_ROLE !== 'admin') ? `<div class="view-as-banner">
    <span>${em('👁️ ')}${lang === 'bn' ? `বর্তমানে <b>${esc(trRole(VIEW_AS_ROLE))}</b> ভিউ মোডে দেখছেন (অ্যাডমিন প্রিভিউ)।` : `Viewing app as <b>${esc(trRole(VIEW_AS_ROLE))}</b> (Admin Preview).`}</span>
    <button type="button" id="resetViewAsBtn">${t('switch_admin') || 'Switch to Admin'}</button>
  </div>` : '';

  $('#root').innerHTML = `<div class="app"><aside class="side" id="side"><div class="brand">${logoHtml()}<b>${esc(S.company || 'CSD')}<small>${t('app_sub')}</small></b><button class="btn sm side-close" id="sideClose" type="button">✕</button></div>
  <nav class="nav">
    <a href="#/home"><i>${svgIcon('home')}</i>${t('home')}</a>
    ${navHtml}
  </nav>
  <div class="foot">${esc(S.developer || '')}<br>${esc(S.domain || '')}</div></aside><div class="side-bg" id="sideBg"></div>
  <div class="main"><header class="top"><button class="btn burger" id="bg">☰</button><h2>${esc(ttl)}</h2>
  ${userMenuHtml(role)}</header>
  <main class="view" id="view">${bannerHtml}<div id="viewIn"></div></main></div></div>`;

  bindSwitchers($('#root'));
  const resetBtn = $('#resetViewAsBtn');
  if (resetBtn) resetBtn.onclick = () => { VIEW_AS_ROLE = 'admin'; localStorage.setItem('csd_view_as', 'admin'); render(); };

  bindUserMenu();
  const isMobile = () => window.innerWidth <= 900;
  const openSide = () => {
    const s = $('#side');
    if (isMobile()) { s.classList.add('open'); s.classList.remove('collapsed'); document.body.classList.remove('side-collapsed'); }
    else { s.classList.remove('collapsed'); document.body.classList.remove('side-collapsed'); }
  };
  const closeSide = () => {
    const s = $('#side');
    if (isMobile()) { s.classList.remove('open'); }
    else { s.classList.add('collapsed'); document.body.classList.add('side-collapsed'); }
  };
  $('#bg').onclick = () => {
    const s = $('#side');
    if (isMobile()) s.classList.toggle('open');
    else {
      if (s.classList.contains('collapsed')) openSide();
      else closeSide();
    }
  };
  $('#sideClose').onclick = $('#sideBg').onclick = closeSide;
  const pt = $('#polToggle'); if (pt) pt.onclick = () => { polOpen = !polOpen; pt.classList.toggle('open', polOpen); $('#polSub').classList.toggle('open', polOpen); };
  const st = $('#salToggle'); if (st) st.onclick = () => { salOpen = !salOpen; st.classList.toggle('open', salOpen); $('#salSub').classList.toggle('open', salOpen); };
  $$('.nav a').forEach(a => a.onclick = () => { if (isMobile()) closeSide(); });
  const targetElem = $('#viewIn') || $('#view');
  if (p === 'custom_mod' && csModule) {
    pgCustomModule(targetElem, csModule).catch(e => { targetElem.innerHTML = `<div class="card bad">${esc(e.message)}</div>`; });
    return;
  }
  if (p === 'salary') {
    pgSalary(targetElem, salSec || 'fs').catch(e => { targetElem.innerHTML = `<div class="card bad">${esc(e.message)}</div>`; });
    return;
  }
  const pg = { dashboard: pgDash, motorparts: pgMotorParts, purchase: pgPurchase, audit: pgAudit, cheque: pgCheque, salary: pgSalary, reports: pgReports, staff: pgStaff, letter: pgLetter, settings: pgSettings }[p];
  pg(targetElem).catch(e => { targetElem.innerHTML = `<div class="card bad">${esc(e.message)}</div>`; });
}
window.addEventListener('hashchange', async () => { await flushSave(); closeModal(); render(); });

/* ===== MOVABLE & RESIZABLE ON-SCREEN CALCULATOR ===== */
(function initFloatingCalculator() {
  const LS_KEY = 'csd_calc_v1';
  let st = { open: false, fs: false, x: -1, y: 74, w: 300, h: 420, expr: '', disp: '0', hist: '', resetNext: false };
  try { Object.assign(st, JSON.parse(localStorage.getItem(LS_KEY) || '{}')); } catch { }
  const saveSt = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(st)); } catch { } };
  const clampBox = () => {
    const vw = window.innerWidth || 1000, vh = window.innerHeight || 700;
    st.w = Math.min(Math.max(245, st.w || 300), Math.min(640, vw - 16));
    st.h = Math.min(Math.max(330, st.h || 420), Math.min(720, vh - 16));
    if (st.x < 0 || st.x > vw - 80) st.x = Math.max(8, vw - st.w - 20);
    st.x = Math.min(Math.max(4, st.x), Math.max(4, vw - st.w - 4));
    st.y = Math.min(Math.max(4, st.y), Math.max(4, vh - 60));
  };
  const safeEval = exprStr => {
    const clean = String(exprStr || '')
      .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
      .replace(/([0-9.)]+)\s*%/g, '($1/100)');
    if (!clean.trim() || !/^[0-9+\-*/().\s]+$/.test(clean)) return NaN;
    const res = Function(`"use strict"; return (${clean});`)();
    return Number.isFinite(res) ? Math.round(res * 1e10) / 1e10 : NaN;
  };
  const dispFmt = v => toBnNum(String(v).replace(/\*/g, '×').replace(/\//g, '÷'));

  function drawCalc() {
    const btn = $('#openCalcBtn');
    if (btn) btn.classList.toggle('on', !!st.open);
    const dock = $('#calcDock');
    if (!dock) return;
    if (!st.open) { dock.innerHTML = ''; return; }
    clampBox();
    const btns = [
      ['AC', 'fn', 'ac'], ['⌫', 'fn', 'bk'], ['%', 'fn', '%'], ['÷', 'op', '/'],
      ['7', '', '7'], ['8', '', '8'], ['9', '', '9'], ['×', 'op', '*'],
      ['4', '', '4'], ['5', '', '5'], ['6', '', '6'], ['−', 'op', '-'],
      ['1', '', '1'], ['2', '', '2'], ['3', '', '3'], ['+', 'op', '+'],
      ['±', 'fn', 'neg'], ['0', '', '0'], ['.', '', '.'], ['=', 'eq', '=']
    ];
    const boxStyle = st.fs ? 'left:0;top:0;width:100vw;height:100vh;max-width:100vw;max-height:100vh;border-radius:0' : `left:${st.x}px;top:${st.y}px;width:${st.w}px;height:${st.h}px`;
    dock.innerHTML = `<div class="calc-float${st.fs ? ' fs' : ''}" id="calcBox" style="${boxStyle}">
      <div class="calc-head" id="calcDrag">
        <b>🧮 ${esc(t('calculator'))}</b>
        <div class="calc-hbtns">
          <button type="button" class="calc-hbtn" data-csz="s" title="Small">S</button>
          <button type="button" class="calc-hbtn" data-csz="m" title="Medium">M</button>
          <button type="button" class="calc-hbtn" data-csz="l" title="Large">L</button>
          <button type="button" class="calc-hbtn" id="calcFsBtn" title="${esc(st.fs ? (lang === 'bn' ? 'ছোট করুন' : 'Exit full screen') : (lang === 'bn' ? 'ফুল স্ক্রিন' : 'Full screen'))}">${st.fs ? '🗗' : '⛶'}</button>
          <button type="button" class="calc-hbtn" id="calcCloseBtn" title="${esc(t('close'))}">✕</button>
        </div>
      </div>
      <div class="calc-screen" title="${lang === 'bn' ? 'ফলাফল কপি করতে ক্লিক করুন' : 'Click value to copy'}">
        <div class="calc-hist">${esc(dispFmt(st.hist || ''))}</div>
        <div class="calc-expr">${esc(dispFmt(st.expr || ''))}</div>
        <div class="calc-val" id="calcValTxt">${esc(dispFmt(st.disp || '0'))}</div>
      </div>
      <div class="calc-grid">
        ${btns.map(([lb, cls, act]) => `<button type="button" class="calc-btn ${cls}" data-cact="${act}">${esc(toBnNum(lb))}</button>`).join('')}
      </div>
      <div class="calc-resize" id="calcResize" title="${lang === 'bn' ? 'টেনে সাইজ বড়-ছোট করুন' : 'Drag corner to resize'}"></div>
    </div>`;

    const box = $('#calcBox', dock);
    const updateScreen = () => {
      const histEl = $('.calc-hist', box), exprEl = $('.calc-expr', box), valEl = $('#calcValTxt', box);
      if (histEl) histEl.textContent = dispFmt(st.hist || '');
      if (exprEl) exprEl.textContent = dispFmt(st.expr || '');
      if (valEl) valEl.textContent = dispFmt(st.disp || '0');
      saveSt();
    };
    const press = act => {
      if (act === 'ac') { st.expr = ''; st.disp = '0'; st.hist = ''; st.resetNext = false; return updateScreen(); }
      if (act === 'bk') {
        if (st.resetNext) { st.expr = ''; st.disp = '0'; st.resetNext = false; }
        else if (st.expr) { st.expr = st.expr.slice(0, -1); st.disp = st.expr || '0'; }
        return updateScreen();
      }
      if (act === 'neg') {
        const cur = safeEval(st.expr || st.disp);
        if (Number.isFinite(cur) && cur !== 0) {
          const nv = String(-cur);
          st.expr = nv; st.disp = nv; st.resetNext = false;
        }
        return updateScreen();
      }
      if (act === '=') {
        const target = st.expr || st.disp;
        const r = safeEval(target);
        if (!Number.isFinite(r)) { st.disp = lang === 'bn' ? 'ত্রুটি' : 'Error'; st.resetNext = true; }
        else { st.hist = target + ' ='; st.disp = String(r); st.expr = String(r); st.resetNext = true; }
        return updateScreen();
      }
      const isOp = ['+', '-', '*', '/', '%'].includes(act);
      if (st.resetNext) {
        st.expr = isOp ? (st.disp === 'Error' || st.disp === 'ত্রুটি' ? '0' : st.disp) : '';
        st.resetNext = false;
      }
      if (isOp) {
        if (!st.expr) st.expr = '0';
        if (/[+\-*/%]$/.test(st.expr) && act !== '%') st.expr = st.expr.slice(0, -1) + act;
        else st.expr += act;
      } else {
        if (act === '.' && /[0-9]*\.[0-9]*$/.test(st.expr)) return;
        st.expr = (st.expr === '0' && act !== '.') ? act : (st.expr + act);
      }
      const preview = safeEval(st.expr);
      st.disp = Number.isFinite(preview) ? String(preview) : st.expr;
      updateScreen();
    };

    $$('[data-cact]', box).forEach(b => b.onclick = () => press(b.dataset.cact));
    $('#calcFsBtn', box).onclick = () => { st.fs = !st.fs; saveSt(); drawCalc(); };
    $('#calcCloseBtn', box).onclick = () => { st.open = false; saveSt(); drawCalc(); };
    $('#calcValTxt', box).onclick = () => {
      if (navigator.clipboard && st.disp) navigator.clipboard.writeText(String(st.disp)).then(() => toast(lang === 'bn' ? 'কপি হয়েছে: ' + dispFmt(st.disp) : 'Copied: ' + st.disp)).catch(() => { });
    };
    $$('[data-csz]', box).forEach(b => b.onclick = e => {
      e.stopPropagation();
      const map = { s: [260, 355], m: [320, 440], l: [420, 540] }[b.dataset.csz];
      if (map) { st.fs = false; st.w = map[0]; st.h = map[1]; clampBox(); saveSt(); drawCalc(); }
    });

    const dragHd = $('#calcDrag', box);
    dragHd.addEventListener('dblclick', e => { if (!e.target.closest('button')) { st.fs = !st.fs; saveSt(); drawCalc(); } });
    dragHd.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || st.fs) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY, ox = st.x, oy = st.y;
      const move = ev => {
        st.x = ox + (ev.clientX - sx);
        st.y = oy + (ev.clientY - sy);
        clampBox();
        box.style.left = st.x + 'px';
        box.style.top = st.y + 'px';
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        saveSt();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });

    const resGrip = $('#calcResize', box);
    resGrip.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (st.fs) return;
      const sx = e.clientX, sy = e.clientY, ow = st.w, oh = st.h;
      const move = ev => {
        st.w = ow + (ev.clientX - sx);
        st.h = oh + (ev.clientY - sy);
        clampBox();
        box.style.width = st.w + 'px';
        box.style.height = st.h + 'px';
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        saveSt();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });

    if (!window._calcKeyBound) {
      window._calcKeyBound = true;
      window.addEventListener('keydown', ev => {
        if (!st.open) return;
        const tag = ev.target && ev.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable)) return;
        const actMap = { Enter: '=', '=': '=', Backspace: 'bk', Escape: 'ac', '+': '+', '-': '-', '*': '*', '/': '/', '%': '%', '.': '.' };
        const act = /^[0-9]$/.test(ev.key) ? ev.key : actMap[ev.key];
        if (act && window._calcPressFn) { ev.preventDefault(); window._calcPressFn(act); }
      });
    }
    window._calcPressFn = press;
  }

  const syncBtn = () => { const b = $('#openCalcBtn'); if (b) b.classList.toggle('on', !!st.open); };
  window.isCalcOpen = () => !!st.open;
  window.openCalcWidget = () => { st.open = true; if (window.innerWidth <= 600) st.fs = true; saveSt(); drawCalc(); syncBtn(); };
  window.toggleCalcWidget = () => { st.open = !st.open; if (st.open && window.innerWidth <= 600) st.fs = true; saveSt(); drawCalc(); syncBtn(); };
  window.refreshCalcLang = () => { if (st.open) drawCalc(); syncBtn(); };
  if (st.open) setTimeout(() => { drawCalc(); syncBtn(); }, 60);
})();

/* ===== shared month data (Purchase / Audit / Reports) ===== */
/* Auto-save indicator: floating pill (never inside page layout, so buttons/inputs never shift) */
function saveFloat(kind) {
  let el = document.getElementById('saveFloat');
  if (!el) { el = document.createElement('div'); el.id = 'saveFloat'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  clearTimeout(el._t);
  if (!kind) { el.className = ''; return; }
  el.textContent = kind === 'saving' ? t('saving') : '✓ ' + t('saved');
  el.className = 'on ' + kind;
  if (kind === 'saved') el._t = setTimeout(() => { el.className = ''; }, 1600);
}
let MD = null, MDym = '', YM = curYM(), saveT = null;
async function loadMonth(ym) { await flushSave(); YM = ym; DS.ym = ym; MD = await api('month/' + ym); MDym = ym; MD.sales = MD.sales || {}; MD.purchases = MD.purchases || []; }
function touch() {
  if (!canEdit()) return;
  saveFloat('saving');
  clearTimeout(saveT);
  saveT = setTimeout(doSave, 700);
}
async function doSave() {
  saveT = null;
  try {
    await api('month/' + MDym, { method: 'PUT', body: MD });
    saveFloat('saved');
  } catch (e) { saveFloat(''); toast(e.message, 1); }
}
async function flushSave() {
  if (saveT) { clearTimeout(saveT); await doSave(); }
  if (typeof flushSalarySave === 'function') await flushSalarySave();
}
const monthBar = (extra = '') => `<div class="row mt" style="margin:0 0 14px;align-items:flex-end"><div class="fit"><label>${t('month')}</label><div style="display:flex;align-items:center;gap:6px"><input type="month" id="ym" value="${YM}" style="width:auto">${monthBnHint(YM)}</div></div>${extra}<div class="fit save-slot" id="saveState">${canEdit() ? '' : t('view_only')}</div></div>`;
const bindMonth = fn => $('#ym').onchange = async e => { if (!e.target.value) return; await loadMonth(e.target.value); fn(); };
const dis = () => canEdit() ? '' : 'disabled';

/* ===== DASHBOARD ===== */
const KPI_FS = [
  ['purchase', 'c_purchase', 'tk_unit', '#6366f1'],
  ['fuelCash', 'c_cash', 'tk_unit', '#16a34a'],
  ['fuelCredit', 'c_credit', 'tk_unit', '#f59e0b'],
  ['fuelGross', 'c_gross', 'tk_unit', '#0ea5e9'],
  ['fuelLtr', 'c_fuel_ltr', 'ltr_unit', '#8b5cf6'],
  ['fuelTk', 'c_fuel_tk', 'tk_unit', '#ec4899'],
  ['octLtr', 'c_oct_ltr', 'ltr_unit', '#ef4444'],
  ['octTk', 'c_oct_tk', 'tk_unit', '#f97316'],
  ['dslLtr', 'c_dsl_ltr', 'ltr_unit', '#14b8a6'],
  ['dslTk', 'c_dsl_tk', 'tk_unit', '#06b6d4'],
  ['fuelNet', 'c_net', 'tk_unit', '#22c55e'],
  ['fuelAvg', 'c_avg', 'tk_unit', '#a855f7']
];
const KPI_MP = [
  ['parts', 'c_mp_sell', 'tk_unit', '#84cc16'],
  ['motorCogs', 'c_mp_cogs', 'tk_unit', '#f97316'],
  ['motorGross', 'c_mp_gross', 'tk_unit', '#10b981'],
  ['motorExp', 'c_mp_exp', 'tk_unit', '#ef4444']
];
const KPI_MP_STOCK = [
  ['mpOpen', 'mp_open_stock', 'tk_unit', '#1e3a8a'],
  ['mpPur', 'mp_pur_val', 'tk_unit', '#2563eb'],
  ['mpTotStock', 'mp_tot_stock', 'tk_unit', '#0284c7'],
  ['mpSale', 'tsale', 'tk_unit', '#0ea5e9'],
  ['mpClose', 'mp_close_stock', 'tk_unit', '#1d4ed8']
];
const KPI = [...KPI_FS, ...KPI_MP, ...KPI_MP_STOCK];
const DS = { mode: 'daily', ym: curYM(), year: new Date().getFullYear(), from: curYM() + '-01', to: todayStr(), key: 'fuelTk' };
const periodM = (from, to) => api(`period?from=${from}&to=${to}`).then(r => r.M);
async function dashData() {
  const key = KPI.some(x => x[0] === DS.key) ? DS.key : 'fuelTk';
  if (DS.mode === 'monthly') {
    const cs = await Promise.all(Array.from({ length: 12 }, async (_, i) => { const ym = DS.year + '-' + String(i + 1).padStart(2, '0'), f = ym + '-01', e = ym + '-' + lastDay(ym); return Calc.compute(await periodM(f, e), { from: f, to: e }); }));
    const t = Calc.addT(cs.map(c => c.t));
    const activeMp = cs.filter(c => c.t.mpOpen || c.t.mpPur || c.t.mpSale || c.t.mpClose);
    if (activeMp.length) {
      t.mpOpen = activeMp[0].t.mpOpen;
      t.mpPur = cs.reduce((a, c) => a + (Number(c.t.mpPur) || 0), 0);
      t.mpSale = cs.reduce((a, c) => a + (Number(c.t.mpSale) || 0), 0);
      t.mpTotStock = activeMp.length === 1 ? activeMp[0].t.mpTotStock : (t.mpOpen + t.mpPur);
      t.mpClose = activeMp[activeMp.length - 1].t.mpClose;
    } else {
      t.mpOpen = 0; t.mpPur = 0; t.mpTotStock = 0; t.mpSale = 0; t.mpClose = 0;
    }
    return { t, series: cs.map((c, i) => [lang === 'bn' ? BN_MONTHS_SHORT[i] : new Date(2000, i, 1).toLocaleString('en-US', { month: 'short' }), c.t[key]]) };
  }
  const from = DS.mode === 'daily' ? DS.ym + '-01' : DS.from, to = DS.mode === 'daily' ? DS.ym + '-' + lastDay(DS.ym) : DS.to;
  if (!from || !to || from > to) throw new Error('Bad range');
  const M = DS.mode === 'daily' ? await api('month/' + DS.ym) : await periodM(from, to);
  const c = Calc.compute(M, DS.mode === 'daily' ? DS.ym : { from, to });
  const isAvgKey = key === 'avg' || key === 'fuelAvg';
  const dayVal = d => key === 'fuelAvg' ? d.fuelTk : key === 'avg' ? d.revenue : d[key];
  if (c.days.length <= 62) return { t: c.t, series: c.days.map(d => [fi(d.date.slice(8)), dayVal(d)]) };
  const g = {}; c.days.forEach(d => { const m = d.date.slice(0, 7); (g[m] = g[m] || { v: 0, dd: 0 }); g[m].v += dayVal(d); g[m].dd += d.hasData ? 1 : 0; });
  return { t: c.t, series: Object.entries(g).map(([m, x]) => [fi(m.slice(2)), isAvgKey ? x.v / (x.dd || 1) : x.v]) };
}
function barChart(series) {
  if (!series.length || series.every(s => !s[1])) return `<p class="muted" style="text-align:center;padding:60px 0">${t('no_data')}</p>`;
  const W = 900, H = 320, L = 64, B = 30, T = 14, vals = series.map(s => s[1]), mx = Math.max(0, ...vals), mn = Math.min(0, ...vals), rg = (mx - mn) || 1;
  const y = v => T + (H - T - B) * (1 - (v - mn) / rg), bw = (W - L - 10) / series.length, ticks = 5;
  let s = `<svg viewBox="0 0 ${W} ${H}">`;
  for (let i = 0; i <= ticks; i++) {
    const v = mn + rg * i / ticks, yy = y(v);
    const lbl = Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e3 ? (v / 1e3).toFixed(0) + 'k' : v.toFixed(0);
    s += `<line x1="${L}" x2="${W - 6}" y1="${yy}" y2="${yy}" stroke="currentColor" opacity=".1"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end">${esc(fi(lbl))}</text>`;
  }
  const step = Math.ceil(series.length / 16);
  series.forEach(([lb, v], i) => {
    const x = L + i * bw + bw * .15, w = bw * .7, y0 = y(0), yy = y(v);
    const topLbl = Math.abs(v) >= 1e5 ? (v / 1e3).toFixed(0) + 'k' : String(Math.round(v));
    s += `<rect class="bar ${v < 0 ? 'neg' : ''}" x="${x}" y="${Math.min(y0, yy)}" width="${w}" height="${Math.max(1, Math.abs(y0 - yy))}" rx="3"><title>${esc(fi(lb))}: ${fm(v)}</title></rect>`;
    if (i % step === 0) s += `<text x="${x + w / 2}" y="${H - 10}" text-anchor="middle">${esc(fi(lb))}</text>`;
    if (series.length <= 14 && v) s += `<text x="${x + w / 2}" y="${(v >= 0 ? yy : yy + 12) - 4}" text-anchor="middle" style="font-weight:700">${esc(fi(topLbl))}</text>`;
  });
  return s + '</svg>';
}
async function pgDash() {
  await flushSave();
  if (!KPI.some(x => x[0] === DS.key)) DS.key = 'fuelTk';
  const v = $('#viewIn') || $('#view');
  v.innerHTML = `<div class="card"><div class="row" style="align-items:center"><div class="fit"><div class="seg">${['daily', 'monthly', 'custom'].map(m => `<button data-m="${m}" class="${DS.mode === m ? 'on' : ''}">${t(m)}</button>`).join('')}</div></div>
  ${DS.mode === 'daily' ? `<div class="fit" style="display:flex;align-items:center;gap:6px"><input type="month" id="dm" value="${DS.ym}" style="width:auto">${monthBnHint(DS.ym)}</div>` : DS.mode === 'monthly' ? `<div class="fit"><input type="number" id="dy" value="${DS.year}" min="2000" max="2100" style="width:110px"></div>` : `<div class="fit"><input type="date" id="df" value="${DS.from}" style="width:auto"></div><div class="fit"><input type="date" id="dt" value="${DS.to}" style="width:auto"></div>`}
  <div class="muted">${t('click_card')}</div></div></div>
  <div id="kp"></div>
  <div class="card chart mt"><h3 id="ct" style="margin-bottom:10px"></h3><div id="cg">${t('loading')}</div></div>`;
  $$('[data-m]').forEach(b => b.onclick = () => { DS.mode = b.dataset.m; pgDash(); });
  const bind = (id, k, num) => { const e = $('#' + id); if (e) e.onchange = () => { DS[k] = num ? +e.value : e.value; pgDash(); }; };
  bind('dm', 'ym'); bind('dy', 'year', 1); bind('df', 'from'); bind('dt', 'to');
  let d; try { d = await dashData(); } catch (e) { $('#cg').innerHTML = `<span class="bad">${esc(e.message)}</span>`; return; }
  const cardBtn = ([k, lb, u, c]) => `<button class="kpi ${DS.key === k ? 'on' : ''}" data-k="${k}" style="--c:${c}"><small>${t(lb)}</small><b>${fm(d.t[k])}</b><em>${t(u)}</em></button>`;
  $('#kp').innerHTML = `
    <div class="dash-sec mt">
      <div class="dash-sec-h"><span class="dash-dot" style="--c:var(--pri)"></span><h3>${esc(t('dash_fs_title'))}</h3></div>
      <div class="kpis">${KPI_FS.map(cardBtn).join('')}</div>
    </div>
    <div class="dash-sec mt">
      <div class="dash-sec-h"><span class="dash-dot" style="--c:#84cc16"></span><h3>${esc(t('dash_mp_title'))}</h3></div>
      <div class="kpis">${KPI_MP.map(cardBtn).join('')}</div>
    </div>
    <div class="dash-sec dash-mp-stock mt">
      <div class="dash-sec-h"><span class="dash-dot" style="--c:#1e3a8a"></span><h3>${esc(t('dash_mp_stock_title'))}</h3></div>
      <div class="kpis kpis-5">${KPI_MP_STOCK.map(cardBtn).join('')}</div>
    </div>`;
  $$('.kpi').forEach(b => b.onclick = () => { DS.key = b.dataset.k; pgDash(); });
  const cur = KPI.find(x => x[0] === DS.key) || KPI_FS[0];
  const secTag = KPI_MP_STOCK.some(x => x[0] === cur[0]) ? t('dash_mp_stock_title') : KPI_MP.some(x => x[0] === cur[0]) ? t('dash_mp_title') : t('dash_fs_title');
  $('#ct').textContent = `${t('graph_of')} ${secTag} — ${t(cur[1])} (${t(DS.mode)})`;
  $('#cg').innerHTML = barChart(d.series);
}

/* ===== SL DOUBLE-CLICK DRAG & DROP ROW REORDERING ===== */
window.enableRowReorder = function enableRowReorder(tableEl, opts) {
  if (!tableEl || tableEl._reorderBound) return;
  tableEl._reorderBound = true;
  const rowSel = opts.rowSelector || 'tbody tr[data-rsl]';
  const slSel = opts.slSelector || '[data-sl]';
  let activeSrc = null, dropPos = null, holdActive = false, movedOnDrag = false, startY = 0;
  let clickTimer = null, ignoreClickUntil = 0;

  const getRows = () => [...tableEl.querySelectorAll(rowSel)];
  const clearVisuals = () => {
    tableEl.querySelectorAll('.row-drag-src,.drop-above,.drop-below').forEach(el => el.classList.remove('row-drag-src', 'drop-above', 'drop-below'));
    const ban = document.getElementById('slMoveBanner');
    if (ban) ban.remove();
  };
  const showBanner = srcIdx => {
    let ban = document.getElementById('slMoveBanner');
    if (!ban) {
      ban = document.createElement('div');
      ban.id = 'slMoveBanner';
      ban.className = 'sl-move-banner';
      document.body.appendChild(ban);
    }
    ban.innerHTML = lang === 'bn'
      ? `<b>SL ${fi(srcIdx + 1)}</b> সরানো হচ্ছে — দুটি সারির মাঝে টেনে ছাড়ুন বা ক্লিক করুন (বাতিল: Esc)`
      : `Moving <b>SL ${srcIdx + 1}</b> — drag or click between target rows to place (Esc to cancel)`;
  };
  const calcSlot = clientY => {
    const rows = getRows();
    if (!rows.length) return 0;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i].getBoundingClientRect();
      if (clientY < r.top + r.height / 2) return i;
    }
    return rows.length;
  };
  const applyIndicator = slot => {
    const rows = getRows();
    rows.forEach(r => r.classList.remove('drop-above', 'drop-below'));
    if (slot === null || !rows.length) return;
    if (slot < rows.length) rows[slot].classList.add('drop-above');
    if (slot > 0) rows[slot - 1].classList.add('drop-below');
  };
  const cleanup = () => {
    activeSrc = null; dropPos = null; holdActive = false; movedOnDrag = false;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('click', onDocClick, true);
    clearVisuals();
  };
  const commitMove = (srcIdx, rawSlot) => {
    cleanup();
    if (srcIdx === null || rawSlot === null || rawSlot === srcIdx || rawSlot === srcIdx + 1) return;
    const toIdx = rawSlot > srcIdx ? rawSlot - 1 : rawSlot;
    if (toIdx !== srcIdx && typeof opts.onMove === 'function') opts.onMove(srcIdx, toIdx);
  };
  const onMove = ev => {
    if (activeSrc === null) return;
    const slot = calcSlot(ev.clientY);
    dropPos = slot;
    if (Math.abs(ev.clientY - startY) > 6 || (slot !== activeSrc && slot !== activeSrc + 1)) movedOnDrag = true;
    applyIndicator(slot);
  };
  const onUp = ev => {
    if (!holdActive) return;
    holdActive = false;
    const rows = getRows();
    const s = dropPos !== null ? dropPos : calcSlot(ev.clientY);
    if (movedOnDrag && s !== activeSrc && s !== activeSrc + 1 && s >= 0 && s <= rows.length) {
      ignoreClickUntil = Date.now() + 250;
      commitMove(activeSrc, s);
    }
  };
  const onKey = ev => { if (ev.key === 'Escape') cleanup(); };
  const onDocClick = ev => {
    if (activeSrc === null) return;
    if (Date.now() < ignoreClickUntil) { ev.preventDefault(); ev.stopPropagation(); return; }
    if (!tableEl.contains(ev.target)) { cleanup(); return; }
    const rows = getRows();
    const s = calcSlot(ev.clientY);
    ev.preventDefault(); ev.stopPropagation();
    if (s === activeSrc || s === activeSrc + 1) { cleanup(); return; }
    if (s >= 0 && s <= rows.length) commitMove(activeSrc, s);
  };
  const startReorder = (idx, clientY, isHold) => {
    cleanup();
    const rows = getRows();
    if (idx < 0 || idx >= rows.length) return;
    activeSrc = idx; dropPos = idx; holdActive = isHold; movedOnDrag = false; startY = clientY;
    rows[idx].classList.add('row-drag-src');
    showBanner(idx);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
    document.addEventListener('click', onDocClick, true);
  };

  tableEl.addEventListener('pointerdown', e => {
    if (typeof opts.isEditable === 'function' && !opts.isEditable()) return;
    const slCell = e.target.closest(slSel);
    if (!slCell || e.target.closest('button,input,select,a')) return;
    const row = slCell.closest(rowSel);
    if (!row) return;
    const idx = getRows().indexOf(row);
    if (idx < 0) return;
    if (e.detail >= 2) {
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
      e.preventDefault();
      ignoreClickUntil = Date.now() + 260;
      startReorder(idx, e.clientY, true);
    }
  });

  tableEl.addEventListener('dblclick', e => {
    if (typeof opts.isEditable === 'function' && !opts.isEditable()) return;
    const slCell = e.target.closest(slSel);
    if (!slCell || e.target.closest('button,input,select,a')) return;
    if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
    if (activeSrc === null) {
      const row = slCell.closest(rowSel);
      const idx = row ? getRows().indexOf(row) : -1;
      if (idx >= 0) {
        e.preventDefault();
        ignoreClickUntil = Date.now() + 220;
        startReorder(idx, e.clientY, false);
      }
    }
  });

  if (typeof opts.onSingleClick === 'function') {
    tableEl.addEventListener('click', e => {
      if (activeSrc !== null || Date.now() < ignoreClickUntil) return;
      const slCell = e.target.closest(slSel);
      if (!slCell || e.target.closest('button,input,select,a')) return;
      if (e.detail >= 2) {
        if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
        return;
      }
      const row = slCell.closest(rowSel);
      const idx = row ? getRows().indexOf(row) : -1;
      if (idx < 0) return;
      if (clickTimer) clearTimeout(clickTimer);
      clickTimer = setTimeout(() => {
        clickTimer = null;
        if (activeSrc === null) opts.onSingleClick(idx, slCell);
      }, 220);
    });
  }
};

/* ===== PURCHASE ===== */
const P_IN = [['date', 'date', 'date'], ['checkNo', 'check_no', 'text'], ['checkAmount', 'check_amt', 'number'], ['poNo', 'po_no', 'text'], ['dLtr', 'd_ltr', 'number'], ['dRate', 'd_rate', 'number'], ['oLtr', 'o_ltr', 'number'], ['oRate', 'o_rate', 'number'], ['depot', 'depot', 'text'], ['lorry', 'lorry', 'number']];
function pCalc(p) { const dT = n(p.dLtr) * n(p.dRate), oT = n(p.oLtr) * n(p.oRate), tot = dT + oT, diff = tot - n(p.checkAmount); return { dT, oT, tl: n(p.dLtr) + n(p.oLtr), tot, diff, ok: Math.round(diff * 100) === 0 }; }
function pRefresh() {
  const tt = { checkAmount: 0, dLtr: 0, dT: 0, oLtr: 0, oT: 0, tl: 0, tot: 0, diff: 0, lorry: 0 };
  MD.purchases.forEach((p, i) => {
    const c = pCalc(p); ['dT', 'oT', 'tl', 'tot', 'diff'].forEach(k => { const e = $(`[data-pc="${k}${i}"]`); if (e) e.textContent = fm(c[k]); });
    const e = $(`[data-pc="ok${i}"]`); if (e) { e.textContent = c.ok ? '✓' : '✗'; e.className = c.ok ? 'ok' : 'bad'; }
    tt.checkAmount += n(p.checkAmount); tt.dLtr += n(p.dLtr); tt.oLtr += n(p.oLtr); tt.lorry += n(p.lorry); ['dT', 'oT', 'tl', 'tot', 'diff'].forEach(k => tt[k] += c[k]);
  });
  Object.entries(tt).forEach(([k, v]) => { const e = $(`[data-pt="${k}"]`); if (e) e.textContent = fm(v); });
}
function autoIncrementVal(prevStr) {
  if (!prevStr) return '';
  const str = String(prevStr).trim();
  if (!str) return '';
  const m = str.match(/^(.*?)(\d+)$/);
  if (m) {
    const prefix = m[1];
    const numStr = m[2];
    const nextNum = (BigInt(numStr) + 1n).toString();
    const paddedNum = nextNum.padStart(numStr.length, '0');
    return prefix + paddedNum;
  }
  const n = parseInt(str, 10);
  if (!isNaN(n)) return String(n + 1);
  return str;
}

const colLabel = (k, idx, fallback) => (S.sheetColNames && Array.isArray(S.sheetColNames[k]) && S.sheetColNames[k][idx] && String(S.sheetColNames[k][idx]).trim()) ? String(S.sheetColNames[k][idx]).trim() : fallback;

let P_COPY_SRC = null;
async function pgPurchase() {
  if (!MD || MDym !== YM) { await loadMonth(YM); P_COPY_SRC = null; }
  if (P_COPY_SRC !== null && P_COPY_SRC >= MD.purchases.length) P_COPY_SRC = null;
  const v = $('#viewIn') || $('#view'), depots = [...new Set([S.depot, ...MD.purchases.map(p => p.depot)].filter(Boolean))];
  const colsOrder = ['date', 'checkNo', 'checkAmount', 'poNo', 'dLtr', 'dRate', '@dT', 'oLtr', 'oRate', '@oT', '@tl', '@tot', '@diff', '@ok', 'depot', 'lorry'];
  const lbl = { date: 'date', checkNo: 'check_no', checkAmount: 'check_amt', poNo: 'po_no', dLtr: 'd_ltr', dRate: 'd_rate', '@dT': 'd_tot', oLtr: 'o_ltr', oRate: 'o_rate', '@oT': 'o_tot', '@tl': 'tot_ltr', '@tot': 'tot_amt', '@diff': 'diff', '@ok': 'chk', depot: 'depot', lorry: 'lorry' };
  const type = Object.fromEntries(P_IN.map(x => [x[0], x[2]]));
  const edP = canEdit();
  const slHint = edP ? `${lang === 'bn' ? 'SL-এ ক্লিক করে কপি করুন বা ডাবল-ক্লিক করে সারি উপরে/নিচে নিন' : 'Click SL to copy values · Double-click SL to move row up/down'}` : '';
  v.innerHTML = monthBar(`<div><label>${t('default_depot')}</label><input id="depotDef" list="depots" value="${esc(S.depot || '')}" placeholder="Padma Oil" ${isAdmin() ? '' : 'disabled'}></div>
   <div class="fit">${exportBtns()} ${edP ? `<button class="btn pri" id="ba">＋ ${t('add_row')}</button>` : ''}</div>`) +
    `<datalist id="depots">${depots.map(d => `<option value="${esc(d)}">`).join('')}</datalist><p class="muted" style="margin:-4px 0 12px">${t('depot_hint')}${slHint ? ` · <span id="slStatus">${slHint}</span>` : ''}</p>
   <div class="tw"><table id="pt"><thead><tr><th>${esc(colLabel('p', 0, '#'))}</th>${colsOrder.map((k, idx) => `<th>${esc(colLabel('p', idx + 1, t(lbl[k])))}</th>`).join('')}<th></th></tr></thead><tbody>
   ${MD.purchases.map((p, i) => `<tr data-rsl="${i}" class="${P_COPY_SRC === i ? 'sl-src-row' : ''}"><td class="${edP ? 'sl-btn' : ''}${P_COPY_SRC === i ? ' sl-src' : ''}" data-sl="${i}" title="${esc(slHint)}">${i + 1}</td>${colsOrder.map(k => k[0] === '@' ? `<td class="calc" data-pc="${k.slice(1)}${i}"></td>` : k === 'checkAmount' ? `<td><input type="text" inputmode="decimal" data-tk="1" data-i="${i}" data-k="${k}" value="${esc(tkVal(p[k]))}" ${dis()}></td>` : `<td><input class="${type[k] === 'text' ? 'w' : ''}" type="${type[k]}" ${type[k] === 'number' ? 'step="any"' : ''} data-i="${i}" data-k="${k}" value="${esc(p[k] ?? '')}" ${k === 'depot' ? 'list="depots"' : ''} ${dis()}></td>`).join('')}<td>${edP ? `<button class="btn sm danger" data-del="${i}">✕</button>` : ''}</td></tr>`).join('')}
   <tr class="tot"><td colspan="3">${t('total')}</td><td data-pt="checkAmount" class="n"></td><td></td><td data-pt="dLtr" class="n"></td><td></td><td data-pt="dT" class="n"></td><td data-pt="oLtr" class="n"></td><td></td><td data-pt="oT" class="n"></td><td data-pt="tl" class="n"></td><td data-pt="tot" class="n"></td><td data-pt="diff" class="n"></td><td></td><td></td><td data-pt="lorry" class="n"></td><td></td></tr></tbody></table></div>`;
  bindMonth(() => { P_COPY_SRC = null; pgPurchase(); }); pRefresh();

  const handleAutoInc = e => {
    const el = e.target;
    if (!el || !el.dataset) return;
    const i = el.dataset.i, k = el.dataset.k;
    if (i === undefined || (k !== 'checkNo' && k !== 'poNo')) return;
    if (el.value.trim() !== '') return;
    const rIdx = +i;
    let prevVal = '';
    for (let p = rIdx - 1; p >= 0; p--) {
      const v = String(MD.purchases[p]?.[k] ?? '').trim();
      if (v) { prevVal = v; break; }
    }
    if (!prevVal) return;
    const nextVal = autoIncrementVal(prevVal);
    if (nextVal) {
      el.value = nextVal;
      MD.purchases[rIdx][k] = nextVal;
      pRefresh();
      touch();
    }
  };
  const ptEl = $('#pt');
  const syncSlHighlight = () => {
    $$('[data-sl]', ptEl).forEach(td => {
      const on = P_COPY_SRC !== null && +td.dataset.sl === P_COPY_SRC;
      td.classList.toggle('sl-src', on);
      if (td.parentElement) td.parentElement.classList.toggle('sl-src-row', on);
    });
    const st = $('#slStatus');
    if (st) {
      st.innerHTML = P_COPY_SRC !== null
        ? `<b style="color:var(--pri)">${lang === 'bn' ? `SL ${P_COPY_SRC + 1} কপি করা আছে — এখন যে SL-এ বসাতে চান তাতে ক্লিক করুন (বাতিল করতে আবার SL ${P_COPY_SRC + 1}-এ ক্লিক)` : `SL ${P_COPY_SRC + 1} selected — click target SL to paste (click SL ${P_COPY_SRC + 1} again to cancel)`}</b>`
        : slHint;
    }
  };
  if (ptEl) {
    ptEl.addEventListener('focusin', handleAutoInc);
    ptEl.addEventListener('click', e => {
      if (!e.target.closest('[data-sl]')) handleAutoInc(e);
    });
    if (edP) {
      enableRowReorder(ptEl, {
        rowSelector: 'tbody tr[data-rsl]',
        slSelector: '[data-sl]',
        isEditable: () => canEdit(),
        onMove: (fromIdx, toIdx) => {
          P_COPY_SRC = null;
          const [moved] = MD.purchases.splice(fromIdx, 1);
          MD.purchases.splice(toIdx, 0, moved);
          touch();
          pgPurchase();
          toast(lang === 'bn' ? `SL ${fi(fromIdx + 1)} → SL ${fi(toIdx + 1)}-এ নেওয়া হয়েছে` : `Moved SL ${fromIdx + 1} → SL ${toIdx + 1}`);
        },
        onSingleClick: idx => {
          if (P_COPY_SRC === null) {
            P_COPY_SRC = idx;
            syncSlHighlight();
            toast(lang === 'bn' ? `SL ${idx + 1} কপি হয়েছে — এবার লক্ষ্য SL-এ ক্লিক করুন` : `Copied SL ${idx + 1} — click target SL to paste`);
          } else if (P_COPY_SRC === idx) {
            P_COPY_SRC = null;
            syncSlHighlight();
            toast(lang === 'bn' ? 'কপি বাতিল করা হয়েছে' : 'Copy cancelled');
          } else {
            const srcIdx = P_COPY_SRC;
            const src = MD.purchases[srcIdx], tgt = MD.purchases[idx];
            if (src && tgt) {
              ['checkAmount', 'dLtr', 'dRate', 'oLtr', 'oRate', 'lorry'].forEach(fk => {
                tgt[fk] = src[fk] ?? '';
              });
              if (src.depot) tgt.depot = src.depot;
              ['checkAmount', 'dLtr', 'dRate', 'oLtr', 'oRate', 'depot', 'lorry'].forEach(fk => {
                const inp = ptEl.querySelector(`[data-i="${idx}"][data-k="${fk}"]`);
                if (inp) inp.value = fk === 'checkAmount' ? tkVal(tgt[fk]) : (tgt[fk] ?? '');
              });
              pRefresh();
              touch();
              toast(lang === 'bn' ? `SL ${srcIdx + 1}-এর তথ্য SL ${idx + 1}-এ বসানো হয়েছে` : `Copied SL ${srcIdx + 1} values to SL ${idx + 1}`);
            }
            P_COPY_SRC = null;
            syncSlHighlight();
          }
        }
      });
    }
  }

  $('#pt').addEventListener('input', e => { const i = e.target.dataset.i; if (i === undefined) return; MD.purchases[i][e.target.dataset.k] = e.target.dataset.tk ? parseTk(e.target.value) : e.target.type === 'number' ? (e.target.value === '' ? '' : +e.target.value) : e.target.value; pRefresh(); touch(); });
  $$('[data-del]').forEach(b => b.onclick = async () => { if (await uiConfirm(t('confirm_del'))) { P_COPY_SRC = null; MD.purchases.splice(+b.dataset.del, 1); touch(); pgPurchase(); } });
  const ba = $('#ba'); if (ba) ba.onclick = () => {
    const d = YM === curYM() ? todayStr() : YM + '-01';
    const lastNonEmpty = fk => {
      for (let p = MD.purchases.length - 1; p >= 0; p--) {
        const val = String(MD.purchases[p]?.[fk] ?? '').trim();
        if (val) return val;
      }
      return '';
    };
    const nextCheckNo = autoIncrementVal(lastNonEmpty('checkNo'));
    const nextPoNo = autoIncrementVal(lastNonEmpty('poNo'));
    MD.purchases.push({ date: d, checkNo: nextCheckNo, checkAmount: '', poNo: nextPoNo, dLtr: '', dRate: '', oLtr: '', oRate: '', depot: S.depot || '', lorry: '' });
    touch(); pgPurchase();
  };
  $('#depotDef').onchange = async e => { try { S = { ...S, ...(await api('settings', { method: 'PUT', body: { depot: e.target.value.trim() } })) }; toast(t('saved_ok')); } catch (er) { toast(er.message, 1); } };
  bindExportBtns('p');
}

/* ===== DAILY SALE AUDIT ===== */
const A_FS = [['oct', 'oct'], ['dsl', 'dsl'], ['tbl', 'TBL'], ['ebl', 'EBL'], ['city', 'City'], ['bq', 'BN QR'], ['credit', 'credit'], ['@tc', 'tcredit'], ['cash', 'cash'], ['@ts', 'tsale']];
const A_PS = [['mTbl', 'TBL'], ['mEbl', 'EBL'], ['mCity', 'City'], ['mBq', 'BN QR'], ['mCredit', 'credit'], ['mCash', 'cash'], ['@mt', 'tsale']];
function aVal(s, k) { const g = x => n(s[x]); if (k === 'tc') return g('tbl') + g('ebl') + g('city') + g('bq') + g('credit'); if (k === 'ts') return aVal(s, 'tc') + g('cash'); if (k === 'mt') return g('mTbl') + g('mEbl') + g('mCity') + g('mBq') + g('mCredit') + g('mCash'); return g(k); }
function aRefresh() {
  const ds = Calc.dates(YM), keys = [...A_FS, ...A_PS].map(x => x[0].replace('@', '')), tot = {};
  keys.forEach(k => tot[k] = 0);
  ds.forEach(d => { const s = MD.sales[d] || {}; keys.forEach(k => { const val = aVal(s, k); tot[k] += val; }); ['tc', 'ts', 'mt'].forEach(k => { const e = $(`[data-ac="${k}${d}"]`); if (e) e.textContent = fm(aVal(s, k)); }); });
  keys.forEach(k => { const a = $(`[data-at="${k}"]`), b = $(`[data-av="${k}"]`); if (a) a.textContent = fm(tot[k]); if (b) b.textContent = fm(tot[k] / (ds.length || 1)); });
}
async function pgAudit() {
  if (!MD || MDym !== YM) await loadMonth(YM);
  const ds = Calc.dates(YM), all = [...A_FS, ...A_PS], v = $('#viewIn') || $('#view'), lb = x => I18N[x[1]] ? t(x[1]) : x[1];
  v.innerHTML = monthBar(`<div class="fit">${exportBtns()}</div>`) +
    `<div class="tw"><table id="at"><thead><tr><th rowspan="2">${esc(colLabel('a', 0, '#'))}</th><th rowspan="2">${esc(colLabel('a', 1, t('date')))}</th><th colspan="${A_FS.length}" class="g-fs">${t('fs')}</th><th colspan="${A_PS.length}" class="g-ps">${t('ps')}</th><th rowspan="2">${esc(colLabel('a', 19, t('remarks')))}</th></tr>
    <tr>${all.map((x, idx) => `<th class="${A_FS.includes(x) ? 'g-fs' : 'g-ps'}">${esc(colLabel('a', idx + 2, lb(x)))}</th>`).join('')}</tr></thead><tbody>
    ${ds.map((d, i) => { const s = MD.sales[d] || {}; return `<tr><td>${i + 1}</td><td>${d.slice(8)}-${d.slice(5, 7)}</td>${all.map(x => x[0][0] === '@' ? `<td class="calc" data-ac="${x[0].slice(1)}${d}"></td>` : !['oct', 'dsl'].includes(x[0]) ? `<td><input type="text" inputmode="decimal" data-tk="1" data-d="${d}" data-k="${x[0]}" value="${esc(tkVal(s[x[0]]))}" ${dis()}></td>` : `<td><input type="number" step="any" data-d="${d}" data-k="${x[0]}" value="${esc(s[x[0]] ?? '')}" ${dis()}></td>`).join('')}<td><input class="w" data-d="${d}" data-k="rmk" value="${esc(s.rmk || '')}" ${dis()}></td></tr>`; }).join('')}
    <tr class="tot"><td colspan="2">${t('total')}</td>${all.map(x => `<td class="n" data-at="${x[0].replace('@', '')}"></td>`).join('')}<td></td></tr>
    <tr class="tot"><td colspan="2">${t('avg')}</td>${all.map(x => `<td class="n" data-av="${x[0].replace('@', '')}"></td>`).join('')}<td></td></tr></tbody></table></div>`;
  bindMonth(pgAudit); aRefresh();
  $('#at').addEventListener('input', e => { const d = e.target.dataset.d; if (!d) return; const k = e.target.dataset.k; MD.sales[d] = MD.sales[d] || {}; MD.sales[d][k] = k === 'rmk' ? e.target.value : e.target.dataset.tk ? parseTk(e.target.value) : (e.target.value === '' ? '' : +e.target.value); aRefresh(); touch(); });
  bindExportBtns('a');
}

/* ===== MOTOR PARTS DAILY SALE & PROFIT REPORT ===== */
const MP_SALE_KEYS = [['mTbl', 'TBL'], ['mEbl', 'EBL'], ['mCity', 'City'], ['mBq', 'Bangla QR'], ['mCredit', 'Credit'], ['mCash', 'Cash']];
const mpFmtDate = d => {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(String(d))) return String(d || '');
  const [yy, mm, dd] = String(d).split('-').map(Number);
  const mon = new Date(Date.UTC(yy, mm - 1, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  return `${dd}-${mon}-${String(yy).slice(2)}`;
};
const mpShortPeriod = period => {
  if (typeof period === 'string' && /^\d{4}-\d{2}$/.test(period)) {
    const [yy, mm] = period.split('-').map(Number);
    const mon = new Date(Date.UTC(yy, mm - 1, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    return `${mon} ${yy}`;
  }
  return periodLabel(period);
};
function mpTotalsCalc(M, ds) {
  const sales = (M && M.sales) || {};
  const sums = { mTbl: 0, mEbl: 0, mCity: 0, mBq: 0, mCredit: 0, mCash: 0, totalSale: 0, mCogs: 0, profit: 0 };
  let hasDailyCogs = false;
  ds.forEach(d => {
    const s = sales[d] || {};
    const rowSale = n(s.mTbl) + n(s.mEbl) + n(s.mCity) + n(s.mBq) + n(s.mCredit) + n(s.mCash);
    const rowCogs = n(s.mCogs);
    if (s.mCogs !== undefined && s.mCogs !== null && s.mCogs !== '') hasDailyCogs = true;
    MP_SALE_KEYS.forEach(([k]) => sums[k] += n(s[k]));
    sums.totalSale += rowSale;
    sums.mCogs += rowCogs;
    sums.profit += (rowSale - rowCogs);
  });
  const effCogs = hasDailyCogs ? sums.mCogs : n(M && M.motorCogs);
  const exp = n(M && M.motorExp);
  const gross = sums.totalSale - effCogs;
  const net = gross - exp;
  const stock = Calc.motorStockSummary(M, sums.totalSale);
  return { sums, effCogs, hasDailyCogs, exp, gross, net, stock };
}
function renderMotorPartsViewHtml(M, period, editable) {
  const ds = Calc.dates(period), D = ds.length || 1, sales = (M && M.sales) || {};
  const H = Calc.getHeads('mp', S, lang);
  const disA = editable ? '' : 'disabled';
  const tt = mpTotalsCalc(M, ds);
  const rowsHtml = ds.map((d, i) => {
    const s = sales[d] || {};
    const rowSale = n(s.mTbl) + n(s.mEbl) + n(s.mCity) + n(s.mBq) + n(s.mCredit) + n(s.mCash);
    const rowCogs = n(s.mCogs);
    const rowProf = rowSale - rowCogs;
    const saleCells = MP_SALE_KEYS.map(([k]) => editable
      ? `<td><input type="text" inputmode="decimal" data-tk="1" data-mp-d="${d}" data-mp-k="${k}" value="${esc(tkVal(s[k]))}" style="text-align:right;min-width:82px" ${disA}></td>`
      : `<td class="n">${s[k] !== undefined && s[k] !== '' && s[k] !== null ? fm(n(s[k])) : ''}</td>`).join('');
    const cogsCell = editable
      ? `<td><input type="text" inputmode="decimal" data-tk="1" data-mp-d="${d}" data-mp-k="mCogs" value="${esc(tkVal(s.mCogs))}" style="text-align:right;min-width:95px;color:#0000cc;font-weight:600" ${disA}></td>`
      : `<td class="n mp-blue">${fm(rowCogs)}</td>`;
    const rmkCell = editable
      ? `<td><input class="w" data-mp-d="${d}" data-mp-k="mRmk" value="${esc(s.mRmk || '')}" ${disA}></td>`
      : `<td>${esc(s.mRmk || '')}</td>`;
    return `<tr>
      <td style="text-align:center">${fi(i + 1)}</td>
      <td style="text-align:center">${esc(mpFmtDate(d))}</td>
      ${saleCells}
      <td class="calc n mp-blue" data-mpc="tot:${d}">${fm(rowSale)}</td>
      ${cogsCell}
      <td class="calc n mp-blue" data-mpc="prof:${d}">${fm(rowProf)}</td>
      ${rmkCell}
    </tr>`;
  }).join('');
  const totRow = `<tr class="tot"><td colspan="2" style="text-align:center">${t('total')}</td>
    ${MP_SALE_KEYS.map(([k]) => `<td class="n" data-mpt="${k}">${fm(tt.sums[k])}</td>`).join('')}
    <td class="n" data-mpt="totalSale">${fm(tt.sums.totalSale)}</td>
    <td class="n mp-blue" data-mpt="mCogs">${fm(tt.sums.mCogs)}</td>
    <td class="n mp-blue" data-mpt="profit">${fm(tt.sums.profit)}</td>
    <td></td></tr>`;
  const avgRow = `<tr class="tot mp-avg"><td colspan="2" style="text-align:center">${t('avg')}</td>
    ${MP_SALE_KEYS.map(([k]) => `<td class="n" data-mpa="${k}">${fm(tt.sums[k] / D)}</td>`).join('')}
    <td class="n" data-mpa="totalSale">${fm(tt.sums.totalSale / D)}</td>
    <td class="n" data-mpa="mCogs">${fm(tt.sums.mCogs / D)}</td>
    <td class="n" data-mpa="profit">${fm(tt.sums.profit / D)}</td>
    <td></td></tr>`;
  const expCell = editable
    ? `<td class="${M.motorExp ? 'hi' : ''}" style="padding:2px 6px"><input type="text" inputmode="decimal" data-tk="1" data-mp-exp="1" value="${M.motorExp !== undefined && M.motorExp !== null && M.motorExp !== '' && n(M.motorExp) !== 0 ? esc(tkVal(M.motorExp)) : ''}" placeholder="0.00" style="text-align:right;font-weight:700;min-width:110px"></td>`
    : `<td class="n">${fm(tt.exp)}</td>`;

  const stk = tt.stock;
  const ms = (M && M.mpStock) || {};
  const stkInp = (key, dispVal, isAutoZero) => {
    const ov = stk.overridden[key];
    const showVal = (isAutoZero && !ov && n(dispVal) === 0) ? '' : tkVal(dispVal);
    return editable
      ? `<td class="mp-stk-cell ${ov ? 'mp-stk-ov' : ''}"><input type="text" inputmode="decimal" data-tk="1" data-mp-stk="${key}" value="${esc(showVal)}" placeholder="0.00" ${disA}></td>`
      : `<td class="n">${fm(n(dispVal))}</td>`;
  };
  return `<div class="tw"><table id="mpTbl" class="mp-tbl">
    <thead>
      <tr>
        <th colspan="2" class="mp-gh">${lang === 'bn' ? 'তথ্য' : 'Info'}</th>
        <th colspan="7" class="mp-gh g-ps">${esc(t('ps'))}</th>
        <th rowspan="2" class="mp-gh">${esc(H[9])}</th>
        <th rowspan="2" class="mp-gh">${esc(H[10])}</th>
        <th rowspan="2" class="mp-gh">${esc(H[11])}</th>
      </tr>
      <tr>
        <th>${esc(H[0])}</th><th>${esc(H[1])}</th>
        <th>${esc(H[2])}</th><th>${esc(H[3])}</th><th>${esc(H[4])}</th><th>${esc(H[5])}</th><th>${esc(H[6])}</th><th>${esc(H[7])}</th><th>${esc(H[8])}</th>
      </tr>
      <tr class="sub-k"><th></th><th></th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>F</th><th>G=A+B+C+D+E+F</th><th>H</th><th>I=G-H</th><th>J</th></tr>
    </thead>
    <tbody>${rowsHtml}${totRow}${avgRow}</tbody>
  </table></div>
  <div class="mp-sum-wrap">
    <div class="mp-sum-card mp-sum-profit">
      <div class="mp-sum-title">${esc(t('mp_summary'))}</div>
      <table class="mp-sum-tbl">
        <tbody>
          <tr><td>${esc(t('tsale'))}</td><td class="mp-eq">=</td><td class="n" data-mps="totalSale">${fm(tt.sums.totalSale)}</td></tr>
          <tr><td>${esc(t('mp_cogs'))}</td><td class="mp-eq">=</td><td class="n" data-mps="cogs">${fm(tt.effCogs)}</td></tr>
          <tr class="mp-sub-tot"><td>${esc(t('c_mp_gross'))}</td><td class="mp-eq">=</td><td class="n" data-mps="gross">${fm(tt.gross)}</td></tr>
          <tr><td>${esc(t('mp_expenditure'))}</td><td class="mp-eq">=</td>${expCell}</tr>
          <tr class="tot"><td>${esc(t('mp_net_profit'))}</td><td class="mp-eq">=</td><td class="n" data-mps="net">${fm(tt.net)}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="mp-sum-card mp-sum-stock">
      <div class="mp-sum-title">${esc(t('mp_stock_summary'))}</div>
      <table class="mp-sum-tbl">
        <tbody>
          <tr><td>${esc(t('mp_open_stock'))}</td><td class="mp-eq">=</td>${stkInp('opening', stk.opening, true)}</tr>
          <tr><td>${esc(t('mp_pur_val'))}</td><td class="mp-eq">=</td>${stkInp('purchases', stk.purchases, true)}</tr>
          <tr class="mp-sub-tot"><td>${esc(t('mp_tot_stock'))}</td><td class="mp-eq">=</td>${stkInp('totalStock', stk.totalStock, false)}</tr>
          <tr><td>${esc(t('tsale'))}</td><td class="mp-eq">=</td>${stkInp('totalSale', stk.sale, false)}</tr>
          <tr class="tot"><td>${esc(t('mp_close_stock'))}</td><td class="mp-eq">=</td>${stkInp('closing', stk.closing, false)}</tr>
        </tbody>
      </table>
    </div>
  </div>`;
}
function bindMotorPartsEvents(root, period) {
  const ds = Calc.dates(period), D = ds.length || 1;
  const refresh = () => {
    const tt = mpTotalsCalc(MD, ds);
    ds.forEach(d => {
      const s = MD.sales[d] || {};
      const rowSale = n(s.mTbl) + n(s.mEbl) + n(s.mCity) + n(s.mBq) + n(s.mCredit) + n(s.mCash);
      const rowProf = rowSale - n(s.mCogs);
      const te = $(`[data-mpc="tot:${d}"]`, root); if (te) te.textContent = fm(rowSale);
      const pe = $(`[data-mpc="prof:${d}"]`, root); if (pe) pe.textContent = fm(rowProf);
    });
    MP_SALE_KEYS.forEach(([k]) => {
      const tEl = $(`[data-mpt="${k}"]`, root); if (tEl) tEl.textContent = fm(tt.sums[k]);
      const aEl = $(`[data-mpa="${k}"]`, root); if (aEl) aEl.textContent = fm(tt.sums[k] / D);
    });
    [['totalSale', tt.sums.totalSale], ['mCogs', tt.sums.mCogs], ['profit', tt.sums.profit]].forEach(([k, val]) => {
      const tEl = $(`[data-mpt="${k}"]`, root); if (tEl) tEl.textContent = fm(val);
      const aEl = $(`[data-mpa="${k}"]`, root); if (aEl) aEl.textContent = fm(val / D);
    });
    const s1 = $('[data-mps="totalSale"]', root); if (s1) s1.textContent = fm(tt.sums.totalSale);
    const s2 = $('[data-mps="cogs"]', root); if (s2) s2.textContent = fm(tt.effCogs);
    const s3 = $('[data-mps="gross"]', root); if (s3) s3.textContent = fm(tt.gross);
    const s4 = $('[data-mps="net"]', root); if (s4) s4.textContent = fm(tt.net);
    // Keep MD.motorCogs synced when daily COGS entries exist so Stock Report / Dashboard / SP stay in sync
    if (tt.hasDailyCogs) {
      MD.motorCogs = tt.sums.mCogs;
      const topMc = $('[data-path="motorCogs"]');
      if (topMc) topMc.value = tkVal(tt.sums.mCogs);
    }
    // Live-sync Stock Summary auto fields & MD.motorClosing
    const stk = tt.stock;
    MD.motorClosing = stk.closing;
    const setStkIfNotOv = (k, val) => {
      const inp = $(`[data-mp-stk="${k}"]`, root);
      if (inp && !stk.overridden[k] && document.activeElement !== inp) inp.value = tkVal(val);
    };
    setStkIfNotOv('totalStock', stk.totalStock);
    setStkIfNotOv('totalSale', stk.sale);
    setStkIfNotOv('closing', stk.closing);
  };
  const tbl = $('#mpTbl', root);
  if (tbl) tbl.addEventListener('input', e => {
    const d = e.target.dataset.mpD, k = e.target.dataset.mpK;
    if (!d || !k) return;
    MD.sales[d] = MD.sales[d] || {};
    MD.sales[d][k] = k === 'mRmk' ? e.target.value : (e.target.value === '' ? '' : parseTk(e.target.value));
    refresh();
    touch();
  });
  const expIn = $('[data-mp-exp]', root);
  if (expIn) expIn.addEventListener('input', e => {
    MD.motorExp = e.target.value === '' ? 0 : (parseTk(e.target.value) || 0);
    if (e.target.parentElement) e.target.parentElement.classList.toggle('hi', n(MD.motorExp) !== 0);
    refresh();
    touch();
  });
  $$('[data-mp-stk]', root).forEach(inp => {
    inp.addEventListener('input', e => {
      const k = e.target.dataset.mpStk;
      MD.mpStock = MD.mpStock || {};
      const raw = e.target.value.trim();
      MD.mpStock[k] = raw === '' ? '' : parseTk(raw);
      if (e.target.parentElement) e.target.parentElement.classList.toggle('mp-stk-ov', raw !== '');
      refresh();
      touch();
    });
    inp.addEventListener('blur', e => {
      const k = e.target.dataset.mpStk;
      if (e.target.value.trim() === '' && ['totalStock', 'totalSale', 'closing'].includes(k)) {
        const stk = Calc.motorStockSummary(MD, mpTotalsCalc(MD, ds).sums.totalSale);
        e.target.value = tkVal(stk[k]);
      }
    });
  });
}
async function pgMotorParts(targetEl) {
  if (!MD || MDym !== YM) await loadMonth(YM);
  const v = targetEl || $('#viewIn') || $('#view');
  const ed = canEdit();
  v.innerHTML = monthBar(`<div class="fit">${exportBtns()}</div>`) +
    `<div class="card mp-head-card" style="margin-bottom:12px;padding:12px 16px;text-align:center">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
        ${S.parentLogo ? `<img src="${esc(S.parentLogo)}" style="height:40px;object-fit:contain">` : `<span style="width:40px"></span>`}
        <div><b style="font-size:15px">${esc(S.company || 'CSD Filling Station')}</b><div class="muted" style="font-size:13px;font-weight:700;text-decoration:underline">${esc(t('mp_title'))} (${esc(mpShortPeriod(YM))})</div></div>
        ${S.logo ? `<img src="${esc(S.logo)}" style="height:40px;object-fit:contain">` : `<span style="width:40px"></span>`}
      </div>
    </div>
    <div id="mpWrap">${renderMotorPartsViewHtml(MD, YM, ed)}</div>`;
  bindMonth(() => pgMotorParts(v));
  if (ed) bindMotorPartsEvents($('#mpWrap', v), YM);
  bindExportBtns('mp', false);
}

/* ===== REPORTS (8 sheets + Custom POL Sheets) ===== */
const RP = { mode: 'month', day: todayStr(), from: curYM() + '-01', to: todayStr(), tab: 'p', spFilter: 'both', M: null };
async function reportData() {
  if (RP.mode === 'month') { if (!MD || MDym !== YM) await loadMonth(YM); RP.M = MD; return { M: MD, period: YM }; }
  if (RP.mode === 'day') { if (!RP.day) throw new Error('Bad date'); RP.M = await periodM(RP.day, RP.day); return { M: RP.M, period: { from: RP.day, to: RP.day } }; }
  if (!RP.from || !RP.to || RP.from > RP.to) throw new Error('Bad range');
  RP.M = await periodM(RP.from, RP.to); return { M: RP.M, period: { from: RP.from, to: RP.to } };
}
const colLetter = x => { let s = ''; while (x > 0) { const m = (x - 1) % 26; s = String.fromCharCode(65 + m) + s; x = Math.floor((x - 1) / 26); } return s; };
function cellHtml(c, i, hi, k) {
  const num = typeof c === 'number';
  const cls = (num ? 'n ' : '') + (hi && hi.includes(i) ? 'hi' : '');
  const isIdx = num && i === 0 && k !== 'g' && k !== 's' && k !== 'b' && k !== 'sp';
  return `<td class="${cls}">${num ? (isIdx ? c : fm(c)) : esc(c)}</td>`;
}
function sheetTable(model, k, manual) {
  const m = model[k], H = Calc.getHeads(k, S), ed = manual && canEdit() && RP.mode === 'month', edS = k === 's' && canEdit() && RP.mode === 'month', edG = k === 'g' && canEdit() && RP.mode === 'month', edP = k === 'p' && canEdit() && RP.mode === 'month', edSp = k === 'sp' && canEdit() && RP.mode === 'month';
  const clOv = (MD && MD.closingOverride) || {}, gsOv = (MD && MD.gpShortage) || {}, gc = (MD && MD.gpCustom) || {}, hasVal = v => v !== undefined && v !== null && v !== '';
  const fmtAcct = v => { const x = +v || 0; if (Math.abs(x) < 0.005) return '-'; return x < 0 ? `(${fm(Math.abs(x))})` : fm(x); };

  if (k === 'sp') {
    const flt = RP.spFilter || 'both';
    const showFs = flt === 'both' || flt === 'fs';
    const showMp = flt === 'both' || flt === 'mp';
    const renderSpRows = (rows, showCogsIn) => rows.map(r => {
      if (r.sec) return `<tr class="bs-sec"><th colspan="4" style="text-align:left;padding:7px 10px;font-size:13.5px">${esc(r.c[0])}</th></tr>`;
      return `<tr class="${r.tot ? 'tot' : ''}">
        <td>${esc(r.c[0])}</td>
        <td class="n">${typeof r.c[1] === 'number' ? fm(r.c[1]) : esc(r.c[1] ?? '')}</td>
        <td class="n">${typeof r.c[2] === 'number' ? fm(r.c[2]) : esc(r.c[2] ?? '')}</td>
        ${showCogsIn && r.editCogs ? `<td class="${hasVal(MD.motorCogs) ? 'hi' : ''}"><input type="text" inputmode="decimal" data-tk="1" data-sp-mcogs="1" value="${hasVal(MD.motorCogs) ? esc(tkVal(MD.motorCogs)) : ''}" placeholder="0.00" style="text-align:right;font-weight:700" title="Motor Parts Cost of Goods Sold (COGS)"></td>` : `<td class="n">${typeof r.c[3] === 'number' ? fm(r.c[3]) : esc(r.c[3] ?? '')}</td>`}
      </tr>`;
    }).join('');
    const spHead = `<thead><tr><th style="text-align:left">${esc(H[0])}</th><th>${esc(H[1])}</th><th>${esc(H[2])}</th><th>${esc(H[3])}</th></tr></thead>`;
    const fsBox = showFs ? `<div class="sp-box card" style="padding:12px"><div class="tw" style="max-height:none"><table>${spHead}<tbody>${renderSpRows(m.fsRows, false)}</tbody></table></div></div>` : '';
    const mpBox = showMp ? `<div class="sp-box card" style="padding:12px"><div class="tw" style="max-height:none"><table>${spHead}<tbody>${renderSpRows(m.mpRows, edSp)}</tbody></table></div></div>` : '';
    const combBox = flt === 'both' ? `<div class="sp-box sp-box-sum card" style="padding:10px 12px"><div class="tw" style="max-height:none"><table><tbody>${renderSpRows(m.summaryRows, false)}</tbody></table></div></div>` : '';
    return `<div class="sp-boxes">${fsBox}${mpBox}${combBox}</div>`;
  }

  const renderRow = (r, rIdx, colsIdx = null) => {
    const idxs = colsIdx || r.c.map((_, idx) => idx);
    if (r.gap) return `<tr class="gap-row"><td colspan="${idxs.length + (manual ? 3 : 0)}"></td></tr>`;
    const rowAttr = edP ? ` data-rsl="${rIdx}"` : '';
    return `<tr${rowAttr} class="${r.tot ? 'tot' : r.sec ? 'bs-sec' : ''}">${idxs.map(i => {
      const c = r.c[i];
      if (edP && i === 0) {
        return `<td class="sl-btn" data-sl="${rIdx}" title="${esc(t('sl_move_hint'))}">${c}</td>`;
      }
      if (edS && i === 9 && (r.x === 5 || r.x === 6)) {
        const ck = r.x === 5 ? 'octane' : 'diesel', ov = hasVal(clOv[ck]);
        const curVal = ov ? clOv[ck] : Number(n(r.clFull !== undefined ? r.clFull : c).toFixed(2));
        return `<td class="${ov ? 'hi' : ''}"><input type="number" step="any" data-cl="${ck}" value="${esc(curVal)}" title="Total closing Ltr (Auto: ${fm(model._c.stock[ck === 'octane' ? 'oct' : 'dsl'].autoClosing)} — clear to reset)"></td>`;
      }
      if (edS && i === 10 && r.x === 8) {
        const mcVal = MD.motorClosing;
        return `<td class="${hasVal(mcVal) ? 'hi' : ''}"><input type="text" inputmode="decimal" data-tk="1" data-mc="1" value="${hasVal(mcVal) ? esc(tkVal(mcVal)) : ''}" placeholder="0.00" title="Motor Parts Closing Stock Tk"></td>`;
      }
      if (edG && r.edit && r.edit[i]) {
        const meta = r.edit[i];
        const isLegacy = meta.legacyGs && hasVal(gsOv[meta.legacyGs]);
        const ov = hasVal(gc[meta.k]) || isLegacy;
        const rawVal = hasVal(gc[meta.k]) ? gc[meta.k] : (isLegacy ? gsOv[meta.legacyGs] : c);
        if (meta.tk) {
          const dispVal = ov ? tkVal(rawVal) : (meta.blankDef && !hasVal(c) ? '' : tkVal(c));
          return `<td class="${ov ? 'hi' : ''}"><input type="text" inputmode="decimal" data-tk="1" data-gc="${meta.k}" ${meta.legacyGs ? `data-lgs="${meta.legacyGs}"` : ''} value="${esc(dispVal)}" placeholder="${meta.blankDef ? '-' : ''}" title="${meta.blankDef ? 'Custom value (clear to reset)' : `Auto: ${tkVal(meta.def)} (Clear to reset)`}"></td>`;
        }
        const dispNum = ov ? rawVal : (meta.blankDef && !hasVal(c) ? '' : Number(n(c).toFixed(2)));
        return `<td class="${ov ? 'hi' : ''}"><input type="number" step="any" data-gc="${meta.k}" ${meta.legacyGs ? `data-lgs="${meta.legacyGs}"` : ''} value="${esc(dispNum)}" placeholder="${meta.blankDef ? '-' : ''}" title="${meta.blankDef ? 'Custom value (clear to reset)' : `Auto: ${fm(meta.def)} (Clear to reset)`}"></td>`;
      }
      if (k === 'g' && r.acct && r.acct.includes(i)) {
        if (c === '' || c === null || c === undefined) return `<td class="n">-</td>`;
        return `<td class="n">${fmtAcct(c)}</td>`;
      }
      if (k === 'g' && r.x >= 20 && i !== 2 && typeof c === 'number') {
        return `<td class="n">${fmtAcct(c)}</td>`;
      }
      if (k === 'g' && r.x >= 20 && c === '') {
        return `<td class="n">-</td>`;
      }
      return cellHtml(c, i, r.hi, k);
    }).join('')}${manual ? `<td><input type="checkbox" data-mk="man" data-md="${esc(r.c[1])}" ${((MD.sales[r.c[1]] || {}).man) ? 'checked' : ''} ${ed ? '' : 'disabled'}></td><td><input type="number" step="any" data-mk="mo" data-md="${esc(r.c[1])}" value="${esc((MD.sales[r.c[1]] || {}).mo ?? '')}" ${ed ? '' : 'disabled'}></td><td><input type="number" step="any" data-mk="md" data-md="${esc(r.c[1])}" value="${esc((MD.sales[r.c[1]] || {}).md ?? '')}" ${ed ? '' : 'disabled'}></td>` : ''}</tr>`;
  };

  const mainRows = k === 'g' ? m.rows.filter(r => r.x < 18) : m.rows;
  const rows = mainRows.map((r, rIdx) => renderRow(r, rIdx)).join('');

  const foot = (m.foot || []).map(r => `<tr class="tot">${r.c.map((c, i) => cellHtml(c, i, null, k)).join('')}${manual ? '<td></td><td></td><td></td>' : ''}</tr>`).join('');
  const subKeys = Calc.SUB_KEYS && Calc.SUB_KEYS[k];
  const subRow = subKeys ? `<tr class="sub-k">${subKeys.map(sk => `<th>${esc(sk)}</th>`).join('')}${manual ? '<th></th><th></th><th></th>' : ''}</tr>` : '';

  const og = (MD && MD.onGround) || {}, pa = (MD && MD.prevAdj) || {};
  const renderBox = box => `<table class="stock-extra-tbl"><thead><tr><th>${esc(box.title)}</th><th>${esc(box.unit || 'Tk.')}</th></tr></thead><tbody>${box.rows.map(rw => {
    if (edS && (rw.type === 'og' || rw.type === 'pa')) {
      const obj = rw.type === 'og' ? og : pa;
      return `<tr><td>${esc(rw.label)}</td><td><input type="number" step="any" data-${rw.type}="${box.fuel}" value="${esc(obj[box.fuel] ?? '')}" placeholder="0" style="text-align:right;font-weight:600"></td></tr>`;
    }
    return `<tr class="${rw.type === 'tot' ? 'tot' : ''}"><td>${esc(rw.label)}</td><td class="n">${fmtAcct(rw.val)}</td></tr>`;
  }).join('')}</tbody></table>`;

  let gpNoteHtml = '';
  if (k === 'g' && m.noteBoxes) {
    const { box1, box2 } = m.noteBoxes;
    gpNoteHtml = `<div class="gp-note-wrap">
      <div class="gp-note-title">Note:</div>
      <table class="gp-note-tbl">
        <thead><tr>${box1.head.map(h => `<th style="text-align:center">${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${box1.rows.map((r, ri) => renderRow(r, ri)).join('')}</tbody>
      </table>
      <div class="gp-note-gap"></div>
      <table class="gp-note-tbl">
        <thead><tr>${box2.head.map(h => `<th style="text-align:center">${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${box2.rows.map((r, ri) => renderRow(r, ri)).join('')}</tbody>
      </table>
    </div>`;
  }
  const extra = (m.extraBoxes ? `<div class="stock-extra-grid">${renderBox(m.extraBoxes.diesel)}${renderBox(m.extraBoxes.octane)}</div>`
    : (m.extra ? `<table style="margin-top:14px;max-width:620px"><thead><tr><th>${t('shortage')}</th><th>OCTANE</th><th>DIESEL</th></tr></thead><tbody>${m.extra.map((r, i) => `<tr class="${i === 4 ? 'tot' : ''}"><td>${esc(r[0])}</td><td class="n">${fm(r[1])}</td><td class="n">${fm(r[2])}</td></tr>`).join('')}</tbody></table>` : '')) + gpNoteHtml;

  return `<div class="tw"${k === 'b' ? ' style="max-height:none"' : ''}><table><thead><tr>${H.map((h, i) => `<th title="${colLetter(i + 1)}">${esc(h)}</th>`).join('')}${manual ? `<th>${t('manual_on')}</th><th>${t('manual_rate')}<br>Octane</th><th>Diesel</th>` : ''}</tr>${subRow}</thead><tbody>${rows}${foot}</tbody></table></div>${extra}`;
}

async function pgCustomModule(v, cs) {
  if (!MD || MDym !== YM) await loadMonth(YM);
  const ed = canEdit();
  v.innerHTML = monthBar(`<div class="fit" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
    ${exportBtns()}
    ${isAdmin() ? `<button type="button" class="btn sm" id="csCfgBtn">⚙ ${lang === 'bn' ? 'সেটিংস' : 'Configure'}</button>` : ''}
  </div>`) + `<div id="sh"></div>`;
  bindMonth(() => pgCustomModule(v, cs));
  bindExportBtns('custom_' + cs.id, false);
  const cfg = $('#csCfgBtn', v);
  if (cfg) cfg.onclick = () => { SETTAB = 'master'; location.hash = '#/settings'; };
  renderCustomPolSheet(cs, MD, YM, ed);
}

async function pgReports() {
  const v = $('#viewIn') || $('#view'); v.innerHTML = t('loading');
  let d; try { d = await reportData(); } catch (e) { v.innerHTML = `<div class="card bad">${esc(e.message)}</div>`; return; }
  const customSheets = (S.customSheets || []).filter(cs => canSeeCustomSheet(cs) && (cs.placement || 'pol') !== 'menu');
  const validTabs = [...Calc.ORDER, ...customSheets.map(cs => 'custom_' + cs.id)];
  if (!validTabs.includes(RP.tab)) RP.tab = 'p';
  const isCustomTab = RP.tab.startsWith('custom_');
  const activeCs = isCustomTab ? customSheets.find(cs => 'custom_' + cs.id === RP.tab) : null;

  const M = d.M, model = Calc.sheetsModel(M, d.period), edit = RP.mode === 'month' && canEdit(), r = M.rates, op = M.opening, og = M.onGround, pa = M.prevAdj;
  const fld = (lab, val, path, tk) => `<div><label>${t(lab)}</label><input ${tk ? 'type="text" inputmode="decimal" data-tk="1"' : 'type="number" step="any"'} data-path="${path}" value="${esc(tk ? tkVal(val) : (val ?? ''))}" ${edit ? '' : 'disabled'}></div>`;
  const spBar = RP.tab === 'sp' ? `<div class="card mt" style="padding:10px 14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
    <b>${esc(Calc.getTitle('sp', S, lang))}</b>
    <div class="seg seg-sm">${[['both', 'sp_both'], ['fs', 'sp_fs'], ['mp', 'sp_mp']].map(([fk, flb]) => `<button type="button" data-spf="${fk}" class="${RP.spFilter === fk ? 'on' : ''}">${esc(t(flb))}</button>`).join('')}</div>
  </div>` : '';

  v.innerHTML = `<div class="card"><div class="row"><div class="fit"><div class="seg"><button data-rm="day" class="${RP.mode === 'day' ? 'on' : ''}">${t('daily_mode')}</button><button data-rm="month" class="${RP.mode === 'month' ? 'on' : ''}">${t('single_month')}</button><button data-rm="range" class="${RP.mode === 'range' ? 'on' : ''}">${t('custom_range')}</button></div></div>
   ${RP.mode === 'day' ? `<div class="fit"><input type="date" id="rd" value="${RP.day}"></div>` : RP.mode === 'month' ? `<div class="fit"><input type="month" id="ym" value="${YM}"></div>` : `<div class="fit"><input type="date" id="rf" value="${RP.from}"></div><div class="fit"><input type="date" id="rt" value="${RP.to}"></div><div class="fit"><button class="btn" id="rl">${t('load')}</button></div>`}
   <div class="fit">${exportBtns()}</div><div class="fit muted" id="saveState" style="margin-left:auto;min-width:140px;text-align:right;white-space:nowrap;font-size:12px;padding-bottom:6px">${edit ? '' : (RP.mode !== 'month' ? t('range_ro') : t('view_only'))}</div></div>
   <details id="rateSetup" class="mt" style="margin-bottom:0"><summary>${t('month_setup')}</summary><div class="grid g3 mt">
   ${fld('oct_sell', r.octSell, 'rates.octSell')}${fld('dsl_sell', r.dslSell, 'rates.dslSell')}${fld('oct_buy', r.octBuy, 'rates.octBuy')}${fld('dsl_buy', r.dslBuy, 'rates.dslBuy')}
   ${fld('open_oct', op.octane.ltr, 'opening.octane.ltr')}${fld('open_oct_r', op.octane.rate, 'opening.octane.rate')}${fld('open_dsl', op.diesel.ltr, 'opening.diesel.ltr')}${fld('open_dsl_r', op.diesel.rate, 'opening.diesel.rate')}
   ${fld('po_charge', M.poCharge, 'poCharge', 1)}${fld('motor_cogs', M.motorCogs, 'motorCogs', 1)}${fld('ground_oct', og.octane, 'onGround.octane')}${fld('ground_dsl', og.diesel, 'onGround.diesel')}${fld('prev_oct', pa.octane, 'prevAdj.octane')}${fld('prev_dsl', pa.diesel, 'prevAdj.diesel')}</div></details></div>
   <div class="tabs mt">${Calc.ORDER.map(k => `<button data-tab="${k}" class="${RP.tab === k ? 'on' : ''}">${esc(Calc.getTitle(k, S, lang))}</button>`).join('')}${customSheets.map(cs => `<button data-tab="custom_${esc(cs.id)}" class="${RP.tab === 'custom_' + cs.id ? 'on' : ''}">${esc(lang === 'bn' && cs.nameBn ? cs.nameBn : cs.name)}</button>`).join('')}</div>
   ${spBar}
   ${RP.tab === 'm' ? `<p class="muted" style="margin-top:0">${t('manual_hint')}</p>` : ''}
   ${RP.tab === 'p' && edit ? `<p class="muted" style="margin-top:0;font-size:12px">${t('sl_move_hint')}</p>` : ''}
   ${RP.tab === 'g' && edit ? `<p class="muted" style="margin-top:0;font-size:12px">${lang === 'bn' ? 'যেকোনো হালকা বক্সে কাস্টম মান লিখতে পারেন (খালি রাখলে অটো সূত্রে ফিরে যাবে)।' : 'Click any editable cell to enter custom values; clear a cell to revert to the automatic formula.'}</p>` : ''}
   <div id="sh" class="mt">${activeCs ? '' : sheetTable(model, RP.tab, RP.tab === 'm')}</div>`;

  $$('[data-rm]').forEach(b => b.onclick = () => { RP.mode = b.dataset.rm; pgReports(); });
  $$('[data-tab]').forEach(b => b.onclick = () => { RP.tab = b.dataset.tab; pgReports(); });
  $$('[data-spf]').forEach(b => b.onclick = () => { RP.spFilter = b.dataset.spf; pgReports(); });
  const rd = $('#rd'); if (rd) rd.onchange = e => { if (e.target.value) { RP.day = e.target.value; pgReports(); } };
  const ym = $('#ym'); if (ym) ym.onchange = async e => { if (e.target.value) { await loadMonth(e.target.value); pgReports(); } };
  const rf = $('#rf'); if (rf) { rf.onchange = () => RP.from = rf.value; $('#rt').onchange = e => RP.to = e.target.value; $('#rl').onclick = pgReports; }

  if (activeCs) {
    renderCustomPolSheet(activeCs, M, d.period, edit);
    bindExportBtns(RP.tab, true);
    return;
  }

  const bindSh = () => {
    $$('[data-mk]', $('#sh')).forEach(i => i.onchange = () => { const dd = i.dataset.md; MD.sales[dd] = MD.sales[dd] || {}; const k = i.dataset.mk; MD.sales[dd][k] = k === 'man' ? i.checked : (i.value === '' ? '' : +i.value); if (k !== 'man' && i.value !== '') MD.sales[dd].man = true; touch(); drawSh(); });
    $$('[data-cl]', $('#sh')).forEach(i => {
      i.oninput = () => { MD.closingOverride = MD.closingOverride || {}; MD.closingOverride[i.dataset.cl] = i.value === '' ? '' : +i.value; touch(); };
      i.onchange = () => drawSh();
    });
    $$('[data-mc]', $('#sh')).forEach(i => {
      i.oninput = () => { MD.motorClosing = parseTk(i.value); touch(); };
      i.onchange = () => drawSh();
    });
    $$('[data-sp-mcogs]', $('#sh')).forEach(i => {
      i.oninput = () => {
        MD.motorCogs = parseTk(i.value) || 0;
        const topMc = $('[data-path="motorCogs"]');
        if (topMc) topMc.value = i.value;
        touch();
      };
      i.onchange = () => drawSh();
    });
    $$('[data-og]', $('#sh')).forEach(i => {
      i.oninput = () => { MD.onGround = MD.onGround || {}; MD.onGround[i.dataset.og] = i.value === '' ? 0 : +i.value; touch(); };
      i.onchange = () => drawSh();
    });
    $$('[data-pa]', $('#sh')).forEach(i => {
      i.oninput = () => { MD.prevAdj = MD.prevAdj || {}; MD.prevAdj[i.dataset.pa] = i.value === '' ? 0 : +i.value; touch(); };
      i.onchange = () => drawSh();
    });
    $$('[data-gs]', $('#sh')).forEach(i => {
      i.oninput = () => { MD.gpShortage = MD.gpShortage || {}; MD.gpShortage[i.dataset.gs] = i.value === '' ? '' : +i.value; touch(); };
      i.onchange = () => drawSh();
    });
    $$('[data-gc]', $('#sh')).forEach(i => {
      i.oninput = () => {
        MD.gpCustom = MD.gpCustom || {};
        const key = i.dataset.gc;
        const val = i.dataset.tk ? parseTk(i.value) : (i.value === '' ? '' : +i.value);
        MD.gpCustom[key] = val;
        if (key === 'poCharge' || key === 'shPoAmt') {
          const other = key === 'poCharge' ? 'shPoAmt' : 'poCharge';
          MD.gpCustom[other] = val;
          MD.poCharge = val === '' ? 0 : +val;
          const otherIn = $(`[data-gc="${other}"]`, $('#sh'));
          if (otherIn) otherIn.value = i.value;
          const topPo = $('[data-path="poCharge"]');
          if (topPo) topPo.value = i.value;
        }
        if (i.dataset.lgs) {
          MD.gpShortage = MD.gpShortage || {};
          MD.gpShortage[i.dataset.lgs] = MD.gpCustom[key];
        }
        touch();
      };
      i.onchange = () => drawSh();
    });
    if (RP.tab === 'p' && edit) {
      const pTbl = $('#sh table');
      if (pTbl) {
        enableRowReorder(pTbl, {
          rowSelector: 'tbody tr[data-rsl]',
          slSelector: '[data-sl]',
          isEditable: () => RP.tab === 'p' && RP.mode === 'month' && canEdit(),
          onMove: (fromIdx, toIdx) => {
            const [moved] = MD.purchases.splice(fromIdx, 1);
            MD.purchases.splice(toIdx, 0, moved);
            touch();
            drawSh();
            toast(lang === 'bn' ? `SL ${fi(fromIdx + 1)} → SL ${fi(toIdx + 1)}-এ নেওয়া হয়েছে` : `Moved SL ${fromIdx + 1} → SL ${toIdx + 1}`);
          }
        });
      }
    }
  };
  const drawSh = () => {
    const sh = $('#sh');
    if (!sh) return;
    const winX = window.scrollX, winY = window.scrollY;
    const oldTw = $('.tw', sh);
    const twTop = oldTw ? oldTw.scrollTop : 0, twLeft = oldTw ? oldTw.scrollLeft : 0;
    sh.style.minHeight = sh.offsetHeight + 'px';
    sh.innerHTML = sheetTable(Calc.sheetsModel(MD, d.period), RP.tab, RP.tab === 'm');
    bindSh();
    const newTw = $('.tw', sh);
    if (newTw) { newTw.scrollTop = twTop; newTw.scrollLeft = twLeft; }
    sh.style.minHeight = '';
    window.scrollTo(winX, winY);
  };
  bindSh();
  $$('[data-path]').forEach(i => i.oninput = () => {
    const path = i.dataset.path, p = path.split('.');
    let o = MD; while (p.length > 1) o = o[p.shift()];
    o[p[0]] = i.dataset.tk ? (parseTk(i.value) || 0) : (i.value === '' ? 0 : +i.value);
    if (path === 'poCharge' && MD.gpCustom) { delete MD.gpCustom.poCharge; delete MD.gpCustom.shPoAmt; }
    touch(); drawSh();
  });
  bindExportBtns(RP.tab, true);
}
if (!window._rateOutClick) {
  window._rateOutClick = true;
  document.addEventListener('click', e => { const rs = $('#rateSetup'); if (rs && rs.open && !e.target.closest('#rateSetup')) rs.open = false; });
}

/* ===== EXPORT / PRINT ===== */
let EXC = null;
const exportBtns = () => `<button class="btn" id="bx">${em('⬇ ')}${t('excel')}</button> <button class="btn" id="bw">${em('⬇ ')}${t('word')}</button> <button class="btn" id="bpdf">${em('📄 ')}${t('pdf')}</button> <button class="btn" id="bp">${em('🖨 ')}${t('print')}</button>`;
const bindExportBtns = (k, fromReports) => {
  $('#bx').onclick = () => directExport(k, 'excel', fromReports);
  $('#bw').onclick = () => directExport(k, 'word', fromReports);
  $('#bpdf').onclick = () => directExport(k, 'pdf', fromReports);
  $('#bp').onclick = () => directPrint(k, fromReports);
};

function buildCustomSheetExportHtml(cs, M, pl) {
  const cols = cs.columns || [];
  const rowsData = (M.customSheets && Array.isArray(M.customSheets[cs.id])) ? M.customSheets[cs.id] : [];
  const evalRows = rowsData.map((rObj, ri) => Calc.evalCustomRow(cols, rObj, ri + 5));
  const sheetTitle = lang === 'bn' && cs.nameBn ? cs.nameBn : cs.name;
  return `<section class="ps"><div class="ph1">${S.logo ? `<img class="p-logo" src="${esc(S.logo)}">` : ''}<div><b class="p-comp" style="font-size:16px">${esc(S.company)}</b><div><small class="p-addr">${esc(S.address || '')}</small></div></div></div><h2 class="p-title">${esc(sheetTitle)} — ${esc(pl)}</h2>
  <table><thead><tr><th>#</th>${cols.map(c => `<th>${esc(c.title)}</th>`).join('')}</tr></thead><tbody>
  ${rowsData.map((rObj, ri) => {
    const vals = evalRows[ri];
    return `<tr><td>${ri + 1}</td>${cols.map((col, ci) => {
      const L = Calc.colIndexToLetter(ci + 1);
      if (col.type === 'formula' || col.type === 'number') return `<td style="text-align:right">${fm(n(vals[L]))}</td>`;
      return `<td>${esc(rObj[col.key] ?? '')}</td>`;
    }).join('')}</tr>`;
  }).join('')}
  ${rowsData.length && cols.some(c => c.total) ? `<tr class="tot"><td></td>${cols.map((col, ci) => {
    if (ci === 0) return `<td>${t('total')}</td>`;
    if (!col.total) return '<td></td>';
    const L = Calc.colIndexToLetter(ci + 1);
    return `<td style="text-align:right">${fm(evalRows.reduce((a, v) => a + n(v[L]), 0))}</td>`;
  }).join('')}</tr>` : ''}</tbody></table></section>`;
}
function directPrint(k, fromReports) {
  let M, period;
  if (fromReports && RP.mode === 'range') { M = RP.M; period = { from: RP.from, to: RP.to }; }
  else if (fromReports && RP.mode === 'day') { M = RP.M; period = { from: RP.day, to: RP.day }; }
  else { M = MD; period = YM; }
  if (!M) return directExport(k, 'pdf', fromReports);
  const pl = periodLabel(period);
  let sheetHtml = '', sheetName = '', csColsLen = 8;
  if (String(k).startsWith('custom_')) {
    const cs = (S.customSheets || []).find(x => 'custom_' + x.id === k);
    if (!cs) return toast('Sheet not found', 1);
    sheetName = lang === 'bn' && cs.nameBn ? cs.nameBn : cs.name;
    csColsLen = (cs.columns || []).length;
    sheetHtml = buildCustomSheetExportHtml(cs, M, pl);
  } else {
    const model = Calc.sheetsModel(M, period);
    sheetName = Calc.getTitle(k, S, lang);
    sheetHtml = buildSheetExportHtml(model, k, pl);
  }
  const orient = (k === 'b' || k === 'm' || k === 'sp' || (String(k).startsWith('custom_') && csColsLen <= 6)) ? 'portrait' : 'landscape';
  openSheetPrint(sheetHtml, orient, `${S.company || 'CSD'} - ${sheetName} - ${pl}`);
}
function buildSheetExportHtml(model, k, pl, spFilterOverride) {
  const m = model[k], H = Calc.getHeads(k, S), sk = Calc.SUB_KEYS && Calc.SUB_KEYS[k], sheetTitle = Calc.getTitle(k, S, lang);
  const keepCols = k === 'p' ? H.map((_, idx) => idx).filter(idx => idx < 14) : null;
  const fmtAcct = v => { const x = +v || 0; if (Math.abs(x) < 0.005) return '-'; return x < 0 ? `(${fm(Math.abs(x))})` : fm(x); };

  if (k === 'mp') {
    const Hmp = Calc.getHeads('mp', S, lang);
    const shortP = typeof pl === 'string' ? pl : '';
    const sum = m.summary || {};
    const fmtBlank = v => (v === '' || v === null || v === undefined) ? '' : fm(n(v));
    const headRow = `<thead>
      <tr>
        <th colspan="2">${lang === 'bn' ? 'তথ্য' : 'Info'}</th>
        <th colspan="7" class="g-ps">${esc(t('ps'))}</th>
        <th rowspan="2">${esc(Hmp[9])}</th>
        <th rowspan="2">${esc(Hmp[10])}</th>
        <th rowspan="2">${esc(Hmp[11])}</th>
      </tr>
      <tr>
        <th>${esc(Hmp[0])}</th><th>${esc(Hmp[1])}</th>
        <th>${esc(Hmp[2])}</th><th>${esc(Hmp[3])}</th><th>${esc(Hmp[4])}</th><th>${esc(Hmp[5])}</th><th>${esc(Hmp[6])}</th><th>${esc(Hmp[7])}</th><th>${esc(Hmp[8])}</th>
      </tr>
      <tr class="sub-k"><th></th><th></th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>F</th><th>G=A+B+C+D+E+F</th><th>H</th><th>I=G-H</th><th>J</th></tr>
    </thead>`;
    const bodyRows = m.rows.map(r => `<tr>
      <td style="text-align:center">${fi(r.c[0])}</td>
      <td style="text-align:center">${esc(mpFmtDate(r.c[1]))}</td>
      <td style="text-align:right">${fmtBlank(r.c[2])}</td>
      <td style="text-align:right">${fmtBlank(r.c[3])}</td>
      <td style="text-align:right">${fmtBlank(r.c[4])}</td>
      <td style="text-align:right">${fmtBlank(r.c[5])}</td>
      <td style="text-align:right">${fmtBlank(r.c[6])}</td>
      <td style="text-align:right">${fmtBlank(r.c[7])}</td>
      <td style="text-align:right;color:#0000cc;font-weight:700">${fm(n(r.c[8]))}</td>
      <td style="text-align:right;color:#0000cc;font-weight:700">${fm(n(r.c[9]))}</td>
      <td style="text-align:right;color:#0000cc;font-weight:700">${fm(n(r.c[10]))}</td>
      <td>${esc(r.c[11] || '')}</td>
    </tr>`).join('');
    const footRows = (m.foot || []).map((r, fiIdx) => `<tr class="tot"><td colspan="2" style="text-align:center">${esc(fiIdx === 0 ? t('total') : t('avg'))}</td>${r.c.slice(2, 11).map((v, ci) => `<td style="text-align:right${fiIdx === 0 && (ci === 7 || ci === 8) ? ';color:#0000cc' : ''}">${fm(n(v))}</td>`).join('')}<td></td></tr>`).join('');
    const stk = m.stockSummary || { opening: 0, purchases: 0, totalStock: 0, sale: n(sum.totalSale), closing: 0 };
    const sumHtml = `<div class="mp-sum-wrap" style="display:flex;justify-content:center;align-items:stretch;gap:18px;margin-top:16px">
      <div class="mp-sum-card mp-sum-profit" style="width:320px;border:2.5px solid #0f5132;overflow:hidden">
        <div class="mp-sum-title" style="text-align:center;text-decoration:underline;font-weight:900;font-size:12px;background:#0f5132;color:#fff;padding:6px 8px">${esc(t('mp_summary'))}</div>
        <table class="mp-sum-tbl" style="width:100%;border-collapse:collapse">
          <tbody>
            <tr><td style="text-align:left;font-weight:700;border:1px solid #0f5132;padding:5px 8px">${esc(t('tsale'))}</td><td style="text-align:center;width:26px;font-weight:900;color:#0f5132;border:1px solid #0f5132">=</td><td style="text-align:right;font-weight:800;border:1px solid #0f5132;padding:5px 8px">${fm(n(sum.totalSale))}</td></tr>
            <tr><td style="text-align:left;font-weight:700;border:1px solid #0f5132;padding:5px 8px">${esc(t('mp_cogs'))}</td><td style="text-align:center;font-weight:900;color:#0f5132;border:1px solid #0f5132">=</td><td style="text-align:right;font-weight:800;border:1px solid #0f5132;padding:5px 8px">${fm(n(sum.cogs))}</td></tr>
            <tr class="mp-sub-tot" style="background:#e7f3ec"><td style="text-align:left;font-weight:800;border:1px solid #0f5132;padding:5px 8px">${esc(t('c_mp_gross'))}</td><td style="text-align:center;font-weight:900;color:#0f5132;border:1px solid #0f5132">=</td><td style="text-align:right;font-weight:800;border:1px solid #0f5132;padding:5px 8px">${fm(n(sum.grossProfit))}</td></tr>
            <tr><td style="text-align:left;font-weight:700;border:1px solid #0f5132;padding:5px 8px">${esc(t('mp_expenditure'))}</td><td style="text-align:center;font-weight:900;color:#0f5132;border:1px solid #0f5132">=</td><td style="text-align:right;font-weight:800;border:1px solid #0f5132;padding:5px 8px">${fm(n(sum.expenditure))}</td></tr>
            <tr class="tot" style="background:#bbf7d0"><td style="text-align:left;font-weight:900;border:1.5px solid #0f5132;padding:5px 8px">${esc(t('mp_net_profit'))}</td><td style="text-align:center;font-weight:900;color:#0f5132;border:1.5px solid #0f5132">=</td><td style="text-align:right;font-weight:900;border:1.5px solid #0f5132;padding:5px 8px">${fm(n(sum.netProfit))}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="mp-sum-card mp-sum-stock" style="width:320px;border:2.5px solid #1e3a8a;overflow:hidden">
        <div class="mp-sum-title" style="text-align:center;text-decoration:underline;font-weight:900;font-size:12px;background:#1e3a8a;color:#fff;padding:6px 8px">${esc(t('mp_stock_summary'))}</div>
        <table class="mp-sum-tbl" style="width:100%;border-collapse:collapse">
          <tbody>
            <tr><td style="text-align:left;font-weight:700;border:1px solid #1e3a8a;padding:5px 8px">${esc(t('mp_open_stock'))}</td><td style="text-align:center;width:26px;font-weight:900;color:#1e3a8a;border:1px solid #1e3a8a">=</td><td style="text-align:right;font-weight:800;border:1px solid #1e3a8a;padding:5px 8px">${fm(n(stk.opening))}</td></tr>
            <tr><td style="text-align:left;font-weight:700;border:1px solid #1e3a8a;padding:5px 8px">${esc(t('mp_pur_val'))}</td><td style="text-align:center;font-weight:900;color:#1e3a8a;border:1px solid #1e3a8a">=</td><td style="text-align:right;font-weight:800;border:1px solid #1e3a8a;padding:5px 8px">${fm(n(stk.purchases))}</td></tr>
            <tr class="mp-sub-tot" style="background:#dbeafe"><td style="text-align:left;font-weight:800;border:1px solid #1e3a8a;padding:5px 8px">${esc(t('mp_tot_stock'))}</td><td style="text-align:center;font-weight:900;color:#1e3a8a;border:1px solid #1e3a8a">=</td><td style="text-align:right;font-weight:800;border:1px solid #1e3a8a;padding:5px 8px">${fm(n(stk.totalStock))}</td></tr>
            <tr><td style="text-align:left;font-weight:700;border:1px solid #1e3a8a;padding:5px 8px">${esc(t('tsale'))}</td><td style="text-align:center;font-weight:900;color:#1e3a8a;border:1px solid #1e3a8a">=</td><td style="text-align:right;font-weight:800;border:1px solid #1e3a8a;padding:5px 8px">${fm(n(stk.sale))}</td></tr>
            <tr class="tot" style="background:#bfdbfe"><td style="text-align:left;font-weight:900;border:1.5px solid #1e3a8a;padding:5px 8px">${esc(t('mp_close_stock'))}</td><td style="text-align:center;font-weight:900;color:#1e3a8a;border:1.5px solid #1e3a8a">=</td><td style="text-align:right;font-weight:900;border:1.5px solid #1e3a8a;padding:5px 8px">${fm(n(stk.closing))}</td></tr>
          </tbody>
        </table>
      </div>
    </div>`;
    return `<section class="ps">
      <div class="mp-print-hd" style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px">
        ${S.parentLogo ? `<img src="${esc(S.parentLogo)}" style="height:40px;object-fit:contain">` : `<span style="width:40px"></span>`}
        <div style="text-align:center"><b class="p-comp" style="font-size:15px;text-decoration:underline">${esc(S.company || 'CSD FILLING STATION')}</b><h2 class="p-title" style="margin:2px 0 0;font-size:13px;text-decoration:underline">${esc(t('mp_title'))} (${esc(shortP)})</h2></div>
        ${S.logo ? `<img src="${esc(S.logo)}" style="height:40px;object-fit:contain">` : `<span style="width:40px"></span>`}
      </div>
      <table>${headRow}<tbody>${bodyRows}${footRows}</tbody></table>
      ${sumHtml}
    </section>`;
  }

  if (k === 'sp') {
    const flt = spFilterOverride || RP.spFilter || 'both';
    const showFs = flt === 'both' || flt === 'fs';
    const showMp = flt === 'both' || flt === 'mp';
    const spHead = `<thead><tr><th style="text-align:left">${esc(H[0])}</th><th>${esc(H[1])}</th><th>${esc(H[2])}</th><th>${esc(H[3])}</th></tr></thead>`;
    const spRowsHtml = rows => rows.map(r => {
      if (r.sec) return `<tr class="bs-sec"><th colspan="4" style="text-align:left">${esc(r.c[0])}</th></tr>`;
      return `<tr class="${r.tot ? 'tot' : ''}"><td>${esc(r.c[0])}</td><td style="text-align:right">${typeof r.c[1] === 'number' ? fm(r.c[1]) : esc(r.c[1] ?? '')}</td><td style="text-align:right">${typeof r.c[2] === 'number' ? fm(r.c[2]) : esc(r.c[2] ?? '')}</td><td style="text-align:right">${typeof r.c[3] === 'number' ? fm(r.c[3]) : esc(r.c[3] ?? '')}</td></tr>`;
    }).join('');
    const fsTbl = showFs ? `<table style="margin-bottom:8px">${spHead}<tbody>${spRowsHtml(m.fsRows)}</tbody></table>` : '';
    const mpTbl = showMp ? `<table style="margin-bottom:8px">${spHead}<tbody>${spRowsHtml(m.mpRows)}</tbody></table>` : '';
    const sumTbl = flt === 'both' ? `<table><tbody>${spRowsHtml(m.summaryRows)}</tbody></table>` : '';
    const fltTag = flt === 'fs' ? ` (${t('sp_fs')})` : flt === 'mp' ? ` (${t('sp_mp')})` : '';
    return `<section class="ps"><div class="ph1">${S.logo ? `<img class="p-logo" src="${esc(S.logo)}">` : ''}<div><b class="p-comp" style="font-size:16px">${esc(S.company)}</b><div><small class="p-addr">${esc(S.address || '')}</small></div></div></div><h2 class="p-title">${esc(sheetTitle)}${esc(fltTag)} — ${esc(pl)}</h2>
    ${fsTbl}${mpTbl}${sumTbl}</section>`;
  }

  const tr = (r, tag = 'td', colsIdx = null) => {
    const idxs = colsIdx || (r.c || r).map((_, idx) => idx);
    if (r.gap) return `<tr class="gap-row"><td colspan="${idxs.length}">&nbsp;</td></tr>`;
    const arr = r.c || r;
    return `<tr class="${r.tot ? 'tot' : r.sec ? 'bs-sec' : ''}">${idxs.map(i => {
      const v = arr[i];
      return tag === 'th' ? `<th>${esc(v)}</th>` : `<td style="${typeof v === 'number' ? 'text-align:right' : ''}">${typeof v === 'number' ? (i === 0 && k !== 'g' && k !== 's' && k !== 'b' ? v : fm(v)) : esc(v)}</td>`;
    }).join('')}</tr>`;
  };
  const mainRows = k === 'g' ? m.rows.filter(r => r.x < 18) : m.rows;
  const subRow = sk ? `<tr class="sub-k">${(keepCols || sk.map((_, idx) => idx)).map(i => `<th>${esc(sk[i])}</th>`).join('')}</tr>` : '';
  const boxHtml = box => `<table class="stock-extra-tbl" style="width:auto;min-width:250px;border:1.5px solid #000"><thead><tr><th>${esc(box.title)}</th><th>${esc(box.unit || 'Tk.')}</th></tr></thead><tbody>${box.rows.map(rw => `<tr class="${rw.type === 'tot' ? 'tot' : ''}"><td>${esc(rw.label)}</td><td style="text-align:right;font-weight:600">${fmtAcct(rw.val)}</td></tr>`).join('')}</tbody></table>`;
  const trNoteBoxRow = r => `<tr class="${r.tot ? 'tot' : r.sec ? 'bs-sec' : ''}">${r.c.map((v, i) => {
    if (i === 0) return `<td>${esc(v)}</td>`;
    if (v === '' || v === null || v === undefined) return `<td style="text-align:right">-</td>`;
    const isAcct = (r.acct && r.acct.includes(i)) || i !== 2;
    return `<td style="text-align:right">${typeof v === 'number' ? (isAcct ? fmtAcct(v) : fm(v)) : esc(v)}</td>`;
  }).join('')}</tr>`;
  let gpNoteHtml = '';
  if (k === 'g' && m.noteBoxes) {
    const { box1, box2 } = m.noteBoxes;
    gpNoteHtml = `<div class="gp-note-wrap" style="margin-top:10px">
      <div style="font-weight:700;margin-bottom:4px;text-align:left;text-decoration:underline">Note:</div>
      <table class="gp-note-tbl" style="width:54%;margin:0"><thead><tr>${box1.head.map(h => `<th style="text-align:center">${esc(h)}</th>`).join('')}</tr></thead><tbody>${box1.rows.map(trNoteBoxRow).join('')}</tbody></table>
      <div class="gp-note-gap" style="height:10px"></div>
      <table class="gp-note-tbl" style="width:54%;margin:0"><thead><tr>${box2.head.map(h => `<th style="text-align:center">${esc(h)}</th>`).join('')}</tr></thead><tbody>${box2.rows.map(trNoteBoxRow).join('')}</tbody></table>
    </div>`;
  }
  const extraHtml = (m.extraBoxes ? `<div class="stock-extra-grid" style="display:flex;gap:28px;justify-content:center;margin-top:12px">${boxHtml(m.extraBoxes.diesel)}${boxHtml(m.extraBoxes.octane)}</div>`
    : (m.extra ? `<table style="margin-top:10px;width:auto"><tbody>${m.extra.map(r => `<tr><td>${esc(r[0])}</td><td style="text-align:right">${fm(r[1])}</td><td style="text-align:right">${fm(r[2])}</td></tr>`).join('')}</tbody></table>` : '')) + gpNoteHtml;
  return `<section class="ps"><div class="ph1">${S.logo ? `<img class="p-logo" src="${esc(S.logo)}">` : ''}<div><b class="p-comp" style="font-size:16px">${esc(S.company)}</b><div><small class="p-addr">${esc(S.address || '')}</small></div></div></div><h2 class="p-title">${esc(sheetTitle)} — ${esc(pl)}</h2>
  <table><thead>${tr(H, 'th', keepCols)}${subRow}</thead><tbody>${mainRows.map(r => tr(r, 'td', keepCols)).join('')}${(m.foot || []).map(r => tr(r, 'td', keepCols)).join('')}</tbody></table>
  ${extraHtml}</section>`;
}
async function directExport(k, action, fromReports) {
  try {
    let M, period;
    if (fromReports && RP.mode === 'range') { M = RP.M; period = { from: RP.from, to: RP.to }; }
    else if (fromReports && RP.mode === 'day') { M = RP.M; period = { from: RP.day, to: RP.day }; }
    else { if (!MD || MDym !== YM) await loadMonth(YM); M = MD; period = YM; }
    const pl = periodLabel(period);
    const isCust = String(k).startsWith('custom_');
    const cs = isCust ? (S.customSheets || []).find(x => 'custom_' + x.id === k) : null;
    const sheetName = isCust ? (cs ? (lang === 'bn' && cs.nameBn ? cs.nameBn : cs.name) : k) : Calc.getTitle(k, S, lang);
    if (action === 'pdf') {
      const clientPdf = async () => {
        const inner = isCust ? (cs ? buildCustomSheetExportHtml(cs, M, pl) : '') : buildSheetExportHtml(Calc.sheetsModel(M, period), k, pl);
        const orient = (k === 'b' || k === 'm' || k === 'sp' || (isCust && cs && (cs.columns || []).length <= 6)) ? 'portrait' : 'landscape';
        return downloadHtmlAsPdf(inner, `${sheetName} - ${pl}.pdf`, orient);
      };
      // jsPDF on the server has no Bangla glyphs, so Bangla mode always uses the browser engine.
      if (lang === 'bn') { if (await clientPdf()) return; }
      const body = { sheet: k, M, spFilter: RP.spFilter || 'both' };
      if (typeof period === 'string') body.ym = period; else { body.from = period.from; body.to = period.to; }
      toast('PDF...');
      try {
        const r = await fetch('/api/export-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'PDF failed');
        triggerBlobDownload(await r.blob(), `${sheetName} - ${pl}.pdf`);
      } catch (er) {
        if (lang !== 'bn' && await clientPdf()) return;
        throw er;
      }
      return;
    }
    if (action === 'word') {
      const innerHtml = isCust ? (cs ? buildCustomSheetExportHtml(cs, M, pl) : '') : buildSheetExportHtml(Calc.sheetsModel(M, period), k, pl);
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page WordSection1{size:297mm 210mm;mso-page-orientation:landscape;margin:10mm}div.WordSection1{page:WordSection1}table{font-size:9pt}body{font-family:Arial,sans-serif;font-size:12px}h1,h2,p{text-align:center;margin:2px 0}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #444;padding:4px 6px}th{background:#e8eefc;text-align:center}tr.tot td{font-weight:bold;background:#f1f5f9}tr.bs-sec td,tr.bs-sec th{font-weight:bold;background:#e6f4f1}tr.gap-row td{height:12px;border:none;background:transparent}.gp-note-tbl{width:54%;margin:0}</style></head><body><div class="WordSection1"><h1>${esc(S.company)}</h1><p>${esc(S.address || '')}</p><h2>${esc(sheetName)} — ${esc(pl)}</h2>${innerHtml.replace(/<section class="ps">[\s\S]*?<\/h2>/, '').replace(/<\/section>$/, '')}</div></body></html>`;
      triggerBlobDownload(new Blob(['\ufeff' + html], { type: 'application/msword' }), `${sheetName} - ${pl}.doc`);
      return;
    }
    if (action === 'excel') {
      const ed = S.exportDefaults || {}, hc = {};
      if (k === 'p') { hc.p = []; if (ed.hideDepot) hc.p.push(16); if (ed.hideLorry) hc.p.push(17); }
      const body = { sheets: [k], hideCols: hc, hideRows: {}, M, spFilter: RP.spFilter || 'both' };
      if (typeof period === 'string') body.ym = period; else { body.from = period.from; body.to = period.to; }
      toast(t('downloading'));
      const r = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error((await r.json()).error || 'Export failed');
      triggerBlobDownload(await r.blob(), `${sheetName} - ${pl}.xlsx`);
    }
  } catch (e) { toast(e.message, 1); }
}
async function openExport(sheets, action, fromReports) {
  try {
    let M, period;
    if (fromReports && RP.mode === 'range') { M = RP.M; period = { from: RP.from, to: RP.to }; }
    else if (fromReports && RP.mode === 'day') { M = RP.M; period = { from: RP.day, to: RP.day }; }
    else { if (!MD || MDym !== YM) await loadMonth(YM); M = MD; period = YM; }
    EXC = { M, period, model: Calc.sheetsModel(M, period) }; buildExportModal(sheets, action);
  } catch (e) { toast(e.message, 1); }
}
function buildExportModal(sheets, action) {
  const model = EXC.model, ed = S.exportDefaults || {}, st = {};
  Calc.ORDER.forEach(k => st[k] = { on: sheets.includes(k), hc: new Set(), hr: new Set() });
  if (ed.hideDepot) st.p.hc.add(15); if (ed.hideLorry) st.p.hc.add(16);
  if (action === 'print') { st.p.hc.add(14); st.p.hc.add(15); st.p.hc.add(16); }
  const body = () => `<div class="mh"><h3>${t('export_opts')} — ${action === 'excel' ? t('excel') : t('print')}</h3><button class="btn sm" id="xc">✕</button></div><p class="muted" style="margin-top:0">${t('export_hint')}</p>
  <div class="row"><label class="chk fit"><input type="checkbox" id="xd" ${st.p.hc.has(15) ? 'checked' : ''}><span>${t('hide_depot')}</span></label><label class="chk fit"><input type="checkbox" id="xl" ${st.p.hc.has(16) ? 'checked' : ''}><span>${t('hide_lorry')}</span></label>
  ${isAdmin() ? `<label class="chk fit"><input type="checkbox" id="xr"><span>${t('remember')}</span></label>` : ''}</div><div class="mt">
  ${Calc.ORDER.map(k => `<details ${st[k].on ? 'open' : ''}><summary><label class="chk" style="display:inline-flex"><input type="checkbox" data-s="${k}" ${st[k].on ? 'checked' : ''}><span>${esc(Calc.getTitle(k, S, lang))}</span></label></summary>
   <b>${t('columns')}</b> <button class="btn sm" data-ca="${k}">${t('all')}</button> <button class="btn sm" data-cn="${k}">${t('clear')}</button>
   <div class="cols">${Calc.getHeads(k, S).map((h, i) => `<label class="chk"><input type="checkbox" data-c="${k}:${i}" ${st[k].hc.has(i) ? '' : 'checked'}><span>${esc(h)}</span></label>`).join('')}</div>
   <b>${t('rows')}</b> <button class="btn sm" data-ra="${k}">${t('all')}</button> <button class="btn sm" data-rn="${k}">${t('clear')}</button>
   <div class="cols">${model[k].rows.map(r => `<label class="chk"><input type="checkbox" data-r="${k}:${r.x}" ${st[k].hr.has(r.x) ? '' : 'checked'}><span>${esc(k === 'p' ? '#' + r.c[0] + ' ' + String(r.c[1]).slice(5) : (k === 'g' || k === 's' || k === 'sp') ? (r.c[0] || r.c[1] || 'row ' + r.x) : String(r.c[1]).slice(5))}</span></label>`).join('')}</div></details>`).join('')}</div>
  <div class="row mt"><span class="muted">${action === 'excel' ? t('excel_note') : ''}</span><div class="fit"><button class="btn" id="xcl">${t('cancel')}</button> <button class="btn pri" id="xgo">${action === 'excel' ? '⬇ ' + t('do_excel') : '🖨 ' + t('do_print')}</button></div></div>`;
  const m = modal(body(), true), sync = () => {
    $$('[data-s]', m).forEach(i => st[i.dataset.s].on = i.checked);
    $$('[data-c]', m).forEach(i => { const [k, c] = i.dataset.c.split(':'); i.checked ? st[k].hc.delete(+c) : st[k].hc.add(+c); });
    $$('[data-r]', m).forEach(i => { const [k, r] = i.dataset.r.split(':'); i.checked ? st[k].hr.delete(+r) : st[k].hr.add(+r); });
  };
  const redraw = () => { m.innerHTML = `<div class="modal big">${body()}</div>`; wire(); };
  const wire = () => {
    $('#xc').onclick = $('#xcl').onclick = closeModal;
    const dl = (id, ci) => $('#' + id).onchange = e => { sync(); e.target.checked ? st.p.hc.add(ci) : st.p.hc.delete(ci); redraw(); }; dl('xd', 15); dl('xl', 16);
    $$('[data-ca]', m).forEach(b => b.onclick = () => { sync(); st[b.dataset.ca].hc.clear(); redraw(); }); $$('[data-cn]', m).forEach(b => b.onclick = () => { sync(); Calc.getHeads(b.dataset.cn, S).forEach((_, i) => st[b.dataset.cn].hc.add(i)); redraw(); });
    $$('[data-ra]', m).forEach(b => b.onclick = () => { sync(); st[b.dataset.ra].hr.clear(); redraw(); }); $$('[data-rn]', m).forEach(b => b.onclick = () => { sync(); model[b.dataset.rn].rows.forEach(r => st[b.dataset.rn].hr.add(r.x)); redraw(); });
    $('#xgo').onclick = async () => {
      sync(); const keys = Calc.ORDER.filter(k => st[k].on); if (!keys.length) return toast('Select a sheet', 1);
      if ($('#xr') && $('#xr').checked) api('settings', { method: 'PUT', body: { exportDefaults: { hideDepot: st.p.hc.has(15), hideLorry: st.p.hc.has(16) } } }).then(s => S = { ...S, ...s }).catch(() => { });
      if (action === 'print') return doPrint(keys, st);
      const hc = {}, hr = {}; keys.forEach(k => { hc[k] = [...st[k].hc].map(i => i + 1); hr[k] = [...st[k].hr]; });
      const body = { sheets: keys, hideCols: hc, hideRows: hr, M: EXC.M, spFilter: RP.spFilter || 'both' }; if (typeof EXC.period === 'string') body.ym = EXC.period; else { body.from = EXC.period.from; body.to = EXC.period.to; }
      try {
        toast(t('downloading')); const r = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error((await r.json()).error || 'Export failed'); triggerBlobDownload(await r.blob(), 'CSD-Audit.xlsx'); closeModal();
      } catch (e) { toast(e.message, 1); }
    };
  }; wire();
}
function doPrint(keys, st) {
  const model = EXC.model, pl = periodLabel(EXC.period);
  const html = keys.map(k => {
    if (k === 'sp') return buildSheetExportHtml(model, 'sp', pl, RP.spFilter || 'both');
    if (k === 'mp') return buildSheetExportHtml(model, 'mp', pl);
    const H = Calc.getHeads(k, S), keep = H.map((_, i) => i).filter(i => !st[k].hc.has(i)), m = model[k];
    const tr = (c, tag = 'td', idxs = keep) => `<tr>${idxs.map(i => { const v = c[i]; return tag === 'th' ? `<th>${esc(v)}</th>` : `<td style="${typeof v === 'number' ? 'text-align:right' : ''}">${typeof v === 'number' ? (i === 0 && k !== 'g' && k !== 's' && k !== 'b' ? v : fm(v)) : esc(v)}</td>`; }).join('')}</tr>`;
    const fmtAcct = v => { const x = +v || 0; if (Math.abs(x) < 0.005) return '-'; return x < 0 ? `(${fm(Math.abs(x))})` : fm(x); };
    const boxHtml = box => `<table class="stock-extra-tbl" style="width:auto;min-width:250px;border:1.5px solid #000"><thead><tr><th>${esc(box.title)}</th><th>${esc(box.unit || 'Tk.')}</th></tr></thead><tbody>${box.rows.map(rw => `<tr class="${rw.type === 'tot' ? 'tot' : ''}"><td>${esc(rw.label)}</td><td style="text-align:right;font-weight:600">${fmtAcct(rw.val)}</td></tr>`).join('')}</tbody></table>`;
    const mainRows = (k === 'g' ? m.rows.filter(r => r.x < 18) : m.rows).filter(r => !st[k].hr.has(r.x));
    const trNoteBoxRow = r => `<tr class="${r.tot ? 'tot' : r.sec ? 'bs-sec' : ''}">${r.c.map((v, i) => {
      if (i === 0) return `<td>${esc(v)}</td>`;
      if (v === '' || v === null || v === undefined) return `<td style="text-align:right">-</td>`;
      const isAcct = (r.acct && r.acct.includes(i)) || i !== 2;
      return `<td style="text-align:right">${typeof v === 'number' ? (isAcct ? fmtAcct(v) : fm(v)) : esc(v)}</td>`;
    }).join('')}</tr>`;
    let gpNoteHtml = '';
    if (k === 'g' && m.noteBoxes) {
      const { box1, box2 } = m.noteBoxes;
      gpNoteHtml = `<div class="gp-note-wrap" style="margin-top:10px"><div style="font-weight:700;margin-bottom:4px;text-align:left;text-decoration:underline">Note:</div>
      <table class="gp-note-tbl" style="width:54%;margin:0"><thead><tr>${box1.head.map(h => `<th style="text-align:center">${esc(h)}</th>`).join('')}</tr></thead><tbody>${box1.rows.map(trNoteBoxRow).join('')}</tbody></table>
      <div class="gp-note-gap" style="height:10px"></div>
      <table class="gp-note-tbl" style="width:54%;margin:0"><thead><tr>${box2.head.map(h => `<th style="text-align:center">${esc(h)}</th>`).join('')}</tr></thead><tbody>${box2.rows.map(trNoteBoxRow).join('')}</tbody></table></div>`;
    }
    const extraHtml = (m.extraBoxes ? `<div class="stock-extra-grid" style="display:flex;gap:28px;justify-content:center;margin-top:12px">${boxHtml(m.extraBoxes.diesel)}${boxHtml(m.extraBoxes.octane)}</div>`
      : (m.extra ? `<table style="margin-top:10px;width:auto"><tbody>${m.extra.map(r => `<tr><td>${r[0]}</td><td style="text-align:right">${fm(r[1])}</td><td style="text-align:right">${fm(r[2])}</td></tr>`).join('')}</tbody></table>` : '')) + gpNoteHtml;
    return `<section class="ps"><div class="ph1">${S.logo ? `<img class="p-logo" src="${esc(S.logo)}">` : ''}<div><b class="p-comp" style="font-size:16px">${esc(S.company)}</b><div><small class="p-addr">${esc(S.address || '')}</small></div></div></div><h2 class="p-title">${esc(Calc.getTitle(k, S, lang))} — ${esc(pl)}</h2>
    <table><thead>${tr(H, 'th')}</thead><tbody>${mainRows.map(r => r.gap ? `<tr class="gap-row"><td colspan="${keep.length}">&nbsp;</td></tr>` : tr(r.c)).join('')}${(m.foot || []).map(r => tr(r.c)).join('')}</tbody></table>
    ${extraHtml}</section>`;
  }).join('');
  openSheetPrint(html, 'landscape', `${S.company || 'CSD'} - POL State - ${pl}`);
}
function printLetter() {
  printHtml(`<div class="paper" style="${paperStyle(LT)}">${paperInner(LT)}</div>`, 'portrait', '12mm');
}
async function letterPdf() {
  const name = `${LT.docNo || LT.docType || 'document'}.pdf`;
  if (!(await loadPdfLib())) { toast(lang === 'bn' ? 'PDF লাইব্রেরি লোড হয়নি, প্রিন্ট ভিউ খুলছে' : 'PDF library not loaded, opening print view', 1); return printLetter(); }
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;background:#fff';
  wrap.innerHTML = `<div class="paper" style="box-shadow:none;margin:0;width:794px;min-height:0;padding:50px 60px;${paperStyle(LT)}">${paperInner(LT)}</div>`;
  document.body.appendChild(wrap);
  toast(t('downloading') || 'PDF...');
  try {
    if (document.fonts) await document.fonts.ready;
    await html2pdf().set({
      margin: [8, 8, 8, 8], filename: name,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: 794 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] }
    }).from(wrap.firstElementChild).save();
    toast(t('saved_ok'));
  } catch (e) {
    console.warn('PDF error', e);
    toast(lang === 'bn' ? 'PDF হয়নি, প্রিন্ট ভিউ খুলছে' : 'PDF failed, opening print view', 1);
    printLetter();
  } finally { wrap.remove(); }
}
function printHtml(html, orient, margin = '10mm') {
  $('#printArea').innerHTML = html; $('#pageStyle').textContent = `@page{size:A4 ${orient};margin:${margin}}`; closeModal();
  const imgs = $$('#printArea img'); Promise.all(imgs.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => setTimeout(() => window.print(), 150));
}

/* ===== MANAGEMENT & STAFFS (with Serial Reordering) ===== */
let STAFF = [], SQ = '', SR = '';
const initials = nm => esc((nm || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase());
async function moveStaff(idx, dir, onDone) {
  const target = idx + dir;
  if (target < 0 || target >= STAFF.length) return;
  const ids = STAFF.map(s => s.id);
  [ids[idx], ids[target]] = [ids[target], ids[idx]];
  try { STAFF = await api('staff/reorder', { method: 'POST', body: { ids } }); toast(t('saved_ok')); (onDone || pgStaff)(); } catch (e) { toast(e.message, 1); }
}
let MG_TAB = 'staff'; // 'staff' | 'users'
let ADMIN_MASTER_UNLOCKED = false;

async function pgStaff() {
  const v = $('#viewIn') || $('#view');
  v.innerHTML = `<div class="row" style="margin-bottom:14px;align-items:center;justify-content:space-between">
    <div class="tabs" style="margin:0">
      <button data-mtab="staff" class="${MG_TAB === 'staff' ? 'on' : ''}">${t('staff_tab')}</button>
      <button data-mtab="users" class="${MG_TAB === 'users' ? 'on' : ''}">${t('users_tab')}</button>
    </div>
    ${isAdmin() ? `<div class="fit">
      ${ADMIN_MASTER_UNLOCKED ? `<span class="pill ok" style="padding:6px 12px;font-size:12px;margin-right:6px">${em('🛡️ ')}${lang === 'bn' ? 'অ্যাডমিন পারমিশন আনলকড' : 'Admin Master Unlocked'}</span><button class="btn sm" id="btnRelockAdmin">${lang === 'bn' ? 'লক করুন' : 'Lock'}</button>` : `<button class="btn sm pri" id="btnAdminPerm" style="background:#4f46e5;color:#fff">${em('🛡️ ')}${t('admin_perm')}</button>`}
    </div>` : ''}
  </div>
  <div id="mgBody"></div>
  <p class="muted" style="margin-top:12px;font-size:12px">${t('role_help')}</p>`;
  
  $$('[data-mtab]').forEach(b => b.onclick = () => { MG_TAB = b.dataset.mtab; pgStaff(); });
  const ap = $('#btnAdminPerm');
  if (ap) ap.onclick = () => promptAdminPermission();
  const rl = $('#btnRelockAdmin');
  if (rl) rl.onclick = () => { ADMIN_MASTER_UNLOCKED = false; toast(lang === 'bn' ? 'অ্যাডমিন পারমিশন লক করা হয়েছে' : 'Admin permission locked'); pgStaff(); };
  
  if (MG_TAB === 'staff') return renderStaffTab($('#mgBody'));
  return renderUsersTab($('#mgBody'));
}

function promptAdminPermission() {
  const m = modal(`<div class="mh"><h3>${em('🛡️ ')}${t('admin_perm')}</h3><button class="btn sm" id="apc">✕</button></div>
    <p class="muted" style="margin:0 0 10px">${lang === 'bn' ? 'মাস্টার কন্ট্রোল আনলক করতে আপনার অ্যাডমিন পাসওয়ার্ড দিন:' : 'Enter your Admin Password to unlock master controls:'}</p>
    <div class="mt"><label>${t('password')}</label><input type="password" id="apPass" autofocus autocomplete="current-password"></div>
    <div class="row mt" style="justify-content:flex-end"><button class="btn" id="apCn">${t('cancel')}</button> <button class="btn pri" id="apOk">${t('submit') || 'Unlock'}</button></div>`);
  $('#apc', m).onclick = $('#apCn', m).onclick = closeModal;
  const submit = async () => {
    const pw = $('#apPass', m).value;
    if (!pw) return toast(t('password'), 1);
    try {
      await api('admin/verify', { method: 'POST', body: { password: pw } });
      ADMIN_MASTER_UNLOCKED = true;
      closeModal();
      toast(lang === 'bn' ? 'অ্যাডমিন মাস্টার পারমিশন আনলক হয়েছে!' : 'Admin master permission unlocked!');
      pgStaff();
    } catch (e) {
      toast(e.message || 'Incorrect Admin Password', 1);
    }
  };
  $('#apOk', m).onclick = submit;
  $('#apPass', m).onkeydown = e => { if (e.key === 'Enter') submit(); };
}

async function renderUsersTab(sb) {
  if (!isAdmin()) {
    sb.innerHTML = `<div class="card muted" style="padding:20px;text-align:center">${t('admin_only')}</div>`;
    return;
  }
  const [us, staffList] = await Promise.all([
    api('users'),
    api('staff').catch(() => [])
  ]);
  
  const roleOpts = ['admin', 'moderator', 'view'];
  const roleLabel = r => t('role_' + (r === 'admin' || r === 'moderator' || r === 'view' ? r : 'view')) || r;
  const normRole = r => (r === 'staff' || r === 'ithead' || r === 'management') ? 'moderator' : (r === 'admin' ? 'admin' : 'view');

  const getStaffObj = (code) => staffList.find(s => s.code && s.code === code);

  const photoAvatar = (u) => {
    const st = getStaffObj(u.staffCode);
    const ph = u.photo || (st && st.photo) || '';
    if (ph) {
      return `<img class="av sm" src="${esc(ph)}" alt="${esc(u.name || '')}" title="${esc(u.name || '')}${st ? ' (' + esc(st.code) + ')' : ''}" style="width:32px;height:32px;object-fit:cover;border-radius:50%;margin-right:8px;vertical-align:middle;display:inline-block">`;
    }
    const init = (u.name || '?')[0].toUpperCase();
    return `<div class="av sm" style="width:32px;height:32px;border-radius:50%;background:var(--pri);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;margin-right:8px;vertical-align:middle">${esc(init)}</div>`;
  };

  const codeSelect = (u) => `<select data-usc="${u.id}" style="font-size:12px;padding:3px 6px;max-width:130px">
    <option value="">-- Code --</option>
    ${staffList.map(s => `<option value="${esc(s.code)}" ${s.code === u.staffCode ? 'selected' : ''}>${esc(s.code)} (${esc(s.name)})</option>`).join('')}
  </select>`;

  if (ADMIN_MASTER_UNLOCKED) {
    sb.innerHTML = `
      <div class="row" style="margin-bottom:12px;align-items:center;justify-content:space-between">
        <p class="muted" style="font-size:12px;margin:0">${em('🔓 ')}${lang === 'bn' ? 'অ্যাডমিন মাস্টার আনলকড: নাম, ইউজারনেম, ইমেইল, পাসওয়ার্ড ও রোল সরাসরি সম্পাদনযোগ্য।' : 'Admin Master Unlocked: Full control to edit Name, Username, Email, Role, Password & Staff Code.'}</p>
        <button class="btn pri sm" id="btnCreateUser">＋ ${t('create_user')}</button>
      </div>
      <div class="tw"><table><thead><tr>
        <th>${t('staff_code')}</th>
        <th>${t('name')}</th>
        <th>${t('username')}</th>
        <th>${t('email')}</th>
        <th>${t('password')}</th>
        <th>${t('role')}</th>
        <th>${t('approved')}</th>
        <th></th>
      </tr></thead><tbody>
      ${us.map(u => `<tr data-uid="${u.id}">
        <td>${codeSelect(u)}</td>
        <td style="white-space:nowrap">${photoAvatar(u)}<input data-mfield="${u.id}:name" value="${esc(u.name)}" style="width:130px;display:inline-block"></td>
        <td><input data-mfield="${u.id}:username" value="${esc(u.username)}" style="width:110px"></td>
        <td><input data-mfield="${u.id}:email" value="${esc(u.email)}" style="width:150px"></td>
        <td><input data-mfield="${u.id}:password" value="" style="width:110px" placeholder="${t('password')}"></td>
        <td><select data-mfield="${u.id}:role">${roleOpts.map(r => `<option value="${r}" ${r === normRole(u.role) ? 'selected' : ''}>${roleLabel(r)}</option>`).join('')}</select></td>
        <td><input type="checkbox" data-mchk="${u.id}:approved" ${u.approved ? 'checked' : ''}></td>
        <td style="white-space:nowrap">
          <button class="btn sm pri" data-msave="${u.id}">${t('save')}</button>
          ${u.id !== ME.id ? `<button class="btn sm danger" data-ud="${u.id}">${t('del')}</button>` : ''}
        </td>
      </tr>`).join('')}
      </tbody></table></div>`;

    const cuBtn = $('#btnCreateUser');
    if (cuBtn) cuBtn.onclick = () => createUserModal(staffList, sb);

    $$('[data-msave]', sb).forEach(btn => btn.onclick = async () => {
      const uid = btn.dataset.msave;
      const name = $(`[data-mfield="${uid}:name"]`, sb).value.trim();
      const username = $(`[data-mfield="${uid}:username"]`, sb).value.trim();
      const email = $(`[data-mfield="${uid}:email"]`, sb).value.trim();
      const password = $(`[data-mfield="${uid}:password"]`, sb).value;
      const role = $(`[data-mfield="${uid}:role"]`, sb).value;
      const approved = $(`[data-mchk="${uid}:approved"]`, sb).checked;
      const staffCode = $(`[data-usc="${uid}"]`, sb).value;
      try {
        await api('users/' + uid, { method: 'PUT', body: { name, username, email, password, role, approved, staffCode } });
        toast(t('saved_ok'));
        renderUsersTab(sb);
      } catch (e) { toast(e.message, 1); }
    });

  } else {
    const pending = us.filter(u => !u.approved);
    const approved = us.filter(u => u.approved);
    const rowActions = u => `<button class="btn sm" data-pw="${u.id}">${em('🔑 ')}${lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}</button> ${u.id !== ME.id ? `<button class="btn sm danger" data-ud="${u.id}">${t('del')}</button>` : ''}`;

    sb.innerHTML = `
      <p class="muted" style="font-size:12px;margin:0 0 12px">${em('🔒 ')}${lang === 'bn' ? 'পাসওয়ার্ড এনক্রিপ্টেড থাকে — দেখা যায় না। অ্যাডমিন নতুন পাসওয়ার্ড সেট করতে পারে।' : 'Passwords are encrypted and cannot be viewed. Admin can set a new password.'}</p>
      ${pending.length ? `<h4 style="margin:0 0 8px">${t('pending_users')} (${pending.length})</h4>
      <div class="tw" style="margin-bottom:18px"><table><thead><tr><th>${t('staff_code')}</th><th>${t('name')}</th><th>${t('username')}</th><th>${t('email')}</th><th>${t('role')}</th><th></th></tr></thead><tbody>
      ${pending.map(u => `<tr>
        <td>${codeSelect(u)}</td>
        <td>${photoAvatar(u)}<b>${esc(u.name)}</b></td>
        <td><b>${esc(u.username)}</b></td>
        <td>${esc(u.email)}</td>
        <td><select data-ur="${u.id}">${roleOpts.map(r => `<option value="${r}" ${r === normRole(u.role) ? 'selected' : ''}>${roleLabel(r)}</option>`).join('')}</select></td>
        <td style="white-space:nowrap"><button class="btn sm pri" data-ua="${u.id}">${t('approve')}</button> <button class="btn sm" data-pw="${u.id}">${em('🔑')}</button> <button class="btn sm danger" data-ud="${u.id}">${t('del')}</button></td></tr>`).join('')}
      </tbody></table></div>` : ''}
      <h4 style="margin:0 0 8px">${t('all_users')}</h4>
      <div class="tw"><table><thead><tr><th>${t('staff_code')}</th><th>${t('name')}</th><th>${t('username')}</th><th>${t('email')}</th><th>${t('role')}</th><th>${t('approved')}</th><th></th></tr></thead><tbody>
      ${approved.map(u => `<tr>
        <td>${codeSelect(u)}</td>
        <td>${photoAvatar(u)}<b>${esc(u.name)}</b></td>
        <td><b>${esc(u.username)}</b></td>
        <td>${esc(u.email)}</td>
        <td><select data-ur="${u.id}" ${u.id === ME.id ? 'disabled' : ''}>${roleOpts.map(r => `<option value="${r}" ${r === normRole(u.role) ? 'selected' : ''}>${roleLabel(r)}</option>`).join('')}</select></td>
        <td>✓</td>
        <td style="white-space:nowrap">${rowActions(u)}</td></tr>`).join('')}
      </tbody></table></div>`;
  }

  $$('[data-usc]', sb).forEach(s => s.onchange = async () => {
    try {
      await api('users/' + s.dataset.usc, { method: 'PUT', body: { staffCode: s.value } });
      toast(t('saved_ok'));
      renderUsersTab(sb);
    } catch (e) { toast(e.message, 1); }
  });

  $$('[data-ur]', sb).forEach(s => s.onchange = async () => {
    try { await api('users/' + s.dataset.ur, { method: 'PUT', body: { role: s.value } }); toast(t('saved_ok')); } catch (e) { toast(e.message, 1); renderUsersTab(sb); }
  });
  $$('[data-ua]', sb).forEach(b => b.onclick = async () => {
    try { await api('users/' + b.dataset.ua + '/approve', { method: 'POST' }); toast(t('saved_ok')); pgStaff(); } catch (e) { toast(e.message, 1); }
  });
  $$('[data-ud]', sb).forEach(b => b.onclick = async () => {
    if (!(await uiConfirm(t('confirm_del')))) return;
    try { await api('users/' + b.dataset.ud, { method: 'DELETE' }); toast(t('saved_ok')); pgStaff(); } catch (e) { toast(e.message, 1); }
  });
  $$('[data-pw]', sb).forEach(b => b.onclick = () => {
    const u = us.find(x => x.id === b.dataset.pw);
    const m = modal(`<div class="mh"><h3>${em('🔑 ')}${lang === 'bn' ? 'পাসওয়ার্ড সেট করুন' : 'Set Password'}</h3><button class="btn sm" id="pwc">✕</button></div>
      <p class="muted" style="margin:0 0 10px"><b>${esc(u.name)}</b> (@${esc(u.username)})</p>
      <div class="mt"><label>${lang === 'bn' ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'New password (min 6 chars)'}</label><input type="text" id="pwn" autocomplete="new-password"></div>
      <div class="mt"><label>${lang === 'bn' ? 'আবার লিখুন' : 'Confirm'}</label><input type="text" id="pwf" autocomplete="new-password"></div>
      <div class="row mt" style="justify-content:flex-end"><button class="btn" id="pwcn">${t('cancel')}</button> <button class="btn pri" id="pwsv">${t('save')}</button></div>`);
    $('#pwc', m).onclick = $('#pwcn', m).onclick = closeModal;
    $('#pwsv', m).onclick = async () => {
      const p1 = $('#pwn', m).value, p2 = $('#pwf', m).value;
      if (p1.length < 6) return toast(lang === 'bn' ? 'কমপক্ষে ৬ অক্ষর' : 'Min 6 characters', 1);
      if (p1 !== p2) return toast(lang === 'bn' ? 'পাসওয়ার্ড মেলেনি' : 'Passwords do not match', 1);
      try { await api('users/' + u.id, { method: 'PUT', body: { password: p1 } }); closeModal(); toast(t('saved_ok')); } catch (e) { toast(e.message, 1); }
    };
  });
}

function createUserModal(staffList, sb) {
  const m = modal(`<div class="mh"><h3>＋ ${t('create_user')}</h3><button class="btn sm" id="cuc">✕</button></div>
    <div class="grid g2 mt">
      <div><label>${t('fullname')}</label><input id="cuName" placeholder="Full Name"></div>
      <div><label>${t('username')}</label><input id="cuUser" placeholder="username"></div>
      <div><label>${t('email')}</label><input id="cuEmail" type="email" placeholder="user@example.com"></div>
      <div><label>${t('password')}</label><input id="cuPass" type="text" placeholder="Password (min 6 chars)"></div>
      <div><label>${t('role')}</label><select id="cuRole"><option value="admin">Admin</option><option value="moderator">Moderator</option><option value="view" selected>View Only</option></select></div>
      <div><label>${t('staff_code')}</label><select id="cuCode"><option value="">-- Select Code --</option>${staffList.map(s => `<option value="${esc(s.code)}">${esc(s.code)} (${esc(s.name)})</option>`).join('')}</select></div>
    </div>
    <label class="chk mt"><input type="checkbox" id="cuApp" checked><span>${t('approved')}</span></label>
    <div class="row mt" style="justify-content:flex-end;gap:8px"><button class="btn" id="cuCn">${t('cancel')}</button> <button class="btn pri" id="cuSv">${t('save')}</button></div>`);
  $('#cuc', m).onclick = $('#cuCn', m).onclick = closeModal;
  $('#cuSv', m).onclick = async () => {
    const name = $('#cuName', m).value.trim();
    const username = $('#cuUser', m).value.trim();
    const email = $('#cuEmail', m).value.trim();
    const password = $('#cuPass', m).value;
    const role = $('#cuRole', m).value;
    const staffCode = $('#cuCode', m).value;
    const approved = $('#cuApp', m).checked;
    if (!name || !username || !email || !password) return toast('Please fill all required fields', 1);
    try {
      await api('admin/create-user', { method: 'POST', body: { name, username, email, password, role, staffCode, approved } });
      closeModal();
      toast(t('saved_ok'));
      renderUsersTab(sb);
    } catch (e) { toast(e.message, 1); }
  };
}

async function renderStaffTab(sb) {
  STAFF = await api('staff'); const roles = [...new Set([...(S.staffRoles || []), ...STAFF.map(x => x.designation).filter(Boolean)])];
  const filtered = !SR && !SQ;
  const list = STAFF.map((x, idx) => ({ ...x, _idx: idx })).filter(x => (!SR || x.designation === SR) && (!SQ || JSON.stringify(x).toLowerCase().includes(SQ.toLowerCase())));
  sb.innerHTML = `<div class="row" style="margin-bottom:14px"><div><input id="sq" placeholder="${t('search_ph')}" value="${esc(SQ)}"></div><div><select id="sr"><option value="">${t('all_roles')}</option>${roles.map(r => `<option ${r === SR ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></div>
  ${isAdmin() ? `<div class="fit"><button class="btn pri" id="sa">＋ ${t('staff_add')}</button></div>` : ''}</div>
  <div class="tw"><table id="stTbl"><thead><tr>
    <th>${t('serial')}</th>
    <th>${t('staff_code')}</th>
    <th>${t('photo')}</th>
    <th>${t('name')}</th>
    <th>${t('designation')}</th>
    <th>${t('phone')}</th>
    <th>${t('address')}</th>
    <th>${t('more_info')}</th>
    ${isAdmin() ? `<th>${t('actions')}</th>` : ''}
  </tr></thead><tbody>
  ${list.map(x => `<tr ${isAdmin() && filtered ? `data-rsl="${x._idx}"` : ''}>
    <td ${isAdmin() && filtered ? `class="sl-btn" data-sl="${x._idx}" title="${esc(t('sl_move_hint'))}"` : ''}><b>${x.order || (x._idx + 1)}</b> ${isAdmin() && filtered ? `<button class="btn sm" data-up="${x._idx}" ${x._idx === 0 ? 'disabled' : ''}>▲</button> <button class="btn sm" data-dn="${x._idx}" ${x._idx === STAFF.length - 1 ? 'disabled' : ''}>▼</button>` : ''}</td>
    <td><b class="pill" style="background:var(--hov);color:var(--pri);font-weight:700">${esc(x.code || ('CSD-FS-A' + (x.order || (x._idx + 1))))}</b></td>
    <td>${x.photo ? `<img class="ph" src="${esc(x.photo)}">` : `<div class="ph">${initials(x.name)}</div>`}</td>
    <td><b>${esc(x.name)}</b><br><small class="muted">${esc(x.email || '')}</small></td>
    <td><span class="pill">${esc(x.designation)}</span></td><td>${esc(x.phone)}</td><td style="white-space:normal;min-width:160px">${esc(x.address)}</td>
    <td style="white-space:normal">${(x.extra || []).map(e => `<div><span class="muted">${esc(e.k)}:</span> ${esc(e.v)}</div>`).join('')}</td>
    ${isAdmin() ? `<td><button class="btn sm" data-e="${x.id}">${t('edit')}</button> <button class="btn sm danger" data-d="${x.id}">${t('del')}</button></td>` : ''}</tr>`).join('') || `<tr><td colspan="9" class="muted" style="text-align:center;padding:30px">${t('no_staff')}</td></tr>`}</tbody></table></div>`;
  $('#sq').oninput = e => { SQ = e.target.value; clearTimeout(pgStaff.t); pgStaff.t = setTimeout(() => { pgStaff().then(() => { const q = $('#sq'); if (q) { q.focus(); q.setSelectionRange(99, 99); } }); }, 300); };
  $('#sr').onchange = e => { SR = e.target.value; pgStaff(); };
  const sa = $('#sa'); if (sa) sa.onclick = () => staffForm({});
  $$('[data-up]').forEach(b => b.onclick = () => moveStaff(+b.dataset.up, -1));
  $$('[data-dn]').forEach(b => b.onclick = () => moveStaff(+b.dataset.dn, 1));
  $$('[data-e]').forEach(b => b.onclick = () => staffForm(STAFF.find(x => x.id === b.dataset.e)));
  $$('[data-d]').forEach(b => b.onclick = async () => { if (await uiConfirm(t('confirm_del'))) { await api('staff/' + b.dataset.d, { method: 'DELETE' }); pgStaff(); } });
  const stTbl = $('#stTbl', sb);
  if (stTbl && isAdmin() && filtered && typeof enableRowReorder === 'function') {
    enableRowReorder(stTbl, {
      rowSelector: 'tbody tr[data-rsl]',
      slSelector: '[data-sl]',
      isEditable: () => isAdmin() && filtered,
      onMove: async (fromIdx, toIdx) => {
        const ids = STAFF.map(s => s.id);
        const [moved] = ids.splice(fromIdx, 1);
        ids.splice(toIdx, 0, moved);
        try { STAFF = await api('staff/reorder', { method: 'POST', body: { ids } }); toast(t('saved_ok')); pgStaff(); }
        catch (e) { toast(e.message, 1); }
      }
    });
  }
}

function staffForm(x, onDone, fromHome) {
  const defaultCode = x.code || ('CSD-FS-A' + (x.order || (STAFF.length + 1)));
  const F = JSON.parse(JSON.stringify({ code: defaultCode, extra: [], ...x })), roles = [...new Set([...(S.staffRoles || []), ...STAFF.map(s => s.designation).filter(Boolean)])];
  const m = modal(`<div class="mh"><h3>${x.id ? t('staff_edit') : t('staff_add')}</h3><button class="btn sm" id="c">✕</button></div>
  <div class="grid g2">
    ${fromHome ? '' : `<div><label>${t('staff_code')}</label><input id="fc" value="${esc(F.code || '')}" placeholder="CSD-FS-A1"></div>`}
    <div><label>${t('name')}</label><input id="fn" value="${esc(F.name || '')}"></div>
    <div><label>${t('name')} (বাংলা)</label><input id="fnb" value="${esc(F.nameBn || '')}" placeholder="${lang === 'bn' ? 'ঐচ্ছিক — না দিলে নিজে থেকে বাংলা হবে' : 'optional'}" data-nobn></div>
    <div><label>${t('designation')}</label><input id="fd" list="rl" value="${esc(F.designation || '')}"><datalist id="rl">${roles.map(r => `<option value="${esc(r)}">`).join('')}</datalist></div>
    <div><label>${t('designation')} (বাংলা)</label><input id="fdb" value="${esc(F.designationBn || '')}" placeholder="${lang === 'bn' ? 'ঐচ্ছিক' : 'optional'}" data-nobn></div>
    <div><label>${t('phone')}</label><input id="fp" value="${esc(F.phone || '')}"></div>
    <div><label>${t('email')}</label><input id="fe" value="${esc(F.email || '')}"></div>
    <div><label>${t('serial')}</label><input id="fo" type="number" min="1" value="${esc(F.order || (STAFF.length + 1))}"></div>
  </div>
  <div class="mt"><label>${t('address')}</label><textarea id="fa" style="min-height:60px">${esc(F.address || '')}</textarea></div>
  <div class="grid g3 mt">${imgField(t('photo'), F, 'photo', { max: 500 })}${imgField(t('signature'), F, 'signature', { max: 600 })}${imgField(t('stamp'), F, 'stamp', { max: 600 })}</div>
  <h4 style="margin:18px 0 6px">${t('more_info')}</h4><div id="ex"></div><button class="btn sm mt" id="ax">＋ ${t('add_info')}</button>
  <div class="row mt" style="justify-content:flex-end"><div class="fit"><button class="btn" id="c2">${t('cancel')}</button> <button class="btn pri" id="sv">${t('save')}</button></div></div>`, true);
  const sync = () => { F.extra = $$('.xr', m).map(r => ({ k: $('[data-x=k]', r).value, v: $('[data-x=v]', r).value })); };
  const drawEx = () => { $('#ex').innerHTML = F.extra.map((e, i) => `<div class="row xr" style="margin-bottom:6px"><div><input data-x="k" placeholder="${t('info_label')}" value="${esc(e.k)}"></div><div><input data-x="v" placeholder="${t('info_value')}" value="${esc(e.v)}"></div><div class="fit"><button class="btn sm danger" data-rx="${i}">✕</button></div></div>`).join(''); $$('[data-rx]', m).forEach(b => b.onclick = () => { sync(); F.extra.splice(+b.dataset.rx, 1); drawEx(); }); }; drawEx();
  $('#ax').onclick = () => { sync(); F.extra.push({ k: '', v: '' }); drawEx(); }; $('#c').onclick = $('#c2').onclick = closeModal;
  $('#sv').onclick = async () => {
    if (fromHome && !x.id) delete F.code;
    sync(); if ($('#fc')) F.code = $('#fc').value.trim(); F.nameBn = $('#fnb').value.trim(); F.designationBn = $('#fdb').value.trim(); F.name = $('#fn').value.trim(); F.designation = $('#fd').value.trim(); F.phone = $('#fp').value.trim(); F.email = $('#fe').value.trim(); F.address = $('#fa').value.trim(); F.order = +$('#fo').value || 1; F.extra = F.extra.filter(e => e.k || e.v);
    if (!F.name) return toast(t('name'), 1); try { await api('staff', { method: 'POST', body: F }); closeModal(); toast(t('saved_ok')); (onDone || pgStaff)(); } catch (e) { toast(e.message, 1); }
  };
}

/* ===== OFFICIAL LETTERS AND INVOICE (লেটার ও ইনভয়েস) ===== */
let LT = null, LETTERS = [], PAD_TPLS = [], LT_FILTER = 'all';
const DOC_TYPES = [
  ['letter', 'doc_official_letter', 'OFFICIAL LETTER'],
  ['invoice', 'doc_customer_invoice', 'CUSTOMER INVOICE / BILL'],
  ['complaint', 'doc_ovijog', 'COMPLAINT / অভিযোগ পত্র'],
  ['notice', 'doc_notice', 'NOTICE / নোটিশ']
];
const PAY_METHODS = ['Cash', 'TBL', 'EBL', 'City Bank', 'BN QR', 'bKash / Nagad', 'Credit (বাকি)', 'Other'];
const TAG_TYPES = ['Notice', 'Complain', 'News', 'Custom'];

const newDoc = (docType = 'letter') => ({
  docType, docNo: '', date: todayStr(),
  tagType: 'Notice',
  to: '', post: '', address: '', subject: '', salutation: lang === 'bn' ? 'জনাব,' : 'Dear Sir / Madam,',
  body: '',
  senderName: ME ? ME.name : '', senderPost: ME ? (ME.rank || ME.post || '') : '', senderExtra: 'CSD Filling Station, Garrison, Dhaka Cantonment',
  padMode: 'head', padImage: S.padImage || '', padTop: S.padTopMm || 45,
  signers: [], extraStamp: '', wordUrl: '',
  recFrom: '', recAmount: '', recWords: '', recPurpose: '',
  customerName: '', customerPhone: '', vehicleNo: '', extraInfo: [],
  items: [{ name: '', category: 'Fuel', qty: 1, unit: 'Ltr', rate: '' }],
  discount: 0, paid: '', paymentMethod: 'Cash', paymentRef: ''
});
const invSubtotal = L => (L.items || []).reduce((a, it) => a + n(it.qty) * n(it.rate), 0);
const invTotal = L => Math.max(0, invSubtotal(L) - n(L.discount));
const invDue = L => Math.max(0, invTotal(L) - n(L.paid));
const abs = u => u && u[0] === '/' ? location.origin + u : u;

const _barCache = {}, _qrCache = {}, _qrPending = {};
function makeBarcodeUrl(code) {
  const txt = String(code || 'CSD-FS').trim() || 'CSD-FS';
  if (_barCache[txt]) return _barCache[txt];
  if (typeof window.JsBarcode === 'function') {
    try {
      const cv = document.createElement('canvas');
      window.JsBarcode(cv, txt, { format: 'CODE128', width: 1.5, height: 36, displayValue: true, fontSize: 11, margin: 4 });
      return (_barCache[txt] = cv.toDataURL('image/png'));
    } catch (e) { }
  }
  return '';
}
function invQrPayload(L) {
  return [
    S.company || 'CSD Filling Station',
    `INV: ${L.docNo || 'AUTO'}`,
    `DATE: ${L.date || ''}`,
    L.customerName ? `CUSTOMER: ${L.customerName}` : '',
    L.customerPhone ? `PHONE: ${L.customerPhone}` : '',
    L.vehicleNo ? `VEHICLE: ${L.vehicleNo}` : '',
    `PAY: ${L.paymentMethod || 'Cash'}`,
    `TOTAL: BDT ${invTotal(L).toFixed(2)}`,
    `PAID: BDT ${n(L.paid).toFixed(2)}`,
    `DUE: BDT ${invDue(L).toFixed(2)}`
  ].filter(Boolean).join('\n');
}
function ensureQrAsync(L) {
  if (!L || (L.docType || 'letter') !== 'invoice') return Promise.resolve('');
  const txt = invQrPayload(L);
  if (_qrCache[txt]) return Promise.resolve(_qrCache[txt]);
  if (_qrPending[txt]) return _qrPending[txt];
  _qrPending[txt] = api('qr-data', { method: 'POST', body: { text: txt } })
    .then(r => { _qrCache[txt] = r.dataUrl || ''; delete _qrPending[txt]; return _qrCache[txt]; })
    .catch(() => { delete _qrPending[txt]; return ''; });
  return _qrPending[txt];
}

function paperInner(L, word) {
  const A = word ? abs : (u => u), dt = L.docType || 'letter';
  const head = (L.padMode === 'head' || L.padMode === 'defense' || L.padMode === 'modern') ? `<div class="lh" style="${word ? 'border-bottom:3px double #1e3a8a' : ''}">${S.logo ? `<img src="${esc(A(S.logo))}" width="70" height="70">` : ''}<div><h2 style="margin:0;color:#1e3a8a;font-size:22px">${esc(S.company || 'CSD Filling Station')}</h2><small style="font-size:12px;display:block">${esc(S.address || '')}</small><small style="font-size:12px;display:block">${esc([S.managerPhone || S.phone, S.email].filter(Boolean).join(' | '))}</small></div></div>` : '';
  const sig = (s) => `<div class="sg"><div class="im">${s.sign ? `<img src="${esc(A(s.sign))}">` : ''}</div>${s.stamp ? `<div class="st"><img src="${esc(A(s.stamp))}"></div>` : ''}<hr><b>${esc(s.name)}</b><br>${esc(s.post)}${s.extra ? `<br><small class="muted">${esc(s.extra)}</small>` : ''}</div>`;
  const badgeTitle = (DOC_TYPES.find(x => x[0] === dt) || DOC_TYPES[0])[2];
  let bodyHtml = '';

  if (dt === 'invoice') {
    const sub = invSubtotal(L), tot = invTotal(L), due = invDue(L);
    const barCodeTxt = L.docNo || ('CSD-' + String(L.date || todayStr()).replace(/-/g, ''));
    const barSrc = makeBarcodeUrl(barCodeTxt);
    const qrSrc = _qrCache[invQrPayload(L)] || '';
    bodyHtml = `<div style="text-align:center"><div class="doc-badge">${badgeTitle}</div></div>
    <div class="meta"><div><b>Invoice No:</b> ${esc(L.docNo || 'AUTO')}</div><div><b>${esc(t('date_label'))}:</b> ${esc(L.date)}</div></div>
    <div class="inv-box"><div class="inv-grid">
      <div><b>${esc(t('inv_customer'))}:</b> ${esc(L.customerName || '—')}</div>
      <div><b>${esc(t('inv_phone'))}:</b> ${esc(L.customerPhone || '—')}</div>
      <div><b>${esc(t('inv_vehicle'))}:</b> ${esc(L.vehicleNo || '—')}</div>
      <div><b>${esc(t('inv_pay_method'))}:</b> ${esc(L.paymentMethod || 'Cash')}${L.paymentRef ? ` (${esc(L.paymentRef)})` : ''}</div>
      ${(L.extraInfo || []).filter(x => x.k || x.v).map(x => `<div><b>${esc(x.k)}:</b> ${esc(x.v)}</div>`).join('')}
    </div></div>
    <table class="inv-tbl"><thead><tr><th>#</th><th>${esc(t('inv_item_name'))}</th><th>${esc(t('inv_cat'))}</th><th style="text-align:right">${esc(t('inv_qty'))}</th><th style="text-align:right">${esc(t('inv_rate'))}</th><th style="text-align:right">${esc(t('inv_amount'))}</th></tr></thead><tbody>
    ${(L.items || []).map((it, i) => `<tr><td>${i + 1}</td><td>${esc(it.name)}</td><td>${esc(it.category || '')}</td><td style="text-align:right">${esc(it.qty)} ${esc(it.unit || '')}</td><td style="text-align:right">${fm(n(it.rate))}</td><td style="text-align:right">${fm(n(it.qty) * n(it.rate))}</td></tr>`).join('')}
    </tbody></table>
    <table class="inv-sum">
      <tr><td>${esc(t('inv_subtotal'))}</td><td style="text-align:right">৳ ${fm(sub)}</td></tr>
      ${n(L.discount) > 0 ? `<tr><td>${esc(t('inv_discount'))}</td><td style="text-align:right">- ৳ ${fm(n(L.discount))}</td></tr>` : ''}
      <tr class="gt"><td>${esc(t('inv_total'))}</td><td style="text-align:right">৳ ${fm(tot)}</td></tr>
      <tr><td>${esc(t('inv_paid'))}</td><td style="text-align:right">৳ ${fm(n(L.paid))}</td></tr>
      <tr><td><b>${esc(t('inv_due'))}</b></td><td style="text-align:right"><b>৳ ${fm(due)}</b></td></tr>
    </table>
    <div class="inv-codes">
      <div class="inv-bar">${barSrc ? `<img src="${barSrc}" alt="Barcode">` : `<small>${esc(barCodeTxt)}</small>`}</div>
      <div class="inv-qr">${qrSrc ? `<img src="${qrSrc}" alt="QR Code">` : `<small style="font-size:10px;color:#64748b">QR</small>`}<div><small style="font-size:9px;color:#475569">Scan for Invoice Info</small></div></div>
    </div>
    ${L.body ? `<div class="body" style="margin-top:16px">${L.body}</div>` : ''}`;
  } else {
    const tagBadge = (dt === 'notice' || dt === 'complaint') && L.tagType ? `<div style="text-align:center;margin:8px 0"><span style="display:inline-block;border:2px solid #1e3a8a;color:#1e3a8a;font-weight:800;padding:4px 18px;border-radius:6px;font-size:16px;text-transform:uppercase;letter-spacing:1px">${esc(L.tagType)}</span></div>` : '';
    bodyHtml = `${tagBadge}
    <div class="meta" style="margin-top:10px">
      <div>${L.docNo ? `<b>Ref / Smarak No:</b> ${esc(L.docNo)}` : '<b>Ref:</b> —'}</div>
      <div><b>${esc(t('date_label'))}:</b> ${esc(L.date)}</div>
    </div>
    ${(L.to || L.post || L.address) ? `<div style="margin-bottom:14px;line-height:1.6">
      <b>To:</b><br>
      ${L.to ? `<b>${esc(L.to)}</b><br>` : ''}
      ${L.post ? `<span>${esc(L.post)}</span><br>` : ''}
      ${L.address ? `<span>${esc(L.address)}</span>` : ''}
    </div>` : ''}
    ${L.subject ? `<p style="margin:14px 0 10px;font-size:15px"><b>Subject / বিষয়: ${esc(L.subject)}</b></p>` : ''}
    ${L.salutation ? `<p style="margin:10px 0">${esc(L.salutation)}</p>` : ''}
    <div class="body" style="margin:14px 0 24px;line-height:1.7">${L.body || ''}</div>
    ${(L.senderName || L.senderPost || L.senderExtra) ? `<div style="margin-top:24px;line-height:1.6">
      <div><b>By,</b></div>
      ${L.senderName ? `<div style="font-weight:800;font-size:15px">${esc(L.senderName)}</div>` : ''}
      ${L.senderPost ? `<div>${esc(L.senderPost)}</div>` : ''}
      ${L.senderExtra ? `<div style="color:#555;font-size:12px">${esc(L.senderExtra)}</div>` : ''}
    </div>` : ''}`;
  }

  return `${head}${bodyHtml}<div class="sigs">${(L.signers || []).map(sig).join('')}${L.extraStamp ? `<div class="sg"><div class="im"><img src="${esc(A(L.extraStamp))}" style="max-height:80px"></div></div>` : ''}</div>`;
}

const paperStyle = L => `${L.padMode === 'img' && L.padImage ? `background-image:url('${L.padImage}');` : ''}${L.padMode !== 'head' ? `padding-top:${n(L.padTop)}mm;` : ''}`;
function drawPaper() {
  const p = $('#paper');
  if (!p) return;
  p.setAttribute('style', paperStyle(LT));
  p.innerHTML = paperInner(LT);
  if ((LT.docType || 'letter') === 'invoice') {
    const txt = invQrPayload(LT);
    if (!_qrCache[txt]) {
      clearTimeout(drawPaper._qt);
      drawPaper._qt = setTimeout(() => {
        ensureQrAsync(LT).then(url => {
          if (url && $('#paper')) {
            const pNow = $('#paper');
            pNow.innerHTML = paperInner(LT);
          }
        });
      }, 180);
    }
  }
}

async function pgLetter() {
  if (!LT) LT = newDoc('letter');
  const [staff, letters, tpls] = await Promise.all([api('staff').catch(() => []), api('letters').catch(() => []), api('pad-templates').catch(() => [])]);
  LETTERS = letters; PAD_TPLS = tpls;
  const v = $('#viewIn') || $('#view'), ed = canEdit(), dt = LT.docType || 'letter';
  const catalog = (S.padProducts || []).map(p => {
    const r = p.name.toLowerCase() === 'octane' ? n(S.rates?.octSell || p.rate) : p.name.toLowerCase() === 'diesel' ? n(S.rates?.dslSell || p.rate) : p.rate;
    return { ...p, rate: r };
  });

  v.innerHTML = `<div class="tabs">${DOC_TYPES.map(([k, lb]) => `<button data-dt="${k}" class="${dt === k ? 'on' : ''}">${t(lb)}</button>`).join('')}</div>
  <div class="lt"><div class="card">
    <div class="row">
      <div><label>${t('date_label')}</label><input data-l="date" type="date" value="${esc(LT.date)}"></div>
      <div><label>${t('doc_no')}</label><input data-l="docNo" placeholder="Auto" value="${esc(LT.docNo || '')}"></div>
      <div class="fit"><button class="btn" id="nl" style="margin-top:20px">${t('letter_new')}</button></div>
    </div>

    ${dt === 'invoice' ? `
      <div class="grid g2 mt">
        <div><label>${t('inv_customer')}</label><input data-l="customerName" value="${esc(LT.customerName || '')}"></div>
        <div><label>${t('inv_phone')}</label><input data-l="customerPhone" value="${esc(LT.customerPhone || '')}"></div>
        <div><label>${t('inv_vehicle')}</label><input data-l="vehicleNo" value="${esc(LT.vehicleNo || '')}"></div>
        <div><label>${t('inv_pay_method')}</label><select data-l="paymentMethod">${PAY_METHODS.map(m => `<option ${m === LT.paymentMethod ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></div>
        <div><label>${t('inv_pay_ref')}</label><input data-l="paymentRef" value="${esc(LT.paymentRef || '')}"></div>
      </div>
      <div class="mt"><label>${t('inv_extra_info')}</label><div id="exInfo"></div><button class="btn sm" id="addEx">＋ ${t('add_info')}</button></div>
      <h4 style="margin:14px 0 6px">${t('inv_items')}</h4>
      <datalist id="catList">${catalog.map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>
      <div id="invItems"></div>
      <button class="btn sm mt" id="addIt">＋ ${t('inv_add_item')}</button>
      <div class="row mt">
        <div><label>${t('inv_discount')}</label><input data-l="discount" type="text" inputmode="decimal" data-tk="1" value="${esc(tkVal(LT.discount ?? 0))}"></div>
        <div><label>${t('inv_paid')}</label><input data-l="paid" type="text" inputmode="decimal" data-tk="1" value="${esc(tkVal(LT.paid ?? ''))}"></div>
      </div>
      <div id="invLiveSum" class="card mt" style="padding:10px 12px;background:var(--hov);font-size:12.5px"></div>
      <div class="mt"><label>${t('remarks')}</label><textarea data-l="body" style="min-height:60px">${esc(LT.body || '')}</textarea></div>
    ` : `
      <div class="row mt">
        <div><label>${t('doc_tag_type')}</label><select data-l="tagType">${TAG_TYPES.map(tg => `<option ${tg === LT.tagType ? 'selected' : ''}>${tg}</option>`).join('')}</select></div>
        <div><label>${t('salutation')}</label><input data-l="salutation" value="${esc(LT.salutation || '')}"></div>
      </div>
      <div class="mt"><label>${t('l_to')}</label><input data-l="to" placeholder="Recipient Name" value="${esc(LT.to || '')}"></div>
      <div class="grid g2 mt">
        <div><label>${t('l_post')}</label><input data-l="post" placeholder="Designation" value="${esc(LT.post || '')}"></div>
        <div><label>${t('address')}</label><input data-l="address" placeholder="Address" value="${esc(LT.address || '')}"></div>
      </div>
      <div class="mt"><label>${t('l_subject')}</label><input data-l="subject" value="${esc(LT.subject || '')}"></div>
      <div class="mt"><label>${t('l_body')}</label>
        <div class="rt-toolbar" id="rtBar" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;padding:6px 8px;background:var(--hov);border-radius:8px;border:1px solid var(--bd)">
          <button type="button" class="btn sm" data-cmd="bold" title="Bold"><b>B</b></button>
          <button type="button" class="btn sm" data-cmd="italic" title="Italic"><i>I</i></button>
          <button type="button" class="btn sm" data-cmd="underline" title="Underline"><u>U</u></button>
          <button type="button" class="btn sm" data-cmd="insertUnorderedList" title="Bullet list">• List</button>
          <button type="button" class="btn sm" data-cmd="insertOrderedList" title="Numbered list">1. List</button>
          <button type="button" class="btn sm" data-cmd="justifyLeft" title="Align left">⬅</button>
          <button type="button" class="btn sm" data-cmd="justifyCenter" title="Center">↔</button>
          <button type="button" class="btn sm" data-cmd="justifyRight" title="Align right">➡</button>
          <button type="button" class="btn sm" data-cmd="removeFormat" title="Clear format">✕</button>
        </div>
        <div id="rtBody" contenteditable="${ed ? 'true' : 'false'}" class="rt-body" style="min-height:180px;padding:12px 14px;border:1px solid var(--bd);border-radius:10px;background:var(--card);line-height:1.65;outline:none" data-l="body">${LT.body || ''}</div>
      </div>
      <h4 style="margin:16px 0 6px">Sender Info (প্রেরকের তথ্য)</h4>
      <div class="grid g2">
        <div><label>Sender Name</label><input data-l="senderName" value="${esc(LT.senderName || '')}"></div>
        <div><label>Sender Designation/Post</label><input data-l="senderPost" value="${esc(LT.senderPost || '')}"></div>
      </div>
      <div class="mt"><label>${t('sender_extra')}</label><input data-l="senderExtra" value="${esc(LT.senderExtra || '')}"></div>
    `}

    <h4 style="margin:16px 0 6px">${t('l_signers')}</h4><div id="sgs"></div><button class="btn sm mt" id="as">＋ ${t('add_signer')}</button>
    <div class="mt"><label>${t('extra_stamp')}</label><input type="file" id="xs" accept="image/*"></div>
    <h4 style="margin:16px 0 6px">${t('pad_mode')}</h4>${[['head', 'pad_head'], ['img', 'pad_img'], ['blank', 'pad_blank']].map(([k, l]) => `<label class="chk" style="margin-bottom:5px"><input type="radio" name="pm" value="${k}" ${LT.padMode === k ? 'checked' : ''}><span>${t(l)}</span></label>`).join('')}
    <div id="pmx" class="mt"></div>
    <div class="mt"><label>${t('word_file')}</label><input type="file" id="wf" accept=".doc,.docx,.pdf">${LT.wordUrl ? `<a target="_blank" rel="noopener" href="${esc(LT.wordUrl)}">${t('open_word')}</a>` : ''}</div>

    <div class="card mt" style="padding:12px;background:var(--hov)">
      <b style="font-size:12px">${t('saved_formats')}</b>
      <div class="row mt" style="gap:6px">
        <div><select id="tplSel"><option value="">— ${t('saved_formats')} —</option>${PAD_TPLS.map(p => `<option value="${p.id}">${esc(p.name)} (${esc(p.docType || 'letter')})</option>`).join('')}</select></div>
        <div class="fit"><button class="btn sm" id="loadTpl">${t('load')}</button></div>
        <div class="fit"><button class="btn sm pri" id="saveTpl">${t('save_format')}</button></div>
      </div>
    </div>

    <div class="row mt" style="gap:8px;flex-wrap:wrap">
      <div class="fit"><button class="btn" id="vw">${em('👁 ')}${lang === 'bn' ? 'ভিউ' : 'View'}</button></div>
      <div class="fit"><button class="btn pri" id="pl">${em('🖨 ')}${t('print')}</button></div>
      <div class="fit"><button class="btn" id="pd">${em('📄 ')}${t('pdf')}</button></div>
      <div class="fit"><button class="btn" id="wd">${em('⬇ ')}${t('word')}</button></div>
      ${ed ? `<div class="fit"><button class="btn pri" id="sl">${t('save_letter')}</button></div>` : ''}
    </div>
  </div>
  <div><div class="paper" id="paper"></div></div></div>

  <div class="card mt">
    <div class="row" style="margin-bottom:10px">
      <h3 style="margin:0">${t('saved_letters')}</h3>
      <div class="fit"><select id="ltFlt"><option value="all">${t('all')}</option>${DOC_TYPES.map(([k, lb]) => `<option value="${k}" ${LT_FILTER === k ? 'selected' : ''}>${t(lb)}</option>`).join('')}</select></div>
    </div>
    ${LETTERS.filter(l => LT_FILTER === 'all' || (l.docType || 'letter') === LT_FILTER).length ? `<div class="tw"><table><thead><tr><th>${t('doc_no')}</th><th>Type</th><th>${t('date_label')}</th><th>Name / To</th><th>Subject / Total</th><th></th></tr></thead><tbody>${LETTERS.filter(l => LT_FILTER === 'all' || (l.docType || 'letter') === LT_FILTER).map(l => `<tr><td><b>${esc(l.docNo || '')}</b></td><td><span class="pill">${esc(l.docType || 'letter')}</span></td><td>${esc(l.date)}</td><td>${esc(l.customerName || l.to || '')}</td><td>${l.docType === 'invoice' ? `৳ ${fm(invTotal(l))} (${esc(l.paymentMethod || 'Cash')})` : esc(l.subject || '')}</td><td><button class="btn sm" data-o="${l.id}">${t('open')}</button> ${ed ? `<button class="btn sm danger" data-x="${l.id}">${t('del')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : `<span class="muted">${t('no_letters')}</span>`}
  </div>`;

  const drawSg = () => {
    $('#sgs').innerHTML = (LT.signers || []).map((s, i) => `<div class="card" style="padding:10px;margin-bottom:8px"><div class="row"><div><select data-sg="${i}"><option value="">${t('pick_staff')}</option>${staff.map(x => `<option value="${x.id}" ${x.id === s.staffId ? 'selected' : ''}>${esc(x.name)} — ${esc(x.designation)}</option>`).join('')}</select></div><div class="fit"><button class="btn sm danger" data-rs="${i}">✕</button></div></div>
    <div class="row mt"><div><label>${t('name')}</label><input data-sf="${i}:name" value="${esc(s.name)}"></div><div><label>${t('post')}</label><input data-sf="${i}:post" value="${esc(s.post)}"></div></div>
    <div class="mt"><label>Custom Extra Line / Note</label><input data-sf="${i}:extra" value="${esc(s.extra || '')}"></div>
    <div class="row mt"><div><label>${t('upload_sign')} ${s.sign ? '✓' : ''}</label><input type="file" accept="image/*" data-su="${i}:sign"></div><div><label>${t('upload_stamp')} ${s.stamp ? '✓' : ''}</label><input type="file" accept="image/*" data-su="${i}:stamp"></div></div></div>`).join('');
    $$('[data-sg]').forEach(sel => sel.onchange = () => { const x = staff.find(z => z.id === sel.value) || {}, s = LT.signers[+sel.dataset.sg]; Object.assign(s, { staffId: x.id || '', name: x.name || '', post: x.designation || '', sign: x.signature || '', stamp: x.stamp || '' }); drawSg(); drawPaper(); });
    $$('[data-rs]').forEach(b => b.onclick = () => { LT.signers.splice(+b.dataset.rs, 1); drawSg(); drawPaper(); });
    $$('[data-sf]').forEach(i => i.oninput = () => { const [k, f] = i.dataset.sf.split(':'); LT.signers[+k][f] = i.value; drawPaper(); });
    $$('[data-su]').forEach(i => i.onchange = async () => { const [k, f] = i.dataset.su.split(':'); if (!i.files[0]) return; try { LT.signers[+k][f] = await uploadFile(i.files[0], 600); drawSg(); drawPaper(); } catch (e) { toast(e.message, 1); } });
  };
  const drawPm = () => { const b = $('#pmx'); b.innerHTML = LT.padMode === 'head' ? '' : `<div class="row"><div><label>${t('pad_top')}</label><input type="number" id="pt" value="${esc(LT.padTop)}"></div></div>${LT.padMode === 'img' ? '<div id="pi" class="mt"></div>' : ''}`; if (b.innerHTML && $('#pt')) $('#pt').oninput = e => { LT.padTop = +e.target.value; drawPaper(); }; if ($('#pi')) $('#pi').innerHTML = imgField(t('pad_upload'), LT, 'padImage', { max: 2000, onchange: drawPaper }); };
  const updateLiveSum = () => {
    const ls = $('#invLiveSum');
    if (!ls) return;
    ls.innerHTML = `<div class="row" style="justify-content:space-between;gap:10px"><span><b>${t('inv_subtotal')}:</b> ৳ ${fm(invSubtotal(LT))}</span><span><b>${t('inv_total')}:</b> ৳ ${fm(invTotal(LT))}</span><span><b>${t('inv_due')}:</b> ৳ ${fm(invDue(LT))}</span></div>`;
  };
  const drawEx = () => {
    const bx = $('#exInfo'); if (!bx) return;
    LT.extraInfo = LT.extraInfo || [];
    bx.innerHTML = LT.extraInfo.map((x, i) => `<div class="row" style="margin-bottom:6px;gap:6px">
      <div><input data-ex="${i}:k" placeholder="${t('info_label')}" value="${esc(x.k || '')}"></div>
      <div><input data-ex="${i}:v" placeholder="${t('info_value')}" value="${esc(x.v || '')}"></div>
      <div class="fit"><button type="button" class="btn sm danger" data-rex="${i}">✕</button></div>
    </div>`).join('');
    $$('[data-ex]', bx).forEach(inp => inp.oninput = () => {
      const [i, k] = inp.dataset.ex.split(':');
      LT.extraInfo[+i][k] = inp.value;
      drawPaper();
    });
    $$('[data-rex]', bx).forEach(b => b.onclick = () => {
      LT.extraInfo.splice(+b.dataset.rex, 1);
      drawEx(); drawPaper();
    });
  };
  const drawInv = () => {
    const bx = $('#invItems'); if (!bx) return;
    LT.items = LT.items || [];
    const cats = ['Fuel', 'Mobil', 'Motor Parts', 'Car Wash', 'Other'];
    bx.innerHTML = LT.items.map((it, i) => `<div class="card" style="padding:8px;margin-bottom:8px;background:var(--hov)">
      <div class="row" style="gap:6px;align-items:flex-end">
        <div style="flex:2 1 150px"><label style="margin:0 0 2px">${t('inv_item_name')}</label><input list="catList" data-it="${i}:name" value="${esc(it.name || '')}" placeholder="Octane / Mobil / Service"></div>
        <div style="flex:1 1 100px"><label style="margin:0 0 2px">${t('inv_cat')}</label><select data-it="${i}:category">${cats.map(c => `<option ${c === it.category ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div class="fit"><button type="button" class="btn sm danger" data-rit="${i}" style="margin-bottom:2px">✕</button></div>
      </div>
      <div class="row mt" style="gap:6px;margin-top:6px">
        <div><label style="margin:0 0 2px">${t('inv_qty')}</label><input type="number" step="any" data-it="${i}:qty" value="${esc(it.qty ?? '')}"></div>
        <div><label style="margin:0 0 2px">${t('inv_unit')}</label><input data-it="${i}:unit" value="${esc(it.unit || 'Ltr')}"></div>
        <div><label style="margin:0 0 2px">${t('inv_rate')}</label><input type="number" step="any" data-it="${i}:rate" value="${esc(it.rate ?? '')}"></div>
        <div class="fit" style="min-width:95px;text-align:right;padding-bottom:6px"><small class="muted" style="display:block">${t('inv_amount')}</small><b data-itamt="${i}">৳ ${fm(n(it.qty) * n(it.rate))}</b></div>
      </div>
    </div>`).join('');
    updateLiveSum();
    $$('[data-it]', bx).forEach(inp => inp.oninput = () => {
      const [idxStr, k] = inp.dataset.it.split(':'), idx = +idxStr;
      LT.items[idx][k] = inp.type === 'number' ? (inp.value === '' ? '' : +inp.value) : inp.value;
      if (k === 'name') {
        const match = catalog.find(p => p.name.toLowerCase() === inp.value.trim().toLowerCase());
        if (match) {
          LT.items[idx].category = match.category || LT.items[idx].category;
          LT.items[idx].unit = match.unit || LT.items[idx].unit;
          LT.items[idx].rate = match.rate;
          const catEl = $(`[data-it="${idx}:category"]`, bx), unitEl = $(`[data-it="${idx}:unit"]`, bx), rateEl = $(`[data-it="${idx}:rate"]`, bx);
          if (catEl) catEl.value = LT.items[idx].category;
          if (unitEl) unitEl.value = LT.items[idx].unit;
          if (rateEl) rateEl.value = LT.items[idx].rate;
        }
      }
      const amtEl = $(`[data-itamt="${idx}"]`, bx);
      if (amtEl) amtEl.textContent = '৳ ' + fm(n(LT.items[idx].qty) * n(LT.items[idx].rate));
      updateLiveSum();
      drawPaper();
    });
    $$('[data-rit]', bx).forEach(b => b.onclick = () => {
      LT.items.splice(+b.dataset.rit, 1);
      drawInv(); drawPaper();
    });
  };
  const addExBtn = $('#addEx');
  if (addExBtn) addExBtn.onclick = () => { (LT.extraInfo = LT.extraInfo || []).push({ k: '', v: '' }); drawEx(); };
  const addItBtn = $('#addIt');
  if (addItBtn) addItBtn.onclick = () => { (LT.items = LT.items || []).push({ name: '', category: 'Fuel', qty: 1, unit: 'Ltr', rate: '' }); drawInv(); drawPaper(); };

  drawEx(); drawInv(); drawSg(); drawPm(); drawPaper();

  $$('[data-dt]').forEach(b => b.onclick = () => { LT.docType = b.dataset.dt; pgLetter(); });
  $$('[data-l]').forEach(i => {
    if (i.id === 'rtBody') {
      i.oninput = () => { LT.body = i.innerHTML; drawPaper(); };
      return;
    }
    i.oninput = () => { LT[i.dataset.l] = i.dataset.tk ? parseTk(i.value) : i.type === 'number' ? (i.value === '' ? '' : +i.value) : i.value; updateLiveSum(); drawPaper(); };
  });

  const rtBar = $('#rtBar');
  if (rtBar) {
    $$('[data-cmd]', rtBar).forEach(b => b.onclick = e => {
      e.preventDefault();
      document.execCommand(b.dataset.cmd, false, null);
      const rb = $('#rtBody'); if (rb) { LT.body = rb.innerHTML; drawPaper(); rb.focus(); }
    });
  }
  $$('[name=pm]').forEach(r => r.onchange = () => { LT.padMode = r.value; drawPm(); drawPaper(); });
  $('#as').onclick = () => { (LT.signers = LT.signers || []).push({ staffId: '', name: '', post: '', extra: '', sign: '', stamp: '' }); drawSg(); };
  $('#xs').onchange = async e => { if (e.target.files[0]) { try { LT.extraStamp = await uploadFile(e.target.files[0], 600); drawPaper(); toast(t('saved_ok')); } catch (er) { toast(er.message, 1); } } };
  $('#wf').onchange = async e => { if (e.target.files[0]) { try { LT.wordUrl = await uploadFile(e.target.files[0]); toast(t('saved_ok')); pgLetter(); } catch (er) { toast(er.message, 1); } } };
  $('#nl').onclick = () => { LT = newDoc(LT.docType || 'letter'); pgLetter(); };
  $('#pl').onclick = async () => { await ensureQrAsync(LT); printLetter(); };
  const vw = $('#vw'); if (vw) vw.onclick = async () => {
    await ensureQrAsync(LT);
    const html = `<div class="paper" style="${paperStyle(LT)}">${paperInner(LT)}</div>`;
    modal(`<div class="mh"><h3>${lang === 'bn' ? 'ডকুমেন্ট ভিউ' : 'Document View'}</h3><button class="btn sm" id="vc">✕</button></div><div style="max-height:70vh;overflow:auto;padding:8px;background:#f8fafc;border-radius:8px">${html}</div>`, true);
    $('#vc').onclick = closeModal;
  };
  const pd = $('#pd'); if (pd) pd.onclick = async () => { await ensureQrAsync(LT); letterPdf(); };
  $('#wd').onclick = async () => {
    await ensureQrAsync(LT);
    const h = `<html><head><meta charset="utf-8"><title>${esc(LT.docType || 'Document')}</title></head><body style="font-family:'Times New Roman',serif;font-size:14pt;line-height:1.5">${paperInner(LT, true).replace(/class="body"/, 'style="white-space:pre-wrap"')}</body></html>`;
    triggerBlobDownload(new Blob(['\ufeff', h], { type: 'application/msword' }), `${LT.docNo || LT.docType || 'Document'}.doc`);
  };
  $('#saveTpl').onclick = () => {
    const m = modal(`<div class="mh"><h3>${t('save_format')}</h3><button class="btn sm" id="tc">✕</button></div><label>${t('format_name')}</label><input id="tn" placeholder="e.g. Standard Notice Pad"><div class="row mt" style="justify-content:flex-end"><button class="btn pri fit" id="ts">${t('save')}</button></div>`);
    $('#tc').onclick = closeModal;
    $('#ts').onclick = async () => {
      const name = $('#tn').value.trim(); if (!name) return toast(t('format_name'), 1);
      await api('pad-templates', { method: 'POST', body: { name, docType: LT.docType, tagType: LT.tagType, padMode: LT.padMode, padImage: LT.padImage, padTop: LT.padTop, subject: LT.subject, salutation: LT.salutation, body: LT.body, senderName: LT.senderName, senderPost: LT.senderPost, senderExtra: LT.senderExtra, signers: LT.signers, extraStamp: LT.extraStamp } });
      closeModal(); toast(t('saved_ok')); pgLetter();
    };
  };
  $('#loadTpl').onclick = () => {
    const tp = PAD_TPLS.find(x => x.id === $('#tplSel').value); if (!tp) return;
    Object.assign(LT, { docType: tp.docType || LT.docType, tagType: tp.tagType || LT.tagType, padMode: tp.padMode || 'head', padImage: tp.padImage || '', padTop: tp.padTop ?? 45, subject: tp.subject || LT.subject, salutation: tp.salutation || LT.salutation, body: tp.body || LT.body, senderName: tp.senderName || LT.senderName, senderPost: tp.senderPost || LT.senderPost, senderExtra: tp.senderExtra || LT.senderExtra, signers: JSON.parse(JSON.stringify(tp.signers || [])), extraStamp: tp.extraStamp || '' });
    pgLetter(); toast(t('saved_ok'));
  };
  const sl = $('#sl'); if (sl) sl.onclick = async () => { try { const r = await api('letters', { method: 'POST', body: LT }); LT.id = r.id; LT.docNo = r.docNo; toast(t('saved_ok')); pgLetter(); } catch (e) { toast(e.message, 1); } };
  $('#ltFlt').onchange = e => { LT_FILTER = e.target.value; pgLetter(); };
  $$('[data-o]').forEach(b => b.onclick = () => { LT = { ...newDoc(), ...JSON.parse(JSON.stringify(LETTERS.find(l => l.id === b.dataset.o))) }; pgLetter(); window.scrollTo(0, 0); });
  $$('[data-x]').forEach(b => b.onclick = async () => { if (await uiConfirm(t('confirm_del'))) { await api('letters/' + b.dataset.x, { method: 'DELETE' }); if (LT.id === b.dataset.x) LT = newDoc(); pgLetter(); } });
}

/* ===== SETTINGS & MASTER SETTINGS ===== */
let MAIL_FOLDER = 'inbox', MAIL_SEL = null, MAIL_Q = '', MAIL_TAB = 'box';
let SETTAB = 'general';
async function saveSettings(part) { try { S = { ...S, ...(await api('settings', { method: 'PUT', body: part })) }; applyTheme(); toast(t('saved_ok')); } catch (e) { toast(e.message, 1); } }
async function pgSettings() {
  const v = $('#viewIn') || $('#view');
  if (!isAdmin()) { v.innerHTML = `<div class="card bad">${t('admin_only')}</div>`; return; }
  const tabs = ['general', 'home', 'brand', 'theme', 'excel', 'master'];
  const tt = { general: 'set_general', home: 'set_home', brand: 'set_brand', theme: 'set_theme', excel: 'set_excel', export: 'set_export', master: 'set_master' };
  v.innerHTML = `<div class="set-top">
    <div class="tabs" style="margin:0">${tabs.map(k => `<button data-st="${k}" class="${SETTAB === k ? 'on' : ''}">${t(tt[k])}</button>`).join('')}</div>
    <div class="set-backup">
      <button type="button" class="btn sm pri" id="dlUpdateZip">⬇ Update ZIP (GitHub)</button>
      <button type="button" class="btn sm" id="dlZip">⬇ Full Site ZIP</button>
      <button type="button" class="btn sm" id="dlDb">⬇ Database (JSON)</button>
      <input type="date" id="dayPick" value="${todayStr()}" style="width:auto">
      <button type="button" class="btn sm" id="dlDay">⬇ Daily data</button>
    </div>
  </div><div class="card" id="sb"></div>`;
  $('#dlUpdateZip').onclick = async () => {
    try { await downloadFile('/api/download-update-zip', 'csd-fs-github-update.zip'); } catch (e) { toast(e.message, 1); }
  };
  $('#dlZip').onclick = async () => {
    try { await downloadFile('/api/download-zip', 'csd-fs-full-site.zip'); } catch (e) { toast(e.message, 1); }
  };
  $('#dlDb').onclick = async () => { try { await downloadFile('/api/download-db', 'csd-fs-database.json'); } catch (e) { toast(e.message, 1); } };
  $('#dlDay').onclick = async () => { const d = $('#dayPick').value; if (!d) return toast(lang === 'bn' ? 'তারিখ বাছাই করুন' : 'Pick a date', 1); try { await downloadFile('/api/day-export?date=' + encodeURIComponent(d), `csd-fs-daily-${d}.json`); } catch (e) { toast(e.message, 1); } };
  $$('[data-st]').forEach(b => b.onclick = () => { SETTAB = b.dataset.st; pgSettings(); });
  const sb = $('#sb'), inp = (lab, id, val, type = 'text') => `<div><label>${t(lab)}</label><input id="${id}" type="${type}" value="${esc(val ?? '')}"></div>`, saveBtn = `<div class="mt"><button class="btn pri" id="ss">${t('save')}</button></div>`;

  if (SETTAB === 'general') {
    const R = S.rates || {};
    sb.innerHTML = `<div class="grid g2">
      ${inp('company', 'g_company', S.company)}${inp('title', 'g_title', S.title)}
      ${inp('parent_org', 'g_porg', S.parentOrg)}${inp('parent_sub', 'g_psub', S.parentSub)}
      ${inp('address', 'g_address', S.address)}${inp('manager_mobile', 'g_mph', S.managerPhone)}
      ${inp('phone2', 'g_phone', S.phone)}${inp('email', 'g_email', S.email)}
      ${inp('head_office_addr', 'g_hoaddr', S.headOfficeAddress)}${inp('head_office_phone', 'g_hoph', S.headOfficePhone)}
      ${inp('head_office_email', 'g_hoem', S.headOfficeEmail)}${inp('map_url', 'g_map', S.mapUrl)}
      ${inp('open_hours', 'g_hrs', S.openHours)}${inp('domain', 'g_domain', S.domain)}
      ${inp('developer', 'g_dev', S.developer)}
    </div>
    <div class="grid g3 mt">
      <div><label>Facebook URL</label><input id="g_fb" value="${esc(S.facebookUrl || '')}"></div>
      <div><label>Instagram URL</label><input id="g_ig" value="${esc(S.instagramUrl || '')}"></div>
      <div><label>LinkedIn URL</label><input id="g_li" value="${esc(S.linkedinUrl || '')}"></div>
    </div>
    <h4 style="margin:18px 0 8px">${t('def_rates')}</h4><div class="grid g3">${inp('oct_sell', 'r1', R.octSell, 'number')}${inp('dsl_sell', 'r2', R.dslSell, 'number')}${inp('oct_buy', 'r3', R.octBuy, 'number')}${inp('dsl_buy', 'r4', R.dslBuy, 'number')}</div>${saveBtn}`;
    $('#ss').onclick = () => saveSettings({
      company: $('#g_company').value, title: $('#g_title').value, parentOrg: $('#g_porg').value, parentSub: $('#g_psub').value,
      address: $('#g_address').value, managerPhone: $('#g_mph').value, phone: $('#g_phone').value, email: $('#g_email').value,
      headOfficeAddress: $('#g_hoaddr').value, headOfficePhone: $('#g_hoph').value, headOfficeEmail: $('#g_hoem').value, mapUrl: $('#g_map').value,
      openHours: $('#g_hrs').value, domain: $('#g_domain').value, developer: $('#g_dev').value,
      facebookUrl: $('#g_fb').value, instagramUrl: $('#g_ig').value, linkedinUrl: $('#g_li').value,
      rates: { octSell: +$('#r1').value, dslSell: +$('#r2').value, octBuy: +$('#r3').value, dslBuy: +$('#r4').value }
    }).then(render);
  } else if (SETTAB === 'home') {
    const svcs = JSON.parse(JSON.stringify(S.homeServices || []));
    const prods = JSON.parse(JSON.stringify(S.padProducts || []));
    sb.innerHTML = `<div class="grid g2">
      <div><label>Hero Title (EN)</label><input id="h_te" value="${esc(S.heroTitle || '')}"></div>
      <div><label>Hero Title (বাংলা)</label><input id="h_tb" value="${esc(S.heroTitleBn || '')}"></div>
      <div><label>Hero Subtitle (EN)</label><input id="h_se" value="${esc(S.heroSubtitle || '')}"></div>
      <div><label>Hero Subtitle (বাংলা)</label><input id="h_sb" value="${esc(S.heroSubtitleBn || '')}"></div>
      <div><label>About Text (EN)</label><textarea id="h_ae" style="min-height:70px">${esc(S.aboutText || '')}</textarea></div>
      <div><label>About Text (বাংলা)</label><textarea id="h_ab" style="min-height:70px">${esc(S.aboutTextBn || '')}</textarea></div>
    </div>
    <label class="chk mt"><input type="checkbox" id="h_rt" ${S.showRatesOnHome !== false ? 'checked' : ''}><span>${t('show_rates_home')}</span></label>
    <h4 style="margin:18px 0 8px">${t('our_services')}</h4>
    <div id="svList"></div><button class="btn sm" id="addSv">＋ ${t('add_service')}</button>
    <h4 style="margin:20px 0 8px">${t('inv_items')} (Quick Catalog)</h4>
    <div id="prList"></div><button class="btn sm" id="addPr">＋ ${t('inv_add_item')}</button>
    ${saveBtn}`;
    const drawSv = () => {
      $('#svList').innerHTML = svcs.map((x, i) => `<div class="card" style="padding:12px;margin-bottom:10px">
        <div class="row">
          <div><label>${t('svc_title_en')}</label><input data-sv="${i}:title" value="${esc(x.title)}"></div>
          <div><label>${t('svc_title_bn')}</label><input data-sv="${i}:titleBn" value="${esc(x.titleBn || '')}"></div>
          <div style="max-width:90px"><label>${t('svc_icon')}</label><input data-sv="${i}:icon" value="${esc(x.icon || '⛽')}"></div>
          <label class="chk fit"><input type="checkbox" data-sv="${i}:active" ${x.active !== false ? 'checked' : ''}><span>${t('svc_active')}</span></label>
          <div class="fit"><button class="btn sm danger" data-dsv="${i}">✕</button></div>
        </div>
        <div class="row mt">
          <div><label>${t('svc_desc_en')}</label><input data-sv="${i}:desc" value="${esc(x.desc || '')}"></div>
          <div><label>${t('svc_desc_bn')}</label><input data-sv="${i}:descBn" value="${esc(x.descBn || '')}"></div>
        </div>
        <div class="mt" style="max-width:340px">${imgField('Service Image', x, 'image', { max: 900 })}</div>
      </div>`).join('');
      $$('[data-sv]').forEach(inp => inp.oninput = () => { const [i, k] = inp.dataset.sv.split(':'); svcs[+i][k] = inp.type === 'checkbox' ? inp.checked : inp.value; });
      $$('[data-dsv]').forEach(b => b.onclick = () => { svcs.splice(+b.dataset.dsv, 1); drawSv(); });
    };
    const drawPr = () => {
      $('#prList').innerHTML = prods.map((p, i) => `<div class="row" style="margin-bottom:6px">
        <div><input data-pr="${i}:name" placeholder="${t('inv_item_name')}" value="${esc(p.name)}"></div>
        <div><select data-pr="${i}:category">${['Fuel', 'Mobil', 'Motor Parts', 'Car Wash', 'Other'].map(c => `<option ${c === p.category ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div><input data-pr="${i}:unit" placeholder="${t('inv_unit')}" value="${esc(p.unit || 'Pcs')}"></div>
        <div><input type="number" step="any" data-pr="${i}:rate" placeholder="${t('inv_rate')}" value="${esc(p.rate)}"></div>
        <div class="fit"><button class="btn sm danger" data-dpr="${i}">✕</button></div>
      </div>`).join('');
      $$('[data-pr]').forEach(inp => inp.oninput = () => { const [i, k] = inp.dataset.pr.split(':'); prods[+i][k] = inp.type === 'number' ? +inp.value : inp.value; });
      $$('[data-dpr]').forEach(b => b.onclick = () => { prods.splice(+b.dataset.dpr, 1); drawPr(); });
    };
    drawSv(); drawPr();
    $('#addSv').onclick = () => { svcs.push({ id: 'svc' + Date.now(), title: 'New Service', titleBn: '', desc: '', descBn: '', image: '', icon: '⛽', active: true }); drawSv(); };
    $('#addPr').onclick = () => { prods.push({ id: 'pp' + Date.now(), name: '', category: 'Motor Parts', unit: 'Pcs', rate: 0 }); drawPr(); };
    $('#ss').onclick = () => saveSettings({
      heroTitle: $('#h_te').value, heroTitleBn: $('#h_tb').value, heroSubtitle: $('#h_se').value, heroSubtitleBn: $('#h_sb').value,
      aboutText: $('#h_ae').value, aboutTextBn: $('#h_ab').value, showRatesOnHome: $('#h_rt').checked,
      homeServices: svcs, padProducts: prods.filter(p => p.name.trim())
    });
  } else if (SETTAB === 'brand') {
    const B = { logo: S.logo, parentLogo: S.parentLogo, favicon: S.favicon, heroBg: S.heroBg, loginBg: S.loginBg, padImage: S.padImage };
    sb.innerHTML = `<div class="grid g3">
      ${imgField(t('logo'), B, 'logo', { max: 600 })}
      ${imgField(t('parent_logo'), B, 'parentLogo', { max: 600 })}
      ${imgField(t('favicon'), B, 'favicon', { max: 256 })}
      ${imgField(t('hero_bg'), B, 'heroBg', { max: 2200 })}
      ${imgField(t('login_bg'), B, 'loginBg', { max: 2200 })}
      ${imgField(t('pad_default'), B, 'padImage', { max: 2000 })}
    </div>${saveBtn}`;
    $('#ss').onclick = () => saveSettings(B).then(render);
  } else if (SETTAB === 'theme') {
    sb.innerHTML = `<div class="grid g3"><div><label>${t('default_mode')}</label><select id="t_m">${['light', 'dark', 'white'].map(m => `<option value="${m}" ${(S.theme || 'light') === m ? 'selected' : ''}>${t(m)}</option>`).join('')}</select></div>
    <div><label>${t('default_lang')}</label><select id="t_l"><option value="bn" ${S.lang !== 'en' ? 'selected' : ''}>বাংলা</option><option value="en" ${S.lang === 'en' ? 'selected' : ''}>English</option></select></div></div>
    <div class="grid g3 mt"><div><label>${t('c_primary')}</label><input type="color" id="t_p" value="${esc(S.primary || '#0f5132')}"></div><div><label>${t('c_accent')}</label><input type="color" id="t_a" value="${esc(S.accent || '#1d4ed8')}"></div><div><label>${t('c_side')}</label><input type="color" id="t_s" value="${esc(S.sidebar || '#0f172a')}"></div></div>
    <label class="chk mt"><input type="checkbox" id="t_em" ${S.showEmojis !== false ? 'checked' : ''}><span>${t('show_emojis')}</span></label>
    <div class="mt"><label>${t('staff_roles')}</label><input id="t_r" value="${esc((S.staffRoles || []).join(', '))}"></div>${saveBtn}`;
    ['t_p:primary', 't_a:accent', 't_s:sidebar'].forEach(x => { const [id, k] = x.split(':'); $('#' + id).oninput = e => { S[k] = e.target.value; applyTheme(); }; });
    $('#ss').onclick = () => saveSettings({ theme: $('#t_m').value, lang: $('#t_l').value, primary: $('#t_p').value, accent: $('#t_a').value, sidebar: $('#t_s').value, showEmojis: $('#t_em').checked, staffRoles: $('#t_r').value.split(',').map(x => x.trim()).filter(Boolean) }).then(render);
  } else if (SETTAB === 'excel') {
    renderExcelSoftwareImporter(sb, async (newSheets, importMonth, sheetRowsMap) => {
      const customSheets = JSON.parse(JSON.stringify(S.customSheets || []));
      const added = [];
      newSheets.forEach(ns => {
        const idx = customSheets.findIndex(x => x.id === ns.id);
        if (idx >= 0) customSheets[idx] = ns;
        else customSheets.push(ns);
        added.push(ns);
      });
      await saveSettings({ customSheets });
      if (importMonth && sheetRowsMap && Object.keys(sheetRowsMap).length) {
        const mData = await api('month/' + importMonth);
        mData.customSheets = mData.customSheets || {};
        Object.entries(sheetRowsMap).forEach(([cid, rws]) => { mData.customSheets[cid] = rws; });
        await api('month/' + importMonth, { method: 'PUT', body: mData });
        if (MD && MDym === importMonth) {
          MD.customSheets = MD.customSheets || {};
          Object.entries(sheetRowsMap).forEach(([cid, rws]) => { MD.customSheets[cid] = rws; });
        }
        YM = importMonth;
      }
      render();
      const first = added[0];
      if (first) {
        if (first.placement === 'menu') location.hash = '#/cs/' + first.id;
        else { RP.tab = 'custom_' + first.id; polOpen = true; location.hash = '#/reports/custom_' + first.id; }
      }
    });
  } else if (SETTAB === 'master') settingsMaster(sb, saveBtn);
}
function settingsMaster(sb, saveBtn) {
  const hid = new Set(S.menuHidden || []), rm = S.roleMenus || {};
  const cols = JSON.parse(JSON.stringify(S.customCols || []));
  const sheetNames = JSON.parse(JSON.stringify(S.sheetNames || {}));
  const sheetColNames = JSON.parse(JSON.stringify(S.sheetColNames || {}));
  const customSheets = JSON.parse(JSON.stringify(S.customSheets || []));
  const lbl = S.menuLabels || {};
  const labelRows = [
    ...MENUS.filter(m => m[0] !== 'dashboard').map(m => `<div class="row" style="margin-bottom:8px;align-items:center"><div class="fit" style="min-width:170px"><b>${t(m[2])}</b></div><div><input data-ml="${m[0]}" placeholder="${t(m[2])}" value="${esc(lbl[m[0]] || '')}"></div></div>`),
    ...customSheets.map(cs => {
      const k = 'cs_' + cs.id;
      const def = (lang === 'bn' && cs.nameBn) ? cs.nameBn : cs.name;
      return `<div class="row" style="margin-bottom:8px;align-items:center"><div class="fit" style="min-width:170px"><b>${esc(def)}</b> <span class="pill">Excel</span></div><div><input data-ml="${esc(k)}" placeholder="${esc(def)}" value="${esc(lbl[k] || '')}"></div></div>`;
    })
  ].join('');
  const ref = Calc.ORDER.map(k => {
    const h = Calc.getHeads(k, S);
    return `<tr><td><b>${esc(Calc.getTitle(k, S, lang))}</b> <span class="pill">${k}</span></td><td style="white-space:normal">${h.map((x, i) => `<b>${colLetter(i + 1)}</b>=${esc(x)}`).join(' · ')}</td></tr>`;
  }).join('');

  const matrixRows = [
    ...MENUS.map(m => {
      const k = m[0];
      const isVisible = !hid.has(k);
      const reqRole = rm[k] || (k === 'settings' ? 'admin' : (['purchase', 'audit', 'motorparts', 'cheque', 'salary', 'staff', 'letter'].includes(k) ? 'moderator' : 'view'));
      return `<tr>
        <td><b>${t(m[2])}</b></td>
        <td><label class="chk"><input type="checkbox" data-hm="${k}" ${isVisible ? 'checked' : ''}><span>${isVisible ? 'Visible' : 'Hidden'}</span></label></td>
        <td><select data-rmk="${k}">
          <option value="admin" ${reqRole === 'admin' ? 'selected' : ''}>Admin Only</option>
          <option value="moderator" ${reqRole === 'moderator' ? 'selected' : ''}>Admin & Moderator</option>
          <option value="view" ${reqRole === 'view' ? 'selected' : ''}>All (Admin, Moderator, Viewer)</option>
        </select></td>
      </tr>`;
    }),
    ...customSheets.map(cs => {
      const k = 'cs_' + cs.id;
      const isVisible = !hid.has(k) && cs.active !== false;
      const reqRole = rm[k] || cs.minRole || 'view';
      return `<tr>
        <td><b>${esc((lang === 'bn' && cs.nameBn) ? cs.nameBn : cs.name)}</b> <span class="pill">${esc(cs.placement || 'pol')}</span></td>
        <td><label class="chk"><input type="checkbox" data-hm="${esc(k)}" ${isVisible ? 'checked' : ''}><span>${isVisible ? 'Visible' : 'Hidden'}</span></label></td>
        <td><select data-rmk="${esc(k)}">
          <option value="admin" ${reqRole === 'admin' ? 'selected' : ''}>Admin Only</option>
          <option value="moderator" ${reqRole === 'moderator' ? 'selected' : ''}>Admin & Moderator</option>
          <option value="view" ${reqRole === 'view' ? 'selected' : ''}>All (Admin, Moderator, Viewer)</option>
        </select></td>
      </tr>`;
    })
  ].join('');

  sb.innerHTML = `<div class="set-sec">
    <h4>${t('role_matrix') || 'Menu Access & Role Matrix'}</h4>
    <div class="tw"><table><thead><tr><th>Menu Item</th><th>Show / Hide</th><th>Minimum Required Role</th></tr></thead><tbody>${matrixRows}</tbody></table></div>
  </div>
  <div class="set-sec">
    <h4>${t('set_menu_names') || 'Sidebar Menu Names'}</h4>
    <p class="muted" style="margin-top:0">${t('menu_names_hint') || 'Change the name shown in the sidebar. Leave blank for the default.'}</p>
    <div class="grid g2">${labelRows}</div>
  </div>
  <div class="set-sec">
    <h4>${lang === 'bn' ? 'POL State শিট ও কলামের নাম এডিট' : 'POL State Sheet Names & Column Letters Editor'}</h4>
    <p class="muted" style="margin-top:0">${lang === 'bn' ? 'যেকোনো শিটের নাম ও প্রতিটি কলামের (A, B, C...) নাম নিজের মতো বদলাতে পারেন; প্রিন্ট ও Excel-এও আপডেট হবে।' : 'Customize any POL State sheet title and individual column letter headers (A, B, C...). Changes reflect in UI, Print, PDF, and Excel exports.'}</p>
    <div id="scEditor"></div>
  </div>
  <div class="set-sec">
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px">
      <h4 style="margin:0">${lang === 'bn' ? 'কাস্টম Excel / POL ও Menubar সফটওয়্যার বিল্ডার' : 'Custom Excel, POL State & Menubar Software Builder'}</h4>
      <button type="button" class="btn sm pri" id="goExcelImp">＋ ${lang === 'bn' ? 'Excel আপলোড করে সফটওয়্যার বানান' : 'Add an Excel File'}</button>
    </div>
    <p class="muted" style="margin-top:0">${lang === 'bn' ? 'যেকোনো শিট POL State বা সরাসরি Sidebar Menubar-এ নতুন সফটওয়্যার হিসেবে যুক্ত ও নিয়ন্ত্রণ করুন।' : 'Design or manage custom modules. Set Placement to POL State, Sidebar Menubar, or Both, then click Save & Open.'}</p>
    <div id="csBuilder"></div>
  </div>
  <div class="set-sec">
    <h4>${t('custom_cols')}</h4>
    <p class="muted" style="margin-top:0">${t('formula_hint')}</p>
    <div id="cc"></div><button class="btn sm" id="ac">＋ ${t('add_col')}</button>
    <details class="mt"><summary>${t('col_ref')}</summary><div class="tw mt"><table><tbody>${ref}</tbody></table></div></details>
  </div>${saveBtn}`;

  const goExcel = $('#goExcelImp', sb);
  if (goExcel) goExcel.onclick = () => { SETTAB = 'excel'; pgSettings(); };

  renderSheetColEditor($('#scEditor'), sheetNames, sheetColNames);
  renderCustomSheetBuilder($('#csBuilder'), customSheets, async cs => {
    cs.active = true;
    await saveSettings({ sheetNames, sheetColNames, customSheets });
    render();
    if (cs.placement === 'menu') {
      location.hash = '#/cs/' + cs.id;
    } else {
      RP.tab = 'custom_' + cs.id;
      polOpen = true;
      location.hash = '#/reports/custom_' + cs.id;
    }
  });

  const sync = () => { $$('.cr').forEach((r, i) => { const o = cols[i]; $$('[data-f]', r).forEach(x => o[x.dataset.f] = x.type === 'checkbox' ? x.checked : x.value); }); };
  const draw = () => {
    $('#cc').innerHTML = cols.map((c, i) => `<div class="row cr" style="margin-bottom:8px"><div class="fit"><select data-f="sheet">${['p', 'a', 'm', 'f'].map(k => `<option value="${k}" ${c.sheet === k ? 'selected' : ''}>${esc(Calc.getTitle(k, S, lang))}</option>`).join('')}</select></div><div><input data-f="title" placeholder="${t('col_title')}" value="${esc(c.title)}"></div><div style="flex:2 1 240px"><input data-f="formula" placeholder="${t('formula')}" value="${esc(c.formula)}"></div><label class="chk fit"><input type="checkbox" data-f="total" ${c.total ? 'checked' : ''}><span>${t('with_total')}</span></label><div class="fit"><button class="btn sm danger" data-dc="${i}">✕</button></div></div>`).join('');
    $$('[data-dc]').forEach(b => b.onclick = () => { sync(); cols.splice(+b.dataset.dc, 1); draw(); });
  }; draw();
  $('#ac').onclick = () => { sync(); cols.push({ sheet: 'a', title: '', formula: '', total: true }); draw(); };
  $('#ss').onclick = () => {
    sync();
    const newHidden = $$('[data-hm]').filter(x => !x.checked).map(x => x.dataset.hm);
    const newRoleMap = {};
    $$('[data-rmk]').forEach(sel => newRoleMap[sel.dataset.rmk] = sel.value);
    customSheets.forEach(cs => { if (newRoleMap['cs_' + cs.id]) cs.minRole = newRoleMap['cs_' + cs.id]; });
    const menuLabels = {};
    $$('[data-ml]').forEach(x => { if (x.value.trim()) menuLabels[x.dataset.ml] = x.value.trim(); });
    saveSettings({ menuHidden: newHidden, roleMenus: newRoleMap, menuLabels, sheetNames, sheetColNames, customSheets, customCols: cols.filter(c => c.formula.trim()) }).then(render);
  };
}
async function settingsUsers(sb) {
  const us = await api('users'), roles = ['admin', 'moderator', 'accountant', 'view', 'ithead', 'management', 'staff', 'customer'];
  sb.innerHTML = `<div class="tw"><table><thead><tr><th>${t('name')}</th><th>${t('username')}</th><th>${t('email')}</th><th>${t('role')}</th><th>${t('approved')}</th><th></th></tr></thead><tbody>${us.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.username)}</td><td>${esc(u.email)}</td><td><select data-ur="${u.id}">${roles.map(r => `<option ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}</select></td><td>${u.approved ? '✓' : `<button class="btn sm pri" data-ua="${u.id}">${t('approve')}</button>`}</td><td>${u.id !== ME.id ? `<button class="btn sm danger" data-ud="${u.id}">${t('del')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  $$('[data-ur]').forEach(s => s.onchange = async () => { try { await api('users/' + s.dataset.ur, { method: 'PUT', body: { role: s.value } }); toast(t('saved_ok')); } catch (e) { toast(e.message, 1); settingsUsers(sb); } });
  $$('[data-ua]').forEach(b => b.onclick = async () => { await api('users/' + b.dataset.ua + '/approve', { method: 'POST', body: {} }); settingsUsers(sb); });
  $$('[data-ud]').forEach(b => b.onclick = async () => { if (await uiConfirm(t('confirm_del'))) { await api('users/' + b.dataset.ud, { method: 'DELETE' }); settingsUsers(sb); } });
}

boot();
