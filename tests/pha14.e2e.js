// Pha 14 — Huy hiệu: kiểm thử giao diện TC-14.20 … TC-14.29 (docs/spec/pha-14-huy-hieu.md).
// Cần dev-server MỚI có học sinh giả:  PORT=8799 HS_MAU=20 node tests/dev-server.js
//   PORT=8799 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha14.e2e.js [thư mục ảnh]
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm TC-14.29 (máy chủ cũ).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha14');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
const enc = encodeURIComponent;

async function newPage(browser, vp, dark, strip) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
  if (dark) opt.colorScheme = 'dark';
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  if (strip) { // giả máy chủ Pha 13: bỏ "huyHieu" khỏi features và mọi trường huy hiệu
    await page.route(/\/exec/, async (r) => {
      const res = await r.fetch();
      const bo = (o) => {
        if (Array.isArray(o)) return o.filter((x) => x !== 'huyHieu').map(bo);
        if (o && typeof o === 'object') { const out = {}; Object.keys(o).forEach((k) => { if (!['huyHieu', 'hhMoi', 'trung'].includes(k)) out[k] = bo(o[k]); }); return out; }
        return /^1\.15\./.test(o) ? '1.14.3' : o;
      };
      r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(bo(JSON.parse(await res.text()))) });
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
  await page.waitForSelector('#homeMain');
}
async function freshHome(page) {
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/');
  await page.reload();
  await page.waitForSelector('#homeMain');
  await page.waitForTimeout(500);
}
async function go(page, hash, sel) {
  await page.evaluate(() => App.clearCache());
  await page.goto(BASE + '/#/' + hash);
  await page.reload();
  await page.waitForSelector(sel);
  await page.waitForTimeout(200);
}
async function adminLogin(pc) {
  await pc.goto(BASE + '/admin.html#/');
  await pc.reload();
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
}
async function doExam(page, dung, examId) {
  await page.goto(BASE + '/#/');
  await page.waitForSelector('a[href^="#/lam-bai/"]');
  if (examId) await page.goto(BASE + '/#/lam-bai/' + encodeURIComponent(examId));
  else await page.click('a[href^="#/lam-bai/"]');
  await page.waitForSelector('#btnStart');
  if (await page.$('[data-goal]')) await page.click('[data-goal]');
  await page.waitForTimeout(600);
  await page.click('#btnStart');
  await page.waitForSelector('.timer');
  const ma = decodeURIComponent((page.url().match(/#\/lam-bai\/([^/?]+)/) || [])[1] || '');
  const dap = (await hook('dap'))[ma] || {};
  for (const q of await page.$$('.q')) {
    const k = dung ? dap[await q.getAttribute('data-stt')] || { dapAn: '' } : { dapAn: '' };
    if (k.loai === 'DS') {
      const key = String(k.dapAn).toUpperCase().replace(/Đ/g, 'D').replace(/[^DS]/g, '');
      for (let i = 0; i < 4; i++) { const b = await q.$(`[data-tf="${i}:${key[i] || 'D'}"]`); if (b) await b.click(); }
      continue;
    }
    const opt = await q.$(`[data-opt="${String(k.dapAn).toUpperCase().trim() || 'A'}"]`); if (opt) { await opt.click(); continue; }
    const inp = await q.$('input'); if (inp) await inp.fill(String(k.dapAn).split('|')[0].trim() || '1');
  }
  await hook('tua?ms=' + 8 * 60000);
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(500);
}
async function noOverflow(page) { return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); }
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 14 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 14 E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();
  // Đồng hồ máy chủ giả tới 07:00 (giờ VN) kế tiếp: chạy buổi tối mà tua thêm vài giờ thì qua nửa đêm, lệch ngày.
  if (!process.env.SERVER_COMPAT) await hook('tua?ms=' + (86400e3 - Date.now() % 86400e3));

  if (COMPAT) { // ---------- TC-14.29 (máy chủ cũ) ----------
    const page = await newPage(browser);
    await login(page, 'HS0001', '0101');
    await page.goto(BASE + '/#/thanh-tich/huy-hieu');
    await page.waitForTimeout(1200);
    check('TC-14.29 máy chủ cũ: không có thẻ Huy hiệu, không chấm đỏ', !(await page.$('#hhHero')) && !(await page.$('.gm-hh-dot')) && !(await page.$('.gm-tabs a[href="#/thanh-tich/huy-hieu"]')));
    return finish(browser);
  }

  const hs = (await hook('hs')).filter((x) => x.lop === '12A1' && x.pin !== '?');
  if (hs.length < 4) throw new Error('Cần HS_MAU ≥ 7 (4 em lớp 12A1)');
  // B: em đã có bài cũ (khung "có sẵn"); Z: em chưa làm bài nào (không có khung)
  const post = (b) => fetch(BASE + '/exec', { method: 'POST', body: JSON.stringify(b) }).then((r) => r.json());
  const soBai = {};
  for (const x of hs) {
    const t = (await post({ action: 'loginPin', studentId: x.id, pin: x.pin })).data.token;
    soBai[x.id] = ((await post({ action: 'myResults', token: t })).data || []).filter((r) => r.diem >= 3.5).length;
  }
  const B = hs.slice().sort((a, b) => soBai[b.id] - soBai[a.id])[0];
  const Z = hs.find((x) => !soBai[x.id] && x !== B);
  const [C, D] = hs.filter((x) => x !== B && x !== Z);
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('xp?sid=HS0001&xp=640&nhanVat=tinhTu');
  const page = await newPage(browser);

  // ---------- TC-14.26: lần đầu → khung "có sẵn" một lần (em đã làm bài trước đó) ----------
  { // B có một bài cũ làm nghiêm túc (không dựa vào dữ liệu mẫu ngẫu nhiên), rồi về trạng thái "trước khi có huy hiệu"
    const pb = await newPage(browser);
    await login(pb, B.id, B.pin);
    await doExam(pb, true);
    await pb.context().close();
  }
  await hook(`hh?sid=${B.id}&xoa=1&tl=0`); // như lúc vừa dán 1.15.0: bài cũ có, huy hiệu chưa tính
  if (Z) await hook(`hh?sid=${Z.id}&xoa=1&tl=0`);
  await login(page, B.id, B.pin);
  await freshHome(page);
  check('TC-14.20 chưa tính lại lần nào → dòng nhân vật ghi "Huy hiệu mới"', /Huy hiệu mới/.test(await page.textContent('#gmHome')));
  check('Pha 20: huy hiệu mới không bật chấm đỏ ở nút Menu (chấm đỏ chỉ dành cho việc của nhóm)', !(await page.$('#navToggle .gm-hh-dot')));
  await shot(page, '01-trang-chu-cham-do.png');
  // không dùng go(): go() đổi địa chỉ rồi tải lại ngay, lượt tải đầu có thể lấy mất lời chào chỉ gửi một lần
  await page.evaluate(() => { App.clearCache(); location.hash = '#/thanh-tich/huy-hieu'; });
  await page.waitForSelector('#hhHero'); await page.waitForTimeout(200);
  const coSan = await page.$('#hhCoSanDlg');
  check('TC-14.26 khung "Mục Huy hiệu vừa mở" hiện lần đầu', !!coSan && /em đã có sẵn/.test(await page.textContent('#hhCoSanDlg')),
    coSan ? '' : `B=${B.id} soBai=${soBai[B.id]} có=${await page.$$eval('#hhBoCard .gm-hh:not(.khoa), .gm-hh-hero', (x) => x.length).catch(() => '?')} ${(await page.textContent('#hhHero')).slice(0, 120)}`);
  await page.waitForTimeout(600);
  await shot(page, '02-co-san.png');
  if (coSan) await page.click('#hhCoSanDlg [data-hhclose]');
  check('TC-14.20 mở thẻ Huy hiệu → chấm trên thẻ mất', !(await page.$('.gm-tabs .gm-hh-dot')));
  if (Z) {
    const pz = await newPage(browser);
    await login(pz, Z.id, Z.pin);
    await go(pz, 'thanh-tich/huy-hieu', '#hhHero');
    check('TC-14.26 em chưa làm bài nào: không có khung "có sẵn"', !(await pz.$('#hhCoSanDlg')));
    await pz.context().close();
  }
  const p2 = await newPage(browser, 'pc');
  await login(p2, B.id, B.pin);
  await go(p2, 'thanh-tich/huy-hieu', '#hhHero');
  check('TC-14.26 đăng nhập máy khác: khung không hiện lại', !(await p2.$('#hhCoSanDlg')));
  await p2.context().close();

  // ---------- TC-14.21: thẻ Huy hiệu ----------
  const CH = { 'Dao động': { d: 25, n: 45, vd: 3, g: Array(45).fill(80), l: '12' }, 'Sóng': { d: 8, n: 12, vd: 0, g: Array(12).fill(50), l: '12' }, 'Động học': { d: 30, n: 60, vd: 12, g: Array(60).fill(90), l: '10' } };
  await hook(`hh?sid=HS0001&co=${enc('de1~20,de10~3,d7~3,kp1,CH:Dao động:dong~4,CH:Dao động:bac,CH:Động học:dong~9,CH:Động học:bac~9,CH:Động học:vang~1,newton')}&moi=${enc('kp1,CH:Dao động:bac,newton')}&trung=&ch=${enc(JSON.stringify(CH))}&dem=${enc(JSON.stringify({ bai: 12, kp: 7 }))}`);
  await login(page, 'HS0001', '0101');
  await freshHome(page);
  check('TC-14.20 có huy hiệu mới → dòng nhân vật ghi "Huy hiệu mới"', /Huy hiệu mới/.test(await page.textContent('#gmHome')));
  const fold = await page.$eval('a[href^="#/lam-bai/"]', (b) => b.getBoundingClientRect().bottom);
  check('TC-14.20 nút làm bài vẫn trong màn hình đầu (390×844)', fold <= 844, String(fold));
  check('TC-14.20 trang chủ không có dòng huy hiệu', !(await page.$('#app .gm-hh')));
  await page.goto(BASE + '/#/thanh-tich');
  await page.waitForSelector('.gm-tabs');
  check('TC-14.20 thẻ "Huy hiệu" trong Thành tích có chấm', !!(await page.$('.gm-tabs a[href="#/thanh-tich/huy-hieu"] .gm-hh-dot')));
  await page.click('.gm-tabs a[href="#/thanh-tich/huy-hieu"]');
  await page.waitForSelector('#hhHero');
  await page.waitForTimeout(200);
  const api = await page.evaluate(() => App.api('huyHieuCuaEm'));
  const ring = (await page.textContent('#hhHero .gm-hh-ring')).replace(/\s+/g, ' ');
  check('TC-14.21 tổng / tối đa khớp máy chủ', ring.includes(String(api.tong)) && ring.includes(String(api.toiDa)), ring);
  check('TC-14.21 có 12 bộ sưu tập (Pha 18 thêm Về đích, Pha 19 thêm Thử thách)', (await page.$$('#hhBo .gm-hh-row')).length === 12, String((await page.$$('#hhBo .gm-hh-row')).length));
  check('TC-14.21 "Mới mở" có các huy hiệu mới, nhãn MỚI', (await page.$$('#hhMoi .gm-hh-it')).length >= 3 && (await page.$$('#hhMoi [data-hh="kp1"] .moi, #hhMoi [data-hh="newton"] .moi, #hhMoi [data-hh="CH:Dao động:bac"] .moi')).length === 3);
  check('Duyệt 16/12: bộ Chương đứng đầu danh sách', (await page.getAttribute('#hhBo .gm-hh-row', 'href')).endsWith('/chuong'));
  const canOn = await page.textContent('#hhCanOn').catch(() => '');
  check('Duyệt 16/12: dòng "Chương cần ôn" là chương tỉ lệ thấp nhất', /Chương cần ôn: Dao động · 80%/.test(canOn.replace(/\s+/g, ' ')), canOn);
  check('TC-14.21 "Gần mở" ghi cách mở', !!(await page.$('#hhGan li .gm-hh-ganmt')));
  check('TC-14.21 "Gần mở" tối đa 3 dòng', (await page.$$('#hhGan li')).length >= 1 && (await page.$$('#hhGan li')).length <= 3);
  check('TC-14.20 mở thẻ → chấm mất', !(await page.$('.gm-tabs .gm-hh-dot')));
  check('TC-22.5 mới vào trang Huy hiệu: bộ sưu tập thu lại', !(await page.isVisible('#hhBo .gm-hh-row')));
  await page.click('#hhBo > summary');
  check('TC-14.21 các dòng bộ sưu tập cao ≥ 44 px', await page.$$eval('#hhBo .gm-hh-row', (a) => a.every((x) => x.getBoundingClientRect().height >= 44)));
  check('TC-14.21 không tràn ngang 390 px', await noOverflow(page));
  await shot(page, '03-the-huy-hieu.png', true);

  // ---------- TC-14.22: bộ sưu tập, chi tiết, trưng ----------
  await page.click('#hhBo a[href="#/thanh-tich/huy-hieu/so"]');
  await page.waitForSelector('#hhBoCard');
  const kp1 = await page.$('[data-hh="kp1"]');
  check('TC-14.22 đã mở: không xám; chưa mở: xám kèm tiến độ', !(await kp1.$('.khoa')) && !!(await page.$('[data-hh="kp25"] .khoa')) && /7\/25/.test(await page.textContent('[data-hh="kp25"]')));
  await shot(page, '04-bo-so-tay.png', true);
  await page.click('[data-hh="kp1"]');
  await page.waitForSelector('#hhDlg');
  const dt = await page.textContent('#hhDlg');
  check('TC-14.22 chi tiết: cách mở, ngày mở, % bạn cùng lớp', /Em mở (hôm nay, |ngày )\d/.test(dt) && /% bạn cùng lớp đã có/.test(dt), dt.slice(0, 200));
  check('TC-14.22 có công tắc trưng (nhóm đang bật)', !!(await page.$('#hhTrungSw')));
  await page.waitForTimeout(600); // chờ hộp hiện xong (hiệu ứng)
  await shot(page, '05-chi-tiet.png');
  await page.click('#hhTrungSw');
  await page.waitForFunction(() => document.querySelector('#hhTrungSw') && document.querySelector('#hhTrungSw').getAttribute('aria-checked') === 'true');
  check('TC-14.22 bật trưng → công tắc bật', true);
  await page.keyboard.press('Escape');
  check('TC-14.22 Esc đóng hộp', !(await page.$('#hhDlg')));
  await page.goto(BASE + '/#/thanh-tich/huy-hieu/trung');
  await page.waitForSelector('#hhTrungSel');
  check('Duyệt 16/12: màn chọn trưng nhắc huy hiệu điểm lộ mốc điểm', /mốc điểm em từng đạt/.test(await page.textContent('#hhTrungSel')));
  for (const id of ['de1', 'de10']) await page.click(`[data-hht="${id}"]`);
  check('TC-14.22 đang chọn 3', /đang chọn 3/.test(await page.textContent('#hhTrungDem')));
  await page.click('[data-hht="d7"]');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.toast')).some((t) => /tối đa 3 huy hiệu/.test(t.textContent)));
  check('TC-14.22 trưng thứ 4 bị chặn kèm lời báo', /đang chọn 3/.test(await page.textContent('#hhTrungDem')));
  await shot(page, '06-chon-trung.png', true);
  await page.click('#hhTrungLuu');
  await page.waitForSelector('#hhHero');
  await page.waitForSelector('#theEm #theHh'); await page.keyboard.press('Escape'); // Pha 22: lưu xong mở thẻ của em
  await page.waitForTimeout(200);
  await page.evaluate(() => { location.hash = '#/thanh-tich'; });
  await page.waitForSelector('#gmThe');
  await page.click('#gmThe');
  await page.waitForSelector('#theEm');
  check('TC-14.22 lưu → thẻ của em trưng 3', (await page.$$('#theEm #theHh li')).length === 3);
  await shot(page, '06b-the-cua-em.png');
  await page.keyboard.press('Escape');
  const sv = await page.evaluate(() => App.api('huyHieuTrung', { ids: ['de1', 'de10', 'kp1', 'd7'] }).then(() => 'ok', (e) => e.message));
  check('TC-14.22 máy chủ chặn trưng 4', /tối đa 3/.test(sv), sv);

  // ---------- TC-14.23: Chương ----------
  await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  await page.goto(BASE + '/#/thanh-tich/huy-hieu/chuong');
  await page.waitForSelector('#hhChCard');
  const chTxt = await page.textContent('#hhChCard');
  check('TC-14.23 chia lớp 12 / 10, ẩn lớp chưa gặp', /Lớp 12/.test(chTxt) && /Lớp 10/.test(chTxt) && !/Lớp 11/.test(chTxt));
  check('TC-14.23 tiến độ hạng kế tiếp', /Vàng: 45\/60 câu · 80% \(cần 85%\)/.test(chTxt) && /Đồng: 8\/20 câu đúng/.test(chTxt) && /Đủ 3 hạng/.test(chTxt), chTxt.slice(0, 400));
  check('TC-14.23 nút hạng chương ≥ 44 px', await page.$$eval('.gm-hh-mini', (a) => a.every((x) => x.getBoundingClientRect().height >= 44)));
  await shot(page, '07-chuong.png', true);

  // ---------- TC-14.24: Kho báu ẩn ----------
  await page.goto(BASE + '/#/thanh-tich/huy-hieu/an');
  await page.waitForSelector('#hhBoCard');
  const html = await page.content();
  check('TC-14.24 huy hiệu ẩn chưa mở hiện ? kèm gợi ý', (await page.$$('#hhBoCard .gm-hh.hoi')).length >= 10 && /Đi khắp hệ Mặt Trời/.test(html));
  check('TC-14.24 không lộ tên / mô tả huy hiệu ẩn chưa mở', !/Tám hành tinh/.test(html) && !/8 bài học khác nhau/.test(html));
  check('TC-14.24 huy hiệu ẩn đã mở hiện tên', /Quả táo của Newton/.test(html) && !!(await page.$('[data-hh="newton"] .gm-hh:not(.hoi)')));
  await shot(page, '08-kho-bau-an.png', true);
  check('TC-14.24 mã huy hiệu ẩn chưa mở không lộ (data-hh = anN)', !html.includes('data-hh="tamhanh"') && !!(await page.$('[data-hh^="an"]')));
  await page.click('#hhBoCard button:has(.gm-hh.hoi)');
  await page.waitForSelector('#hhDlg');
  check('TC-14.24 chi tiết huy hiệu ẩn: chỉ gợi ý', /Gợi ý/.test(await page.textContent('#hhDlg')) && !/Tám hành tinh/.test(await page.textContent('#hhDlg')));
  await page.click('#hhDlg [data-hhclose]');

  // ---------- TC-14.25: trang kết quả ----------
  const p3 = await newPage(browser);
  await login(p3, C.id, C.pin);
  await p3.evaluate(() => App.api('huyHieuCuaEm')); // tính lại trước (phần tính lại không báo ở trang kết quả)
  await hook(`hh?sid=${C.id}&moi=`);
  await doExam(p3, true);
  const res = await p3.$('#hhRes');
  const resTxt = res ? await res.textContent() : '';
  check('TC-14.25 nộp bài mở huy hiệu → dòng 🏅 cuối ô XP', !!res && /huy hiệu mới/.test(resTxt) && /Xem bộ sưu tập/.test(resTxt), resTxt);
  const nRes = (await p3.$$('#hhRes .gm-hh-it')).length;
  check('TC-14.25 hiện tối đa 3 huy hiệu', nRes >= 1 && nRes <= 3, String(nRes));
  check('TC-14.25 dòng 🏅 nằm sau các dòng khác trong ô XP', await p3.$eval('#gmXp', (c) => { const l = c.querySelectorAll('.gm-st-line'); return l.length && l[l.length - 1].id === 'hhRes'; }));
  await (await p3.$('#gmXp')).scrollIntoViewIfNeeded();
  await shot(p3, '09-ket-qua.png');
  await go(p3, '', '#gmHome');
  check('TC-14.20 sau khi nộp có huy hiệu mới → trang chủ ghi "Huy hiệu mới"', /Huy hiệu mới/.test(await p3.textContent('#gmHome')));
  await p3.click('#gmHome .badge'); // Pha 22: còn nhiệm vụ thì bấm dòng mở hộp, bấm nhãn tới trang Huy hiệu
  check('TC-14.20 bấm nhãn "Huy hiệu mới" mở trang Huy hiệu', !!(await p3.waitForSelector('#hhHero', { timeout: 8000 }).catch(() => null)));
  await doExam(p3, false);
  check('TC-14.25 bài không mở huy hiệu nào → không có dòng 🏅', !(await p3.$('#hhRes')));
  // nhiều huy hiệu (≥ 4): chèn vào kết quả nộp bài để kiểm phần vẽ
  await p3.route(/\/exec/, async (r) => {
    const body = r.request().postData() || '';
    const res = await r.fetch();
    if (!/"submitExam"/.test(body)) return r.fulfill({ response: res });
    const j = JSON.parse(await res.text());
    if (j.data && j.data.xp) j.data.xp.huyHieu = { moi: ['de1', 'de10', 'thi1', 'd7', 'kp1'].map((id) => ({ id, icon: '🏅', ten: 'Huy hiệu ' + id, hang: 'thuong' })) };
    r.fulfill({ response: res, body: JSON.stringify(j) });
  });
  const de2 = await hook('de2');
  const de2Id = de2 && de2.data && de2.data.id;
  await doExam(p3, true, de2Id);
  const res5 = await p3.$('#hhRes');
  check('TC-14.25 5 huy hiệu → hiện 3 + "và 2 huy hiệu khác"', !!res5 && (await p3.$$('#hhRes .gm-hh-it')).length === 3 && /và 2 huy hiệu khác/.test(await res5.textContent()) && /Em mở 5 huy hiệu mới/.test(await res5.textContent()));
  await (await p3.$('#hhRes')).scrollIntoViewIfNeeded();
  await shot(p3, '09b-ket-qua-5.png');
  if (de2Id) await hook('de2?xoa=' + encodeURIComponent(de2Id));
  await p3.context().close();

  // ---------- TC-14.27: nhóm thấy huy hiệu trưng ----------
  await hook(`nh?ids=HS0001,${D.id}&ten=Photon`);
  await hook(`hh?sid=${D.id}&co=de1,d8&trung=d8`);
  const p4 = await newPage(browser);
  await login(p4, D.id, D.pin);
  await go(p4, 'thanh-tich/nhom', '#nhCard');
  check('TC-22.1 danh sách nhóm: không còn huy hiệu trưng, không còn nền tên', !(await p4.$('#nhMem .gm-hh, #nhMem .gm-td-nen')));
  const mem = [];
  for (const li of await p4.$$('#nhMem li')) {
    const t = await li.$eval('.who b', (e) => e.textContent), nut = await li.$('.gm-the-nut');
    const nhan = await nut.getAttribute('aria-label');
    await nut.click();
    await p4.waitForSelector('#theTen');
    mem.push({ t, nhan, n: (await p4.$$('#theHh li')).length, ten: await p4.$$eval('#theHh b', (l) => l.map((b) => b.textContent)) });
    if (/\(em\)/.test(t)) check('TC-22.1 thẻ của em có chỗ chọn huy hiệu trưng', !!(await p4.$('#theEm a[href="#/thanh-tich/huy-hieu/trung"]')));
    else await shot(p4, '10b-the-ban.png');
    await p4.keyboard.press('Escape');
    check('TC-22.1 đóng thẻ thì trỏ về lại ảnh vừa bấm', await nut.evaluate((e) => !document.querySelector('.overlay') && document.activeElement === e));
  }
  const me = mem.find((m) => /\(em\)/.test(m.t)), ban = mem.find((m) => !/\(em\)/.test(m.t));
  check('TC-14.27 bạn trong nhóm thấy đúng 3 huy hiệu trưng của nhau', ban && ban.n === 3 && me && me.n === 1, JSON.stringify(mem));
  check('TC-14.27 nút ảnh có nhãn đọc màn hình, thẻ ghi tên huy hiệu', /^Xem thẻ của /.test(ban.nhan) && me.nhan === 'Xem thẻ của em' && ban.ten.every((x) => x.length > 2), JSON.stringify(mem));
  check('TC-14.27 không tràn ngang 390 px', await noOverflow(p4));
  await shot(p4, '10-nhom-trung.png', true);
  await p4.context().close();

  // ---------- dark mode ----------
  const pd = await newPage(browser, 'mobile', true);
  await login(pd, 'HS0001', '0101');
  await go(pd, 'thanh-tich/huy-hieu', '#hhHero');
  await shot(pd, '11-toi-the.png', true);
  await pd.goto(BASE + '/#/thanh-tich/huy-hieu/de');
  await pd.waitForSelector('#hhBoCard');
  await pd.click('[data-hh="de1"]');
  await pd.waitForSelector('#hhDlg');
  const bg = await pd.$eval('#hhDlg .gm-modal', (e) => getComputedStyle(e).backgroundColor);
  check('Chế độ tối: hộp chi tiết nền tối', /rgb\((\d+), (\d+), (\d+)\)/.test(bg) && bg.match(/\d+/g).slice(0, 3).every((x) => +x < 90), bg);
  await pd.waitForTimeout(600);
  await shot(pd, '12-toi-chi-tiet.png');
  await pd.context().close();

  // ---------- TC-14.28: giáo viên ----------
  const pc = await newPage(browser, 'pc');
  await adminLogin(pc);
  await pc.evaluate(() => localStorage.setItem('ld_xp_lop', JSON.stringify('12A1')));
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.waitForSelector('[data-k="CHO_HUY_HIEU"]');
  check('TC-14.28 Cài đặt có công tắc Huy hiệu + ngày Tết', !!(await pc.$('[data-k="HH_NGAY_TET"]')));
  await pc.waitForSelector('#hhLop .gm-nh-feed, #hhLop .muted', { timeout: 15000 });
  check('TC-14.28 cột 🏅 Huy hiệu trong bảng XP', /Huy hiệu/.test(await pc.textContent('#xpWeekTbl thead')));
  const lopTxt = await pc.textContent('#hhLop');
  check('TC-14.28 "Huy hiệu mới tuần này" có tên em vừa mở', /Huy hiệu mới tuần này/.test(lopTxt) && (await pc.$$('#hhLopDs li')).length >= 1, lopTxt.slice(0, 200));
  await (await pc.$('#xpWeek')).scrollIntoViewIfNeeded();
  await shot(pc, '13-gv-bang.png', true);
  await pc.click('#xpWeekTbl [data-hhem="HS0001"]');
  await pc.waitForSelector('#hhEm');
  const emTxt = await pc.textContent('.modal');
  check('TC-14.28 xem bộ sưu tập một em (thầy thấy cả huy hiệu ẩn)', /Tám hành tinh/.test(emTxt) && /thầy thấy cả huy hiệu ẩn/.test(emTxt));
  await shot(pc, '14-gv-bo-suu-tap-em.png');
  await pc.keyboard.press('Escape');
  // công tắc tắt → học sinh không thấy
  await hook('set?k=CHO_HUY_HIEU&v=KHONG');
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/thanh-tich');
  await page.reload();
  await page.waitForSelector('.gm-hero');
  check('TC-14.28 CHO_HUY_HIEU tắt → không có thẻ Huy hiệu', !(await page.$('.gm-tabs a[href="#/thanh-tich/huy-hieu"]')));
  await page.goto(BASE + '/#/thanh-tich/huy-hieu');
  await page.waitForTimeout(800);
  check('TC-14.28 tắt → #/thanh-tich/huy-hieu không mở thẻ', !(await page.$('#hhHero')));
  await hook('set?k=CHO_HUY_HIEU&v=CO');

  // ---------- TC-14.29: máy chủ Pha 13 (không có huyHieu) ----------
  const ps = await newPage(browser, 'mobile', false, true);
  await login(ps, 'HS0001', '0101');
  await freshHome(ps);
  check('TC-14.29 máy chủ Pha 13: không chấm đỏ', !(await ps.$('.gm-hh-dot')));
  await ps.goto(BASE + '/#/thanh-tich');
  await ps.waitForSelector('.gm-hero');
  check('TC-14.29 máy chủ Pha 13: không có thẻ Huy hiệu', !(await ps.$('.gm-tabs a[href="#/thanh-tich/huy-hieu"]')));
  await ps.goto(BASE + '/#/thanh-tich/nhom');
  await ps.waitForSelector('#nhCard');
  check('TC-14.29 máy chủ Pha 13: nhóm không hiện huy hiệu trưng', !(await ps.$('#nhMem [data-the*="trung"]')));
  await ps.context().close();

  // PC: thẻ Huy hiệu
  const pp = await newPage(browser, 'pc');
  await login(pp, 'HS0001', '0101');
  await go(pp, 'thanh-tich/huy-hieu', '#hhHero');
  await shot(pp, '15-pc-the.png', true);
  await pp.context().close();

  return finish(browser);
})().catch((e) => { console.log(results.join('\n')); console.error(errors.join('\n')); console.error(e); process.exit(1); });
