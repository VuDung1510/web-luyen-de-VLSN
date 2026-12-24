// Kiểm thử độc lập Pha 9 (người kiểm thử) — giao diện, viết theo docs/spec/pha-9-phong-thi.md (TC-9.1 → 9.4, 9.9 (giao diện), 9.10 → 9.14).
// Tự chạy dev-server: máy chủ mới (PORT_NEW 8790) và giả lập 1.0.0 (PORT_OLD 8791). Mật khẩu quản trị đọc từ log dev-server (chỉ trong bộ nhớ).
//   node tests/pha9-kiem-thu.e2e.js [new|compat|all]
// Rời trang giả lập bằng cách ghi đè document.visibilityState rồi phát 'visibilitychange'; tải lại trang bằng page.reload().
// Ảnh: docs/bao-cao/anh/pha-9/NN-*.png. Học sinh B giả (PIN mặc định theo ngày sinh), câu hỏi tự soạn.
const { chromium } = require('playwright');
const { moDe } = require('./nav-helper');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const MODE = process.argv[2] || 'all';
const PORT_NEW = +(process.env.PORT_NEW || 8790);
const PORT_OLD = +(process.env.PORT_OLD || 8791);
const SHOTS = process.env.SHOTS || path.join(__dirname, '..', 'docs', 'bao-cao', 'anh', 'pha-9');
fs.mkdirSync(SHOTS, { recursive: true });

const R = {};
function verdict(tc, pass, evidence) {
  const e = R[tc] || (R[tc] = { pass: true, ev: [] });
  e.pass = e.pass && !!pass; e.ev.push((pass ? 'OK ' : 'FAIL ') + evidence);
  console.log(`  ${pass ? '✓' : '✗'} ${tc}: ${evidence}`);
}
const shot = (page, name, opts) => page.screenshot(Object.assign({ path: path.join(SHOTS, name + '.png') }, opts || {}));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];

