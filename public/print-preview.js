'use strict';
(function (global) {
  const DEFAULT_PREFS = {
    marginTop: 5,
    marginRight: 5,
    marginBottom: 5,
    marginLeft: 5,
    size: 'A4',
    orientMode: 'auto',
    scale: 100,
    fontSize: 9.5,
    cellPadV: 2.5,
    cellPadH: 4,
    logoHeight: 40,
    showLogo: true,
    showCompany: true,
    showAddress: true,
    showTitle: true,
    _ts: 0
  };

  const PAPER_MM = {
    A4: { w: 210, h: 297 },
    Letter: { w: 215.9, h: 279.4 },
    Legal: { w: 215.9, h: 355.6 }
  };

  const LS_KEY = 'csd_print_prefs_v1';

  const clamp = (v, min, max, fb) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fb;
    return Math.min(max, Math.max(min, n));
  };

  const sanitizePrefs = (raw = {}) => ({
    marginTop: clamp(raw.marginTop, 0, 50, DEFAULT_PREFS.marginTop),
    marginRight: clamp(raw.marginRight, 0, 50, DEFAULT_PREFS.marginRight),
    marginBottom: clamp(raw.marginBottom, 0, 50, DEFAULT_PREFS.marginBottom),
    marginLeft: clamp(raw.marginLeft, 0, 50, DEFAULT_PREFS.marginLeft),
    size: ['A4', 'Letter', 'Legal'].includes(raw.size) ? raw.size : 'A4',
    orientMode: ['auto', 'landscape', 'portrait'].includes(raw.orientMode) ? raw.orientMode : 'auto',
    scale: clamp(raw.scale, 45, 130, DEFAULT_PREFS.scale),
    fontSize: clamp(raw.fontSize, 6.5, 15, DEFAULT_PREFS.fontSize),
    cellPadV: clamp(raw.cellPadV, 0.5, 10, DEFAULT_PREFS.cellPadV),
    cellPadH: clamp(raw.cellPadH, 1, 12, DEFAULT_PREFS.cellPadH),
    logoHeight: clamp(raw.logoHeight, 16, 110, DEFAULT_PREFS.logoHeight),
    showLogo: raw.showLogo !== false,
    showCompany: raw.showCompany !== false,
    showAddress: raw.showAddress !== false,
    showTitle: raw.showTitle !== false,
    _ts: Number(raw._ts) || 0
  });

  function loadInitialPrefs(serverPrefs) {
    let ls = null;
    try { ls = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch {}
    const srv = serverPrefs && typeof serverPrefs === 'object' ? sanitizePrefs(serverPrefs) : null;
    const loc = ls && typeof ls === 'object' ? sanitizePrefs(ls) : null;
    if (srv && loc) return (srv._ts >= loc._ts ? srv : loc);
    return srv || loc || { ...DEFAULT_PREFS };
  }

  function escHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function ensurePreviewStyles() {
    if (document.getElementById('ppBaseCss')) return;
    const st = document.createElement('style');
    st.id = 'ppBaseCss';
    st.textContent = `
      .pp-shell{height:100vh;overflow:hidden;background:#e2e8f0;color:#0f172a;font-family:system-ui,-apple-system,"Noto Sans Bengali",sans-serif;display:flex;flex-direction:column}
      .pp-bar{flex-shrink:0;z-index:50;background:#ffffff;border-bottom:1px solid #cbd5e1;box-shadow:0 2px 10px rgba(15,23,42,.08);padding:8px 14px;display:flex;flex-direction:column;gap:7px}
      .pp-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
      .pp-grp{display:inline-flex;align-items:center;gap:4px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:7px;padding:3px 7px;font-size:12px}
      .pp-grp label{font-weight:600;color:#334155;white-space:nowrap;font-size:11.5px}
      .pp-grp input[type="number"]{width:50px;padding:3px 5px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px;text-align:center;background:#fff;color:#0f172a}
      .pp-grp input[type="text"]{padding:3px 6px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px;background:#fff;color:#0f172a}
      .pp-grp select{padding:3px 6px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px;background:#fff;color:#0f172a}
      .pp-chk{display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-weight:600;font-size:12px;color:#1e293b}
      .pp-chk input{margin:0;cursor:pointer}
      .pp-btn{padding:6px 12px;border-radius:7px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:700;font-size:12.5px;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
      .pp-btn:hover{background:#f1f5f9}
      .pp-btn.sm{padding:3px 8px;font-size:11.5px}
      .pp-btn.pri{background:#0f5132;border-color:#0f5132;color:#fff}
      .pp-btn.pri:hover{background:#0b3d26}
      .pp-btn.acc{background:#1d4ed8;border-color:#1d4ed8;color:#fff}
      .pp-btn.acc:hover{background:#1e40af}
      .pp-btn.danger{background:#fff;border-color:#fca5a5;color:#b91c1c}
      .pp-btn.danger:hover{background:#fef2f2}
      .pp-badge{font-size:11.5px;font-weight:700;padding:4px 9px;border-radius:999px;border:1px solid transparent}
      .pp-badge.ok{background:#dcfce7;color:#166534;border-color:#86efac}
      .pp-badge.warn{background:#fef3c7;color:#92400e;border-color:#fcd34d}
      .pp-stage{flex:1;overflow:auto;padding:16px 12px 32px}
      .pp-paper{background:#fff;margin:0 auto;box-shadow:0 6px 26px rgba(15,23,42,.18);box-sizing:border-box;position:relative;border:1px solid #cbd5e1}
      .pp-paper::after{content:'';position:absolute;inset:0;pointer-events:none}
      .pp-page-guide{position:absolute;left:0;right:0;border-top:2px dashed #ef4444;pointer-events:none;z-index:10;display:none}
      .pp-page-guide span{position:absolute;right:6px;top:-17px;background:#ef4444;color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px}
      .pp-edit-item{position:relative;display:inline-block}
      .pp-x{display:none;position:absolute;top:-7px;right:-16px;width:16px;height:16px;line-height:14px;text-align:center;border-radius:50%;border:1px solid #ef4444;background:#fff;color:#ef4444;font-size:10px;font-weight:800;cursor:pointer;padding:0;z-index:5}
      .pp-edit-item:hover .pp-x,.pp-edit-item:focus-within .pp-x{display:inline-block}
      [data-pp-ed]{outline:1px dashed transparent;border-radius:3px;transition:outline-color .15s,background .15s;cursor:text}
      [data-pp-ed]:hover,[data-pp-ed]:focus{outline-color:#3b82f6;background:#eff6ff}
      .pp-logo-wrap{position:relative;display:inline-flex;align-items:center;justify-content:center}
      .pp-logo-wrap:hover .pp-x{display:inline-block}
      .pp-save-note{font-size:11px;color:#475569;font-weight:600}
      @media print{
        .pp-shell{height:auto!important;overflow:visible!important;background:#fff;display:block;min-height:0}
        .pp-bar,.no-pr,.pp-x,.pp-page-guide{display:none!important}
        .pp-stage{padding:0!important;overflow:visible!important}
        .pp-paper{width:auto!important;min-height:0!important;padding:0!important;margin:0!important;box-shadow:none!important;border:none!important}
        [data-pp-ed]{outline:none!important;background:transparent!important}
      }
    `;
    document.head.appendChild(st);
  }

  function enhanceHeaderDOM(root) {
    const sections = root.querySelectorAll('section.ps');
    sections.forEach(sec => {
      const ph1 = sec.querySelector('.ph1');
      if (ph1) {
        let logo = ph1.querySelector('img.p-logo') || ph1.querySelector('img');
        if (logo) {
          logo.classList.add('p-logo');
          if (!logo.closest('.p-logo-wrap')) {
            const w = document.createElement('div');
            w.className = 'p-logo-wrap pp-logo-wrap';
            logo.parentNode.insertBefore(w, logo);
            w.appendChild(logo);
          }
        } else {
          const w = document.createElement('div');
          w.className = 'p-logo-wrap pp-logo-wrap';
          const img = document.createElement('img');
          img.className = 'p-logo';
          img.style.display = 'none';
          w.appendChild(img);
          ph1.insertBefore(w, ph1.firstChild);
        }
        const lw = ph1.querySelector('.p-logo-wrap');
        if (lw && !lw.querySelector('.pp-x')) {
          const xb = document.createElement('button');
          xb.type = 'button'; xb.className = 'pp-x no-pr'; xb.dataset.ppHide = 'showLogo'; xb.title = 'Remove Logo'; xb.textContent = '✕';
          lw.appendChild(xb);
        }

        const comp = ph1.querySelector('.p-comp') || ph1.querySelector('b');
        if (comp) {
          comp.classList.add('p-comp');
          comp.setAttribute('contenteditable', 'true');
          comp.setAttribute('data-pp-ed', 'company');
          if (!comp.closest('.p-comp-wrap')) {
            const w = document.createElement('div');
            w.className = 'p-comp-wrap pp-edit-item';
            comp.parentNode.insertBefore(w, comp);
            w.appendChild(comp);
          }
          const cw = comp.closest('.p-comp-wrap');
          if (cw && !cw.querySelector('.pp-x')) {
            const xb = document.createElement('button');
            xb.type = 'button'; xb.className = 'pp-x no-pr'; xb.dataset.ppHide = 'showCompany'; xb.title = 'Hide Name'; xb.textContent = '✕';
            cw.appendChild(xb);
          }
        }

        const addr = ph1.querySelector('.p-addr') || ph1.querySelector('small');
        if (addr) {
          addr.classList.add('p-addr');
          addr.setAttribute('contenteditable', 'true');
          addr.setAttribute('data-pp-ed', 'address');
          if (!addr.closest('.p-addr-wrap')) {
            const w = document.createElement('div');
            w.className = 'p-addr-wrap pp-edit-item';
            addr.parentNode.insertBefore(w, addr);
            w.appendChild(addr);
          }
          const aw = addr.closest('.p-addr-wrap');
          if (aw && !aw.querySelector('.pp-x')) {
            const xb = document.createElement('button');
            xb.type = 'button'; xb.className = 'pp-x no-pr'; xb.dataset.ppHide = 'showAddress'; xb.title = 'Hide Address'; xb.textContent = '✕';
            aw.appendChild(xb);
          }
        }
        // Clean unnecessary <br> inside ph1 text div when wrapped in blocks
        ph1.querySelectorAll('div > br').forEach(br => br.remove());
      }

      const h2 = sec.querySelector('h2.p-title') || sec.querySelector('h2');
      if (h2) {
        h2.classList.add('p-title');
        h2.setAttribute('contenteditable', 'true');
        h2.setAttribute('data-pp-ed', 'title');
        if (!h2.closest('.p-title-wrap')) {
          const w = document.createElement('div');
          w.className = 'p-title-wrap pp-edit-item';
          w.style.display = 'block';
          w.style.textAlign = 'center';
          h2.parentNode.insertBefore(w, h2);
          w.appendChild(h2);
        }
        const tw = h2.closest('.p-title-wrap');
        if (tw && !tw.querySelector('.pp-x')) {
          const xb = document.createElement('button');
          xb.type = 'button'; xb.className = 'pp-x no-pr'; xb.dataset.ppHide = 'showTitle'; xb.title = 'Hide Title'; xb.textContent = '✕';
          tw.appendChild(xb);
        }
      }
    });
  }

  function mount(container, opts = {}) {
    ensurePreviewStyles();
    const rawHtml = String(opts.html || '');
    const defaultOrient = opts.defaultOrient === 'portrait' ? 'portrait' : 'landscape';
    const token = opts.token || '';
    const lang = opts.lang === 'bn' ? 'bn' : 'en';
    const isOverlay = !!opts.isOverlay;
    const onCancelCb = typeof opts.onCancel === 'function' ? opts.onCancel : null;

    let prefs = loadInitialPrefs(opts.initPrefs);
    const getOrient = () => prefs.orientMode === 'auto' ? defaultOrient : prefs.orientMode;

    const L = lang === 'bn' ? {
      top: 'উপরে', right: 'ডানে', bottom: 'নিচে', left: 'বামে',
      paper: 'পেজ', scale: 'স্কেল%', font: 'ফন্ট', pad: 'প্যাড',
      fit1: '১ পেজে ফিট করুন', logo: 'লোগো', logoSz: 'সাইজ', uploadLogo: 'লোগো বদলান',
      comp: 'প্রতিষ্ঠান', addr: 'ঠিকানা', title: 'শিটের নাম',
      print: 'প্রিন্ট', reset: 'রিসেট', cancel: 'বাতিল',
      auto: 'অটো', land: 'ল্যান্ডস্কেপ', port: 'পোর্ট্রেট',
      saved: 'সেটিংস সেভ হয়েছে (পরের বারও থাকবে)',
      fits1: '✓ ১ পেজে ফিট আছে',
      multiPage: n => `⚠ আনুমানিক ${n} পেজ (১ পেজে আনতে "১ পেজে ফিট করুন" চাপুন)`,
      hint: 'প্রিন্ট প্রিভিউ: উপরের লোগো/নাম/শিটের নাম সরাসরি ক্লিক করে এডিট বা ✕ দিয়ে বাতিল করতে পারবেন'
    } : {
      top: 'Top', right: 'Right', bottom: 'Bottom', left: 'Left',
      paper: 'Page', scale: 'Scale%', font: 'Font', pad: 'Pad',
      fit1: 'Fit 1 Page', logo: 'Logo', logoSz: 'Size', uploadLogo: 'Change Logo',
      comp: 'CSD Name', addr: 'Address', title: 'Sheet Name',
      print: 'Print', reset: 'Reset', cancel: 'Cancel',
      auto: 'Auto', land: 'Landscape', port: 'Portrait',
      saved: 'Layout saved (will apply next time)',
      fits1: '✓ Fits 1 Page',
      multiPage: n => `⚠ ~${n} Pages (click "Fit 1 Page" to fit on 1 page)`,
      hint: 'Tip: Click Company Name, Address, or Sheet Name below to edit inline, or click ✕ / uncheck to remove.'
    };

    container.innerHTML = `
      <div class="pp-shell">
        <div class="pp-bar no-pr">
          <div class="pp-row">
            <div class="pp-grp">
              <label>${L.paper}:</label>
              <select id="ppSize">
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
                <option value="Legal">Legal</option>
              </select>
              <select id="ppOrient">
                <option value="auto">${L.auto} (${defaultOrient === 'portrait' ? L.port : L.land})</option>
                <option value="landscape">${L.land}</option>
                <option value="portrait">${L.port}</option>
              </select>
            </div>
            <div class="pp-grp">
              <label>${L.top}(mm)</label><input type="number" id="ppMT" step="0.5" min="0" max="50">
              <label>${L.right}</label><input type="number" id="ppMR" step="0.5" min="0" max="50">
              <label>${L.bottom}</label><input type="number" id="ppMB" step="0.5" min="0" max="50">
              <label>${L.left}</label><input type="number" id="ppML" step="0.5" min="0" max="50">
            </div>
            <div class="pp-grp">
              <label>${L.scale}</label><input type="number" id="ppScale" step="1" min="45" max="130">
              <label>${L.font}</label><input type="number" id="ppFont" step="0.5" min="6.5" max="15">
              <label>${L.pad}</label><input type="number" id="ppPadV" step="0.5" min="0.5" max="10">
            </div>
            <button type="button" class="pp-btn acc" id="ppFit1">⚡ ${L.fit1}</button>
            <span class="pp-badge ok" id="ppPageBadge">${L.fits1}</span>
            <div style="margin-left:auto;display:flex;gap:6px;align-items:center">
              <span class="pp-save-note" id="ppSaveMsg"></span>
              <button type="button" class="pp-btn" id="ppReset">↺ ${L.reset}</button>
              <button type="button" class="pp-btn danger" id="ppCancel">✕ ${L.cancel}</button>
              <button type="button" class="pp-btn acc" id="ppPdf">📄 PDF</button>
              <button type="button" class="pp-btn pri" id="ppPrint">🖨 ${L.print}</button>
            </div>
          </div>
          <div class="pp-row">
            <div class="pp-grp">
              <label class="pp-chk"><input type="checkbox" id="ppShowLogo"><span>${L.logo}</span></label>
              <label>${L.logoSz}</label><input type="number" id="ppLogoH" step="2" min="16" max="110" style="width:46px">
              <label class="pp-btn sm" style="cursor:pointer;margin:0">📷 ${L.uploadLogo}<input type="file" id="ppLogoFile" accept="image/*" style="display:none"></label>
            </div>
            <div class="pp-grp">
              <label class="pp-chk"><input type="checkbox" id="ppShowComp"><span>${L.comp}</span></label>
              <input type="text" id="ppCompTxt" style="width:150px" placeholder="CSD Name">
            </div>
            <div class="pp-grp">
              <label class="pp-chk"><input type="checkbox" id="ppShowAddr"><span>${L.addr}</span></label>
              <input type="text" id="ppAddrTxt" style="width:185px" placeholder="Address / Subtitle">
            </div>
            <div class="pp-grp">
              <label class="pp-chk"><input type="checkbox" id="ppShowTitle"><span>${L.title}</span></label>
              <input type="text" id="ppTitleTxt" style="width:190px" placeholder="Sheet Name">
            </div>
            <span class="pp-save-note" style="margin-left:auto">${escHtml(L.hint)}</span>
          </div>
        </div>
        <div class="pp-stage">
          <div class="pp-paper" id="ppPaper">
            <div class="pp-page-guide no-pr" id="ppGuide"><span>Page 1 Limit</span></div>
            <div class="pp-zoom" id="ppZoom">${rawHtml}</div>
          </div>
        </div>
      </div>
      <style id="ppDynCss"></style>
    `;

    const zoomEl = container.querySelector('#ppZoom');
    const paperEl = container.querySelector('#ppPaper');
    const guideEl = container.querySelector('#ppGuide');
    const badgeEl = container.querySelector('#ppPageBadge');
    const saveMsgEl = container.querySelector('#ppSaveMsg');
    const dynCssEl = container.querySelector('#ppDynCss');

    enhanceHeaderDOM(zoomEl);

    const origHeaders = (() => {
      const first = zoomEl.querySelector('section.ps') || zoomEl;
      const logoEl = first.querySelector('img.p-logo');
      return {
        logoSrc: logoEl ? (logoEl.getAttribute('src') || '') : '',
        company: (first.querySelector('.p-comp') || {}).textContent || '',
        address: (first.querySelector('.p-addr') || {}).textContent || '',
        title: (first.querySelector('.p-title') || {}).textContent || ''
      };
    })();

    const el = id => container.querySelector('#' + id);

    let saveTimer = null;
    function persistPrefs(immediate = false) {
      prefs._ts = Date.now();
      try { localStorage.setItem(LS_KEY, JSON.stringify(prefs)); } catch {}
      if (global.S && typeof global.S === 'object') global.S.printPrefs = { ...prefs };
      const sendServer = () => {
        if (!token && !global.getToken) return;
        const headers = { 'Content-Type': 'application/json' };
        const tk = token || (global.getToken ? global.getToken() : '');
        if (tk) headers.Authorization = 'Bearer ' + tk;
        fetch('/api/print-prefs', {
          method: 'POST',
          headers,
          body: JSON.stringify({ token: tk, prefs })
        }).then(r => {
          if (r.ok && saveMsgEl) {
            saveMsgEl.textContent = '✓ ' + L.saved;
            setTimeout(() => { if (saveMsgEl) saveMsgEl.textContent = ''; }, 2400);
          }
        }).catch(() => {});
      };
      clearTimeout(saveTimer);
      if (immediate) sendServer();
      else saveTimer = setTimeout(sendServer, 350);
    }

    function syncInputsFromPrefs() {
      el('ppSize').value = prefs.size;
      el('ppOrient').value = prefs.orientMode;
      el('ppMT').value = prefs.marginTop;
      el('ppMR').value = prefs.marginRight;
      el('ppMB').value = prefs.marginBottom;
      el('ppML').value = prefs.marginLeft;
      el('ppScale').value = prefs.scale;
      el('ppFont').value = prefs.fontSize;
      el('ppPadV').value = prefs.cellPadV;
      el('ppShowLogo').checked = !!prefs.showLogo;
      el('ppLogoH').value = prefs.logoHeight;
      el('ppShowComp').checked = !!prefs.showCompany;
      el('ppShowAddr').checked = !!prefs.showAddress;
      el('ppShowTitle').checked = !!prefs.showTitle;

      const first = zoomEl.querySelector('section.ps') || zoomEl;
      el('ppCompTxt').value = (first.querySelector('.p-comp') || {}).textContent || '';
      el('ppAddrTxt').value = (first.querySelector('.p-addr') || {}).textContent || '';
      el('ppTitleTxt').value = (first.querySelector('.p-title') || {}).textContent || '';
    }

    function measurePages() {
      const orient = getOrient();
      const dim = PAPER_MM[prefs.size] || PAPER_MM.A4;
      const pH = orient === 'landscape' ? dim.w : dim.h;
      const pxPerMm = 96 / 25.4;
      const printablePx = Math.max(80, (pH - prefs.marginTop - prefs.marginBottom) * pxPerMm);
      const secs = [...zoomEl.querySelectorAll('section.ps')];
      const targets = secs.length ? secs : [zoomEl];
      let maxPages = 1;
      targets.forEach(sec => {
        const hScaled = sec.getBoundingClientRect().height;
        const pages = Math.max(1, Math.ceil((hScaled - 4) / printablePx));
        if (pages > maxPages) maxPages = pages;
      });
      if (maxPages <= 1) {
        badgeEl.className = 'pp-badge ok';
        badgeEl.textContent = L.fits1;
        guideEl.style.display = 'none';
      } else {
        badgeEl.className = 'pp-badge warn';
        badgeEl.textContent = L.multiPage(maxPages);
        guideEl.style.top = (prefs.marginTop + (pH - prefs.marginTop - prefs.marginBottom)) + 'mm';
        guideEl.style.display = 'block';
      }
    }

    function applyStyles() {
      const orient = getOrient();
      const dim = PAPER_MM[prefs.size] || PAPER_MM.A4;
      const pW = orient === 'landscape' ? dim.h : dim.w;
      const pH = orient === 'landscape' ? dim.w : dim.h;
      const z = (prefs.scale / 100).toFixed(3);
      dynCssEl.textContent = `
        @page { size: ${prefs.size} ${orient}; margin: ${prefs.marginTop}mm ${prefs.marginRight}mm ${prefs.marginBottom}mm ${prefs.marginLeft}mm; }
        #ppPaper.pp-paper { width: ${pW}mm; min-height: ${pH}mm; padding: ${prefs.marginTop}mm ${prefs.marginRight}mm ${prefs.marginBottom}mm ${prefs.marginLeft}mm; }
        #ppPaper .pp-zoom { zoom: ${z}; }
        #ppPaper .pp-zoom .ps table { font-size: ${prefs.fontSize}px !important; }
        #ppPaper .pp-zoom .ps th, #ppPaper .pp-zoom .ps td { padding: ${prefs.cellPadV}px ${prefs.cellPadH}px !important; }
        #ppPaper .pp-zoom .ps .ph1 img.p-logo { height: ${prefs.logoHeight}px !important; }
        ${!prefs.showLogo ? '#ppPaper .pp-zoom .p-logo-wrap{display:none!important}' : ''}
        ${!prefs.showCompany ? '#ppPaper .pp-zoom .p-comp-wrap{display:none!important}' : ''}
        ${!prefs.showAddress ? '#ppPaper .pp-zoom .p-addr-wrap{display:none!important}' : ''}
        ${!prefs.showTitle ? '#ppPaper .pp-zoom .p-title-wrap{display:none!important}' : ''}
      `;
      if (global.__PP_PAGE_STYLE__) {
        global.__PP_PAGE_STYLE__.textContent = `@page { size: ${prefs.size} ${orient}; margin: ${prefs.marginTop}mm ${prefs.marginRight}mm ${prefs.marginBottom}mm ${prefs.marginLeft}mm; }`;
      }
      requestAnimationFrame(measurePages);
    }

    function fitToOnePage() {
      const orient = getOrient();
      const dim = PAPER_MM[prefs.size] || PAPER_MM.A4;
      const pH = orient === 'landscape' ? dim.w : dim.h;
      const pxPerMm = 96 / 25.4;
      const printablePx = Math.max(80, (pH - prefs.marginTop - prefs.marginBottom) * pxPerMm);

      // Try slight padding/font optimization first if default margins are large
      prefs.scale = 100;
      applyStyles();
      const secs = [...zoomEl.querySelectorAll('section.ps')];
      const targets = secs.length ? secs : [zoomEl];
      const measureMax = () => Math.max(...targets.map(s => s.getBoundingClientRect().height));
      let h = measureMax();
      if (h > printablePx * 0.97) {
        if (prefs.cellPadV > 1.5) { prefs.cellPadV = 1.5; applyStyles(); h = measureMax(); }
      }
      if (h > printablePx * 0.97) {
        const ratio = (printablePx * 0.955) / h;
        prefs.scale = clamp(Math.floor(ratio * 100), 45, 100, 88);
      }
      syncInputsFromPrefs();
      applyStyles();
      persistPrefs();
    }

    const bindNum = (id, key, min, max) => {
      el(id).addEventListener('input', e => {
        if (e.target.value === '') return;
        prefs[key] = clamp(e.target.value, min, max, prefs[key]);
        applyStyles();
        persistPrefs();
      });
    };
    bindNum('ppMT', 'marginTop', 0, 50);
    bindNum('ppMR', 'marginRight', 0, 50);
    bindNum('ppMB', 'marginBottom', 0, 50);
    bindNum('ppML', 'marginLeft', 0, 50);
    bindNum('ppScale', 'scale', 45, 130);
    bindNum('ppFont', 'fontSize', 6.5, 15);
    bindNum('ppPadV', 'cellPadV', 0.5, 10);
    bindNum('ppLogoH', 'logoHeight', 16, 110);

    el('ppSize').onchange = e => { prefs.size = e.target.value; applyStyles(); persistPrefs(); };
    el('ppOrient').onchange = e => { prefs.orientMode = e.target.value; applyStyles(); persistPrefs(); };

    const bindChk = (id, key) => {
      el(id).onchange = e => { prefs[key] = !!e.target.checked; applyStyles(); persistPrefs(); };
    };
    bindChk('ppShowLogo', 'showLogo');
    bindChk('ppShowComp', 'showCompany');
    bindChk('ppShowAddr', 'showAddress');
    bindChk('ppShowTitle', 'showTitle');

    const bindHeaderInput = (id, sel) => {
      el(id).addEventListener('input', e => {
        zoomEl.querySelectorAll(sel).forEach(node => { node.textContent = e.target.value; });
      });
    };
    bindHeaderInput('ppCompTxt', '.p-comp');
    bindHeaderInput('ppAddrTxt', '.p-addr');
    bindHeaderInput('ppTitleTxt', '.p-title');

    zoomEl.addEventListener('input', e => {
      const k = e.target.dataset && e.target.dataset.ppEd;
      if (!k) return;
      if (k === 'company') el('ppCompTxt').value = e.target.textContent;
      else if (k === 'address') el('ppAddrTxt').value = e.target.textContent;
      else if (k === 'title') el('ppTitleTxt').value = e.target.textContent;
    });

    zoomEl.addEventListener('click', e => {
      const hideKey = e.target.dataset && e.target.dataset.ppHide;
      if (!hideKey) return;
      prefs[hideKey] = false;
      syncInputsFromPrefs();
      applyStyles();
      persistPrefs();
    });

    el('ppLogoFile').onchange = e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        zoomEl.querySelectorAll('img.p-logo').forEach(img => {
          img.src = r.result;
          img.style.display = '';
        });
        prefs.showLogo = true;
        syncInputsFromPrefs();
        applyStyles();
        persistPrefs();
      };
      r.readAsDataURL(f);
    };

    el('ppFit1').onclick = fitToOnePage;

    el('ppReset').onclick = () => {
      prefs = { ...DEFAULT_PREFS };
      zoomEl.querySelectorAll('img.p-logo').forEach(img => {
        if (origHeaders.logoSrc) { img.src = origHeaders.logoSrc; img.style.display = ''; }
        else { img.removeAttribute('src'); img.style.display = 'none'; }
      });
      zoomEl.querySelectorAll('.p-comp').forEach(n => { n.textContent = origHeaders.company; });
      zoomEl.querySelectorAll('.p-addr').forEach(n => { n.textContent = origHeaders.address; });
      zoomEl.querySelectorAll('.p-title').forEach(n => { n.textContent = origHeaders.title; });
      syncInputsFromPrefs();
      applyStyles();
      persistPrefs(true);
    };

    el('ppPdf').onclick = async () => {
      persistPrefs(true);
      const orient = getOrient();
      const fname = (origHeaders.title || 'CSD-Document').replace(/[^\w\u0980-\u09FF\- ]+/g, '_') + '.pdf';
      if (typeof global.downloadHtmlAsPdf === 'function') {
        const ok = await global.downloadHtmlAsPdf(zoomEl.innerHTML, fname, orient);
        if (!ok) global.print(); // last resort: browser "Save as PDF"
        return;
      }
      const ensureLib = () => global.html2pdf ? Promise.resolve() : new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = '/vendor/html2pdf.bundle.min.js';
        s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
      });
      try {
        await ensureLib();
        const wrap = document.createElement('div');
        wrap.style.cssText = 'position:fixed;left:-10000px;top:0;background:#fff;color:#000;width:' + (orient === 'landscape' ? '1060px' : '760px') + ';padding:12px;';
        wrap.innerHTML = zoomEl.innerHTML;
        document.body.appendChild(wrap);
        const blob = await global.html2pdf().set({
          margin: [prefs.marginTop || 5, prefs.marginRight || 5, prefs.marginBottom || 5, prefs.marginLeft || 5],
          filename: fname,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: {
            scale: 2, useCORS: true, backgroundColor: '#ffffff',
            onclone: doc => {
              doc.querySelectorAll('link[rel="stylesheet"]').forEach(l => l.remove());
              const st = doc.createElement('style');
              st.textContent = 'body{font-family:"Noto Sans Bengali",Arial,sans-serif;color:#000;background:#fff}table{width:100%;border-collapse:collapse;font-size:' + prefs.fontSize + 'px}th,td{border:1px solid #444;padding:' + prefs.cellPadV + 'px ' + prefs.cellPadH + 'px;color:#000;background:#fff}th{background:#d9e2f3;text-align:center}tr.tot td{font-weight:800;background:#e2efda}tr.bs-sec td{font-weight:700;background:#f2f4f8}.ps .ph1{text-align:center;margin-bottom:6px}.ps .ph1 img{height:' + prefs.logoHeight + 'px}.ps h2{font-size:14px;text-align:center;margin:4px 0 8px}.pp-x,.no-pr{display:none!important}';
              doc.head.appendChild(st);
            }
          },
          jsPDF: { unit: 'mm', format: (prefs.size || 'a4').toLowerCase(), orientation: orient }
        }).from(wrap).outputPdf('blob');
        wrap.remove();
        const url = URL.createObjectURL(new Blob([blob], { type: 'application/octet-stream' }));
        const a = document.createElement('a'); a.href = url; a.download = fname; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 60000);
      } catch {
        global.print();
      }
    };

    el('ppPrint').onclick = () => {
      persistPrefs(true);
      const imgs = [...zoomEl.querySelectorAll('img')].filter(i => i.getAttribute('src'));
      Promise.all(imgs.map(i => i.complete ? 1 : new Promise(res => { i.onload = i.onerror = res; })))
        .then(() => setTimeout(() => global.print(), 80));
    };

    el('ppCancel').onclick = () => {
      if (isOverlay && onCancelCb) return onCancelCb();
      global.close();
      setTimeout(() => {
        if (!global.closed) {
          if (global.history.length > 1) global.history.back();
          else container.innerHTML = `<div style="font-family:system-ui;max-width:420px;margin:80px auto;text-align:center;padding:24px;border:1px solid #cbd5e1;border-radius:10px"><h3>Print Preview Cancelled</h3><p style="color:#475569;font-size:13px">You can safely close this browser tab.</p><button class="pp-btn pri" onclick="location.reload()">Re-open Preview</button></div>`;
        }
      }, 160);
    };

    syncInputsFromPrefs();
    applyStyles();
    const imgs = [...zoomEl.querySelectorAll('img')].filter(i => i.getAttribute('src'));
    Promise.all(imgs.map(i => i.complete ? 1 : new Promise(res => { i.onload = i.onerror = res; }))).then(() => measurePages());
  }

  global.PrintStudio = { mount, DEFAULT_PREFS, loadInitialPrefs };
})(typeof window !== 'undefined' ? window : globalThis);
