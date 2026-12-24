// Pha 22 — Bớt phần trò chơi: kiểm thử giao diện (docs/spec/pha-22-bot-tro-choi.md). Phần chung với pha cũ nằm ở pha10, pha11, pha14, pha17 (tìm "TC-22").
// Cần dev-server MỚI:  PORT=8799 HS_MAU=8 BANK_ROWS=600 node tests/dev-server.js
//   PORT=8799 node tests/pha22.e2e.js [thư mục ảnh]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha22');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
const tran = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && [...document.querySelectorAll('.modal')].every((m) => m.scrollWidth <= m.clientWidth + 1));
const hash = (p) => p.evaluate(() => location.hash);
const DAY = 86400000;

async function moTrang(browser, w, dark) {
  const ctx = await browser.newContext({ viewport: { width: w || 390, height: 844 }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light', timezoneId: 'Asia/Ho_Chi_Minh' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  return p;
}
async function vao(p, hs) {
  await p.goto(BASE + '/');
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForSelector(`#selClass option[value="${hs.lop}"]`, { state: 'attached' });
  await p.selectOption('#selClass', hs.lop);
  await p.waitForSelector(`#selStudent option[value="${hs.id}"]`, { state: 'attached' });
  await p.selectOption('#selStudent', hs.id);
  await p.fill('#pin', hs.pin);
  await p.click('#btnLogin');
  await p.waitForSelector('#homeMain');
}
async function toi(p, h, sel) {
  await p.evaluate(() => App.clearCache());
  await p.goto(BASE + '/' + h);
  await p.reload();
  if (sel) await p.waitForSelector(sel, { timeout: 15000 });
  await p.waitForTimeout(300);
}
async function boHop(p) { for (let i = 0; i < 4 && await p.$('.overlay, .gm-dim'); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } }

(async () => {
  const browser = await chromium.launch();
  await hook('tua?ms=' + (DAY - Date.now() % DAY)); // 07:00 giờ VN, tránh lệch ngày khi chạy buổi tối
  const [me, B, C] = (await hook('hs')).filter((x) => x.lop === '12A1' && x.pin !== '?');
  for (const [k, v] of [['CHO_THANH_TICH', 'CO'], ['CHO_NHIEM_VU', 'CO'], ['CHO_LUYEN_TAP', 'CO'], ['CHO_HUY_HIEU', 'CO'], ['CHO_NHOM', 'CO']]) await hook(`set?k=${k}&v=${v}`);
  await hook(`xp?sid=${me.id}&xp=900&nhanVat=meo`);
  await hook(`xp?sid=${B.id}&xp=120&nhanVat=meo`);
  await hook(`nh?ids=${me.id},${B.id}&ten=Photon`);
  await hook(`hh?sid=${B.id}&co=de1,d8&trung=d8`);

  for (const [w, dark] of [[390, false], [360, true]]) {
    const ten = `${w}${dark ? '-toi' : ''}`;
    const p = await moTrang(browser, w, dark);
    await vao(p, me);
    await boHop(p);

    // ---- C2: hộp nhiệm vụ ----
    await toi(p, '#/', '#nvHome'); await boHop(p);
    await p.focus('#gmHome');
    await p.keyboard.press('Enter');
    await p.waitForSelector('#nvToday');
    check(`TC-22.2 ${ten}: Enter ở dòng nhiệm vụ mở hộp, vẫn ở trang chủ`, /^#?\/?$/.test(await hash(p)), await hash(p));
    check(`TC-22.8 ${ten}: hộp nhiệm vụ không tràn ngang`, await tran(p));
    await shot(p, `01-hop-nhiem-vu-${ten}.png`);
    const nho = await p.$$eval('#nvToday .nv-go, .modal-actions .btn', (l) => l.map((b) => Math.round(b.getBoundingClientRect().height)).filter((h) => h < 44));
    check(`TC-22.2 ${ten}: nút trong hộp cao ≥ 44 px`, !nho.length, nho.join());
    // hộp chồng hộp: phím chỉ tác động hộp trên cùng
    const lam = await p.$('#nvToday [data-nvgo="DE_NHANH"], #nvToday [data-nvgo="ON_LOI"], #nvToday [data-nvgo="CAU_SAI"]');
    if (lam) {
      await lam.click();
      await p.waitForSelector('#ptGoal');
      for (let i = 0; i < 12; i++) await p.keyboard.press('Tab');
      check(`TC-22.8 ${ten}: Tab ở trong hộp mục tiêu (hộp trên cùng)`, await p.evaluate(() => !!document.activeElement.closest('.modal') && !!document.activeElement.closest('.modal').querySelector('#ptGoal')));
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      check(`TC-22.8 ${ten}: Esc chỉ đóng hộp trên cùng`, !(await p.$('#ptGoal')) && !!(await p.$('#nvToday')));
    } else results.push(`· TC-22.8 ${ten}: hôm nay không có nhiệm vụ đề luyện`);
    await p.click('.modal-actions a[href^="#/thanh-tich"]');
    await p.waitForFunction(() => !document.querySelector('.overlay'));
    await toi(p, '#/thanh-tich', '#gmHero');
    await p.waitForSelector('#gmHero');
    check(`TC-22.2 ${ten}: "Xem Thành tích" tới trang Thành tích, hộp đóng`, !(await p.$('.overlay')) && !(await p.$('.gm-tabs a[href="#/thanh-tich/nhiem-vu"]')));

    // ---- C4: cấp ----
    const cap = await p.$$eval('#gmPath li', (l) => l.map((x) => x.className));
    check(`TC-22.6 ${ten}: đúng 2 cấp, đang ở và kế tiếp`, cap.join() === 'cur,lock', cap.join());
    await shot(p, `02-thanh-tich-${ten}.png`, true);
    await p.click('#gmCaps > summary');
    check(`TC-22.6 ${ten}: "Xem cả 10 cấp" đủ 10`, (await p.$$('#gmCaps li')).length === 10 && await p.isVisible('#gmCaps li:last-child'));

    // ---- C1: thẻ của em ----
    await p.click('#gmHero .gm-the-nut');
    await p.waitForSelector('#theEm');
    check(`TC-22.1 ${ten}: bấm ảnh lớn mở thẻ của em, có tên và nút chọn huy hiệu`, (await p.textContent('#theTen')).includes(me.hoTen) && !!(await p.$('#theEm a[href$="/trung"]')));
    check(`TC-22.8 ${ten}: thẻ của em không tràn ngang`, await tran(p));
    await shot(p, `03-the-cua-em-${ten}.png`);
    await p.keyboard.press('Escape');

    // ---- C1: Nhóm ----
    await toi(p, '#/nhom', '#nhMem li'); await boHop(p);
    await shot(p, `04-nhom-${ten}.png`, true);
    const cham = await p.$$eval('#nhMem .gm-the-nut', (l) => l.map((b) => { const r = b.getBoundingClientRect(), s = getComputedStyle(b, '::before'); return [parseFloat(s.width), parseFloat(s.height), r.width > 0]; }));
    check(`TC-22.1 ${ten}: vùng bấm ảnh ≥ 44 px`, cham.length === 2 && cham.every((c) => c[0] >= 44 && c[1] >= 44), JSON.stringify(cham));
    await p.click('#nhMem li:not(:has-text("(em)")) .gm-the-nut');
    await p.waitForSelector('#theBan');
    const the = await p.textContent('#theBan');
    check(`TC-22.1 ${ten}: thẻ của bạn có cấp, huy hiệu trưng, không có chỗ chỉnh sửa`, /Cấp \d/.test(the) && (await p.$$('#theHh li')).length === 1 && !(await p.$('#theBan input, #theBan a')), the);
    await shot(p, `05-the-ban-${ten}.png`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.click('#nhMem li:not(:has-text("(em)")) .who b');
    check(`TC-22.1 ${ten}: có dòng nhắc, bấm vào tên bạn cũng mở thẻ`, await p.isVisible('#nhChi') && !!(await p.waitForSelector('#theBan', { timeout: 3000 }).catch(() => null)));
    await p.goBack(); await p.waitForTimeout(400);
    check(`TC-22.1 ${ten}: nút Quay lại đóng thẻ`, !(await p.$('.overlay')));

    // ---- C4: huy hiệu ----
    await toi(p, '#/thanh-tich/huy-hieu', '#hhHero'); await boHop(p);
    check(`TC-22.5 ${ten}: gần mở ≤ 3, bộ sưu tập thu lại, không còn khung trưng`, (await p.$$('#hhGan li')).length <= 3 && !(await p.isVisible('.gm-hh-row')) && !(await p.$('#hhTrungCard')));
    await shot(p, `06-huy-hieu-${ten}.png`, true);
    const ganTen = await p.$$eval('#hhGan li b', (l) => l.map((b) => b.textContent).filter((t) => /Nửa chặng đường|Gần chạm đỉnh|Đỉnh cao tiến hóa/.test(t)));
    check(`TC-22.5 ${ten}: "Gần mở" chỉ có một mốc lên cấp`, ganTen.length <= 1, ganTen.join());
    await p.click('#hhBo > summary');
    await p.click('#hhBo .gm-hh-row');
    await p.waitForSelector('.gm-hh-back');
    await p.click('.gm-hh-back');
    await p.waitForSelector('#hhBo');
    check(`TC-22.5 ${ten}: xem một bộ rồi quay lại thì bộ sưu tập vẫn mở`, await p.isVisible('.gm-hh-row'));
    check(`TC-22.8 ${ten}: trang Huy hiệu không tràn ngang`, await tran(p));
    // ---- khách hàng góp ý: lưu xong thấy ngay thẻ; trang chủ bấm ảnh nhân vật thì tới Thành tích ----
    await toi(p, '#/thanh-tich/huy-hieu/trung', '#hhTrungLuu');
    await p.click('#hhTrungLuu');
    check(`TC-22.1 ${ten}: lưu huy hiệu trưng xong mở thẻ của em`, !!(await p.waitForSelector('#theEm #theTen', { timeout: 5000 }).catch(() => null)));
    await p.waitForTimeout(500);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    check(`TC-22.1 ${ten}: đóng thẻ thì đứng ở trang Huy hiệu`, !(await p.$('.overlay')) && !!(await p.$('#hhHero')));
    await toi(p, '#/', '#nvHome'); await boHop(p);
    check(`TC-22.2 ${ten}: nhiệm vụ là chữ đậm của dòng`, /Nhiệm vụ hôm nay/.test(await p.textContent('#gmHome .g > b')));
    await p.click('#gmHome .gm-ava'); await p.waitForSelector('#gmHero');
    check(`TC-22.2 ${ten}: bấm ảnh nhân vật ở trang chủ tới Thành tích, không mở hộp`, !(await p.$('.overlay')));
    await p.context().close();
  }

  // ---- sau soát code: huy hiệu trưng trong thẻ mở từ Thành tích, em chưa chọn nhân vật ----
  await hook(`hh?sid=${me.id}&co=de1,d8&trung=d8`);
  const r = await moTrang(browser);
  await vao(r, me); await boHop(r);
  await toi(r, '#/thanh-tich', '#gmThe'); await boHop(r);
  await r.click('#gmThe');
  check('TC-22.1 thẻ mở từ Thành tích (chưa vào trang Huy hiệu): vẫn hiện huy hiệu đang trưng', !!(await r.waitForSelector('#theEm #theHh li', { timeout: 6000 }).catch(() => null)));
  await r.keyboard.press('Escape');
  await hook(`xp?sid=${C.id}&xp=0&nhanVat=`);
  await vao(r, C); await boHop(r);
  await toi(r, '#/', '#gmHome'); await boHop(r);
  if (await r.$('#gmHome [data-nvhop]')) {
    await r.click('#gmHome [data-nvhop]');
    check('TC-22.2 em chưa chọn nhân vật: bấm dòng nhiệm vụ mở hộp', !!(await r.waitForSelector('#nvToday', { timeout: 4000 }).catch(() => null)));
    await shot(r, '11-chua-chon-nhan-vat.png');
    check('TC-22.2 hộp của em chưa chọn nhân vật có đường đi chọn', !!(await r.$('.modal a[href="#/thanh-tich/chon"]')));
    await boHop(r);
    await r.click('#gmHome b');
    await r.waitForTimeout(500);
    check('TC-22.2 bấm "Chọn bạn đồng hành": sang trang chọn', (await hash(r)) === '#/thanh-tich/chon', await hash(r));
  } else check('TC-22.2 dựng được em chưa chọn nhân vật', false, await r.textContent('#gmHome'));

  // ---- cấp 10 ----
  await hook(`xp?sid=${B.id}&xp=999999&nhanVat=meo`);
  const q = await moTrang(browser);
  await vao(q, B); await boHop(q);
  await toi(q, '#/thanh-tich', '#gmPath'); await boHop(q);
  check('TC-22.6 cấp 10: chỉ một dòng, đang ở đây', (await q.$$eval('#gmPath li', (l) => l.map((x) => x.className))).join() === 'cur');

  // ---- C5: tắt XP tuần ----
  await toi(q, '#/bang-xep-hang', '#bExam, .empty');
  check('TC-22.7 đang bật: có thẻ XP tuần', !!(await q.$('#xhSeg')));
  await hook('set?k=CHO_XH_XP_TUAN&v=KHONG');
  await q.evaluate(() => localStorage.removeItem('ld_pub'));
  await toi(q, '#/bang-xep-hang/xp-tuan'); await q.waitForSelector('#bExam, .empty');
  check('TC-22.7 tắt: không còn thẻ XP tuần, địa chỉ cũ về bảng theo đề', !(await q.$('#xhSeg')) && !(await q.$('#xhPham')) && !/xp-tuan/.test(await hash(q)), await hash(q));
  await shot(q, '07-bang-xep-hang.png');

  // ---- nước rút: đổi nhiệm vụ từ thẻ ----
  const d = new Date(Date.now() + (DAY - Date.now() % DAY) + 30 * DAY + 7 * 3600e3);
  const pc = await moTrang(browser, 1280);
  await pc.goto(BASE + '/admin.html');
  await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin');
  await pc.waitForSelector('text=Bài nộp mới nhất');
  await pc.evaluate((ngay) => App.api('adminKyThi', { op: 'luu', ky: { ten: 'Tốt nghiệp THPT', ngay, lop: '12', soNgay: 60 } }, { tokenKey: App.tokenKey }), `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`);
  await toi(q, '#/', '#homeMain'); await boHop(q);
  if (await q.$('#nrHome')) {
    await shot(q, '08-nuoc-rut.png', true);
    const co = await q.evaluate(() => App.api('xpMe').then((x) => x.nv.ds.some((t) => t.coDoi)));
    check('TC-22.4 nước rút: nút Đổi 1 nhiệm vụ chỉ hiện khi máy chủ cho đổi', !!(await q.$('#nrHome [data-nvdoi]')) === co, String(co));
    // học sinh thử chưa có việc nào đổi được: giả máy chủ cho đổi việc đầu và trả hai việc để chọn
    await q.route('**/*', async (r) => {
      if (r.request().method() !== 'POST') return r.fallback();
      const body = r.request().postData() || '';
      if (/"action":"nvDoi"/.test(body)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, data: { chon: [{ ma: 'GHI_CHU', chu: 'Ghi chú 2 câu', vs: 'thử' }] } }) });
      const res = await r.fetch();
      r.fulfill({ response: res, body: (await res.text()).replace('"coDoi":0', '"coDoi":1') });
    });
    await toi(q, '#/', '#nrHome'); await boHop(q);
    await shot(q, '09-nuoc-rut-doi.png', true);
    await q.click('#nrHome [data-nvdoi]').catch(() => {});
    check('TC-22.4 bấm Đổi 1 nhiệm vụ ở thẻ Nước rút: bảng chọn mở', !!(await q.waitForSelector('#nvSheet .nv-opt', { timeout: 5000 }).catch(() => null)));
    await shot(q, '10-nuoc-rut-bang-doi.png');
  } else check('TC-22.4 dựng được nước rút', false);

  console.log(results.join('\n'));
  await browser.close();
  if (errors.length) { console.error('\nPHA 22 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('\nPHA 22 E2E ĐẠT — ' + results.length + ' kiểm tra');
})().catch((e) => { console.log(results.join('\n')); console.error(e); process.exit(1); });
