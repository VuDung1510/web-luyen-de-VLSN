// Kiểm thử độc lập Pha 15 (vai KIỂM THỬ) — giao diện như học sinh thật (ca biên, ca phá).
// Tự chạy dev-server trong cùng tiến trình (cổng riêng) để ghi thẳng vào Sheet giả như thầy sửa tay:
//   PORT=8841 HS_MAU=20 node tests/pha15-kiem-thu.e2e.js [thư mục ảnh]
// Tự tắt dev-server khi xong. Không dùng dữ liệu thật; tên học sinh do HS_MAU tự sinh.
process.env.PORT = process.env.PORT || '8841';
process.env.HS_MAU = process.env.HS_MAU || '20';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const dev = require('./dev-server');
const g = dev.g;

const BASE = 'http://localhost:' + process.env.PORT;
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha15-kt');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], results = [], ghiNhan = [];
let pageErr = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (!cond && info ? ' — ' + info : '')); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const note = (name, info) => { results.push('• GHI NHẬN ' + name + (info ? ' — ' + info : '')); ghiNhan.push(name); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full, type: 'jpeg', quality: 70 });
const txt = (p, sel) => p.$eval(sel, (e) => e.innerText).catch(() => '');
const enc = encodeURIComponent;
const call = (a, b) => { const r = g.call(a, b || {}); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
const HOUR = 3600e3, MIN = 60e3;
const fmt = (ms) => { const d = new Date(ms + 7 * HOUR); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };
const clearSrvCache = () => { Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; }); g.__MEMO(); };
/** Ghi thẳng một ô HocSinh (như thầy sửa tay trên Sheet). */
function setHs(id, cot, v) {
  const d = g._sheets.HocSinh._data(), H = d[0]; let c = H.indexOf(cot);
  if (c < 0) { H.push(cot); c = H.length - 1; }
  d.find((r) => r[0] === id)[c] = v; clearSrvCache();
}

async function newPage(browser, vp, dark, oldAssets) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
  if (dark) opt.colorScheme = 'dark';
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => pageErr.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) pageErr.push('console: ' + m.text()); });
  page.on('dialog', (d) => { pageErr.push('dialog: ' + d.message()); d.dismiss(); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  if (oldAssets && oldAssets['index.html']) await page.route((u) => u.pathname === '/', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: oldAssets['index.html'] }));
  if (oldAssets) { // trang cũ (trước Pha 15 giao diện) còn mở trong máy em, máy chủ đã lên 1.16.0
    await page.route(/\/assets\/(js\/(app|common|admin)\.js|css\/style\.css)/, (r) => {
      const f = new URL(r.request().url()).pathname.slice(1);
      r.fulfill({ status: 200, contentType: /css$/.test(f) ? 'text/css' : 'text/javascript', body: oldAssets[f] });
    });
  }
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
  await page.waitForSelector('#homeMain, .exam-card');
}
async function go(page, hash, sel, keepCache) {
  if (!keepCache) await page.evaluate(() => { App.clearCache(); localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); });
  await page.goto(BASE + '/#/' + hash);
  await page.reload();
  try { await page.waitForSelector(sel, { timeout: 15000 }); } catch (e) {
    await shot(page, 'loi-' + hash.replace(/\W+/g, '_') + '.jpg');
    throw new Error('Không thấy ' + sel + ' ở #/' + hash + ': ' + (await txt(page, '#app')).slice(0, 300));
  }
  await page.waitForTimeout(300);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
