// Pha 12 — Chuỗi ngày + Cần nhắc: kiểm thử giao diện TC-12.20 … TC-12.27 (docs/spec/pha-12-chuoi-ngay.md).
// Cần dev-server MỚI (chưa ai làm bài) đang chạy:  PORT=8799 node tests/dev-server.js
//   PORT=8799 HS_MAU=20 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha12.e2e.js [thư mục ảnh]   (cần HS_MAU: TC-12.24 chọn 2 em — soát G-11)
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm TC-12.26 (máy chủ cũ → không có gì mới).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha12');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
let TUA = 0; // tổng thời gian đã tua đồng hồ máy chủ: ngày của máy chủ = ngày thật + TUA (gần nửa đêm có thể lệch 1 ngày)
const hook = (q) => { const m = /^tua\?ms=(\d+)/.exec(q); if (m) TUA += +m[1]; return fetch(BASE + '/__' + q).then((r) => r.json()); };
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
  if (dark) opt.colorScheme = 'dark';
  const ctx = await browser.newContext(opt);
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  return page;
}
async function login(page, sid, pin) {
  await page.goto(BASE + '/');
  await page.waitForSelector('#selClass option[value="12A1"]', { state: 'attached' });
  await page.selectOption('#selClass', '12A1');
  await page.waitForSelector(`#selStudent option[value="${sid}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', sid);
  await page.fill('#pin', pin);
  await page.click('#btnLogin');
  await page.waitForSelector('text=Đề đang mở');
}
async function freshHome(page) {
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/');
  await page.reload();
  await page.waitForSelector('text=Đề đang mở');
  await page.waitForTimeout(500);
}
async function adminLogin(pc) {
  await pc.goto(BASE + '/admin.html#/');
  await pc.reload();
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
}
async function doExam(page) {
  await page.goto(BASE + '/#/');
  await page.waitForSelector('.exam-card a.btn-primary');
  await page.click('.exam-card a.btn-primary');
  await page.waitForSelector('#btnStart');
  if (await page.$('[data-goal]')) await page.click('[data-goal]');
  await page.click('#btnStart');
  await page.waitForSelector('.timer');
  for (const q of await page.$$('.q')) {
    const opt = await q.$('[data-opt="A"]'); if (opt) { await opt.click(); continue; }
    const tf = await q.$$('[data-tf$=":D"]'); if (tf.length) { for (const b of tf) await b.click(); continue; }
    const inp = await q.$('input'); if (inp) await inp.fill('1');
  }
  await hook('tua?ms=' + 8 * 60000); // đề mẫu 15 phút: 8 phút ≥ 1/3 thời gian
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(500);
}
const vnDay = (off) => { const d = new Date(Date.now() + TUA + 7 * 3600e3 + off * 86400e3); return d.toISOString().slice(0, 10); };
const vnText = (iso) => iso.split('-').reverse().join('/');
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 12 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 12 E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();
  // Đồng hồ máy chủ giả tới 07:00 (giờ VN) kế tiếp: chạy buổi tối mà tua thêm vài giờ thì qua nửa đêm, lệch ngày học.
  if (!process.env.SERVER_COMPAT) await hook('tua?ms=' + (86400e3 - Date.now() % 86400e3));
  const page = await newPage(browser);

  // ---------- TC-12.26: công tắc tắt (mặc định) / máy chủ cũ ----------
  await login(page, 'HS0001', '0101');
  check('TC-12.26 công tắc tắt: không có viên 🔥', !(await page.$('#stPill')));
  check('TC-12.26 công tắc tắt: không có ô lời nhắc', !(await page.$('#stNote')));
  const pc = await newPage(browser, 'pc');
  await adminLogin(pc);
  await pc.waitForTimeout(600);
  if (COMPAT) {
    check('TC-12.26 máy chủ cũ: trang quản trị không có khung Cần nhắc', !(await pc.$('#cnCard')) && !(await pc.$('#cnStat')));
    await page.goto(BASE + '/#/thanh-tich/chuoi'); await page.waitForTimeout(800);
    check('TC-12.26 máy chủ cũ: không có tab Chuỗi ngày', !(await page.$('#stCal')));
    return finish(browser);
  }
  check('TC-12.26 công tắc tắt: khung Cần nhắc vẫn có (Q5)', !!(await pc.$('#cnCard')));

  // ---------- bật Thành tích ----------
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('xp?sid=HS0001&xp=520&nhanVat=phiHanhGia');
  await freshHome(page);

  // ---------- TC-12.20: viên 🔥 trong ô nhân vật, ô không cao thêm, nút làm bài trong màn hình ----------
  await page.waitForSelector('#stPill');
  check('TC-12.20 viên "🔥 Bắt đầu" khi chưa có ngày học', /Bắt đầu/.test(await page.textContent('#stPill')), await page.textContent('#stPill'));
  const hCo = await page.$eval('#gmHome', (e) => e.getBoundingClientRect().height);
  const hKhong = await page.evaluate(() => { const p = document.getElementById('stPill'); const n = p.nextSibling; const par = p.parentNode; p.remove(); const h = document.getElementById('gmHome').getBoundingClientRect().height; par.insertBefore(p, n); return h; });
  check('TC-12.20 chiều cao ô nhân vật bằng khi không có viên (±2 px)', Math.abs(hCo - hKhong) <= 2, hCo + ' vs ' + hKhong);
  const btnBottom = await page.$eval('.exam-card a.btn-primary', (e) => e.getBoundingClientRect().bottom);
  check('TC-12.20 nút "Bắt đầu làm bài" trong màn hình đầu 390×844', btnBottom <= 844, String(Math.round(btnBottom)));
  await shot(page, '01-trang-chu-bat-dau.png');

  // ---------- TC-12.21: bài nghiêm túc đầu tiên trong ngày → dòng chuỗi; bài thứ hai → không ----------
  await doExam(page);
  const line = await page.textContent('#stRes').catch(() => '');
  const me = await page.evaluate(() => App.api('xpMe', {}, { tokenKey: App.tokenKey }).catch((e) => ({ err: e.message })));
  check('TC-12.21 trang kết quả có dòng chuỗi (ngày học đầu tiên)', /Ngày học đầu tiên/.test(line), line);
  check('TC-12.21 khớp máy chủ: chuỗi 1, hôm nay đã học', me && me.chuoi && me.chuoi.so === 1 && me.chuoi.homNay === true, JSON.stringify(me && me.chuoi && { so: me.chuoi.so, homNay: me.chuoi.homNay }));
  await (await page.$('#gmXp')).screenshot({ path: path.join(SHOTS, '02-ket-qua-ngay-dau.png') });
  await doExam(page);
  check('TC-12.21 bài thứ hai trong ngày: không có dòng chuỗi', !(await page.$('#stRes')));
  await page.goto(BASE + '/#/'); await page.waitForSelector('#stPill');
  check('TC-12.20 sau khi học: viên "🔥 1 ngày" (lửa cam)', /1 ngày/.test(await page.textContent('#stPill')) && !(await page.$('#stPill.off')), await page.textContent('#stPill'));

  // chuỗi 9 ngày, hôm nay chưa học, dùng 1 thẻ hôm -5 → dòng kết quả "Chuỗi 10 ngày học!"
  await hook('ch?sid=HS0001&so=9&max=12&the=1&hoc=-1,-2,-3,-4,-8,-9,-10,-12,-13&dung=-5');
  // ngày nghỉ = hôm nay của MÁY CHỦ − 11 (đồng hồ máy chủ đã tua; gần nửa đêm có thể khác ngày của máy chạy kiểm thử)
  const lichSv = await page.evaluate(() => App.api('xpMe', {}, { tokenKey: App.tokenKey }).then((r) => r.chuoi.lich).catch(() => []));
  const hqSv = lichSv.filter((o) => o.loai === 'h').map((o) => o.ngay).sort().pop(); // hoc=-1 → hôm qua của máy chủ
  const ngayNghi = hqSv ? new Date(Date.parse(hqSv + 'T00:00:00Z') - 10 * 86400e3).toISOString().slice(0, 10) : vnDay(-11);
  await hook(`set?k=CHUOI_NGAY_NGHI&v=${encodeURIComponent(vnText(ngayNghi))}`);
  await freshHome(page);
  check('TC-12.20 hôm nay chưa học: viên nhạt "🔥 9 ngày"', !!(await page.$('#stPill.off')) && /9 ngày/.test(await page.textContent('#stPill')));
  await shot(page, '03-trang-chu-chuoi-9.png');

  // ---------- TC-12.23: tab Chuỗi ngày ----------
  await page.goto(BASE + '/#/thanh-tich/chuoi');
  await page.waitForSelector('#stCal');
  const cal = await page.$$eval('#stCal .d', (ds) => ({ n: ds.length, today: ds.filter((d) => d.classList.contains('today')).length,
    the: ds.filter((d) => d.classList.contains('the') && /🧊/.test(d.textContent)).length, nghi: ds.filter((d) => d.classList.contains('nghi')).length,
    hoc: ds.filter((d) => d.classList.contains('hoc')).length }));
  check('TC-12.23 lịch 28 ô, 1 ô hôm nay có viền', cal.n === 28 && cal.today === 1, JSON.stringify(cal));
  check('TC-12.23 ô thẻ có 🧊, ô nghỉ chung có sọc, 9 ô học', cal.the === 1 && cal.nghi === 1 && cal.hoc === 9, JSON.stringify(cal));
  const hero = await page.textContent('#stHero');
  check('TC-12.23 số chuỗi, kỷ lục, thẻ khớp máy chủ', (await page.textContent('.gm-st-big b')) === '9' && /Kỷ lục 12 ngày/.test(hero) && /Thẻ giữ lửa: 1\/2/.test(hero), hero.replace(/\s+/g, ' '));
  check('TC-12.23 không có bảng xếp hạng chuỗi', !/xếp hạng/i.test(await page.textContent('#app')));
  check('TC-12.23 thanh thẻ có "Chuỗi ngày" đang chọn', /Chuỗi ngày/.test(await page.textContent('.gm-tabs a.on')));
  await shot(page, '04-thanh-tich-chuoi.png', true);
  await doExam(page);
  const line2 = await page.textContent('#stRes').catch(() => '');
  check('TC-12.21 dòng "Chuỗi 10 ngày học!" + kỷ lục', /Chuỗi 10 ngày học!/.test(line2) && /Còn 3 ngày nữa là phá kỷ lục/.test(line2), line2);
  await (await page.$('#gmXp')).screenshot({ path: path.join(SHOTS, '05-ket-qua-chuoi-10.png') });

  // ---------- TC-12.22: chuỗi đã khép → ô một lần ----------
  await hook('ch?sid=HS0001&so=9&max=12&the=0&hoc=-4,-5,-6');
  await freshHome(page);
  const note = await page.textContent('#stNote').catch(() => '');
  check('TC-12.22 ô "Ngọn lửa 9 ngày đã tắt", không có chữ "mất"', /Ngọn lửa 9 ngày đã tắt/.test(note) && !/mất/i.test(note), note);
  check('TC-12.22 viên "🔥 Nhóm lửa lại"', /Nhóm lửa lại/.test(await page.textContent('#stPill')));
  await shot(page, '06-trang-chu-khep.png');
  await page.click('#stNote [data-stx]');
  await freshHome(page);
  check('TC-12.22 bấm × rồi tải lại → không hiện lại', !(await page.$('#stNote')));

  // ---------- TC-12.24: Tổng quan → Cần nhắc → gửi trên web ----------
  await adminLogin(pc);
  await pc.waitForSelector('#cnTbl');
  check('TC-12.24 ô thống kê "⚠️ Cần nhắc"', /Cần nhắc/.test(await pc.textContent('#cnStat').catch(() => '')));
  const rowHS1 = await pc.$('[data-cn="HS0001"]');
  check('TC-12.24 Học Sinh Mẫu có trong danh sách (chưa học 4 ngày, vừa khép chuỗi 9)', !!rowHS1);
  const ids = await pc.$$eval('[data-cn]', (xs) => xs.map((x) => x.dataset.cn));
  const other = ids.find((x) => x !== 'HS0001');
  await pc.$$eval('[data-cn]', (xs) => xs.forEach((x) => { if (x.checked) x.click(); }));
  await pc.click('[data-cn="HS0001"]'); if (other) await pc.click(`[data-cn="${other}"]`);
  check('TC-12.24 nút "Nhắc 2 em đã chọn"', /Nhắc 2 em/.test(await pc.textContent('#cnSend')), await pc.textContent('#cnSend'));
  await pc.screenshot({ path: path.join(SHOTS, '07-quan-tri-can-nhac.png'), fullPage: true });
  await pc.click('#cnSend'); await pc.waitForSelector('#cnText');
  await (await pc.$('.modal')).screenshot({ path: path.join(SHOTS, '08-hop-nhac.png') });
  await pc.click('#cnWeb');
  await pc.waitForFunction(() => /web/.test((document.querySelector('[data-cn="HS0001"]') || {}).closest ? document.querySelector('[data-cn="HS0001"]').closest('tr').textContent : ''), null, { timeout: 8000 }).catch(() => {});
  const daNhac = await pc.$eval('[data-cn="HS0001"]', (x) => x.closest('tr').querySelector('.gm-st-done').textContent).catch(() => '');
  check('TC-12.24 cột "Đã nhắc" cập nhật (web)', /web/.test(daNhac), daNhac);
  // Chép để gửi Zalo → bộ nhớ tạm có tên + lời nhắc đã thay {ten}
  if (other) {
    await pc.$$eval('[data-cn]', (xs) => xs.forEach((x) => { if (x.checked) x.click(); }));
    await pc.click(`[data-cn="${other}"]`);
    await pc.click('#cnSend'); await pc.waitForSelector('#cnText');
    await pc.fill('#cnText', '{ten} ơi, làm một đề nhanh nhé.');
    await pc.click('#cnChep'); await pc.waitForTimeout(800);
    const clip = await pc.evaluate(() => navigator.clipboard.readText()).catch((e) => 'ERR ' + e.message);
    check('TC-12.24 "Chép để gửi Zalo" đưa đúng văn bản vào bộ nhớ tạm', /:\n\S+ ơi, làm một đề nhanh nhé\./.test(clip) && !/\{ten\}/.test(clip), clip);
  }
  // em thấy lời nhắc với tên gọi đúng, chỉ một ô
  await freshHome(page);
  const teach = await page.textContent('#stNote.teach').catch(() => '');
  check('TC-12.22/24 em thấy "Lời nhắc của thầy" với tên gọi đúng', /Lời nhắc của thầy/.test(teach) && /Mẫu/.test(teach) && !/\{ten\}/.test(teach), teach);
  check('TC-12.22 chỉ một ô thông báo', (await page.$$('#stNote')).length === 1);
  await shot(page, '09-trang-chu-loi-nhac.png');
  await page.click('#stNote [data-stx]'); await page.waitForTimeout(600);
  await freshHome(page);
  check('TC-12.22 bấm × lời nhắc rồi tải lại → không hiện', !(await page.$('#stNote')));
  // hộp xem nhanh
  await pc.click('[data-cnxem]'); await pc.waitForSelector('.modal .gm-st-cal');
  check('TC-12.24 bấm tên em → hộp xem nhanh có lịch 28 ô', (await pc.$$('.modal .gm-st-cal .d')).length === 28);
  await pc.keyboard.press('Escape');

  // ---------- TC-12.25: Cài đặt ----------
  await pc.goto(BASE + '/admin.html#/cai-dat'); await pc.waitForSelector('[data-k="CHUOI_NGAY_NGHI"]');
  await pc.fill('[data-k="CHUOI_NGAY_NGHI"]', '20/11/2026, 05/02/2027-12/02/2027');
  await pc.fill('[data-k="NHAC_SAU_NGAY"]', '4');
  await pc.click('#btnSaveSet'); await pc.waitForSelector('text=Đã lưu cài đặt');
  await pc.reload(); await pc.waitForSelector('[data-k="CHUOI_NGAY_NGHI"]');
  check('TC-12.25 lưu rồi tải lại vẫn đúng', (await pc.inputValue('[data-k="CHUOI_NGAY_NGHI"]')) === '20/11/2026, 05/02/2027-12/02/2027' && (await pc.inputValue('[data-k="NHAC_SAU_NGAY"]')) === '4');
  await pc.fill('[data-k="CHUOI_NGAY_NGHI"]', '31/02/2027');
  await pc.click('#btnSaveSet'); await pc.waitForTimeout(800);
  const toastT = await pc.evaluate(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '));
  check('TC-12.25 nhập sai → báo "không hiểu"', /không hiểu: 31\/02\/2027/i.test(toastT), toastT);
  await (await pc.$('[data-k="CHUOI_NGAY_NGHI"]')).scrollIntoViewIfNeeded();
  await pc.screenshot({ path: path.join(SHOTS, '10-cai-dat.png') });

  // ---------- TC-12.27: chế độ tối (4 màn học sinh) ----------
  const dk = await newPage(browser, 'mobile', true);
  await hook('ch?sid=HS0001&so=9&max=12&the=1&hoc=-1,-2,-3,-4,-8,-9,-10,-12,-13&dung=-5');
  await login(dk, 'HS0001', '0101');
  await dk.waitForSelector('#stPill');
  await shot(dk, '11-toi-trang-chu.png');
  await dk.goto(BASE + '/#/thanh-tich/chuoi'); await dk.waitForSelector('#stCal');
  const contrast = await dk.evaluate(() => {
    const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
    const bgOf = (e) => { while (e) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; e = e.parentElement; } return 'rgb(0,0,0)'; };
    const ratio = (e) => { const a = lum(getComputedStyle(e).color), b = lum(bgOf(e)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    return ['.gm-st-big b', '#stHero h2', '.gm-st-facts span', '#stCal .d.hoc', '#stCal .d.the'].map((s) => [s, Math.round(ratio(document.querySelector(s)) * 10) / 10]);
  });
  check('TC-12.27 chế độ tối: chữ đủ tương phản (≥ 3 cho chữ lớn, ≥ 4.5 chữ thường)', contrast.every(([s, r]) => r >= (s === '.gm-st-big b' ? 3 : 4.5)), JSON.stringify(contrast));
  await shot(dk, '12-toi-chuoi.png', true);
  await doExam(dk);
  await (await dk.$('#gmXp')).screenshot({ path: path.join(SHOTS, '13-toi-ket-qua.png') });
  await hook('ch?sid=HS0001&so=9&max=12&the=0&hoc=-4,-5,-6');
  await dk.evaluate(() => localStorage.removeItem('ld_st_khep'));
  await freshHome(dk);
  await shot(dk, '14-toi-khep.png');

  // ---------- TC-12.26: tắt công tắc ----------
  await hook('set?k=CHO_THANH_TICH&v=KHONG');
  await freshHome(page);
  check('TC-12.26 tắt công tắc: không có viên 🔥, không có ô thông báo', !(await page.$('#stPill')) && !(await page.$('#stNote')));
  await page.goto(BASE + '/#/thanh-tich/chuoi'); await page.waitForTimeout(1000);
  check('TC-12.26 tắt công tắc: không vào được tab Chuỗi ngày', !(await page.$('#stCal')));
  await adminLogin(pc);
  await pc.waitForSelector('#cnTbl, #cnBody .empty');
  check('TC-12.26 tắt công tắc: khung Cần nhắc vẫn có', !!(await pc.$('#cnCard')));
  if (await pc.$('[data-cn]')) {
    await pc.$$eval('[data-cn]', (xs) => xs.forEach((x, i) => { if (!x.checked && i === 0) x.click(); }));
    await pc.click('#cnSend'); await pc.waitForSelector('#cnText');
    check('TC-12.26 tắt công tắc: nút "Gửi trên web" mờ', await pc.$eval('#cnWeb', (b) => b.disabled));
    await pc.keyboard.press('Escape');
  }
  await finish(browser);
})().catch((e) => { console.error(e); process.exit(1); });
