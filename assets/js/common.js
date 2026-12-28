/* Tiện ích dùng chung cho trang học sinh và trang quản trị */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};

  /* ---------- lưu trữ an toàn ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* bỏ qua */ } }
  };

  /* ---------- cờ tính năng của máy chủ ----------
   * publicConfig (từ máy chủ 1.2.0) trả features: [...]. Thiếu features = máy chủ 1.0.0.
   * Giao diện bật nút theo danh sách này, không so số phiên bản. */
  const PUB_KEY = 'ld_pub', PUB_TIME_KEY = 'ld_pub_t', PUB_MAX_AGE = 10 * 60 * 1000;
  const unsupported = {}; // action/tính năng máy chủ báo "Không có chức năng" trong phiên này
  const FEATURE_OF = {
    changePin: 'changePin', bootstrap: 'bootstrap', adminBootstrap: 'bootstrap',
    adminBankMeta: 'bank', adminBankList: 'bank', adminBankSource: 'bank', adminBankMatrix: 'bank', adminBankToQuestions: 'bank',
    practiceMeta: 'practice', practiceStart: 'practice', adminPracticeSync: 'practice', adminPracticeList: 'practice', adminPracticeToggle: 'practice', adminPracticePlan: 'deDanh',
    notebook: 'notebook', notebookItem: 'notebook',
    adminReviewList: 'review', adminReviewMark: 'review', reportQuestion: 'reportQ',
    xpMe: 'xp', xpChon: 'xp', adminXpLop: 'xp', nvDoi: 'nhiemVu',
    bietDanhCuaEm: 'loaiDe', bietDanhLuu: 'loaiDe', xepHangXpTuan: 'loaiDe', adminBietDanhSua: 'loaiDe', // Pha 15
    nhacDaXem: 'chuoi', adminCanNhac: 'chuoi', adminNhac: 'chuoi', adminHocSinhChuoi: 'chuoi',
    nhomCuaEm: 'nhom', nhomTao: 'nhom', nhomVao: 'nhom', nhomRoi: 'nhom', nhomDoiMa: 'nhom', nhomMucTieu: 'nhom', nhomCoVu: 'nhom', coVuDaXem: 'nhom',
    adminNhomList: 'nhom', adminNhomLuu: 'nhom', adminNhomXoa: 'nhom', adminNhomXep: 'nhom', adminNhomDoiMa: 'nhom',
    // Pha 16: học cùng nhau
    hoiDapNhom: 'hoiDap', hoiDapSoan: 'hoiDap', hoiDapXem: 'hoiDap', hoiDapHoi: 'hoiDap', hoiDapGiang: 'hoiDap', hoiDapHieu: 'hoiDap', hoiDapChuaHieu: 'hoiDap', hoiDapTheoDoi: 'hoiDap', hoiDapDong: 'hoiDap', hoiDapBaoCao: 'hoiDap', hoiDapAnh: 'hoiDap', hoiDapDaXem: 'hoiDap', phongHen: 'hoiDap', phongNhanLoi: 'hoiDap', phongHuy: 'hoiDap', phongBatDau: 'hoiDap', phongSoSanh: 'hoiDap', adminHoiDapList: 'hoiDap', adminHoiDapXem: 'hoiDap', adminHoiDapGiang: 'hoiDap', adminHoiDapAn: 'hoiDap'
  };
  function savePub(p) { store.set(PUB_KEY, p); store.set(PUB_TIME_KEY, Date.now()); }
  function pubFresh() { return !!store.get(PUB_KEY, null) && Date.now() - (+store.get(PUB_TIME_KEY, 0) || 0) < PUB_MAX_AGE; }
  /** Máy chủ chắc chắn có tính năng f (đã biết cấu hình và trong danh sách features). */
  function has(f) {
    const p = store.get(PUB_KEY, null);
    return !!(p && Array.isArray(p.features) && p.features.indexOf(f) >= 0) && !unsupported[f];
  }
  /** Đáng thử gọi action (chưa biết cấu hình máy chủ thì cứ thử, lỗi "Không có chức năng" sẽ dùng đường dự phòng). */
  function canTry(action) {
    const f = FEATURE_OF[action] || action;
    if (unsupported[action] || unsupported[f]) return false;
    const p = store.get(PUB_KEY, null);
    return !p || has(f);
  }

  /* ---------- gọi máy chủ ---------- */
  let onAuthError = null;
  async function api(action, body, opts) {
    opts = opts || {};
    if (!CFG.API_URL) throw new Error('Chưa cấu hình địa chỉ máy chủ (API_URL trong assets/js/config.js).');
    const payload = Object.assign({ action }, body || {});
    if (opts.tokenKey !== false) {
      const tok = store.get(opts.tokenKey || App.tokenKey);
      if (tok && !payload.token) payload.token = tok;
    }
    let res, data;
    for (let attempt = 0; attempt < (opts.retries || 1) + 1; attempt++) {
      try {
        res = await fetch(CFG.API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
          redirect: 'follow',
          keepalive: !!opts.keepalive // Pha 7b: gửi nốt ghi chú khi rời trang
        });
        data = await res.json();
        break;
      } catch (e) {
        if (attempt >= (opts.retries || 1)) {
          const err = new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
          err.network = true;
          throw err;
        }
        await sleep(800 * (attempt + 1));
      }
    }
    if (!data.ok) {
      const msg = String(data.error || 'Lỗi không xác định');
      if (/^AUTH:/.test(msg)) {
        const cua = opts.tokenKey !== false && store.get(opts.tokenKey || App.tokenKey);
        if (payload.token && payload.token !== cua && action !== 'logout') { const er = new Error(msg.replace(/^AUTH:\s*/, '')); er.auth = true; throw er; } // Pha 23: phiên cũ (đã đăng xuất, đổi người) hết hạn thì không đăng xuất người đang dùng
        clearCache();
        if (onAuthError) onAuthError(msg.replace(/^AUTH:\s*/, ''));
        const err = new Error(msg.replace(/^AUTH:\s*/, ''));
        err.auth = true;
        throw err;
      }
      const m = msg.match(/^Không có chức năng: (\S+)/);
      if (m) {
        // Máy chủ cũ chưa có action này: ghi nhớ trong phiên, nơi gọi tự dùng đường dự phòng (không hiện lỗi đỏ).
        unsupported[m[1]] = true;
        if (FEATURE_OF[m[1]]) unsupported[FEATURE_OF[m[1]]] = true;
        const err = new Error('Chức năng này cần cập nhật máy chủ.');
        err.unsupported = true;
        throw err;
      }
      throw new Error(msg);
    }
    return data.data;
  }

  /* ---------- bộ đệm trình duyệt: "hiện ngay – cập nhật ngầm" ----------
   * Học sinh: localStorage, khóa ld_c_v1_<mã HS>_<tên>, tổng ≤ 1 MB/người (quá thì bỏ khóa cũ nhất).
   * Giáo viên: sessionStorage (mất khi đóng tab), khóa ld_c_v1_admin_<tên>.
   * Không bao giờ lưu dữ liệu có đáp án, lời giải hay PIN. */
  const C_ROOT = 'ld_c_', C_PREFIX = 'ld_c_v1_', C_MAX = 1024 * 1024;
  const FORBIDDEN = /"(dapAn|loiGiai|pin)"\s*:/;
  let scope = null; // { st: Storage, prefix }
  const storageOf = (kind) => { try { return kind === 'session' ? window.sessionStorage : window.localStorage; } catch (e) { return null; } };
  function setCacheScope(kind, id) {
    const st = storageOf(kind);
    scope = st && id ? { st, prefix: C_PREFIX + String(id).replace(/[^\w-]/g, '') + '_', limit: kind === 'session' ? Infinity : C_MAX } : null;
  }
  function scopeKeys() {
    const out = [];
    if (!scope) return out;
    try { for (let i = 0; i < scope.st.length; i++) { const k = scope.st.key(i); if (k && k.indexOf(scope.prefix) === 0) out.push(k); } } catch (e) { /* bỏ qua */ }
    return out;
  }
  function cacheGet(key) {
    if (!scope) return null;
    try { const v = JSON.parse(scope.st.getItem(scope.prefix + key)); return v && 'd' in v ? v : null; } catch (e) { return null; }
  }
  let epoch = 0; // tăng mỗi lần cacheDel: lời gọi bắt đầu trước khi xóa sẽ không cất lại bản cũ
  /** Thẻ "kho hiện tại": lấy trước khi gọi máy chủ, đưa vào cacheSet để không ghi nhầm kho người khác / bản cũ. */
  function cacheToken() { return { sc: scope, ep: epoch }; }
  function cacheSet(key, data, tok) {
    if (!scope) return;
    if (tok && (tok.sc !== scope || tok.ep !== epoch)) return;
    let json;
    try { json = JSON.stringify({ t: Date.now(), d: data }); } catch (e) { return; }
    if (FORBIDDEN.test(json)) return; // an toàn: không lưu đáp án / lời giải / PIN
    const full = scope.prefix + key;
    const size = (k) => { try { return (k.length + (scope.st.getItem(k) || '').length) * 2; } catch (e) { return 0; } };
    if ((full.length + json.length) * 2 > scope.limit) return;
    const others = scopeKeys().filter((k) => k !== full).map((k) => {
      let t = 0;
      try { t = JSON.parse(scope.st.getItem(k)).t || 0; } catch (e) { /* hỏng → bỏ trước */ }
      return { k, t, n: size(k) };
    }).sort((a, b) => a.t - b.t);
    let total = others.reduce((s, o) => s + o.n, 0) + (full.length + json.length) * 2;
    while (total > scope.limit && others.length) { const o = others.shift(); total -= o.n; try { scope.st.removeItem(o.k); } catch (e) { /* bỏ qua */ } }
    for (let i = 0; i < 3; i++) {
      try { scope.st.setItem(full, json); return; } catch (e) {
        const o = others.shift(); // kho đầy: bỏ khóa cũ nhất rồi thử lại
        if (!o) return;
        try { scope.st.removeItem(o.k); } catch (e2) { /* bỏ qua */ }
      }
    }
  }
  /** Xóa khóa đệm trong phạm vi hiện tại; tên kết thúc bằng * là xóa theo tiền tố. */
  function cacheDel(...keys) {
    epoch++;
    if (!scope) return;
    scopeKeys().forEach((k) => {
      const name = k.slice(scope.prefix.length);
      if (keys.some((p) => (p.endsWith('*') ? name.indexOf(p.slice(0, -1)) === 0 : name === p))) { try { scope.st.removeItem(k); } catch (e) { /* bỏ qua */ } }
    });
  }
  /** Đăng xuất / lỗi AUTH: xóa mọi ld_c_* trong cả hai kho, và ld_lastResult. */
  function clearCache() {
    ['local', 'session'].forEach((kind) => {
      const st = storageOf(kind);
      if (!st) return;
      try {
        const del = [];
        for (let i = 0; i < st.length; i++) { const k = st.key(i); if (k && (k.indexOf(C_ROOT) === 0 || k === 'ld_lastResult')) del.push(k); }
        del.forEach((k) => st.removeItem(k));
      } catch (e) { /* bỏ qua */ }
    });
  }

  let viewId = 0;
  /** Gọi ở đầu mỗi lần chuyển màn: dữ liệu về muộn của màn cũ sẽ không vẽ đè màn mới. */
  function newView() { ++viewId; syncPill(false); return viewId; }
  /** Màn đang xem: lấy ở đầu màn, so lại sau mỗi `await` (đã chuyển màn thì không vẽ). */
  const currentView = () => viewId;
  const viewIs = (id) => id === viewId;

  // Chỉ báo "Đang cập nhật…" đếm theo từng màn: chỉ hiện khi màn ĐANG XEM còn lời gọi chưa xong
  const syncing = {};
  function syncPill(on, id) {
    if (id != null) {
      syncing[id] = Math.max(0, (syncing[id] || 0) + (on ? 1 : -1));
      if (!syncing[id]) delete syncing[id];
    }
    let el = document.getElementById('syncPill');
    if (!el) {
      if (!document.body) return;
      el = document.createElement('div');
      el.id = 'syncPill';
      el.className = 'sync-pill hidden';
      el.setAttribute('role', 'status');
      el.innerHTML = '<span class="spinner"></span><span>Đang cập nhật…</span>';
      // Gắn vào thanh đầu trang (treo ngay dưới nó); không có thanh đầu trang thì gắn vào body (góc dưới trái)
      (document.querySelector('.topbar') || document.body).appendChild(el);
    }
    el.classList.toggle('hidden', !syncing[viewId]);
  }

  /**
   * Có bản lưu thì vẽ ngay render(data, {stale:true}) rồi gọi loader() ngầm; dữ liệu mới khác thì vẽ lại (giữ vị trí cuộn).
   * Chưa có bản lưu thì vẽ opts.skeleton() rồi chờ loader(). Lỗi mạng khi đã có bản lưu: chỉ hiện thông báo nhẹ.
   */
  async function cached(key, loader, render, opts) {
    opts = opts || {};
    const my = viewId;
    let hit = cacheGet(key);
    if (hit) {
      try { render(hit.d, { stale: true }); } catch (e) {
        // bản lưu hỏng / sai định dạng: bỏ đi, tải lại như chưa có đệm
        hit = null;
        cacheDel(key);
      }
    }
    const tok = cacheToken(); // đổi người dùng / xóa đệm giữa chừng thì không ghi dữ liệu cũ vào kho
    if (hit) syncPill(true, my);
    else if (opts.skeleton) opts.skeleton();
    try {
      const d = await loader();
      cacheSet(key, d, tok);
      if (my === viewId && (!hit || JSON.stringify(hit.d) !== JSON.stringify(d))) {
        const y = window.scrollY;
        render(d, { stale: false });
        if (hit) window.scrollTo(0, y);
      }
      return d;
    } catch (e) {
      if (my !== viewId) return undefined; // đã sang màn khác (hoặc lỗi AUTH đã chuyển về đăng nhập): không vẽ lỗi đè lên
      if (hit && !e.auth && !e.unsupported) {
        // đang hiện bản lưu: giữ nguyên, chỉ báo nhẹ (mất mạng hoặc máy chủ tạm lỗi)
        toast(e.network ? 'Mất kết nối — đang hiện dữ liệu đã lưu trên máy.' : 'Chưa cập nhật được (' + e.message + ') — đang hiện dữ liệu đã lưu.');
        return hit.d;
      }
      throw e;
    } finally {
      if (hit) syncPill(false, my);
    }
  }

  /** Khung xương khi chưa có dữ liệu. kind: 'cards' (trang chủ), 'table' (bảng), 'stats' */
  function skeletonHtml(kind) {
    const line = (w) => `<div class="skeleton sk-line" style="width:${w}"></div>`;
    const stats = (n) => `<div class="stats">${'<div class="stat skeleton sk-stat"></div>'.repeat(n)}</div>`;
    let h = `<div class="sk-wrap" aria-busy="true" aria-label="Đang tải">${line('40%').replace('sk-line', 'sk-line sk-title')}`;
    if (kind === 'home') h += `<div class="card skeleton sk-card"></div>${line('100%')}<div class="card skeleton sk-card"></div>`;
    else if (kind === 'cards') h += stats(4) + line('25%') + `<div class="grid grid-3">${'<div class="card skeleton sk-card"></div>'.repeat(3)}</div>`;
    else if (kind === 'stats') h += stats(3) + '<div class="card skeleton sk-card"></div><div class="card skeleton sk-chart"></div>';
    else h += `<div class="table-wrap sk-table">${Array.from({ length: 6 }, () => `<div class="sk-row">${line('100%')}</div>`).join('')}</div>`;
    return h + '</div>';
  }

  /* ---------- định dạng ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = (n, d) => {
    if (n == null || n === '' || isNaN(n)) return '—';
    const v = Math.round(Number(n) * 100) / 100;
    return (d != null ? v.toFixed(d) : String(v)).replace('.', ',');
  };
  const fmtDateIso = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return String(iso);
    const p = (x) => String(x).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  const fmtClock = (sec) => {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const p = (x) => String(x).padStart(2, '0');
    return (h ? h + ':' + p(m) : p(m)) + ':' + p(s);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const scoreClass = (d) => (d >= 8 ? 'badge-good' : d < 5 ? 'badge-bad' : 'badge-primary');
  const gradeName = (d) => (d >= 9 ? 'Xuất sắc' : d >= 8 ? 'Giỏi' : d >= 6.5 ? 'Khá' : d >= 5 ? 'Trung bình' : 'Cần cố gắng');
  const LEVELS = { NB: 'Nhận biết', TH: 'Thông hiểu', VD: 'Vận dụng', VDC: 'Vận dụng cao' };
  const TYPES = { TN: 'Trắc nghiệm', DS: 'Đúng/Sai', TL: 'Trả lời ngắn' };
  const PRACTICE_KIEU = { TU_TAO: 'Tự tạo đề', CAU_SAI: 'Luyện câu đã sai', NHANH: 'Đề nhanh', KHAC_PHUC: 'Đề khắc phục' };
  const PARTS = { 1: 'PHẦN I. Trắc nghiệm nhiều phương án lựa chọn', 2: 'PHẦN II. Trắc nghiệm đúng sai', 3: 'PHẦN III. Trắc nghiệm trả lời ngắn' };

  /* ---------- chuẩn hóa kí hiệu khi hiển thị (không sửa dữ liệu) ----------
   * Câu lấy từ Word/PDF hay hỏng chỉ số và kí hiệu. Chỉ sửa chỗ CHẮC CHẮN: đoạn đọc PDF đảo thứ tự ("_m t Δ") thì để nguyên cho giáo viên sửa. */
  // Phông Symbol cũ của Word: kí tự nằm ở vùng riêng U+F0xx, máy không có phông đó hiện ô trống (mất dấu >, ⇒, Φ…)
  const SYMBOL = (() => {
    const m = {};
    const day = (tu, ds) => Array.from(ds).forEach((c, i) => { if (c !== '·') m[tu + i] = c; }); // "·" = bỏ qua, không đổi
    day(0x20, ' !∀#∃%&∋()∗+,−./0123456789:;<=>?≅ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ[∴]⊥_·αβχδεφγηιϕκλμνοπθρστυϖωξψζ{|}∼');
    day(0xA1, 'ϒ′≤⁄∞ƒ▪♦♥♠↔←↑→↓°±″≥×∝∂•÷≠≡≈…');
    day(0xC4, '⊗⊕∅∩∪⊃⊇⊄⊂⊆∈∉∠∇');
    day(0xD5, '∏√⋅·∧∨⇔⇐⇑⇒⇓·⟨');
    m[0xE0] = '→'; m[0xE5] = '∑'; m[0xF1] = '⟩'; m[0xF2] = '∫'; // E0: mũi tên tự sửa của Word (phông Wingdings)
    // ngoặc lớn ghép từ 3 mảnh: mảnh trên thành ngoặc thường, mảnh giữa và dưới bỏ
    Object.assign(m, { 0xE6: '(', 0xE7: '', 0xE8: '', 0xE9: '[', 0xEA: '', 0xEB: '', 0xEC: '{', 0xED: '', 0xEE: '', 0xEF: '', 0xF6: ')', 0xF7: '', 0xF8: '', 0xF9: ']', 0xFA: '', 0xFB: '' });
    return m;
  })();
  const suaPhongSymbol = (t) => t.replace(/[\uF020-\uF0FF]/g, (c) => { const x = SYMBOL[c.charCodeAt(0) - 0xF000]; return x == null ? c : x; });

  const CO_DAU = '\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u01B0\\u1EA0-\\u1EF9'; // chữ Latin có dấu, không gồm ×, ÷ và chữ Hy Lạp
  const VIET = new RegExp(`[${CO_DAU}]`);
  const TEX_TACH = new RegExp(`\\\\(?:text\\w*|math(?:rm|bf|sf|it|tt)|mbox|operatorname\\*?|begin|end|label|tag|(?:text)?color)\\s*\\{(?:[^{}]|\\{[^{}]*\\})*\\}|\\\\(?:[A-Za-z]+|.)|[A-Za-z${CO_DAU}]+(?: +[A-Za-z${CO_DAU}]+)*`, 'g');
  /** Công thức LaTeX (có hoặc không có dấu $) → bản KaTeX hiển thị đúng. Dùng chung cho rich() và bước kiểm khi nhập đề Word. */
  function chuanToan(tex) {
    let t = String(tex)
      .replace(/(\d),\{(\d[\d.]*)\}(?=\s*\^)/g, '$1,$2') // 3,{34.10}^{5}: ngoặc thừa làm hở "3, 34"
      .replace(/(\d),(?=\d)/g, '$1{,}') // dấu phẩy thập phân kiểu Việt Nam: 2,67 → 2{,}67
      .replace(/(\\[,;:!])\s*(?=[\^_])/g, '$1{}') // 80\,^{\circ}: KaTeX báo lỗi, hiện nguyên mã chữ đỏ
      .replace(/(^|[^\\])%/g, '$1\\%') // "%" không có "\\" thì LaTeX coi là chú thích, mất phần sau
      .replace(/\\mspace\{(-?[\d.]+)mu\}/g, '\\mkern$1mu ').replace(/\\((?:R|r)ightarrow)(?=[A-Z\d])/g, '\\$1 ').replace(/\\\?/g, '?') // lệnh KaTeX không có hoặc dính chữ
      .replace(/\\mathcal\{\s*([=+\-−]*)\s*([A-Z])\s*([=+\-−]*)\s*\}/g, (m, a, c, b) => `${a}\\mathcal{${c}}${b}`); // \mathcal{= E -}: dấu nằm trong ngoặc, lệch khoảng cách
    // giữ nguyên \text{…}, \mathrm{…}, \begin{…} và mọi lệnh; phần còn lại: tên hàm và chữ tiếng Việt phải đứng
    t = t.replace(TEX_TACH, (m, off, all) => {
      if (m[0] === '\\') return /^\\text\{[^{}$]*·/.test(m) ? m.replace(/·/g, '}{\\cdot}\\text{') : m; // \text{J/(kg·K)}: KaTeX không có "·" trong \text
      const sauMu = /[_^]\s*$/.test(all.slice(0, off));
      if (!VIET.test(m)) return m.replace(/(^| )(sin|cos|tan|cot|ln|log|max|min)(?= |$)/g, sauMu ? '$1{\\$2}' : '$1\\$2 ');
      // cụm có chữ tiếng Việt: giữ kí hiệu một chữ cái ở hai đầu ("F đến s") là kí hiệu
      const [, dau, giua, cuoi] = /^((?:[A-Za-z] +)*)([\s\S]*?)((?: +[A-Za-z])*)$/.exec(m);
      const chu = `\\text{${dau ? ' ' : ''}${giua}${cuoi ? ' ' : ''}}`;
      return dau + (sauMu && !dau ? `{${chu}}` : chu) + cuoi;
    });
    return phanSoTo(t);
  }
  /** Phân số nằm trong dòng chữ hiện to như phân số viết riêng (giáo viên chốt 28/12/2026). Phân số trong số mũ, chỉ số hoặc trong một phân số khác giữ cỡ nhỏ. */
  function phanSoTo(t) {
    if (!t.includes('\\frac')) return t;
    const nho = []; // mỗi ngoặc đang mở: bên trong có phải chỗ chữ nhỏ không
    let cho = 0; // số nhóm kế tiếp là số mũ, chỉ số, tử số hoặc mẫu số
    return t.replace(/\\[A-Za-z]+|\\?[^\s]/g, (m) => {
      if (m === '{') { nho.push(cho > 0 || !!nho[nho.length - 1]); if (cho) cho--; return m; }
      if (m === '}') { nho.pop(); return m; }
      if (m === '^' || m === '_') { cho = 1; return m; }
      if (m === '\\frac') { const to = !cho && !nho[nho.length - 1]; cho = 2; return to ? '\\dfrac' : m; }
      if (cho) cho--;
      return m;
    });
  }

  /* Chỉ số viết thường ngoài công thức: "t1", "m_A", "10^-6", "kg/m3". Trả về chữ có dấu mốc \u0004…\u0005 (dưới), \u0006…\u0007 (trên);
   * rich() đổi mốc thành <sub>/<sup> sau khi đã thoát HTML. toanCuc: cả đoạn (kể cả công thức) để tìm bằng chứng chữ đó có đánh số. */
  const DUOI = (x) => `\u0004${x}\u0005`, TREN = (x) => `\u0006${x}\u0007`;
  const SO_MU = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function chiSoThuong(doan, toanCuc) {
    if (!/[\d_^]/.test(doan)) return doan;
    // không đụng link, ảnh
    return doan.split(/(!\[[^\]]*\]\([^)]*\)|https?:\/\/\S+)/).map((t, i) => {
      if (i % 2) return t;
      t = t.replace(/(\d) ?\^(?:°|\{?[oO𝑜]\}?(?= ?C(?![\p{L}\d])))/gu, '$1°'); // 1^°C, 25^oC
      // mũ gõ bằng "^": 10^-6, 10^−⁴, s^-1, x^2; bỏ qua "A^1/3", "lượng^60" và mũ là chữ (thường là đoạn đọc PDF hỏng)
      t = t.replace(/((?:^|[^\p{L}\d])(?:\d*10|[\p{L}]{1,3})|\))\^(\{?)([-−–+]?)([\d⁰¹²³⁴⁵⁶⁷⁸⁹]{1,3})(\}?)(?![\d⁰¹²³⁴⁵⁶⁷⁸⁹/]|[.,]\d)/gu, (m, truoc, mo, dau, so, dong) =>
        (!!mo !== !!dong ? m : truoc + TREN((/[-−–]/.test(dau) ? '−' : dau) + so.replace(/\D/g, (c) => SO_MU.indexOf(c)))));
      // chỉ số gõ bằng "_": m_A, t_1, c_đồng, E_{lk}
      t = t.replace(/(^|[^\p{L}\d_^\u0005\u0007])(\p{L})_(?:\{([^{}\n]{1,8})\}|(\p{Lu}|\d{1,2}|\p{Ll}{1,4}))(?![\p{L}\d_])/gu, (m, a, chu, x, y) => a + chu + DUOI(x || y));
      // đơn vị diện tích, thể tích, gia tốc
      t = t.replace(/(^|[^\p{L}\d])((?:kg|g|N|W|J|Wb|A|T)\/(?:m|cm|dm|mm)|(?:m|cm|km|rad)\/s|(?:cm|dm|mm|km))([23])(?![\p{L}\d]|[.,]\d)/gu, (m, a, dv, so) => a + dv + TREN(so));
      // công thức hoá học quen thuộc
      t = t.replace(/(^|[^\p{L}\d\-])(H2O|CO2|SO2|O2|H2|N2)(?![\p{L}\d\-]|[.,]\d)/gu, (m, a, ct) => a + ct.replace(/2/, DUOI('2')));
      // t1, m2, V0, p1V1: chữ cái đi với 0 hoặc 1 chắc chắn là chỉ số; với 2–9 chỉ khi đoạn có đánh số 1 cho chính chữ ấy ("v2" đứng một mình có thể là v²)
      return t.replace(/(^|[^\p{L}\d_^\\\u0005\u0007.,\-]|[^\d][.,\-])((?:\p{L}\d){1,3})(?![\p{L}\d]|[.,]\d|-\d)/gu, (m, a, cum, off) => {
        const cap = cum.match(/\p{L}\d/gu);
        const chac = cap.every((c) => c[1] === '0' || c[1] === '1' || cum.includes(c[0] + '1')
          || (toanCuc(c[0]) && !(/[ms]/.test(c[0]) && /\d\s?$/.test(t.slice(0, off) + a))));
        return chac ? a + cap.map((c) => c[0] + DUOI(c[1])).join('') : m;
      });
    }).join('');
  }
  /** Hàm hỏi: chữ cái này có được đánh số 1 ở đâu trong đoạn không ("t1", "t₁", "t_1", "t_{1}"). */
  function coDanhSo(ca) {
    const nho = {};
    return (chu) => (chu in nho ? nho[chu] : (nho[chu] = new RegExp(`(?:^|[^\\p{L}\\\\])${chu}(?:1|₁|_1|_\\{1\\})(?!\\d)`, 'u').test(ca)));
  }

  // Ghi chú soạn đề "[CẦN GV KIỂM TRA] …" tới hết dòng: chỉ giáo viên thấy (admin.js bật App.giuGhiChu)
  const GHI_CHU_GV = /[ \t]*\[\s*CẦN\s+GV\s+KIỂM\s+TRA\s*\][^\n]*/gi;
  /** Đoạn đã bị cắt ngắn: bỏ công thức dở dang ở cuối để không hiện mã LaTeX. */
  const catCongThuc = (t) => { const s = String(t == null ? '' : t); return (s.match(/\$/g) || []).length % 2 ? s.slice(0, s.lastIndexOf('$')).trimEnd() : s; };

  /**
   * Nội dung câu hỏi: giữ xuống dòng, cho phép **đậm**, *nghiêng*, ảnh ![](url); công thức $...$ do KaTeX hiển thị.
   * Khối bảng (định dạng kho câu hỏi): dòng "[BẢNG] Cột 1 | Cột 2" rồi các dòng "ô | ô" liền sau → <table>.
   * Bảng kẻ gạch (bảng đơn giản kiểu pandoc, gạch có thể đã thành "–" và khoảng trắng canh cột bị gộp) → <table>,
   * xem dashTable() bên dưới.
   */
  function rich(text) {
    // tách công thức ra trước để không bị định dạng nhầm
    const keep = [];
    let goc = suaPhongSymbol(String(text == null ? '' : text));
    if (!App.giuGhiChu) goc = goc.replace(GHI_CHU_GV, '');
    const danhSo = coDanhSo(goc);
    const s = goc.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/g, (m) => { keep.push(m); return `\u0000${keep.length - 1}\u0000`; });
    const inline = (t) => {
      let h = esc(chiSoThuong(t, danhSo));
      h = h.replace(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g, (m, alt, url) => `<img src="${url}" alt="${alt}" loading="lazy">`);
      h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
      h = h.replace(/(^|[^*\\])\*([^*\n]+)\*/g, '$1<i>$2</i>');
      h = h.replace(/\u0004([^\u0005]*)\u0005/g, '<sub>$1</sub>').replace(/\u0006([^\u0007]*)\u0007/g, '<sup>$1</sup>');
      return h.replace(/\n/g, '<br>');
    };
    const lines = s.split('\n').map((l) => l.replace(/\r$/, ''));
    const out = [];
    let buf = [];
    const flush = () => { if (buf.length) out.push(inline(buf.join('\n'))); buf = []; };
    const table = (head, body, n) => {
      const tr = (r, tag) => `<tr>${Array.from({ length: n }, (_, j) => `<${tag}>${inline(r[j] || '')}</${tag}>`).join('')}</tr>`;
      return `<div class="table-wrap q-table-wrap"><table class="q-table">${head ? `<thead>${tr(head, 'th')}</thead>` : ''}<tbody>${body.map((r) => tr(r, 'td')).join('')}</tbody></table></div>`;
    };
    const blank = () => { if (buf.length && buf[buf.length - 1].trim() === '') buf.pop(); }; // dòng trống ngay trước bảng
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^\s*\[BẢNG\]\s*(.*)$/i);
      if (!m) {
        const t = dashTable(lines, i, buf.length ? buf[buf.length - 1] : null, keep);
        if (!t) { buf.push(lines[i]); continue; }
        if (t.popPrev) buf.pop(); // dòng gạch viền trên
        blank();
        flush();
        out.push(table(t.head, t.body, t.n));
        i = t.end;
        continue;
      }
      blank();
      flush();
      const rows = m[1].trim() ? [m[1]] : [];
      while (i + 1 < lines.length && lines[i + 1].indexOf('|') >= 0 && lines[i + 1].trim()) rows.push(lines[++i]);
      const cells = rows.map((r) => r.split('|').map((c) => c.trim()));
      out.push(table(cells[0], cells.slice(1), Math.max(1, ...cells.map((r) => r.length))));
    }
    flush();
    return out.join('').replace(/\u0000(\d+)\u0000/g, (m, i) => esc(chuanToan(keep[+i])));
  }

  /** Trích đầu câu trong danh sách: có công thức, không hình, không bảng, tối đa n kí tự (công thức cuối bị cắt dở thì bỏ). Gọi math() sau khi đưa vào trang. */
  function richGon(text, n) {
    let t = String(text == null ? '' : text).replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    const bang = t.search(/\[BẢNG\]/i); // từ bảng trở đi thì bỏ (chữ đã dồn một dòng, không vẽ lại bảng được)
    if (bang >= 0) t = t.slice(0, bang).trim();
    const dai = bang >= 0 || (!!n && t.length > n);
    if (n) t = t.slice(0, n);
    const c = catCongThuc(t);
    return rich(c) + (dai || c !== t ? ' …' : '');
  }

  /* ---------- bảng kẻ gạch (bảng đơn giản kiểu pandoc, đã hỏng khoảng trắng) ----------
   * Dòng gạch: chỉ gồm "-", "–", "—" và khoảng trắng, có ít nhất một đoạn gạch dài ≥ 3.
   *   1 đoạn = dòng viền; ≥ 2 đoạn = dòng chia cột (số đoạn = số cột).
   * Có tiêu đề: [viền] → tiêu đề → chia cột → dữ liệu → viền. Thiếu viền trên thì bắt buộc có viền dưới (1 đoạn);
   *   có viền trên thì bảng cũng có thể kết thúc ở dòng trống / hết đoạn.
   * Không tiêu đề: chia cột → dữ liệu → dòng gạch đóng (bắt buộc).
   * Một dòng gạch đơn lẻ, "----- HẾT -----", bảng không có hàng dữ liệu nào: giữ nguyên là chữ.
   * Dòng chữ đi vào đây đã thay công thức bằng \u0000k\u0000 (keep[k]) nên tách theo khoảng trắng không cắt công thức. */
  function dashSegs(l) {
    if (l == null || !/^[ \t]*[-–—]+(?:[ \t]+[-–—]+)*[ \t]*$/.test(l)) return null;
    const segs = [];
    l.replace(/[-–—]+/g, (m, off) => { segs.push({ s: off, e: off + m.length }); return m; });
    return segs.some((x) => x.e - x.s >= 3) ? segs : null;
  }
  function dashTable(lines, i, prev, keep) {
    const cur = lines[i];
    if (!cur.trim()) return null;
    const own = dashSegs(cur);
    const ps = dashSegs(prev);
    const topBorder = !!(ps && ps.length === 1);
    let head = null, sep, k;
    if (!own) {
      const s1 = dashSegs(lines[i + 1]);
      if (!s1 || s1.length < 2) return null;
      head = cur; sep = s1; k = i + 2;
    } else if (own.length >= 2) { sep = own; k = i + 1; }
    else return null;
    const rows = [];
    let close = null;
    for (; k < lines.length; k++) {
      if (!lines[k].trim()) break;
      const c = dashSegs(lines[k]);
      if (c) { close = c; break; }
      rows.push(lines[k]);
    }
    if (!rows.length) return null;
    if (head) {
      if (!topBorder && !(close && close.length === 1)) return null;
    } else if (!close) return null;
    const n = sep.length;
    const split = (l) => splitCells(l, sep, keep);
    return { head: head ? split(head) : null, body: rows.map(split), n, popPrev: topBorder, end: close ? k : k - 1 };
  }
  function splitCells(line, sep, keep) {
    const n = sep.length;
    const L = line.trimEnd();
    const olen = (t) => t.replace(/\u0000(\d+)\u0000/g, (m, j) => keep[+j] || m).length; // độ dài theo chữ gốc (công thức chưa thay)
    if (/\S[ \t]{2,}\S/.test(L)) {
      // còn khoảng trắng canh cột: tách theo vị trí các đoạn gạch
      const pieces = [];
      L.replace(/\S+(?: \S+)*/g, (m, off) => { pieces.push({ t: m, s: olen(L.slice(0, off)) }); return m; });
      if (pieces.length === n) return pieces.map((p) => p.t);
      const cells = Array(n).fill('');
      pieces.forEach((p) => {
        const e = p.s + olen(p.t);
        let best = 0, bestScore = -Infinity;
        sep.forEach((g, j) => {
          const ov = Math.min(e, g.e) - Math.max(p.s, g.s);
          const score = ov > 0 ? ov : -Math.min(Math.abs(p.s - g.e), Math.abs(e - g.s));
          if (score > bestScore) { bestScore = score; best = j; }
        });
        cells[best] = cells[best] ? cells[best] + ' ' + p.t : p.t;
      });
      return cells;
    }
    const tok = L.trim().split(/[ \t]+/);
    if (tok.length <= n) return tok;
    // nhóm theo công thức: "Lần đo $U$ (V) $I$ (mA)" → "Lần đo" | "$U$ (V)" | "$I$ (mA)"
    const isF = (t) => /^\u0000\d+\u0000$/.test(t);
    const groups = [];
    tok.forEach((t) => { if (!groups.length || (isF(t) && groups[groups.length - 1].length)) groups.push([]); groups[groups.length - 1].push(t); });
    if (groups.length === n) return groups.map((g) => g.join(' '));
    // n − 1 ô cuối là số: phần đầu dồn vào ô đầu ("Lần thứ 1 5,88 120")
    const isNum = (t) => isF(t) || /^[-+−–]?\d[\d.,]*%?$/.test(t);
    const tail = tok.slice(tok.length - (n - 1));
    if (tail.every(isNum)) return [tok.slice(0, tok.length - (n - 1)).join(' ')].concat(tail);
    return [L.trim()]; // không tách được: cả dòng vào ô đầu, không làm mất chữ
  }

  // KaTeX tải sau mã của web: khung nào cần vẽ công thức trước lúc đó thì chờ ở đây, KaTeX tới thì vẽ bù.
  const mathCho = new Set();
  function mathReady() {
    const ds = Array.from(mathCho);
    mathCho.clear();
    ds.forEach((el) => { if (el.isConnected) math(el); });
  }

  /* Mọi chữ trong công thức để đứng, kể cả kí hiệu đại lượng (giáo viên chốt 28/12/2026). CSS đổi phông .mathnormal sang KaTeX_Main;
   * bảng dưới thay kích thước chữ nghiêng của KaTeX 0.16.9 bằng của chữ đứng, nếu không chỉ số bị kéo lệch vào chân chữ (V₁, F₂).
   * "mã chữ hệ 36:sâu,cao,lệch nghiêng,lệch dấu,rộng" (phần nghìn em), lấy từ phông Main-Regular; chữ Hy Lạp thường lấy từ Math-Italic, bỏ độ nghiêng. */
  const CHU_DUNG = 'w:0,0,0,0,250;1c:0,644,0,0,500;1d:0,644,0,0,500;1e:0,644,0,0,500;1f:0,644,0,0,500;1g:0,644,0,0,500;1h:0,644,0,0,500;1i:0,644,0,0,500;1j:0,644,0,0,500;1k:0,644,0,0,500;1l:0,644,0,0,500;1t:0,683,0,0,750;1u:0,683,0,0,708;1v:0,683,0,0,722;1w:0,683,0,0,764;1x:0,683,0,0,681;1y:0,683,0,0,653;1z:0,683,0,0,785;20:0,683,0,0,750;21:0,683,0,0,361;22:0,683,0,0,514;23:0,683,0,0,778;24:0,683,0,0,625;25:0,683,0,0,917;26:0,683,0,0,750;27:0,683,0,0,778;28:0,683,0,0,681;29:194,683,0,0,778;2a:0,683,0,0,736;2b:0,683,0,0,556;2c:0,683,0,0,722;2d:0,683,0,0,750;2e:0,683,14,0,750;2f:0,683,14,0,1028;2g:0,683,0,0,750;2h:0,683,25,0,750;2i:0,683,0,0,611;2p:0,431,0,0,500;2q:0,694,0,0,556;2r:0,431,0,0,444;2s:0,694,0,0,556;2t:0,431,0,0,444;2u:0,694,78,0,306;2v:194,431,14,0,500;2w:0,694,0,0,556;2x:0,668,0,0,278;2y:194,668,0,0,306;2z:0,694,0,0,528;30:0,694,0,0,278;31:0,431,0,0,833;32:0,431,0,0,556;33:0,431,0,0,500;34:194,431,0,0,556;35:194,431,0,0,528;36:0,431,0,0,392;37:0,431,0,0,394;38:0,615,0,0,389;39:0,431,0,0,556;3a:0,431,14,0,528;3b:0,431,14,0,722;3c:0,431,0,0,528;3d:194,431,14,0,528;3e:0,431,0,0,444;4g:0,0,0,0,250;pf:0,683,0,0,625;pg:0,683,0,0,833;pk:0,683,0,0,778;pn:0,683,0,0,694;pq:0,683,0,0,667;ps:0,683,0,0,750;pv:0,683,0,0,722;px:0,683,0,0,778;py:0,683,0,0,722;q0:0,683,0,0,778;q1:0,683,0,0,722;q9:0,431,0,0,640;qa:194,694,0,0,566;qb:194,431,0,0,518;qc:0,694,0,0,444;qd:0,431,0,0,466;qe:194,694,0,0,438;qf:194,431,0,0,497;qg:0,694,0,0,469;qh:0,431,0,0,354;qi:0,431,0,0,576;qj:0,694,0,0,583;qk:194,431,0,0,603;ql:0,431,0,0,494;qm:194,694,0,0,438;qn:0,431,0,0,485;qo:0,431,0,0,570;qp:194,431,0,0,517;qq:97,431,0,0,363;qr:0,431,0,0,571;qs:0,431,0,0,437;qt:0,431,0,0,540;qu:194,431,0,0,654;qv:194,431,0,0,626;qw:194,694,0,0,651;qx:0,431,0,0,622;r5:0,694,0,0,591;r9:194,694,0,0,596;ra:0,431,0,0,828;s1:194,431,0,0,517;s5:0,431,0,0,406;18hd:0,431,0,0,322;18on:194,431,0,0,384';
  function chuDung() {
    const k = window.katex;
    if (!k || !k.__setFontMetrics || k.chuDung) return;
    k.chuDung = true;
    const bang = {};
    CHU_DUNG.split(';').forEach((x) => { const [ma, so] = x.split(':'); bang[parseInt(ma, 36)] = so.split(',').map((n) => n / 1000); });
    k.__setFontMetrics('Math-Italic', bang);
  }
  function math(el) {
    if (!el) return;
    if (!window.renderMathInElement) { mathCho.add(el); return; }
    try {
      chuDung();
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false,
        maxSize: 10, maxExpand: 200 // Pha 16 (G-16): chữ học sinh qua KaTeX, chặn \rule khổng lồ
      });
      // KaTeX đặt tên lớp "overlay" cho mũi tên \\vec, trùng tên nền hộp thoại của web: mũi tên bay lên góc màn hình
      el.querySelectorAll('.katex-html .overlay').forEach((x) => x.classList.replace('overlay', 'mui-ten'));
      // KaTeX thiếu chữ tiếng Việt có dấu: cả cụm dùng một phông có chân để chữ không cao thấp lẫn lộn
      el.querySelectorAll('.katex-html .text').forEach((x) => { if (VIET.test(x.textContent)) x.classList.add('viet'); });
    } catch (e) { /* bỏ qua lỗi công thức */ }
  }

  /* ---------- giao diện nhỏ ---------- */
  function toast(msg, type) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('role', 'status'); document.body.appendChild(wrap); }
    const t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => t.remove(), type === 'err' ? 6000 : 3500);
  }

  function modal(html, opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const ov = document.createElement('div');
      ov.className = 'overlay';
      ov.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
      document.body.appendChild(ov);
      const truoc = document.activeElement; // Pha 16 (K-6): giữ focus trong hộp, đóng thì trả focus về nút đã mở
      const FOC = 'a[href],summary,button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
      const focs = () => Array.from(ov.querySelectorAll(FOC)).filter((x) => !x.hidden && x.offsetParent !== null
        && !(x.type === 'radio' && !x.checked && x.name && ov.querySelector(`input[type=radio][name="${CSS.escape(x.name)}"]:checked`))); // nhóm radio chỉ có một chỗ dừng Tab
      const close = (v) => {
        ov.remove(); document.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', onDi); resolve(v);
        if (truoc && truoc.focus && document.contains(truoc)) { try { truoc.focus(); } catch (e) { /* bỏ qua */ } }
      };
      const onKey = (e) => {
        if (Array.from(document.querySelectorAll('.overlay')).pop() !== ov) return; // có hộp khác mở đè lên: hộp trên cùng nhận phím
        if (e.key === 'Escape' && !opts.sticky) { close(null); return; }
        if (e.key === 'Tab') {
          const f = focs();
          if (!f.length) { e.preventDefault(); return; }
          const i = f.indexOf(document.activeElement);
          if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && (i < 0 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
        }
      };
      const onDi = () => close(null); // bấm Back hoặc sang màn khác: hộp không nằm đè lên màn mới
      document.addEventListener('keydown', onKey);
      window.addEventListener('hashchange', onDi);
      const luc = Date.now();
      ov.addEventListener('click', (e) => {
        if (e.target === ov && !opts.sticky && Date.now() - luc > 500) close(null); // chạm hai lần vào nút mở hộp: lần thứ hai không đóng hộp
        const b = e.target.closest('[data-close]');
        if (b) close(b.getAttribute('data-close'));
      });
      if (opts.onOpen) opts.onOpen(ov.querySelector('.modal'), close);
      math(ov);
      if (!ov.contains(document.activeElement)) {
        const md = ov.querySelector('.modal'), f = md.querySelector('[autofocus]') || focs()[0];
        if (f) f.focus(); else { md.tabIndex = -1; md.focus(); }
      }
    });
  }

  function confirmBox(title, text, okText, danger) {
    return modal(`<h2>${esc(title)}</h2><p>${text}</p>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-close="ok">${esc(okText || 'Đồng ý')}</button></div>`).then((v) => v === 'ok');
  }

  const loadingHtml = (t) => `<div class="loading"><div class="spinner"></div><div>${esc(t || 'Đang tải…')}</div></div>`;

  /** Giờ trong Sheet → Date: dạng ISO, hoặc "dd/MM/yyyy HH:mm" thầy gõ tay (giờ Việt Nam, như parseDate_ của máy chủ). Không đọc được → null. */
  function docGio(v) {
    if (!v) return null;
    const m = String(v).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    const d = m ? new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], (+m[4] || 0) - 7, +m[5] || 0, +m[6] || 0)) : new Date(v);
    return isNaN(d) ? null : d;
  }

  /** Vừa phát hành bản mới mà trình duyệt còn nhớ trang HTML cũ (thiếu file mới): tải lại một lần. Trả true nếu đang tải lại. */
  function taiLaiBanMoi() {
    try {
      if (sessionStorage.getItem('ld_tailai')) return false;
      sessionStorage.setItem('ld_tailai', '1'); location.reload(); return true;
    } catch (e) { return false; }
  }

  async function withBusy(btn, fn) {
    const old = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner" style="width:18px;height:18px;border-width:3px"></span> Đang xử lý…'; }
    try { return await fn(); }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = old; } }
  }

  /* ---------- Google ---------- */
  let gsiPromise = null;
  function loadGoogle() {
    if (gsiPromise) return gsiPromise;
    gsiPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve(window.google);
      s.onerror = () => reject(new Error('Không tải được Google Sign-In'));
      document.head.appendChild(s);
    });
    return gsiPromise;
  }
  async function renderGoogleButton(el, clientId, callback) {
    if (!clientId || !el) return false;
    try {
      const google = await loadGoogle();
      google.accounts.id.initialize({ client_id: clientId, callback: (r) => callback(r.credential), ux_mode: 'popup' });
      google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'vi', width: Math.min(320, el.clientWidth || 320) });
      return true;
    } catch (e) { el.innerHTML = `<span class="muted small">${esc(e.message)}</span>`; return false; }
  }

  /* ---------- hiển thị kết quả (dùng cho cả HS và GV) ---------- */
  function barsHtml(groups, labelKey) {
    if (!groups || !groups.length) return '<div class="muted small">Chưa có dữ liệu.</div>';
    return '<div class="bars">' + groups.map((g) => {
      const cls = g.pct >= 80 ? 'hi' : g.pct < 50 ? 'lo' : '';
      return `<div class="bar-row"><div>${esc(g[labelKey || 'name'])} <span class="muted small">(${g.count} câu)</span></div>
        <div class="bar" role="img" aria-label="${g.pct}%"><i class="${cls}" style="width:${g.pct > 0 ? Math.max(2, g.pct) : 0}%"></i></div><b class="num">${g.pct}%</b></div>`;
    }).join('') + '</div>';
  }

  const FB_ICON = { good: '✓', warn: '!', info: 'i', tip: '➜' };
  function feedbackHtml(list) {
    if (!list || !list.length) return '';
    return '<ul class="fb-list">' + list.map((f) => `<li class="fb-${f.type}"><span class="ic">${FB_ICON[f.type] || '•'}</span><span>${esc(f.text)}</span></li>`).join('') + '</ul>';
  }

  function questionReviewHtml(it) {
    const head = `<div class="q-head"><span><span class="q-num">Câu ${it.stt}</span>
      <span class="badge">${TYPES[it.loai] || it.loai}</span> ${it.chuDe ? `<span class="badge">${esc(it.chuDe)}</span>` : ''}
      ${it.mucDo ? `<span class="badge">${LEVELS[it.mucDo] || esc(it.mucDo)}</span>` : ''}</span>
      ${it.score == null ? '' : `<span class="review-tag ${it.correct ? 'ok' : 'no'}">${it.correct ? '✓ Đúng' : (it.score > 0 ? '◐ Đúng một phần' : '✗ Sai')} · ${fmtNum(it.score)}/${fmtNum(it.max)}</span>`}</div>`;
    let body = `<div class="q-body">${rich(it.noiDung)}</div>${it.hinhAnh ? `<img class="q-img" src="${esc(it.hinhAnh)}" alt="Hình câu ${it.stt}" loading="lazy">` : ''}`;
    if (it.go) {
      // bài luyện tập: câu đã bị xóa khỏi pool / đề nguồn đã sửa (Pha 4)
      body = `<div class="notice warn q-gone">Câu đã bị gỡ khỏi ngân hàng.</div><div class="muted small" style="margin-top:6px">Trả lời: <b>${esc(it.loai === 'DS' ? String(it.answer || '').replace(/D/g, 'Đ') : it.answer || '(bỏ trống)')}</b></div>`;
    } else if (it.an) {
      // câu đang nằm trong đề thi chưa kết thúc: không có đáp án / lời giải (Pha 4, R-2)
      if (it.loai !== 'TL') body += '<div>' + ['A', 'B', 'C', 'D'].map((k, i) => `<div class="small"><b>${it.loai === 'DS' ? 'abcd'[i] + ')' : k + '.'}</b> ${rich(it[k])}</div>`).join('') + '</div>';
      body += `<div class="small" style="margin-top:6px">Trả lời: <b>${esc(it.loai === 'DS' ? String(it.answer || '').replace(/D/g, 'Đ') : it.answer || '(bỏ trống)')}</b></div>
        <div class="notice q-hidden" style="margin-top:6px">${esc(it.anNote || 'Đáp án và lời giải sẽ hiện khi đề thi chứa câu này kết thúc.')}</div>`;
    } else if (it.loai === 'TN') {
      body += '<div class="opts">' + ['A', 'B', 'C', 'D'].map((k) => {
        const cls = k === it.dapAn ? 'right' : (k === it.answer ? 'wrong' : '');
        return `<button class="opt ${cls}" disabled><span class="key">${k}</span><span>${rich(it[k])}</span></button>`;
      }).join('') + '</div>';
      if (!it.answer) body += '<div class="muted small" style="margin-top:6px">Chưa chọn đáp án.</div>';
    } else if (it.loai === 'DS') {
      const ans = String(it.answer || '____').split('');
      const key = String(it.dapAn || '').split('');
      body += '<div>' + ['A', 'B', 'C', 'D'].map((k, i) => {
        const btn = (v) => {
          let cls = '';
          if (ans[i] === v) cls = ans[i] === key[i] ? 'right' : 'wrong';
          else if (key[i] === v) cls = 'key-mark';
          return `<button class="${cls}" disabled>${v === 'D' ? 'Đ' : 'S'}</button>`;
        };
        return `<div class="tf-row"><div class="tf-text"><b>${'abcd'[i]})</b> ${rich(it[k])}</div><div class="tf-btns">${btn('D')}${btn('S')}</div></div>`;
      }).join('') + '</div><div class="muted small">Đáp án đúng: <b>' + key.map((x) => (x === 'D' ? 'Đ' : 'S')).join(' ') + '</b> · Đúng ' + (it.nCorrect || 0) + '/4 ý.</div>';
    } else {
      body += `<div>Trả lời: <b>${esc(it.answer || '(bỏ trống)')}</b> · Đáp án: <b>${esc(String(it.dapAn || '').split('|').join(' hoặc '))}</b></div>`;
    }
    const lg = it.loiGiai ? rich(it.loiGiai).trim() : ''; // chỉ có ghi chú của giáo viên thì không hiện khung trống
    if (lg) body += `<div class="solution"><b>Lời giải:</b> ${lg}</div>`;
    return `<div class="q" id="rv-${it.stt}" data-status="${itemStatus(it)}">${head}${body}</div>`;
  }

  /** ok | part (đúng một phần) | wrong | blank (bỏ trống) */
  function itemStatus(it) {
    const blank = !it.answer || /^_+$/.test(String(it.answer));
    if (it.score >= it.max - 1e-9 && it.max > 0) return 'ok';
    if (blank) return 'blank';
    return it.score > 0 ? 'part' : 'wrong';
  }

  /** Số câu chưa đúng xem được lời giải ở trang kết quả; 0 thì trang không có nút "Xem lời giải…". */
  const nutLoiGiai = (v) => (v.reveal && !v.giuDiem ? (v.items || []).filter((it) => itemStatus(it) !== 'ok' && !it.an && !it.go).length : 0);

  /* ---------- khung "Mục tiêu" ---------- */
  function goalHtml(v, opts) {
    const g = v.goal;
    if (!g) return '';
    const pctChu = Math.max(0, Math.min(100, Math.round(v.diem / g.mucTieu * 100))), pct = Math.max(3, pctChu); // thanh luôn thấy được, chữ ghi đúng
    if (g.dat) {
      const next = Math.min(10, Math.ceil((v.diem + 0.5) * 2) / 2);
      const msg = g.chenh >= 1.5 ? `Em đã vượt xa mục tiêu! Lần sau hãy thử thách bản thân với mục tiêu <b>${fmtNum(next)}</b> điểm.`
        : v.diem >= 10 ? 'Điểm tuyệt đối — xuất sắc! Thử sức với đề khó hơn nhé.'
        : `Giữ vững phong độ này nhé! Lần sau có thể đặt mục tiêu <b>${fmtNum(next)}</b> điểm.`;
      return `<div class="card goal-card goal-ok"><div class="goal-head"><span class="goal-ic">🎉</span><div>
        <h2>Đạt mục tiêu!</h2><div>Mục tiêu <b>${fmtNum(g.mucTieu)}</b> · Đạt <b>${fmtNum(v.diem)}</b>${g.chenh > 0 ? ` · vượt ${fmtNum(g.chenh)} điểm` : ''}</div></div></div>
        <p style="margin:10px 0 0">${msg}</p></div>`;
    }
    const gap = -g.chenh;
    const cheer = gap <= 0.5 ? 'Chỉ thiếu một chút nữa thôi! Đúng thêm 1–2 câu là em chạm mục tiêu rồi.'
      : gap <= 1.5 ? 'Em đang ở rất gần mục tiêu. Xem lại các câu sai, lấp chỗ còn hổng là lần sau sẽ đạt.'
      : gap <= 3 ? 'Đừng nản! Mục tiêu vẫn trong tầm tay — luyện thêm vài đề cùng chủ đề sẽ giúp em tiến bộ rõ rệt.'
      : 'Không sao cả, mỗi lần làm bài là một lần học thêm. Hãy ôn lại phần cơ bản rồi chinh phục dần — có thể đặt mục tiêu vừa sức hơn để tiến từng bước.';
    const prog = g.lanTruoc != null && v.diem > g.lanTruoc ? `<p style="margin:8px 0 0">📈 Em đã tiến bộ <b>+${fmtNum(v.diem - g.lanTruoc)}</b> điểm so với lần làm trước — đang đi đúng hướng!</p>` : '';
    let plan = '';
    if (!opts.showName && v.luyenTap) {
      // bài luyện tập (Pha 4): không gợi ý đề thi; mời luyện tiếp
      plan = '<div class="row" style="margin-top:12px"><a class="btn btn-sm" href="#/luyen-tap">🔁 Luyện tiếp</a></div>';
    } else if (!opts.showName) {
      const steps = [];
      if (g.lamLai) steps.push(`<a class="btn btn-sm" href="#/lam-bai/${encodeURIComponent(v.examId)}">🔁 Làm lại đề này</a>`);
      const sug = (g.goiY || []).map((x) => `<a class="sug" href="#/lam-bai/${encodeURIComponent(x.id)}">
          <b>${esc(x.tieuDe)}</b><span class="small">${esc(x.lyDo)}</span>
          <span class="muted small">${x.soCau} câu · ${x.thoiGian} phút${x.diemCaoNhat != null ? ' · em từng đạt ' + fmtNum(x.diemCaoNhat) : ''}</span></a>`).join('');
      plan = `<h3 style="margin-top:16px">Kế hoạch để đạt mục tiêu</h3>
        ${steps.length ? `<div class="row">${steps.join('')}</div>` : ''}
        ${sug ? `<div class="small muted" style="margin:12px 0 6px">Đề luyện tập có nội dung tương tự:</div><div class="sug-list">${sug}</div>`
          : '<div class="small muted" style="margin-top:10px">Hiện chưa có đề tương tự đang mở — hãy làm lại đề này sau khi xem lời giải.</div>'}`;
    }
    return `<div class="card goal-card goal-miss"><div class="goal-head"><span class="goal-ic">💪</span><div>
      <h2>Chưa đạt mục tiêu — còn thiếu ${fmtNum(gap)} điểm</h2><div>Mục tiêu <b>${fmtNum(g.mucTieu)}</b> · Đạt <b>${fmtNum(v.diem)}</b></div></div></div>
      <div class="goal-bar" role="img" aria-label="Đạt ${pctChu}% mục tiêu"><i style="width:${pct}%"></i><span>${pctChu}% mục tiêu</span></div>
      <p style="margin:10px 0 0">${cheer}</p>${prog}${plan}</div>`;
  }

  /* ---------- khung "Nhận xét" chia mục ---------- */
  /** gon: trang của học sinh — chỉ để lại điểm từng phần và các câu cần xem lại, phần nhận xét chữ nằm trong mục gập (them). */
  function reviewSummaryHtml(v, gon, them) {
    const items = v.items || [];
    // 1) Kết quả từng phần
    const parts = {};
    items.forEach((it) => {
      const p = it.phan || (it.loai === 'TN' ? 1 : it.loai === 'DS' ? 2 : 3);
      const g = parts[p] = parts[p] || { p, loai: it.loai, n: 0, ok: 0, ideas: 0, score: 0, max: 0 };
      g.n++; g.score += +it.score || 0; g.max += +it.max || 0;
      if (itemStatus(it) === 'ok') g.ok++;
      g.ideas += +it.nCorrect || 0;
    });
    const PART_NAME = { 1: 'Phần I · Trắc nghiệm', 2: 'Phần II · Đúng/Sai', 3: 'Phần III · Trả lời ngắn' };
    const partCards = Object.keys(parts).sort().map((k) => {
      const g = parts[k];
      const pct = g.max ? Math.round(g.score / g.max * 100) : 0;
      const main = g.loai === 'DS' ? `${g.ideas}/${g.n * 4} ý đúng` : `${g.ok}/${g.n} câu đúng`;
      const cls = pct >= 80 ? 'hi' : pct < 50 ? 'lo' : '';
      return `<div class="part-card"><div class="muted small">${PART_NAME[k] || 'Phần ' + k}</div><b>${main}</b>
        <div class="bar"><i class="${cls}" style="width:${pct > 0 ? Math.max(2, pct) : 0}%"></i></div><div class="small muted">${fmtNum(g.score)}/${fmtNum(g.max)} điểm</div></div>`;
    }).join('');

    // 2) Câu cần xem lại
    let review = '';
    if (v.reveal) {
      const bad = items.filter((it) => itemStatus(it) !== 'ok');
      const LABEL = { wrong: 'Sai', part: 'Đúng một phần', blank: 'Bỏ trống' };
      const chip = (it) => {
        const st = itemStatus(it);
        const extra = it.loai === 'DS' ? ` · ${it.nCorrect || 0}/4 ý` : '';
        return `<button class="chip chip-${st}" data-jump="${it.stt}" title="${esc(it.chuDe || '')}">Câu ${it.stt}<span>${LABEL[st]}${extra}</span></button>`;
      };
      review = `<div class="fb-sec"><h3>Câu cần xem lại ${bad.length ? `<span class="muted small">(${bad.length} câu — bấm để xem lời giải)</span>` : ''}</h3>
        ${bad.length ? `<div class="chips">${['wrong', 'part', 'blank'].map((s) => bad.filter((it) => itemStatus(it) === s).map(chip).join('')).join('')}</div>`
          : '<div class="notice">🎉 Đúng tất cả các câu!</div>'}</div>`;
    }

    // 3) Nhận xét: gom theo nhóm, bỏ các dòng đã thể hiện ở trên
    const fb = (v.feedback || []).filter((f) => !/^(Kết quả:|Phần (trắc nghiệm|Đúng\/Sai|trả lời ngắn)|Còn bỏ trống|Mục tiêu)/i.test(f.text));
    const list = (arr, type) => `<ul class="fb-list">${arr.map((f) => `<li class="fb-${type}"><span class="ic">${FB_ICON[type]}</span><span>${esc(f.text)}</span></li>`).join('')}</ul>`;
    const good = fb.filter((f) => f.type === 'good');
    const warn = fb.filter((f) => f.type === 'warn');
    const tips = fb.filter((f) => f.type === 'tip' || f.type === 'info');
    let cols = '';
    if (good.length || warn.length) {
      cols = `<div class="grid grid-2 fb-cols">
        <div class="fb-sec"><h3 class="ok-h">✓ Điểm mạnh</h3>${good.length ? list(good, 'good') : '<div class="muted small">Chưa có — cố gắng ở lần sau nhé!</div>'}</div>
        <div class="fb-sec"><h3 class="warn-h">! Cần cải thiện</h3>${warn.length ? list(warn, 'warn') : '<div class="muted small">Không có điểm yếu đáng kể.</div>'}</div></div>`;
    }
    const tipHtml = tips.length ? `<div class="fb-sec"><h3>➜ Lời khuyên</h3>${list(tips, 'tip')}</div>` : '';
    const phan = `<div class="fb-sec"><h3>Kết quả từng phần</h3><div class="part-cards">${partCards}</div></div>`;
    if (gon) return `<div class="card">${phan}${review}</div><details class="card kq-gap" id="rvThem"><summary>Nhận xét và điểm theo chủ đề</summary>${cols}${tipHtml}${them || ''}</details>`;
    return `<div class="card"><h2>Nhận xét</h2>
      ${phan}
      ${review}${cols}${tipHtml}</div>`;
  }

  let dangCuon = null; // { el, t }: chỗ em vừa bấm để cuộn tới, giuCho dùng khi trang chèn thêm khung giữa lúc cuộn
  function cuonToi(el) {
    dangCuon = { el, t: Date.now() };
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  /** Chèn thêm khung vào giữa trang (chen) mà không đẩy lệch chỗ em đang đọc; moc = phần tử đứng ngay trước chỗ chèn. */
  function giuCho(moc, chen) {
    const goc = document.documentElement, sau = moc.nextElementSibling;
    const cuon = dangCuon && dangCuon.el.isConnected && Date.now() - dangCuon.t < 1500 ? dangCuon.el : null;
    const qua = moc.getBoundingClientRect().bottom < 0, cu = sau ? sau.getBoundingClientRect().top : 0;
    if (!cuon && !(qua && sau)) return chen();
    goc.style.overflowAnchor = 'none'; // tự bù một lần, trình duyệt khỏi bù thêm lần nữa
    chen();
    const toi = () => cuon.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (cuon) { toi(); requestAnimationFrame(() => requestAnimationFrame(toi)); } // lần hai: phần cuộn mượt đang dở còn trôi thêm vài khung hình
    else window.scrollBy({ top: sau.getBoundingClientRect().top - cu, behavior: 'instant' });
    setTimeout(() => { goc.style.overflowAnchor = ''; }, 300);
  }

  // Bấm chip "Câu x" → cuộn tới câu đó; lọc "Chỉ câu sai"
  document.addEventListener('click', (e) => {
    const j = e.target.closest('[data-jump]');
    if (j) {
      const el = document.getElementById('rv-' + j.dataset.jump);
      // trang của học sinh đang thu gọn: chỉ mở các câu chưa đúng (câu cần tới nằm trong đó); còn lại mở tất cả
      const gon = !!document.querySelector('#rvDetail.gon'), sai = document.querySelector('[data-rvfilter="wrong"]');
      const an = !el || !el.offsetParent;
      const f = gon && sai && el && el.dataset.status !== 'ok' ? sai : gon || an ? document.querySelector('[data-rvfilter="all"]') : null;
      if (f) f.click();
      if (el) {
        cuonToi(el);
        el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      }
      return;
    }
    if (e.target.closest('[data-showwrong]')) {
      const w = document.querySelector('[data-rvfilter="wrong"]');
      if (w) w.click();
      const d = document.getElementById('rvDetail');
      if (d) { cuonToi(d); const h = d.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
      return;
    }
    const r = e.target.closest('[data-rvfilter]');
    if (r) {
      const only = r.dataset.rvfilter === 'wrong';
      const d = document.getElementById('rvDetail');
      const hs = d && d.dataset.hs === '1'; // trang của học sinh: chỉ ẩn trên màn hình, bản in vẫn đủ câu
      if (d) { d.classList.remove('gon'); d.classList.toggle('loc-sai', hs && only); }
      r.parentElement.querySelectorAll('button').forEach((b) => { b.classList.toggle('active', b === r); b.setAttribute('aria-pressed', String(b === r)); });
      document.querySelectorAll('#rvDetail .q[data-status]').forEach((q) => q.classList.toggle('hidden', !hs && only && q.dataset.status === 'ok'));
    }
  });

  // In / Lưu PDF: mở các mục đang gập để bản in đủ nội dung, in xong gập lại
  let gapMo = [];
  if (window.addEventListener) { // chạy ngoài trình duyệt (kiểm thử Node) thì không có
    window.addEventListener('beforeprint', () => { gapMo = [...document.querySelectorAll('.kq-gap:not([open])')]; gapMo.forEach((d) => { d.open = true; }); });
    window.addEventListener('afterprint', () => { gapMo.forEach((d) => { d.open = false; }); gapMo = []; });
  }

  /** Pha 9: "Rời trang N lần · m:ss" (chỉ phản hồi cho giáo viên mới có roiTrang); N = 0 hoặc không có → ''. */
  function leaveText(r) {
    if (!r || !(r.roiTrang > 0)) return '';
    const s = Math.max(0, Math.round(r.roiTrangGiay || 0));
    return 'Rời trang ' + r.roiTrang + ' lần · ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function resultHtml(v, opts) {
    opts = opts || {};
    // Trang của học sinh gọn hơn trang của thầy (opts.showName): nút xem lời giải ngay dưới điểm, phần chi tiết thu lại, bấm mới mở
    const gon = !opts.showName, nXem = gon ? nutLoiGiai(v) : 0;
    const giu = !!v.giuDiem; // Pha 18: bài thi thử chưa tính, còn làm lại được → không hiện điểm, câu đúng / sai
    const p = Math.round((v.diem || 0) * 10);
    const ring = giu ? 'var(--border)' : v.diem >= 8 ? 'var(--good)' : v.diem < 5 ? 'var(--bad)' : 'var(--primary)';
    let h = `<div class="card"><div class="score-hero">
      <div class="score-ring" style="--p:${p};--ring:${ring}"><div><div><b>${giu ? '—' : fmtNum(v.diem)}</b><br><span>${giu ? 'chưa tính' : '/ 10 điểm'}</span></div></div></div>
      <div style="flex:1;min-width:220px">
        <h1 style="margin-bottom:4px">${esc(v.tieuDe)}</h1>
        ${opts.showName ? `<div><b>${esc(v.hoTen)}</b> — Lớp ${esc(v.lop)}</div>` : ''}
        ${v.luyenTap ? `<div class="small"><span class="badge badge-primary" id="practiceBadge">Luyện tập${PRACTICE_KIEU[v.kieu] ? ' · ' + PRACTICE_KIEU[v.kieu] : ''}</span> <span class="muted">không tính vào bảng xếp hạng</span></div>` : ''}
        ${giu ? '' : `<div class="row" style="margin:6px 0"><span class="badge ${scoreClass(v.diem)}">${gradeName(v.diem)}</span>
          <span class="badge">Đúng ${v.soCauDung}/${v.tongCau} câu</span>${opts.showName ? `<span class="badge">${fmtNum(v.diemGoc)}/${fmtNum(v.diemToiDa)} điểm gốc</span>` : ''}</div>`}
        <div class="muted small">Thời gian làm: ${esc(v.thoiGianLam)} · Nộp lúc ${esc(v.nopLuc)}${v.ghiChu ? ' · <b>' + esc(v.ghiChu) + '</b>' : ''}</div>
        ${v.roiTrang != null ? `<div class="small" id="leaveInfo">${v.roiTrang > 0 ? `<span class="badge badge-bad">${esc(leaveText(v))}</span>` : '<span class="muted">Không rời trang làm bài lần nào</span>'}</div>` : ''}
        ${nXem ? `<button class="btn btn-primary btn-block no-print kq-xem" data-showwrong>📖 Xem lời giải ${nXem} câu chưa đúng</button>` : ''}
        ${gon && !v.reveal ? `<div class="notice small kq-xem" id="rvNote">${esc(v.revealNote)}</div>` : ''}
        ${opts.actions || ''}
      </div></div></div>`;
    const b = v.breakdown || {};
    const theo = `<div class="grid grid-2 section-gap">
      <div class="card"><h3>Theo chủ đề</h3>${barsHtml(b.byTopic)}</div>
      <div class="card"><h3>Theo mức độ & dạng câu</h3>${barsHtml(b.byLevel)}<div style="height:14px"></div>${barsHtml(b.byType)}</div></div>`;
    if (!giu) h += goalHtml(v, opts) + (gon ? reviewSummaryHtml(v, true, theo) : reviewSummaryHtml(v) + theo);
    h += `<div class="section-gap${gon && v.reveal ? ' gon' : ''}"${gon ? ' data-hs="1"' : ''} id="rvDetail">`;
    if (v.reveal) {
      const nWrong = giu ? 0 : v.items.filter((it) => itemStatus(it) !== 'ok').length;
      h += `<div class="card-title"><h2>Chi tiết bài làm</h2>${nWrong || gon ? `<div class="seg no-print" role="group" aria-label="${gon ? 'Mở câu để xem' : 'Lọc câu'}">
        <button${gon ? ' aria-pressed="false"' : ' class="active"'} data-rvfilter="all">Tất cả (${v.items.length})</button>${nWrong ? `<button${gon ? ' aria-pressed="false"' : ''} data-rvfilter="wrong">${gon ? 'Câu chưa đúng' : 'Chỉ câu sai'} (${nWrong})</button>` : ''}</div>` : ''}</div>`;
      if (v.tronPA) h += '<div class="notice small" id="tronPANote" style="margin-bottom:12px">Đề này trộn thứ tự phương án A–D khi làm bài. Phần xem lại hiện theo thứ tự của đề gốc.</div>';
      h += v.items.map(questionReviewHtml).join('');
    } else {
      const bang = `${v.tronPA ? '<div class="notice small" id="tronPANote" style="margin-top:8px">Đề này trộn thứ tự phương án A–D khi làm bài. Cột "Trả lời" ghi theo thứ tự của đề gốc.</div>' : ''}<div class="table-wrap section-gap"><table><thead><tr><th>Câu</th><th>Dạng</th><th>Chủ đề</th><th>Trả lời${v.tronPA ? ' (theo đề gốc)' : ''}</th></tr></thead><tbody>` +
        v.items.map((it) => `<tr><td>${it.stt}</td><td>${TYPES[it.loai] || ''}</td><td>${esc(it.chuDe || '')}</td><td>${esc(it.loai === 'DS' ? String(it.answer || '').replace(/D/g, 'Đ') : it.answer || '—')}</td></tr>`).join('') +
        '</tbody></table></div>';
      h += gon ? `<details class="card kq-gap" id="rvBang"><summary>Câu trả lời của em</summary>${bang}</details>` : `<h2>Chi tiết bài làm</h2><div class="notice">${esc(v.revealNote)}</div>${bang}`;
    }
    return h + '</div>';
  }

  /* ---------- biểu đồ ---------- */
  const CHART_URL = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
  const charts = {};
  let chartTai = null;
  function loadChart() {
    if (!chartTai) {
      chartTai = new Promise((xong, loi) => {
        const s = document.createElement('script');
        s.src = CHART_URL;
        s.onload = xong;
        s.onerror = () => { chartTai = null; s.remove(); loi(new Error('Không tải được Chart.js')); };
        document.head.appendChild(s);
      });
    }
    return chartTai;
  }
  function chart(id, config) {
    // chỉ trang có biểu đồ mới tải Chart.js; không tải được thì trang vẫn dùng bình thường, chỉ thiếu biểu đồ
    if (!window.Chart) { loadChart().then(() => { if (window.Chart) chart(id, config); }).catch(() => {}); return; }
    if (charts[id]) charts[id].destroy();
    const el = document.getElementById(id);
    if (!el) return;
    const css = getComputedStyle(document.documentElement);
    window.Chart.defaults.color = css.getPropertyValue('--muted').trim();
    window.Chart.defaults.borderColor = css.getPropertyValue('--border').trim();
    window.Chart.defaults.font.family = css.getPropertyValue('--font').trim();
    charts[id] = new window.Chart(el, config);
  }
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* ---------- xuất CSV (mở được bằng Excel) ---------- */
  function downloadCsv(filename, rows) {
    const csv = rows.map((r) => r.map((v) => {
      const s = v == null ? '' : String(v);
      return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- thanh trên cùng: menu một hàng, thiếu chỗ thì thu vào nút ☰ ----------
   * Điện thoại (≤ 640 px): menu luôn nằm trong nút ☰ (CSS). Máy tính: đo thật (theo phông và mức phóng to) — thiếu chỗ
   * thì ẩn chữ cạnh logo (.nav-compact), vẫn thiếu thì thu menu vào nút ☰ (.nav-collapse). Bỏ lớp, đo, gắn lại trong
   * cùng một lượt nên không nháy hình. Nút ☰ hiện tên mục đang mở (trang quản trị), hoặc chữ cố định data-nhan (trang học sinh: "Menu" — Pha 20, A2). */
  function setupTopbar() {
    if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return; // chạy ngoài trình duyệt (kiểm thử Node)
    const bar = document.querySelector('.topbar-in'), nav = document.getElementById('nav');
    const btn = document.getElementById('navToggle'), txt = document.getElementById('navToggleText');
    if (!bar || !nav) return;
    const wide = () => window.innerWidth > 640;
    const close = () => {
      if (!nav.classList.contains('open')) return; // không ghi lại thuộc tính class khi không đổi (tránh vòng lặp MutationObserver)
      nav.classList.remove('open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    };
    const fit = () => {
      bar.classList.remove('nav-compact', 'nav-collapse');
      bar.classList.toggle('nav-phone', !wide());
      if (wide() && !nav.classList.contains('hidden')) {
        const over = () => nav.scrollWidth > nav.clientWidth + 1;
        if (over()) bar.classList.add('nav-compact');
        if (over()) bar.classList.add('nav-collapse');
      }
      if (wide() && !bar.classList.contains('nav-collapse')) close();
    };
    const label = () => {
      if (!txt) return;
      const a = nav.querySelector('a.active');
      const t = btn && btn.dataset.nhan ? btn.dataset.nhan : a ? a.textContent.replace(/\s+/g, ' ').trim() : 'Mục';
      if (txt.textContent !== t) txt.textContent = t;
    };
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = nav.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
      nav.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
      document.addEventListener('click', (e) => { if (!nav.contains(e.target)) close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      window.addEventListener('hashchange', close);
    }
    fit(); label();
    if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(fit)).observe(bar);
    else window.addEventListener('resize', fit);
    new MutationObserver(() => { fit(); label(); }).observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'], childList: true }); // childList: "Soát câu" đổi thành "Soát câu (14)" thì đo lại
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }
  setupTopbar();

  const App = {
    CFG, store, api, has, leaveText, canTry, savePub, pubFresh, cached, cacheGet, cacheSet, cacheDel, cacheToken, clearCache, setCacheScope, newView, currentView, viewIs, skeletonHtml,
    esc, fmtNum, fmtDateIso, fmtClock, sleep, rich, richGon, chuanToan, math, mathReady, toast, modal, confirmBox, loadingHtml, withBusy, taiLaiBanMoi, docGio,
    renderGoogleButton, resultHtml, nutLoiGiai, giuCho, feedbackHtml, barsHtml, questionReviewHtml, chart, cssVar, downloadCsv, scoreClass, gradeName,
    LEVELS, TYPES, PARTS, PRACTICE_KIEU, tokenKey: 'ld_token',
    setAuthErrorHandler(fn) { onAuthError = fn; }
  };
  window.App = App;
})();
