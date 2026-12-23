// E2E Pha 8 (người làm): tab Soát câu, tìm câu lỗi ở Ngân hàng, học sinh báo lỗi câu.
//   Máy chủ mới:  KHO_SOAT=1 PORT=8787 node tests/dev-server.js
//                 PORT=8787 ADMIN_PW=<mật khẩu> LIBS_DIR=<node_modules có katex> node tests/pha8.e2e.js [thư mục ảnh]
//   Máy chủ cũ:   SERVER_COMPAT=1.0.0 cho cả dev-server và lệnh này → không có tab Soát câu, không có ô "Tìm cả câu bị loại".
// Chụp ở 1280×800 và 390×844; ảnh mặc định vào tests/screenshots/pha8.
const { chromium } = require('playwright');
const { navClick } = require('./nav-helper');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots', 'pha8');
const LIBS = process.env.LIBS_DIR;
const COMPAT = process.env.SERVER_COMPAT === '1.0.0';
fs.mkdirSync(SHOTS, { recursive: true });

async function routeCdn(page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|lh3\.googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await page.route(/cdnjs\.cloudflare\.com/, (r) => {
    const u = r.request().url();
    if (!LIBS) return r.fulfill({ status: 200, body: '' });
    const map = [
      [/katex\.min\.css$/, 'katex/dist/katex.min.css', 'text/css'],
      [/auto-render\.min\.js$/, 'katex/dist/contrib/auto-render.min.js', 'text/javascript'],
      [/katex\.min\.js$/, 'katex/dist/katex.min.js', 'text/javascript'],
      [/chart\.umd\.min\.js$/, 'chart.js/dist/chart.umd.js', 'text/javascript'],
      [/fonts\/(.+)$/, null, 'font/woff2']
    ];
    for (const [re, file, type] of map) {
      const m = u.match(re);
      if (m) return r.fulfill({ status: 200, contentType: type, body: fs.readFileSync(path.join(LIBS, file || 'katex/dist/fonts/' + m[1])) });
    }
    return r.fulfill({ status: 404, body: '' });
  });
}
function check(cond, msg) { if (!cond) throw new Error('KHÔNG ĐẠT: ' + msg); console.log('  ✓ ' + msg); }

