// Kiểm thử độc lập Pha 14 (vai KIỂM THỬ) — Huy hiệu, giao diện như học sinh thật.
// Cần dev-server MỚI có học sinh giả:  PORT=8797 HS_MAU=20 node tests/dev-server.js
//   PORT=8797 ADMIN_PW=<mật khẩu in ra> node tests/pha14-kiem-thu.e2e.js [thư mục ảnh]
// Máy chủ cũ: PORT=8798 SERVER_COMPAT=1.8.0 node tests/dev-server.js; rồi PORT=8798 SERVER_COMPAT=1.8.0 node tests/pha14-kiem-thu.e2e.js
// Ảnh chụp PNG vào thư mục ảnh (chuyển sang JPG sau). Không dùng dữ liệu thật.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8797);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha14-kt');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], results = [], ghiNhan = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const note = (name, info) => { results.push('• GHI NHẬN ' + name + (info ? ' — ' + info : '')); ghiNhan.push(name); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const post = (b) => fetch(BASE + '/exec', { method: 'POST', body: JSON.stringify(b) }).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
const enc = encodeURIComponent;
let pageErr = [];

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
  if (dark) opt.colorScheme = 'dark';
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => pageErr.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) pageErr.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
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
  await page.goto(BASE + '/#/' + hash);
  await page.reload();
  await page.waitForSelector(sel, { timeout: 15000 });
  await page.waitForTimeout(250);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
/** Các ô bấm nhỏ hơn 44 px (cao hoặc rộng) trong vùng chọn. */
const nhoHon44 = (page, sel) => page.$$eval(sel, (a) => a.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return { t: (x.getAttribute('aria-label') || x.textContent || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((r) => r.w < 44 || r.h < 44));
/** Tỉ lệ tương phản chữ / nền (đi lên cha tới khi gặp nền không trong suốt). */
const tuongPhan = (page, sel) => page.$eval(sel, (el) => {
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  let n = el, bg = null;
  while (n && n.nodeType === 1) { const b = rgb(getComputedStyle(n).backgroundColor); if (b.length >= 3 && (b[3] === undefined || b[3] > 0.5)) { bg = b; break; } n = n.parentElement; }
  bg = bg || [255, 255, 255];
  const cs = getComputedStyle(el), fg = rgb(cs.color);
  const op = +cs.opacity * (el.parentElement ? +getComputedStyle(el.parentElement).opacity : 1);
  const mix = fg.slice(0, 3).map((v, i) => v * op + bg[i] * (1 - op));
  const a = lum(mix), b = lum(bg);
  return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 10) / 10;
});
function finish(browser) {
  console.log(results.join('\n'));
  if (pageErr.length) console.log('\nLỗi trang:\n- ' + [...new Set(pageErr)].join('\n- '));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nKIỂM THỬ PHA 14 E2E — KHÔNG ĐẠT ' + errors.length + ':\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nKIỂM THỬ PHA 14 E2E ĐẠT — ' + results.filter((r) => r[0] === '✓').length + ' kiểm tra, ' + ghiNhan.length + ' ghi nhận');
  });
}

