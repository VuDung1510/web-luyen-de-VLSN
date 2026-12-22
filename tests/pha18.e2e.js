// Pha 18 — Nước rút trước kỳ thi: kiểm thử giao diện (docs/spec/pha-18-nuoc-rut.md §8–9, mẫu docs/spec/mau/pha-18.html).
// Cần dev-server MỚI (đồng hồ chưa tua), kho lớn và học sinh giả:
//   PORT=8798 HS_MAU=8 BANK_ROWS=600 node tests/dev-server.js
//   PORT=8798 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha18.e2e.js [thư mục ảnh]
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm máy chủ cũ → không có gì mới.
// Dữ liệu là câu tự soạn của kho giả; không có PIN thật (PIN lấy từ /__hs của máy chủ giả).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha18');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => {
  daTua += +(q.match(/^tua\?ms=(\d+)/) || [0, 0])[1] + (/^nrtt/.test(q) ? 6e4 * +(q.match(/phut=(\d+)/) || [0, 40])[1] : 0);
  return fetch(BASE + '/__' + q).then((r) => r.json());
};
let daTua = 0; // số ms đã tua đồng hồ máy chủ giả
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
const DAY = 864e5;
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
  if (dark) opt.colorScheme = 'dark';
  opt.timezoneId = 'Asia/Ho_Chi_Minh';
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await page.route(/cdnjs\.cloudflare\.com/, (r) => {
    const f = path.join(KATEX, r.request().url().replace(/^.*\/KaTeX\/[^/]+\//, ''));
    if (fs.existsSync(KATEX) && fs.existsSync(f)) return r.fulfill({ path: f });
    return r.fulfill({ status: 200, body: '' });
  });
  return page;
}
async function login(page, h) {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' });
  await page.selectOption('#selClass', h.lop);
  await page.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', h.id);
  await page.fill('#pin', h.pin);
  await page.click('#btnLogin');
  await page.waitForSelector('text=Đề đang mở');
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
/** Ngày dd/MM/yyyy sau n ngày theo đồng hồ của máy chủ giả (giờ thật + số đã tua). */
async function ngaySau(n) {
  const d = new Date(Date.now() + daTua + n * DAY + 7 * 3600e3);
  return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();
}
/** Làm đề thi thử trên giao diện: sai "sai" câu đầu, ở lại "phut" phút rồi nộp. */
async function thiThuUi(page, sai, phut, o) {
  await go(page, '#/nuoc-rut/thi-thu', '#nrTTStart');
  await page.click('#nrTTStart');
  await page.waitForSelector('.timer', { timeout: 15000 });
  if (o && o.roi) { // rời trang rồi quay lại (soát G-8: đề thi thử đếm như đề thi)
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__vis }); window.__vis = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); window.__vis = 'visible'; document.dispatchEvent(new Event('visibilitychange')); });
    check('Thi thử: rời trang có nhắc và đếm lần 1', /rời trang làm bài \(lần 1\)/.test(await page.textContent('.toast-wrap')));
  }
  const qids = await page.evaluate(() => {
    const a = JSON.parse(localStorage.getItem('ld_attempt') || 'null') || Object.values(localStorage).map((v) => { try { return JSON.parse(v); } catch (e) { return null; } }).find((v) => v && v.attemptToken);
    const t = a.attemptToken.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(t)))).qids;
  });
  const dap = await hook('nrdap?ma=' + encodeURIComponent(qids.join(',')));
  const qs = await page.$$('.q');
  for (let i = 0; i < qs.length; i++) {
    const d = dap[qids[i]];
    if (!d) continue;
    const sai1 = i < sai;
    if (d.loai === 'TN') { const o = await qs[i].$(`[data-opt="${sai1 ? (d.dap === 'A' ? 'B' : 'A') : d.dap}"]`); if (o) await o.click(); }
    else if (d.loai === 'DS') { for (let k = 0; k < 4; k++) { const v = sai1 ? (d.dap[k] === 'D' ? 'S' : 'D') : d.dap[k]; const b = await qs[i].$(`[data-tf="${k}:${v}"]`); if (b) await b.click(); } }
    else { const inp = await qs[i].$('[data-short]'); if (inp) await inp.fill(sai1 ? '99999' : d.dap); }
  }
  if (o && o.som) { // khách hàng: nộp sớm thì hộp Nộp bài báo trước
    await page.click('#btnSubmit');
    const hop = await page.textContent('.modal');
    check('Nộp sớm lượt đầu: báo bài sẽ chưa tính, ghi đang có và cần bao nhiêu phút', /chưa tính/.test(hop) && /0 phút/.test(hop) && /ít nhất 17 phút/.test(hop) && !/câu<\/b>, cần/.test(hop), hop);
    await shot(page, 's3b-nop-som.png');
    await page.click('.modal [data-close=""]');
  }
  await hook('tua?ms=' + phut * 60000);
  await page.reload(); await page.waitForSelector('.timer'); // đồng hồ trang theo máy chủ
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('#nrRes', { timeout: 20000 });
  await page.waitForTimeout(400);
  return qids.length;
}
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 18 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 18 E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();
  // Đưa đồng hồ máy chủ giả tới 07:00 (giờ VN) kế tiếp: bộ này tua thêm vài giờ, chạy buổi tối thì qua nửa đêm và lệch ngày.
  if (!COMPAT) await hook('tua?ms=' + (DAY - Date.now() % DAY));
  const A = await newPage(browser);

  if (COMPAT) {
    await login(A, { id: 'HS0001', pin: '0101', lop: '12A1' }); // học sinh mẫu của setup (như pha16.e2e.js)
    await A.goto(BASE + '/#/nuoc-rut'); await A.waitForTimeout(1200);
    check('máy chủ cũ: #/nuoc-rut về trang chủ, không có thẻ Nước rút', !(await A.$('#nrHome, #nrMap')) && /Đề đang mở/.test(await A.textContent('#app')));
    return finish(browser);
  }

  const all = await hook('hs');
  const hs = all.filter((x) => x.lop === '12A1' && x.pin !== '?');
  const [me, B, C] = hs;
  if (!C) throw new Error('Cần HS_MAU ≥ 6 (3 em lớp 12A1 có PIN)');
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_NHIEM_VU&v=CO');
  await hook(`xp?sid=${me.id}&xp=640&nhanVat=tinhTu`);

  // ---------- thầy: khai kỳ thi (màn 7) ----------
  const pc = await newPage(browser, 'pc');
  await adminLogin(pc);
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.waitForSelector('#nrKyThem');
  await pc.waitForSelector('#nrKyBody .muted, #nrKyBody table');
  check('Cài đặt: có 4 cài đặt nước rút', (await pc.$$('[data-k="CHO_NUOC_RUT"], [data-k="NUOC_RUT_SO_NGAY"], [data-k="THI_THU_SO_PHUT"], [data-k="THI_THU_CHUONG"]')).length === 4);
  await pc.click('#nrKyThem');
  await pc.fill('#kyTen', 'Thi tốt nghiệp THPT 2027');
  await pc.fill('#kyNgay', '31/02/2027');
  await pc.click('#kyLuu');
  await pc.waitForTimeout(500);
  check('Khai kỳ: ngày sai báo lỗi, hộp vẫn mở', !!(await pc.$('#kyLuu')) && /Ngày thi/.test(await pc.textContent('.toast-wrap').catch(() => '')));
  await pc.fill('#kyNgay', await ngaySau(28));
  await pc.fill('#kyLop', '12');
  await pc.click('#kyLuu');
  await pc.waitForSelector('#nrKyTbl');
  await pc.waitForTimeout(300);
  const kyTxt = await pc.textContent('#nrKy');
  check('Kỳ thi: đang nước rút · còn 28 ngày, khối 12, 30 ngày (mặc định)', /đang nước rút · còn 28 ngày/.test(kyTxt) && /khối 12/.test(kyTxt) && /30 ngày/.test(kyTxt), kyTxt);
  check('Kỳ thi: dòng kho luyện tập khối 12 cho đề thi thử', /Kho luyện tập khối 12/.test(kyTxt), kyTxt);
  await (await pc.$('#nrKy')).screenshot({ path: path.join(SHOTS, 's7-gv-ky-thi.png') });

  // ---------- em: trang chủ (màn 1) ----------
  await hook('nr?sid=' + me.id + '&ch=' + encodeURIComponent('Vật lí nhiệt:42:52,Khí lí tưởng:61:60,Từ trường:78:7'));
  await login(A, me);
  await go(A, '#/', '#nrHome');
  const home = await A.textContent('#nrHome');
  check('Trang chủ: thẻ Nước rút đếm ngược 28 ngày', /28\s*ngày/.test(home) && /Thi tốt nghiệp THPT 2027/.test(home), home.slice(0, 200));
  check('Trang chủ: thẻ Nước rút thay dòng nhiệm vụ (không còn #nvHome)', !(await A.$('#nvHome')));
  check('Trang chủ: 3 nhiệm vụ, A là đề thi thử tuần 1, B ôn bài hôm nay; +25 XP', /Đề thi thử tuần 1/.test(home) && /Ôn bài hôm nay/.test(home) && /\+25 XP/.test(home), home);
  check('Trang chủ: +25 tính theo việc ngắn, đề thi thử là việc của tuần', /việc ngắn: \+25 XP/.test(home) && /Đề thi thử là việc của tuần/.test(home), home);
  check('Trang chủ: bài hôm nay thuộc chương đỏ Vật lí nhiệt', /Ôn hôm nay:.*\n?.*Vật lí nhiệt/s.test(await A.textContent('#nrBai')));
  check('Trang chủ 390px không tràn ngang', await noOverflow(A));
  await shot(A, 's1-trang-chu.png');

  // ---------- thầy: xem đề, bỏ câu (màn 9) trước khi có em làm ----------
  await pc.goto(BASE + '/admin.html#/hoc-sinh/nuoc-rut');
  await pc.waitForSelector('#nrXemDe');
  await pc.click('#nrXemDe');
  await pc.waitForSelector('#nrDeTbl');
  check('Xem đề: 28 câu, có nút Bỏ câu', (await pc.$$('#nrDeTbl tbody tr')).length === 28 && !!(await pc.$('[data-nrbo]')));
  const ma0 = await pc.getAttribute('[data-nrbo]', 'data-nrbo');
  await pc.click('[data-nrbo]');
  await pc.waitForFunction((m) => document.querySelector('#nrDeTbl') && !document.querySelector(`[data-nrbo="${m}"]`), ma0, { timeout: 15000 });
  check('Bỏ câu: câu bị bỏ không còn trong đề, đề vẫn 28 câu', (await pc.$$('#nrDeTbl tbody tr')).length === 28);
  await pc.screenshot({ path: path.join(SHOTS, 's9-gv-xem-de.png') });
  await pc.keyboard.press('Escape');

  // ---------- em: trang Nước rút (màn 2), đổi bài ----------
  await go(A, '#/nuoc-rut', '#nrMap');
  const mau = await A.$$eval('#nrMap li', (l) => l.map((x) => x.dataset.mau));
  check('Bản đồ chương: đỏ (42%) · vàng (61%) · xám (chưa đủ 10 câu)', mau.join(',') === 'do,vang,xam', mau.join(','));
  check('Lịch 7 ngày tới có 7 ô', (await A.$$('#nrWeek > div')).length === 7);
  check('Trang Nước rút 390px không tràn ngang', await noOverflow(A));
  await shot(A, 's2-lo-trinh.png', true);
  const truoc = await A.textContent('#nrToday');
  await A.click('#nrDoi');
  await A.waitForFunction(() => document.querySelector('#nrToday') && !document.querySelector('#nrDoi'), null, { timeout: 15000 });
  check('Đổi bài: bài mới khác bài cũ, hết lượt đổi', (await A.textContent('#nrToday')) !== truoc && /đã đổi 1 lần/.test(await A.textContent('#nrToday')));

  // ---------- em: đề thi thử tuần 1 trên giao diện (màn 3, 4) ----------
  await go(A, '#/nuoc-rut/thi-thu', '#nrTTIntro');
  const intro = await A.textContent('#nrTTIntro');
  check('Vào đề thi thử: 50 phút, 28 câu, 18/4/6, "lượt đầu là lượt tính"', /50′/.test(intro) && /28/.test(intro) && /18 câu/.test(intro) && /4 câu/.test(intro) && /6 câu/.test(intro) && /Lượt đầu là lượt tính/i.test(intro), intro);
  await shot(A, 's3-vao-thi-thu.png');
  const n1 = await thiThuUi(A, 12, 45, { roi: true, som: true });
  const res = await A.textContent('#nrRes');
  check('Đề thi thử phát đủ 28 câu', n1 === 28, String(n1));
  check('Kết quả: Lượt đầu, 3 phần, bài mất điểm nhiều nhất', /Lượt đầu/.test(res) && /Phần I/.test(res) && /Phần II/.test(res) && /Phần III/.test(res) && /Bài mất điểm nhiều nhất/.test(res), res);
  check('Kết quả: có nút "Ôn bài này" (tối đa 3)', (await A.$$('#nrRes [data-nrbai]')).length >= 1 && (await A.$$('#nrRes [data-nrbai]')).length <= 3);
  const xpTxt = await A.textContent('#gmXp');
  check('Kết quả: XP như đề luyện tập (+10), nhiệm vụ đề thi thử xong', /Làm xong đề luyện tập\s*\+10/.test(xpTxt) && /Nhiệm vụ: Đề thi thử tuần 1/.test(xpTxt), xpTxt);
  check('Kết quả: thưởng xong hết nhiệm vụ ghi +25 (nước rút)', /\+25 XP/.test(xpTxt) && !/\+15 XP/.test(xpTxt), xpTxt);
  check('Kết quả: nút quay lại "← Nước rút"', !!(await A.$('a.btn[href="#/nuoc-rut"]')));
  await A.$eval('#nrRes', (el) => el.scrollIntoView({ block: 'start' }));
  await shot(A, 's4-ket-qua-thi-thu.png');
  const bai = await A.getAttribute('#nrRes [data-nrbai]', 'data-nrbai');
  await A.click('#nrRes [data-nrbai]');
  await A.click('#ptGoalSkip').catch(() => {});
  await A.waitForSelector('.timer', { timeout: 15000 });
  check('"Ôn bài này" mở đề nhanh đúng bài', (await A.textContent('#app')).includes(bai), bai);
  await A.click('#btnSubmit'); await A.click('[data-close="ok"]'); await A.waitForSelector('#nrVeKq', { timeout: 15000 });
  await A.click('#nrVeKq'); await A.waitForSelector('#nrRes', { timeout: 15000 });
  check('Ôn xong: nút "← Kết quả thi thử" mở lại đúng bài thi thử', /Bài mất điểm nhiều nhất/.test(await A.textContent('#nrRes')));
  { // đổi bài ngay ở trang chủ (em B chưa đổi)
    const P = await newPage(browser); await login(P, B); await go(P, '#/', '#nrDoiHome');
    const cu = await P.textContent('#nrBai'); await P.click('#nrDoiHome');
    await P.waitForFunction(() => document.querySelector('#nrBai') && !document.querySelector('#nrDoiHome'), null, { timeout: 15000 });
    check('Trang chủ: bấm "Đổi bài" một lần là đổi xong', (await P.textContent('#nrBai')) !== cu && !/nuoc-rut/.test(P.url()));
    await P.context().close();
  }

  // ---------- 3 tuần sau: đường tiến bộ 4 cột (màn 5) ----------
  for (const [w, sai] of [[2, 9], [3, 6], [4, 3]]) {
    await hook('tua?ms=' + 7 * DAY);
    const r = await hook(`nrtt?sid=${me.id}&sai=${sai}&phut=45`);
    if (!r.ok) check('Thi thử tuần ' + w + ' qua máy chủ', false, r.error);
    await hook(`nrtt?sid=${B.id}&sai=${4 + w * 3}&phut=45`); // B tụt dần
  }
  await login(A, me); // tua nhiều ngày: phiên cũ hết hạn
  await go(A, '#/nuoc-rut/tien-bo', '#nrTienBo');
  const tb = await A.textContent('#nrTienBo');
  check('Đường tiến bộ: 4 cột, "Điểm hiện tại" là TB 3 đề gần nhất', (await A.$$('.gm-nr-cols .c')).length === 4 && /Điểm hiện tại/.test(tb) && /TB 3 đề gần nhất/.test(tb), tb);
  await shot(A, 's5-duong-tien-bo.png', true);
  check('Đường tiến bộ: bấm từng tuần mở lại kết quả', (await A.$$('#nrTienBo a.nr-kq')).length === 4);
  await A.click('#nrTienBo a.nr-kq'); await A.waitForSelector('#nrRes');
  check('Mở lại kết quả tuần 1 từ Đường tiến bộ', /Đề thi thử tuần 1/.test(await A.textContent('#nrRes')));

  // ---------- 7 ngày cuối, ngày trước kỳ thi, ngày thi, tổng kết (màn 6) ----------
  await go(A, '#/', '#nrHome');
  const h7 = await A.textContent('#nrHome');
  check('7 ngày cuối: không có bài mới, ghi "7 ngày cuối"', /7 ngày cuối/.test(h7) && !(await A.$('#nrBai')), h7);
  check('7 ngày cuối: không còn nhiệm vụ Ôn bài', !/Ôn bài hôm nay/.test(h7), h7);
  await shot(A, 's6a-tuan-cuoi.png');
  // ngày nghỉ chung: vẫn đếm ngược, vẫn vào được lộ trình (soát G-16)
  await hook('set?k=CHUOI_NGAY_NGHI&v=' + encodeURIComponent([await ngaySau(-1), await ngaySau(0)].join(', ')));
  await go(A, '#/', '#nrHome');
  const ng = await A.textContent('#nrHome');
  check('Ngày nghỉ: vẫn đếm ngược, không giao việc, có "Xem lộ trình"', /ngày nghỉ/.test(ng) && /còn 7 ngày/.test(ng) && !!(await A.$('#nrGo')) && !(await A.$('#nrNv')), ng);
  await hook('set?k=CHUOI_NGAY_NGHI&v=');
  await hook('tua?ms=' + 6 * DAY);
  await login(A, me);
  await go(A, '#/', '#nrHome');
  check('Ngày trước kỳ thi: "Mai em thi rồi!", không có nhiệm vụ', /Mai em thi rồi/.test(await A.textContent('#nrHome')) && !(await A.$('#nrNv')));
  await shot(A, 's6b-mai-thi.png');
  check('Không giục nhóm lửa lại (hôm trước thi)', !(await A.$('#stNote [data-stx="khep"]')));
  await hook('tua?ms=' + DAY);
  await go(A, '#/', '#nrHome');
  check('Ngày thi: "Chúc em thi tốt!"', /Chúc em thi tốt/.test(await A.textContent('#nrHome')));
  check('Ngày thi: mở huy hiệu Về đích (đã làm đủ mọi đề thi thử)', /Về đích/.test(await A.textContent('#nrHhMoi').catch(() => '')));
  await shot(A, 's6c-ngay-thi.png');
  check('Không giục nhóm lửa lại (ngày thi)', !(await A.$('#stNote [data-stx="khep"]')));
  await hook('tua?ms=' + DAY);
  await go(A, '#/', '#nrHome');
  const tk = await A.textContent('#nrHome');
  check('Sau kỳ thi: "Em đã về đích!" kèm số đề thi thử', /Em đã về đích/.test(tk) && /4 đề thi thử/.test(tk), tk);
  await shot(A, 's6e-ve-dich.png');
  const D = await newPage(browser, 'mb', true);
  await login(D, me);
  await go(D, '#/', '#nrHome');
  await shot(D, 's6d-ve-dich-toi.png');
  await D.context().close();

  // ---------- thầy: Học sinh → Nước rút (màn 8) ----------
  await adminLogin(pc);
  await pc.goto(BASE + '/admin.html#/hoc-sinh/nuoc-rut');
  await pc.reload();
  await pc.waitForSelector('#nrHsTbl');
  const gv = await pc.textContent('#app');
  check('Nước rút theo lớp: cột điểm 4 tuần, chương yếu nhất', (await pc.$$('.gm-nr-cols .c')).length === 4 && /Chương lớp yếu nhất/.test(gv), gv.slice(0, 300));
  const bRow = await pc.textContent(`#nrHsTbl tr[data-hs="${B.id}"]`);
  check('Bảng em: B "tụt 2 tuần liền" có nút Nhắc', /tụt 2 tuần liền/.test(bRow) && !!(await pc.$(`#nrHsTbl tr[data-hs="${B.id}"] [data-nrnhac]`)), bRow);
  await pc.click(`#nrHsTbl tr[data-hs="${B.id}"] [data-nrnhac]`);
  await pc.waitForSelector('#cnText');
  check('Nhắc: mẫu đầu là lời nhắc làm đề thi thử', /đề thi thử/.test(await pc.inputValue('#cnText')));
  await pc.keyboard.press('Escape');
  await pc.screenshot({ path: path.join(SHOTS, 's8-gv-nuoc-rut.png'), fullPage: true });
  await pc.click('#nrXemDe');
  await pc.waitForSelector('#nrDeTbl');
  check('Xem đề đã có bài nộp: không còn nút Bỏ câu', !(await pc.$('[data-nrbo]')));
  await pc.keyboard.press('Escape');

  // ---------- chế độ tối + tắt công tắc ----------
  const T = await newPage(browser, 'mb', true);
  await hook('set?k=CHO_NUOC_RUT&v=KHONG');
  await login(T, me);
  await go(T, '#/', '#gmHome');
  check('Tắt CHO_NUOC_RUT: không có thẻ Nước rút', !(await T.$('#nrHome')));
  await hook('set?k=CHO_NUOC_RUT&v=CO');
  await T.context().close();

  return finish(browser);
})().catch((e) => { console.error(e); process.exit(1); });
