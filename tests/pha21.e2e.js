// E2E Pha 21 (người làm): hộp "Đưa câu vào luyện tập" có phần trăm để dành, nhãn, bộ lọc, ma trận, trang soạn đề. Tự chạy dev-server.
//   LIBS_DIR=... [PORT=8932] node tests/pha21.e2e.js [thư mục ảnh]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const PORT = +(process.env.PORT || 8932), B = 'http://localhost:' + PORT, SHOTS = process.argv[2] || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) failed++; console.log(`  ${ok ? '✓' : '✗'} ${name}${!ok && info !== undefined ? ' — ' + info : ''}`); };
const srv = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(PORT)], { env: Object.assign({}, process.env, { BANK_ROWS: '6000', PRACTICE_POOL: '0' }) });
const san = new Promise((ok, no) => {
  let o = '';
  srv.stdout.on('data', (d) => { o += d; const m = o.match(/mật khẩu: (\S+)\)/); if (m) ok(m[1]); });
  srv.stderr.on('data', (d) => { o += d; }); setTimeout(() => no(new Error('dev-server không lên: ' + o)), 20000);
});
const api = async (action, body) => { const r = await (await fetch(B + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ action }, body)) })).json(); if (!r.ok) throw new Error(r.error); return r.data; };

(async () => {
  const pw = await san, browser = await chromium.launch(), loi = [];
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', (e) => loi.push(e.message));
  await p.route((u) => u.hostname !== 'localhost', (r) => r.fulfill({ status: 200, body: '' }));
  await p.goto(B + '/admin.html'); await p.fill('#pw', pw); await p.click('#btnLogin'); await p.waitForSelector('text=Bài nộp mới nhất');
  const token = (await api('loginAdminPassword', { password: pw })).token, T = (a, b) => api(a, Object.assign({ token }, b));
  const pool = async () => (await T('adminPracticeList', { filter: {}, page: 1, size: 1 })).dem;
  const anh = async (ten) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, ten + '.png') }); };
  const bang = () => p.$$eval('#ddBang tbody tr', (rs) => rs.map((r) => [...r.querySelectorAll('td')].map((x) => +x.textContent)));
  const hetHop = () => p.waitForFunction(() => !document.querySelector('.modal'));

  await p.goto(B + '/admin.html#/ngan-hang'); await p.waitForSelector('#bkAllPractice');
  await p.click('#bkAllPractice'); await p.waitForSelector('#ddBang');
  check('Mặc định 30%', (await p.inputValue('#ddTiLe')) === '30');
  await p.selectOption('#ddTiLe', '0');
  check('Vượt 3000 câu: báo rõ, khóa nút, không ghi gì', !!(await p.$('#ddOver')) && await p.$eval('#pfGo', (x) => x.disabled) && (await pool()).tong === 0, await p.textContent('.modal'));
  await anh('1-vuot-3000'); await p.selectOption('#ddTiLe', '30'); await p.click('.modal [data-close=""]'); await hetHop();

  const meta = await T('adminBankMeta', {}), x = meta.cay[0];
  const tongBai = meta.cay.filter((c) => c.bai === x.bai).reduce((s, c) => s + c.dem.TN + c.dem.DS + c.dem.TL, 0);
  const k = await p.$(`#bkFilter input[data-f="bai"][value="${x.bai}"]`); await k.evaluate((e) => { e.closest('details').open = true; }); await k.click();
  await p.waitForFunction((v) => (document.getElementById('bkAllPractice') || {}).textContent === `Đưa cả ${v} câu vào luyện tập`, tongBai);
  await p.click('#bkAllPractice'); await p.waitForSelector('#ddBang');
  const [dua, giu] = await bang();
  check('Bảng: đưa + để dành = tổng, đúng 30% từng phần', dua[3] + giu[3] === tongBai && ['TN', 'DS', 'TL'].every((t, i) => dua[i] + giu[i] === x.dem[t] && giu[i] === Math.round(x.dem[t] * 0.3)), JSON.stringify([dua, giu, x.dem]));
  check('Nút ghi đúng số câu', (await p.textContent('#pfGo')) === `Đưa ${dua[3]} câu vào luyện tập`);
  await anh('2-hop-chon');
  await p.setViewportSize({ width: 390, height: 844 });
  check('390 px: hộp và trang không kéo ngang', await p.evaluate(() => { const m = document.querySelector('.modal'); return document.documentElement.scrollWidth <= innerWidth && m.scrollWidth <= m.clientWidth; }));
  await anh('3-hop-chon-dien-thoai'); await p.setViewportSize({ width: 1280, height: 800 });
  await p.click('#pfGo'); await p.waitForSelector('#pfDone', { timeout: 120000 });
  check('Ghi đúng số câu xem trước', (await pool()).bat === dua[3] && (await p.textContent('#pfDone')).includes(`Thêm mới ${dua[3]} câu`) && (await p.textContent('#pfDone')).includes(`Đang để dành ${giu[3]} câu`));
  await p.click('.modal button[data-close=""]'); await hetHop();
  await p.waitForSelector('[data-luyen="CO"]', { timeout: 10000 }); check('Danh sách tự hiện nhãn "đang ở luyện tập"', true); await anh('4-nhan');
  await p.click('#bkAllPractice'); await p.waitForSelector('#ddDu');
  check('Xem thử 0%: nhắc không còn câu để dành', (await p.selectOption('#ddTiLe', '0'), !!(await p.$('#ddKhong'))));
  await p.click('.modal [data-close=""]'); await hetHop(); await p.click('#bkAllPractice'); await p.waitForSelector('#ddDu');
  check('Xem thử 0% rồi Hủy: lần sau vẫn mở ở 30%', (await p.inputValue('#ddTiLe')) === '30');
  check('Bấm lại: đã đủ, không đưa thêm', /Đã đủ/.test(await p.textContent('#ddDu')) && await p.$eval('#pfGo', (e) => e.disabled)); await anh('5-da-du');
  await p.click('.modal [data-close=""]'); await hetHop();

  await p.selectOption('#bkLuyen', 'CHUA');
  await p.waitForFunction((v) => { const e = document.querySelector('#bkList .muted'); return e && e.textContent.startsWith(v + ' câu'); }, giu[3]);
  check('Lọc "Chưa ở luyện tập": đúng số câu để dành; nút Đưa cả giữ tổng của bài', !(await p.$('[data-luyen="CO"]')) && (await p.textContent('#bkAllPractice')).includes(`Đưa cả ${tongBai} câu`));
  await p.selectOption('#bkLuyen', ''); await p.waitForSelector('[data-luyen="CO"]');
  await p.fill('#soTN', String(giu[0])); await p.fill('#soDS', String(giu[1])); await p.fill('#soTL', String(giu[2]));
  await p.click('#bkMatrix'); await p.waitForSelector('#mxLuyen');
  check('Ma trận vừa đủ câu để dành: không có câu ở luyện tập', /chưa có ở luyện tập/.test(await p.textContent('#mxLuyen')), await p.textContent('#mxLuyen'));
  await p.click('.modal .btn:not(.btn-primary)'); await hetHop();
  await p.fill('#soDS', String(giu[1] + 2)); await p.click('#bkMatrix'); await p.waitForSelector('#mxLuyen');
  check('Ma trận thiếu câu mới: báo 2 câu Phần II', /2 câu đã có ở luyện tập.*Phần II 2/.test(await p.textContent('#mxLuyen')), await p.textContent('#mxLuyen')); await anh('6-ma-tran');
  await p.click('.modal .btn-primary'); await hetHop();
  await p.click('#cartPractice'); await p.waitForSelector('#ptDeDanh');
  check('Giỏ → Đưa vào luyện tập: có lời nhắc về câu để dành', /để dành cho đề kiểm tra/.test(await p.textContent('#ptDeDanh')));
  await p.click('.modal [data-close=""]'); await hetHop(); await p.click('#cartMake'); await p.waitForSelector('#draftNote', { timeout: 60000 });
  const nhan = await p.$$('[data-daluyen]');
  check('Trang soạn đề: đúng 2 câu có nhãn', nhan.length === 2, nhan.length);
  if (nhan[0]) await nhan[0].evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await anh('7-soan-de');
  check('Không lỗi JavaScript', !loi.length, loi.join(' | '));
  await browser.close(); srv.kill(); console.log(`pha21.e2e: ${n - failed}/${n} đạt`); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); srv.kill(); process.exit(1); });