(async () => {
  const browser = await chromium.launch();

  if (COMPAT) { // ---------- Máy chủ cũ 1.8.0 ----------
    for (const [vp, dark] of [['mobile', false], ['pc', true]]) {
      const page = await newPage(browser, vp, dark);
      await login(page, 'HS0001', '0101');
      await page.waitForTimeout(800);
      check(`1.8.0 ${vp}: trang chủ không chấm đỏ huy hiệu`, !(await page.$('.gm-hh-dot')));
      await page.goto(BASE + '/#/thanh-tich/huy-hieu');
      await page.waitForTimeout(1500);
      check(`1.8.0 ${vp}: gõ thẳng #/thanh-tich/huy-hieu không mở thẻ, không trắng trang`, !(await page.$('#hhHero')) && (await page.textContent('#app')).trim().length > 0);
      check(`1.8.0 ${vp}: không tràn ngang`, await noOverflow(page));
      await shot(page, `20-compat-${vp}${dark ? '-toi' : ''}.png`);
      await page.context().close();
    }
    check('1.8.0: không có lỗi JavaScript', !pageErr.length, pageErr.join(' | '));
    return finish(browser);
  }

  const hs = (await hook('hs')).filter((x) => x.pin !== '?');
  const A1 = hs.filter((x) => x.lop === '12A1');
  const [E, F, G] = A1.slice(-3); // các em ít bài
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_HUY_HIEU&v=CO');
  await hook('xp?sid=HS0001&xp=900&nhanVat=meo');
  const CH = { 'Dao động': { d: 25, n: 45, vd: 3, g: Array(45).fill(80), l: '11' }, 'Khí lí tưởng': { d: 22, n: 30, vd: 1, g: Array(30).fill(73), l: '12' } };
  const co = 'de1~30,de10~6,thi10~6,d7~5,d8~2,mt1~4,kp1~1,pl10~1,c3~8,c7~1,nh1~3,cap3~2,newton~1,pi~40,CH:Dao động:dong~3,CH:Dao động:bac,CH:Khí lí tưởng:dong~1';
  await hook(`hh?sid=HS0001&xoa=1&co=${enc(co)}&moi=${enc('CH:Dao động:bac,newton')}&trung=&ch=${enc(JSON.stringify(CH))}&dem=${enc(JSON.stringify({ bai: 14, thi: 12, kp: 3, pl: 12, gc: 4, p3: 9 }))}`);

  // ================= 390×844 sáng =================
  const page = await newPage(browser);
  await login(page, 'HS0001', '0101');
  await page.waitForTimeout(600);
  check('M-1 trang chủ: dòng nhân vật ghi "Huy hiệu mới"', /Huy hiệu mới/.test(await page.textContent('#gmHome')));
  const btnTop = await page.$eval('a[href^="#/lam-bai/"]', (b) => b.getBoundingClientRect().bottom).catch(() => 9999);
  check('M-1 trang chủ: nút làm bài trong màn hình đầu', btnTop <= 844, String(btnTop));
  // Thành tích (dòng nhân vật dẫn thẳng tới thẻ Huy hiệu khi có huy hiệu mới; ở đây mở thẻ Nhân vật để xem thanh thẻ)
  await page.goto(BASE + '/#/thanh-tich');
  await page.waitForSelector('.gm-tabs');
  const tabHh = await page.$('.gm-tabs a[href="#/thanh-tich/huy-hieu"]');
  check('M-2 Thành tích có thẻ "Huy hiệu" (kèm chấm)', !!tabHh && !!(await tabHh.$('.gm-hh-dot')));
  check('M-2 thanh thẻ không tràn ngang (5 thẻ ở 390 px)', await noOverflow(page));
  const tabsW = await page.$eval('.gm-tabs', (t) => ({ sw: t.scrollWidth, cw: t.clientWidth }));
  if (tabsW.sw > tabsW.cw + 1) note('M-2 thanh thẻ phải cuộn ngang trong khung', JSON.stringify(tabsW));
  await tabHh.click();
  await page.waitForSelector('#hhHero');
  await page.waitForTimeout(300);
  const api = await page.evaluate(() => App.api('huyHieuCuaEm'));
  check('M-2 vòng số khớp máy chủ', (await page.textContent('#hhHero .gm-hh-ring')).includes(String(api.tong)));
  check('M-2 mở thẻ → chấm đỏ mất', !(await page.$('.gm-tabs .gm-hh-dot')));
  check('M-2 không tràn ngang', await noOverflow(page));
  const nho = await nhoHon44(page, '#app a[href], #app button');
  const nhoMoi = nho.filter((x) => !['Nhân vật', 'Nhiệm vụ', 'Chuỗi ngày', 'Nhóm', 'Huy hiệu'].includes(x.t));
  check('M-2 nút/liên kết MỚI của Pha 14 trên thẻ ≥ 44 px', !nhoMoi.length, JSON.stringify(nhoMoi));
  if (nho.length > nhoMoi.length) note('M-2 thanh thẻ Thành tích (có từ Pha 10) cao 34 px < 44 px', nho.filter((x) => !nhoMoi.includes(x)).map((x) => x.t + ' ' + x.h + 'px').join(', '));
  await shot(page, '01-mb-the-huy-hieu.png', true);

  // 10 bộ sưu tập: không tràn, ô ≥ 44, aria-label
  const BO = ['de', 'diem', 'phan', 'so', 'chuong', 'chuoi', 'nv', 'nhom', 'nvat', 'an'];
  let tran = [], nho2 = [], thieuLbl = [];
  for (const b of BO) {
    await page.goto(BASE + '/#/thanh-tich/huy-hieu/' + b);
    await page.waitForSelector(b === 'chuong' ? '#hhChCard' : '#hhBoCard');
    await page.waitForTimeout(150);
    if (!(await noOverflow(page))) tran.push(b);
    nho2 = nho2.concat((await nhoHon44(page, '#app [data-hh], #app .gm-hh-back')).map((x) => b + ':' + x.t + ' ' + x.w + '×' + x.h));
    thieuLbl = thieuLbl.concat(await page.$$eval('#app [data-hh]', (a) => a.filter((x) => !x.getAttribute('aria-label')).map((x) => x.dataset.hh)));
  }
  check('M-3 10 bộ sưu tập: không tràn ngang ở 390 px', !tran.length, tran.join(','));
  check('M-3 10 bộ sưu tập: ô huy hiệu và nút "‹ Bộ sưu tập" ≥ 44 px', !nho2.length, nho2.slice(0, 6).join(' | '));
  check('M-3 mọi huy hiệu có aria-label', !thieuLbl.length, thieuLbl.join(','));

  // Kho báu ẩn: không lộ tên / mô tả huy hiệu ẩn chưa mở (cả trong HTML lẫn thuộc tính)
  await page.goto(BASE + '/#/thanh-tich/huy-hieu/an');
  await page.waitForSelector('#hhBoCard');
  const html = await page.content();
  const lo = ['Người về từ cõi xa', 'Thiên tài lơ đãng', 'Phút 89', 'Hốt cả mẻ', 'mùng 1 Tết', 'Vắng từ 7 ngày'].filter((s) => html.includes(s));
  check('M-6 Kho báu ẩn: tên / cách mở của huy hiệu ẩn chưa mở không có trong trang', !lo.length, lo.join(','));
  check('M-6 huy hiệu ẩn đã mở (Quả táo, Ngày số Pi) hiện tên', html.includes('Quả táo của Newton') && html.includes('Ngày số Pi'));
  await shot(page, '02-mb-kho-bau-an.png', true);

  // ---- hộp chi tiết bằng bàn phím: Tab giữ trong hộp, Esc đóng và trả focus ----
  await page.goto(BASE + '/#/thanh-tich/huy-hieu/de');
  await page.waitForSelector('#hhBoCard');
  await page.focus('[data-hh="de1"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#hhDlg');
  await page.waitForTimeout(300);
  check('M-4 Enter trên huy hiệu mở hộp chi tiết, focus vào trong hộp', await page.evaluate(() => !!document.activeElement.closest('#hhDlg')));
  let ra = false;
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); if (!(await page.evaluate(() => !!document.activeElement.closest('#hhDlg')))) ra = true; }
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); if (!(await page.evaluate(() => !!document.activeElement.closest('#hhDlg')))) ra = true; }
  check('M-4 Tab / Shift+Tab không ra khỏi hộp', !ra);
  const dlgTxt = await page.textContent('#hhDlg');
  check('M-4 chi tiết: hạng, bộ, cách mở, ngày mở, % bạn cùng lớp', /Huy hiệu Thường · Làm đề/.test(dlgTxt) && /Em mở ngày \d\d\/\d\d\/\d{4}/.test(dlgTxt) && /% bạn cùng lớp đã có/.test(dlgTxt), dlgTxt.slice(0, 200));
  const role = await page.$eval('#hhDlg [role="dialog"]', (d) => ({ m: d.getAttribute('aria-modal'), l: !!document.getElementById(d.getAttribute('aria-labelledby')) }));
  check('M-4 hộp có role=dialog, aria-modal, tiêu đề', role.m === 'true' && role.l);
  // bật trưng bằng phím Space trên công tắc
  await page.focus('#hhTrungSw');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.querySelector('#hhTrungSw') && document.querySelector('#hhTrungSw').getAttribute('aria-checked') === 'true', null, { timeout: 8000 }).catch(() => {});
  check('M-4 Space trên công tắc → trưng (aria-checked=true)', (await page.getAttribute('#hhTrungSw', 'aria-checked')) === 'true');
  await page.waitForTimeout(700); // chờ hộp hiện xong (hiệu ứng phóng to) rồi mới đo
  check('M-4 công tắc trưng ≥ 44 px', !(await nhoHon44(page, '#hhTrungSw')).length, JSON.stringify(await nhoHon44(page, '#hhTrungSw')));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  check('M-4 Esc đóng hộp', !(await page.$('#hhDlg')));
  const fb = await page.evaluate(() => document.activeElement && (document.activeElement.dataset.hh || document.activeElement.id || document.activeElement.tagName));
  if (fb !== 'de1') note('M-4 sau khi bật trưng trong hộp rồi Esc → focus rơi về ' + fb + ' (trang vẽ lại, nút cũ đã mất)');
  await page.focus('[data-hh="de10"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#hhDlg');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const fb2 = await page.evaluate(() => document.activeElement && (document.activeElement.dataset.hh || document.activeElement.tagName));
  check('M-4 mở rồi Esc (không bật trưng) → focus trở về đúng huy hiệu', fb2 === 'de10', String(fb2));
  // hộp chi tiết huy hiệu ẩn chưa mở
  await page.goto(BASE + '/#/thanh-tich/huy-hieu/an');
  await page.waitForSelector('#hhBoCard');
  const maAn = await page.$$eval('#hhBoCard [data-hh]', (a) => a.filter((x) => x.querySelector('.gm-hh.hoi')).map((x) => x.dataset.hh));
  const lo2 = maAn.filter((m) => ['ghost', 'newton', 'pi', 'khaibut', 'xongdat', 'lodang', 'phut89', 'tiachop', 'tamhanh', 'hotme', 'sankho'].includes(m));
  if (lo2.length) note('M-6 mã huy hiệu ẩn chưa mở lộ trong HTML (soát G-4)', lo2.slice(0, 6).join(', '));
  else check('M-6 mã huy hiệu ẩn chưa mở không lộ trong HTML', maAn.length >= 10, String(maAn.length));
  await page.click(`[data-hh="${maAn[0]}"]`);
  await page.waitForSelector('#hhDlg');
  const an = await page.textContent('#hhDlg');
  check('M-6 chi tiết huy hiệu ẩn: chỉ gợi ý, không có tên, không có %', /Gợi ý/.test(an) && !/cõi xa/.test(an) && !/bạn cùng lớp/.test(an));
  await page.waitForTimeout(400);
  await shot(page, '03-mb-chi-tiet-an.png');
  await page.click('#hhDlg', { position: { x: 5, y: 5 } }); // bấm nền
  check('M-4 bấm ra nền đóng hộp', !(await page.$('#hhDlg')));

  // Chương: tiến độ hạng kế tiếp, nút mini ≥ 44 px
  await page.goto(BASE + '/#/thanh-tich/huy-hieu/chuong');
  await page.waitForSelector('#hhChCard');
  const chTxt = await page.textContent('#hhChCard');
  check('M-5 Chương: chia Lớp 12 / Lớp 11, tiến độ Vàng của Dao động, Bạc của Khí lí tưởng', /Lớp 12/.test(chTxt) && /Lớp 11/.test(chTxt) && /Vàng: 45\/60 câu · 80% \(cần 85%\)/.test(chTxt) && /Bạc: 30\/40 câu · 73%/.test(chTxt), chTxt.slice(0, 300));
  check('M-5 Chương: chương chưa gặp không hiện', !/Từ trường|Động học/.test(chTxt));
  await shot(page, '04-mb-chuong.png', true);

  // Trưng tối đa 3 qua giao diện chọn
  await page.goto(BASE + '/#/thanh-tich/huy-hieu/trung');
  await page.waitForSelector('#hhTrungSel');
  for (const id of ['d8', 'newton']) await page.click(`[data-hht="${id}"]`);
  await page.click('[data-hht="c7"]');
  await page.waitForTimeout(300);
  check('M-9 chọn thứ 4 bị chặn kèm lời báo', /đang chọn 3/.test(await page.textContent('#hhTrungDem')) && (await page.$$eval('.toast', (t) => t.some((x) => /tối đa 3/.test(x.textContent)))));
  check('M-9 nút chọn có aria-pressed', (await page.$$('[data-hht][aria-pressed="true"]')).length === 3);
  await page.click('#hhTrungLuu');
  await page.waitForSelector('#hhHero');
  await page.waitForSelector('#theEm #theHh'); await page.keyboard.press('Escape'); // Pha 22: lưu xong mở thẻ của em
  await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = '#/thanh-tich'; });
  await page.waitForSelector('#gmThe');
  await page.click('#gmThe');
  await page.waitForSelector('#theEm');
  check('M-9 lưu → thẻ của em có 3 huy hiệu', (await page.$$('#theEm #theHh li')).length === 3);
  await page.keyboard.press('Escape');

  // ---- nộp bài thật → dòng 🏅 ở trang kết quả (em F chưa có huy hiệu) ----
  const pf = await newPage(browser);
  await hook(`hh?sid=${F.id}&xoa=1`);
  await login(pf, F.id, F.pin);
  await pf.goto(BASE + '/#/');
  await pf.waitForSelector('a[href^="#/lam-bai/"]');
  const de2 = await hook('de2');
  const de2Id = de2 && de2.data && de2.data.id;
  await pf.goto(BASE + '/#/lam-bai/' + enc(de2Id));
  await pf.waitForSelector('#btnStart');
  if (await pf.$('[data-goal]')) await pf.click('[data-goal]');
  await pf.waitForTimeout(600);
  await pf.click('#btnStart');
  await pf.waitForSelector('.timer');
  const dap = (await hook('dap'))[de2Id] || {};
  for (const q of await pf.$$('.q')) {
    const k = dap[await q.getAttribute('data-stt')] || { dapAn: '' };
    if (k.loai === 'DS') { const key = String(k.dapAn).toUpperCase().replace(/Đ/g, 'D').replace(/[^DS]/g, ''); for (let i = 0; i < 4; i++) { const b = await q.$(`[data-tf="${i}:${key[i] || 'D'}"]`); if (b) await b.click(); } continue; }
    const opt = await q.$(`[data-opt="${String(k.dapAn).toUpperCase().trim() || 'A'}"]`); if (opt) { await opt.click(); continue; }
    const inp = await q.$('input'); if (inp) await inp.fill(String(k.dapAn).split('|')[0].trim() || '1');
  }
  await hook('tua?ms=' + 9 * 60000);
  await pf.click('#btnSubmit');
  await pf.click('[data-close="ok"]');
  await pf.waitForSelector('.score-ring', { timeout: 15000 });
  await pf.waitForTimeout(600);
  const res = await pf.$('#hhRes');
  const rt = res ? await res.textContent() : '';
  check('M-7 nộp bài nghiêm túc đầu tiên → dòng 🏅 có "Bước chân đầu tiên"', !!res && /Bước chân đầu tiên|huy hiệu mới/.test(rt), rt.slice(0, 150));
  check('M-7 trang kết quả không tràn ngang', await noOverflow(pf));
  if (res) { await res.scrollIntoViewIfNeeded(); await shot(pf, '05-mb-ket-qua.png'); }
  const link = await pf.$('#hhRes a.gm-st-go');
  check('M-7 liên kết "Xem bộ sưu tập →" ≥ 44 px cao', link && (await link.boundingBox()).height >= 44, link ? String(Math.round((await link.boundingBox()).height)) : 'không có');
  if (link) {
    await link.click();
    await pf.waitForSelector('#hhHero', { timeout: 15000 });
    await pf.waitForTimeout(300);
    check('M-7 bấm "Xem bộ sưu tập" → mở thẻ, chấm đỏ mất', !(await pf.$('.gm-tabs .gm-hh-dot')));
    check('M-8 em chưa có bài cũ: không có khung "có sẵn"', !(await pf.$('#hhCoSanDlg')));
  }
  if (de2Id) await hook('de2?xoa=' + enc(de2Id));
  await pf.context().close();

  // ---- dữ liệu hỏng trong ô huyHieu (ghi nhận N-KT3): thẻ Huy hiệu báo lỗi ----
  const pg = await newPage(browser);
  await hook(`hh?sid=${G.id}&xoa=1&co=de1&ch=${enc('{"Sóng":null}')}`);
  await login(pg, G.id, G.pin);
  await pg.evaluate(() => App.clearCache());
  await pg.goto(BASE + '/#/thanh-tich/huy-hieu');
  await pg.waitForTimeout(2500);
  const gTxt = (await pg.textContent('#app')).replace(/\s+/g, ' ');
  if (!(await pg.$('#hhHero'))) { note('M-K ô huyHieu có chương null → thẻ Huy hiệu báo lỗi', gTxt.slice(0, 160)); await shot(pg, '06-mb-du-lieu-hong.png'); }
  else check('M-K ô huyHieu hỏng vẫn mở thẻ', true);
  await hook(`hh?sid=${G.id}&xoa=1`);
  await pg.context().close();

  // ================= 390×844 tối =================
  const pd = await newPage(browser, 'mobile', true);
  await login(pd, 'HS0001', '0101');
  await go(pd, 'thanh-tich/huy-hieu/so', '#hhBoCard');
  check('T-1 chế độ tối 390: không tràn ngang', await noOverflow(pd));
  const cpKhoa = await tuongPhan(pd, '[data-hh="kp25"] b');
  const cpMuted = await tuongPhan(pd, '[data-hh="kp25"] .muted');
  check('T-1 tối: tên huy hiệu chưa mở đọc được (tương phản ≥ 4,5)', cpKhoa >= 4.5, String(cpKhoa));
  check('T-1 tối: chữ tiến độ "x/y" tương phản ≥ 4,5', cpMuted >= 4.5, String(cpMuted));
  await shot(pd, '07-mb-toi-so-tay.png', true);
  await pd.click('[data-hh="kp1"]');
  await pd.waitForSelector('#hhDlg');
  await pd.waitForTimeout(400);
  const cpDlg = await tuongPhan(pd, '#hhDlgT');
  check('T-1 tối: tiêu đề hộp chi tiết tương phản ≥ 4,5', cpDlg >= 4.5, String(cpDlg));
  await shot(pd, '08-mb-toi-chi-tiet.png');
  await pd.keyboard.press('Escape');
  await go(pd, 'thanh-tich/huy-hieu', '#hhHero');
  await shot(pd, '09-mb-toi-the.png', true);
  await pd.context().close();

  // ================= 1280×800 sáng + tối =================
  for (const dark of [false, true]) {
    const pp = await newPage(browser, 'pc', dark);
    await login(pp, 'HS0001', '0101');
    await go(pp, 'thanh-tich/huy-hieu', '#hhHero');
    check(`P-1 1280${dark ? ' tối' : ''}: thẻ Huy hiệu không tràn`, await noOverflow(pp));
    await shot(pp, `10-pc${dark ? '-toi' : ''}-the.png`, true);
    await pp.goto(BASE + '/#/thanh-tich/huy-hieu/diem');
    await pp.waitForSelector('#hhBoCard');
    const cols = await pp.$$eval('#hhBoCard [data-hh]', (a) => new Set(a.map((x) => Math.round(x.getBoundingClientRect().top))).size);
    check(`P-1 1280${dark ? ' tối' : ''}: lưới huy hiệu nhiều cột (10 huy hiệu ≤ 4 hàng)`, cols <= 4, String(cols));
    await shot(pp, `11-pc${dark ? '-toi' : ''}-diem.png`, true);
    await pp.click('[data-hh="d8"]');
    await pp.waitForSelector('#hhDlg');
    await pp.waitForTimeout(400);
    const w = await pp.$eval('#hhDlg .gm-modal', (m) => m.getBoundingClientRect().width);
    check(`P-1 1280${dark ? ' tối' : ''}: hộp chi tiết không kéo hết bề ngang`, w < 700, String(w));
    await shot(pp, `12-pc${dark ? '-toi' : ''}-chi-tiet.png`);
    await pp.context().close();
  }

  // ================= nhóm: bạn thấy đúng 3 huy hiệu trưng =================
  await hook(`nh?ids=HS0001,${E.id}&ten=Photon`);
  const pe = await newPage(browser);
  await login(pe, E.id, E.pin);
  await go(pe, 'thanh-tich/nhom', '#nhCard');
  const mem = [];
  for (const li of await pe.$$('#nhMem li')) {
    await (await li.$('.gm-the-nut')).click();
    await pe.waitForSelector('#theTen');
    mem.push({ t: await li.textContent(), n: (await pe.$$('#theHh li')).length });
    await pe.keyboard.press('Escape');
  }
  const ban = mem.find((m) => /Mẫu/.test(m.t));
  check('M-9 bạn trong nhóm thấy đúng 3 huy hiệu HS0001 trưng', ban && ban.n === 3, JSON.stringify(mem).slice(0, 200));
  const nhHtml = await pe.content();
  check('M-9 thẻ nhóm không lộ huy hiệu không trưng / điểm', !/Chạm mốc 7|Mười đề thi/.test(nhHtml));
  check('M-9 thẻ nhóm 390 px không tràn', await noOverflow(pe));
  await shot(pe, '13-mb-nhom-trung.png', true);
  await pe.context().close();

  // ================= giáo viên 390 px + công tắc =================
  const pa = await newPage(browser);
  await pa.goto(BASE + '/admin.html#/cai-dat');
  await pa.waitForFunction(() => document.querySelector('#pw') || document.body.innerText.includes('Bài nộp mới nhất'));
  if (await pa.$('#pw:visible')) { await pa.fill('#pw', process.env.ADMIN_PW || ''); await pa.click('#btnLogin'); }
  await pa.evaluate(() => localStorage.setItem('ld_xp_lop', JSON.stringify('12A1')));
  await pa.goto(BASE + '/admin.html#/cai-dat');
  await pa.reload();
  await pa.waitForSelector('#xpWeekTbl', { timeout: 20000 });
  await pa.waitForSelector('#hhLop .gm-nh-feed, #hhLop .muted', { timeout: 20000 });
  check('GV-1 390 px: trang Cài đặt có bảng XP kèm cột Huy hiệu, không tràn ngang', /Huy hiệu/.test(await pa.textContent('#xpWeekTbl thead')) && await noOverflow(pa));
  const sw = await pa.$('[data-k="CHO_HUY_HIEU"]');
  check('GV-1 công tắc CHO_HUY_HIEU + ô Ngày Tết', !!sw && !!(await pa.$('[data-k="HH_NGAY_TET"]')));
  await (await pa.$('#hhLop')).scrollIntoViewIfNeeded();
  await shot(pa, '14-mb-gv-moi-tuan.png');
  await pa.click('#xpWeekTbl [data-hhem="HS0001"]');
  await pa.waitForSelector('#hhEm');
  await pa.waitForTimeout(300);
  check('GV-2 bộ sưu tập một em: 390 px không tràn ngang', await noOverflow(pa));
  await shot(pa, '15-mb-gv-bo-suu-tap.png');
  await pa.keyboard.press('Escape');
  await pa.context().close();

  // tắt công tắc → học sinh không thấy gì; nộp bài không có dòng 🏅
  await hook('set?k=CHO_HUY_HIEU&v=KHONG');
  await hook('hh?sid=HS0001&moi=de1');
  const po = await newPage(browser);
  await login(po, 'HS0001', '0101');
  await po.waitForTimeout(600);
  check('OFF-1 tắt: trang chủ không chấm đỏ', !(await po.$('.gm-hh-dot')));
  await po.goto(BASE + '/#/thanh-tich/huy-hieu');
  await po.waitForTimeout(1500);
  check('OFF-1 tắt: gõ thẳng địa chỉ thẻ Huy hiệu → về Thành tích, không có thẻ', !(await po.$('#hhHero')) && !(await po.$('.gm-tabs a[href="#/thanh-tich/huy-hieu"]')));
  await go(po, 'thanh-tich/nhom', '#nhCard');
  check('OFF-1 tắt: thẻ nhóm không có huy hiệu trưng', !(await po.$('#nhMem [data-the*="trung"]')));
  await po.context().close();
  await hook('set?k=CHO_HUY_HIEU&v=CO');

  check('Không có lỗi JavaScript / console trong cả lượt thử', !pageErr.length, [...new Set(pageErr)].join(' | '));
  return finish(browser);
})().catch((e) => { console.log(results.join('\n')); console.error(errors.join('\n')); console.error(e); process.exit(1); });
