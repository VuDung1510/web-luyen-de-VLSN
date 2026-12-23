/* Trang quản trị giáo viên */
(function () {
  'use strict';
  const { esc, fmtNum, rich, math, toast, modal, confirmBox, loadingHtml, withBusy, store, cached } = App;
  App.tokenKey = 'ld_admin_token';
  // Mọi lần ghi thành công đều làm dữ liệu đệm của trang quản trị cũ đi → xóa để không hiện lại bản cũ
  const api = (action, body, opts) => App.api(action, body, opts).then((d) => {
    if (/^admin(Save|Delete|Import)/.test(action)) App.cacheDel('*');
    return d;
  });
  const $app = document.getElementById('app');
  let me = store.get('ld_admin_user', null);
  // Đệm trang quản trị: sessionStorage (mất khi đóng tab), chỉ 3 tab Tổng quan, Đề thi, Kết quả; không lưu PIN
  if (me) App.setCacheScope('session', 'admin');
  let pub = store.get('ld_pub', {});
  let studentsCache = null;

  // K-3: vẽ lại màn đăng nhập sau khi nơi gọi đã xử lý lỗi (tránh hộp "Có lỗi" đè lên màn đăng nhập)
  App.setAuthErrorHandler((msg) => { logout(true); setTimeout(route, 0); toast(msg, 'err'); });

  const STATUS = { NHAP: 'Bản nháp', MO: 'Đang mở', DONG: 'Đã đóng' };
  const REVEAL = { NGAY: 'Ngay sau khi nộp', SAU_HAN: 'Sau khi đề đóng / hết hạn', KHONG: 'Không hiện' };

  function boot() {
    if (!App.CFG.API_URL) {
      $app.innerHTML = `<div class="card narrow"><h1>Chưa kết nối máy chủ</h1><p>Mở file <code>assets/js/config.js</code> và dán URL ứng dụng web Apps Script vào <code>API_URL</code>. Xem README để biết cách cài.</p></div>`;
      return;
    }
    // K-2 (Pha 6): bản lưu của máy chủ cũ (không có features) thì luôn hỏi lại, để F5 sau khi triển khai thấy ngay máy chủ mới
    const saved = store.get('ld_pub', null);
    if (!App.pubFresh() || !(saved && Array.isArray(saved.features))) refreshPub();
    window.addEventListener('hashchange', route);
    window.addEventListener('beforeunload', (e) => { if (editorDirty) { e.preventDefault(); e.returnValue = ''; } });
    route();
  }

  /**
   * Hỏi lại cấu hình máy chủ. Máy chủ đổi danh sách tính năng (vừa cập nhật / vừa lưu cài đặt) thì vẽ lại màn đang xem
   * (trừ trình soạn đề đang có thay đổi chưa lưu). Lỗi mạng: giữ bản cũ.
   */
  function refreshPub() {
    return api('publicConfig', {}, { tokenKey: false }).then((p) => {
      const old = store.get('ld_pub', null);
      const changed = !old || JSON.stringify(old.features || null) !== JSON.stringify(p.features || null) || old.version !== p.version || !!old.practice !== !!p.practice;
      pub = p; App.savePub(p);
      if (changed && old && me && store.get('ld_admin_token') && !editorDirty) route();
      return p;
    }).catch(() => null);
  }

  function logout(silent) {
    store.del('ld_admin_token'); store.del('ld_admin_user');
    App.clearCache();
    App.setCacheScope(null);
    studentsCache = null;
    // R-13 (Pha 2): thống kê kho, giỏ câu và bộ lọc Ngân hàng thuộc phiên đăng nhập cũ
    bankMeta = null; draftFromBank = null;
    try { [CART_KEY, BF_KEY, 'ld_bank_so', RV_KEY, RV_DEM_KEY].forEach((k) => sessionStorage.removeItem(k)); } catch (e) { /* bỏ qua */ }
    me = null;
    if (!silent) toast('Đã đăng xuất');
    route();
  }

  function renderUserBox() {
    const nav = document.getElementById('nav');
    const box = document.getElementById('userBox');
    if (!me) { nav.classList.add('hidden'); box.innerHTML = ''; return; }
    nav.classList.remove('hidden');
    reviewNavLabel();
    box.innerHTML = `<a class="btn btn-sm" href="./" target="_blank" rel="noopener">Trang học sinh ↗</a><button class="btn btn-sm" id="btnOut">Đăng xuất</button>`;
    document.getElementById('btnOut').onclick = () => logout();
  }

  let editorDirty = false;
  let editorHash = '';
  function route() {
    if (editorDirty && location.hash === editorHash) return; // quay lại trang soạn sau khi bấm Hủy
    if (editorDirty && !confirm('Đề đang soạn chưa lưu. Rời trang và bỏ các thay đổi?')) { history.back(); return; }
    editorDirty = false;
    App.newView();
    renderUserBox();
    if (!me || !store.get('ld_admin_token')) return viewLogin();
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.remove('active'));
    const nav = (k) => { const a = document.querySelector(`[data-nav="${k}"]`); if (a) a.classList.add('active'); };
    window.scrollTo(0, 0);
    switch (parts[0]) {
      case 'de-thi':
        nav('exams');
        if (parts[1] === 'moi') return viewEditor(null);
        if (parts[1] === 'sua') return viewEditor(parts[2]);
        if (parts[1] === 'thong-ke') return viewExamStats(parts[2]);
        return viewExams();
      case 'ngan-hang': nav('bank'); return parts[1] === 'pool' ? viewPool() : viewBank();
      case 'soat-cau': nav('review'); return viewReview();
      case 'hoc-sinh': nav('students'); return parts[1] === 'nhom' && App.has('nhom') ? viewNhom() : parts[1] === 'hoi-dap' && App.has('hoiDap') ? viewHoiDapGv() : parts[1] === 'nuoc-rut' && App.has('nuocRut') ? viewNuocRutGv() : parts[1] === 'thu-thach' && App.has('thuThach') ? viewThuThachGv(parts[2] || '', parts[3] || '') : viewStudents();
      case 'ket-qua': nav('results'); return parts[1] === 'xem' ? viewResult(parts[2]) : viewResults();
      case 'bang-diem': nav('gradebook'); return viewGradebook();
      case 'cai-dat': nav('settings'); return viewSettings();
      default: nav('home'); return viewHome();
    }
  }

  const errorBox = (e) => `<div class="card empty"><b>Có lỗi:</b> ${esc(e.message)}<div style="margin-top:10px"><button class="btn" onclick="location.reload()">Tải lại</button></div></div>`;

  /* ================= ĐĂNG NHẬP ================= */
  function viewLogin() {
    $app.innerHTML = `<div class="narrow"><div class="card">
      <h1 style="text-align:center">Đăng nhập quản trị</h1>
      <div id="gArea" class="hidden"><div class="gbtn" id="gBtn"></div><div class="divider">hoặc dùng mật khẩu</div></div>
      <div class="field"><label for="pw">Mật khẩu quản trị</label><input id="pw" type="password" autocomplete="current-password"></div>
      <button class="btn btn-primary btn-block" id="btnLogin">Đăng nhập</button>
      <p class="muted small" style="margin-top:12px">Mật khẩu nằm ở trang tính <b>CaiDat</b> (dòng MAT_KHAU_QUAN_TRI) trong file Google Sheet của bạn.</p>
    </div></div>`;
    const go = (btn) => withBusy(btn, async () => {
      try { done(await api('loginAdminPassword', { password: document.getElementById('pw').value }, { tokenKey: false })); }
      catch (e) { toast(e.message, 'err'); }
    });
    document.getElementById('btnLogin').onclick = (e) => go(e.currentTarget);
    document.getElementById('pw').onkeydown = (e) => { if (e.key === 'Enter') go(document.getElementById('btnLogin')); };
    const showG = (p) => {
      if (!p.googleClientId) return;
      document.getElementById('gArea').classList.remove('hidden');
      App.renderGoogleButton(document.getElementById('gBtn'), p.googleClientId, async (credential) => {
        try { done(await api('loginGoogle', { credential, as: 'teacher' }, { tokenKey: false })); } catch (e) { toast(e.message, 'err'); }
      });
    };
    if (pub.googleClientId || App.pubFresh()) showG(pub);
    else api('publicConfig', {}, { tokenKey: false }).then((p) => { pub = p; showG(p); }).catch(() => {});
    function done(r) {
      App.clearCache();
      store.set('ld_admin_token', r.token);
      store.set('ld_admin_user', r.user);
      me = r.user;
      App.setCacheScope('session', 'admin');
      route();
    }
  }

  /* ================= TỔNG QUAN ================= */
  // Máy chủ mới: adminBootstrap (tổng quan + danh sách đề) trong 1 lần gọi; máy chủ cũ: adminOverview
  async function loadOverview() {
    if (App.canTry('adminBootstrap')) {
      try {
        const tok = App.cacheToken();
        const b = await api('adminBootstrap');
        App.cacheSet('exams', b.exams, tok);
        return b.overview;
      } catch (e) { if (!e.unsupported) throw e; }
    }
    return api('adminOverview');
  }

  function viewHome() {
    $app.onclick = null;
    return cached('home', loadOverview, renderHome, { skeleton: () => { $app.innerHTML = App.skeletonHtml('cards'); } })
      .catch((e) => { $app.innerHTML = errorBox(e); });
  }

  function renderHome(d) {
    // Máy chủ chưa có tính năng mới (bản 1.0.0 đang chạy thật): báo cho giáo viên biết vì sao học sinh không thấy nút
    const p = store.get('ld_pub', null);
    const oldServer = p && !(App.has('changePin') && App.has('goal'));
    if (d.soatDem) reviewNavLabel(d.soatDem); // Pha 8 vòng 2 (G-1): "Soát câu (N)" ngay khi vào trang quản trị
    $app.innerHTML = `<div class="card-title"><h1 style="margin:0">Tổng quan</h1>
        <div class="row"><a class="btn btn-primary" href="#/de-thi/moi">+ Tạo đề mới</a><a class="btn" href="${esc(d.sheetUrl)}" target="_blank" rel="noopener">Mở Google Sheet ↗</a></div></div>
      ${oldServer ? `<div class="notice warn" id="needUpdate" style="margin-bottom:16px">Máy chủ đang chạy phiên bản ${esc(p.version || d.version || 'cũ')}: nút <b>Đổi PIN</b> của học sinh và ô <b>Mục tiêu điểm</b> đang tạm ẩn. Cần cập nhật máy chủ (bước phát hành).</div>` : ''}
      ${d.googleReady ? '' : '<div class="notice" style="margin-bottom:16px">Đăng nhập Google chưa bật — học sinh đang dùng mã PIN. Muốn bật, xem mục <a href="#/cai-dat">Cài đặt</a>.</div>'}
      <div class="stats">
        <div class="stat"><b>${d.counts.students}</b><span>Học sinh</span></div>
        <div class="stat"><b>${d.counts.openExams}/${d.counts.exams}</b><span>Đề đang mở / tổng</span></div>
        <div class="stat"><b>${d.counts.results}</b><span>Lượt nộp bài</span></div>
        <div class="stat"><b>${d.counts.today}</b><span>Bài nộp hôm nay</span></div>
        <div class="stat"><b>${d.avg == null ? '—' : fmtNum(d.avg)}</b><span>Điểm TB toàn bộ</span></div>
        ${App.has('chuoi') && d.canNhac != null ? `<a class="stat" href="#cnCard" id="cnStat"><b>${d.canNhac}</b><span>⚠️ Cần nhắc</span></a>` : ''}
        ${App.has('hoiDap') && d.hoiDap ? `<a class="stat" href="#/hoc-sinh/hoi-dap" id="hdStat"><b>${d.hoiDap.canXem}</b><span>🙋 Câu hỏi cần thầy xem</span></a>` : ''}</div>
      ${App.has('hoiDap') && d.hoiDap && (d.hoiDap.canXem || d.hoiDap.chuaGiang) ? `<div class="notice" id="hdLine" style="margin-bottom:16px">🙋 ${d.hoiDap.canXem} câu hỏi cần thầy xem, ${d.hoiDap.chuaGiang} câu chưa ai giảng quá 24 giờ. <a href="#/hoc-sinh/hoi-dap">Mở Hỏi đáp →</a></div>` : ''}
      ${tdOvHtml(d)}
      ${App.has('chuoi') ? `<div class="card" id="cnCard"><h2 style="margin:0">⚠️ Cần nhắc</h2><div id="cnBody">${loadingHtml()}</div></div>` : ''}
      <div class="card-title"><h2 style="margin:0">Bài nộp mới nhất</h2><a href="#/ket-qua">Xem tất cả →</a></div>
      ${resultsTable(d.recent, false)}`;
    if (App.has('chuoi')) cnLoad();
  }

  /* ---------- Pha 17: thưởng điểm thi cao (docs/spec/pha-17-thuong-diem-cao.md §7) ---------- */
  const tdGio = (v) => {
    const d = new Date(v);
    if (isNaN(d)) return '';
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}`;
  };
  const TD_NEN_TEN = { binhMinh: 'Bình minh', daiDuong: 'Đại dương', rungThong: 'Rừng thông', hoangHon: 'Hoàng hôn', cucQuang: 'Cực quang', dungNham: 'Dung nham', thienHa: 'Thiên hà', cauVong: 'Cầu vồng' };
  const TD_KHONG = { ROI_TRANG: (r) => `rời trang ${r.roiTrang == null ? 'nhiều' : r.roiTrang} lần`, NOP_MUON: () => 'nộp sau lúc bảng xếp hạng mở',
    QUA_GIO: (r) => `nộp quá giờ làm bài (${r.thoiGianLam || ''})`, IT_CAU: () => 'làm dưới nửa số câu', IT_GIO: (r) => `làm ${r.thoiGianLam || 'quá nhanh'}, dưới 1/3 thời gian`, IT_DUNG: () => 'đúng dưới 1/3 số câu' };
  /** Ô "🏆 Tuần này" ở Tổng quan. */
  function tdOvHtml(d) {
    const t = App.has('thuongDiem') && d.thuong;
    if (!t || !(t.dinh || t.butPha)) return '';
    return `<div class="card gm-td-vd" id="tdOv"><div class="gm-td-h"><h2 style="margin:0;font-size:1.1rem">🏆 7 ngày qua: ${t.dinh} Đỉnh, ${t.butPha} Bứt phá</h2></div>
      ${t.moi && t.moi.length ? `<ul class="gm-td-list">${t.moi.map((r) => `<li><span aria-hidden="true">🚀</span><div class="who"><b>${esc(r.hoTen)} ${esc(r.lop)}</b><span>${fmtNum(r.tu)} → ${fmtNum(r.diem)} · <a href="#/ket-qua" data-tdde="${esc(r.examId)}">xem đề</a></span></div></li>`).join('')}</ul>` : ''}
      <div class="muted small">Bứt phá: lượt đầu đề Kiểm tra cao hơn điểm tốt nhất cũ — đáng một lời khen trên lớp. Xem đủ ở Kết quả (chọn đề Kiểm tra).</div></div>`;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-tdde]');
    if (!a) return;
    store.set('ld_res_filter', { examId: a.dataset.tdde, lop: '', studentId: '' });
  });
  /** Mục "🏆 Thưởng điểm cao" ở Kết quả khi lọc một đề Kiểm tra. */
  async function tdGvLoad(examId) {
    const box = document.getElementById('tdGv');
    if (!box) return;
    let d;
    try { d = await api('adminThuongDe', { examId }); } catch (e) { box.innerHTML = `<div class="card"><div class="muted small">Thưởng điểm cao: ${esc(e.message)}</div></div>`; return; }
    if (!document.body.contains(box)) return;
    if (d.loaiDe !== 'KIEM_TRA') { box.innerHTML = ''; return; }
    const head = `<div class="gm-td-h"><h2 style="margin:0;font-size:1.1rem">🏆 Thưởng điểm cao</h2><span class="muted small">${d.soBai} bài lượt đầu</span></div>`;
    if (!d.bat) { box.innerHTML = `<div class="card" id="tdGvCard">${head}<div class="muted small" style="margin-top:6px">Đang tắt (Cài đặt → Thưởng điểm thi cao). Dữ liệu cũ giữ nguyên.</div></div>`; return; }
    if (d.soCau != null && d.soCau < 20) { box.innerHTML = `<div class="card" id="tdGvCard">${head}<div class="muted small" style="margin-top:6px">Đề dưới 20 câu: không xét Đỉnh và Bứt phá.</div></div>`; return; }
    const nut = (r) => `<button class="btn btn-sm" data-tdbo="${esc(r.id)}" data-bo="${r.bo ? '' : '1'}" aria-label="${r.bo ? 'Trả lại thưởng cho' : 'Bỏ thưởng của'} ${esc(r.hoTen)}">${r.bo ? 'Trả lại' : 'Bỏ'}</button>`;
    const lyDinh = (r) => [r.lyDo.indexOf('DIEM') >= 0 ? `từ ${fmtNum(d.mocDiem)} điểm` : '', r.hang ? `Top ${r.hang}${r.soLop ? '/' + r.soLop : ''} lớp ${esc(r.lop)}` : ''].filter(Boolean).join(' + ');
    let note = '';
    if (d.truocMoc) note = '<div class="muted small" style="margin-top:6px">Bảng xếp hạng đề này mở trước khi dán máy chủ bản 1.18.0 nên không xét Đỉnh.</div>';
    else if (!d.daXet) note = `<div class="muted small" style="margin-top:6px">${d.moBang ? `Xét Đỉnh sau <b>${tdGio(d.moBang)}</b> (giờ đóng đề + thời gian làm bài + 2 phút).` : 'Đề chưa có giờ đóng: Đỉnh được xét sau khi thầy đóng đề.'} Bứt phá đến nay: ${d.butPha.length} em.</div>`;
    const dinh = d.daXet ? `<b style="display:block;margin-top:10px">⛰️ Đỉnh (${d.dinh.filter((r) => !r.bo).length})</b>${d.dinh.length ? `<div class="table-wrap"><table class="gm-tbl gm-td-tbl"><thead><tr><th>Học sinh</th><th class="n">Điểm</th><th>Lý do</th><th></th></tr></thead><tbody>
        ${d.dinh.map((r) => `<tr class="${r.bo ? 'gm-td-bo' : ''}"><td>${esc(r.hoTen)}<div class="muted small">${esc(r.lop)}</div></td><td class="n">${fmtNum(r.diem)}</td><td>${lyDinh(r)}${r.bo ? '<div class="muted small">đã bỏ</div>' : ''}</td><td class="n">${nut(r)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="muted small">Không em nào đạt Đỉnh ở đề này.</div>'}` : '';
    const bp = d.butPha.length ? `<b style="display:block;margin-top:14px">🚀 Bứt phá (${d.butPha.filter((r) => !r.bo).length})</b><div class="table-wrap"><table class="gm-tbl gm-td-tbl"><thead><tr><th>Học sinh</th><th>Cũ → lượt đầu</th><th>Nhận</th><th></th></tr></thead><tbody>
        ${d.butPha.map((r) => `<tr class="${r.bo ? 'gm-td-bo' : ''}"><td>${esc(r.hoTen)}<div class="muted small">${esc(r.lop)}</div></td><td class="nowrap">${fmtNum(r.tu)} → ${fmtNum(r.diem)}</td><td class="small">${esc(String(r.ghiChu || '').replace(/nền (\w+)/, (m, k) => 'nền ' + (TD_NEN_TEN[k] || k)))}</td><td class="n">${nut(r)}</td></tr>`).join('')}</tbody></table></div>` : '';
    const kx = d.khongXet.length ? `<div class="notice warn small" style="margin-top:12px" id="tdKhong">⚠️ Không xét ${d.khongXet.length} bài: ${d.khongXet.map((r) => `${esc(r.hoTen)} ${esc(r.lop)} (${(TD_KHONG[r.lyDo] || (() => r.lyDo))(r)}, ${fmtNum(r.diem)} điểm)`).join('; ')}. Thầy xem bài làm nếu cần.</div>` : '';
    box.innerHTML = `<div class="card" id="tdGvCard">${head}${note}${dinh}${bp}${kx}
      <div class="muted small" style="margin-top:8px">Chỉ lượt đầu của đề Kiểm tra từ 20 câu. Đỉnh: từ ${fmtNum(d.mocDiem)} điểm${d.top ? ` hoặc top ${d.top} lớp (lớp từ 10 bài)` : ''}. Bứt phá: cao hơn điểm tốt nhất cũ từ ${fmtNum(d.butPhaDiem)} điểm.
        Bỏ Đỉnh: em rời vinh danh, mất khung vàng của đề này. Bỏ Bứt phá: chỉ ghi lại, không thu thẻ / nền đã nhận.</div></div>`;
    box.onclick = (e) => {
      const b = e.target.closest('[data-tdbo]');
      if (!b) return;
      withBusy(b, async () => {
        try { await api('adminThuongBo', { id: b.dataset.tdbo, bo: !!b.dataset.bo }); toast(b.dataset.bo ? 'Đã bỏ thưởng' : 'Đã trả lại thưởng', 'ok'); await tdGvLoad(examId); } catch (err) { toast(err.message, 'err'); }
      });
    };
  }

  /* ---------- Pha 12: danh sách Cần nhắc (docs/spec/pha-12-chuoi-ngay.md §5, mẫu màn 5–6) ---------- */
  const CN_MAU = [
    'Mấy hôm nay chưa thấy {ten} luyện đề. Làm một đề nhanh 10 phút hôm nay nhé, thầy chờ.',
    '{ten} ơi, Sổ tay còn mấy câu đỏ. Sửa vài câu là lên màu ngay.',
    'Lửa tắt rồi thì mình nhóm lại, {ten} nhé. Một đề nhanh là đủ cho hôm nay.'
  ];
  const cnDay = (d) => { const p = String(d || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : '—'; };
  const cnLyDo = (l) => l.ma === 'VANG' ? (l.so == null ? 'Chưa làm bài nào' : l.so + ' ngày chưa học')
    : l.ma === 'KHEP' ? 'Vừa tắt lửa ' + l.so + ' ngày' : l.ma === 'XP_THAP' ? 'Tuần trước ' + l.so + ' XP' : l.ma;
  const cnCls = { VANG: 'vang', KHEP: 'mat', XP_THAP: 'xp' };
  /** Đã nhắc trong 3 ngày? (nhacLuc dạng dd/MM/yyyy HH:mm:ss) */
  function cnGanDay(r) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(r.nhacLuc || '');
    if (!m) return false;
    return Date.now() - Date.UTC(+m[3], +m[2] - 1, +m[1]) < 3.5 * 86400e3;
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove(); return ok;
    }
  }
  let cnData = null;
  async function cnLoad() {
    const body = document.getElementById('cnBody');
    if (!body) return;
    try {
      const sts = await getStudents();
      const classes = [...new Set(sts.map((x) => x.lop))].sort((a, b) => a.localeCompare(b, 'vi'));
      let lop = store.get('ld_cn_lop', classes[0] || '');
      if (lop !== '' && classes.indexOf(lop) < 0) lop = classes[0] || '';
      const an = !!store.get('ld_cn_an', false);
      const d = await api('adminCanNhac', { lop });
      if (!document.getElementById('cnBody')) return;
      cnData = d;
      const rows = d.hocSinh.filter((r) => !(an && cnGanDay(r)));
      const cd = d.caiDat || {};
      body.innerHTML = `<div class="muted small">Em chưa học từ ${cd.sauNgay} ngày${cd.xpTuan ? `, XP tuần trước dưới ${cd.xpTuan}` : ''}, hoặc vừa tắt lửa sau chuỗi từ ${cd.matChuoi} ngày trở lên. Chỉ thầy thấy danh sách này. Ngưỡng sửa ở tab Cài đặt.</div>
        <div class="gm-st-bar"><select id="cnLop" aria-label="Lớp">${classes.map((c) => `<option value="${esc(c)}" ${c === lop ? 'selected' : ''}>Lớp ${esc(c)}</option>`).join('')}<option value="" ${lop === '' ? 'selected' : ''}>Tất cả lớp</option></select>
          <label class="small"><input type="checkbox" id="cnAn" ${an ? 'checked' : ''}> Ẩn em đã nhắc trong 3 ngày</label><span style="flex:1"></span>
          <button class="btn btn-sm" id="cnCopyList" ${rows.length ? '' : 'disabled'}>Chép danh sách</button>
          <button class="btn btn-sm btn-primary" id="cnSend" disabled>📣 Nhắc 0 em đã chọn</button></div>
        ${rows.length ? `<div class="table-wrap"><table class="gm-tbl" id="cnTbl"><thead><tr><th><input type="checkbox" id="cnAll" aria-label="Chọn tất cả"></th><th>Học sinh</th><th>Lý do</th><th class="n">Học lần cuối</th><th class="n">Chuỗi</th><th>Đã nhắc</th></tr></thead><tbody>
          ${rows.map((r) => `<tr><td><input type="checkbox" data-cn="${esc(r.id)}" ${cnGanDay(r) ? '' : 'checked'} aria-label="Chọn ${esc(r.hoTen)}"></td>
            <td><button class="linklike" data-cnxem="${esc(r.id)}"><b>${esc(r.hoTen)}</b></button><div class="muted small">${esc(r.lop)}</div></td>
            <td><div class="gm-st-tags">${r.lyDo.map((l) => `<span class="gm-st-tag ${cnCls[l.ma] || ''}">${esc(cnLyDo(l))}</span>`).join('')}</div></td>
            <td class="n">${cnDay(r.ngayHocCuoi)}</td><td class="n">${r.chuoi}</td>
            <td class="gm-st-done">${r.nhacLuc ? esc(r.nhacLuc.slice(0, 5)) + (r.nhacKenh === 'WEB' ? ' · web' : ' · Zalo') : '—'}</td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty">Không có em nào cần nhắc${an ? ' (đã ẩn em được nhắc trong 3 ngày)' : ''}.</div>`}
        <div class="muted small" style="margin-top:8px">${d.tong} em${lop ? ' lớp ' + esc(lop) : ''} · ${d.hocHomNay} em đã học hôm nay. Nhắc riêng từng em, không đăng danh sách vào nhóm lớp.</div>`;
      const sel = () => [...body.querySelectorAll('[data-cn]:checked')].map((x) => x.dataset.cn);
      const upd = () => { const n = sel().length; const b = document.getElementById('cnSend'); b.disabled = !n; b.textContent = `📣 Nhắc ${n} em đã chọn`; };
      upd();
      document.getElementById('cnLop').onchange = (e) => { store.set('ld_cn_lop', e.target.value); cnLoad(); };
      document.getElementById('cnAn').onchange = (e) => { store.set('ld_cn_an', e.target.checked); cnLoad(); };
      const all = document.getElementById('cnAll');
      if (all) all.onchange = () => { body.querySelectorAll('[data-cn]').forEach((x) => { x.checked = all.checked; }); upd(); };
      body.onchange = (e) => { if (e.target.matches('[data-cn]')) upd(); };
      body.onclick = (e) => { const b = e.target.closest('[data-cnxem]'); if (b) cnXem(b.dataset.cnxem); };
      document.getElementById('cnCopyList').onclick = async () => {
        const t = rows.map((r) => `${r.hoTen} (${r.lop}): ${r.lyDo.map(cnLyDo).join('; ')}`).join('\n');
        toast((await copyText(t)) ? `Đã chép danh sách ${rows.length} em` : 'Không chép được, thầy chọn và chép tay nhé', 'ok');
      };
      document.getElementById('cnSend').onclick = () => cnNhac(sel().map((id) => rows.find((r) => r.id === id)).filter(Boolean), !!d.bat);
    } catch (e) {
      const b = document.getElementById('cnBody');
      if (b) b.innerHTML = `<div class="notice err">${esc(e.message)}</div>`;
    }
  }
  /** Hộp gửi lời nhắc (màn 6): 3 mẫu + tự viết; "Chép để gửi Zalo" hoặc "Gửi trên web". */
  function cnNhac(list, bat, after, mauRieng) {
    if (!list.length) return;
    const MAU = mauRieng ? [mauRieng].concat(CN_MAU) : CN_MAU; // Pha 18: mẫu nhắc làm đề thi thử đứng đầu
    const mauDau = mauRieng ? 0 : list.some((r) => r.lyDo.some((l) => l.ma === 'KHEP')) && !list.some((r) => r.lyDo.some((l) => l.ma === 'VANG')) ? 2 : 0;
    return modal(`<h2 style="margin:0 0 4px">📣 Nhắc ${list.length} em</h2><div class="muted small">${list.map((r) => esc(r.hoTen)).join(', ')}</div>
      <div class="gm-st-tpl" role="radiogroup" aria-label="Mẫu lời nhắc">${MAU.map((m, i) => `<label><input type="radio" name="cnMau" value="${i}" ${i === mauDau ? 'checked' : ''}><span>${esc(m)}</span></label>`).join('')}
        <label><input type="radio" name="cnMau" value="tu"><span>Tự viết…</span></label></div>
      <textarea id="cnText" maxlength="300" aria-label="Lời nhắc" rows="4">${esc(MAU[mauDau])}</textarea>
      <div class="muted small" style="margin:6px 0 0">{ten} tự đổi thành tên gọi của từng em. Tối đa 300 ký tự. Em thấy lời nhắc ở trang chủ lần vào web tới; mỗi em nhận tối đa 1 lời nhắc trên web mỗi ngày.</div>
      ${bat ? '' : '<div class="notice" style="margin-top:8px">Bật Thành tích (tab Cài đặt) để gửi trên web. Thầy vẫn chép lời nhắc để gửi riêng qua Zalo được.</div>'}
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn" id="cnChep">Chép để gửi Zalo</button>
        <button class="btn btn-primary" id="cnWeb" ${bat ? '' : 'disabled title="Bật Thành tích để gửi trên web"'}>Gửi trên web</button></div>`, {
      onOpen: (m, close) => {
        const ta = m.querySelector('#cnText');
        m.querySelectorAll('[name=cnMau]').forEach((r) => { r.onchange = () => { ta.value = r.value === 'tu' ? '' : MAU[+r.value]; ta.focus(); }; });
        const send = (kenh) => async (e) => {
          const noiDung = ta.value.trim();
          if (!noiDung) return toast('Lời nhắc đang trống', 'err');
          await withBusy(e.currentTarget, async () => {
            try {
              const r = await api('adminNhac', { ids: list.map((x) => x.id), noiDung, kenh });
              if (kenh === 'CHEP') {
                const t = r.ds.map((x) => `${x.hoTen}:\n${x.noiDung}`).join('\n\n');
                const ok = await copyText(t);
                toast(ok ? `Đã chép lời nhắc cho ${r.ds.length} em — dán vào Zalo riêng từng em` : 'Không chép được, thầy thử lại', ok ? 'ok' : 'err');
              } else {
                toast(`Đã gửi trên web cho ${r.gui} em` + (r.boQua.length ? ` · bỏ qua ${r.boQua.length} em: ` + [...new Set(r.boQua.map((x) => x.lyDo))].join('; ').toLowerCase() : ''), 'ok');
              }
              close('ok');
              if (after) after(); else cnLoad();
            } catch (err) { toast(err.message, 'err'); }
          });
        };
        m.querySelector('#cnChep').onclick = send('CHEP');
        m.querySelector('#cnWeb').onclick = send('WEB');
      }
    });
  }
  /** Hộp xem nhanh một em: lịch 4 tuần, chuỗi/kỷ lục, 3 bài thi gần nhất. */
  async function cnXem(id) {
    let d;
    try { d = await api('adminHocSinhChuoi', { id }); } catch (e) { return toast(e.message, 'err'); }
    const L = { h: 'hoc', t: 'the', n: 'nghi', f: 'sau' };
    const today = new Date().toLocaleDateString('sv-SE');
    const cal = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((t) => `<div class="h">${t}</div>`).join('') + d.lich.map((c) => {
      const p = c.ngay.split('-');
      const lab = `${p[2]}/${p[1]}: ${{ h: 'có học', t: 'dùng thẻ giữ lửa', n: 'nghỉ chung', l: 'không học', f: 'chưa tới' }[c.loai] || 'chưa theo dõi'}`;
      return `<div class="d ${L[c.loai] || ''}${c.ngay === today ? ' today' : ''}" role="img" aria-label="${lab}" title="${lab}">${+p[2]}${c.loai === 't' ? '<i>🧊</i>' : ''}</div>`;
    }).join('');
    const tt = { chay: 'đang giữ', cuoi: 'hôm nay là ngày cuối giữ', khep: 'lửa đã tắt', chua: 'chưa bắt đầu' };
    await modal(`<h2 style="margin:0">${esc(d.hoTen)} <span class="muted small">${esc(d.lop)}</span></h2>
      <div class="gm-st-facts"><span>🔥 Chuỗi ${d.chuoi} ngày (${tt[d.trangThai] || ''})</span><span>🏆 Kỷ lục ${d.kyLuc}</span><span>🧊 Thẻ ${d.theCon}</span></div>
      <div class="gm-st-cal" style="margin-top:10px">${cal}</div>
      <h3 style="margin:14px 0 4px">3 bài thi gần nhất</h3>
      ${d.diemGanDay.length ? `<table class="gm-tbl"><tbody>${d.diemGanDay.map((r) => `<tr><td>${esc(r.tieuDe)}<div class="muted small">${esc(r.nopLuc)}</div></td><td class="n"><span class="badge ${App.scoreClass(r.diem)}">${fmtNum(r.diem)}</span></td></tr>`).join('')}</tbody></table>` : '<div class="muted">Chưa có bài thi nào.</div>'}
      <div class="modal-actions"><button class="btn" data-close="">Đóng</button></div>`);
  }

  function resultsTable(rs, withDelete) {
    if (!rs.length) return '<div class="card empty">Chưa có bài nộp nào.</div>';
    return `<div class="table-wrap"><table><thead><tr><th>Nộp lúc</th><th>Họ tên</th><th>Lớp</th><th>Đề</th><th class="num">Điểm</th><th class="num">Mục tiêu</th><th class="num">Đúng</th><th>Thời gian</th><th></th></tr></thead><tbody>
      ${rs.map((r) => `<tr><td class="nowrap">${esc(r.nopLuc)}</td><td>${esc(r.hoTen)}</td><td>${esc(r.lop)}</td><td>${esc(r.tieuDe)}</td>
        <td class="num"><span class="badge ${App.scoreClass(r.diem)}">${fmtNum(r.diem)}</span></td>
        <td class="num nowrap">${r.mucTieu == null ? '—' : fmtNum(r.mucTieu) + (r.diem >= r.mucTieu ? ' <span style="color:var(--good)" title="Đạt">✓</span>' : ' <span style="color:var(--bad)" title="Chưa đạt">✗</span>')}</td>
        <td class="num">${r.soCauDung}/${r.tongCau}</td>
        <td class="nowrap">${esc(r.thoiGianLam)}${r.ghiChu ? `<br><span class="badge badge-bad">${esc(r.ghiChu)}</span>` : ''}${App.leaveText(r) ? `<br><span class="badge badge-warn" title="Số lần học sinh chuyển tab/ứng dụng hoặc tải lại trang khi làm bài (chỉ để tham khảo)">${esc(App.leaveText(r))}</span>` : ''}</td>
        <td class="nowrap"><a class="btn btn-sm" href="#/ket-qua/xem/${encodeURIComponent(r.id)}">Xem</a>
        ${withDelete ? `<button class="btn btn-sm btn-danger" data-del-result="${esc(r.id)}">Xóa</button>` : ''}</td></tr>`).join('')}
      </tbody></table></div>`;
  }

  /* ================= ĐỀ THI ================= */
  function viewExams() {
    $app.onclick = null;
    return cached('exams', () => api('adminListExams'), renderExams, { skeleton: () => { $app.innerHTML = App.skeletonHtml('table'); } })
      .catch((e) => { $app.innerHTML = errorBox(e); });
  }

  function renderExams(list) {
    {
      const ldCo = App.has('loaiDe'); // Pha 15
      $app.innerHTML = `<div class="card-title"><h1 style="margin:0">Đề thi</h1><a class="btn btn-primary" href="#/de-thi/moi">+ Tạo đề mới</a></div>
        ${list.length ? `<div class="table-wrap"><table><thead><tr><th>Tên đề</th>${ldCo ? '<th>Loại</th>' : ''}<th>Trạng thái</th><th>Lớp</th><th class="num">Số câu</th><th class="num">Phút</th><th class="num">Lượt nộp</th><th class="num">Điểm TB</th><th></th></tr></thead><tbody>
        ${list.map((e) => `<tr><td><b>${esc(e.tieuDe)}</b><div class="muted small">${esc(e.id)}${e.ketThuc ? ' · hạn ' + esc(App.fmtDateIso(e.ketThuc)) : ''}</div></td>
          ${ldCo ? `<td>${ldPill(e.loaiDe)}</td>` : ''}<td><span class="badge ${e.trangThaiText === 'Đang mở' ? 'badge-good' : ''}">${esc(e.trangThaiText)}</span></td>
          <td>${esc(e.lop || 'Tất cả')}</td><td class="num">${e.soCau}</td><td class="num">${e.thoiGian}</td><td class="num">${e.soBai}</td>
          <td class="num">${e.diemTB == null ? '—' : fmtNum(e.diemTB)}</td>
          <td class="nowrap"><a class="btn btn-sm" href="#/de-thi/sua/${encodeURIComponent(e.id)}">Sửa</a>
            <a class="btn btn-sm" href="#/de-thi/thong-ke/${encodeURIComponent(e.id)}">Thống kê</a>
            <button class="btn btn-sm" data-toggle="${esc(e.id)}" data-st="${e.trangThai === 'MO' ? 'DONG' : 'MO'}">${e.trangThai === 'MO' ? 'Đóng đề' : 'Mở đề'}</button>
            <button class="btn btn-sm btn-danger" data-del="${esc(e.id)}" data-name="${esc(e.tieuDe)}">Xóa</button></td></tr>`).join('')}
        </tbody></table></div>` : '<div class="card empty">Chưa có đề nào. Bấm "Tạo đề mới" để bắt đầu.</div>'}`;
      $app.onclick = async (ev) => {
        const del = ev.target.closest('[data-del]');
        if (del) {
          if (!(await confirmBox('Xóa đề?', `Xóa đề <b>${esc(del.dataset.name)}</b> và toàn bộ câu hỏi? Kết quả học sinh đã nộp vẫn được giữ trong trang KetQua.`, 'Xóa đề', true))) return;
          try { await api('adminDeleteExam', { examId: del.dataset.del }); toast('Đã xóa đề', 'ok'); viewExams(); } catch (e) { toast(e.message, 'err'); }
        }
        const tg = ev.target.closest('[data-toggle]');
        if (tg) withBusy(tg, async () => {
          try {
            const d = await api('adminGetExam', { examId: tg.dataset.toggle });
            await api('adminSaveExam', { exam: Object.assign(d.exam, { trangThai: tg.dataset.st }), questions: d.questions });
            toast(tg.dataset.st === 'MO' ? 'Đã mở đề' : 'Đã đóng đề', 'ok');
            viewExams();
          } catch (e) { toast(e.message, 'err'); }
        });
      };
    }
  }

  /* ---------- soạn đề ---------- */
  function toLocalInput(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const p = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  const fromLocalInput = (v) => (v ? new Date(v).toISOString() : '');
  const blankQ = (loai) => ({ loai: loai || 'TN', phan: loai === 'DS' ? 2 : loai === 'TL' ? 3 : 1, noiDung: '', hinhAnh: '', A: '', B: '', C: '', D: '', dapAn: '', diem: '', saiSo: '', chuDe: '', mucDo: '', loiGiai: '' });

  async function viewEditor(examId) {
    $app.onclick = null;
    $app.innerHTML = loadingHtml();
    let exam = { tieuDe: '', lop: '', moTa: '', thoiGian: 50, trangThai: 'NHAP', batDau: '', ketThuc: '', soLanLam: 0, hienLoiGiai: 'NGAY', tronCau: false, tronPA: false, loaiDe: 'KIEM_TRA' };
    let qs = [];
    let hasResults = false;
    if (examId) {
      try {
        const d = await api('adminGetExam', { examId });
        exam = d.exam;
        qs = d.questions.map((q) => Object.assign(blankQ(q.loai), q, { dapAn: q.loai === 'DS' ? String(q.dapAn).replace(/D/g, 'Đ') : q.dapAn }));
        const list = await api('adminListExams');
        hasResults = (list.find((x) => x.id === examId) || {}).soBai > 0;
      } catch (e) { $app.innerHTML = errorBox(e); return; }
    }
    // Đề tạo từ Ngân hàng câu hỏi: câu đã nạp, CHƯA lưu — giáo viên xem lại rồi bấm Lưu đề
    const draft = !examId ? draftFromBank : null;
    draftFromBank = null;
    if (draft) { qs = draft.questions.map((q) => Object.assign(blankQ(q.loai), q)); exam.tieuDe = draft.tieuDe || ''; }
    if (!qs.length) qs = [blankQ('TN')];

    $app.innerHTML = `<div class="card-title"><h1 style="margin:0">${examId ? 'Sửa đề' : 'Tạo đề mới'}</h1><a href="#/de-thi">← Danh sách đề</a></div>
      ${hasResults ? '<div class="notice warn" style="margin-bottom:12px">Đề này đã có học sinh nộp bài. Sửa đáp án sẽ <b>không</b> chấm lại các bài cũ.</div>' : ''}
      ${draft ? `<div class="notice" id="draftNote" style="margin-bottom:12px">Đã nạp <b>${qs.length}</b> câu từ Ngân hàng câu hỏi. Đề <b>chưa được lưu</b>: kiểm tra lại, đặt tên đề rồi bấm <b>Lưu đề</b>.</div>
        ${draft.canhBao.length ? `<div class="notice warn" id="draftWarn" style="margin-bottom:12px">${draft.canhBao.map(esc).join('<br>')}</div>` : ''}` : ''}
      <div class="card"><div class="form-grid">
        <div class="field" style="grid-column:1/-1"><label>Tên đề *</label><input id="eTitle" value="${esc(exam.tieuDe)}" placeholder="VD: Đề luyện thi TN THPT số 1"></div>
        <div class="field" style="grid-column:1/-1"><label>Mô tả</label><input id="eDesc" value="${esc(exam.moTa)}" placeholder="Ghi chú ngắn cho học sinh (không bắt buộc)"></div>
        ${App.has('loaiDe') ? ldPickHtml(exam.loaiDe) : ''}
        <div class="field"><label>Thời gian làm bài (phút)</label><input id="eTime" type="number" min="1" value="${exam.thoiGian}"></div>
        <div class="field"><label>Dành cho lớp</label><input id="eClass" value="${esc(exam.lop)}" placeholder="Để trống = tất cả" list="classList"><span class="hint">Nhiều lớp cách nhau dấu phẩy: 12A1, 12A2</span></div>
        <div class="field"><label>Trạng thái</label><select id="eStatus">${Object.keys(STATUS).map((k) => `<option value="${k}" ${exam.trangThai === k ? 'selected' : ''}>${STATUS[k]}</option>`).join('')}</select></div>
        <div class="field"><label>Số lần làm tối đa</label><input id="eTries" type="number" min="0" value="${exam.soLanLam || 0}"><span class="hint">0 = không giới hạn</span></div>
        <div class="field"><label>Mở lúc (tùy chọn)</label><input id="eStart" type="datetime-local" value="${toLocalInput(exam.batDau)}"></div>
        <div class="field"><label>Đóng lúc (tùy chọn)</label><input id="eEnd" type="datetime-local" value="${toLocalInput(exam.ketThuc)}"></div>
        <div class="field"><label>Hiện đáp án & lời giải</label><select id="eReveal">${Object.keys(REVEAL).map((k) => `<option value="${k}" ${exam.hienLoiGiai === k ? 'selected' : ''}>${REVEAL[k]}</option>`).join('')}</select></div>
        <div class="field"><label>Trộn thứ tự câu</label><select id="eShuffle"><option value="KHONG">Không</option><option value="CO" ${exam.tronCau ? 'selected' : ''}>Có (trộn trong từng phần)</option></select></div>
        ${App.has('shuffleOptions') ? `<div class="field"><label for="eShuffleOpt">Trộn phương án A–D (Phần I)</label><select id="eShuffleOpt"><option value="KHONG">Không</option><option value="CO" ${exam.tronPA ? 'selected' : ''}>Có (mỗi lượt làm một thứ tự)</option></select><span class="hint">Máy chủ tự đổi về đáp án gốc khi chấm. Không nên bật nếu phương án có câu kiểu "Cả A và B".</span></div>` : ''}
      </div><datalist id="classList"></datalist></div>
      <div class="card-title section-gap"><h2 style="margin:0">Câu hỏi <span class="muted" id="qCount"></span></h2>
        <div class="row"><button class="btn" id="btnImport">⇪ Nhập nhanh từ Word / Excel</button></div></div>
      <div class="notice small" style="margin-bottom:12px">Công thức viết trong dấu $…$ theo cú pháp LaTeX, ví dụ <code>$v = \\sqrt{2gh}$</code>, <code>$2.10^5$ Pa</code>. **chữ đậm**, xuống dòng giữ nguyên.
        Điểm mặc định theo đề tốt nghiệp: trắc nghiệm 0,25 · Đúng/Sai 1 (đúng 1/2/3/4 ý được 0,1/0,25/0,5/1) · trả lời ngắn 0,25.</div>
      <div id="qList"></div>
      <div class="row" style="margin:8px 0 16px"><button class="btn" data-add="TN">+ Trắc nghiệm</button><button class="btn" data-add="DS">+ Đúng/Sai</button><button class="btn" data-add="TL">+ Trả lời ngắn</button></div>
      <div class="sticky-actions"><button class="btn btn-primary" id="btnSave">💾 Lưu đề</button><span class="muted small" id="saveInfo" style="align-self:center"></span></div>`;

    getStudents().then((sts) => {
      const cls = [...new Set(sts.map((s) => s.lop))].sort();
      document.getElementById('classList').innerHTML = cls.map((c) => `<option value="${esc(c)}">`).join('');
    }).catch(() => {});

    const qList = document.getElementById('qList');
    const markDirty = () => { editorDirty = true; editorHash = location.hash; document.getElementById('saveInfo').textContent = 'Có thay đổi chưa lưu'; };
    $app.querySelectorAll('.card input, .card select').forEach((el) => el.addEventListener('input', markDirty));

    function renderQs() {
      document.getElementById('qCount').textContent = `(${qs.length} câu · tổng ${fmtNum(qs.reduce((s, q) => s + (parseFloat(String(q.diem).replace(',', '.')) || (q.loai === 'DS' ? 1 : 0.25)), 0))} điểm)`;
      let lastPart = null;
      qList.innerHTML = qs.map((q, i) => {
        let head = '';
        if (q.phan !== lastPart) { lastPart = q.phan; head = `<h3 class="part-title">${App.PARTS[q.phan] || 'Phần ' + q.phan}</h3>`; }
        return head + qEditHtml(q, i);
      }).join('');
      qList.querySelectorAll('.preview').forEach((p) => math(p));
    }

    function qEditHtml(q, i) {
      const opt = (k, label) => `<div class="field"><label>${label}</label><textarea rows="1" data-f="${k}" data-i="${i}"${todoCls(q[k])}>${esc(q[k])}</textarea></div>`;
      let ans = '';
      if (q.loai === 'TN') {
        ans = `<div class="field"><label>Đáp án đúng</label><div class="key-pick">${['A', 'B', 'C', 'D'].map((k) => `<button type="button" class="${q.dapAn === k ? 'sel' : ''}" data-key="${k}" data-i="${i}">${k}</button>`).join('')}</div></div>`;
      } else if (q.loai === 'DS') {
        const arr = String(q.dapAn || '').toUpperCase().replace(/D/g, 'Đ').split('');
        ans = `<div class="field"><label>Đáp án từng ý</label><div class="row">${['a', 'b', 'c', 'd'].map((k, j) => `<span class="row" style="gap:4px"><b>${k})</b>
          <span class="key-pick"><button type="button" class="${arr[j] === 'Đ' ? 'sel' : ''}" data-tfkey="${j}:Đ" data-i="${i}">Đ</button><button type="button" class="${arr[j] === 'S' ? 'sel' : ''}" data-tfkey="${j}:S" data-i="${i}">S</button></span></span>`).join('')}</div></div>`;
      } else {
        ans = `<div class="form-grid"><div class="field"><label>Đáp án</label><input data-f="dapAn" data-i="${i}" value="${esc(q.dapAn)}" placeholder="VD: 12,5"><span class="hint">Nhiều đáp án chấp nhận: 0,13|0,125</span></div>
          <div class="field"><label>Sai số cho phép</label><input data-f="saiSo" data-i="${i}" value="${esc(q.saiSo)}" placeholder="0"><span class="hint">VD 0,05 → 12,45–12,55 đều đúng</span></div></div>`;
      }
      const optsHtml = q.loai === 'TL' ? '' : `<div class="opt-grid">${q.loai === 'DS' ? opt('A', 'Ý a)') + opt('B', 'Ý b)') + opt('C', 'Ý c)') + opt('D', 'Ý d)') : opt('A', 'A') + opt('B', 'B') + opt('C', 'C') + opt('D', 'D')}</div>`;
      const todo = hasTodo(q);
      return `<div class="qedit${todo ? ' qedit-todo' : ''}" data-q="${i}">
        <div class="qedit-head"><span class="q-num">Câu ${i + 1}</span>${q.maKho ? `<span class="badge" title="${esc(q.bai)}">Kho: ${esc(q.maKho)}</span>` : ''}${q.thieuHinh && !q.hinhAnh ? '<span class="badge badge-warn" data-thieuhinh="">Kho ghi có hình — chưa có hình</span>' : ''}
          ${todo ? '<span class="badge badge-todo" data-todo="">Còn công thức cần gõ lại ⟦…⟧</span>' : ''}${q.hinhLoi ? `<span class="badge badge-warn" data-hinhloi="">File Word có ${q.hinhLoi > 1 ? q.hinhLoi + ' hình' : 'hình'} cần chụp lại</span>` : ''}
          <select data-f="loai" data-i="${i}" aria-label="Loại câu">${Object.keys(App.TYPES).map((k) => `<option value="${k}" ${q.loai === k ? 'selected' : ''}>${App.TYPES[k]}</option>`).join('')}</select>
          <select data-f="phan" data-i="${i}" aria-label="Phần"><option value="1" ${q.phan == 1 ? 'selected' : ''}>Phần I</option><option value="2" ${q.phan == 2 ? 'selected' : ''}>Phần II</option><option value="3" ${q.phan == 3 ? 'selected' : ''}>Phần III</option></select>
          <span class="spacer"></span>
          <button class="btn btn-sm" data-move="-1" data-i="${i}" title="Lên">↑</button><button class="btn btn-sm" data-move="1" data-i="${i}" title="Xuống">↓</button>
          <button class="btn btn-sm" data-dup="${i}" title="Nhân bản">⧉</button><button class="btn btn-sm btn-danger" data-rm="${i}" title="Xóa câu">✕</button></div>
        <div class="field"><label>Nội dung câu hỏi</label><textarea data-f="noiDung" data-i="${i}" rows="3"${todoCls(q.noiDung)}>${esc(q.noiDung)}</textarea></div>
        <div class="row" style="margin-bottom:10px"><input data-f="hinhAnh" data-i="${i}" value="${esc(q.hinhAnh)}" placeholder="Hình ảnh: dán link ảnh hoặc bấm Tải ảnh" style="flex:1;min-width:200px">
          <label class="btn btn-sm">📷 Tải ảnh<input type="file" accept="image/*" data-upload="${i}" class="hidden"></label></div>
        ${optsHtml}${ans}
        <div class="form-grid"><div class="field"><label>Chủ đề</label><input data-f="chuDe" data-i="${i}" value="${esc(q.chuDe)}" list="topicList" placeholder="VD: Khí lí tưởng"></div>
          <div class="field"><label>Mức độ</label><select data-f="mucDo" data-i="${i}"><option value="">—</option>${Object.keys(App.LEVELS).map((k) => `<option value="${k}" ${q.mucDo === k ? 'selected' : ''}>${App.LEVELS[k]}</option>`).join('')}</select></div>
          <div class="field"><label>Điểm</label><input data-f="diem" data-i="${i}" value="${esc(q.diem)}" placeholder="${q.loai === 'DS' ? '1' : '0,25'}"></div></div>
        <div class="field"><label>Lời giải</label><textarea data-f="loiGiai" data-i="${i}" rows="2"${todoCls(q.loiGiai)}>${esc(q.loiGiai)}</textarea></div>
        <details><summary class="small muted">Xem trước</summary><div class="preview" id="pv-${i}">${previewHtml(q)}</div></details></div>`;
    }

    const previewHtml = (q) => qPreviewHtml(q);

    let pvTimer;
    qList.addEventListener('input', (e) => {
      const el = e.target.closest('[data-f]');
      if (!el) return;
      const i = +el.dataset.i, f = el.dataset.f;
      qs[i][f] = f === 'phan' ? +el.value : el.value;
      markDirty();
      if (el.tagName === 'TEXTAREA') {
        el.classList.toggle('todo', String(el.value).indexOf('⟦') >= 0);
        const box = el.closest('.qedit');
        if (box) { box.classList.toggle('qedit-todo', hasTodo(qs[i])); const b = box.querySelector('[data-todo]'); if (b && !hasTodo(qs[i])) b.remove(); }
      }
      if (f === 'loai') {
        qs[i].phan = el.value === 'DS' ? 2 : el.value === 'TL' ? 3 : 1;
        qs[i].dapAn = '';
        sortByPart(); renderQs(); return;
      }
      if (f === 'phan') { sortByPart(); renderQs(); return; }
      clearTimeout(pvTimer);
      pvTimer = setTimeout(() => { const pv = document.getElementById('pv-' + i); if (pv) { pv.innerHTML = previewHtml(qs[i]); math(pv); } }, 400);
    });
    qList.addEventListener('change', async (e) => {
      const up = e.target.closest('[data-upload]');
      if (!up || !up.files[0]) return;
      const i = +up.dataset.upload;
      const lab = up.parentElement;
      lab.classList.add('disabled'); lab.firstChild.textContent = '⏳ Đang tải…';
      try {
        const { base64, mime } = await shrinkImage(up.files[0]);
        const r = await api('adminUploadImage', { base64, mime, name: up.files[0].name });
        qs[i].hinhAnh = r.url; markDirty(); renderQs();
        toast('Đã tải ảnh lên', 'ok');
      } catch (err) { toast(err.message, 'err'); lab.firstChild.textContent = '📷 Tải ảnh'; }
    });
    qList.addEventListener('click', async (e) => {
      const k = e.target.closest('[data-key]');
      if (k) { qs[+k.dataset.i].dapAn = k.dataset.key; markDirty(); k.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b === k)); return; }
      const tk = e.target.closest('[data-tfkey]');
      if (tk) {
        const i = +tk.dataset.i;
        const [j, v] = tk.dataset.tfkey.split(':');
        const arr = (String(qs[i].dapAn || '').toUpperCase().replace(/D/g, 'Đ') + '____').slice(0, 4).split('');
        arr[+j] = v;
        qs[i].dapAn = arr.join('');
        markDirty();
        tk.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b === tk));
        return;
      }
      const mv = e.target.closest('[data-move]');
      if (mv) {
        const i = +mv.dataset.i, j = i + +mv.dataset.move;
        if (j < 0 || j >= qs.length) return;
        [qs[i], qs[j]] = [qs[j], qs[i]];
        if (qs[i].phan !== qs[j].phan) { const t = qs[i].phan; qs[i].phan = qs[j].phan; qs[j].phan = t; }
        markDirty(); renderQs(); return;
      }
      const dup = e.target.closest('[data-dup]');
      if (dup) { const i = +dup.dataset.dup; qs.splice(i + 1, 0, Object.assign({}, qs[i])); markDirty(); renderQs(); return; }
      const rm = e.target.closest('[data-rm]');
      if (rm) {
        const i = +rm.dataset.rm;
        if (qs[i].noiDung && !(await confirmBox('Xóa câu ' + (i + 1) + '?', 'Câu hỏi sẽ bị xóa khỏi đề.', 'Xóa', true))) return;
        qs.splice(i, 1); markDirty(); renderQs();
      }
    });
    $app.querySelectorAll('[data-add]').forEach((b) => b.onclick = () => {
      qs.push(blankQ(b.dataset.add)); sortByPart(); markDirty(); renderQs();
      const last = qList.querySelectorAll('.qedit');
      const idx = qs.lastIndexOf(qs.filter((q) => q.loai === b.dataset.add).slice(-1)[0]);
      (last[idx] || last[last.length - 1]).scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    function sortByPart() {
      qs = qs.map((q, i) => ({ q, i })).sort((a, b) => (a.q.phan - b.q.phan) || (a.i - b.i)).map((x) => x.q);
    }

    document.getElementById('btnImport').onclick = () => importDialog((newQs, replace) => {
      const mapped = newQs.map((q) => Object.assign(blankQ(q.loai), q));
      qs = replace ? mapped : qs.filter((q) => q.noiDung || q.A).concat(mapped);
      sortByPart(); markDirty(); renderQs();
      toast('Đã thêm ' + newQs.length + ' câu. Kiểm tra lại rồi bấm Lưu đề.', 'ok');
    });

    document.getElementById('btnSave').onclick = (e) => withBusy(e.currentTarget, async () => {
      const ex = {
        id: exam.id || '', tieuDe: document.getElementById('eTitle').value, moTa: document.getElementById('eDesc').value,
        thoiGian: document.getElementById('eTime').value, lop: document.getElementById('eClass').value,
        trangThai: document.getElementById('eStatus').value, soLanLam: document.getElementById('eTries').value,
        batDau: fromLocalInput(document.getElementById('eStart').value), ketThuc: fromLocalInput(document.getElementById('eEnd').value),
        hienLoiGiai: document.getElementById('eReveal').value, tronCau: document.getElementById('eShuffle').value
      };
      const so = document.getElementById('eShuffleOpt');
      if (so) ex.tronPA = so.value;
      const ld = document.querySelector('input[name="eLoai"]:checked');
      if (ld) ex.loaiDe = ld.value; // Pha 15: trang không có ô này (máy chủ cũ) thì không gửi, máy chủ giữ loại cũ
      const payload = qs.filter((q) => q.noiDung.trim() || q.hinhAnh.trim() || q.A.trim()).map((q) => Object.assign({}, q, { dapAn: q.loai === 'DS' ? String(q.dapAn).replace(/Đ/g, 'D') : q.dapAn }));
      try {
        const r = await api('adminSaveExam', { exam: ex, questions: payload });
        editorDirty = false;
        exam.id = r.id;
        document.getElementById('saveInfo').textContent = 'Đã lưu lúc ' + new Date().toLocaleTimeString('vi-VN');
        toast('Đã lưu đề (' + payload.length + ' câu)', 'ok');
        if (draft) cartSet({ items: [], tieuDe: '' });
        if (!examId) history.replaceState(null, '', '#/de-thi/sua/' + encodeURIComponent(r.id));
      } catch (err) {
        toast(err.message, 'err');
        const m = err.message.match(/^Câu (\d+)/);
        if (m) { const el = qList.querySelectorAll('.qedit')[+m[1] - 1]; if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      }
    });

    renderQs();
    if (draft) markDirty();
    const tl = document.createElement('datalist');
    tl.id = 'topicList';
    tl.innerHTML = ['Vật lí nhiệt', 'Khí lí tưởng', 'Từ trường', 'Vật lí hạt nhân', 'Dao động', 'Sóng', 'Điện trường', 'Dòng điện', 'Cảm ứng điện từ', 'Động học', 'Động lực học', 'Năng lượng']
      .concat([...new Set(qs.map((q) => q.chuDe).filter(Boolean))]).map((t) => `<option value="${esc(t)}">`).join('');
    $app.appendChild(tl);
  }

  /** force: luôn vẽ lại qua canvas (vd hình BMP từ file Word: máy chủ chỉ nhận png/jpeg/gif/webp) */
  function shrinkImage(file, force) {
    return new Promise((resolve, reject) => {
      if (file.size > 15 * 1024 * 1024) return reject(new Error('Ảnh quá lớn.'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không đọc được ảnh.'));
      reader.onload = () => {
        const url = reader.result;
        if (file.type === 'image/svg+xml' || file.type === 'image/gif') return resolve({ base64: url, mime: file.type });
        const img = new Image();
        img.onload = () => {
          const max = 1400;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          if (scale === 1 && file.size < 900 * 1024 && !force) return resolve({ base64: url, mime: file.type });
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          const png = file.type === 'image/png' && c.width * c.height < 900000;
          resolve({ base64: c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.88), mime: png ? 'image/png' : 'image/jpeg' });
        };
        img.onerror = () => reject(new Error('File không phải ảnh hợp lệ.'));
        img.src = url;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Xem trước câu hỏi (trình soạn + hộp nhập) ---------- */
  const TODO_FIELDS = ['noiDung', 'A', 'B', 'C', 'D', 'loiGiai'];
  const hasTodo = (q) => TODO_FIELDS.some((f) => String(q[f] || '').indexOf('⟦') >= 0);
  const todoCls = (v) => (String(v || '').indexOf('⟦') >= 0 ? ' class="todo"' : '');
  /** imgs: { n: blobUrl } — hình của file Word chưa tải lên (mốc {{HINH:n}}) */
  function qPreviewHtml(q, imgs) {
    const r = (t) => {
      let h = rich(String(t || '').replace(/\{\{HINH:(\d+)\}\}/g, '\u0003$1\u0003'));
      h = h.replace(/\u0003(\d+)\u0003/g, (m, n) => (imgs && imgs[n] ? `<img class="q-img" src="${imgs[n]}" alt="Hình ${n}">` : `<span class="badge badge-warn">Hình ${n}</span>`));
      return h.replace(/⟦([^⟧]*)⟧/g, '<mark class="todo-mark">⟦$1⟧</mark>');
    };
    let h = `<div>${r(q.noiDung)}</div>${q.hinhAnh ? `<img class="q-img" src="${esc(q.hinhAnh)}" alt="">` : ''}`;
    if (q.loai !== 'TL') h += ['A', 'B', 'C', 'D'].map((k, j) => `<div><b>${q.loai === 'DS' ? 'abcd'[j] + ')' : k + '.'}</b> ${r(q[k])}</div>`).join('');
    if (q.loiGiai) h += `<div class="solution">${r(q.loiGiai)}</div>`;
    return h;
  }

  /* ---------- Thư viện đọc file: chỉ tải khi mở tab "Tải file lên" (Pha 3) ---------- */
  const LIB_URLS = {
    JSZip: ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'],
    XLSX: ['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js']
  };
  const libLoading = {};
  const FILE_EXTS = ['.docx', '.xlsx', '.xls', '.csv', '.txt'];
  function loadLib(name) {
    if (window[name]) return Promise.resolve(window[name]);
    if (libLoading[name]) return libLoading[name];
    const tryUrl = (i) => new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = LIB_URLS[name][i];
      sc.async = true;
      const timer = setTimeout(() => { sc.remove(); reject(new Error('quá thời gian')); }, 20000);
      sc.onload = () => { clearTimeout(timer); window[name] ? resolve(window[name]) : reject(new Error('thiếu ' + name)); };
      sc.onerror = () => { clearTimeout(timer); sc.remove(); reject(new Error('lỗi tải')); };
      document.head.appendChild(sc);
    }).catch((e) => (i + 1 < LIB_URLS[name].length ? tryUrl(i + 1) : Promise.reject(e)));
    libLoading[name] = tryUrl(0).catch(() => { delete libLoading[name]; throw new Error('Không tải được thư viện đọc file, hãy dán văn bản.'); });
    return libLoading[name];
  }
  // công thức đổi từ Word: KaTeX không hiển thị được thì để mốc ⟦…⟧ (dấu phẩy thập phân như rich())
  const katexOk = (t) => {
    if (!window.katex) return true;
    try { window.katex.renderToString(t.replace(/(\d),(?=\d)/g, '$1{,}'), { throwOnError: true }); return true; } catch (e) { return false; }
  };

  function importDialog(onDone) {
    const mopts = { wide: true };
    let blobUrls = [];
    const freeBlobs = () => { blobUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* bỏ qua */ } }); blobUrls = []; };
    mopts.onOpen = (m, close) => {
      let mode = 'text', parsed = null, fileRun = 0, busy = false;
      const $ = (sel) => m.querySelector(sel);
      const help = {
        text: `Mỗi câu bắt đầu bằng <b>Câu 1.</b>, <b>Câu 2:</b>… Các dòng <b>PHẦN I / II / III</b> tự xác định dạng câu.
          Phương án <b>A. B. C. D.</b> (cùng dòng hoặc mỗi dòng một phương án; viết <b>*B.</b> để đánh dấu đáp án đúng).
          Đúng/Sai dùng <b>a) b) c) d)</b>, ghi <b>(Đ)</b>/<b>(S)</b> cuối mỗi ý. Có thể thêm dòng <b>Đáp án: …</b>, <b>Lời giải: …</b>,
          hoặc <b>BẢNG ĐÁP ÁN</b> ở cuối (1.B 2.C …). Công thức Word nên đổi sang dạng $…$ (LaTeX) trước khi dán — hoặc dùng tab <b>Tải file lên</b>.`,
        tsv: `Bôi đen các ô trong Excel/Google Sheets rồi dán. Thứ tự cột: <b>Loại | Nội dung | A | B | C | D | Đáp án | Chủ đề | Mức độ | Lời giải | Điểm | Sai số | Hình ảnh</b>.
          Loại: TN / DS / TL (để trống sẽ tự đoán). Đáp án Đúng/Sai dạng ĐSĐS. Nếu có dòng tiêu đề, hệ thống tự nhận cột theo tên.`,
        file: `Chọn file đề <b>Word (.docx)</b> theo mẫu VLSN (PHẦN 1/2/3, Câu 1., A. B. C. D., a) b) c) d)), hoặc <b>Excel (.xlsx) / .csv</b> theo thứ tự cột như tab "Dán từ Excel".
          Công thức gõ bằng <b>Equation</b> của Word được đổi tự động; hình trong file được tải lên khi bấm <b>Thêm vào đề</b>. Web đọc file ngay trên máy, không gửi file đi.`
      };
      const setBtns = (on) => { $('#impAdd').disabled = $('#impReplace').disabled = !on; };
      const setMode = (t) => {
        if (busy) return;
        mode = t; parsed = null; fileRun++;
        m.querySelectorAll('#impTabs button').forEach((b) => b.classList.toggle('active', b.dataset.t === t));
        $('#impHelp').innerHTML = help[t];
        $('#impResult').innerHTML = '';
        $('#impTextWrap').classList.toggle('hidden', t === 'file');
        $('#impFile').classList.toggle('hidden', t !== 'file');
        $('#impCheck').classList.toggle('hidden', t === 'file');
        $('#impProg').classList.add('hidden');
        setBtns(false);
        if (t === 'file') {
          // tải sẵn thư viện ngay khi mở tab (không chặn giao diện); lỗi sẽ báo khi chọn file
          loadLib('JSZip').catch(() => {});
          loadLib('XLSX').catch(() => {});
        }
      };
      const prog = (text, pct) => {
        $('#impProg').classList.remove('hidden');
        $('#impProgText').textContent = text;
        if (pct != null) $('#impProgBar').style.width = Math.max(3, Math.min(100, pct)) + '%';
      };
      const showError = (msg) => {
        $('#impProg').classList.add('hidden');
        $('#impResult').innerHTML = `<div class="notice warn" id="impError" role="alert"><b>Không đọc được file.</b> ${esc(msg)}</div>`;
        setBtns(false);
      };
      const summaryHtml = (p) => {
        const cnt = { TN: 0, DS: 0, TL: 0 };
        const byPart = { 1: 0, 2: 0, 3: 0 };
        p.questions.forEach((q) => { cnt[q.loai] = (cnt[q.loai] || 0) + 1; byPart[q.phan] = (byPart[q.phan] || 0) + 1; });
        let h = `<p id="impCount">Tìm thấy <b>${p.questions.length}</b> câu: ${cnt.TN} trắc nghiệm, ${cnt.DS} đúng/sai, ${cnt.TL} trả lời ngắn.</p>`;
        if (p.kind === 'docx') {
          const st = p.stats;
          h += `<table class="imp-stats" id="impStats"><tbody>
            <tr><th>Số câu theo phần</th><td>Phần I: <b>${byPart[1] || 0}</b> · Phần II: <b>${byPart[2] || 0}</b> · Phần III: <b>${byPart[3] || 0}</b></td></tr>
            <tr><th>Công thức trong câu hỏi</th><td>Đã đổi: <b data-k="mathOk">${st.mathOkInQ}</b> · Chưa đổi được: <b data-k="mathFail" class="${st.mathFailInQ ? 'warn-text' : ''}">${st.mathFailInQ}</b>${st.oleInQ ? ` · MathType (OLE): <b class="warn-text">${st.oleInQ}</b>` : ''}</td></tr>
            <tr><th>Hình</th><td>Sẽ tải lên: <b data-k="imgs">${p.images.length}</b>${st.imagesBad ? ` · Cần chụp lại: <b class="warn-text">${st.imagesBad}</b>` : ''}${st.tables ? ` · Bảng: <b>${st.tables}</b>` : ''}</td></tr>
          </tbody></table>`;
        }
        if (p.kind === 'xlsx' && p.stats.sheet) h += `<p class="small muted">Trang tính: ${esc(p.stats.sheet)}</p>`;
        return h;
      };
      const renderResult = (p, name) => {
        freeBlobs();
        const imgs = {};
        (p.images || []).forEach((im) => { const u = URL.createObjectURL(new Blob([im.data], { type: im.mime })); imgs[im.n] = u; blobUrls.push(u); });
        const typeName = { TN: 'Trắc nghiệm', DS: 'Đúng/Sai', TL: 'Trả lời ngắn' };
        $('#impResult').innerHTML = (name ? `<p class="small muted">File: <b>${esc(name)}</b></p>` : '') + summaryHtml(p) +
          (p.warnings.length ? `<div class="notice warn" id="impWarn"><b>Cần kiểm tra (${p.warnings.length}):</b><br>${p.warnings.map(esc).join('<br>')}</div>` : '') +
          (p.questions.length ? `<div class="imp-list" id="impList">${p.questions.map((q, i) => `<div class="imp-q${hasTodo(q) ? ' imp-todo' : ''}" data-iq="${i}">
            <div class="imp-q-head"><b>Câu ${i + 1}</b> · ${['', 'Phần I', 'Phần II', 'Phần III'][q.phan] || ''} · ${typeName[q.loai]} · Đáp án: <b>${esc(q.dapAn || '—')}</b>${q.mucDo ? ' · ' + esc(q.mucDo) : ''}</div>
            ${qPreviewHtml(q, imgs)}</div>`).join('')}</div>` : '');
        math($('#impResult'));
        setBtns(p.questions.length > 0);
      };
      const handleFile = async (file) => {
        if (!file || busy) return;
        const run = ++fileRun;
        parsed = null; setBtns(false);
        $('#impResult').innerHTML = '';
        let kind;
        try { kind = DocxReader.kindOf(file.name, file.size); } catch (e) { showError(e.message); return; }
        try {
          prog('Đọc file…', 10);
          const libs = { Importer, validate: katexOk, onProgress: (t) => { if (run === fileRun) prog(t, t === 'Đổi công thức…' ? 50 : t === 'Xong' ? 100 : 30); } };
          if (kind === 'docx') libs.JSZip = await loadLib('JSZip');
          if (kind === 'xlsx') libs.XLSX = await loadLib('XLSX');
          const buf = await file.arrayBuffer();
          await new Promise((r) => setTimeout(r, 0)); // vẽ thanh tiến độ trước khi đọc
          const out = await DocxReader.readFile(file.name, buf, libs);
          if (run !== fileRun) return;
          prog('Xong', 100);
          setTimeout(() => { if (run === fileRun && !busy) $('#impProg').classList.add('hidden'); }, 600);
          parsed = out;
          renderResult(out, file.name);
        } catch (e) {
          if (run === fileRun) showError(e && e.message ? e.message : String(e));
        }
      };

      setMode('text');
      $('#impTabs').onclick = (e) => { const b = e.target.closest('button'); if (b) setMode(b.dataset.t); };
      $('#impText').oninput = () => { parsed = null; setBtns(false); };
      $('#impCheck').onclick = () => {
        const txt = $('#impText').value;
        parsed = mode === 'text' ? Importer.fromText(txt) : Importer.fromTsv(txt);
        parsed.kind = mode;
        renderResult(parsed);
      };
      const input = $('#impFileInput');
      input.onchange = () => { handleFile(input.files[0]); input.value = ''; };
      const drop = $('#impDrop');
      ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drag'); }));
      ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('drag'); }));
      drop.addEventListener('drop', (e) => {
        const f = e.dataTransfer && e.dataTransfer.files[0];
        if (!f) return;
        // lọc đuôi như ô chọn file (K-1)
        if (FILE_EXTS.indexOf('.' + String(f.name).toLowerCase().split('.').pop()) < 0) { fileRun++; parsed = null; showError('Chỉ nhận file Word (.docx), Excel (.xlsx), .csv hoặc văn bản .txt.'); return; }
        handleFile(f);
      });

      const finish = async (replace) => {
        if (!parsed || busy) return;
        const qs = parsed.questions.map((q) => Object.assign({}, q));
        const imgs = parsed.images || [];
        if (imgs.length) {
          // hình chỉ tải lên lúc này (sau khi giáo viên bấm thêm); cùng một file hình chỉ tải 1 lần
          busy = true; mopts.sticky = true; setBtns(false);
          m.querySelectorAll('[data-close], #impTabs button').forEach((b) => { b.disabled = true; });
          const urls = {}, byPath = {};
          const paths = [...new Set(imgs.map((im) => im.path))];
          let k = 0;
          const errs = [];
          for (const im of imgs) {
            if (Object.prototype.hasOwnProperty.call(byPath, im.path)) { urls[im.n] = byPath[im.path]; continue; }
            k++;
            prog(`Tải ${paths.length} hình… (${k}/${paths.length})`, (k - 1) / paths.length * 100);
            try {
              const blob = new Blob([im.data], { type: im.mime });
              const { base64, mime } = await shrinkImage(blob, !/^image\/(png|jpeg|gif|webp)$/.test(im.mime));
              const r = await api('adminUploadImage', { base64, mime, name: im.name });
              urls[im.n] = byPath[im.path] = r.url;
            } catch (e) { urls[im.n] = byPath[im.path] = null; errs.push(e.message); }
          }
          prog('Đã tải hình', 100);
          const bad = DocxReader.attachImages(qs, urls);
          bad.forEach((n) => { qs[n - 1].hinhLoi = (qs[n - 1].hinhLoi || 0) + 1; }); // R-7: nhãn "hình cần chụp lại" trong trình soạn
          busy = false; mopts.sticky = false;
          if (bad.length) toast('Không tải được hình ở câu ' + [...new Set(bad)].join(', ') + (errs[0] ? ': ' + errs[0] : '') + '. Có thể bấm "Tải ảnh" trong từng câu.', 'err');
        }
        qs.forEach((q) => { delete q.num; });
        freeBlobs();
        onDone(qs, replace);
        close('ok');
      };
      $('#impAdd').onclick = () => finish(false);
      $('#impReplace').onclick = () => finish(true);
    };
    return modal(`<h2>Nhập nhanh câu hỏi</h2>
      <div class="tabs" id="impTabs"><button class="active" data-t="text">Dán văn bản (Word)</button><button data-t="tsv">Dán từ Excel / Sheets</button><button data-t="file" id="impTabFile">Tải file lên</button></div>
      <div id="impHelp" class="notice small"></div>
      <div class="field" style="margin-top:10px" id="impTextWrap"><textarea id="impText" rows="12" placeholder="Dán nội dung vào đây…"></textarea></div>
      <div id="impFile" class="hidden" style="margin-top:10px">
        <label class="dropzone" id="impDrop"><input type="file" id="impFileInput" accept="${FILE_EXTS.join(',')}" class="hidden">
          <span class="dz-icon" aria-hidden="true">⇪</span>
          <span><b>Kéo thả file vào đây</b> hoặc <span class="btn btn-sm">Chọn file</span></span>
          <span class="small muted">Word (.docx), Excel (.xlsx), .csv hoặc .txt · tối đa 10 MB</span></label>
      </div>
      <div id="impProg" class="imp-prog hidden" aria-live="polite"><div class="progress"><div id="impProgBar"></div></div><span id="impProgText" class="small"></span></div>
      <div id="impResult" class="small"></div>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn" id="impCheck">Kiểm tra</button>
        <button class="btn" id="impReplace" disabled>Thay toàn bộ câu hiện có</button><button class="btn btn-primary" id="impAdd" disabled>Thêm vào đề</button></div>`, mopts).then((v) => { freeBlobs(); return v; });
  }

  /* ---------- thống kê đề ---------- */
  async function viewExamStats(examId) {
    $app.onclick = null;
    $app.innerHTML = loadingHtml();
    const mode = store.get('ld_stat_mode', 'all');
    const lop = store.get('ld_stat_lop', '');
    try {
      const s = await api('adminExamStats', { examId, mode, lop });
      const sts = await getStudents().catch(() => []);
      const classes = [...new Set(sts.map((x) => x.lop))].sort();
      $app.innerHTML = `<div class="card-title"><div><h1 style="margin:0">${esc(s.exam.tieuDe)}</h1><div class="muted small">Thống kê kết quả</div></div>
        <div class="row"><a class="btn" href="#/de-thi/sua/${encodeURIComponent(examId)}">Sửa đề</a><button class="btn" id="btnCsv">⬇ Xuất Excel (CSV)</button><a href="#/de-thi">← Danh sách đề</a></div></div>
        <div class="row" style="margin-bottom:12px"><select id="sMode" style="width:auto"><option value="all">Tất cả lượt nộp</option><option value="first" ${mode === 'first' ? 'selected' : ''}>Chỉ lần làm đầu tiên</option></select>
          <select id="sLop" style="width:auto"><option value="">Tất cả lớp</option>${classes.map((c) => `<option ${c === lop ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        ${s.count ? `<div class="stats">
          <div class="stat"><b>${s.count}</b><span>Lượt nộp (${s.students} HS)</span></div>
          <div class="stat"><b>${fmtNum(s.avg)}</b><span>Điểm trung bình</span></div>
          <div class="stat"><b>${fmtNum(s.median)}</b><span>Trung vị</span></div>
          <div class="stat"><b>${fmtNum(s.max)} / ${fmtNum(s.min)}</b><span>Cao nhất / thấp nhất</span></div>
          <div class="stat"><b>${s.passRate}%</b><span>Đạt từ 5 điểm</span></div>
          ${s.goalRate != null ? `<div class="stat"><b>${s.goalRate}%</b><span>Đạt mục tiêu tự đặt</span></div>` : ''}</div>
        <div class="grid grid-2"><div class="card"><h3>Phổ điểm</h3><div class="chart-box"><canvas id="chBins" aria-label="Phổ điểm"></canvas></div></div>
          <div class="card"><h3>Tỉ lệ làm đúng từng câu</h3><div class="chart-box"><canvas id="chQ" aria-label="Tỉ lệ đúng theo câu"></canvas></div></div></div>
        <div class="grid grid-2 section-gap"><div class="card"><h3>Theo chủ đề</h3>${App.barsHtml(s.byTopic)}</div>
          <div class="card"><h3>Theo mức độ</h3>${App.barsHtml(s.byLevel)}${s.byClass.length > 1 ? `<h3 style="margin-top:16px">Theo lớp</h3><div class="table-wrap"><table><thead><tr><th>Lớp</th><th class="num">Lượt nộp</th><th class="num">Điểm TB</th></tr></thead><tbody>${s.byClass.map((c) => `<tr><td>${esc(c.lop)}</td><td class="num">${c.n}</td><td class="num">${fmtNum(c.avg)}</td></tr>`).join('')}</tbody></table></div>` : ''}</div></div>
        <h2 class="section-gap">Phân tích từng câu</h2>
        <div class="table-wrap"><table><thead><tr><th>Câu</th><th>Dạng</th><th>Chủ đề</th><th>Mức độ</th><th>Đáp án</th><th class="num">Tỉ lệ điểm</th><th class="num">Bỏ trống</th><th>Phân bố lựa chọn</th></tr></thead><tbody>
          ${s.questions.map((q) => `<tr><td><b>${q.stt}</b></td><td>${App.TYPES[q.loai]}</td><td>${esc(q.chuDe || '')}</td><td>${App.LEVELS[q.mucDo] || ''}</td>
            <td>${esc(q.loai === 'DS' ? String(q.dapAn).replace(/D/g, 'Đ') : q.dapAn)}</td>
            <td class="num"><span class="badge ${q.pct >= 80 ? 'badge-good' : q.pct < 40 ? 'badge-bad' : ''}">${q.pct}%</span></td><td class="num">${q.blank}</td>
            <td class="small">${q.loai === 'TN' ? ['A', 'B', 'C', 'D'].map((k) => `${k === q.dapAn ? '<b>' : ''}${k}: ${q.choices[k] || 0}${k === q.dapAn ? '</b>' : ''}`).join(' · ') : ''}</td></tr>`).join('')}
        </tbody></table></div>
        <h2 class="section-gap">Danh sách bài nộp</h2>${resultsTable(s.results, false)}` : '<div class="card empty">Chưa có học sinh nào nộp bài.</div>'}`;
      document.getElementById('sMode').onchange = (e) => { store.set('ld_stat_mode', e.target.value); viewExamStats(examId); };
      document.getElementById('sLop').onchange = (e) => { store.set('ld_stat_lop', e.target.value); viewExamStats(examId); };
      document.getElementById('btnCsv').onclick = () => App.downloadCsv(`ket-qua-${examId}.csv`, [['STT', 'Họ tên', 'Lớp', 'Điểm (thang 10)', 'Mục tiêu', 'Điểm gốc', 'Số câu đúng', 'Tổng câu', 'Thời gian làm', 'Nộp lúc', 'Ghi chú', 'Rời trang (lần)', 'Rời trang (giây)']]
        .concat(s.results.map((r, i) => [i + 1, r.hoTen, r.lop, fmtNum(r.diem), r.mucTieu == null ? '' : fmtNum(r.mucTieu), fmtNum(r.diemGoc), r.soCauDung, r.tongCau, r.thoiGianLam, r.nopLuc, r.ghiChu || '', r.roiTrang == null ? '' : r.roiTrang, r.roiTrang == null ? '' : r.roiTrangGiay])));
      if (!s.count) return;
      const primary = App.cssVar('--primary');
      App.chart('chBins', {
        type: 'bar',
        data: { labels: s.bins.map((_, i) => i + '–' + (i + 1)), datasets: [{ label: 'Số bài', data: s.bins, backgroundColor: primary, borderRadius: 6 }] },
        options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
      });
      const good = App.cssVar('--good'), bad = App.cssVar('--bad');
      App.chart('chQ', {
        type: 'bar',
        data: { labels: s.questions.map((q) => 'C' + q.stt), datasets: [{ label: '% điểm', data: s.questions.map((q) => q.pct), backgroundColor: s.questions.map((q) => (q.pct >= 80 ? good : q.pct < 40 ? bad : primary)), borderRadius: 4 }] },
        options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 } } }
      });
    } catch (e) { $app.innerHTML = errorBox(e); }
  }

  /* ================= NGÂN HÀNG CÂU HỎI (Pha 2) ================= */
  // Giỏ câu (chỉ mã câu, không có đáp án) giữ trong sessionStorage của tab quản trị.
  const CART_KEY = 'ld_bank_cart', BF_KEY = 'ld_bank_filter';
  const sess = {
    get(k, d) { try { const v = sessionStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  };
  const cartGet = () => sess.get(CART_KEY, { items: [], tieuDe: '' });
  const cartSet = (c) => sess.set(CART_KEY, c);
  const PART_SHORT = { 1: 'P1', 2: 'P2', 3: 'P3' };
  let bankMeta = null;
  let draftFromBank = null; // { questions, canhBao, tieuDe } → trình soạn đề mới

  const needUpdateHtml = (ver) => `<h1>Ngân hàng câu hỏi</h1><div class="notice warn" id="bankNeedUpdate">Ngân hàng câu hỏi cần máy chủ mới. Máy chủ đang chạy phiên bản ${esc(ver || 'cũ')}. <b>Cần cập nhật máy chủ (bước phát hành).</b> Các mục khác vẫn dùng bình thường.</div>`;

  async function viewBank() {
    $app.onclick = null;
    const view = App.currentView(); // R-1: dữ liệu về muộn không vẽ đè màn khác
    const p = store.get('ld_pub', null);
    if (!App.canTry('adminBankMeta')) { $app.innerHTML = needUpdateHtml(p && p.version); return; }
    $app.innerHTML = loadingHtml('Đang đọc kho câu hỏi…');
    try {
      if (!bankMeta) bankMeta = await api('adminBankMeta');
    } catch (e) {
      if (!App.viewIs(view)) return;
      if (e.unsupported) { $app.innerHTML = needUpdateHtml(p && p.version); return; }
      $app.innerHTML = `<h1>Ngân hàng câu hỏi</h1><div class="card empty" id="bankError"><b>Chưa đọc được kho:</b> ${esc(e.message)}
        <div class="row" style="margin-top:10px;justify-content:center"><a class="btn" href="#/cai-dat">Mở Cài đặt</a><button class="btn" id="bkRetry">Thử lại</button></div></div>`;
      document.getElementById('bkRetry').onclick = () => { bankMeta = null; viewBank(); };
      return;
    }
    if (!App.viewIs(view)) return; // đã chuyển màn: chỉ giữ bankMeta, không vẽ
    renderBank();
  }

  function renderBank() {
    const m = bankMeta;
    const view = App.currentView();
    const here = () => App.viewIs(view);
    const LIMIT = m.gioiHan || 500;
    const f = Object.assign({ lop: '', chuong: [], bai: [], loai: [], mucDo: [], nguon: '', q: '', caLoi: false }, sess.get(BF_KEY, {}));
    if (f.lop && m.lop.indexOf(f.lop) < 0) f.lop = '';
    const coSoat = App.has('review'); // Pha 8: máy chủ có Soát câu → tìm được cả câu bị web loại
    if (!coSoat) f.caLoi = false;
    const so = sess.get('ld_bank_so', { TN: 18, DS: 4, TL: 6 });
    const chk = (name, val, label, on) => `<label class="chk"><input type="checkbox" data-f="${name}" value="${esc(val)}" ${on ? 'checked' : ''}> ${label}</label>`;
    $app.innerHTML = `${bankTabsHtml('kho')}<div class="card-title"><h1 style="margin:0">Ngân hàng câu hỏi</h1>
        <div class="row"><button class="btn" id="bkReload" title="Đọc lại file kho (sau khi sửa kho)">↻ Đọc lại kho</button></div></div>
      <div class="muted small" id="bkInfo" style="margin-bottom:10px">Kho có <b>${m.tong}</b> câu · có đáp án ${m.coDapAn} · <b>dùng được ${m.dungDuoc}</b>
        (Phần I ${m.theoDang.TN} · Phần II ${m.theoDang.DS} · Phần III ${m.theoDang.TL}) · đọc lúc ${esc(m.docLuc)}.
        Chỉ câu đã có đáp án hợp lệ mới hiện ở đây; câu tự luận (Phần IV) tạm bỏ qua.</div>
      ${(m.canhBao || []).map((c) => `<div class="notice warn small" style="margin-bottom:10px">${esc(c)}</div>`).join('')}
      <div class="bank-layout">
        <aside class="card bank-filter" id="bkFilter">
          <div class="field"><label for="bkLop">Lớp</label><select id="bkLop"><option value="">Tất cả</option>${m.lop.map((l) => `<option ${l === f.lop ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
          <div class="field"><label>Dạng câu</label><div class="chk-row">${chk('loai', 'TN', 'Phần I', f.loai.includes('TN'))}${chk('loai', 'DS', 'Phần II', f.loai.includes('DS'))}${chk('loai', 'TL', 'Phần III', f.loai.includes('TL'))}</div></div>
          <div class="field"><label>Mức độ</label><div class="chk-row">${Object.keys(App.LEVELS).map((k) => chk('mucDo', k, App.LEVELS[k], f.mucDo.includes(k))).join('')}</div></div>
          <div class="field"><label for="bkNguon">Nguồn (đề gốc)</label><select id="bkNguon"><option value="">Tất cả</option>${m.nguon.filter((s) => s.dungDuoc).map((s) => `<option value="${esc(s.ma)}" ${s.ma === f.nguon ? 'selected' : ''}>${esc(s.ten)} (${s.dungDuoc}/${s.soCau})</option>`).join('')}</select></div>
          <div class="field"><label for="bkQ">Tìm chữ</label><input id="bkQ" value="${esc(f.q)}" placeholder="Nội dung hoặc mã câu…">
            ${coSoat ? `<label class="chk small" style="margin-top:6px" title="Tìm mọi mã câu trong kho, kể cả câu đang lỗi (không thêm vào giỏ được)"><input type="checkbox" id="bkCaLoi" ${f.caLoi ? 'checked' : ''}> Tìm cả câu bị loại</label>` : ''}</div>
          <div class="field"><label>Chương → Bài</label><div class="bank-tree" id="bkTree"></div></div>
          <button class="btn btn-sm" id="bkClear">Bỏ lọc</button>
        </aside>
        <section class="bank-main">
          <div class="card bank-tools">
            <div class="row"><b>Ma trận 1 chạm</b>
              <label class="small">P1 <input class="so" type="number" min="0" max="200" id="soTN" value="${so.TN}"></label>
              <label class="small">P2 <input class="so" type="number" min="0" max="200" id="soDS" value="${so.DS}"></label>
              <label class="small">P3 <input class="so" type="number" min="0" max="200" id="soTL" value="${so.TL}"></label>
              <button class="btn btn-primary btn-sm" id="bkMatrix">Tạo ma trận</button></div>
            <div class="muted small">Theo lớp, chương, bài, mức độ, nguồn đang lọc; ưu tiên câu ít dùng.</div>
            <div class="row" style="margin-top:8px"><button class="btn btn-sm" id="bkSource" ${f.nguon ? '' : 'disabled'}>Lấy đề gốc</button>
              <span class="muted small">${f.nguon ? 'Nạp các câu có đáp án của nguồn đang chọn.' : 'Chọn một Nguồn để lấy nguyên đề gốc.'}</span></div>
          </div>
          <div id="bkList"></div>
        </section>
      </div>
      <div class="cart-bar" id="bkCart"></div>`;

    const drawTree = () => {
      const lop = document.getElementById('bkLop').value;
      const byCh = {};
      m.cay.filter((x) => !lop || x.lop === lop).forEach((x) => { (byCh[x.chuong] = byCh[x.chuong] || []).push(x); });
      const sum = (d) => d.TN + d.DS + d.TL;
      document.getElementById('bkTree').innerHTML = Object.keys(byCh).length ? Object.keys(byCh).map((ch) => {
        const bais = byCh[ch];
        const n = bais.reduce((s, x) => s + sum(x.dem), 0);
        return `<details ${f.chuong.includes(ch) || bais.some((x) => f.bai.includes(x.bai)) ? 'open' : ''}><summary>${chk('chuong', ch, `${esc(ch)} <span class="muted">(${n})</span>`, f.chuong.includes(ch))}</summary>
          ${bais.map((x) => `<div class="bai">${chk('bai', x.bai, `${esc(x.bai)} <span class="muted">(${x.dem.TN}·${x.dem.DS}·${x.dem.TL})</span>`, f.bai.includes(x.bai))}</div>`).join('')}</details>`;
      }).join('') : '<div class="muted small">Không có câu.</div>';
    };
    drawTree();

    let page = 1;
    const readFilter = () => {
      const vals = (name) => [...document.querySelectorAll(`#bkFilter input[data-f="${name}"]:checked`)].map((x) => x.value);
      const cl = document.getElementById('bkCaLoi');
      Object.assign(f, {
        lop: document.getElementById('bkLop').value, nguon: document.getElementById('bkNguon').value, q: document.getElementById('bkQ').value.trim(),
        loai: vals('loai'), mucDo: vals('mucDo'), chuong: vals('chuong'), bai: vals('bai'), caLoi: !!(cl && cl.checked)
      });
      sess.set(BF_KEY, f);
      const src = document.getElementById('bkSource');
      src.disabled = !f.nguon;
      src.nextElementSibling.textContent = f.nguon ? 'Nạp các câu có đáp án của nguồn đang chọn.' : 'Chọn một Nguồn để lấy nguyên đề gốc.';
    };
    let seq = 0;
    const loadList = async () => {
      const my = ++seq;
      const box = document.getElementById('bkList');
      box.innerHTML = loadingHtml();
      try {
        const r = await api('adminBankList', f.caLoi ? { filter: f, page, size: 20, caLoi: true } : { filter: f, page, size: 20 });
        if (my !== seq || !here() || !document.getElementById('bkList')) return;
        const pages = Math.max(1, Math.ceil(r.tong / r.size));
        const inCart = new Set(cartGet().items.map((x) => x.maKho));
        box.innerHTML = `<div class="row" style="margin:4px 0 8px"><span class="muted small">${r.tong} câu phù hợp</span><span class="spacer"></span>
            ${App.has('practice') && !f.caLoi && r.tong ? `<button class="btn btn-sm" id="bkAllPractice" title="Đưa mọi câu của bộ lọc này vào luyện tập cho học sinh, không cần qua giỏ">Đưa cả ${r.tong} câu vào luyện tập</button>` : ''}</div>
          ${r.items.length ? r.items.map((x) => `<div class="bank-item ${x.loi ? 'bank-bad' : ''}" data-ma="${esc(x.maKho)}">
            <div class="bank-item-head">${x.phan && PART_SHORT[x.phan] ? `<span class="badge badge-primary">${PART_SHORT[x.phan]} · ${App.TYPES[x.loai]}</span>` : ''}
              ${x.loi ? `<span class="badge badge-exam" data-loi="${esc(x.loi)}">Bị loại: ${esc(x.lyDo || x.loi)}</span>` : ''}
              ${x.mucDo ? `<span class="badge">${App.LEVELS[x.mucDo]}</span>` : ''}${x.coHinh ? '<span class="badge">có hình</span>' : ''}
              ${x.daDung ? `<span class="badge badge-warn">đã dùng ${x.daDung} lần</span>` : ''}
              <span class="spacer"></span>
              <button class="btn btn-sm" data-view="${esc(x.maKho)}" ${x.loi ? 'data-bad="1"' : ''}>Xem đầy đủ</button>
              ${x.loi ? (sheetLink(m.link, x.hang) ? `<a class="btn btn-sm" target="_blank" rel="noopener" href="${esc(sheetLink(m.link, x.hang))}">Mở trong Sheet kho ↗</a>` : '')
                : `<button class="btn btn-sm ${inCart.has(x.maKho) ? 'in-cart' : 'btn-primary'}" data-cart="${esc(x.maKho)}" data-loai="${x.loai}" data-phan="${x.phan}">${inCart.has(x.maKho) ? '✓ Trong giỏ' : '+ Giỏ'}</button>`}</div>
            <div class="bank-tom">${rich(x.tom)}${x.tom.length >= 160 ? ' …' : ''}</div>
            <div class="muted small">${esc(x.maKho)} · ${esc(x.bai)} · ${esc(x.nguon)} · ${esc(x.viTri)}</div></div>`).join('')
            : '<div class="card empty">Không có câu phù hợp bộ lọc.</div>'}
          ${pages > 1 ? `<div class="row pager" style="justify-content:center;margin:12px 0"><button class="btn btn-sm" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>← Trước</button>
            <span class="small">Trang ${page}/${pages}</span><button class="btn btn-sm" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Sau →</button></div>` : ''}`;
        const all = document.getElementById('bkAllPractice');
        if (all) all.onclick = (e) => withBusy(e.currentTarget, () => practiceFromFilter(Object.assign({}, f, { caLoi: false }), r.tong));
        math(box);
      } catch (e) { if (my === seq && here() && document.getElementById('bkList')) box.innerHTML = errorBox(e); }
    };
    const refresh = () => { readFilter(); page = 1; loadList(); };
    const drawCart = () => {
      const c = cartGet();
      const n = { 1: 0, 2: 0, 3: 0 };
      c.items.forEach((x) => { n[x.phan] = (n[x.phan] || 0) + 1; });
      const el = document.getElementById('bkCart');
      if (!el || !here()) return;
      const over = c.items.length > LIMIT;
      el.innerHTML = `<div class="cart-in"><b>Giỏ câu:</b> <span id="cartCount">P1 ${n[1]} · P2 ${n[2]} · P3 ${n[3]}</span>
        ${over ? `<span class="badge badge-warn" id="cartOver">Quá ${LIMIT} câu — bớt ${c.items.length - LIMIT} câu để tạo đề</span>` : ''}
        <span class="spacer"></span><button class="btn btn-sm" id="cartClear" ${c.items.length ? '' : 'disabled'}>Xóa giỏ</button>
        ${App.has('practice') ? `<button class="btn btn-sm" id="cartPractice" ${c.items.length ? '' : 'disabled'}>Đưa vào luyện tập</button>` : ''}
        <button class="btn btn-primary btn-sm" id="cartMake" ${c.items.length && !over ? '' : 'disabled'}>Tạo đề (${c.items.length} câu) →</button></div>`;
      document.getElementById('cartClear').onclick = async () => {
        if (!(await confirmBox('Xóa giỏ câu?', 'Bỏ toàn bộ ' + c.items.length + ' câu đã chọn khỏi giỏ.', 'Xóa giỏ', true))) return;
        cartSet({ items: [], tieuDe: '' }); drawCart(); loadList();
      };
      document.getElementById('cartMake').onclick = (e) => withBusy(e.currentTarget, () => makeExamFromCart());
      const cp = document.getElementById('cartPractice');
      if (cp) cp.onclick = (e) => withBusy(e.currentTarget, () => practiceFromCart());
    };

    document.getElementById('bkLop').onchange = () => { readFilter(); f.chuong = []; f.bai = []; sess.set(BF_KEY, f); drawTree(); refresh(); };
    document.getElementById('bkNguon').onchange = refresh;
    let qTimer;
    document.getElementById('bkQ').oninput = () => { clearTimeout(qTimer); qTimer = setTimeout(refresh, 400); };
    document.getElementById('bkFilter').addEventListener('change', (e) => { if (e.target.matches('input[type=checkbox]')) refresh(); });
    // (Pha 8) ô "Tìm cả câu bị loại" nằm trong khung lọc nên cũng đi qua trình nghe ở trên
    document.getElementById('bkClear').onclick = () => { sess.set(BF_KEY, {}); renderBank(); };
    document.getElementById('bkReload').onclick = (e) => withBusy(e.currentTarget, async () => {
      try {
        bankMeta = await api('adminBankMeta', { refresh: true });
        if (!here()) return; // R-1: giáo viên đã sang màn khác
        toast('Đã đọc lại kho', 'ok'); renderBank();
      } catch (err) { if (here()) toast(err.message, 'err'); }
    });
    document.getElementById('bkMatrix').onclick = (e) => withBusy(e.currentTarget, async () => {
      readFilter();
      const want = { TN: +document.getElementById('soTN').value || 0, DS: +document.getElementById('soDS').value || 0, TL: +document.getElementById('soTL').value || 0 };
      sess.set('ld_bank_so', want);
      if (want.TN + want.DS + want.TL > LIMIT) { toast(`Ma trận tối đa ${LIMIT} câu (giới hạn của Tạo đề).`, 'err'); return; }
      try {
        const r = await api('adminBankMatrix', { lop: f.lop, chuong: f.chuong, bai: f.bai, mucDo: f.mucDo, nguon: f.nguon, so: want });
        if (!here()) return;
        const parts = [['TN', 'Phần I'], ['DS', 'Phần II'], ['TL', 'Phần III']];
        const short = parts.filter(([k]) => r.thieu[k] > 0);
        const cur = cartGet();
        const msg = (short.length ? `<div class="notice warn" id="mxShort"><b>Kho không đủ câu theo bộ lọc:</b><br>${short.map(([k, name]) => `${name}: cần ${r.so[k]}, chỉ có ${r.coSan[k]} (thiếu ${r.thieu[k]} câu)`).join('<br>')}</div>` : '')
          + `<p>Tìm được <b>${r.maKho.length}</b> câu (${parts.map(([k, name]) => `${name} ${Math.min(r.so[k], r.coSan[k])}`).join(' · ')}).</p>`
          + (cur.items.length ? '<p class="muted small">Giỏ hiện tại sẽ được thay bằng các câu này.</p>' : '');
        if (!r.maKho.length) { await modal(`<h2>Ma trận đề</h2>${msg}<div class="modal-actions"><button class="btn" data-close="">Đóng</button></div>`); return; }
        const go = await confirmBox('Ma trận đề', msg, short.length ? 'Vẫn thêm vào giỏ' : 'Thêm vào giỏ');
        if (!go || !here()) return;
        const loaiOf = {};
        // phần của từng câu: ma trận trả theo thứ tự TN, DS, TL
        let i = 0;
        parts.forEach(([k], j) => { for (let n = 0; n < Math.min(r.so[k], r.coSan[k]); n++) loaiOf[r.maKho[i++]] = { loai: k, phan: j + 1 }; });
        cartSet({ items: r.maKho.map((ma) => Object.assign({ maKho: ma }, loaiOf[ma])), tieuDe: '' });
        drawCart(); loadList();
        toast('Đã thêm ' + r.maKho.length + ' câu vào giỏ', 'ok');
      } catch (err) { if (here()) toast(err.message, 'err'); }
    });
    document.getElementById('bkSource').onclick = (e) => withBusy(e.currentTarget, async () => {
      readFilter();
      if (!f.nguon) return;
      try {
        const r = await api('adminBankSource', { nguon: f.nguon });
        if (!here()) return;
        const n = { 1: 0, 2: 0, 3: 0 };
        r.items.forEach((x) => { n[x.phan]++; });
        const html = `<p>Đề gốc <b>${esc(r.ten)}</b>: lấy được <b>${r.items.length}</b> câu có đáp án (P1 ${n[1]} · P2 ${n[2]} · P3 ${n[3]}).</p>
          ${r.thieu.length ? `<div class="notice warn" id="srcMissing" style="margin-bottom:8px"><b>Đề gốc trong kho không đủ câu:</b><br>${r.thieu.map((x) => esc(x.text)).join('<br>')}</div>` : ''}
          ${r.khongDapAn ? `<div class="notice warn" id="srcNoKey" style="margin-bottom:8px"><b>${r.khongDapAn} câu chưa có đáp án hợp lệ</b> nên không được lấy (bổ sung đáp án trong kho rồi bấm "Đọc lại kho"):<br><span class="small">${r.khongDapAnViTri.map(esc).join('; ')}${r.khongDapAn > r.khongDapAnViTri.length ? '; …' : ''}</span></div>` : ''}
          ${r.tuLuan ? `<p class="muted small">Bỏ qua ${r.tuLuan} câu tự luận (Phần IV).</p>` : ''}
          ${cartGet().items.length ? '<p class="muted small">Giỏ hiện tại sẽ được thay bằng các câu này.</p>' : ''}`;
        if (!r.items.length) { await modal(`<h2>Lấy đề gốc</h2>${html}<div class="modal-actions"><button class="btn" data-close="">Đóng</button></div>`); return; }
        if (!(await confirmBox('Lấy đề gốc', html, 'Nạp vào giỏ')) || !here()) return;
        cartSet({ items: r.items.map((x) => ({ maKho: x.maKho, loai: x.loai, phan: x.phan })), tieuDe: 'Đề gốc — ' + r.ten });
        drawCart(); loadList();
        toast('Đã nạp ' + r.items.length + ' câu của đề gốc vào giỏ', 'ok');
      } catch (err) { if (here()) toast(err.message, 'err'); }
    });
    $app.onclick = async (ev) => {
      const pg = ev.target.closest('[data-page]');
      if (pg && !pg.disabled) { page = +pg.dataset.page; loadList(); window.scrollTo(0, 0); return; }
      const add = ev.target.closest('[data-cart]');
      if (add) {
        const c = cartGet();
        const i = c.items.findIndex((x) => x.maKho === add.dataset.cart);
        if (i >= 0) c.items.splice(i, 1); else c.items.push({ maKho: add.dataset.cart, loai: add.dataset.loai, phan: +add.dataset.phan });
        cartSet(c);
        add.classList.toggle('in-cart', i < 0); add.classList.toggle('btn-primary', i >= 0);
        add.textContent = i < 0 ? '✓ Trong giỏ' : '+ Giỏ';
        drawCart();
        return;
      }
      const v = ev.target.closest('[data-view]');
      if (v) withBusy(v, () => bankViewFull(v.dataset.view, { link: m.link, bad: !!v.dataset.bad, here }));
    };
    drawCart();
    readFilter();
    loadList();
  }

  /* ---------- Pool luyện tập (Pha 4) ---------- */
  const bankTabsHtml = (cur) => (App.has('practice') ? `<div class="seg no-print" id="bankTabs" role="tablist" style="margin-bottom:12px">
      <a class="btn btn-sm ${cur === 'kho' ? 'active' : ''}" href="#/ngan-hang" role="tab">Kho câu hỏi</a>
      <a class="btn btn-sm ${cur === 'pool' ? 'active' : ''}" href="#/ngan-hang/pool" role="tab" id="tabPool">Pool luyện tập</a></div>` : '');

  /** Chép các câu trong giỏ vào pool (thêm / thay), chép hình theo lô; cảnh báo câu đang nằm trong đề chưa công bố lời giải. */
  async function practiceFromCart() {
    const c = cartGet();
    if (!c.items.length) return;
    const view = App.currentView();
    const mode = await modal(`<h2>Đưa ${c.items.length} câu vào luyện tập</h2>
      <p>Học sinh sẽ luyện được các câu này (đúng khối lớp). Câu đang nằm trong một đề thi <b>chưa đóng</b> (nháp, chưa mở, đang mở) hoặc không công bố lời giải sẽ <b>tạm ẩn</b> với học sinh cho tới khi đề đóng và công bố lời giải.</p>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button>
        <button class="btn" data-close="thay" id="ptReplace" title="Các câu khác trong pool được tắt (không xóa)">Thay pool bằng giỏ</button>
        <button class="btn btn-primary" data-close="them" id="ptAdd">Thêm vào pool</button></div>`);
    if (!mode || !App.viewIs(view)) return;
    let closeProg = null;
    modal(`<h2>Đang đưa câu vào luyện tập…</h2><p id="ptProg">Đang đọc ${c.items.length} câu…</p><div class="progress" style="margin-top:8px"><i id="ptProgBar" style="width:5%"></i></div>`,
      { sticky: true, onOpen(m, close) { closeProg = close; } });
    try {
      const codes = c.items.map((x) => x.maKho);
      let cursor, r, canhBao = [];
      for (let lot = 0; lot < 200; lot++) {
        r = await api('adminPracticeSync', { maKho: codes, mode, cursor });
        canhBao = canhBao.concat(r.canhBao || []);
        const t = r.tienDo || { xong: 0, tong: 0 };
        const el = document.getElementById('ptProg');
        if (el) el.textContent = t.tong ? `Đã chép ${t.xong}/${t.tong} hình…` : 'Đang ghi…';
        const bar = document.getElementById('ptProgBar');
        if (bar) bar.style.width = (t.tong ? Math.max(5, Math.round(t.xong / t.tong * 100)) : 100) + '%';
        if (r.tiepTuc == null) break;
        cursor = r.tiepTuc;
      }
      if (closeProg) closeProg();
      if (!App.viewIs(view)) return;
      const bq = r.boQua || {};
      await modal(`<h2>Đã cập nhật pool luyện tập</h2>
        <p id="ptResult">Thêm mới <b>${r.them}</b> · cập nhật ${r.capNhat} · tắt ${r.tat} câu.</p>
        ${bq.khongDapAn || bq.tuLuan || bq.khac || bq.khongCo ? `<p class="muted small">Bỏ qua: ${bq.khongDapAn || 0} câu chưa có đáp án hợp lệ, ${bq.tuLuan || 0} câu tự luận${bq.khac ? ', ' + bq.khac + ' câu lỗi định dạng' : ''}${bq.khongCo ? ', ' + bq.khongCo + ' mã không có trong kho' : ''}.</p>` : ''}
        ${(r.dangThi || []).length ? `<div class="notice warn" id="ptDangThi"><b>${r.dangThi.length} câu đang thi</b> (nằm trong đề chưa đóng hoặc không công bố lời giải): đã thêm nhưng học sinh chưa thấy cho tới khi đề đóng và công bố lời giải.<br><span class="small">${r.dangThi.slice(0, 30).map(esc).join(', ')}${r.dangThi.length > 30 ? ', …' : ''}</span></div>` : ''}
        ${[...new Set(canhBao)].slice(0, 20).map((x) => `<div class="notice warn small">${esc(x)}</div>`).join('')}
        <div class="modal-actions"><a class="btn" href="#/ngan-hang/pool" data-close="">Xem pool luyện tập</a><button class="btn btn-primary" data-close="">Đóng</button></div>`, { wide: true });
    } catch (err) {
      if (closeProg) closeProg();
      if (App.viewIs(view)) toast(err.message, 'err');
    }
  }

  /**
   * Đưa mọi câu của bộ lọc Ngân hàng vào luyện tập (không qua giỏ). Câu đã có thì bỏ qua, câu thầy đã tắt vẫn tắt.
   * Ghi theo đợt nhỏ: dừng hay lỗi giữa chừng thì các đợt trước đã lưu, bấm lại là làm tiếp phần còn thiếu.
   */
  const POOL_MAX = 3000, PF_LO = 100; // POOL_MAX: cùng giới hạn với máy chủ (Code.gs)
  async function practiceFromFilter(filter, tong) {
    const view = App.currentView(), here = () => App.viewIs(view);
    const baoQua = (n, them) => modal(`<h2>Nhiều câu quá</h2><p id="pfOver">Bộ lọc có <b>${n}</b> câu ${them}. Danh sách luyện tập chứa tối đa ${POOL_MAX} câu đang bật.</p>
      <p>Thầy lọc hẹp lại (một chương, một bài, một mức độ) rồi bấm lại.</p><div class="modal-actions"><button class="btn btn-primary" data-close="">Đóng</button></div>`);
    if (tong > POOL_MAX) { await baoQua(tong, ''); return; }
    // đọc hết các trang, mỗi lượt 3 trang
    const docHet = async (action, flt) => {
      const r1 = await api(action, { filter: flt, page: 1, size: 100 });
      const items = r1.items.slice(), so = Math.ceil(r1.tong / 100);
      for (let p = 2; p <= so && here(); p += 3) {
        const rs = await Promise.all([p, p + 1, p + 2].filter((x) => x <= so).map((x) => api(action, { filter: flt, page: x, size: 100 })));
        rs.forEach((r) => items.push(...r.items));
      }
      return { items, dau: r1 };
    };
    let moi, tat = 0, co = 0;
    try {
      const [kho, pool] = await Promise.all([docHet('adminBankList', filter), docHet('adminPracticeList', { lop: filter.lop, chuong: filter.chuong, bai: filter.bai })]);
      if (!here()) return;
      const daCo = new Map(pool.items.map((x) => [x.maKho, x.bat]));
      const thay = new Set();
      moi = kho.items.filter((x) => {
        if (x.loi || thay.has(x.maKho)) return false;
        thay.add(x.maKho);
        if (!daCo.has(x.maKho)) return true;
        if (daCo.get(x.maKho)) co++; else tat++;
        return false;
      });
      if (moi.length + pool.dau.dem.bat > POOL_MAX) { await baoQua(moi.length, `chưa có trong luyện tập, mà đang bật sẵn ${pool.dau.dem.bat} câu`); return; }
    } catch (err) { if (here()) toast(err.message, 'err'); return; }
    const n = { 1: 0, 2: 0, 3: 0 };
    moi.forEach((x) => { n[x.phan]++; });
    const cu = `${co ? `<li>${co} câu đã có trong luyện tập: bỏ qua</li>` : ''}${tat ? `<li>${tat} câu thầy đã tắt: vẫn để tắt</li>` : ''}`;
    if (!moi.length) {
      await modal(`<h2>Không có câu mới</h2><p id="pfNone">Mọi câu của bộ lọc này đã nằm trong danh sách luyện tập.</p>${cu ? `<ul>${cu}</ul>` : ''}<div class="modal-actions"><a class="btn" href="#/ngan-hang/pool" data-close="">Xem pool luyện tập</a><button class="btn btn-primary" data-close="">Đóng</button></div>`);
      return;
    }
    const go = await modal(`<h2>Đưa ${moi.length} câu vào luyện tập?</h2>
      <ul id="pfInfo"><li><b>${moi.length} câu mới</b> (P1 ${n[1]} · P2 ${n[2]} · P3 ${n[3]})</li>${cu}</ul>
      <p>Học sinh đúng khối lớp sẽ luyện được các câu này. Câu đang nằm trong đề thi chưa đóng hoặc không công bố lời giải thì tạm ẩn. Câu thầy muốn để dành cho đề kiểm tra thì tắt ở tab Pool luyện tập.</p>
      ${moi.length > PF_LO ? '<p class="muted small">Nhiều câu có hình thì mất vài phút. Thầy để mở trang này cho tới khi xong.</p>' : ''}
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" data-close="go" id="pfGo">Đưa vào luyện tập</button></div>`);
    if (go !== 'go' || !here()) return;
    let dung = false, closeProg = null, them = 0, loi = '';
    const canhBao = [], dangThi = [];
    modal(`<h2>Đang đưa câu vào luyện tập…</h2><p id="pfProg">Đã xong 0/${moi.length} câu</p><div class="progress" style="margin-top:8px"><i id="pfBar" style="width:2%"></i></div>
      <div class="modal-actions"><button class="btn" id="pfStop">Dừng</button></div>`,
      { sticky: true, onOpen(m, close) { closeProg = close; document.getElementById('pfStop').onclick = (e) => { dung = true; e.target.disabled = true; e.target.textContent = 'Đang dừng…'; }; } });
    let xong = 0;
    try {
      for (let i = 0; i < moi.length && !dung && here(); i += PF_LO) {
        const lo = moi.slice(i, i + PF_LO).map((x) => x.maKho);
        let cursor, r = null;
        for (let lan = 0; lan < 200 && !dung; lan++) {
          r = await api('adminPracticeSync', { maKho: lo, mode: 'them', cursor });
          if (r.tiepTuc == null) break;
          cursor = r.tiepTuc;
          const el = document.getElementById('pfProg');
          if (el) el.textContent = `Đã xong ${xong}/${moi.length} câu · đang chép hình ${r.tienDo.xong}/${r.tienDo.tong}`;
        }
        if (!r || r.tiepTuc != null) break; // dừng khi đang chép hình: đợt này chưa ghi câu nào
        them += r.them; xong += lo.length;
        canhBao.push(...(r.canhBao || [])); dangThi.push(...(r.dangThi || []));
        const el = document.getElementById('pfProg'), bar = document.getElementById('pfBar');
        if (el) el.textContent = `Đã xong ${xong}/${moi.length} câu`;
        if (bar) bar.style.width = Math.max(2, Math.round(xong / moi.length * 100)) + '%';
      }
    } catch (err) { loi = err.message; }
    if (closeProg) closeProg();
    if (!here()) return;
    const con = moi.length - xong, cb = [...new Set(canhBao)];
    await modal(`<h2>${con ? 'Mới đưa được một phần' : 'Đã đưa câu vào luyện tập'}</h2>
      <p id="pfDone">Thêm mới <b>${them}</b> câu.${con ? ` Còn <b>${con}</b> câu chưa đưa; bấm lại nút này là làm tiếp phần còn lại.` : ''}</p>
      ${loi ? `<div class="notice warn">${esc(loi)}</div>` : ''}
      ${dangThi.length ? `<p class="muted small">${dangThi.length} câu đang nằm trong đề thi: học sinh thấy sau khi đề đóng và công bố lời giải.</p>` : ''}
      ${cb.slice(0, 20).map((x) => `<div class="notice warn small">${esc(x)}</div>`).join('')}${cb.length > 20 ? `<p class="muted small">… và ${cb.length - 20} lưu ý khác.</p>` : ''}
      <div class="modal-actions"><a class="btn" href="#/ngan-hang/pool" data-close="">Xem pool luyện tập</a><button class="btn btn-primary" data-close="">Đóng</button></div>`, { wide: true });
  }

  async function viewPool() {
    $app.onclick = null;
    const view = App.currentView();
    const here = () => App.viewIs(view);
    if (!App.has('practice')) {
      const p = store.get('ld_pub', null);
      $app.innerHTML = `<h1>Pool luyện tập</h1><div class="notice warn" id="poolNeedUpdate">Luyện tập cần máy chủ mới. Máy chủ đang chạy phiên bản ${esc((p && p.version) || 'cũ')}. <b>Cần cập nhật máy chủ (bước phát hành).</b></div>`;
      return;
    }
    const f = Object.assign({ lop: '', chuong: [], bai: [], loai: [], bat: '', q: '' }, sess.get('ld_pool_filter', {}));
    let page = 1;
    $app.innerHTML = bankTabsHtml('pool') + '<h1>Pool luyện tập</h1><div id="poolBody">' + loadingHtml() + '</div>';
    const load = async () => {
      const box = document.getElementById('poolBody');
      if (!box) return;
      let r;
      try { r = await api('adminPracticeList', { filter: f, page, size: 20 }); } catch (e) {
        if (!here()) return;
        box.innerHTML = e.unsupported ? '<div class="notice warn">Cần cập nhật máy chủ (bước phát hành).</div>' : errorBox(e);
        return;
      }
      if (!here() || !document.getElementById('poolBody')) return;
      const pages = Math.max(1, Math.ceil(r.tong / r.size));
      const chs = [...new Set(r.cay.map((x) => x.chuong))];
      box.innerHTML = `${r.choLuyenTap ? '' : '<div class="notice warn" id="poolOff" style="margin-bottom:10px">Mục Luyện tập đang <b>tắt</b> với học sinh. Bật ở <a href="#/cai-dat">Cài đặt</a> → "Mục Luyện tập cho học sinh".</div>'}
        <div class="muted small" style="margin-bottom:10px">Pool có <b>${r.dem.tong}</b> câu · đang bật ${r.dem.bat} · <span class="badge badge-exam">đang thi</span> ${r.dem.dangThi} (câu trong đề chưa đóng: học sinh chưa thấy cho tới khi đề đóng và công bố lời giải).
          Thêm câu: tab Kho câu hỏi → lọc theo chương, bài → "Đưa cả … câu vào luyện tập" (hoặc chọn từng câu vào giỏ).</div>
        <div class="card"><div class="row pool-filters">
          <select id="plLop"><option value="">Mọi lớp</option>${r.lop.map((l) => `<option value="${l}" ${String(l) === String(f.lop) ? 'selected' : ''}>Lớp ${l}</option>`).join('')}</select>
          <select id="plCh"><option value="">Mọi chương</option>${chs.map((c) => `<option ${f.chuong[0] === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          <select id="plBat"><option value="">Bật và tắt</option><option value="CO" ${f.bat === 'CO' ? 'selected' : ''}>Đang bật</option><option value="KHONG" ${f.bat === 'KHONG' ? 'selected' : ''}>Đang tắt</option><option value="DANG_THI" ${f.bat === 'DANG_THI' ? 'selected' : ''}>Đang thi</option></select>
          <input id="plQ" placeholder="Mã câu…" value="${esc(f.q)}" style="max-width:200px">
          <span class="spacer"></span><label class="chk"><input type="checkbox" id="plAll"> Chọn cả trang</label>
          <button class="btn btn-sm" id="plOn">Bật</button><button class="btn btn-sm" id="plOff">Tắt</button></div>
          <div class="muted small" style="margin:8px 0">${r.tong} câu phù hợp</div>
          <div id="plList">${r.items.length ? r.items.map((x) => `<div class="pool-item ${x.bat ? '' : 'off'}" data-ma="${esc(x.maKho)}">
            <div class="row"><label class="chk"><input type="checkbox" class="pl-sel" value="${esc(x.maKho)}"></label>
              <span class="badge badge-primary">${PART_SHORT[x.phan] || ''} · ${App.TYPES[x.loai] || x.loai}</span>${x.mucDo ? `<span class="badge">${App.LEVELS[x.mucDo] || esc(x.mucDo)}</span>` : ''}
              ${x.dangThi ? '<span class="badge badge-exam" title="Câu nằm trong đề chưa đóng hoặc không công bố lời giải: học sinh chưa thấy">đang thi</span>' : ''}
              <span class="badge">${x.soLuot} lượt làm</span>${x.coHinh ? '<span class="badge">có hình</span>' : ''}
              <span class="spacer"></span><button class="btn btn-sm ${x.bat ? '' : 'btn-primary'}" data-toggle="${esc(x.maKho)}" data-to="${x.bat ? 'KHONG' : 'CO'}">${x.bat ? 'Tắt' : 'Bật'}</button></div>
            <div class="bank-tom">${rich(x.tom)}</div>
            <div class="muted small">${esc(x.maKho)} · Lớp ${x.lop || '?'} · ${esc(x.bai)}${x.bat ? '' : ' · <b>đang tắt</b>'}</div></div>`).join('') : '<div class="empty">Không có câu.</div>'}</div>
          ${pages > 1 ? `<div class="row pager" style="justify-content:center;margin:12px 0"><button class="btn btn-sm" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>← Trước</button>
            <span class="small">Trang ${page}/${pages}</span><button class="btn btn-sm" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Sau →</button></div>` : ''}</div>`;
      math(box);
      const refilter = () => {
        f.lop = document.getElementById('plLop').value;
        f.chuong = document.getElementById('plCh').value ? [document.getElementById('plCh').value] : [];
        f.bat = document.getElementById('plBat').value;
        f.q = document.getElementById('plQ').value.trim();
        sess.set('ld_pool_filter', f);
        page = 1; load();
      };
      ['plLop', 'plCh', 'plBat'].forEach((id) => { document.getElementById(id).onchange = refilter; });
      let qt;
      document.getElementById('plQ').oninput = () => { clearTimeout(qt); qt = setTimeout(refilter, 400); };
      document.getElementById('plAll').onchange = (e) => box.querySelectorAll('.pl-sel').forEach((x) => { x.checked = e.target.checked; });
      const bulk = (on) => (e) => withBusy(e.currentTarget, async () => {
        const codes = [...box.querySelectorAll('.pl-sel:checked')].map((x) => x.value);
        if (!codes.length) return toast('Chọn câu trước (ô vuông đầu mỗi câu)', 'err');
        try { const t = await api('adminPracticeToggle', { maKho: codes, bat: on ? 'CO' : 'KHONG' }); toast(`Đã ${on ? 'bật' : 'tắt'} ${t.n} câu`, 'ok'); if (here()) load(); } catch (err) { toast(err.message, 'err'); }
      });
      document.getElementById('plOn').onclick = bulk(true);
      document.getElementById('plOff').onclick = bulk(false);
    };
    $app.onclick = async (ev) => {
      const pg = ev.target.closest('[data-page]');
      if (pg && !pg.disabled) { page = +pg.dataset.page; load(); window.scrollTo(0, 0); return; }
      const tg = ev.target.closest('[data-toggle]');
      if (tg) withBusy(tg, async () => {
        try { await api('adminPracticeToggle', { maKho: [tg.dataset.toggle], bat: tg.dataset.to }); if (here()) load(); } catch (err) { toast(err.message, 'err'); }
      });
    };
    load();
  }

  /** Liên kết mở đúng hàng của Sheet kho (Pha 8): link của máy chủ + "&range=A<hàng>". */
  function sheetLink(link, hang) {
    if (!link || !hang) return '';
    return link + (link.indexOf('#') >= 0 ? '&' : '#') + 'range=A' + hang;
  }

  /**
   * Khung "Xem đầy đủ" một câu kho (Ngân hàng, Soát câu). Câu bị web loại (máy chủ có Soát câu) đọc nguyên hàng kho.
   * Có dòng "Hàng N trong Sheet kho" và nút "Mở trong Sheet kho" khi máy chủ trả số hàng và đường dẫn kho.
   */
  async function bankViewFull(ma, o) {
    o = o || {};
    const here = o.here || (() => true);
    try {
      const body = { maKho: [ma] };
      if (App.has('review')) body.caLoi = true;
      const r = await api('adminBankToQuestions', body);
      if (!here()) return;
      const q = r.questions[0];
      const bad = (r.caLoi || [])[0];
      const x = q || bad;
      if (!x) { toast((r.canhBao || [])[0] || 'Không đọc được câu này.', 'err'); return; }
      const hang = (r.hang || {})[ma] || (bad && bad.hang) || 0;
      const lk = sheetLink(o.link, hang);
      const rowLine = hang ? `<div class="small" id="bkRow" style="margin-bottom:8px">Hàng <b>${hang}</b> trong Sheet kho${lk ? ` · <a class="btn btn-sm" id="bkOpenSheet" target="_blank" rel="noopener" href="${esc(lk)}">Mở trong Sheet kho ↗</a>` : ''}</div>` : '';
      const pv = q ? bankPreviewHtml(q) : bankBadPreviewHtml(bad);
      modal(`<h2>${esc(ma)}</h2><div class="muted small" style="margin-bottom:6px">${esc(x.chuong)} · ${esc(x.bai)} · ${App.LEVELS[x.mucDo] || ''}${q && q.mucDoY ? ' · ' + esc(q.mucDoY) : ''}</div>
        ${rowLine}
        ${bad ? `<div class="notice warn small" style="margin-bottom:8px">Câu bị web loại: <b>${esc(bad.lyDo)}</b>. Sửa trong Sheet kho rồi bấm "↻ Đọc lại kho".</div>` : ''}
        <div class="preview" id="bkPreview">${pv}</div>
        ${(r.canhBao || []).map((c) => `<div class="notice warn small">${esc(c)}</div>`).join('')}
        <div class="modal-actions"><button class="btn" data-close="">Đóng</button></div>`, { wide: true, onOpen(mm) { math(mm); } });
    } catch (err) { if (here()) toast(err.message, 'err'); }
  }

  /** Xem trước nguyên hàng kho của câu bị loại (đáp án gốc như ô trong kho). */
  function bankBadPreviewHtml(b) {
    const ds = b.phan === 2;
    let h = `<div>${rich(b.noiDung) || '<i class="muted">(nội dung trống)</i>'}</div>`;
    if (b.phan !== 3) h += ['A', 'B', 'C', 'D'].map((k, j) => `<div><b>${ds ? 'abcd'[j] + ')' : k + '.'}</b> ${b[k] ? rich(b[k]) : '<i class="muted">(trống)</i>'}</div>`).join('');
    h += `<div style="margin-top:8px"><b>Đáp án trong kho:</b> ${b.dapAnGoc ? esc(b.dapAnGoc) : '<i class="muted">(trống)</i>'}</div>`;
    if (b.hinhVe) h += `<div class="small muted">Hình vẽ: ${esc(b.hinhVe)}</div>`;
    if (b.ghiChuPL) h += `<div class="small"><b>Ghi chú phân loại:</b> ${esc(b.ghiChuPL)}</div>`;
    if (b.loiGiai) h += `<div class="solution">${rich(b.loiGiai)}</div>`;
    return h;
  }

  /* ================= SOÁT CÂU (Pha 8) — docs/spec/pha-8-soat-cau.md ================= */
  const RV_KEY = 'ld_review_filter', RV_DEM_KEY = 'ld_review_dem';
  const RV_NHOM = [
    ['LOAI', 'Bị web loại'], ['TRUNG', 'Nghi trùng'], ['KQ', 'Kết quả bất thường'], ['GHI_CHU', 'Ghi chú cần kiểm tra'], ['BAO_LOI', 'Học sinh báo lỗi']
  ];
  const RV_TEN = Object.fromEntries(RV_NHOM);
  const RV_TT = { DA_SOAT: ['Đã soát', 'badge-good'], CAN_SUA: ['Cần sửa', 'badge-warn'], DOI_SAU_SOAT: ['Đã đổi sau khi soát', 'badge-exam'] };

  /** Nhãn tab "Soát câu (N)": ẩn khi máy chủ chưa có tính năng; số lấy từ lần mở tab gần nhất trong phiên. */
  function reviewNavLabel(dem) {
    const a = document.getElementById('navReview');
    if (!a) return;
    a.classList.toggle('hidden', !App.has('review'));
    if (dem) sess.set(RV_DEM_KEY, dem);
    const d = dem || sess.get(RV_DEM_KEY, null);
    const n = d ? Object.keys(d).reduce((s, k) => s + (typeof d[k] === 'number' ? d[k] : 0), 0) : null;
    a.textContent = n == null ? 'Soát câu' : `Soát câu (${n})`;
  }

  async function viewReview() {
    $app.onclick = null;
    const view = App.currentView();
    const here = () => App.viewIs(view);
    if (!App.has('review')) {
      const p = store.get('ld_pub', null);
      $app.innerHTML = `<h1>Soát câu</h1><div class="notice warn" id="reviewNeedUpdate">Soát câu cần máy chủ mới (Code.gs 1.10.0). Máy chủ đang chạy phiên bản ${esc((p && p.version) || 'cũ')}. <b>Cần cập nhật máy chủ (bước phát hành).</b> Các mục khác vẫn dùng bình thường.</div>`;
      return;
    }
    const f = Object.assign({ nhom: 'LOAI', lop: '', chuong: '', hienDaSoat: false }, sess.get(RV_KEY, {}));
    if (!RV_TEN[f.nhom]) f.nhom = 'LOAI';
    let trang = 1, last = null, seq = 0;
    $app.innerHTML = `<div class="card-title"><h1 style="margin:0">Soát câu</h1>
        <div class="row"><button class="btn" id="rvReload" title="Đọc lại file kho (sau khi sửa kho)">↻ Đọc lại kho</button></div></div>
      <div class="muted small" style="margin-bottom:10px">Danh sách câu nên xem lại, lập tự động từ kho và kết quả làm bài. Sửa câu trong Sheet kho (nút "Mở trong Sheet kho"), rồi bấm "↻ Đọc lại kho".
        Đánh dấu <b>Đã soát</b> thì câu ẩn đi; nội dung câu trong kho đổi sau khi soát thì câu hiện lại.</div>
      <div class="rv-chips" id="rvChips" role="tablist"></div>
      <div class="card rv-filter"><div class="row">
        <select id="rvLop" aria-label="Lớp"><option value="">Mọi lớp</option></select>
        <select id="rvChuong" aria-label="Chương"><option value="">Mọi chương</option></select>
        <label class="chk"><input type="checkbox" id="rvAll" ${f.hienDaSoat ? 'checked' : ''}> Hiện cả câu đã soát</label></div></div>
      <div id="rvBody">${loadingHtml('Đang lập danh sách…')}</div>`;
    const drawChips = (dem) => {
      document.getElementById('rvChips').innerHTML = RV_NHOM.map(([k, ten]) => `<button class="rv-chip ${k === f.nhom ? 'active' : ''}" role="tab" data-nhom="${k}" aria-selected="${k === f.nhom}">${esc(ten)} <b>${dem && typeof dem[k] === 'number' ? dem[k] : (k === 'GHI_CHU' ? '?' : '…')}</b></button>`).join('');
    };
    const drawFilters = (cay) => {
      const lops = [...new Set(cay.map((x) => x.lop).filter(String))];
      const chs = [...new Set(cay.filter((x) => !f.lop || x.lop === f.lop).map((x) => x.chuong).filter(String))];
      if (f.chuong && chs.indexOf(f.chuong) < 0) f.chuong = '';
      document.getElementById('rvLop').innerHTML = '<option value="">Mọi lớp</option>' + lops.map((l) => `<option ${l === f.lop ? 'selected' : ''}>${esc(l)}</option>`).join('');
      document.getElementById('rvChuong').innerHTML = '<option value="">Mọi chương</option>' + chs.map((c) => `<option ${c === f.chuong ? 'selected' : ''}>${esc(c)}</option>`).join('');
    };
    drawChips(sess.get(RV_DEM_KEY, null));
    const load = async () => {
      const my = ++seq;
      sess.set(RV_KEY, f);
      const box = document.getElementById('rvBody');
      if (!box) return;
      box.innerHTML = loadingHtml(f.nhom === 'GHI_CHU' ? 'Đang đọc lời giải và ghi chú trong kho…' : 'Đang lập danh sách…');
      try {
        let r, cursor;
        for (let lot = 0; lot < 100; lot++) {
          r = await api('adminReviewList', { nhom: f.nhom, lop: f.lop, chuong: f.chuong, hienDaSoat: f.hienDaSoat, trang, cursor });
          if (my !== seq || !here()) return;
          if (r.tiepTuc == null) break;
          cursor = r.tiepTuc;
          const t = r.tienDo || { xong: 0, tong: 0 };
          box.innerHTML = `<div class="card"><p id="rvProg">Đang đọc lời giải và ghi chú trong kho: ${t.xong}/${t.tong} hàng…</p><div class="progress"><i style="width:${t.tong ? Math.max(5, Math.round(t.xong / t.tong * 100)) : 5}%"></i></div></div>`;
        }
        last = r;
        drawChips(r.dem);
        reviewNavLabel(r.dem);
        drawFilters(r.cay || []);
        renderList(r);
      } catch (e) { if (my === seq && here() && document.getElementById('rvBody')) box.innerHTML = errorBox(e); }
    };
    const stBadge = (tt, it) => (RV_TT[tt] ? `<span class="badge ${RV_TT[tt][1]}" data-tt="${tt}" title="${esc([it && it.nguoi, it && it.capNhat].filter(Boolean).join(' · '))}">${RV_TT[tt][0]}</span>` : '');
    // Vòng 2: câu đã bị xóa (R-1), hàng thiếu mã (R-3), mã trùng (R-4) — không có "Xem đầy đủ"
    const daXoa = (it) => (it && it.go ? 'Câu đã bị xóa khỏi đề (hoặc đề đã xóa)' : it && it.khongCo ? 'Câu đã bị xóa khỏi kho (mã không còn)' : '');
    const khongXem = (it) => !!(it && (it.go || it.khongCo || (it.chiTiet && (it.chiTiet.thieuMa || it.chiTiet.trungMa))));
    const qLine = (ma, hang, tom, tt, it) => `<div class="rv-q"><div class="small"><b>${ma ? esc(ma) : '<span class="muted">(chưa có mã câu)</span>'}</b>${hang ? ` · Hàng ${hang}` : ''} ${stBadge(tt, it)}
        ${daXoa(it) ? `<span class="badge badge-warn" data-daxoa="1">${daXoa(it)}</span>` : ''}</div>
      <div class="bank-tom">${tom ? rich(tom) + (tom.length >= 160 ? ' …' : '') : `<i class="muted">${daXoa(it) ? '(không còn nội dung để xem)' : '(không có nội dung)'}</i>`}</div>
      <div class="row rv-btns">${it && it.examId ? `<a class="btn btn-sm" href="#/de-thi/sua/${encodeURIComponent(it.examId)}">Mở đề ${esc(it.tieuDe || '')}</a>` : (hang && !khongXem(it) ? `<button class="btn btn-sm" data-rvview="${esc(ma)}">Xem đầy đủ</button>` : '')}
        ${sheetLink(last && last.link, hang) ? `<a class="btn btn-sm" target="_blank" rel="noopener" data-rvsheet="${esc(ma)}" href="${esc(sheetLink(last.link, hang))}">Mở trong Sheet kho ↗</a>` : ''}</div></div>`;
    const renderList = (r) => {
      const box = document.getElementById('rvBody');
      if (!box) return;
      const note = (it) => (it.trangThai === 'CAN_SUA' && it.ghiChu ? `<div class="notice small rv-note">Ghi chú: ${esc(it.ghiChu)}</div>` : '');
      const card = (it) => {
        const mas = it.nhom === 'TRUNG' ? [it.ma, it.chiTiet.ma2] : [it.ma];
        const data = esc(JSON.stringify(mas));
        let extra = '';
        if (it.nhom === 'BAO_LOI' && (it.chiTiet.ghiChu || []).length) {
          extra = `<div class="small rv-notes">${it.chiTiet.ghiChu.map((g) => `<div>“${esc(g)}”</div>`).join('')}</div>`;
        }
        const body = it.nhom === 'TRUNG'
          ? `<div class="rv-pair">${qLine(it.ma, it.hang, it.tom, it.chiTiet.trangThai1, it)}${qLine(it.chiTiet.ma2, it.chiTiet.hang2, it.chiTiet.tom2, it.chiTiet.trangThai2)}</div>`
          : qLine(it.ma, it.hang, it.tom, '', it);
        return `<div class="bank-item rv-card" data-ma="${esc(it.ma)}" data-nhom="${it.nhom}">
          <div class="bank-item-head"><span class="badge badge-primary">${esc(RV_TEN[it.nhom])}</span>${stBadge(it.trangThai, it)}
            ${it.phan && PART_SHORT[it.phan] ? `<span class="badge">${PART_SHORT[it.phan]}</span>` : ''}${it.bai ? `<span class="muted small">${esc(it.bai)}</span>` : ''}</div>
          <div class="rv-reason"><b>${esc(it.lyDo)}</b></div>
          ${body}${extra}${note(it)}
          ${it.chiTiet && (it.chiTiet.thieuMa || it.chiTiet.trungMa) ? `<div class="muted small rv-actions" data-suakho="1">${it.chiTiet.thieuMa ? 'Điền Mã câu' : 'Sửa cho mỗi hàng một Mã câu riêng'} trong Sheet kho, rồi bấm "↻ Đọc lại kho".</div>` : `<div class="row rv-actions">
            <button class="btn btn-sm btn-primary" data-rvmark="DA_SOAT" data-mas="${data}">${mas.length > 1 ? 'Đã soát cả hai' : 'Đã soát'}</button>
            <button class="btn btn-sm" data-rvmark="CAN_SUA" data-mas="${data}">Cần sửa…</button>
            ${it.trangThai && it.trangThai !== 'DOI_SAU_SOAT' ? `<button class="btn btn-sm" data-rvmark="" data-mas="${data}">Bỏ dấu</button>` : ''}</div>`}</div>`;
      };
      const pages = r.soTrang || 1;
      box.innerHTML = `${r.canhBao ? `<div class="notice warn small" style="margin-bottom:8px">${esc(r.canhBao)}</div>` : ''}
        ${r.nhom === 'TRUNG' && r.trungDu ? `<div class="notice small" style="margin-bottom:8px">Kho có rất nhiều cặp giống nhau: chỉ hiện ${r.trungDu} cặp giống nhất trong số các cặp tìm được.</div>` : ''}
        ${r.nhom === 'GHI_CHU' && r.tuKhoa ? `<div class="muted small" style="margin-bottom:8px">Cụm đang tìm: ${r.tuKhoa.map((k) => `<code>${esc(k)}</code>`).join(' · ')} (sửa ở trang tính CaiDat → TU_KHOA_CAN_SOAT, rồi bấm "↻ Đọc lại kho").</div>` : ''}
        <div class="muted small" id="rvCount" style="margin:4px 0 8px">${r.tong} ${r.nhom === 'TRUNG' ? 'cặp' : 'câu'} · ${esc(RV_TEN[r.nhom])} · kho đọc lúc ${esc(r.docLuc || '')}</div>
        ${r.items.length ? r.items.map(card).join('') : `<div class="card empty" id="rvEmpty">Không có câu cần soát trong nhóm này${f.hienDaSoat ? '' : ' (câu đã soát đang ẩn)'}.</div>`}
        ${pages > 1 ? `<div class="row pager" style="justify-content:center;margin:12px 0"><button class="btn btn-sm" data-rvpage="${trang - 1}" ${trang <= 1 ? 'disabled' : ''}>← Trước</button>
          <span class="small">Trang ${trang}/${pages}</span><button class="btn btn-sm" data-rvpage="${trang + 1}" ${trang >= pages ? 'disabled' : ''}>Sau →</button></div>` : ''}`;
      math(box);
    };
    const mark = async (btn) => {
      const mas = JSON.parse(btn.dataset.mas || '[]');
      const tt = btn.dataset.rvmark;
      let ghiChu = '';
      if (tt === 'CAN_SUA') {
        const v = await modal(`<h2>Cần sửa: ${esc(mas.join(' và '))}</h2>
          <div class="field"><label for="rvNote">Ghi chú (sửa gì, tối đa 500 ký tự)</label><textarea id="rvNote" rows="3" maxlength="500"></textarea></div>
          <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="rvNoteOk">Lưu</button></div>`, {
          onOpen(mm, close) {
            const t = mm.querySelector('#rvNote'); t.focus();
            mm.querySelector('#rvNoteOk').onclick = () => close({ note: t.value });
          }
        });
        if (!v || !here()) return;
        ghiChu = v.note;
      }
      await withBusy(btn, async () => {
        try {
          await api('adminReviewMark', { ma: mas, trangThai: tt, ghiChu });
          if (!here()) return;
          toast(tt === 'DA_SOAT' ? 'Đã đánh dấu đã soát' : tt === 'CAN_SUA' ? 'Đã ghi "Cần sửa"' : 'Đã bỏ dấu', 'ok');
        } catch (err) { if (here()) toast(err.message, 'err'); }
      });
      if (here()) load();
    };
    $app.onclick = (ev) => {
      const ch = ev.target.closest('[data-nhom]');
      if (ch && ch.classList.contains('rv-chip')) { f.nhom = ch.dataset.nhom; trang = 1; drawChips(last && last.dem); load(); return; }
      const pg = ev.target.closest('[data-rvpage]');
      if (pg && !pg.disabled) { trang = +pg.dataset.rvpage; load(); window.scrollTo(0, 0); return; }
      const v = ev.target.closest('[data-rvview]');
      if (v) { withBusy(v, () => bankViewFull(v.dataset.rvview, { link: last && last.link, here })); return; }
      const mk = ev.target.closest('[data-rvmark]');
      if (mk) mark(mk);
    };
    document.getElementById('rvLop').onchange = (e) => { f.lop = e.target.value; f.chuong = ''; trang = 1; load(); };
    document.getElementById('rvChuong').onchange = (e) => { f.chuong = e.target.value; trang = 1; load(); };
    document.getElementById('rvAll').onchange = (e) => { f.hienDaSoat = e.target.checked; trang = 1; load(); };
    document.getElementById('rvReload').onclick = (e) => withBusy(e.currentTarget, async () => {
      try {
        bankMeta = await api('adminBankMeta', { refresh: true });
        if (!here()) return;
        toast('Đã đọc lại kho', 'ok');
        load();
      } catch (err) { if (here()) toast(err.message, 'err'); }
    });
    load();
  }

  function bankPreviewHtml(q) {
    let h = `<div>${rich(q.noiDung)}</div>${q.hinhAnh ? `<img class="q-img" src="${esc(q.hinhAnh)}" alt="">` : ''}`;
    if (q.loai !== 'TL') h += ['A', 'B', 'C', 'D'].map((k, j) => `<div><b>${q.loai === 'DS' ? 'abcd'[j] + ')' : k + '.'}</b> ${rich(q[k])}</div>`).join('');
    h += `<div style="margin-top:8px"><b>Đáp án:</b> ${esc(q.dapAn)}</div>`;
    if (q.loiGiai) h += `<div class="solution">${rich(q.loiGiai)}</div>`;
    return h;
  }

  /** Lấy câu đầy đủ của giỏ (chép hình theo lô, tự gọi tiếp), rồi mở trình soạn đề với các câu đã nạp (chưa lưu). */
  async function makeExamFromCart() {
    const c = cartGet();
    if (!c.items.length) return;
    const view = App.currentView();
    let closeProg = null;
    modal(`<h2>Đang lấy câu từ kho…</h2><p id="bkProg">Đang đọc ${c.items.length} câu…</p><div class="progress" style="margin-top:8px"><i id="bkProgBar" style="width:5%"></i></div>`,
      { sticky: true, onOpen(m, close) { closeProg = close; } });
    try {
      const codes = c.items.map((x) => x.maKho);
      let cursor, r, canhBao = [], thieuHinh = [];
      for (let lot = 0; lot < 200; lot++) {
        r = await api('adminBankToQuestions', { maKho: codes, cursor });
        canhBao = canhBao.concat(r.canhBao || []);
        thieuHinh = thieuHinh.concat(r.thieuHinh || []);
        const t = r.tienDo || { xong: 0, tong: 0 };
        const el = document.getElementById('bkProg');
        if (el) el.textContent = t.tong ? `Đã chép ${t.xong}/${t.tong} hình…` : 'Xong.';
        const bar = document.getElementById('bkProgBar');
        if (bar) bar.style.width = (t.tong ? Math.max(5, Math.round(t.xong / t.tong * 100)) : 100) + '%';
        if (r.tiepTuc == null) break;
        cursor = r.tiepTuc;
      }
      const qs = r.questions.map((q, i) => ({ q, i })).sort((a, b) => (a.q.phan - b.q.phan) || (a.i - b.i)).map((x) => x.q);
      if (closeProg) closeProg();
      if (!App.viewIs(view)) return; // đã rời tab Ngân hàng (vd nút Quay lại): không tự mở trình soạn
      const miss = new Set(thieuHinh);
      qs.forEach((q) => { if (miss.has(q.maKho)) q.thieuHinh = true; });
      draftFromBank = { questions: qs, canhBao: [...new Set(canhBao)], tieuDe: c.tieuDe || '' };
      location.hash = '#/de-thi/moi';
    } catch (err) {
      if (closeProg) closeProg();
      if (App.viewIs(view)) toast(err.message, 'err');
    }
  }

  /* ================= HỌC SINH ================= */
  async function getStudents(force) {
    if (!studentsCache || force) studentsCache = await api('adminListStudents');
    return studentsCache;
  }

  /* ================= Pha 15: loại đề, biệt danh — docs/spec/pha-15-loai-de-biet-danh.md §5 ================= */
  const LD = { KIEM_TRA: ['kt', '📋', 'Kiểm tra', 'Đánh giá năng lực. Bảng xếp hạng hiện <b>tên thật</b>, chỉ 10 bạn đầu và vị trí của em, hiện sau giờ đóng đề (không đặt giờ đóng thì hiện ngay).'],
    THI_DUA: ['td', '🏆', 'Thi đua', 'Mở cho <b>mọi lớp</b> khi để trống ô "Dành cho lớp" (ghi lớp thì chỉ các lớp đó). Xếp hạng chung, hiện <b>biệt danh</b>, không hiện lớp.'],
    LUYEN_TAP: ['lt', '📝', 'Luyện tập', 'Làm để ôn. Bảng xếp hạng hiện <b>biệt danh</b>.'] };
  const ldPill = (k) => { const x = LD[k] || LD.KIEM_TRA; return `<span class="gm-ld-loai ${x[0]}">${x[1]} ${x[2]}</span>`; };
  function ldPickHtml(v) {
    v = LD[v] ? v : 'KIEM_TRA';
    return `<div class="field" style="grid-column:1/-1"><span class="lbl" id="eLoaiL" style="font-weight:600">Loại đề</span><div class="gm-ld-pick" role="radiogroup" aria-labelledby="eLoaiL" id="eLoai">
      ${Object.keys(LD).map((k) => `<label class="${k === v ? 'on' : ''}"><input type="radio" name="eLoai" value="${k}" ${k === v ? 'checked' : ''}
        onchange="this.closest('.gm-ld-pick').querySelectorAll('label').forEach((l) => l.classList.toggle('on', l.contains(this)))"><div><b>${LD[k][1]} ${LD[k][2]}</b><small>${LD[k][3]}</small></div></label>`).join('')}</div>
      <span class="hint">Đề có từ trước tự là <b>Kiểm tra</b>. XP, Sổ tay, nhận xét giống nhau ở cả 3 loại. Thầy luôn thấy tên thật ở tab Kết quả.</span></div>`;
  }
  const bdHom = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }); // ngày theo giờ VN như máy chủ
  function bdCell(s) {
    const note = !s.bietDanh ? 'chưa chọn' : s.bietDanhDoi === bdHom() ? 'đổi hôm nay' : '';
    return `<span class="nowrap">${s.bietDanh ? esc(s.bietDanhTen) : `<span class="muted">(máy đặt: ${esc(s.bietDanhTen)})</span>`}</span>
      ${note ? `<span class="muted small">${note}</span>` : ''}${s.bietDanhKhoa ? ' <span class="badge" title="Em không tự đổi được">🔒 khóa</span>' : ''}
      <button class="btn btn-sm" data-bdsua="${esc(s.id)}" aria-label="Sửa biệt danh của ${esc(s.hoTen)}">Sửa</button>`;
  }
  function bdDialog(s, redraw) {
    if (!s) return;
    modal(`<h2>Biệt danh của ${esc(s.hoTen)}</h2>
      <div class="field"><label for="bdTen">Biệt danh</label><input id="bdTen" maxlength="20" value="${esc(s.bietDanh || '')}" placeholder="${esc(s.bietDanhTen)}">
        <span class="hint">3–20 ký tự. Để trống = dùng biệt danh máy đặt (<b>${esc(s.bietDanhTen)}</b>). Thầy sửa không tính vào lượt đổi của em.</span></div>
      <label class="row small" style="gap:8px"><input type="checkbox" id="bdKhoa" style="width:auto;min-height:0" ${s.bietDanhKhoa ? 'checked' : ''}> Khóa: em không tự đổi biệt danh nữa</label>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="bdLuu">Lưu</button></div>`, {
      onOpen(m, close) {
        const inp = m.querySelector('#bdTen'); inp.focus();
        m.querySelector('#bdLuu').onclick = (e) => withBusy(e.currentTarget, async () => {
          try {
            const body = { id: s.id, khoa: m.querySelector('#bdKhoa').checked };
            const ten = inp.value.trim().replace(/\s+/g, ' ');
            if (ten !== (s.bietDanh || '')) body.ten = ten; // chỉ bấm Khóa thì không gửi tên (khóa được cả biệt danh không còn qua luật, soát S-7)
            const r = await api('adminBietDanhSua', body);
            Object.assign(s, { bietDanh: r.bietDanh, bietDanhTen: r.bietDanhTen, bietDanhKhoa: r.bietDanhKhoa });
            close('ok'); toast('Đã lưu biệt danh: ' + r.bietDanhTen, 'ok'); redraw();
          } catch (err) { toast(err.message, 'err'); }
        });
      }
    });
  }
  async function viewStudents() {
    $app.onclick = null;
    $app.innerHTML = loadingHtml();
    try {
      const sts = await getStudents(true);
      const classes = [...new Set(sts.map((s) => s.lop))].sort((a, b) => a.localeCompare(b, 'vi'));
      const f = store.get('ld_st_filter', { lop: '', q: '' });
      $app.innerHTML = `<div class="card-title"><h1 style="margin:0">Học sinh <span class="muted">(${sts.length})</span></h1>
        <div class="row"><button class="btn btn-primary" id="btnAdd">+ Thêm học sinh</button><button class="btn" id="btnBulk">⇪ Nhập danh sách</button><button class="btn" id="btnPrint">🖨 In phiếu đăng nhập</button></div></div>
        ${nhaSeg('ds')}<div class="row" style="margin-bottom:12px"><select id="fLop" style="width:auto"><option value="">Tất cả lớp</option>${classes.map((c) => `<option ${c === f.lop ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          <input id="fQ" placeholder="Tìm theo tên…" value="${esc(f.q)}" style="max-width:280px"></div>
        <div id="stTable"></div>`;
      const bdCo = App.has('loaiDe') && sts.length && 'bietDanhTen' in sts[0]; // Pha 15
      const draw = () => {
        const lop = document.getElementById('fLop').value, q = document.getElementById('fQ').value.trim().toLowerCase();
        store.set('ld_st_filter', { lop, q });
        const rows = sts.filter((s) => (!lop || s.lop === lop) && (!q || s.hoTen.toLowerCase().includes(q)))
          .sort((a, b) => a.lop.localeCompare(b.lop, 'vi') || lastName(a.hoTen).localeCompare(lastName(b.hoTen), 'vi'));
        document.getElementById('stTable').innerHTML = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Mã</th><th>Họ tên</th><th>Lớp</th><th>Ngày sinh</th><th>PIN</th><th>Google</th>${bdCo ? '<th>Biệt danh</th>' : ''}<th class="num">Số bài</th><th class="num">Điểm TB</th><th></th></tr></thead><tbody>
          ${rows.map((s) => `<tr${s.trangThai === 'KHOA' ? ' style="opacity:.55"' : ''}><td class="small">${esc(s.id)}</td><td><b>${esc(s.hoTen)}</b>${s.trangThai === 'KHOA' ? ' <span class="badge badge-bad">Đã khóa</span>' : ''}</td>
            <td>${esc(s.lop)}</td><td>${esc(s.ngaySinh)}</td><td><code>${esc(s.pin)}</code>${s.pinRieng ? ' <span class="badge">riêng</span>' : ''}</td>
            <td class="small">${esc(s.email || '')}</td>${bdCo ? `<td>${bdCell(s)}</td>` : ''}<td class="num">${s.soBai}</td><td class="num">${s.diemTB == null ? '—' : fmtNum(s.diemTB)}</td>
            <td class="nowrap"><button class="btn btn-sm" data-edit="${esc(s.id)}">Sửa</button><a class="btn btn-sm" href="#/ket-qua" data-res="${esc(s.id)}">Bài làm</a></td></tr>`).join('')}
          </tbody></table></div>` : '<div class="card empty">Không có học sinh phù hợp.</div>';
      };
      draw();
      document.getElementById('fLop').onchange = draw;
      document.getElementById('fQ').oninput = draw;
      document.getElementById('btnAdd').onclick = () => studentDialog(null);
      document.getElementById('btnBulk').onclick = bulkDialog;
      document.getElementById('btnPrint').onclick = () => printCards(sts.filter((s) => s.trangThai !== 'KHOA' && (!document.getElementById('fLop').value || s.lop === document.getElementById('fLop').value)));
      $app.onclick = (e) => {
        const ed = e.target.closest('[data-edit]');
        if (ed) studentDialog(sts.find((s) => s.id === ed.dataset.edit));
        const bd = e.target.closest('[data-bdsua]');
        if (bd) bdDialog(sts.find((s) => s.id === bd.dataset.bdsua), draw);
        const rs = e.target.closest('[data-res]');
        if (rs) store.set('ld_res_filter', { examId: '', lop: '', studentId: rs.dataset.res });
      };
    } catch (e) { $app.innerHTML = errorBox(e); }
  }
  /* ================= NƯỚC RÚT (Pha 18) — docs/spec/pha-18-nuoc-rut.md §9, mẫu docs/spec/mau/pha-18.html màn 7–9 ================= */
  const NR_TT = { NUOC_RUT: ['đang nước rút', 'hieu'], CHUA: ['chưa tới', ''], DA_THI: ['đã thi', ''], TAT: ['đã tắt', 'chua'] };
  /** Khung "Kỳ thi" ở Cài đặt: danh sách, thêm / sửa / xóa, cảnh báo kho thiếu câu cho đề thi thử. */
  async function nrKyLoad() {
    const box = document.getElementById('nrKyBody');
    if (!box) return;
    let d;
    try { d = await api('adminKyThi', {}); } catch (e) { box.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
    if (!box.isConnected) return;
    const canh = (k) => (k.canhBao || []).map((c) => {
      const kho = `Kho luyện tập khối ${c.khoi}: Phần I ${c.con.TN}, Phần II ${c.con.DS}, Phần III ${c.con.TL} câu chưa dùng cho đề thi thử`;
      if (!c.soChuong) return `<div class="notice warn small" style="margin-top:6px">⚠️ Khối ${c.khoi}: kho luyện tập chưa có câu nào của khối này — chưa ghép được đề thi thử. Thầy đưa câu vào luyện tập ở tab Ngân hàng.</div>`;
      if (!c.thieu.length) return `<div class="muted small" style="margin-top:4px">✓ ${kho}: đủ ${c.deCan} đề còn lại (mỗi đề 18/4/6 câu).</div>`;
      return `<div class="notice warn small" style="margin-top:6px">⚠️ ${kho}. Còn cần <b>${c.deCan} đề</b> thi thử: ${c.thieu.map((t) => `${esc(t.phan)} chỉ đủ <b>${t.deDu} đề</b> (cần ${t.can} câu)`).join('; ')}. Đề tuần thiếu vẫn phát, ghi rõ phần thiếu. Thầy thêm câu vào luyện tập ở tab Ngân hàng.</div>`;
    }).join('');
    box.innerHTML = `${!d.bat ? '<div class="notice small">Chế độ nước rút đang tắt (CHO_NUOC_RUT ở khung Chung). Thầy vẫn khai kỳ thi trước được.</div>' : ''}
      ${d.bat && !d.thanhTich ? '<div class="notice small">Cần bật <b>Thành tích</b> thì học sinh mới thấy thẻ Nước rút.</div>' : ''}
      ${d.bat && !d.luyenTap ? '<div class="notice small">Luyện tập đang tắt: học sinh thấy lộ trình nhưng chưa làm được đề thi thử, đề nhanh.</div>' : ''}
      ${d.ds.length ? `<div class="table-wrap"><table class="gm-tbl" id="nrKyTbl"><thead><tr><th>Kỳ thi</th><th>Ngày</th><th>Lớp / khối</th><th class="n">Nước rút</th><th></th></tr></thead><tbody>
        ${d.ds.map((k) => `<tr data-ky="${esc(k.id)}"><td><b>${esc(k.ten)}</b> <span class="gm-hd-tag ${NR_TT[k.trangThai][1]}">${NR_TT[k.trangThai][0]}${k.trangThai === 'NUOC_RUT' || k.trangThai === 'CHUA' ? ' · còn ' + k.conNgay + ' ngày' : ''}</span>${canh(k)}</td>
          <td class="nowrap">${esc(k.ngay)}</td><td>${/^\d+$/.test(k.lop) ? 'khối ' + esc(k.lop) : esc(k.lop)}</td><td class="n">${k.soNgayDung} ngày${k.soNgay ? '' : ' <span class="muted small">(mặc định)</span>'}</td>
          <td class="nowrap"><button class="btn btn-sm" data-kysua="${esc(k.id)}">Sửa</button> <button class="btn btn-sm" data-kyxoa="${esc(k.id)}">Xóa</button></td></tr>`).join('')}</tbody></table></div>`
        : '<p class="muted">Chưa khai kỳ thi nào. Chưa có kỳ thi thì web chạy như cũ.</p>'}
      <div class="muted small" style="margin-top:6px">Lớp áp dụng: ghi khối (12) hoặc lớp (12A1, 12A2). Một lớp có nhiều kỳ thì theo kỳ gần nhất. Mỗi tuần máy ghép một đề thi thử 18/4/6 câu cho cả khối, từ kho luyện tập (không lặp câu các tuần). Xem điểm ở <a href="#/hoc-sinh/nuoc-rut">Học sinh → Nước rút</a>.</div>`;
    box.onclick = async (e) => {
      const s = e.target.closest('[data-kysua]'), x = e.target.closest('[data-kyxoa]');
      if (s) nrKyDialog(d.ds.find((k) => k.id === s.dataset.kysua));
      if (x) {
        const k = d.ds.find((y) => y.id === x.dataset.kyxoa);
        if (!(await confirmBox('Xóa kỳ thi?', `Xóa "${esc(k.ten)}". Đề thi thử và bài các em đã làm vẫn giữ trong Sheet.`, 'Xóa', true))) return;
        try { await api('adminKyThi', { op: 'xoa', id: k.id }); toast('Đã xóa kỳ thi', 'ok'); nrKyLoad(); } catch (err) { toast(err.message, 'err'); }
      }
    };
    document.getElementById('nrKyThem').onclick = () => nrKyDialog(null);
  }
  function nrKyDialog(k) {
    return modal(`<h2>${k ? 'Sửa kỳ thi' : 'Thêm kỳ thi'}</h2>
      <div class="field"><label for="kyTen">Tên kỳ thi</label><input id="kyTen" maxlength="80" value="${esc(k ? k.ten : '')}" placeholder="VD: Thi tốt nghiệp THPT 2027"></div>
      <div class="form-grid"><div class="field"><label for="kyNgay">Ngày thi</label><input id="kyNgay" value="${esc(k ? k.ngay : '')}" placeholder="25/06/2027" inputmode="numeric"></div>
        <div class="field"><label for="kyLop">Lớp / khối áp dụng</label><input id="kyLop" value="${esc(k ? k.lop : '12')}" placeholder="12 hoặc 12A1, 12A2"></div>
        <div class="field"><label for="kySo">Số ngày nước rút</label><input id="kySo" type="number" min="3" max="120" value="${esc(k ? k.soNgay : '')}" placeholder="trống = mặc định"><span class="hint">Trống thì lấy NUOC_RUT_SO_NGAY ở khung Chung.</span></div>
        ${k ? `<div class="field"><label for="kyBat">Trạng thái</label><select id="kyBat"><option value="CO">Bật</option><option value="KHONG" ${k.bat ? '' : 'selected'}>Tắt</option></select></div>` : ''}</div>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="kyLuu">Lưu</button></div>`, {
      onOpen(m, close) {
        m.querySelector('#kyLuu').onclick = (e) => withBusy(e.currentTarget, async () => {
          const ky = { id: k ? k.id : '', ten: m.querySelector('#kyTen').value, ngay: m.querySelector('#kyNgay').value, lop: m.querySelector('#kyLop').value, soNgay: m.querySelector('#kySo').value.trim() };
          if (k) ky.bat = m.querySelector('#kyBat').value !== 'KHONG';
          try { await api('adminKyThi', { op: 'luu', ky }); toast('Đã lưu kỳ thi', 'ok'); close('ok'); nrKyLoad(); } catch (err) { toast(err.message, 'err'); }
        });
      }
    });
  }

  /** Học sinh → Nước rút: theo lớp. */
  async function viewNuocRutGv() {
    $app.onclick = null;
    $app.innerHTML = `<h1>Học sinh</h1>${nhaSeg('nr')}${loadingHtml()}`;
    const my = App.currentView ? App.currentView() : null;
    const load = async (lop) => {
      let d;
      try { d = await api('adminNuocRut', { lop }); } catch (e) { $app.innerHTML = `<h1>Học sinh</h1>${nhaSeg('nr')}${errorBox(e)}`; return; }
      if (my && App.currentView() !== my) return;
      store.set('ld_nr_lop', d.lop);
      draw(d);
    };
    const draw = (d) => {
      const lopSel = `<select id="nrLop" aria-label="Lớp">${d.lopDs.map((x) => `<option value="${esc(x.lop)}" ${x.lop === d.lop ? 'selected' : ''}>${esc(x.lop)}${x.ky ? ` · ${esc(x.ky)} · ${x.con > 0 ? 'còn ' + x.con + ' ngày' : x.con === 0 ? 'hôm nay thi' : 'đã thi'}` : ''}</option>`).join('')}</select>`;
      let body;
      if (!d.ky) {
        body = `<div class="card empty" id="nrGvNone">${d.sapToi ? `Lớp ${esc(d.lop)} chưa vào nước rút. Kỳ gần nhất: <b>${esc(d.sapToi.ten)}</b> (${esc(d.sapToi.ngay)}, còn ${d.sapToi.conNgay} ngày) — nước rút bắt đầu khi còn ${d.sapToi.soNgay} ngày.`
          : `Lớp ${esc(d.lop)} chưa có kỳ thi nào. Thầy khai kỳ thi ở <a href="#/cai-dat">Cài đặt → Kỳ thi</a>.`}</div>`;
      } else {
        const de = d.deTuan, nay = d.deNay, cu = nay && nay.so > 1 ? de[nay.so - 2] : null, mi = nay ? de[nay.so - 1] : null;
        const so = mi && cu && mi.tb != null && cu.tb != null ? +(mi.tb - cu.tb).toFixed(2) : null;
        const cols = de.length ? `<div class="gm-nr-cols" style="height:130px" role="img" aria-label="Điểm trung bình theo tuần: ${esc(de.map((x) => 'T' + x.so + ' ' + (x.tb == null ? 'chưa có' : fmtNum(x.tb))).join(', '))}">${de.map((x) => `<div class="c"><b>${x.tb == null ? '—' : fmtNum(x.tb)}</b><i style="height:${x.tb == null ? 2 : Math.max(3, x.tb * 10)}px"></i></div>`).join('')}</div>
          <div class="gm-nr-xl">${de.map((x) => `<span>T${x.so} · ${x.soLam} em</span>`).join('')}</div>` : '<p class="muted small">Chưa có đề thi thử nào (mỗi tuần đề được ghép khi em đầu tiên của khối mở web).</p>';
        const MAU = (tb) => (tb < 50 ? 'do' : tb < 70 ? 'vang' : 'xanh');
        const yeu = d.chuongYeu.length ? `<ul class="gm-nr-map">${d.chuongYeu.map((c) => `<li><span class="gm-nr-dot ${MAU(c.tb)}" aria-hidden="true"></span><div class="t"><b>${esc(c.goc || c.ten)}</b><span>TB lớp ${c.tb}% (${c.coDuLieu} em đã làm câu của chương) · ${c.doEm}/${c.soEm} em đỏ</span></div></li>`).join('')}</ul>` : '<p class="muted small">Chưa có em nào làm câu của khối này.</p>';
        const rows = d.hocSinh.map((h) => {
          const nhan = h.tut2 ? 'tụt 2 tuần liền' : h.chuaLam ? 'chưa làm tuần này' : '';
          const gc = nay && h.ghiChu ? h.ghiChu[nay.so - 1] : '';
          return `<tr data-hs="${esc(h.id)}"><td><b>${esc(h.hoTen)}</b>${gc ? `<div class="small muted" data-nrgc>${esc(gc)}</div>` : ''}${nhan ? `<div class="small" style="color:var(--warn)">${nhan}</div>` : ''}</td><td>${h.lamNay ? '✓' : '—'}</td>
            <td class="nowrap">${h.diem.slice(-3).map((x) => (x == null ? '—' : fmtNum(x))).join(' · ') || '—'}</td><td class="n">${h.chuongDo}</td><td class="n">${nhan ? `<button class="btn btn-sm" data-nrnhac="${esc(h.id)}">Nhắc</button>` : ''}</td></tr>`;
        }).join('');
        body = `<div class="card"><div class="muted small">${esc(d.ky.ten)} · ${esc(d.ky.ngay)} · ${d.ky.conNgay > 0 ? 'còn ' + d.ky.conNgay + ' ngày' : d.ky.conNgay === 0 ? 'hôm nay thi' : 'đã thi'} · nước rút ${d.ky.soNgay} ngày</div>
          <div class="stats gm-nr-st3" style="margin-top:10px"><div class="stat"><b>${nay ? nay.soLam : 0}/${d.siSo}</b><span>Đã làm thi thử${nay ? ' tuần ' + nay.so : ''}</span></div>
            <div class="stat"><b>${mi && mi.tb != null ? fmtNum(mi.tb) : '—'}</b><span>Điểm TB${nay ? ' tuần ' + nay.so : ''}</span></div>
            <div class="stat"><b class="${so == null ? '' : so >= 0 ? 'gm-nr-up' : 'gm-nr-dn'}">${so == null ? '—' : (so >= 0 ? '▲ ' : '▼ ') + fmtNum(Math.abs(so))}</b><span>So tuần trước</span></div></div>
          <div class="gm-hd-sec" style="margin-top:12px"><h3>📈 Điểm trung bình theo tuần</h3>${nay ? `<button class="btn btn-sm" id="nrXemDe" data-id="${esc(nay.id)}">Xem đề tuần ${nay.so}</button>` : ''}</div>${cols}
          <div class="muted small" style="margin-top:6px">Chỉ tính lượt đầu của mỗi em. Học sinh không thấy điểm thi thử của bạn; đề thi thử không vào bảng điểm Kết quả.</div></div>
          <div class="card"><h3>🔴 Chương lớp yếu nhất</h3>${yeu}</div>
          <div class="card"><div class="table-wrap"><table class="gm-tbl" id="nrHsTbl"><thead><tr><th>Học sinh</th><th>Tuần này</th><th>3 tuần gần nhất</th><th class="n" title="Số chương đỏ trên bản đồ chương của em">Chương đỏ</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="muted">Lớp chưa có học sinh.</td></tr>'}</tbody></table></div>
          <div class="muted small" style="margin-top:6px">Em chưa làm đề tuần này hoặc tụt điểm 2 tuần liền xếp lên đầu. Nhắc riêng từng em, không đăng danh sách vào nhóm lớp.</div></div>`;
      }
      $app.innerHTML = `<h1>Học sinh</h1>${nhaSeg('nr')}${!d.bat ? '<div class="notice small">Chế độ nước rút đang tắt (Cài đặt → CHO_NUOC_RUT).</div>' : ''}<div class="card"><div class="gm-st-bar">${lopSel}</div></div>${body}`;
      document.getElementById('nrLop').onchange = (e) => load(e.target.value);
      const xd = document.getElementById('nrXemDe');
      if (xd) xd.onclick = () => nrDeModal(xd.dataset.id, () => load(d.lop));
      $app.onclick = (e) => {
        const b = e.target.closest('[data-nrnhac]');
        if (!b) return;
        const h = d.hocSinh.find((x) => x.id === b.dataset.nrnhac);
        cnNhac([{ id: h.id, hoTen: h.hoTen, lyDo: [] }], true, () => load(d.lop), h.chuaLam
          ? `Tuần này có đề thi thử nước rút, {ten} làm lượt đầu nhé — ${d.phut || 50} phút, cả khối cùng đề.`
          : '{ten} ơi, hai đề thi thử gần đây hơi khó với em. Em mở trang kết quả, ôn 3 bài mất điểm nhiều nhất, chỗ nào vướng thì hỏi thầy nhé.');
      };
    };
    load(store.get('ld_nr_lop', ''));
  }
  /** Xem đề thi thử tuần: danh sách câu theo phần, bỏ câu (trước khi có em làm). */
  async function nrDeModal(id, after) {
    let d;
    try { d = await api('adminThiThuXem', { id, lop: store.get('ld_nr_lop', '') }); } catch (e) { toast(e.message, 'err'); return; }
    if (!d.de) { toast('Chưa có đề thi thử nào.', 'err'); return; }
    const de = d.de, P = ['', 'I', 'II', 'III'];
    const dem = {};
    de.cau.forEach((c) => { dem[c.chuong] = (dem[c.chuong] || 0) + 1; });
    const thieu = Object.keys(de.thieu || {}).filter((k) => de.thieu[k] > 0).map((k) => ({ TN: 'Phần I', DS: 'Phần II', TL: 'Phần III' }[k] + ' thiếu ' + de.thieu[k]));
    let doi = false;
    await modal(`<h2 style="margin-bottom:2px">Đề thi thử tuần ${de.so} — khối ${de.khoi}</h2>
      <div class="muted small">Tuần từ ${esc(de.tuan)} · ghép ${esc(de.taoLuc || '')} · ${de.cau.length} câu${thieu.length ? ' · ' + thieu.join(', ') + ' (kho chưa đủ)' : ''} · <b>${de.soBai} bài đã nộp</b>${de.boDuoc ? ' — thầy còn bỏ câu được' : ''}</div>
      <div style="max-height:58vh;overflow:auto;margin-top:8px"><table class="gm-tbl" id="nrDeTbl"><thead><tr><th>Câu</th><th>Chương · bài · nội dung</th><th>Mức</th>${de.boDuoc ? '<th></th>' : ''}</tr></thead><tbody>
        ${de.cau.map((c) => `<tr><td class="nowrap">${P[c.phan]}.${c.stt}</td><td><b class="small">${esc(c.chuong)}${c.bai ? ' · ' + esc(c.bai) : ''}</b><div class="small muted">${esc(c.noiDung)}${c.con ? '' : ' <i>(câu đã rời luyện tập)</i>'}</div></td><td>${esc(c.mucDo)}</td>
          ${de.boDuoc ? `<td><button class="btn btn-sm" data-nrbo="${esc(c.ma)}">Bỏ câu</button></td>` : ''}</tr>`).join('')}</tbody></table></div>
      <div class="muted small" style="margin-top:6px"><b>Rải chương:</b> ${Object.keys(dem).map((k) => esc(k) + ' ' + dem[k]).join(' · ')}. Bỏ câu: máy thay câu khác cùng phần, cùng chương nếu còn. Khi đã có em làm thì không bỏ được.${de.boCau ? ` Đã bỏ ${de.boCau} câu.` : ''}</div>
      <div class="modal-actions"><button class="btn" data-close="">Đóng</button></div>`, {
      wide: true,
      onOpen(m, close) {
        m.onclick = async (e) => {
          const b = e.target.closest('[data-nrbo]');
          if (!b) return;
          await withBusy(b, async () => {
            try {
              const r = await api('adminThiThuBoCau', { id: de.id, ma: b.dataset.nrbo });
              toast(r.thay ? 'Đã bỏ câu và thay câu khác cùng phần' : 'Đã bỏ câu (kho hết câu để thay)', 'ok');
              doi = true; close('ok'); nrDeModal(de.id, after);
            } catch (err) { toast(err.message, 'err'); }
          });
        };
      }
    });
    if (!doi && after) after();
  }
  /* ================= THỬ THÁCH (Pha 19) — docs/spec/pha-19-thu-thach.md §7, mẫu docs/spec/mau/pha-19.html màn 6–8 ================= */
  const TC_DV = { SUA: 'câu sửa', BAI: 'bài nghiêm túc', NGAY: 'ngày học' };
  const TC_LOAI = [['SUA', 'Sửa câu trong Sổ tay', 'Câu từng sai, làm lại đúng và lên màu (mỗi lần lên màu tính 1), đề khắc phục dùng từ 1/3 thời gian. Giúp lên điểm nhất.'],
    ['BAI', 'Làm bài nghiêm túc', 'Đề thầy giao hoặc đề luyện, đúng từ 1/3 số câu.'], ['NGAY', 'Ngày học', 'Mỗi em mỗi ngày có ít nhất một bài làm nghiêm túc.']];
  const tcVn = (d) => (d ? d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''), tcDm = (d) => (d ? d.slice(8) + '/' + d.slice(5, 7) : '');
  const tcIso = (v) => { const m = String(v).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  const tcCong = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const tcTru = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const tcTh = (th) => `${+th.slice(5)}/${th.slice(0, 4)}`;
  async function viewThuThachGv(p1, p2) {
    $app.onclick = null;
    const dau = `<h1>Học sinh</h1>${nhaSeg('tc')}`, my = App.currentView ? App.currentView() : null;
    $app.innerHTML = dau + loadingHtml();
    let d;
    try { d = await api('adminThuThach', p1 === 'xem' ? { id: p2 } : {}); } catch (e) { $app.innerHTML = dau + errorBox(e); return; }
    if (my && App.currentView() !== my) return;
    if (p1 === 'xem') return tcXem(d);
    if (p1 === 'sua') {
      const cu = d.ds.find((t) => t.id === p2 && t.tt === 'MO');
      if (cu) return tcForm(d, cu);
      toast('Thử thách này đã xong, không sửa được nữa.', 'err');
      history.replaceState(null, '', '#/hoc-sinh/thu-thach');
    }
    if (p1 === 'mo') return tcForm(d, null);
    const dang = d.ds.filter((t) => t.tt === 'MO'), xong = d.ds.filter((t) => t.tt !== 'MO');
    const row = (t) => `<tr data-tc="${esc(t.id)}"><td><b>${esc(t.lop)}</b></td><td><a href="#/hoc-sinh/thu-thach/xem/${encodeURIComponent(t.id)}">${n0(t.muc)} ${TC_DV[t.loai]}</a><div class="muted small">${t.tt === 'MO' ? `tới ${tcDm(t.den)} · ${t.soBan}/${t.siSo} em đã góp` : `${tcDm(t.tu)} → ${tcDm(t.den)}`}</div></td>
      <td class="n">${t.tt === 'DAT' ? `<b style="color:var(--primary)">✓ Đạt ${tcDm(t.dat)}</b>` : `<b>${n0(t.tong)}</b> (${t.pct}%)`}</td></tr>`;
    const bat = !d.thanhTich ? '<div class="notice small">Cần bật <b>Thành tích</b> ở Cài đặt thì học sinh mới có thử thách.</div>' : !d.bat ? '<div class="notice small">Thử thách đang tắt (Cài đặt → Thử thách tháng, thử thách lớp).</div>' : '';
    $app.innerHTML = `${dau}${bat}
      <div class="card" id="tcDang"><div class="gm-hd-sec"><h3>🎯 Thử thách lớp đang mở</h3>${d.bat ? '<a class="btn btn-sm btn-primary" id="tcMo" href="#/hoc-sinh/thu-thach/mo">+ Mở thử thách</a>' : ''}</div>
        ${dang.length ? `<table class="gm-tbl"><thead><tr><th>Lớp</th><th>Mục tiêu</th><th class="n">Tiến độ</th></tr></thead><tbody>${dang.map(row).join('')}</tbody></table>`
          : '<p class="muted small" style="margin:0">Chưa có lớp nào. Ví dụ: cả lớp cùng sửa 200 câu trong Sổ tay trong một tháng; đạt mốc thì em góp đủ phần được XP.</p>'}</div>
      ${xong.length ? `<div class="card" id="tcXong"><h3>Đã xong</h3><table class="gm-tbl"><tbody>${xong.map(row).join('')}</tbody></table></div>` : ''}
      <div class="card" id="tcThangGv"><h3>🗓️ Thử thách tháng ${tcTh(d.thang.th)} (máy tự mở)</h3>
        ${d.thang.muc ? `<table class="gm-tbl"><thead><tr><th>Lớp</th>${d.thang.moc.map((m, i) => `<th class="n">${i === 2 ? 'Đủ' : 'Từ'} ${m} ngày</th>`).join('')}</tr></thead><tbody>${d.lops.map((l) => `<tr><td>${esc(l.lop)}</td>${l.moc.map((k, i) => `<td class="n">${k}${i ? '' : '/' + l.siSo}</td>`).join('')}</tr>`).join('')}</tbody></table>
          <div class="muted small" style="margin-top:6px">Số em có đủ ngày học trong tháng${d.thang.nghi ? ` (tháng này có ${d.thang.nghi} ngày nghỉ chung)` : ''}. Mốc: +20, +30, +50 XP và tem tháng.</div>` : '<p class="muted small" style="margin:0">Tháng này gần như nghỉ cả tháng nên không có thử thách.</p>'}</div>`;
  }
  const n0 = (x) => Math.round(+x || 0).toLocaleString('vi-VN');
  function tcForm(d, cu) {
    const ban = new Set(d.ds.filter((t) => t.tt === 'MO').map((t) => t.lop));
    const lops = cu ? [] : d.lops.filter((l) => !ban.has(l.lop) && l.siSo >= 2);
    const nay = d.homNay, dauTh = nay.slice(0, 7) + '-01', cuoi = tcCong(new Date(Date.UTC(+nay.slice(0, 4), +nay.slice(5, 7), 1)).toISOString().slice(0, 10), -1);
    const den = cu ? cu.den : dauTh && tcTru(nay, cuoi) >= 6 ? cuoi : tcCong(nay, 29);
    const loai0 = cu ? cu.loai : !d.suaTat ? 'SUA' : 'BAI';
    const nutVe = '<a class="gm-hh-back" href="#/hoc-sinh/thu-thach">‹ Thử thách</a>';
    if (!cu && !lops.length) { $app.innerHTML = `${nutVe}<h1>Mở thử thách lớp</h1><div class="card empty" id="tcHetLop">${d.lops.length ? 'Lớp nào cũng đang có thử thách. Thầy chờ xong hoặc kết thúc sớm một thử thách rồi mở cái mới.' : 'Chưa có lớp nào có học sinh.'}</div>`; return; }
    $app.innerHTML = `${nutVe}<h1>${cu ? `Sửa thử thách lớp ${esc(cu.lop)}` : 'Mở thử thách lớp'}</h1><div class="card gm-tc-form">
      ${cu ? '' : `<label for="tcLop">Lớp</label><select id="tcLop">${lops.map((l) => `<option value="${esc(l.lop)}"${l.lop === store.get('ld_tc_lop', '') ? ' selected' : ''}>${esc(l.lop)} (${l.siSo} em)</option>`).join('')}</select>`}
      <span class="l">Cả lớp cùng</span><div class="gm-ld-pick" id="tcLoai" role="radiogroup" aria-label="Cả lớp cùng">${TC_LOAI.map(([k, t, m]) => `<label class="${k === loai0 ? 'on' : ''}"><input type="radio" name="tcLoai" value="${k}"${k === loai0 ? ' checked' : ''}${(k === 'SUA' && d.suaTat && k !== loai0) || (cu && cu.soBan && k !== cu.loai) ? ' disabled' : ''}><span>${t}<small>${m}${k === 'SUA' && d.suaTat ? ` (${esc(d.suaTat)} đang tắt)` : ''}</small></span></label>`).join('')}</div>
      ${cu && cu.soBan ? '<div class="muted small" style="margin-top:4px">Đã có em góp nên không đổi loại được.</div>' : ''}
      <label for="tcDen">${cu ? `Từ ${tcVn(cu.tu)} tới` : 'Từ hôm nay tới'}</label><input id="tcDen" inputmode="numeric" value="${tcVn(den)}" placeholder="31/01/2027">
      <label for="tcMuc">Mốc</label><input id="tcMuc" type="number" inputmode="numeric" min="10" max="5000" value="${cu ? cu.muc : ''}"><div class="muted small" id="tcGoiY" style="margin-top:4px" aria-live="polite"></div>
      <label for="tcHua">Lời hứa của thầy (không bắt buộc)</label><input id="tcHua" maxlength="120" value="${esc(cu ? cu.loiHua : '')}" placeholder="VD: Thầy chữa một đề do cả lớp chọn">
      <div class="muted small" style="margin-top:4px">Học sinh thấy ngay từ đầu. ${d.xp ? `Bỏ trống thì chỉ có +${n0(d.xp)} XP.` : 'Thưởng XP đang để 0 ở Cài đặt nên thầy nên ghi lời hứa.'}</div>
      <button class="btn btn-primary btn-block" id="tcLuu" style="margin-top:14px">${cu ? 'Lưu' : 'Mở thử thách'}</button></div>`;
    const $ = (id) => document.getElementById(id), loai = () => $app.querySelector('[name=tcLoai]:checked').value;
    let tay = !!cu;
    const tinh = () => {
      const si = cu ? cu.siSoMo : (lops.find((l) => l.lop === $('tcLop').value) || {}).siSo || 1, iso = tcIso($('tcDen').value), ngay = iso ? tcTru(cu ? cu.tu : nay, iso) + 1 : 0;
      const dung = ngay >= 7 && ngay <= 31, goi = dung ? Math.max(10, Math.round(d.heSo[loai()] * si * ngay / 7 / 10) * 10) : 0;
      if (!tay && goi) $('tcMuc').value = goi;
      const m = +$('tcMuc').value, dv = { SUA: 'câu', BAI: 'bài', NGAY: 'ngày' }[loai()], tb = m / si;
      const ra = [];
      if (!dung) ra.push('Thử thách kéo dài từ 7 đến 31 ngày, tính cả ngày mở.');
      if (goi) ra.push(`Gợi ý: <b>${n0(goi)} ${dv}</b> cho ${si} em trong ${ngay} ngày.`);
      if (m >= 10) ra.push(`Mốc ${n0(m)}: khoảng ${Math.floor(tb) === Math.ceil(tb) ? tb : Math.floor(tb) + '–' + Math.ceil(tb)} ${dv} mỗi em. Một em tính tối đa ${Math.ceil(d.tran * tb - 1e-9)} ${dv}${d.xp ? `; góp từ ${Math.max(1, Math.ceil(tb / 2 - 1e-9))} ${dv} thì được thưởng` : ''}.`);
      if (cu && (cu.gops || []).length && m >= 10) { // hạ mốc thì phần tối đa mỗi em cũng giảm → tổng có thể tụt
        const tr = Math.ceil(d.tran * tb - 1e-9), moi = cu.gops.reduce((a, g) => a + Math.min(g, tr), 0);
        ra.push(`<b>Với mốc này lớp đang có ${n0(moi)}/${n0(m)}</b>${moi < cu.tong ? ` (đang hiện ${n0(cu.tong)}; phần tối đa mỗi em giảm theo mốc)` : ''}${moi >= m ? ', lưu là đạt luôn' : ''}.`);
      }
      $('tcGoiY').innerHTML = ra.join(' ');
    };
    $('tcMuc').oninput = () => { tay = $('tcMuc').value !== ''; tinh(); };
    $('tcDen').oninput = tinh;
    if ($('tcLop')) $('tcLop').onchange = tinh;
    $('tcLoai').onchange = () => { $app.querySelectorAll('#tcLoai label').forEach((l) => l.classList.toggle('on', l.querySelector('input').checked)); tinh(); };
    $('tcLuu').onclick = (e) => withBusy(e.currentTarget, async () => {
      const tc = { id: cu ? cu.id : '', lop: cu ? cu.lop : $('tcLop').value, loai: loai(), muc: $('tcMuc').value, den: $('tcDen').value.trim(), loiHua: $('tcHua').value };
      try {
        const r = await api('adminThuThachLuu', { tc });
        store.set('ld_tc_lop', tc.lop);
        toast(r.dat ? 'Đã lưu. Lớp đã đủ mốc mới nên thử thách đạt luôn.' : cu ? 'Đã lưu' : `Đã mở thử thách cho lớp ${tc.lop}`, 'ok');
        location.hash = '#/hoc-sinh/thu-thach/xem/' + encodeURIComponent(r.id);
      } catch (err) { toast(err.message, 'err'); }
    });
    tinh();
  }
  function tcXem(d) {
    const t = d.tc, mo = t.tt === 'MO', max = Math.max(1, ...d.tuan);
    const nhip = t.duKien ? (t.duKien.ngay ? `Theo nhịp này lớp đạt khoảng <b>${tcDm(t.duKien.ngay)}</b>.` : `Theo nhịp này tới ${tcDm(t.den)} lớp đi được khoảng <b>${t.duKien.pct}%</b>. Thầy có thể nhắc lớp hoặc giảm mốc.`) : mo ? 'Chưa có em nào góp.' : '';
    $app.innerHTML = `<a class="gm-hh-back" href="#/hoc-sinh/thu-thach">‹ Thử thách</a><h1>${esc(t.lop)} · ${n0(t.muc)} ${TC_DV[t.loai]}</h1>
      <div class="muted small" style="margin:-6px 0 12px">${tcVn(t.tu)} → ${tcVn(t.den)} · ${mo ? (t.con ? `còn ${t.con} ngày` : 'ngày cuối') : t.tt === 'DAT' ? `<b style="color:var(--primary)">✓ đạt ngày ${tcVn(t.dat)}</b>` : t.tt === 'HUY' ? 'thầy đã kết thúc sớm' : `đã hết hạn, ${t.pct}%`}${t.loiHua ? ` · 🤝 ${esc(t.loiHua)}` : ''}</div>
      <div class="card" id="tcCt"><div class="stats gm-nr-st3"><div class="stat"><b>${n0(t.tong)}</b><span>/ ${n0(t.muc)} ${TC_DV[t.loai]}</span></div><div class="stat"><b>${t.soBan}/${t.siSo}</b><span>em đã góp</span></div><div class="stat"><b>${t.du}</b><span>em đủ phần thưởng</span></div></div>
        <div class="gm-nr-cols" style="height:120px;margin-top:12px" role="img" aria-label="${esc(d.tuan.map((x, i) => `Tuần ${i + 1}: ${x}`).join(', '))}">${d.tuan.map((x) => `<div class="c"><b>${n0(x)}</b><i style="height:${Math.max(2, Math.round(78 * x / max))}px"></i></div>`).join('')}</div><div class="gm-nr-xl">${d.tuan.map((x, i) => `<span>Tuần ${i + 1}</span>`).join('')}</div>
        ${nhip ? `<p class="small">${nhip}</p>` : ''}${mo ? `<div class="row" style="gap:8px"><a class="btn btn-sm" id="tcSua" href="#/hoc-sinh/thu-thach/sua/${encodeURIComponent(t.id)}">Sửa mốc, ngày</a><button class="btn btn-sm" id="tcKet">Kết thúc sớm</button></div>` : ''}</div>
      <div class="card"><div class="table-wrap"><table class="gm-tbl" id="tcEm"><thead><tr><th>Học sinh</th><th class="n">Đã góp</th><th class="n">Ngày học tháng ${+d.thang.th.slice(5)}</th></tr></thead><tbody>${d.hocSinh.map((h) => {
        const g = !h.gop ? 'chưa góp' : !h.du ? `chưa đủ ${t.toiThieu}` : h.gop > t.toiDa ? `lớp tính tối đa ${t.toiDa}` : '';
        return `<tr><td>${esc(h.hoTen)}${g ? `<div class="muted small">${g}</div>` : ''}</td><td class="n">${n0(h.gop)}</td><td class="n">${h.ngay}</td></tr>`;
      }).join('')}</tbody></table></div><div class="muted small" style="margin-top:8px">Chỉ thầy thấy bảng này. Học sinh chỉ thấy tổng của lớp và phần của mình.</div></div>`;
    const k = document.getElementById('tcKet');
    if (k) k.onclick = async () => {
      if (!(await modal(`<h2>Kết thúc sớm thử thách của lớp ${esc(t.lop)}?</h2><p>Lớp đang có ${n0(t.tong)}/${n0(t.muc)} ${TC_DV[t.loai]}. Kết thúc sớm thì không có thưởng và học sinh không thấy thử thách này nữa.</p>
        <div class="modal-actions"><button class="btn" data-close="">Để tiếp</button><button class="btn btn-danger" data-close="ok">Kết thúc</button></div>`))) return;
      await withBusy(k, async () => { try { await api('adminThuThachKet', { id: t.id }); toast('Đã kết thúc thử thách', 'ok'); location.hash = '#/hoc-sinh/thu-thach'; } catch (e) { toast(e.message, 'err'); } });
    };
  }

  /* ================= NHÓM HỌC (Pha 13) — docs/spec/pha-13-nhom-hoc.md §9 ================= */
  const NHA_LOAI = { NGAY: 'ngày học', BAI: 'bài', SUA: 'câu Sổ tay' };
  const nhaSeg = (on) => (App.has('nhom') ? `<div class="gm-nh-seg" role="tablist"><a href="#/hoc-sinh" role="tab" aria-selected="${on === 'ds'}" class="${on === 'ds' ? 'on' : ''}">Danh sách</a><a href="#/hoc-sinh/nhom" role="tab" aria-selected="${on === 'nhom'}" class="${on === 'nhom' ? 'on' : ''}">Nhóm học</a>${App.has('hoiDap') ? `<a href="#/hoc-sinh/hoi-dap" role="tab" aria-selected="${on === 'hoiDap'}" class="${on === 'hoiDap' ? 'on' : ''}">Hỏi đáp</a>` : ''}${App.has('nuocRut') ? `<a href="#/hoc-sinh/nuoc-rut" role="tab" aria-selected="${on === 'nr'}" class="${on === 'nr' ? 'on' : ''}">Nước rút</a>` : ''}${App.has('thuThach') ? `<a href="#/hoc-sinh/thu-thach" role="tab" aria-selected="${on === 'tc'}" class="${on === 'tc' ? 'on' : ''}">Thử thách</a>` : ''}</div>` : '');
  async function viewNhom() {
    $app.onclick = null;
    $app.innerHTML = `<h1>Học sinh</h1>${nhaSeg('nhom')}${loadingHtml()}`;
    const my = App.currentView ? App.currentView() : null;
    let sts;
    try { sts = await getStudents(); } catch (e) { $app.innerHTML = errorBox(e); return; }
    const classes = [...new Set(sts.filter((s) => s.trangThai !== 'KHOA').map((s) => s.lop))].sort((a, b) => a.localeCompare(b, 'vi'));
    let lop = store.get('ld_nh_lop', '');
    if (!classes.includes(lop)) lop = classes[0] || '';
    let d;
    const load = async () => {
      document.getElementById('nhaBody').innerHTML = loadingHtml();
      try { d = await api('adminNhomList', { lop }); } catch (e) { document.getElementById('nhaBody').innerHTML = errorBox(e); return; }
      if (my && App.currentView() !== my) return;
      draw();
    };
    const draw = () => {
      const chua = d.chuaNhom || [];
      document.getElementById('nhaBody').innerHTML = `${!d.bat ? '<div class="notice warn small">Nhóm học đang tắt với học sinh (Cài đặt → Nhóm học, cần bật cả Thành tích). Thầy vẫn xếp nhóm trước được.</div>' : ''}
        ${d.nhom.length ? d.nhom.map((g) => `<div class="gm-nh-grp" data-gid="${esc(g.id)}"><div class="t"><b>👥 ${esc(g.ten)} <span class="muted small">· ${g.ban.length} bạn${g.khoa ? ` + ${g.khoa} em bị khóa giữ chỗ` : ''}${g.taoBoi === 'HS' ? ' · em tự lập' : ''}</span></b>
            <span class="nowrap"><code class="small" title="Mã mời">${esc(g.ma)}</code> <button class="btn btn-sm" data-nhsua="${esc(g.id)}">Sửa</button></span></div>
          <div class="muted small">${g.lua ? `🔥 Lửa nhóm ${g.lua.tat ? 'đã tắt' : g.lua.so + ' ngày'} · hôm nay ${g.lua.homNay}/${g.lua.n} bạn đã học` : 'Nhóm 1 bạn: chưa có lửa nhóm'}${g.mucTieu ? ` · mục tiêu tuần ${g.mucTieu.tienDo}/${g.mucTieu.muc} ${NHA_LOAI[g.mucTieu.loai] || ''}` : ''}</div>
          <div>${g.ban.map((b) => `<span class="gm-nh-chip">${esc(b.hoTen)}</span>`).join('')}</div></div>`).join('') : '<p class="muted">Lớp này chưa có nhóm nào.</p>'}
        <div class="gm-nh-grp" style="border-style:dashed" id="nhaChua"><b>Chưa có nhóm (${chua.length} em)</b><div>${chua.map((h) => `<span class="gm-nh-chip">${esc(h.hoTen)}</span>`).join('') || '<span class="muted small">Mọi em trong lớp đã có nhóm.</span>'}</div></div>
        <div class="muted small">Thầy thấy mọi nhóm; học sinh chỉ thấy nhóm mình, không thấy điểm của nhau. "Xếp nhóm" chia ngẫu nhiên các em chưa có nhóm thành nhóm 3–4 bạn cùng lớp (không có nhóm 1 bạn); thầy sửa lại được.${d.tuLap ? ' Em cũng tự lập nhóm bằng mã mời được (tắt ở Cài đặt).' : ''}</div>`;
      const xep = document.getElementById('nhaXep');
      xep.textContent = `Xếp nhóm cho ${chua.length} em chưa có nhóm`;
      xep.disabled = chua.length < 2;
    };
    $app.innerHTML = `<h1>Học sinh</h1>${nhaSeg('nhom')}
      <div class="card"><div class="gm-st-bar"><select id="nhaLop" aria-label="Lớp">${classes.map((c) => `<option ${c === lop ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><span style="flex:1"></span>
        <button class="btn btn-sm" id="nhaTao">＋ Tạo nhóm</button><button class="btn btn-sm btn-primary" id="nhaXep" disabled>Xếp nhóm</button></div>
        <div id="nhaBody"></div></div>`;
    if (!classes.length) { document.getElementById('nhaBody').innerHTML = '<p class="muted">Chưa có học sinh.</p>'; return; }
    document.getElementById('nhaLop').onchange = (e) => { lop = e.target.value; store.set('ld_nh_lop', lop); load(); };
    document.getElementById('nhaTao').onclick = () => d && nhomDialog(null, d, lop, load);
    document.getElementById('nhaXep').onclick = async (e) => {
      const n = (d.chuaNhom || []).length;
      if (!(await confirmBox('Xếp nhóm tự động?', `Chia ngẫu nhiên <b>${n} em</b> chưa có nhóm của lớp ${esc(lop)} thành nhóm 3–4 bạn. Nhóm đã có giữ nguyên.`, 'Xếp nhóm'))) return;
      withBusy(e.currentTarget, async () => {
        try { const r = await api('adminNhomXep', { lop }); toast(`Đã tạo ${r.taoMoi} nhóm cho ${r.soEm} em.`, 'ok'); load(); } catch (err) { toast(err.message, 'err'); }
      });
    };
    $app.onclick = (e) => {
      const b = e.target.closest('[data-nhsua]');
      if (b && d) nhomDialog(d.nhom.find((g) => g.id === b.dataset.nhsua), d, lop, load);
    };
    load();
  }
  /** Hộp tạo / sửa nhóm: tên, mỗi em Giữ / Chuyển sang nhóm khác / Bỏ, thêm em chưa có nhóm, Đổi mã, Xóa. */
  function nhomDialog(g, d, lop, reload) {
    const isNew = !g;
    const khac = d.nhom.filter((x) => !g || x.id !== g.id);
    const dung = new Set(d.nhom.filter((x) => !g || x.id !== g.id).map((x) => x.ten));
    const tenDs = (d.tenDs || []).filter((t) => !dung.has(t));
    const ban = g ? g.ban.slice() : [];
    const them = [];
    modal(`<h2>${isNew ? 'Tạo nhóm' : `Sửa nhóm "${esc(g.ten)}"`}</h2>
      <div class="field"><label for="nhaTen">Tên nhóm</label><select id="nhaTen">${tenDs.map((t) => `<option ${g && g.ten === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
      ${ban.length ? `<ul class="gm-nh-mem gm-nh-edit">${ban.map((b) => `<li><span class="who"><b>${esc(b.hoTen)}</b></span><select data-nhban="${esc(b.id)}" aria-label="${esc(b.hoTen)}"><option value="">Giữ trong nhóm</option>${khac.map((x) => `<option value="${esc(x.id)}">Chuyển sang ${esc(x.ten)}</option>`).join('')}<option value="-">Bỏ khỏi nhóm</option></select></li>`).join('')}</ul>` : ''}
      <div class="field" style="margin-top:10px"><label for="nhaThem">Thêm em</label><select id="nhaThem"><option value="">＋ Thêm em chưa có nhóm…</option>${(d.chuaNhom || []).map((h) => `<option value="${esc(h.id)}">${esc(h.hoTen)}</option>`).join('')}</select>
        <div id="nhaThemDs"></div><span class="hint">Nhóm tối đa ${d.toiDa || 4} em. Thầy chuyển em không tính vào giới hạn đổi nhóm của em.</span></div>
      <div class="modal-actions">${isNew ? '' : '<button class="btn btn-danger" id="nhaXoa" style="margin-right:auto">Xóa nhóm</button><button class="btn" id="nhaDoiMa">Đổi mã</button>'}
        <button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="nhaLuu">Lưu</button></div>`, {
      onOpen(m, close) {
        const themDs = () => { m.querySelector('#nhaThemDs').innerHTML = them.map((id) => { const h = d.chuaNhom.find((x) => x.id === id); return `<span class="gm-nh-chip">${esc(h ? h.hoTen : id)} <button class="linklike" data-bothem="${esc(id)}" aria-label="Bỏ">×</button></span>`; }).join(''); };
        m.querySelector('#nhaThem').onchange = (e) => { const id = e.target.value; if (id && !them.includes(id)) them.push(id); e.target.value = ''; themDs(); };
        m.onclick = (e) => { const b = e.target.closest('[data-bothem]'); if (b) { them.splice(them.indexOf(b.dataset.bothem), 1); themDs(); } };
        m.querySelector('#nhaLuu').onclick = (e) => withBusy(e.currentTarget, async () => {
          const ten = m.querySelector('#nhaTen').value;
          const keep = [], move = {};
          m.querySelectorAll('[data-nhban]').forEach((s) => { if (!s.value) keep.push(s.dataset.nhban); else if (s.value !== '-') (move[s.value] = move[s.value] || []).push(s.dataset.nhban); });
          const ids = keep.concat(them);
          try {
            for (const gid of Object.keys(move)) { // chuyển sang nhóm khác: lưu nhóm đích với thêm em
              const dich = d.nhom.find((x) => x.id === gid);
              const all = dich.ban.map((b) => b.id).concat(move[gid]);
              if (all.length > (d.toiDa || 4)) throw new Error(`Nhóm ${dich.ten} sẽ quá ${d.toiDa || 4} em.`);
            }
            if (!ids.length) {
              if (isNew) throw new Error('Chọn ít nhất 1 em.');
              if (!(await confirmBox('Nhóm không còn em nào', `Nhóm <b>${esc(g.ten)}</b> sẽ bị xóa. Tiếp tục?`, 'Xóa nhóm', true))) return;
            }
            for (const gid of Object.keys(move)) {
              const dich = d.nhom.find((x) => x.id === gid);
              await api('adminNhomLuu', { id: gid, ten: dich.ten, lop: dich.lop, ids: dich.ban.map((b) => b.id).concat(move[gid]) });
            }
            if (ids.length) await api('adminNhomLuu', { id: g ? g.id : '', ten, lop: g ? g.lop : lop, ids });
            else await api('adminNhomXoa', { id: g.id }).catch((e) => { if (!/Không tìm thấy nhóm/.test(e.message)) throw e; }); // soát G-5: chuyển hết em đi thì máy chủ đã tự xóa nhóm
            close('ok'); toast('Đã lưu nhóm.', 'ok'); reload();
          } catch (err) { toast(err.message, 'err'); }
        });
        const xoa = m.querySelector('#nhaXoa');
        if (xoa) xoa.onclick = async () => {
          close();
          if (!(await confirmBox('Xóa nhóm?', `Xóa nhóm <b>${esc(g.ten)}</b>? Các em về "chưa có nhóm"; XP và chuỗi của từng em giữ nguyên.`, 'Xóa nhóm', true))) return;
          try { await api('adminNhomXoa', { id: g.id }); toast('Đã xóa nhóm.', 'ok'); reload(); } catch (err) { toast(err.message, 'err'); }
        };
        const dm = m.querySelector('#nhaDoiMa');
        if (dm) dm.onclick = (e) => withBusy(e.currentTarget, async () => {
          try { const r = await api('adminNhomDoiMa', { id: g.id }); toast('Mã mời mới: ' + r.ma, 'ok'); close('ok'); reload(); } catch (err) { toast(err.message, 'err'); }
        });
      }
    });
  }

  const lastName = (n) => { const p = String(n).trim().split(/\s+/); return p[p.length - 1] + ' ' + n; };

  function studentDialog(s) {
    const isNew = !s;
    s = s || { hoTen: '', lop: '', ngaySinh: '', email: '', trangThai: 'HOAT_DONG', pinRieng: false, pin: '' };
    modal(`<h2>${isNew ? 'Thêm học sinh' : 'Sửa thông tin học sinh'}</h2>
      <div class="form-grid"><div class="field" style="grid-column:1/-1"><label>Họ và tên *</label><input id="sName" value="${esc(s.hoTen)}"></div>
        <div class="field"><label>Lớp *</label><input id="sLop" value="${esc(s.lop)}" placeholder="12A1"></div>
        <div class="field"><label>Ngày sinh *</label><input id="sDob" value="${esc(s.ngaySinh)}" placeholder="dd/mm/yyyy"><span class="hint">PIN mặc định = ngày + tháng (05/03 → 0503)</span></div>
        <div class="field"><label>PIN riêng (tùy chọn)</label><input id="sPin" inputmode="numeric" maxlength="4" value="${s.pinRieng ? esc(s.pin) : ''}" placeholder="Để trống = theo ngày sinh"></div>
        <div class="field"><label>Email Google (tùy chọn)</label><input id="sEmail" type="email" value="${esc(s.email)}" placeholder="hocsinh@example.com"></div>
        <div class="field"><label>Trạng thái</label><select id="sStatus"><option value="HOAT_DONG">Hoạt động</option><option value="KHOA" ${s.trangThai === 'KHOA' ? 'selected' : ''}>Khóa (không đăng nhập được)</option></select></div></div>
      <div class="modal-actions">${isNew ? '' : '<button class="btn btn-danger" id="sDel" style="margin-right:auto">Xóa học sinh</button>'}
        <button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="sSave">Lưu</button></div>`, {
      onOpen(m, close) {
        m.querySelector('#sName').focus();
        m.querySelector('#sSave').onclick = (e) => withBusy(e.currentTarget, async () => {
          try {
            const r = await api('adminSaveStudent', { student: { id: s.id, hoTen: m.querySelector('#sName').value, lop: m.querySelector('#sLop').value, ngaySinh: m.querySelector('#sDob').value, pin: m.querySelector('#sPin').value, email: m.querySelector('#sEmail').value, trangThai: m.querySelector('#sStatus').value } });
            close('ok');
            toast((isNew ? 'Đã thêm ' : 'Đã lưu ') + r.hoTen + ' — mã ' + r.id, 'ok');
            viewStudents();
          } catch (err) { toast(err.message, 'err'); }
        });
        const del = m.querySelector('#sDel');
        if (del) del.onclick = async () => {
          close();
          if (!(await confirmBox('Xóa học sinh?', `Xóa <b>${esc(s.hoTen)}</b>? Kết quả đã nộp vẫn còn trong trang KetQua. Nếu chỉ muốn chặn đăng nhập, hãy chọn trạng thái "Khóa".`, 'Xóa', true))) return;
          try { await api('adminDeleteStudent', { id: s.id }); toast('Đã xóa', 'ok'); viewStudents(); } catch (err) { toast(err.message, 'err'); }
        };
      }
    });
  }

  function bulkDialog() {
    modal(`<h2>Nhập danh sách học sinh</h2>
      <p class="small">Bôi đen trong Excel/Google Sheets rồi dán. Mỗi dòng: <b>Họ tên | Lớp | Ngày sinh | Email (tùy chọn)</b>. Dòng tiêu đề sẽ tự bỏ qua. Học sinh trùng (cùng tên, lớp, ngày sinh) sẽ không thêm lại.</p>
      <textarea id="bText" rows="10" placeholder="Nguyễn Văn An	12A1	05/03/2008&#10;Trần Thị Bình	12A1	20/11/2008"></textarea>
      <div id="bInfo" class="small muted" style="margin-top:6px"></div>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="bGo">Thêm</button></div>`, {
      onOpen(m, close) {
        const parse = () => Importer.parseTsv(m.querySelector('#bText').value)
          .map((r) => (r.length === 1 ? r[0].split(/\s*[,;]\s*/) : r))
          .filter((r) => !/h[ọo]\s*t[êe]n/i.test(r[0] || ''))
          .map((r) => ({ hoTen: (r[0] || '').trim(), lop: (r[1] || '').trim(), ngaySinh: (r[2] || '').trim(), email: (r[3] || '').trim() }));
        m.querySelector('#bText').oninput = () => { m.querySelector('#bInfo').textContent = parse().length + ' dòng'; };
        m.querySelector('#bGo').onclick = (e) => withBusy(e.currentTarget, async () => {
          const rows = parse();
          if (!rows.length) return toast('Chưa có dữ liệu', 'err');
          try {
            const r = await api('adminImportStudents', { rows });
            close('ok');
            await modal(`<h2>Đã thêm ${r.added} học sinh</h2>${r.skipped.length ? `<p>Bỏ qua ${r.skipped.length} dòng:</p><div class="notice warn small">${r.skipped.map(esc).join('<br>')}</div>` : ''}<div class="modal-actions"><button class="btn btn-primary" data-close="ok">Đóng</button></div>`);
            viewStudents();
          } catch (err) { toast(err.message, 'err'); }
        });
      }
    });
  }

  function printCards(list) {
    if (!list.length) return toast('Không có học sinh để in', 'err');
    const url = location.href.replace(/admin\.html.*$/, '').replace(/#.*$/, '');
    const w = window.open('', '_blank');
    if (!w) return toast('Trình duyệt chặn cửa sổ in. Hãy cho phép cửa sổ bật lên.', 'err');
    w.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Phiếu đăng nhập</title><style>
      body{font-family:Arial,sans-serif;margin:16px;color:#000;background:#fff}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
      .c{border:1px dashed #555;padding:10px;border-radius:6px;break-inside:avoid;font-size:13px}.c b{font-size:15px}.pin{font-size:22px;letter-spacing:4px;font-weight:bold}
      @media print{button{display:none}}</style></head><body><button onclick="print()">In</button><p>Trang làm bài: <b>${esc(url)}</b></p><div class="g">
      ${list.map((s) => `<div class="c"><b>${esc(s.hoTen)}</b><br>Lớp: ${esc(s.lop)}<br>Mã PIN: <span class="pin">${esc(s.pin)}</span><br><small>${esc(url)}</small></div>`).join('')}
      </div></body></html>`);
    w.document.close();
  }

  /* ================= Pha 16: Hỏi đáp trong nhóm — docs/spec/pha-16-hoc-cung-nhau.md §8 (màn 9) ================= */
  const HDG_LOC = [['can_xem', 'Cần xem'], ['chua_giang', 'Chưa ai giảng > 24 giờ'], ['tat_ca', 'Tất cả']];
  const hdgCau = (c) => [c.phan, c.stt ? 'Câu ' + c.stt : '', c.bai && c.bai !== 'Khác' ? c.bai : c.td].filter(Boolean).join(' · ');
  const hdgIcon = (x) => (x.canXem ? '🚩' : x.chuaGiang ? '⏳' : x.chuaHieu ? '🤔' : x.trangThai === 'HIEU' ? '❤️' : x.trangThai === 'DONG' ? '📁' : '🙋');
  async function viewHoiDapGv() {
    $app.onclick = null;
    $app.innerHTML = `<h1>Học sinh</h1>${nhaSeg('hoiDap')}<div id="hdgBody">${loadingHtml()}</div><div id="hdgDet"></div>`;
    const my = App.currentView ? App.currentView() : null;
    let loc = store.get('ld_hdg_loc', 'can_xem'), lop = store.get('ld_hdg_lop', ''), d;
    const body = () => document.getElementById('hdgBody');
    const load = async () => {
      body().innerHTML = loadingHtml();
      try { d = await api('adminHoiDapList', { loc, lop }); } catch (e) { body().innerHTML = errorBox(e); return; }
      if (my && App.currentView() !== my) return;
      draw();
    };
    const draw = () => {
      body().innerHTML = `${!d.bat.hoiDap ? '<div class="notice warn small">Hỏi đáp đang tắt với học sinh (Cài đặt → Hỏi đáp trong nhóm; cần bật cả Thành tích và Nhóm học). Thầy vẫn xem và xử lý được câu cũ.</div>' : ''}
        <div class="card"><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px;align-items:center">${HDG_LOC.map(([k, t]) => `<button type="button" class="btn btn-sm${k === loc ? ' btn-primary' : ''}" data-hdgloc="${k}" aria-pressed="${k === loc}">${esc(t)} (${d.dem[k] || 0})</button>`).join('')}
          <select id="hdgLop" aria-label="Lọc theo lớp" style="width:auto"><option value="">Mọi lớp</option>${d.lop.map((l) => `<option ${l === lop ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        ${d.ds.length ? `<div style="overflow-x:auto"><table class="gm-tbl"><thead><tr><th></th><th>Nhóm · câu</th><th>Hỏi</th><th></th></tr></thead><tbody>${d.ds.map((x) => `<tr>
          <td aria-hidden="true">${hdgIcon(x)}</td><td><b>${esc(x.nhom.lop)} · ${esc(x.nhom.ten)}</b><div class="muted small">${esc(hdgCau(x.cau))}</div></td>
          <td>${x.canXem ? '<b>Có lời bị báo cáo (đang ẩn)</b><br>' : ''}${esc(x.tu)}: "${rich(x.dau)}"<div class="muted small">${esc(x.luc)} · ${x.soGiang ? x.soGiang + ' lời giảng' : 'chưa ai giảng' + (x.chuaGiang ? ' (' + x.gio + ' giờ)' : '')}${x.trangThai === 'HIEU' ? ' · đã hiểu' : x.trangThai === 'DONG' ? ' · đã đóng' : x.chuaHieu ? ' · vẫn chưa hiểu' : ''}</div></td>
          <td class="n"><button class="btn btn-sm" data-hdgmo="${esc(x.id)}">Mở</button></td></tr>`).join('')}</tbody></table></div>`
          : `<div class="empty muted">${loc === 'can_xem' ? 'Không có lời nào bị báo cáo. 👍' : loc === 'chua_giang' ? 'Không có câu hỏi nào chờ quá 24 giờ.' : 'Chưa có câu hỏi nào.'}</div>`}
        <div class="muted small" style="margin-top:8px">Học sinh chỉ thấy câu hỏi của nhóm mình. Lời bị báo cáo tự ẩn với cả nhóm cho tới khi thầy bỏ ẩn.</div></div>`;
      math(body());
    };
    $app.onclick = (e) => {
      const l = e.target.closest('[data-hdgloc]');
      if (l) { loc = l.dataset.hdgloc; store.set('ld_hdg_loc', loc); load(); return; }
      const m = e.target.closest('[data-hdgmo]');
      if (m) openDet(m.dataset.hdgmo, m);
    };
    $app.onchange = (e) => { if (e.target.id === 'hdgLop') { lop = e.target.value; store.set('ld_hdg_lop', lop); load(); } };
    const msgHtml = (m, laHoi) => {
      const an = m.an ? `<span class="gm-hd-tag chua">${m.an === 'CHO_THAY' ? 'Bị báo cáo · đang ẩn' : m.an === 'THAY_AN' ? 'Thầy đã ẩn' : 'Đã xóa'}</span>` : '';
      const bc = m.baoCao && m.baoCao.length ? ` · <span class="muted">${esc(m.baoCao.join(', '))} báo cáo</span>` : '';
      const btns = [];
      if (m.an) btns.push(`<button class="btn btn-sm btn-primary" data-hdgan="BO" data-id="${esc(m.id)}">Bỏ ẩn (không có gì sai)</button>`);
      else btns.push(`<button class="btn btn-sm" data-hdgan="AN" data-id="${esc(m.id)}">Ẩn</button>`);
      btns.push(`<button class="btn btn-sm btn-danger" data-hdgan="XOA" data-id="${esc(m.id)}" data-hoi="${laHoi ? 1 : ''}">${laHoi ? 'Xóa cả câu hỏi' : 'Xóa'}</button>`);
      return `<div class="gm-hd-msg${m.tu.gv ? ' thay' : ''}"><div class="ava">${m.tu.gv ? 'GV' : esc((m.tu.ten || '?').slice(0, 1))}</div><div class="b">
        <div class="who"><b>${esc(m.tu.ten)}</b> · ${laHoi ? 'hỏi' : 'giảng'} · ${esc(m.luc)} ${an}${bc}${!laHoi && m.hieu ? ' · <span class="gm-hd-tag hieu">❤️ Đã hiểu</span>' : ''}</div>
        ${m.noiDung ? `<p>${rich(m.noiDung)}</p>` : ''}${m.coAnh ? `<div class="gm-hd-img gm-hd-wait" data-hdanh="${esc(m.id)}">Đang tải ảnh…</div>` : ''}
        <div class="gm-hd-acts">${m.tu.gv && !laHoi ? `<button class="btn btn-sm btn-danger" data-hdgan="XOA" data-id="${esc(m.id)}">Xóa lời của thầy</button>` : btns.join('')}</div></div></div>`; // G-18
    };
    const det = () => document.getElementById('hdgDet');
    /** Nén ảnh: cạnh dài 1600 px (quá 600 KB thì 1200 px), JPEG 0.72, bỏ thông tin vị trí. */
    async function hdgNen(file) {
      if (!/^image\//.test(file.type || 'image/')) throw new Error('Thầy chọn một tấm ảnh nhé.');
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Không đọc được ảnh.')); i.src = url; });
        const ve = (max) => new Promise((ok) => {
          const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
          const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
          c.toBlob((b) => ok({ blob: b, w, h }), 'image/jpeg', 0.72);
        });
        let r = await ve(1600);
        if (!r.blob || r.blob.size > 600 * 1024) r = await ve(1200);
        if (!r.blob || r.blob.size > 600 * 1024) throw new Error('Ảnh vẫn quá lớn sau khi nén.');
        const b64 = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = () => no(new Error('Không đọc được ảnh.')); fr.readAsDataURL(r.blob); });
        return { b64, w: r.w, h: r.h, size: r.blob.size, src: URL.createObjectURL(r.blob) };
      } finally { URL.revokeObjectURL(url); }
    }
    async function openDet(id, btn, v) {
      if (!v) {
        try { v = await withBusy(btn, () => api('adminHoiDapXem', { id })); } catch (e) { toast(e.message, 'err'); return; }
      }
      const da = v.dapAn != null ? `<details class="nb-sol"><summary>Đáp án và lời giải</summary><div class="small">Đáp án: <b>${esc(String(v.dapAn))}</b></div>${v.loiGiai ? `<div class="solution">${rich(v.loiGiai)}</div>` : ''}</details>` : '';
      det().innerHTML = `<div class="card" id="hdgCard"><div class="gm-hd-sec"><h3>${v.nhom ? esc(v.nhom.lop + ' · ' + v.nhom.ten) : 'Câu hỏi'}</h3><button class="btn btn-sm" id="hdgDong">Đóng</button></div>
        <div class="gm-hd-cau"><span class="gm-hd-tag">${esc(hdgCau(v.cau))}</span>${v.chan ? `<div class="muted small">${esc(v.chan)} (học sinh đang không xem được)</div>` : ''}
          ${v.noiDung != null ? `<div style="margin-top:6px">${rich(v.noiDung)}</div>${v.hinhAnh ? `<img class="q-img" src="${esc(v.hinhAnh)}" alt="">` : ''}` : '<div class="muted small">Câu đã bị gỡ.</div>'}</div>${da}
        ${msgHtml(v.hoi, true)}${v.giang.map((m) => msgHtml(m, false)).join('')}
        <label class="small" for="hdgTa" style="display:block;margin-top:10px"><b>✍️ Thầy giảng câu này</b> <span class="muted">(học sinh thấy "Thầy"; không có XP; công thức đặt giữa hai dấu đô-la ($))</span></label>
        <textarea id="hdgTa" class="gm-hd-ta" maxlength="1500"></textarea>
        <div id="hdgPh"></div>
        <div class="row" style="gap:8px;margin-top:8px;align-items:center"><button type="button" class="btn" id="hdgAnhBtn">📷 <span>Thêm ảnh</span></button><input type="file" id="hdgAnh" accept="image/*" hidden tabindex="-1">
          <button class="btn btn-primary" id="hdgGui">Gửi lời giảng</button></div></div>`;
      math(det());
      det().querySelectorAll('[data-hdanh]').forEach((el) => {
        api('hoiDapAnh', { id: el.dataset.hdanh }).then((r) => { el.outerHTML = `<img class="gm-hd-img" src="data:${esc(r.mime || 'image/jpeg')};base64,${r.b64}" alt="Ảnh của học sinh">`; })
          .catch(() => { el.textContent = 'Chưa tải được ảnh.'; });
      });
      det().querySelector('#hdgCard').scrollIntoView({ block: 'start' });
      det().querySelector('#hdgDong').onclick = () => { det().innerHTML = ''; };
      let anh = null; // G-18: thầy giảng kèm ảnh (nén JPEG như trang học sinh)
      const inp = det().querySelector('#hdgAnh'), ph = det().querySelector('#hdgPh');
      const veAnh = () => {
        det().querySelector('#hdgAnhBtn span').textContent = anh ? 'Đổi ảnh' : 'Thêm ảnh';
        ph.innerHTML = anh ? `<div class="gm-hd-ph"><img src="${anh.src}" alt="Ảnh thầy vừa chọn"><div class="small muted">Đã nén: ${anh.w}×${anh.h}, ${Math.round(anh.size / 1024)} KB</div><button type="button" class="btn btn-sm" id="hdgBoAnh" style="margin-left:auto">Bỏ ảnh</button></div>` : '';
        const bo = ph.querySelector('#hdgBoAnh'); if (bo) bo.onclick = () => { anh = null; veAnh(); };
      };
      det().querySelector('#hdgAnhBtn').onclick = () => inp.click();
      inp.onchange = async () => {
        const f = inp.files && inp.files[0]; inp.value = '';
        if (!f) return;
        ph.innerHTML = '<div class="gm-hd-ph muted small">Đang nén ảnh…</div>';
        try { anh = await hdgNen(f); } catch (err) { anh = null; toast(err.message, 'err'); }
        veAnh();
      };
      det().querySelector('#hdgGui').onclick = (e) => {
        const t = det().querySelector('#hdgTa').value.trim();
        if (!t && !anh) { det().querySelector('#hdgTa').focus(); return; }
        withBusy(e.currentTarget, async () => { try { const r = await api('adminHoiDapGiang', { id, noiDung: t, anh: anh ? anh.b64 : '' }); toast('Đã gửi lời giảng.', 'ok'); openDet(id, null, r); load(); } catch (err) { toast(err.message, 'err'); } });
      };
      det().querySelectorAll('[data-hdgan]').forEach((b) => {
        b.onclick = async () => {
          const an = b.dataset.hdgan;
          if (an === 'XOA' && !await confirmBox(b.dataset.hoi ? 'Xóa cả câu hỏi?' : 'Xóa lời này?', b.dataset.hoi ? 'Câu hỏi và mọi lời giảng sẽ biến mất với học sinh. Ảnh vào thùng rác Drive.' : 'Lời này biến mất với học sinh. Ảnh (nếu có) vào thùng rác Drive.', 'Xóa', true)) return;
          withBusy(b, async () => {
            try {
              await api('adminHoiDapAn', { id: b.dataset.id, an });
              toast(an === 'BO' ? 'Đã bỏ ẩn.' : an === 'AN' ? 'Đã ẩn với học sinh.' : 'Đã xóa.', 'ok');
              if (an === 'XOA' && b.dataset.hoi) det().innerHTML = ''; else openDet(id, null);
              load();
            } catch (err) { toast(err.message, 'err'); }
          });
        };
      });
    }
    load();
  }

  /* ================= KẾT QUẢ ================= */
  function viewResults() {
    $app.onclick = null;
    const f = store.get('ld_res_filter', { examId: '', lop: '', studentId: '' });
    // Bản lưu chỉ giữ mã/họ tên/lớp của học sinh (không có PIN)
    const load = async () => {
      const [exams, sts, rs] = await Promise.all([api('adminListExams'), getStudents(), api('adminResults', f)]);
      return { exams: exams.map((e) => ({ id: e.id, tieuDe: e.tieuDe })), sts: sts.map((s) => ({ id: s.id, hoTen: s.hoTen, lop: s.lop })), rs };
    };
    return cached('results_' + [f.examId, f.lop, f.studentId].join('_'), load, (d) => renderResults(d, f),
      { skeleton: () => { $app.innerHTML = App.skeletonHtml('table'); } }).catch((e) => { $app.innerHTML = errorBox(e); });
  }

  function renderResults(d, f) {
    const { exams, sts, rs } = d;
    {
      const classes = [...new Set(sts.map((s) => s.lop))].sort();
      const stName = f.studentId ? (sts.find((s) => s.id === f.studentId) || {}).hoTen : '';
      const avg = rs.length ? rs.reduce((a, r) => a + r.diem, 0) / rs.length : null;
      $app.innerHTML = `<div class="card-title"><h1 style="margin:0">Kết quả</h1><div class="row"><button class="btn" id="btnCsv">⬇ Xuất Excel (CSV)</button></div></div>
        <div class="row" style="margin-bottom:12px">
          <select id="rExam" style="width:auto;max-width:320px"><option value="">Tất cả đề</option>${exams.map((e) => `<option value="${esc(e.id)}" ${e.id === f.examId ? 'selected' : ''}>${esc(e.tieuDe)}</option>`).join('')}</select>
          <select id="rLop" style="width:auto"><option value="">Tất cả lớp</option>${classes.map((c) => `<option ${c === f.lop ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          ${stName ? `<span class="badge badge-primary">${esc(stName)} <a href="#" id="rClearSt" aria-label="Bỏ lọc học sinh">✕</a></span>` : ''}</div>
        <div class="stats"><div class="stat"><b>${rs.length}</b><span>Lượt nộp</span></div><div class="stat"><b>${avg == null ? '—' : fmtNum(avg)}</b><span>Điểm trung bình</span></div>
          <div class="stat"><b>${new Set(rs.map((r) => r.studentId)).size}</b><span>Học sinh</span></div></div>
        ${f.examId && App.has('thuongDiem') ? '<div id="tdGv"></div>' : ''}
        ${resultsTable(rs, true)}`;
      if (f.examId && App.has('thuongDiem')) tdGvLoad(f.examId); // Pha 17
      const upd = (patch) => { store.set('ld_res_filter', Object.assign(f, patch)); App.newView(); viewResults(); };
      document.getElementById('rExam').onchange = (e) => upd({ examId: e.target.value });
      document.getElementById('rLop').onchange = (e) => upd({ lop: e.target.value });
      const cl = document.getElementById('rClearSt');
      if (cl) cl.onclick = (e) => { e.preventDefault(); upd({ studentId: '' }); };
      document.getElementById('btnCsv').onclick = () => App.downloadCsv('ket-qua.csv', [['Nộp lúc', 'Họ tên', 'Lớp', 'Đề', 'Điểm (thang 10)', 'Mục tiêu', 'Đạt mục tiêu', 'Điểm gốc', 'Điểm tối đa', 'Số câu đúng', 'Tổng câu', 'Thời gian làm', 'Ghi chú', 'Nhận xét', 'Rời trang (lần)', 'Rời trang (giây)']]
        .concat(rs.map((r) => [r.nopLuc, r.hoTen, r.lop, r.tieuDe, fmtNum(r.diem), r.mucTieu == null ? '' : fmtNum(r.mucTieu), r.mucTieu == null ? '' : (r.diem >= r.mucTieu ? 'Đạt' : 'Chưa đạt'), fmtNum(r.diemGoc), fmtNum(r.diemToiDa), r.soCauDung, r.tongCau, r.thoiGianLam, r.ghiChu || '', String(r.nhanXet || '').replace(/^\[.\]\s*/gm, '- '), r.roiTrang == null ? '' : r.roiTrang, r.roiTrang == null ? '' : r.roiTrangGiay])));
      $app.onclick = async (e) => {
        const d = e.target.closest('[data-del-result]');
        if (!d) return;
        if (!(await confirmBox('Xóa bài làm?', 'Bài làm sẽ bị xóa khỏi trang KetQua và không khôi phục được. Học sinh sẽ được tính lại số lượt làm.', 'Xóa', true))) return;
        try { await api('adminDeleteResult', { resultId: d.dataset.delResult }); toast('Đã xóa', 'ok'); App.newView(); viewResults(); } catch (err) { toast(err.message, 'err'); }
      };
    }
  }

  async function viewResult(id) {
    $app.onclick = null;
    $app.innerHTML = loadingHtml();
    try {
      const v = await api('getResult', { resultId: id });
      $app.innerHTML = App.resultHtml(v, { showName: true, actions: `<div class="row no-print" style="margin-top:12px"><button class="btn" onclick="history.back()">← Quay lại</button><button class="btn" onclick="window.print()">In</button></div>` });
      math($app);
    } catch (e) { $app.innerHTML = errorBox(e); }
  }

  /* ================= BẢNG ĐIỂM ================= */
  async function viewGradebook() {
    $app.onclick = null;
    $app.innerHTML = loadingHtml();
    try {
      const sts = await getStudents();
      const classes = [...new Set(sts.map((s) => s.lop))].sort();
      const lop = store.get('ld_gb_lop', classes[0] || '');
      const d = await api('adminGradebook', { lop });
      $app.innerHTML = `<div class="card-title"><h1 style="margin:0">Bảng điểm</h1><button class="btn" id="btnCsv">⬇ Xuất Excel (CSV)</button></div>
        <div class="row" style="margin-bottom:12px"><label for="gLop">Lớp</label><select id="gLop" style="width:auto"><option value="">Tất cả</option>${classes.map((c) => `<option ${c === lop ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          <span class="muted small">Mỗi ô là điểm cao nhất của học sinh ở đề đó (số nhỏ = số lần làm).</span></div>
        ${d.exams.length ? `<div class="table-wrap"><table class="gb"><thead><tr><th>#</th><th>Họ tên</th><th>Lớp</th>${d.exams.map((e) => `<th class="num" title="${esc(e.tieuDe)}">${esc(e.tieuDe.length > 18 ? e.tieuDe.slice(0, 17) + '…' : e.tieuDe)}</th>`).join('')}<th class="num">TB</th></tr></thead><tbody>
          ${d.rows.map((r, i) => `<tr><td>${i + 1}</td><td class="nowrap">${esc(r.hoTen)}</td><td>${esc(r.lop)}</td>
            ${d.exams.map((e) => { const c = r.scores[e.id]; return `<td class="cell">${c ? `<span class="badge ${App.scoreClass(c.best)}">${fmtNum(c.best)}</span>${c.n > 1 ? `<sub class="muted"> ${c.n}</sub>` : ''}` : '<span class="muted">—</span>'}</td>`; }).join('')}
            <td class="num"><b>${r.tb == null ? '—' : fmtNum(r.tb)}</b></td></tr>`).join('')}</tbody></table></div>` : '<div class="card empty">Lớp này chưa có kết quả nào.</div>'}`;
      document.getElementById('gLop').onchange = (e) => { store.set('ld_gb_lop', e.target.value); viewGradebook(); };
      document.getElementById('btnCsv').onclick = () => App.downloadCsv(`bang-diem-${lop || 'tat-ca'}.csv`, [['STT', 'Họ tên', 'Lớp'].concat(d.exams.map((e) => e.tieuDe), ['Điểm TB', 'Số đề đã làm'])]
        .concat(d.rows.map((r, i) => [i + 1, r.hoTen, r.lop].concat(d.exams.map((e) => (r.scores[e.id] ? fmtNum(r.scores[e.id].best) : '')), [r.tb == null ? '' : fmtNum(r.tb), r.soDe]))));
    } catch (e) { $app.innerHTML = errorBox(e); }
  }

  /* ================= CÀI ĐẶT ================= */
  const SETTING_UI = {
    TEN_UNG_DUNG: { label: 'Tên trang web' },
    TEN_GIAO_VIEN: { label: 'Tên giáo viên', hint: 'Không hiển thị trên trang học sinh (chỉ dùng nội bộ)' },
    HIEN_BANG_XEP_HANG: { label: 'Bảng xếp hạng cho học sinh', yesno: ['Hiện', 'Ẩn'], hint: 'Ẩn thì em không thấy mục Xếp hạng. Thầy luôn xem được kết quả đủ tên ở tab Kết quả.' },
    BXH_AN_TEN: { label: 'Tên trên bảng xếp hạng', yesno: ['Viết tắt (Nguyễn V. An)', 'Đầy đủ'], hint: 'Từ Pha 15: chỉ áp dụng cho đề Kiểm tra (đề Thi đua, Luyện tập luôn hiện biệt danh). Em luôn thấy tên đủ của mình.' },
    GUI_EMAIL_KHI_NOP: { label: 'Gửi email cho giáo viên mỗi khi có bài nộp', yesno: ['Có', 'Không'] },
    EMAIL_GIAO_VIEN: { label: 'Email Google của giáo viên', hint: 'Dùng để đăng nhập trang quản trị bằng Google và nhận email báo kết quả. Nhiều email cách nhau dấu phẩy.' },
    CHO_LIEN_KET_GOOGLE: { label: 'Học sinh tự liên kết Google (xác minh bằng PIN)', yesno: ['Cho phép', 'Không'] },
    GOOGLE_CLIENT_ID: { label: 'Google OAuth Client ID', hint: 'Để trống = tắt đăng nhập Google. Cách lấy: xem README, mục "Bật đăng nhập Google".' },
    KHO_CAU_HOI_ID: { label: 'Kho câu hỏi (id hoặc link file "KHO CÂU HỎI VẬT LÝ")', hint: 'Dán link Google Sheet của kho. Web chỉ đọc kho, không sửa.', wide: true, bank: true },
    THU_MUC_HINH_KHO_ID: { label: 'Thư mục hình của kho (id hoặc link thư mục "02. HÌNH VẼ")', hint: 'Để trống thì tìm hình theo tên file trên toàn Drive (chậm hơn).', wide: true, bank: true },
    CHO_LUYEN_TAP: { label: 'Mục Luyện tập cho học sinh', yesno: ['Bật', 'Tắt'], feat: 'practice', hint: 'Học sinh chỉ luyện các câu trong "Pool luyện tập" (tab Ngân hàng).' },
    LUYEN_NHANH: { label: 'Đề nhanh theo bài (P1, P2, P3, phút)', feat: 'practice', hint: 'Mặc định 7,1,2,10: 7 câu Phần I, 1 câu Phần II, 2 câu Phần III, 10 phút.' },
    BAT_SO_TAY: { label: 'Mục Sổ tay cho học sinh', yesno: ['Bật', 'Tắt'], feat: 'notebook', hint: 'Học sinh xem lại mọi câu đã làm sai và các loại lỗi hay mắc.' },
    TU_KHOA_DOC_SAI: { label: 'Sổ tay: từ khóa dễ đọc sai', feat: 'notebook', wide: true, hint: 'Cách nhau dấu ; (ví dụ: không;sai;ít nhất;làm tròn). Dùng cho công cụ "Tập gạch từ khóa".' },
    // Pha 8 vòng 2 (K-2); def = giá trị máy chủ dùng khi Sheet chưa có dòng (chưa chạy setup)
    CHO_BAO_LOI: { label: 'Học sinh được bấm "Báo lỗi câu này"', yesno: ['Bật', 'Tắt'], feat: 'reportQ', def: 'CO', hint: 'Ở trang xem đáp án, tối đa 10 lần một ngày mỗi em. Báo lỗi hiện ở tab Soát câu.' },
    TU_KHOA_CAN_SOAT: { label: 'Soát câu: cụm chữ cần giáo viên kiểm tra', feat: 'review', wide: true, def: 'CẦN GV KIỂM TRA; thầy kiểm tra giúp; Chưa tách được phương án', hint: 'Cách nhau dấu ;. Câu có cụm này trong Lời giải hoặc cột "Ghi chú phân loại" của kho vào nhóm "Ghi chú cần kiểm tra".' },
    // Pha 10: Thành tích (game hóa)
    CHO_THANH_TICH: { label: 'Thành tích (XP, nhân vật đồng hành) cho học sinh', yesno: ['Bật', 'Tắt'], feat: 'xp', def: 'KHONG', hint: 'Tắt thì học sinh không thấy ô nhân vật và mục Thành tích; XP vẫn được tính âm thầm. Câu thoại: sửa ở trang tính LoiThoai.' },
    XP_TOI_DA_NGAY: { label: 'Thành tích: XP tối đa mỗi ngày', feat: 'xp', def: '250', num: [50, 1000], hint: 'Từ 50 đến 1000. Mặc định 250.' },
    CHO_NHIEM_VU: { label: 'Nhiệm vụ ngày', yesno: ['Bật', 'Tắt'], feat: 'nhiemVu', def: 'CO', hint: 'Chỉ có tác dụng khi Thành tích đang bật. Mỗi em tối đa 3 nhiệm vụ/ngày theo điểm yếu. XP nhiệm vụ: +10 mỗi nhiệm vụ, +15 khi xong hết (không tính vào trần ngày).' },
    // Pha 12: chuỗi ngày + Cần nhắc
    CHUOI_NGAY_NGHI: { label: 'Chuỗi ngày: ngày nghỉ chung', feat: 'chuoi', def: '', wide: true, hint: 'Những ngày này không tính là lỡ chuỗi cho mọi em. Cách nhau dấu phẩy, khoảng ngày dùng gạch nối. Ví dụ: 20/11/2026, 05/02/2027-12/02/2027. Luật cố định: lỡ 2 ngày liền vẫn giữ chuỗi; từ ngày thứ 3 tự dùng thẻ giữ lửa (mỗi thứ Hai 1 thẻ, giữ tối đa 2); không trừ XP.' },
    NHAC_SAU_NGAY: { label: 'Cần nhắc: chưa học từ … ngày', feat: 'chuoi', def: '3', num: [2, 14], step: 1, hint: 'Từ 2 đến 14. Mặc định 3.' },
    NHAC_XP_TUAN: { label: 'Cần nhắc: XP tuần trước dưới', feat: 'chuoi', def: '50', num: [0, 1000], step: 10, hint: 'Một đề thi nghiêm túc khoảng 45 XP. 0 = không xét.' },
    NHAC_MAT_CHUOI: { label: 'Cần nhắc: vừa tắt lửa sau chuỗi từ … ngày', feat: 'chuoi', def: '5', num: [2, 365], step: 1, hint: 'Lửa tắt trong 7 ngày gần đây. Mặc định 5.' },
    // Pha 13: nhóm học
    CHO_NHOM: { label: 'Nhóm học cho học sinh', yesno: ['Bật', 'Tắt'], feat: 'nhom', def: 'CO', hint: 'Cần bật Thành tích. Tắt thì em không thấy nhóm; nhóm và thành viên vẫn giữ. Xếp nhóm ở Học sinh → Nhóm học.' },
    NHOM_TU_LAP: { label: 'Nhóm học: em tự lập nhóm bằng mã mời', yesno: ['Cho phép', 'Chỉ thầy xếp'], feat: 'nhom', def: 'CO', hint: 'Chỉ bạn cùng lớp vào được, nhóm tối đa 4 bạn, mỗi tuần em đổi nhóm tối đa 1 lần.' },
    NHOM_XP_TUAN: { label: 'Nhóm học: XP thưởng khi nhóm đạt mục tiêu tuần', feat: 'nhom', def: '30', num: [0, 200], step: 5, hint: 'Mỗi em có góp vào mục tiêu được nhận (ngoài trần XP ngày). Từ 0 đến 200. Mặc định 30.' },
    // Pha 14: huy hiệu
    CHO_HUY_HIEU: { label: 'Huy hiệu cho học sinh', yesno: ['Bật', 'Tắt'], feat: 'huyHieu', def: 'CO', hint: 'Cần bật Thành tích. Tắt thì em không thấy huy hiệu; huy hiệu vẫn được ghi âm thầm. Tên, biểu tượng, cách mở và bật/tắt từng huy hiệu: sửa ở trang tính HuyHieu (điều kiện mở nằm trong code).' },
    HH_NGAY_TET: { label: 'Huy hiệu: ngày mùng 1 Tết năm nay', feat: 'huyHieu', def: '06/02/2027', hint: 'Ghi dạng 06/02/2027. Dùng cho một huy hiệu ẩn (nộp bài nghiêm túc mùng 1 Tết).' },
    // Pha 15: loại đề, biệt danh, XP tuần
    CHO_XH_XP_TUAN: { label: 'Xếp hạng XP tuần', yesno: ['Bật', 'Tắt'], feat: 'loaiDe', def: 'CO', hint: 'Cần bật Thành tích và Bảng xếp hạng. Em xem XP tuần theo lớp hoặc cả trường, hiện biệt danh, tính lại từ 0 mỗi thứ Hai.' },
    BIET_DANH_TU_CAM: { label: 'Từ cấm trong biệt danh', feat: 'loaiDe', def: '', wide: true, hint: 'Thêm từ, cách nhau dấu phẩy. Máy đã có sẵn danh sách từ tục cơ bản (có dấu và không dấu). Biệt danh đang dùng không tự đổi: thầy sửa ở Học sinh.' },
    // Pha 16: học cùng nhau
    CHO_HOI_DAP: { label: 'Hỏi đáp trong nhóm', yesno: ['Bật', 'Tắt'], feat: 'hoiDap', def: 'CO', hint: 'Cần bật Thành tích và Nhóm học. Em hỏi nhóm câu đã làm sai (sau khi được xem lời giải), bạn giảng bằng chữ hoặc ảnh. Tắt thì ẩn nút Hỏi nhóm; dữ liệu giữ nguyên. Xem ở Học sinh → Hỏi đáp.' },
    CHO_PHONG_HOC: { label: 'Phòng học chung', yesno: ['Bật', 'Tắt'], feat: 'hoiDap', def: 'CO', hint: 'Cả nhóm hẹn giờ cùng làm một đề (đề nhanh một bài hoặc câu cả nhóm hay sai), nộp xong xem mỗi câu mấy bạn đúng (không tên, không điểm). Đủ bạn làm xong: mỗi em +10 XP.' },
    HOI_DAP_XP: { label: 'Hỏi đáp: XP mỗi lần giảng được "Hiểu rồi"', feat: 'hoiDap', def: '10', num: [0, 50], step: 1, hint: 'Mỗi câu hỏi chỉ một lời giảng được XP. Thầy giảng không có XP. Từ 0 đến 50.' },
    HOI_DAP_XP_NGAY: { label: 'Hỏi đáp: XP giảng tối đa mỗi ngày', feat: 'hoiDap', def: '30', num: [0, 200], step: 5, hint: 'Vẫn nằm trong trần XP ngày chung. Từ 0 đến 200.' },
    // Pha 17: thưởng điểm thi cao
    CHO_THUONG_DIEM_CAO: { label: 'Thưởng điểm thi cao (Đỉnh, Bứt phá)', yesno: ['Bật', 'Tắt'], feat: 'thuongDiem', def: 'CO', hint: 'Cần bật Thành tích. Chỉ đề Kiểm tra từ 20 câu, lượt đầu. Đỉnh: vinh danh lớp + khung vàng 7 ngày. Bứt phá: +1 thẻ giữ lửa (tối đa 3) + mở nền tên. Không cộng XP. Tắt thì ẩn vinh danh, khung vàng, nền tên; dữ liệu giữ nguyên. Tắt Bảng xếp hạng thì thẻ Vinh danh lớp cũng ẩn. Xem ở Kết quả (chọn đề Kiểm tra).' },
    DINH_DIEM: { label: 'Đỉnh: mốc điểm', feat: 'thuongDiem', def: '8.5', num: [5, 10], step: 0.25, dec: true, hint: 'Lượt đầu đạt từ điểm này là Đỉnh. Từ 5 đến 10.' },
    DINH_TOP: { label: 'Đỉnh: top của mỗi lớp', feat: 'thuongDiem', def: '3', num: [0, 20], step: 1, hint: 'Top N của lớp cũng là Đỉnh (bằng điểm thì ai nhanh hơn đứng trên), chỉ khi lớp có từ 10 bài hợp lệ. 0 = không xét top.' },
    BUT_PHA_DIEM: { label: 'Bứt phá: cao hơn điểm tốt nhất cũ (điểm)', feat: 'thuongDiem', def: '1', num: [0.25, 10], step: 0.25, dec: true, hint: 'So với lượt đầu các đề Kiểm tra từ 20 câu trước đó của em. Từ 0,25 đến 10.' },
    // Pha 18: nước rút trước kỳ thi (kỳ thi khai ở khung "Kỳ thi" bên dưới)
    CHO_NUOC_RUT: { label: 'Chế độ nước rút trước kỳ thi', yesno: ['Bật', 'Tắt'], feat: 'nuocRut', def: 'CO', hint: 'Cần bật Thành tích. Trong những ngày trước kỳ thi thầy khai: thẻ Nước rút thay dòng nhiệm vụ ở trang chủ (đếm ngược, bài hôm nay, nhiệm vụ tăng cường +25 XP), bản đồ chương, đề thi thử hằng tuần. Chưa khai kỳ thi thì không có gì thay đổi.' },
    NUOC_RUT_SO_NGAY: { label: 'Nước rút: bắt đầu trước kỳ thi (ngày)', feat: 'nuocRut', def: '30', num: [3, 120], step: 1, hint: 'Mặc định cho kỳ không ghi số ngày riêng. Từ 3 đến 120.' },
    THI_THU_SO_PHUT: { label: 'Đề thi thử: thời gian (phút)', feat: 'nuocRut', def: '50', num: [10, 90], step: 5, hint: 'Đề 28 câu (18/4/6) như đề tốt nghiệp. Từ 10 đến 90.' },
    THI_THU_CHUONG: { label: 'Đề thi thử: chương ra đề', feat: 'nuocRut', def: '', wide: true, hint: 'Trống = mọi chương của khối trong kho luyện tập. Ghi tên chương cách nhau dấu phẩy để giới hạn, VD: Vật lí nhiệt, Khí lí tưởng.' },
    // Pha 19: thử thách
    CHO_THU_THACH: { label: 'Thử thách tháng, thử thách lớp', yesno: ['Bật', 'Tắt'], feat: 'thuThach', def: 'CO', hint: 'Cần bật Thành tích. Thử thách tháng máy tự mở; thử thách lớp thầy mở ở Học sinh → Thử thách. Tắt thì không hiện và không đếm.' },
    THU_THACH_NGAY: { label: 'Thử thách tháng: số ngày học', feat: 'thuThach', def: '21', num: [3, 31], step: 1, hint: 'Tháng ngắn hoặc nhiều ngày nghỉ chung thì tự giảm. Từ 3 đến 31.' },
    THU_THACH_XP_LOP: { label: 'Thử thách lớp: XP khi lớp đạt mốc', feat: 'thuThach', def: '50', num: [0, 200], step: 5, hint: 'Cho mỗi em góp từ nửa phần trung bình (ngoài trần XP ngày). Từ 0 đến 200.' },
    HOI_DAP_TU_CAM: { label: 'Từ cấm trong hỏi đáp', feat: 'hoiDap', def: '', wide: true, hint: 'Thêm từ, cách nhau dấu phẩy. Máy có sẵn danh sách từ tục (như biệt danh), chặn cả số điện thoại và đường link. Ảnh hỏi đáp lưu ở thư mục Drive "Luyện đề — Ảnh hỏi đáp nhóm", không chia sẻ công khai.' }
  };

  async function viewSettings() {
    $app.onclick = null;
    $app.innerHTML = loadingHtml();
    try {
      const rows = await api('adminGetSettings');
      const ov = await api('adminOverview');
      const val = {};
      rows.forEach((r) => { val[r.khoa] = r.giaTri; });
      const yes = (v) => ['CO', 'CÓ', 'TRUE', '1'].includes(String(v).toUpperCase());
      $app.innerHTML = `<h1>Cài đặt</h1>
        <div class="card"><h2>Chung</h2><div class="form-grid">
          ${Object.keys(SETTING_UI).filter((k) => (!SETTING_UI[k].bank || k in val || App.has('bank')) && (!SETTING_UI[k].feat || k in val || App.has(SETTING_UI[k].feat))).map((k) => {
            const u = SETTING_UI[k];
            const v = k in val ? val[k] : (u.def || '');
            const input = u.yesno ? `<select data-k="${k}"><option value="CO">${u.yesno[0]}</option><option value="KHONG" ${yes(v) ? '' : 'selected'}>${u.yesno[1]}</option></select>`
              : u.dec ? `<input data-k="${k}" inputmode="decimal" autocomplete="off" value="${esc(v || '')}">` // Pha 17: gõ được 8,5
              : u.num ? `<input data-k="${k}" type="number" inputmode="numeric" min="${u.num[0]}" max="${u.num[1]}" step="${u.step || 10}" value="${esc(v || '')}">`
              : `<input data-k="${k}" value="${esc(v || '')}">`;
            return `<div class="field" ${k === 'GOOGLE_CLIENT_ID' || k === 'EMAIL_GIAO_VIEN' || u.wide ? 'style="grid-column:1/-1"' : ''}><label>${u.label}</label>${input}${u.hint ? `<span class="hint">${u.hint}</span>` : ''}</div>`;
          }).join('')}</div>
          <button class="btn btn-primary" id="btnSaveSet">Lưu cài đặt</button></div>
        ${App.has('nuocRut') ? `<div class="card" id="nrKy"><div class="gm-hd-sec"><h2 style="margin:0">⏳ Kỳ thi (nước rút)</h2><button class="btn btn-sm btn-primary" id="nrKyThem">+ Thêm kỳ thi</button></div><div id="nrKyBody">${loadingHtml()}</div></div>` : ''}
        ${App.has('xp') ? '<div class="card" id="xpWeek"><h2>XP tuần theo lớp</h2><div id="xpWeekBody">' + loadingHtml() + '</div></div>' : ''}
        <div class="card"><h2>Đổi mật khẩu quản trị</h2><div class="form-grid"><div class="field"><label>Mật khẩu mới</label><input id="newPw" type="password" autocomplete="new-password" minlength="6"></div>
          <div class="field"><label>Nhập lại</label><input id="newPw2" type="password" autocomplete="new-password"></div></div>
          <button class="btn" id="btnPw">Đổi mật khẩu</button></div>
        <div class="card"><h2>Dữ liệu</h2><p>Toàn bộ dữ liệu (học sinh, đề, câu hỏi, kết quả) nằm trong file Google Sheet của bạn. Có thể mở trực tiếp để xem, lọc, sắp xếp hoặc tải về Excel (Tệp → Tải xuống).</p>
          <a class="btn" href="${esc(ov.sheetUrl)}" target="_blank" rel="noopener">Mở Google Sheet ↗</a> <span class="muted small">Phiên bản máy chủ ${esc(ov.version)}</span></div>`;
      document.getElementById('btnSaveSet').onclick = (e) => withBusy(e.currentTarget, async () => {
        const settings = {};
        $app.querySelectorAll('[data-k]').forEach((el) => { settings[el.dataset.k] = el.value; });
        const bad = Object.keys(settings).find((k) => {
          const u = SETTING_UI[k];
          if (!u || !u.num || String(settings[k]).trim() === '') return false;
          if (u.dec) settings[k] = String(settings[k]).trim().replace(',', '.'); // Pha 17: số thập phân (8.5)
          const n = Number(settings[k]);
          return !(u.dec ? Number.isFinite(n) : Number.isInteger(n)) || n < u.num[0] || n > u.num[1];
        });
        if (bad) return toast(`${SETTING_UI[bad].label}: nhập ${SETTING_UI[bad].dec ? 'số' : 'số nguyên'} từ ${fmtNum(SETTING_UI[bad].num[0])} đến ${fmtNum(SETTING_UI[bad].num[1])}`, 'err');
        try {
          await api('adminSaveSettings', { settings }); bankMeta = null;
          try { sessionStorage.removeItem(RV_DEM_KEY); } catch (e2) { /* bỏ qua */ }
          // K-3 (Pha 6): tải lại cấu hình ngay (không chỉ xóa bản lưu) để tab Ngân hàng giữ "Đưa vào luyện tập" / "Pool luyện tập"
          store.del('ld_pub_t');
          if (!(await refreshPub())) { store.del('ld_pub'); }
          toast('Đã lưu cài đặt', 'ok');
          if (document.getElementById('xpWeek')) xpWeekLoad(ov.sheetUrl);
          nrKyLoad();
        } catch (err) { toast(err.message, 'err'); }
      });
      if (document.getElementById('xpWeek')) xpWeekLoad(ov.sheetUrl);
      nrKyLoad(); // Pha 18
      document.getElementById('btnPw').onclick = (e) => withBusy(e.currentTarget, async () => {
        const a = document.getElementById('newPw').value, b = document.getElementById('newPw2').value;
        if (a.length < 6) return toast('Mật khẩu cần ít nhất 6 kí tự', 'err');
        if (a !== b) return toast('Hai lần nhập không khớp', 'err');
        try { await api('adminSaveSettings', { settings: { MAT_KHAU_QUAN_TRI: a } }); toast('Đã đổi mật khẩu', 'ok'); document.getElementById('newPw').value = document.getElementById('newPw2').value = ''; } catch (err) { toast(err.message, 'err'); }
      });
    } catch (e) { $app.innerHTML = errorBox(e); }
  }

  /* Pha 10: bảng XP tuần theo lớp (tab Cài đặt). Em có XP tuần = 0 tô nhạt (Pha 12 dùng cho danh sách "Cần nhắc"). */
  let xpSheetUrl = '';
  async function xpWeekLoad(sheetUrl) {
    if (sheetUrl) xpSheetUrl = sheetUrl;
    const body = document.getElementById('xpWeekBody');
    if (!body) return;
    try {
      const sts = await getStudents();
      const classes = [...new Set(sts.map((s) => s.lop))].sort((a, b) => a.localeCompare(b, 'vi'));
      let lop = store.get('ld_xp_lop', classes[0] || '');
      if (classes.indexOf(lop) < 0) lop = classes[0] || '';
      body.innerHTML = `<div class="row" style="margin-bottom:10px"><label for="xpLop">Lớp</label><select id="xpLop" style="width:auto">${classes.map((c) => `<option ${c === lop ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div><div id="xpWeekTbl">${loadingHtml()}</div>`;
      document.getElementById('xpLop').onchange = (e) => { store.set('ld_xp_lop', e.target.value); xpWeekLoad(); };
      const d = await api('adminXpLop', { lop });
      const tbl = document.getElementById('xpWeekTbl');
      if (!tbl) return;
      const NV = window.NhanVat;
      const capText = (r) => r.cap + (NV && r.nhanVat ? ' · ' + NV.tenCap(r.nhanVat, r.cap) : '');
      const n = (x) => Math.round(+x || 0).toLocaleString('vi-VN');
      const nvCol = App.has('nhiemVu') && !!d.nhiemVu; // Pha 11 (giáo viên tắt CHO_NHIEM_VU → ẩn 2 cột)
      const hhCol = App.has('huyHieu') && d.hocSinh.some((r) => r.huyHieu); // Pha 14
      tbl.innerHTML = (d.bat ? '' : '<div class="notice" style="margin-bottom:10px">Học sinh chưa thấy mục Thành tích (công tắc đang tắt); XP vẫn được tính âm thầm.</div>')
        + (d.hocSinh.length ? `<div class="table-wrap"><table class="gm-tbl"><thead><tr><th>Học sinh</th><th>Cấp</th><th class="n">XP tuần này</th><th class="n">XP tuần trước</th><th class="n">Tổng XP</th>${nvCol ? '<th class="n" title="Số nhiệm vụ xong / được giao hôm nay">NV hôm nay</th><th class="n" title="Số ngày trong tuần xong đủ nhiệm vụ">Ngày đủ NV</th>' : ''}${hhCol ? '<th class="n" title="Số huy hiệu đã có · mở trong 7 ngày qua (không tính phần tính lại từ bài cũ)">🏅 Huy hiệu</th>' : ''}</tr></thead><tbody>
          ${d.hocSinh.map((r) => `<tr class="${r.xpTuan ? '' : 'gm-zero'}"><td>${hhCol ? `<button type="button" class="linklike" data-hhem="${esc(r.id)}" title="Xem bộ sưu tập huy hiệu"><b>${esc(r.hoTen)}</b></button>` : esc(r.hoTen)}</td><td class="nowrap">${esc(capText(r))}</td><td class="n">${n(r.xpTuan)}</td><td class="n">${n(r.xpTuanTruoc)}</td><td class="n">${n(r.xp)}</td>${nvCol ? `<td class="n">${r.nvHomNay ? r.nvHomNay[0] + '/' + r.nvHomNay[1] : '–'}</td><td class="n">${n(r.nvTuan || 0)}/7</td>` : ''}${hhCol ? `<td class="n nowrap">${r.huyHieu ? n(r.huyHieu.tong) + (r.huyHieu.tuan ? ` · <b>+${n(r.huyHieu.tuan)}</b> tuần này` : '') : '–'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`
          : '<div class="empty">Lớp này chưa có học sinh.</div>')
        + `<div class="muted small" style="margin-top:6px">Trần ${n(d.tran)} XP/ngày · Câu thoại: ${d.soCauThoai ? n(d.soCauThoai) + ' câu trong trang tính LoiThoai' : 'đang dùng câu mặc định (trang tính LoiThoai trống)'}. Tuần tính từ thứ Hai.${xpSheetUrl ? ` <a href="${esc(xpSheetUrl)}" target="_blank" rel="noopener" id="xpOpenSheet">Mở Sheet để sửa câu thoại (trang LoiThoai) ↗</a>` : ''}</div>`;
      if (hhCol || (App.has('huyHieu') && d.huyHieu)) hhLopLoad(lop, tbl, d.huyHieu);
      tbl.querySelectorAll('[data-hhem]').forEach((b) => { b.onclick = () => hhEmModal(b.dataset.hhem); });
    } catch (e) {
      const tbl = document.getElementById('xpWeekTbl') || body;
      tbl.innerHTML = `<div class="notice err">${esc(e.message)}</div>`;
    }
  }

  /* Pha 14: huy hiệu mới tuần này (để thầy khen trên lớp) + bộ sưu tập một em. */
  const HH_HANG = { thuong: 'Thường', hiem: 'Hiếm', quy: 'Quý', an: 'Ẩn', dong: 'Đồng', bac: 'Bạc', vang: 'Vàng' };
  const hhMd = (b, cls) => `<span class="gm-hh ${esc(b.hang || '')} ${cls || ''}" aria-hidden="true">${esc(b.icon || '🏅')}</span>`;
  const hhNgayNgan = (d) => {
    const t = new Date().toLocaleDateString('sv-SE'), hq = new Date(Date.now() - 864e5).toLocaleDateString('sv-SE');
    if (d === t) return 'hôm nay';
    if (d === hq) return 'hôm qua';
    const p = String(d).split('-'); return p.length === 3 ? `${p[2]}/${p[1]}` : '';
  };
  async function hhLopLoad(lop, tbl, bat) {
    const box = document.createElement('div');
    box.id = 'hhLop'; box.style.marginTop = '14px';
    box.innerHTML = loadingHtml();
    tbl.appendChild(box);
    try {
      const d = await api('adminHuyHieuLop', { lop });
      if (!box.isConnected) return;
      const ds = d.moiTuan || [];
      box.innerHTML = `<b>🏅 Huy hiệu mới tuần này</b> <span class="muted small">(7 ngày qua, để thầy khen trên lớp)</span>
        ${bat === false || d.bat === false ? '<div class="notice" style="margin:6px 0">Học sinh chưa thấy huy hiệu (Cài đặt "Huy hiệu cho học sinh" đang tắt hoặc Thành tích đang tắt); huy hiệu vẫn được ghi âm thầm.</div>' : ''}
        ${ds.length ? `<ul class="gm-nh-feed" id="hhLopDs">${ds.map((x) => `<li><span style="color:var(--text);display:flex;gap:8px;align-items:center">${hhMd(x, 'sm')}<span><button type="button" class="linklike" data-hhem="${esc(x.studentId)}"><b>${esc(x.hoTen)}</b></button> · ${esc(x.ten)}</span></span><span>${esc(hhNgayNgan(x.ngay))}</span></li>`).join('')}</ul>`
          : '<div class="muted small" style="margin-top:4px">Tuần này lớp chưa có em nào mở huy hiệu mới.</div>'}
        <div class="muted small" style="margin-top:6px">Bấm tên một em để xem đủ bộ sưu tập. Trang tính HuyHieu: ${Math.round(+d.soDong || 0)} dòng (sửa tên, biểu tượng, tắt huy hiệu không hợp).</div>`;
      box.querySelectorAll('[data-hhem]').forEach((b) => { b.onclick = () => hhEmModal(b.dataset.hhem); });
    } catch (e) { if (box.isConnected) box.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; }
  }
  async function hhEmModal(sid) {
    let v;
    try { v = await api('adminHuyHieuEm', { studentId: sid }); } catch (e) { toast(e.message, 'err'); return; }
    const n = (x) => Math.round(+x || 0).toLocaleString('vi-VN');
    const fmt = (d) => { const p = String(d || '').split('-'); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : ''; };
    const it = (b) => `<div class="gm-hh-it" title="${esc(b.moTa || '')}">${hhMd(b, b.ngay ? '' : 'khoa')}<b>${esc(b.ten)}</b><span class="muted">${b.ngay ? esc(fmt(b.ngay)) : b.tienDo ? n(b.tienDo[0]) + '/' + n(b.tienDo[1]) : 'chưa mở'}</span></div>`;
    const bo = (v.bo || []).filter((b) => b.ma !== 'chuong' && b.n > 0).map((b) => `<details class="gm-hh-gvbo"${b.co ? ' open' : ''}><summary><b>${esc(b.icon)} ${esc(b.ten)}</b> <span class="muted small">${n(b.co)}/${n(b.n)}</span></summary>
      <div class="gm-hh-grid">${(v.ds || []).filter((x) => x.bo === b.ma).map(it).join('')}</div></details>`).join('');
    const H = v.chHang || [];
    const ch = (v.ch || []).length ? `<details class="gm-hh-gvbo" open><summary><b>📖 Chương</b> <span class="muted small">${n(((v.bo || []).find((b) => b.ma === 'chuong') || {}).co)}</span></summary>
      ${(v.ch || []).map((c) => `<div class="gm-hh-ch"><div><b>${esc(c.icon)} ${esc(c.ten)}</b>${c.lop ? ` <span class="muted small">lớp ${esc(c.lop)}</span>` : ''}<div class="muted small">${n(c.n)} câu gần nhất · ${n(c.tl)}% · ${n(c.d)} câu đúng · ${n(c.vd)} câu vận dụng</div></div>
        <div class="m">${H.map((g) => `<span title="${esc(g.ten)}${c.hang[g.hang] ? ' · ' + esc(fmt(c.hang[g.hang])) : ''}">${hhMd({ icon: g.icon, hang: g.hang }, 'sm' + (c.hang[g.hang] ? '' : ' khoa'))}</span>`).join('')}</div></div>`).join('')}</details>` : '';
    modal(`<h2 style="margin-bottom:2px">🏅 ${esc(v.hoTen)} <span class="muted small">${esc(v.lop || '')}</span></h2>
      <div class="muted small">${n(v.tong)} / ${n(v.toiDa)} huy hiệu · thầy thấy cả huy hiệu ẩn · em đang trưng: ${(v.trung || []).length ? (v.trung || []).map((b) => esc(b.icon + ' ' + b.ten)).join(', ') : 'không'}</div>
      <div id="hhEm" style="max-height:62vh;overflow:auto;margin-top:8px">${bo}${ch}</div>
      <div class="modal-actions"><button class="btn" data-close="">Đóng</button></div>`, { wide: true });
  }

  boot();
})();