function startServer(port, env) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(port)], { env: Object.assign({}, process.env, { PORT: String(port) }, env), stdio: ['ignore', 'pipe', 'pipe'] });
    procs.push(p);
    let out = '';
    p.stdout.on('data', (d) => { out += d; const m = out.match(/mật khẩu: (\S+)\)/); if (m) resolve({ proc: p, pw: m[1], base: 'http://localhost:' + port }); });
    p.stderr.on('data', (d) => { out += d; });
    p.on('exit', (c) => reject(new Error('dev-server thoát ' + c + ' ' + out.slice(0, 300))));
    setTimeout(() => reject(new Error('dev-server không khởi động')), 20000);
  });
}
async function api(base, action, body) {
  const r = await fetch(base + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ action }, body || {})) });
  const j = await r.json();
  if (!j.ok) throw new Error(action + ': ' + j.error);
  return j.data;
}
async function routeCdn(page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|lh3\.googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await page.route(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/, (r) => r.fulfill({ status: 200, body: '' }));
}
function watchErrors(page, sink, tag) {
  page.on('pageerror', (e) => sink.push(tag + ' pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) sink.push(tag + ' console: ' + m.text()); });
}
async function newPage(browser, vp, errs, tag, extra) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1, acceptDownloads: true }, extra || {}));
  const page = await ctx.newPage();
  await routeCdn(page);
  watchErrors(page, errs, tag);
  page.on('dialog', (d) => d.accept());
  return { ctx, page };
}
async function studentLogin(page, base, id, pin) {
  await page.goto(base + '/');
  await page.waitForSelector('#selClass option[value="12A1"]', { state: 'attached' });
  await page.selectOption('#selClass', '12A1');
  await page.waitForSelector(`#selStudent option[value="${id || 'HS0001'}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', id || 'HS0001');
  await page.fill('#pin', pin || '0101');
  await page.click('#btnLogin');
  await page.waitForSelector('#homeMain', { timeout: 15000 });
  await page.waitForTimeout(400);
}
async function adminLogin(page, base, pw) {
  await page.goto(base + '/admin.html');
  await page.fill('#pw', pw);
  await page.click('#btnLogin');
  await page.waitForSelector('text=Bài nộp mới nhất', { timeout: 15000 });
}
// Ô chính hoặc hàng của đề trên trang chủ (Pha 20)
const cardOf = (page, title) => page.locator('.exam-card, .exam-row').filter({ hasText: title }).last();
async function openIntro(page, title) {
  await moDe(page, title);
  await page.waitForSelector('#btnStart, .timer', { timeout: 15000 });
}
async function startFromIntro(page) {
  if (await page.$('.timer')) return;
  if (await page.$('#goal')) await page.click('[data-goal="8"]').catch(() => page.fill('#goal', '8'));
  await page.click('#btnStart');
  await page.waitForSelector('.timer', { timeout: 15000 });
  await page.waitForTimeout(300);
}
async function submitUI(page) {
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(300);
}
async function setVis(page, state) {
  await page.evaluate((st) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => st });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => st === 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
}
async function leave(page, ms) { await setVis(page, 'hidden'); await sleep(ms); await setVis(page, 'visible'); await page.waitForTimeout(250); }
const toasts = (page) => page.$$eval('.toast', (a) => a.map((x) => x.innerText));
const attemptLS = (page) => page.evaluate(() => { try { const a = JSON.parse(localStorage.ld_attempt || 'null'); if (a) { delete a.questions; delete a.attemptToken; } return a; } catch (e) { return null; } });
const nhapKeys = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => /^ld_nhap/.test(k)).map((k) => k + ':' + String(localStorage[k]).length));
function captureSubmits(page) {
  const list = [];
  page.on('request', (rq) => {
    if (rq.method() !== 'POST' || !/\/exec/.test(rq.url())) return;
    try { const b = JSON.parse(rq.postData() || '{}'); if (b.action === 'submitExam') list.push(b); } catch (e) { /* bỏ qua */ }
  });
  return list;
}
// Đếm điểm ảnh "mực" trong nửa trái / phải của canvas nháp
const inkCount = (page) => page.evaluate(() => {
  const c = document.querySelector('#toolDraft canvas'); if (!c) return null;
  const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data;
  let l = 0; let r = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 50 && d[i] + d[i + 1] + d[i + 2] < 600) { const px = (i / 4) % c.width; if (px < c.width / 2) l++; else r++; } }
  return { l, r };
});
async function drawMouse(page) {
  const b = await (await page.$('#toolDraft canvas')).boundingBox();
  await page.mouse.move(b.x + b.width * 0.1, b.y + b.height * 0.3);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(b.x + b.width * (0.1 + 0.03 * i), b.y + b.height * (0.3 + 0.03 * i));
  await page.mouse.up();
}
async function drawTouch(page) {
  const b = await (await page.$('#toolDraft canvas')).boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const pt = (fx, fy) => [{ x: b.x + b.width * fx, y: b.y + b.height * fy, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(0.6, 0.3) });
  for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(0.6 + 0.03 * i, 0.3 + 0.04 * i) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}
// Khung nổi có che nút Nộp bài?
const coverSubmit = (page) => page.evaluate(() => {
  const s = document.querySelector('#btnSubmit'); if (!s) return 'không có #btnSubmit';
  const r = s.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const hit = el && (el === s || s.contains(el));
  const ov = [...document.querySelectorAll('.tool-panel')].filter((p) => getComputedStyle(p).display !== 'none' && p.getBoundingClientRect().width > 0).map((p) => p.getBoundingClientRect()).filter((q) => !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom));
  return hit && !ov.length ? '' : 'nút Nộp bài bị che (' + (el ? el.className : 'null') + ', ' + ov.length + ' khung giao)';
});
// Máy tính: bấm phím trên màn hình
async function calc(page, keys) {
  for (const k of keys) await page.click(`#toolCalc [data-k="${k}"]`);
  await page.waitForTimeout(60);
  return page.$eval('#toolCalc .calc-res', (e) => e.textContent.trim());
}

// ======================================================================
async function runNew(browser) {
  console.log('== Máy chủ mới (cổng ' + PORT_NEW + ') ==');
  const S = await startServer(PORT_NEW, {});
  const base = S.base; const errs = [];
  const T = (await api(base, 'loginAdminPassword', { password: S.pw })).token;
  const TITLE = 'Đề mẫu — Vật lý 12 (6 câu)';

  // ---------- Điện thoại 390 (có cảm ứng) ----------
  const { page } = await newPage(browser, [390, 844], errs, 'hs390', { hasTouch: true });
  const subs = captureSubmits(page);
  await studentLogin(page, base);
  // TC-9.12 (đầu): đề chưa ai làm không hiện
  const card0 = await cardOf(page, TITLE).innerText();
  verdict('TC-9.12', !/bạn (khác )?đã làm/.test(card0), 'đề chưa ai làm: thẻ không có "bạn đã làm"');

  // ---------- TC-9.1 ----------
  await openIntro(page, TITLE);
  const intro = await page.$eval('main', (e) => e.innerText);
  verdict('TC-9.1', /Rời trang làm bài.*đếm/.test(intro), 'trang giới thiệu có dòng báo trước rời trang được đếm');
  await startFromIntro(page);
  await page.click('.q:nth-of-type(1) [data-opt="C"]').catch(() => {});
  await leave(page, 3000);
  const t1 = await toasts(page);
  verdict('TC-9.1', t1.some((x) => /rời trang làm bài \(lần 1\)/i.test(x)), 'quay lại lần 1: "' + (t1.find((x) => /lần/.test(x)) || t1.join('|')) + '"');
  await page.waitForTimeout(500);
  await leave(page, 5000);
  const t2 = await toasts(page);
  verdict('TC-9.1', t2.some((x) => /\(lần 2\)/.test(x)), 'quay lại lần 2: "' + (t2.find((x) => /lần 2/.test(x)) || t2.join('|')) + '"');
  const a1 = await attemptLS(page);
  verdict('TC-9.1', a1 && JSON.stringify(a1).includes('"n":2'), 'ld_attempt lưu số đếm: ' + JSON.stringify(a1 && (a1.roi || a1.roiTrang)));
  await submitUI(page);
  const sb1 = subs[subs.length - 1] || {};
  verdict('TC-9.1', sb1.roiTrang && sb1.roiTrang.n === 2 && sb1.roiTrang.s >= 7 && sb1.roiTrang.s <= 9, 'nộp gửi roiTrang=' + JSON.stringify(sb1.roiTrang));
  const res1 = (await api(base, 'adminResults', { token: T }))[0];
  verdict('TC-9.1', res1.roiTrang === 2 && res1.roiTrangGiay >= 7 && res1.roiTrangGiay <= 9, `KetQua: Số lần rời trang=${res1.roiTrang}, Giây rời trang=${res1.roiTrangGiay}`);
  const studentRes = await page.$eval('main', (e) => e.innerText);
  verdict('TC-9.4', !/Rời trang/i.test(studentRes), 'trang kết quả của học sinh không có "Rời trang"');
  const rid1 = res1.id;

  // ---------- TC-9.2 + TC-9.10 + TC-9.11 (cùng một lượt làm) ----------
  await page.goto(base + '/'); await page.waitForSelector('#homeMain'); await page.waitForTimeout(500);
  await openIntro(page, TITLE); await startFromIntro(page);
  verdict('TC-9.10', (await nhapKeys(page)).length === 0, 'lượt mới: chưa có ld_nhap');
  await leave(page, 1500);
  const nBefore = (await attemptLS(page)).roi;
  // Nháp: chuột + cảm ứng
  await page.click('#btnNhap'); await page.waitForSelector('#toolDraft canvas');
  const ta = await page.$eval('#toolDraft canvas', (c) => getComputedStyle(c).touchAction);
  await drawMouse(page); await drawTouch(page); await page.waitForTimeout(300);
  const ink1 = await inkCount(page);
  verdict('TC-9.10', ink1 && ink1.l > 20, 'vẽ bằng chuột: ' + (ink1 && ink1.l) + ' điểm ảnh mực (nửa trái)');
  verdict('TC-9.10', ink1 && ink1.r > 20, 'vẽ bằng cảm ứng (CDP touch): ' + (ink1 && ink1.r) + ' điểm ảnh mực (nửa phải); touch-action=' + ta);
  await shot(page, '12-lam-bai-nhap-390');
  await page.click('#toolDraft [data-close]'); await page.waitForTimeout(200);
  const closed = await page.$eval('#toolDraft', (e) => e.offsetParent === null || getComputedStyle(e).display === 'none').catch(() => true);
  await page.click('#btnNhap'); await page.waitForTimeout(400);
  const ink2 = await inkCount(page);
  verdict('TC-9.10', closed && ink2 && ink2.l > 20 && ink2.r > 20, `đóng (ẩn=${closed}) rồi mở lại vẫn còn hình: ${JSON.stringify(ink2)}`);
  await page.waitForTimeout(800); // chờ lưu
  const nk = await nhapKeys(page);
  verdict('TC-9.10', nk.length > 0, 'ld_nhap đã lưu: ' + nk.join(','));
  // TC-9.2: tải lại trang giữa bài
  await page.reload(); await page.waitForSelector('.timer'); await page.waitForTimeout(600);
  const nAfter = (await attemptLS(page)).roi;
  verdict('TC-9.2', nBefore && nBefore.n === 1 && nAfter && nAfter.n === 2, `trước tải lại roi=${JSON.stringify(nBefore)}, sau tải lại roi=${JSON.stringify(nAfter)}`);
  const t3 = await toasts(page);
  verdict('TC-9.2', true, 'thông báo sau tải lại: ' + (t3.join(' | ') || '(không có)'));
  await page.click('#btnNhap'); await page.waitForTimeout(600);
  const ink3 = await inkCount(page);
  verdict('TC-9.10', ink3 && ink3.l > 20 && ink3.r > 20, 'tải lại trang vẫn còn hình: ' + JSON.stringify(ink3));
  // TC-9.11 máy tính
  await page.click('#btnCalc'); await page.waitForSelector('#toolCalc .calc-res');
  const cases = [
    ['2+3×4=14', ['AC', '2', '+', '3', '×', '4', '='], '14'],
    ['2^3^2=512', ['AC', '2', '^', '3', '^', '2', '='], '512'],
    ['−2^2=−4', ['AC', '−', '2', '^', '2', '='], /^[−-]4$/],
    ['sin30=0,5 (DEG)', ['AC', 'sin', '3', '0', '='], '0,5'],
    ['√16+1=5', ['AC', '√', '1', '6', '+', '1', '='], '5'],
    ['2π≈6,283185307', ['AC', '2', 'π', '='], '6,283185307'],
    ['1,5E3÷3=500', ['AC', '1', ',', '5', '×10ˣ', '3', '÷', '3', '='], '500'],
    ['Ans×2 dùng kết quả trước (500×2)', ['Ans', '×', '2', '='], '1000'],
    ['ln(e)=1', ['AC', 'ln', 'e', ')', '='], '1'],
    ['log100=2', ['AC', 'log', '1', '0', '0', '='], '2'],
    ['1÷0 → Lỗi toán', ['AC', '1', '÷', '0', '='], 'Lỗi toán'],
    ['2++ → Lỗi cú pháp', ['AC', '2', '+', '+', '='], 'Lỗi cú pháp']
  ];
  for (const [name, keys, want] of cases) {
    const got = await calc(page, keys);
    const pass = want instanceof RegExp ? want.test(got) : got === want;
    verdict('TC-9.11', pass, `${name}: hiện "${got}"`);
  }
  // √: thử thêm có đóng ngoặc (nếu √ tự mở ngoặc)
  const sq2 = await calc(page, ['AC', '√', '1', '6', ')', '+', '1', '=']);
  console.log('      · √16)+1 → ' + sq2 + ' ; biểu thức khi bấm √: ' + (await page.$eval('#toolCalc .calc-hist', (e) => e.textContent)));
  // RAD
  await page.click('#toolCalc [data-k="DEG"]');
  const mode = await page.$eval('#toolCalc [data-k="DEG"]', (e) => e.textContent.trim());
  const rad = await calc(page, ['AC', 'sin', 'π', '÷', '2', ')', '=']);
  verdict('TC-9.11', mode === 'RAD' && rad === '1', `sin(π/2)=1 (RAD): chế độ "${mode}", hiện "${rad}"`);
  await page.click('#toolCalc [data-k="DEG"]');
  const hist = await page.$eval('#toolCalc .calc-hist', (e) => e.textContent.trim());
  verdict('TC-9.11', hist.length > 0, 'giữ dòng biểu thức vừa tính: "' + hist + '"');
  // Gõ bàn phím khi khung máy tính được chọn
  await page.click('#toolCalc [data-k="AC"]');
  await page.focus('#toolCalc .calc-screen');
  await page.keyboard.type('7*6');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  const kb = await page.$eval('#toolCalc .calc-res', (e) => e.textContent.trim());
  verdict('TC-9.11', kb === '42', 'gõ bàn phím "7*6⏎" → "' + kb + '"');
  // Không che nút Nộp bài; màn hẹp: khung gần cả chiều ngang
  const cov390 = await coverSubmit(page);
  const w390 = await page.$$eval('.tool-panel', (a) => a.filter((p) => getComputedStyle(p).display !== 'none' && p.getBoundingClientRect().width > 0).map((p) => Math.round(p.getBoundingClientRect().width)));
  verdict('TC-9.14', !cov390, '390: khung nổi không che Nộp bài ' + (cov390 || '') + '; rộng khung ' + JSON.stringify(w390));
  await shot(page, '01-lam-bai-nhap-may-tinh-390');
  // TC-9.10 nộp xong xóa ld_nhap; TC-9.2 kết quả
  await submitUI(page);
  await page.waitForTimeout(400);
  const nk2 = await nhapKeys(page);
  verdict('TC-9.10', nk2.length === 0, 'nộp bài xong ld_nhap bị xóa: ' + (nk2.join(',') || '(không còn)'));
  const res2 = (await api(base, 'adminResults', { token: T }))[0];
  verdict('TC-9.2', res2.id !== rid1 && res2.roiTrang === 2, `KetQua lượt 2: Số lần rời trang=${res2.roiTrang}, giây=${res2.roiTrangGiay}`);

  // ---------- TC-9.3 luyện tập ----------
  await page.goto(base + '/#/luyen-tap'); await page.waitForSelector('#ptQuick');
  await page.click('#ptQuick');
  await page.waitForSelector('.timer, button:has-text("Bỏ qua"), #btnStart', { timeout: 15000 });
  if (!(await page.$('.timer'))) {
    const skip = await page.$('button:has-text("Bỏ qua")');
    if (skip) await skip.click(); else await startFromIntro(page);
    await page.waitForSelector('.timer', { timeout: 15000 });
  }
  await page.waitForTimeout(300);
  const hasTools = !!(await page.$('#btnNhap')) && !!(await page.$('#btnCalc'));
  verdict('TC-9.3', hasTools, 'luyện tập có nút Nháp và Máy tính');
  const tb = (await toasts(page)).length;
  await leave(page, 1500);
  const ta3 = await toasts(page);
  verdict('TC-9.3', !ta3.some((x) => /rời trang/i.test(x)), 'ẩn trang khi luyện: không có thông báo rời trang (' + (ta3.length - tb) + ' toast mới)');
  const nSub = subs.length;
  await submitUI(page);
  const ps = subs.slice(nSub).find((b) => b.action === 'submitExam');
  verdict('TC-9.3', ps && !('roiTrang' in ps), 'bài luyện gửi đi không có roiTrang: khóa ' + (ps ? Object.keys(ps).join(',') : '(không bắt được)'));

  // ---------- TC-9.12 thẻ đề ----------
  const b = await api(base, 'adminSaveStudent', { token: T, student: { hoTen: 'Học sinh B giả', lop: '12A1', ngaySinh: '01/02/2008' } });
  await page.goto(base + '/'); await page.waitForSelector('#homeMain'); await page.waitForTimeout(1200);
  await page.reload(); await page.waitForSelector('#homeMain'); await page.waitForTimeout(1200);
  // Pha 20: chỉ đếm bạn KHÁC, và hiện ở màn vào đề (trang chủ: đề em chưa làm)
  const vaoDe = async () => { await openIntro(page, TITLE); const x = await page.$eval('#deTt', (e) => e.innerText); await page.goto(base + '/'); await page.waitForSelector('#homeMain'); return x; };
  const c1 = await vaoDe();
  verdict('TC-9.12', !/bạn khác đã làm/.test(c1), 'chỉ mình em làm (2 lần) → không ghi "bạn khác đã làm": ' + c1.replace(/\s+/g, ' '));
  const sb = (await api(base, 'loginPin', { studentId: b.id, pin: ['01', '02'].join('') })).token;
  const st = await api(base, 'startExam', { token: sb, examId: 'DEMAU' });
  await api(base, 'submitExam', { token: sb, attemptToken: st.attemptToken, answers: {} });
  await page.reload(); await page.waitForSelector('#homeMain'); await page.waitForTimeout(1500);
  await page.reload(); await page.waitForSelector('#homeMain'); await page.waitForTimeout(800);
  const c2 = await vaoDe();
  verdict('TC-9.12', /\b1 bạn khác đã làm/.test(c2), 'thêm học sinh B → màn vào đề: ' + c2.replace(/\s+/g, ' '));
  await (await cardOf(page, TITLE).elementHandle()).scrollIntoViewIfNeeded();
  await shot(page, '03-the-de-ban-da-lam-390');
  await openIntro(page, TITLE);
  const intro2 = await page.$eval('main', (e) => e.innerText);
  verdict('TC-9.12', /\b1 bạn khác đã làm/.test(intro2), 'màn vào đề ghi "1 bạn khác đã làm"');

  // ---------- 1280: học sinh ----------
  const pc = await newPage(browser, [1280, 800], errs, 'hs1280');
  await studentLogin(pc.page, base);
  await pc.page.waitForTimeout(800);
  await shot(pc.page, '04-the-de-ban-da-lam-1280');
  await openIntro(pc.page, TITLE); await startFromIntro(pc.page);
  await pc.page.click('#btnNhap'); await pc.page.waitForSelector('#toolDraft canvas'); await drawMouse(pc.page);
  await pc.page.click('#btnCalc'); await calc(pc.page, ['AC', '2', '+', '3', '×', '4', '=']);
  const cov1280 = await coverSubmit(pc.page);
  verdict('TC-9.14', !cov1280, '1280: mở cả nháp và máy tính cùng lúc, không che Nộp bài ' + (cov1280 || ''));
  // kéo khung bằng thanh tiêu đề
  const hb = await (await pc.page.$('#toolCalc .tool-head b')).boundingBox();
  const before = await pc.page.$eval('#toolCalc', (e) => e.getBoundingClientRect().left);
  await pc.page.mouse.move(hb.x + 5, hb.y + 5); await pc.page.mouse.down(); await pc.page.mouse.move(hb.x - 120, hb.y + 60, { steps: 8 }); await pc.page.mouse.up();
  const after = await pc.page.$eval('#toolCalc', (e) => e.getBoundingClientRect().left);
  verdict('TC-9.14', Math.abs(after - before) > 50, `kéo khung máy tính bằng thanh tiêu đề: left ${Math.round(before)} → ${Math.round(after)}`);
  await shot(pc.page, '02-lam-bai-nhap-may-tinh-1280');

  // ---------- Giáo viên ----------
  const ad = await newPage(browser, [1280, 800], errs, 'gv1280');
  await adminLogin(ad.page, base, S.pw);
  await ad.page.goto(base + '/admin.html#/ket-qua'); await ad.page.waitForSelector('#btnCsv'); await ad.page.waitForTimeout(800);
  const kqText = await ad.page.$eval('main', (e) => e.innerText);
  const lab = kqText.match(/Rời trang \d+ lần[^\n\t]*/g) || [];
  verdict('TC-9.4', lab.length >= 2 && lab.every((x) => /Rời trang 2 lần · \d{1,2}:\d{2}/.test(x)), 'bảng Kết quả: ' + JSON.stringify(lab));
  verdict('TC-9.4', (kqText.match(/Rời trang/g) || []).length === lab.length && !/Rời trang 0 lần/.test(kqText), 'bài N=0 (học sinh B) không có nhãn');
  await shot(ad.page, '05-qt-ket-qua-roi-trang-1280', { fullPage: true });
  // CSV
  const [dl] = await Promise.all([ad.page.waitForEvent('download', { timeout: 10000 }).catch(() => null), ad.page.click('#btnCsv')]);
  if (dl) {
    const p = await dl.path(); const csv = fs.readFileSync(p, 'utf8').replace(/^﻿/, '');
    const head = csv.split(/\r?\n/)[0];
    const okCols = /Rời trang \(lần\)/.test(head) && /Rời trang \(giây\)/.test(head);
    verdict('TC-9.4', okCols && /[,;]2[,;]\d/.test(csv), 'CSV có cột "Rời trang (lần)", "Rời trang (giây)"; tiêu đề: …' + head.slice(-60));
  } else verdict('TC-9.4', false, 'không bắt được file CSV khi bấm #btnCsv');
  // Thống kê đề
  await ad.page.goto(base + '/admin.html#/de-thi/thong-ke/DEMAU'); await ad.page.waitForSelector('text=Phân tích từng câu'); await ad.page.waitForTimeout(800);
  const stText = await ad.page.$eval('main', (e) => e.innerText);
  const lab2 = stText.match(/Rời trang \d+ lần[^\n\t]*/g) || [];
  verdict('TC-9.4', lab2.length >= 2, 'thống kê đề (bảng bài nộp): ' + JSON.stringify(lab2));
  await shot(ad.page, '07-qt-thong-ke-de-roi-trang-1280', { fullPage: true });
  // Xem bài làm
  await ad.page.goto(base + '/admin.html#/ket-qua'); await ad.page.waitForSelector('#btnCsv'); await ad.page.waitForTimeout(500);
  await ad.page.locator('tr', { hasText: 'Học Sinh Mẫu' }).first().locator('a.btn:has-text("Xem"), button:has-text("Xem")').first().click();
  await ad.page.waitForSelector('.score-ring'); await ad.page.waitForTimeout(400);
  const vText = await ad.page.$eval('main', (e) => e.innerText);
  verdict('TC-9.4', /Rời trang 2 lần/.test(vText), 'xem bài làm: "' + ((vText.match(/[^\n]*Rời trang[^\n]*/) || ['(không có)'])[0]) + '"');
  await shot(ad.page, '06-qt-xem-bai-roi-trang-1280');
  // 390: bảng kết quả
  const ad390 = await newPage(browser, [390, 844], errs, 'gv390');
  await adminLogin(ad390.page, base, S.pw);
  await ad390.page.goto(base + '/admin.html#/ket-qua'); await ad390.page.waitForSelector('#btnCsv'); await ad390.page.waitForTimeout(800);
  await shot(ad390.page, '08-qt-ket-qua-roi-trang-390', { fullPage: true });
  // Học sinh không thấy ở trang kết quả của mình (lịch sử → xem lại)
  const hsView = await api(base, 'getResult', { token: (await api(base, 'loginPin', { studentId: b.id, pin: ['01', '02'].join('') })).token, resultId: (await api(base, 'adminResults', { token: T })).find((r) => r.studentId === b.id).id });
  verdict('TC-9.4', !('roiTrang' in hsView) && !('roiTrangGiay' in hsView), 'API getResult vai học sinh không có roiTrang/roiTrangGiay');
  await page.goto(base + '/#/ket-qua/' + rid1).catch(() => {});
  await page.waitForTimeout(1200);
  const hsRes = await page.$eval('main', (e) => e.innerText);
  verdict('TC-9.4', !/Rời trang/i.test(hsRes), 'học sinh mở lại kết quả lượt 1 (' + (/score|điểm/i.test(hsRes) ? 'có trang kết quả' : 'trang?') + '): không có "Rời trang"');

  // ---------- TC-9.9 (giao diện): ô trộn phương án ----------
  await ad.page.goto(base + '/admin.html#/de-thi/moi'); await ad.page.waitForSelector('#eTitle');
  const hasSel = !!(await ad.page.$('#eShuffleOpt'));
  verdict('TC-9.9', hasSel, 'trình soạn đề có ô "Trộn phương án A–D (Phần I)" (#eShuffleOpt), mặc định ' + (hasSel ? await ad.page.$eval('#eShuffleOpt', (e) => e.value) : '-'));
  await ad.page.fill('#eTitle', 'Đề thử trộn phương án (giao diện)');
  await ad.page.selectOption('#eStatus', 'MO');
  await ad.page.selectOption('#eReveal', 'NGAY'); // cần xem lại bài ngay; mặc định của đề Kiểm tra nay là sau khi đóng đề
  await ad.page.fill('#eTime', '15');
  await ad.page.click('#btnImport');
  await ad.page.fill('#impText', 'PHẦN I\nCâu 1. Câu tự soạn thứ nhất\nA. một  *B. hai  C. ba  D. bốn\nCâu 2. Câu tự soạn thứ hai\n*A. năm  B. sáu  C. bảy  D. tám\n');
  await ad.page.click('#impCheck'); await ad.page.waitForSelector('text=Tìm thấy');
  await ad.page.click('#impReplace'); await ad.page.waitForSelector('.qedit');
  if (hasSel) await ad.page.selectOption('#eShuffleOpt', 'CO');
  await ad.page.$eval('#eShuffleOpt', (e) => e.scrollIntoView({ block: 'center' })).catch(() => {});
  await shot(ad.page, '09-qt-tron-phuong-an-1280');
  await ad.page.click('#btnSave'); await ad.page.waitForSelector('text=Đã lưu đề');
  const ex = (await api(base, 'adminListExams', { token: T })).find((e) => e.tieuDe === 'Đề thử trộn phương án (giao diện)');
  await ad.page.goto(base + '/admin.html#/de-thi'); await ad.page.waitForTimeout(500);
  await ad.page.goto(base + '/admin.html#/de-thi/sua/' + ex.id); await ad.page.waitForSelector('#eShuffleOpt'); await ad.page.waitForTimeout(500);
  const v1 = await ad.page.$eval('#eShuffleOpt', (e) => e.value);
  await ad.page.goto(base + '/admin.html#/de-thi/sua/DEMAU'); await ad.page.waitForSelector('#eShuffleOpt'); await ad.page.waitForTimeout(500);
  const v0 = await ad.page.$eval('#eShuffleOpt', (e) => e.value);
  verdict('TC-9.9', v1 === 'CO' && v0 === 'KHONG', `mở lại trình soạn: đề vừa lưu = ${v1}; đề cũ DEMAU (ô trống) = ${v0}`);
  const ad390b = ad390.page;
  await ad390b.goto(base + '/admin.html#/de-thi/sua/' + ex.id); await ad390b.waitForSelector('#eShuffleOpt'); await ad390b.waitForTimeout(400);
  await ad390b.$eval('#eShuffleOpt', (e) => e.scrollIntoView({ block: 'center' }));
  await shot(ad390b, '10-qt-tron-phuong-an-390');
  // Đề mới chưa ai làm: thẻ không hiện "bạn đã làm"
  await page.goto(base + '/'); await page.waitForSelector('#homeMain'); await page.waitForTimeout(800);
  await page.reload(); await page.waitForSelector('text=Đề thử trộn phương án'); await page.waitForTimeout(500);
  const cNew = await cardOf(page, 'Đề thử trộn phương án (giao diện)').innerText();
  verdict('TC-9.12', !/bạn đã làm/.test(cNew), 'đề mới chưa ai làm: thẻ không có "bạn đã làm"');
  // Trộn phương án trên giao diện học sinh: nộp bằng nội dung đúng → đủ điểm
  await openIntro(page, 'Đề thử trộn phương án (giao diện)'); await startFromIntro(page);
  const optsTxt = await page.$$eval('.q', (qs) => qs.map((q) => [...q.querySelectorAll('[data-opt]')].map((b) => b.dataset.opt + ':' + b.innerText.replace(/\s+/g, ' ').trim())));
  for (const [i, want] of [[0, 'hai'], [1, 'năm']]) {
    const hit = optsTxt[i].find((s) => s.endsWith(' ' + want) || s.endsWith(':' + want) || new RegExp('\\b' + want + '\\.?$').test(s));
    if (hit) await page.click(`.q:nth-of-type(${i + 1}) [data-opt="${hit[0]}"]`);
  }
  await submitUI(page);
  const sc = await page.$eval('.score-ring b', (e) => e.textContent);
  const noteRe = /trộn thứ tự phương án[^\n]*theo thứ tự (của )?đề gốc|Thứ tự phương án hiện theo đề gốc/i; // lời văn đặc tả là ý, chấp nhận câu tương đương
  const moHet = async () => { const b = await page.$('#rvDetail.gon [data-rvfilter="all"]'); if (b) await b.click(); }; // Pha 20 mục D: ghi chú nằm cùng chi tiết từng câu, bấm mới mở
  await moHet();
  const mainTxt = await page.$eval('main', (e) => e.innerText);
  const note1 = noteRe.test(mainTxt);
  const lastId = (await api(base, 'adminResults', { token: T }))[0].id;
  await page.goto(base + '/#/ket-qua/' + lastId); await page.waitForSelector('.score-ring', { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(800); await moHet();
  const note2 = noteRe.test(await page.$eval('main', (e) => e.innerText));
  const note = note1 && note2;
  verdict('TC-9.9', sc === '10', 'học sinh làm đề trộn qua giao diện, chọn theo nội dung → điểm ' + sc + '; thứ tự hiển thị ' + JSON.stringify(optsTxt.map((q) => q.map((s) => s.split(':')[1]).join('/'))));
  verdict('TC-9.9', note, `ghi chú "Thứ tự phương án hiện theo đề gốc": ngay sau khi nộp = ${note1}, mở lại từ lịch sử (#/ket-qua/<id>) = ${note2}; dòng "thứ tự" thấy được: ${JSON.stringify(mainTxt.match(/[^\n]*thứ tự[^\n]*/gi))}`);

  verdict('TC-9.14', errs.length === 0, 'lỗi JS (máy chủ mới): ' + (errs.slice(0, 5).join(' | ') || 'không có'));
  S.proc.kill();
}

// ======================================================================
async function runCompat(browser) {
  console.log('== Máy chủ giả lập 1.0.0 (cổng ' + PORT_OLD + ') ==');
  const S = await startServer(PORT_OLD, { SERVER_COMPAT: '1.0.0' });
  const base = S.base; const errs = [];
  const TITLE = 'Đề mẫu — Vật lý 12 (6 câu)';
  const { page } = await newPage(browser, [390, 844], errs, 'compat390', { hasTouch: true });
  await studentLogin(page, base);
  await openIntro(page, TITLE);
  const intro = await page.$eval('main', (e) => e.innerText);
  verdict('TC-9.13', !(await page.$('#goal')) && !/Bạn đã làm/i.test(intro), 'giới thiệu đề: không có mục tiêu (máy chủ cũ), không có ô "Bạn đã làm"');
  await startFromIntro(page);
  verdict('TC-9.13', !!(await page.$('#btnNhap')) && !!(await page.$('#btnCalc')), 'thanh làm bài có Nháp và Máy tính');
  await page.click('#btnNhap'); await page.waitForSelector('#toolDraft canvas'); await drawMouse(page); await drawTouch(page); await page.waitForTimeout(200);
  const ink = await inkCount(page);
  verdict('TC-9.13', ink && ink.l > 20 && ink.r > 20, 'nháp vẽ được: ' + JSON.stringify(ink));
  await page.click('#btnCalc');
  const r = await calc(page, ['AC', '2', '+', '3', '×', '4', '=']);
  const r2 = await calc(page, ['AC', 'sin', '3', '0', '=']);
  verdict('TC-9.13', r === '14' && r2 === '0,5', `máy tính: 2+3×4 → ${r}; sin30 → ${r2}`);
  await shot(page, '11-may-chu-cu-lam-bai-390');
  await leave(page, 1200);
  for (const c of await page.$$('.tool-panel [data-close]')) { if (await c.isVisible()) await c.click(); }
  const qs = await page.$$('.q');
  await (await qs[0].$('[data-opt="C"]')).click();
  await submitUI(page);
  const score = await page.$eval('.score-ring b', (e) => e.textContent);
  verdict('TC-9.13', !!score, 'nộp bài bình thường (máy chủ cũ bỏ qua roiTrang): điểm ' + score);
  await page.goto(base + '/'); await page.waitForSelector('#homeMain'); await page.waitForTimeout(1000);
  const card = await cardOf(page, TITLE).innerText();
  verdict('TC-9.13', !/bạn (khác )?đã làm/.test(card), 'thẻ đề không hiện số bạn đã làm');
  const ad = await newPage(browser, [1280, 800], errs, 'compatGV');
  await adminLogin(ad.page, base, S.pw);
  await ad.page.goto(base + '/admin.html#/de-thi/moi'); await ad.page.waitForSelector('#eTitle'); await ad.page.waitForTimeout(500);
  const sel = await ad.page.$('#eShuffleOpt');
  const vis = sel ? await sel.isVisible() : false;
  const txt = await ad.page.$eval('main', (e) => e.innerText);
  verdict('TC-9.13', !vis && !/Trộn phương án/.test(txt), 'trình soạn đề không có ô trộn phương án');
  await ad.page.goto(base + '/admin.html#/ket-qua'); await ad.page.waitForSelector('#btnCsv'); await ad.page.waitForTimeout(600);
  verdict('TC-9.13', !/Rời trang/.test(await ad.page.$eval('main', (e) => e.innerText)), 'bảng Kết quả không có nhãn rời trang (máy chủ cũ không lưu)');
  const bad = await page.evaluate(() => document.body.innerText.includes('Không có chức năng'));
  verdict('TC-9.13', !bad && errs.length === 0, 'không lỗi JS / "Không có chức năng": ' + (errs.slice(0, 5).join(' | ') || 'không có'));
  S.proc.kill();
}

(async () => {
  const browser = await chromium.launch();
  try {
    if (MODE === 'new' || MODE === 'all') await runNew(browser);
    if (MODE === 'compat' || MODE === 'all') await runCompat(browser);
  } catch (e) {
    console.error('LỖI KỊCH BẢN:', e); process.exitCode = 1;
  } finally {
    await browser.close();
    procs.forEach((p) => { try { p.kill(); } catch (e) { /* đã dừng */ } });
  }
  console.log('\nTÓM TẮT');
  Object.keys(R).sort((a, b) => parseFloat(a.slice(3)) - parseFloat(b.slice(3))).forEach((k) => {
    console.log(`${k}: ${R[k].pass ? 'ĐẠT' : 'KHÔNG ĐẠT'}`);
    R[k].ev.forEach((x) => console.log('   ' + x));
  });
  if (Object.values(R).some((x) => !x.pass)) process.exitCode = 1;
})();
