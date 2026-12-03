'use strict';
/* ===========================================================================
   bn.js — "Full Bangla mode"
   When the app language is Bangla, every visible English word / number on the
   page is shown in Bangla:
     • digits 0-9            -> ০-৯
     • month / day names      -> জানুয়ারি ... , শনিবার ...
     • common domain words    -> dictionary (Manager -> ম্যানেজার, Octane -> অকটেন ...)
     • person / place names   -> built-in phonetic transliteration (Karim -> কারিম)
     • <input type=month|date> -> Bangla text overlay (browsers cannot localise these)
   Emails, URLs, codes (CSD-FS-A1), text typed inside inputs and anything marked
   data-nobn are never touched.  Switching back to English re-renders the page.
   =========================================================================== */
(function () {
  const isBn = () => typeof lang !== 'undefined' && lang === 'bn';
  const BD = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const digits = s => s.replace(/[0-9]/g, d => BD[+d]);

  const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const MON_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const MON_SH = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec'];
  const MON_SH_BN = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];

  /* ---------- dictionary (lower-case key -> Bangla) ---------- */
  const D = {
    // phrases first (longest match wins)
    'head of filling station': 'ফিলিং স্টেশন প্রধান', 'managing director': 'ব্যবস্থাপনা পরিচালক', 'deputy managing director': 'উপ-ব্যবস্থাপনা পরিচালক',
    'canteen stores department': 'ক্যান্টিন স্টোরস ডিপার্টমেন্ট', 'ministry of defence': 'প্রতিরক্ষা মন্ত্রণালয়', 'under the ministry of defence': 'প্রতিরক্ষা মন্ত্রণালয়ের অধীন',
    'filling station': 'ফিলিং স্টেশন', 'motor parts': 'মোটর পার্টস', 'car wash': 'কার ওয়াশ', 'dhaka cantonment': 'ঢাকা সেনানিবাস', 'chief financial officer': 'প্রধান অর্থ কর্মকর্তা',
    'csd bangladesh': 'সিএসডি বাংলাদেশ', 'office assistant': 'অফিস সহকারী', 'office asst': 'অফিস সহকারী', 'support staff': 'সাপোর্ট স্টাফ', 'head office': 'প্রধান কার্যালয়',
    'sr executive': 'সিনিয়র এক্সিকিউটিভ', 'senior executive': 'সিনিয়র এক্সিকিউটিভ', 'general manager': 'জেনারেল ম্যানেজার', 'assistant manager': 'সহকারী ম্যানেজার',
    'chairman csd bangladesh': 'চেয়ারম্যান সিএসডি বাংলাদেশ', 'sales manager': 'সেলস ম্যানেজার', 'pump operator': 'পাম্প অপারেটর',
    // organisation / places
    csd: 'সিএসডি', bangladesh: 'বাংলাদেশ', dhaka: 'ঢাকা', cantonment: 'সেনানিবাস', garrison: 'গ্যারিসন', tower: 'টাওয়ার', floor: 'তলা', station: 'স্টেশন', filling: 'ফিলিং',
    canteen: 'ক্যান্টিন', stores: 'স্টোরস', department: 'ডিপার্টমেন্ট', ministry: 'মন্ত্রণালয়', defence: 'প্রতিরক্ষা', concern: 'প্রতিষ্ঠান', office: 'অফিস', head: 'প্রধান', road: 'রোড', sector: 'সেক্টর',
    pol: 'পিওএল', cng: 'সিএনজি', lpg: 'এলপিজি', ltr: 'লিটার', ltrs: 'লিটার', litre: 'লিটার', liter: 'লিটার', pcs: 'পিস', pc: 'পিস', kg: 'কেজি', tk: 'টাকা', taka: 'টাকা', bdt: 'টাকা',
    // products
    octane: 'অকটেন', diesel: 'ডিজেল', petrol: 'পেট্রোল', gas: 'গ্যাস', mobil: 'মবিল', mobile: 'মোবাইল', lubricant: 'লুব্রিকেন্ট', lubricants: 'লুব্রিকেন্ট', engine: 'ইঞ্জিন', oil: 'অয়েল', filter: 'ফিল্টার',
    parts: 'পার্টস', motor: 'মোটর', wash: 'ওয়াশ', car: 'কার', full: 'ফুল', fuel: 'জ্বালানি', service: 'সার্ভিস', services: 'সেবা', shop: 'শপ', load: 'লোড', workshop: 'ওয়ার্কশপ', genuine: 'আসল',
    // titles / designations
    md: 'মোঃ', mohammad: 'মোহাম্মদ', mohammed: 'মোহাম্মদ', muhammad: 'মুহাম্মদ', mr: 'জনাব', mrs: 'বেগম', ms: 'মিজ', dr: 'ডাঃ', engr: 'প্রকৌশলী', retd: '(অবঃ)', retired: 'অবসরপ্রাপ্ত',
    sgt: 'সার্জেন্ট', swo: 'সিনিয়র ওয়ারেন্ট অফিসার', wo: 'ওয়ারেন্ট অফিসার', cpl: 'কর্পোরাল', lt: 'লেফটেন্যান্ট', col: 'কর্নেল', maj: 'মেজর', capt: 'ক্যাপ্টেন', brig: 'ব্রিগেডিয়ার', gen: 'জেনারেল',
    chairman: 'চেয়ারম্যান', director: 'পরিচালক', manager: 'ম্যানেজার', auditor: 'অডিটর', accountant: 'হিসাবরক্ষক', executive: 'এক্সিকিউটিভ', nozzleman: 'নজলম্যান', cashier: 'ক্যাশিয়ার',
    staff: 'স্টাফ', officer: 'কর্মকর্তা', assistant: 'সহকারী', asst: 'সহকারী', supervisor: 'সুপারভাইজার', operator: 'অপারেটর', driver: 'ড্রাইভার', guard: 'গার্ড', cleaner: 'ক্লিনার', clerk: 'ক্লার্ক',
    cfo: 'সিএফও', dmd: 'ডিএমডি', mgr: 'ম্যানেজার', sr: 'সিনিয়র', jr: 'জুনিয়র', hr: 'এইচআর', account: 'হিসাব', accounts: 'হিসাব', audit: 'অডিট', admin: 'অ্যাডমিন', moderator: 'মডারেটর',
    // common UI / words
    total: 'মোট', cash: 'ক্যাশ', credit: 'ক্রেডিট', sale: 'বিক্রি', sales: 'বিক্রি', purchase: 'ক্রয়', stock: 'স্টক', balance: 'ব্যালেন্স', opening: 'প্রারম্ভিক', closing: 'সমাপনী', rate: 'রেট',
    daily: 'দৈনিক', monthly: 'মাসিক', yearly: 'বার্ষিক', custom: 'কাস্টম', report: 'রিপোর্ট', reports: 'রিপোর্ট', salary: 'বেতন', sheet: 'শিট', letter: 'চিঠি', invoice: 'ইনভয়েস', date: 'তারিখ',
    name: 'নাম', phone: 'ফোন', email: 'ইমেইল', address: 'ঠিকানা', photo: 'ছবি', code: 'কোড', serial: 'ক্রম', surplus: 'উদ্বৃত্ত', shortage: 'ঘাটতি', net: 'নিট', gross: 'গ্রস', profit: 'লাভ',
    day: 'দিন', days: 'দিন', month: 'মাস', year: 'বছর', week: 'সপ্তাহ', today: 'আজ', yes: 'হ্যাঁ', no: 'না', ok: 'ঠিক আছে', none: 'কিছু নেই', other: 'অন্যান্য', others: 'অন্যান্য', remarks: 'মন্তব্য',
    excel: 'এক্সেল', word: 'ওয়ার্ড', pdf: 'পিডিএফ', sms: 'এসএমএস', qr: 'কিউআর', facebook: 'ফেসবুক', instagram: 'ইনস্টাগ্রাম', linkedin: 'লিংকডইন', google: 'গুগল', bkash: 'বিকাশ', nagad: 'নগদ',
    // very common Bangladeshi name parts
    abdul: 'আব্দুল', abdur: 'আব্দুর', abu: 'আবু', rahman: 'রহমান', rahim: 'রহিম', karim: 'করিম', hossain: 'হোসেন', hossen: 'হোসেন', hussain: 'হোসেন', hasan: 'হাসান', hassan: 'হাসান', islam: 'ইসলাম',
    ali: 'আলী', ahmed: 'আহমেদ', ahmad: 'আহমাদ', khan: 'খান', mia: 'মিয়া', miah: 'মিয়া', mian: 'মিয়া', sheikh: 'শেখ', shaikh: 'শেখ', uddin: 'উদ্দিন', haque: 'হক', huq: 'হক', haq: 'হক',
    azizul: 'আজিজুল', ayub: 'আইয়ুব', shohab: 'শাহাব', shafiqul: 'শফিকুল', parvez: 'পারভেজ', pervez: 'পারভেজ', siddiqur: 'সিদ্দিকুর', nayeem: 'নাঈম', naeem: 'নাঈম', shohagh: 'সোহাগ', shohag: 'সোহাগ',
    samiul: 'সামিউল', raju: 'রাজু', shipon: 'শিপন', rabin: 'রবিন', arman: 'আরমান', afridi: 'আফ্রিদি', junayed: 'জুনায়েদ', junaid: 'জুনায়েদ', mahmud: 'মাহমুদ', mahmood: 'মাহমুদ', chowdhury: 'চৌধুরী',
    akter: 'আক্তার', akhter: 'আক্তার', begum: 'বেগম', khatun: 'খাতুন', sultana: 'সুলতানা', mehedi: 'মেহেদী', mehdi: 'মেহেদী', hasnat: 'হাসনাত', sarker: 'সরকার', sarkar: 'সরকার', molla: 'মোল্লা',
    mondal: 'মন্ডল', talukder: 'তালুকদার', bhuiyan: 'ভূঁইয়া', bhuyan: 'ভূঁইয়া', biswas: 'বিশ্বাস', das: 'দাস', roy: 'রায়', paul: 'পাল', saha: 'সাহা', kumar: 'কুমার', jahan: 'জাহান', nur: 'নূর', noor: 'নূর',
    shah: 'শাহ', alam: 'আলম', kabir: 'কবির', jamal: 'জামাল', kamal: 'কামাল', jalal: 'জালাল', salam: 'সালাম', sattar: 'সাত্তার', hamid: 'হামিদ', majid: 'মাজিদ', rashid: 'রশিদ', rashed: 'রাশেদ',
    // weekdays
    saturday: 'শনিবার', sunday: 'রবিবার', monday: 'সোমবার', tuesday: 'মঙ্গলবার', wednesday: 'বুধবার', thursday: 'বৃহস্পতিবার', friday: 'শুক্রবার',
    am: 'পূর্বাহ্ণ', pm: 'অপরাহ্ণ'
  };
  MON_EN.forEach((m, i) => { D[m] = MONTHS[i]; });
  delete D.may; MON_SH.forEach((m, i) => { if (m !== 'may' && !D[m]) D[m] = MON_SH_BN[i]; });
  // "may" is also an English verb — still shown as month name (fine for this app)

  /* ---------- phonetic transliteration for unknown Capitalised words (names) ---------- */
  const CONS = [['chh', 'ছ'], ['ksh', 'ক্ষ'], ['kh', 'খ'], ['gh', 'ঘ'], ['ch', 'চ'], ['jh', 'ঝ'], ['th', 'থ'], ['dh', 'ধ'], ['ph', 'ফ'], ['bh', 'ভ'], ['sh', 'শ'], ['ng', 'ং'], ['ck', 'ক'],
    ['k', 'ক'], ['g', 'গ'], ['c', 'ক'], ['j', 'জ'], ['t', 'ত'], ['d', 'দ'], ['n', 'ন'], ['p', 'প'], ['f', 'ফ'], ['b', 'ব'], ['m', 'ম'], ['r', 'র'], ['l', 'ল'], ['s', 'স'], ['h', 'হ'], ['z', 'জ'], ['v', 'ভ'], ['q', 'ক'], ['x', 'ক্স'], ['w', 'ও'], ['y', 'য়']];
  const VOW = [['aa', 'আ', 'া'], ['ee', 'ঈ', 'ী'], ['oo', 'ঊ', 'ূ'], ['ai', 'আই', 'াই'], ['au', 'আউ', 'াউ'], ['ou', 'ঔ', 'ৌ'], ['oi', 'ঐ', 'ৈ'], ['a', 'আ', 'া'], ['i', 'ই', 'ি'], ['u', 'উ', 'ু'], ['e', 'এ', 'ে'], ['o', 'ও', 'ো']];
  function phon(word) {
    const w = word.toLowerCase().replace(/[’']/g, '');
    let out = '', i = 0, prevCons = false, prev = '';
    while (i < w.length) {
      let hit = false;
      for (const [k, v, m] of VOW) {
        if (w.startsWith(k, i)) { out += prevCons ? m : v; i += k.length; prevCons = false; prev = 'v'; hit = true; break; }
      }
      if (hit) continue;
      for (const [k, v] of CONS) {
        if (w.startsWith(k, i)) {
          // doubled consonant (dd, ll, mm, nn, tt, bb …) -> single consonant + hasanta + consonant ; ss/ff/zz -> single
          if (v.length === 1 && w.startsWith(k + k, i) && !/[সফজ]/.test(v)) { out += v + '্' + v; i += k.length * 2; }
          else if (w.startsWith(k + k, i)) { out += v; i += k.length * 2; }
          else { out += v; i += k.length; }
          prevCons = true; prev = 'c'; hit = true; break;
        }
      }
      if (!hit) { out += w[i]; i++; prevCons = false; }
    }
    return out;
  }

  /* ---------- text translation ---------- */
  const PHRASES = Object.keys(D).filter(k => k.includes(' ')).sort((a, b) => b.length - a.length);
  const PHRASE_RE = new RegExp('\\b(' + PHRASES.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'gi');
  const MASTER = new RegExp([
    '([\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+)',                              // 1 email
    '((?:https?:\\/\\/)?(?:[\\w-]+\\.)+(?:com|org|net|gov|bd|edu|io|co|info)\\b(?:\\/[^\\s]*)?)', // 2 url / domain
    '(\\b[A-Za-z]+\\d[\\w-]*|\\b[A-Z]{2,}(?:-[A-Za-z0-9]+)+\\b)', // 3 codes (CSD-FS-A1, A1, m3)
    '(\\b[A-Za-z][A-Za-z\'’]*\\b)',                                      // 4 word
    '(\\d+)'                                                             // 5 number
  ].join('|'), 'g');
  const KEEP = new Set(['EN', 'BN', 'ID', 'OK', 'N/A', 'NA', 'USD', 'GST', 'VAT', 'TIN', 'TBL', 'EBL', 'JSON', 'CSV', 'URL', 'ATM', 'UPI', 'PO', 'SL', 'SN', 'NID']);

  function word(w) {
    const k = w.toLowerCase().replace(/[’']s$/, '');
    if (Object.prototype.hasOwnProperty.call(D, k)) return D[k];
    if (KEEP.has(w)) return w;
    if (/^[A-Z]{2,}$/.test(w)) return w;                       // unknown all-caps abbreviation: keep
    if (/^[A-Z][a-z’']{1,}$/.test(w) && w.length >= 3) return phon(w); // Capitalised -> a name
    return w;                                                  // unknown lower-case: keep
  }
  const mk = i => '\uE000' + String.fromCharCode(0xE100 + i) + '\uE001';
  const ORD = { 1: '১ম', 2: '২য়', 3: '৩য়', 4: '৪র্থ', 5: '৫ম', 6: '৬ষ্ঠ', 7: '৭ম', 8: '৮ম', 9: '৯ম', 10: '১০ম', 11: '১১তম', 12: '১২তম' };
  function tr(s) {
    if (!s || !/[A-Za-z0-9]/.test(s)) return s;
    // phrases (multi-word) first, protecting result from the second pass with a marker
    const stash = [];
    let t = s.replace(PHRASE_RE, m => { stash.push(D[m.toLowerCase()]); return mk(stash.length - 1); });
    t = t.replace(/ & /g, ' ও ');
    t = t.replace(/\b(\d{1,2})(?:st|nd|rd|th)\b/gi, (m, n) => { stash.push(ORD[+n] || digits(n) + 'তম'); return mk(stash.length - 1); });
    t = t.replace(/\bMay(?=\s+\d)/g, () => { stash.push('মে'); return mk(stash.length - 1); });
    t = t.replace(/\bMd\.(?=\s|$)/g, () => { stash.push(D.md); return mk(stash.length - 1); })
      .replace(/\bRetd\.?\)?/gi, m => { stash.push(m.endsWith(')') ? 'অবঃ)' : 'অবঃ'); return mk(stash.length - 1); });
    t = t.replace(MASTER, (m, email, url, code, w, num) => {
      if (email || url || code) return m;
      if (num) return digits(num);
      if (w) return word(w);
      return m;
    });
    t = t.replace(/\uE000(.)\uE001/g, (_, c) => stash[c.charCodeAt(0) - 0xE100]);
    return t.replace(/ {2,}/g, ' ');
  }
  window.bnTr = s => (isBn() ? tr(String(s ?? '')) : String(s ?? ''));
  window.bnTransliterate = phon;

  /* ---------- DOM pass ---------- */
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'NOSCRIPT', 'SVG-SKIP']);
  const skipEl = el => {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (SKIP.has(e.tagName) || e.isContentEditable || e.hasAttribute('data-nobn') || (e.classList && (e.classList.contains('paper') || e.classList.contains('modal-nobn')))) return true;
    }
    return false;
  };
  function walk(root) {
    if (!isBn() || !root) return;
    if (root.nodeType === 3) { const p = root.parentElement; if (p && !skipEl(p)) { const v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || skipEl(root)) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.nodeValue && /[A-Za-z0-9]/.test(n.nodeValue) && !skipEl(n.parentElement)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    });
    const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(n => { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; });
    root.querySelectorAll('[placeholder],[title]').forEach(el => {
      if (el.hasAttribute('data-nobn')) return;
      ['placeholder', 'title'].forEach(a => { const v = el.getAttribute(a); if (v && /[A-Za-z0-9]/.test(v)) { const x = tr(v); if (x !== v) el.setAttribute(a, x); } });
    });
    enhanceDates(root);
  }

  /* ---------- Bangla overlay for native month / date inputs ---------- */
  const fmtDate = (type, v) => {
    if (!v) return '';
    if (type === 'month') { const m = /^(\d{4})-(\d{2})$/.exec(v); return m ? MONTHS[+m[2] - 1] + ' ' + digits(m[1]) : v; }
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? digits(m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + digits(m[1]) : v;
  };
  function syncOverlay(inp) {
    const ov = inp._bnOv; if (!ov) return;
    const txt = fmtDate(inp.type, inp.value);
    if (ov.textContent !== txt) ov.textContent = txt;
    ov.classList.toggle('dis', inp.disabled);
  }
  function enhanceDates(root) {
    const list = root.matches && root.matches('input[type=month],input[type=date]') ? [root] : [...root.querySelectorAll('input[type=month],input[type=date]')];
    list.forEach(inp => {
      if (inp._bnOv || inp.closest('[data-nobn]')) return;
      const wrap = document.createElement('span');
      wrap.className = 'bn-dt' + (inp.style.width === 'auto' || !inp.style.width ? ' inl' : '');
      inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
      const ov = document.createElement('span'); ov.className = 'bn-dt-t'; wrap.appendChild(ov);
      inp._bnOv = ov; inp.classList.add('bn-dt-in');
      wrap.addEventListener('click', e => { if (!inp.disabled && e.target === wrap) { try { inp.showPicker(); } catch { } } });
      syncOverlay(inp);
    });
  }
  const unwrapAll = () => document.querySelectorAll('.bn-dt').forEach(w => { const i = w.querySelector('input'); if (i) { i._bnOv = null; i.classList.remove('bn-dt-in'); w.replaceWith(i); } });
  ['input', 'change'].forEach(ev => document.addEventListener(ev, e => { if (e.target && e.target._bnOv) syncOverlay(e.target); }, true));
  setInterval(() => { if (isBn()) document.querySelectorAll('.bn-dt-in').forEach(syncOverlay); }, 400);

  /* ---------- observer ---------- */
  let queue = new Set(), raf = 0, busy = false;
  const flush = () => {
    raf = 0; if (!isBn()) { queue.clear(); return; }
    const items = [...queue]; queue.clear(); busy = true;
    try { items.forEach(n => { if (n.isConnected) walk(n); }); } finally { busy = false; }
    mo.takeRecords();
  };
  const mo = new MutationObserver(recs => {
    if (busy || !isBn()) return;
    recs.forEach(r => {
      if (r.type === 'characterData') queue.add(r.target);
      else r.addedNodes.forEach(n => { if (n.nodeType === 1 || n.nodeType === 3) queue.add(n); });
    });
    if (queue.size && !raf) raf = requestAnimationFrame(flush);
  });
  const start = () => { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); if (isBn()) walk(document.body); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.bnRefresh = () => { if (isBn()) walk(document.body); else unwrapAll(); };
})();
