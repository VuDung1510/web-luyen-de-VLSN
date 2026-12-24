// Kiểm thử độc lập Pha 17 (vai KIỂM THỬ) — giao diện: ca biên như học sinh thật (đề 19 câu, mốc, lượt 2, rời trang 3 lần,
// túi thẻ đầy, mở đủ 8 nền, nền chưa mở, chúc mừng bằng bàn phím, lớp khác, thầy bỏ thưởng, hết 7 ngày, tắt Thành tích,
// tương phản 8 nền ở hai chế độ màu, 390 / 1280 px, máy chủ cũ).
// Cần dev-server MỚI (có học sinh giả):     PORT=8897 HS_MAU=8 node tests/dev-server.js
// và (tuỳ chọn) máy chủ cũ:                 PORT=8896 SERVER_COMPAT=1.8.0 node tests/dev-server.js
// Chạy: PORT=8897 ADMIN_PW=<mật khẩu dev-server in ra> [COMPAT_PORT=8896] node tests/pha17-kiem-thu.e2e.js [thư mục ảnh]
// Mã kiểm tra G-…; "GHI NHẬN" = lỗi tìm thấy, in ra nhưng không làm hỏng bộ test. PIN lấy từ /__hs của máy chủ giả, không ghi vào file.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8897);
const COMPAT_BASE = process.env.COMPAT_PORT ? 'http://localhost:' + process.env.COMPAT_PORT : '';
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha17-kiem-thu');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], results = [], notes = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const note = (ma, msg) => { notes.push(ma + ': ' + msg); results.push('  GHI NHẬN ' + ma + ' — ' + msg); };
const hook = (q, base) => fetch((base || BASE) + '/__' + q).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full, type: 'jpeg', quality: 60 }).catch(() => {});
const DAP = ['A', 'B', 'C', 'D', 'A', 'B'];
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');
const NEN = ['binhMinh', 'daiDuong', 'rungThong', 'hoangHon', 'cucQuang', 'dungNham', 'thienHa', 'cauVong'];
const enc = encodeURIComponent;

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 };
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
async function login(page, h, base) {
  await page.goto((base || BASE) + '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' });
  await page.selectOption('#selClass', h.lop);
  await page.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', h.id);
  await page.fill('#pin', h.pin);
  await page.click('#btnLogin');
  await page.waitForSelector('#homeMain');
}
async function go(page, hash, sel, base) {
  await page.evaluate(() => App.clearCache && App.clearCache()).catch(() => {});
  await page.goto((base || BASE) + '/' + hash);
  await page.reload();
  if (sel) await page.waitForSelector(sel, { timeout: 15000 });
  await page.waitForTimeout(300);
}
const closePop = async (p) => { if (await p.$('.overlay [data-close="ok"]')) await p.click('.overlay [data-close="ok"]'); };
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const focusIn = (page, sel) => page.evaluate((s) => { const a = document.activeElement; return !!(a && a.closest(s)); }, sel);
const txt = (p, sel) => p.textContent(sel).catch(() => '');
/** Rời trang một lần (giả chuyển tab): visibilityState hidden → visible. */
const roiTrang = (p) => p.evaluate(async () => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
  document.dispatchEvent(new Event('visibilitychange'));
  await new Promise((r) => setTimeout(r, 120));
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  document.dispatchEvent(new Event('visibilitychange'));
  await new Promise((r) => setTimeout(r, 200));
});
/** Làm đề trên giao diện: sai các câu trong "sai", rời trang "roi" lần, ở lại "phut" phút rồi nộp. */
async function lamUi(page, examId, sai, phut, roi) {
  await go(page, '#/lam-bai/' + enc(examId), '#btnStart');
  await page.waitForTimeout(500);
  if (!(await page.inputValue('#goal').catch(() => 'x'))) await page.fill('#goal', '8');
  await page.click('#btnStart');
  await page.waitForSelector('.timer', { timeout: 15000 });
  for (const q of await page.$$('.q')) {
    const n = +((/Câu thử (\d+)/.exec(await q.innerText()) || [])[1] || 1);
    const d = DAP[(n - 1) % DAP.length];
    const o = await q.$(`[data-opt="${sai.includes(n) ? (d === 'A' ? 'B' : 'A') : d}"]`);
    if (o) await o.click();
  }
  for (let i = 0; i < (roi || 0); i++) { await roiTrang(page); await page.waitForTimeout(300); }
  await hook('tua?ms=' + phut * 60000);
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForSelector('#gmXp', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(400);
}
const deMoi = async (ten, n, ket) => (await hook(`p16?m=de&n=${n || 20}&loai=KIEM_TRA&ten=${enc(ten)}` + (ket ? '&ket=' + enc(ket) : ''))).data.id;
const lamHook = (sid, de, sai) => hook(`p16?m=lam&sid=${sid}&de=${de}&sai=${(sai || []).join(',')}&phut=11`);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** Tương phản thấp nhất giữa màu chữ và các điểm màu của nền dải (8 nền tên). */
const nenContrast = (page) => page.evaluate((ds) => {
  const rgb = (s) => s.split(',').map((x) => parseFloat(x));
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const out = {};
  ds.forEach((k) => {
    const s = document.createElement('span'); s.className = 'gm-td-nen nen-' + k; s.textContent = 'Tên thử'; document.body.appendChild(s);
    const cs = getComputedStyle(s), fg = rgb(/rgba?\(([^)]+)\)/.exec(cs.color)[1]);
    const stops = Array.from(cs.backgroundImage.matchAll(/rgba?\(([^)]+)\)/g)).map((m) => rgb(m[1]));
    out[k] = stops.length ? Math.min(...stops.map((b) => { const L1 = lum(fg), L2 = lum(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); })) : 0;
    s.remove();
  });
  return out;
}, NEN);

