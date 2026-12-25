/*
 * Sổ tay của học sinh (Pha 7): màn Sổ tay, công cụ sửa lỗi, hộp "Điều cần nhớ" trước khi làm đề, khung "Em sai vì sao?".
 * Tách khỏi app.js ngày 23/12/2026, không đổi cách chạy. app.js gọi App.soTay(ctx) một lần lúc khởi động.
 */
App.soTay = function (ctx) {
  'use strict';
  const { api, esc, rich, math, toast, loadingHtml, withBusy, store, cached } = App;
  // mượn của app.js
  const { $app, practiceAllowed, notebookAllowed, refreshPub, errorBox, startPractice, suaCauView, hangHtml, hangIc, quickHref, xpNoteToast, hdNbHtml } = ctx;

  /* ---------- sổ tay cá nhân (Pha 7a, 7b) — docs/spec/pha-7-so-tay.md, mẫu docs/spec/mau-so-tay.html ---------- */
  const NB_LOAI = {
    CONG_THUC: { ten: 'Nhớ nhầm công thức', mau: 'var(--nb-ct)' },
    DOC_DE: { ten: 'Đọc sai đề / bỏ sót dữ kiện', mau: 'var(--nb-dd)' },
    TINH_TOAN: { ten: 'Tính toán / quên đổi đơn vị', mau: 'var(--nb-tt)' },
    SOT: { ten: 'Sót ý / sót câu / quên không làm', mau: 'var(--nb-sot)' },
    HONG_KT: { ten: 'Chưa biết làm', mau: 'var(--nb-hkt)' },
    DOAN_MO: { ten: 'Đoán mò', mau: 'var(--nb-hkt)' },
    CHUA_RO: { ten: 'Chưa phân loại', mau: 'var(--nb-cr)' }
  };
  const NB_NGOO = ['CONG_THUC', 'DOC_DE', 'TINH_TOAN', 'SOT'];
  const NB_PICK = ['CONG_THUC', 'DOC_DE', 'TINH_TOAN', 'SOT', 'HONG_KT', 'DOAN_MO'];
  const NB_Y = { DON_VI: 'đơn vị', BAM_MAY: 'bấm máy' };
  const NB_MAU = { do: 'Đỏ: chưa làm đúng lại', vang: 'Vàng: đang tiến bộ', xanh: 'Xanh: đã khắc phục' };
  const NB_SEV = { do: 0, vang: 1, xanh: 2 };
  const NB_PHAN = { 1: 'I', 2: 'II', 3: 'III' };
  const NB_EMPTY = () => ({ loai: '', src: '', mau: '', q: '', from: '', chuong: '' });
  const nb = { data: null, filter: NB_EMPTY(), open: new Set(), detail: {}, loading: {}, tab: 'sotay', hkt: false, fix: new Set(), tools: {}, saving: {} };

  /* Thang đơn vị (công cụ "Tính toán / quên đổi đơn vị", §5.3): [đơn vị, số mũ của 10 so với đơn vị chuẩn] */
  const NB_DL = {
    chieuDai: { ten: 'Chiều dài', chuan: 'm', thang: [['km', 3], ['hm', 2], ['dam', 1], ['m', 0], ['dm', -1], ['cm', -2], ['mm', -3], ['µm', -6], ['nm', -9]] },
    dienTich: { ten: 'Diện tích', chuan: 'm²', thang: [['km²', 6], ['m²', 0], ['dm²', -2], ['cm²', -4], ['mm²', -6]] },
    theTich: { ten: 'Thể tích', chuan: 'm³', thang: [['m³', 0], ['dm³ (lít)', -3], ['cm³ (mL)', -6], ['mm³', -9]] },
    khoiLuong: { ten: 'Khối lượng', chuan: 'kg', thang: [['tấn', 3], ['kg', 0], ['g', -3], ['mg', -6]], khac: ['1 u ≈ 1,66·10⁻²⁷ kg'] },
    thoiGian: { ten: 'Thời gian', chuan: 's', thang: [['s', 0], ['ms', -3], ['µs', -6], ['ns', -9]], khac: ['1 phút = 60 s', '1 h = 3 600 s', '1 ngày = 86 400 s'] },
    vanToc: { ten: 'Vận tốc', chuan: 'm/s', thang: [['m/s', 0], ['dm/s', -1], ['cm/s', -2], ['mm/s', -3]], khac: ['1 km/h = 1/3,6 m/s'] },
    apSuat: { ten: 'Áp suất', chuan: 'Pa', thang: [['MPa', 6], ['kPa', 3], ['hPa', 2], ['Pa', 0]], khac: ['1 atm ≈ 1,013·10⁵ Pa', '1 bar = 10⁵ Pa', '1 mmHg ≈ 133,3 Pa'] },
    nangLuong: { ten: 'Năng lượng', chuan: 'J', thang: [['MJ', 6], ['kJ', 3], ['J', 0], ['mJ', -3]], khac: ['1 eV = 1,6·10⁻¹⁹ J', '1 MeV = 1,6·10⁻¹³ J', '1 kWh = 3,6·10⁶ J', '1 cal ≈ 4,186 J'] },
    congSuat: { ten: 'Công suất', chuan: 'W', thang: [['MW', 6], ['kW', 3], ['W', 0], ['mW', -3]] },
    dienTichQ: { ten: 'Điện tích', chuan: 'C', thang: [['C', 0], ['mC', -3], ['µC', -6], ['nC', -9], ['pC', -12]], khac: ['e = 1,6·10⁻¹⁹ C'] },
    dienDung: { ten: 'Điện dung', chuan: 'F', thang: [['F', 0], ['mF', -3], ['µF', -6], ['nF', -9], ['pF', -12]] },
    dongDien: { ten: 'Cường độ dòng điện', chuan: 'A', thang: [['kA', 3], ['A', 0], ['mA', -3], ['µA', -6]] },
    hieuDienThe: { ten: 'Hiệu điện thế', chuan: 'V', thang: [['kV', 3], ['V', 0], ['mV', -3], ['µV', -6]] },
    tanSo: { ten: 'Tần số', chuan: 'Hz', thang: [['GHz', 9], ['MHz', 6], ['kHz', 3], ['Hz', 0]] },
    camUngTu: { ten: 'Cảm ứng từ', chuan: 'T', thang: [['T', 0], ['mT', -3], ['µT', -6]], khac: ['1 G (gauss) = 10⁻⁴ T'] },
    doPhongXa: { ten: 'Độ phóng xạ', chuan: 'Bq', thang: [['GBq', 9], ['MBq', 6], ['kBq', 3], ['Bq', 0]], khac: ['1 Ci = 3,7·10¹⁰ Bq'] },
    goc: { ten: 'Góc', chuan: 'rad', dacBiet: '180° = π rad, nên số đo độ × π/180 = số đo radian.' },
    nhietDo: { ten: 'Nhiệt độ', chuan: 'K', dacBiet: 'Nhiệt độ đổi bằng phép cộng, không nhân 10ⁿ: T (K) = t (°C) + 273. Hiệu nhiệt độ thì như nhau: Δt = 10 °C ứng với ΔT = 10 K.' }
  };
  const NB_KW_GIAI = [
    ['SAI / KHÔNG đúng', 'Đề hỏi phát biểu sai: tìm câu sai, không phải câu đúng.'],
    ['ít nhất / tối đa / tối thiểu', 'Đề hỏi giá trị biên, thường phải xét điều kiện rồi mới tính.'],
    ['làm tròn đến …', 'Đáp án Phần III phải làm tròn đúng chữ số đề yêu cầu.'],
    ['đơn vị của kết quả', 'Đơn vị đề hỏi (kPa, cm/s, MeV…) có thể khác đơn vị của dữ kiện.'],
    ['bỏ qua / lấy g = …', 'Điều kiện được phép bỏ qua và giá trị bắt buộc phải dùng.'],
    ['ban đầu / từ trạng thái nghỉ', 'Cho biết vận tốc đầu bằng 0 hoặc trạng thái xuất phát.'],
    ['ngay sau / ngay trước / độ lớn', 'Thời điểm phải xét và việc chỉ lấy giá trị dương.']
  ];
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const pow10 = (n) => '10' + String(n).split('').map((c) => SUP[c] || c).join('');
  const nbNum = (s) => { const x = parseFloat(String(s == null ? '' : s).trim().replace(/\s/g, '').replace(',', '.')); return isNaN(x) ? null : x; };

  function notebookOffHtml() {
    return `<h1>Sổ tay của em</h1><div class="card empty" id="notebookOff">Mục Sổ tay hiện chưa mở. Khi giáo viên bật, các câu em làm sai sẽ được tập hợp ở đây.
      <div style="margin-top:10px"><a class="btn" href="#/">← Trang chủ</a></div></div>`;
  }

  /** Sổ tay: bản lưu trên máy nếu có, rồi hỏi máy chủ (dùng ở trang chủ, trước khi làm đề, trang kết quả). */
  async function nbFetch(fresh) {
    if (!notebookAllowed()) return null;
    const hit = !fresh && App.cacheGet('notebook');
    if (hit && hit.d) return hit.d;
    const tok = App.cacheToken();
    const d = await api('notebook');
    App.cacheSet('notebook', d, tok);
    return d;
  }

  function viewNotebook(arg) {
    // Vòng 2 (R-6): giáo viên đã tắt sổ tay thì không vẽ bản lưu cũ trên máy
    if (!notebookAllowed()) { App.cacheDel('notebook'); $app.innerHTML = notebookOffHtml(); refreshPub(); return; }
    nb.open = new Set(); nb.detail = {}; nb.loading = {}; nb.tools = {}; nb.fix = new Set();
    nb.filter = NB_EMPTY();
    nb.tab = 'sotay'; // Vòng 2 (R-7): điện thoại luôn mở tab Sổ tay trước
    // Pha 11: "Làm ngay →" của nhiệm vụ Sửa lỗi / Ghi chú mở Sổ tay đã lọc sẵn (tab danh sách câu)
    if (arg === 'nv-sua') { nb.filter = Object.assign(NB_EMPTY(), { chuaXanh: 1, from: 'Câu đỏ/vàng (nhiệm vụ Sửa lỗi)' }); nb.tab = 'cau'; }
    if (arg === 'nv-ghichu') { nb.filter = Object.assign(NB_EMPTY(), { chuaPL: 1, from: 'Câu chưa tự phân loại lỗi (nhiệm vụ Ghi chú)' }); nb.tab = 'cau'; }
    return cached('notebook', () => Promise.resolve(choLuu).then(() => api('notebook')), renderNotebook, { skeleton: () => { $app.innerHTML = App.skeletonHtml('table'); } })
      .catch((e) => {
        if (e.unsupported || /tắt sổ tay/.test(e.message)) {
          App.cacheDel('notebook');
          $app.innerHTML = notebookOffHtml();
          refreshPub();
          return;
        }
        $app.innerHTML = errorBox(e);
      });
  }

  const nbGroupOf = (it) => (NB_NGOO.indexOf(it.loi.ma) >= 0 ? 'ngoo' : 'hong');
  const nbSrcId = (it) => (it.nguon.luyenTap ? 'LT' : 'E:' + it.nguon.examId);
  const nbDay = (s) => { const m = /^(\d{1,2})\/(\d{1,2})/.exec(String(s || '')); return m ? m[1].padStart(2, '0') + '/' + m[2].padStart(2, '0') : ''; };
  const nbFind = (key) => nb.data.items.find((x) => x.key === key);

  function renderNotebook(d) {
    nb.data = d;
    const t = d.tongHop;
    // Pha 20 (B1): một nút. Máy chủ cũ không báo số câu làm được ngay → vẫn cho bấm, không dựng được thì app.js mời làm đề nhanh
    const canFix = practiceAllowed() && d.items.some((x) => x.mau !== 'xanh');
    const sua = !canFix ? null : d.suaCau ? suaCauView(d.suaCau) : { mo: '', nut: 'Sửa câu sai' };
    let h = `<div class="nb-head"><div><h1>Sổ tay của em</h1>
      <p class="muted" id="nbMeta">${t.tong} câu đã sai · ${t.chuaKhacPhuc} câu chưa làm đúng lại · ${t.lapLai} lỗi đang lặp lại</p></div>
      ${sua ? `<div class="nb-fixbar" id="nbSua">${sua.nut ? `<button class="btn btn-primary" data-nbstart="${d.suaCau ? 'SUA_CAU' : 'ON_NHANH'}">🔧 ${esc(sua.nut)}</button>` : `<a class="btn btn-primary" href="${quickHref}">⚡ Làm đề nhanh</a>`}${sua.mo ? `<div class="muted small">${esc(sua.mo)}</div>` : ''}</div>` : ''}</div>`;
    if (!d.items.length) {
      $app.innerHTML = h + `<div class="card empty" id="nbEmpty">Em chưa có câu sai nào. Sau mỗi bài làm, các câu sai sẽ tự vào sổ tay để em xem lại.
        <div class="row" style="margin-top:10px;justify-content:center;gap:8px">${practiceAllowed() ? `<a class="btn btn-primary" href="${quickHref}">Làm đề nhanh</a>` : ''}<a class="btn" href="#/">← Trang chủ</a></div></div>`;
      return;
    }
    const srcs = [];
    const seen = {};
    d.items.forEach((it) => { const k = nbSrcId(it); if (!seen[k]) { seen[k] = 1; srcs.push([k, it.nguon.luyenTap ? 'Bài luyện tập' : it.nguon.tieuDe]); } });
    h += `<div class="nb-tabs" role="tablist" aria-label="Chọn nửa màn hình">
        <button role="tab" id="nbTabBook" aria-selected="${nb.tab === 'sotay'}" data-nbtab="sotay">Sổ tay</button>
        <button role="tab" id="nbTabList" aria-selected="${nb.tab === 'cau'}" data-nbtab="cau">Câu đã sai (${d.items.length})</button></div>
      <div class="nb-split" id="nbSplit" data-tab="${nb.tab}">
        <section class="nb-pane nb-list-pane" aria-labelledby="nbListTitle">
          <div class="nb-pane-title"><h2 id="nbListTitle">Câu đã sai</h2><span class="muted num" id="nbCount"></span></div>
          <div class="nb-filters">
            <select id="nbfLoai" aria-label="Lọc theo loại lỗi"><option value="">Mọi loại lỗi</option>${NB_NGOO.map((m) => `<option value="${m}">${esc(NB_LOAI[m].ten)}</option>`).join('')}
              <option value="HONG">Hổng kiến thức</option><option value="CHUA_RO">Chưa phân loại</option></select>
            <select id="nbfSrc" aria-label="Lọc theo đề"><option value="">Mọi đề</option>${srcs.map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join('')}</select>
            <select id="nbfMau" aria-label="Lọc theo mức độ"><option value="">Mọi mức độ</option>${Object.keys(NB_MAU).map((k) => `<option value="${k}">${NB_MAU[k]}</option>`).join('')}</select>
            <input id="nbfQ" type="search" placeholder="Tìm theo bài, chương, đề…" aria-label="Tìm theo bài, chương, đề">
          </div>
          <div id="nbActive"></div><div id="nbList"></div>
        </section>
        <aside class="nb-pane nb-book-pane" aria-labelledby="nbBookTitle"><div class="nb-book" id="nbBook"></div></aside>
      </div>`;
    $app.innerHTML = h;
    const f = nb.filter;
    document.getElementById('nbfLoai').value = f.loai;
    document.getElementById('nbfSrc').value = f.src;
    document.getElementById('nbfMau').value = f.mau;
    document.getElementById('nbfQ').value = f.q;
    nbRenderBook();
    nbRenderList();
    const onFilter = () => {
      // Vòng 2 (R-2): luôn tạo lại nb.filter (bấm trong sổ có thể đã thay object), bỏ lọc chương ẩn
      nb.filter = { loai: document.getElementById('nbfLoai').value, src: document.getElementById('nbfSrc').value,
        mau: document.getElementById('nbfMau').value, q: document.getElementById('nbfQ').value.trim(), from: '', chuong: '' };
      nbRenderList();
    };
    ['nbfLoai', 'nbfSrc', 'nbfMau'].forEach((id) => { document.getElementById(id).onchange = onFilter; });
    document.getElementById('nbfQ').oninput = onFilter;
    $app.querySelector('.nb-tabs').onclick = (e) => { const b = e.target.closest('[data-nbtab]'); if (b) nbSetTab(b.dataset.nbtab); };
    $app.querySelector('.nb-head').onclick = nbStartClick;
    const list = document.getElementById('nbList'), book = document.getElementById('nbBook');
    list.onclick = nbListClick;
    book.onclick = nbBookClick;
    [list, book].forEach((el) => {
      el.addEventListener('input', nbInput);
      el.addEventListener('change', nbChange);
    });
    document.getElementById('nbActive').onclick = (e) => { if (e.target.closest('[data-nbclear]')) { nb.filter = NB_EMPTY(); renderNotebook(nb.data); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(nbSnapBook);
  }

  function nbSetTab(tab) {
    nb.tab = tab;
    const sp = document.getElementById('nbSplit');
    if (sp) sp.dataset.tab = tab;
    document.getElementById('nbTabBook').setAttribute('aria-selected', String(tab === 'sotay'));
    document.getElementById('nbTabList').setAttribute('aria-selected', String(tab === 'cau'));
    if (tab === 'sotay') nbSnapBook();
  }

  function nbPasses(it) {
    const f = nb.filter;
    if (f.loai === 'HONG' ? !(it.loi.ma === 'HONG_KT' || it.loi.ma === 'DOAN_MO') : f.loai && it.loi.ma !== f.loai) return false;
    if (f.src && nbSrcId(it) !== f.src) return false;
    if (f.mau && it.mau !== f.mau) return false;
    if (f.chuaXanh && (it.mau === 'xanh' || it.go)) return false; // Pha 11
    if (f.chuaPL && it.loi.nguon === 'HS' && !(f.giu && f.giu[it.key])) return false; // Pha 11 (câu vừa phân loại giữ lại để viết ghi chú — khách hàng Pha 11)
    if (f.chuong && (it.chuong !== f.chuong || nbGroupOf(it) === 'ngoo')) return false;
    if (f.q) {
      const hay = (it.bai + ' ' + it.chuong + ' ' + it.nguon.tieuDe).toLowerCase();
      if (!hay.includes(f.q.toLowerCase())) return false;
    }
    return true;
  }

  function nbTag(it) {
    const L = NB_LOAI[it.loi.ma] || NB_LOAI.CHUA_RO;
    const ask = it.loi.nguon === 'MAY' && it.loi.canHoi;
    const y = it.loi.y && NB_Y[it.loi.y] ? ' · ' + NB_Y[it.loi.y] : '';
    const title = it.loi.nguon === 'HS' ? 'Em chọn' : it.loi.nguon === 'MAY' ? (ask ? 'Máy đoán, chưa chắc chắn' : 'Máy nhận ra') : 'Chưa phân loại';
    return `<span class="nb-tag${ask ? ' guess' : ''}" title="${title}"><i class="nb-sw" style="background:${L.mau}"></i>${esc(L.ten)}${y}${ask ? ' ?' : ''}</span>`;
  }

  function nbRenderList() {
    const d = nb.data;
    const el = document.getElementById('nbList');
    if (!el) return;
    const ng = d.tongHop.saiNgoo.map((s) => s.ma);
    const order = (it) => (nbGroupOf(it) === 'ngoo' ? ng.indexOf(it.loi.ma) * 10 + NB_SEV[it.mau] : 100 + NB_SEV[it.mau]);
    const all = d.items.filter(nbPasses).sort((a, b) => (order(a) - order(b)) || String(b.nguon.nopLuc).localeCompare(String(a.nguon.nopLuc)));
    document.getElementById('nbCount').textContent = `${all.length}/${d.items.length} câu`;
    document.getElementById('nbActive').innerHTML = nb.filter.from ? `<div class="nb-active"><span class="muted">Đang xem:</span><button class="nb-pill" data-nbclear="1">${esc(nb.filter.from)} ✕</button></div>` : '';
    if (!all.length) { el.innerHTML = '<div class="card empty">Không có câu nào khớp bộ lọc.</div>'; return; }
    const groups = [['Sai ngoo', all.filter((i) => nbGroupOf(i) === 'ngoo')], ['Hổng kiến thức và chưa phân loại', all.filter((i) => nbGroupOf(i) !== 'ngoo')]];
    const keep = nbKeepFocus(el);
    el.innerHTML = groups.filter((g) => g[1].length).map(([ten, its]) => `<div class="nb-group">${ten}</div><div class="nb-items">${its.map(nbItemHtml).join('')}</div>`).join('');
    math(el);
    keep();
    const need = [...nb.open].filter((k) => !nb.detail[k] && !nb.loading[k] && all.some((x) => x.key === k));
    if (need.length) nbLoadDetail(need);
  }

  function nbItemHtml(it) {
    const open = nb.open.has(it.key);
    const n = it.nguon;
    const sub = [n.luyenTap ? 'Luyện tập: ' + n.tieuDe : n.tieuDe, nbDay(n.nopLuc), it.bai].filter(Boolean).map(esc).join(' · ');
    return `<div class="nb-item${open ? ' open' : ''}${it.mau === 'xanh' ? ' done' : ''}" data-key="${esc(it.key)}">
      <button class="nb-row" data-nbopen="${esc(it.key)}" aria-expanded="${open}">
        <i class="nb-dot ${it.mau}" title="${NB_MAU[it.mau]}"></i>
        <span class="nb-row-main"><span class="nb-row-title">Câu ${esc(n.stt)} · Phần ${NB_PHAN[it.phan] || esc(it.phan)}</span> ${nbTag(it)}${it.coGhiChu ? ' <span class="nb-note-ic" title="Có ghi chú">✎</span>' : ''}
          <span class="nb-row-sub">${sub}</span></span>
        <span class="nb-row-side">${it.lanSai > 1 ? `<span class="nb-count">sai ${it.lanSai} lần</span>` : ''}${it.mau === 'xanh' ? '<span class="nb-fixed">Đã khắc phục</span>' : ''}<span class="nb-chev" aria-hidden="true">▸</span></span>
      </button>${open ? `<div class="nb-detail">${nbDetailHtml(it)}</div>` : ''}</div>`;
  }

  function nbAnswerText(it, a) {
    if (it.loai === 'DS') return String(a || '').split('').map((x) => (x === 'D' ? 'Đ' : x === 'S' ? 'S' : '–')).join(' ');
    return a || '(bỏ trống)';
  }

  function nbDetailHtml(it) {
    const x = nb.detail[it.key];
    if (!x) return nb.loading[it.key] === 'err' ? '<div class="notice warn">Chưa tải được câu này. <button class="btn btn-sm" data-nbretry="1">Thử lại</button></div>' : loadingHtml('Đang tải câu…');
    let h = `<div class="nb-meta muted">${[it.chuong === 'Chưa rõ chương' ? '' : it.chuong, x.bai || it.bai, App.LEVELS[x.mucDo || it.mucDo] || x.mucDo || it.mucDo].filter(Boolean).map(esc).join(' · ')}</div>`;
    if (x.go) {
      h += `<div class="notice warn">${esc(x.noiDung)}</div><div class="small">Em trả lời: <b>${esc(nbAnswerText(it, x.answer))}</b></div>`;
    } else {
      if (x.daSua) h += '<div class="notice">Câu này đã được thầy sửa sau khi em làm; nội dung dưới đây là bản hiện tại.</div>';
      h += `<div class="q-body">${rich(x.noiDung)}</div>${x.hinhAnh ? `<img class="q-img" src="${esc(x.hinhAnh)}" alt="Hình câu ${esc(it.nguon.stt)}" loading="lazy">` : ''}`;
      if (it.loai === 'TN') {
        h += '<div class="nb-opts">' + ['A', 'B', 'C', 'D'].map((k) => {
          const em = x.answer === k, dung = x.dapAn != null && String(x.dapAn).toUpperCase().trim() === k;
          return `<div class="nb-opt${em ? ' em' : ''}${dung ? ' dung' : ''}"><b>${k}.</b> ${rich(x[k])}${em ? '<span class="nb-lab bad">EM CHỌN</span>' : ''}${dung ? '<span class="nb-lab good">ĐÁP ÁN</span>' : ''}</div>`;
        }).join('') + '</div>';
        if (!x.answer) h += '<div class="small nb-bad">Em bỏ trống câu này.</div>';
      } else if (it.loai === 'DS') {
        const ans = String(x.answer || '____').split('');
        const key = x.dapAn != null ? String(x.dapAn).toUpperCase().replace(/Đ/g, 'D').replace(/[^DS]/g, '').split('') : null;
        h += '<div class="nb-opts one">' + ['A', 'B', 'C', 'D'].map((k, i) => {
          const sai = key && ans[i] !== key[i];
          const v = (c) => (c === 'D' ? 'Đ' : c === 'S' ? 'S' : '–');
          return `<div class="nb-opt${sai ? ' em' : ''}"><b>${'abcd'[i]})</b> ${rich(x[k])} <span class="nb-lab">Em: ${v(ans[i])}${key ? ' · Đáp án: ' + v(key[i]) : ''}</span></div>`;
        }).join('') + '</div>';
      } else {
        h += `<div class="nb-ans"><span>Em trả lời: <b class="nb-bad num">${esc(x.answer || '(bỏ trống)')}</b></span>${x.dapAn != null ? `<span>Đáp án: <b class="nb-good num">${esc(String(x.dapAn).split('|').join(' hoặc '))}</b></span>` : ''}</div>`;
      }
      if (x.an) h += `<div class="nb-lock">${esc(x.anNote)}</div>`;
      else if (x.loiGiai) h += `<details class="nb-sol"><summary>Xem lời giải</summary><div class="solution">${rich(x.loiGiai)}</div></details>`;
    }
    // Em sai vì sao? — chọn / đổi loại lỗi (Pha 7b, TC-7.10)
    const src = it.loi.nguon === 'HS' ? 'Em đã chọn loại lỗi này.'
      : it.loi.nguon === 'MAY' ? (it.loi.canHoi ? 'Máy đoán loại lỗi này nhưng chưa chắc chắn. Em xác nhận hoặc chọn lại nhé.' : 'Máy nhận ra loại lỗi này từ câu trả lời của em. Em vẫn đổi được nếu thấy chưa đúng.')
      : 'Máy chưa đoán được. Em chọn giúp loại lỗi của câu này.';
    const busy = nb.saving[it.key] ? ' disabled' : '';
    h += `<div><div class="nb-blk">Em sai vì sao?</div><div class="nb-chips">${NB_PICK.map((ma) => {
      const on = it.loi.ma === ma;
      return `<button class="nb-chip${on ? ' on' : ''}${on && it.loi.canHoi ? ' ask' : ''}" data-nbma="${ma}" aria-pressed="${on}"${busy}><i class="nb-sw" style="background:${NB_LOAI[ma].mau}"></i>${esc(NB_LOAI[ma].ten)}</button>`;
    }).join('')}</div>`;
    if (it.loi.ma === 'TINH_TOAN') {
      h += `<div class="nb-chips nb-sub"><span class="muted small">Cụ thể:</span>${Object.keys(NB_Y).map((y) =>
        `<button class="nb-chip sm${it.loi.y === y ? ' on' : ''}" data-nby="${y}" aria-pressed="${it.loi.y === y}"${busy}>${y === 'DON_VI' ? 'Quên / đổi sai đơn vị' : 'Bấm máy / tính nhầm'}</button>`).join('')}</div>`;
    }
    h += `<div class="nb-src">${src}${it.loi.nguon === 'HS' ? ' <button class="nb-link" data-nbreset="1">Bỏ chọn của em</button>' : ''}</div></div>`;
    h += nbToolHtml(it, x);
    h += `<div><div class="nb-blk">Ghi chú cho câu này <span class="nb-saved" data-nbsaved="${esc(it.key)}"></span></div>
      <textarea class="nb-note-in" data-nbnote="${esc(it.key)}" rows="2" maxlength="500" placeholder="Em rút ra điều gì từ câu này?">${esc(x.ghiChu || '')}</textarea></div>`;
    h += hdNbHtml(it, nb.data && nb.data.hoiDap); // Pha 16
    if (it.nguon.resultId) h += `<div class="row"><a class="btn btn-sm" href="#/ket-qua/${encodeURIComponent(it.nguon.resultId)}">Xem lại bài làm</a></div>`;
    return h;
  }

  /* ---------- công cụ sửa từng loại lỗi (§5) ---------- */
  function nbToolHtml(it, x) {
    const m = it.loi.ma;
    if (m === 'CONG_THUC') return `<div class="nb-tool"><h4>Thẻ công thức</h4>${nbFormulaCards(x.congThuc, x.bai || it.bai)}</div>`;
    if (m === 'DOC_DE') return x.go ? '' : `<div class="nb-tool"><h4>Tập gạch từ khóa</h4>${nbKwTool('kw:' + it.key, x.noiDung)}</div>`;
    if (m === 'TINH_TOAN' && it.loi.y === 'BAM_MAY') {
      const a = nbNum(x.answer), d = x.dapAn != null ? nbNum(String(x.dapAn).split('|')[0]) : null;
      const nguoc = a != null && d != null && d !== 0 && Math.abs(a + d) <= Math.abs(d) * 0.01;
      return `<div class="nb-tool"><h4>Kiểm tra phép tính</h4>${nguoc ? '<div class="nb-fb bad">Đáp án của em ngược dấu với đáp án đúng.</div>' : ''}
        <ul class="nb-tips"><li>Viết quy ước dấu trước khi thay số (ví dụ khí thực hiện công thì A &lt; 0).</li><li>Ước lượng bậc độ lớn của kết quả trước khi bấm máy.</li><li>Bấm máy lại lần hai theo thứ tự khác.</li></ul></div>`;
    }
    if (m === 'TINH_TOAN') return `<div class="nb-tool"><h4>Chọn lại đơn vị đúng</h4>${nbUnitTool('u:' + it.key, it, x)}</div>`;
    if (m === 'SOT') return `<div class="nb-tool"><h4>Chia thời gian từng phần</h4>${nbTimePlan(x.thoiGian, it.loai === 'DS')}</div>`;
    if (m === 'HONG_KT' || m === 'DOAN_MO') {
      return `<div class="nb-tool"><h4>${m === 'DOAN_MO' ? 'Đoán mò được tính là chưa biết làm' : 'Học lại phần này'}</h4>
        <div class="small">Đọc kĩ lời giải${x.an ? ' (sẽ hiện khi đề công bố)' : ''}, rồi luyện thêm câu cùng bài "${esc(x.bai || it.bai)}". Câu này được ưu tiên khi em bấm Sửa câu sai.</div>
        ${practiceAllowed() ? '<div class="row"><a class="btn btn-sm" href="#/luyen-tap">Mở Luyện tập</a></div>' : ''}</div>`;
    }
    return '<div class="nb-tool"><div class="small">Chọn loại lỗi ở trên để nhận cách sửa phù hợp.</div></div>';
  }

  function nbFormulaCards(list, bai) {
    if (!list || !list.length) return `<div class="nb-fb">Thầy chưa nhập công thức cho bài "${esc(bai || '')}". Em ghi công thức đúng vào ô ghi chú bên dưới để nhớ.</div>`;
    const tex = (s) => (/\$/.test(s) ? s : '$' + s + '$');
    // chú thích: mỗi đại lượng một dòng, trên Sheet cách nhau dấu chấm phẩy (máy chủ trước 1.25.0 chưa gửi phần này)
    const chu = (s) => { const ds = String(s || '').split(';').map((v) => v.trim()).filter(Boolean); return ds.length ? `<div class="nb-chu"><b>Chú thích</b><ul>${ds.map((v) => `<li>${rich(v)}</li>`).join('')}</ul></div>` : ''; };
    return list.map((f) => `<div class="nb-fcard">${f.ten ? `<div class="muted small">${esc(f.ten)}</div>` : ''}
      ${f.tenGoiNho ? `<div class="nb-nick">${esc(f.tenGoiNho)}</div>` : ''}<div class="nb-ct">${rich(tex(f.congThuc))}</div>${chu(f.chuThich)}
      <dl>${f.phamVi ? `<dt>Phạm vi</dt><dd>${esc(f.phamVi)}</dd>` : ''}${f.dauHieu ? `<dt>Dấu hiệu</dt><dd>${esc(f.dauHieu)}</dd>` : ''}</dl></div>`).join('');
  }

  /** Chữ thường của câu hỏi để gạch từ khóa: bỏ công thức $…$, thẻ HTML, khối bảng. */
  function nbPlain(s) {
    return String(s || '').replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$/g, ' [công thức] ').replace(/<[^>]+>/g, ' ').replace(/\[\/?BẢNG\][\s\S]*?(\[\/BẢNG\]|$)/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function nbTokens(text) {
    const kws = (nb.data && nb.data.tuKhoa) || [];
    const toks = nbPlain(text).split(' ').filter(Boolean).map((raw) => ({ raw, w: raw.toLowerCase().replace(/[.,;:?!()"“”]/g, '') }));
    const kw = new Array(toks.length).fill(false);
    kws.forEach((k) => {
      const parts = k.split(/\s+/).map((p) => p.replace(/[.,;:?!()"“”]/g, '')).filter(Boolean);
      if (!parts.length) return;
      for (let i = 0; i + parts.length <= toks.length; i++) {
        if (parts.every((p, j) => toks[i + j].w === p)) for (let j = 0; j < parts.length; j++) kw[i + j] = true;
      }
    });
    toks.forEach((t, i) => { t.kw = kw[i]; t.so = /\d/.test(t.w); });
    return toks;
  }
  function nbKwTool(tkey, text) {
    const st = nb.tools[tkey] || (nb.tools[tkey] = { sel: [], checked: false });
    const toks = nbTokens(text);
    const html = toks.map((t, i) => {
      const sel = st.sel.indexOf(i) >= 0;
      let c = 'nb-tok' + (sel ? ' sel' : '');
      if (st.checked && t.kw) c += sel ? ' kw' : ' kw miss';
      if (st.checked && t.so && !sel) c += ' so';
      return `<button class="${c}" data-kwtok="${i}" data-tool="${esc(tkey)}" aria-pressed="${sel}">${esc(t.raw)}</button>`;
    }).join(' ');
    let res = '';
    if (st.checked) {
      const idx = toks.map((t, i) => (t.kw ? i : -1)).filter((i) => i >= 0);
      const got = idx.filter((i) => st.sel.indexOf(i) >= 0).length;
      const miss = idx.filter((i) => st.sel.indexOf(i) < 0).map((i) => toks[i].raw.replace(/[.,;:?!()"“”]/g, ''));
      res = idx.length ? `<div class="nb-fb ${miss.length ? 'bad' : 'good'}">Em gạch được ${got}/${idx.length} từ khóa.${miss.length ? ' Bỏ sót: ' + miss.map((m) => '“' + esc(m) + '”').join(', ') + '.' : ' Tốt lắm!'} Dữ kiện số được tô xanh.</div>`
        : '<div class="nb-fb">Câu này không có từ khóa trong danh sách. Hãy chú ý các dữ kiện số (tô xanh) và đơn vị của chúng.</div>';
    }
    return `<div class="muted small">Chạm vào những từ em thấy quan trọng, rồi bấm So sánh.</div>
      <div class="nb-kw-text">${html}</div>
      <div class="row"><button class="btn btn-sm btn-primary" data-kwcheck="1" data-tool="${esc(tkey)}">So sánh</button><button class="btn btn-sm" data-kwreset="1" data-tool="${esc(tkey)}">Làm lại</button></div>
      ${res}<div class="nb-kw-legend"><span class="a">Em gạch</span><span class="b">Từ khóa em bỏ sót</span><span class="c">Dữ kiện số</span></div>`;
  }
  function nbKwExplain() {
    return `<ul class="nb-kwlist">${NB_KW_GIAI.map(([k, g]) => `<li><b>${esc(k)}</b>: ${esc(g)}</li>`).join('')}</ul>`;
  }

  /**
   * Thang đơn vị. Với câu (it, x): em chọn đại lượng, đơn vị em đã dùng, rồi đơn vị đúng → lưu vào chi tiết lỗi (notebookTag).
   * Không có câu: chế độ tra cứu (bấm hai đơn vị để xem cách đổi).
   */
  function nbUnitTool(tkey, it, x) {
    const ct = (x && x.chiTietLoi) || {};
    const st = nb.tools[tkey] || (nb.tools[tkey] = { dl: NB_DL[ct.dl] ? ct.dl : 'chieuDai', em: ct.dvEm || '', dung: ct.dvDung || '', wrong: '' });
    const d = NB_DL[st.dl];
    let h = `<label class="small nb-dl">Đại lượng${it ? ' em đổi sai' : ''}: <select data-unitdl="1" data-tool="${esc(tkey)}">${Object.keys(NB_DL).map((k) => `<option value="${k}"${k === st.dl ? ' selected' : ''}>${esc(NB_DL[k].ten)}</option>`).join('')}</select></label>`;
    st.lech = nbLech(it, x);
    if (st.lech) h += `<div class="nb-fb bad">Đáp án của em lệch đúng ${pow10(st.lech)} lần so với đáp án đúng.</div>`;
    if (d.dacBiet) return h + `<div class="nb-fb">${esc(d.dacBiet)}</div>`;
    const exp = {};
    d.thang.forEach(([u, e]) => { exp[u] = e; });
    const rungs = d.thang.map(([u, e], i) => {
      let c = 'nb-rung';
      if (u === d.chuan) c += ' chuan';
      if (st.em === u) c += ' em';
      if (st.dung === u) c += ' ok';
      if (st.wrong === u) c += ' wrong';
      const step = i < d.thang.length - 1 ? `<span class="nb-step">×${pow10(e - d.thang[i + 1][1])}</span>` : '';
      return `<button class="${c}" data-unit="${esc(u)}" data-tool="${esc(tkey)}">${esc(u)}</button>${step}`;
    }).join('');
    h += `<div class="nb-ladder-wrap"><div class="nb-ladder" role="group" aria-label="Thang đơn vị ${esc(d.ten)}">${rungs}</div></div>
      <div class="muted small">Sang phải một bậc thì nhân với số ghi giữa hai bậc. Đơn vị chuẩn SI: <b>${esc(d.chuan)}</b> (khung đậm).</div>`;
    if (d.khac) h += `<div class="nb-other small muted">Đơn vị khác: ${d.khac.map(esc).join(' · ')}</div>`;
    const em = st.em && exp[st.em] != null ? st.em : '', dung = st.dung && exp[st.dung] != null ? st.dung : '';
    if (em && st.wrong && exp[st.wrong] != null) h += `<div class="nb-fb bad">Đổi từ ${esc(em)} sang ${esc(st.wrong)} chỉ lệch ${pow10(Math.abs(exp[em] - exp[st.wrong]))} lần, nhưng đáp án của em lệch ${pow10(Math.abs(st.lech))} lần. Em thử chọn lại nhé.</div>`;
    else if (em && dung) h += `<div class="nb-fb good">1 ${esc(em)} = ${pow10(exp[em] - exp[dung])} ${esc(dung)}${it ? `: số đo theo ${esc(em)} phải nhân với ${pow10(exp[em] - exp[dung])} để ra ${esc(dung)}.` : '.'}</div>`;
    else if (em) h += `<div class="nb-fb">${it ? `Em đã dùng <b>${esc(em)}</b>. Bấm vào đơn vị đúng mà dữ kiện này phải đổi sang.` : `Đã chọn ${esc(em)}. Bấm đơn vị muốn đổi sang.`}</div>`;
    else h += `<div class="nb-fb">${it ? 'Bấm vào đơn vị <b>em đã dùng</b> khi làm câu này.' : 'Bấm hai đơn vị để xem cách đổi.'}</div>`;
    return h;
  }

  /** Số mũ n khi đáp án Phần III của em lệch đúng 10ⁿ lần so với đáp án đúng (chỉ khi đáp án đã công bố). */
  function nbLech(it, x) {
    if (!it || !x || x.dapAn == null || it.loai !== 'TL') return 0;
    const a = nbNum(x.answer), d = nbNum(String(x.dapAn).split('|')[0]);
    if (!a || !d || a / d <= 0) return 0;
    const n = Math.round(Math.log10(a / d));
    return n && Math.abs(a / d / Math.pow(10, n) - 1) <= 0.01 ? n : 0;
  }

  /** Thời gian đề xuất (tỉ lệ đề 50 phút: 15 / 15 / 12 / 8) và lúc em làm xong từng phần (nếu bài có t). */
  function nbTimePlan(tg, ds) {
    const phut = (tg && tg.phut) || 50, k = phut / 50;
    const f = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
    const xong = tg && tg.xong;
    const plan = [['Phần I', 15, '1'], ['Phần II', 15, '2'], ['Phần III', 12, '3'], ['Kiểm tra lại', 8, null]];
    let moc = 0;
    const rows = plan.map(([ten, p, key]) => {
      moc += p * k;
      const thuc = key && xong && xong[key] != null ? xong[key] / 60 : null;
      const tre = thuc != null && thuc > moc + 0.5;
      return `<tr><td>${ten}</td><td class="num">${f(p * k)}′</td><td class="num">${key ? 'trước phút ' + f(moc) : 'cuối giờ'}</td>
        <td class="num">${thuc != null ? `<b class="${tre ? 'nb-bad' : 'nb-good'}">phút ${f(thuc)}</b>` : '—'}</td></tr>`;
    }).join('');
    return `<div class="muted small">Đề ${f(phut)} phút${xong ? ' · cột cuối là lúc em sửa đáp án cuối cùng của phần đó' : ''}</div>
      <div class="table-wrap"><table class="nb-plan"><thead><tr><th>Phần</th><th class="num">Đề xuất</th><th class="num">Mốc</th><th class="num">Em xong</th></tr></thead><tbody>${rows}</tbody></table></div>
      <ul class="nb-tips"><li>Câu nào quá 1–2 phút thì đánh dấu, làm sau.</li><li>Chừa ${f(8 * k)} phút cuối để dò lại cả bài${ds ? ', nhất là từng ý a, b, c, d của Phần II' : ''}.</li><li>Trước khi nộp, mở danh sách câu, kiểm tra không còn câu nào trống.</li></ul>`;
  }

  /* ---------- tải chi tiết, lưu phân loại, ghi chú ---------- */
  async function nbLoadDetail(keys) {
    keys = keys.filter((k) => !nb.detail[k]).slice(0, 20);
    if (!keys.length) return;
    keys.forEach((k) => { nb.loading[k] = 1; });
    const my = App.currentView();
    try {
      const r = await api('notebookItem', { keys });
      r.items.forEach((x) => { nb.detail[x.key] = x; delete nb.loading[x.key]; });
    } catch (e) {
      keys.forEach((k) => { nb.loading[k] = 'err'; });
      toast(e.message, 'err');
    }
    if (App.currentView() === my && document.getElementById('nbList')) { nbRenderList(); nbRenderBook(); }
  }

  /** Lưu loại lỗi em chọn (ma = '' → bỏ chọn), rồi tải lại sổ tay (màu, tỉ lệ thay đổi). */
  async function nbSaveTag(key, ma, y, chiTiet) {
    const it = nbFind(key);
    if (!it || nb.saving[key]) return;
    nb.saving[key] = 1;
    if (nb.filter.chuaPL) nb.filter.giu = Object.assign(nb.filter.giu || {}, { [key]: 1 });
    const my = App.currentView();
    try {
      xpNoteToast(await api('notebookTag', { items: [{ key, ma, y, chiTiet }] }));
      if (nb.detail[key] && chiTiet) nb.detail[key].chiTietLoi = Object.assign({ y }, chiTiet);
      const tok = App.cacheToken();
      const d = await api('notebook');
      App.cacheSet('notebook', d, tok);
      if (App.currentView() === my && document.getElementById('nbList')) {
        // Vòng 3 (V2-1): giữ ghi chú đang có ở máy (có thể chưa lưu xong) thay vì bản máy chủ vừa trả
        if (nb.data) {
          d.ghiChuChung = nb.data.ghiChuChung;
          const local = {};
          nb.data.items.forEach((x) => { local[x.key] = x.coGhiChu; });
          d.items.forEach((x) => { if (x.key in local) x.coGhiChu = local[x.key]; });
        }
        nb.data = d; delete nb.saving[key]; nbRenderBook(); nbRenderList(); nbMeta();
      }
    } catch (e) { toast(e.message, 'err'); }
    delete nb.saving[key];
  }
  function nbMeta() {
    const t = nb.data.tongHop, el = document.getElementById('nbMeta');
    if (el) el.textContent = `${t.tong} câu đã sai · ${t.chuaKhacPhuc} câu chưa làm đúng lại · ${t.lapLai} lỗi đang lặp lại`;
  }

  /* Vòng 2 (R-2): chữ đang gõ ghi ngay vào trạng thái (vẽ lại không mất chữ, không mất con trỏ); lưu lên máy chủ sau 1,2 s;
     rời trang / đổi màn / ẩn tab thì gửi ngay các ghi chú còn chờ. */
  const nbNoteTimers = {}, nbNotePending = {}, nbNoteInflight = {};
  function nbSetLocalNote(key, text) {
    if (key === '_CHUNG') { if (nb.data) nb.data.ghiChuChung = text; return; }
    if (nb.detail[key]) nb.detail[key].ghiChu = text;
    const it = nb.data && nbFind(key);
    if (it) it.coGhiChu = !!text.trim();
  }
  function nbStatusEl(key) {
    return key === '_CHUNG' ? document.getElementById('nbGsaved') : document.querySelector(`[data-nbsaved="${CSS.escape(key)}"]`);
  }
  async function nbSendNote(key, keepalive) {
    clearTimeout(nbNoteTimers[key]);
    delete nbNoteTimers[key];
    if (!(key in nbNotePending)) return;
    // Vòng 3 (V2-2): đang gửi bản trước thì chờ nó xong rồi gửi bản mới (không để bản cũ ghi sau bản mới).
    // Riêng lúc rời trang (keepalive) thì gửi luôn.
    if (nbNoteInflight[key] && !keepalive) return;
    const text = nbNotePending[key];
    delete nbNotePending[key];
    nbNoteInflight[key] = true;
    try {
      xpNoteToast(await api('notebookNote', { key, text }, { keepalive }));
      // R-3: không bỏ bản lưu sổ tay, chỉ cập nhật nó
      if (nb.data) App.cacheSet('notebook', nb.data, App.cacheToken());
      const st = nbStatusEl(key);
      if (st && !(key in nbNotePending)) st.textContent = 'Đã lưu';
    } catch (e) {
      if (!(key in nbNotePending)) nbNotePending[key] = text; // giữ lại để thử lần sau
      const st = nbStatusEl(key);
      if (st) st.textContent = 'Chưa lưu được';
      if (!keepalive) toast(e.message, 'err');
      delete nbNoteInflight[key];
      return;
    }
    delete nbNoteInflight[key];
    if (key in nbNotePending && !nbNoteTimers[key]) nbSendNote(key, false);
  }
  function nbQueueNote(key, text) {
    nbSetLocalNote(key, text);
    nbNotePending[key] = text;
    const st = nbStatusEl(key);
    if (st) st.textContent = 'Đang lưu…';
    clearTimeout(nbNoteTimers[key]);
    nbNoteTimers[key] = setTimeout(() => nbSendNote(key, false), 1200);
  }
  function nbFlushNotes() { Object.keys(nbNotePending).forEach((k) => nbSendNote(k, true)); }
  window.addEventListener('pagehide', nbFlushNotes);
  window.addEventListener('hashchange', nbFlushNotes);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') nbFlushNotes(); });
  /** Ô ghi chú đang có con trỏ: sau khi vẽ lại thì đặt lại con trỏ đúng chỗ. */
  function nbKeepFocus(root) {
    const a = document.activeElement;
    if (!a || !root.contains(a) || !a.dataset || a.dataset.nbnote == null) return () => {};
    const key = a.dataset.nbnote, s0 = a.selectionStart, s1 = a.selectionEnd;
    return () => {
      const t = root.querySelector(`[data-nbnote="${CSS.escape(key)}"]`);
      if (!t) return;
      t.focus();
      try { t.setSelectionRange(s0, s1); } catch (e) { /* bỏ qua */ }
    };
  }

  /* ---------- sự kiện ---------- */
  function nbToolEvent(e) {
    const t = e.target.closest('[data-tool]');
    if (!t) return false;
    const tkey = t.dataset.tool;
    if (t.dataset.kwtok != null) {
      const st = nb.tools[tkey], i = +t.dataset.kwtok;
      st.sel = st.sel.indexOf(i) >= 0 ? st.sel.filter((v) => v !== i) : st.sel.concat(i);
      return true;
    }
    if (t.dataset.kwcheck) { nb.tools[tkey].checked = true; return true; }
    if (t.dataset.kwreset) { nb.tools[tkey] = { sel: [], checked: false }; return true; }
    if (t.dataset.unit != null) {
      const st = nb.tools[tkey], u = t.dataset.unit;
      const item = tkey.indexOf('u:') === 0 ? nbFind(tkey.slice(2)) : null;
      if (!st.em || (st.em && st.dung) || (!item && st.em === u)) { st.em = u; st.dung = ''; st.wrong = ''; }
      else if (u !== st.em) {
        // Vòng 2 (K-2): đã biết đáp án lệch 10ⁿ thì cặp đơn vị phải lệch đúng 10ⁿ
        const d = NB_DL[st.dl], exp = {};
        (d.thang || []).forEach(([v, n]) => { exp[v] = n; });
        if (st.lech && Math.abs(exp[st.em] - exp[u]) !== Math.abs(st.lech)) { st.wrong = u; st.dung = ''; return true; }
        st.dung = u; st.wrong = '';
        if (item) nbSaveTag(item.key, 'TINH_TOAN', 'DON_VI', { dl: st.dl, dvEm: st.em, dvDung: u });
      }
      return true;
    }
    return false;
  }

  function nbListClick(e) {
    const retry = e.target.closest('[data-nbretry]');
    if (retry) {
      const key = retry.closest('.nb-item').dataset.key;
      delete nb.loading[key];
      nbLoadDetail([key]);
      nbRenderList();
      return;
    }
    const item = e.target.closest('.nb-item');
    const key = item && item.dataset.key;
    const chip = e.target.closest('[data-nbma]');
    if (chip && key) {
      const it = nbFind(key);
      if (it && !(it.loi.nguon === 'HS' && it.loi.ma === chip.dataset.nbma)) nbSaveTag(key, chip.dataset.nbma, chip.dataset.nbma === 'TINH_TOAN' ? (it.loi.y || '') : '');
      return;
    }
    const ych = e.target.closest('[data-nby]');
    if (ych && key) { nbSaveTag(key, 'TINH_TOAN', ych.dataset.nby, ych.dataset.nby === 'DON_VI' && nb.tools['u:' + key] ? { dl: nb.tools['u:' + key].dl } : undefined); return; }
    if (e.target.closest('[data-nbreset]') && key) { nbSaveTag(key, ''); return; }
    if (nbToolEvent(e)) { nbRenderList(); return; }
    const b = e.target.closest('[data-nbopen]');
    if (!b) return;
    const k = b.dataset.nbopen;
    if (nb.open.has(k)) nb.open.delete(k); else nb.open.add(k);
    nbRenderList();
  }

  function nbInput(e) {
    const ta = e.target.closest('[data-nbnote]');
    if (!ta) return;
    const key = ta.dataset.nbnote;
    if (key === '_CHUNG') nbGrowNote(ta);
    nbQueueNote(key, ta.value.slice(0, 500));
  }
  function nbChange(e) {
    const s = e.target.closest('[data-unitdl]');
    if (!s) return;
    nb.tools[s.dataset.tool] = { dl: s.value, em: '', dung: '', wrong: '' };
    if (s.closest('#nbBook')) nbRenderBook(); else nbRenderList();
  }

  /** Pha 7c: bắt đầu đề khắc phục (đi qua hộp mục tiêu điểm như các bài luyện khác). */
  function nbStartClick(e) {
    const b = e.target.closest('[data-nbstart]');
    if (!b) return false;
    const body = { kieu: 'KHAC_PHUC', mau: b.dataset.nbstart };
    if (b.dataset.ma) body.ma = b.dataset.ma;
    startPractice(b, body);
    return true;
  }

  function nbBookClick(e) {
    if (nbStartClick(e)) return;
    const fx = e.target.closest('[data-nbfix]');
    if (fx) {
      const ma = fx.dataset.nbfix;
      if (nb.fix.has(ma)) nb.fix.delete(ma); else { nb.fix.add(ma); nbBookNeed(ma); }
      nbRenderBook();
      return;
    }
    if (nbToolEvent(e)) { nbRenderBook(); return; }
    const t = e.target.closest('[data-nbtype]');
    const c = e.target.closest('[data-nbch]');
    if (!t && !c) return;
    if (t) {
      const ma = t.dataset.nbtype;
      nb.filter = { loai: ma, src: '', mau: '', q: '', from: ma === 'CHUA_RO' ? 'Chưa phân loại' : NB_LOAI[ma].ten, chuong: '' };
    } else {
      nb.filter = { loai: '', src: '', mau: '', q: '', from: 'Hổng kiến thức · ' + c.dataset.nbch, chuong: c.dataset.nbch };
    }
    ['nbfLoai', 'nbfSrc', 'nbfMau', 'nbfQ'].forEach((id) => { document.getElementById(id).value = id === 'nbfLoai' && t ? t.dataset.nbtype : ''; });
    nbRenderList();
    nbSetTab('cau');
    if (window.matchMedia('(min-width: 901px)').matches) document.getElementById('nbListTitle').scrollIntoView({ block: 'start' });
  }

  /** Mở "Cách sửa" trong sổ: tải chi tiết các câu cần (thẻ công thức, câu để gạch từ khóa, thời gian). */
  function nbBookNeed(ma) {
    const its = nb.data.items.filter((x) => x.loi.ma === ma);
    const want = ma === 'CONG_THUC' ? its : ma === 'DOC_DE' || ma === 'SOT' ? its.slice(0, 1) : [];
    nbLoadDetail(want.map((x) => x.key));
  }
  const nbLatest = (ma) => nb.data.items.filter((x) => x.loi.ma === ma).sort((a, b) => NB_SEV[a.mau] - NB_SEV[b.mau])[0];
  function nbBookFix(ma) {
    if (ma === 'CONG_THUC') {
      const its = nb.data.items.filter((x) => x.loi.ma === ma);
      if (its.some((x) => !nb.detail[x.key])) return loadingHtml('Đang tải thẻ công thức…');
      const seen = {}, list = [];
      its.forEach((x) => (nb.detail[x.key].congThuc || []).forEach((f) => { const k = f.ten + '|' + f.congThuc; if (!seen[k]) { seen[k] = 1; list.push(f); } }));
      return `<div class="nb-tool">${list.length ? nbFormulaCards(list) : '<div class="nb-fb">Thầy chưa nhập thẻ công thức cho các bài em hay nhầm. Em ghi công thức đúng vào ô Ghi chú của em bên dưới.</div>'}</div>`;
    }
    if (ma === 'DOC_DE') {
      const it = nbLatest(ma), x = it && nb.detail[it.key];
      return `<div class="nb-tool"><h4>Từ khóa dễ đọc sai</h4>${nbKwExplain()}${it ? (x ? (x.go ? '' : `<h4>Luyện gạch từ khóa (câu ${esc(it.nguon.stt)}, ${esc(it.nguon.tieuDe)})</h4>${nbKwTool('kwb:' + it.key, x.noiDung)}`) : loadingHtml()) : ''}</div>`;
    }
    if (ma === 'TINH_TOAN') {
      return `<div class="nb-tool"><h4>Thang đổi đơn vị</h4>${nbUnitTool('ub', null, null)}<h4>Khi bấm máy</h4>
        <ul class="nb-tips"><li>Đổi hết về đơn vị chuẩn trước khi thay số.</li><li>Ước lượng bậc độ lớn trước khi bấm máy.</li><li>Viết quy ước dấu (Q, A…) trước khi tính.</li></ul></div>`;
    }
    if (ma === 'SOT') {
      const it = nbLatest(ma), x = it && nb.detail[it.key];
      return `<div class="nb-tool">${it && !x && nb.loading[it.key] === 1 ? loadingHtml() : nbTimePlan(x && x.thoiGian, true)}</div>`;
    }
    return '';
  }

  function nbRenderBook() {
    const el = document.getElementById('nbBook');
    if (!el || !nb.data) return;
    const t = nb.data.tongHop;
    const segColor = (ma) => (NB_LOAI[ma] || NB_LOAI.CHUA_RO).mau;
    let h = `<div class="nb-book-head"><h2 id="nbBookTitle">Sổ tay</h2><div class="nb-legend"><span><i class="nb-dot do"></i>Lặp lại</span><span><i class="nb-dot vang"></i>Đang mắc</span><span><i class="nb-dot xanh"></i>Đã khắc phục</span></div></div>`;
    h += `<div class="nb-ratio-row"><div class="nb-ratio" role="img" aria-label="Tỉ lệ các loại lỗi">${t.tiLe.map((s) => `<i style="width:${(s.so / t.tong) * 100}%;background:${segColor(s.ma)}" title="${esc(s.ten)}: ${s.so} câu"></i>`).join('')}</div></div>`;
    h += `<div class="nb-ratio-legend">${t.tiLe.map((s) => `<span><i class="nb-sw" style="background:${segColor(s.ma)}"></i>${esc(s.ten)} <b class="num">${s.tiLe}%</b></span>`).join('')}</div>`;
    h += `<div class="nb-sec"><div class="nb-sec-h"><h3>Sai ngoo</h3><span class="muted">sửa được ngay bằng thói quen</span></div>`;
    h += t.saiNgoo.length ? t.saiNgoo.map((s) => {
      const open = nb.fix.has(s.ma);
      return `<div class="nb-err"><div class="nb-err-line"><i class="nb-dot ${s.mau}" title="${s.lapLai ? 'Lặp lại' : s.mau === 'vang' ? 'Đang mắc' : 'Đã khắc phục'}"></i>
        <button class="nb-err-name" data-nbtype="${s.ma}" title="Xem các câu thuộc lỗi này">${esc(s.ten)}</button>
        <span class="nb-err-meta">${s.lapLai ? '<span class="nb-rep">Lặp lại</span>' : ''}<span class="num"><b>${s.so}</b> câu · ${s.tiLe}%</span></span></div>
        <div class="nb-err-sub"><div class="nb-err-bar"><i style="width:${s.tiLe}%;background:${segColor(s.ma)}"></i></div>
          ${practiceAllowed() && s.mau !== 'xanh' ? `<button class="nb-fix-toggle" data-nbstart="MOT_LOI" data-ma="${s.ma}" title="Đề 5 câu, 7 phút cho lỗi này">Ôn lỗi này</button>` : ''}
          <button class="nb-fix-toggle" data-nbfix="${s.ma}" aria-expanded="${open}">${open ? 'Thu gọn ▾' : 'Cách sửa ▸'}</button></div>
        ${open ? `<div class="nb-fix-panel">${nbBookFix(s.ma)}</div>` : ''}</div>`;
    }).join('') : '<div class="muted nb-line">Chưa có lỗi nào thuộc nhóm này.</div>';
    h += '</div>';
    const hk = t.hongKT;
    if (hk.so) {
      h += `<details class="nb-hkt nb-sec" id="nbHkt"${nb.hkt ? ' open' : ''}><summary><h3>Hổng kiến thức</h3><span class="nb-more"><span class="closed">${hk.so} câu · Xem bản đồ ▸</span><span class="opened">Thu gọn ▾</span></span></summary>
        <div class="nb-hkt-sum">Gồm câu chưa biết làm${hk.doanMo ? `, ${hk.doanMo} câu đoán mò` : ''}${hk.chuaRo ? ` và ${hk.chuaRo} câu chưa phân loại` : ''}.</div>
        ${hk.chuong.map((c) => `<div class="nb-map-ch"><i class="nb-dot ${c.mau}"></i><button class="nb-err-name" data-nbch="${esc(c.chuong)}">${esc(c.chuong)}</button><span class="num">${c.so} câu</span></div>
          ${c.bai.map((b) => `<div class="nb-map-bai"><span>${esc(b.bai)}</span><span class="num">${b.so}</span></div>`).join('')}`).join('')}
        ${hk.chuaRo ? `<button class="nb-link" data-nbtype="CHUA_RO">Phân loại ${hk.chuaRo} câu còn lại ▸</button>` : ''}
        ${practiceAllowed() && hk.so ? `<div><button class="nb-link" data-nbstart="MOT_LOI" data-ma="HONG">Ôn phần hổng kiến thức (5 câu · 7 phút) ▸</button></div>` : ''}</details>`;
    }
    h += `<div class="nb-sec"><div class="nb-sec-h"><h3>Ghi chú của em</h3><span class="nb-saved" id="nbGsaved"></span></div>
      <textarea class="nb-notes" id="nbGnote" data-nbnote="_CHUNG" maxlength="500" aria-label="Ghi chú của em" placeholder="Viết điều em muốn nhớ trước mỗi bài kiểm tra…">${esc(nb.data.ghiChuChung || '')}</textarea></div>`;
    const keep = nbKeepFocus(el);
    el.innerHTML = h;
    math(el);
    keep();
    const det = document.getElementById('nbHkt');
    if (det) det.addEventListener('toggle', () => { nb.hkt = det.open; });
    nbSnapBook();
  }

  /* Giữ chữ khớp dòng kẻ 32px: khối "Cách sửa" bù cho tròn bội 32px; ô ghi chú cao theo số dòng (không thanh cuộn). */
  const NB_LN = 32;
  function nbGrowNote(t) {
    t = t || document.getElementById('nbGnote');
    if (!t) return;
    t.style.height = '0px';
    t.style.height = Math.max(4, Math.ceil(t.scrollHeight / NB_LN)) * NB_LN + 'px';
  }
  function nbSnapBook() {
    document.querySelectorAll('#nbBook .nb-fix-panel').forEach((p) => {
      p.style.paddingBottom = '0px';
      const r = p.getBoundingClientRect().height % NB_LN;
      p.style.paddingBottom = (r > 0.5 ? NB_LN - r : 0) + 'px';
    });
    nbGrowNote();
  }
  window.addEventListener('resize', () => { if (document.getElementById('nbBook')) nbSnapBook(); });

  /* ---------- lời nhắc ở trang chủ, trước khi làm đề, trang kết quả (Pha 7b, 20) ---------- */
  /** Trang chủ: số câu ở ô "Sửa câu sai" và một hàng "lỗi đang lặp lại". */
  async function nbHomeBanner() {
    const el = document.getElementById('nbBanner');
    if (!el) return;
    const ve = (d) => {
      if (!d || !el.isConnected) return;
      const lap = d.tongHop.saiNgoo.filter((s) => s.lapLai);
      el.innerHTML = lap.length ? hangHtml({ cls: 'nb-banner', href: '#/so-tay', truoc: hangIc('📒'), b: `${lap.length} lỗi đang lặp lại`, s: lap.map((s) => esc(s.ten)).join(', ') }) : '';
      const o = document.getElementById('homeSua'), so = document.getElementById('homeSuaSo');
      if (!o || !so) return;
      // Máy chủ chưa có suaCau (trước 1.21.0): đếm câu chưa làm đúng lại mà đề đã đóng — đúng những câu Luyện tập cho sửa
      const sc = d.suaCau, chua = d.items.filter((x) => x.mau === 'do'), n = chua.filter((x) => x.congBo).length;
      if (sc && (sc.san || sc.tuongTu)) o.dataset.suacau = '1'; else delete o.dataset.suacau; // có câu làm được → bấm là vào làm luôn
      so.textContent = sc ? (sc.san ? `${sc.san} câu làm được ngay` : sc.tuongTu ? 'Luyện câu tương tự' : sc.cho ? `${sc.cho} câu chờ đề đóng` : sc.mai ? 'Hôm nay sửa xong rồi' : 'Chưa có câu sai') : n ? `${n} câu làm được ngay` : chua.length ? `${chua.length} câu chờ đề đóng` : 'Chưa có câu sai';
    };
    // Vẽ ngay bản lưu; bản lưu quá 10 phút thì hỏi lại (sang ngày mới, đề vừa đóng → số câu làm được đổi)
    try {
      const luu = App.cacheGet('notebook');
      ve(await nbFetch());
      if (luu && luu.d && !(Date.now() - luu.t < 10 * 60000)) ve(await nbFetch(true));
    } catch (e) { /* không chặn trang chủ */ }
  }

  /** Lời nhắc trước khi làm đề thi, lấy từ sổ tay (Pha 20, A6: chỉ nhắc, không bắt tích). Không có gì để nhắc → ''. */
  async function nbNhacHtml() {
    if (!notebookAllowed()) return '';
    const d = await nbFetch(true); // Vòng 2 (R-6): không dùng lời nhắc cũ lưu trên máy
    const list = (d && d.nhacNho) || [];
    if (!list.length) return '';
    const note = String(d.ghiChuChung || '').trim();
    return `<div class="nb-remind"><div class="nb-blk">Nhớ khi làm bài</div><ul>
      ${list.map((r) => `<li><i class="nb-dot ${r.mau}"></i><span><b>${esc(r.ten)}${r.lapLai ? ' (lặp lại)' : ''}.</b> ${esc(r.nhac)}</span></li>`).join('')}
      ${note ? `<li><i class="nb-dot" style="background:var(--primary)"></i><span><b>Ghi chú của em.</b> ${esc(note).replace(/\n/g, ' · ')}</span></li>` : ''}</ul></div>`;
  }

  /**
   * Trang kết quả: thẻ "Sổ tay" có khung "Em sai vì sao?" (TC-7.9). Khung mở sẵn ở lần xem đầu của mỗi bài
   * (nằm trong trang, không che điểm và lời giải), bỏ qua được; nút "Phân loại lỗi" mở lại.
   */
  let choLuu = null; // đang gửi lý do sai tự lưu lúc rời trang kết quả: Sổ tay chờ xong mới tải
  async function nbAfterResult(v) {
    if (!notebookAllowed() || !v || !v.id || v.giuDiem) return;
    const wrongs = (v.items || []).filter((it) => !(it.score >= it.max - 1e-9 && it.max > 0));
    const kp = (v.khacPhuc || []).filter((x) => x.truoc !== x.sau);
    if (!wrongs.length && !kp.length) return;
    const my = App.currentView(), seenKey = 'ld_nbwhy_' + v.id;
    // Việc học trước, thưởng sau: ô Sổ tay nằm ngay dưới ô điểm (và ô đề chung / thi thử nếu có), trên ô mục tiêu và ô XP.
    // Giữ sẵn chỗ trong lúc tải: mạng chậm thì phần em đang đọc không bị đẩy xuống dưới ngón tay.
    const cho = document.createElement('div');
    cho.className = 'card nb-cho no-print' + (wrongs.length && !store.get(seenKey, false) ? ' mo' : '');
    cho.id = 'nbCho';
    cho.innerHTML = '<div class="card-title"><h2>Sổ tay</h2></div><div class="muted">Đang tải…</div>';
    const duoi = $app.querySelector('.goal-card') || document.getElementById('gmXp'), dau = $app.querySelector('.card');
    if (duoi) duoi.before(cho); else if (dau) dau.after(cho); else $app.prepend(cho);
    const thay = (moi) => App.giuCho(cho, () => { if (moi) cho.before(moi); cho.remove(); });
    let r = { items: [], daPhanLoai: true };
    if (wrongs.length) { try { r = await api('notebookResult', { resultId: v.id }); } catch (e) { /* mất mạng: chỉ còn phần câu đổi màu, nếu có */ } }
    if (App.currentView() !== my) return;
    if (!r.items.length && !kp.length) return thay(null);
    const st = { open: !r.daPhanLoai && !store.get(seenKey, false), pick: {}, tay: {}, i: 0, luu: false }; // tay: lý do em tự chọn hoặc đồng ý với máy
    if (st.open) store.set(seenKey, true);
    r.items.forEach((x) => { st.pick[x.key] = x.loi.nguon === 'HS' || (x.loi.nguon === 'MAY' && !x.loi.canHoi) ? x.loi.ma : ''; });
    // Lý do đã chọn mà chưa lưu được (tắt web, mất mạng): nhớ trên máy, mở lại bài thì chọn tiếp
    const nhap = store.get('ld_nbnhap', null);
    if (nhap && nhap.id === v.id && !r.daPhanLoai) r.items.forEach((x) => { const ma = nhap.pick[x.key]; if (x.loi.nguon !== 'HS' && NB_PICK.includes(ma)) { st.pick[x.key] = ma; st.tay[x.key] = true; if (!nhap.sau) st.open = true; } }); // đã bấm "Để sau" thì giữ lựa chọn, không tự mở
    const snippet = (stt) => {
      const it = (v.items || []).find((q) => q.stt === stt);
      const t = nbPlain(it && it.noiDung);
      return t.length > 120 ? t.slice(0, 120) + '…' : t;
    };
    const card = document.createElement('div');
    card.className = 'card nb-result no-print';
    card.id = 'nbResult';
    const cuaEm = (x) => !!st.pick[x.key] && (st.tay[x.key] || x.loi.nguon === 'HS');
    const canLuu = () => r.items.filter((x) => cuaEm(x) && !(x.loi.nguon === 'HS' && x.loi.ma === st.pick[x.key]));
    const nutLuu = (chinh) => `<button class="btn${chinh ? ' btn-primary' : ''}" data-why="save" id="nbWhySave">Lưu ${canLuu().length} câu đã chọn</button>`;
    // Hỏi từng câu một: chạm một lý do là sang câu kế; hết câu mới tới nút Lưu (dừng giữa chừng vẫn lưu được)
    const cauHtml = (x, n) => {
      const it = (v.items || []).find((q) => q.stt === x.stt) || {};
      return `<div class="nb-why-dau"><h3 class="nb-why-h" id="nbWhyH" tabindex="-1">Em sai vì sao? <span class="muted small">${st.i + 1}/${n}</span></h3><button type="button" class="linklike nb-why-xem" data-why="skip">Để sau</button></div>
          <div class="nb-why"><div class="nb-why-item" data-key="${esc(x.key)}"><div class="small"><b>Câu ${x.stt}.</b> ${esc(snippet(x.stt))}${x.lapLai ? '<span class="nb-rep">Lỗi lặp lại</span>' : ''}${v.reveal && !it.an && !it.go ? ` <button type="button" class="linklike nb-why-xem" data-jump="${x.stt}">Xem lời giải</button>` : ''}</div>
            <div class="nb-chips">${NB_PICK.map((ma) => {
              const on = st.pick[x.key] === ma, ask = !st.pick[x.key] && x.loi.nguon === 'MAY' && x.loi.canHoi && x.loi.ma === ma;
              return `<button class="nb-chip${on ? ' on' : ''}${ask ? ' ask' : ''}" data-whyma="${ma}" aria-pressed="${on}"${ask ? ' title="Máy đoán"' : ''}><i class="nb-sw" style="background:${NB_LOAI[ma].mau}"></i>${esc(NB_LOAI[ma].ten)}</button>`;
            }).join('')}</div>${!st.pick[x.key] && x.loi.nguon === 'MAY' && x.loi.canHoi ? '<div class="muted small">Dấu ? là máy đoán.</div>' : ''}</div></div>
          <div class="row nb-why-nut">${st.i ? '<button class="btn" data-why="truoc">← Câu trước</button>' : ''}<button class="btn" data-why="sau">${st.pick[x.key] ? 'Câu tiếp →' : 'Bỏ qua câu này'}</button>${canLuu().length ? nutLuu(false) : ''}</div>`;
    };
    const hetHtml = (n) => `<h3 class="nb-why-h" id="nbWhyH" tabindex="-1">Em đã chọn lý do cho ${r.items.filter(cuaEm).length}/${n} câu</h3>
          <div class="row nb-why-nut"><button class="btn" data-why="truoc">← Câu trước</button>${canLuu().length ? nutLuu(true) : '<button class="btn" data-why="skip">Để sau</button>'}</div>`;
    const nhoNhap = () => { const p = {}; canLuu().forEach((x) => { p[x.key] = st.pick[x.key]; }); if (Object.keys(p).length) store.set('ld_nbnhap', { id: v.id, pick: p }); else store.del('ld_nbnhap'); };
    const sang = (i) => { st.i = Math.max(0, Math.min(r.items.length, i)); draw(); const f = card.querySelector('#nbWhyH'); if (f) f.focus({ preventScroll: true }); };
    const draw = () => {
      const lap = r.items.filter((x) => x.lapLai);
      const MAU = { do: 'đỏ', vang: 'vàng', xanh: 'xanh' };
      let h = `<div class="card-title"><h2>Sổ tay</h2><div class="row">${st.open || !r.items.length ? '' : '<button class="btn btn-sm btn-primary" data-why="open">Phân loại lỗi</button>'}<a class="btn btn-sm" href="#/so-tay">Mở sổ tay</a></div></div>
        ${kp.length ? `<div class="nb-kp"><b>Câu đã sai trước đây vừa đổi màu:</b>${kp.map((x) => `<div><i class="nb-dot ${x.truoc}"></i> → <i class="nb-dot ${x.sau}"></i> Câu ${esc(x.stt)} · ${esc(x.luyenTap ? 'Luyện tập: ' + x.tieuDe : x.tieuDe)}: ${MAU[x.truoc] || '—'} → <b>${MAU[x.sau]}</b>${x.sau === 'xanh' ? ' (đã khắc phục)' : ''}</div>`).join('')}</div>` : ''}
        ${r.items.length ? `<div>Bài này có <b>${r.items.length}</b> câu sai${r.daPhanLoai ? ', em đã phân loại đủ' : ''}.</div>` : '<div>Bài này không có câu sai.</div>'}
        ${lap.length ? `<div class="nb-lap">${lap.map((x) => `Câu ${x.stt}: <b>${esc(NB_LOAI[x.loi.ma].ten)}</b>: lỗi này em đã mắc ${x.soCauLoai || 'nhiều'} lần.`).join('<br>')}</div>` : ''}`;
      if (st.open) h += st.i < r.items.length ? cauHtml(r.items[st.i], r.items.length) : hetHtml(r.items.length);
      card.innerHTML = h;
    };
    if (st.open) st.i = Math.max(0, r.items.findIndex((x) => !cuaEm(x)));
    draw();
    thay(card);
    const goi = () => canLuu().map((x) => ({ key: x.key, ma: st.pick[x.key], y: st.pick[x.key] === x.loi.ma ? x.loi.y || '' : '' }));
    // Rời trang kết quả khi còn lý do chưa lưu: tự lưu, em khỏi phải nhớ bấm Lưu
    const roi = () => {
      window.removeEventListener('hashchange', roi, true);
      const items = st.luu ? [] : goi();
      if (!items.length || !store.get('ld_token', null)) return;
      App.cacheDel('notebook');
      const gui = api('notebookTag', { items }).then((kq) => {
        store.del('ld_nbnhap'); App.cacheDel('notebook');
        toast('Đã lưu lý do sai vào sổ tay', 'ok'); xpNoteToast(kq);
      }).catch(() => toast('Chưa lưu được lý do sai. Mở lại bài vừa làm để lưu.', 'err')).then(() => { if (choLuu === gui) choLuu = null; });
      choLuu = gui;
    };
    window.addEventListener('hashchange', roi, true); // chạy trước khi màn mới được vẽ
    const dong = () => { st.open = false; draw(); const f = card.querySelector('[data-why="open"]'); if (f) f.focus({ preventScroll: true }); };
    card.onclick = async (e) => {
      const xem = e.target.closest('[data-jump]');
      if (xem) { // xem lời giải nằm xa bên dưới: để sẵn đường quay lại câu đang chọn
        const cau = document.getElementById('rv-' + xem.dataset.jump), cu = document.getElementById('nbVe');
        if (cu) cu.remove();
        if (!cau) return;
        const ve = document.createElement('button');
        ve.type = 'button'; ve.id = 'nbVe'; ve.className = 'btn no-print'; ve.textContent = '↑ Chọn lý do sai câu này';
        ve.onclick = () => { ve.remove(); card.scrollIntoView({ behavior: 'smooth', block: 'start' }); const f = card.querySelector('#nbWhyH'); if (f) f.focus({ preventScroll: true }); };
        cau.append(ve);
        return;
      }
      if (st.luu) return; // đang lưu: không nhận thêm lựa chọn, kẻo báo "Đã lưu" mà thiếu
      const chip = e.target.closest('[data-whyma]');
      if (chip) {
        if (st.cham === chip.dataset.whyma && Date.now() - st.luc < 350) return; // chạm đúp: lần chạm thứ hai rơi vào câu kế, bỏ qua
        st.cham = chip.dataset.whyma; st.luc = Date.now();
        const x = r.items[st.i];
        const bo = st.pick[x.key] === chip.dataset.whyma && cuaEm(x); // chạm lý do máy chọn sẵn = đồng ý
        st.pick[x.key] = bo ? '' : chip.dataset.whyma; st.tay[x.key] = !bo; nhoNhap();
        if (bo) draw(); else sang(st.i + 1); // chạm lại lý do em đang chọn = bỏ chọn, ở nguyên câu này
        return;
      }
      const b = e.target.closest('[data-why]');
      if (!b) return;
      st.cham = '';
      if (b.dataset.why === 'open') { st.open = true; sang(Math.max(0, r.items.findIndex((x) => !cuaEm(x)))); return; }
      if (b.dataset.why === 'truoc') return sang(st.i - 1);
      if (b.dataset.why === 'sau') { const x = r.items[st.i]; if (st.pick[x.key]) { st.tay[x.key] = true; nhoNhap(); } return sang(st.i + 1); }
      if (b.dataset.why === 'skip') { const n = store.get('ld_nbnhap', null); if (n && n.id === v.id) store.set('ld_nbnhap', Object.assign(n, { sau: true })); return dong(); }
      st.luu = true;
      await withBusy(b, async () => {
        const items = goi();
        try {
          if (items.length) xpNoteToast(await api('notebookTag', { items }));
          App.cacheDel('notebook');
          items.forEach((it) => { const x = r.items.find((y) => y.key === it.key); if (x) x.loi = { ma: it.ma, nguon: 'HS', canHoi: false }; });
          r.daPhanLoai = r.items.every((x) => x.loi.nguon === 'HS');
          store.del('ld_nbnhap');
          dong();
          toast(items.length ? 'Đã lưu vào sổ tay' : 'Không có thay đổi', 'ok');
        } catch (err) { toast(err.message, 'err'); }
      });
      st.luu = false;
    };
  }

  return { viewNotebook, nbHomeBanner, nbNhacHtml, nbAfterResult };
};
