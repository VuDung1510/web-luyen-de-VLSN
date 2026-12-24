// Kiểm thử độc lập Pha 16 (vai KIỂM THỬ) — giao diện như học sinh thật: bàn phím, chế độ tối, 390 px, ô bấm ≥ 44 px,
// ảnh PNG trong suốt / ảnh rất lớn, so sánh đề chung không lộ tên, báo cáo → ẩn ngay, máy chủ cũ.
// Cần dev-server MỚI (có học sinh giả):     PORT=8899 HS_MAU=8 node tests/dev-server.js
// và (tuỳ chọn) máy chủ cũ:                 PORT=8898 SERVER_COMPAT=1.8.0 node tests/dev-server.js
// Chạy: PORT=8899 COMPAT_PORT=8898 node tests/pha16-kiem-thu.e2e.js [thư mục ảnh]
// Mã kiểm tra G-…; "GHI NHẬN" = lỗi tìm thấy, in ra nhưng không làm hỏng bộ test. PIN lấy từ /__hs của máy chủ giả, không ghi vào file.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8899);
const COMPAT_BASE = process.env.COMPAT_PORT ? 'http://localhost:' + process.env.COMPAT_PORT : '';
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha16-kiem-thu');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], results = [], notes = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const note = (ma, msg) => { notes.push(ma + ': ' + msg); results.push('  GHI NHẬN ' + ma + ' — ' + msg); };
const hook = (q, base) => fetch((base || BASE) + '/__' + q).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full, type: 'jpeg', quality: 60 }).catch(() => {});
const DAP = ['A', 'B', 'C', 'D', 'A', 'B'];
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 };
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
async function login(page, sid, pin, base) {
  await page.goto((base || BASE) + '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#selClass option[value="12A1"]', { state: 'attached' });
  await page.selectOption('#selClass', '12A1');
  await page.waitForSelector(`#selStudent option[value="${sid}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', sid);
  await page.fill('#pin', pin);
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
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const api = (page, a, b) => page.evaluate(([a, b]) => App.api(a, b), [a, b]);
/** Phần tử đang focus nằm trong selector? */
const focusIn = (page, sel) => page.evaluate((s) => { const a = document.activeElement; return !!(a && a.closest(s)); }, sel);
const focusDesc = (page) => page.evaluate(() => { const a = document.activeElement; return a ? (a.id ? '#' + a.id : a.tagName.toLowerCase() + (a.className ? '.' + String(a.className).split(' ')[0] : '')) + ' "' + (a.textContent || '').trim().slice(0, 30) + '"' : 'null'; });
/** Chiều cao nhỏ nhất của các phần tử bấm được trong sel (bỏ phần tử ẩn). */
const minH = (page, sel) => page.evaluate((s) => {
  const out = [];
  document.querySelectorAll(s).forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.height) out.push([Math.round(r.height), Math.round(r.width), (e.id || e.textContent || '').trim().slice(0, 24)]); });
  out.sort((a, b) => a[0] - b[0]); return out;
}, sel);
/** Tương phản chữ/nền (WCAG) của các phần tử khớp sel → [{t, ratio}] thấp nhất trước. */
const contrast = (page, sel) => page.evaluate((s) => {
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(',').map((x) => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c && c.a > 0.5) return c; } return rgb(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255 }; };
  const out = [];
  document.querySelectorAll(s).forEach((e) => {
    if (!e.offsetParent || !(e.textContent || '').trim()) return;
    const fg = rgb(getComputedStyle(e).color), bg = bgOf(e);
    const L1 = lum(fg), L2 = lum(bg), r = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    out.push({ t: (e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 30), ratio: Math.round(r * 100) / 100 });
  });
  return out.sort((a, b) => a.ratio - b.ratio);
}, sel);
async function lamPhong(page) {
  await page.waitForSelector('.timer', { timeout: 15000 });
  for (const q of await page.$$('.q')) {
    const n = +((/Câu thử (\d)/.exec(await q.innerText()) || [])[1] || 1);
    const o = await q.$(`[data-opt="${DAP[n - 1]}"]`); if (o) await o.click();
  }
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(500);
}
/** Tạo file ảnh trong trình duyệt (canvas) → ghi ra đĩa. kind: 'png-trong' | 'nhieu' */
async function taoAnh(page, file, kind, w, h) {
  const b64 = await page.evaluate(([kind, w, h]) => new Promise((ok) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (kind === 'png-trong') {
      g.clearRect(0, 0, w, h); g.fillStyle = '#000'; g.font = 'bold 80px sans-serif'; g.fillText('F = ma', 60, 200);
      return c.toBlob((b) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.readAsDataURL(b); }, 'image/png');
    }
    const im = g.createImageData(w, h); const d = im.data;
    let s = 12345; for (let i = 0; i < d.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s & 255; d[i + 1] = (s >> 8) & 255; d[i + 2] = (s >> 16) & 255; d[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    c.toBlob((b) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.readAsDataURL(b); }, 'image/jpeg', 0.95);
  }), [kind, w, h]);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return fs.statSync(file).size;
}
/** Bấm Tab n lần; trả về các phần tử đã đi qua + có lần nào focus ra ngoài sel. */
async function tabWalk(page, n, sel, shift) {
  const seen = []; let out = 0;
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab');
    seen.push(await focusDesc(page));
    if (sel && !(await focusIn(page, sel))) out++;
  }
  return { seen, out };
}

(async () => {
  const browser = await chromium.launch();
  const tmp = path.join(SHOTS, '_tam'); fs.mkdirSync(tmp, { recursive: true });

  // ---------- dựng dữ liệu: nhóm 4 bạn, đề Luyện tập đã đóng ----------
  const hs = (await hook('hs')).filter((x) => x.lop === '12A1' && x.pin !== '?' && x.id !== 'HS0001');
  if (hs.length < 3) throw new Error('Cần HS_MAU ≥ 8');
  const [B, C, D] = hs;
  const TEN_A = 'Học Sinh Mẫu';
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_NHIEM_VU&v=KHONG');
  await hook(`nh?ids=HS0001,${B.id},${C.id},${D.id}&ten=Photon&lop=12A1`);
  const E = (await hook('p16?m=de&ten=' + encodeURIComponent('Ôn tập Dao động'))).data.id;
  await hook(`p16?m=lam&sid=HS0001&de=${E}&sai=1,2,3`);
  await hook(`p16?m=lam&sid=${B.id}&de=${E}&sai=1,2`);
  await hook(`p16?m=lam&sid=${C.id}&de=${E}&sai=1`);
  await hook(`p16?m=lam&sid=${D.id}&de=${E}&sai=1,2,3`);
  await hook(`p16?m=dong&de=${E}`);

  const A = await newPage(browser);
  await login(A, 'HS0001', '0101');
  // A hỏi câu 1 (có công thức)
  const q1 = await api(A, 'hoiDapHoi', { key: E + '#1', noiDung: 'Sao câu này ra A vậy mọi người? $T = 2\\pi\\sqrt{m/k}$' });
  // D hỏi câu 3: chuỗi dài không dấu cách + công thức rất dài (kiểm 390 px)
  const pD = await newPage(browser);
  await login(pD, D.id, D.pin);
  const dai = 'Mìnhkhônghiểuchỗnày' + 'x'.repeat(140);
  const ct = '$' + Array.from({ length: 20 }, (_, i) => `\\dfrac{m_${i}}{k_${i}}`).join('+') + '$';
  const q3 = await api(pD, 'hoiDapHoi', { key: E + '#3', noiDung: dai + ' ' + ct });

  // ---------- G-1 trang câu hỏi bằng bàn phím (B giảng) ----------
  const pB = await newPage(browser);
  await login(pB, B.id, B.pin);
  await go(pB, '#/hoi-dap/' + encodeURIComponent(q1.id), '#hdGiangBtn');
  await pB.evaluate(() => document.activeElement && document.activeElement.blur());
  const w1 = await tabWalk(pB, 40);
  check('G-1a Trang câu hỏi: Tab tới được nút "✍️ Giảng"', w1.seen.some((x) => /#hdGiangBtn/.test(x)), w1.seen.join(' | '));
  await pB.focus('#hdGiangBtn');
  await pB.keyboard.press('Enter');
  await pB.waitForSelector('#hdTa');
  check('G-1b Enter trên "Giảng" → con trỏ vào ô chữ', await focusIn(pB, '#hdTa'), await focusDesc(pB));
  const w2 = await tabWalk(pB, 6, null);
  const anhPhim = w2.seen.some((x) => /hdAnh|Thêm ảnh/.test(x));
  if (!anhPhim) note('K-PHIM-ANH', 'nút "📷 Thêm ảnh" không tới được bằng Tab (là <label> bọc <input hidden>) — em dùng bàn phím / trình đọc màn hình không gửi ảnh được. Sau ô chữ, Tab đi: ' + w2.seen.slice(0, 4).join(' | '));
  check('G-1c (ghi nhận) đi Tab sau ô chữ không lỗi', true);
  await pB.fill('#hdTa', 'Chu kì $T = 2\\pi\\sqrt{\\dfrac{m}{k}}$ chỉ phụ thuộc m và k nên chọn A nhé bạn.');
  await pB.waitForTimeout(400);
  await pB.focus('#hdGui');
  await pB.keyboard.press('Enter');
  await pB.waitForFunction(() => document.querySelectorAll('#hdMsgs .gm-hd-msg').length === 2);
  check('G-1d Gửi lời giảng bằng Enter', true);
  const hB = await minH(pB, '#app button:not([disabled]), #app a.btn, #app .gm-hd-flag');
  const nho = hB.filter((x) => x[0] < 44);
  check('G-1e Trang câu hỏi: nút cao ≥ 44 px', !nho.length, JSON.stringify(nho));

  // ---------- G-2 ảnh PNG trong suốt → nền trắng; ảnh rất lớn; file không phải ảnh ----------
  await pB.click('#hdGiangBtn');
  await pB.waitForSelector('#hdAnh', { state: 'attached' });
  const png = path.join(tmp, 'trong.png');
  await taoAnh(pB, png, 'png-trong', 800, 400);
  await pB.setInputFiles('#hdAnh', png);
  await pB.waitForSelector('#hdPh .gm-hd-ph img', { timeout: 20000 });
  const px = await pB.evaluate(() => new Promise((ok) => {
    const im = document.querySelector('#hdPh .gm-hd-ph img'); const go = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); ok([...g.getImageData(5, 5, 1, 1).data].slice(0, 3)); };
    if (im.complete) go(); else im.onload = go;
  }));
  check('G-2a ảnh PNG trong suốt → nén JPEG nền trắng (không đen)', px.every((v) => v > 230), JSON.stringify(px));
  const big = path.join(tmp, 'nhieu.jpg');
  const bigSize = await taoAnh(pB, big, 'nhieu', 6000, 4500);
  await pB.click('#hdBoAnh');
  await pB.waitForFunction(() => !document.querySelector('#hdPh .gm-hd-ph'));
  const t0 = Date.now();
  await pB.setInputFiles('#hdAnh', big);
  await pB.waitForFunction(() => /KB|MB/.test((document.querySelector('#hdPh') || {}).textContent || '') || document.querySelector('.toast.err'), null, { timeout: 60000 }).catch(() => {});
  const phTxt = await pB.textContent('#hdPh').catch(() => '');
  const toastTxt = await pB.$$eval('.toast.err', (a) => a.map((x) => x.textContent).join(' | ')).catch(() => '');
  const kb = +((/(\d+) KB/.exec(phTxt) || [])[1] || 0);
  console.log('    (thông tin) ảnh lớn → ' + (phTxt || '').replace(/\s+/g, ' ').trim() + (toastTxt ? ' / báo: ' + toastTxt : ''));
  check(`G-2b ảnh nhiễu 6000×4500 (${Math.round(bigSize / 1048576)} MB): nén < 600 KB hoặc báo "quá lớn", không treo (${Math.round((Date.now() - t0) / 100) / 10} giây)`, (kb > 0 && kb < 600) || /quá lớn/.test(toastTxt), phTxt + ' / ' + toastTxt);
  if (/quá lớn/.test(toastTxt)) {
    const conAnh = await pB.$('#hdPh .gm-hd-ph img');
    check('G-2c ảnh bị từ chối → không giữ ảnh cũ ngầm (khung ảnh trống)', !conAnh, 'vẫn còn ảnh trong khung');
  }
  const txt = path.join(tmp, 'gia.jpg'); fs.writeFileSync(txt, 'đây không phải ảnh');
  await pB.setInputFiles('#hdAnh', txt);
  await pB.waitForTimeout(800);
  const t2 = await pB.$$eval('.toast.err', (a) => a.map((x) => x.textContent).join(' | '));
  check('G-2d file .jpg giả (chữ) → báo "Không đọc được ảnh"', /Không đọc được ảnh/.test(t2), t2);
  await shot(pB, 'kt16-01-giang-anh.jpg', true);
  await pB.goto(BASE + '/#/');

  // ---------- G-3 báo cáo → ẩn ngay với người báo và cả nhóm ----------
  const pC = await newPage(browser);
  await login(pC, C.id, C.pin);
  await go(pC, '#/hoi-dap/' + encodeURIComponent(q1.id), '[data-hdbc]');
  const fl = await minH(pC, '[data-hdbc]');
  check('G-3a nút 🚩 Báo cáo ≥ 44 px', fl.every((x) => x[0] >= 44 && x[1] >= 44), JSON.stringify(fl));
  const flags = await pC.$$('[data-hdbc]');
  await flags[flags.length - 1].click();
  await pC.waitForSelector('[data-close="ok"]');
  if (!(await focusIn(pC, '.modal'))) note('K-PHIM-XN', 'hộp xác nhận "Báo cáo lời này?" mở ra nhưng focus vẫn ở nút 🚩 phía sau (' + (await focusDesc(pC)) + '); em dùng bàn phím phải Tab qua cả trang mới tới nút "Báo cáo"');
  await pC.click('[data-close="ok"]');
  await pC.waitForSelector('.gm-hd-hide', { timeout: 8000 });
  check('G-3c C báo cáo → lời ẩn ngay trên trang C, ghi "chờ thầy xem"', /chờ thầy xem/.test(await pC.textContent('.gm-hd-hide')));
  await go(A, '#/hoi-dap/' + encodeURIComponent(q1.id), '#hdMsgs');
  const aMsgs = await A.textContent('#hdMsgs');
  check('G-3d A (người hỏi) mở lại: lời bị báo cáo ẩn, không còn chữ giảng', /chờ thầy xem/.test(aMsgs) && !/Chu kì/.test(aMsgs), aMsgs.slice(0, 200));
  await go(pB, '#/hoi-dap/' + encodeURIComponent(q1.id), '#hdMsgs');
  const bMsgs = await pB.textContent('#hdMsgs');
  console.log('    (thông tin) B (người giảng bị báo cáo) thấy: ' + (/chờ thầy xem/.test(bMsgs) ? 'lời mình đang ẩn' : 'lời mình bình thường'));
  await shot(pC, 'kt16-02-bao-cao-an.jpg', true);

  // ---------- G-4 390 px không tràn ngang (chuỗi dài, công thức dài) ----------
  await go(pB, '#/hoi-dap/' + encodeURIComponent(q3.id), '#hdMsgs');
  await pB.waitForTimeout(500);
  check('G-4a câu hỏi có chuỗi 160 ký tự liền + công thức dài: 390 px không tràn ngang', await noOverflow(pB), await pB.evaluate(() => document.documentElement.scrollWidth));
  await shot(pB, 'kt16-03-chuoi-dai-390.jpg', true);
  await go(pB, '#/thanh-tich/nhom', '#hdZone #hdList');
  check('G-4b thẻ Nhóm (có câu hỏi dài) 390 px không tràn ngang', await noOverflow(pB), await pB.evaluate(() => document.documentElement.scrollWidth));
  const hN = await minH(pB, '#phZone button:not([disabled]), #phZone a.btn, #hdZone button:not([disabled]), #hdZone a.btn, #hdZone .gm-hd-li');
  check('G-4c thẻ Nhóm: nút / dòng câu hỏi cao ≥ 44 px', hN.every((x) => x[0] >= 44), JSON.stringify(hN.filter((x) => x[0] < 44)));

  // ---------- G-5 hộp hẹn bằng bàn phím ----------
  await go(A, '#/thanh-tich/nhom', '#phZone #phCard');
  const henSel = (await A.$('#hdChungBtn')) ? '#hdChungBtn' : '#phHenBtn';
  await A.focus(henSel);
  await A.keyboard.press('Enter');
  await A.waitForSelector('#phOk');
  await A.waitForTimeout(200);
  check('G-5a mở hộp hẹn bằng Enter → focus nằm trong hộp', await focusIn(A, '.modal'), await focusDesc(A));
  const modalRole = await A.$eval('.modal', (m) => [m.getAttribute('role'), m.getAttribute('aria-modal'), m.getAttribute('aria-labelledby')]);
  check('G-5b hộp có role=dialog, aria-modal, tiêu đề (aria-labelledby)', modalRole[0] === 'dialog' && modalRole[1] === 'true' && !!modalRole[2], JSON.stringify(modalRole));
  const tw = await tabWalk(A, 20, '.modal');
  if (tw.out) note('K-PHIM-HOP', `hộp hẹn không giữ focus: bấm Tab 20 lần thì ${tw.out} lần focus ra ngoài hộp (trang phía sau) — ví dụ: ${tw.seen.filter((x, i) => i < 20).slice(-4).join(' | ')}`);
  const tws = await tabWalk(A, 20, '.modal', true);
  if (tws.out) note('K-PHIM-HOP', `Shift+Tab 20 lần: ${tws.out} lần ra ngoài hộp`);
  // mũi tên trong nhóm "Giờ hẹn" (role=radiogroup)
  await A.focus('[data-phgio]');
  const truoc = await A.$eval('[data-phgio][aria-checked="true"]', (b) => b.dataset.phgio).catch(() => '');
  await A.keyboard.press('ArrowRight');
  await A.waitForTimeout(150);
  const sau = await A.$eval('[data-phgio][aria-checked="true"]', (b) => b.dataset.phgio).catch(() => '');
  if (truoc === sau) note('K-PHIM-RADIO', 'nhóm "Giờ hẹn" khai báo role="radiogroup"/"radio" nhưng phím mũi tên không đổi lựa chọn (phải Tab từng nút rồi Enter)');
  // chọn giờ bằng Space
  const nut = await A.$$('[data-phgio]');
  if (nut.length > 1) {
    await nut[nut.length - 1].focus();
    await A.keyboard.press('Space');
    await A.waitForTimeout(200);
    const chon = await A.$eval('[data-phgio][aria-checked="true"]', (b) => b.textContent).catch(() => '');
    check('G-5c chọn mốc giờ bằng phím Space → aria-checked đổi, focus giữ trên nút vừa chọn', !!chon && (await focusIn(A, '[data-phgio]')), chon + ' / ' + (await focusDesc(A)));
  }
  const hH = await minH(A, '.modal button, .modal select, .modal label');
  check('G-5d hộp hẹn: nút / lựa chọn cao ≥ 44 px', hH.every((x) => x[0] >= 44), JSON.stringify(hH.filter((x) => x[0] < 44)));
  await shot(A, 'kt16-04-hop-hen-ban-phim.jpg');
  await A.keyboard.press('Escape');
  await A.waitForTimeout(200);
  check('G-5e Esc đóng hộp', !(await A.$('.modal')));
  const ve = await focusIn(A, henSel);
  if (!ve) note('K-PHIM-HOP', 'đóng hộp hẹn bằng Esc: focus không trở về nút "' + henSel + '" mà ở ' + (await focusDesc(A)));
  // hẹn thật bằng bàn phím
  await A.focus(henSel);
  await A.keyboard.press('Enter');
  await A.waitForSelector('#phOk');
  await A.focus('#phOk');
  await A.keyboard.press('Enter');
  await A.waitForFunction(() => /Mở lúc/.test((document.querySelector('#phCard') || {}).textContent || ''), null, { timeout: 10000 });
  check('G-5f Hẹn cả nhóm bằng Enter → thẻ phòng "Mở lúc …"', true);

  // ---------- G-6 đề chung: so sánh không lộ tên / mã / điểm bạn ----------
  const cur = await api(A, 'hoiDapNhom').then((v) => v.phongView.cur);
  const now = (await hook('p16?m=now')).now;
  await hook('tua?ms=' + Math.max(0, cur.gio - now + 60000));
  const bodies = [];
  pB.on('response', async (r) => { try { if (r.request().method() === 'POST') { const tx = await r.text(); if (/"soNop"/.test(tx)) bodies.push(tx); } } catch (e) { /* bỏ qua */ } });
  for (const P of [A, pB]) {
    await go(P, '#/thanh-tich/nhom', '[data-phlam]');
    await P.click('[data-phlam]');
    await lamPhong(P);
  }
  await pB.click('#phRes a.btn-primary');
  await pB.waitForSelector('.gm-hd-ss');
  await pB.waitForTimeout(500);
  const ssTxt = await pB.textContent('#app');
  const ten = [TEN_A, C.hoTen, D.hoTen, ...[TEN_A, C.hoTen, D.hoTen].map((x) => x.split(' ').slice(-1)[0])];
  const lo = ten.filter((x) => ssTxt.includes(x));
  check('G-6a so sánh: không có tên bạn nào trên màn hình', !lo.length, lo.join(', '));
  const raw = bodies.join(' ');
  const loMa = ['HS0001', C.id, D.id, TEN_A].filter((x) => raw.includes(x));
  check('G-6b so sánh: dữ liệu máy chủ gửi về không có mã / tên bạn', !loMa.length, loMa.join(', '));
  check('G-6c so sánh 390 px không tràn ngang', await noOverflow(pB));
  await shot(pB, 'kt16-05-so-sanh.jpg', true);

  // ---------- G-7 chế độ tối ----------
  const dk = await newPage(browser, '', true);
  await login(dk, C.id, C.pin);
  await go(dk, '#/hoi-dap/' + encodeURIComponent(q1.id), '#hdMsgs');
  await dk.click('#hdGiangBtn').catch(() => {});
  await dk.waitForTimeout(400);
  const bg = await dk.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const cr = await contrast(dk, '#hdCard p, #hdCard .who, #hdCard .muted, .gm-hd-tag, .gm-hd-hide, #hdGiangCard label, #hdGiangCard .muted, #hdCard .btn, .gm-nh-foot span');
  const thap = cr.filter((x) => x.ratio < 4.5);
  check('G-7a chế độ tối: nền tối', /rgb\((\d+), (\d+), (\d+)\)/.test(bg) && bg.match(/\d+/g).slice(0, 3).every((v) => +v < 80), bg);
  check('G-7b chế độ tối: chữ trang câu hỏi tương phản ≥ 4,5', !thap.length, JSON.stringify(thap.slice(0, 5)));
  const ta = await dk.$eval('#hdTa', (e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color]).catch(() => null);
  check('G-7c chế độ tối: ô soạn nền tối chữ sáng', !!ta && ta[0].match(/\d+/g).slice(0, 3).every((v) => +v < 100) && ta[1].match(/\d+/g).slice(0, 3).every((v) => +v > 150), JSON.stringify(ta));
  await shot(dk, 'kt16-06-toi-cau-hoi.jpg', true);
  await go(dk, '#/thanh-tich/nhom', '#hdZone #hdList');
  const cr2 = await contrast(dk, '#phZone b, #phZone .muted, #phZone h3, #hdZone b, #hdZone .muted, #hdZone .gm-hd-tag, #hdZone .gm-hd-n, #hdZone .gm-hd-li span, #hdZone h3');
  const thap2 = cr2.filter((x) => x.ratio < 4.5);
  check('G-7d chế độ tối: thẻ Nhóm (3 khối) tương phản ≥ 4,5', !thap2.length, JSON.stringify(thap2.slice(0, 5)));
  await shot(dk, 'kt16-07-toi-the-nhom.jpg', true);

  // ---------- G-8 máy tính 1280: không vỡ bố cục ----------
  const pc = await newPage(browser, 'pc');
  await login(pc, D.id, D.pin);
  await go(pc, '#/hoi-dap/' + encodeURIComponent(q3.id), '#hdMsgs');
  check('G-8 1280 px: câu hỏi dài không tràn ngang', await noOverflow(pc));

  // ---------- G-9 máy chủ cũ 1.8.0 ----------
  if (COMPAT_BASE) {
    const old = await newPage(browser);
    await login(old, 'HS0001', '0101', COMPAT_BASE);
    for (const h of ['#/hoi-dap/H1', '#/hoi-nhom/' + encodeURIComponent('DEMAU#1'), '#/phong/P1']) {
      await old.goto(COMPAT_BASE + '/' + h); await old.waitForTimeout(1200);
      const t = await old.textContent('#app');
      check('G-9 máy chủ cũ: ' + h + ' → không có giao diện Pha 16, không lỗi', !(await old.$('#hdCard, #hdZone, #hdSoan, .gm-hd-nb, .gm-hd-ss')) && !/hoiDap|phongSoSanh|Unknown action|không hỗ trợ/i.test(t), t.slice(0, 120));
    }
    await old.goto(COMPAT_BASE + '/#/so-tay'); await old.waitForTimeout(1500);
    check('G-9 máy chủ cũ: Sổ tay không có nút Hỏi nhóm', !(await old.$('.gm-hd-nb')));
    await shot(old, 'kt16-08-may-chu-cu.jpg');
  }

  console.log(results.join('\n'));
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\npha16-kiem-thu.e2e: ${results.filter((x) => x.startsWith('✓')).length} đạt, ${results.filter((x) => x.startsWith('✗')).length} không đạt, ${notes.length} ghi nhận`);
  if (errors.length) { console.error('\nKHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