/** Phần tử có nội dung tràn khỏi khung của nó (chữ dài không xuống dòng). */
const tranTrong = (page, sel) => page.$$eval(sel, (a) => a.filter((x) => x.offsetParent && x.scrollWidth > x.clientWidth + 1).map((x) => (x.className || x.tagName) + ':' + x.scrollWidth + '>' + x.clientWidth));
const nhoHon44 = (page, sel) => page.$$eval(sel, (a) => a.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return { t: (x.id || x.getAttribute('aria-label') || x.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((r) => r.h < 44));
const tuongPhan = (page, sel) => page.$eval(sel, (el) => {
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  let n = el, bg = null;
  while (n && n.nodeType === 1) { const b = rgb(getComputedStyle(n).backgroundColor); if (b.length >= 3 && (b[3] === undefined || b[3] > 0.5)) { bg = b; break; } n = n.parentElement; }
  bg = bg || [255, 255, 255];
  const a = lum(rgb(getComputedStyle(el).color)), b = lum(bg);
  return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 10) / 10;
});
const inDlg = (page) => page.evaluate(() => !!(document.activeElement && document.activeElement.closest('#ldBdDlg')));

async function finish(browser) {
  console.log(results.join('\n'));
  if (pageErr.length) console.log('\nLỗi trang:\n- ' + [...new Set(pageErr)].join('\n- '));
  await browser.close();
  dev.server.close();
  if (errors.length) { console.error('\nKIỂM THỬ PHA 15 E2E — KHÔNG ĐẠT ' + errors.length + ':\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('\nKIỂM THỬ PHA 15 E2E ĐẠT — ' + results.filter((r) => r[0] === '✓').length + ' kiểm tra, ' + ghiNhan.length + ' ghi nhận');
  process.exit(0);
}

(async () => {
  await new Promise((r) => (dev.server.listening ? r() : dev.server.once('listening', r)));
  const browser = await chromium.launch();
  const hs = (await hook('hs')).filter((x) => x.pin !== '?');
  const a1 = hs.filter((x) => x.lop === '12A1'), a2 = hs.filter((x) => x.lop === '12A2');
  const me = a1[0];
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_NHIEM_VU&v=KHONG');
  const aTok = call('loginAdminPassword', { password: dev.adminPw }).token;
  const tok = {};
  hs.forEach((x) => { tok[x.id] = call('loginPin', { studentId: x.id, pin: x.pin }).token; });
  const copy = (o) => {
    const src = call('adminGetExam', { token: aTok, examId: 'DEMAU' });
    const id = call('adminSaveExam', { token: aTok, exam: Object.assign({}, src.exam, { id: '', soLanLam: 0, trangThai: 'MO' }, o), questions: src.questions }).id;
    g.__MEMO(); return id;
  };
  const keyOf = {};
  g.readTable_('CauHoi').forEach((q) => { (keyOf[String(q.examId)] = keyOf[String(q.examId)] || {})[String(q.stt)] = q; });
  const lam = (sid, examId, r, phut) => {
    const s = call('startExam', { token: tok[sid], examId });
    const ans = {};
    s.questions.forEach((q, j) => {
      const d = (keyOf[examId] || keyOf.DEMAU)[q.stt] || {}; const dung = j < Math.round(s.questions.length * r);
      if (q.loai === 'DS') ans[q.stt] = dung ? String(d.dapAn).toUpperCase().replace(/Đ/g, 'D').replace(/[^DS]/g, '').split('') : ['D', 'D', 'D', 'D'];
      else if (q.loai === 'TL') ans[q.stt] = dung ? String(d.dapAn).split('|')[0].trim() : '999';
      else ans[q.stt] = dung ? String(d.dapAn).trim() : (String(d.dapAn).trim() === 'A' ? 'B' : 'A');
    });
    g._tua((phut || 7) * MIN);
    return call('submitExam', { token: tok[sid], attemptToken: s.attemptToken, answers: ans });
  };
  // đề
  const TD = copy({ tieuDe: 'Thi đua tuần — kiểm thử', loaiDe: 'THI_DUA', lop: '' });
  const TD1 = copy({ tieuDe: 'Thi đua riêng 12A1', loaiDe: 'THI_DUA', lop: '12A1' });
  const LT = copy({ tieuDe: 'Luyện tập — kiểm thử', loaiDe: 'LUYEN_TAP' });
  g.readTable_('CauHoi').forEach((q) => { (keyOf[String(q.examId)] = keyOf[String(q.examId)] || {})[String(q.stt)] = q; });

  // biệt danh biên: HTML ghi tay trên Sheet, 20 ký tự rộng, 20 ký tự nhiều dấu
  const xssId = a1[2].id, rongId = a1[3].id, dauId = a1[4].id;
  setHs(xssId, 'Biệt danh', '<img src=x onerror="window.__xss=1">');
  call('adminBietDanhSua', { token: aTok, id: rongId, ten: 'WWWWWWWWWW WWWWWWWWW' });
  call('adminBietDanhSua', { token: aTok, id: dauId, ten: 'Mặt Phẳng Nghiêng Ổn' });
  // tên thật có ký tự HTML (thầy nhập) cho bảng Kiểm tra
  const htmlHs = call('adminSaveStudent', { token: aTok, student: { hoTen: '<b>Tên</b> <i onmouseover=x>Lạ</i>', lop: '12A1', ngaySinh: '03/03/2008' } }).id;
  tok[htmlHs] = call('loginPin', { studentId: htmlHs, pin: g.pinOf_(g.findStudent_(htmlHs)) }).token;
  // bài làm
  hs.slice(0, 14).forEach((x, i) => lam(x.id, TD, x.id === me.id ? 0.1 : 0.3 + (i % 6) * 0.1));
  [xssId, rongId, dauId].forEach((id) => lam(id, TD1, 0.9));
  lam(me.id, LT, 0.5);
  lam(htmlHs, 'DEMAU', 0.9);
  clearSrvCache();

  // ======== G-KT1 XSS + tràn ngang 390 (sáng) ========
  const page = await newPage(browser);
  await login(page, me.id, me.pin);
  await go(page, 'bang-xep-hang/' + enc(TD1), '#xhList');
  const t1 = await txt(page, '#xhList');
  check('G-KT1 biệt danh có HTML (ghi tay trên Sheet) hiện nguyên chữ, không chạy mã', !(await page.evaluate(() => window.__xss)) && t1.includes('<img src=x') && !(await page.$('#xhList img[src="x"]')), t1.replace(/\s+/g, ' ').slice(0, 80));
  check('G-KT2 biệt danh 20 ký tự rộng (WWW…) / nhiều dấu: 390 px không tràn ngang', await noOverflow(page));
  check('G-KT2 chữ trong dòng hạng không tràn khỏi ô', (await tranTrong(page, '#xhList li, #xhList .t, #xhList .n')).length === 0, (await tranTrong(page, '#xhList li, #xhList .t, #xhList .n')).join(','));
  await shot(page, 'kt15-01-bd-dai-html-390.jpg', true);
  if (await page.$('#ldBdDlg')) await page.keyboard.press('Escape'); // hộp mời chọn biệt danh lần đầu: em đóng lại
  await go(page, 'bang-xep-hang/xp-tuan', '#xhPham');
  await page.click('[data-xhpham="truong"]');
  await page.waitForSelector('[data-xhpham="truong"].on');
  await page.waitForSelector('#xhList');
  check('G-KT1 XP tuần (cả trường): không chạy mã, không tràn', !(await page.evaluate(() => window.__xss)) && await noOverflow(page));
  // tên thật có HTML ở bảng Kiểm tra
  await go(page, 'bang-xep-hang/DEMAU', '#xhList');
  check('G-KT1 bảng Kiểm tra: tên thật có ký tự HTML hiện nguyên chữ', (await txt(page, '#xhList')).includes('<b>Tên</b>') && !(await page.$('#xhList i[onmouseover]')));

  // ======== G-KT3 Mở Xếp hạng lần đầu: có mời chọn biệt danh không (đặc tả §2, Q3) ========
  const p5 = await newPage(browser);
  await login(p5, a1[5].id, a1[5].pin);
  await go(p5, 'bang-xep-hang/' + enc(TD), '#xhList');
  await p5.waitForTimeout(1200);
  if (!(await p5.$('#ldBdDlg'))) note('G-KT3 (L-N2)', 'mở mục Xếp hạng lần đầu (đề Thi đua): hộp "Chọn biệt danh" KHÔNG tự hiện — đặc tả §2/Q3 ghi "lần đầu em mở đề Thi đua / Luyện tập hoặc mục Xếp hạng"');
  else check('G-KT3 mở Xếp hạng lần đầu: hộp chọn biệt danh hiện', true);
  await p5.context().close();

  // ======== G-KT4 Bàn phím trong hộp biệt danh: Tab / Shift+Tab, Enter, Esc, trả focus ========
  const p6 = await newPage(browser, 'mb', true);
  await login(p6, a1[6].id, a1[6].pin);
  await go(p6, 'bang-xep-hang/' + enc(TD), '#xhList');
  await p6.waitForSelector('#ldBdDlg', { timeout: 5000 }).catch(() => {});
  check('G-KT4 hộp mời chọn mở ở bảng xếp hạng đề Thi đua lần đầu (tối)', !!(await p6.$('#ldBdDlg')));
  let tabOk = true;
  for (let i = 0; i < 14; i++) { await p6.keyboard.press('Tab'); if (!(await inDlg(p6))) tabOk = false; }
  for (let i = 0; i < 6; i++) { await p6.keyboard.press('Shift+Tab'); if (!(await inDlg(p6))) tabOk = false; }
  check('G-KT4 Tab 14 lần, Shift+Tab 6 lần: focus không ra khỏi hộp', tabOk);
  await p6.focus('#ldBdIn');
  await p6.keyboard.type('Fuckboy Photon');
  await p6.keyboard.press('Enter');
  await p6.waitForTimeout(600);
  const loiFb = await txt(p6, '#ldBdErr');
  if (!loiFb) note('L-V4 (giao diện)', 'gõ "Fuckboy Photon" + Enter: được nhận, không báo lỗi (từ cấm ghép liền lọt bộ lọc)');
  else check('G-KT4 Enter trong ô gõ: gửi, báo lỗi, hộp vẫn mở, focus về ô gõ', !!(await p6.$('#ldBdDlg')) && (await p6.evaluate(() => document.activeElement.id)) === 'ldBdIn', loiFb);
  if (await p6.$('#ldBdDlg')) {
    await p6.fill('#ldBdIn', 'ab');
    await p6.keyboard.press('Enter');
    check('G-KT4 gõ 2 ký tự: báo "3–20 ký tự" ngay, không gọi máy chủ', /3–20/.test(await txt(p6, '#ldBdErr')));
    await p6.keyboard.press('Escape');
    await p6.waitForTimeout(200);
    check('G-KT4 Esc khi đang gõ: đóng hộp', !(await p6.$('#ldBdDlg')));
  }
  await go(p6, 'lam-bai/' + enc(TD), '#ldNoteDoi');
  await p6.focus('#ldNoteDoi');
  await p6.keyboard.press('Enter');
  await p6.waitForSelector('#ldBdDlg');
  check('G-KT4 mở bằng bàn phím (Enter trên "Đổi biệt danh"): focus vào hộp', await inDlg(p6));
  await p6.keyboard.press('Escape');
  await p6.waitForTimeout(200);
  check('G-KT4 Esc: focus trở về link "Đổi biệt danh"', (await p6.evaluate(() => document.activeElement && document.activeElement.id)) === 'ldNoteDoi');
  // ô bấm trong hộp (tối)
  await p6.click('#ldNoteDoi'); await p6.waitForSelector('#ldBdDlg'); await p6.waitForTimeout(700); // chờ hiệu ứng phóng to
  const nho = await nhoHon44(p6, '#ldBdDlg button');
  check('G-KT5 hộp biệt danh: mọi nút cao ≥ 44 px', nho.length === 0, JSON.stringify(nho));
  check('G-KT5 hộp tối: chữ lỗi / chữ phụ đọc được (tương phản ≥ 4,5)', (await tuongPhan(p6, '#ldBdDlg .muted')) >= 4.5, String(await tuongPhan(p6, '#ldBdDlg .muted')));
  await shot(p6, 'kt15-02-hop-bd-toi.jpg');
  await p6.keyboard.press('Escape');

  // ======== G-KT6 Hai em đặt cùng một biệt danh gần như cùng lúc (hai máy) ========
  const pa = await newPage(browser), pb = await newPage(browser, 'pc');
  await login(pa, a1[7].id, a1[7].pin); await login(pb, a1[8].id, a1[8].pin);
  for (const p of [pa, pb]) { await go(p, 'thanh-tich', '#gmHero'); await p.waitForSelector('#ldBdDoi'); await p.click('#ldBdDoi'); await p.waitForSelector('#ldBdIn'); await p.fill('#ldBdIn', 'Quả Táo Rơi Nhanh'); }
  await Promise.all([pa.click('#ldBdOk'), pb.click('#ldBdOk')]);
  await pa.waitForTimeout(1200);
  const da = !(await pa.$('#ldBdDlg')), db = !(await pb.$('#ldBdDlg'));
  const eb = await txt(da ? pb : pa, '#ldBdErr');
  check('G-KT6 hai em cùng bấm lưu một biệt danh: đúng 1 em được, em kia báo "Đã có bạn dùng"', (da !== db) && /Đã có bạn/.test(eb), `a:${da} b:${db} ${eb}`);
  await shot(da ? pb : pa, 'kt15-03-trung-biet-danh.jpg');
  await pa.context().close(); await pb.context().close();

  // ======== G-KT7 Đề Kiểm tra: đúng phút đóng đề ========
  const T = Math.ceil((g.Date.now() + 10 * MIN) / MIN) * MIN;
  const KT = copy({ tieuDe: 'Kiểm tra 15 phút — đóng sắp tới', loaiDe: 'KIEM_TRA', ketThuc: fmt(T) });
  g.readTable_('CauHoi').forEach((q) => { (keyOf[String(q.examId)] = keyOf[String(q.examId)] || {})[String(q.stt)] = q; });
  lam(a1[1].id, KT, 0.8, 3); lam(me.id, KT, 0.5, 3);
  clearSrvCache();
  await go(page, 'bang-xep-hang/' + enc(KT), '#xhCho');
  check('G-KT7 trước giờ đóng: khung chờ, có điểm em đã nộp, không có tên bạn', /Em đã nộp/.test(await txt(page, '#xhCho')) && !(await txt(page, '#app')).includes(a1[1].hoTen));
  // sau sửa L-V3: bảng mở lúc giờ đóng + thời gian làm bài + 2 phút
  const MO = T + (Number(call('adminGetExam', { token: aTok, examId: KT }).exam.thoiGian) + 2) * MIN;
  g._tua(MO - 1000 - g.Date.now()); clearSrvCache();
  await go(page, 'bang-xep-hang/' + enc(KT), '#xhCho');
  check('G-KT7 1 giây trước lúc mở bảng: vẫn chờ', !!(await page.$('#xhCho')));
  g._tua(1000); clearSrvCache();
  // trang đang mở, KHÔNG xóa đệm máy em: bấm lại vào mục Xếp hạng
  await go(page, 'bang-xep-hang/' + enc(KT), '#xhList', true);
  check('G-KT7 đúng lúc mở bảng, trang còn đệm cũ: tự cập nhật sang bảng tên thật', (await txt(page, '#xhList')).includes(a1[1].hoTen) && !(await page.$('#xhCho')));
  await shot(page, 'kt15-04-kt-vua-dong.jpg', true);

  // ======== G-KT8 Học sinh lớp khác gõ URL đề không dành cho mình ========
  const pk = await newPage(browser);
  await login(pk, a2[0].id, a2[0].pin, '12A2');
  await go(pk, 'bang-xep-hang/' + enc(TD1), '#app .card');
  await pk.waitForTimeout(800);
  const tk = await txt(pk, '#app');
  check('G-KT8 lớp 12A2 vào URL bảng đề "Thi đua riêng 12A1": không thấy bảng, không lộ biệt danh', !(await pk.$('#xhList')) && !tk.includes('WWWWWWWWWW') && !tk.includes('Mặt Phẳng'), tk.slice(0, 160));
  check('G-KT8 thông báo dễ hiểu (Không tìm thấy đề), không lỗi JS', /Không tìm thấy đề/.test(tk), tk.slice(0, 120));
  await shot(pk, 'kt15-05-url-lop-khac.jpg');
  await go(pk, 'lam-bai/' + enc(TD1), '#app h1, #app .card');
  await pk.waitForTimeout(800);
  check('G-KT8 lớp 12A2 vào URL làm đề riêng 12A1: không có nút bắt đầu', !(await pk.$('#btnStart')) && !(await pk.$('#ldNote')), (await txt(pk, '#app')).slice(0, 120));
  // đề Thi đua mở mọi lớp: 12A2 vào được, bảng tính chung
  await go(pk, 'bang-xep-hang/' + enc(TD), '#xhList');
  check('G-KT8 đề Thi đua mọi lớp: 12A2 thấy bảng chung', /\/14/.test(await txt(pk, '#xhMe')) || (await txt(pk, '#xhMo')).includes('14 bạn'), await txt(pk, '#xhMo'));
  await pk.context().close();

  // ======== G-KT9 Xem bảng không ghi Sheet ========
  await fetch(BASE + '/__stats?reset=1');
  for (const h of ['bang-xep-hang/' + enc(TD), 'bang-xep-hang/' + enc(LT), 'bang-xep-hang/DEMAU', 'bang-xep-hang/xp-tuan']) await go(page, h, '#xhMo');
  const st = await (await fetch(BASE + '/__stats')).json();
  check('G-KT9 mở 4 bảng (Thi đua, Luyện tập, Kiểm tra, XP tuần): 0 lần ghi Sheet', Object.keys(st.writes).length === 0, JSON.stringify(st.writes) + ' / ' + JSON.stringify(st.actions));

  // ======== G-KT10 Thành tích: biệt danh 20 ký tự rộng, nút Đổi ========
  const pr = await newPage(browser);
  await login(pr, a1[3].id, a1[3].pin);
  await go(pr, 'thanh-tich', '#gmHero');
  await pr.waitForSelector('#ldBdRow:not(.hidden)');
  check('G-KT10 Thành tích: biệt danh "WWWWWWWWWW WWWWWWWWW" không tràn 390 px', await noOverflow(pr) && (await tranTrong(pr, '#ldBdRow, #ldBdRow b')).length === 0);
  const doi = await nhoHon44(pr, '#ldBdDoi');
  if (doi.length) note('G-KT10 (L-N3)', 'nút "Đổi" biệt danh ở Thành tích cao ' + doi[0].h + ' px (< 44 px, dùng btn-sm) — đặc tả §Kiểm thử: "nút cao từ 44 px"');
  const xhNho = [];
  await go(pr, 'bang-xep-hang/xp-tuan', '#xhPham');
  xhNho.push(...await nhoHon44(pr, '#xhSeg a, #xhPham button'));
  check('G-KT10 thanh Theo đề | XP tuần và Lớp | Cả trường cao ≥ 44 px', xhNho.length === 0, JSON.stringify(xhNho));
  await shot(pr, 'kt15-06-thanh-tich-bd-dai.jpg');
  await pr.context().close();

  // ======== G-KT11 Chế độ tối: nhãn loại, dòng của em ========
  const pd = await newPage(browser, 'mb', true);
  await login(pd, me.id, me.pin);
  await go(pd, '', '#homeMain');
  const cr = [];
  for (const c of ['kt', 'td', 'lt']) { const sel = '.gm-ld-loai.' + c; if (await pd.$(sel)) cr.push(c + '=' + await tuongPhan(pd, sel)); }
  check('G-KT11 tối: nhãn loại đề đọc được (≥ 4,5)', cr.every((x) => +x.split('=')[1] >= 4.5), cr.join(' '));
  await go(pd, 'bang-xep-hang/' + enc(TD), '#xhList');
  check('G-KT11 tối: dòng của em (nền tô) đọc được (≥ 4,5)', (await tuongPhan(pd, '#xhList li.me .t')) >= 4.5, String(await tuongPhan(pd, '#xhList li.me .t')));
  check('G-KT11 tối 390: không tràn', await noOverflow(pd));
  await shot(pd, 'kt15-07-xh-toi.jpg', true);
  await pd.context().close();

  // ======== G-KT12 1280: bảng + quản trị học sinh có biệt danh HTML ========
  const pc = await newPage(browser, 'pc');
  await pc.goto(BASE + '/admin.html#/');
  await pc.reload();
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', dev.adminPw); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
  await pc.goto(BASE + '/admin.html#/hoc-sinh'); await pc.reload();
  await pc.waitForSelector('[data-bdsua]');
  const stTxt = await txt(pc, '#stTable');
  check('G-KT12 thầy: biệt danh HTML hiện nguyên chữ, không chạy mã', !(await pc.evaluate(() => window.__xss)) && stTxt.includes('<img src=x'));
  // thầy sửa biệt danh thành tên thật của em khác → báo lỗi ngay trong hộp
  await pc.click(`[data-bdsua="${a1[9].id}"]`);
  await pc.waitForSelector('#bdTen');
  await pc.fill('#bdTen', a1[10].hoTen);
  await pc.click('#bdLuu');
  await pc.waitForTimeout(800);
  const conHop = !!(await pc.$('#bdTen'));
  const thong = await pc.evaluate(() => document.body.innerText);
  check('G-KT12 thầy đặt biệt danh = tên thật em khác: bị từ chối, có thông báo', /Đã có bạn/.test(thong), conHop ? 'hộp còn mở' : 'hộp đã đóng');
  await shot(pc, 'kt15-08-gv-trung-ten.jpg');
  await pc.keyboard.press('Escape');
  await pc.context().close();

  // ======== G-KT14 1280×800 tối: bảng Thi đua + XP tuần ========
  const pw = await newPage(browser, 'pc', true);
  await login(pw, rongId, a1[3].pin);
  await go(pw, 'bang-xep-hang/' + enc(TD1), '#xhList');
  check('G-KT14 1280 tối: bảng Thi đua có dòng em (biệt danh dài), không tràn', await noOverflow(pw) && /WWWWWWWWWW WWWWWWWWW \(em\)/.test(await txt(pw, '#xhList li.me')));
  await shot(pw, 'kt15-12-pc-toi-thi-dua.jpg');
  await go(pw, 'bang-xep-hang/xp-tuan', '#xhPham');
  check('G-KT14 1280 tối: XP tuần không tràn, có "Tuần trước" hoặc ghi chú em', await noOverflow(pw) && !!(await pw.$('#xhMe')));
  await pw.context().close();

  // ======== G-KT13 Trang cũ (trước Pha 15) còn mở, máy chủ 1.16.0 ========
  const rev = '2442829'; // máy chủ Pha 15, giao diện còn Pha 14
  const old = {};
  ['assets/js/app.js', 'assets/js/common.js', 'assets/js/admin.js', 'assets/css/style.css', 'index.html'].forEach((f) => { old[f] = execSync(`git show ${rev}:${f}`, { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 26 }).toString(); });
  const KT2 = copy({ tieuDe: 'Kiểm tra còn mở (trang cũ)', loaiDe: 'KIEM_TRA', ketThuc: fmt(g.Date.now() + 3 * 24 * HOUR) });
  g.readTable_('CauHoi').forEach((q) => { (keyOf[String(q.examId)] = keyOf[String(q.examId)] || {})[String(q.stt)] = q; });
  lam(me.id, KT2, 0.6, 3); clearSrvCache();
  const po = await newPage(browser, 'mb', false, old);
  await login(po, me.id, me.pin);
  await go(po, 'bang-xep-hang', '#bExam');
  await po.waitForTimeout(600);
  const o1 = await txt(po, '#app');
  await shot(po, 'kt15-09-trang-cu-tong-hop.jpg', true);
  await go(po, 'bang-xep-hang/' + enc(TD), '#bExam');
  await po.waitForTimeout(600);
  const o2 = await txt(po, '#app');
  const tenTrong = await po.$$eval('tbody tr td:nth-child(2)', (a) => a.length > 0 && a.every((td) => !td.innerText.trim()));
  await shot(po, 'kt15-10-trang-cu-thi-dua.jpg', true);
  await go(po, 'bang-xep-hang/' + enc(KT2), '#bExam');
  await po.waitForTimeout(600);
  const o3 = await txt(po, '#app');
  await shot(po, 'kt15-11-trang-cu-kiem-tra-cho.jpg', true);
  const loiCu = [];
  if (/Chưa có ai làm bài/.test(o1)) loiCu.push('"Tổng hợp" báo "Chưa có ai làm bài"');
  if (/undefined/.test(o2) || tenTrong) loiCu.push('đề Thi đua: cột Họ tên và Lớp trống (máy chủ trả biệt danh, trang cũ đọc hoTen)');
  if (/undefined/.test(o3)) loiCu.push('đề Kiểm tra chưa đóng: "' + (o3.match(/[^\n]*undefined[^\n]*/) || [''])[0].trim() + '"');
  const tdRow = (o2.split('\n').find((l) => /^\s*(🥇|1)\b/.test(l)) || '').trim();
  if (loiCu.length) note('G-KT13 (L-N4)', 'trang cũ (giao diện Pha 14) + máy chủ 1.16.0: ' + loiCu.join('; ') + (tdRow ? '; dòng 1 bảng Thi đua: "' + tdRow + '"' : ''));
  check('G-KT13 trang cũ + máy chủ mới: không lộ tên thật ở đề Thi đua, không lỗi JS', !hs.some((x) => o2.includes(x.hoTen)));
  await po.context().close();

  await finish(browser);
})().catch(async (e) => { console.error(e); console.log(results.join('\n')); try { dev.server.close(); } catch (x) { /* bỏ qua */ } process.exit(1); });
