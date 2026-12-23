// Pha 16 — Học cùng nhau: kiểm thử giao diện (docs/spec/pha-16-hoc-cung-nhau.md, mục "Giao diện").
// Cần dev-server MỚI, có học sinh giả:  PORT=8799 HS_MAU=8 node tests/dev-server.js
//   PORT=8799 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha16.e2e.js [thư mục ảnh]
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm máy chủ cũ → không có gì mới.
// Dữ liệu là câu tự soạn ("Câu thử …"), ảnh tự vẽ; không có PIN thật (PIN lấy từ /__hs của máy chủ giả).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha16');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
// ảnh cả trang: thanh đầu trang (dính) để tĩnh, không đè giữa ảnh
const shot = async (p, name, full) => {
  if (full) await p.addStyleTag({ content: '.topbar{position:static!important}' }).catch(() => {});
  return p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
};
const DAP = ['A', 'B', 'C', 'D', 'A', 'B'];
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist'); // có KaTeX thì ảnh chụp hiện công thức

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
  if (dark) opt.colorScheme = 'dark';
  opt.timezoneId = 'Asia/Ho_Chi_Minh';
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await page.route(/cdnjs\.cloudflare\.com/, (r) => {
    const f = path.join(KATEX, r.request().url().replace(/^.*\/KaTeX\/[^/]+\//, ''));
    if (fs.existsSync(KATEX) && fs.existsSync(f)) return r.fulfill({ path: f });
    return r.fulfill({ status: 200, body: '' });
  });
  return page;
}
async function login(page, sid, pin, lop) {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector(`#selClass option[value="${lop || '12A1'}"]`, { state: 'attached' });
  await page.selectOption('#selClass', lop || '12A1');
  await page.waitForSelector(`#selStudent option[value="${sid}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', sid);
  await page.fill('#pin', pin);
  await page.click('#btnLogin');
  await page.waitForSelector('#homeMain');
}
async function go(page, hash, sel) {
  await page.evaluate(() => App.clearCache());
  await page.goto(BASE + '/' + hash);
  await page.reload();
  if (sel) await page.waitForSelector(sel, { timeout: 15000 });
  await page.waitForTimeout(300);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function adminLogin(pc) {
  await pc.goto(BASE + '/admin.html#/');
  await pc.reload();
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
}
/** Ảnh "chụp vở" 4000×3000 (JPEG) vẽ bằng canvas trong trình duyệt. */
async function anhMau(page, file) {
  const b64 = await page.evaluate(() => new Promise((ok) => {
    const c = document.createElement('canvas'); c.width = 4000; c.height = 3000;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 4000, 3000); gr.addColorStop(0, '#fdfbf3'); gr.addColorStop(1, '#e8eef9');
    g.fillStyle = gr; g.fillRect(0, 0, 4000, 3000);
    g.strokeStyle = '#cfdcef'; g.lineWidth = 4; for (let y = 0; y < 3000; y += 70) { g.beginPath(); g.moveTo(0, y); g.lineTo(4000, y); g.stroke(); }
    g.fillStyle = '#1b2a6b'; g.font = 'italic 150px serif';
    ['A = 5 cm, có ma sát', 'ΔA = 4μmg/k mỗi chu kì', '⇒ biên độ giảm dần', 'ý c) SAI'].forEach((t, i) => g.fillText(t, 200, 500 + i * 420));
    c.toBlob((b) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.readAsDataURL(b); }, 'image/jpeg', 0.95);
  }));
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return fs.statSync(file).size;
}
async function lamPhong(page) {
  await page.waitForSelector('.timer', { timeout: 15000 });
  for (const q of await page.$$('.q')) {
    const txt = await q.innerText();
    const n = +((/Câu thử (\d)/.exec(txt) || [])[1] || 1);
    const o = await q.$(`[data-opt="${DAP[n - 1]}"]`); if (o) await o.click();
  }
  await hook('tua?ms=' + 5 * 60000); // làm ≥ 1/3 thời gian: đề chung mới tính "cùng làm xong" (1.17.2)
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(500);
}
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 16 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 16 E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();
  const A = await newPage(browser);

  if (COMPAT) {
    await login(A, 'HS0001', '0101');
    await A.goto(BASE + '/#/hoi-dap/H1'); await A.waitForTimeout(1200);
    check('máy chủ cũ: #/hoi-dap về trang chủ, không có nút Hỏi nhóm / phòng học', !(await A.$('#hdCard, #hdZone, .gm-hd-nb')) && /Chào \S/.test(await A.textContent('#app')));
    return finish(browser);
  }

  const hs = (await hook('hs')).filter((x) => x.lop === '12A1' && x.pin !== '?' && x.id !== 'HS0001');
  if (hs.length < 3) throw new Error('Cần HS_MAU ≥ 6 (3 em lớp 12A1 ngoài HS0001)');
  const [B, C, D] = hs;
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_NHIEM_VU&v=KHONG');
  for (const [sid, nv] of [['HS0001', 'tinhTu'], [B.id, 'meo'], [C.id, 'cu']]) await hook(`xp?sid=${sid}&xp=640&nhanVat=${nv}`);
  await hook(`nh?ids=HS0001,${B.id},${C.id}&ten=Photon&lop=12A1`);
  const E = (await hook('p16?m=de&ten=' + encodeURIComponent('Ôn tập Dao động cơ'))).data.id;
  const KT = (await hook('p16?m=de&loai=KIEM_TRA&ket=' + encodeURIComponent('31/12/2099 21:00') + '&ten=' + encodeURIComponent('Kiểm tra giữa kỳ'))).data.id;
  await hook(`p16?m=lam&sid=HS0001&de=${E}&sai=1,2,3`);
  await hook(`p16?m=lam&sid=${B.id}&de=${E}&sai=1,2`);
  await hook(`p16?m=lam&sid=${C.id}&de=${E}&sai=1`);
  await hook(`p16?m=lam&sid=HS0001&de=${KT}&sai=4`);

  // ---------- Sổ tay: nút Hỏi nhóm, nút xám có lý do (màn 4) ----------
  await login(A, 'HS0001', '0101');
  await go(A, '#/so-tay', '.nb-tabs');
  await A.click('#nbTabList');
  await A.click(`[data-nbopen="${KT}#4"]`);
  await A.waitForSelector(`[data-key="${KT}#4"] .gm-hd-nb`);
  const kt = await A.textContent(`[data-key="${KT}#4"] .gm-hd-nb`);
  check('Sổ tay: câu của đề Kiểm tra đang mở → nút Hỏi nhóm xám + "Đề còn mở tới 21:00 31/12"', !!(await A.$(`[data-key="${KT}#4"] .gm-hd-nb button[disabled]`)) && /Đề còn mở tới 21:00 31\/12/.test(kt), kt);
  await A.click(`[data-nbopen="${E}#1"]`);
  await A.waitForSelector(`[data-key="${E}#1"] .gm-hd-nb a.btn-primary`);
  check('Sổ tay: câu Luyện tập đã có lời giải → "🙋 Hỏi nhóm"', /Hỏi nhóm/.test(await A.textContent(`[data-key="${E}#1"] .gm-hd-nb`)));
  check('Sổ tay 390 px không tràn ngang', await noOverflow(A));
  await shot(A, 's4-so-tay-hoi-nhom.png');

  // ---------- Soạn câu hỏi có công thức + ảnh (màn 5) ----------
  await A.click(`[data-key="${E}#1"] .gm-hd-nb a.btn-primary`);
  await A.waitForSelector('#hdSoan #hdTa');
  check('Soạn: bài làm của em ẩn, có nút "Hiện bài làm của em"', /Hiện bài làm của em/.test(await A.textContent('#hdSoan')) && !(await A.isVisible('.gm-hd-bl div')));
  check('Soạn: nút Gửi tắt khi chưa đủ 10 ký tự', await A.isDisabled('#hdGui'));
  await A.fill('#hdTa', 'Sao câu này ra A vậy mọi người? Mình tính $T = 2\\pi\\sqrt{m/k}$ mà không ra');
  await A.waitForTimeout(400);
  check('Soạn: có ô Xem trước công thức', await A.isVisible('#hdPrev') && !!(await A.$('#hdPrev .katex, #hdPrevIn')));
  const big = path.join(SHOTS, '_anh-mau-4000x3000.jpg');
  const bigSize = await anhMau(A, big);
  await A.setInputFiles('#hdAnh', big);
  await A.waitForSelector('#hdPh .gm-hd-ph img', { timeout: 20000 });
  const nen = await A.textContent('#hdPh');
  const kb = +((/(\d+) KB/.exec(nen) || [])[1] || 9999);
  check(`Ảnh 4000×3000 (${Math.round(bigSize / 1024)} KB) nén còn 1600×1200 < 600 KB`, /4\.?000×3\.?000 → 1\.?600×1\.?200/.test(nen) && kb < 600, nen);
  check('Soạn 390 px không tràn ngang', await noOverflow(A));
  await shot(A, 's5-soan-cau-hoi.png', true);
  await A.click('#hdGui');
  await A.waitForSelector('#hdCard #hdMsgs');
  await A.waitForSelector('#hdMsgs img.gm-hd-img', { timeout: 15000 });
  check('Gửi xong → trang câu hỏi, ảnh tải qua máy chủ (data:)', /^data:image\/jpeg;base64,/.test(await A.getAttribute('#hdMsgs img.gm-hd-img', 'src')));
  const qid = decodeURIComponent(A.url().split('#/hoi-dap/')[1] || '');
  check('địa chỉ #/hoi-dap/<mã>', /^H/.test(qid), A.url());

  // ---------- Bạn B: ô thông báo trang chủ → giảng có ảnh (màn 8, 7) ----------
  const pB = await newPage(browser);
  await login(pB, B.id, B.pin);
  await go(pB, '#/', '#stNote');
  const note = await pB.textContent('#stNote');
  check('Trang chủ B: ô thông báo "… nhờ nhóm giảng câu 1" + Giảng giúp', /nhờ nhóm giảng câu 1/.test(note) && /Giảng giúp/.test(note), note);
  check('Trang chủ B: chấm đỏ trên mục Nhóm và nút Menu', !!(await pB.$('#navGroup .gm-hh-dot')) && !!(await pB.$('#navToggle .gm-hh-dot')) && /việc mới/.test(await pB.getAttribute('#navToggle', 'aria-label')));
  await shot(pB, 's8-trang-chu-thong-bao.png');
  await pB.click('#stNote .gm-st-go');
  await pB.waitForSelector('#hdGiangBtn');
  check('B mở câu hỏi: thấy câu, lời hỏi có ảnh, không có bài làm của A', /Câu thử 1/.test(await pB.textContent('#hdCard')) && !/Hiện bài làm của em/.test(await pB.textContent('#hdCard')));
  await pB.click('#hdGiangBtn');
  await pB.fill('#hdTa', 'ok');
  await pB.waitForTimeout(400);
  check('Giảng: "ok" (dưới 20 ký tự, không ảnh) → nút Gửi tắt', await pB.isDisabled('#hdGui'));
  await pB.fill('#hdTa', 'Chu kì $T = 2\\pi\\sqrt{\\dfrac{m}{k}}$ chỉ phụ thuộc m và k, nên đáp án A. Ảnh mình giải nè:');
  await pB.setInputFiles('#hdAnh', big);
  await pB.waitForSelector('#hdPh .gm-hd-ph img', { timeout: 20000 });
  await pB.waitForTimeout(300);
  check('Giảng: có ảnh / đủ chữ → nút Gửi bật', !(await pB.isDisabled('#hdGui')));
  await shot(pB, 's7-giang-co-anh.png', true);
  await pB.click('#hdGui');
  await pB.waitForFunction(() => document.querySelectorAll('#hdMsgs .gm-hd-msg').length === 2);
  check('Lời giảng của B hiện ngay', /Chu kì/.test(await pB.textContent('#hdMsgs')));

  const pC = await newPage(browser);
  await login(pC, C.id, C.pin);
  await go(pC, '#/hoi-nhom/' + encodeURIComponent(E + '#1'), '#app .card');
  check('C hỏi câu đã có câu hỏi → "… đã hỏi câu này. Em theo dõi chung"', /đã hỏi câu này/.test(await pC.textContent('#app')) && /Em theo dõi chung/.test(await pC.textContent('#app')));
  // ---------- A: Hiểu rồi → B +10 XP ở ô thông báo ----------
  await go(A, '#/hoi-dap/' + encodeURIComponent(qid), '[data-hdhieu]');
  await A.click('[data-hdhieu]');
  await A.waitForSelector('.gm-hd-msg.duoc');
  check('A bấm Hiểu rồi → lời của B tô nổi, câu hỏi "Đã hiểu"', /Đã hiểu/.test(await A.textContent('#app')));
  await A.waitForSelector('#hdMsgs img.gm-hd-img + *, #hdMsgs .gm-hd-msg:nth-child(2) img.gm-hd-img', { timeout: 15000 }).catch(() => {});
  check('Trang câu hỏi 390 px không tràn ngang', await noOverflow(A));
  await shot(A, 's6-trang-cau-hoi.png', true);
  // khách hàng Pha 16: hiểu rồi thì có nút làm lại câu đã sai; chạm ảnh để phóng to
  check('Sau Hiểu rồi: nút "🔁 Làm lại câu đã sai"', !!(await A.$('#hdLamLaiBtn')));
  await A.click('[data-hdzoom]');
  await A.waitForSelector('.gm-hd-big img');
  const bw = await A.$eval('.gm-hd-big img', (i) => i.getBoundingClientRect().width);
  check('Chạm ảnh lời giải → hộp ảnh lớn (≥ 300 px)', bw >= 300, String(bw));
  await A.keyboard.press('Escape');
  await go(pB, '#/', '#stNote');
  const nB = await pB.textContent('#stNote');
  check('Trang chủ B: "… đã hiểu nhờ em giảng · +10 XP"', /đã hiểu nhờ em giảng · \+10 XP/.test(nB), nB);

  // ---------- C: theo dõi chung, báo cáo → ẩn; thầy bỏ ẩn (màn 9) ----------
  await go(pC, '#/hoi-dap/' + encodeURIComponent(qid), '[data-hdbc]');
  const flags = await pC.$$('[data-hdbc]');
  await flags[flags.length - 1].click();
  await pC.click('[data-close="ok"]');
  await pC.waitForSelector('.gm-hd-hide');
  check('C báo cáo → lời ẩn ngay "chờ thầy xem"', /chờ thầy xem/.test(await pC.textContent('.gm-hd-hide')));
  const pc = await newPage(browser, 'pc');
  await adminLogin(pc);
  check('Tổng quan thầy: "🙋 1 câu hỏi cần thầy xem"', /🙋 1 câu hỏi cần thầy xem/.test(await pc.textContent('#app')));
  await pc.goto(BASE + '/admin.html#/hoc-sinh/hoi-dap');
  await pc.waitForSelector('[data-hdgmo]');
  check('Thầy: Học sinh → Hỏi đáp, lọc "Cần xem (1)"', /Cần xem \(1\)/.test(await pc.textContent('#hdgBody')));
  await pc.click('[data-hdgmo]');
  await pc.waitForSelector('#hdgCard [data-hdgan="BO"]');
  check('Thầy mở câu: thấy lời bị báo cáo, tên người báo, nút Bỏ ẩn', /báo cáo/.test(await pc.textContent('#hdgCard')));
  await pc.fill('#hdgTa', 'Thầy: chu kì con lắc lò xo không phụ thuộc biên độ.');
  await pc.click('#hdgGui');
  await pc.waitForFunction(() => /Thầy: chu kì/.test(document.querySelector('#hdgCard').textContent));
  await shot(pc, 's9-gv-hoi-dap.png', true);
  await pc.click('#hdgCard [data-hdgan="BO"]');
  await pc.waitForTimeout(800);
  await go(pC, '#/hoi-dap/' + encodeURIComponent(qid), '#hdMsgs');
  check('Thầy bỏ ẩn → C thấy lại; có lời "Thầy"', !(await pC.$('.gm-hd-hide')) && /Thầy/.test(await pC.textContent('#hdMsgs')));

  // ---------- Thẻ Nhóm: 3 khối; hẹn phòng học chung câu cả nhóm hay sai (màn 1, 2) ----------
  await hook(`p16?m=dong&de=${E}`);
  await go(A, '#/thanh-tich/nhom', '#hdZone #hdList');
  check('Thẻ Nhóm: có Phòng học chung, Hỏi đáp, Câu cả nhóm hay sai', !!(await A.$('#phCard')) && !!(await A.$('#hdList')) && !!(await A.$('#hdChung')));
  const cs = await A.textContent('#hdChung');
  check('Câu cả nhóm hay sai: "3/3 bạn đang sai", "2/3 …", không có tên', /3\/3 bạn đang sai/.test(cs) && /2\/3 bạn đang sai/.test(cs) && !/Bạn Số|Học Sinh Mẫu|HS0/.test(cs), cs);
  check('Thẻ Nhóm 390 px không tràn ngang', await noOverflow(A));
  await A.click('#hdChungBtn');
  await A.waitForSelector('#phOk');
  check('Hộp hẹn: chọn sẵn "Câu cả nhóm hay sai (2 câu)", mốc giờ ≥ 44 px', !!(await A.$('input[value="CHUNG_SAI"]:checked')) && (await A.$eval('[data-phgio]', (b) => b.getBoundingClientRect().height)) >= 44);
  await shot(A, 's2-hen-phong.png');
  await A.click('#phOk');
  await A.waitForSelector('#phCard [disabled]');
  check('Đã hẹn: thẻ phòng ghi "Mở lúc …", có nút Hủy hẹn', /Mở lúc/.test(await A.textContent('#phCard')) && !!(await A.$('[data-phhuy]')));
  await shot(A, 's1-the-nhom.png', true);
  await go(pB, '#/', '#stNote');
  check('Trang chủ B: lời hẹn "… hẹn cả nhóm làm Câu cả nhóm hay sai …"', /hẹn cả nhóm làm Câu cả nhóm hay sai/.test(await pB.textContent('#stNote')));
  await go(pB, '#/thanh-tich/nhom', '[data-phnhan]');
  await pB.click('[data-phnhan]');
  await pB.waitForFunction(() => /Đã nhận lời:/.test((document.querySelector('#phCard') || {}).textContent || '') && !document.querySelector('[data-phnhan]'));
  check('B nhận lời → "Đã nhận lời"', true);

  // tới giờ hẹn
  const cur = await A.evaluate(() => App.api('hoiDapNhom').then((v) => v.phongView.cur));
  const now = (await hook('p16?m=now')).now;
  await hook('tua?ms=' + Math.max(0, cur.gio - now + 60000));
  for (const P of [A, pB]) {
    await go(P, '#/thanh-tich/nhom', '[data-phlam]');
    await P.click('[data-phlam]');
    await lamPhong(P);
  }
  const res = await pB.textContent('#phRes');
  check('B nộp thứ hai: ô đề chung "2/3 bạn đã nộp" + "+10 XP"', /2\/3 bạn đã nộp/.test(res) && /\+10 XP/.test(res), res);
  await pB.click('#phRes a.btn-primary');
  await pB.waitForSelector('.gm-hd-ss');
  const ss = await pB.textContent('.gm-hd-ss');
  check('So sánh: mỗi câu "k/2 đúng", không tên/điểm của bạn', /\/2 đúng/.test(ss) && !/Bạn Số|Học Sinh Mẫu|HS0/.test(ss), ss);
  check('So sánh 390 px không tràn ngang', await noOverflow(pB));
  await shot(pB, 's3-so-sanh.png', true);
  await go(A, '#/thanh-tich/nhom', '#phCard');
  check('A (nộp trước) mở thẻ Nhóm: đã nhận +10 XP "Học cùng nhau"', /em đã nhận \+10 XP/.test(await A.textContent('#phCard')), await A.textContent('#phCard'));

  // ---------- chế độ tối + máy tính ----------
  const dark = await newPage(browser, '', true);
  await login(dark, 'HS0001', '0101');
  await go(dark, '#/hoi-dap/' + encodeURIComponent(qid), '#hdMsgs');
  await shot(dark, 's6b-cau-hoi-toi.png', true);
  const pcA = await newPage(browser, 'pc');
  await login(pcA, 'HS0001', '0101');
  await go(pcA, '#/thanh-tich/nhom', '#hdZone #hdList');
  await shot(pcA, 's1b-the-nhom-may-tinh.png', true);

  // ---------- cài đặt thầy (màn 10) + tắt Hỏi đáp ----------
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.waitForSelector('text=Hỏi đáp trong nhóm');
  const sett = await pc.textContent('#app');
  check('Cài đặt: 5 dòng Pha 16', ['Hỏi đáp trong nhóm', 'Phòng học chung', 'XP mỗi lần giảng', 'XP giảng tối đa', 'Từ cấm trong hỏi đáp'].every((t) => sett.includes(t)));
  await pc.evaluate(() => document.querySelector('[data-k="CHO_HOI_DAP"], #s_CHO_HOI_DAP') && document.querySelector('[data-k="CHO_HOI_DAP"], #s_CHO_HOI_DAP').scrollIntoView());
  await shot(pc, 's10-gv-cai-dat.png');
  await hook('set?k=CHO_HOI_DAP&v=KHONG');
  await hook('set?k=CHO_PHONG_HOC&v=KHONG');
  await A.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); });
  await go(A, '#/', '#homeMain'); // tải lại cấu hình máy chủ trước (chưa có cấu hình thì Sổ tay chờ một nhịp)
  await A.waitForTimeout(800);
  await go(A, '#/so-tay', '.nb-tabs');
  await A.click('#nbTabList');
  await A.click(`[data-nbopen="${E}#2"]`);
  await A.waitForTimeout(800);
  check('Tắt Hỏi đáp: Sổ tay không còn nút Hỏi nhóm', !(await A.$('.gm-hd-nb')));
  await go(A, '#/thanh-tich/nhom', '#nhCard');
  await A.waitForTimeout(500);
  check('Tắt Hỏi đáp + Phòng: thẻ Nhóm như Pha 13', !(await A.$('#hdZone')));
  return finish(browser);
})().catch((e) => { console.error(e); process.exit(1); });
