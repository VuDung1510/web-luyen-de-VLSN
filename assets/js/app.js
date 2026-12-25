/* Trang học sinh */
(function () {
  'use strict';
  if (!App.soTay && App.taiLaiBanMoi()) return; // trang cũ còn nhớ trong máy, thiếu so-tay.js
  const { api, esc, fmtNum, fmtClock, rich, math, toast, modal, confirmBox, loadingHtml, withBusy, store, cached } = App;
  App.tokenKey = 'ld_token';
  const $app = document.getElementById('app');
  const ATTEMPT_KEY = 'ld_attempt';
  let pub = { appName: 'Luyện đề Vật lý', googleClientId: '', showLeaderboard: true };
  let user = store.get('ld_user', null);
  let timerId = null;
  // Pha 9: công cụ nháp/máy tính và bộ đếm rời trang của bài đang làm (gỡ khi rời trang làm bài)
  let examTools = null, examVis = null;
  function leaveExamUi() {
    if (examTools) { examTools.destroy(); examTools = null; }
    if (examVis) { document.removeEventListener('visibilitychange', examVis); window.removeEventListener('pagehide', examVis); examVis = null; }
  }
  if (user) App.setCacheScope('local', user.id);
  /** Bài của em chưa nộp trên máy này: đang làm dở, hoặc đã hết giờ dưới 5 giờ (mở ra thì tự nộp). Mỗi máy chỉ giữ một bài. */
  function baiDo() {
    const p = store.get(ATTEMPT_KEY, null);
    return p && user && p.studentId === user.id && p.endAt + 5 * 3600000 > Date.now() ? p : null;
  }
  const hetGio = (p) => p.endAt <= Date.now();
  /**
   * Bài luyện mở ra mà chưa trả lời câu nào (nhất là "Sửa câu sai", vào thẳng không hỏi): bỏ được, khỏi phải nộp bài trống.
   * Đề thi, đề thi thử, đề chung của nhóm thì không. Máy chủ chưa ghi gì cho tới lúc nộp.
   */
  const boDuoc = (p) => !!p && !!p.practice && !p.phong && p.kieu !== 'THI_THU' && !hetGio(p)
    && !Object.values(p.answers || {}).some((a) => (Array.isArray(a) ? a.some(Boolean) : a != null && String(a).trim() !== ''));
  function boBaiDo() {
    clearInterval(timerId);
    store.del(ATTEMPT_KEY);
    if (window.ExamTools) window.ExamTools.clearDraft();
    leaveExamUi();
    toast('Đã thoát bài luyện. Em chọn bài khác nhé.');
  }
  const boBaiNut = (p) => (boDuoc(p) ? '<button class="btn" type="button" data-bobai>Bỏ bài đó</button>' : '');
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-bobai]')) return;
    if (boDuoc(baiDo())) boBaiDo(); // đã làm ở thẻ khác thì giữ bài
    route();
  });
  /** Còn bài chưa nộp thì không cho mở bài mới (mở là mất bài cũ). */
  function vuongBaiDo() {
    const p = baiDo();
    if (p) toast(hetGio(p) ? `Bài "${p.exam.tieuDe}" đã hết giờ mà chưa nộp. Về trang chủ nộp bài đó trước nhé.` : boDuoc(p) ? 'Em đang làm dở một bài. Về trang chủ làm tiếp hoặc bỏ bài đó nhé.' : 'Em đang làm dở một bài. Nộp bài đó trước nhé.', 'err');
    return !!p;
  }

  App.setAuthErrorHandler((msg) => { logout(true); toast(msg, 'err'); });

  /* ---------- khởi động ---------- */
  async function boot() {
    if (!App.CFG.API_URL) {
      $app.innerHTML = `<div class="card narrow"><h1>Chưa kết nối máy chủ</h1>
        <p>Trang web cần được nối với máy chủ Google Apps Script trước khi dùng.</p>
        <p class="muted">Giáo viên: mở file <code>assets/js/config.js</code> và dán URL ứng dụng web vào <code>API_URL</code>. Xem hướng dẫn trong README.</p></div>`;
      return;
    }
    const saved = store.get('ld_pub', null);
    if (saved) applyPub(saved);
    // Không gọi lại publicConfig nếu bản lưu mới hơn 10 phút (bootstrap cũng trả cấu hình).
    // K-2 (Pha 6): bản lưu là của máy chủ cũ (không có features) thì luôn hỏi lại — giáo viên vừa triển khai máy chủ mới
    // thì F5 là thấy ngay, không phải chờ bản lưu hết hạn.
    if (!App.pubFresh() || !(saved && Array.isArray(saved.features))) refreshPub();
    window.addEventListener('hashchange', dongHop); // đứng trước route: hộp do màn mới mở không bị đóng nhầm
    window.addEventListener('hashchange', route);
    route();
    booted = true;
  }
  let booted = false;

  function refreshPub() {
    return api('publicConfig', {}, { tokenKey: false, retries: 2 }).then((p) => { App.savePub(p); applyPub(p); }).catch(() => {});
  }

  function applyPub(p) {
    const featuresChanged = JSON.stringify((pub && pub.features) || null) !== JSON.stringify(p.features || null);
    // đã biết máy chủ (bản lưu có version) rồi thấy danh sách tính năng khác: máy chủ vừa được cập nhật / quay về
    const serverSwitched = featuresChanged && !!(pub && pub.version);
    pub = p;
    if (serverSwitched && user && booted && !store.get('ld_attempt', null) && !/^#\/(lam-bai|luyen-tap\/lam)/.test(location.hash)) {
      // K-2: máy chủ vừa đổi (cũ → mới): vẽ lại màn đang xem theo tính năng mới (không đụng bài đang làm)
      setTimeout(route, 0);
    } else if (featuresChanged && user) {
      renderUserBox();
      // N-2: cấu hình máy chủ về sau lần vẽ đầu → vẽ lại Kết quả để có cả bài luyện
      if (/^#\/lich-su/.test(location.hash) && !document.querySelector('[data-kq-luyen]') && App.has('practice')) { App.newView(); viewHistory(); }
    }
    document.getElementById('appName').textContent = p.appName;
    document.title = p.appName;
    // Luyện tập: máy chủ có tính năng "practice" VÀ giáo viên bật CHO_LUYEN_TAP (máy chủ 1.0.0: không có mục này)
    const np = document.getElementById('navPractice');
    if (np) np.classList.toggle('hidden', !practiceAllowed(p));
    // Sổ tay (Pha 7): máy chủ có tính năng "notebook" VÀ giáo viên không tắt BAT_SO_TAY
    const nn = document.getElementById('navNotebook');
    if (nn) nn.classList.toggle('hidden', !notebookAllowed(p));
    // Nhóm (Pha 20, A2): có mục riêng khi nhóm học đang bật. Thành tích mở từ dòng nhân vật ở trang chủ
    const ng = document.getElementById('navGroup');
    if (ng) ng.classList.toggle('hidden', !nhOn(p));
    if (!hhOn(p)) hhDot(0); // Pha 14
    // Pha 5: chân trang là chữ thương hiệu cố định trong index.html — không ghi tên giáo viên
  }

  function practiceAllowed(p) {
    p = p || pub;
    return App.has('practice') && !!(p && p.practice);
  }

  function notebookAllowed(p) {
    p = p || pub;
    return App.has('notebook') && !!(p && p.notebook);
  }

  function renderUserBox() {
    const box = document.getElementById('userBox');
    const nav = document.getElementById('nav');
    if (!user) { box.innerHTML = ''; nav.classList.add('hidden'); return; }
    nav.classList.remove('hidden');
    const ten = user.hoTen.trim().split(/\s+/).slice(-1)[0] || '?';
    // Nút Đổi PIN chỉ hiện khi máy chủ có tính năng changePin (máy chủ 1.0.0 thì ẩn)
    box.innerHTML = `<button type="button" class="tk-nut" id="btnUser" aria-haspopup="true" aria-expanded="false" aria-controls="userMenu" aria-label="Tài khoản của em: ${esc(user.hoTen)}"><b aria-hidden="true">${esc(ten.charAt(0).toUpperCase())}</b><span aria-hidden="true">${esc(ten)}</span></button>
      <div class="tk-menu hidden" id="userMenu"><div class="tk-ten"><b>${esc(user.hoTen)}</b><span class="muted small">Lớp ${esc(user.lop)}</span></div>
        ${App.has('changePin') ? '<button type="button" class="btn" id="btnPin">Đổi PIN</button>' : ''}<button type="button" class="btn" id="btnLogout">Đăng xuất</button></div>`;
    const bu = document.getElementById('btnUser');
    bu.onclick = () => userMenu(document.getElementById('userMenu').classList.contains('hidden'));
    const bp = document.getElementById('btnPin');
    if (bp) bp.onclick = () => { userMenu(false); changePinDialog(); };
    document.getElementById('btnLogout').onclick = async () => {
      userMenu(false);
      if (await confirmBox('Đăng xuất?', 'Em muốn đăng xuất?', 'Đăng xuất')) logout();
    };
  }
  function userMenu(open) {
    const m = document.getElementById('userMenu'), b = document.getElementById('btnUser');
    if (!m || !b) return;
    m.classList.toggle('hidden', !open);
    b.setAttribute('aria-expanded', String(!!open));
  }
  document.addEventListener('click', (e) => { if (!e.target.closest('#userBox')) userMenu(false); });
  document.addEventListener('focusin', (e) => { if (!e.target.closest('#userBox')) userMenu(false); });
  document.addEventListener('keydown', (e) => {
    const m = document.getElementById('userMenu');
    if (e.key === 'Escape' && m && !m.classList.contains('hidden')) { userMenu(false); document.getElementById('btnUser').focus(); }
  });

  function changePinDialog() {
    modal(`<h2>Đổi mã PIN</h2>
      <div class="field"><label for="pOld">PIN hiện tại</label><input id="pOld" class="pin-input" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password"></div>
      <div class="field"><label for="pNew">PIN mới (4 số)</label><input id="pNew" class="pin-input" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></div>
      <div class="field"><label for="pNew2">Nhập lại PIN mới</label><input id="pNew2" class="pin-input" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></div>
      <p class="muted small">Không dùng PIN dễ đoán như 0000, 1111, 1234. Quên PIN thì nhờ giáo viên đặt lại.</p>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="pGo">Đổi PIN</button></div>`, {
      onOpen(m, close) {
        m.querySelectorAll('input').forEach((i) => { i.oninput = () => { i.value = i.value.replace(/\D/g, '').slice(0, 4); }; });
        m.querySelector('#pOld').focus();
        m.querySelector('#pGo').onclick = (e) => withBusy(e.currentTarget, async () => {
          const o = m.querySelector('#pOld').value, n = m.querySelector('#pNew').value, n2 = m.querySelector('#pNew2').value;
          if (!/^\d{4}$/.test(o) || !/^\d{4}$/.test(n)) return toast('PIN gồm đúng 4 chữ số', 'err');
          if (n !== n2) return toast('Hai lần nhập PIN mới không khớp', 'err');
          try {
            await api('changePin', { oldPin: o, newPin: n });
            close('ok');
            toast('Đã đổi PIN. Lần sau hãy đăng nhập bằng PIN mới.', 'ok');
          } catch (err) {
            if (err.unsupported) { close(null); renderUserBox(); toast('Chức năng đổi PIN sẽ có sau khi giáo viên cập nhật máy chủ.'); return; }
            toast(err.message, 'err');
          }
        });
      }
    });
  }

  function logout(silent) {
    store.del('ld_token'); store.del('ld_user'); store.del(ATTEMPT_KEY);
    App.clearCache();
    App.setCacheScope(null);
    homeInflight = null;
    user = null;
    hhMem = null; hhDot(0);
    if (!silent) toast('Đã đăng xuất');
    location.hash = '#/dang-nhap';
    route();
  }

  function setNav(key) {
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === key));
  }

  /** Chuyển màn: đóng các hộp nổi của màn cũ. */
  const dongHop = () => ['gmLevelUp', 'nvAllDlg', 'nvSheet', 'nhCvDlg', 'hhDlg', 'hhCoSanDlg', 'ldBdDlg'].forEach((id) => { const d = document.getElementById(id); if (d) d.remove(); });

  function route() {
    App.newView();
    clearInterval(timerId);
    leaveExamUi();
    document.getElementById('topbar').classList.remove('hidden');
    document.getElementById('footer').classList.remove('hidden');
    const h = location.hash.replace(/^#\/?/, '');
    const [page, arg] = h.split('/');
    nvMo = false;
    if (!/^thanh-tich\/huy-hieu/.test(h)) hhBoMo = false;
    if (!user || !store.get('ld_token')) { renderUserBox(); return viewLogin(); }
    renderUserBox();
    window.scrollTo(0, 0);
    switch (page) {
      case 'lam-bai': return viewExamIntro(decodeURIComponent(arg || ''));
      case 'ket-qua': setNav('result'); return arg ? viewResult(decodeURIComponent(arg)) : viewHistory();
      case 'luyen-tap': setNav('practice'); return viewPractice(arg || '');
      case 'so-tay': setNav('notebook'); return viewNotebook(arg || '');
      case 'lich-su': setNav('result'); return viewHistory();
      case 'thong-ke': setNav('result'); return viewStats();
      case 'bang-xep-hang': setNav('result'); return viewBoard(decodeURIComponent(arg || ''));
      case 'nhom': if (nhOn()) { setNav('group'); return viewAchieve('nhom'); } break;
      case 'thanh-tich': if (arg === 'nhiem-vu') { history.replaceState(null, '', '#/'); nvMo = true; break; } setNav(arg === 'nhom' ? 'group' : 'home'); return viewAchieve(arg || '');
      case 'nuoc-rut': if (nrOn()) { setNav('home'); return viewNuocRut(arg || ''); } break; // Pha 18
      case 'vinh-danh': if (tdOn()) { setNav('home'); return viewVinhDanh(); } break; // Pha 17
      case 'hoi-dap': setNav('group'); if (hdOn()) return viewHoiDap(decodeURIComponent(arg || '')); break; // Pha 16
      case 'hoi-nhom': setNav('group'); if (hdOn()) return viewHoiNhom(decodeURIComponent(arg || '')); break;
      case 'phong': setNav('group'); if (phOn()) return viewPhong(decodeURIComponent(arg || '')); break;
      default: break;
    }
    setNav('home'); return viewHome();
  }

  /* ---------- đăng nhập ---------- */
  function viewLogin() {
    $app.innerHTML = `<div class="narrow">
      <div class="card">
        <h1 style="text-align:center">Đăng nhập</h1>
        <p class="muted" style="text-align:center;margin-top:-4px">Chọn lớp, tên của em và nhập mã PIN</p>
        <div class="field"><label for="selClass">Lớp</label><select id="selClass"><option value="">Đang tải…</option></select></div>
        <div class="field"><label for="selStudent">Họ và tên</label><select id="selStudent" disabled><option value="">— Chọn lớp trước —</option></select></div>
        <div class="field"><label for="pin">Mã PIN (4 số)</label>
          <input id="pin" class="pin-input" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="••••">
          <span class="hint">Mặc định là ngày + tháng sinh. Ví dụ sinh ngày 05/03 → PIN là <b>0503</b>.</span></div>
        <button class="btn btn-primary btn-block" id="btnLogin">Đăng nhập</button>
        <div id="gArea" class="hidden"><div class="divider">hoặc</div><div class="gbtn" id="gBtn"></div></div>
      </div>
      <p class="muted small" style="text-align:center">Chưa có tài khoản hoặc quên PIN? Hãy báo giáo viên.</p>
    </div>`;
    const selC = document.getElementById('selClass');
    const selS = document.getElementById('selStudent');
    const pin = document.getElementById('pin');
    const last = store.get('ld_last', {});
    api('listClasses', {}, { tokenKey: false, retries: 2 }).then((cls) => {
      selC.innerHTML = '<option value="">— Chọn lớp —</option>' + cls.map((c) => `<option value="${esc(c)}" ${c === last.lop ? "selected" : ""}>${esc(c)}</option>`).join('');
      if (last.lop && cls.includes(last.lop)) loadStudents(last.lop, last.id);
    }).catch((e) => { selC.innerHTML = '<option value="">Lỗi tải danh sách</option>'; toast(e.message, 'err'); });
    function loadStudents(lop, sel) {
      selS.disabled = true;
      selS.innerHTML = '<option>Đang tải…</option>';
      api('listStudentsInClass', { lop }, { tokenKey: false, retries: 2 }).then((list) => {
        selS.innerHTML = '<option value="">— Chọn tên —</option>' + list.map((s) => `<option value="${esc(s.id)}" ${s.id === sel ? 'selected' : ''}>${esc(s.hoTen)}</option>`).join('');
        selS.disabled = false;
      }).catch((e) => toast(e.message, 'err'));
    }
    selC.onchange = () => selC.value ? loadStudents(selC.value) : (selS.innerHTML = '<option value="">— Chọn lớp trước —</option>', selS.disabled = true);
    pin.oninput = () => { pin.value = pin.value.replace(/\D/g, '').slice(0, 4); };
    const doLogin = (btn) => withBusy(btn, async () => {
      if (!selS.value) return toast('Hãy chọn lớp và họ tên', 'err');
      if (!/^\d{4}$/.test(pin.value)) return toast('PIN gồm 4 chữ số', 'err');
      try {
        const r = await api('loginPin', { studentId: selS.value, pin: pin.value }, { tokenKey: false });
        store.set('ld_last', { lop: selC.value, id: selS.value });
        loginDone(r);
      } catch (e) { toast(e.message, 'err'); pin.select(); }
    });
    document.getElementById('btnLogin').onclick = (e) => doLogin(e.currentTarget);
    pin.onkeydown = (e) => { if (e.key === 'Enter') doLogin(document.getElementById('btnLogin')); };
    if (pub.googleClientId) {
      document.getElementById('gArea').classList.remove('hidden');
      App.renderGoogleButton(document.getElementById('gBtn'), pub.googleClientId, onGoogle);
    }
  }

  async function onGoogle(credential) {
    try {
      const r = await api('loginGoogle', { credential, as: 'student' }, { tokenKey: false });
      if (r.token) return loginDone(r);
      if (!r.needLink) return toast('Email ' + r.email + ' chưa được gắn với học sinh nào. Hãy báo giáo viên hoặc đăng nhập bằng PIN.', 'err');
      linkDialog(credential, r.email);
    } catch (e) { toast(e.message, 'err'); }
  }

  function linkDialog(credential, email) {
    const cls = Array.from(document.querySelectorAll('#selClass option')).map((o) => o.value).filter(Boolean);
    modal(`<h2>Liên kết tài khoản Google</h2>
      <p>Email <b>${esc(email)}</b> chưa gắn với học sinh nào. Xác minh một lần bằng PIN để lần sau chỉ cần bấm "Đăng nhập bằng Google".</p>
      <div class="field"><label>Lớp</label><select id="lkClass"><option value="">— Chọn lớp —</option>${cls.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
      <div class="field"><label>Họ và tên</label><select id="lkStudent" disabled></select></div>
      <div class="field"><label>Mã PIN</label><input id="lkPin" class="pin-input" inputmode="numeric" maxlength="4"></div>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="lkGo">Liên kết & đăng nhập</button></div>`, {
      onOpen(m, close) {
        const c = m.querySelector('#lkClass'), s = m.querySelector('#lkStudent');
        c.onchange = async () => {
          const list = await api('listStudentsInClass', { lop: c.value }, { tokenKey: false });
          s.innerHTML = list.map((x) => `<option value="${esc(x.id)}">${esc(x.hoTen)}</option>`).join('');
          s.disabled = false;
        };
        m.querySelector('#lkGo').onclick = (e) => withBusy(e.currentTarget, async () => {
          try {
            const r = await api('linkGoogle', { credential, studentId: s.value, pin: m.querySelector('#lkPin').value }, { tokenKey: false });
            close('ok');
            toast('Đã liên kết Google thành công', 'ok');
            loginDone(r);
          } catch (err) { toast(err.message, 'err'); }
        });
      }
    });
  }

  function loginDone(r) {
    App.clearCache(); // không để sót dữ liệu của người dùng trước trên máy dùng chung
    store.set('ld_token', r.token);
    store.set('ld_user', r.user);
    user = r.user;
    App.setCacheScope('local', user.id);
    if (!location.hash || location.hash === '#/dang-nhap') location.hash = '#/';
    route();
  }

  /* ---------- trang chủ ---------- */
  // Máy chủ mới: 1 lần gọi bootstrap. Máy chủ cũ (1.0.0): listExams + myResults song song.
  let homeInflight = null;
  function loadHome() {
    if (homeInflight) return homeInflight;
    const uid = user && user.id;
    const mine = () => user && user.id === uid;
    const p = (async () => {
      if (App.canTry('bootstrap')) {
        try {
          const b = await api('bootstrap');
          if (b.pub) { App.savePub(b.pub); applyPub(b.pub); }
          if (!mine()) throw new Error('Đã đổi tài khoản.');
          if (b.me && b.me.id === user.id && (b.me.hoTen !== user.hoTen || b.me.lop !== user.lop)) {
            user = Object.assign({}, user, b.me); store.set('ld_user', user); renderUserBox();
          }
          return { exams: b.exams, results: b.results, xp: b.xp };
        } catch (e) { if (!e.unsupported) throw e; }
      }
      const [exams, results] = await Promise.all([api('listExams'), api('myResults')]);
      if (!mine()) throw new Error('Đã đổi tài khoản.');
      return { exams, results };
    })();
    homeInflight = p;
    p.then(() => { if (homeInflight === p) homeInflight = null; }, () => { if (homeInflight === p) homeInflight = null; });
    return p;
  }

  function viewHome() {
    return cached('home', loadHome, renderHome, { skeleton: () => { $app.innerHTML = App.skeletonHtml('home'); } })
      .catch((e) => { $app.innerHTML = errorBox(e); });
  }

  /* Pha 20 (A1, A4): hàng bấm được, dùng cho trang chủ và Kết quả. o: { href, id, cls, truoc, b, s, sau, data } — b, s đã esc sẵn */
  function hangHtml(o) {
    const tag = o.href ? 'a' : 'div';
    return `<${tag} class="hang${o.cls ? ' ' + o.cls : ''}"${o.id ? ` id="${o.id}"` : ''}${o.href ? ` href="${o.href}"` : ''}${o.data || ''}>${o.truoc || ''}<span class="g"><b>${o.b}</b>${o.s ? `<small>${o.s}</small>` : ''}</span>${o.sau || ''}${o.href ? '<span class="mt" aria-hidden="true">›</span>' : ''}</${tag}>`;
  }
  const hangIc = (c) => `<span class="ic" aria-hidden="true">${c}</span>`;
  const QUICK_HREF = '#/luyen-tap/nhanh';
  /** Nút làm đề cho các trang chưa có gì (A5). */
  const lamDeNut = () => (practiceAllowed() ? `<a class="btn btn-primary" data-lamde href="${QUICK_HREF}">Làm đề nhanh</a>` : '<a class="btn btn-primary" data-lamde href="#/">Xem đề đang mở</a>');
  const trongHtml = (chu, nut) => `<div class="card empty"><p>${chu}</p>${nut || lamDeNut()}</div>`;

  /** "Còn 3 ngày" / "Đóng lúc 21:00 hôm nay" — đề không hẹn giờ đóng thì ''. */
  function hanChu(ketThuc) {
    const d = App.docGio(ketThuc);
    if (!d) return '';
    const con = d.getTime() - Date.now();
    if (con <= 0) return 'Đã đóng';
    const gio = ldGio(ketThuc).split(' ')[0];
    if (d.toDateString() === new Date().toDateString()) return `Đóng lúc ${gio} hôm nay`;
    if (con < 48 * 3600000) return `Đóng lúc ${ldGio(ketThuc)}`;
    return `Còn ${Math.floor(con / 86400000)} ngày`;
  }
  /** Số bạn KHÁC đã làm (máy chủ đếm cả em). */
  const banKhac = (e) => { const n = (+e.soNguoiLam || 0) - (e.daLam ? 1 : 0); return n > 0 ? `${n} bạn khác đã làm` : ''; };
  const chuaLam = (e) => e.canStart && !e.daLam;
  /** Đề em chưa làm trước; trong đó đóng sớm nhất trước, đề không hẹn giờ đóng xếp sau. */
  function xepDe(a, b) {
    const h = (e) => { const t = App.docGio(e.ketThuc); return t ? t.getTime() : Infinity; };
    const x = h(a), y = h(b);
    return (chuaLam(b) - chuaLam(a)) || (x === y ? 0 : x - y);
  }

  function renderHome(d) {
    const { exams, results } = d, x = d.xp;
    const pending = baiDo();
    const open = exams.filter((e) => e.open).sort(xepDe);
    const other = exams.filter((e) => !e.open);
    const chinh = !pending && open.length && chuaLam(open[0]) ? open[0] : null;
    const luyen = practiceAllowed();
    hdMoiN = x && x.hoiDap && (hdOn() || phOn()) ? +x.hoiDap.moi || 0 : 0; // Pha 16
    hhDot(x && x.hhMoi); // Pha 14, 16: chấm đỏ
    let main;
    if (pending && hetGio(pending)) {
      main = `<div class="card de-chinh" id="homeMain" data-loai="het-gio"><div class="dau"><span class="badge badge-bad">Đã hết giờ</span></div>
        <h2>${esc(pending.exam.tieuDe)}</h2><div class="muted small">Bài này chưa nộp. Bấm để nộp phần em đã làm.</div><a class="btn btn-primary" href="${resumeHref(pending)}">Nộp bài và xem kết quả</a></div>`;
    } else if (pending) {
      main = `<div class="card de-chinh" id="homeMain" data-loai="do-dang"><div class="dau"><span class="badge badge-exam">Đang làm dở</span><span class="small muted">Còn khoảng ${fmtClock((pending.endAt - Date.now()) / 1000)}</span></div>
        <h2>${esc(pending.exam.tieuDe)}</h2><a class="btn btn-primary" href="${resumeHref(pending)}">Tiếp tục làm bài</a>${boBaiNut(pending)}</div>`;
    } else if (chinh) {
      const phu = [`${chinh.soCau} câu`, `${chinh.thoiGian} phút`, banKhac(chinh)].filter(Boolean).join(' · ');
      main = `<div class="card de-chinh exam-card" id="homeMain" data-loai="de"><div class="dau"><span class="row" style="gap:6px">${'<span class="badge badge-exam">Thầy giao</span>'}${ldPill(chinh.loaiDe)}</span><span class="small muted">${esc(hanChu(chinh.ketThuc))}</span></div>
        <h2>${esc(chinh.tieuDe)}</h2><div class="muted small">${phu}</div><a class="btn btn-primary" href="#/lam-bai/${encodeURIComponent(chinh.id)}">Bắt đầu làm bài</a></div>`;
    } else if (luyen) {
      main = `<div class="card de-chinh" id="homeMain" data-loai="nhanh"><h2>⚡ Đề nhanh 10 phút</h2><div class="muted small">${open.length ? 'Em đã làm hết đề thầy giao.' : 'Hôm nay chưa có đề thầy giao.'} Luyện một bài ngắn, nộp là có lời giải.</div>
        <a class="btn btn-primary" href="${QUICK_HREF}">Làm đề nhanh</a></div>`;
    } else main = `<div class="card de-chinh" id="homeMain" data-loai="trong"><div class="muted">${open.length ? 'Em đã làm hết đề đang mở.' : 'Hiện chưa có đề nào đang mở.'}</div></div>`;
    const o2 = pending || !luyen ? '' : `<div class="hai-o">${main.includes('data-loai="nhanh"') ? '<a class="btn" id="homeTuTao" href="#/luyen-tap/tu-tao"><span>✍️ Tự tạo đề</span><small>Chọn bài, số câu</small></a>'
      : `<a class="btn" id="homePractice" href="${QUICK_HREF}"><span>⚡ Đề nhanh</span><small>10 phút, có lời giải</small></a>`}
      <a class="btn" id="homeSua" href="#/luyen-tap"><span>🔧 Sửa câu sai</span><small id="homeSuaSo">Làm lại câu từng sai</small></a></div>`;
    // Pha 18: hôm trước thi, ngày nghỉ, ngày thi, tổng kết → thẻ Nước rút đứng đầu; ngày thường đứng sau đề thầy giao
    const nr = nrHomeHtml(x), n = x && x.nr, nrTruoc = nr && (n.homThi || n.sauThi || n.nghi || n.conNgay === 1);
    const hang = nhHomeHtml(x) + xpHomeHtml(x) + tcHomeHtml(x) + (notebookAllowed() ? '<div id="nbBanner"></div>' : '');
    const con = open.filter((e) => e !== chinh && !(pending && !pending.practice && pending.exam.id === e.id));
    const dong = other.length && other.every((e) => /hết hạn|đóng/i.test(e.trangThaiText || ''));
    $app.innerHTML = `<div class="chao"><h1>Chào ${esc(user.hoTen.trim().split(/\s+/).slice(-1)[0])}</h1>${stPillHtml(x)}</div>`
      + (nrTruoc ? nr : '') + main + o2 + stNoteHtml(x) + (nrTruoc ? '' : nr)
      + (hang ? `<div class="ds" id="homeDs">${hang}</div>` : '') + tdHomeHtml(x)
      + (con.length ? `<h2 class="muc">${chinh ? 'Đề khác đang mở' : 'Đề đang mở'}</h2><div class="ds" id="homeDe">${con.map(examRow).join('')}</div>` : '')
      + (other.length ? `<h2 class="muc">${dong ? 'Đề đã đóng' : 'Đề khác'}</h2><div class="ds" id="homeDeKhac">${other.map(examRow).join('')}</div>` : '')
      + (results.length ? '<p class="xem-them"><a href="#/lich-su">Xem bài đã làm →</a></p>' : '');
    nbHomeBanner();
    nvX = x;
    if (nvDong && document.querySelectorAll('.overlay').length === 1) nvHop(x); // hộp mở từ bản lưu trong máy: dữ liệu mới về thì vẽ lại
    if (nvMo) { nvMo = false; if (x && x.bat) nvHop(x); } // địa chỉ cũ #/thanh-tich/nhiem-vu
    tdPopup(x); // Pha 17: chúc mừng Đỉnh (một lần)
    tcPopup(x); // Pha 19: lớp đạt mốc (một lần)
  }

  const resumeHref = (p) => (p.practice ? '#/luyen-tap/lam' : '#/lam-bai/' + encodeURIComponent(p.exam.id));

  /** Một đề trên một hàng: bấm vào thì làm (còn lượt), xem kết quả (hết lượt), hoặc chỉ xem trạng thái (chưa mở). */
  function examRow(e) {
    const left = e.soLanLam ? Math.max(0, e.soLanLam - e.daLam) : null;
    const lam = e.canStart ? (e.daLam ? 'Làm lại' : 'Bắt đầu') : e.lastResultId ? 'Xem kết quả' : '';
    const phu = [`${e.soCau} câu`, `${e.thoiGian} phút`, e.open ? hanChu(e.ketThuc) : e.trangThaiText,
      e.daLam ? (left == null || !e.open ? 'đã làm ' + e.daLam + ' lần' : 'còn ' + left + '/' + e.soLanLam + ' lượt') : banKhac(e)].filter(Boolean).map(esc).join(' · ');
    return hangHtml({
      cls: 'exam-row', href: !e.canStart && e.lastResultId ? '#/ket-qua/' + encodeURIComponent(e.lastResultId) : '#/lam-bai/' + encodeURIComponent(e.id),
      b: esc(e.tieuDe) + ' ' + ldPill(e.loaiDe), s: phu,
      sau: (e.diemCaoNhat != null ? `<span class="diem ${App.scoreClass(e.diemCaoNhat)}" title="Điểm cao nhất">${fmtNum(e.diemCaoNhat)}</span>` : '') + (lam ? `<span class="viec">${lam}</span>` : '')
    });
  }

  /** Dòng nhóm ở trang chủ (M6): có nhóm thì hôm nay mấy bạn đã học; chưa có thì rủ lập nhóm. */
  function nhHomeHtml(x) {
    if (!nhOn() || !x || !x.bat) return '';
    const g = x.nhom;
    return hangHtml({ id: 'nhHome', href: '#/nhom', truoc: hangIc('👥'), b: g ? 'Nhóm ' + esc(g.ten) : 'Học cùng bạn',
      s: g ? (g.n >= 2 && g.homNay != null ? `${xpInt(g.homNay)}/${xpInt(g.n)} bạn đã học hôm nay` : 'Đang chờ bạn vào nhóm') : 'Em chưa có nhóm học',
      sau: hdMoiN ? '<span class="badge badge-bad">Có việc mới</span>' : '' });
  }

  async function viewExamIntro(examId) {
    const pending = baiDo();
    if (pending && !pending.practice && pending.exam.id === examId) return runExam(pending); // hết giờ → runExam tự nộp
    const my = App.currentView();
    $app.innerHTML = loadingHtml();
    try {
      // Cần biết máy chủ có tính năng "goal" chưa trước khi vẽ ô mục tiêu. Lời nhắc từ Sổ tay lấy cùng lúc (Pha 20, A6): lỗi hoặc
      // chậm quá 4 giây thì bỏ qua, không khóa nút Bắt đầu và không đẩy nút xuống dưới tay em.
      const [exams, , nhac] = await Promise.all([api('listExams'), store.get('ld_pub', null) ? null : refreshPub(), Promise.race([nbNhacHtml(), App.sleep(4000)]).catch(() => '')]);
      if (App.currentView() !== my) return; // em đã sang màn khác trong lúc chờ
      const e = exams.find((x) => x.id === examId);
      if (!e) throw new Error('Không tìm thấy đề.');
      const luot = e.soLanLam ? `lượt ${Math.min(e.daLam + 1, e.soLanLam)}/${e.soLanLam}` : e.daLam ? `em đã làm ${e.daLam} lần` : '';
      const roi = App.has('leaveCount');
      $app.innerHTML = `<div class="card vao-de">
        <h1>${esc(e.tieuDe)}</h1><div class="exam-meta" id="deTt">${[`${e.soCau} câu`, `${e.thoiGian} phút`, luot, banKhac(e)].filter(Boolean).map((t) => `<span>${t}</span>`).join('')}</div>
        ${e.moTa ? `<p class="muted">${esc(e.moTa)}</p>` : ''}
        ${e.canStart && pending ? `<div class="notice warn" id="deVuong"><b>${hetGio(pending) ? 'Bài' : 'Em đang làm dở'} "${esc(pending.exam.tieuDe)}"${hetGio(pending) ? ' đã hết giờ mà chưa nộp' : ''}.</b> ${boDuoc(pending) ? 'Em chưa trả lời câu nào, bỏ bài đó thì làm được đề này.' : 'Nộp bài đó xong rồi làm đề này nhé.'}</div>
        <a class="btn btn-primary btn-block" href="${resumeHref(pending)}">${hetGio(pending) ? 'Nộp bài đó' : 'Tiếp tục bài đang dở'}</a>${boBaiNut(pending).replace('class="btn"', 'class="btn btn-block"')}` : e.canStart ? `<ul class="luu-y" id="luuY"><li>Hết giờ bài <b>tự nộp</b>.</li>${roi ? '<li>Rời trang làm bài sẽ <b>bị đếm</b>, thầy cô thấy số lần.</li>' : ''}</ul>
        ${nhac ? `<div id="nbRemind">${nhac}</div>` : ''}${App.has('goal') ? goalBoxHtml(e) : ''}<button class="btn btn-primary btn-block" id="btnStart">Bắt đầu làm bài</button>` : `<div class="notice warn">${esc(e.trangThaiText)}, em chưa làm đề này được.</div>`}
        <details class="huong-dan small" id="huongDan"><summary>Hướng dẫn</summary><ul>
          <li>Đồng hồ chạy ngay khi bấm <b>Bắt đầu</b>. Lỡ tải lại trang vẫn làm tiếp được.</li>
          <li>Phần trả lời ngắn: ghi số, dùng dấu phẩy, ví dụ <b>12,5</b>.</li>
          <li>Phần Đúng/Sai: chọn Đ hoặc S cho từng ý a, b, c, d.</li>
          <li>Có <b>giấy nháp</b> và <b>máy tính</b> ở thanh trên cùng.</li>${roi ? '<li>Rời trang gồm: chuyển tab, sang ứng dụng khác, tải lại trang.</li>' : ''}</ul></details>
        ${ldNoteHtml(e)}${tdIntroHtml(e)}
        <div style="text-align:center;margin-top:12px"><a href="#/">← Quay lại</a></div></div>`;
      const goalIn = document.getElementById('goal');
      if (goalIn) {
        goalIn.oninput = () => { goalIn.value = goalIn.value.replace(/[^0-9,.]/g, ''); markChips(); };
        const markChips = () => document.querySelectorAll('[data-goal]').forEach((c) => c.classList.toggle('sel', c.dataset.goal === goalIn.value));
        document.querySelectorAll('[data-goal]').forEach((c) => { c.onclick = () => { goalIn.value = c.dataset.goal; markChips(); }; });
        markChips();
        // Pha 10 (Q2): mục tiêu thấp hơn mức tối thiểu thì không được +15 XP — ghi trước cho em biết
        const san = xpGoalFloor();
        const gx = document.getElementById('goalXp');
        const showXp = () => {
          const g = parseFloat(String(goalIn.value).replace(',', '.'));
          const low = san != null && !isNaN(g) && g < san - 1e-9;
          gx.textContent = low ? `Đặt từ ${fmtNum(san)} điểm trở lên để nhận +15 XP khi đạt mục tiêu.` : '';
          gx.classList.toggle('hidden', !low);
        };
        if (gx && san != null) {
          goalIn.addEventListener('input', showXp);
          document.querySelectorAll('[data-goal]').forEach((c) => c.addEventListener('click', showXp));
          showXp();
        }
      }
      ldIntroWire(e);
      const b = document.getElementById('btnStart');
      if (b) b.onclick = () => withBusy(b, async () => {
        // Ô mục tiêu chỉ có khi máy chủ hỗ trợ (cờ "goal"); máy chủ cũ thì bắt đầu luôn, không gửi mục tiêu
        if (vuongBaiDo()) return; // vừa bắt đầu bài khác ở thẻ khác
        const body = { examId };
        if (goalIn) {
          const g = parseFloat(String(goalIn.value).replace(',', '.'));
          if (!goalIn.value.trim()) { toast('Hãy đặt mục tiêu điểm cho lần làm này', 'err'); goalIn.focus(); return; }
          if (isNaN(g) || g <= 0 || g > 10) { toast('Mục tiêu là số từ 0 đến 10, ví dụ 7 hoặc 8,5', 'err'); goalIn.focus(); return; }
          body.mucTieu = g;
        }
        try {
          const s = await api('startExam', body);
          const offset = s.serverNow - Date.now();
          const att = {
            attemptToken: s.attemptToken, exam: s.exam, questions: s.questions, studentId: user.id, mucTieu: s.mucTieu,
            endAt: s.startedAt + s.durationSec * 1000 - offset, durationSec: s.durationSec, answers: {}, flags: {}
          };
          store.set(ATTEMPT_KEY, att);
          runExam(att);
        } catch (err) { toast(err.message, 'err'); }
      });
    } catch (e) { if (App.currentView() === my) $app.innerHTML = errorBox(e); }
  }

  function goalBoxHtml(e) {
    const last = e.diemGanNhat;
    const suggest = last == null ? '' : fmtNum(Math.min(10, Math.ceil((last + 0.5) * 2) / 2));
    const hist = last == null ? 'Lần đầu làm đề này, em đặt mục tiêu vừa sức nhé.'
      : `Lần trước: <b>${fmtNum(last)}</b>${e.mucTieuGanNhat != null ? ` (mục tiêu ${fmtNum(e.mucTieuGanNhat)})` : ''} · Cao nhất: <b>${fmtNum(e.diemCaoNhat)}</b>`;
    return `<div class="goal-box"><label for="goal"><b>🎯 Mục tiêu điểm lần này</b></label>
      <div class="muted small">${hist}</div>
      <div class="row" style="margin-top:8px"><input id="goal" class="goal-input" inputmode="decimal" autocomplete="off" placeholder="VD: 8" value="${suggest}"><span class="muted">/ 10 điểm</span></div>
      <div class="chips" style="margin-top:8px">${['5', '6,5', '8', '9', '10'].map((v) => `<button type="button" class="chip goal-chip" data-goal="${v}">${v}</button>`).join('')}</div>
      <div class="small hidden" id="goalXp" style="margin-top:4px;color:var(--primary)"></div></div>`;
  }

  function runExam(att) {
    leaveExamUi();
    document.querySelectorAll('.toast').forEach((t) => t.remove()); // lời nhắc của màn trước không che câu hỏi
    document.getElementById('topbar').classList.add('hidden');
    document.getElementById('footer').classList.add('hidden');
    const qs = att.questions;
    const save = () => store.set(ATTEMPT_KEY, att);
    // Pha 7: giây từ lúc bắt đầu tới lần sửa đáp án cuối của từng câu (sổ tay dùng để gợi ý chia thời gian)
    const startMs = att.endAt - att.durationSec * 1000;
    const mark = (stt) => { att.times = att.times || {}; att.times[stt] = Math.max(0, Math.round((Date.now() - startMs) / 1000)); };
    let html = `<div class="exam-bar"><div class="exam-bar-in">
        <div style="min-width:0;flex:1"><div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(att.exam.tieuDe)}</div>
          <div class="row" style="flex-wrap:nowrap"><div class="progress"><i id="prog"></i></div><span class="small nowrap" id="progText"></span></div></div>
        <button class="btn btn-sm tool-btn" id="btnNhap" aria-expanded="false" aria-controls="toolDraft" title="Giấy nháp">✎<span class="tool-lbl"> Nháp</span></button>
        <button class="btn btn-sm tool-btn" id="btnCalc" aria-expanded="false" aria-controls="toolCalc" title="Máy tính bỏ túi">🖩<span class="tool-lbl"> Máy tính</span></button>
        <div class="timer" id="timer" aria-live="off">--:--</div>
        <button class="btn btn-primary" id="btnSubmit">Nộp bài</button></div></div>
      <div class="exam-wrap" id="examWrap">`;
    if (att.thongBao && att.thongBao.length) {
      html += `<div class="notice warn" id="examNotes" style="margin-top:12px">${att.thongBao.map(esc).join('<br>')}</div>`;
    }
    if (boDuoc(att)) html += '<div class="bo-bai" id="boBai"><span class="muted small">Chưa muốn làm bài này?</span><button class="btn btn-sm" id="boBaiNut">Để sau</button></div>';
    let lastPart = null;
    qs.forEach((q, i) => {
      if (q.phan !== lastPart) { lastPart = q.phan; html += `<h2 class="part-title">${App.PARTS[q.phan] || 'Phần ' + q.phan}</h2>`; }
      html += `<div class="q" id="q-${q.stt}" data-stt="${q.stt}">
        <div class="q-head"><span class="q-num">Câu ${i + 1}</span>
          <button class="flag-btn ${att.flags[q.stt] ? 'on' : ''}" data-flag="${q.stt}">⚑ ${att.flags[q.stt] ? 'Đã đánh dấu' : 'Đánh dấu'}</button></div>
        <div class="q-body">${rich(q.noiDung)}</div>
        ${q.hinhAnh ? `<img class="q-img" src="${esc(q.hinhAnh)}" alt="Hình minh họa câu ${i + 1}" loading="lazy">` : ''}
        ${answerUi(q, att.answers[q.stt])}</div>`;
    });
    html += `<div style="text-align:center;margin-top:24px"><button class="btn btn-primary" id="btnSubmit2">Nộp bài</button></div></div>
      <button class="btn qnav-fab" id="btnNav" aria-expanded="false">☰ Danh sách câu</button>
      <div class="card qnav hidden" id="qnav"><div class="card-title"><h3>Chuyển đến câu</h3><button class="btn btn-sm btn-ghost" id="navClose">✕</button></div>
        <div class="qnav-grid" id="qnavGrid"></div>
        <div class="legend"><span><i class="sw done"></i>Đã làm</span><span><i class="sw"></i>Chưa làm</span><span><i class="sw flag"></i>Đánh dấu xem lại</span></div>
        <div class="small" id="navSummary" style="margin-top:8px"></div></div>`;
    $app.innerHTML = html;
    window.scrollTo(0, 0); // bấm "bắt đầu" ở cuối trang dài: vào bài phải thấy câu 1
    math($app);
    // Pha 9: giấy nháp + máy tính (nháp lưu trên máy theo lượt làm, xóa khi nộp)
    if (window.ExamTools) {
      examTools = window.ExamTools.mount({ draftId: String(att.attemptToken || '').slice(-16), btnDraft: document.getElementById('btnNhap'), btnCalc: document.getElementById('btnCalc') });
    } else ['btnNhap', 'btnCalc'].forEach((id) => document.getElementById(id).classList.add('hidden'));

    const wrap = document.getElementById('examWrap');
    wrap.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-opt]');
      if (opt) {
        const stt = opt.closest('.q').dataset.stt;
        att.answers[stt] = att.answers[stt] === opt.dataset.opt ? '' : opt.dataset.opt;
        mark(stt);
        opt.parentElement.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('sel', b.dataset.opt === att.answers[stt]));
        save(); updateProgress();
        return;
      }
      const tf = e.target.closest('[data-tf]');
      if (tf) {
        const stt = tf.closest('.q').dataset.stt;
        const [idx, val] = tf.dataset.tf.split(':');
        const arr = Array.isArray(att.answers[stt]) ? att.answers[stt] : ['', '', '', ''];
        arr[+idx] = arr[+idx] === val ? '' : val;
        att.answers[stt] = arr;
        mark(stt);
        tf.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b.dataset.tf === idx + ':' + arr[+idx]));
        save(); updateProgress();
        return;
      }
      const fl = e.target.closest('[data-flag]');
      if (fl) {
        const stt = fl.dataset.flag;
        att.flags[stt] = !att.flags[stt];
        fl.classList.toggle('on', att.flags[stt]);
        fl.textContent = '⚑ ' + (att.flags[stt] ? 'Đã đánh dấu' : 'Đánh dấu');
        save(); updateProgress();
      }
    });
    wrap.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-short]');
      if (!inp) return;
      inp.value = inp.value.replace(/[^0-9,.\-+eE ]/g, '');
      att.answers[inp.dataset.short] = inp.value.trim();
      mark(inp.dataset.short);
      save(); updateProgress();
    });

    const nav = document.getElementById('qnav');
    const btnNav = document.getElementById('btnNav');
    const toggleNav = (show) => { nav.classList.toggle('hidden', !show); btnNav.setAttribute('aria-expanded', String(show)); };
    btnNav.onclick = () => toggleNav(nav.classList.contains('hidden'));
    document.getElementById('navClose').onclick = () => toggleNav(false);
    document.getElementById('qnavGrid').onclick = (e) => {
      const b = e.target.closest('[data-go]');
      if (!b) return;
      document.getElementById('q-' + b.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.innerWidth < 900) toggleNav(false);
    };

    function isDone(q) {
      const a = att.answers[q.stt];
      if (q.loai === 'DS') return Array.isArray(a) && a.every(Boolean);
      return a != null && String(a).trim() !== '';
    }
    /** Pha 18: lượt đầu đề thi thử, nộp lúc này có bị "Chưa tính" không (dưới nửa số câu hoặc dưới 1/3 thời gian). */
    function nrChuaDu() {
      const lam = qs.filter((q) => { const a = att.answers[q.stt]; return Array.isArray(a) ? a.some(Boolean) : a != null && String(a).trim() !== ''; }).length;
      const canCau = Math.ceil(qs.length / 2), canPhut = Math.ceil(att.durationSec / 180), giay = att.durationSec - (att.endAt - Date.now()) / 1000, phut = Math.floor(giay / 60);
      const y = [];
      if (lam < canCau) y.push(`em mới làm <b>${lam} câu</b>, cần ít nhất ${canCau} câu`);
      if (giay * 3 < att.durationSec) y.push(`em mới làm <b>${phut} phút</b>, cần ít nhất ${canPhut} phút`);
      return y.length ? `Bài chưa được tính là lượt đầu: ${y.join('; ')}. Em làm tiếp hoặc soát lại bài nhé. Nếu vẫn nộp thì chưa có điểm, em phải làm lại đề.` : '';
    }
    function updateProgress() {
      const bo = document.getElementById('boBai');
      if (bo) bo.classList.toggle('da-lam', !boDuoc(att)); // chỉ ẩn, giữ chỗ: câu em đang chạm không nhảy
      const done = qs.filter(isDone).length;
      document.getElementById('prog').style.width = (done / qs.length * 100) + '%';
      document.getElementById('progText').textContent = done + '/' + qs.length;
      document.getElementById('qnavGrid').innerHTML = qs.map((q, i) =>
        `<button data-go="${q.stt}" class="${isDone(q) ? 'done' : ''} ${att.flags[q.stt] ? 'flag' : ''}" aria-label="Câu ${i + 1}${isDone(q) ? ', đã làm' : ', chưa làm'}${att.flags[q.stt] ? ', đánh dấu' : ''}">${i + 1}</button>`).join('');
      const left = qs.map((q, i) => (isDone(q) ? null : i + 1)).filter(Boolean);
      const flagged = qs.map((q, i) => (att.flags[q.stt] ? i + 1 : null)).filter(Boolean);
      document.getElementById('navSummary').innerHTML =
        (left.length ? `Còn <b>${left.length}</b> câu chưa làm: ${left.join(', ')}` : '<b style="color:var(--good)">✓ Đã làm hết các câu</b>') +
        (flagged.length ? `<br>Đánh dấu xem lại: ${flagged.join(', ')}` : '');
      document.getElementById('btnNav').innerHTML = '☰ Danh sách câu' + (left.length ? ` <span class="badge badge-bad">${left.length} chưa làm</span>` : '');
    }
    updateProgress();

    let submitting = false;
    const timerEl = document.getElementById('timer');
    function tick() {
      const left = (att.endAt - Date.now()) / 1000;
      timerEl.textContent = fmtClock(left);
      timerEl.classList.toggle('low', left <= 60);
      if (left <= 0 && !submitting) { clearInterval(timerId); toast('Hết giờ! Bài đang được nộp tự động…'); submit(true); }
    }
    // Pha 9: đếm số lần rời trang (chỉ đề thi, chỉ khi máy chủ lưu được). Lần rời kéo qua lần tải lại trang
    // vẫn tính: lúc ẩn đã cộng số lần và ghi hiddenAt; mở lại thì cộng thời gian.
    const leaveSec = () => (att.roi && att.roi.hiddenAt ? Math.max(0, Math.round((Date.now() - att.roi.hiddenAt) / 1000)) : 0);
    const backFromLeave = () => {
      att.roi.s += leaveSec(); delete att.roi.hiddenAt; save();
      toast(`Em vừa rời trang làm bài (lần ${att.roi.n}). Thầy cô sẽ thấy số lần này.`, 'err');
    };
    if ((!att.practice || att.kieu === 'THI_THU') && App.has('leaveCount')) { // Pha 18: đề thi thử đếm như đề thi
      att.roi = att.roi || { n: 0, s: 0 };
      if (att.roi.hiddenAt) setTimeout(() => { if (!submitting && att.roi.hiddenAt) backFromLeave(); }, 400); // sau khi tải lại: chờ trang dựng xong rồi mới nhắc
      examVis = (ev) => {
        if (submitting) return;
        // pagehide: tải lại / đóng trang (có trình duyệt không báo visibilitychange lúc này)
        if (document.visibilityState === 'hidden' || (ev && ev.type === 'pagehide')) {
          if (!att.roi.hiddenAt) { att.roi.n++; att.roi.hiddenAt = Date.now(); save(); }
        } else if (att.roi.hiddenAt) backFromLeave();
      };
      document.addEventListener('visibilitychange', examVis);
      window.addEventListener('pagehide', examVis);
    }

    clearInterval(timerId);
    timerId = setInterval(tick, 500);
    tick();


    async function submit(auto) {
      if (submitting) return;
      if (!auto) {
        const blank = qs.filter((q) => !isDone(q)).length;
        const nrTin = att.nrDau ? nrChuaDu() : '';
        const ok = nrTin ? await confirmBox('Nộp bây giờ thì chưa tính', nrTin, 'Vẫn nộp', true) : await confirmBox('Nộp bài?', blank ? `Em còn <b>${blank} câu</b> chưa làm xong. Vẫn nộp bài?` : 'Em đã làm hết các câu. Nộp bài ngay?', 'Nộp bài');
        if (!ok) return;
      }
      submitting = true;
      const btns = [document.getElementById('btnSubmit'), document.getElementById('btnSubmit2')];
      btns.forEach((b) => { b.disabled = true; b.textContent = 'Đang nộp…'; });
      for (let i = 0; i < 4; i++) {
        try {
          const body = { attemptToken: att.attemptToken, answers: att.answers, times: att.times || {} };
          if (att.roi) body.roiTrang = { n: att.roi.n, s: att.roi.s + leaveSec() };
          const r = await api('submitExam', body, { retries: 1 });
          clearInterval(timerId);
          store.del(ATTEMPT_KEY);
          if (window.ExamTools) window.ExamTools.clearDraft();
          leaveExamUi();
          // Dữ liệu cũ của trang chủ / lịch sử / thống kê không còn đúng: xóa rồi làm mới ngầm
          App.cacheDel('home', 'ketqua', 'stats', 'practice', 'notebook', 'nuocRut', 'cuonLich');
          homeInflight = null;
          // thẻ kho lấy SAU khi xóa: nếu đăng xuất / đổi tài khoản trước khi dữ liệu về thì không cất (R-1)
          const tok = App.cacheToken();
          loadHome().then((d) => App.cacheSet('home', d, tok)).catch(() => {});
          api('myStats').then((d) => App.cacheSet('stats', d, tok)).catch(() => {});
          store.set('ld_lastResult', r);
          location.hash = '#/ket-qua/' + encodeURIComponent(r.id);
          return;
        } catch (e) {
          if (/không hợp lệ|quá hạn|không còn|tắt luyện tập/.test(e.message)) { store.del(ATTEMPT_KEY); if (window.ExamTools) window.ExamTools.clearDraft(); toast(e.message, 'err'); location.hash = att.practice ? '#/luyen-tap' : '#/'; return; }
          if (i === 3) {
            submitting = false;
            btns.forEach((b) => { b.disabled = false; b.textContent = 'Nộp lại'; });
            toast('Chưa nộp được: ' + e.message + ' — Bài làm vẫn được lưu, hãy bấm Nộp lại.', 'err');
          } else await App.sleep(1500 * (i + 1));
        }
      }
    }
    const bo = document.getElementById('boBaiNut');
    if (bo) bo.onclick = () => { if (!submitting && boDuoc(att)) { boBaiDo(); location.hash = '#/'; } };
    document.getElementById('btnSubmit').onclick = () => submit(false);
    document.getElementById('btnSubmit2').onclick = () => submit(false);
  }

  function answerUi(q, a) {
    if (q.loai === 'DS') {
      const arr = Array.isArray(a) ? a : ['', '', '', ''];
      return '<div>' + ['A', 'B', 'C', 'D'].map((k, i) => `<div class="tf-row"><div class="tf-text"><b>${'abcd'[i]})</b> ${rich(q[k])}</div>
        <div class="tf-btns"><button data-tf="${i}:D" class="${arr[i] === 'D' ? 'sel' : ''}" aria-label="Ý ${'abcd'[i]} đúng">Đ</button>
        <button data-tf="${i}:S" class="${arr[i] === 'S' ? 'sel' : ''}" aria-label="Ý ${'abcd'[i]} sai">S</button></div></div>`).join('') + '</div>';
    }
    if (q.loai === 'TL') {
      return `<input class="short-input" data-short="${q.stt}" inputmode="decimal" autocomplete="off" placeholder="Nhập đáp số" value="${esc(a || '')}" aria-label="Đáp số câu ${q.stt}">`;
    }
    return '<div class="opts">' + ['A', 'B', 'C', 'D'].map((k) =>
      `<button class="opt ${a === k ? 'sel' : ''}" data-opt="${k}"><span class="key">${k}</span><span>${rich(q[k])}</span></button>`).join('') + '</div>';
  }

  /* ---------- kết quả ---------- */
  async function viewResult(id) {
    let v = store.get('ld_lastResult', null);
    if (!v || v.id !== id) {
      $app.innerHTML = loadingHtml('Đang tải kết quả…');
      try { v = await api('getResult', { resultId: id }); } catch (e) { $app.innerHTML = errorBox(e); return; }
    }
    store.del('ld_lastResult');
    if (v.luyenTap) {
      const tt = v.thiThu && nrOn(); // Pha 18: đề thi thử về trang Nước rút
      const ve = store.get(NR_VE, null), veTT = !tt && nrOn() && ve && ve.id !== v.id && Date.now() - ve.luc < 6 * 3600000 ? ve.id : '';
      const acts = `<div class="row no-print" style="margin-top:12px">${veTT ? `<a class="btn" id="nrVeKq" href="#/ket-qua/${encodeURIComponent(veTT)}">← Kết quả thi thử</a>` : ''}<a class="btn" href="${tt ? '#/nuoc-rut' : '#/luyen-tap'}">← ${tt ? 'Nước rút' : 'Luyện tập'}</a>
        <a class="btn${App.nutLoiGiai(v) ? '' : ' btn-primary'}" href="#/luyen-tap" id="btnMorePractice">Luyện tiếp</a>
        <button class="btn" onclick="window.print()">In / Lưu PDF</button></div>`;
      setNav('practice');
      $app.innerHTML = App.resultHtml(v, { actions: acts });
      math($app);
      addReportLinks(v);
      hdResultLinks(v);
      xpAfterResult(v);
      nbAfterResult(v);
      if (v.thiThu && nrOn()) { const c = $app.querySelector('.card'); if (c) c.insertAdjacentHTML('afterend', nrResHtml(v.thiThu, v.diem, v.id)); App.cacheDel('nuocRut'); } // Pha 18
      if (v.phong && phOn()) { const c = $app.querySelector('.card'); if (c) c.insertAdjacentHTML('afterend', phResultHtml(v.phong)); } // Pha 16: đề chung
      return;
    }
    const actions = `<div class="row no-print" style="margin-top:12px"><a class="btn" href="#/">← Trang chủ</a>
      <a class="btn" href="#/lam-bai/${encodeURIComponent(v.examId)}">Làm lại đề này</a>
      ${pub.showLeaderboard ? `<a class="btn" href="#/bang-xep-hang/${encodeURIComponent(v.examId)}">Bảng xếp hạng</a>` : ''}
      <button class="btn" onclick="window.print()">In / Lưu PDF</button></div>`;
    $app.innerHTML = App.resultHtml(v, { actions });
    math($app);
    addReportLinks(v);
    hdResultLinks(v);
    xpAfterResult(v);
    nbAfterResult(v);
  }

  /* ---------- báo lỗi câu (Pha 8, Q1) — chỉ câu đã được xem đáp án; máy chủ kiểm lại mọi điều kiện ---------- */
  const REPORT_LY_DO = [['DAP_AN', 'Đáp án có vẻ sai'], ['THIEU_DU_KIEN', 'Đề thiếu dữ kiện'], ['HINH', 'Hình lỗi / thiếu hình'], ['KHAC', 'Lỗi khác']];
  function reportAllowed() { return App.has('reportQ') && !!(pub && pub.baoLoi); }
  /** Thêm liên kết nhỏ "Báo lỗi câu này" vào từng câu của phần xem đáp án (không có ở câu bị ẩn đáp án / câu đã gỡ). */
  function addReportLinks(v) {
    if (!v || !v.reveal || !v.id || !reportAllowed()) return;
    (v.items || []).forEach((it) => {
      if (it.go || it.an) return;
      const el = document.getElementById('rv-' + it.stt);
      if (!el || el.querySelector('.report-q')) return;
      el.insertAdjacentHTML('beforeend', `<div class="report-q no-print"><button class="report-link" data-report="${it.stt}" data-rid="${esc(v.id)}">Báo lỗi câu này</button></div>`);
    });
  }
  async function reportDialog(btn) {
    const stt = +btn.dataset.report, rid = btn.dataset.rid;
    const v = await modal(`<h2>Báo lỗi câu ${stt}</h2>
      <p class="muted small">Em thấy câu này có lỗi? Chọn lý do để thầy xem lại.</p>
      <div class="field" id="rpReasons">${REPORT_LY_DO.map(([k, t], i) => `<label class="chk" style="display:flex;margin:4px 0"><input type="radio" name="rpLyDo" value="${k}" ${i ? '' : 'checked'}> ${esc(t)}</label>`).join('')}</div>
      <div class="field"><label for="rpNote">Ghi chú (không bắt buộc, tối đa 300 ký tự)</label><textarea id="rpNote" rows="3" maxlength="300" placeholder="Ví dụ: em nghĩ đáp án đúng là B vì…"></textarea></div>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" id="rpSend">Gửi báo lỗi</button></div>`, {
      onOpen(mm, close) {
        mm.querySelector('#rpSend').onclick = () => close({
          lyDo: (mm.querySelector('input[name=rpLyDo]:checked') || {}).value || 'KHAC', ghiChu: mm.querySelector('#rpNote').value
        });
      }
    });
    if (!v) return;
    await withBusy(btn, async () => {
      try {
        await api('reportQuestion', { resultId: rid, stt, lyDo: v.lyDo, ghiChu: v.ghiChu });
        const box = btn.parentElement;
        if (box) box.innerHTML = '<span class="report-done">✓ Đã báo lỗi câu này</span>';
        modal('<h2>Cảm ơn em!</h2><p id="rpThanks">Cảm ơn em, thầy sẽ xem lại câu này.</p><div class="modal-actions"><button class="btn btn-primary" data-close="">Đóng</button></div>');
      } catch (e) { toast(e.message, 'err'); }
    });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-report]');
    if (b && !b.disabled) reportDialog(b);
  });

  /* ---------- sổ tay cá nhân (Pha 7): assets/js/so-tay.js ---------- */
  const { viewNotebook, nbHomeBanner, nbNhacHtml, nbAfterResult } =
    App.soTay({ $app, practiceAllowed, notebookAllowed, refreshPub, errorBox, startPractice, suaCauView, hangHtml, hangIc, quickHref: QUICK_HREF, xpNoteToast, hdNbHtml });

  /* ---------- Thành tích: XP và nhân vật đồng hành (Pha 10) — docs/spec/pha-10-xp-nhan-vat.md, mẫu docs/spec/mau/pha-10.html ---------- */
  const NV = window.NhanVat;
  const XP_TEN = { NOP: 'Nộp đề (đúng từ 1/3 số câu)', MUC_TIEU: 'Đạt mục tiêu điểm', LUYEN: 'Làm xong đề luyện tập', NHOM_TUAN: '👥 Nhóm đạt mục tiêu tuần', GIANG: '🙋 Giảng được bạn hiểu', PHONG: '👥 Học cùng nhau (đề chung)', THU_THACH: '🎯 Lớp đạt mốc thử thách' };
  const XP_LUAT_TEXT = [
    ['NOP', 'Nộp đề thi, làm bài nghiêm túc', '2 lượt đầu mỗi đề'],
    ['DUNG', 'Mỗi câu đúng trong đề thi', ''],
    ['MUC_TIEU', 'Đạt mục tiêu điểm đã đặt (mục tiêu không thấp hơn điểm trung bình 3 bài gần nhất)', ''],
    ['LUYEN', 'Làm xong một đề luyện, làm bài nghiêm túc', 'đề/ngày'],
    ['KHAC_PHUC', 'Làm đúng lại một câu từng sai', 'câu/ngày'],
    ['GHI_CHU', 'Phân loại lỗi và ghi chú một câu sai (ghi chú từ 3 từ trở lên, nói rõ em sai ở đâu)', 'câu/ngày']
  ];
  const NGHIEM_TUC = '<b>Làm bài nghiêm túc</b>: làm từ nửa số câu, dùng từ 1/3 thời gian, đúng từ 1/3 số câu.';
  /** Mục Thành tích hiện cho học sinh: máy chủ có tính năng "xp" VÀ giáo viên bật CHO_THANH_TICH. */
  function xpOn(p) {
    p = p || pub;
    return !!NV && App.has('xp') && !!(p && p.thanhTich);
  }
  const xpInt = (n) => Math.round(+n || 0).toLocaleString('vi-VN');
  const xpToday = () => new Date().toLocaleDateString('sv-SE');
  /* ===== Pha 17: thưởng điểm thi cao — Đỉnh (vinh danh lớp + khung vàng 7 ngày), Bứt phá (thẻ giữ lửa + nền tên) ===== */
  const TD_NEN_TEN = { binhMinh: 'Bình minh', daiDuong: 'Đại dương', rungThong: 'Rừng thông', hoangHon: 'Hoàng hôn', cucQuang: 'Cực quang', dungNham: 'Dung nham', thienHa: 'Thiên hà', cauVong: 'Cầu vồng' };
  const TD_NEN_DS = Object.keys(TD_NEN_TEN);
  /** Máy chủ có tính năng "thuongDiem" và Thành tích đang bật (công tắc riêng của thầy do máy chủ xét: tắt thì không gửi dữ liệu). */
  function tdOn(p) { return xpOn(p) && App.has('thuongDiem'); }
  /** Lớp khung vàng cho ô ảnh nhân vật. */
  const tdVang = (o) => (o && o.vang && tdOn() ? ' td-vang' : '');
  /** Tên trong danh sách: chữ thường, khung vàng đọc được bằng trình đọc màn hình (soát G-10). Nền tên chỉ hiện ở thẻ bấm từ ảnh (Pha 22). */
  const tdTen = (o, html) => html + (o && o.vang && tdOn() ? '<span class="sr-only"> (khung vàng Đỉnh)</span>' : '');
  /** Tên có nền (đã esc sẵn trong html). */
  const tdTenNen = (o, html) => (o && o.nen && TD_NEN_TEN[o.nen] && tdOn() ? `<span class="gm-td-nen nen-${o.nen}">${html}</span>` : html);
  /** Ảnh nhân vật tròn có khung vàng (thẻ Vinh danh luôn có khung). */
  const tdAva = (m, size, vang) => `<span class="gm-td-av${vang === false ? '' : ' td-vang'}" style="width:${size}px;height:${size}px">${nhAva(m, size)}</span>`;
  const tdDm = (v) => { const d = new Date(v); return isNaN(d) ? '' : String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
  /** Còn mấy ngày tới "het" — tính theo giờ máy chủ lúc gửi (t.bay) để đồng hồ máy em lệch cũng không sai. */
  const tdConNgay = (v, bay) => Math.max(1, Math.ceil((new Date(v).getTime() - (bay ? new Date(bay).getTime() : Date.now())) / 864e5));
  /** "8,75 điểm · Top 2" (thẻ trang chủ, danh sách). */
  const tdLy = (p) => `${fmtNum(p.diem)} điểm${p.hang ? ' · Top ' + xpInt(p.hang) : ''}`;

  /** Thẻ "🏆 Vinh danh lớp" ở trang chủ: chỉ khi lớp có bạn lên Đỉnh trong 7 ngày qua (Q4: không có Bứt phá ở đây). */
  function tdHomeHtml(x) {
    const t = x && x.td;
    if (t && user) store.set('ld_td_moc_' + user.id, { moc: t.moc, top: t.top, buoc: t.buoc, tot: t.tot }); // cho màn vào đề Kiểm tra
    if (!tdOn() || !t || !t.de || !t.de.length) return '';
    const g = t.de[0];
    const ds = g.ds.filter((p) => p.toi).concat(g.ds.filter((p) => !p.toi)).slice(0, 6);
    const tong = t.de.reduce((s, e) => s + e.ds.length, 0), con = tong - ds.length;
    const ngay = tdConNgay(g.het, t.bay);
    if (ngay < 7) { // khách hàng Pha 17: từ ngày thứ 2 thu gọn một dòng, không đẩy "Đề đang mở" xuống
      return `<a class="card gm-td-vd gm-td-gon" id="tdHome" href="#/vinh-danh"><span class="gm-td-mini">${ds.slice(0, 3).map((p) => tdAva(p, 30)).join('')}</span>
        <span class="gm-td-gt"><b>🏆 ${xpInt(tong)} bạn lớp ${esc(user.lop || '')} lên Đỉnh</b><span class="muted small">còn ${xpInt(ngay)} ngày · ${esc(g.tieuDe)}</span></span><span aria-hidden="true">›</span></a>`;
    }
    return `<div class="card gm-td-vd" id="tdHome"><div class="gm-td-h"><h3>🏆 Vinh danh lớp ${esc(user.lop || '')}</h3><span class="gm-td-tag">còn ${xpInt(tdConNgay(g.het, t.bay))} ngày</span></div>
      <div class="muted small">⛰️ Đỉnh · ${esc(g.tieuDe)}</div>
      <div class="gm-td-grid">${ds.map((p) => `<div class="p${p.toi ? ' toi' : ''}">${tdAva(p, 52)}<div><b>${esc(p.ten)}${p.toi ? ' (em)' : ''}</b><span>${tdLy(p)}</span></div></div>`).join('')}</div>
      <a class="btn btn-sm" style="width:100%" href="#/vinh-danh" id="tdXem">${con > 0 ? `và ${xpInt(con)} bạn khác →` : 'Xem danh sách vinh danh →'}</a></div>`;
  }
  /** Bảng chúc mừng Đỉnh — mỗi lần Đỉnh hiện một lần trên máy này. */
  function tdPopup(x) {
    const t = x && x.td;
    if (!tdOn() || !t || !t.moi || !t.moi.length || document.querySelector('.overlay')) return;
    const key = 'ld_td_xem_' + user.id, xem = store.get(key, []);
    const moi = t.moi.filter((m) => xem.indexOf(m.id) < 0);
    if (!moi.length) return;
    store.set(key, xem.concat(moi.map((m) => m.id)).slice(-40));
    const m = moi[0], cap = NV.tienDo(+x.xp || 0).cap;
    const chip = [`<span class="gm-td-ly">${fmtNum(m.diem)} điểm</span>`];
    if (m.hang) chip.push(`<span class="gm-td-ly">Top ${xpInt(m.hang)}${m.soLop ? '/' + xpInt(m.soLop) : ''} lớp ${esc(user.lop || '')}</span>`);
    let off = null;
    const offHash = () => { if (off) off(null); };
    window.addEventListener('hashchange', offHash, { once: true });
    modal(`<div style="text-align:center" id="tdPop">${tdAva({ nhanVat: x.nhanVat, cap }, 120)}
      <h2 style="margin:16px 0 6px">Em lên Đỉnh! ⛰️</h2><p style="margin:4px 0"><b>${esc(m.tieuDe)}</b></p><p style="margin:6px 0">${chip.join(' ')}</p>
      ${moi.length > 1 ? `<p class="small" style="margin:4px 0">Em lên Đỉnh ở ${xpInt(moi.length)} đề Kiểm tra.</p>` : ''}
      <p class="muted small" style="margin-top:10px">Khung vàng quanh ảnh nhân vật 7 ngày, tới ${tdDm(m.het)}. ${t.an ? 'Em đang ẩn tên khỏi thẻ Vinh danh của lớp.' : 'Tên em ở thẻ Vinh danh của lớp tới ' + tdDm(m.het) + '.'}</p>
      <p class="muted small" style="margin:2px 0 0">Không cộng XP, không cộng vào điểm thật.</p></div>
      <div class="modal-actions"><button class="btn btn-primary" data-close="ok" style="width:100%">Tuyệt!</button></div>`, { onOpen(md, close) { off = close; } })
      .then(() => window.removeEventListener('hashchange', offHash));
  }
  /** #/vinh-danh: đủ danh sách Đỉnh của lớp 7 ngày qua + "Ẩn tên em khỏi vinh danh". */
  async function viewVinhDanh() {
    const my = App.currentView();
    $app.innerHTML = loadingHtml();
    if (!(await xpGuard()) || App.currentView() !== my) return;
    let x;
    try { x = await api('xpMe'); } catch (e) { if (App.currentView() === my) $app.innerHTML = errorBox(e); return; }
    if (App.currentView() !== my) return;
    const t = x.td;
    if (!x.bat || !t || !tdOn()) { location.hash = '#/'; return; }
    const luat = `Các bạn lên Đỉnh ở đề Kiểm tra (từ 20 câu, lượt đầu) trong 7 ngày qua: từ ${fmtNum(t.moc)} điểm${t.top ? `, hoặc top ${xpInt(t.top)} của lớp (lớp từ 10 bài)` : ''}.`;
    const de = t.de.map((g) => `<div class="gm-td-de">${esc(g.tieuDe)} · hết ${tdDm(g.het)}</div><ul class="gm-td-list">
      ${g.ds.map((p) => `<li>${tdAva(p, 40)}<div class="who"><b>${esc(p.ten)}${p.toi ? ' (em)' : ''}</b><span>${p.hang ? 'Top ' + xpInt(p.hang) + ' · ' : ''}${fmtNum(p.diem)} điểm</span></div></li>`).join('')}</ul>`).join('');
    $app.innerHTML = `<a class="gm-hh-back" href="#/">‹ Trang chủ</a><h1>🏆 Vinh danh lớp ${esc(user.lop || '')}</h1>
      <div class="muted small" style="margin:-6px 0 12px">${luat}</div>
      <div class="card" id="tdDs">${de || `<div class="empty" style="padding:12px 0">${t.anBang ? 'Thầy đang tắt bảng xếp hạng nên vinh danh lớp tạm ẩn. Em vẫn giữ khung vàng khi lên Đỉnh.' : 'Tuần này lớp chưa có bạn lên Đỉnh. Đề Kiểm tra tới là cơ hội của em!'}</div>`}</div>
      <div class="card"><label class="gm-td-an"><input type="checkbox" id="tdAn"${t.an ? ' checked' : ''}> <span><b>Ẩn tên em khỏi vinh danh</b>
        <span class="muted small" style="display:block">Bạn cùng lớp sẽ không thấy em ở đây. Em vẫn giữ khung vàng.</span></span></label></div>`;
    const cb = document.getElementById('tdAn');
    cb.onchange = async () => {
      cb.disabled = true;
      try {
        const r = await api('vinhDanhAn', { an: cb.checked });
        cb.checked = !!r.an;
        App.cacheDel('home'); homeInflight = null;
        toast(r.an ? 'Đã ẩn tên em khỏi vinh danh.' : 'Tên em hiện lại ở vinh danh.');
      } catch (e) { cb.checked = !cb.checked; toast(e.message, 'err'); }
      cb.disabled = false;
    };
  }

  /** Màn vào đề Kiểm tra (lượt đầu, từ 20 câu): báo trước mốc Bứt phá / Đỉnh (khách hàng Pha 17: "làm bài không có đích"). */
  function tdIntroHtml(e) {
    if (!tdOn() || e.loaiDe !== 'KIEM_TRA' || +e.soCau < 20 || +e.daLam > 0 || !e.canStart) return '';
    const t = user && store.get('ld_td_moc_' + user.id, null);
    if (!t || t.moc == null) return '';
    const bp = t.tot == null ? '' : `Từ <b>${fmtNum(Math.min(10, t.tot + (t.buoc || 1)))} điểm</b>: 🚀 Bứt phá, thêm 1 thẻ giữ lửa. `;
    return `<div class="gm-ld-note" id="tdIntro"><span class="f" aria-hidden="true">🏆</span><div>${bp}Từ <b>${fmtNum(t.moc)} điểm</b>${t.top ? ` hoặc top ${xpInt(t.top)} lớp` : ''}: ⛰️ lên bảng vinh danh lớp. Chỉ tính lượt đầu.</div></div>`;
  }
  /** Dòng thưởng điểm cao trong ô XP ở trang kết quả (Bứt phá ngay lúc nộp; Đỉnh: báo giờ xét). */
  function tdResHtml(x) {
    const t = x && x.thuong;
    if (!t || !tdOn()) return '';
    const L = (cls, f, b, more) => `<div class="gm-td-line${cls ? ' ' + cls : ''}"><span class="f" aria-hidden="true">${f}</span><div class="t"><b>${b}</b>${more || ''}</div></div>`;
    const out = [];
    if (t.luot2) out.push(L('', 'ℹ️', 'Làm lại không tính thưởng điểm cao', '<small>Chỉ lượt đầu của đề Kiểm tra được xét Đỉnh và Bứt phá.</small>'));
    if (t.khong) {
      const ly = { ROI_TRANG: 'Bài này rời trang từ 3 lần', NOP_MUON: 'Bài nộp sau lúc bảng xếp hạng mở', QUA_GIO: 'Bài nộp quá giờ làm bài',
        IT_CAU: 'Bài làm dưới nửa số câu', IT_GIO: 'Bài nộp trước 1/3 thời gian làm bài' }[t.khong] || 'Bài chưa đạt mức làm nghiêm túc';
      out.push(L('', 'ℹ️', 'Bài này không tính thưởng điểm cao', `<small>${ly} nên không xét Đỉnh và Bứt phá.</small>`));
    }
    if (t.butPha) {
      const b = t.butPha;
      const the = b.the ? `🛡️ +1 thẻ giữ lửa (em có ${xpInt(b.theCon)})` : `🛡️ Túi thẻ giữ lửa đã đầy (${xpInt(b.theCon)}/${xpInt(b.theCon)}) nên không thêm thẻ`;
      const nen = b.nen && TD_NEN_TEN[b.nen] ? ` · 🎨 mở nền tên <span class="gm-td-nen nen-${b.nen}">${esc(TD_NEN_TEN[b.nen])}</span>` : ' · em đã mở đủ 8 nền tên';
      out.push(L('bp', '🚀', `Bứt phá! ${fmtNum(b.tu)} → ${fmtNum(b.len)}`,
        `<small>Cao hơn điểm tốt nhất trước đây của em ở đề Kiểm tra (${fmtNum(b.tu)}) ${fmtNum(Math.round((b.len - b.tu) * 100) / 100)} điểm.</small><small>${the}${nen}</small>
        ${b.nen && TD_NEN_TEN[b.nen] ? `<button type="button" class="btn btn-sm" style="margin-top:6px" data-tdnen="${esc(b.nen)}">Dùng nền này</button>` : ''}`));
    }
    if (t.moc != null) out.push(L('', '📍', `Bài này là mốc của em: ${fmtNum(t.moc)}`,
      `<small>Đề Kiểm tra đầu tiên của em. Lần sau cao hơn từ ${fmtNum(t.buoc || 1)} điểm (từ ${fmtNum(Math.min(10, t.moc + (t.buoc || 1)))}) là Bứt phá.</small>`));
    if (t.dinhCho) out.push(L('dinh', '⛰️', `Em đạt mốc Đỉnh (từ ${fmtNum(t.dinhCho.nguong)} điểm)`,
      `<small>Vinh danh và khung vàng hiện ${t.dinhCho.luc ? 'lúc ' + ldGio(t.dinhCho.luc) : 'khi đề đóng'} (sau giờ đóng đề và thời gian làm bài).</small>`));
    if (!out.length) return '';
    if (t.butPha) { App.cacheDel('home'); homeInflight = null; }
    return `<div id="tdRes">${out.join('')}<div class="muted small" style="margin-top:6px">Thưởng điểm cao chỉ tính lượt đầu của đề Kiểm tra từ 20 câu. Không cộng XP, không cộng vào điểm thật.</div></div>`;
  }
  /** Chọn nền tên (nút "Dùng nền này" ở trang kết quả và lưới nền ở thẻ của em). */
  async function tdChonNen(nen) {
    const r = await api('nenTenChon', { nen });
    App.cacheDel('home'); homeInflight = null;
    return r.nen || '';
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tdnen]');
    if (!b) return;
    let ok = false;
    withBusy(b, async () => {
      try {
        await tdChonNen(b.dataset.tdnen);
        ok = true;
        toast('Đã đổi nền tên. Bạn bè thấy khi bấm vào ảnh của em.');
      } catch (err) { toast(err.message, 'err'); }
    }).then(() => { if (ok) { b.textContent = '✓ Đang dùng nền này'; b.disabled = true; } });
  });

  /* ===== Pha 22 (C1): bấm vào ảnh nhân vật → thẻ có nền tên và huy hiệu trưng ===== */
  var achX = null; // { my, x }: dữ liệu trang Thành tích đang mở, dùng lại cho thẻ của em
  /** Nút ảnh nhân vật. m: { ten, nhanVat, cap, nen, vang, trung, toi, bang (1: bảng xếp hạng, tên là biệt danh) }. */
  const theNut = (m, html) => `<button type="button" class="gm-the-nut" data-the="${esc(JSON.stringify({ ten: m.ten, nhanVat: m.nhanVat, cap: m.cap, nen: m.nen, vang: m.vang ? 1 : 0, trung: m.trung, toi: m.toi ? 1 : 0, bang: m.bang }))}" aria-label="${m.toi ? 'Xem thẻ của em' : 'Xem thẻ của ' + esc(m.ten)}">${html}</button>`;
  /** Phần đầu thẻ: ảnh lớn, tên trên nền, cấp. */
  const theDau = (m) => `<span class="gm-td-av${tdVang(m)}" style="width:112px;height:112px">${nhAva(m, 112)}</span>
      <h2 class="gm-the-ten" id="theTen">${tdTenNen(m, esc(m.ten))}</h2>
      <div class="muted small">${m.nhanVat ? esc(NV.tenCap(NV.huong(m.nhanVat), Math.max(1, +m.cap || 1))) + ' · ' : ''}Cấp ${xpInt(m.cap || 1)}</div>`;
  const theTrung = (t) => (t && t.length && hhOn() ? `<ul class="gm-the-hh" id="theHh">${t.map((b) => `<li>${hhMd(b)}<b>${esc(b.ten)}</b></li>`).join('')}</ul>` : '');
  document.addEventListener('click', (e) => {
    if (!e.target.closest) return;
    const ten = e.target.closest('.gm-nh-mem .who'); // ở Nhóm bấm vào tên cũng mở thẻ
    const b = ten ? ten.parentNode.querySelector('[data-the]') : e.target.closest('[data-the]');
    if (!b) return;
    let m;
    try { m = JSON.parse(b.dataset.the); } catch (err) { return; }
    if (m.toi) theCuaEm(m);
    else modal(`<div class="gm-the" id="theBan">${theDau(m)}${theTrung(m.trung)}</div><div class="modal-actions"><button class="btn" data-close style="width:100%">Đóng</button></div>`);
  });
  /** Thẻ của chính em: thêm chọn nền tên và đường tới chọn huy hiệu trưng. m: phần đã biết (tên hiển thị, huy hiệu trưng). */
  function theCuaEm(m) {
    const ve = (x) => {
      const t = x.td, o = { ten: m.ten || user.hoTen, nhanVat: x.nhanVat, cap: NV.tienDo(+x.xp || 0).cap, nen: t && t.nen, vang: t && t.vang };
      const hh = hhOn() && nhOn() && !m.bang ? '<div class="gm-the-muc"><div class="gm-nh-h"><b>Huy hiệu trưng</b><a class="btn btn-sm" href="#/thanh-tich/huy-hieu/trung">Chọn huy hiệu</a></div><div id="theTrungEm" class="muted small">Đang tải…</div></div>' : '';
      return { o, html: `${theDau(o)}${tdNvHtml(x)}${hh}<p class="muted small" id="theGhi" style="margin:10px 0 0">${m.bang ? 'Ở bảng này bạn khác chỉ thấy biệt danh, không thấy tên thật.' : 'Bạn bè bấm vào ảnh của em thì thấy thẻ này.'}</p>` };
    };
    /** Huy hiệu trưng: có sẵn thì dùng, chưa có thì hỏi nhóm (thẻ Huy hiệu sẽ xóa dấu "mới" nên không gọi ở đây). */
    const trungEm = async (md) => {
      const el = md.querySelector('#theTrungEm');
      if (!el) return;
      let t = m.trung || (hhMem && hhMem.uid === user.id ? hhMem.v.trung : null);
      try { if (!t) t = ((await api('nhomCuaEm')).ban || []).filter((b) => b.toi).map((b) => b.trung)[0]; } catch (e) { el.textContent = 'Chưa tải được. Em đóng thẻ rồi mở lại nhé.'; return; }
      if (!el.isConnected) return;
      if (t && t.length) { el.outerHTML = theTrung(t); return; }
      el.textContent = t ? 'Em chưa trưng huy hiệu nào.' : 'Em vào nhóm thì bạn trong nhóm mới thấy huy hiệu trưng.';
      const ghi = md.querySelector('#theGhi');
      if (!t && ghi) ghi.remove(); // chưa có nhóm: không ghi "Bạn bè bấm vào ảnh của em…"
    };
    const co = achX && achX.my === App.currentView() ? ve(achX.x) : null;
    modal(`<div class="gm-the" id="theEm">${co ? co.html : loadingHtml()}</div><div class="modal-actions"><button class="btn" data-close style="width:100%">Đóng</button></div>`, {
      async onOpen(md, close) {
        if (co) { tdNvBind(achX.x, co.o); return trungEm(md); }
        try {
          const x = await api('xpMe');
          if (!md.isConnected) return;
          if (!x.bat) return close(null);
          const v = ve(x);
          md.querySelector('#theEm').innerHTML = v.html;
          tdNvBind(x, v.o);
          trungEm(md);
        } catch (e) { toast(e.message, 'err'); close(null); }
      }
    });
  }
  /** Trong thẻ của em: khung vàng, số lần Đỉnh / Bứt phá, chọn nền tên. Nền chưa mở chỉ ghi một dòng (Pha 22: trước đây là 8 ô khóa). */
  function tdNvHtml(x) {
    const t = x && x.td;
    if (!tdOn() || !t) return '';
    const mo = t.nenMo || [], ds = t.nenDs && t.nenDs.length ? t.nenDs.filter((k) => TD_NEN_TEN[k]) : TD_NEN_DS;
    const het = (t.moi || []).reduce((m, d) => (d.het > m ? d.het : m), '');
    const co = ds.filter((k) => mo.indexOf(k) >= 0), sau = ds.filter((k) => mo.indexOf(k) < 0)[0];
    const opt = (k, ten, on) => `<label class="${on ? 'on' : ''}"><input type="radio" name="tdNen" value="${k}"${on ? ' checked' : ''}>${k ? `<span class="gm-td-sw nen-${k}" aria-hidden="true"></span>` : ''}${esc(ten)}</label>`;
    return `<div class="gm-the-muc" id="tdNv"><div class="gm-nh-h"><b>Nền tên</b><span>${xpInt(co.length)}/${xpInt(ds.length)}</span></div>
      ${t.vang || t.dinhLan || t.butPhaLan ? `<div class="small">${t.vang && het ? `⛰️ Khung vàng còn ${xpInt(tdConNgay(het, t.bay))} ngày · ` : ''}Đỉnh ${xpInt(t.dinhLan)} lần · Bứt phá ${xpInt(t.butPhaLan)} lần</div>` : ''}
      ${co.length ? `<div class="gm-td-nens" id="tdNens" role="radiogroup" aria-label="Chọn nền tên">${opt('', 'Không dùng nền', !t.nen)}${co.map((k) => opt(k, TD_NEN_TEN[k], t.nen === k)).join('')}</div>` : ''}
      <div class="muted small" id="tdNenSau">${sau ? `🔒 ${co.length ? 'Bứt phá lần nữa' : 'Bứt phá ở đề Kiểm tra (cao hơn điểm tốt nhất cũ từ ' + fmtNum(t.buoc || 1) + ' điểm)'} để mở nền ${esc(TD_NEN_TEN[sau])}.` : 'Em đã mở đủ 8 nền tên.'}</div></div>`;
  }
  function tdNvBind(x, o) {
    const g = document.getElementById('tdNens');
    if (!g) return;
    g.onchange = async (e) => {
      const r = e.target.closest('input[name="tdNen"]');
      if (!r) return;
      const cu = x.td.nen || '';
      g.querySelectorAll('input').forEach((i) => { i.disabled = true; });
      try {
        x.td.nen = await tdChonNen(r.value);
        toast(x.td.nen ? 'Đã đổi nền tên.' : 'Đã bỏ nền tên.');
      } catch (err) { x.td.nen = cu; toast(err.message, 'err'); }
      g.querySelectorAll('label').forEach((l) => { const i = l.querySelector('input'); l.classList.toggle('on', !!i && i.value === (x.td.nen || '')); if (i) { i.checked = i.value === (x.td.nen || ''); i.disabled = false; } });
      const lai = g.querySelector('input:checked');
      if (lai && (!document.activeElement || document.activeElement === document.body)) lai.focus(); // khóa tạm khi lưu làm mất chỗ đang đứng
      const xt = document.getElementById('theTen');
      if (xt) xt.innerHTML = tdTenNen({ nen: x.td.nen }, esc(o.ten));
    };
  }

  const xpTen = () => (user && user.hoTen ? user.hoTen.trim().split(/\s+/).slice(-1)[0] : 'em');
  /** Thay {ten} {xpCon} {capSau} {nhanVat}. Câu còn chỗ thay không điền được (vd {capSau} ở cấp 10) → '' (bỏ câu). */
  function xpFill(cau, h, xp) {
    if (!cau) return '';
    const td = NV.tienDo(xp);
    const map = { ten: xpTen(), nhanVat: NV.tenCap(h, td.cap) };
    if (td.den != null) { map.xpCon = xpInt(td.con); map.capSau = NV.tenCap(h, td.cap + 1); }
    let bad = false;
    const out = String(cau).replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(map, k) ? map[k] : (bad = true, m)));
    return bad ? '' : out;
  }
  function xpBarHtml(xp) {
    const td = NV.tienDo(xp);
    return `<div class="gm-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${td.phanTram}" aria-label="Tiến độ lên cấp"><i style="width:${td.phanTram}%"></i></div>`;
  }

  /** Dòng nhân vật + nhiệm vụ ở trang chủ (Pha 20, A1): một hàng, bấm vào mở Thành tích. Lời chào của nhân vật nằm ở trang Thành tích. */
  function xpHomeHtml(x) {
    if (!xpOn() || !x || !x.bat) return '';
    const xp = +x.xp || 0, td = NV.tienDo(xp), h = NV.huong(x.nhanVat);
    const moi = hhMoiN > 0 && +x.xp ? /* em chưa làm bài nào thì chưa có huy hiệu */ '<span class="badge badge-bad">Huy hiệu mới</span>' : '';
    const nv = nvHomeText(x);
    const s = nv ? nv.chu : td.den == null ? `${xpInt(xp)} XP · cấp cao nhất` : `${xpInt(xp)}/${xpInt(td.den)} XP`;
    if (!x.nhanVat) return hangHtml({ id: 'gmHome', href: '#/thanh-tich/chon', truoc: '<span class="gm-gift" aria-hidden="true">?</span>', b: 'Chọn bạn đồng hành', s: nv && !nv.xong ? `<span class="nv-mo" data-nvhop>${s} ›</span>` : s, sau: moi }); // bấm dòng nhiệm vụ → hộp, bấm chỗ khác → chọn nhân vật
    const viec = nv && !nv.xong, cap = `${esc(NV.tenCap(h, td.cap))} · Cấp ${td.cap}`;
    // còn nhiệm vụ: nhiệm vụ là dòng chính vì bấm vào mở hộp nhiệm vụ; bấm ảnh thì tới Thành tích
    return hangHtml({ id: 'gmHome', href: moi && !viec ? '#/thanh-tich/huy-hieu' : '#/thanh-tich', data: viec ? ' data-nvhop' : '',
      truoc: `<span class="gm-ava${tdVang(x.td)}">${NV.img(h, td.cap, 40, '')}</span>`, b: viec ? s : cap, s: viec ? cap : s, sau: moi });
  }

  /** Mục tiêu tối thiểu để được +15 XP (Q2), lấy từ dữ liệu trang chủ đã lưu; không có thì null (không ghi gì). */
  function xpGoalFloor() {
    if (!xpOn()) return null;
    const c = App.cacheGet('home');
    const x = c && c.d && c.d.xp;
    return x && x.bat && typeof x.mucTieuSan === 'number' ? x.mucTieuSan : null;
  }

  async function xpGuard() {
    if (xpOn()) return true;
    // chưa có cấu hình mới (vd vừa bật công tắc): hỏi lại máy chủ một lần
    if (!App.pubFresh() || !(pub && 'thanhTich' in pub)) await refreshPub();
    if (xpOn()) return true;
    location.hash = '#/';
    return false;
  }

  /** #/thanh-tich: thẻ Nhân vật, hành trình 10 cấp, cách nhận XP. */
  async function viewAchieve(arg) {
    const my = App.currentView();
    $app.innerHTML = loadingHtml();
    if (!(await xpGuard()) || App.currentView() !== my) return;
    if (/^(chuoi|thu-thach)$/.test(arg) && App.has('cuonLich')) { // Pha 23: hai trang cũ gộp vào Lịch
      history.replaceState(null, '', '#/thanh-tich/lich' + (location.hash.split('/')[3] === 'lop' ? '/lop' : '')); arg = 'lich';
    }
    let lichGoi = null, lichFile = null;
    if (arg === 'lich' && App.has('cuonLich')) { lichFile = lichTai(); lichFile.catch(() => {}); lichGoi = Promise.resolve(App.lichDangLuu).then(() => api('cuonLich')); lichGoi.catch(() => {}); } // gọi song song với xpMe cho nhanh
    let x;
    try { x = await api('xpMe'); } catch (e) { if (App.currentView() === my) $app.innerHTML = errorBox(e); return; }
    if (App.currentView() !== my) return;
    if (!x.bat) { location.hash = '#/'; return; }
    achX = { my, x };
    if (x.tt && x.tt.moiNhan) tcPopup(x); // Pha 19: vừa nhận thưởng ở đây thì chúc mừng luôn (trang chủ sau đó có thể đã sang thử thách mới)
    if (arg === 'chon') return renderPick(x);
    tcLop = tcOn() && x.tt ? x.tt.lop : null; // Pha 19
    if (arg === 'lich') { if (lichOn(x) && lichGoi) return renderLich(x, my, lichFile, lichGoi); history.replaceState(null, '', '#/thanh-tich'); } // Pha 23
    if (arg === 'chuoi') { if (stOn(x)) return renderStTab(x); history.replaceState(null, '', '#/thanh-tich'); }
    if (arg === 'nhom') { if (nhOn()) return renderNhTab(x, my); history.replaceState(null, '', '#/thanh-tich'); }
    if (arg === 'huy-hieu') { if (hhOn()) return renderHhTab(x, my, location.hash.split('/')[3] || ''); history.replaceState(null, '', '#/thanh-tich'); }
    if (arg === 'thu-thach') { if (tcOn() && x.tt) return renderTcTab(x, my); history.replaceState(null, '', '#/thanh-tich'); } // Pha 19
    renderAchieve(x);
    ldBdRow(my);
  }

  function renderAchieve(x) {
    const xp = +x.xp || 0, td = NV.tienDo(xp), h = NV.huong(x.nhanVat), H = NV.HUONG[h];
    const nguong = Array.isArray(x.nguong) && x.nguong.length === 10 ? x.nguong : NV.NGUONG;
    const luat = x.luat || {}, gh = x.gioiHan || {};
    const con = td.den == null ? 'Đã đạt cấp cao nhất' : `còn ${xpInt(td.con)} XP lên ${esc(NV.tenCap(h, td.cap + 1))}`;
    const hero = x.nhanVat
      ? `<div class="gm-hero">${theNut({ ten: user.hoTen, toi: 1 }, `<span class="art${tdVang(x.td)}">${NV.img(h, td.cap, 120, '')}</span>`)}<div>
          <div class="muted small">Cấp ${td.cap}/10 · ${esc(H.ten)}</div><h2 style="margin:0">${esc(NV.tenCap(h, td.cap))}</h2>
          ${xpBarHtml(xp)}<div class="gm-sub"><span>${xpInt(xp)} XP</span><span>${con}</span></div>
          <a class="btn btn-sm" style="margin-top:8px" href="#/thanh-tich/chon" id="gmDoi">Đổi nhân vật</a> <button type="button" class="btn btn-sm" style="margin-top:8px" id="gmThe" data-the="${esc(JSON.stringify({ ten: user.hoTen, toi: 1 }))}">Thẻ của em</button></div></div>`
      : `<div class="gm-hero"><div class="art" style="width:84px;height:84px"><span class="gm-gift" style="width:84px;height:84px;font-size:2.4rem">?</span></div><div>
          <div class="muted small">Cấp ${td.cap}/10 · ${xpInt(xp)} XP</div><h2 style="margin:0">Em chưa chọn bạn đồng hành</h2>
          ${xpBarHtml(xp)}<a class="btn btn-sm btn-primary" style="margin-top:8px" href="#/thanh-tich/chon" id="gmDoi">Chọn bạn đồng hành</a> <button type="button" class="btn btn-sm" style="margin-top:8px" data-the="${esc(JSON.stringify({ ten: user.hoTen, toi: 1 }))}">Thẻ của em</button></div></div>`;
    let say = '';
    if (x.nhanVat) for (const c of (x.thoai && x.thoai.CHAO) || []) { say = xpFill(c, h, xp); if (say) break; }
    const cap = H.cap.map((ten, i) => {
      const k = i + 1, st = k < td.cap ? 'done' : k === td.cap ? 'cur' : 'lock';
      const note = st === 'done' ? '✅ Đã đạt' : st === 'cur' ? 'Đang ở đây' : '🔒 Cần ' + xpInt(nguong[i]) + ' XP';
      return `<li class="${st}"><img src="${NV.hinh(h, k)}" alt="" loading="lazy" width="48" height="48"><div><b>Cấp ${k}: ${esc(ten)}</b><small>${note}</small></div></li>`;
    });
    const rows = XP_LUAT_TEXT.map(([ma, t, lim]) => {
      let l = '';
      if (ma === 'NOP') l = 'Chỉ ' + lim;
      else if (lim && gh[ma]) l = 'Tối đa ' + gh[ma] + ' ' + lim;
      return `<tr><td>${esc(t)}${l ? `<br><span class="muted small">${esc(l)}</span>` : ''}</td><td class="n">+${xpInt(luat[ma] != null ? luat[ma] : 0)}</td></tr>`;
    }).join('');
    $app.innerHTML = `<h1>Thành tích</h1>${nvTabsHtml(x, 'nhanVat')}
      <div class="card" id="gmHero">${hero}${say ? `<p class="gm-say" id="gmChao">${esc(say)}</p>` : ''}${ldOn() ? '<div class="gm-ld-bd hidden" id="ldBdRow"></div>' : ''}</div>
      <div class="card"><b>Cấp của em${x.nhanVat ? '' : ' (xem trước: ' + esc(H.ten) + ')'}</b><ul class="gm-path" id="gmPath">${cap.slice(td.cap - 1, td.cap + 1).join('')}</ul>
        <details class="gm-gap" id="gmCaps"><summary>Xem cả 10 cấp</summary><ul class="gm-path">${cap.join('')}</ul></details></div>
      <div class="card"><b>Cách nhận XP</b><table class="gm-tbl" id="gmRules"><tbody>${rows}</tbody></table>
        <div class="muted small" style="margin-top:6px" id="gmTran">Tối đa ${xpInt(x.tran)} XP mỗi ngày. Hôm nay em đã nhận ${xpInt(x.homNay)} XP. XP không cộng vào điểm thật.</div>
        <div class="muted small" id="nghiemTuc">${NGHIEM_TUC}</div></div>`;
  }

  /** #/thanh-tich/chon: lưới 7 hướng, chạm để xem trước 10 cấp, chọn → câu CHON. */
  function renderPick(x) {
    const xp = +x.xp || 0, k = NV.cap(xp);
    const keys = Object.keys(NV.HUONG);
    let sel = x.nhanVat && NV.HUONG[x.nhanVat] ? x.nhanVat : keys[0];
    const draw = () => {
      const H = NV.HUONG[sel];
      $app.innerHTML = `<h1>Chọn bạn đồng hành</h1>
        <p class="muted small" style="margin-top:-6px">Bạn ấy lớn lên mỗi khi em làm đề và sửa câu sai. Đổi được bất cứ lúc nào, XP giữ nguyên.</p>
        <div class="gm-pick" id="gmPick">${keys.map((h) => {
          const o = NV.HUONG[h];
          return `<button class="gm-opt${h === sel ? ' sel' : ''}" data-gmh="${h}" aria-pressed="${h === sel}"><div class="art">${NV.img(h, k, 84, '')}</div>
            <b>${esc(o.ten)}${o.moi ? '<span class="gm-new">MỚI</span>' : ''}</b><small>${esc(o.cap[0])} → ${esc(o.cap[9])}</small></button>`;
        }).join('')}</div>
        <div class="card" style="margin-top:12px"><b>Hành trình ${esc(H.ten)}</b><div class="gm-prev" id="gmPrev">${H.cap.map((t, i) =>
          `<figure><img src="${NV.hinh(sel, i + 1)}" alt="" loading="lazy">Cấp ${i + 1}<br>${esc(t)}</figure>`).join('')}</div></div>
        <div style="display:flex;gap:10px;margin-top:14px"><a class="btn" style="flex:1" href="${x.nhanVat ? '#/thanh-tich' : '#/'}">Để sau</a>
          <button class="btn btn-primary" style="flex:2" id="gmChon">${sel === x.nhanVat ? 'Giữ ' : 'Chọn '}${esc(H.ten)}</button></div>`;
    };
    draw();
    $app.onclick = (e) => {
      const b = e.target.closest('[data-gmh]');
      if (b) {
        sel = b.dataset.gmh; const y = window.scrollY; draw(); window.scrollTo(0, y);
        const nb = $app.querySelector(`[data-gmh="${sel}"]`);
        if (nb) nb.focus({ preventScroll: true });
        return;
      }
      const c = e.target.closest('#gmChon');
      if (!c) return;
      withBusy(c, async () => {
        try {
          const r = await api('xpChon', { nhanVat: sel });
          App.cacheDel('home');
          homeInflight = null;
          const cau = xpFill(r.cau, sel, xp);
          // đổi màn bằng menu khi khung còn mở → đóng khung (khách hàng Pha 10: khung đè lên trang chủ)
          let closeChon = null;
          const offHash = () => { if (closeChon) closeChon(null); };
          window.addEventListener('hashchange', offHash, { once: true });
          await modal(`<div style="text-align:center"><div style="width:120px;height:120px;margin:0 auto">${NV.img(sel, k, 120, '')}</div>
            <h2 style="margin:8px 0 2px">${esc(NV.tenCap(sel, k))}</h2><div class="muted small">${esc(NV.HUONG[sel].ten)} · cấp ${k}</div>
            ${cau ? `<p class="gm-say" id="gmChonSay" style="margin:12px 0 0">${esc(cau)}</p>` : ''}</div>
            <div class="modal-actions"><button class="btn btn-primary" data-close="ok" style="width:100%">Bắt đầu thôi!</button></div>`, { onOpen(m, close) { closeChon = close; } });
          window.removeEventListener('hashchange', offHash);
          if (/^#\/thanh-tich\/chon/.test(location.hash)) location.hash = '#/thanh-tich';
        } catch (err) {
          toast(err.message, 'err');
          if (/tắt/.test(err.message)) { refreshPub(); location.hash = '#/'; }
        }
      });
    };
  }

  /** Bảng chúc mừng lên cấp (màn 4). */
  function xpLevelUp(x) {
    const h = NV.huong(x.nhanVat), k = x.capSau;
    const cau = xpFill(x.thoai && x.thoai.LEN_CAP, h, x.sau);
    const sau = k < 10 ? `Cấp sau ở ${xpInt(NV.NGUONG[k])} XP` : 'Em đã đạt cấp cao nhất!';
    const d = document.createElement('div');
    d.className = 'gm-dim';
    d.id = 'gmLevelUp';
    const big = x.nhanVat ? NV.img(h, k, 170, '') : '<span class="gm-gift" style="width:170px;height:170px;font-size:4rem">?</span>';
    d.innerHTML = `<div class="gm-modal" role="dialog" aria-modal="true" aria-labelledby="gmLvT"><div class="big">${big}</div>
      <div class="gm-burst">✦ LÊN CẤP ${k} ✦</div><h2 id="gmLvT">${x.nhanVat ? esc(NV.tenCap(h, k)) : 'Cấp ' + k}</h2>
      ${x.nhanVat ? '' : '<p class="small" style="margin:2px 0 0"><a href="#/thanh-tich/chon" id="gmLvPick">Chọn bạn đồng hành →</a></p>'}
      ${cau ? `<p class="muted small" style="margin:4px 0 12px">${esc(cau)}</p>` : '<div style="height:10px"></div>'}
      <button class="btn btn-primary" style="width:100%" id="gmLvOk">Tuyệt vời!</button><div class="gm-note">${esc(sau)}</div></div>`;
    const back = document.activeElement;
    const close = () => { d.remove(); document.removeEventListener('keydown', onKey); if (back && back.isConnected && back.focus) back.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('#gmLvOk') || e.target.closest('#gmLvPick')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(d);
    d.querySelector('#gmLvOk').focus();
  }
  // đổi màn thì không để bảng lên cấp che màn mới

  /** Trang kết quả (lần nộp): ô "Em nhận được +N XP" sau ô điểm/mục tiêu, trước ô Sổ tay. */
  function xpAfterResult(v) {
    const x = v && v.xp;
    if (!x || !xpOn() || !NV) return;
    const h = NV.huong(x.nhanVat), cong = x.cong || [];
    const tong = cong.reduce((s, c) => s + (+c.xp || 0), 0);
    const label = (c) => c.ma === 'DUNG' ? `${c.so} câu đúng` : c.ma === 'KHAC_PHUC' ? `Khắc phục ${c.so} câu trong Sổ tay`
      : c.ma === 'GHI_CHU' ? `Ghi chú ${c.so} câu sai` : c.ma === 'NV_DU' ? '★ Xong hết nhiệm vụ hôm nay' : c.ma === 'THANG_MOC' ? `🗓️ Mốc ${((x.tt && x.tt.thang && x.tt.thang.moi) || []).map(xpInt).join(', ') || 'tháng trước:'} ngày học trong tháng`.replace('tháng trước: ngày học trong tháng', 'ngày học của tháng trước') : (XP_TEN[c.ma] || c.ma);
    const why = [];
    if (x.ngayKhong && App.has('chuoi')) why.push(`Bài này chưa tính ngày học 🔥 và XP làm đề: cần làm ít nhất ${xpInt(x.ngayKhong.cau)} câu${App.has('chuoiDung') ? ', đúng ít nhất 1 câu' : ''} và ở lại từ ${xpInt(x.ngayKhong.phut)} phút.`);
    else if (x.lyDo === 'IT_CAU' || x.lyDo === 'IT_GIO') why.push('Làm ít nhất nửa số câu và dùng 1/3 thời gian để nhận XP.');
    if (x.tt && x.tt.nhanh && tcOn()) why.push(`${xpInt(x.tt.nhanh.so)} câu em vừa sửa chưa góp cho thử thách của lớp: cần ở lại từ ${xpInt(x.tt.nhanh.phut)} phút.`);
    if (x.lyDo === 'IT_DUNG') why.push(`Đúng từ ${xpInt(x.canDung)} câu trở lên mới nhận ${v.luyenTap ? '+10 XP luyện tập' : '+20 XP nộp đề'}.`);
    if (x.lyDo === 'HET_LUOT_DE') why.push('Em đã nhận XP ở 2 lượt đầu của đề này.');
    if (x.chuoiKhong && App.has('chuoi')) why.push(`Bài này chưa tính ngày học 🔥: đúng dưới 1/3 thì cần làm ít nhất ${xpInt(x.chuoiKhong.cau)} câu và ở lại ${xpInt(x.chuoiKhong.phut)} phút.`);
    if (x.chuoiSai && App.has('chuoi')) {
      const c = x.chuoiSai, lam = (v.items || []).filter((it) => it.answer && !/^_+$/.test(String(it.answer))).length; // chỉ nói điều em còn thiếu
      why.push('Bài này chưa tính ngày học 🔥: cần đúng ít nhất 1 câu' + (v.diem > 0 ? ' (câu Đúng/Sai phải đúng đủ 4 ý)' : '') + (c.cau > lam ? `, làm từ ${xpInt(c.cau)} câu` : '') + (c.phut * 60 > (+v.thoiGianGiay || 0) ? `, ở lại từ ${xpInt(c.phut)} phút` : '') + '.');
    }
    if (x.mucTieuSan != null) why.push(`Đặt mục tiêu từ ${fmtNum(x.mucTieuSan)} điểm trở lên để nhận +15 XP.`);
    if ((x.hetLuot || []).indexOf('LUYEN') >= 0) why.push('Hôm nay em đã nhận XP của đủ 5 đề luyện tập' + (nvOn() ? ' — đề luyện từ đề thứ 6 không tính XP và không tính nhiệm vụ ngày. Mai làm tiếp nhé.' : '.'));
    if ((x.hetLuot || []).indexOf('KHAC_PHUC') >= 0) why.push('Hôm nay em đã nhận XP khắc phục đủ 20 câu.');
    if (x.chamTran) why.push(`Hôm nay em đã đạt ${xpInt(x.tran)} XP, mai tiếp nhé.`);
    const nvAll = nvAllNow(x);
    const cau = xpFill(x.thoai && x.thoai[nvAll ? 'NV_XONG' : x.tinhHuong], h, x.sau) || xpFill(x.thoai && x.thoai[x.tinhHuong], h, x.sau);
    const wrong = (v.items || []).some((it) => !(it.score >= it.max - 1e-9 && it.max > 0));
    const card = document.createElement('div');
    card.className = 'card gm-xp no-print';
    card.id = 'gmXp';
    card.innerHTML = `<h3>${tong ? 'Em nhận được <span id="gmXpTong">+' + xpInt(tong) + ' XP</span>' : 'XP bài này <span id="gmXpTong">+0</span>'}</h3>
      ${cong.length ? `<ul class="gm-rows">${xpRowsHtml(cong, x, label)}</ul>` : ''}
      ${why.map((t) => `<p class="gm-why${/^Bài này chưa tính ngày học/.test(t) ? ' ro' : ''}">${esc(t)}</p>`).join('')}
      ${tdResHtml(x)}${nvResHtml(x)}${stResHtml(x)}${nhResHtml(x)}${tcResHtml(x)}${hhResHtml(x)}
      ${cau ? `<div class="gm-hero" style="margin-top:10px"><div class="art" style="width:64px;height:64px">${x.nhanVat ? NV.img(h, x.capSau, 64, '') : '<span class="gm-gift" style="width:64px;height:64px">?</span>'}</div>
        <div class="gm-say" id="gmXpSay">${esc(cau)}${x.nhanVat ? ` <span class="muted small">— ${esc(NV.tenCap(h, x.capSau))}</span>` : ''}</div></div>` : ''}
      <div class="gm-sub" style="margin-top:8px"><span>Tổng ${xpInt(x.sau)} XP · cấp ${x.capSau}</span><span>Hôm nay +${xpInt(x.homNay)} XP</span></div>
      ${!x.nhanVat ? '<div style="margin-top:8px"><a href="#/thanh-tich/chon">Chọn bạn đồng hành →</a></div>' : ''}
      ${nvNextHtml(x) || (wrong && notebookAllowed() && !v.luyenTap ? '<div class="small" style="margin-top:8px"><b>Tiếp theo:</b> <a href="#/so-tay">Mở Sổ tay</a> — ' + 'câu sai đã lưu ở đó, đề đóng là em sửa được.' + '</div>' : '')}`;
    if (x.nv || x.nhom || x.tt) { App.cacheDel('home'); homeInflight = null; }
    const goal = $app.querySelector('.goal-card');
    const after = goal || $app.querySelector('.card');
    if (after && after.parentNode) after.parentNode.insertBefore(card, after.nextSibling); else $app.prepend(card);
    if (x.capSau > x.capTruoc && v.id && !store.get('ld_lvup_' + v.id, false)) {
      store.set('ld_lvup_' + v.id, true);
      xpLevelUp(x);
    }
  }

  /** Sổ tay: lưu loại lỗi / ghi chú vừa được thưởng → thông báo nhanh "+2 XP". */
  function xpNoteToast(r) {
    const x = r && r.xp;
    if (!x || !xpOn()) return;
    const tong = (x.cong || []).reduce((s, c) => s + (+c.xp || 0), 0);
    if (!tong) return;
    App.cacheDel('home');
    homeInflight = null;
    const xong = ((x.nv && x.nv.moiXong) || []).map((ma) => nvTask(x.nv, ma)).filter(Boolean);
    toast(`+${xpInt(tong)} XP — ` + (xong.length ? '✓ Nhiệm vụ: ' + xong.map((t) => t.chu).join(', ') : 'cảm ơn em đã ghi chú lỗi sai'), 'ok');
    if (nvAllNow(x)) nvAllModal(x);
    else if (x.capSau > x.capTruoc) xpLevelUp(x);
  }


  /* ---------- Pha 11: nhiệm vụ ngày theo điểm yếu — docs/spec/pha-11-nhiem-vu-ngay.md, mẫu docs/spec/mau/pha-11.html ---------- */
  /** Nhiệm vụ hiện cho học sinh: có Thành tích + máy chủ có "nhiemVu" + giáo viên không tắt CHO_NHIEM_VU. */
  function nvOn(p) {
    p = p || pub;
    return xpOn(p) && App.has('nhiemVu') && !!(p && p.nhiemVu !== false);
  }
  const NV_NHOM_TEN = { A: 'Làm đề', B: 'Sửa lỗi', C: 'Hiểu lỗi' };
  const NV_GOI = {
    DE_THI: ['làm bài nghiêm túc', 'Làm đề'],
    DE_NHANH: ['đề 10 phút', 'Làm ngay'],
    LUYEN_DE: ['đề tự tạo, đề nhanh hay câu đã sai đều được', 'Luyện tập'],
    SUA_CAU: ['làm đúng lại câu từng sai', 'Mở Sổ tay'],
    CAU_SAI: ['làm lại các câu sai gần đây', 'Làm ngay'],
    GHI_CHU: ['chọn loại lỗi + viết vì sao sai (từ 3 từ)', 'Ghi chú'],
    ON_LOI: ['5 câu · 7 phút', 'Làm ngay'],
    THI_THU: ['làm bài nghiêm túc', 'Làm đề'], // Pha 18
    ON_BAI: ['đề nhanh đúng bài hôm nay', 'Làm ngay']
  };
  const nvTask = (nv, ma) => ((nv && nv.ds) || []).find((t) => t.ma === ma);
  // Pha 18 (thầy chốt 22/12): đề thi thử là việc của tuần, không tính vào "xong hết" (+25); hôm chỉ có nó thì tính
  const nvNgan = (nv) => { const g = nv.ds.filter((t) => t.ma !== 'THI_THU'); return g.length ? g : nv.ds; };
  const nvDone = (nv) => nvNgan(nv).filter((t) => t.xong).length;
  const nvBonus = (nv) => { const l = nv.luat || { NV: 10, NV_DU: 15 }; return nvNgan(nv).length * l.NV + l.NV_DU; };
  const nvMini = (k, n) => `<span class="nv-mini" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span>`;
  /** Một dòng nhiệm vụ. opt: { why, nogo } */
  function nvRowHtml(t, opt) {
    opt = opt || {};
    const g = NV_GOI[t.ma] || ['', 'Làm ngay'];
    const goi = t.goi || {};
    const data = `data-nvgo="${esc(t.ma)}"${goi.examId ? ` data-exam="${esc(goi.examId)}"` : ''}${goi.bai ? ` data-bai="${esc(goi.bai)}"` : ''}${goi.loi ? ` data-loi="${esc(goi.loi)}"` : ''}`;
    return `<li class="nv-it${t.xong ? ' xong' : ''}" data-nvma="${esc(t.ma)}"><span class="nv-ck" aria-hidden="true">${t.xong ? '✓' : ''}</span>
      <span class="nv-tx">${esc(t.chu)}<small>${esc([g[0], tcGopLuon(t.ma)].filter(Boolean).join(' · '))}</small>${opt.why && t.vs ? `<span class="nv-why">Vì sao: ${esc(t.vs)}</span>` : ''}</span>
      ${t.xong ? `<span class="nv-xp">+${xpInt((opt.luat || {}).NV || 10)}</span>`
        : `<span class="nv-so">${t.da}/${t.can}</span>${opt.nogo ? '' : `<button type="button" class="nv-go" ${data}>${esc(g[1])} →</button>`}`}</li>`;
  }
  /** Trang chủ: chữ nhiệm vụ trên dòng nhân vật { chu, xong }; null khi không có nhiệm vụ hoặc nhiệm vụ đã nằm trong thẻ Nước rút (Pha 18). */
  function nvHomeText(x) {
    const nv = x && x.bat && x.nv;
    if (!nvOn() || !nv || !nv.ds || !nv.ds.length || (nrOn(x) && !x.nr.sauThi)) return null;
    const k = nvDone(nv), n = nvNgan(nv).length;
    return nv.du || k === n ? { xong: true, chu: `<span id="nvHome" class="xong">Xong hết nhiệm vụ hôm nay · +${xpInt(nvBonus(nv))} XP</span>` }
      : { xong: false, chu: `<span id="nvHome">Nhiệm vụ hôm nay: ${k}/${n} xong</span>` };
  }
  /** Ô XP trang kết quả: mỗi nhiệm vụ vừa xong một dòng "✓ Nhiệm vụ: …". */
  function xpRowsHtml(cong, x, label) {
    const out = [];
    cong.forEach((c) => {
      if (c.ma === 'NV' && x.nv && (x.nv.moiXong || []).length) {
        const per = Math.round(c.xp / x.nv.moiXong.length);
        x.nv.moiXong.forEach((ma) => { const t = nvTask(x.nv, ma); out.push(`<li class="nv-row"><span>✓ Nhiệm vụ: ${esc(t ? t.chu : ma)}</span><b>+${xpInt(per)}</b></li>`); });
      } else out.push(`<li><span>${esc(label(c))}</span><b>+${xpInt(c.xp)}</b></li>`);
    });
    return out.join('');
  }
  /** Xong hết nhiệm vụ ở lần nộp này: chỉ hiện khung chúc mừng một lần mỗi ngày (ghi nhớ trong máy). */
  function nvAllNow(x) {
    if (!x || !x.nv || !x.nv.duMoi || !nvOn()) return false;
    const k = 'ld_nv_all_' + xpToday();
    if (x._nvAll != null) return x._nvAll;
    x._nvAll = !store.get(k, false);
    store.set(k, true);
    try { Object.keys(localStorage).forEach((y) => { if (/^ld_nv_all_/.test(y) && y !== k) localStorage.removeItem(y); }); } catch (e) { /* soát G-6: dọn khóa ngày cũ */ }
    return x._nvAll;
  }
  function nvResHtml(x) {
    const nv = x && x.nv;
    if (!nv || !nvOn() || !nv.ds || !nv.ds.length) return '';
    const n = nvNgan(nv).length, k = nvDone(nv);
    if (nv.du) {
      return x._nvAll ? `<div class="nv-all" id="nvAll"><div class="st">✦ ✦ ✦</div><div class="big">Xong ${n === 3 ? 'cả 3' : 'hết'} nhiệm vụ!</div>
        <div class="muted small">${nvNgan(nv).map((t) => NV_NHOM_TEN[t.nh]).join(' · ')} — một ngày học trọn vẹn.</div>${nvMini(n, n)}</div>` : '';
    }
    return `<div class="nv-res" id="nvRes"><div class="nv-head"><b>Nhiệm vụ hôm nay ${k}/${n}</b>${nvMini(k, n)}</div>
      <ul class="nv-list">${nv.ds.map((t) => nvRowHtml(t, { nogo: t.xong })).join('')}</ul>
      <div class="muted small" style="margin-top:4px">Còn ${n - k} nhiệm vụ nữa là nhận thêm +${xpInt((nv.luat || {}).NV_DU || 15)} XP.</div></div>`;
  }
  /** "Tiếp theo": ưu tiên nhiệm vụ còn lại. */
  function nvNextHtml(x) {
    const nv = x && x.nv;
    if (!nv || !nvOn() || nv.du) return '';
    const t = nv.ds.find((y) => !y.xong);
    return t ? `<div class="small" style="margin-top:8px"><b>Tiếp theo:</b> ${esc(t.chu)} — xong là +${xpInt((nv.luat || {}).NV || 10)} XP.</div>` : '';
  }
  /** Sổ tay: xong nhiệm vụ cuối bằng ghi chú → khung chúc mừng (một lần mỗi ngày). */
  function nvAllModal(x) {
    if (!NV) return;
    const h = NV.huong(x.nhanVat), n = nvNgan(x.nv).length;
    const cau = xpFill(x.thoai && x.thoai.NV_XONG, h, x.sau);
    const back = document.activeElement;
    const d = document.createElement('div');
    d.className = 'gm-dim'; d.id = 'nvAllDlg';
    d.innerHTML = `<div class="gm-modal" role="dialog" aria-modal="true" aria-labelledby="nvAllT"><div class="nv-all" style="margin-top:0"><div class="st">✦ ✦ ✦</div>
      <div class="big" id="nvAllT">Xong ${n === 3 ? 'cả 3' : 'hết'} nhiệm vụ!</div><div class="muted small">+${xpInt((x.nv.luat || {}).NV_DU || 15)} XP thưởng · mai có nhiệm vụ mới</div>${nvMini(n, n)}</div>
      ${cau ? `<p class="gm-say" style="margin-top:10px">${esc(cau)}</p>` : ''}<button class="btn btn-primary" id="nvAllOk" style="width:100%;margin-top:12px">Tuyệt vời!</button></div>`;
    document.body.appendChild(d);
    const close = () => { d.remove(); if (back && back.focus) back.focus(); };
    d.querySelector('#nvAllOk').onclick = close;
    d.onclick = (e) => { if (e.target === d) close(); };
    d.querySelector('#nvAllOk').focus();
  }
  /** "Làm ngay →": đi thẳng tới việc cần làm. */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-nvgo]');
    if (!b) return;
    e.preventDefault();
    const ma = b.dataset.nvgo;
    if (ma === 'DE_THI') location.hash = '#/lam-bai/' + encodeURIComponent(b.dataset.exam || '');
    else if (ma === 'LUYEN_DE') location.hash = '#/luyen-tap';
    else if (ma === 'SUA_CAU') location.hash = '#/so-tay/nv-sua';
    else if (ma === 'GHI_CHU') location.hash = '#/so-tay/nv-ghichu';
    else if (ma === 'DE_NHANH' || ma === 'ON_BAI') nvLam(b, { kieu: 'NHANH', bai: [b.dataset.bai] });
    else if (ma === 'CAU_SAI') nvLam(b, { kieu: 'CAU_SAI' });
    else if (ma === 'ON_LOI') nvLam(b, { kieu: 'KHAC_PHUC', mau: 'MOT_LOI', ma: b.dataset.loi });
    else if (ma === 'THI_THU') location.hash = '#/nuoc-rut/thi-thu'; // Pha 18
  });
  /** Vào bài luyện từ một nhiệm vụ; bài đã mở (đổi trang bằng replaceState) thì cất hộp nhiệm vụ. */
  async function nvLam(b, body) {
    await startPractice(b, body);
    if (nvDong && location.hash === '#/luyen-tap/lam') nvDong();
  }
  /* ---------- Pha 18: nước rút trước kỳ thi — docs/spec/pha-18-nuoc-rut.md, mẫu docs/spec/mau/pha-18.html ---------- */
  /** Nước rút hiện cho học sinh: có Thành tích + máy chủ có "nuocRut" (máy chủ chỉ gửi x.nr khi em đang trong nước rút). */
  function nrOn(x) { return xpOn() && App.has('nuocRut') && (x === undefined || !!(x && x.bat && x.nr)); }
  const NR_MAU = { xam: 'var(--nr-xam)', do: 'var(--nr-do)', vang: 'var(--nr-vang)', xanh: 'var(--primary)' };
  const NR_MAU_TEN = { xam: 'Chưa đủ dữ liệu', do: 'Cần ôn', vang: 'Đang lên', xanh: 'Vững' };
  const nrDot = (m) => `<span class="gm-nr-dot ${esc(m || 'do')}" aria-hidden="true"></span>`;
  const nrD = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const nrDm = (s) => { const d = nrD(s); return d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}` : ''; };
  const nrThu = (s) => { const d = nrD(s); return d ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()] : ''; };
  const nrDiem = (v) => (v == null ? '—' : fmtNum(v));
  const nrPct = (c) => (c.thieu ? `chưa đủ dữ liệu (${xpInt(c.n || 0)} câu)` : `${xpInt(c.pct)}% đúng`);
  /** Bỏ "Bài 3." / "Chương II." ở đầu cho gọn khi cần một dòng. */
  const nrNgan = (s) => String(s || '').replace(/^\s*(Bài|Chương)\s+[IVXLC\d]+\.?\s*/i, '');
  function nrHhLine(moi) {
    if (!moi || !moi.length || !hhOn()) return '';
    return `<div class="gm-td-line" id="nrHhMoi"><span class="f" aria-hidden="true">🏅</span><div class="t"><b>Huy hiệu mới: ${moi.map((h) => esc(h.icon + ' ' + h.ten)).join(', ')}</b><small>bộ 🏁 Về đích</small></div></div>`;
  }
  /** Thẻ Nước rút ở trang chủ: thay chỗ dòng nhiệm vụ (không thêm thẻ mới khi ngoài nước rút). */
  function nrHomeHtml(x) {
    if (!nrOn(x)) return '';
    const n = x.nr, ky = n.kyThi || {};
    const top = `<div class="gm-nr-top"><div class="gm-nr-dem"><b>${xpInt(Math.max(0, n.conNgay))}</b><span>ngày</span></div>
      <div><h3>⏳ Nước rút · ${esc(ky.ten)}</h3><div class="muted">Thi ngày ${esc(ky.ngay)}${n.conNgay > 0 ? ` · còn ${xpInt(n.conNgay)} ngày` : ''}</div></div></div>`;
    if (n.sauThi) {
      const t = n.tongKet;
      if (!t) return ''; // em chưa tham gia ngày nào: không có gì để tổng kết
      const bits = (t.soNgay ? [`${xpInt(t.soNgay)} ngày nước rút`] : []).concat(`${xpInt(t.soDe || 0)} đề thi thử`);
      if (t.dau != null && t.cuoi != null && t.soDe > 1) bits.push(`${fmtNum(t.dau)} → ${fmtNum(t.cuoi)}`);
      if (t.lenXanh) bits.push(`${xpInt(t.lenXanh)} chương lên xanh`);
      if (t.ngayHoc) bits.push(`${xpInt(t.ngayHoc)} ngày học`);
      return `<div class="card gm-nr gm-nr-big" id="nrHome"><div class="e" aria-hidden="true">🏁</div><h2>Em đã về đích!</h2>
        <p class="small">${bits.map(esc).join(' · ')}</p>${nrHhLine(n.huyHieuMoi)}<a class="btn btn-sm" href="#/nuoc-rut/tien-bo">Xem đường tiến bộ</a></div>`;
    }
    if (n.homThi) {
      return `<div class="card gm-nr gm-nr-big" id="nrHome"><div class="e" aria-hidden="true">🍀</div><h2>Chúc em thi tốt!</h2>
        <p class="small">Hôm nay em thi: <b>${esc(ky.ten)}</b>. Bình tĩnh, đọc kỹ đề, làm câu chắc trước.</p>${nrHhLine(n.huyHieuMoi)}</div>`;
    }
    if (n.conNgay === 1 || n.nghi) {
      return `<div class="card gm-nr" id="nrHome">${top}<div class="gm-nr-big"><div class="e" aria-hidden="true">🌙</div><h2>${n.conNgay === 1 ? 'Mai em thi rồi!' : 'Hôm nay là ngày nghỉ'}</h2>
        <p class="small">Hôm nay không có nhiệm vụ. Xem lại vài câu đỏ trong Sổ tay nếu muốn, rồi nghỉ ngơi cho khỏe.</p>
        ${notebookAllowed() ? '<a class="btn btn-sm" href="#/so-tay">Mở Sổ tay</a> ' : ''}<a class="btn btn-sm" id="nrGo" href="#/nuoc-rut">Xem lộ trình →</a></div></div>`;
    }
    const b = n.baiHomNay;
    const nv = x.nv && nvOn() && x.nv.ds && x.nv.ds.length ? x.nv : null;
    // nhiệm vụ "Ôn bài hôm nay" đã có nút làm → ô bài chỉ còn nút Đổi bài (sang trang Nước rút)
    const coOn = nv && nv.ds.some((t) => t.ma === 'ON_BAI');
    const nut = !b ? '' : coOn ? (n.doiDuoc ? '<button type="button" class="btn btn-sm" id="nrDoiHome" data-nrdoi="1">Đổi bài</button>' : '')
      : practiceAllowed() ? `<button type="button" class="btn btn-sm" data-nrbai="${esc(b.bai)}">Ôn ngay</button>` : '';
    const bai = b ? `<div class="gm-nr-ch" id="nrBai">${nrDot(b.mau)}<b>Ôn hôm nay: ${esc(b.bai)}<div class="muted small" style="font-weight:400">${esc(nrNgan(b.chuong))} · ${esc(nrPct(b))}</div></b>${nut}</div>` : '';
    const l = (nv && nv.luat) || { NV: 10, NV_DU: 25 };
    const list = nv ? `<ul class="gm-nr-nv" id="nrNv">${nv.ds.map((t) => {
      const g = NV_GOI[t.ma] || ['', 'Làm ngay'], goi = t.goi || {};
      const data = `data-nvgo="${esc(t.ma)}"${goi.examId ? ` data-exam="${esc(goi.examId)}"` : ''}${goi.bai ? ` data-bai="${esc(goi.bai)}"` : ''}${goi.loi ? ` data-loi="${esc(goi.loi)}"` : ''}`;
      return `<li class="${t.xong ? 'xong' : ''}" data-nvma="${esc(t.ma)}"><span class="ck" aria-hidden="true">${t.xong ? '✓' : ''}</span><div class="t"><span>${esc(t.chu)}</span>${t.vs || tcGopLuon(t.ma) ? `<small>${esc([t.vs, tcGopLuon(t.ma)].filter(Boolean).join(' · '))}</small>` : ''}</div>
        ${t.xong ? `<span class="x">+${xpInt(l.NV)}</span>` : `<button type="button" class="nv-go" ${data} aria-label="${esc(g[1] + ': ' + t.chu)}">${esc(g[1])} →</button>`}</li>`;
    }).join('')}</ul>` : '';
    let foot;
    const conTT = nv && nvNgan(nv).length < nv.ds.length && nv.ds.some((t) => t.ma === 'THI_THU' && !t.xong) ? ' Đề thi thử là việc của tuần, làm hôm nào cũng được.' : '';
    if (nv && (nv.du || nvDone(nv) === nvNgan(nv).length)) foot = `✓ Xong hết việc hôm nay: <b>+${xpInt(l.NV_DU)} XP</b>${nv.nr ? ' (nước rút)' : ''}.${conTT}`;
    else if (nv) foot = `Xong ${conTT ? (nvNgan(nv).length > 1 ? nvNgan(nv).length + ' việc ngắn' : 'việc ngắn') : nv.ds.length === 3 ? 'cả 3 việc' : 'hết việc'}: <b>+${xpInt(l.NV_DU)} XP</b>${nv.nr ? ' (nước rút)' : ''}.${conTT}`;
    else foot = '';
    if (n.cuoi7) foot = '7 ngày cuối: không học bài mới, chỉ ôn câu đỏ và thi thử.' + (foot ? ' ' + foot : '');
    const tt = n.thiThu && !nv ? `<div class="small" style="margin-top:6px">📝 Đề thi thử tuần ${xpInt(n.thiThu.so)}: ${n.thiThu.daLam ? `đã làm · <b>${nrDiem(n.thiThu.diem)}</b> điểm` : '<a href="#/nuoc-rut/thi-thu">chưa làm →</a>'}</div>` : '';
    return `<div class="card gm-nr" id="nrHome">${top}${bai}${list}${nv && nv.ds.some((t) => t.coDoi) ? '<button type="button" class="btn btn-sm" data-nvdoi>Đổi 1 nhiệm vụ</button>' : ''}${tt}${nrHhLine(n.huyHieuMoi)}
      ${foot ? `<div class="muted small" style="margin-top:6px">${foot}</div>` : ''}<a class="btn btn-sm" id="nrGo" style="width:100%;margin-top:8px" href="#/nuoc-rut">Xem lộ trình →</a></div>`;
  }
  /* ---------- Pha 19: thử thách tháng và thử thách lớp — docs/spec/pha-19-thu-thach.md, mẫu docs/spec/mau/pha-19.html ---------- */
  function tcOn(p) { p = p || pub; return xpOn(p) && App.has('thuThach') && !!(p && p.thuThach !== false); }
  const TC_DV = { SUA: 'câu sửa', BAI: 'bài nghiêm túc', NGAY: 'ngày học' };
  const TC_DVN = { SUA: 'câu', BAI: 'bài', NGAY: 'ngày học' };
  const TC_VIEC = { SUA: (n) => `Cùng sửa <b>${n} câu</b> trong Sổ tay`, BAI: (n) => `Cùng làm <b>${n} bài</b> nghiêm túc`, NGAY: (n) => `Cùng có <b>${n} ngày học</b>` };
  const tcThang = (th) => `${+String(th).slice(5)}/${String(th).slice(0, 4)}`;
  let tcLop = null; // thử thách lớp đang mở (để ghi "góp luôn cho lớp" ở việc sửa câu)
  const tcNhan = (t) => (t.xp && t.toiThieu > t.cuaEm ? t.toiThieu - t.cuaEm : 0); // thầy đặt thưởng 0 XP thì không nhắc góp thêm
  const tcConHan = (t) => !!t.conHan; // máy chủ tính, không theo đồng hồ máy của em
  function tcGopLuon(ma) { return tcLop && tcLop.tt === 'MO' && tcLop.loai === 'SUA' && (ma === 'SUA_CAU' || ma === 'ON_LOI') ? 'Góp luôn cho thử thách của lớp' : ''; }
  /** Trang chủ: một hàng trong danh sách (M5: không thêm thẻ). Lớp không có thử thách thì không có dòng này. */
  function tcHomeHtml(x) {
    const t = tcOn() && x && x.bat && x.tt && x.tt.lop;
    tcLop = t || null;
    if (!t) return '';
    const c = t.tt === 'DAT'
      ? `Đã đạt ${xpInt(t.muc)} ${TC_DV[t.loai]}!${!t.daNhan && tcNhan(t) && tcConHan(t) ? ` Góp thêm ${xpInt(tcNhan(t))} ${TC_DVN[t.loai]} để nhận +${xpInt(t.xp)} XP` : ''}`
      : `${xpInt(t.tong)}/${xpInt(t.muc)} ${TC_DV[t.loai]} · em góp ${xpInt(t.cuaEm)}`;
    return hangHtml({ id: 'tcHome', href: `#/thanh-tich/${lichOn(x) ? 'lich' : 'thu-thach'}/lop`, truoc: hangIc('🎯'), b: 'Thử thách lớp ' + esc(t.lop), s: c });
  }
  const tcHua = (t) => (t.loiHua ? `<div class="gm-tc-hua"><span aria-hidden="true">🤝</span><div><b>Lời hứa của thầy:</b> ${esc(t.loiHua)}</div></div>` : '');
  /** Khung chúc mừng lớp đạt mốc: mỗi thử thách hiện một lần trên máy này (góp đủ sau thì hiện thêm một lần khi nhận XP). */
  function tcPopup(x) {
    const t = tcOn() && x && x.tt && x.tt.lop;
    if (!t || t.tt !== 'DAT' || document.querySelector('.overlay') || document.querySelector('.gm-dim')) return;
    const key = 'ld_tc_xem_' + user.id, xem = store.get(key, []), k = t.id + (t.daNhan ? ':n' : ''), khac = (x.tt.moiNhan && x.tt.moiNhan.khac) || [];
    if (xem.indexOf(k) >= 0 || (t.daXem || 0) >= (t.daNhan ? 2 : 1)) return; // daXem: đã xem ở máy khác
    store.set(key, xem.concat([k]).slice(-20));
    api('thuThachXem', { id: t.id }).catch(() => {});
    const som = Math.round((Date.parse(t.den) - Date.parse(t.dat)) / 864e5);
    const em = t.daNhan ? `Em góp <b>${xpInt(t.cuaEm)} ${TC_DVN[t.loai]}</b>${t.xp ? ` · <b style="color:var(--primary)">+${xpInt(t.xp)} XP</b>` : ''}`
      : tcNhan(t) && tcConHan(t) ? `Em góp thêm <b>${xpInt(tcNhan(t))} ${TC_DVN[t.loai]}</b> trước hết ngày ${tdDm(t.han)} thì cũng được +${xpInt(t.xp)} XP nhé.` : '';
    let off = null;
    const offHash = () => { if (off) off(null); };
    window.addEventListener('hashchange', offHash, { once: true });
    modal(`<div class="gm-tc-pop" id="tcPop"><div class="e" aria-hidden="true">🎉</div><h2>Lớp ${esc(t.lop)} đạt mốc!</h2>
      <p>${xpInt(t.soBan)} bạn cùng nhau đạt <b>${xpInt(t.muc)} ${TC_DV[t.loai]}</b>${som > 0 ? `, sớm ${xpInt(som)} ngày` : ''}.</p>${em ? `<p>${em}</p>` : ''}${tcHua(t)}${khac.map((o) => `<p style="margin-top:14px">Lớp ${esc(o.lop)} cũng đã đạt <b>${xpInt(o.muc)} ${TC_DV[o.loai]}</b>${o.xp ? ` · <b style="color:var(--primary)">+${xpInt(o.xp)} XP</b>` : ''}</p>${tcHua(o)}`).join('')}</div>
      <div class="modal-actions"><button class="btn btn-primary" data-close="ok" style="width:100%">Tuyệt vời</button></div>`, { onOpen(md, close) { off = close; } })
      .then(() => window.removeEventListener('hashchange', offHash));
  }
  /** Trang kết quả: qua mốc tháng, góp cho lớp. */
  function tcResHtml(x) {
    const v = x && x.tt;
    if (!v || !tcOn()) return '';
    const out = [], h = v.thang, t = v.lop;
    if (h && h.muc && ((h.moi || []).length || (h.ke && h.ke - h.ngay === 1))) {
      const small = !h.ke ? (App.has('cuonLich') ? `Tờ lịch tháng ${tcThang(h.th)} của em có dấu ĐẠT!` : `🎫 Em có tem tháng ${tcThang(h.th)}!`) : h.ke === h.muc ? `Còn ${xpInt(h.ke - h.ngay)} ngày học nữa là ${App.has('cuonLich') ? 'tờ lịch có dấu ĐẠT' : 'có tem tháng'}.` : `Còn ${xpInt(h.ke - h.ngay)} ngày học nữa là tới mốc ${xpInt(h.ke)}.`;
      out.push(`<div class="gm-td-line bp" id="tcResThang"><span class="f" aria-hidden="true">🗓️</span><div class="t"><b>${xpInt(h.ngay)}/${xpInt(h.muc)} ngày học trong tháng ${+h.th.slice(5)}</b><small>${small}</small></div></div>`);
    }
    if (t) {
      if (t.nhan) { const k = 'ld_tc_xem_' + user.id, m = store.get(k, []); if (!t.datMoi) store.set(k, m.concat([t.id + ':n']).slice(-20)); }
      const dv = TC_DVN[t.loai];
      const small = t.tt === 'DAT' ? (t.nhan ? `Em góp đủ phần nên được +${xpInt(t.nhan)} XP.` : t.daNhan ? (t.xp ? 'Lớp đã đạt mốc, em đã nhận thưởng.' : 'Lớp đã đạt mốc, có phần của em.') : tcNhan(t) && tcConHan(t) ? `Góp thêm ${xpInt(tcNhan(t))} ${dv} trước hết ngày ${tdDm(t.han)} thì em được +${xpInt(t.xp)} XP.` : '')
        : t.cuaEm > t.toiDa ? 'Phần tính cho lớp của em đã tối đa. Rủ bạn cùng góp nhé.' : `Cả lớp còn ${xpInt(t.muc - t.tong)} ${dv}, tới ${tdDm(t.den)}.`;
      out.push(`<div class="gm-td-line" id="tcResLop"><span class="f" aria-hidden="true">🎯</span><div class="t"><b>${t.datMoi ? `Lớp ${esc(t.lop)} vừa đạt mốc ${xpInt(t.muc)} ${TC_DV[t.loai]}!` : `Em góp ${xpInt(t.them)} ${dv} cho lớp: ${xpInt(t.tong)}/${xpInt(t.muc)}`}</b>${small ? `<small>${small}</small>` : ''}</div></div>`);
    }
    return out.join('');
  }
  function tcLopCard(t) {
    const het = t.tt === 'HET', dat = t.tt === 'DAT', pct = Math.min(100, Math.floor(100 * t.tong / t.muc));
    const tag = het ? 'đã kết thúc' : dat ? '✓ đã đạt' : t.con ? `còn ${xpInt(t.con)} ngày` : 'ngày cuối';
    const nut = het || (dat && (t.daNhan || !tcConHan(t))) ? '' : t.loai === 'SUA' ? (notebookAllowed() ? ['#/so-tay', 'Sửa câu trong Sổ tay'] : '') : practiceAllowed() ? ['#/luyen-tap', 'Vào luyện tập'] : ['#/', 'Xem đề đang mở'];
    const phan = het ? '' : t.daNhan ? (t.xp ? `<p class="small" style="margin:8px 0 0">✓ Em đã nhận <b>+${xpInt(t.xp)} XP</b>.</p>` : '')
      : dat && !tcConHan(t) ? '' : `<p class="muted small" style="margin:8px 0 0">${!dat && t.loai === 'SUA' ? 'Mỗi lần làm đúng lại một câu từng sai tính 1 (mỗi câu tối đa 2 lần). Đề sửa câu cần dùng từ 1/3 thời gian. ' : ''}${!dat && t.loai === 'BAI' ? 'Bài nghiêm túc: làm từ nửa số câu, dùng từ 1/3 thời gian, đúng từ 1/3 số câu. ' : ''}${dat || !t.xp ? '' : `Góp từ ${xpInt(t.toiThieu)} ${TC_DVN[t.loai]} thì được +${xpInt(t.xp)} XP khi lớp đạt mốc. `}${tcNhan(t) ? `Em cần thêm <b>${xpInt(tcNhan(t))}</b>${dat ? ` ${TC_DVN[t.loai]} trước hết ngày ${tdDm(t.han)} để nhận +${xpInt(t.xp)} XP` : ''}.` : t.xp ? 'Em đã đủ.' : ''}${t.cuaEm >= t.toiDa ? ` Lớp tính tối đa ${xpInt(t.toiDa)} cho mỗi bạn, em đã góp đủ mức này. Giờ nhờ các bạn khác nhé.` : ''}</p>`;
    return `<div class="card" id="tcLop"><div class="gm-hd-sec"><h3>🎯 Thử thách lớp ${esc(t.lop)}</h3><span class="gm-hd-tag${dat ? ' hieu' : ''}">${tag}</span></div>
      <div class="small">${TC_VIEC[t.loai](xpInt(t.muc))}, ${tdDm(t.tu)} → ${tdDm(t.den)}</div>
      <div style="margin-top:8px"><span class="gm-tc-so">${xpInt(t.tong)}</span> <span class="muted">/ ${xpInt(t.muc)} ${TC_DVN[t.loai]}</span></div>
      <div class="gm-nh-bar" role="img" aria-label="${pct}%"><i style="width:${pct}%"></i></div>
      <div class="gm-sub"><span>${xpInt(t.soBan)}/${xpInt(t.siSo)} bạn đã góp</span><em>Em góp ${xpInt(t.cuaEm)} ${TC_DVN[t.loai]}</em></div>
      ${het ? `<div class="gm-tc-hua"><span aria-hidden="true">💪</span><div><b>Lớp đã đi được ${pct}% đường.</b> Lần sau mình đi nốt nhé.</div></div>` : tcHua(t)}${phan}
      ${nut ? `<a class="btn${t.cuaEm >= t.toiDa ? '' : ' btn-primary'} btn-block" style="margin-top:10px" href="${nut[0]}" id="tcGo">${nut[1]}</a>` : ''}</div>`;
  }
  /** #/thanh-tich/thu-thach: lịch tháng + 3 mốc, thử thách lớp, tem tháng. */
  async function renderTcTab(x, my) {
    $app.innerHTML = `<h1>Thành tích</h1>${nvTabsHtml(x, 'tc')}${loadingHtml()}`;
    let d;
    try { d = await api('thuThach'); } catch (e) { if (App.currentView() === my) $app.innerHTML = `<h1>Thành tích</h1>${nvTabsHtml(x, 'tc')}${errorBox(e)}`; return; }
    if (App.currentView() !== my) return;
    const h = d.thang, dau = (new Date(d.homNay.slice(0, 7) + '-01T00:00:00Z').getUTCDay() + 6) % 7;
    const TEN = { h: 'đã học', t: 'dùng thẻ giữ lửa', n: 'ngày nghỉ' };
    const lich = `<div class="gm-tc-lich" id="tcLich">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((t) => `<b>${t}</b>`).join('')}${'<i></i>'.repeat(dau)}${d.lich.map((o) =>
      `<span class="${o.loai || ''}${o.ngay === d.homNay ? ' nay' : ''}" role="img" aria-label="${+o.ngay.slice(8)}${o.ngay === d.homNay ? ', hôm nay' : ''}${TEN[o.loai] ? ', ' + TEN[o.loai] : ''}"${TEN[o.loai] ? ` title="${TEN[o.loai]}"` : ''}>${+o.ngay.slice(8)}</span>`).join('')}</div>`;
    const thTen = tcThang(d.homNay.slice(0, 7));
    let thang;
    if (!h) thang = `<div class="card" id="tcThang"><div class="gm-hd-sec"><h3>🗓️ Tháng ${thTen}</h3></div>${lich}<p class="small" style="margin:10px 0 0">Tháng này gần như nghỉ cả tháng nên không có thử thách. Hẹn em tháng sau!</p><div class="lam-ngay">${lamDeNut()}</div></div>`;
    else {
      const loi = !h.ke ? (h.nhan < h.moc.length ? `🎉 Em đã đủ ngày học của tháng này! XP và tem sẽ nhận ở ngày học kế tiếp.` : '🎉 Em đã đạt thử thách tháng này!') : h.con >= h.ke - h.ngay ? `Còn <b>${xpInt(h.ke - h.ngay)} ngày học</b> nữa là tới mốc ${xpInt(h.ke)}. Không cần học liền nhau.`
        : `${h.ngay ? `Tháng này em có <b>${xpInt(h.ngay)} ngày học</b>. ` : ''}Mỗi ngày học vẫn giữ lửa 🔥. Sang tháng mới mình bắt đầu lượt mới nhé.`;
      thang = `<div class="card" id="tcThang"><div class="gm-hd-sec"><h3>🗓️ Tháng ${thTen}</h3><span class="gm-hd-tag${h.ke ? '' : ' hieu'}">${xpInt(h.ngay)}/${xpInt(h.muc)} ngày học</span></div>${lich}
        <div class="gm-tc-moc" role="img" aria-label="${xpInt(h.ngay)} trên ${xpInt(h.muc)} ngày học"><i style="width:${Math.min(100, 100 * h.ngay / h.muc)}%"></i></div>
        <div class="gm-tc-xl">${h.moc.map((m, i) => { const co = h.ngay >= m || h.nhan > i; return `<span class="${co ? 'co' : ''}"><b>${co ? '✓ ' : ''}${xpInt(m)} ngày</b>+${xpInt(h.xp[i])} XP${i === 2 ? ', tem' : ''}</span>`; }).join('')}</div>
        <p class="small" style="margin:10px 0 0">${loi}${h.giam ? ` Tháng này ${h.nghi ? `có ${xpInt(h.nghi)} ngày nghỉ` : 'ngắn'} nên mục tiêu là <b>${xpInt(h.muc)} ngày</b>.` : ''}</p>
        <p class="muted small" style="margin:4px 0 0">Ngày học là ngày có ít nhất một bài làm nghiêm túc.</p>${h.ke && !(d.lich || []).some((o) => o.ngay === d.homNay && o.loai === 'h') ? `<div class="lam-ngay">${lamDeNut()}</div>` : ''}</div>`;
    }
    const nay = d.homNay.slice(0, 7), tem = d.tem.filter((t) => t !== nay).sort();
    const temHtml = `<div class="card" id="tcTem"><h3>🎫 Tem tháng</h3><div class="gm-tc-tem">${tem.map((t) => `<span>Tem<br>${tcThang(t)}</span>`).join('')}${d.tem.includes(nay) ? `<span>Tem<br>${tcThang(nay)}</span>` : h ? `<span class="chua">${tcThang(nay)}<br>${xpInt(h.ngay)}/${xpInt(h.muc)}</span>` : ''}</div>${d.thangTruoc && !d.tem.includes(d.thangTruoc.th) ? `<p class="muted small" style="margin:10px 0 0" id="tcTruoc">Tháng ${tcThang(d.thangTruoc.th)}: ${xpInt(d.thangTruoc.ngay)} ngày học${d.thangTruoc.nhan ? `, qua ${xpInt(d.thangTruoc.nhan)} mốc` : ''}.</p>` : ''}</div>`;
    $app.innerHTML = `<h1>Thành tích</h1>${nvTabsHtml(x, 'tc')}${thang}${d.lop ? tcLopCard(d.lop) : d.truoc ? tcLopCard(d.truoc) : ''}${temHtml}`;
    const the = location.hash.split('/')[3] === 'lop' && document.getElementById('tcLop');
    if (the) the.scrollIntoView({ block: 'start' });
    if (d.lop) tcPopup({ tt: { lop: d.lop } });
  }

  const NR_VE = 'ld_nr_ve';
  function nrDoiBai(btn, xong) {
    return withBusy(btn, async () => {
      try {
        const r = await api('nuocRutDoiBai');
        App.cacheDel('nuocRut', 'home'); homeInflight = null;
        toast('Đã đổi sang ' + r.baiHomNay.bai, 'ok');
        xong();
      } catch (e) { toast(e.message, 'err'); }
    });
  }
  /** "Ôn ngay" / "Ôn bài này": đề nhanh đúng bài. */
  document.addEventListener('click', (e) => {
    const d = e.target.closest('[data-nrdoi]');
    if (d) { nrDoiBai(d, () => { if (/nuoc-rut/.test(location.hash)) viewNuocRut(''); else viewHome(); }); return; }
    const b = e.target.closest('[data-nrbai]');
    if (!b) return;
    e.preventDefault();
    const kq = b.closest('#nrRes'); // từ kết quả thi thử → bài ôn xong có lối quay về
    if (kq && kq.dataset.kq) store.set(NR_VE, { id: kq.dataset.kq, luc: Date.now() }); else store.del(NR_VE);
    startPractice(b, { kieu: 'NHANH', bai: [b.dataset.nrbai] });
  });

  function viewNuocRut(arg) {
    if (!practiceAllowed() && arg === 'thi-thu') arg = '';
    return cached('nuocRut', () => api('nuocRut'), (d) => renderNuocRut(d, arg), { skeleton: () => { $app.innerHTML = App.skeletonHtml('stats'); } })
      .catch((e) => { $app.innerHTML = errorBox(e); });
  }
  function nrOffHtml() {
    return `<h1>⏳ Nước rút</h1><div class="card empty" id="nrOff">Em chưa ở chế độ nước rút. Khi còn khoảng một tháng tới kỳ thi thầy khai, trang này hiện lộ trình ôn theo chương và đề thi thử hằng tuần.
      <div style="margin-top:10px"><a class="btn" href="#/">← Trang chủ</a></div></div>`;
  }
  function renderNuocRut(d, arg) {
    if (!d || !d.bat) { $app.innerHTML = nrOffHtml(); return; }
    if (arg === 'thi-thu') return renderThiThuIntro(d);
    if (arg === 'tien-bo') return renderNrTienBo(d);
    const ky = d.kyThi || {};
    const map = `<ul class="gm-nr-map" id="nrMap">${(d.banDo || []).map((c) => {
      const xu = c.xu ? ` · <span class="${c.xu > 0 ? 'gm-nr-up' : 'gm-nr-dn'}">${c.xu > 0 ? '▲' : '▼'} ${xpInt(Math.abs(c.xu))}% so với 7 ngày trước</span>` : '';
      return `<li data-mau="${esc(c.mau)}">${nrDot(c.mau)}<div class="t"><b>${esc(c.goc || c.ten)}</b><span>${c.thieu ? `${xpInt(c.n)} câu đã làm — chưa đủ dữ liệu` : `${xpInt(c.n)} câu gần nhất`}${xu}</span></div>
        <div class="gm-nr-bar" aria-hidden="true"><i style="width:${c.thieu ? 6 : Math.max(4, Math.min(100, +c.pct || 0))}%;background:${NR_MAU[c.mau] || NR_MAU.do}"></i></div><span class="gm-nr-pc">${c.thieu ? '—' : xpInt(c.pct) + '%'}</span><span class="sr-only">${esc(NR_MAU_TEN[c.mau] || '')}</span></li>`;
    }).join('') || '<li class="muted small">Kho luyện tập chưa có chương nào của khối em.</li>'}</ul>`;
    const NHAN = { THI: '🍀 Ngày thi', NGHI: '🌙 Nghỉ ngơi', SO_TAY: '📓 Sổ tay đỏ' };
    const week = (d.lich7 || []).map((o, i) => `<div title="${esc(o.loai === 'BAI' ? o.bai + ' · ' + o.chuong : '')}" class="${i === 0 ? 'nay' : o.loai !== 'BAI' ? 'tt' : ''}"><b>${i === 0 ? 'Hôm nay' : nrThu(o.ngay)}</b>${nrDm(o.ngay)}<br>${o.loai === 'BAI' ? `${nrDot(o.mau)} ${esc(nrNgan(o.chuong))}<small>${esc(nrNgan(o.bai))}</small>` : NHAN[o.loai] || ''}</div>`).join('');
    const b = d.baiHomNay;
    const tb = d.tienBo || { ds: [], soDe: 0 };
    const tt = d.thiThu;
    const ttLine = tt ? `Tuần này: <b>Đề thi thử tuần ${xpInt(tt.so)}</b> — ${tt.daLam ? `đã làm, lượt đầu <b>${nrDiem(tt.diem)}</b> điểm` : 'chưa làm'}` : (d.conNgay >= 0 ? 'Đề thi thử tuần này chưa có (đề ghép khi còn từ 3 ngày trở lên tới kỳ thi).' : '');
    const vd = d.veDich && hhOn() ? d.veDich : null;
    $app.innerHTML = `<h1>⏳ Nước rút</h1><div class="muted small">${esc(ky.ten)} · ${esc(ky.ngay)}${d.conNgay > 0 ? ` · còn <b>${xpInt(d.conNgay)} ngày</b>` : d.homThi ? ' · <b>hôm nay thi</b>' : ''}</div>
      ${b ? `<div class="card" id="nrToday"><div class="gm-hd-sec"><h3>🎯 Bài hôm nay</h3>${d.doiDuoc ? '<button type="button" class="btn btn-sm" id="nrDoi" data-nrdoi="1">⇄ Đổi bài</button>' : `<span class="gm-hd-tag">${d.onXong ? '✓ đã ôn xong' : 'đã đổi 1 lần'}</span>`}</div>
        <div class="gm-nr-ch" style="margin-top:4px">${nrDot(b.mau)}<b>${esc(b.bai)}<div class="muted small" style="font-weight:400">${esc(b.goc || b.chuong)} · ${esc(nrPct(b))}</div></b>
        ${practiceAllowed() ? `<button type="button" class="btn btn-sm btn-primary" data-nrbai="${esc(b.bai)}">Ôn ngay</button>` : ''}</div>
        <div class="muted small">Đề nhanh của bài này. Mỗi ngày đổi được 1 lần sang bài khác.</div></div>` : ''}
      <div class="card"><div class="gm-hd-sec"><h3>🗺️ Bản đồ chương</h3></div>
        <div class="muted small">Tỉ lệ đúng 60 câu gần nhất của mỗi chương.</div>
        <div class="gm-nr-leg"><span>${nrDot('do')} Cần ôn (dưới 50%)</span><span>${nrDot('vang')} Đang lên (50–69%)</span><span>${nrDot('xanh')} Vững (từ 70%)</span><span>${nrDot('xam')} Chưa đủ 10 câu</span></div>${map}</div>
      ${week ? `<div class="card"><div class="gm-hd-sec"><h3>📅 7 ngày tới</h3></div><div class="gm-nr-week" id="nrWeek">${week}</div>
        <div class="muted small">Dự kiến theo bản đồ chương hôm nay; bài thật chọn vào sáng mỗi ngày. Chương đỏ và chương chưa đủ dữ liệu quay lại nhiều hơn, không ôn một chương hai ngày liền. 7 ngày cuối không học bài mới, chỉ ôn câu đỏ trong Sổ tay và thi thử.</div></div>` : ''}
      <div class="card" id="nrTT"><div class="gm-hd-sec"><h3>📝 Đề thi thử hằng tuần</h3>${tb.soDe ? '<a class="btn btn-sm" href="#/nuoc-rut/tien-bo">Đường tiến bộ</a>' : ''}</div>
        <div class="small">${ttLine}</div>
        <div class="small" style="margin-top:4px">${tb.soDe ? `${xpInt(tb.soDe)} đề đã làm · điểm hiện tại <b>${nrDiem(tb.hienTai)}</b> (trung bình ${xpInt(tb.soTinh)} đề gần nhất, ước tính từ đề thi thử)` : 'Em chưa làm đề thi thử nào.'}</div>
        ${tt && practiceAllowed() ? `<a class="btn ${tt.daLam ? '' : 'btn-primary'} btn-block" style="margin-top:10px" href="#/nuoc-rut/thi-thu" id="nrTTGo">${tt.daLam ? 'Làm lại để luyện' : 'Vào đề thi thử tuần ' + xpInt(tt.so)} →</a>` : ''}</div>
      ${vd ? `<div class="card" id="nrVeDich"><h3>🏁 Về đích · ${vd.filter((h) => h.co).length}/${vd.length}</h3><ul class="gm-nr-map">${vd.map((h) => `<li class="${h.co ? '' : 'muted'}"><span aria-hidden="true" style="font-size:1.3rem;${h.co ? '' : 'filter:grayscale(1);opacity:.5'}">${esc(h.icon)}</span>
        <div class="t"><b>${esc(h.ten)}${h.co ? ' ✓' : ''}</b><span>${esc(h.moTa || '')}${h.tienDo ? ` · ${xpInt(h.tienDo[0])}/${xpInt(h.tienDo[1])}` : ''}</span></div></li>`).join('')}</ul></div>` : ''}`;
  }
  function renderThiThuIntro(d) {
    const tt = d.thiThu;
    if (!tt) { $app.innerHTML = `<h1>📝 Đề thi thử</h1><div class="card empty" id="nrTTNone">Tuần này chưa có đề thi thử.<div style="margin-top:10px"><a class="btn" href="#/nuoc-rut">← Nước rút</a></div></div>`; return; }
    const th = tt.thieu || {};
    const dong = [['Phần I · Trắc nghiệm', 'TN', 18], ['Phần II · Đúng/Sai', 'DS', 4], ['Phần III · Trả lời ngắn', 'TL', 6]]
      .map(([t, k, n]) => `<tr><td>${t}</td><td class="n">${xpInt(n - (+th[k] || 0))} câu${th[k] ? ` <span class="muted small">(kho chưa đủ ${n})</span>` : ''}</td></tr>`).join('');
    $app.innerHTML = `<div class="card" id="nrTTIntro"><span class="gm-ld-loai lt">📝 Đề thi thử</span><h1 style="margin:8px 0 4px">Đề thi thử tuần ${xpInt(tt.so)}</h1>
      <div class="muted small">Máy ghép từ kho luyện tập theo cấu trúc đề tốt nghiệp · cả khối cùng đề · làm lúc nào trong tuần cũng được</div>
      <div class="stats gm-nr-st3" style="margin-top:12px"><div class="stat"><b>${xpInt(d.phut || 50)}′</b><span>Thời gian</span></div><div class="stat"><b>${xpInt(tt.soCau)}</b><span>Số câu</span></div><div class="stat"><b>${tt.daLam ? nrDiem(tt.diem) : '—'}</b><span>${tt.daLam ? 'Điểm lượt đầu' : 'Chưa làm'}</span></div></div>
      <table class="gm-tbl" style="margin:10px 0"><tbody>${dong}</tbody></table>
      <div class="gm-ld-note"><span class="f" aria-hidden="true">⏳</span><div>${tt.daLam ? '<b>Em đã làm lượt đầu.</b> Lượt này là luyện lại, không tính vào đường tiến bộ.' : '<b>Lượt đầu là lượt tính</b> vào đường tiến bộ của em.'} Làm lại được để luyện. Không xếp hạng, không vào điểm thật. Lời giải hiện ngay khi nộp. Làm dưới nửa số câu hoặc dưới 1/3 thời gian thì chưa tính, em làm lại được.</div></div>
      <ul class="small"><li>Đồng hồ chạy ngay khi bấm Bắt đầu; hết giờ tự nộp.</li>${App.has('leaveCount') ? '<li>Rời trang làm bài được đếm số lần như đề thi, thầy cô thấy số này.</li>' : ''}<li>Chuẩn bị giấy nháp và máy tính bỏ túi như phòng thi.</li></ul>
      <button class="btn btn-primary btn-block" id="nrTTStart">${tt.daLam ? 'Làm lại để luyện' : 'Bắt đầu làm bài'}</button>
      <div style="margin-top:8px"><a href="#/nuoc-rut">← Nước rút</a></div></div>`;
    const s = document.getElementById('nrTTStart');
    s.onclick = () => startPractice(s, {}, { action: 'thiThuStart', noGoal: true, dau: !tt.daLam });
  }
  function renderNrTienBo(d) {
    const tb = d.tienBo || { ds: [] };
    const lam = tb.ds.filter((r) => r.daLam);
    const cols = tb.ds.map((r, i) => `<div class="c${i === tb.ds.length - 1 ? ' moi' : ''}"><b>${r.daLam ? fmtNum(r.diem) : '—'}</b><i style="height:${r.daLam ? Math.max(3, r.diem * 13) : 2}px"></i></div>`).join('');
    const tbLine = tb.hienTai != null ? `<div class="tb" style="bottom:${tb.hienTai * 13}px" aria-hidden="true"></div>` : '';
    const ph = (r, k) => (r.phan && r.phan[k] ? fmtNum(r.phan[k][0]) : '—');
    $app.innerHTML = `<h1>📈 Đường tiến bộ</h1><div class="muted small">Điểm lượt đầu các đề thi thử. Ước tính từ đề thi thử, không phải dự đoán điểm thi thật.</div>
      <div class="card" id="nrTienBo"><div class="gm-hd-sec"><h3>Điểm hiện tại: <span style="color:var(--accent)">${nrDiem(tb.hienTai)}</span></h3><span class="gm-hd-tag">TB ${xpInt(tb.soTinh || 0)} đề gần nhất</span></div>${tb.hienTai != null ? '<div class="muted small">Đường gạch cam: điểm hiện tại.</div>' : ''}
        ${tb.ds.length ? `<div class="gm-nr-cols" role="img" aria-label="${esc(lam.map((r) => 'Tuần ' + r.so + ': ' + fmtNum(r.diem)).join(', ') || 'Chưa có điểm')}">${cols}${tbLine}</div>
        <div class="gm-nr-xl">${tb.ds.map((r) => `<span>T${xpInt(r.so)}</span>`).join('')}</div>
        <div class="table-wrap"><table class="gm-tbl" style="margin-top:12px"><thead><tr><th>Tuần</th><th class="n">I</th><th class="n">II</th><th class="n">III</th><th class="n">Tổng</th></tr></thead><tbody>
          ${tb.ds.map((r) => `<tr><td>${r.kq ? `<a class="nr-kq" href="#/ket-qua/${encodeURIComponent(r.kq)}" aria-label="Mở lại kết quả tuần ${xpInt(r.so)}">T${xpInt(r.so)} · xem lại</a>` : 'T' + xpInt(r.so)}${r.ngay ? ' · ' + esc(r.ngay) : ''}</td>${r.daLam ? `<td class="n">${ph(r, 'I')}</td><td class="n">${ph(r, 'II')}</td><td class="n">${ph(r, 'III')}</td><td class="n"><b>${fmtNum(r.diem)}</b></td>` : '<td class="n muted" colspan="4">chưa làm</td>'}</tr>`).join('')}</tbody></table></div>`
        : '<p class="muted small">Chưa có đề thi thử nào.</p>'}</div>
      <a class="btn" href="#/nuoc-rut">← Nước rút</a>`;
  }
  /** Trang kết quả đề thi thử: điểm 3 phần, so tuần trước, 3 bài mất điểm nhiều nhất. */
  function nrResHtml(t, diem, id) {
    if (!t) return '';
    const p = t.phan || {};
    const so = t.truoc != null ? +(diem - t.truoc).toFixed(2) : null;
    const part = (k, ten) => (p[k] ? `<div><b>${fmtNum(p[k][0])}</b><span>Phần ${k} · /${fmtNum(p[k][1])}</span></div>` : '');
    return `<div class="card no-print" id="nrRes" data-kq="${esc(id || '')}"><div class="gm-hd-sec"><h3>📝 Đề thi thử tuần ${xpInt(t.so)}</h3><span class="gm-hd-tag">${t.lanDau ? 'Lượt đầu · tính vào tiến bộ' : t.chuaTinh ? 'Chưa tính' : 'Luyện lại · không tính'}</span></div>
      ${t.chuaTinh ? '<div class="notice small" id="nrChuaTinh">' + (t.thieu === 'IT_CAU' ? 'Em làm chưa tới nửa số câu' : t.thieu === 'IT_GIO' ? 'Em làm chưa tới 1/3 thời gian' : 'Em làm chưa tới nửa số câu hoặc chưa tới 1/3 thời gian') + ' nên bài này <b>chưa tính là lượt đầu</b>.' + (t.giu ? ' Em làm lại đề khi sẵn sàng; điểm và lời giải hiện sau lượt đó.</div><a class="btn btn-primary btn-block" id="nrLamLai" style="margin-top:10px" href="#/nuoc-rut/thi-thu">Làm lại đề này</a>' : '</div>') : ''}
      ${t.lanDau && so != null ? `<div class="small">So với tuần trước (${fmtNum(t.truoc)}): <b class="${so >= 0 ? 'gm-nr-up' : 'gm-nr-dn'}">${so >= 0 ? '▲' : '▼'} ${fmtNum(Math.abs(so))}</b></div>` : ''}
      ${t.giu ? '' : `<div class="gm-nr-parts">${part('I')}${part('II')}${part('III')}</div>`}
      ${t.giu ? '' : (t.baiMat || []).length ? `<h3 style="margin:10px 0 4px">🎯 Bài mất điểm nhiều nhất</h3><ul class="gm-nr-map">${t.baiMat.map((b) => `<li><div class="t"><b>${esc(b.bai)}</b><span>${esc(b.chuong)} · sai ${xpInt(b.sai)}/${xpInt(b.cau)} câu · mất ${fmtNum(b.mat)} điểm</span></div>
        ${practiceAllowed() ? `<button type="button" class="btn btn-sm" data-nrbai="${esc(b.bai)}">Ôn bài này</button>` : ''}</li>`).join('')}</ul>` : '<p class="small">Em không mất điểm ở bài nào. Tuyệt vời!</p>'}
      <div style="margin-top:8px"><a href="#/nuoc-rut">Xem lộ trình nước rút →</a></div></div>`;
  }
  /* ---------- Pha 12: chuỗi ngày học — docs/spec/pha-12-chuoi-ngay.md, mẫu docs/spec/mau/pha-12.html ---------- */
  /** Chuỗi hiện cho học sinh: có Thành tích + máy chủ có "chuoi" + dữ liệu chuỗi. */
  function stOn(x) { return xpOn() && App.has('chuoi') && !!(x && x.chuoi); }
  /** Viên "🔥 N ngày" ở góc ô nhân vật (một dòng với tên, ô không cao thêm). */
  function stPillHtml(x) {
    if (!stOn(x)) return '';
    const c = x.chuoi, so = +c.so || 0;
    let cls = 'gm-st-pill', t, tip;
    if (c.trangThai === 'chua') { cls += ' off'; t = '🔥 Bắt đầu'; tip = 'Nộp một bài làm nghiêm túc để có ngày học đầu tiên'; }
    else if (c.trangThai === 'khep') { cls += ' off'; t = '🔥 Nhóm lửa lại'; tip = 'Ngọn lửa cũ đã tắt. Một đề nhanh là nhóm lại ngọn lửa mới'; }
    else if (c.trangThai === 'cuoi') { cls += ' warn'; t = `🔥 ${so} · học hôm nay`; tip = `Hôm nay là ngày cuối giữ chuỗi ${so} ngày: nộp một bài làm nghiêm túc để giữ`; }
    else { if (!c.homNay) cls += ' off'; t = `🔥 ${so} ngày`; tip = c.homNay ? `Chuỗi ${so} ngày học — hôm nay em đã học` : `Chuỗi ${so} ngày học — hôm nay em chưa học`; }
    return `<a class="${cls}" id="stPill" href="#/thanh-tich/${lichOn(x) ? 'lich' : 'chuoi'}" title="${esc(tip)}" aria-label="${esc(tip)}">${esc(t)}${c.trangThai === 'cuoi' ? '<i class="gm-st-xg"> để giữ</i>' : ''}</a>`; // đặc tả: "học hôm nay để giữ"; màn hẹp bỏ "để giữ"
  }
  const stKhepKey = () => 'ld_st_khep_' + ((user && user.id) || ''); // kiểm thử G-K1: máy dùng chung
  const stLuc = (s) => { const m = /^(\d{2})\/(\d{2})\/\d{4} (\d{2}):(\d{2})/.exec(String(s || '')); return m ? `${m[3]}:${m[4]} ngày ${m[1]}/${m[2]}` : ''; };
  /** Khách hàng Pha 12: lối đi thẳng tới luyện tập từ ô thông báo (chỉ khi luyện tập đang mở). */
  const stGoHtml = () => (practiceAllowed() ? '<a class="gm-st-go" href="#/luyen-tap">Làm đề nhanh →</a>' : '');
  /** Ô thông báo trên ô nhân vật: tối đa MỘT ô, lời nhắc của thầy trước, rồi "chuỗi đã khép" (một lần). */
  function stNoteHtml(x) {
    if (!stOn(x)) return nhNoteHtml(x); // Pha 13: nhóm vẫn có ô thông báo khi máy chủ chưa có chuỗi
    if (x.nhac && x.nhac.id) {
      return `<div class="card gm-st-note teach" id="stNote" role="status"><span class="f" aria-hidden="true">📣</span><div><b>Lời nhắc của thầy</b><p>${esc(x.nhac.noiDung)}</p>
        ${stLuc(x.nhac.luc) ? `<div class="muted small">Gửi lúc ${esc(stLuc(x.nhac.luc))}</div>` : ''}${stGoHtml()}</div>
        <button class="x" type="button" data-stx="nhac" data-id="${esc(x.nhac.id)}" aria-label="Đã đọc, ẩn lời nhắc">×</button></div>`;
    }
    const nh = nhNoteHtml(x); // Pha 13: cổ vũ → nhóm đạt mục tiêu tuần, trước "lửa đã tắt"
    if (nh) return nh;
    const c = x.chuoi, k = c.khep;
    const nghiThi = nrOn(x) && (x.nr.homThi || x.nr.sauThi || x.nr.conNgay === 1 || x.nr.nghi); // Pha 18: hôm trước thi, ngày thi, mấy ngày tổng kết không giục làm đề
    if (!nghiThi && c.trangThai === 'khep' && k && k.so > 0 && store.get(stKhepKey(), '') !== k.ngay) {
      return `<div class="card gm-st-note" id="stNote" role="status"><span class="f" aria-hidden="true">🌙</span><div><b>Ngọn lửa ${xpInt(k.so)} ngày đã tắt</b>
        <p>Kỷ lục ${xpInt(c.kyLuc)} ngày vẫn là của em. Làm một đề nhanh để nhóm lửa lại nhé.</p>${stGoHtml()}</div>
        <button class="x" type="button" data-stx="khep" data-ngay="${esc(k.ngay)}" aria-label="Ẩn thông báo">×</button></div>`;
    }
    return '';
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-stx]');
    if (!b) return;
    const note = b.closest('#stNote');
    if (b.dataset.stx === 'khep') store.set(stKhepKey(), b.dataset.ngay);
    else if (b.dataset.stx === 'nhcuoi') store.set(nhCuoiKey(), b.dataset.ngay);
    else if (b.dataset.stx === 'nhthuong') { const a = store.get(nhThuongKey(), []); store.set(nhThuongKey(), (Array.isArray(a) ? a : []).concat([b.dataset.tuan]).slice(-4)); }
    else if (b.dataset.stx === 'hd') { hdMoiN = 0; hhDot(hhMoiN); api('hoiDapDaXem').catch(() => { /* lỗi mạng: lần sau hiện lại */ }); }
    else if (b.dataset.stx === 'covu') api('coVuDaXem', { ids: String(b.dataset.ids || '').split(',').filter(Boolean) }).catch(() => { /* lỗi mạng: lần sau hiện lại */ });
    else api('nhacDaXem', { id: b.dataset.id }).catch(() => { /* lỗi mạng: lần sau lời nhắc hiện lại, không sao */ });
    if (note) note.remove();
    const f = document.querySelector('#homeMain .btn, #gmHome'); if (f) f.focus(); // soát G-9: không mất chỗ focus
    App.cacheDel('home'); homeInflight = null;
  });
  /** Dòng chuỗi ở ô XP trang kết quả — chỉ bài nghiêm túc đầu tiên trong ngày. */
  function stResHtml(x) {
    const c = x && x.chuoi;
    if (!c || !c.moi || !App.has('chuoi')) return '';
    const so = +c.so || 0;
    let f = '🔥', b, more = '';
    if (c.khepCu > 0) { f = '🌱'; b = `<b>Chuỗi mới: 1 ngày.</b> Bắt đầu lại là bước khó nhất, em làm được rồi.`; }
    else if (!(c.truoc > 0)) { b = `<b>Ngày học đầu tiên!</b> Mai nộp thêm một bài nghiêm túc là có chuỗi 2 ngày.`; }
    else if (c.dungThe > 0) { f = '🧊'; b = `<b>Chuỗi ${xpInt(so)} ngày học!</b> Em lỡ ${xpInt(c.lo)} ngày nên đã dùng ${xpInt(c.dungThe)} thẻ giữ lửa. Còn ${xpInt(c.theCon)} thẻ.`; }
    else b = `<b>Chuỗi ${xpInt(so)} ngày học!</b> Bài đầu tiên hôm nay đã giữ lửa.`;
    if (!c.khepCu && c.truoc > 0) {
      const con = (+c.kyLuc || 0) - so + 1;
      if (c.kyLucMoi) more = '🏆 Kỷ lục mới!';
      else if (con > 0 && con <= 3) more = `Kỷ lục của em: ${xpInt(c.kyLuc)} ngày. Còn ${xpInt(con)} ngày nữa là phá kỷ lục.`;
      else if (c.kyLuc > so) more = `Kỷ lục của em: ${xpInt(c.kyLuc)} ngày.`;
    }
    return `<div class="gm-st-line" id="stRes"><span class="f" aria-hidden="true">${f}</span><div>${b}${more ? `<div class="muted small">${more}</div>` : ''}${App.has('cuonLich') ? '<a class="gm-st-go" id="stLich" href="#/thanh-tich/lich">Dán nhãn lên lịch →</a>' : ''}</div></div>`;
  }
  /* ---------- Pha 23: cuốn lịch — docs/spec/pha-23-cuon-lich.md; mã ở assets/js/cuon-lich.js, chỉ tải khi mở trang ---------- */
  function lichOn(x) { return stOn(x) && App.has('cuonLich'); }
  let lichDangTai = null, lichDaTai = false;
  const LICH_PHONG = 'https://fonts.googleapis.com/css2?family=Phudu:wght@500..900&family=Mali:wght@600;700&family=Pacifico&family=Baloo+2:wght@700;800&display=swap';
  /** Tải mã, giao diện và phông của lịch (cùng số ?v= với app.js). Hỏng thì lần mở sau tải lại. */
  function lichTai() {
    if (lichDaTai) return Promise.resolve();
    if (lichDangTai) return lichDangTai;
    const goc = (document.querySelector('script[src*="assets/js/app.js"]') || {}).src || 'assets/js/app.js';
    const them = (tag, o) => new Promise((xong, loi) => {
      const e = Object.assign(document.createElement(tag), o);
      e.onload = xong; e.onerror = () => { e.remove(); loi(new Error('Không tải được trang Lịch. Kiểm tra mạng rồi thử lại.')); };
      document.head.appendChild(e);
    });
    them('link', { rel: 'stylesheet', href: LICH_PHONG }).catch(() => {}); // thiếu phông thì dùng phông của web, không chờ
    lichDangTai = Promise.all([them('link', { rel: 'stylesheet', href: goc.replace('/js/app.js', '/css/cuon-lich.css') }), them('script', { src: goc.replace('app.js', 'cuon-lich.js') })])
      .then(() => { lichDangTai = null; lichDaTai = true; }, (e) => { lichDangTai = null; throw e; });
    return lichDangTai;
  }
  async function renderLich(x, my, file, goi) {
    $app.innerHTML = `<h1>Thành tích</h1>${nvTabsHtml(x, 'lich')}${loadingHtml()}`;
    try {
      await file;
      if (App.currentView() !== my) return;
      await App.cuonLich({ $app, api, esc, store, toast, uid: (user && user.id) || '', token: store.get(App.tokenKey), tabsHtml: (v) => nvTabsHtml(v, 'lich'), lamDeNut, lopCard: tcLopCard, popup: tcPopup }).mo(x, () => goi);
    } catch (e) { if (App.currentView() === my && !e.auth) $app.innerHTML = `<h1>Thành tích</h1>${nvTabsHtml(x, 'lich')}${errorBox(e)}`; }
  }
  const ST_LOAI = { h: ['hoc', 'có học'], t: ['the', 'dùng thẻ giữ lửa'], n: ['nghi', 'nghỉ chung'], l: ['', 'không học'], f: ['sau', ''], '': ['', ''] };
  /** #/thanh-tich/chuoi: số chuỗi, kỷ lục, thẻ, lịch 4 tuần, cách giữ chuỗi. */
  function renderStTab(x) {
    const c = x.chuoi, so = +c.so || 0, lo = +c.loToiDa || 2;
    const today = new Date().toLocaleDateString('sv-SE');
    let tit, sub;
    if (c.trangThai === 'chua') { tit = 'Bắt đầu chuỗi đầu tiên'; sub = 'Nộp một bài làm nghiêm túc hôm nay là có ngày học đầu tiên.'; }
    else if (c.trangThai === 'khep') { tit = `Ngọn lửa ${xpInt(c.khep ? c.khep.so : 0)} ngày đã tắt`; sub = `Kỷ lục ${xpInt(c.kyLuc)} ngày vẫn là của em. Làm một đề nhanh để nhóm lửa lại.`; }
    else if (c.trangThai === 'cuoi') { tit = 'Hôm nay là ngày cuối giữ chuỗi'; sub = `Nộp một bài làm nghiêm túc hôm nay để giữ chuỗi ${xpInt(so)} ngày.`; }
    else if (c.homNay) { tit = 'Chuỗi đang cháy 🔥'; sub = 'Hôm nay em đã học. Hẹn gặp em ngày mai.'; }
    else if (+c.lo > 0) { tit = 'Chuỗi đang đứng yên'; sub = `Em đã lỡ ${xpInt(c.lo)} ngày, chuỗi vẫn giữ. Học hôm nay để đi tiếp.`; }
    else { tit = 'Chuỗi đang giữ'; sub = 'Hôm nay em chưa học. Một đề nhanh là đủ giữ lửa.'; }
    const cells = (c.lich || []).map((d) => {
      const L = ST_LOAI[d.loai] || ST_LOAI[''];
      const p = String(d.ngay).split('-');
      const isToday = d.ngay === today;
      const lab = `${p[2]}/${p[1]}${isToday ? ' (hôm nay)' : ''}${L[1] ? ': ' + L[1] : ''}`;
      return `<div class="d ${L[0]}${isToday ? ' today' : ''}" role="img" aria-label="${esc(lab)}" title="${esc(lab)}">${+p[2]}${d.loai === 't' ? '<i aria-hidden="true">🧊</i>' : ''}</div>`;
    }).join('');
    const go = c.homNay ? '' : `<div class="lam-ngay">${lamDeNut()}</div>`;
    $app.innerHTML = `<h1>Thành tích</h1>${nvTabsHtml(x, 'chuoi')}
      <div class="card" id="stHero"><div class="gm-st-hero"><div class="gm-st-big"><div><b>${xpInt(so)}</b><span>ngày học</span></div></div>
        <div><h2 style="margin:0">${esc(tit)}</h2><div class="muted small">${esc(sub)}</div>
        <div class="gm-st-facts"><span>🏆 Kỷ lục ${xpInt(c.kyLuc)} ngày</span><span>🧊 Thẻ giữ lửa: ${+c.theCon > (+c.theToiDa || 2) ? `${xpInt(c.theCon)} (1 thẻ thưởng Bứt phá)` : `${xpInt(c.theCon)}/${xpInt(c.theToiDa || 2)}`}</span><span>📅 Tháng này ${xpInt(c.thangNay)} ngày học</span></div></div></div>${go}</div>
      <div class="card"><b>4 tuần gần đây</b><div class="gm-st-cal" id="stCal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((t) => `<div class="h">${t}</div>`).join('')}${cells}</div>
        <div class="gm-st-leg"><span><i class="hoc"></i>Có học</span><span><i class="the"></i>🧊 Dùng thẻ</span><span><i class="nghi"></i>Nghỉ chung</span><span><i></i>Không học</span></div></div>
      <div class="card"><b>Cách giữ chuỗi</b><ul class="gm-st-rule">
        <li><b>Ngày học</b> = ngày em nộp ít nhất một bài làm nghiêm túc (đề thi hoặc đề luyện, làm từ nửa số câu và từ 1/3 thời gian${App.has('chuoiDung') ? ', đúng ít nhất 1 câu' : ''}). Chỉ đăng nhập hay chỉ ghi chú Sổ tay thì chưa tính.</li>
        <li>Lỡ <b>1–${lo} ngày</b> liền: chuỗi đứng yên, không mất.</li>
        <li>Lỡ từ <b>ngày thứ ${lo + 1}</b>: mỗi ngày tự dùng 1 <b>thẻ giữ lửa</b> 🧊. Mỗi thứ Hai được 1 thẻ, giữ tối đa ${xpInt(c.theToiDa || 2)} thẻ.</li>
        <li>Hết thẻ mà vẫn lỡ thì lửa tắt, chuỗi về 0. Kỷ lục vẫn giữ.</li>
        <li>Ngày nghỉ chung thầy đặt (Tết, nghỉ lễ) không tính là lỡ.</li>
      </ul><div class="muted small" style="margin-top:6px">Chuỗi không cộng vào điểm thật. Chỉ em và thầy thấy chuỗi của em.</div></div>`;
  }
  /* ---------- Pha 13: nhóm học — docs/spec/pha-13-nhom-hoc.md, mẫu docs/spec/mau/pha-13.html ---------- */
  /** Nhóm hiện cho học sinh: có Thành tích + máy chủ có "nhom" + giáo viên không tắt CHO_NHOM. */
  function nhOn(p) {
    p = p || pub;
    return xpOn(p) && App.has('nhom') && !!(p && p.nhom !== false);
  }
  const NH_LOAI = { NGAY: 'ngày học', BAI: 'bài làm nghiêm túc', SUA: 'câu sửa trong Sổ tay' };
  const NH_LOAI_NGAN = { NGAY: 'ngày học', BAI: 'bài', SUA: 'câu Sổ tay' };
  const NH_COVU = { COLEN: '💪 Cố lên!', GIULUA: '🔥 Giữ lửa nhé!', LAMDE: '📝 Làm đề nhanh đi', HOCCUNG: '🤝 Học cùng nhau nha' };
  const nhThuongKey = () => 'ld_nh_thuong_' + ((user && user.id) || '');
  const nhCuoiKey = () => 'ld_nh_cuoi_' + ((user && user.id) || '');
  const nhTenDs = (ds) => (ds.length <= 1 ? ds.join('') : ds.slice(0, -1).join(', ') + ' và ' + ds[ds.length - 1]);
  /** Ô thông báo của nhóm ở trang chủ (Cách A): cổ vũ chưa xem → nhóm vừa đạt mục tiêu tuần. */
  function nhNoteHtml(x) {
    if (!nhOn() || !x) return '';
    const hd = hdNoteHtml(x); // Pha 16 (Q7): việc mới của nhóm (nhờ giảng, đã hiểu, lời hẹn) dùng chung ô này, ưu tiên trước
    if (hd) return hd;
    const g = x.nhom;
    if (x.coVu && x.coVu.ids && x.coVu.ids.length) {
      const cv = x.coVu, cau = NH_COVU[cv.loai] || cv.cau || '';
      const tu = cv.tu && cv.tu.length ? nhTenDs(cv.tu) : 'Bạn trong nhóm';
      const f = cau.split(' ')[0] || '💪';
      return `<div class="card gm-st-note gm-nh-note" id="stNote" role="status"><span class="f" aria-hidden="true">${f}</span><div><b>${esc(tu)} cổ vũ em</b>
        <p>"${esc(cau.replace(/^\S+\s/, ''))}"${g && g.n >= 2 && g.homNay != null ? ` · nhóm ${xpInt(g.homNay)}/${xpInt(g.n)} bạn đã học` : ''}</p>${stGoHtml()}</div>
        <button class="x" type="button" data-stx="covu" data-ids="${esc(cv.ids.join(','))}" aria-label="Đã xem, ẩn lời cổ vũ">×</button></div>`;
    }
    // thầy chốt 11/12: ngày cuối giữ lửa nhóm (sau lời nhắc của thầy và cổ vũ)
    if (g && g.cuoi && store.get(nhCuoiKey(), '') !== g.cuoi) {
      const thieu = Math.max(1, (+g.can || 1) - (+g.homNay || 0));
      return `<div class="card gm-st-note gm-nh-note" id="stNote" role="status"><span class="f" aria-hidden="true">🔥</span><div><b>Nhóm ${esc(g.ten)}: hôm nay là ngày cuối giữ lửa</b>
        <p>Cần thêm ${xpInt(thieu)} bạn học hôm nay · nhóm ${xpInt(g.homNay)}/${xpInt(g.n)} bạn đã học.</p>${stGoHtml()}</div>
        <button class="x" type="button" data-stx="nhcuoi" data-ngay="${esc(g.cuoi)}" aria-label="Ẩn thông báo">×</button></div>`;
    }
    const daAn = store.get(nhThuongKey(), []);
    const th = (x.nhomThuong || []).find((t) => !(Array.isArray(daAn) && daAn.includes(t.tuan)));
    if (th) {
      return `<div class="card gm-st-note gm-nh-note" id="stNote" role="status"><span class="f" aria-hidden="true">🎯</span><div><b>Nhóm ${g ? esc(g.ten) + ' ' : ''}đạt mục tiêu tuần${th.tuanTruoc ? ' trước' : ''}!</b>
        <p>${xpInt(th.muc)} ${esc(NH_LOAI[th.loai] || '')} — em có góp nên được <b>+${xpInt(th.xp)} XP</b>.</p><a class="gm-st-go" href="#/nhom">Xem nhóm →</a></div>
        <button class="x" type="button" data-stx="nhthuong" data-tuan="${esc(th.tuan)}" aria-label="Ẩn thông báo">×</button></div>`;
    }
    return '';
  }
  /** Dòng nhóm trong ô XP ở trang kết quả. */
  function nhResHtml(x) {
    const g = x && x.nhom;
    if (!g || !nhOn()) return '';
    const th = (g.thuong || [])[0];
    const td = `Mục tiêu tuần: ${xpInt(g.tienDo)}/${xpInt(g.muc)} ${esc(NH_LOAI_NGAN[g.loai] || '')}.` + (g.dat ? ` ✓ Nhóm đã đạt${g.daNhan ? ` — em đã nhận +${xpInt(g.daNhan)} XP (đã tính vào tổng XP).` : '.'}` : '');
    if (th) {
      return `<div class="gm-st-line gm-nh-res" id="nhRes"><span class="f" aria-hidden="true">🎯</span><div><b>Nhóm ${esc(g.ten)} đạt mục tiêu tuần${th.tuanTruoc ? ' trước' : ''}: ${xpInt(th.muc)} ${esc(NH_LOAI[th.loai] || '')}!</b>
        Em được <b>+${xpInt(th.xp)} XP</b> (ngoài giới hạn XP mỗi ngày).</div></div>`;
    }
    let b;
    if (g.hocMoi) b = g.homNay >= g.n ? `<b>Nhóm ${esc(g.ten)}: ${xpInt(g.homNay)}/${xpInt(g.n)} bạn đã học hôm nay!</b>`
      : `<b>Nhóm ${esc(g.ten)}: ${xpInt(g.homNay)}/${xpInt(g.n)} bạn đã học hôm nay.</b> ${g.datHomNay ? 'Đủ giữ lửa nhóm 🔥' : `Cần ${xpInt(g.can)} bạn để giữ lửa nhóm.`}`;
    else b = `<b>Nhóm ${esc(g.ten)}</b>`;
    return `<div class="gm-st-line gm-nh-res" id="nhRes"><span class="f" aria-hidden="true">👥</span><div>${b}<div class="muted small">${td}</div></div></div>`;
  }
  const nhNgay = (d, gio) => {
    const t = xpToday(), hq = new Date(Date.now() - 864e5).toLocaleDateString('sv-SE');
    if (d === t) return gio || 'hôm nay';
    if (d === hq) return 'hôm qua';
    const p = String(d).split('-'); return p.length === 3 ? `${p[2]}/${p[1]}` : '';
  };
  const nhAva = (m, size) => (m.nhanVat ? NV.img(NV.huong(m.nhanVat), Math.max(1, +m.cap || 1), size, '') : `<span class="gm-gift" style="width:${size}px;height:${size}px">?</span>`);
  /** #/thanh-tich/nhom */
  async function renderNhTab(x, my, v) {
    if (!v) {
      $app.innerHTML = `<h1>Nhóm</h1>${loadingHtml()}`;
      try { v = await api('nhomCuaEm'); } catch (e) { if (App.currentView() === my) $app.innerHTML = `<h1>Nhóm</h1>${errorBox(e)}`; return; }
      if (App.currentView() !== my) return;
    }
    // soát G-11: vẽ lại xong thì đưa focus về nút vừa bấm (nếu còn) hoặc thẻ đầu, không để rơi về đầu trang
    const draw = (vv, sel) => {
      v = vv; App.cacheDel('home'); homeInflight = null; renderNhTab(x, my, vv);
      const f = (sel || '').split('|').map((q) => q && $app.querySelector(q)).find(Boolean) || $app.querySelector('#nhCard, #nhIntro');
      if (f) { if (!f.matches('button, input, a')) f.tabIndex = -1; f.focus({ preventScroll: !sel }); }
    };
    const selOf = (b) => b.id ? '#' + b.id : b.dataset.nhmt ? `[data-nhmt="${b.dataset.nhmt}"]` : '';
    const run = (btn, fn) => withBusy(btn, async () => { try { draw(await fn(), selOf(btn)); } catch (e) { toast(e.message, 'err'); } });
    const head = `<h1>Nhóm</h1>`;
    if (!v.coNhom) {
      $app.innerHTML = head + `<div class="card" id="nhIntro"><h2 style="margin-top:0">👥 Học cùng bạn</h2>
        <div class="gm-nh-tiles"><div class="gm-nh-tile"><b>🔥</b><span>cùng giữ lửa nhóm mỗi ngày</span></div><div class="gm-nh-tile"><b>🎯</b><span>chung mục tiêu tuần</span></div><div class="gm-nh-tile"><b>💪</b><span>cổ vũ nhau</span></div></div>
        <div class="gm-nh-hint">Nhóm 2–${xpInt(v.toiDa || 4)} bạn cùng lớp. 🔒 Bạn không thấy điểm của nhau.</div>
        ${v.tuLap ? `<div class="gm-nh-acts"><button class="btn btn-primary" id="nhTaoBtn">Tạo nhóm mới</button><button class="btn" id="nhVaoBtn">Vào nhóm bằng mã</button></div>`
          : '<p style="margin-bottom:0"><b>Thầy sẽ xếp nhóm cho em.</b></p>'}</div>
        <div id="nhForm"></div>`;
      const form = document.getElementById('nhForm');
      const tao = document.getElementById('nhTaoBtn'), vao = document.getElementById('nhVaoBtn');
      if (tao) tao.onclick = () => {
        // 6 tên gợi ý, lấy ngẫu nhiên trong các tên còn trống (cả lớp tạo nhóm cùng lúc thì ít trùng); "Tên khác" mở đủ danh sách
        const trong = (v.tenDs || []).filter((t) => !t.dung);
        for (let i = trong.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [trong[i], trong[j]] = [trong[j], trong[i]]; }
        const goiY = trong.slice(0, 6);
        let sel = goiY.length ? goiY[0].ten : '', het = trong.length <= 6;
        const paint = () => {
          form.innerHTML = `<div class="card" id="nhTaoCard"><b>Chọn tên nhóm</b>${het && (v.tenDs || []).length > goiY.length ? '<div class="muted small">Tên mờ là lớp em đã có nhóm dùng.</div>' : ''}
            <div class="gm-nh-names" role="radiogroup" aria-label="Tên nhóm">${(het ? v.tenDs || [] : goiY).map((t) => `<button type="button" role="radio" data-nhten="${esc(t.ten)}" aria-checked="${t.ten === sel}" class="${t.ten === sel ? 'on' : ''}"${t.dung ? ' disabled' : ''}>${esc(t.ten)}</button>`).join('')}</div>
            ${het ? '' : '<button type="button" class="linklike gm-nh-khac" id="nhTenKhac">Xem tên khác</button>'}
            <button class="btn btn-primary" style="width:100%" id="nhTaoOk"${sel ? '' : ' disabled'}>${sel ? `Tạo nhóm "${esc(sel)}"` : 'Chọn một tên'}</button></div>`;
          form.querySelectorAll('[data-nhten]').forEach((b) => { b.onclick = () => { sel = b.dataset.nhten; paint(); const f = form.querySelector('[data-nhten].on'); if (f) f.focus(); }; });
          const khac = form.querySelector('#nhTenKhac');
          if (khac) khac.onclick = () => { het = true; paint(); const f = form.querySelector('[data-nhten].on'); if (f) f.focus(); };
          form.querySelector('#nhTaoOk').onclick = (e) => run(e.currentTarget, async () => {
            const r = await api('nhomTao', { ten: sel }).catch((err) => { // bạn khác vừa lấy tên này: làm mờ tên, chờ em chọn tên khác
              const t = trong.find((k) => k.ten === sel);
              if (t && /tên/i.test(err.message)) { t.dung = true; sel = ''; setTimeout(paint, 0); }
              throw err;
            });
            toast('Đã tạo nhóm. Gửi mã mời cho bạn nhé.', 'ok'); return r; });
        };
        paint();
        form.scrollIntoView({ block: 'nearest' });
      };
      if (vao) vao.onclick = () => {
        form.innerHTML = `<div class="card" id="nhVaoCard"><label for="nhMa"><b>Mã mời của nhóm</b></label><div class="muted small">Bạn trong nhóm xem mã ở mục Nhóm. Chỉ vào được nhóm cùng lớp.</div>
          <div class="gm-nh-acts" style="margin-top:8px"><input id="nhMa" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="VD: K7P2QX" style="flex:2;text-transform:uppercase;letter-spacing:.15em"><button class="btn btn-primary" id="nhVaoOk">Vào nhóm</button></div></div>`;
        const inp = form.querySelector('#nhMa');
        inp.focus();
        const go = (btn) => { const ma = inp.value.trim(); if (!ma) { inp.focus(); return; } run(btn, () => api('nhomVao', { ma })); };
        form.querySelector('#nhVaoOk').onclick = (e) => go(e.currentTarget);
        inp.onkeydown = (e) => { if (e.key === 'Enter') go(form.querySelector('#nhVaoOk')); };
      };
      return;
    }
    const lua = v.lua, mt = v.mucTieu, n = +v.n || 0;
    // Thầy góp ý 10/12: bớt chữ, chia thành các ô có viền nổi
    const tiles = lua ? `<div class="gm-nh-tiles">
        <div class="gm-nh-tile"><b>🔥 ${xpInt(lua.so)}</b><span>ngày lửa nhóm</span></div>
        <div class="gm-nh-tile${lua.datHomNay ? ' ok' : ''}"><b>${xpInt(lua.homNay)}/${xpInt(n)}</b><span>${lua.datHomNay ? 'đã học ✓' : `đã học · cần ${xpInt(lua.can)}`}</span></div>
        ${mt ? `<div class="gm-nh-tile${mt.dat ? ' ok' : ''}"><b>${xpInt(mt.tienDo)}/${xpInt(mt.muc)}</b><span>mục tiêu tuần</span></div>` : ''}</div>
        ${lua.tat ? '<div class="gm-nh-hint">Lửa nhóm đã tắt — hôm nay đủ bạn học là nhóm lại.</div>' : lua.cuoi && !lua.datHomNay ? '<div class="gm-nh-hint warn">Hôm nay là ngày cuối giữ lửa nhóm.</div>' : ''}`
      : '<div class="gm-nh-hint">Nhóm đang chờ bạn vào. Có từ 2 bạn là có lửa nhóm và mục tiêu tuần.</div>';
    const mem = v.ban.map((m) => {
      const cv = m.toi ? '' : v.coVuCon > 0 && !m.daCoVu ? `<button type="button" class="gm-nh-cv" data-nhcv="${esc(m.id)}" data-ten="${esc(m.ten)}" data-hoc="${m.homNay ? 1 : ''}">${m.homNay ? '👏' : '💪'} Cổ vũ</button>`
        : m.daCoVu ? '<span class="gm-nh-cv done" title="Hôm nay em đã cổ vũ bạn này">✓ Đã cổ vũ</span>' : '';
      return `<li>${theNut(m, `<span class="ava${tdVang(m)}">${nhAva(m, 40)}</span>`)}<span class="who"><b>${tdTen(m, esc(m.ten))}${m.toi ? ' (em)' : ''}</b><span>Cấp ${xpInt(m.cap)}</span></span>
        ${m.homNay ? '<span class="gm-nh-ok co">✓ Đã học</span>' : '<span class="gm-nh-ok chua">Chưa học</span>'}${cv}</li>`;
    }).join('');
    const pct = mt ? Math.min(100, Math.round((100 * mt.tienDo) / Math.max(1, mt.muc))) : 0;
    const goal = mt ? `<div class="card" id="nhGoal"><div class="gm-nh-h"><b>🎯 Mục tiêu tuần: ${xpInt(mt.muc)} ${esc(NH_LOAI_NGAN[mt.loai])}</b><span>${mt.conNgay > 0 ? `còn ${xpInt(mt.conNgay)} ngày` : 'ngày cuối'}</span></div>
        <div class="gm-nh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${xpInt(mt.muc)}" aria-valuenow="${xpInt(Math.min(mt.tienDo, mt.muc))}" aria-label="Tiến độ mục tiêu tuần: cả nhóm ${xpInt(mt.muc)} ${esc(NH_LOAI[mt.loai])}"><i style="width:${pct}%"></i></div>
        <div class="gm-nh-tdo"><b>${xpInt(mt.tienDo)} / ${xpInt(mt.muc)}</b><span>${mt.dat ? '✓ Đã đạt' : `Đạt: +${xpInt(v.thuong)} XP mỗi bạn có góp`}</span></div>
        <div class="gm-nh-gop">${v.ban.map((m) => `<span>${esc(m.ten)} <b>${xpInt(m.gop)}</b></span>`).join('')}</div>
        ${mt.doiDuoc ? `<div class="gm-nh-chon"><span class="small muted">Chọn loại:</span><div class="seg" role="group" aria-label="Loại mục tiêu tuần">${Object.keys(NH_LOAI).map((k) => `<button type="button" data-nhmt="${k}" class="${k === mt.loai ? 'active' : ''}" aria-pressed="${k === mt.loai}" title="Cả nhóm ${xpInt((mt.mucTheo || {})[k] || (v.heSo || {})[k] * (mt.n || n))} ${esc(NH_LOAI[k])}">${esc(NH_LOAI_NGAN[k][0].toUpperCase() + NH_LOAI_NGAN[k].slice(1))}</button>`).join('')}</div></div>
        <div class="gm-nh-hint">💡 Câu Sổ tay: cùng sửa câu sai — giúp lên điểm nhất.</div>` : ''}${mt.ngayTinh && mt.ngayTinh < 7 ? `<div class="gm-nh-hint">Tuần đầu của nhóm: mức tính theo ${xpInt(mt.ngayTinh)} ngày còn lại.</div>` : ''}</div>` : '';
    const feed = (v.ganDay || []).length ? `<div class="card" id="nhFeed"><div class="gm-nh-h"><b>Gần đây</b></div><ul class="gm-nh-feed">${v.ganDay.slice(0, 5).map((f) => `<li>${esc(f.t)}<span>${esc(nhNgay(f.ngay, f.gio))}</span></li>`).join('')}</ul></div>` : '';
    const maCard = `<div class="card" id="nhMaCard"><div class="gm-nh-h"><b>Mã mời</b><span>${n >= (v.toiDa || 4) ? 'nhóm đã đủ ' + xpInt(v.toiDa || 4) + ' bạn' : 'gửi cho bạn cùng lớp'}</span></div>
        <div class="gm-nh-code"><b id="nhMa">${esc(v.ma)}</b><span style="display:flex;gap:6px"><button class="btn btn-sm" id="nhChep">Chép mã</button><button class="btn btn-sm" id="nhDoiMa" title="Đổi mã khi mã đã lộ ra ngoài">Đổi mã</button></span></div></div>`;
    // Việc cần làm ngay nằm liền dưới tên nhóm: chưa có bạn → gửi mã mời; có bạn → hẹn làm đề chung
    const dau = n < 2 ? maCard : phOn() ? `<div id="phZone"><div class="card gm-hd-phong gm-ph-cho">${loadingHtml('Đang tải phòng học chung…')}</div></div>` : '';
    $app.innerHTML = head + `<div class="card" id="nhCard"><div class="gm-nh-h"><h2 style="margin:0">👥 ${esc(v.ten)}</h2><span>${esc(v.lop)} · ${xpInt(n)} bạn</span></div>${tiles}</div>
      ${dau}
      <div class="card" id="nhBan"><div class="gm-nh-h"><b>Bạn trong nhóm</b>${n >= 2 ? `<span>còn ${xpInt(v.coVuCon)} lượt cổ vũ</span>` : ''}</div><p class="muted small gm-nh-chi" id="nhChi">Bấm vào ảnh hoặc tên để xem thẻ${hhOn() ? ' và huy hiệu' : ''} của bạn.</p><ul class="gm-nh-mem" id="nhMem">${mem}</ul></div>
      ${goal}${feed}${n >= 2 && hdOn() ? '<div id="hdZone"><div class="card">' + loadingHtml('Đang tải phần hỏi đáp…') + '</div></div>' : ''}
      ${n < 2 ? '' : maCard}
      <div class="gm-nh-foot"><span>🔒 Bạn trong nhóm không thấy điểm của nhau.</span>
        ${v.roiDuoc ? '<button class="linklike" id="nhRoi">Rời nhóm</button>' : '<span>Tuần này em đã đổi nhóm.</span>'}</div>`;
    document.getElementById('nhChep').onclick = async () => {
      try { await navigator.clipboard.writeText(v.ma); toast('Đã chép mã ' + v.ma, 'ok'); } catch (e) { toast('Mã mời: ' + v.ma, 'ok'); }
    };
    document.getElementById('nhDoiMa').onclick = async (e) => {
      const b = e.currentTarget;
      if (await confirmBox('Đổi mã mời?', 'Mã cũ sẽ không dùng được nữa. Bạn đã trong nhóm vẫn ở nguyên.', 'Đổi mã')) run(b, () => api('nhomDoiMa'));
    };
    const roi = document.getElementById('nhRoi');
    if (roi) roi.onclick = async () => {
      if (await confirmBox('Rời nhóm?', `Em sẽ rời nhóm <b>${esc(v.ten)}</b>. Mỗi tuần em chỉ đổi nhóm được 1 lần.${n <= 1 ? ' Nhóm chỉ có em nên sẽ bị xóa.' : ''}`, 'Rời nhóm')) run(roi, () => api('nhomRoi'));
    };
    $app.querySelectorAll('[data-nhmt]').forEach((b) => {
      b.onclick = () => { if (b.classList.contains('active')) return; run(b, () => api('nhomMucTieu', { loai: b.dataset.nhmt })); };
    });
    $app.querySelectorAll('[data-nhcv]').forEach((b) => { b.onclick = () => nhCoVuSheet(b, v, draw); });
    if (hdOn() || phOn()) hdNhomZone(my, x); // Pha 16
  }
  /** Bảng cổ vũ: 4 câu có sẵn. */
  function nhCoVuSheet(btn, v, draw) {
    if (document.getElementById('nhCvDlg')) return;
    const ten = btn.dataset.ten, den = btn.dataset.nhcv;
    const back = document.activeElement;
    const d = document.createElement('div');
    d.className = 'gm-dim'; d.id = 'nhCvDlg';
    d.innerHTML = `<div class="gm-modal gm-nh-dlg" role="dialog" aria-modal="true" aria-labelledby="nhCvT"><h3 id="nhCvT" style="margin:0 0 4px">Cổ vũ ${esc(ten)}</h3>
      <div class="muted small">${btn.dataset.hoc ? esc(ten) + ' hôm nay đã học.' : esc(ten) + ' hôm nay chưa học.'} Chọn một câu:</div>
      <div class="gm-nh-cvs">${Object.keys(NH_COVU).map((k) => `<button type="button" data-cvloai="${k}">${esc(NH_COVU[k])}</button>`).join('')}</div>
      <div class="muted small">Mỗi ngày em cổ vũ được 3 lượt, mỗi bạn 1 lượt. ${esc(ten)} thấy ở trang chủ lần vào web tới.</div>
      <button class="btn" style="width:100%;margin-top:10px" id="nhCvHuy">Để sau</button></div>`;
    const close = () => { d.remove(); document.removeEventListener('keydown', onKey, true); if (back && back.isConnected && back.focus) back.focus(); };
    const onKey = (e) => {
      if (!d.isConnected) { document.removeEventListener('keydown', onKey, true); return; } // soát G-4: đóng bằng nút Quay lại
      if (e.key === 'Escape') { e.preventDefault(); return close(); }
      if (e.key !== 'Tab') return;
      const f = Array.from(d.querySelectorAll('button:not([disabled])'));
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
    };
    d.onclick = (e) => {
      if (e.target === d || e.target.closest('#nhCvHuy')) return close();
      const b = e.target.closest('[data-cvloai]');
      if (!b) return;
      withBusy(b, async () => {
        try { const r = await api('nhomCoVu', { den, loai: b.dataset.cvloai }); close(); toast(`Đã gửi "${NH_COVU[b.dataset.cvloai]}" cho ${ten}.`, 'ok'); draw(r, '#nhBan [data-nhcv]|#nhBan'); }
        catch (err) { toast(err.message, 'err'); }
      });
    };
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(d);
    d.querySelector('[data-cvloai]').focus();
  }

  /* ---------- Pha 16: Học cùng nhau — docs/spec/pha-16-hoc-cung-nhau.md, mẫu docs/spec/mau/pha-16.html ---------- */
  /** Hỏi đáp trong nhóm: có Nhóm học + máy chủ có "hoiDap" + thầy không tắt CHO_HOI_DAP. */
  function hdOn(p) { p = p || pub; return nhOn(p) && App.has('hoiDap') && !!(p && p.hoiDap !== false); }
  function phOn(p) { p = p || pub; return nhOn(p) && App.has('hoiDap') && !!(p && p.phongHoc !== false); }
  var hdMoiN = 0; // số việc mới của nhóm (chấm đỏ), lấy từ trang chủ
  const HD_ICON = { NHO: '🙋', CHUA_HIEU: '🤔', GIANG: '💬', HIEU: '❤️', HEN: '⏰', PHONG_XP: '🎉' };
  const hdCauTxt = (c) => [c.phan, c.stt ? 'Câu ' + c.stt : '', c.bai && c.bai !== 'Khác' ? c.bai : (c.td || '')].filter(Boolean).join(' · ');
  const hdKb = (n) => (n >= 1024 * 1024 ? fmtNum(n / 1048576) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  /** Ô thông báo trang chủ (Q7: dùng ô có sẵn, đổi nội dung theo việc mới nhất). */
  function hdNoteHtml(x) {
    const h = x && x.hoiDap;
    if (!h || !h.ds || !h.ds.length || !(hdOn() || phOn())) return '';
    const e = h.ds[0], f = HD_ICON[e.loai] || '🙋';
    const go = e.loai === 'HEN' ? ['#/nhom', 'Xem lời hẹn →'] : e.loai === 'PHONG_XP' ? ['#/phong/' + encodeURIComponent(e.id), 'Xem so sánh →']
      : e.loai === 'NHO' ? ['#/hoi-dap/' + encodeURIComponent(e.id), 'Giảng giúp →'] : ['#/hoi-dap/' + encodeURIComponent(e.id), 'Xem →'];
    const LOI = { NHO: 'Bạn trong nhóm đang chờ em giảng.', CHUA_HIEU: 'Giảng thêm hoặc theo dõi cùng bạn nhé.', GIANG: 'Đọc lời giảng, hiểu rồi thì bấm "Hiểu rồi".', HEN: 'Mở trang Nhóm để nhận lời, tới giờ thì vào làm.' };
    const them = (LOI[e.loai] || '') + (h.moi > 1 ? ` Còn ${xpInt(h.moi - 1)} việc mới khác trong nhóm.` : ''); // khách hàng Pha 16: lời báo đúng ngữ cảnh
    return `<div class="card gm-st-note gm-nh-note gm-hd-note" id="stNote" role="status"><span class="f" aria-hidden="true">${f}</span><div><b>${esc(e.text)}</b>
      <p>${(e.loai === 'HIEU' || e.loai === 'PHONG_XP') && e.xp ? 'XP đã cộng vào tổng XP của em.' : e.loai === 'HIEU' ? 'Cảm ơn em đã giảng cho bạn.' : esc(them.trim())}</p><a class="gm-st-go" href="${go[0]}">${go[1]}</a></div>
      <button class="x" type="button" data-stx="hd" aria-label="Đã xem, ẩn thông báo nhóm">×</button></div>`;
  }
  /** Câu (nội dung, hình, phương án). opt.dapAn: hiện đáp án + lời giải; opt.baiLam: bài làm của em (ẩn, bấm mới hiện). */
  function hdCauHtml(v, opt) {
    opt = opt || {};
    let h = `<div class="gm-hd-cau"><span class="gm-hd-tag">${esc(hdCauTxt(v.cau || {}))}</span>`;
    if (v.cauGo || v.noiDung == null) h += '<div class="muted small" style="margin-top:6px">Câu này đã bị gỡ khỏi đề hoặc ngân hàng.</div>';
    else {
      h += `<div class="q-body" style="margin-top:6px">${rich(v.noiDung)}</div>${v.hinhAnh ? `<img class="q-img" src="${esc(v.hinhAnh)}" alt="Hình của câu" loading="lazy">` : ''}`;
      if (v.loai === 'TN' || v.loai === 'DS') {
        h += `<div class="pa">${['A', 'B', 'C', 'D'].map((k, i) => (v[k] != null && v[k] !== '' ? `<div><b>${v.loai === 'DS' ? 'abcd'[i] + ')' : k + '.'}</b> ${rich(v[k])}</div>` : '')).join('')}</div>`;
      }
    }
    if (v.cau && v.cau.td) h += `<div class="muted small" style="margin-top:6px">${v.cau.lt ? 'Luyện tập' : 'Đề: ' + esc(v.cau.td)}</div>`;
    h += '</div>';
    if (opt.baiLam && v.baiLam != null && v.baiLam !== '') {
      h += `<details class="gm-hd-bl"><summary class="small">Hiện bài làm của em</summary><div class="small">Em trả lời: <b>${esc(v.loai === 'DS' ? String(v.baiLam).replace(/D/g, 'Đ') : v.baiLam)}</b></div></details>`;
    }
    if (opt.dapAn && v.dapAn != null) {
      h += `<details class="nb-sol"><summary>Đáp án và lời giải</summary><div class="small">Đáp án: <b>${esc(v.loai === 'DS' ? String(v.dapAn).replace(/D/g, 'Đ') : String(v.dapAn).split('|').join(' hoặc '))}</b></div>${v.loiGiai ? `<div class="solution">${rich(v.loiGiai)}</div>` : ''}</details>`;
    }
    return h;
  }
  /* ---- nén ảnh trên máy em (spec §3): cạnh dài ≤ 1600 px, JPEG 0,72; > 600 KB thì 1200 px; vẽ lại qua canvas nên mất EXIF ---- */
  const HD_ANH_KB = 600;
  function hdNapAnh(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Không đọc được ảnh này. Em chọn ảnh JPG hoặc PNG nhé.')); };
      img.src = url;
    });
  }
  function hdVe(img, max) {
    const w0 = img.naturalWidth, h0 = img.naturalHeight, k = Math.min(1, max / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // ảnh PNG trong suốt → nền trắng
    g.drawImage(img, 0, 0, c.width, c.height);
    return new Promise((resolve) => c.toBlob((b) => resolve({ blob: b, w: c.width, h: c.height }), 'image/jpeg', 0.72));
  }
  async function hdNen(file) {
    if (!/^image\//.test(file.type || 'image/')) throw new Error('Em chọn một tấm ảnh nhé.');
    const { img, url } = await hdNapAnh(file);
    try {
      let r = await hdVe(img, 1600);
      if (!r.blob || r.blob.size > HD_ANH_KB * 1024) r = await hdVe(img, 1200);
      if (!r.blob || r.blob.size > HD_ANH_KB * 1024) throw new Error('Ảnh vẫn quá lớn sau khi nén. Em chụp gần hơn hoặc cắt bớt nhé.');
      const b64 = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = () => no(new Error('Không đọc được ảnh.')); fr.readAsDataURL(r.blob); });
      return { b64, w: r.w, h: r.h, w0: img.naturalWidth, h0: img.naturalHeight, size: r.blob.size, src: URL.createObjectURL(r.blob) };
    } finally { URL.revokeObjectURL(url); }
  }
  /** Khung soạn: ô chữ + xem trước công thức + 1 ảnh. → { get(): {noiDung, anh}, el } */
  function hdSoanHtml(o) {
    return `<label class="small" for="hdTa" style="display:block;margin-top:10px"><b>${esc(o.nhan)}</b> <span class="muted">(${esc(o.goiY)})</span></label>
      <textarea class="gm-hd-ta" id="hdTa" maxlength="${o.max}" placeholder="${esc(o.placeholder || '')}"></textarea>
      <div class="gm-hd-prev" id="hdPrev" hidden><small>Xem trước</small><div id="hdPrevIn"></div></div>
      <div id="hdPh"></div>
      <div class="row" style="gap:8px;margin-top:6px;align-items:center"><button type="button" class="btn" id="hdAnhBtn">📷 <span>Thêm ảnh</span></button><input type="file" id="hdAnh" accept="image/*" hidden tabindex="-1">
        <span class="muted small" id="hdDem">Tối đa 1 ảnh · 0/${o.max} ký tự</span></div>`;
  }
  function hdSoanWire(root, o) {
    const ta = root.querySelector('#hdTa'), prev = root.querySelector('#hdPrev'), prevIn = root.querySelector('#hdPrevIn'), dem = root.querySelector('#hdDem');
    const ph = root.querySelector('#hdPh'), inp = root.querySelector('#hdAnh'), lbl = root.querySelector('#hdAnhBtn span');
    let anh = null, t = null;
    const paint = () => {
      const s = ta.value;
      dem.textContent = `Tối đa 1 ảnh · ${s.length}/${o.max} ký tự`;
      prev.hidden = !/\$/.test(s);
      if (!prev.hidden) { prevIn.innerHTML = rich(s); math(prevIn); }
      if (o.onChange) o.onChange();
    };
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(paint, 250); });
    const drawPh = () => {
      lbl.textContent = anh ? 'Đổi ảnh' : 'Thêm ảnh';
      ph.innerHTML = anh ? `<div class="gm-hd-ph"><img src="${anh.src}" alt="Ảnh em vừa chọn"><div class="small"><b>Ảnh của em</b><div class="muted">Đã nén: ${xpInt(anh.w0)}×${xpInt(anh.h0)} → ${xpInt(anh.w)}×${xpInt(anh.h)}, ${hdKb(anh.size)} · đã bỏ thông tin vị trí</div></div>
        <button type="button" class="btn btn-sm" id="hdBoAnh" style="margin-left:auto">Bỏ ảnh</button></div>` : '';
      const bo = ph.querySelector('#hdBoAnh');
      if (bo) bo.onclick = () => { anh = null; drawPh(); if (o.onChange) o.onChange(); root.querySelector('#hdAnhBtn').focus(); };
      if (o.onChange) o.onChange();
    };
    root.querySelector('#hdAnhBtn').onclick = () => inp.click(); // G-2: nút thật, phím Tab tới được
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      inp.value = '';
      if (!f) return;
      ph.innerHTML = '<div class="gm-hd-ph muted small">Đang nén ảnh…</div>';
      try { anh = await hdNen(f); } catch (e) { anh = null; toast(e.message, 'err'); }
      drawPh();
    };
    return { get: () => ({ noiDung: ta.value.trim(), anh: anh ? anh.b64 : '' }), coAnh: () => !!anh, len: () => ta.value.trim().length, ta };
  }
  /** Ảnh hỏi đáp không chia sẻ công khai (Q1): tải qua máy chủ rồi gắn vào khung mờ. */
  function hdNapAnhCho(root) {
    root.querySelectorAll('[data-hdanh]').forEach((el) => {
      const id = el.dataset.hdanh;
      el.removeAttribute('data-hdanh');
      api('hoiDapAnh', { id }).then((r) => {
        const src = `data:${esc(r.mime || 'image/jpeg')};base64,${r.b64}`, alt = esc(el.dataset.alt || 'Ảnh lời giải');
        el.outerHTML = `<button type="button" class="gm-hd-zoom" data-hdzoom="1" aria-label="Phóng to ảnh"><img class="gm-hd-img" src="${src}" alt="${alt}"><span class="gm-hd-zoomh" aria-hidden="true">🔍 Chạm để phóng to</span></button>`;
      }).catch(() => { el.textContent = 'Chưa tải được ảnh.'; el.classList.add('err'); });
    });
  }
  // khách hàng Pha 16: chạm ảnh lời giải để xem cỡ lớn
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-hdzoom]');
    if (!b) return;
    const im = b.querySelector('img');
    modal(`<div class="gm-hd-sec"><h3>Ảnh lời giải</h3><button type="button" class="linklike gm-hd-x" data-close="" aria-label="Đóng">×</button></div>
      <div class="gm-hd-big"><img src="${im.src}" alt="${esc(im.alt)}"></div>`, { wide: true });
  });
  const hdAva = (m) => { const o = `<span class="ava${tdVang(m.tu)}">${m.tu.gv ? 'GV' : nhAva(m.tu, 36)}</span>`; return m.tu.gv ? o : theNut(Object.assign({}, m.tu, { toi: m.toi }), o); };
  /** Một lời (hỏi hoặc giảng) trên trang câu hỏi. */
  function hdMsgHtml(m, laHoi, v) {
    const who = `${tdTen(m.tu, esc(m.tu.ten))}${m.toi ? ' (em)' : ''}`;
    let tag = '';
    if (!laHoi && m.hieu) tag = ` · <span class="gm-hd-tag hieu">❤️ ${m.duocXp ? (m.toi ? `Đã hiểu · em +${xpInt(m.xp || (v.gioiHan && v.gioiHan.xp) || 10)} XP` : 'Đã hiểu') : 'Đã hiểu'}</span>`;
    const head = `<div class="who"><b>${who}</b> · ${laHoi ? 'hỏi' : 'giảng'} · ${esc(m.luc)}${tag}</div>`;
    if (m.an) return `<div class="gm-hd-msg">${hdAva(m)}<div class="b">${head}<div class="gm-hd-hide">🚩 ${esc(m.anNote || 'Lời này đang ẩn.')}</div></div></div>`;
    const img = m.coAnh ? `<div class="gm-hd-img gm-hd-wait" data-hdanh="${esc(m.id)}" data-alt="Ảnh của ${esc(m.tu.ten)}">Đang tải ảnh…</div>` : '';
    const acts = [];
    if (m.hieuDuoc && !m.hieu) acts.push(`<button type="button" class="btn btn-sm btn-primary" data-hdhieu="${esc(m.id)}">❤️ Hiểu rồi</button>`);
    const flag = m.baoCaoDuoc ? `<button type="button" class="gm-hd-flag linklike" data-hdbc="${esc(m.id)}" title="Báo cáo lời không phù hợp" aria-label="Báo cáo lời của ${esc(m.tu.ten)}">🚩</button>` : '';
    const theo = laHoi && v.theoDoi && v.theoDoi.length ? `<div class="muted small">🙋 ${esc(nhTenDs(v.theoDoi))} cũng chưa hiểu</div>` : '';
    return `<div class="gm-hd-msg${m.tu.gv ? ' thay' : ''}${!laHoi && m.duocXp ? ' duoc' : ''}">${hdAva(m)}<div class="b">${head}
      ${m.noiDung ? `<p>${rich(m.noiDung)}</p>` : ''}${img}${theo}${acts.length ? `<div class="gm-hd-acts">${acts.join('')}</div>` : ''}</div>${flag}</div>`;
  }
  /** #/hoi-dap/<id>: trang câu hỏi (màn 6) + soạn lời giảng (màn 7). */
  async function viewHoiDap(id, v) {
    const my = App.currentView();
    const back = '<a class="gm-hh-back" href="#/nhom">‹ Nhóm</a>';
    if (!v) {
      $app.innerHTML = `${back}<h1>Hỏi đáp</h1>${loadingHtml()}`;
      try { v = await api('hoiDapXem', { id }); } catch (e) { if (App.currentView() === my) $app.innerHTML = `${back}<h1>Hỏi đáp</h1>${errorBox(e)}`; return; }
      if (App.currentView() !== my) return;
    }
    const redraw = (vv, sel) => { App.cacheDel('home'); homeInflight = null; viewHoiDap(id, vv); const f = sel && $app.querySelector(sel); if (f) f.focus(); };
    const tt = { MO: '', HIEU: '<span class="gm-hd-tag hieu">Đã hiểu</span>', DONG: '<span class="gm-hd-tag">Đã đóng</span>' }[v.trangThai] || '';
    if (v.khoa) {
      $app.innerHTML = `${back}<h1>Hỏi đáp</h1><div class="card"><span class="gm-hd-tag">${esc(hdCauTxt(v.cau))}</span><div class="notice warn" style="margin-top:8px">🔒 ${esc(v.chan)}</div></div>`;
      return;
    }
    const q = v.quyen || {};
    const acts = [];
    if (q.giang) acts.push('<button class="btn ' + (v.hoi.tu.toi ? '' : 'btn-primary') + '" id="hdGiangBtn">✍️ ' + (v.hoi.tu.toi ? 'Em tự ghi lời giải' : 'Giảng' + (v.giang.length ? ' thêm' : '')) + '</button>');
    // khách hàng Pha 16 (M2): hiểu rồi thì làm lại ngay câu đã sai
    const daHieu = !!v.toiHieu;
    if (daHieu && practiceAllowed()) acts.unshift('<button class="btn btn-primary" id="hdLamLaiBtn">🔁 Làm lại câu đã sai</button>');
    if (q.chuaHieu) acts.push('<button class="btn" id="hdChuaBtn">🤔 Vẫn chưa hiểu</button>');
    if (q.theoDoi) acts.push('<button class="btn" id="hdTheoBtn">🙋 Mình cũng chưa hiểu</button>');
    if (q.dong) acts.push('<button class="btn" id="hdDongBtn">Đóng câu hỏi</button>');
    $app.innerHTML = `${back}<div class="gm-hd-sec" style="margin:0 0 8px"><h1 style="margin:0">Hỏi đáp</h1>${tt}</div><div class="card" id="hdCard">${hdCauHtml(v, { dapAn: true, baiLam: true })}
      <div id="hdMsgs">${hdMsgHtml(v.hoi, true, v)}${v.giang.map((m) => hdMsgHtml(m, false, v)).join('')}</div>
      ${!v.giang.length ? '<div class="muted small" style="margin-top:8px">Chưa ai giảng. Bạn nào hiểu câu này giảng giúp nhé!</div>' : ''}
      ${acts.length ? `<div class="gm-hd-acts" style="margin-top:12px">${acts.join('')}</div>` : ''}
      ${v.trangThai === 'DONG' ? '<div class="muted small" style="margin-top:8px">Câu hỏi đã đóng: vẫn đọc được, không giảng thêm.</div>' : ''}</div>
      <div id="hdGiangBox"></div>
      <div class="gm-nh-foot"><span>🔒 Chỉ bạn trong nhóm và thầy thấy câu hỏi này.</span></div>`;
    math($app);
    hdNapAnhCho($app);
    const run = (btn, fn, sel) => withBusy(btn, async () => { try { redraw(await fn(), sel); } catch (e) { toast(e.message, 'err'); } });
    $app.querySelectorAll('[data-hdhieu]').forEach((b) => {
      b.onclick = () => run(b, async () => {
        const r = await api('hoiDapHieu', { id: b.dataset.hdhieu });
        const g = r.giang.find((m) => m.id === b.dataset.hdhieu);
        toast(g && g.duocXp ? `Đã báo ${g.tu.ten}: em hiểu rồi. ${g.tu.ten} được +${xpInt(g.xp || (r.gioiHan && r.gioiHan.xp) || 10)} XP.` : 'Đã ghi: em hiểu rồi.', 'ok');
        return r;
      }, '#hdCard');
    });
    $app.querySelectorAll('[data-hdbc]').forEach((b) => {
      b.onclick = async () => {
        if (!await confirmBox('Báo cáo lời này?', 'Lời này sẽ <b>ẩn ngay với cả nhóm</b> và thầy sẽ xem lại. Chỉ báo khi lời có từ không phù hợp, chép đáp án lung tung hoặc trêu bạn.', 'Báo cáo')) return;
        run(b, async () => { const r = await api('hoiDapBaoCao', { id: b.dataset.hdbc }); toast('Đã báo cáo. Lời này đang ẩn, chờ thầy xem.', 'ok'); return r; }, '#hdCard');
      };
    });
    const on = (sel, fn) => { const b = document.getElementById(sel); if (b) b.onclick = () => fn(b); };
    on('hdLamLaiBtn', (b) => startPractice(b, { kieu: 'CAU_SAI' }));
    on('hdChuaBtn', (b) => run(b, async () => { const r = await api('hoiDapChuaHieu', { id }); toast('Đã báo cả nhóm: em vẫn chưa hiểu.', 'ok'); return r; }, '#hdGiangBtn'));
    on('hdTheoBtn', (b) => run(b, async () => { const r = await api('hoiDapTheoDoi', { id }); toast('Em đã theo dõi câu này. Có lời giảng mới em sẽ thấy ở trang chủ.', 'ok'); return r; }, '#hdCard'));
    on('hdDongBtn', async (b) => { if (await confirmBox('Đóng câu hỏi?', 'Câu hỏi vẫn đọc được nhưng không ai giảng thêm.', 'Đóng câu hỏi')) run(b, () => api('hoiDapDong', { id }), '#hdCard'); });
    on('hdGiangBtn', (b) => {
      const box = document.getElementById('hdGiangBox');
      if (box.innerHTML) { box.querySelector('#hdTa').focus(); return; }
      const gh = v.gioiHan || { min: 20, max: 1500, xp: 10 };
      box.innerHTML = `<div class="card" id="hdGiangCard"><h2 style="margin:0 0 4px">Giảng cho ${esc(v.hoi.tu.toi ? 'nhóm' : v.hoi.tu.ten)}</h2>
        ${hdSoanHtml({ nhan: 'Lời giảng của em', goiY: `có ảnh, hoặc ít nhất ${gh.min} ký tự; công thức đặt giữa hai dấu đô-la ($)`, max: gh.max, placeholder: 'Ví dụ: Mỗi chu kì biên độ giảm $\\Delta A = \\dfrac{4\\mu mg}{k}$ nên…' })}
        <button class="btn btn-primary" style="width:100%;margin-top:12px" id="hdGui" disabled>Gửi lời giảng</button>
        <div class="muted small" style="margin-top:8px">${v.hoi.tu.toi ? 'Em tự giảng câu của mình thì không có XP.' : `${esc(v.hoi.tu.ten)} bấm "Hiểu rồi" thì em được +${xpInt(gh.xp)} XP (mỗi câu hỏi một lần, có giới hạn mỗi ngày).`} Không ghi số điện thoại, đường link, từ tục.</div></div>`;
      const gui = box.querySelector('#hdGui');
      const s = hdSoanWire(box, { max: gh.max, onChange: () => { gui.disabled = !(s && (s.coAnh() || s.len() >= gh.min)); } });
      s.ta.focus();
      box.scrollIntoView({ block: 'nearest' });
      gui.onclick = () => run(gui, async () => { const r = await api('hoiDapGiang', Object.assign({ id }, s.get())); toast('Đã gửi lời giảng. Cảm ơn em!', 'ok'); return r; }, '#hdMsgs .gm-hd-msg:last-child');
    });
  }
  /** #/hoi-nhom/<khóa câu> hoặc #/hoi-nhom/r:<mã bài>:<stt> — soạn câu hỏi (màn 5). */
  async function viewHoiNhom(arg) {
    setNav('notebook');
    const my = App.currentView();
    const m = /^r:([^:]+):(\d+)$/.exec(arg || '');
    const body = m ? { rid: m[1], stt: +m[2] } : { key: arg };
    const back = `<a class="gm-hh-back" href="javascript:history.back()">‹ Quay lại</a>`;
    $app.innerHTML = `${back}<h1>Hỏi nhóm</h1>${loadingHtml()}`;
    let v;
    try { v = await api('hoiDapSoan', body); } catch (e) { if (App.currentView() === my) $app.innerHTML = `${back}<h1>Hỏi nhóm</h1>${errorBox(e)}`; return; }
    if (App.currentView() !== my) return;
    const head = `${back}<h1>Hỏi nhóm</h1>`;
    if (!v.coNhom) {
      $app.innerHTML = head + `<div class="card"><span class="gm-hd-tag">${esc(hdCauTxt(v.cau))}</span><p>Em vào một nhóm học (từ 2 bạn) để nhờ bạn giảng câu này nhé.</p><a class="btn btn-primary" href="#/nhom">👥 Vào nhóm để hỏi bạn</a></div>`;
      return;
    }
    if (v.chan) { $app.innerHTML = head + `<div class="card gm-hd-lock"><span class="gm-hd-tag">${esc(hdCauTxt(v.cau))}</span><div class="notice warn" style="margin-top:8px">🔒 ${esc(v.chan)}</div></div>`; return; }
    if (v.trung) {
      $app.innerHTML = head + `<div class="card"><span class="gm-hd-tag">${esc(hdCauTxt(v.cau))}</span>
        <p>${v.trung.toi ? 'Em đã hỏi câu này rồi, nhóm đang giảng.' : `<b>${esc(v.trung.ten)}</b> đã hỏi câu này. Em theo dõi chung, không cần hỏi lại.`}</p>
        <div class="gm-hd-acts"><a class="btn btn-primary" href="#/hoi-dap/${encodeURIComponent(v.trung.id)}">Xem câu hỏi →</a></div></div>`;
      return;
    }
    const het = v.conHoi <= 0 ? 'Hôm nay em đã hỏi 3 câu. Mai hỏi tiếp nhé.' : v.dangMo >= 5 ? 'Em đang có 5 câu hỏi chưa xong. Đóng bớt câu đã hiểu rồi hỏi tiếp nhé.' : '';
    const gh = v.gioiHan || { min: 10, max: 600 };
    $app.innerHTML = head + `<div class="card" id="hdSoan">${hdCauHtml(v, { baiLam: true })}
      ${het ? `<div class="notice warn">${esc(het)}</div>` : `${hdSoanHtml({ nhan: 'Em chưa hiểu chỗ nào?', goiY: 'công thức đặt giữa hai dấu đô-la ($)', max: gh.max, placeholder: 'Ví dụ: Sao ý c) lại Sai vậy mọi người? Mình tính được…' })}
      <button class="btn btn-primary" style="width:100%;margin-top:12px" id="hdGui" disabled>Gửi cho nhóm</button>
      <div class="muted small" style="margin-top:8px">Chỉ bạn trong nhóm và thầy thấy. Không ghi số điện thoại, đường link, từ tục. Hôm nay em còn hỏi được ${xpInt(v.conHoi)} câu.</div>`}</div>`;
    math($app);
    if (het) return;
    const gui = document.getElementById('hdGui'), root = document.getElementById('hdSoan');
    const s = hdSoanWire(root, { max: gh.max, onChange: () => { gui.disabled = !(s && s.len() >= gh.min); } });
    gui.onclick = () => withBusy(gui, async () => {
      try {
        const r = await api('hoiDapHoi', Object.assign({ key: v.key }, s.get()));
        App.cacheDel('notebook', 'home'); homeInflight = null;
        if (r.trung) { toast('Bạn trong nhóm vừa hỏi câu này. Em theo dõi chung nhé.', 'ok'); location.hash = '#/hoi-dap/' + encodeURIComponent(r.trung); return; }
        toast('Đã gửi cho nhóm. Bạn nào giảng, em sẽ thấy ở trang chủ.', 'ok');
        history.replaceState(null, '', '#/hoi-dap/' + encodeURIComponent(r.id));
        viewHoiDap(r.id, r);
      } catch (e) { toast(e.message, 'err'); }
    });
  }
  /** Nút Hỏi nhóm trong chi tiết một câu Sổ tay (màn 4). */
  function hdNbHtml(it, hd) {
    if (!hdOn() || !hd) return '';
    if (!hd.coNhom) return '<div class="gm-hd-nb"><a class="btn btn-sm" href="#/nhom">🙋 Vào nhóm để hỏi bạn</a></div>';
    const c = hd.cau && hd.cau[it.key];
    if (c && c.chan) return `<div class="gm-hd-nb gm-hd-lock"><button class="btn btn-sm" disabled aria-describedby="hdnb-${esc(it.key)}">🙋 Hỏi nhóm</button><div class="muted small" id="hdnb-${esc(it.key)}">${esc(c.chan)}</div></div>`;
    if (c && c.id) {
      const href = '#/hoi-dap/' + encodeURIComponent(c.id);
      return `<div class="gm-hd-nb"><span class="gm-hd-tag">${c.trangThai === 'HIEU' ? '❤️ Đã hiểu' : c.trangThai === 'DONG' ? 'Đã đóng' : '🙋 Nhóm đang giảng'}</span>
        <a class="btn btn-sm" href="${href}">${c.toi ? 'Xem câu hỏi của em' : 'Xem lời giảng · Mình cũng chưa hiểu'}</a></div>`;
    }
    return `<div class="gm-hd-nb"><a class="btn btn-sm btn-primary" href="#/hoi-nhom/${encodeURIComponent(it.key)}">🙋 Hỏi nhóm</a></div>`;
  }
  /** Trang kết quả: "🙋 Hỏi nhóm" dưới câu em làm sai (đã xem được đáp án). */
  function hdResultLinks(v) {
    if (!v || !v.reveal || !v.id || !hdOn()) return;
    (v.items || []).forEach((it) => {
      if (it.go || it.an || (it.score >= it.max - 1e-9 && it.max > 0)) return;
      const el = document.getElementById('rv-' + it.stt);
      if (!el || el.querySelector('.gm-hd-rv')) return;
      el.insertAdjacentHTML('beforeend', `<div class="gm-hd-rv no-print"><a class="report-link" href="#/hoi-nhom/r:${encodeURIComponent(v.id)}:${it.stt}">🙋 Hỏi nhóm câu này</a></div>`);
    });
  }
  /** Ô "đề chung" ở trang kết quả ngay sau khi nộp. */
  function phResultHtml(p) {
    if (!p) return '';
    const more = p.duThuong ? (p.xp ? `Em được <b>+${xpInt(p.xp)} XP</b> "Học cùng nhau".` : 'Nhóm đã đủ bạn làm xong.') : `Cần thêm ${xpInt(p.canThem)} bạn nộp để mỗi bạn được +10 XP "Học cùng nhau".`;
    return `<div class="card gm-hd-phong no-print" id="phRes"><div class="gm-hd-sec"><h3>👥 Đề chung của nhóm</h3><span class="gm-hd-tag">${xpInt(p.soNop)}/${xpInt(p.n)} bạn đã nộp</span></div>
      <div class="small">${more}</div><div class="gm-hd-acts"><a class="btn btn-primary" href="#/phong/${encodeURIComponent(p.id)}">Xem mỗi câu mấy bạn đúng →</a></div></div>`;
  }
  /** #/phong/<id>: so sánh sau đề chung (màn 3) — chỉ số đếm, không tên, không điểm của bạn. */
  async function viewPhong(id) {
    const my = App.currentView(), back = '<a class="gm-hh-back" href="#/nhom">‹ Nhóm</a>';
    $app.innerHTML = `${back}<h1>Đề chung của nhóm</h1>${loadingHtml()}`;
    let v;
    try { v = await api('phongSoSanh', { id }); } catch (e) { if (App.currentView() === my) $app.innerHTML = `${back}<h1>Đề chung của nhóm</h1>${errorBox(e)}`; return; }
    if (App.currentView() !== my) return;
    const n = Math.max(1, v.soNop), nhieu = (r) => r.dung <= n / 2;
    $app.innerHTML = `${back}<h1>Đề chung của nhóm</h1><div class="card"><div class="gm-hd-sec"><h3>${esc(v.tieuDe)}</h3><span class="gm-hd-tag">${xpInt(v.soNop)}/${xpInt(v.n)} bạn đã nộp</span></div>
      <div class="row" style="gap:16px;margin:6px 0 10px"><div><div class="muted small">Điểm của em</div><b style="font-size:1.5rem;color:var(--primary)">${fmtNum(v.diem)}</b></div>
        <div><div class="muted small">"Học cùng nhau"</div><b style="font-size:1.1rem;color:var(--accent)">${v.daThuong ? `+${xpInt(v.xp)} XP ✓` : v.duThuong ? 'đủ bạn' : 'chờ thêm bạn'}</b></div>
        <div><a class="btn btn-sm" href="#/ket-qua/${encodeURIComponent(v.rid)}">Xem bài làm của em</a></div></div>
      <div style="overflow-x:auto"><table class="gm-hd-ss"><thead><tr><th>Câu</th><th>Em</th><th>Nhóm (${xpInt(v.soNop)} bạn đã nộp)</th><th></th></tr></thead><tbody>
      ${v.ds.map((r) => `<tr class="${nhieu(r) ? 'nhieu' : ''}"><td><b>${r.stt}</b> <span class="muted small">${esc(r.phan)}</span><div class="muted small">${rich(r.dau)}</div></td>
        <td class="${r.em ? 'ok' : 'sai'}" aria-label="${r.em ? 'Em đúng' : 'Em sai'}">${r.em ? '✓' : '✗'}</td>
        <td style="white-space:nowrap"><span class="gm-hd-bar" aria-hidden="true"><i style="width:${Math.round((100 * r.dung) / n)}%"></i></span>${xpInt(r.dung)}/${xpInt(v.soNop)} đúng</td>
        <td>${r.hoiDuoc ? `<a class="btn btn-sm" href="#/hoi-nhom/r:${encodeURIComponent(v.rid)}:${r.stt}">🙋 Hỏi</a>` : ''}</td></tr>`).join('')}</tbody></table></div>
      <div class="muted small" style="margin-top:8px">Tô nền: câu cả nhóm cùng yếu. Không có tên hay điểm của bạn. Câu em sai có nút Hỏi nhóm.</div></div>`;
    math($app);
  }
  /** Vào làm đề chung: luồng luyện tập có sẵn, bộ câu cố định của phòng. */
  async function startPhong(btn, id) {
    if (vuongBaiDo()) return;
    return withBusy(btn, async () => {
      try {
        const s = await api('phongBatDau', { id });
        const offset = s.serverNow - Date.now();
        const att = {
          attemptToken: s.attemptToken, exam: s.exam, questions: s.questions, studentId: user.id, mucTieu: s.mucTieu, practice: true, kieu: s.kieu, phong: id,
          thongBao: s.thongBao || [], endAt: s.startedAt + s.durationSec * 1000 - offset, durationSec: s.durationSec, answers: {}, flags: {}
        };
        store.set(ATTEMPT_KEY, att);
        history.replaceState(null, '', '#/luyen-tap/lam');
        runExam(att);
      } catch (err) { toast(err.message, 'err'); }
    });
  }
  /* ---- giờ hẹn: mốc 15 phút, từ 15 phút sau tới 3 ngày (spec §5) ---- */
  const PH_M15 = 15 * 60000;
  const phMoc = (t) => Math.ceil(t / PH_M15) * PH_M15;
  // G-19: mọi giờ hẹn tính theo giờ Việt Nam (UTC+7) như máy chủ, không theo múi giờ của máy em
  const PH_VN = 7 * 3600e3;
  const phVn = (t) => new Date(t + PH_VN); // đọc bằng getUTC*
  const phNgayVn = (t) => Math.floor((t + PH_VN) / 864e5);
  const p2 = (n) => String(n).padStart(2, '0');
  function phGioTxt(t) {
    const d = phVn(t), k = phNgayVn(t) - phNgayVn(Date.now());
    const hm = `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
    return (k === 0 ? 'Hôm nay ' : k === 1 ? 'Mai ' : `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)} `) + hm;
  }
  /** "YYYY-MM-DDTHH:mm" (ô Giờ khác) đọc là giờ Việt Nam. */
  function phDocGio(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v || '');
    return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) - PH_VN : 0;
  }
  function phGioGoiY() {
    const min = phMoc(Date.now() + PH_M15), out = [min];
    const at = (dd, h, m) => (phNgayVn(Date.now()) + dd) * 864e5 + (h * 60 + m) * 60000 - PH_VN;
    [at(0, 19, 30), at(0, 20, 0), at(0, 21, 0), at(1, 20, 0)].forEach((t) => { if (t > min && out.indexOf(t) < 0) out.push(t); });
    return out.sort((a, b) => a - b).slice(0, 5);
  }
  /** Hộp hẹn giờ làm đề chung (màn 2). */
  async function phHenDlg(btn, v, kieu0, xong) {
    const cs = (v.chungSai && v.chungSai.ds || []).filter((x) => x.lamDuoc).length;
    let bai = [];
    if (practiceAllowed()) { try { const m = await api('practiceMeta'); bai = (m.cay || []).map((x) => x.bai); } catch (e) { bai = []; } }
    if (!bai.length && !cs) { toast('Chưa có đề để hẹn: thầy chưa mở luyện tập và nhóm chưa có câu chung làm lại được.', 'err'); return; }
    let kieu = kieu0 === 'CHUNG_SAI' && cs ? 'CHUNG_SAI' : bai.length ? 'BAI' : 'CHUNG_SAI';
    const gy = phGioGoiY();
    let gio = gy.find((t) => phVn(t).getUTCHours() === 20) || gy[0];
    const draw = (mm) => {
      mm.innerHTML = `<div class="gm-hd-sec"><h3 id="phT">⏰ Hẹn giờ làm đề chung</h3><button type="button" class="linklike gm-hd-x" data-close="" aria-label="Đóng">×</button></div>
        <div class="muted small">Cả nhóm cùng làm một đề, cùng bộ câu. Nộp xong mỗi bạn thấy từng câu có mấy bạn đúng (không tên, không điểm).</div>
        <div class="small" style="margin-top:10px"><b>Đề</b></div>
        <div class="gm-ld-pick" role="radiogroup" aria-label="Chọn đề">
          ${bai.length ? `<label class="${kieu === 'BAI' ? 'on' : ''}"><input type="radio" name="phKieu" value="BAI" ${kieu === 'BAI' ? 'checked' : ''}><div><b>Đề nhanh 10 phút</b><small>Theo luật Đề nhanh của thầy, câu của một bài.</small>
            <select id="phBai" style="width:100%;margin-top:6px;min-height:44px" aria-label="Chọn bài">${bai.map((b) => `<option>${esc(b)}</option>`).join('')}</select></div></label>` : ''}
          ${cs ? `<label class="${kieu === 'CHUNG_SAI' ? 'on' : ''}"><input type="radio" name="phKieu" value="CHUNG_SAI" ${kieu === 'CHUNG_SAI' ? 'checked' : ''}><div><b>Câu cả nhóm hay sai (${xpInt(cs)} câu)</b><small>Các câu từ 2 bạn trở lên đang sai.</small></div></label>` : ''}</div>
        <div class="small"><b>Giờ hẹn</b></div>
        <div class="gm-hd-time" role="radiogroup" aria-label="Giờ hẹn">${gy.map((t) => `<button type="button" role="radio" aria-checked="${t === gio}" class="${t === gio ? 'on' : ''}" data-phgio="${t}">${esc(phGioTxt(t))}</button>`).join('')}
          <button type="button" data-phkhac="1" class="${gy.indexOf(gio) < 0 ? 'on' : ''}">Giờ khác…</button></div>
        <div id="phKhac" ${gy.indexOf(gio) < 0 ? '' : 'hidden'}><input type="datetime-local" id="phGio" step="900" aria-label="Chọn ngày giờ khác"></div>
        <div class="muted small">Đề mở từ giờ hẹn tới hết ngày. Từ 2 bạn (và ít nhất nửa nhóm) cùng làm xong: mỗi bạn +${xpInt(v.phongView && v.phongView.xp || 10)} XP "Học cùng nhau".</div>
        <button class="btn btn-primary" style="width:100%;margin-top:12px" id="phOk">Hẹn cả nhóm ${esc(phGioTxt(gio).replace(/^Hôm nay /, 'lúc '))}</button>`;
    };
    const r = await modal('', {
      onOpen(mm, close) {
        mm.setAttribute('aria-labelledby', 'phT');
        const paint = (focusSel) => {
          const selBai = mm.querySelector('#phBai') ? mm.querySelector('#phBai').value : '';
          draw(mm);
          if (selBai && mm.querySelector('#phBai')) mm.querySelector('#phBai').value = selBai;
          const f = focusSel && mm.querySelector(focusSel); if (f) f.focus();
        };
        paint('input[name=phKieu]:checked');
        mm.addEventListener('change', (e) => {
          if (e.target.name === 'phKieu') { kieu = e.target.value; paint(`input[value=${kieu}]`); }
          if (e.target.id === 'phGio') { const t = phDocGio(e.target.value); if (t) { gio = t; mm.querySelector('#phOk').textContent = 'Hẹn cả nhóm ' + phGioTxt(gio).replace(/^Hôm nay /, 'lúc '); } }
        });
        mm.addEventListener('keydown', (e) => { // K-9: phím mũi tên trong nhóm "Giờ hẹn"
          const b = e.target.closest && e.target.closest('.gm-hd-time button');
          if (!b || ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].indexOf(e.key) < 0) return;
          e.preventDefault();
          const ds = Array.from(mm.querySelectorAll('.gm-hd-time button'));
          const n = ds[(ds.indexOf(b) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : ds.length - 1)) % ds.length];
          if (n.dataset.phgio) { gio = +n.dataset.phgio; paint(`[data-phgio="${gio}"]`); } else n.focus();
        });
        mm.addEventListener('click', (e) => {
          const g = e.target.closest('[data-phgio]');
          if (g) { gio = +g.dataset.phgio; paint(`[data-phgio="${gio}"]`); return; }
          if (e.target.closest('[data-phkhac]')) { mm.querySelector('#phKhac').hidden = false; mm.querySelectorAll('.gm-hd-time button').forEach((b) => b.classList.toggle('on', !!b.dataset.phkhac)); mm.querySelector('#phGio').focus(); return; }
          if (e.target.closest('#phOk')) {
            if (gio < Date.now() + PH_M15 - 60000) { // hộp mở lâu: mốc đã qua → gợi ý lại
              gy.splice(0, gy.length, ...phGioGoiY()); gio = gy[0];
              toast('Giờ đó đã qua. Em chọn lại giờ hẹn nhé.', 'err'); paint('[data-phgio]'); return;
            }
            close({ kieu, gio, bai: mm.querySelector('#phBai') ? mm.querySelector('#phBai').value : '' });
          }
        });
      }
    });
    if (!r) return;
    await withBusy(btn, async () => {
      try { const pv = await api('phongHen', r); toast('Đã hẹn cả nhóm. Bạn trong nhóm sẽ thấy ở trang chủ.', 'ok'); xong(pv); }
      catch (e) { toast(e.message, 'err'); }
    });
  }
  /** Khối Phòng học chung trên thẻ Nhóm. */
  function phCardHtml(pv, v) {
    const p = pv && pv.cur;
    if (!p) {
      return `<div class="card gm-hd-phong" id="phCard"><div class="gm-hd-sec"><h3>⏰ Phòng học chung</h3></div>
        <div class="muted small">Hẹn giờ cả nhóm cùng làm một đề. Nộp xong xem mỗi câu mấy bạn đúng.</div>
        <div class="gm-hd-acts"><button class="btn btn-primary" id="phHenBtn">Hẹn giờ làm đề chung</button></div></div>`;
    }
    // giờ hẹn theo giờ Việt Nam của máy chủ ("20:00 hôm nay" / "20:00 mai" / "20:00 21/12"), không theo múi giờ của máy em
    const gt = String(p.gioTxt || ''), hm = gt.slice(0, 5), ngay = gt.slice(6);
    const nhan = p.nhanLoi.length ? `Đã nhận lời: ${esc(nhTenDs(p.nhanLoi.map((t) => (t === 'em' ? 'em' : t))))} · ${xpInt(p.nhanLoi.length)}/${xpInt(pv.n)}` : 'Chưa ai nhận lời';
    const acts = [];
    let note = '';
    if (p.trangThai === 'CHO') {
      if (!p.toiNhan) acts.push(`<button class="btn btn-primary" data-phnhan="${esc(p.id)}">Nhận lời</button>`);
      acts.push(`<button class="btn" disabled>Mở lúc ${esc(hm)}</button>`);
      if (p.huyDuoc) acts.push(`<button class="btn" data-phhuy="${esc(p.id)}">Hủy hẹn</button>`);
      note = `Mở tới ${esc(p.het)} ${ngay === 'hôm nay' ? 'hôm nay' : 'ngày hẹn'}. Không nhận lời trước vẫn làm được.`;
    } else if (p.trangThai === 'MO') {
      if (!p.daNop) acts.push(`<button class="btn btn-primary" data-phlam="${esc(p.id)}">Vào làm đề (${xpInt(p.soCau)} câu, ${xpInt(p.phut)} phút)</button>`);
      else acts.push(`<a class="btn btn-primary" href="#/phong/${encodeURIComponent(p.id)}">Xem mỗi câu mấy bạn đúng →</a>`);
      if (pv.henDuoc) acts.push('<button class="btn" id="phHenBtn">Hẹn ngày khác</button>');
      note = `Đang mở tới ${esc(p.het)} · ${xpInt(p.soNop)}/${xpInt(pv.n)} bạn đã nộp${p.daThuong ? ` · em đã nhận +${xpInt(pv.xp)} XP "Học cùng nhau"` : p.daNop && !p.duThuong ? ' · chờ thêm bạn nộp để cả nhóm được +' + xpInt(pv.xp) + ' XP' : ''}. Mỗi em làm 1 lượt.`;
    } else {
      if (p.daNop) acts.push(`<a class="btn" href="#/phong/${encodeURIComponent(p.id)}">Xem so sánh</a>`);
      if (pv.henDuoc) acts.push('<button class="btn btn-primary" id="phHenBtn">Hẹn đề chung mới</button>');
      note = `Đã đóng · ${xpInt(p.soNop)}/${xpInt(pv.n)} bạn đã nộp${p.daThuong ? ` · em đã nhận +${xpInt(pv.xp)} XP` : ''}.`;
    }
    const tag = p.trangThai === 'MO' ? 'Đang mở' : p.trangThai === 'CHO' ? esc(ngay ? ngay[0].toUpperCase() + ngay.slice(1) : 'Đang chờ') : 'Đã xong';
    return `<div class="card gm-hd-phong" id="phCard"><div class="gm-hd-sec"><h3>⏰ Phòng học chung</h3><span class="gm-hd-tag">${tag}</span></div>
      <div class="row" style="gap:12px;align-items:center;flex-wrap:nowrap"><div class="g">${esc(hm)}</div><div style="min-width:0"><b>${esc(p.tieuDe)}</b>
        <div class="muted small">${esc(p.toiTao ? 'Em' : p.taoBoi)} hẹn · ${nhan}</div></div></div>
      <div class="gm-hd-acts">${acts.join('')}</div><div class="muted small" style="margin-top:6px">${note}</div></div>`;
  }
  const HD_TT_ICON = (x) => (x.an ? '🚩' : x.chuaHieu ? '🤔' : x.trangThai === 'HIEU' ? '❤️' : x.trangThai === 'DONG' ? '📁' : x.soGiang ? '💬' : '🙋');
  function hdItemHtml(x) {
    const ai = `${esc(x.tu.ten)}${x.tu.toi ? ' (em)' : ''}`;
    const t = x.an ? `${ai}: (đang ẩn, chờ thầy xem)` : x.chan ? `${ai} hỏi một câu của đề đang mở` : `${ai}: "${esc(x.dau)}"`;
    const sub = [hdCauTxt(x.cau), x.soGiang ? `${xpInt(x.soGiang)} lời giảng${x.thayGiang ? ' (có thầy)' : ''}` : 'chưa ai giảng', x.chuaHieu ? `${x.tu.toi ? 'em' : esc(x.tu.ten)} vẫn chưa hiểu` : '', x.cuoi].filter(Boolean).join(' · ');
    const r = x.trangThai === 'HIEU' ? '<span class="gm-hd-tag hieu">Đã hiểu</span>' : x.trangThai === 'DONG' ? '<span class="gm-hd-tag">Đã đóng</span>'
      : x.chuaHieu ? '<span class="gm-hd-tag chua">Chưa hiểu</span>' : !x.soGiang && !x.tu.toi ? '<span class="btn btn-sm" aria-hidden="true">Giảng</span>' : '';
    return `<li><a class="gm-hd-li" href="#/hoi-dap/${encodeURIComponent(x.id)}"><span class="f" aria-hidden="true">${HD_TT_ICON(x)}</span><div class="t"><b>${t}${x.moi ? '<span class="gm-hd-dot" aria-hidden="true"></span><span class="sr-only"> (có lời mới)</span>' : ''}</b><span>${sub}</span></div>${r}</a></li>`;
  }
  /** Pha 16 trên trang Nhóm: phòng học chung (#phZone, ngay dưới tên nhóm); hỏi đáp và câu cả nhóm hay sai (#hdZone). */
  async function hdNhomZone(my, x, v0) {
    const zP = document.getElementById('phZone'), z = document.getElementById('hdZone');
    if (!zP && !z) return;
    const con = () => (zP || z).isConnected;
    const ghi = (p, h) => { if (zP) zP.innerHTML = p; if (z) z.innerHTML = h; };
    let v = v0;
    if (!v) {
      try { v = await api('hoiDapNhom'); } catch (e) { const loi = `<div class="card muted small">Chưa tải được phần học cùng nhau: ${esc(e.message)}</div>`; if (App.currentView() === my && con()) ghi(loi, zP ? '' : loi); return; }
      if (App.currentView() !== my || !con()) return;
      if (hdMoiN) { hdMoiN = 0; hhDot(hhMoiN); App.cacheDel('home'); homeInflight = null; } // máy chủ đã ghi "đã xem"
    }
    if (!v.coNhom || v.n < 2) { ghi('', ''); return; }
    (v.phongXp || []).forEach((p) => toast(`Cả nhóm làm xong đề chung · +${xpInt(p.xp)} XP "Học cùng nhau"!`, 'ok'));
    v.phongXp = [];
    let h = '';
    if (z && v.hoiDap && v.ds) {
      const ds = v.ds, mo = z.dataset.all === '1';
      h += `<div class="card" id="hdList"><div class="gm-hd-sec"><h3>🙋 Hỏi đáp của nhóm</h3>${ds.length > 5 && !mo ? `<button class="btn btn-sm" id="hdAll">Tất cả (${xpInt(v.tong)})</button>` : ''}</div>
        ${ds.length ? `<ul class="gm-hd-list">${(mo ? ds : ds.slice(0, 5)).map(hdItemHtml).join('')}</ul>`
          : '<div class="muted small">Chưa có câu hỏi nào. Câu nào em chưa hiểu, mở Sổ tay → bấm <b>🙋 Hỏi nhóm</b> để nhờ bạn giảng.</div>'}
        <div class="muted small" style="margin-top:6px">Giảng mà bạn bấm "Hiểu rồi": +${xpInt(v.gioiHan && v.gioiHan.xp || 10)} XP. <a href="#/so-tay">Mở Sổ tay để hỏi →</a></div></div>`;
      const cs = v.chungSai || { ds: [] }, lam = cs.ds.filter((c) => c.lamDuoc).length;
      h += `<div class="card" id="hdChung"><div class="gm-hd-sec"><h3>📌 Câu cả nhóm hay sai</h3></div>
        ${cs.ds.length ? `<ul class="gm-hd-list">${cs.ds.map((c) => `<li><span class="f" aria-hidden="true">📌</span><div class="t"><b>${rich(c.dau || '(câu)')}</b><span>${esc([c.cau.phan, c.cau.bai && c.cau.bai !== 'Khác' ? c.cau.bai : c.cau.td].filter(Boolean).join(' · '))}</span></div><span class="gm-hd-n">${xpInt(c.so)}/${xpInt(cs.n)} bạn đang sai</span></li>`).join('')}</ul>
          ${v.phong && v.phongView && v.phongView.henDuoc && lam ? `<button class="btn" style="width:100%;margin-top:6px" id="hdChungBtn">Làm đề chung (${xpInt(lam)} câu)</button>` : ''}`
          : '<div class="muted small">Chưa có câu nào từ 2 bạn cùng đang sai. 👍</div>'}
        <div class="muted small" style="margin-top:6px">Không ghi tên bạn nào sai. Câu của đề đang mở không hiện ở đây.</div></div>`;
    }
    ghi(v.phong && v.phongView ? phCardHtml(v.phongView, v) : '', h);
    if (z) math(z);
    const tim = (sel) => [zP, z].map((k) => k && k.querySelector(sel)).find(Boolean), timHet = (sel) => [zP, z].reduce((ds, k) => ds.concat(k ? [...k.querySelectorAll(sel)] : []), []);
    const redo = (pv) => { if (pv) v.phongView = pv; App.cacheDel('home'); homeInflight = null; hdNhomZone(my, x, v); };
    const xongHen = (pv) => { redo(pv); const c = document.getElementById('phCard'); if (!c) return; const f = c.querySelector('.btn:not([disabled])'); if (f) f.focus({ preventScroll: true }); c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
    const henBtn = tim('#phHenBtn'), csBtn = tim('#hdChungBtn'), all = tim('#hdAll');
    if (henBtn) henBtn.onclick = () => phHenDlg(henBtn, v, 'BAI', xongHen);
    if (csBtn) csBtn.onclick = () => phHenDlg(csBtn, v, 'CHUNG_SAI', xongHen);
    if (all) all.onclick = () => { z.dataset.all = '1'; hdNhomZone(my, x, v); const f = z.querySelector('#hdList li a'); if (f) f.focus(); };
    timHet('[data-phnhan]').forEach((b) => { b.onclick = () => withBusy(b, async () => { try { redo(await api('phongNhanLoi', { id: b.dataset.phnhan })); toast('Đã nhận lời. Đúng giờ vào làm nhé!', 'ok'); } catch (e) { toast(e.message, 'err'); } }); });
    timHet('[data-phhuy]').forEach((b) => {
      b.onclick = async () => { if (await confirmBox('Hủy lời hẹn?', 'Cả nhóm sẽ không làm đề chung này nữa.', 'Hủy hẹn')) withBusy(b, async () => { try { redo(await api('phongHuy', { id: b.dataset.phhuy })); toast('Đã hủy lời hẹn.', 'ok'); } catch (e) { toast(e.message, 'err'); } }); };
    });
    timHet('[data-phlam]').forEach((b) => { b.onclick = () => startPhong(b, b.dataset.phlam); });
  }

  /* ---------- Pha 14: Huy hiệu — docs/spec/pha-14-huy-hieu.md, mẫu docs/spec/mau/pha-14.html ---------- */
  /** Huy hiệu hiện cho học sinh: có Thành tích + máy chủ có "huyHieu" + giáo viên không tắt CHO_HUY_HIEU. */
  function hhOn(p) {
    p = p || pub;
    return xpOn(p) && App.has('huyHieu') && !!(p && p.huyHieu !== false);
  }
  const HH_HANG_TEN = { thuong: 'Thường', hiem: 'Hiếm', quy: 'Quý', an: 'Ẩn', dong: 'Đồng', bac: 'Bạc', vang: 'Vàng' };
  const HH_LEGEND = ['thuong', 'hiem', 'quy', 'an'];
  var nvDong = null; // hàm đóng hộp nhiệm vụ đang mở
  var nvX = null, nvMo = false; // Pha 22: dữ liệu nhiệm vụ của trang chủ đang hiện; mở hộp nhiệm vụ ngay khi trang chủ hiện
  var hhMoiN = 0; // số huy hiệu mới (chấm đỏ), lấy từ trang chủ / trang kết quả
  var hhBoMo = false; // đang mở cả bộ sưu tập: giữ mở khi xem một bộ rồi quay lại
  var hhMem = null; // { uid, t, v } — dữ liệu thẻ Huy hiệu vừa tải, dùng lại khi đi giữa các màn con
  const hhNgay = (d) => { const p = String(d || '').split('-'); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : ''; };
  /** Một huy hiệu tròn. extra: nhãn "MỚI" / dấu ✓ đặt góc. */
  function hhMd(b, cls, extra) {
    return `<span class="gm-hh ${esc(b.hang || '')} ${cls || ''}" aria-hidden="true">${esc(b.icon || '🏅')}${extra || ''}</span>`;
  }
  /** Chấm đỏ (Pha 20, A2): việc mới của nhóm → mục Nhóm và nút Menu; huy hiệu mới → ghi ở dòng nhân vật trang chủ (hhMoiN). */
  function hhDot(n) {
    hhMoiN = hhOn() ? Math.max(0, +n || 0) : 0;
    const on = hdMoiN > 0;
    const cham = (el) => {
      let d = el.querySelector('.gm-hh-dot');
      if (on && !d) { d = document.createElement('i'); d.className = 'gm-hh-dot'; d.setAttribute('aria-hidden', 'true'); el.appendChild(d); }
      if (!on && d) d.remove();
    };
    const ng = document.getElementById('navGroup'), tg = document.getElementById('navToggle');
    if (ng) { cham(ng); if (on) ng.setAttribute('aria-label', 'Nhóm, có việc mới'); else ng.removeAttribute('aria-label'); }
    if (tg) { cham(tg); tg.setAttribute('aria-label', on ? 'Mở menu, nhóm có việc mới' : 'Mở menu'); }
  }
  /** Dòng 🏅 cuối ô XP ở trang kết quả (Q5: báo ngay lúc nộp; huy hiệu không cộng XP — Q1). */
  function hhResHtml(x) {
    const ds = (x && x.huyHieu && x.huyHieu.moi) || [];
    if (!ds.length || !hhOn()) return '';
    hhMem = null;
    hhDot(Math.max(hhMoiN, ds.length));
    App.cacheDel('home'); homeInflight = null;
    const n = ds.length;
    return `<div class="gm-st-line gm-hh-res" id="hhRes"><span class="f" aria-hidden="true">🏅</span><div style="flex:1;min-width:0">
      <b>${n === 1 ? 'Em mở huy hiệu mới: ' + esc(ds[0].ten) + '!' : `Em mở ${xpInt(n)} huy hiệu mới!`}</b>
      <div class="gm-hh-resds">${ds.slice(0, 3).map((b) => `<div class="gm-hh-it">${hhMd(b)}<b>${esc(b.ten)}</b></div>`).join('')}</div>
      ${n > 3 ? `<div class="muted small">và ${xpInt(n - 3)} huy hiệu khác</div>` : ''}
      <a class="gm-st-go" href="#/thanh-tich/huy-hieu">Xem bộ sưu tập →</a></div></div>`;
  }
  /** Tất cả huy hiệu (cố định + chương) dạng phẳng, để tìm theo mã. */
  function hhAll(v) {
    const out = {};
    (v.ds || []).forEach((b) => { out[b.id] = b; });
    const hang = {};
    (v.chHang || []).forEach((g) => { hang[g.hang] = g; });
    (v.ch || []).forEach((c) => {
      Object.keys(hang).forEach((g) => {
        const id = `CH:${c.ten}:${g}`, H = hang[g];
        out[id] = { id, bo: 'chuong', icon: c.icon, hang: g, ten: String(H.mau || '{chuong}').replace('{chuong}', c.ten), moTa: H.moTa,
          ngay: (c.hang || {})[g] || '', moi: !!(c.moi || {})[g], tiLe: (c.moi || {})[g + 'TiLe'], chuong: c };
      });
    });
    return out;
  }
  /** Tiến độ tới hạng kế tiếp của một chương. */
  function hhChTien(c, v) {
    const N = v.chNguong || {}, h = c.hang || {};
    const ten = {}; (v.chHang || []).forEach((g) => { ten[g.hang] = g; });
    if (ten.dong && !h.dong) return `Đồng: ${xpInt(Math.min(c.d, N.DONG))}/${xpInt(N.DONG)} câu đúng`;
    if (ten.bac && !h.bac) return `Bạc: ${xpInt(Math.min(c.n, N.BAC_CAU))}/${xpInt(N.BAC_CAU)} câu · ${xpInt(c.tl)}%${c.n >= N.BAC_CAU && c.tl < N.BAC_TL ? ` (cần ${xpInt(N.BAC_TL)}%)` : ''}`;
    if (ten.vang && !h.vang) return `Vàng: ${xpInt(Math.min(c.n, N.VANG_CAU))}/${xpInt(N.VANG_CAU)} câu · ${xpInt(c.tl)}%${c.tl < N.VANG_TL ? ` (cần ${xpInt(N.VANG_TL)}%)` : ''} · ${xpInt(Math.min(c.vd, N.VANG_VD))}/${xpInt(N.VANG_VD)} câu vận dụng`;
    return `Đủ ${xpInt(Object.keys(ten).length)} hạng ✓ · ${xpInt(c.tl)}% trên ${xpInt(c.n)} câu gần nhất`;
  }

  /** #/thanh-tich/huy-hieu[/<bộ>|/trung] */
  async function renderHhTab(x, my, sub) {
    const head = `<h1>Thành tích</h1>${nvTabsHtml(x, 'huyHieu')}`;
    const uid = user && user.id;
    let v = hhMem && hhMem.uid === uid && Date.now() - hhMem.t < 120000 ? hhMem.v : null;
    if (!v) {
      $app.innerHTML = head + loadingHtml();
      try { v = await api('huyHieuCuaEm'); } catch (e) { if (App.currentView() === my) $app.innerHTML = head + errorBox(e); return; }
      if (App.currentView() !== my) return;
      if (!v || !v.bat) { location.hash = '#/thanh-tich'; return; }
      hhMem = { uid, t: Date.now(), v };
      // máy chủ đã xóa danh sách "mới" → bỏ chấm đỏ, trang chủ tải lại số mới
      if (hhMoiN) { hhDot(0); App.cacheDel('home'); homeInflight = null; }
    }
    const all = hhAll(v);
    const bo = (v.bo || []).find((b) => b.ma === sub);
    if (sub === 'chuong' && bo) renderHhCh(head, v, all);
    else if (sub === 'trung') renderHhTrung(head, v, all, x, my);
    else if (bo) renderHhBo(head, v, all, bo);
    else renderHhMain(head, v, all);
    $app.querySelectorAll('[data-hh]').forEach((b) => { b.onclick = () => hhDetail(all[b.dataset.hh], v, x, my, sub); });
    if (v.coSan && v.coSan.length) { const cs = v.coSan; delete v.coSan; hhCoSan(cs); }
  }
  /** Nút một huy hiệu trong lưới. */
  function hhItem(b) {
    if (!b) return '';
    const co = !!b.ngay, hoi = b.hang === 'an' && !co && !b.ten;
    const moi = b.moi && co ? '<span class="moi">MỚI</span>' : '';
    let sub;
    if (co) sub = `<span class="muted">${b.moi ? 'mới mở' : esc(hhNgay(b.ngay).slice(0, 5))}</span>`;
    else if (b.tienDo) sub = `<span class="p"><i style="width:${Math.round((100 * b.tienDo[0]) / Math.max(1, b.tienDo[1]))}%"></i></span><span class="muted">${xpInt(b.tienDo[0])}/${xpInt(b.tienDo[1])}</span>`;
    else sub = `<span class="muted">${hoi ? esc(b.goiY || 'chưa mở') : 'chưa mở'}</span>`;
    const lbl = hoi ? `Huy hiệu ẩn chưa mở${b.goiY ? ', gợi ý: ' + b.goiY : ''}` : `${b.ten}, ${co ? 'đã có' : 'chưa mở'}`;
    return `<button type="button" class="gm-hh-it" data-hh="${esc(b.id)}" aria-label="${esc(lbl)}">${hoi ? '<span class="gm-hh hoi" aria-hidden="true">?</span>' : hhMd(b, co ? '' : 'khoa', moi)}<b>${hoi ? '???' : esc(b.ten)}</b>${sub}</button>`;
  }
  function renderHhMain(head, v, all) {
    const moi = (v.moi || []).map((id) => all[id]).filter(Boolean);
    const gan = (v.ds || []).filter((b) => !b.ngay && b.tienDo && b.tienDo[0] > 0 && b.tienDo[0] < b.tienDo[1])
      .sort((a, b) => b.tienDo[0] / b.tienDo[1] - a.tienDo[0] / a.tienDo[1])
      .filter((b, i, m) => !m.slice(0, i).some((k) => k.bo === b.bo && k.tienDo[0] === b.tienDo[0] && k.tienDo[1] < b.tienDo[1])).slice(0, 3); // cùng một thang (lên cấp 5, 8, 10): chỉ lấy mốc gần nhất
    const legend = `<div class="gm-hh-legend">${HH_LEGEND.map((k) => `<span class="${k}"><i aria-hidden="true"></i>${HH_HANG_TEN[k]}</span>`).join('')}</div>`;
    // Pha 22 (C4): không có huy hiệu mới thì hiện 3 cái mở gần nhất
    const vua = moi.length ? moi.slice(0, 12) : Object.keys(all).map((id) => all[id]).filter((b) => b.ngay).sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0)).slice(0, 3);
    // thầy chốt 16/12: bộ Chương lên đầu + dòng "Chương cần ôn" (tỉ lệ thấp nhất trong các chương đã làm đủ mức Đồng)
    const bos = (v.bo || []).filter((b) => b.n > 0).sort((a, b) => (b.ma === 'chuong') - (a.ma === 'chuong'));
    const dong = (v.chNguong || {}).DONG || 20;
    const yeu = (v.ch || []).filter((c) => c.n >= dong).sort((a, b) => a.tl - b.tl)[0];
    const canOn = yeu ? `<a class="gm-hh-canon" id="hhCanOn" href="#/thanh-tich/huy-hieu/chuong">📖 Chương cần ôn: <b>${esc(yeu.ten)}</b> · ${xpInt(Math.floor(yeu.tl))}% <span aria-hidden="true">›</span></a>` : '';
    $app.innerHTML = head + `<div class="card" id="hhHero"><div class="gm-hh-hero"><div class="gm-st-big gm-hh-ring"><div><b>${xpInt(v.tong)}</b><span>/ ${xpInt(v.toiDa)} huy hiệu</span></div></div>
        <div><h2 style="margin:0;font-size:1.15rem">🏅 Huy hiệu của em</h2><div class="muted small">Mở được nhờ làm đề, sửa câu sai và tiến bộ. Không cộng vào điểm thật.</div></div></div>
        ${canOn}
        ${vua.length ? `<div style="margin-top:12px" id="hhMoi"><b>${moi.length ? 'Mới mở' : 'Mở gần đây'}</b><div class="gm-hh-new">${vua.map(hhItem).join('')}</div></div>`
          : '<p class="muted small" style="margin:12px 0 0">Em chưa có huy hiệu nào. Làm một bài nghiêm túc là có huy hiệu đầu tiên.</p>'}</div>
      ${gan.length ? `<div class="card" id="hhGan"><b>Gần mở</b><ul class="gm-hh-gan">${gan.map((b) => `<li><button type="button" class="linklike" data-hh="${esc(b.id)}">${esc(b.icon)} <b>${esc(b.ten)}</b>${b.moTa ? `<small class="muted gm-hh-ganmt">${esc(b.moTa)}</small>` : ''}</button><span>${xpInt(b.tienDo[0])}/${xpInt(b.tienDo[1])}</span></li>`).join('')}</ul></div>` : ''}
      <details class="card gm-gap" id="hhBo"${hhBoMo ? ' open' : ''}><summary>Xem cả bộ sưu tập</summary>${legend}${bos.map((b) => `<a class="gm-hh-row" href="#/thanh-tich/huy-hieu/${esc(b.ma)}">
        <span class="gm-hh sm ${b.ma === 'an' ? 'an' : ''}" aria-hidden="true">${esc(b.icon)}</span><span class="t"><b>${esc(b.ten)}</b><span class="gm-hh-bar"><i style="width:${Math.round((100 * b.co) / Math.max(1, b.n))}%"></i></span></span>
        <span class="muted small">${xpInt(b.co)}/${xpInt(b.n)} ›</span></a>`).join('')}</details>`;
    const g = document.getElementById('hhBo');
    g.ontoggle = () => { hhBoMo = g.open; };
  }
  function hhBack() { return '<a class="gm-hh-back" href="#/thanh-tich/huy-hieu">‹ Bộ sưu tập</a>'; }
  function renderHhBo(head, v, all, bo) {
    const its = (v.ds || []).filter((b) => b.bo === bo.ma);
    const an = bo.ma === 'an';
    $app.innerHTML = head + `<div class="card" id="hhBoCard"><div class="gm-nh-h"><h2 style="margin:0;font-size:1.15rem">${esc(bo.icon)} ${esc(bo.ten)}</h2>${hhBack()}</div>
      <div class="muted small">${xpInt(bo.co)}/${xpInt(bo.n)} huy hiệu · bấm một huy hiệu để xem cách mở${an ? '. Huy hiệu ẩn mở tình cờ, phần lớn để vui.' : ''}</div>
      <div class="gm-hh-grid">${its.map(hhItem).join('')}</div>
      ${an ? '<div class="muted small" style="margin-top:10px">Không có huy hiệu nào khuyến khích thức khuya, bấm bừa, làm lại đề cũ để cày hay so bì với bạn.</div>' : ''}</div>`;
  }
  function renderHhCh(head, v, all) {
    const N = v.chNguong || {}, H = v.chHang || [];
    const nhom = {};
    (v.ch || []).forEach((c) => { const l = /^1[0-2]$/.test(c.lop) ? c.lop : ''; (nhom[l] = nhom[l] || []).push(c); });
    const row = (c) => `<div class="gm-hh-ch"><div><b>${esc(c.icon)} ${esc(c.ten)}</b><div class="muted small">${esc(hhChTien(c, v))}</div></div>
      <div class="m">${H.map((g) => { const b = all[`CH:${c.ten}:${g.hang}`]; return `<button type="button" class="gm-hh-mini" data-hh="${esc(b.id)}" aria-label="${esc(b.ten)} (${esc(g.ten)}), ${b.ngay ? 'đã có' : 'chưa mở'}">${hhMd({ icon: g.icon, hang: g.hang }, 'sm' + (b.ngay ? '' : ' khoa'), b.moi && b.ngay ? '<span class="moi">MỚI</span>' : '')}</button>`; }).join('')}</div></div>`;
    const bo = (v.bo || []).find((b) => b.ma === 'chuong') || { co: 0, n: 0 };
    const luat = H.map((g) => `${esc(g.icon)} ${esc(g.ten)}: ${esc(String(g.moTa || '').replace(/^./, (s) => s.toLowerCase()))}`).join('. ');
    $app.innerHTML = head + `<div class="card" id="hhChCard"><div class="gm-nh-h"><h2 style="margin:0;font-size:1.15rem">📖 Chương</h2>${hhBack()}</div>
      <div class="muted small">${xpInt(bo.co)} huy hiệu · mỗi chương ${xpInt(H.length)} hạng. ${luat}. Tỉ lệ tính trên ${xpInt(N.GIU || 60)} câu gần nhất của chương, nên phản ánh sức học hiện tại.</div>
      ${(v.ch || []).length ? ['12', '11', '10', ''].filter((l) => nhom[l]).map((l) => `<div style="margin-top:12px"><b>${l ? 'Lớp ' + l : 'Chương khác'}</b>${nhom[l].map(row).join('')}</div>`).join('')
        : '<p class="muted small">Em làm bài nghiêm túc thì các chương em gặp sẽ hiện ở đây.</p>'}
      <div class="muted small" style="margin-top:8px">Chương lấy từ câu hỏi em đã làm; chương em chưa gặp câu nào thì chưa hiện.</div></div>`;
  }
  /** Chọn tối đa 3 huy hiệu để trưng ở thẻ của em (Q4). */
  function renderHhTrung(head, v, all, x, my) {
    let sel = (v.trung || []).map((b) => b.id);
    const co = Object.keys(all).map((id) => all[id]).filter((b) => b.ngay).sort((a, b) => (a.ngay < b.ngay ? 1 : -1));
    const paint = () => {
      $app.innerHTML = head + `<div class="card" id="hhTrungSel"><div class="gm-nh-h"><h2 style="margin:0;font-size:1.15rem">Chọn huy hiệu để trưng</h2>${hhBack()}</div>
        <div class="muted small" id="hhTrungDem" aria-live="polite">Chọn tối đa 3 · đang chọn ${xpInt(sel.length)}. Bạn trong nhóm bấm vào ảnh của em thì thấy.</div>
        <div class="muted small" id="hhTrungDiem">📈 Huy hiệu điểm cho bạn biết mốc điểm em từng đạt.</div>
        ${co.length ? `<div class="gm-hh-grid">${co.map((b) => { const on = sel.includes(b.id); return `<button type="button" class="gm-hh-it${on ? ' on' : ''}" data-hht="${esc(b.id)}" aria-pressed="${on}">${hhMd(b, '', on ? '<span class="moi ok">✓</span>' : '')}<b>${esc(b.ten)}</b></button>`; }).join('')}</div>`
          : '<p class="muted small">Em chưa có huy hiệu nào. Làm một bài nghiêm túc là có huy hiệu đầu tiên.</p>'}
        <button class="btn btn-primary" style="width:100%;margin-top:12px" id="hhTrungLuu">Lưu</button></div>`;
      $app.querySelectorAll('[data-hht]').forEach((b) => {
        b.onclick = () => {
          const id = b.dataset.hht;
          if (sel.includes(id)) sel = sel.filter((k) => k !== id);
          else if (sel.length >= 3) { toast('Em chỉ trưng được tối đa 3 huy hiệu. Bỏ bớt một huy hiệu nhé.', 'err'); return; }
          else sel = sel.concat(id);
          paint();
          const f = $app.querySelector(`[data-hht="${CSS.escape(id)}"]`); if (f) f.focus();
        };
      });
      document.getElementById('hhTrungLuu').onclick = (e) => withBusy(e.currentTarget, async () => {
        try {
          const r = await api('huyHieuTrung', { ids: sel });
          v.trung = r.trung || []; if (hhMem) hhMem.v = v;
          toast(sel.length ? 'Đã lưu huy hiệu trưng.' : 'Đã bỏ trưng huy hiệu.', 'ok');
          // xong thì mở thẻ để em thấy ngay (đợi các hàm đóng hộp khi đổi trang chạy trước)
          if (nhOn()) window.addEventListener('hashchange', () => setTimeout(() => theCuaEm({ ten: user.hoTen, trung: v.trung }), 0), { once: true });
          location.hash = '#/thanh-tich/huy-hieu';
        } catch (err) { toast(err.message, 'err'); }
      });
    };
    paint();
  }
  /** Hộp thoại dùng chung (focus nằm trong hộp, Esc / bấm nền để đóng). */
  function hhDlg(id, html, onClick, backSel) {
    const old = document.getElementById(id); if (old) old.remove();
    const back = document.activeElement;
    const d = document.createElement('div');
    d.className = 'gm-dim'; d.id = id;
    d.innerHTML = html;
    const close = () => {
      d.remove(); document.removeEventListener('keydown', onKey, true);
      // kiểm thử G-KT7: nút cũ đã bị vẽ lại → đưa focus về huy hiệu vừa xem
      const to = back && back.isConnected && back !== document.body ? back : backSel ? $app.querySelector(backSel) : null;
      if (to && to.focus) to.focus();
    };
    const onKey = (e) => {
      if (!d.isConnected) { document.removeEventListener('keydown', onKey, true); return; }
      if (e.key === 'Escape') { e.preventDefault(); return close(); }
      if (e.key !== 'Tab') return;
      const f = Array.from(d.querySelectorAll('button:not([disabled]), a[href], input'));
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
    };
    d.onclick = (e) => { if (e.target === d || e.target.closest('[data-hhclose]')) return close(); if (onClick) onClick(e, close); };
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(d);
    const f = d.querySelector('[data-hhfocus]') || d.querySelector('button, a[href]'); if (f) f.focus();
    return { d, close };
  }
  /** Chi tiết một huy hiệu: cách mở, ngày mở, % bạn cùng lớp đã có, bật/tắt trưng. */
  function hhDetail(b, v, x, my, sub) {
    if (!b) return;
    const co = !!b.ngay, hoi = b.hang === 'an' && !co && !b.ten;
    const boTen = ((v.bo || []).find((k) => k.ma === b.bo) || {}).ten || '';
    const trung = (v.trung || []).map((k) => k.id), dangTrung = trung.includes(b.id);
    const td = !co && b.tienDo ? `<div class="small">Tiến độ: <b>${xpInt(b.tienDo[0])}/${xpInt(b.tienDo[1])}</b></div>` : '';
    const chTd = !co && b.chuong ? `<div class="small">${esc(hhChTien(b.chuong, v))}</div>` : '';
    const ngay = co ? `<b>Em mở ${b.ngay === xpToday() ? 'hôm nay, ' : 'ngày '}${esc(hhNgay(b.ngay))}</b>` : '<b>Em chưa mở</b>';
    const tl = b.tiLe != null && !hoi ? ` · ${xpInt(b.tiLe)}% bạn cùng lớp đã có` : '';
    const tog = co && nhOn() ? `<div class="gm-hh-tog"><div><b>Trưng ở thẻ của em</b><div class="muted small">Đang trưng ${xpInt(trung.length)}/3. Bạn trong nhóm bấm vào ảnh của em thì thấy.${b.bo === 'diem' ? ' Huy hiệu điểm cho bạn biết mốc điểm em từng đạt.' : ''}</div></div>
      <button type="button" class="gm-hh-sw${dangTrung ? ' on' : ''}" id="hhTrungSw" role="switch" aria-checked="${dangTrung}" aria-label="Trưng ${esc(b.ten)} ở thẻ của em"><i></i></button></div>` : '';
    hhDlg('hhDlg', `<div class="gm-modal gm-hh-dlg" role="dialog" aria-modal="true" aria-labelledby="hhDlgT">
      <div style="display:flex;justify-content:center">${hoi ? '<span class="gm-hh hoi lg" aria-hidden="true">?</span>' : hhMd(b, 'lg' + (co ? '' : ' khoa'))}</div>
      <h3 id="hhDlgT" style="margin:12px 0 2px">${hoi ? 'Huy hiệu ẩn' : esc(b.ten)}</h3>
      <div class="muted small">Huy hiệu ${esc(HH_HANG_TEN[b.hang] || '')}${boTen ? ' · ' + esc(boTen) : ''}</div>
      <p style="margin:10px 0 4px">${hoi ? `Gợi ý: <i>${esc(b.goiY || 'mở tình cờ')}</i>` : esc(b.moTa || '') + (b.moTa && !/[.!?]$/.test(b.moTa) ? '.' : '')}</p>
      ${td}${chTd}<div class="small">${ngay}${tl}</div>${tog}
      <button class="btn" style="margin-top:12px;width:100%" data-hhclose data-hhfocus>Đóng</button></div>`, (e) => {
      const sw = e.target.closest('#hhTrungSw');
      if (!sw) return;
      let ids = trung.slice();
      if (dangTrung) ids = ids.filter((k) => k !== b.id);
      else if (ids.length >= 3) { toast('Em chỉ trưng được tối đa 3 huy hiệu. Bỏ bớt một huy hiệu nhé.', 'err'); return; }
      else ids.push(b.id);
      withBusy(sw, async () => {
        try {
          const r = await api('huyHieuTrung', { ids });
          v.trung = r.trung || []; if (hhMem) hhMem.v = v;
          toast(ids.includes(b.id) ? 'Đã trưng ở thẻ của em.' : 'Đã bỏ trưng.', 'ok');
          if (App.currentView() === my) { renderHhTab(x, my, sub); hhDetail(hhAll(v)[b.id], v, x, my, sub); const s2 = document.getElementById('hhTrungSw'); if (s2) s2.focus(); }
        } catch (err) { toast(err.message, 'err'); }
      });
    }, `[data-hh="${CSS.escape(b.id)}"]`);
  }
  /** Một lần khi mục mở (Q2): huy hiệu có sẵn từ bài cũ. */
  function hhCoSan(ds) {
    hhDlg('hhCoSanDlg', `<div class="gm-modal gm-hh-dlg" role="dialog" aria-modal="true" aria-labelledby="hhCsT">
      <div style="font-size:2.4rem" aria-hidden="true">🎁</div><h3 id="hhCsT" style="margin:6px 0 4px">Mục Huy hiệu vừa mở!</h3>
      <p style="margin:0 0 10px">Từ những bài em đã làm trước đây, em đã có sẵn <b>${xpInt(ds.length)} huy hiệu</b>.</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">${ds.slice(0, 15).map((b) => `<span title="${esc(b.ten)}">${hhMd(b, 'sm')}</span>`).join('')}${ds.length > 15 ? `<span class="muted small" style="align-self:center">+${xpInt(ds.length - 15)}</span>` : ''}</div>
      <p class="muted small" style="margin:10px 0">Huy hiệu không cộng XP và không cộng vào điểm thật.</p>
      <button class="btn btn-primary" style="width:100%" data-hhclose data-hhfocus>Xem bộ sưu tập</button></div>`);
  }

  /** Thanh thẻ "Nhân vật | Lịch | Huy hiệu" của mục Thành tích (máy chủ trước 1.24.0: Chuỗi ngày, Thử thách thay cho Lịch). */
  function nvTabsHtml(x, on) {
    const tabs = [['nhanVat', '#/thanh-tich', 'Nhân vật']], lich = lichOn(x);
    if (lich) tabs.push(['lich', '#/thanh-tich/lich', 'Lịch']); // Pha 23: thay hai thẻ Chuỗi ngày và Thử thách
    if (!lich && stOn(x)) tabs.push(['chuoi', '#/thanh-tich/chuoi', 'Chuỗi ngày']); // Pha 12
    if (!lich && tcOn() && x.tt) tabs.push(['tc', '#/thanh-tich/thu-thach', 'Thử thách']); // Pha 19
    if (hhOn()) tabs.push(['huyHieu', '#/thanh-tich/huy-hieu', 'Huy hiệu' + (hhMoiN && on !== 'huyHieu' ? ' <i class="gm-hh-dot" aria-hidden="true"></i>' : '')]); // Pha 14
    if (tabs.length < 2) return '';
    return `<div class="gm-tabs" role="tablist">${tabs.map(([k, href, ten]) =>
      `<a href="${href}" role="tab" aria-selected="${on === k}" class="${on === k ? 'on' : ''}">${ten}</a>`).join('')}</div>`;
  }
  /** Hộp nhiệm vụ hôm nay, mở từ dòng nhân vật ở trang chủ (Pha 22, C2: thay trang Nhiệm vụ). */
  function nvHop(x) {
    const nv = x && x.nv;
    if (!nvOn() || !nv || !nv.ds || !nv.ds.length) return;
    if (nvDong) nvDong();
    if (document.querySelector('.overlay')) return;
    const n = nvNgan(nv).length, k = nvDone(nv), l = nv.luat || { NV: 10, NV_DU: 15 };
    let dong;
    modal(`<div id="nvToday"><div class="nv-head"><h2 style="margin:0">Nhiệm vụ hôm nay</h2><span>${k}/${n} xong</span></div>
      <ul class="nv-list">${nv.ds.map((t) => nvRowHtml(t, { why: 1, luat: l })).join('')}</ul>
      <p class="muted small" style="margin:8px 0 0">${k === n ? 'Xong hết rồi. Mai có nhiệm vụ mới.' : `Mỗi việc +${xpInt(l.NV)} XP, xong hết thêm +${xpInt(l.NV_DU)} XP.`}</p></div>
      <div class="modal-actions nv-hop-nut">${nv.ds.some((t) => t.coDoi) ? '<button type="button" class="btn" id="nvDoiBtn">Đổi 1 nhiệm vụ</button>' : ''}${!x.nhanVat ? '<a class="btn" href="#/thanh-tich/chon">Chọn bạn đồng hành</a>' : hhMoiN > 0 && +x.xp ? '<a class="btn" href="#/thanh-tich/huy-hieu">Xem huy hiệu mới</a>' : '<a class="btn" href="#/thanh-tich">Xem Thành tích</a>'}<button class="btn" data-close>Đóng</button></div>`,
      { onOpen(md, close) { nvDong = dong = () => close(null); const b = document.getElementById('nvDoiBtn'); if (b) b.onclick = () => { close(null); nvDoiSheet(x); }; } }).then(() => {
      if (nvDong === dong) nvDong = null;
      const g = document.getElementById('gmHome');
      if (g && document.activeElement === document.body && !document.querySelector('.overlay, .nv-dim')) g.focus(); // trang chủ vừa vẽ lại nên nút đã mở hộp không còn
    });
  }
  document.addEventListener('click', (e) => { // nhãn "Huy hiệu mới" ở trang chủ luôn tới trang Huy hiệu
    if (!e.target.closest || !e.target.closest('#gmHome .badge') || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    location.hash = '#/thanh-tich/huy-hieu';
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-nvhop],[data-nvdoi]');
    if (!b || !nvX || e.ctrlKey || e.metaKey || e.target.closest('.badge, .gm-ava')) return; // nhãn "Huy hiệu mới" → trang Huy hiệu, ảnh nhân vật → Thành tích
    e.preventDefault();
    if (b.hasAttribute('data-nvdoi')) nvDoiSheet(nvX); else nvHop(nvX);
  });
  /** Bảng đổi nhiệm vụ (Q3): chọn nhiệm vụ chưa bắt đầu → việc cùng nhóm. */
  async function nvDoiSheet(x) {
    if (document.getElementById('nvSheet')) return;
    const ds = x.nv.ds.filter((t) => t.coDoi);
    let cur = ds[0], sel = null, chon = [];
    const back = document.activeElement;
    const d = document.createElement('div');
    d.className = 'nv-dim'; d.id = 'nvSheet';
    const close = () => { d.remove(); if (back && back.focus) back.focus(); };
    const load = async () => {
      d.innerHTML = `<div class="nv-sheet" role="dialog" aria-modal="true" aria-label="Đổi nhiệm vụ">${loadingHtml()}</div>`;
      try { chon = (await api('nvDoi', { ma: cur.ma })).chon || []; } catch (e) { toast(e.message, 'err'); close(); return; }
      sel = chon[0] ? chon[0].ma : null;
      draw();
    };
    const draw = () => {
      d.innerHTML = `<div class="nv-sheet" role="dialog" aria-modal="true" aria-labelledby="nvSheetT">
        ${ds.length > 1 ? `<div class="seg" role="group" aria-label="Nhiệm vụ muốn đổi" style="margin-bottom:8px">${ds.map((t) => `<button data-nvcur="${esc(t.ma)}" class="${t === cur ? 'active' : ''}" aria-pressed="${t === cur}">${NV_NHOM_TEN[t.nh]}</button>`).join('')}</div>` : ''}
        <b id="nvSheetT">Đổi nhiệm vụ "${esc(cur.chu)}"</b><div class="muted small">Chọn một việc khác cùng nhóm ${esc(NV_NHOM_TEN[cur.nh])}. Mỗi ngày đổi được 1 lần.</div>
        ${chon.length ? chon.map((c) => `<button type="button" class="nv-opt${c.ma === sel ? ' sel' : ''}" data-nvmoi="${esc(c.ma)}" aria-pressed="${c.ma === sel}"><span class="nv-ck"></span><span class="nv-tx"><b>${esc(c.chu)}</b><small>${esc(c.vs || '')}</small></span></button>`).join('')
          : '<p class="muted small">Nhóm này hôm nay không còn việc nào khác.</p>'}
        <div style="display:flex;gap:10px;margin-top:14px"><button class="btn" style="flex:1" id="nvKeep">Giữ nguyên</button><button class="btn btn-primary" style="flex:2" id="nvSwap"${sel ? '' : ' disabled'}>Đổi nhiệm vụ</button></div>
        <div class="nv-note">Chỉ đổi được nhiệm vụ chưa bắt đầu.</div></div>`;
      const f = d.querySelector('[data-nvmoi].sel') || d.querySelector('#nvKeep');
      if (f) f.focus();
    };
    d.onclick = async (e) => {
      if (e.target === d || e.target.closest('#nvKeep')) return close();
      const c = e.target.closest('[data-nvcur]');
      if (c) { cur = ds.find((t) => t.ma === c.dataset.nvcur) || cur; return load(); }
      const o = e.target.closest('[data-nvmoi]');
      if (o) { sel = o.dataset.nvmoi; return draw(); }
      const sw = e.target.closest('#nvSwap');
      if (sw && sel) {
        withBusy(sw, async () => {
          try {
            const r = await api('nvDoi', { ma: cur.ma, moi: sel });
            close();
            App.cacheDel('home'); homeInflight = null;
            toast('Đã đổi nhiệm vụ.', 'ok');
            if (!location.hash || location.hash === '#/') { App.newView(); viewHome(); }
            if (!nrOn(x)) nvHop(Object.assign({}, x, { nv: r.nv }));
          } catch (err) { toast(err.message, 'err'); }
        });
      }
    };
    // kiểm thử Pha 11 G-1: Esc ở đâu cũng đóng; Tab vòng trong bảng; không mở chồng bảng thứ hai
    const onKey = (e) => {
      if (!document.body.contains(d)) return document.removeEventListener('keydown', onKey, true);
      if (e.key === 'Escape') { e.preventDefault(); return close(); }
      if (e.key !== 'Tab') return;
      const f = Array.from(d.querySelectorAll('button:not([disabled])'));
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(d);
    load();
  }

  /* ---------- lịch sử ---------- */
  /* ---------- Kết quả (Pha 20, A4): Bài đã làm · Tiến bộ · Xếp hạng ---------- */
  function kqHead(on) {
    const tabs = [['lam', '#/lich-su', 'Bài đã làm'], ['tien', '#/thong-ke', 'Tiến bộ']];
    if (pub.showLeaderboard) tabs.push(['hang', '#/bang-xep-hang', 'Xếp hạng']);
    return `<h1>Kết quả</h1><nav class="seg kq-tab" id="kqTab" aria-label="Kết quả">${tabs.map(([k, href, ten]) => `<a class="btn${k === on ? ' active' : ''}" href="${href}"${k === on ? ' aria-current="page"' : ''}>${ten}</a>`).join('')}</nav>`;
  }
  /** "24/12/2026 08:05:09" → số so sánh được. */
  const kqLuc = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(String(s || '')); return m ? +new Date(+m[3], +m[2] - 1, +m[1], +m[4] || 0, +m[5] || 0, +m[6] || 0) : 0; };
  function kqNgay(s) {
    const t = kqLuc(s);
    if (!t) return '';
    const d = new Date(t), nay = new Date(), lui = Math.round((new Date(nay.getFullYear(), nay.getMonth(), nay.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    const p = (n) => String(n).padStart(2, '0');
    return lui === 0 ? `${p(d.getHours())}:${p(d.getMinutes())} hôm nay` : lui === 1 ? 'hôm qua' : `${p(d.getDate())}/${p(d.getMonth() + 1)}${d.getFullYear() === nay.getFullYear() ? '' : '/' + d.getFullYear()}`;
  }
  const kqRow = (r) => hangHtml({
    cls: 'kq-row', href: '#/ket-qua/' + encodeURIComponent(r.id), data: r.luyenTap ? ' data-luyen="1"' : '',
    truoc: r.giuDiem ? '<span class="diem">—</span>' : `<span class="diem ${App.scoreClass(r.diem)}">${fmtNum(r.diem)}</span>`,
    b: esc(r.tieuDe), s: [r.giuDiem ? 'Chưa tính điểm' : `Đúng ${r.soCauDung}/${r.tongCau} câu`, kqNgay(r.nopLuc), r.luyenTap ? 'luyện tập' : ''].filter(Boolean).map(esc).join(' · ')
  });
  const kqSo = (n, tb, max) => `<div class="stats ba-o"><div class="stat"><b>${n}</b><span>Đề đã làm</span></div><div class="stat"><b>${tb == null ? '—' : fmtNum(tb)}</b><span>Trung bình</span></div><div class="stat"><b>${max == null ? '—' : fmtNum(max)}</b><span>Cao nhất</span></div></div>`;
  const KQ_TRANG = 30;

  function viewHistory() {
    // Máy chủ có luyện tập: gộp bài luyện vào cùng danh sách (máy chủ 1.0.0 bỏ qua tham số loai nên chỉ gọi khi có tính năng)
    const luyen = App.has('practice');
    const load = () => Promise.all([api('myResults'), luyen ? api('myResults', { loai: 'luyen' }) : []]).then(([thi, lt]) => ({ thi, luyen: lt }));
    let hien = KQ_TRANG;
    const draw = (d) => {
      const lt = (d.luyen || []).map((r) => Object.assign({}, r, { luyenTap: true }));
      const ds = d.thi.concat(lt).map((r, i) => ({ r, i, t: kqLuc(r.nopLuc) })).sort((a, b) => (b.t - a.t) || (a.i - b.i)).map((o) => o.r);
      const dau = kqHead('lam') + (luyen ? '<i data-kq-luyen hidden></i>' : '');
      if (!ds.length) { $app.innerHTML = dau + trongHtml('Em chưa làm bài nào.'); return; }
      const diem = d.thi.filter((r) => !r.giuDiem).map((r) => +r.diem);
      $app.innerHTML = dau + (d.thi.length ? kqSo(d.thi.length, diem.length ? diem.reduce((a, b) => a + b, 0) / diem.length : null, diem.length ? Math.max(...diem) : null) + yeuSlot() : '')
        + `<div class="ds" id="kqDs">${ds.slice(0, hien).map(kqRow).join('')}</div>`
        + (ds.length > hien ? `<button type="button" class="btn btn-block" id="kqThem" style="margin-top:12px">Xem thêm ${ds.length - hien} bài</button>` : '');
      const them = document.getElementById('kqThem');
      if (them) them.onclick = () => { const cu = hien; hien = ds.length; draw(d); const moi = document.querySelectorAll('#kqDs .kq-row')[cu]; if (moi) moi.focus({ preventScroll: true }); };
      yeuFill();
    };
    return cached('ketqua', load, draw, { skeleton: () => { $app.innerHTML = kqHead('lam') + App.skeletonHtml('table'); } }).catch((e) => { $app.innerHTML = kqHead('lam') + errorBox(e); });
  }

  /* Ô "Yếu nhất" + "Ôn chương này": tính từ thống kê đề thi và cây bài luyện tập, chạy được với máy chủ đang dùng */
  const yeuSlot = () => (practiceAllowed() ? '<div class="card kq-yeu" id="kqYeu" aria-busy="true"><span class="muted small">Đang tìm chương em cần ôn…</span></div>' : '');
  const yeuTen = (s) => String(s || '').toLowerCase().replace(/^\s*(bài|chương)\s+[ivxlc\d]+\s*[.:\-–]?\s*/i, '').replace(/\s+/g, ' ').trim();
  function chuongYeu(byTopic, meta) {
    const cua = {}; // tên bài / tên chương (bỏ số) → chương trong kho luyện tập
    (meta.cay || []).forEach((x) => { cua[yeuTen(x.bai)] = x.chuong; });
    (meta.cay || []).forEach((x) => { cua[yeuTen(x.chuong)] = x.chuong; });
    const g = {};
    (byTopic || []).forEach((t) => {
      if (!t.name || t.name === 'Khác') return;
      const ch = cua[yeuTen(t.name)], k = ch || t.name;
      const o = g[k] = g[k] || { ten: k, coBai: !!ch, score: 0, max: 0, n: 0, dung: 0 };
      o.score += +t.score || 0; o.max += +t.max || 0; o.n += +t.count || 0; o.dung += +t.correct || 0;
    });
    const ds = Object.keys(g).map((k) => g[k]).filter((o) => o.n >= 3 && o.max > 0 && o.score / o.max < 0.8).sort((a, b) => a.score / a.max - b.score / b.max);
    const o = ds[0];
    return o ? Object.assign(o, { bai: o.coBai ? meta.cay.filter((x) => x.chuong === o.ten).map((x) => x.bai) : [] }) : null;
  }
  async function yeuFill() {
    if (!document.getElementById('kqYeu')) return;
    const my = App.currentView();
    const lay = async (key, act) => { const c = App.cacheGet(key); if (c) return c.d; const tok = App.cacheToken(); const v = await api(act); App.cacheSet(key, v, tok); return v; };
    let o = null, meta = null;
    try { const [s, m] = await Promise.all([lay('stats', 'myStats'), lay('practice', 'practiceMeta')]); meta = m; o = chuongYeu(s.byTopic, m); } catch (e) { /* không có thì thôi, không chặn trang */ }
    const el = document.getElementById('kqYeu');
    if (App.currentView() !== my || !el) return;
    if (!o) { el.remove(); return; }
    el.removeAttribute('aria-busy');
    el.innerHTML = `<div class="g"><b>Yếu nhất: ${esc(o.ten)}</b><div class="muted small">Đúng ${o.dung}/${o.n} câu đã làm</div></div>${o.bai.length ? '<button type="button" class="btn btn-primary" id="kqOn">Ôn chương này</button>' : '<a class="btn" href="#/luyen-tap">Luyện thêm</a>'}`;
    const b = document.getElementById('kqOn');
    if (b) b.onclick = () => {
      const c = meta.nhanh || {}, so = { TN: +c.TN || 0, DS: +c.DS || 0, TL: +c.TL || 0 };
      startPractice(b, { kieu: 'TU_TAO', bai: o.bai, so: so.TN + so.DS + so.TL >= 5 ? so : { TN: 7, DS: 1, TL: 2 }, phut: Math.max(5, +c.phut || 10) });
    };
  }

  /* ---------- luyện tập (Pha 4) ---------- */
  function practiceOffHtml() {
    return `<h1>Luyện tập</h1><div class="card empty" id="practiceOff">Mục Luyện tập hiện chưa mở. Khi giáo viên bật, em sẽ tự tạo được đề luyện ở đây.
      <div style="margin-top:10px"><a class="btn" href="#/">← Trang chủ</a></div></div>`;
  }

  /** #/luyen-tap/nhanh, #/luyen-tap/tu-tao: cuộn tới đúng khối và đặt con trỏ vào đó. */
  function ptToi(arg) {
    const el = document.getElementById({ nhanh: 'ptNhanhCard', 'tu-tao': 'ptBuilder' }[arg]);
    if (!el || el.dataset.toi) return;
    el.dataset.toi = '1';
    el.scrollIntoView({ block: 'center' });
    const f = el.querySelector('select, summary');
    if (f) f.focus({ preventScroll: true });
  }

  function viewPractice(arg) {
    const pending = baiDo();
    if (arg === 'lam') {
      if (pending && pending.practice) return runExam(pending);
      location.hash = '#/luyen-tap';
      return;
    }
    if (!App.has('practice')) { $app.innerHTML = practiceOffHtml(); return; }
    return cached('practice', () => api('practiceMeta'), (m) => { renderPractice(m, arg); ptToi(arg); }, { skeleton: () => { $app.innerHTML = App.skeletonHtml('cards'); } })
      .catch((e) => {
        if (e.unsupported || /tắt luyện tập/.test(e.message)) {
          App.cacheDel('practice');
          $app.innerHTML = practiceOffHtml();
          refreshPub();
          return;
        }
        $app.innerHTML = errorBox(e);
      });
  }

  /**
   * Khối "Sửa câu sai" (Pha 20, B1). sc = suaCau của máy chủ { san, cho, mai, tuongTu }; máy chủ cũ không có thì dùng soCauSai (số câu làm lại được ngay).
   * Trả { so, mo, nut, body }; nut = '' khi chưa có câu nào làm được.
   */
  function suaCauView(sc, soCauSai) {
    if (!sc) {
      const n = +soCauSai || 0;
      return n ? { so: n, mo: `Làm lại ${n} câu em từng sai.`, nut: `Sửa ${n} câu`, body: { kieu: 'CAU_SAI' } }
        : { so: 0, mo: 'Chưa có câu sai nào làm lại được ngay. Em làm một đề nhanh trước nhé.', nut: '', body: null };
    }
    const san = +sc.san || 0, cho = +sc.cho || 0, body = { kieu: 'KHAC_PHUC', mau: 'SUA_CAU' }, k = Math.min(5, san);
    const doi = cho ? ` ${cho} câu ${san ? 'khác ' : ''}đang chờ đề đóng mới làm lại được.` : '';
    if (san) return { so: san, mo: `Làm lại ${k} câu em từng sai${k < 5 && sc.tuongTu ? ' và vài câu tương tự' : ''}, khoảng 7 phút.${doi}`, nut: `Sửa ${k} câu`, body };
    if (sc.tuongTu) return { so: 0, mo: `Luyện 5 câu tương tự câu em từng sai, khoảng 7 phút.${doi}`, nut: 'Luyện câu tương tự', body };
    if (sc.mai && cho) return { so: 0, mo: `${doi.trim()} Còn ${+sc.mai} câu em đã sửa đúng, mai làm lại lần nữa là nhớ hẳn.`, nut: '', body: null };
    if (sc.mai) return { so: 0, mo: `Hôm nay em sửa xong rồi. Mai làm lại ${+sc.mai} câu lần nữa là nhớ hẳn.`, nut: '', body: null };
    return { so: 0, mo: cho ? `${doi.trim()} Em làm một đề nhanh trước nhé.` : 'Chưa có câu sai nào cần sửa. Em làm một đề nhanh trước nhé.', nut: '', body: null };
  }
  /** "Sửa câu sai" bấm từ trang chủ (chỉ khi máy chủ báo có câu làm được). */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-suacau]');
    if (!b) return;
    e.preventDefault();
    if (b.getAttribute('aria-busy')) return; // thẻ <a> không khóa được bằng disabled: chặn chạm hai lần
    b.setAttribute('aria-busy', 'true');
    startPractice(b, { kieu: 'KHAC_PHUC', mau: 'SUA_CAU' }).finally(() => b.removeAttribute('aria-busy'));
  });

  function renderPractice(m, arg) {
    const pending = baiDo(), busy = !!pending;
    const sum = (d) => d.TN + d.DS + d.TL;
    const byCh = {};
    const chOrder = [];
    m.cay.forEach((x) => { if (!byCh[x.chuong]) { byCh[x.chuong] = []; chOrder.push(x.chuong); } byCh[x.chuong].push(x); });
    const sel = new Set(store.get('ld_pt_bai', []));
    const so = Object.assign({ TN: 10, DS: 2, TL: 3, phut: 30 }, store.get('ld_pt_so', {}));
    const n = m.nhanh;
    const total = m.cay.reduce((s, x) => s + sum(x.dem), 0);
    const sua = suaCauView(m.suaCau, m.soCauSai);
    const cu = document.getElementById('ptBuilder'), moSan = cu ? cu.open : arg === 'tu-tao'; // dữ liệu mới về thì giữ khối em đang mở
    let h = '<h1>Luyện tập</h1><p class="muted" style="margin-top:-6px">Nộp là có lời giải ngay. Không tính xếp hạng.</p>';
    if (busy) h += `<div class="notice warn" style="margin-bottom:16px"><b>${hetGio(pending) ? `Bài "${esc(pending.exam.tieuDe)}" đã hết giờ mà chưa nộp.` : `Em đang làm dở "${esc(pending.exam.tieuDe)}".`}</b> <a href="${resumeHref(pending)}">${hetGio(pending) ? 'Nộp bài đó' : 'Tiếp tục làm bài'} →</a> ${boBaiNut(pending)}</div>`;
    if (!total && !sua.nut) {
      $app.innerHTML = h + `<div class="card empty" id="ptEmpty"><p>Thầy chưa đưa câu nào vào luyện tập cho khối lớp của em.</p><a class="btn btn-primary" href="#/">Xem đề đang mở</a></div>`;
      return;
    }
    const nho = store.get('ld_pt_nhanh', '');
    const opt = (x) => `<option value="${esc(x.bai)}"${x.bai === nho ? ' selected' : ''}>${esc(x.bai)} (${sum(x.dem)} câu)</option>`;
    h += `<div class="card de-chinh" id="ptSuaCard"><h2>🔧 Sửa câu sai${sua.so ? ` (${sua.so})` : ''}</h2><div class="muted small" id="ptSuaMo">${esc(sua.mo)}</div>
        ${sua.nut ? `<button class="btn btn-primary" id="ptSua" ${busy ? 'disabled' : ''}>${esc(sua.nut)}</button>` : ''}</div>`;
    if (total) {
      h += `<div class="card de-chinh" id="ptNhanhCard"><h2>⚡ Đề nhanh ${n.phut} phút</h2><div class="muted small">${n.TN + n.DS + n.TL} câu của một bài.</div>
        <select id="ptQuickBai" aria-label="Chọn bài cho đề nhanh">${chOrder.map((c) => `<optgroup label="${esc(c)}">${byCh[c].map(opt).join('')}</optgroup>`).join('')}</select>
        <button class="btn${sua.nut ? '' : ' btn-primary'}" id="ptQuick" ${busy ? 'disabled' : ''}>Làm đề nhanh</button></div>`;
      const chk = (cls, val, label, on, extra) => `<label class="chk"><input type="checkbox" class="${cls}" value="${esc(val)}" ${extra || ''} ${on ? 'checked' : ''}> ${label}</label>`;
      h += `<details class="card tu-tao" id="ptBuilder"${moSan ? ' open' : ''}><summary><span class="g"><b>✍️ Tự tạo đề</b><small>Tự chọn bài, số câu và thời gian</small></span><span class="mt" aria-hidden="true">›</span></summary>
      <div class="bank-tree practice-tree" id="ptTree">${chOrder.map((c, ci) => {
        const bais = byCh[c];
        const all = bais.every((x) => sel.has(x.bai));
        return `<details ${bais.some((x) => sel.has(x.bai)) || ci === 0 ? 'open' : ''}><summary>${chk('pt-ch', c, `<b>${esc(c)}</b> <span class="muted">(${bais.reduce((s, x) => s + sum(x.dem), 0)} câu)</span>`, all, `data-ci="${ci}"`)}</summary>
          ${bais.map((x) => `<div class="bai">${chk('pt-bai', x.bai, `${esc(x.bai)} <span class="muted">(${sum(x.dem)} câu)</span>`, sel.has(x.bai), `data-ci="${ci}"`)}</div>`).join('')}</details>`;
      }).join('')}</div>
      <div class="row practice-so" style="margin-top:12px">
        <label class="small">Phần I <input class="so" type="number" min="0" max="40" id="ptTN" value="${so.TN}"></label>
        <label class="small">Phần II <input class="so" type="number" min="0" max="40" id="ptDS" value="${so.DS}"></label>
        <label class="small">Phần III <input class="so" type="number" min="0" max="40" id="ptTL" value="${so.TL}"></label>
        <label class="small">Thời gian <input class="so" type="number" min="5" max="90" id="ptPhut" value="${so.phut}"> phút</label></div>
      <div class="muted small" id="ptSum" style="margin-top:8px;margin-bottom:8px"></div>
      <button class="btn btn-primary" id="ptStart" ${busy ? 'disabled' : ''}>Tạo đề và bắt đầu</button></details>`;
    }
    $app.innerHTML = h;
    const w = document.getElementById('ptSua');
    if (w) w.onclick = () => startPractice(w, Object.assign({}, sua.body), { noGoal: true });
    if (!total) return;

    const chosen = () => [...document.querySelectorAll('.pt-bai:checked')].map((x) => x.value);
    const readSo = () => ({ TN: +document.getElementById('ptTN').value || 0, DS: +document.getElementById('ptDS').value || 0, TL: +document.getElementById('ptTL').value || 0, phut: +document.getElementById('ptPhut').value || 0 });
    const drawSum = () => {
      const bs = new Set(chosen());
      const have = { TN: 0, DS: 0, TL: 0 };
      m.cay.forEach((x) => { if (bs.has(x.bai)) ['TN', 'DS', 'TL'].forEach((k) => { have[k] += x.dem[k]; }); });
      const s = readSo();
      store.set('ld_pt_bai', [...bs]); store.set('ld_pt_so', s);
      document.getElementById('ptSum').innerHTML = bs.size
        ? `Đã chọn ${bs.size} bài, có sẵn Phần I ${have.TN} · Phần II ${have.DS} · Phần III ${have.TL} câu. Đề: <b>${s.TN + s.DS + s.TL}</b> câu, ${s.phut} phút.`
        : 'Em chưa chọn bài nào.';
    };
    const tree = document.getElementById('ptTree');
    tree.addEventListener('change', (e) => {
      const t = e.target;
      if (t.classList.contains('pt-ch')) tree.querySelectorAll(`.pt-bai[data-ci="${t.dataset.ci}"]`).forEach((b) => { b.checked = t.checked; });
      else if (t.classList.contains('pt-bai')) {
        const ch = tree.querySelector(`.pt-ch[data-ci="${t.dataset.ci}"]`);
        if (ch) ch.checked = [...tree.querySelectorAll(`.pt-bai[data-ci="${t.dataset.ci}"]`)].every((b) => b.checked);
      }
      drawSum();
    });
    // bấm vào ô chọn chương không đóng/mở cây
    tree.querySelectorAll('summary .chk').forEach((l) => l.addEventListener('click', (e) => e.stopPropagation()));
    document.querySelectorAll('.practice-so input').forEach((i) => { i.oninput = drawSum; });
    drawSum();
    document.getElementById('ptStart').onclick = (e) => {
      const bai = chosen();
      const s = readSo();
      const t = s.TN + s.DS + s.TL;
      if (!bai.length) return toast('Hãy chọn ít nhất một bài', 'err');
      if (t < 5 || t > 40) return toast('Tổng số câu phải từ 5 đến 40', 'err');
      if (s.phut < 5 || s.phut > 90) return toast('Thời gian từ 5 đến 90 phút', 'err');
      startPractice(e.currentTarget, { kieu: 'TU_TAO', bai, so: { TN: s.TN, DS: s.DS, TL: s.TL }, phut: s.phut });
    };
    const q = document.getElementById('ptQuick');
    q.onclick = () => { const bai = document.getElementById('ptQuickBai').value; store.set('ld_pt_nhanh', bai); startPractice(q, { kieu: 'NHANH', bai: [bai] }); };
  }

  /** Hỏi mục tiêu điểm (có "Bỏ qua") rồi gọi practiceStart và vào làm bài. */
  async function startPractice(btn, body, opt) {
    opt = opt || {}; // Pha 18: { action: 'thiThuStart', noGoal: true }
    // Nút "Sửa câu sai" (ON_NHANH: tên cũ của mẫu này) vào làm ngay: chỉ 5 câu, không hỏi mục tiêu (thầy chốt 24/12/2026)
    if (/^(SUA_CAU|ON_NHANH)$/.test(body.mau)) opt.noGoal = true;
    if (vuongBaiDo()) return;
    if (App.has('goal') && !opt.noGoal) {
      const g = await goalDialog();
      if (g === null) return; // Hủy
      if (g !== 'skip') body.mucTieu = g;
    }
    return withBusy(btn, async () => {
      try {
        const s = await api(opt.action || 'practiceStart', body);
        const offset = s.serverNow - Date.now();
        const att = {
          attemptToken: s.attemptToken, exam: s.exam, questions: s.questions, studentId: user.id, mucTieu: s.mucTieu, practice: true, kieu: s.kieu,
          thongBao: s.thongBao || [], endAt: s.startedAt + s.durationSec * 1000 - offset, durationSec: s.durationSec, answers: {}, flags: {}
        };
        if (opt.dau) att.nrDau = 1; // lượt đầu đề thi thử: hộp Nộp bài báo trước nếu bài sẽ chưa tính
        store.set(ATTEMPT_KEY, att);
        if (location.hash !== '#/luyen-tap/lam') history.replaceState(null, '', '#/luyen-tap/lam');
        runExam(att);
      } catch (err) {
        if (err.unsupported || /tắt luyện tập/.test(err.message)) { App.cacheDel('practice'); refreshPub(); }
        if (opt.action) App.cacheDel('nuocRut');
        // Pha 20 (B1): không dựng được đề từ câu sai → luôn có việc khác để làm, không chỉ một dòng báo tự tắt
        if (/^(KHAC_PHUC|CAU_SAI)$/.test(body.kieu) && /Chưa dựng được đề|Chưa đủ câu|chưa có câu sai/i.test(err.message)) {
          App.cacheDel('practice', 'notebook');
          const v = await modal(`<h2>Chưa đủ câu để ôn</h2><p>Em làm một đề nhanh trước nhé.</p><div class="modal-actions"><button class="btn" data-close="">Đóng</button><button class="btn btn-primary" data-close="nhanh" id="cutNhanh">Làm đề nhanh</button></div>`);
          if (v === 'nhanh') { if (location.hash === QUICK_HREF) route(); else location.hash = QUICK_HREF; }
          return;
        }
        toast(err.message, 'err');
      }
    });
  }

  function goalDialog() {
    return modal(`<h2>🎯 Mục tiêu điểm lần này</h2>
      <p class="muted small">Đặt mục tiêu giúp em biết mình tiến bộ đến đâu. Có thể bỏ qua.</p>
      <div class="row"><input id="ptGoal" class="goal-input" inputmode="decimal" autocomplete="off" placeholder="VD: 8"><span class="muted">/ 10 điểm</span></div>
      <div class="chips" style="margin-top:8px">${['5', '6,5', '8', '9', '10'].map((v) => `<button type="button" class="chip goal-chip" data-goal="${v}">${v}</button>`).join('')}</div>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn" data-close="skip" id="ptGoalSkip">Bỏ qua</button>
        <button class="btn btn-primary" id="ptGoalOk">Bắt đầu</button></div>`, {
      onOpen(mm, close) {
        const inp = mm.querySelector('#ptGoal');
        const mark = () => mm.querySelectorAll('[data-goal]').forEach((c) => c.classList.toggle('sel', c.dataset.goal === inp.value));
        inp.oninput = () => { inp.value = inp.value.replace(/[^0-9,.]/g, ''); mark(); };
        mm.querySelectorAll('[data-goal]').forEach((c) => { c.onclick = () => { inp.value = c.dataset.goal; mark(); }; });
        inp.focus();
        const go = () => {
          if (!inp.value.trim()) return close('skip');
          const g = parseFloat(inp.value.replace(',', '.'));
          if (isNaN(g) || g <= 0 || g > 10) { toast('Mục tiêu là số từ 0 đến 10, ví dụ 7 hoặc 8,5', 'err'); inp.focus(); return; }
          close(g);
        };
        mm.querySelector('#ptGoalOk').onclick = go;
        inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
      }
    }).then((v) => (v === '' || v == null ? null : v));
  }

  /* ---------- tiến bộ (thống kê) ---------- */
  /** Nút tới đề thi em làm được ngay (theo trang chủ đã lưu); không có thì đề nhanh. Tiến bộ và Xếp hạng chỉ tính đề thi. */
  function open1Nut() {
    const c = App.cacheGet('home'), e = c && c.d && (c.d.exams || []).filter((x) => x.open && x.canStart).sort(xepDe)[0];
    return e ? `<a class="btn btn-primary" data-lamde href="#/lam-bai/${encodeURIComponent(e.id)}">Làm đề: ${esc(e.tieuDe)}</a>` : '';
  }
  function viewStats() {
    return cached('stats', () => api('myStats'), renderStats, { skeleton: () => { $app.innerHTML = kqHead('tien') + App.skeletonHtml('stats'); } })
      .catch((e) => { $app.innerHTML = kqHead('tien') + errorBox(e); });
  }

  function renderStats(s) {
    {
      if (!s.count) { $app.innerHTML = kqHead('tien') + trongHtml('Làm một đề thi là em thấy mình tiến bộ ở đâu.', open1Nut()); return; }
      $app.innerHTML = `${kqHead('tien')}${kqSo(s.count, s.avg, s.best)}${yeuSlot()}
        <div class="card"><h2>Nhận xét chung</h2><ul class="fb-list">${s.advice.map((a) => `<li class="fb-tip"><span class="ic">➜</span><span>${esc(a)}</span></li>`).join('')}</ul></div>
        <div class="card"><h2>Điểm qua các lần làm bài</h2><div class="chart-box"><canvas id="chTimeline" aria-label="Biểu đồ điểm theo thời gian"></canvas></div></div>
        <div class="grid grid-2 section-gap"><div class="card"><h3>Tỉ lệ điểm theo chủ đề</h3>${App.barsHtml(s.byTopic)}</div>
          <div class="card"><h3>Theo mức độ</h3>${App.barsHtml(s.byLevel)}<div style="height:14px"></div><h3>Theo dạng câu</h3>${App.barsHtml(s.byType)}</div></div>`;
      yeuFill();
      const primary = App.cssVar('--primary');
      App.chart('chTimeline', {
        type: 'line',
        data: {
          labels: s.timeline.map((t, i) => 'Lần ' + (i + 1)),
          datasets: [{ label: 'Điểm', data: s.timeline.map((t) => t.diem), borderColor: primary, backgroundColor: primary, tension: 0.25, pointRadius: 4 },
            { label: 'Mục tiêu', data: s.timeline.map((t) => t.mucTieu), borderColor: App.cssVar('--accent'), backgroundColor: App.cssVar('--accent'), borderDash: [6, 4], pointStyle: 'rectRot', pointRadius: 4, spanGaps: true, tension: 0 }]
        },
        options: {
          maintainAspectRatio: false, scales: { y: { min: 0, max: 10, ticks: { stepSize: 2 } } },
          plugins: { legend: { display: s.timeline.some((t) => t.mucTieu != null) }, tooltip: { callbacks: { title: (it) => s.timeline[it[0].dataIndex].tieuDe, afterTitle: (it) => s.timeline[it[0].dataIndex].nopLuc } } }
        }
      });
    }
  }

  /* ---------- Pha 15: loại đề, biệt danh, xếp hạng — docs/spec/pha-15-loai-de-biet-danh.md, mẫu docs/spec/mau/pha-15.html ---------- */
  const LD = { KIEM_TRA: ['kt', '📋', 'Kiểm tra'], THI_DUA: ['td', '🏆', 'Thi đua'], LUYEN_TAP: ['lt', '📝', 'Luyện tập'] };
  /** Máy chủ có Pha 15 (loại đề + biệt danh). Máy chủ cũ: không nhãn, xếp hạng kiểu cũ. */
  const ldOn = () => App.has('loaiDe');
  const ldPill = (k) => (ldOn() && LD[k] ? `<span class="gm-ld-loai ${LD[k][0]}">${LD[k][1]} ${LD[k][2]}</span>` : '');
  const ldNgay = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().slice(0, 2).join('/') : '');
  /** Giờ đóng đề gọn: "21:00 18/12". */
  const ldGio = (v) => {
    const d = App.docGio(v);
    if (!d) return esc(App.fmtDateIso(v));
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}`;
  };
  let ldBdMem = null; // { uid, v } biệt danh vừa tải

  async function ldBdGet(force) {
    if (!force && ldBdMem && ldBdMem.uid === user.id) return ldBdMem.v;
    const v = await api('bietDanhCuaEm');
    ldBdMem = { uid: user.id, v };
    return v;
  }

  /** Trang giới thiệu đề: một dòng nói bảng xếp hạng của loại đề này hiện gì. */
  function ldNoteHtml(e) {
    if (!ldOn() || !LD[e.loaiDe] || !pub.showLeaderboard) return '';
    if (e.loaiDe === 'KIEM_TRA') {
      const mo = App.docGio(e.ketThuc) ? new Date(App.docGio(e.ketThuc).getTime() + ((+e.thoiGian || 0) + 2) * 60000) : null;
      return `<div class="gm-ld-note" id="ldNote"><span class="f" aria-hidden="true">📋</span><div><b>Đề kiểm tra.</b> Bảng xếp hạng hiện <b>tên thật</b>, 10 bạn đầu${mo ? `, mở lúc <b>${ldGio(mo)}</b>` : ''}.</div></div>`;
    }
    const td = e.loaiDe === 'THI_DUA';
    return `<div class="gm-ld-note" id="ldNote"><span class="f" aria-hidden="true">${td ? '🏆' : '📝'}</span><div><b>${td ? 'Đề thi đua.' : 'Đề luyện tập.'}</b> Bảng xếp hạng chỉ hiện biệt danh <b id="ldNoteTen">của em</b>. <a href="#" id="ldNoteDoi">Đổi biệt danh</a></div></div>`;
  }
  function ldIntroWire(e) {
    const a = document.getElementById('ldNoteDoi');
    if (!a) return;
    const my = App.currentView();
    a.onclick = (ev) => { ev.preventDefault(); ldBdDlg(paint); };
    function paint(v) {
      const t = document.getElementById('ldNoteTen'); if (t && v) t.textContent = v.ten;
      if (v) a.textContent = v.daChon || v.khoa ? 'Đổi biệt danh' : 'Tự chọn biệt danh khác';
    }
    // Hộp chọn biệt danh không tự bật ở đâu cả: em dùng tên máy đặt sẵn, muốn đổi thì bấm
    ldBdGet().then((v) => { if (App.currentView() === my) paint(v); }).catch(() => {});
  }
  /** Hộp chọn / đổi biệt danh. done(v) gọi sau khi lưu. */
  async function ldBdDlg(done) {
    let v;
    try { v = await ldBdGet(true); } catch (err) { toast(err.message, 'err'); return; }
    let goiY = (v.goiY || []).slice();
    let sel = v.daChon ? '' : v.ten;
    const chips = () => (v.daChon ? [] : [v.ten]).concat(goiY);
    const nut = () => { const t = (document.getElementById('ldBdIn') || {}).value; const x = (t || '').trim() || sel; return x ? `Dùng “${esc(x)}”` : 'Chọn một biệt danh'; };
    const body = () => {
      if (v.khoa) return `<div class="gm-ld-note"><span class="f" aria-hidden="true">🔒</span><div>Thầy đã khóa biệt danh <b>${esc(v.ten)}</b> của em. Muốn đổi thì em nhắn thầy nhé.</div></div>`;
      if (v.doiTu) return `<div class="gm-ld-note"><span class="f" aria-hidden="true">🗓️</span><div>Em đang dùng <b>${esc(v.ten)}</b>. Mỗi tuần đổi được 1 lần, em đổi lại được từ <b>thứ Hai ${esc(ldNgay(v.doiTu))}</b>.</div></div>`;
      return `<div class="gm-ld-goi" id="ldBdGoi" role="group" aria-label="Gợi ý biệt danh">${chips().map((t, i) =>
          `<button type="button" class="${t === sel ? 'on' : ''}" aria-pressed="${t === sel}" data-ldten="${esc(t)}"${i === 0 ? ' data-hhfocus' : ''}>${esc(t)}</button>`).join('')}
          <button type="button" id="ldBdLai">🎲 Gợi ý khác</button></div>
        <label class="small" for="ldBdIn">Hoặc tự đặt (3–20 ký tự)</label>
        <input id="ldBdIn" maxlength="20" autocomplete="off" placeholder="VD: Mèo Lượng Tử" style="width:100%;margin:4px 0 6px">
        <div class="muted small">Không dùng từ tục, tên thật của bạn khác hay số điện thoại. ${v.daChon ? 'Đổi được 1 lần mỗi tuần.' : 'Lần chọn này không tính lượt đổi; sau đó đổi được 1 lần mỗi tuần.'} Thầy xem và sửa được.</div>
        <div class="gm-ld-err" id="ldBdErr" role="alert"></div>
        <button class="btn btn-primary" style="width:100%;margin-top:12px" id="ldBdOk">${nut()}</button>`;
    };
    const { d, close } = hhDlg('ldBdDlg', `<div class="gm-modal gm-ld-dlg" role="dialog" aria-modal="true" aria-labelledby="ldBdT">
      <button type="button" class="gm-ld-x" data-hhclose aria-label="Đóng">×</button>
      <h3 id="ldBdT" style="margin:0 0 4px">${v.daChon ? 'Đổi biệt danh' : 'Chọn biệt danh của em'}</h3>
      <div class="muted small">Biệt danh hiện ở bảng xếp hạng đề Thi đua${xhXpOn() ? ', đề Luyện tập và XP tuần' : ' và đề Luyện tập'}. Bạn khác không biết đó là em.</div>
      <div id="ldBdBody">${body()}</div>
      <button type="button" class="btn" style="width:100%;margin-top:8px" data-hhclose>${v.khoa || v.doiTu ? 'Đóng' : 'Để sau'}</button></div>`, async (e) => {
      const c = e.target.closest('[data-ldten]');
      if (c) { sel = c.dataset.ldten; const inp = document.getElementById('ldBdIn'); if (inp) inp.value = ''; paint(); d.querySelector(`[data-ldten="${CSS.escape(sel)}"]`).focus(); return; }
      if (e.target.closest('#ldBdLai')) {
        try { const n = await api('bietDanhCuaEm'); goiY = n.goiY || []; if (sel !== v.ten) sel = ''; paint(); const b = d.querySelector('#ldBdLai'); if (b) b.focus(); } catch (err) { toast(err.message, 'err'); }
        return;
      }
      const ok = e.target.closest('#ldBdOk');
      if (!ok) return;
      const inp = document.getElementById('ldBdIn');
      const ten = ((inp && inp.value) || '').trim().replace(/\s+/g, ' ') || sel;
      const er = document.getElementById('ldBdErr');
      if (!ten) { er.textContent = 'Em chọn một gợi ý hoặc tự gõ biệt danh.'; return; }
      if (ten.length < 3 || ten.length > 20) { er.textContent = 'Biệt danh dài 3–20 ký tự.'; if (inp) inp.focus(); return; }
      await withBusy(ok, async () => {
        try {
          const r = await api('bietDanhLuu', { ten });
          ldBdMem = { uid: user.id, v: Object.assign({}, v, { ten: r.ten, daChon: true, doiTu: r.doiTu || '' }) };
          close();
          toast(`Đã lưu biệt danh “${r.ten}”.`, 'ok');
          if (done) done(ldBdMem.v);
        } catch (err) { er.textContent = err.message; if (inp) inp.focus(); }
      });
    });
    function paint() {
      const g = d.querySelector('#ldBdGoi'); if (!g) return;
      const inp = d.querySelector('#ldBdIn'), val = inp.value;
      d.querySelector('#ldBdBody').innerHTML = body();
      const inp2 = d.querySelector('#ldBdIn'); inp2.value = val; wireIn();
    }
    function wireIn() {
      const inp = d.querySelector('#ldBdIn'); if (!inp) return;
      inp.oninput = () => {
        if (inp.value.trim() && sel) { sel = ''; d.querySelectorAll('[data-ldten]').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); }
        d.querySelector('#ldBdOk').innerHTML = nut(); d.querySelector('#ldBdErr').textContent = '';
      };
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); d.querySelector('#ldBdOk').click(); } };
    }
    wireIn();
  }

  /** Thành tích → Nhân vật: dòng biệt danh + nút Đổi. */
  function ldBdRow(my) {
    if (!ldOn()) return;
    const box = document.getElementById('ldBdRow');
    if (!box) return;
    const paint = (v) => {
      if (App.currentView() !== my || !box.isConnected) return;
      const sub = v.khoa ? 'Thầy đã khóa biệt danh này.' : v.doiTu ? `Đổi lần tới từ thứ Hai ${esc(ldNgay(v.doiTu))}.` : v.daChon ? 'Mỗi tuần đổi được 1 lần.' : 'Máy đặt sẵn, em đổi được.';
      box.innerHTML = `<div style="flex:1;min-width:0"><b>Biệt danh: <span id="ldBdTen">${esc(v.ten)}</span></b>
        <div class="muted small">Hiện ở xếp hạng đề Thi đua${xhXpOn() ? ', Luyện tập và XP tuần' : ' và Luyện tập'}. ${sub}</div></div>
        ${v.khoa ? '' : '<button class="btn btn-sm" id="ldBdDoi">Đổi</button>'}`;
      box.classList.remove('hidden');
      const b = document.getElementById('ldBdDoi');
      if (b) b.onclick = () => ldBdDlg(paint);
    };
    ldBdGet(true).then(paint).catch(() => {});
  }

  /* ---------- bảng xếp hạng ---------- */
  /** XP tuần có cho học sinh không (máy chủ bật CHO_XH_XP_TUAN và Thành tích). */
  const xhXpOn = () => ldOn() && xpOn() && !!(pub && pub.xhXpTuan);
  async function viewBoard(arg) {
    if (!pub.showLeaderboard) { $app.innerHTML = kqHead('') + trongHtml('Mục Xếp hạng đang tắt.'); return; }
    if (!store.get('ld_pub', null)) { // chưa biết máy chủ có Pha 15 chưa: hỏi cấu hình trước khi chọn kiểu bảng
      const my = App.currentView();
      $app.innerHTML = App.skeletonHtml('table');
      await refreshPub();
      if (App.currentView() !== my) return;
    }
    if (!ldOn()) return viewBoardCu(arg);
    if (arg === 'xp-tuan') return xhXpOn() ? viewXpTuan() : (location.hash = '#/bang-xep-hang');
    const examId = arg || store.get('ld_xh_de', '') || '';
    return cached('xh15_' + examId, () => api('leaderboard', { examId }),
      (d) => renderBoard15(d, examId), { skeleton: () => { $app.innerHTML = App.skeletonHtml('table'); } })
      .catch((e) => {
        // đề đã nhớ không còn (đã xóa / không còn dành cho lớp em): quay về chọn đề
        if (examId && !arg && /Không tìm thấy đề/.test(e.message)) { store.set('ld_xh_de', ''); return viewBoard(''); }
        $app.innerHTML = errorBox(e);
      });
  }
  const xhSeg = (on) => (xhXpOn() ? `<nav class="gm-ld-seg" aria-label="Kiểu xếp hạng" id="xhSeg">
      <a href="#/bang-xep-hang" class="${on === 'de' ? 'on' : ''}" ${on === 'de' ? 'aria-current="page"' : ''}>Theo đề</a>
      <a href="#/bang-xep-hang/xp-tuan" class="${on === 'xp' ? 'on' : ''}" ${on === 'xp' ? 'aria-current="page"' : ''}>XP tuần</a></nav>` : '');
  /** Danh sách hạng: 10 bạn đầu, "⋯", dòng của em (nếu ngoài 10). */
  function xhList(d, line) {
    const li = (r) => {
      const x = line(r);
      return `<li class="${r.laToi ? 'me' : ''}"><span class="h">${medal(r.hang)}</span>${x.ava != null ? (x.ava ? theNut({ ten: r.bietDanh, nhanVat: r.nhanVat, cap: r.cap, nen: r.nen, vang: r.vang, toi: r.laToi, bang: 1 }, `<span class="ava${tdVang(r)}">${x.ava}</span>`) : '<span class="ava"></span>') : ''}
        <span class="t">${x.t}${r.laToi ? ' <small>(em)</small>' : ''}${x.s ? `<span>${x.s}</span>` : ''}</span><span class="n">${x.n}</span></li>`;
    };
    return `<ol class="gm-ld-rank" id="xhList">${d.rows.map(li).join('')}${d.ngoai && d.me ? '<li class="gm-ld-gap" aria-hidden="true">⋯</li>' + li(d.me) : ''}</ol>`;
  }
  /** Nút làm đúng đề đang xem bảng (khi em còn làm được), không thì đề nhanh. */
  function xhLam(id) {
    const c = App.cacheGet('home'), e = c && c.d && (c.d.exams || []).find((x) => x.id === id && x.canStart);
    return e ? `<a class="btn btn-primary" data-lamde href="#/lam-bai/${encodeURIComponent(id)}">Làm đề này</a>` : lamDeNut();
  }
  const xhAva = (r) => (r.nhanVat && NV ? NV.img(r.nhanVat, r.cap || 1, 34, '') : r.nhanVat === undefined ? null : '');
  function renderBoard15(d, examId) {
    if (d.chonDe) {
      if (!d.exams.length) { $app.innerHTML = kqHead('hang') + xhSeg('de') + trongHtml('Chưa có đề nào để xếp hạng.'); return; }
      const id = d.exams[d.exams.length - 1].id; // đề mới nhất
      history.replaceState(null, '', '#/bang-xep-hang/' + encodeURIComponent(id));
      App.newView(); return viewBoard(id);
    }
    store.set('ld_xh_de', examId);
    const loai = LD[d.loaiDe] ? d.loaiDe : 'KIEM_TRA', kt = loai === 'KIEM_TRA';
    const opt = d.exams.map((e) => `<option value="${esc(e.id)}" ${e.id === examId ? 'selected' : ''}>${(LD[e.loaiDe] || LD.KIEM_TRA)[1]} ${esc(e.tieuDe)}</option>`).join('');
    let mo = kt ? 'Đề kiểm tra · tên thật · 10 bạn đầu và vị trí của em' : (loai === 'THI_DUA' ? 'Đề thi đua · biệt danh · tính lượt làm đầu tiên' : 'Đề luyện tập · biệt danh') + ' · 10 bạn đầu và vị trí của em';
    if (!d.choDong && d.total) mo += ` · ${d.total} bạn đã làm`;
    let body;
    if (d.choDong) {
      body = `<div class="gm-ld-note" id="xhCho"><span class="f" aria-hidden="true">⏳</span><div>Bảng xếp hạng đề này hiện lúc <b>${ldGio(d.choDong)}</b>, sau giờ đóng đề và thời gian làm bài (để bạn đang làm dở nộp xong). ${d.me ? `Em đã nộp: <b>${fmtNum(d.me.diem)}</b> điểm.` : 'Em chưa nộp bài đề này.'}</div></div>${d.me ? '' : `<div class="empty" style="padding:4px 0 8px">${xhLam(examId)}</div>`}`;
    } else if (!d.rows.length) {
      body = `<div class="empty" style="padding:16px 0"><p>Chưa có ai làm đề này.</p>${xhLam(examId)}</div>`;
    } else {
      body = xhList(d, kt
        ? (r) => ({ t: esc(r.hoTen), s: esc(r.lop) + (r.thoiGianLam ? ' · ⏱ ' + esc(r.thoiGianLam) : ''), n: fmtNum(r.diem) })
        : (r) => ({ ava: xhAva(r), t: tdTen(r, esc(r.bietDanh)), s: [r.cap ? 'Cấp ' + r.cap : '', r.thoiGianLam ? '⏱ ' + esc(r.thoiGianLam) : ''].filter(Boolean).join(' · '), n: fmtNum(r.diem) }));
      body += `<div class="gm-ld-note" id="xhMe"><span class="f" aria-hidden="true">🎯</span><div>${d.me
        ? `Em hạng <b>${d.me.hang}/${d.total}</b>${kt ? '' : ` với biệt danh <b>${esc(d.me.bietDanh)}</b>`}. ${loai === 'THI_DUA' ? 'Lượt làm đầu tiên của em được tính.' : 'Lần làm tốt nhất của em được tính.'}`
        : 'Em chưa làm đề này.'}${kt ? '' : ' <a href="#" id="xhDoiBd">Đổi biệt danh</a>'}</div></div>`;
    }
    $app.innerHTML = `${kqHead('hang')}${xhSeg('de')}
      <div class="card"><select id="bExam" aria-label="Chọn đề" style="width:100%;margin-bottom:8px">${opt}</select>
        <div class="muted small" style="margin-bottom:6px" id="xhMo">${mo}. Bằng điểm thì ai làm nhanh hơn đứng trên.</div>${body}</div>`;
    document.getElementById('bExam').onchange = (e) => { location.hash = '#/bang-xep-hang/' + encodeURIComponent(e.target.value); };
    const doi = document.getElementById('xhDoiBd');
    const lai = () => { App.newView(); viewBoard(examId); };
    if (doi) doi.onclick = (e) => { e.preventDefault(); ldBdDlg(lai); };
  }

  function viewXpTuan() {
    const pham = store.get('ld_xh_pham', 'lop') === 'truong' ? 'truong' : 'lop';
    return cached('xhxp_' + pham, () => api('xepHangXpTuan', { pham }),
      (d) => renderXpTuan(d, pham), { skeleton: () => { $app.innerHTML = App.skeletonHtml('table'); } })
      .catch((e) => { $app.innerHTML = `${kqHead('hang')}${xhSeg('xp')}` + errorBox(e); });
  }
  function renderXpTuan(d, pham) {
    const tu = new Date(d.tuan + 'T00:00:00'), den = new Date(tu.getTime() + 6 * 86400000);
    const dm = (x) => String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0');
    let note;
    if (!d.me) note = 'Em chưa có XP tuần này. Làm một đề hoặc nhiệm vụ ngày là có tên trên bảng sau vài phút.';
    else if (d.me.hang === 1) note = `Em đang đứng đầu ${pham === 'lop' ? 'lớp' : 'cả trường'} tuần này 🎉`;
    else if (d.tren != null) {
      const tr = d.rows.filter((r) => r.xpTuan === d.tren)[0];
      note = `Em hạng <b>${d.me.hang}/${d.total}</b>. Em cần thêm <b>${xpInt(d.tren - d.me.xpTuan)} XP</b> để ${tr ? 'lên hạng ' + tr.hang : 'bằng bạn ngay trên'}. Làm một đề nghiêm túc được khoảng 40–60 XP.`;
    } else note = `Em hạng <b>${d.me.hang}/${d.total}</b>.`;
    const truoc = (d.truoc || []).map((r) => `${medal(r.hang)} ${esc(r.bietDanh)}`).join(' · ');
    $app.innerHTML = `${kqHead('hang')}${xhSeg('xp')}
      <div class="card"><div class="gm-ld-seg gm-ld-seg2" role="group" aria-label="Phạm vi" id="xhPham">
          <button type="button" data-xhpham="lop" class="${pham === 'lop' ? 'on' : ''}" aria-pressed="${pham === 'lop'}">Lớp ${esc(d.lop || user.lop)}</button>
          <button type="button" data-xhpham="truong" class="${pham === 'truong' ? 'on' : ''}" aria-pressed="${pham === 'truong'}">Cả trường</button></div>
        <div class="muted small" style="margin-bottom:6px" id="xhMo">Tuần ${dm(tu)} – ${dm(den)} · tính lại từ 0 vào thứ Hai · biệt danh</div>
        ${d.rows.length ? xhList(d, (r) => ({ ava: xhAva(r), t: tdTen(r, esc(r.bietDanh)), s: r.cap ? 'Cấp ' + r.cap : '', n: xpInt(r.xpTuan) + ' XP' })) : `<div class="empty" style="padding:16px 0"><p>Tuần này chưa bạn nào có XP.</p>${lamDeNut()}</div>`}
        <div class="gm-ld-note" id="xhMe"><span class="f" aria-hidden="true">⚡</span><div>${note} <a href="#" id="xhDoiBd">Đổi biệt danh</a></div></div></div>
      ${truoc ? `<div class="card" id="xhTruoc"><b>Tuần trước</b><div class="muted small">${truoc}</div></div>` : ''}`;
    document.getElementById('xhPham').onclick = (e) => {
      const b = e.target.closest('[data-xhpham]');
      if (!b || b.dataset.xhpham === pham) return;
      store.set('ld_xh_pham', b.dataset.xhpham); App.newView(); viewXpTuan();
    };
    document.getElementById('xhDoiBd').onclick = (e) => { e.preventDefault(); ldBdDlg(() => { App.newView(); viewXpTuan(); }); };
  }

  /* bảng xếp hạng kiểu cũ (máy chủ chưa có Pha 15) */
  function viewBoardCu(examId) {
    const lopOnly = store.get('ld_board_lop', false);
    return cached('board_' + (examId || '') + '_' + (lopOnly ? 1 : 0), () => api('leaderboard', { examId, lop: lopOnly ? user.lop : '' }),
      (d) => renderBoard(d, examId, lopOnly), { skeleton: () => { $app.innerHTML = App.skeletonHtml('table'); } })
      .catch((e) => { $app.innerHTML = errorBox(e); });
  }

  function renderBoard(d, examId, lopOnly) {
    {
      const isExam = !!examId;
      let h = `${kqHead('hang')}<div class="row" style="margin-bottom:12px">
        <select id="bExam" style="max-width:420px"><option value="">Tổng hợp (trung bình điểm cao nhất mỗi đề)</option>
          ${d.exams.map((e) => `<option value="${esc(e.id)}" ${e.id === examId ? 'selected' : ''}>${esc(e.tieuDe)}</option>`).join('')}</select>
        <label class="row small" style="gap:6px"><input type="checkbox" id="bLop" style="width:auto;min-height:0" ${lopOnly ? 'checked' : ''}> Chỉ lớp ${esc(user.lop)}</label></div>`;
      if (d.me) h += `<div class="notice" style="margin-bottom:12px">Em đang xếp hạng <b>${d.me.hang}/${d.total}</b> với <b>${fmtNum(d.me.diem)}</b> điểm.</div>`;
      h += d.rows.length ? `<div class="table-wrap"><table><thead><tr><th class="num">Hạng</th><th>Họ tên</th><th>Lớp</th><th class="num">Điểm</th>
        ${isExam ? '<th>Thời gian</th>' : '<th class="num">Số đề</th>'}</tr></thead><tbody>
        ${d.rows.map((r) => `<tr class="${r.laToi ? 'me' : ''}"><td class="num">${medal(r.hang)}</td><td>${esc(r.hoTen)}</td><td>${esc(r.lop)}</td>
          <td class="num"><b>${fmtNum(r.diem)}</b></td>${isExam ? `<td class="nowrap">${esc(r.thoiGianLam)}</td>` : `<td class="num">${r.soDe}</td>`}</tr>`).join('')}
        </tbody></table></div>` : trongHtml('Chưa có ai làm bài.', isExam ? xhLam(examId) : '');
      $app.innerHTML = h;
      document.getElementById('bExam').onchange = (e) => { location.hash = '#/bang-xep-hang/' + encodeURIComponent(e.target.value); };
      document.getElementById('bLop').onchange = (e) => { store.set('ld_board_lop', e.target.checked); App.newView(); viewBoardCu(examId); };
    }
  }
  const medal = (n) => (n === 1 ? '🥇' : n === 2 ? '🥈' : n === 3 ? '🥉' : n);

  function errorBox(e) {
    return `<div class="card empty"><p><b>Có lỗi:</b> ${esc(e.message)}</p><button class="btn" onclick="location.reload()">Tải lại trang</button></div>`;
  }

  boot();
})();
