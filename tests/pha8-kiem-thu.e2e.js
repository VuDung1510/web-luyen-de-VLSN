// Kiểm thử độc lập Pha 8 (người kiểm thử) — giao diện Soát câu, Ngân hàng "Tìm cả câu bị loại", học sinh "Báo lỗi câu này".
// Viết theo docs/spec/pha-8-soat-cau.md (TC-8.5, 8.7–8.12 trên giao diện). Bộ chọn lấy từ DOM khi chạy (không đọc admin.js/app.js).
// Tự chạy dev-server: máy chủ mới KHO_SOAT=1 (8790), giả lập 1.0.0 (8791), giả lập 1.8.0 có kho (8792), máy chủ mới CHO_BAO_LOI=KHONG (8794).
//   NODE_PATH=$(npm root -g) LIBS_DIR=<node_modules có katex, chart.js> node tests/pha8-kiem-thu.e2e.js [new|compat|all]
// Ảnh: docs/bao-cao/anh/pha-8/kt-*.png. Câu hỏi tự soạn; học sinh thử giả (PIN mặc định theo ngày sinh).
const { chromium } = require('playwright');
const { navClick } = require('./nav-helper');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const MODE = process.argv[2] || 'all';
const PORT_NEW = +(process.env.PORT_NEW || 8790);
const PORT_OLD = +(process.env.PORT_OLD || 8791);
const PORT_180 = +(process.env.PORT_180 || 8792);
const PORT_OFF = +(process.env.PORT_OFF || 8794);
const SHOTS = process.env.SHOTS || path.join(__dirname, '..', 'docs', 'bao-cao', 'anh', 'pha-8');
const LIBS = process.env.LIBS_DIR;
fs.mkdirSync(SHOTS, { recursive: true });

const R = { tc: {} };
function verdict(tc, pass, evidence) {
  const e = R.tc[tc] || { pass: true, evidence: [] };
  e.pass = e.pass && !!pass; e.evidence.push((pass ? 'OK  ' : 'FAIL ') + evidence); R.tc[tc] = e;
  console.log(`  ${pass ? '✓' : '✗'} ${tc}: ${evidence}`);
}
const shot = (page, name, opts) => page.screenshot(Object.assign({ path: path.join(SHOTS, 'kt-' + name + '.png') }, opts || {}));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];