function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    const ok = results.filter((r) => r.startsWith('✓')).length, ko = results.filter((r) => r.startsWith('✗')).length;
    console.log(`\npha17-kiem-thu.e2e: ${ok} đạt, ${ko} không đạt, ${notes.length} ghi nhận`);
    if (notes.length) console.log('Ghi nhận:\n- ' + notes.join('\n- '));
    if (errors.length) { console.error('\nKHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
  });
}

(async () => {
  const browser = await chromium.launch();
  const all = await hook('hs');
  const a1 = all.filter((x) => x.lop === '12A1' && x.pin !== '?');
  const a2 = all.filter((x) => x.lop !== '12A1' && x.pin !== '?');
  const [me, B, C, D] = a1, E = a2[0];
  if (!D || !E) throw new Error('Cần HS_MAU ≥ 8 (4 em 12A1 và 1 em lớp khác có PIN)');
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_NHIEM_VU&v=KHONG');
  for (const [sid, nv] of [[me.id, 'tinhTu'], [B.id, 'meo'], [C.id, 'cu'], [D.id, 'meo'], [E.id, 'cu']]) await hook(`xp?sid=${sid}&xp=300&nhanVat=${nv}`);
  await hook(`nh?ids=${me.id},${B.id}&ten=Photon&lop=12A1`);
  const XA = '31/12/2099 21:00';

  // ---------- G-1 đề Kiểm tra 19 câu: không có dòng thưởng ----------
  const A = await newPage(browser);
  await login(A, me);
  const KT19 = await deMoi('Kiểm tra 19 câu', 19, XA);
  await lamUi(A, KT19, [], 11);
  check('G-1 đề Kiểm tra 19 câu, 10 điểm: không có dòng thưởng điểm cao', !(await A.$('#tdRes')), await txt(A, '#tdRes'));

  // ---------- G-2 đề Kiểm tra đầu tiên (20 câu): "mốc của em" ----------
  const KT1 = await deMoi('Kiểm tra 1 — mốc', 20, XA);
  await lamUi(A, KT1, range(1, 8), 11); // 6,0
  const r1 = await txt(A, '#tdRes');
  check('G-2 đề Kiểm tra đầu tiên: "Bài này là mốc của em: 6" + "từ 7 là Bứt phá"', /mốc của em: 6/.test(r1) && /từ 7\)/.test(r1), r1);
  check('G-2 không có Bứt phá ở đề đầu', !/Bứt phá!/.test(r1));
  await shot(A, 'g2-moc.jpg');

  // ---------- G-3 lượt 2 ----------
  await lamUi(A, KT1, [], 11);
  const r2 = await txt(A, '#tdRes');
  check('G-3 lượt 2 (10 điểm): "Lượt 2 không tính thưởng điểm cao", không Bứt phá / Đỉnh', /Làm lại không tính/.test(r2) && !/Bứt phá!|mốc Đỉnh/.test(r2), r2);

  // ---------- G-4 rời trang 3 lần (B) ----------
  const pB = await newPage(browser);
  await login(pB, B);
  await lamHook(B.id, KT1, range(1, 10)); // mốc 5
  const KT2 = await deMoi('Kiểm tra 2 — rời trang', 20, XA);
  await lamUi(pB, KT2, [], 11, 3);
  const r3 = await txt(pB, '#tdRes');
  check('G-4 rời trang 3 lần (10 điểm): "rời trang từ 3 lần nên không xét"', /rời trang từ 3 lần/.test(r3) && !/Bứt phá!/.test(r3), r3);
  await shot(pB, 'g4-roi-trang-3.jpg');
  const KT2b = await deMoi('Kiểm tra 2b — rời 2 lần', 20, XA);
  await lamUi(pB, KT2b, [], 11, 2);
  const r3b = await txt(pB, '#tdRes');
  check('G-4b rời trang 2 lần (10 điểm) sau bài 10 điểm bị loại: vẫn xét (báo mốc Đỉnh), không Bứt phá vì bài bị loại vẫn là mốc', /mốc Đỉnh/.test(r3b) && !/không tính thưởng/.test(r3b), r3b);
  if (/Bứt phá!/.test(r3b)) note('K-UI-MOC', 'bài rời trang 3 lần không được tính làm mốc điểm tốt nhất');

  // ---------- G-5 túi thẻ đầy + Đỉnh chờ "khi đề đóng" (đề không có giờ đóng) ----------
  await hook(`ch?sid=${me.id}&the=3&so=2&hoc=-1,0`);
  const KT3 = await deMoi('Kiểm tra giữa kỳ — đóng bằng tay', 20);
  await lamUi(A, KT3, [1, 2], 11); // 9,0: 6 → 9
  const r4 = await txt(A, '#tdRes');
  check('G-5 Bứt phá 6 → 9 khi đã có 3 thẻ: "Túi thẻ giữ lửa đã đầy (3/3)"', /Bứt phá! 6 → 9/.test(r4) && /đã đầy \(3\/3\)/.test(r4), r4);
  check('G-5 đề chưa có giờ đóng: "vinh danh … hiện khi đề đóng"', /hiện khi đề đóng/.test(r4), r4);
  check('G-5 kết quả 390 px không tràn ngang', await noOverflow(A));
  await A.evaluate(() => { const e = document.getElementById('tdRes'); if (e) e.scrollIntoView({ block: 'center' }); });
  await shot(A, 'g5-tui-day.jpg');
  await go(A, '#/thanh-tich/lich', '#clCach'); // Pha 23: trang Chuỗi ngày gộp vào Lịch
  const facts = (await txt(A, '#clChuoi')) + ' | ' + (await txt(A, '#clCach'));
  check('G-5 Lịch: thẻ giữ lửa 3/3 (không 4), nói rõ 1 thẻ thưởng', /3\/3 ?thẻ giữ lửa/.test(facts) && /thêm 1 thẻ thưởng Bứt phá/.test(facts), facts);

  // bạn cùng lớp: B 8,5 (Đỉnh), C 8,0 (không)
  await lamHook(B.id, KT3, [1, 2, 3]);
  await lamHook(C.id, KT3, [1, 2, 3, 4]);
  await go(A, '#/', '#gmHome');
  check('G-6 trước khi thầy đóng: chưa có thẻ Vinh danh', !(await A.$('#tdHome')));
  await hook(`p16?m=dong&de=${KT3}`);
  await hook('tua?ms=' + 31 * 60000);
  await go(A, '#/', '#gmHome');
  check('G-6 Đóng + 31 phút (trước Đóng + 32): chưa có thẻ, chưa khung', !(await A.$('#tdHome')) && !(await A.$('.td-vang')));
  await hook('tua?ms=' + 2 * 60000);

  // ---------- G-7 hộp chúc mừng bằng bàn phím ----------
  await go(A, '#/', '#gmHome');
  await A.waitForSelector('#tdPop', { timeout: 6000 }).catch(() => {});
  check('G-7 hộp chúc mừng hiện', !!(await A.$('#tdPop')));
  check('G-7 tiêu điểm nằm trong hộp', await focusIn(A, '.overlay'));
  let ra = 0;
  for (let i = 0; i < 4; i++) { await A.keyboard.press('Tab'); if (!(await focusIn(A, '.overlay'))) ra++; }
  await A.keyboard.press('Shift+Tab'); if (!(await focusIn(A, '.overlay'))) ra++;
  check('G-7 Tab / Shift+Tab không ra ngoài hộp', ra === 0, ra + ' lần ra ngoài');
  await A.keyboard.press('Escape');
  await A.waitForTimeout(300);
  check('G-7 Esc đóng hộp', !(await A.$('#tdPop')));
  await go(A, '#/', '#tdHome');
  await A.waitForTimeout(400);
  check('G-7 mở lại không hiện hộp lần nữa (đóng bằng Esc vẫn tính đã xem)', !(await A.$('#tdPop')));
  const card = await txt(A, '#tdHome');
  check('G-8 thẻ Vinh danh: em + B, không có C (8,0)', /\(em\)/.test(card) && (await A.$$('#tdHome .gm-td-grid .p')).length === 2 && !card.includes(C.hoTen), card);
  check('G-8 thẻ Vinh danh không có nền tên (Q6: chỉ tên thật)', !(await A.$('#tdHome .gm-td-nen')));
  await shot(A, 'g8-trang-chu.jpg', true);

  // ---------- G-9 lớp khác không thấy ----------
  const pE = await newPage(browser);
  await login(pE, E);
  await go(pE, '#/', '#gmHome');
  check('G-9 em lớp ' + E.lop + ': không có thẻ Vinh danh của 12A1', !(await pE.$('#tdHome')));
  await go(pE, '#/vinh-danh', null);
  await pE.waitForTimeout(800);
  const vdE = await txt(pE, '#app');
  check('G-9 em lớp khác mở #/vinh-danh: không thấy tên bạn 12A1', !vdE.includes(me.hoTen) && !vdE.includes(B.hoTen), vdE.slice(0, 200));

  // ---------- G-10 nền chưa mở bị chặn; mở đủ 8 nền (D) ----------
  const moThe = async (p) => { await go(p, '#/thanh-tich', '#gmThe'); await p.click('#gmThe'); await p.waitForSelector('#theEm #tdNv'); };
  await moThe(A);
  check('G-10 Thẻ của em: nền chưa mở không có ô chọn, chỉ ghi nền sắp mở', (await A.$$('#tdNens input')).length === 2 && /🔒/.test(await txt(A, '#tdNenSau')));
  const ep = await A.evaluate(() => App.api('nenTenChon', { nen: 'cauVong' }).then(() => 'được', (e) => e.message));
  check('G-10 gọi thẳng chọn nền chưa mở bị máy chủ chặn', ep !== 'được', ep);
  await hook('set?k=BUT_PHA_DIEM&v=0.25');
  const de40 = [];
  for (let i = 0; i <= 8; i++) de40.push(await deMoi('KT 40 câu ' + i, 40, XA));
  await lamHook(D.id, de40[0], range(1, 36)); // 1,0
  for (let i = 1; i <= 8; i++) await lamHook(D.id, de40[i], range(1, 36 - i));
  const pD = await newPage(browser);
  await login(pD, D);
  const KT9 = await deMoi('KT 40 câu lần 9', 40, XA);
  await lamUi(pD, KT9, range(1, 27), 11); // 3,25 > 3,0
  const r9 = await txt(pD, '#tdRes');
  check('G-10 Bứt phá lần 9: "em đã mở đủ 8 nền tên", không có nút "Dùng nền này"', /đã mở đủ 8 nền tên/.test(r9) && !(await pD.$('#tdRes [data-tdnen]')), r9);
  await moThe(pD);
  const nvD = await txt(pD, '#tdNv');
  check('G-10 Nhân vật: 8/8, không khóa, "Em đã mở đủ 8 nền tên.", Bứt phá 9 lần', /8\/8/.test(nvD) && (await pD.$$('#tdNens input')).length === 9 && /đã mở đủ 8 nền tên/.test(nvD) && /Bứt phá 9 lần/.test(nvD), nvD);
  await pD.click('#tdNens input[value="cauVong"]');
  await pD.waitForTimeout(800);
  check('G-10 chọn Cầu vồng: tên xem trước có nền', !!(await pD.$('#theTen .gm-td-nen.nen-cauVong')));
  check('G-10 Nhân vật 390 px không tràn ngang', await noOverflow(pD));
  await shot(pD, 'g10-du-8-nen.jpg', true);
  await hook('set?k=BUT_PHA_DIEM&v=1');

  // ---------- G-11 tương phản 8 nền, sáng và tối ----------
  const cS = await nenContrast(A);
  const K = await newPage(browser, 'm', true);
  await login(K, me);
  const cT = await nenContrast(K);
  const thap = (c) => Object.entries(c).filter(([, v]) => v < 4.5).map(([k, v]) => k + ' ' + v.toFixed(2));
  check('G-11 chữ trên 8 nền ≥ 4,5:1 (chế độ sáng)', !thap(cS).length, thap(cS).join(', '));
  check('G-11 chữ trên 8 nền ≥ 4,5:1 (chế độ tối)', !thap(cT).length, thap(cT).join(', '));
  await go(K, '#/vinh-danh', '#tdDs');
  check('G-11 #/vinh-danh tối 390 px không tràn ngang', await noOverflow(K));
  await shot(K, 'g11-vinh-danh-toi.jpg', true);

  // ---------- G-12 thầy bỏ Đỉnh của B → khung ở Nhóm mất; trả lại ----------
  const pc = await newPage(browser, 'pc');
  await pc.goto(BASE + '/admin.html#/');
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
  await pc.evaluate((id) => localStorage.setItem('ld_res_filter', JSON.stringify({ examId: id, lop: '', studentId: '' })), KT3);
  await pc.goto(BASE + '/admin.html#/ket-qua');
  await pc.reload();
  await pc.waitForSelector('#tdGvCard', { timeout: 15000 });
  const gv = await txt(pc, '#tdGvCard');
  check('G-12 Kết quả thầy: Đỉnh (2), Bứt phá (1) "Túi thẻ đầy"', /Đỉnh \(2\)/.test(gv) && /Bứt phá \(1\)/.test(gv) && /đầy/.test(gv), gv);
  await go(A, '#/thanh-tich/nhom', '.gm-nh-mem');
  await closePop(A);
  const vangTruoc = (await A.$$('.gm-nh-mem .td-vang')).length;
  await pc.click(`#tdGvCard [data-tdbo][aria-label$="${B.hoTen}"]`);
  await pc.waitForFunction(() => /Đỉnh \(1\)/.test(document.querySelector('#tdGvCard').textContent), null, { timeout: 8000 }).catch(() => {});
  await go(A, '#/thanh-tich/nhom', '.gm-nh-mem');
  const vangSau = (await A.$$('.gm-nh-mem .td-vang')).length;
  check('G-12 thầy bỏ Đỉnh của B: Nhóm bớt một khung vàng', vangSau === vangTruoc - 1, vangTruoc + ' → ' + vangSau);
  await go(A, '#/', '#tdHome');
  check('G-12 B rời thẻ Vinh danh', !(await txt(A, '#tdHome')).includes(B.hoTen));
  await pc.click(`#tdGvCard [data-tdbo][aria-label$="${B.hoTen}"]`);
  await pc.waitForFunction(() => /Đỉnh \(2\)/.test(document.querySelector('#tdGvCard').textContent), null, { timeout: 8000 }).catch(() => {});
  check('G-12 trả lại → Đỉnh (2)', /Đỉnh \(2\)/.test(await txt(pc, '#tdGvCard')));
  check('G-12 Kết quả 1280 px không tràn ngang', await noOverflow(pc));
  await shot(pc, 'g12-gv.jpg', true);

  // ---------- G-13 1280 px học sinh ----------
  const P = await newPage(browser, 'pc');
  await login(P, me);
  for (const [h, s] of [['#/', '#tdHome'], ['#/vinh-danh', '#tdDs'], ['#/thanh-tich', '#gmThe']]) {
    await go(P, h, s); await closePop(P);
    check('G-13 1280 px ' + h + ' không tràn ngang', await noOverflow(P));
  }
  await shot(P, 'g13-nhan-vat-1280.jpg', true);

  // ---------- G-14 tắt Thành tích: không vỡ, không thẻ ----------
  await hook('set?k=CHO_THANH_TICH&v=KHONG');
  await go(A, '#/', null);
  await A.waitForTimeout(800);
  check('G-14 tắt Thành tích: trang chủ không thẻ Vinh danh / khung vàng', !(await A.$('#tdHome')) && !(await A.$('.td-vang')));
  await go(A, '#/vinh-danh', null);
  await A.waitForTimeout(1000);
  check('G-14 tắt Thành tích: #/vinh-danh không vỡ (về trang chủ / không hiện danh sách)', !(await A.$('#tdDs')));
  await hook('set?k=CHO_THANH_TICH&v=CO');

  // ---------- G-15 hết 7 ngày ----------
  await hook('tua?ms=' + 7 * 86400e3);
  await go(A, '#/', '#gmHome');
  check('G-15 hết 7 ngày: không thẻ Vinh danh, không khung vàng', !(await A.$('#tdHome')) && !(await A.$('.td-vang')));
  await moThe(A);
  const nv2 = await txt(A, '#tdNv');
  check('G-15 Nhân vật: không còn "Khung vàng còn …", vẫn đếm Đỉnh 1 lần', !/Khung vàng/.test(nv2) && /Đỉnh 1 lần/.test(nv2), nv2);
  await go(A, '#/vinh-danh', '#tdDs');
  check('G-15 #/vinh-danh trống: lời mời "Đề Kiểm tra tới là cơ hội của em"', /cơ hội của em/.test(await txt(A, '#tdDs')));

  // ---------- G-16 máy chủ cũ ----------
  if (COMPAT_BASE) {
    const O = await newPage(browser);
    const hs0 = { id: 'HS0001', lop: '12A1', pin: '0101' }; // học sinh mẫu của máy chủ giả (PIN mẫu in ở log dev-server)
    await login(O, hs0, COMPAT_BASE);
    for (const h of ['#/', '#/vinh-danh', '#/thanh-tich']) {
      await go(O, h, null, COMPAT_BASE); await O.waitForTimeout(800);
      check('G-16 máy chủ cũ ' + h + ': không thẻ Vinh danh / khung / nền', !(await O.$('#tdHome, .td-vang, #tdNv, .gm-td-nen')));
    }
    check('G-16 máy chủ cũ: #/vinh-danh về trang chủ', /Chào \S/.test(await txt(O, '#app')));
  } else note('G-16', 'không chạy máy chủ cũ (thiếu COMPAT_PORT)');

  return finish(browser);
})().catch((e) => { console.error(e); process.exit(1); });