async function newPage(browser, errors, vp, scheme) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme || 'light' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await routeCdn(p);
  return p;
}
async function loginAdmin(p) {
  await p.goto(BASE + '/admin.html');
  await p.fill('#pw', process.env.ADMIN_PW);
  await p.click('#btnLogin');
  await p.waitForSelector('#nav:not(.hidden)', { state: 'attached' });
  await p.waitForTimeout(400);
}
async function loginStudent(p) {
  await p.goto(BASE + '/');
  await p.waitForSelector('#selClass option[value="12A1"]', { state: 'attached' });
  await p.selectOption('#selClass', '12A1');
  await p.waitForSelector('#selStudent option[value="HS0001"]', { state: 'attached' });
  await p.selectOption('#selStudent', 'HS0001');
  await p.fill('#pin', '0101');
  await p.click('#btnLogin');
  await p.waitForSelector('#homeMain');
}
const cards = (p) => p.$$eval('#rvBody .rv-card', (els) => els.length);

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  if (COMPAT) {
    const ad = await newPage(browser, errors, { width: 1280, height: 800 });
    await loginAdmin(ad);
    check(!(await ad.isVisible('#navReview')), 'máy chủ 1.0.0: không có mục Soát câu trên menu');
    await ad.goto(BASE + '/admin.html#/soat-cau');
    await ad.waitForSelector('#reviewNeedUpdate');
    check(/Cần cập nhật máy chủ/.test(await ad.textContent('#reviewNeedUpdate')), 'máy chủ 1.0.0: mở thẳng #/soat-cau hiện "Cần cập nhật máy chủ"');
    await ad.goto(BASE + '/admin.html#/ngan-hang');
    await ad.waitForTimeout(600);
    check(!(await ad.isVisible('#bkCaLoi')), 'máy chủ 1.0.0: không có ô "Tìm cả câu bị loại"');
    for (const nav of ['home', 'exams', 'students', 'results', 'settings']) {
      await navClick(ad, `[data-nav="${nav}"]`);
      await ad.waitForTimeout(300);
    }
    const st = await newPage(browser, errors, { width: 390, height: 844 });
    await loginStudent(st);
    await st.click('text=Bắt đầu làm bài');
    await st.waitForSelector('#btnStart');
    await st.click('#btnStart');
    await st.waitForSelector('.timer');
    await st.click('#btnSubmit');
    await st.click('[data-close="ok"]');
    await st.waitForSelector('.score-ring', { timeout: 15000 });
    check(!(await st.$('[data-report]')), 'máy chủ 1.0.0: không có liên kết "Báo lỗi câu này"');
    check(errors.length === 0, 'không lỗi JavaScript' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await browser.close();
    return;
  }

  // ---------- HỌC SINH (điện thoại 390×844): làm đề mẫu, báo lỗi 1 câu ----------
  const st = await newPage(browser, errors, { width: 390, height: 844 });
  await loginStudent(st);
  await st.click('text=Bắt đầu làm bài');
  await st.waitForSelector('#btnStart');
  if (await st.$('[data-goal="8"]')) await st.click('[data-goal="8"]');
  await st.click('#btnStart');
  await st.waitForSelector('.timer');
  const qs = await st.$$('.q');
  await qs[0].$('[data-opt="A"]').then((b) => b.click());
  await st.click('#btnSubmit');
  await st.click('[data-close="ok"]');
  await st.waitForSelector('.score-ring', { timeout: 15000 });
  await st.waitForTimeout(300);
  const nLinks = await st.$$eval('[data-report]', (e) => e.length);
  check(nLinks > 0, `trang xem đáp án có liên kết "Báo lỗi câu này" (${nLinks} câu)`);
  await st.click('#rvDetail [data-rvfilter="all"]'); // Pha 20 mục D: chi tiết từng câu đang thu
  await st.click('#rv-1 [data-report]');
  await st.waitForSelector('#rpSend');
  await st.check('input[name=rpLyDo][value="DAP_AN"]');
  await st.fill('#rpNote', 'Em nghĩ đáp án đúng là B');
  await st.screenshot({ path: path.join(SHOTS, '04-hoc-sinh-bao-loi-390.png') });
  await st.click('#rpSend');
  await st.waitForSelector('#rpThanks');
  check(/thầy sẽ xem lại/.test(await st.textContent('#rpThanks')), 'gửi báo lỗi → "Cảm ơn em, thầy sẽ xem lại câu này."');
  await st.click('.modal [data-close]');
  await st.waitForSelector('#rv-1 .report-done');
  check(true, 'liên kết đổi thành "✓ Đã báo lỗi câu này"');

  // ---------- GIÁO VIÊN (1280×800) ----------
  const ad = await newPage(browser, errors, { width: 1280, height: 800 });
  await loginAdmin(ad);
  check(await ad.isVisible('#navReview'), 'menu có mục Soát câu');
  await navClick(ad, '#navReview');
  await ad.waitForSelector('#rvBody .rv-card, #rvEmpty');
  const nLoai = await cards(ad);
  check(nLoai >= 5, `nhóm "Bị loại khỏi ngân hàng" có ${nLoai} câu`);
  const loaiText = await ad.textContent('#rvBody');
  for (const t of ['không rõ dạng', 'thiếu nội dung']) check(loaiText.toLowerCase().includes(t), `có lý do "${t}"`);
  check(!/Lời giải|loiGiai/.test(await ad.$eval('#rvBody', (e) => e.innerText)), 'danh sách không hiện lời giải');
  await ad.screenshot({ path: path.join(SHOTS, '01-soat-cau-bi-loai-1280.png') });

  // Xem đầy đủ một câu bị loại: modal có "Hàng N trong Sheet kho" và nút mở Sheet kho
  await ad.click('#rvBody .rv-card [data-rvview]');
  await ad.waitForSelector('#bkRow');
  check(/Hàng \d+ trong Sheet kho/.test(await ad.textContent('#bkRow')), 'Xem đầy đủ hiện "Hàng N trong Sheet kho"');
  const href = await ad.getAttribute('#bkOpenSheet', 'href');
  check(/docs\.google\.com\/spreadsheets\/d\/.+range=A\d+/.test(href || ''), 'nút "Mở trong Sheet kho" trỏ đúng hàng');
  await ad.screenshot({ path: path.join(SHOTS, '01b-xem-day-du-cau-loi-1280.png') });
  await ad.click('.modal [data-close]');

  // Nhóm nghi trùng: cặp câu, đánh dấu Đã soát cả cặp → ẩn
  await ad.click('.rv-chip[data-nhom="TRUNG"]');
  await ad.waitForSelector('#rvBody .rv-pair, #rvEmpty');
  const nTrung = await cards(ad);
  check(nTrung >= 1 && (await ad.$('#rvBody .rv-pair')), `nhóm "Nghi trùng" có ${nTrung} cặp`);
  await ad.screenshot({ path: path.join(SHOTS, '02-soat-cau-nghi-trung-1280.png') });
  await ad.click('#rvBody .rv-card [data-rvmark="DA_SOAT"]');
  await ad.waitForFunction((n) => document.querySelectorAll('#rvBody .rv-card').length === n - 1, nTrung);
  check(true, 'Đã soát (cả cặp) → cặp ẩn khỏi danh sách');
  await ad.check('#rvAll');
  await ad.waitForFunction((n) => document.querySelectorAll('#rvBody .rv-card').length === n, nTrung);
  check(/Đã soát/.test(await ad.textContent('#rvBody')), '"Hiện cả câu đã soát" hiện lại cặp với nhãn Đã soát');
  await ad.uncheck('#rvAll');

  // Ghi chú cần kiểm tra (đọc theo lượt)
  await ad.click('.rv-chip[data-nhom="GHI_CHU"]');
  await ad.waitForSelector('#rvBody .rv-card, #rvEmpty', { timeout: 20000 });
  check((await cards(ad)) >= 2, 'nhóm "Ghi chú cần kiểm tra" có câu (từ lời giải và cột Ghi chú phân loại)');

  // Học sinh báo lỗi
  await ad.click('.rv-chip[data-nhom="BAO_LOI"]');
  await ad.waitForSelector('#rvBody .rv-card, #rvEmpty');
  const blText = await ad.textContent('#rvBody');
  check((await cards(ad)) === 1 && /đáp án có vẻ sai/i.test(blText) && /đáp án đúng là B/.test(blText), 'nhóm "Học sinh báo lỗi" có báo lỗi vừa gửi (lý do + ghi chú)');
  await ad.click('#rvBody .rv-card [data-rvmark="CAN_SUA"]');
  await ad.waitForSelector('#rvNote');
  await ad.fill('#rvNote', 'Sửa đáp án trong kho');
  await ad.click('#rvNoteOk');
  await ad.waitForSelector('#rvBody .rv-card :text("Cần sửa")');
  check(true, 'Cần sửa kèm ghi chú → nhãn "Cần sửa"');
  await ad.screenshot({ path: path.join(SHOTS, '03-soat-cau-bao-loi-1280.png') });
  check(/Soát câu \(\d+\)/.test(await ad.textContent('#navReview')), 'menu hiện số câu cần soát');

  // Ngân hàng: Tìm cả câu bị loại
  await navClick(ad, '[data-nav="bank"]');
  await ad.waitForSelector('#bkCaLoi');
  await ad.check('#bkCaLoi');
  await ad.waitForSelector('.bank-bad', { timeout: 15000 });
  const bad = await ad.$('.bank-bad');
  check(!!bad, 'Ngân hàng: "Tìm cả câu bị loại" hiện câu bị loại có nhãn lỗi');
  check(!(await bad.$('text=+ Giỏ')), 'câu bị loại không có nút "+ Giỏ"');
  check(!!(await bad.$('a[href*="docs.google.com/spreadsheets"]')), 'câu bị loại có liên kết "Mở trong Sheet kho"');

  // Vòng 2 (K-2): trang Cài đặt có 2 khóa mới
  await navClick(ad, '[data-nav="settings"]');
  await ad.waitForSelector('#btnSaveSet');
  check(await ad.$('select[data-k="CHO_BAO_LOI"]') && await ad.$('input[data-k="TU_KHOA_CAN_SOAT"]'), 'Cài đặt có "Báo lỗi câu này" (Bật/Tắt) và cụm chữ cần soát');
  // Vòng 2 (G-1): vào lại trang quản trị (Tổng quan) → nhãn có số ngay
  const ad2 = await newPage(browser, errors, { width: 1280, height: 800 });
  await loginAdmin(ad2);
  await ad2.waitForFunction(() => /Soát câu \(\d+\)/.test(document.getElementById('navReview').textContent), null, { timeout: 8000 });
  check(true, 'đăng nhập lại: nhãn "Soát câu (N)" có số ngay ở trang Tổng quan');
  // Vòng 2 (R-1): đề mẫu bị xóa → báo lỗi câu của đề đó có nhãn "Câu đã bị xóa", Đã soát được
  const post = (b) => fetch(BASE + '/exec', { method: 'POST', body: JSON.stringify(b) }).then((r) => r.json());
  const tk = (await post({ action: 'loginAdminPassword', password: process.env.ADMIN_PW })).data.token;
  check((await post({ action: 'adminDeleteExam', token: tk, examId: 'DEMAU' })).ok, 'xóa đề mẫu (qua máy chủ)');
  await ad2.goto(BASE + '/admin.html#/soat-cau');
  await ad2.waitForSelector('.rv-chip[data-nhom="BAO_LOI"]');
  await ad2.click('.rv-chip[data-nhom="BAO_LOI"]');
  await ad2.waitForSelector('#rvBody [data-daxoa]');
  check(/bị xóa khỏi đề/.test(await ad2.textContent('#rvBody [data-daxoa]')) && !(await ad2.$('#rvBody [data-rvview]')), 'câu của đề đã xóa: nhãn "Câu đã bị xóa khỏi đề", không có Xem đầy đủ');
  await ad2.click('#rvBody .rv-card [data-rvmark="DA_SOAT"]');
  await ad2.waitForSelector('#rvEmpty');
  check(true, 'Đã soát câu đã xóa → rời nhóm Học sinh báo lỗi');
  await ad2.screenshot({ path: path.join(SHOTS, '06-bao-loi-cau-da-xoa-1280.png') });

  // Điện thoại: tab Soát câu
  const adM = await newPage(browser, errors, { width: 390, height: 844 }, 'dark');
  await loginAdmin(adM);
  await adM.goto(BASE + '/admin.html#/soat-cau');
  await adM.waitForSelector('#rvBody .rv-card, #rvEmpty');
  const overflow = await adM.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(overflow <= 1, 'điện thoại 390px: không tràn ngang (' + overflow + ' px)');
  await adM.screenshot({ path: path.join(SHOTS, '05-soat-cau-dien-thoai-toi-390.png') });

  check(errors.length === 0, 'không lỗi JavaScript' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
})().catch((e) => { console.error(e.message || e); process.exit(1); });
