// E2E: nút "Đưa cả … câu vào luyện tập" ở Ngân hàng với MÁY CHỦ CŨ (từ 1.22.0 trở xuống, chưa có để dành câu; máy chủ mới: pha21.e2e.js). Tự chạy dev-server với kho giả.
//   LIBS_DIR=... [PORT=8931] node tests/nhieu-cau-luyen-tap.e2e.js [thư mục ảnh]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const PORT = +(process.env.PORT || 8931), B = 'http://localhost:' + PORT, SHOTS = process.argv[2] || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) failed++; console.log(`  ${ok ? '✓' : '✗'} ${name}${!ok && info !== undefined ? ' — ' + info : ''}`); };
const srv = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(PORT)], { env: Object.assign({}, process.env, { BANK_ROWS: '4000', PRACTICE_POOL: '0' }) });
const san = new Promise((ok, no) => {
  let o = '';
  srv.stdout.on('data', (d) => { o += d; const m = o.match(/mật khẩu: (\S+)\)/); if (m) ok(m[1]); });
  srv.stderr.on('data', (d) => { o += d; }); setTimeout(() => no(new Error('dev-server không lên: ' + o)), 20000);
});
const api = async (action, body) => { const r = await (await fetch(B + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ action }, body)) })).json(); if (!r.ok) throw new Error(r.error); return r.data; };

