// E2E: mặc định của đề mới theo loại đề (thầy chốt 25/12/2026; M3, M4). Tự chạy dev-server.
//   LIBS_DIR=... [PORT=8941] node tests/mac-dinh-de.e2e.js [thư mục ảnh]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const PORT = +(process.env.PORT || 8941), B = 'http://localhost:' + PORT, SHOTS = process.argv[2] || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) failed++; console.log(`  ${ok ? '✓' : '✗'} ${name}${!ok && info !== undefined ? ' — ' + JSON.stringify(info) : ''}`); };
const srv = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(PORT)], { env: process.env });
const san = new Promise((ok, no) => {
  let o = '';
  srv.stdout.on('data', (d) => { o += d; const m = o.match(/mật khẩu: (\S+)\)/); if (m) ok(m[1]); });
  srv.stderr.on('data', (d) => { o += d; }); setTimeout(() => no(new Error('dev-server không lên: ' + o)), 20000);
});
const goi = async (action, body) => (await fetch(B + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ action }, body)) })).json();
const api = async (action, body) => { const r = await goi(action, body); if (!r.ok) throw new Error(action + ': ' + r.error); return r.data; };

(async () => {
  const pw = await san, browser = await chromium.launch(), loi = [];
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => loi.push(e.message));
  await p.route((u) => u.hostname !== 'localhost', (r) => r.fulfill({ status: 200, body: '' }));
  await p.goto(B + '/admin.html'); await p.fill('#pw', pw); await p.click('#btnLogin'); await p.waitForSelector('text=Bài nộp mới nhất');
  const token = (await api('loginAdminPassword', { password: pw })).token, T = (a, b) => api(a, Object.assign({ token }, b));
  const moi = async () => { await p.goto('about:blank'); await p.goto(B + '/admin.html#/de-thi/moi'); await p.waitForSelector('#eLoai'); };
  const o = async () => [await p.inputValue('#eTries'), await p.inputValue('#eReveal')].join(' ');
  const loai = (k) => p.click(`#eLoai input[value="${k}"]`);
  const nhac = () => p.textContent('#eRevealNote');

  await moi();
  check('Đề mới là Kiểm tra: làm 1 lần, lời giải sau khi đóng đề', await o() === '1 SAU_HAN', await o());
  check('Chưa có giờ đóng: có lời nhắc', /chưa đặt giờ đóng/.test(await nhac()));
  check('Nhãn đang chọn không bị cắt chữ', await p.$eval('#eReveal', (e) => { const c = getComputedStyle(e), t = document.createElement('canvas').getContext('2d'); t.font = c.font; return t.measureText(e.selectedOptions[0].text).width <= e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); }));
  if (SHOTS) { // chụp cả khung tùy chọn
    await p.setViewportSize({ width: 1100, height: 1150 });
    await p.screenshot({ path: path.join(SHOTS, 'de-moi.png') });
    await p.setViewportSize({ width: 1280, height: 900 });
  }
  await p.fill('#eEnd', '2030-01-01T10:00');
  check('Đặt giờ đóng: hết nhắc', await nhac() === '');
  await p.fill('#eEnd', '');
  await loai('LUYEN_TAP');
  check('Đổi sang Luyện tập: làm lại thoải mái, hiện ngay, hết nhắc', await o() === '0 NGAY' && await nhac() === '', await o());
  await loai('THI_DUA'); check('Thi đua: như Luyện tập', await o() === '0 NGAY', await o());
  await loai('KIEM_TRA'); check('Đổi về Kiểm tra: lại 1 lần, sau khi đóng', await o() === '1 SAU_HAN', await o());
  await p.fill('#eTries', '3'); await loai('LUYEN_TAP');
  check('Ô thầy đã sửa được giữ, ô chưa sửa đổi theo loại', await o() === '3 NGAY', await o());
  await p.selectOption('#eReveal', 'KHONG'); await loai('KIEM_TRA');
  check('Sửa cả hai: đổi loại không đụng tới', await o() === '3 KHONG', await o());
  await p.setViewportSize({ width: 390, height: 844 });
  check('390 px: không kéo ngang', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.setViewportSize({ width: 1280, height: 900 });

  // Lưu đề mới rồi đổi loại: không tự đổi nữa
  await p.evaluate(() => { window.onbeforeunload = null; }); await moi();
  await p.fill('#eTitle', 'Kiểm tra 1 câu');
  await p.selectOption('#eStatus', 'MO');
  await p.fill('[data-q="0"] [data-f="noiDung"]', 'Câu thử');
  for (const k of ['A', 'B', 'C', 'D']) await p.fill(`[data-q="0"] [data-f="${k}"]`, 'PA ' + k);
  await p.click('[data-q="0"] [data-key="A"]'); await p.fill('[data-q="0"] [data-f="loiGiai"]', 'LOIGIAIBIMAT');
  await p.click('#btnSave'); await p.waitForFunction(() => /Đã lưu/.test(document.getElementById('saveInfo').textContent));
  const de = (await T('adminListExams')).find((x) => x.tieuDe === 'Kiểm tra 1 câu');
  const e = (await T('adminGetExam', { examId: de.id })).exam;
  check('Máy chủ lưu đúng: 1 lần, SAU_HAN', e.soLanLam === 1 && e.hienLoiGiai === 'SAU_HAN', e);
  await loai('LUYEN_TAP'); check('Đề đã lưu: đổi loại không tự đổi hai ô', await o() === '1 SAU_HAN', await o());
  await loai('KIEM_TRA');

  // Đề cũ (hiện ngay, không giới hạn) mở ra vẫn như cũ
  const cu = await T('adminGetExam', { examId: 'DEMAU' });
  await p.evaluate(() => { window.onbeforeunload = null; }); await p.goto('about:blank');
  await p.goto(B + '/admin.html#/de-thi/sua/DEMAU'); await p.waitForSelector('#eLoai');
  check('Đề cũ giữ nguyên', cu.exam.hienLoiGiai === 'NGAY' && await o() === `${cu.exam.soLanLam} NGAY`, await o());

  // Học sinh thật sự không thấy lời giải trước khi đóng, không làm được lần 2, đóng đề thì thấy
  const hs = (await api('loginPin', { studentId: 'HS0001', pin: '0101' })).token, S = (a, b) => api(a, Object.assign({ token: hs }, b)); // học sinh giả của dev-server
  const bd = await S('startExam', { examId: de.id });
  const nop = await S('submitExam', { attemptToken: bd.attemptToken, answers: { 1: 'B' } });
  const xem = () => S('getResult', { resultId: nop.id });
  const truoc = await xem();
  check('Đề đang mở: không lộ đáp án, lời giải', truoc.reveal === false && !JSON.stringify([nop, truoc]).includes('LOIGIAIBIMAT') && /sau khi đề đóng/.test(truoc.revealNote), truoc.revealNote);
  check('Không làm được lần 2', /hết 1 lượt/.test((await goi('startExam', { token: hs, examId: de.id })).error || ''));
  await p.evaluate(() => { window.onbeforeunload = null; }); await p.goto('about:blank');
  await p.goto(B + '/admin.html#/de-thi'); await p.click(`[data-toggle="${de.id}"]`); await p.waitForSelector('text=Đã đóng đề');
  const sau = await xem();
  check('Thầy bấm Đóng đề ở danh sách: hiện lời giải', sau.reveal === true && JSON.stringify(sau).includes('LOIGIAIBIMAT'));
  check('Không lỗi JS', !loi.length, loi);
  await browser.close();
})().catch((e) => { failed++; console.log('  ✗ LỖI', e.message); }).finally(() => { srv.kill(); console.log(`mac-dinh-de.e2e: ${n - failed}/${n} đạt`); process.exit(failed ? 1 : 0); });
