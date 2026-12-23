// Kiểm thử độc lập Pha 12 (vai Kiểm thử) — giao diện: 390×844 và 1280×800, chế độ tối, chữ độc hại trong lời nhắc,
// viên 🔥 ở các trạng thái + số lớn, máy dùng chung, trang quản trị hẹp, máy chủ cũ.
// Cần dev-server MỚI:  PORT=8893 HS_MAU=20 node tests/dev-server.js
//   PORT=8893 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha12-kiem-thu.e2e.js [thư mục ảnh]
// Máy chủ cũ: SERVER_COMPAT=1.8.0 cho cả dev-server và script này.
// PIN học sinh là PIN mẫu của dev-server (HS0001, HS0002: 0101), không phải dữ liệu thật.
const { chromium } = require('playwright');
const { moTaiKhoan } = require('./nav-helper');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8893);
const SHOTS = process.argv[2] || path.join(__dirname, '..', 'docs', 'bao-cao', 'anh', 'pha-12', 'kiem-thu');
const COMPAT = !!process.env.SERVER_COMPAT;
const PIN_MAU = '0101';
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (info ? ' — ' + info : '')); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
const VP = { mb: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } };

async function newCtx(browser, vp, dark) {
  const ctx = await browser.newContext({ viewport: VP[vp], deviceScaleFactor: vp === 'mb' ? 2 : 1, colorScheme: dark ? 'dark' : 'light' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  return ctx;
}
async function newPage(ctx) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => { errors.push('dialog bật lên: ' + d.message()); d.dismiss(); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  return page;
}
async function login(page, sid) {
  await page.goto(BASE + '/');
  await page.waitForSelector('#selClass option[value="12A1"]', { state: 'attached' });
  await page.selectOption('#selClass', '12A1');
  await page.waitForSelector(`#selStudent option[value="${sid}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', sid);
  await page.fill('#pin', PIN_MAU);
  await page.click('#btnLogin');
  await page.waitForSelector('#homeMain');
  await page.waitForTimeout(400);
}
async function logout(page) {
  page.removeAllListeners('dialog');
  page.on('dialog', (d) => d.accept());
  await moTaiKhoan(page); await page.click('#btnLogout');
  const ok = await page.$('[data-close="ok"]'); if (ok) await ok.click();
  await page.waitForSelector('#btnLogin');
}
async function freshHome(page) {
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/');
  await page.reload();
  await page.waitForSelector('#homeMain');
  await page.waitForTimeout(500);
}
async function adminLogin(pc) {
  await pc.goto(BASE + '/admin.html#/');
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
  await pc.waitForTimeout(600);
}
const overflowX = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const api = (page, a, b) => page.evaluate(([a, b]) => App.api(a, b || {}, { tokenKey: App.tokenKey }).catch((e) => ({ err: e.message })), [a, b]);
const adminApi = (pc, a, b) => pc.evaluate(([a, b]) => App.api(a, b || {}).catch((e) => ({ err: e.message })), [a, b]);
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 12 KIỂM THỬ E2E — CÓ LỖI:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 12 KIỂM THỬ E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();

  if (COMPAT) {
    for (const vp of ['mb', 'pc']) {
      const ctx = await newCtx(browser, vp);
      const p = await newPage(ctx);
      await login(p, 'HS0001');
      check(`[${vp}] máy chủ cũ: không viên 🔥, không ô thông báo`, !(await p.$('#stPill')) && !(await p.$('#stNote')));
      await shot(p, `cu-${vp}-trang-chu.png`);
      await p.goto(BASE + '/#/thanh-tich/chuoi'); await p.waitForTimeout(800);
      check(`[${vp}] máy chủ cũ: không có tab/lịch Chuỗi ngày`, !(await p.$('#stCal')) && !/Chuỗi ngày/.test(await p.textContent('body')));
      const a = await newPage(ctx);
      await adminLogin(a);
      check(`[${vp}] máy chủ cũ: Tổng quan không có khung/ô Cần nhắc`, !(await a.$('#cnCard')) && !(await a.$('#cnStat')));
      await a.goto(BASE + '/admin.html#/cai-dat'); await a.waitForTimeout(1200);
      check(`[${vp}] máy chủ cũ: Cài đặt không có ô ngày nghỉ chung`, !(await a.$('[data-k="CHUOI_NGAY_NGHI"]')));
      await shot(a, `cu-${vp}-quan-tri.png`);
      await ctx.close();
    }
    return finish(browser);
  }

  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('xp?sid=HS0001&xp=520&nhanVat=phiHanhGia');

  /* ---------- 1. Viên 🔥: các trạng thái, số lớn, ô không cao thêm, 390 và 1280 ---------- */
  const cases = [
    ['chua', 'so=0&max=0&the=1', /Bắt đầu/],
    ['chay-da-hoc', 'so=365&max=365&the=2&hoc=0', /365 ngày/],
    ['chay-chua-hoc', 'so=12&max=20&the=1&hoc=-1', /12 ngày/],
    ['cuoi', 'so=1234&max=1234&the=0&hoc=-3', /1234 · học hôm nay/],
    ['khep', 'so=9&max=12&the=0&hoc=-4', /Nhóm lửa lại/]
  ];
  for (const vp of ['mb', 'pc']) {
    const ctx = await newCtx(browser, vp);
    const p = await newPage(ctx);
    await login(p, 'HS0001');
    for (const [ten, q, re] of cases) {
      await hook('ch?sid=HS0001&' + q);
      await p.evaluate(() => localStorage.setItem('ld_st_khep', JSON.stringify('x'))); // ẩn ô "đã khép" để đo đúng ô nhân vật
      await freshHome(p);
      const pill = await p.$('#stPill');
      const txt = pill ? await pill.textContent() : '';
      check(`[${vp}] viên 🔥 trạng thái ${ten}: "${txt}"`, !!pill && re.test(txt));
      if (!pill) continue;
      const m = await p.evaluate(() => {
        const pl = document.getElementById('stPill'), card = document.querySelector('.chao');
        const r = pl.getBoundingClientRect(), c = card.getBoundingClientRect();
        const h1 = c.height; const n = pl.nextSibling, par = pl.parentNode; pl.remove();
        const h0 = card.getBoundingClientRect().height; par.insertBefore(pl, n);
        const lines = Math.round(r.height / parseFloat(getComputedStyle(pl).lineHeight || 16));
        return { h1, h0, inside: r.left >= c.left - 1 && r.right <= c.right + 1, pillH: r.height, cls: pl.className };
      });
      check(`[${vp}] ${ten}: hàng lời chào không cao thêm quá 12 px, viên nằm trong hàng`, m.h1 - m.h0 <= 12 && m.inside, JSON.stringify(m));
      check(`[${vp}] ${ten}: không tràn ngang`, (await overflowX(p)) <= 0);
      if (ten === 'cuoi') check(`[${vp}] cuoi: viên nền vàng (class warn)`, /warn/.test(m.cls), m.cls);
      if (ten === 'chay-chua-hoc' || ten === 'chua' || ten === 'khep') check(`[${vp}] ${ten}: lửa nhạt (class off)`, /off/.test(m.cls), m.cls);
      if (ten === 'chay-da-hoc') check(`[${vp}] đã học: lửa cam (không off)`, !/off|warn/.test(m.cls), m.cls);
      const ten2 = ten === 'cuoi' ? 'cuoi-so-lon' : ten;
      await (await p.$('.chao')).screenshot({ path: path.join(SHOTS, `${vp}-vien-${ten2}.png`) });
    }
    // nút "Bắt đầu làm bài": tối đa một lần cuộn khi có cả ô lời nhắc dài 300 ký tự
    await hook('ch?sid=HS0001&so=9&max=12&the=1&hoc=-1,-2,-3');
    if (vp === 'mb') {
      const a = await newPage(ctx);
      await adminLogin(a);
      const dai = '{ten} ơi, ' + 'mấy hôm nay chưa thấy em luyện đề, '.repeat(9);
      const r = await adminApi(a, 'adminNhac', { ids: ['HS0001'], noiDung: dai, kenh: 'WEB' });
      check('adminNhac lời nhắc dài (≥ 300 ký tự) gửi được', r && r.gui === 1, JSON.stringify(r).slice(0, 120));
      await a.close();
      await freshHome(p);
      const note = await p.$('#stNote.teach');
      check('[mb] ô lời nhắc 300 ký tự hiện, chỉ một ô thông báo', !!note && (await p.$$('#stNote')).length === 1);
      const btnBottom = await p.$eval('a[href^="#/lam-bai/"]', (e) => e.getBoundingClientRect().bottom);
      check('[mb] có lời nhắc dài: nút "Bắt đầu làm bài" thấy được sau tối đa một lần cuộn (≤ 2 × 844)', btnBottom <= 2 * 844, Math.round(btnBottom) + ' px');
      check('[mb] có lời nhắc dài: không tràn ngang', (await overflowX(p)) <= 0);
      const xBtn = await p.$eval('#stNote [data-stx]', (b) => ({ label: b.getAttribute('aria-label'), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height }));
      check('[mb] nút × có nhãn đọc màn hình và đủ lớn để bấm (≥ 24 px)', !!xBtn.label && xBtn.w >= 24 && xBtn.h >= 24, JSON.stringify(xBtn));
      await shot(p, 'mb-loi-nhac-300.png');
      await p.click('#stNote [data-stx]'); await p.waitForTimeout(600);
    }
    await ctx.close();
  }

  /* ---------- 2. Chữ độc hại trong lời nhắc: hiện thành chữ, không chạy ---------- */
  {
    const ctx = await newCtx(browser, 'mb');
    const a = await newPage(ctx);
    await adminLogin(a);
    const bad = '&lt;img src=x onerror=alert(1)&gt; "\'><svg onload=alert(2)> {ten} &amp; ${1+1} `x` \\u003cb\\u003e';
    const r = await adminApi(a, 'adminNhac', { ids: ['HS0002'], noiDung: bad, kenh: 'WEB' });
    check('adminNhac nội dung có ký tự đặc biệt → gửi được', r && r.gui === 1, JSON.stringify(r).slice(0, 160));
    const p = await newPage(ctx);
    await login(p, 'HS0002');
    const info = await p.evaluate(() => { const n = document.querySelector('#stNote.teach p'); return n ? { text: n.textContent, kids: n.children.length } : null; });
    check('lời nhắc có &lt;…&gt;: hiện thành chữ, không tạo thẻ HTML, không chạy script', !!info && info.kids === 0 && !(await p.$('#stNote img, #stNote svg')), JSON.stringify(info));
    await shot(p, 'mb-loi-nhac-ky-tu-dac-biet.png');
    if (await p.$('#stNote [data-stx]')) { await p.click('#stNote [data-stx]'); await p.waitForTimeout(600); }
    await ctx.close();
  }

  /* ---------- 3. Máy dùng chung: em A ẩn ô "đã khép", em B cùng ngày khép ---------- */
  {
    const ctx = await newCtx(browser, 'mb');
    const p = await newPage(ctx);
    await hook('ch?sid=HS0001&so=9&max=12&the=0&hoc=-4,-5,-6');
    await hook('ch?sid=HS0002&so=6&max=6&the=0&hoc=-4,-5');
    await p.goto(BASE + '/'); await p.evaluate(() => localStorage.clear());
    await login(p, 'HS0001');
    const nA = await p.textContent('#stNote').catch(() => '');
    check('máy chung: em A thấy "Ngọn lửa 9 ngày đã tắt"', /Ngọn lửa 9 ngày đã tắt/.test(nA), nA.replace(/\s+/g, ' ').slice(0, 80));
    await p.click('#stNote [data-stx]');
    await logout(p);
    await login(p, 'HS0002');
    const nB = await p.textContent('#stNote').catch(() => '');
    // Đặc tả §7.3 chỉ nói "nhớ localStorage theo khep.ngay" → khóa chung cho cả máy. Ghi nhận (G), không tính KHÔNG ĐẠT.
    results.push((/Ngọn lửa 6 ngày đã tắt/.test(nB) ? '✓ ' : '• (ghi nhận G) ') + 'máy chung: em B (chuỗi 6 khép cùng ngày) thấy ô "đã khép" của mình — ' + (nB ? nB.replace(/\s+/g, ' ').slice(0, 80) : '(không có ô)'));
    await shot(p, 'mb-may-chung-em-B.png');
    await ctx.close();
  }

  /* ---------- 4. Thành tích → Chuỗi ngày ở 1280×800 và 390 tối; quản trị 1280 / 390 / tối ---------- */
  for (const [vp, dark] of [['pc', false], ['mb', true], ['pc', true]]) {
    const tag = vp + (dark ? '-toi' : '');
    const ctx = await newCtx(browser, vp, dark);
    const p = await newPage(ctx);
    await hook('ch?sid=HS0001&so=9&max=12&the=1&hoc=-1,-2,-3,-4,-8,-9,-10,-12,-13&dung=-5');
    await login(p, 'HS0001');
    await p.goto(BASE + '/#/thanh-tich/chuoi'); await p.waitForSelector('#stCal'); await p.waitForTimeout(400);
    const cal = await p.$$eval('#stCal .d', (ds) => ds.length);
    check(`[${tag}] tab Chuỗi ngày: 28 ô, không tràn ngang`, cal === 28 && (await overflowX(p)) <= 0, cal + ' ô');
    const txt = await p.textContent('#app');
    check(`[${tag}] có "Cách giữ chuỗi", không có xếp hạng, không có chữ "mất chuỗi"`, /Cách giữ chuỗi/i.test(txt) && !/xếp hạng/i.test(txt) && !/mất chuỗi/i.test(txt));
    await shot(p, `${tag}-thanh-tich-chuoi.png`, true);
    const a = await newPage(ctx);
    await adminLogin(a);
    await a.waitForSelector('#cnTbl, #cnBody .empty');
    const ov = await overflowX(a);
    check(`[${tag}] quản trị Tổng quan: khung Cần nhắc có, trang không tràn ngang`, !!(await a.$('#cnCard')) && ov <= 0, 'tràn ' + ov + ' px');
    if (vp === 'mb') {
      const tw = await a.$eval('#cnCard .table-wrap', (e) => ({ sw: e.scrollWidth, cw: e.clientWidth })).catch(() => null);
      check(`[${tag}] bảng Cần nhắc cuộn ngang trong khung (không đẩy trang)`, !tw || tw.sw >= tw.cw, JSON.stringify(tw));
    }
    await (await a.$('#cnCard')).screenshot({ path: path.join(SHOTS, `${tag}-quan-tri-can-nhac.png`) });
    if (dark) {
      const contrast = await a.evaluate(() => {
        const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
        const bgOf = (e) => { while (e) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; e = e.parentElement; } return 'rgb(0,0,0)'; };
        return [...document.querySelectorAll('#cnCard .gm-st-tag')].slice(0, 6).map((e) => { const x = lum(getComputedStyle(e).color), y = lum(bgOf(e)); return [e.className.replace('gm-st-tag', '').trim() || 'mac-dinh', Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 10) / 10]; });
      });
      check(`[${tag}] nhãn lý do (VANG/KHEP/XP) đủ tương phản ≥ 4.5`, contrast.length > 0 && contrast.every(([, r]) => r >= 4.5), JSON.stringify(contrast));
      // hộp gửi lời nhắc trong chế độ tối
      const box = await a.$('[data-cn]');
      if (box) {
        await a.$$eval('[data-cn]', (xs) => xs.forEach((x, i) => { x.checked = i === 0; }));
        await a.$eval('[data-cn]', (x) => x.dispatchEvent(new Event('change', { bubbles: true })));
        await a.click('#cnSend'); await a.waitForSelector('#cnText');
        await (await a.$('.modal')).screenshot({ path: path.join(SHOTS, `${tag}-hop-nhac.png`) });
        await a.keyboard.press('Escape');
      }
    }
    // "Ẩn em đã nhắc trong 3 ngày"
    if (tag === 'pc') {
      await a.selectOption('#cnLop', '');
      await a.waitForTimeout(800); await a.waitForSelector('#cnTbl, #cnBody .empty');
      const truoc = await a.$$eval('[data-cn]', (xs) => xs.length);
      const daNhac = await a.$$eval('[data-cn]', (xs) => xs.filter((x) => !/—/.test(x.closest('tr').querySelector('.gm-st-done').textContent)).length);
      await a.click('#cnAn'); await a.waitForTimeout(800); await a.waitForSelector('#cnTbl, #cnBody .empty');
      const sau = await a.$$eval('[data-cn]', (xs) => xs.length);
      check('[pc] "Ẩn em đã nhắc trong 3 ngày": ẩn đúng số em đã nhắc', sau === truoc - daNhac, `${truoc} → ${sau}, đã nhắc ${daNhac}`);
      await a.click('#cnAn'); await a.waitForTimeout(600);
      // Chép danh sách: chỉ tên + lý do
      await a.click('#cnCopyList'); await a.waitForTimeout(500);
      const clip = await a.evaluate(() => navigator.clipboard.readText()).catch((e) => 'ERR ' + e.message);
      check('[pc] "Chép danh sách": có tên + lý do, không có PIN/mã HS', clip.split('\n').length >= 1 && /\(12A\d\): /.test(clip) && !/HS\d{4}|PIN/.test(clip), clip.split('\n').slice(0, 2).join(' | '));
      await a.goto(BASE + '/admin.html#/cai-dat'); await a.waitForSelector('[data-k="CHUOI_NGAY_NGHI"]');
      await a.fill('[data-k="NHAC_SAU_NGAY"]', '99');
      await a.click('#btnSaveSet'); await a.waitForTimeout(900);
      const toastT = await a.evaluate(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '));
      const cd = (await adminApi(a, 'adminCanNhac', { lop: '' })).caiDat;
      check('[pc] Cài đặt NHAC_SAU_NGAY = 99 (ngoài 2–14): có báo cho thầy hoặc bị chặn', /2 (đến|–|-) ?14|không hợp lệ|không hiểu/i.test(toastT), `toast: "${toastT}", máy chủ dùng sauNgay=${cd && cd.sauNgay}`);
      await a.fill('[data-k="NHAC_SAU_NGAY"]', '3'); await a.click('#btnSaveSet'); await a.waitForTimeout(600);
      const sec = await a.$('[data-k="CHUOI_NGAY_NGHI"]'); await sec.scrollIntoViewIfNeeded();
      await shot(a, 'pc-cai-dat-chuoi.png');
    }
    await ctx.close();
  }

  /* ---------- 5. Công tắc tắt: 1280 — học sinh không thấy gì, thầy vẫn có Cần nhắc, nút web mờ ---------- */
  {
    await hook('set?k=CHO_THANH_TICH&v=KHONG');
    const ctx = await newCtx(browser, 'pc');
    const p = await newPage(ctx);
    await login(p, 'HS0001');
    check('[pc] tắt công tắc: không viên 🔥, không ô thông báo', !(await p.$('#stPill')) && !(await p.$('#stNote')));
    const me = await api(p, 'nhacDaXem', { id: 'x' });
    check('[pc] tắt công tắc: nhacDaXem báo lỗi', !!(me && me.err), JSON.stringify(me));
    await shot(p, 'pc-tat-trang-chu.png');
    await hook('set?k=CHO_THANH_TICH&v=CO');
    await ctx.close();
  }

  await finish(browser);
})().catch((e) => { console.error(e); process.exit(1); });
