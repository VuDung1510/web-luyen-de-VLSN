/*
 * Trang quản trị: Ngân hàng câu hỏi (Pha 2), Pool luyện tập (Pha 4), Soát câu (Pha 8).
 * Tách khỏi admin.js ngày 23/12/2026, không đổi cách chạy. admin.js gọi App.nganHang(ctx) một lần lúc khởi động.
 */
App.nganHang = function (ctx) {
  'use strict';
  const { esc, rich, math, toast, modal, confirmBox, loadingHtml, withBusy, store } = App;
  // mượn của admin.js (api ở đây là bản tự xóa dữ liệu đệm sau mỗi lần ghi)
  const { $app, api, errorBox } = ctx;
  // tóm tắt câu do máy chủ cắt ở 160 kí tự, có thể cắt giữa công thức
  const tomHtml = (t) => { const h = App.richGon(t); return h + (String(t || '').length >= 160 && !h.endsWith('…') ? ' …' : ''); };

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
  // Pha 21: nhãn câu ở luyện tập; máy chủ cũ không trả luyenTap / daLuyen thì không hiện gì
  const LT_NHAN = { CO: 'đang ở luyện tập', TAT: 'đã tắt ở luyện tập' };
  const PHAN = [['TN', 'Phần I'], ['DS', 'Phần II'], ['TL', 'Phần III']];
  const tongPhan = (d) => PHAN.reduce((s, [k]) => s + (d[k] || 0), 0);
  /** Dòng báo ở hộp Ma trận / Lấy đề gốc: bao nhiêu câu học sinh có thể đã gặp khi tự ôn. */
  const daLuyenHtml = (d, tong) => {
    if (!d || !tong) return '';
    const n = tongPhan(d);
    return n ? `<p id="mxLuyen"><b>${n} câu đã có ở luyện tập</b> (${PHAN.filter(([k]) => d[k]).map(([k, name]) => `${name} ${d[k]}`).join(', ')}): học sinh có thể đã gặp.</p>`
      : `<p class="muted small" id="mxLuyen">Cả ${tong} câu chưa có ở luyện tập.</p>`;
  };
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
    const f = Object.assign({ lop: '', chuong: [], bai: [], loai: [], mucDo: [], nguon: '', q: '', caLoi: false, luyenTap: '' }, sess.get(BF_KEY, {}));
    const coDeDanh = App.has('deDanh'); // Pha 21
    if (!coDeDanh) delete f.luyenTap;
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
          ${coDeDanh ? `<div class="field"><label for="bkLuyen">Luyện tập</label><select id="bkLuyen">${[['', 'Tất cả'], ['CHUA', 'Chưa ở luyện tập'], ['CO', 'Đang ở luyện tập']].map(([v, t]) => `<option value="${v}" ${v === f.luyenTap ? 'selected' : ''}>${t}</option>`).join('')}</select></div>` : ''}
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
            <div class="muted small">Theo lớp, chương, bài, mức độ, nguồn đang lọc; ưu tiên câu ${coDeDanh ? 'chưa ở luyện tập, chưa ra trong đề nào' : 'ít dùng'}.</div>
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
      if (coDeDanh) f.luyenTap = document.getElementById('bkLuyen').value;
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
        const tongDua = r.tongDua == null ? r.tong : r.tongDua; // nút "Đưa cả" không xét ô lọc Luyện tập
        box.innerHTML = `<div class="row" style="margin:4px 0 8px"><span class="muted small">${r.tong} câu phù hợp</span><span class="spacer"></span>
            ${App.has('practice') && !f.caLoi && tongDua ? `<button class="btn btn-sm" id="bkAllPractice" title="Đưa mọi câu của bộ lọc này vào luyện tập cho học sinh, không cần qua giỏ">Đưa cả ${tongDua} câu vào luyện tập</button>` : ''}</div>
          ${r.items.length ? r.items.map((x) => `<div class="bank-item ${x.loi ? 'bank-bad' : ''}" data-ma="${esc(x.maKho)}">
            <div class="bank-item-head">${x.phan && PART_SHORT[x.phan] ? `<span class="badge badge-primary">${PART_SHORT[x.phan]} · ${App.TYPES[x.loai]}</span>` : ''}
              ${x.loi ? `<span class="badge badge-exam" data-loi="${esc(x.loi)}">Bị loại: ${esc(x.lyDo || x.loi)}</span>` : ''}
              ${x.mucDo ? `<span class="badge">${App.LEVELS[x.mucDo]}</span>` : ''}${x.coHinh ? '<span class="badge">có hình</span>' : ''}
              ${x.daDung ? `<span class="badge badge-warn">đã dùng ${x.daDung} lần</span>` : ''}
              ${LT_NHAN[x.luyenTap] ? `<span class="badge" data-luyen="${x.luyenTap}">${LT_NHAN[x.luyenTap]}</span>` : ''}
              <span class="spacer"></span>
              <button class="btn btn-sm" data-view="${esc(x.maKho)}" ${x.loi ? 'data-bad="1"' : ''}>Xem đầy đủ</button>
              ${x.loi ? (sheetLink(m.link, x.hang) ? `<a class="btn btn-sm" target="_blank" rel="noopener" href="${esc(sheetLink(m.link, x.hang))}">Mở trong Sheet kho ↗</a>` : '')
                : `<button class="btn btn-sm ${inCart.has(x.maKho) ? 'in-cart' : 'btn-primary'}" data-cart="${esc(x.maKho)}" data-loai="${x.loai}" data-phan="${x.phan}">${inCart.has(x.maKho) ? '✓ Trong giỏ' : '+ Giỏ'}</button>`}</div>
            <div class="bank-tom">${tomHtml(x.tom)}</div>
            <div class="muted small">${esc(x.maKho)} · ${esc(x.bai)} · ${esc(x.nguon)} · ${esc(x.viTri)}</div></div>`).join('')
            : '<div class="card empty">Không có câu phù hợp bộ lọc.</div>'}
          ${pages > 1 ? `<div class="row pager" style="justify-content:center;margin:12px 0"><button class="btn btn-sm" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>← Trước</button>
            <span class="small">Trang ${page}/${pages}</span><button class="btn btn-sm" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>Sau →</button></div>` : ''}`;
        const all = document.getElementById('bkAllPractice');
        if (all) all.onclick = (e) => withBusy(e.currentTarget, () => practiceFromFilter(Object.assign({}, f, { caLoi: false }, coDeDanh ? { luyenTap: '' } : {}), tongDua, loadList));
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
    if (coDeDanh) document.getElementById('bkLuyen').onchange = refresh;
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
        const r = await api('adminBankMatrix', { lop: f.lop, chuong: f.chuong, bai: f.bai, mucDo: f.mucDo, nguon: f.nguon, luyenTap: f.luyenTap, so: want });
        if (!here()) return;
        const parts = [['TN', 'Phần I'], ['DS', 'Phần II'], ['TL', 'Phần III']];
        const short = parts.filter(([k]) => r.thieu[k] > 0);
        const cur = cartGet();
        const msg = (short.length ? `<div class="notice warn" id="mxShort"><b>Kho không đủ câu theo bộ lọc:</b><br>${short.map(([k, name]) => `${name}: cần ${r.so[k]}, chỉ có ${r.coSan[k]} (thiếu ${r.thieu[k]} câu)`).join('<br>')}</div>` : '')
          + `<p>Tìm được <b>${r.maKho.length}</b> câu (${parts.map(([k, name]) => `${name} ${Math.min(r.so[k], r.coSan[k])}`).join(' · ')}).</p>` + daLuyenHtml(r.daLuyen, r.maKho.length)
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
        const html = `<p>Đề gốc <b>${esc(r.ten)}</b>: lấy được <b>${r.items.length}</b> câu có đáp án (P1 ${n[1]} · P2 ${n[2]} · P3 ${n[3]}).</p>${daLuyenHtml(r.daLuyen, r.items.length)}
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
      ${App.has('deDanh') ? '<div class="notice warn" id="ptDeDanh">Trong giỏ có câu đang để dành cho đề kiểm tra thì đừng đưa vào: học sinh sẽ gặp trước. Muốn ra đề thì bấm <b>Tạo đề</b>.</div>' : ''}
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
  async function practiceFromFilter(filter, tong, xongThi) {
    const view = App.currentView(), here = () => App.viewIs(view);
    const baoQua = (n, them) => modal(`<h2>Nhiều câu quá</h2><p id="pfOver">Bộ lọc có <b>${n}</b> câu ${them}. Danh sách luyện tập chứa tối đa ${POOL_MAX} câu đang bật.</p>
      <p>Thầy lọc hẹp lại (một chương, một bài, một mức độ) rồi bấm lại.</p><div class="modal-actions"><button class="btn btn-primary" data-close="">Đóng</button></div>`);
    if (App.has('deDanh')) { // Pha 21: chọn phần trăm để dành cho đề kiểm tra
      const kq = await hoiDeDanh(filter, here);
      if (kq && here()) { await ghiLuyenTap(kq.ma, here, kq.giu); if (here() && xongThi) xongThi(); }
      return;
    }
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
    await ghiLuyenTap(moi.map((x) => x.maKho), here);
  }

  const DE_DANH_KEY = 'ld_de_danh';
  /** Hộp "Đưa câu vào luyện tập" (Pha 21): chọn phần trăm để dành, xem trước số câu; trả { ma: mã câu cần đưa, giu: số câu để dành }, hoặc null khi hủy. */
  async function hoiDeDanh(filter, here) {
    let r;
    try { r = await api('adminPracticePlan', { filter }); } catch (err) { if (here()) toast(err.message, 'err'); return null; }
    if (!here()) return null;
    const mucs = Object.keys(r.bang).map(Number).sort((a, b) => a - b);
    let pt = store.get(DE_DANH_KEY, 30);
    if (!mucs.includes(pt)) pt = 30;
    const bq = r.boQua;
    const cu = [[bq.daCo, 'đã có trong luyện tập: bỏ qua'], [bq.daTat, 'thầy đã tắt: vẫn để tắt'], [bq.trongDe, 'đang nằm trong đề chưa đóng hoặc không cho xem lời giải: để yên']]
      .filter(([n]) => n).map(([n, t]) => `<li>${n} câu ${t}</li>`).join('');
    const than = () => {
      const m = r.bang[pt], dua = tongPhan(m.dua), giu = tongPhan(m.deDanh), qua = dua + r.dangBat > r.toiDa;
      const khoaBai = (x) => [x.lop, x.chuong, x.bai].join('|'), bai = [...new Set(m.thieu.map(khoaBai))];
      // hai chương có bài cùng tên (vd "Ôn tập chương"): ghi thêm tên chương
      const tenBai = (x) => esc(x.bai) + (m.thieu.some((y) => y.bai === x.bai && khoaBai(y) !== khoaBai(x)) ? ` <span class="muted">(Lớp ${esc(x.lop)}, ${esc(x.chuong)})</span>` : '');
      return { dua, qua, html: `<table class="gm-tbl dd-tbl" id="ddBang"><thead><tr><th></th>${PHAN.map(([, t]) => `<th class="n">${t}</th>`).join('')}<th class="n">Cộng</th></tr></thead><tbody>
          <tr data-dd="dua"><th scope="row">Đưa vào</th>${PHAN.map(([k]) => `<td class="n">${m.dua[k]}</td>`).join('')}<td class="n"><b>${dua}</b></td></tr>
          <tr data-dd="deDanh"><th scope="row">Để dành</th>${PHAN.map(([k]) => `<td class="n">${m.deDanh[k]}</td>`).join('')}<td class="n"><b>${giu}</b></td></tr></tbody></table>
        ${cu ? `<ul id="ddInfo">${cu}</ul>` : ''}
        ${bai.length ? `<details id="ddThieu"><summary>${bai.length} bài không còn đủ câu để dành</summary><ul class="small">${m.thieu.map((x) => `<li>${tenBai(x)} · ${PHAN[x.phan - 1][1]}: còn ${x.con}, cần ${x.can}</li>`).join('')}</ul></details>` : ''}
        ${qua ? `<div class="notice warn" id="ddOver">Đang bật sẵn ${r.dangBat} câu, thêm ${dua} câu là vượt giới hạn ${r.toiDa} câu. Thầy lọc hẹp lại (một lớp, một chương) rồi bấm lại.</div>` : ''}
        ${dua ? '' : `<p id="ddDu"><b>${!giu ? 'Không còn câu mới để đưa vào luyện tập.' : bai.length ? `Không đưa thêm câu nào: ${giu} câu còn lại đang để dành.` : 'Đã đủ: phần còn lại đang để dành.'}</b></p>`}
        ${dua && !pt && !qua ? '<div class="notice warn" id="ddKhong">Đưa hết thì không còn câu nào để dành cho đề kiểm tra.</div>' : ''}
        ${dua > PF_LO && !qua ? '<p class="muted small">Nhiều câu có hình thì mất vài phút. Thầy để mở trang này cho tới khi xong.</p>' : ''}` };
    };
    const t0 = than();
    const nut = (t) => (t.dua ? `Đưa ${t.dua} câu vào luyện tập` : 'Không có câu để đưa');
    const go = await modal(`<h2>Đưa câu vào luyện tập</h2>
      <div class="field"><label for="ddTiLe">Để dành cho đề kiểm tra</label><select id="ddTiLe" style="max-width:220px">${mucs.map((x) => `<option value="${x}" ${x === pt ? 'selected' : ''}>${x ? x + '%' : '0% (đưa hết)'}</option>`).join('')}</select>
        <span class="hint">Câu để dành không hiện ở luyện tập, để đề kiểm tra có câu học sinh chưa gặp. Máy chia riêng từng bài, từng phần.</span></div>
      <div id="ddThan" aria-live="polite">${t0.html}</div>
      <div class="modal-actions"><button class="btn" data-close="">Hủy</button><button class="btn btn-primary" data-close="go" id="pfGo" ${t0.dua && !t0.qua ? '' : 'disabled'}>${nut(t0)}</button></div>`, {
      onOpen(m) {
        m.querySelector('#ddTiLe').onchange = (e) => {
          pt = +e.target.value;
          const t = than(), g = m.querySelector('#pfGo');
          m.querySelector('#ddThan').innerHTML = t.html;
          g.disabled = !t.dua || t.qua; g.textContent = nut(t);
        };
      }
    });
    if (go !== 'go' || !here()) return null;
    store.set(DE_DANH_KEY, pt); // chỉ nhớ khi thầy bấm đưa, xem thử rồi Hủy thì không
    try {
      const { ma, bang } = await api('adminPracticePlan', { filter, tiLe: pt });
      if (!ma.length && here()) toast('Không còn câu mới để đưa: danh sách vừa thay đổi.');
      return { ma, giu: tongPhan(bang[pt].deDanh) };
    } catch (err) { if (here()) toast(err.message, 'err'); return null; }
  }

  /** Ghi các mã câu vào luyện tập theo đợt PF_LO câu, có thanh tiến độ, nút Dừng và hộp kết quả. */
  async function ghiLuyenTap(ma, here, giu) {
    if (!ma.length) return;
    let dung = false, closeProg = null, them = 0, loi = '';
    const canhBao = [], dangThi = [];
    modal(`<h2>Đang đưa câu vào luyện tập…</h2><p id="pfProg">Đã xong 0/${ma.length} câu</p><div class="progress" style="margin-top:8px"><i id="pfBar" style="width:2%"></i></div>
      <div class="modal-actions"><button class="btn" id="pfStop">Dừng</button></div>`,
      { sticky: true, onOpen(m, close) { closeProg = close; document.getElementById('pfStop').onclick = (e) => { dung = true; e.target.disabled = true; e.target.textContent = 'Đang dừng…'; }; } });
    let xong = 0;
    try {
      for (let i = 0; i < ma.length && !dung && here(); i += PF_LO) {
        const lo = ma.slice(i, i + PF_LO);
        let cursor, r = null;
        for (let lan = 0; lan < 200 && !dung; lan++) {
          r = await api('adminPracticeSync', { maKho: lo, mode: 'them', cursor });
          if (r.tiepTuc == null) break;
          cursor = r.tiepTuc;
          const el = document.getElementById('pfProg');
          if (el) el.textContent = `Đã xong ${xong}/${ma.length} câu · đang chép hình ${r.tienDo.xong}/${r.tienDo.tong}`;
        }
        if (!r || r.tiepTuc != null) break; // dừng khi đang chép hình: đợt này chưa ghi câu nào
        them += r.them; xong += lo.length;
        canhBao.push(...(r.canhBao || [])); dangThi.push(...(r.dangThi || []));
        const el = document.getElementById('pfProg'), bar = document.getElementById('pfBar');
        if (el) el.textContent = `Đã xong ${xong}/${ma.length} câu`;
        if (bar) bar.style.width = Math.max(2, Math.round(xong / ma.length * 100)) + '%';
      }
    } catch (err) { loi = err.message; }
    if (closeProg) closeProg();
    if (!here()) return;
    const con = ma.length - xong, cb = [...new Set(canhBao)];
    await modal(`<h2>${con ? 'Mới đưa được một phần' : 'Đã đưa câu vào luyện tập'}</h2>
      <p id="pfDone">Thêm mới <b>${them}</b> câu.${con ? ` Còn <b>${con}</b> câu chưa đưa; bấm lại nút này là làm tiếp phần còn lại.` : giu ? ` Đang để dành <b>${giu}</b> câu: chọn Luyện tập → "Chưa ở luyện tập" để xem.` : ''}</p>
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
            <div class="bank-tom">${tomHtml(x.tom)}</div>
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
      <div class="bank-tom">${tom ? tomHtml(tom) : `<i class="muted">${daXoa(it) ? '(không còn nội dung để xem)' : '(không có nội dung)'}</i>`}</div>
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
      const daLuyen = new Set(r.daLuyen || []);
      qs.forEach((q) => { if (daLuyen.has(q.maKho)) q.daLuyen = true; });
      draftFromBank = { questions: qs, canhBao: [...new Set(canhBao)], tieuDe: c.tieuDe || '' };
      location.hash = '#/de-thi/moi';
    } catch (err) {
      if (closeProg) closeProg();
      if (App.viewIs(view)) toast(err.message, 'err');
    }
  }

  return {
    viewBank, viewPool, viewReview, reviewNavLabel,
    /** Đề nháp vừa tạo từ giỏ câu: trình soạn đề lấy đúng một lần. */
    layDeNhap() { const d = draftFromBank; draftFromBank = null; return d; },
    xoaGio() { cartSet({ items: [], tieuDe: '' }); },
    /** Vừa lưu Cài đặt: hỏi lại thống kê kho và số câu cần soát. */
    quenKho() { bankMeta = null; try { sessionStorage.removeItem(RV_DEM_KEY); } catch (e) { /* bỏ qua */ } },
    /** Đăng xuất (R-13): bỏ mọi thứ của phiên cũ. */
    quenHet() {
      bankMeta = null; draftFromBank = null;
      try { [CART_KEY, BF_KEY, 'ld_bank_so', RV_KEY, RV_DEM_KEY].forEach((k) => sessionStorage.removeItem(k)); } catch (e) { /* bỏ qua */ }
    }
  };
};