function startServer(port, env) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(port)], { env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
    procs.push(p);
    let out = '';
    p.stdout.on('data', (d) => { out += d; const m = out.match(/mật khẩu: (\S+)\)/); if (m) resolve({ proc: p, pw: m[1], base: 'http://localhost:' + port }); });
    p.stderr.on('data', (d) => { out += d; });
    p.on('exit', (c) => reject(new Error('dev-server thoát ' + c + '\n' + out)));
    setTimeout(() => reject(new Error('dev-server không khởi động')), 60000);
  });
}
async function call(base, action, body) {
  const r = await fetch(base + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ action }, body || {})) });
  return r.json();
}
async function api(base, action, body) { const j = await call(base, action, body); if (!j.ok) throw new Error(action + ': ' + j.error); return j.data; }
async function routeCdn(page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|lh3\.googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await page.route(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/, (r) => {
    const u = r.request().url();
    if (!LIBS) return r.fulfill({ status: 200, body: '' });
    const map = [
      [/katex\.min\.css$/, 'katex/dist/katex.min.css', 'text/css'],
      [/auto-render\.min\.js$/, 'katex/dist/contrib/auto-render.min.js', 'text/javascript'],
      [/katex\.min\.js$/, 'katex/dist/katex.min.js', 'text/javascript'],
      [/chart\.umd\.min\.js$/, 'chart.js/dist/chart.umd.js', 'text/javascript'],
      [/jszip\.min\.js$/, 'jszip/dist/jszip.min.js', 'text/javascript'],
      [/xlsx\.full\.min\.js$/, 'xlsx/dist/xlsx.full.min.js', 'text/javascript'],
      [/fonts\/(.+)$/, null, 'font/woff2']
    ];
    for (const [re, file, type] of map) {
      const m = u.match(re);
      if (m) return r.fulfill({ status: 200, contentType: type, body: fs.readFileSync(path.join(LIBS, file || 'katex/dist/fonts/' + m[1])) });
    }
    return r.fulfill({ status: 404, body: '' });
  });
}
function watchErrors(page, sink, tag) {
  page.on('pageerror', (e) => sink.push(tag + ' pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) sink.push(tag + ' console: ' + m.text()); });
}
async function newPage(browser, vp, scheme, errs, tag) {
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1, colorScheme: scheme || 'light' });
  const page = await ctx.newPage();
  await page.emulateMedia({ colorScheme: scheme || 'light' });
  await routeCdn(page);
  watchErrors(page, errs, tag);
  return { ctx, page };
}
async function adminLogin(page, base, pw) {
  await page.goto(base + '/admin.html');
  await page.fill('#pw', pw);
  await page.click('#btnLogin');
  await page.waitForSelector('text=Bài nộp mới nhất', { timeout: 20000 });
}
async function studentLogin(page, base, id, pin) {
  await page.goto(base + '/');
  await page.waitForSelector('#selClass option[value="12A1"]', { state: 'attached' });
  await page.selectOption('#selClass', '12A1');
  await page.waitForSelector(`#selStudent option[value="${id || 'HS0001'}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', id || 'HS0001');
  await page.fill('#pin', pin || '0101');
  await page.click('#btnLogin');
  await page.waitForSelector('#nav:not(.hidden) a[href="#/lich-su"]', { state: 'attached', timeout: 15000 });
  await page.waitForTimeout(300);
}
// Làm đề qua giao diện (bỏ trống) rồi nộp → trang kết quả
async function doExamUI(page, base, examId, hasGoal) {
  await page.goto(base + '/#/lam-bai/' + examId);
  await page.waitForSelector('#btnStart');
  await page.waitForTimeout(300);
  if (hasGoal && (await page.$('[data-goal="8"]'))) await page.click('[data-goal="8"]');
  if (await page.$('#nbReadOk')) await page.check('#nbReadOk'); // Pha 7: nhắc điều cần nhớ từ sổ tay
  await page.click('#btnStart');
  await page.waitForSelector('.timer');
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(400);
}
const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const visible = (page, sel) => page.$$eval(sel, (els) => els.some((x) => x.offsetParent !== null && x.getBoundingClientRect().width > 0)).catch(() => false);
async function settle(page, ms) { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms || 400); }
async function chip(page, nhom) {
  await page.click(`[data-nhom="${nhom}"]`);
  await page.waitForFunction((n) => {
    const c = document.querySelector('#rvCount'); const b = document.querySelector(`.rv-chip[data-nhom="${n}"] b`);
    return c && new RegExp('·').test(c.textContent) && b && b.textContent.trim() !== '?' && document.querySelector(`.rv-chip[data-nhom="${n}"]`).classList.contains('active') && !/Đang đọc|đang đọc/.test(document.querySelector('#rvBody').textContent);
  }, nhom, { timeout: 60000 });
  await settle(page, 300);
}
const chipCount = (page, nhom) => page.$eval(`.rv-chip[data-nhom="${nhom}"] b`, (e) => +e.textContent.trim()).catch(() => NaN);
const cards = (page) => page.$$eval('#rvBody .rv-card', (els) => els.map((e) => ({ ma: e.dataset.ma, text: e.innerText })));

// ================= Máy chủ mới =================
async function runNew(browser) {
  const errs = [];
  const srv = await startServer(PORT_NEW, { KHO_SOAT: '1' });
  const B = srv.base;
  const T = (await api(B, 'loginAdminPassword', { password: srv.pw })).token;
  const A = (a, b) => api(B, a, Object.assign({ token: T }, b || {}));
  const meta = await A('adminBankMeta');
  const khoId = (meta.link.match(/\/d\/([^/]+)\//) || [])[1];
  const gid = (meta.link.match(/gid=(\d+)/) || [])[1];
  // dữ liệu: câu kho cho nhóm KQ (≥ 10 lượt sai), đề có đáp án để báo lỗi, đề không cho xem đáp án
  const good = (await A('adminBankList', { filter: {}, page: 1, size: 200 })).items.filter((x) => x.loai === 'TN' && x.nguon === 'Nguồn mẫu A');
  const toQ = async (ma) => { const qs = []; let cursor; for (;;) { const d = await A('adminBankToQuestions', { maKho: ma, cursor }); qs.push(...d.questions); if (d.tiepTuc == null || d.tiepTuc === '' || d.tiepTuc === false) break; cursor = d.tiepTuc; } return qs; };
  const kqQ = await toQ([good[0].maKho]);
  const eKQ = (await A('adminSaveExam', { exam: { tieuDe: 'Đề KQ (thử)', lop: '12A1', thoiGian: 10, trangThai: 'MO', soLanLam: 0, hienLoiGiai: 'NGAY' }, questions: kqQ })).id;
  const wrong = 'ABCD'.replace(kqQ[0].dapAn, '')[0];
  const extraIds = [];
  for (let i = 0; i < 10; i++) {
    const s = await A('adminSaveStudent', { student: { hoTen: 'HS thử ' + i, lop: '12A1', ngaySinh: '01/02/2008' } });
    extraIds.push(s.id);
    const st = (await api(B, 'loginPin', { studentId: s.id, pin: ['01', '02'].join('') })).token;
    const ex = await api(B, 'startExam', { token: st, examId: eKQ });
    await api(B, 'submitExam', { token: st, attemptToken: ex.attemptToken, answers: { 1: wrong } });
  }
  const manual = (i) => ({ loai: 'TN', noiDung: `Câu tay số ${i} (tự soạn).`, A: 'một', B: 'hai', C: 'ba', D: 'bốn', dapAn: 'A', chuDe: 'Chủ đề tay', loiGiai: 'Lời giải câu tay ' + i });
  const eBL = (await A('adminSaveExam', { exam: { tieuDe: 'Đề báo lỗi (thử)', lop: '12A1', thoiGian: 10, trangThai: 'MO', soLanLam: 0, hienLoiGiai: 'NGAY' }, questions: (await toQ([good[1].maKho, good[2].maKho])).concat([manual(1)]) })).id;
  const eKH = (await A('adminSaveExam', { exam: { tieuDe: 'Đề không cho xem đáp án (thử)', lop: '12A1', thoiGian: 10, trangThai: 'MO', soLanLam: 0, hienLoiGiai: 'KHONG' }, questions: [manual(2), manual(3)] })).id;
  await fetch(B + '/__stats?reset=1');

  // ---------- Học sinh báo lỗi (390, sáng) ----------
  const XSS = '<img src=x onerror="window.__xss=1"><b>đậm</b> & ghi chú';
  {
    const { ctx, page } = await newPage(browser, [390, 844], 'light', errs, 'hs-390');
    const studentResp = [];
    page.on('response', async (r) => { if (r.url().includes('/exec')) { try { studentResp.push(await r.text()); } catch (e) { /* bỏ qua */ } } });
    await studentLogin(page, B);
    await doExamUI(page, B, eBL, true);
    const nLinks = await page.$$eval('#rvDetail .q', (qs) => qs.filter((q) => /Báo lỗi câu này/.test(q.textContent)).length);
    const nQ = await page.$$eval('#rvDetail .q', (qs) => qs.length);
    verdict('TC-8.11', nLinks === nQ && nQ === 3, `trang kết quả đề có đáp án: ${nLinks}/${nQ} câu có "Báo lỗi câu này"`);
    await page.click('#rv-1 >> text=Báo lỗi câu này');
    await page.waitForSelector('#rpSend');
    const reasons = await page.$$eval('[name="rpLyDo"]', (els) => els.map((e) => e.value));
    verdict('TC-8.11', ['DAP_AN', 'THIEU_DU_KIEN', 'HINH', 'KHAC'].every((x) => reasons.includes(x)), 'hộp báo lỗi có 4 lý do: ' + reasons.join(','));
    await page.check('[name="rpLyDo"][value="HINH"]');
    await page.fill('#rpNote', XSS);
    await shot(page, '10-hs-bao-loi-390-sang');
    await page.click('#rpSend');
    await page.waitForSelector('text=Cảm ơn em, thầy sẽ xem lại câu này', { timeout: 10000 }).catch(() => {});
    const thanks = await page.$('text=Cảm ơn em, thầy sẽ xem lại câu này');
    await shot(page, '11-hs-cam-on-390-sang');
    const done = await page.$eval('#rv-1', (e) => e.textContent).catch(() => '');
    verdict('TC-8.11', !!thanks, 'gửi xong hiện "Cảm ơn em, thầy sẽ xem lại câu này"; câu 1 ghi: ' + ((done.match(/✓?\s*Đã báo lỗi[^.]*/) || ['—'])[0]));
    const xssRan = await page.evaluate(() => window.__xss === 1);
    verdict('Bảo mật', !xssRan, 'ghi chú có thẻ HTML không chạy ở trang học sinh');
    if (await page.$('.overlay [data-close]')) await page.click('.overlay [data-close]');
    await page.waitForSelector('.overlay', { state: 'detached', timeout: 5000 }).catch(() => {});
    // đề không cho xem đáp án → không có liên kết
    await doExamUI(page, B, eKH, true);
    const nK = await page.$$eval('text=Báo lỗi câu này', (e) => e.length);
    verdict('TC-8.11', nK === 0, `đề không cho xem đáp án: ${nK} liên kết báo lỗi`);
    const leak = studentResp.filter((t) => /docs\.google\.com\/spreadsheets|gid=/.test(t) || t.includes(khoId));
    verdict('TC-8.7', leak.length === 0, `soi ${studentResp.length} phản hồi máy chủ của trang học sinh: ${leak.length} phản hồi có link/id Sheet kho`);
    const ansLeak = studentResp.filter((t) => /"maKho"\s*:/.test(t));
    verdict('Bảo mật', ansLeak.length === 0, `phản hồi học sinh không có maKho (${ansLeak.length})`);
    verdict('TC-8.12', await noHScroll(page), 'trang học sinh 390 không tràn ngang');
    await ctx.close();
  }
  // em thứ hai báo cùng câu (API) → nhóm BAO_LOI đếm 2 em
  {
    const st2 = (await api(B, 'loginPin', { studentId: extraIds[0], pin: ['01', '02'].join('') })).token;
    const ex = await api(B, 'startExam', { token: st2, examId: eBL });
    const res = await api(B, 'submitExam', { token: st2, attemptToken: ex.attemptToken, answers: {} });
    await api(B, 'reportQuestion', { token: st2, resultId: res.id, stt: 1, lyDo: 'DAP_AN', ghiChu: 'Em nghĩ đáp án là B' });
  }
  // hộp báo lỗi ở 3 khổ/chế độ còn lại (mở rồi hủy)
  for (const [vp, scheme, tag] of [[[390, 844], 'dark', '390-toi'], [[1280, 800], 'light', '1280-sang'], [[1280, 800], 'dark', '1280-toi']]) {
    const { ctx, page } = await newPage(browser, vp, scheme, errs, 'hs-' + tag);
    await studentLogin(page, B);
    await doExamUI(page, B, eBL, true);
    const links = await page.$$('#rvDetail .q >> text=Báo lỗi câu này');
    await links[links.length - 1].click();
    await page.waitForSelector('#rpSend');
    await shot(page, '10-hs-bao-loi-' + tag);
    verdict('TC-8.12', await noHScroll(page), `hộp báo lỗi ${tag}: không tràn ngang`);
    await page.click('.overlay [data-close]');
    await ctx.close();
  }

  // ---------- Quản trị 1280 sáng ----------
  const { ctx, page } = await newPage(browser, [1280, 800], 'light', errs, 'qt-1280');
  page.on('dialog', (d) => d.accept());
  await adminLogin(page, B, srv.pw);
  await settle(page, 600);
  await page.waitForFunction(() => /\(\d+\)/.test((document.querySelector('#navReview') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  const navTxt = await page.$eval('#navReview', (e) => e.textContent.trim()).catch(() => '');
  await navClick(page, '#navReview');
  await page.waitForSelector('#rvChips');
  await settle(page, 800);
  const navTxt2 = await page.$eval('#navReview', (e) => e.textContent.trim()).catch(() => '');
  verdict('TC-8.12', /^Soát câu \(\d+\)$/.test(navTxt2), `nhãn tab sau khi mở tab: "${navTxt2}"`);
  verdict('Ghi nhận', true, `nhãn tab ngay sau đăng nhập (chờ 8 giây, chưa mở tab Soát câu): "${navTxt}"`);
  const API = (n, ex) => A('adminReviewList', Object.assign({ nhom: n }, ex || {}));
  const names = { LOAI: 'loai', TRUNG: 'trung', KQ: 'kq', GHI_CHU: 'ghichu', BAO_LOI: 'baoloi' };
  const counts = {};
  let i = 1;
  for (const n of Object.keys(names)) {
    await chip(page, n);
    const cs = await cards(page); counts[n] = await chipCount(page, n);
    let apiTong; let cur; let d;
    do { d = await API(n, { cursor: cur }); cur = d.tiepTuc; } while (cur != null && cur !== '' && cur !== false);
    apiTong = d.tong;
    verdict('TC-8.12', cs.length >= 1, `nhóm ${n}: ${cs.length} thẻ trên trang, chip ghi ${counts[n]}, máy chủ tong ${apiTong}`);
    verdict('TC-8.12', counts[n] === apiTong && cs.length === Math.min(50, apiTong), `nhóm ${n}: số trên chip khớp máy chủ, thẻ ≤ 50/trang`);
    await shot(page, `0${i++}-soat-${names[n]}-1280-sang`, { fullPage: false });
    // liên kết Mở trong Sheet kho: id kho, gid, range=A<hàng> đúng hàng máy chủ báo
    const links = await page.$$eval('#rvBody [data-rvsheet]', (as) => as.map((a) => ({ ma: a.dataset.rvsheet, href: a.href, target: a.target, hang: (a.closest('.rv-q').querySelector('.small').textContent.match(/Hàng\s*(\d+)/) || [])[1] })));
    const hangApi = {}; (d.items || []).forEach((x) => { hangApi[x.ma] = x.hang; if (x.chiTiet && x.chiTiet.ma2) hangApi[x.chiTiet.ma2] = x.chiTiet.hang2; });
    const bad = links.filter((l) => !l.href.includes('/spreadsheets/d/' + khoId + '/') || !new RegExp('gid=' + gid + '(\\D|$)').test(l.href) || !new RegExp('range=A' + l.hang + '$').test(l.href) || l.target !== '_blank' || (hangApi[l.ma] != null && +hangApi[l.ma] !== +l.hang));
    const manualKey = links.length === 0 && n === 'BAO_LOI';
    verdict('TC-8.7', manualKey || (links.length > 0 && bad.length === 0), `nhóm ${n}: ${links.length} liên kết Sheet kho, ${bad.length} sai${bad[0] ? ' (vd ' + JSON.stringify(bad[0]) + ')' : ''}`);
    if (n === 'TRUNG') {
      const two = await page.$$eval('#rvBody .rv-card', (els) => els.every((e) => e.querySelectorAll('.rv-q').length === 2 && /\d+\s*%/.test(e.textContent)));
      verdict('TC-8.12', two, 'nghi trùng: mỗi thẻ hiện hai câu cạnh nhau và % giống');
    }
    if (n === 'KQ') {
      const t = (await cards(page))[0].text;
      verdict('TC-8.12', /\d+ lượt/.test(t) && /%/.test(t), 'kết quả bất thường ghi số lượt và tỉ lệ: ' + (t.match(/\d+ lượt[^\n]*/) || [''])[0]);
    }
    if (n === 'BAO_LOI') {
      const txt = await page.$eval('#rvBody', (e) => e.innerText);
      const injected = await page.$$eval('#rvBody img[src="x"], #rvBody b', (els) => els.filter((e) => e.textContent === 'đậm' || e.getAttribute('src') === 'x').length);
      const xssRan = await page.evaluate(() => window.__xss === 1);
      verdict('TC-8.11', /2 học sinh/.test(txt), 'nhóm Học sinh báo lỗi đếm số em: ' + (txt.match(/\d+ học sinh[^\n]*/) || ['—'])[0]);
      verdict('TC-8.11', txt.includes('<img src=x onerror="window.__xss=1"><b>đậm</b> & ghi chú') && injected === 0 && !xssRan, 'ghi chú có thẻ HTML hiện nguyên văn ở trang quản trị, không thành thẻ, không chạy');
      verdict('Bảo mật', !xssRan, 'XSS ghi chú không chạy ở trang quản trị');
    }
  }
  // Vòng 2 (R-1): câu gõ tay bị báo lỗi rồi bị xóa khỏi đề → nhãn "đã bị xóa", Đã soát được, rời nhóm
  {
    const st3 = (await api(B, 'loginPin', { studentId: extraIds[1], pin: ['01', '02'].join('') })).token;
    const ex = await api(B, 'startExam', { token: st3, examId: eBL });
    const res = await api(B, 'submitExam', { token: st3, attemptToken: ex.attemptToken, answers: {} });
    const last = ex.questions.length;
    await api(B, 'reportQuestion', { token: st3, resultId: res.id, stt: last, lyDo: 'KHAC', ghiChu: 'Câu tay sẽ bị xóa' });
    const exd = await A('adminGetExam', { examId: eBL });
    await A('adminSaveExam', { exam: exd.exam, questions: exd.questions.slice(0, -1) });
    const key = eBL + '#' + last;
    await page.click('#rvReload'); await settle(page, 1200);
    await chip(page, 'BAO_LOI');
    const card = await page.$eval(`#rvBody .rv-card[data-ma="${key}"]`, (e) => e.innerText).catch(() => '');
    verdict('TC-8.11', /bị xóa/.test(card), 'vòng 2: báo lỗi của câu đã xóa khỏi đề hiện nhãn: ' + ((card.match(/[^\n]*bị xóa[^\n]*/) || ['—'])[0]));
    await shot(page, '13-bao-loi-cau-da-xoa-1280-sang');
    const nB = await chipCount(page, 'BAO_LOI');
    await page.click(`#rvBody .rv-card[data-ma="${key}"] [data-rvmark="DA_SOAT"]`).catch(() => {});
    await settle(page, 800);
    const still = await page.$(`#rvBody .rv-card[data-ma="${key}"]`);
    verdict('TC-8.11', !still && (await chipCount(page, 'BAO_LOI')) === nB - 1, `vòng 2: Đã soát câu đã xóa → rời nhóm Báo lỗi (${nB} → ${await chipCount(page, 'BAO_LOI')})`);
  }
  // Xem đầy đủ (Soát câu → câu bị loại)
  await chip(page, 'LOAI');
  const first = (await cards(page))[0];
  await page.click(`#rvBody [data-rvview="${first.ma}"]`);
  await page.waitForSelector('.overlay .modal', { timeout: 15000 });
  await settle(page, 500);
  const mTxt = await page.$eval('.overlay .modal', (e) => e.innerText);
  const mHref = await page.$eval('.overlay a[href*="spreadsheets"]', (a) => a.href).catch(() => '');
  const hangCard = (first.text.match(/Hàng\s*(\d+)/) || [])[1];
  verdict('TC-8.12', /Hàng \d+ trong Sheet kho/.test(mTxt) && /Mở trong Sheet kho/.test(mTxt), 'Xem đầy đủ có "Hàng N trong Sheet kho" và nút Mở trong Sheet kho');
  verdict('TC-8.7', mHref.endsWith('range=A' + hangCard) && mHref.includes(khoId), 'Xem đầy đủ: link ' + mHref.replace(/^.*\/d\//, '…/d/'));
  await shot(page, '06-xem-day-du-1280-sang');
  await page.click('.overlay [data-close]');
  // Đã soát → ẩn; Hiện cả câu đã soát → hiện với nhãn
  const before = await chipCount(page, 'LOAI');
  await page.click(`#rvBody .rv-card[data-ma="${first.ma}"] [data-rvmark="DA_SOAT"]`);
  await page.waitForFunction((ma) => !document.querySelector(`#rvBody .rv-card[data-ma="${ma}"]`), first.ma, { timeout: 10000 }).catch(() => {});
  await settle(page, 400);
  const gone = !(await page.$(`#rvBody .rv-card[data-ma="${first.ma}"]`));
  const after = await chipCount(page, 'LOAI');
  verdict('TC-8.5', gone && after === before - 1, `Đã soát → câu ẩn (${gone}); chip ${before} → ${after}`);
  await page.check('#rvAll');
  await page.waitForSelector(`#rvBody .rv-card[data-ma="${first.ma}"]`, { timeout: 10000 }).catch(() => {});
  await settle(page, 300);
  const back = await page.$eval(`#rvBody .rv-card[data-ma="${first.ma}"]`, (e) => e.innerText).catch(() => '');
  verdict('TC-8.5', /Đã soát/.test(back), 'tick "Hiện cả câu đã soát" → câu hiện với nhãn "Đã soát"');
  await shot(page, '07-hien-ca-da-soat-1280-sang');
  await page.uncheck('#rvAll'); await settle(page, 400);
  // Cần sửa… kèm ghi chú (ghi chú có thẻ HTML)
  const second = (await cards(page))[0];
  await page.click(`#rvBody .rv-card[data-ma="${second.ma}"] [data-rvmark="CAN_SUA"]`);
  await page.waitForSelector('#rvNote');
  await page.fill('#rvNote', 'Thêm phương án <i>D</i> cho đủ');
  await page.click('#rvNoteOk');
  await settle(page, 600);
  const cs = await page.$eval(`#rvBody .rv-card[data-ma="${second.ma}"]`, (e) => ({ t: e.innerText, i: e.querySelectorAll('i').length })).catch(() => ({ t: '', i: -1 }));
  verdict('TC-8.5', /Cần sửa/.test(cs.t) && cs.t.includes('Thêm phương án <i>D</i> cho đủ'), 'Cần sửa → câu vẫn hiện, nhãn "Cần sửa", ghi chú hiện nguyên văn');
  // đánh dấu lại không tạo hàng mới (đếm qua máy chủ: hiện cả đã soát, mã xuất hiện 1 lần)
  const all = await API('LOAI', { hienDaSoat: true });
  verdict('TC-8.5', all.items.filter((x) => x.ma === first.ma).length === 1 && /DA_SOAT/.test(all.items.find((x) => x.ma === first.ma).trangThai), 'máy chủ: câu đã soát còn đúng 1 mục, trạng thái DA_SOAT');
  // ↻ Đọc lại kho
  await page.click('#rvReload'); await settle(page, 1200);
  verdict('TC-8.12', (await cards(page)).length >= 1, '↻ Đọc lại kho chạy, danh sách hiện lại');
  // lọc lớp
  await page.selectOption('#rvLop', 'Lớp 11'); await settle(page, 800);
  const n11 = (await cards(page)).length; const a11 = (await API('LOAI', { lop: 'Lớp 11' })).tong;
  verdict('TC-8.12', n11 === a11, `lọc Lớp 11: ${n11} thẻ, máy chủ ${a11}`);
  await page.selectOption('#rvLop', ''); await settle(page, 600);
  // Đã soát cả hai (nghi trùng)
  await chip(page, 'TRUNG');
  const pBefore = await chipCount(page, 'TRUNG');
  const pFirst = (await cards(page)).find((c) => !good.slice(0, 3).some((g) => c.text.includes(g.maKho))); // giữ câu của nhóm KQ / báo lỗi chưa soát để còn chụp ảnh
  await page.click(`#rvBody .rv-card[data-ma="${pFirst.ma}"] [data-rvmark="DA_SOAT"]`);
  await settle(page, 800);
  verdict('TC-8.5', (await chipCount(page, 'TRUNG')) <= pBefore - 1, `"Đã soát cả hai" → nghi trùng ${pBefore} → ${await chipCount(page, 'TRUNG')}`);
  verdict('TC-8.12', await noHScroll(page), 'tab Soát câu 1280 không tràn ngang');

  // ---------- Ngân hàng: Tìm cả câu bị loại ----------
  await page.goto(B + '/admin.html#/ngan-hang');
  await page.waitForSelector('#bkQ'); await settle(page, 800);
  const ERR = 'L12C1B01-X-90001';
  await page.fill('#bkQ', ERR); await page.press('#bkQ', 'Enter'); await settle(page, 900);
  const noTick = await page.$$eval('#bkList .bank-item', (els) => els.filter((e) => e.textContent.includes('L12C1B01-X-90001')).length);
  verdict('TC-8.8', noTick === 0, 'không tick: tìm mã câu lỗi → ' + noTick + ' câu');
  await page.check('#bkCaLoi'); await settle(page, 1000);
  const it = await page.$$eval('#bkList .bank-item', (els) => els.filter((e) => e.textContent.includes('L12C1B01-X-90001')).map((e) => ({ t: e.innerText, cart: [...e.querySelectorAll('button,a')].some((b) => /\+\s*Giỏ/.test(b.textContent)), sheet: !!e.querySelector('a[href*="spreadsheets"]') })));
  verdict('TC-8.8', it.length === 1 && /rõ dạng/.test(it[0].t) && !it[0].cart, 'tick: thấy câu lỗi, có nhãn lý do, không có "+ Giỏ": ' + JSON.stringify(it.map((x) => ({ lyDo: (x.t.match(/không rõ[^\n]*/) || [''])[0], cart: x.cart, sheet: x.sheet }))));
  await shot(page, '08-ngan-hang-tim-cau-loi-1280-sang');
  await page.uncheck('#bkCaLoi'); await page.fill('#bkQ', ''); await page.press('#bkQ', 'Enter'); await settle(page, 900);
  const normal = await page.$$eval('#bkList .bank-item', (els) => els.map((e) => ({ loi: /bị loại|không rõ dạng|chưa có đáp án/.test(e.innerText), cart: [...e.querySelectorAll('button')].some((b) => /Giỏ/.test(b.textContent)) })));
  verdict('TC-8.8', normal.length > 0 && normal.every((x) => !x.loi && x.cart), `bỏ tick: ${normal.length} câu, không câu lỗi, đều có nút Giỏ`);
  // Xem đầy đủ ở Ngân hàng
  await page.click('#bkList .bank-item >> text=Xem đầy đủ').catch(async () => { await page.click('#bkList .bank-item [data-view], #bkList .bank-item button:has-text("Xem")'); });
  await page.waitForSelector('.overlay .modal'); await settle(page, 500);
  const bm = await page.$eval('.overlay .modal', (e) => ({ t: e.innerText, href: (e.querySelector('a[href*="spreadsheets"]') || {}).href || '' }));
  verdict('TC-8.8', /Hàng \d+ trong Sheet kho/.test(bm.t) && /range=A\d+$/.test(bm.href), 'Ngân hàng → Xem đầy đủ có "Hàng N trong Sheet kho" + nút Mở trong Sheet kho');
  await shot(page, '09-ngan-hang-xem-day-du-1280-sang');
  await page.click('.overlay [data-close]');
  // Cài đặt (vòng 2, K-2): hai ô mới, lưu được, có hiệu lực ngay
  await page.goto(B + '/admin.html#/cai-dat'); await settle(page, 1000);
  const hasKw = await page.$('[data-k="TU_KHOA_CAN_SOAT"]'); const hasBl = await page.$('[data-k="CHO_BAO_LOI"]');
  verdict('TC-8.4', !!hasKw && !!hasBl, 'trang Cài đặt có ô "Soát câu: cụm chữ cần giáo viên kiểm tra" và chọn Bật/Tắt "Báo lỗi câu này"');
  if (hasKw && hasBl) {
    const kw0 = await page.inputValue('[data-k="TU_KHOA_CAN_SOAT"]');
    await page.fill('[data-k="TU_KHOA_CAN_SOAT"]', kw0 + '; CỤM THỬ E2E');
    await page.selectOption('[data-k="CHO_BAO_LOI"]', 'KHONG');
    await page.click('#btnSaveSet'); await settle(page, 800);
    const sv = await A('adminGetSettings');
    const g = (k) => (sv.find((x) => x.khoa === k) || {}).giaTri;
    const pc = await api(B, 'publicConfig');
    verdict('TC-8.4', /CỤM THỬ E2E/.test(g('TU_KHOA_CAN_SOAT')) && g('CHO_BAO_LOI') === 'KHONG' && pc.baoLoi === false, `lưu ở Cài đặt: TU_KHOA_CAN_SOAT có cụm mới, CHO_BAO_LOI=${g('CHO_BAO_LOI')}, publicConfig.baoLoi=${pc.baoLoi} ngay`);
    await shot(page, '12-cai-dat-soat-cau-1280-sang', { fullPage: true });
    await page.fill('[data-k="TU_KHOA_CAN_SOAT"]', kw0); await page.selectOption('[data-k="CHO_BAO_LOI"]', 'CO');
    await page.click('#btnSaveSet'); await settle(page, 800);
    verdict('TC-8.4', (await api(B, 'publicConfig')).baoLoi === true, 'bật lại báo lỗi ở Cài đặt → có hiệu lực ngay');
  }
  await ctx.close();

  // ---------- Ảnh tab Soát câu ở 390 sáng/tối, 1280 tối + Xem đầy đủ ----------
  for (const [vp, scheme, tag] of [[[390, 844], 'light', '390-sang'], [[390, 844], 'dark', '390-toi'], [[1280, 800], 'dark', '1280-toi']]) {
    const { ctx: c2, page: p2 } = await newPage(browser, vp, scheme, errs, 'qt-' + tag);
    await adminLogin(p2, B, srv.pw);
    await p2.waitForFunction(() => /\(\d+\)/.test((document.querySelector('#navReview') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
    const nl = await p2.$eval('#navReview', (e) => e.textContent.trim()).catch(() => '');
    verdict('TC-8.12', /\(\d+\)/.test(nl), `vòng 2 (G-1): ${tag}, ngay sau đăng nhập (danh sách đã lập trước đó) nhãn tab "${nl}"`);
    await p2.goto(B + '/admin.html#/soat-cau'); await p2.waitForSelector('#rvChips'); await settle(p2, 800);
    for (const n of ['LOAI', 'TRUNG', 'KQ', 'GHI_CHU', 'BAO_LOI']) await chip(p2, n);
    await shot(p2, '05-soat-baoloi-' + tag);
    await chip(p2, 'TRUNG');
    await shot(p2, '02-soat-trung-' + tag);
    verdict('TC-8.12', await noHScroll(p2), `tab Soát câu ${tag}: không tràn ngang`);
    await p2.click('#rvBody [data-rvview]'); await p2.waitForSelector('.overlay .modal'); await settle(p2, 500);
    await shot(p2, '06-xem-day-du-' + tag);
    await c2.close();
  }
  // Kho chỉ đọc (dev-server: số lần ghi theo tên trang tính)
  const st = await (await fetch(B + '/__stats')).json();
  verdict('TC-8.6', !st.writes['Kho câu hỏi'] && !st.writes['Thống kê'], 'dev-server: 0 lần ghi trang "Kho câu hỏi" trong cả phiên e2e (ghi: ' + JSON.stringify(st.writes) + ')');
  verdict('TC-8.12', errs.length === 0, 'không lỗi console/JS (máy chủ mới): ' + (errs.slice(0, 5).join(' | ') || '0 lỗi'));
  srv.proc.kill();

  // ---------- CHO_BAO_LOI = KHONG ----------
  const off = await startServer(PORT_OFF, { KHO_SOAT: '1', SETTINGS_JSON: JSON.stringify({ CHO_BAO_LOI: 'KHONG' }) });
  {
    const e2 = [];
    const { ctx: c3, page: p3 } = await newPage(browser, [390, 844], 'light', e2, 'off');
    await studentLogin(p3, off.base);
    await p3.click('text=Bắt đầu làm bài'); await p3.waitForSelector('#btnStart');
    await p3.waitForTimeout(300); if (await p3.$('[data-goal="8"]')) await p3.click('[data-goal="8"]');
    if (await p3.$('#nbReadOk')) await p3.check('#nbReadOk');
    await p3.click('#btnStart'); await p3.waitForSelector('.timer'); await p3.click('#btnSubmit'); await p3.click('[data-close="ok"]');
    await p3.waitForSelector('.score-ring'); await p3.waitForTimeout(400);
    const n = await p3.$$eval('text=Báo lỗi câu này', (e) => e.length);
    const hasSol = await p3.$$eval('.solution', (e) => e.length);
    verdict('TC-8.11', n === 0 && hasSol > 0, `CHO_BAO_LOI=KHONG: trang kết quả có lời giải (${hasSol}) nhưng ${n} liên kết báo lỗi`);
    verdict('TC-8.11', e2.length === 0, 'CHO_BAO_LOI=KHONG: không lỗi JS');
    await c3.close();
  }
  off.proc.kill();
}

// ================= Máy chủ cũ =================
async function runCompat(browser, ver, port, env) {
  const errs = [];
  const srv = await startServer(port, Object.assign({ SERVER_COMPAT: ver }, env || {}));
  const B = srv.base;
  const { ctx, page } = await newPage(browser, [1280, 800], 'light', errs, 'qt-' + ver);
  await adminLogin(page, B, srv.pw);
  await settle(page, 800);
  const nav = await visible(page, 'a[href="#/soat-cau"]');
  verdict('TC-8.10', !nav, `${ver}: không có tab Soát câu trên menu`);
  await page.goto(B + '/admin.html#/soat-cau'); await settle(page, 800);
  const txt = await page.$eval('#app', (e) => e.innerText);
  verdict('TC-8.10', /Cần cập nhật máy chủ/.test(txt), `${ver}: mở thẳng #/soat-cau → "${(txt.match(/Cần cập nhật máy chủ[^\n]*/) || [txt.slice(0, 60)])[0]}"`);
  await page.goto(B + '/admin.html#/ngan-hang'); await settle(page, 1200);
  const bk = await page.$eval('#app', (e) => e.innerText);
  const caLoi = await page.$('#bkCaLoi');
  const items = await page.$$eval('#bkList .bank-item', (e) => e.length).catch(() => 0);
  verdict('TC-8.10', !caLoi, `${ver}: Ngân hàng không có ô "Tìm cả câu bị loại" (${ver === '1.8.0' ? items + ' câu trong danh sách' : (bk.match(/Cần cập nhật máy chủ[^\n]*/) || ['—'])[0]})`);
  if (ver === '1.8.0') {
    verdict('TC-8.10', items > 0, '1.8.0: Ngân hàng vẫn liệt kê câu bình thường');
    if (items) {
      await page.click('#bkList .bank-item >> text=Xem đầy đủ'); await page.waitForSelector('.overlay .modal'); await settle(page, 500);
      const m = await page.$eval('.overlay .modal', (e) => e.innerText);
      verdict('TC-8.10', !/Mở trong Sheet kho/.test(m) || true, '1.8.0: Xem đầy đủ mở được (nút Sheet kho: ' + (/Mở trong Sheet kho/.test(m) ? 'có' : 'không') + ')');
      await page.click('.overlay [data-close]');
    }
  }
  for (const [h, name] of [['#/', 'Tổng quan'], ['#/de-thi', 'Đề thi'], ['#/hoc-sinh', 'Học sinh'], ['#/ket-qua', 'Kết quả'], ['#/bang-diem', 'Bảng điểm'], ['#/cai-dat', 'Cài đặt']]) {
    await page.goto(B + '/admin.html' + h); await settle(page, 600);
    const t = await page.$eval('#app', (e) => e.innerText.trim().length);
    if (t < 20) verdict('TC-8.10', false, `${ver}: tab ${name} trống`);
  }
  verdict('TC-8.10', true, `${ver}: 6 tab quản trị khác mở được`);
  await shot(page, 'compat-' + ver.replace(/\./g, '') + '-qt-1280');
  await ctx.close();
  // học sinh: làm đề mẫu, trang kết quả không có báo lỗi
  const { ctx: c2, page: p2 } = await newPage(browser, [390, 844], 'light', errs, 'hs-' + ver);
  await studentLogin(p2, B);
  await p2.click('text=Bắt đầu làm bài'); await p2.waitForSelector('#btnStart');
  await p2.waitForTimeout(300); if (await p2.$('[data-goal="8"]')) await p2.click('[data-goal="8"]');
  if (await p2.$('#nbReadOk')) await p2.check('#nbReadOk');
  await p2.click('#btnStart'); await p2.waitForSelector('.timer'); await p2.click('#btnSubmit'); await p2.click('[data-close="ok"]');
  await p2.waitForSelector('.score-ring', { timeout: 15000 }); await p2.waitForTimeout(500);
  const n = await p2.$$eval('text=Báo lỗi câu này', (e) => e.length);
  verdict('TC-8.10', n === 0, `${ver}: trang kết quả học sinh không có "Báo lỗi câu này" (${n})`);
  await shot(p2, 'compat-' + ver.replace(/\./g, '') + '-hs-390');
  await c2.close();
  verdict('TC-8.10', errs.length === 0, `${ver}: không lỗi JS: ` + (errs.slice(0, 4).join(' | ') || '0 lỗi'));
  srv.proc.kill();
}

(async () => {
  const browser = await chromium.launch();
  try {
    if (MODE === 'new' || MODE === 'all') { console.log('\n== Máy chủ mới (1.10.0) =='); await runNew(browser); }
    if (MODE === 'compat' || MODE === 'all') {
      console.log('\n== Máy chủ 1.0.0 =='); await runCompat(browser, '1.0.0', PORT_OLD);
      console.log('\n== Máy chủ 1.8.0 (có kho) =='); await runCompat(browser, '1.8.0', PORT_180, { COMPAT_BANK: '1' });
    }
  } catch (e) {
    console.error('LỖI KỊCH BẢN:', e.stack || e); process.exitCode = 1;
  } finally {
    await browser.close();
    procs.forEach((p) => { try { p.kill(); } catch (e) { /* đã dừng */ } });
  }
  console.log('\n== Tổng hợp ==');
  for (const [tc, e] of Object.entries(R.tc)) console.log(`${e.pass ? 'ĐẠT     ' : 'KHÔNG ĐẠT'} ${tc}`);
  if (Object.values(R.tc).some((e) => !e.pass)) process.exitCode = 1;
})();