(async () => {
  const pw = await san, browser = await chromium.launch(), loi = [];
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', (e) => loi.push(e.message));
  await p.route((u) => u.hostname !== 'localhost', (r) => r.fulfill({ status: 200, body: '' }));
  const goi = []; let lenhMoi = 0, hong = 0; // hong = đợt thứ mấy thì giả đứt mạng
  await p.route('**/exec', async (r) => {
    const b = JSON.parse(r.request().postData() || '{}');
    if (b.action === 'adminPracticeSync') { goi.push(b.maKho.length); if (hong && b.cursor == null && --hong === 0) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'Máy chủ đang bận, thử lại sau.' }) }); }
    if (b.action === 'adminPracticePlan') lenhMoi++;
    // giả máy chủ 1.22.0: không có cờ deDanh và các trường Pha 21
    const res = await r.fetch();
    const than = (await res.text()).replace(/,"deDanh"/g, '').replace(/,"luyenTap":"[A-Z]*"/g, '').replace(/,"tongDua":\d+/g, '');
    return r.fulfill({ status: res.status(), contentType: 'application/json', body: than });
  });
  await p.goto(B + '/admin.html'); await p.fill('#pw', pw); await p.click('#btnLogin'); await p.waitForSelector('text=Bài nộp mới nhất');
  const token = (await api('loginAdminPassword', { password: pw })).token, T = (a, b) => api(a, Object.assign({ token }, b));
  const pool = async () => (await T('adminPracticeList', { filter: {}, page: 1, size: 1 })).dem;
  await p.goto(B + '/admin.html#/ngan-hang'); await p.waitForSelector('#bkAllPractice');
  const meta = await T('adminBankMeta', {}), dem = (x) => x.dem.TN + x.dem.DS + x.dem.TL;
  const tong = async () => +(await p.textContent('#bkAllPractice')).match(/\d+/)[0];
  const loc = async (bai) => {
    const k = await p.$(`#bkFilter input[data-f="bai"][value="${bai}"]`); await k.evaluate((x) => { x.closest('details').open = true; }); await k.click();
    const so = meta.cay.filter((x) => x.bai === bai).reduce((s, x) => s + dem(x), 0);
    await p.waitForFunction((v) => (document.getElementById('bkAllPractice') || {}).textContent === `Đưa cả ${v} câu vào luyện tập`, so); return so;
  };
  const dong = async () => { await p.click('.modal button[data-close=""]:last-child'); await p.waitForFunction(() => !document.querySelector('.modal')); };

  check('Máy chủ cũ: không có bộ lọc và nhãn Luyện tập', !(await p.$('#bkLuyen')) && !(await p.$('[data-luyen]')));
  check('Nút ghi đúng số câu của bộ lọc', (await tong()) === meta.dungDuoc, `${await tong()} / ${meta.dungDuoc}`);
  if (meta.dungDuoc > 3000) {
    await p.click('#bkAllPractice'); await p.waitForSelector('#pfOver');
    check('Quá 3000 câu: nhắc lọc hẹp lại, không ghi gì', goi.length === 0 && (await pool()).tong === 0); await dong();
  } else check('Kho giả phải trên 3000 câu dùng được để thử giới hạn', false, meta.dungDuoc);

  // một bài đủ lớn để phải chia nhiều đợt
  const bais = [...new Set(meta.cay.map((x) => x.bai))].map((b) => [b, meta.cay.filter((x) => x.bai === b).reduce((s, x) => s + dem(x), 0)]).sort((a, b) => b[1] - a[1]);
  const [bai, so] = bais.filter((x) => x[1] > 200).pop() || bais[0]; await loc(bai);
  check('Bài thử có trên 200 câu (nhiều đợt, nhiều trang)', so > 200, so);
  await p.click('#bkAllPractice'); await p.waitForSelector('#pfGo');
  check('Hộp hỏi ghi đúng số câu mới', (await p.textContent('#pfInfo')).includes(`${so} câu mới`), await p.textContent('#pfInfo'));
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, '1-hoi.png') });
  await p.click('.modal [data-close=""]'); check('Hủy: không ghi gì', goi.length === 0 && (await pool()).tong === 0);

  hong = 2; await p.click('#bkAllPractice'); await p.click('#pfGo'); await p.waitForSelector('#pfDone', { timeout: 60000 });
  const d1 = await p.textContent('.modal');
  check('Lỗi ở đợt 2: 100 câu đầu đã lưu, ghi rõ còn bao nhiêu và lỗi gì', /Thêm mới 100 câu/.test(d1) && d1.includes(`Còn ${so - 100} câu`) && /Máy chủ đang bận/.test(d1) && (await pool()).tong === 100, d1); await dong();
  // thầy tắt 3 câu: bấm lại không được bật chúng lên
  const ba = (await T('adminPracticeList', { filter: {}, page: 1, size: 3 })).items.map((x) => x.maKho); await T('adminPracticeToggle', { maKho: ba, bat: 'KHONG' });
  goi.length = 0; await p.click('#bkAllPractice'); await p.waitForSelector('#pfGo'); const i2 = await p.textContent('#pfInfo');
  check('Bấm lại: chỉ còn phần chưa đưa; 97 câu đã có, 3 câu đã tắt', i2.includes(`${so - 100} câu mới`) && /97 câu đã có/.test(i2) && /3 câu thầy đã tắt/.test(i2), i2);
  await p.click('#pfGo'); await p.waitForSelector('#pfDone', { timeout: 60000 }); const d2 = await p.textContent('.modal'), po = await pool();
  check('Làm tiếp xong: đủ câu của bài, 3 câu vẫn tắt', d2.includes(`Thêm mới ${so - 100} câu`) && !/Còn/.test(d2) && po.tong === so && po.bat === so - 3, JSON.stringify(po));
  check('Mỗi đợt tối đa 100 câu', goi.length && goi.every((x) => x <= 100), goi.join());
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, '2-xong.png') }); await dong();
  await p.click('#bkAllPractice'); await p.waitForSelector('#pfNone'); check('Bấm lần nữa: báo không có câu mới', true); await dong();

  // Dừng giữa chừng ở một bài khác
  await (await p.$(`#bkFilter input[data-f="bai"][value="${bai}"]`)).click(); const [b2] = bais.find((x) => x[0] !== bai), so2 = await loc(b2);
  await p.click('#bkAllPractice'); await p.click('#pfGo'); await p.click('#pfStop'); await p.waitForSelector('#pfDone', { timeout: 60000 });
  const po2 = (await pool()).tong - so; check('Dừng: số đã ghi khớp lời báo, phần còn lại làm tiếp được', po2 < so2 && (await p.textContent('#pfDone')).includes(`Thêm mới ${po2} câu`), `${po2}/${so2} ${await p.textContent('#pfDone')}`); await dong();
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(200);
  check('Điện thoại 390 px: không tràn ngang', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.$eval('#bkAllPractice', (x) => x.scrollIntoView({ block: 'center' })); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, '3-dien-thoai.png') });
  check('Máy chủ cũ: không gọi lệnh mới', lenhMoi === 0);
  check('Không lỗi JavaScript', !loi.length, loi.join(' | '));
  await browser.close(); srv.kill(); console.log(`nhieu-cau-luyen-tap.e2e: ${n - failed}/${n} đạt`); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); srv.kill(); process.exit(1); });
