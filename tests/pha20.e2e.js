// Pha 20 — Dọn giao diện học sinh + Sửa câu sai một nút: kiểm thử giao diện (docs/spec/pha-20-don-giao-dien.md, TC-20.1 → 20.9).
//   node tests/pha20.e2e.js [thư mục ảnh]        tự bật dev-server ở PORT, PORT_OLD (mặc định 8850, 8851)
// Hai máy chủ: bản mới (cờ suaCau) và 1.20.4 (bản đang chạy thật khi phát hành giao diện này, tests/fixtures/Code-1.20.4.gs).
// Dữ liệu là đề và câu tự soạn; PIN là PIN giả của dev-server.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { moTaiKhoan } = require('./nav-helper');

const PORT = +process.env.PORT || 8850, PORT_OLD = +process.env.PORT_OLD || PORT + 1;
const SHOTS = process.argv[2] || process.env.SHOTS || path.join(require('os').tmpdir(), 'pha20-e2e');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
let n = 0;
const check = (ten, dat, tin) => { n++; if (!dat) errors.push(ten + (tin ? ': ' + tin : '')); console.log(`${dat ? '✓' : '✗'} ${ten}${dat || !tin ? '' : ' — ' + tin}`); };
const shot = (p, ten, full) => p.screenshot({ path: path.join(SHOTS, ten + '.png'), fullPage: !!full });

function moMayChu(port, env) {
  return new Promise((ok, loi) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(port)], { env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => { out += d; const m = out.match(/mật khẩu: (\S+)\)/); if (m) ok({ proc: p, pw: m[1], base: 'http://localhost:' + port }); });
    p.stderr.on('data', (d) => { out += d; });
    p.on('exit', (c) => loi(new Error('dev-server thoát ' + c + ': ' + out)));
  });
}
async function api(base, action, body) {
  const r = await (await fetch(base + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ action }, body || {})) })).json();
  if (!r.ok) throw new Error(action + ': ' + r.error);
  return r.data;
}
async function trang(browser, w, h, toi) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: toi ? 'dark' : 'light', timezoneId: 'Asia/Ho_Chi_Minh' });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|lh3\.googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  p.gui = []; // các lời gọi máy chủ đã gửi
  p.on('request', (r) => { if (/\/exec$/.test(r.url())) try { p.gui.push(JSON.parse(r.postData())); } catch (e) { /* không phải JSON */ } });
  return p;
}
async function vao(p, base, h) {
  await p.goto(base + '/');
  await p.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' });
  await p.selectOption('#selClass', h.lop);
  await p.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' });
  await p.selectOption('#selStudent', h.id);
  await p.fill('#pin', h.pin);
  await p.click('#btnLogin');
  await p.waitForSelector('#homeMain');
  await p.waitForTimeout(400);
}
/** Mở một màn với dữ liệu mới từ máy chủ, chờ hết khung xương. */
async function toi(p, base, hash, sel) {
  await p.evaluate(() => App.clearCache());
  await p.goto(base + '/' + hash);
  await p.reload();
  await p.waitForSelector(sel || 'main h1', { timeout: 15000 });
  await p.waitForFunction(() => !document.querySelector('main .skeleton, main .spinner'), null, { timeout: 15000 });
  await p.waitForTimeout(350);
}
const khongTran = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const chu = (p, sel) => p.$eval(sel, (e) => e.innerText.replace(/\s+/g, ' ').trim()).catch(() => '');
const TN = (i, dap) => ({ loai: 'TN', noiDung: `Câu thử số ${i}: chọn phương án ${dap}.`, A: 'a' + i, B: 'b' + i, C: 'c' + i, D: 'd' + i, dapAn: dap });
const ngay = (ms) => new Date(Date.now() + 7 * 3600000 + ms).toISOString().slice(0, 16); // giờ Việt Nam, "yyyy-mm-ddThh:mm"
const DAY = 864e5;
const taoDe = async (base, tok, tieuDe, ketThuc, them) => (await api(base, 'adminSaveExam', { token: tok, exam: Object.assign({ tieuDe, lop: '', thoiGian: 15, trangThai: 'MO', soLanLam: 1, xemDapAn: 'NGAY', ketThuc: ketThuc || '' }, them), questions: [TN(1, 'A'), TN(2, 'B'), TN(3, 'C'), TN(4, 'D')] })).id;
async function nopApi(base, h, examId, answers) {
  const token = (await api(base, 'loginPin', { studentId: h.id, pin: h.pin })).token;
  const s = await api(base, 'startExam', { token, examId });
  return api(base, 'submitExam', { token, attemptToken: s.attemptToken, answers: answers || {} });
}

const CAM = [/pool/i, /\bchip\b/i, /lên màu/i, /điểm gốc/i, /(^|[\s.,(])Bạn (đã|chưa|đang|hãy|cần|có|được|làm|sẽ)/, /\bbạn (hãy|có thể|vui lòng)/i];
const MAN = ['#/', '#/luyen-tap', '#/so-tay', '#/nhom', '#/lich-su', '#/thong-ke', '#/bang-xep-hang', '#/thanh-tich', '#/thanh-tich/nhiem-vu', '#/thanh-tich/chuoi', '#/thanh-tich/huy-hieu', '#/thanh-tich/thu-thach'];

async function mayMoi(browser) {
  console.log('\n== Máy chủ mới ==');
  const srv = await moMayChu(PORT, { HS_MAU: '8', SETTINGS_JSON: JSON.stringify({ CHO_THANH_TICH: 'CO' }) });
  try {
    const B = srv.base, tok = (await api(B, 'loginAdminPassword', { password: srv.pw })).token;
    const hs = (await (await fetch(B + '/__hs')).json()).filter((x) => x.pin !== '?' && x.lop === '12A1');
    const moi = await api(B, 'adminSaveStudent', { token: tok, student: { hoTen: 'Em Mới Tinh', lop: '12A1', ngaySinh: '05/03/2008' } });
    const A = { id: 'HS0001', lop: '12A1', pin: '0101' }, M = { id: moi.id, lop: '12A1', pin: '0503' };
    // đề không hạn, đề còn xa, đề đóng sớm nhất: tạo cố ý lộn thứ tự
    const xa = await taoDe(B, tok, 'Đề còn năm ngày', ngay(5 * DAY + 3600000));
    const gan = await taoDe(B, tok, 'Đề đóng sớm nhất', ngay(DAY));
    await nopApi(B, hs[1], gan, { 1: 'A' });

    // ---------- TC-20.1, 20.2: trang chủ 390×844 ----------
    const p = await trang(browser, 390, 844);
    await vao(p, B, A);
    const nut = await p.$eval('#homeMain .btn-primary', (b) => { const r = b.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), chu: b.textContent.trim() }; });
    check('TC-20.1 nút chính "Bắt đầu làm bài" trọn trong màn đầu, đỉnh ≤ 300 px', nut.chu === 'Bắt đầu làm bài' && nut.top <= 300 && nut.bottom <= 844, JSON.stringify(nut));
    const chinh = await p.$$eval('.btn-primary', (b) => b.filter((x) => x.offsetParent && x.getBoundingClientRect().top < 844).map((x) => x.textContent.trim()));
    check('TC-20.1 đúng một nút chính trong màn đầu', chinh.length === 1, chinh.join(' | '));
    const soTu = (await chu(p, 'main')).split(' ').filter((w) => /[\p{L}\d]/u.test(w)).length;
    check('TC-20.1 trang chủ không quá 130 từ (3 đề đang mở)', soTu <= 130, soTu + ' từ');
    check('TC-20.2 ô chính là đề chưa làm đóng sớm nhất, có hạn và số bạn khác đã làm', /Đề đóng sớm nhất/.test(await chu(p, '#homeMain')) && /Đóng lúc/.test(await chu(p, '#homeMain')) && /1 bạn khác đã làm/.test(await chu(p, '#homeMain')), await chu(p, '#homeMain'));
    const hangDe = await p.$$eval('#homeDe .exam-row', (e) => e.map((x) => x.innerText.replace(/\s+/g, ' ')));
    check('TC-20.2 các đề khác: có hạn đứng trước, không hạn đứng sau, không lặp đề chính', hangDe.length === 2 && /Đề còn năm ngày/.test(hangDe[0]) && /Còn 5 ngày/.test(hangDe[0]) && /Đề mẫu/.test(hangDe[1]), hangDe.join(' | '));
    check('TC-20.1 trang chủ không tràn ngang', await khongTran(p));
    await shot(p, '01-trang-chu-390');

    // ---------- TC-20.3: menu, nút tên ----------
    await p.click('#navToggle');
    const muc = await p.$$eval('#nav a', (a) => a.filter((x) => x.offsetParent).map((x) => x.textContent.trim()));
    check('TC-20.3 menu đúng 5 mục', muc.join() === 'Trang chủ,Luyện tập,Sổ tay,Nhóm,Kết quả', muc.join());
    await p.keyboard.press('Escape');
    await p.click('#btnUser');
    check('TC-20.3 nút tên mở khung có họ tên, lớp, Đổi PIN, Đăng xuất', /Học Sinh Mẫu/.test(await chu(p, '#userMenu')) && /12A1/.test(await chu(p, '#userMenu')) && await p.isVisible('#btnPin') && await p.isVisible('#btnLogout'), await chu(p, '#userMenu'));
    await shot(p, '02-khung-ten');
    await p.mouse.click(4, 400);
    check('TC-20.3 bấm ra ngoài thì khung đóng', !(await p.isVisible('#userMenu')));
    await p.focus('#btnUser'); await p.keyboard.press('Enter');
    const mo = await p.isVisible('#userMenu');
    await p.keyboard.press('Tab');
    const f1 = await p.evaluate(() => (document.activeElement.closest('#userMenu') ? document.activeElement.id : ''));
    await p.keyboard.press('Escape');
    check('TC-20.3 bàn phím: Enter mở, Tab vào trong khung, Esc đóng và trả con trỏ về nút tên', mo && !!f1 && !(await p.isVisible('#userMenu')) && await p.evaluate(() => document.activeElement.id === 'btnUser'), JSON.stringify({ mo, f1 }));

    // ---------- TC-20.7: vào đề ----------
    await p.click('#homeMain a.btn-primary');
    await p.waitForSelector('#btnStart');
    check('TC-20.7 vào đề: nút Bắt đầu bấm được ngay, hai dòng lưu ý, không ô tích', !(await p.isDisabled('#btnStart')) && (await p.$$('#luuY li')).length === 2 && !(await p.$('main input[type=checkbox]')));
    check('TC-20.7 phần còn lại nằm trong "Hướng dẫn" đang gập', await p.$eval('#huongDan', (d) => !d.open));
    await p.click('[data-goal="8"]');
    await p.click('#btnStart'); await p.waitForSelector('.timer');
    // TC-20.2 nhánh đang làm dở
    await toi(p, B, '#/', '#homeMain');
    check('TC-20.2 đang làm dở: ô chính là "Tiếp tục làm bài", vẫn một nút chính', await p.$eval('#homeMain', (e) => e.dataset.loai) === 'do-dang' && /Tiếp tục làm bài/.test(await chu(p, '#homeMain')) && (await p.$$('main .btn-primary')).length === 1);
    await p.click('#homeMain a.btn-primary'); await p.waitForSelector('.timer');
    await (await p.$$('.q'))[0].$('[data-opt="B"]').then((b) => b.click());
    await p.click('#btnSubmit'); await p.click('[data-close="ok"]'); await p.waitForSelector('.score-ring');
    await toi(p, B, '#/', '#homeMain');
    check('TC-20.2 nộp xong: ô chính chuyển sang đề kế tiếp', /Đề còn năm ngày/.test(await chu(p, '#homeMain')), await chu(p, '#homeMain'));
    check('Trang chủ có lối xem bài đã làm', !!(await p.$('.xem-them a[href="#/lich-su"]')));

    // ---------- TC-20.4, 20.9: Luyện tập, Sửa câu sai ----------
    await toi(p, B, '#/luyen-tap', '#ptBuilder');
    const khoi = await p.evaluate(() => ['ptSuaCard', 'ptNhanhCard', 'ptBuilder'].map((i) => Math.round(document.getElementById(i).getBoundingClientRect().top)));
    check('TC-20.4 ba khối đúng thứ tự, Tự tạo đề đang gập', khoi[0] < khoi[1] && khoi[1] < khoi[2] && await p.$eval('#ptBuilder', (d) => !d.open), khoi.join());
    await shot(p, '03-luyen-tap');
    await p.click('#ptBuilder > summary'); await p.check('.pt-ch >> nth=0');
    await p.click('#ptStart'); await p.waitForSelector('#ptGoalSkip'); await p.click('#ptGoalSkip'); await p.waitForSelector('.timer');
    check('TC-20.4 tự tạo đề chạy được', (await p.$$('.q')).length > 0);
    await p.click('#btnSubmit'); await p.click('[data-close="ok"]'); await p.waitForSelector('.score-ring'); // bỏ trống cả bài → có câu sai
    await toi(p, B, '#/', '#homeSuaSo');
    await p.waitForFunction(() => document.getElementById('homeSua').dataset.suacau, null, { timeout: 8000 }).catch(() => {});
    check('TC-20.9 trang chủ ghi số câu sửa được ngay', /^\d+ câu làm được ngay$/.test(await chu(p, '#homeSuaSo')), await chu(p, '#homeSuaSo'));
    // bản lưu cũ hơn 10 phút: trang chủ hỏi lại máy chủ, không giữ con số cũ
    await p.evaluate(() => { const k = Object.keys(localStorage).concat(Object.keys(sessionStorage)).find((x) => /^ld_c_.*_notebook$/.test(x)); const st = localStorage.getItem(k) ? localStorage : sessionStorage; const v = JSON.parse(st.getItem(k)); v.t -= 36e5; v.d.suaCau = { san: 0, cho: 0, mai: 3, tuongTu: false }; st.setItem(k, JSON.stringify(v)); location.hash = '#/bang-xep-hang'; });
    await p.waitForTimeout(200); await p.evaluate(() => { location.hash = '#/'; }); await p.waitForSelector('#homeSuaSo');
    check('TC-20.9 số câu lưu từ hôm trước được cập nhật lại', await p.waitForFunction(() => /làm được ngay/.test(document.getElementById('homeSuaSo').textContent), null, { timeout: 8000 }).then(() => true, () => false), await chu(p, '#homeSuaSo'));
    await toi(p, B, '#/luyen-tap', '#ptQuick'); p.gui.length = 0;
    await p.click('#ptQuick'); await p.waitForSelector('#ptGoalSkip');
    await p.goBack(); await p.waitForTimeout(300);
    check('Bấm Back khi hộp mục tiêu đang mở: hộp đóng theo, không đè lên màn khác', !(await p.$('.overlay')) && !p.gui.some((x) => x.action === 'practiceStart'));
    await toi(p, B, '#/', '#homeSuaSo'); await p.waitForFunction(() => document.getElementById('homeSua').dataset.suacau);
    p.gui.length = 0;
    await p.dblclick('#homeSua'); await p.waitForSelector('.timer');
    check('Câu hỏi 1: Sửa câu sai vào làm ngay, không hỏi mục tiêu điểm', !(await p.$('#ptGoal')) && !('mucTieu' in (p.gui.find((x) => x.action === 'practiceStart') || {})));
    const g1 = p.gui.find((x) => x.action === 'practiceStart') || {};
    check('TC-20.9 bấm Sửa câu sai ở trang chủ là vào làm luôn: 5 câu, 7 phút', g1.kieu === 'KHAC_PHUC' && g1.mau === 'SUA_CAU' && p.gui.filter((x) => x.action === 'practiceStart').length === 1 && (await p.$$('.q')).length === 5 && /^(7:00|07:00|0?6:5\d)$/.test(await chu(p, '#timer')), JSON.stringify([g1.kieu, g1.mau, await chu(p, '#timer')]));
    await p.click('#btnSubmit'); await p.click('[data-close="ok"]'); await p.waitForSelector('.score-ring');

    // ---------- TC-20.5: Kết quả ----------
    await toi(p, B, '#/lich-su', '#kqDs .kq-row');
    const tab = await p.$$eval('#kqTab a', (a) => a.map((x) => x.textContent.trim()));
    check('TC-20.5 ba tab Bài đã làm, Tiến bộ, Xếp hạng', tab.join() === 'Bài đã làm,Tiến bộ,Xếp hạng', tab.join());
    const kq = await p.$$eval('#kqDs .kq-row', (e) => e.map((x) => (x.dataset.luyen ? 'L' : 'T')).join(''));
    check('TC-20.5 đề thi và bài luyện chung một danh sách, mới nhất trước', kq === 'LLT' || /^L+T/.test(kq), kq);
    await shot(p, '04-ket-qua');
    await p.click('#kqDs .kq-row:last-child');
    await p.waitForSelector('.score-ring');
    check('TC-20.5 bấm cả hàng mở đúng bài', /ket-qua/.test(p.url()));
    if (await (async () => { await toi(p, B, '#/lich-su', '#kqDs'); return p.waitForSelector('#kqOn', { timeout: 4000 }).catch(() => null); })()) {
      await p.click('#kqOn'); await p.waitForSelector('#ptGoalSkip');
      check('TC-20.5 "Ôn chương này" vào thẳng bài làm', true);
      await p.click('[data-close=""]').catch(() => p.keyboard.press('Escape'));
    }

    // ---------- TC-20.2: hết đề, tắt luyện tập ----------
    await nopApi(B, A, xa, { 1: 'A' }); await nopApi(B, A, 'DEMAU', { 1: 'A' });
    await toi(p, B, '#/', '#homeMain');
    check('TC-20.2 đã làm hết đề: ô chính là Đề nhanh, cạnh đó là Tự tạo đề và Sửa câu sai', await p.$eval('#homeMain', (e) => e.dataset.loai) === 'nhanh' && !!(await p.$('#homeTuTao')) && !!(await p.$('#homeSua')));
    await p.click('#homeMain .btn-primary');
    await p.waitForSelector('#ptQuickBai');
    check('TC-20.2 "Làm đề nhanh" mở đúng khối, con trỏ ở ô chọn bài', await p.waitForFunction(() => document.activeElement.id === 'ptQuickBai', null, { timeout: 3000 }).then(() => true, () => false));

    // ---------- TC-20.6: em chưa làm gì ----------
    const q = await trang(browser, 390, 844);
    await vao(q, B, M);
    for (const h of ['#/lich-su', '#/thong-ke', '#/thanh-tich/chuoi', '#/thanh-tich/thu-thach', '#/so-tay']) {
      await toi(q, B, h);
      const nutLam = await q.$('main a[data-lamde], #nbEmpty a.btn-primary');
      const href = nutLam && await nutLam.getAttribute('href');
      if (nutLam) await nutLam.click();
      const den = nutLam && await q.waitForSelector('#btnStart, #ptQuick', { timeout: 8000 }).catch(() => null);
      check(`TC-20.6 ${h} chưa có gì: có nút, bấm tới chỗ làm đề`, !!den, String(href));
    }
    // rời màn vào đề khi còn đang tải: không được vẽ đè lên trang chủ
    await toi(q, B, '#/', '#homeMain');
    await q.route(/\/exec$/, async (r) => { if (/listExams/.test(r.request().postData() || '')) await new Promise((x) => setTimeout(x, 900)); r.continue().catch(() => {}); });
    await q.click('#homeMain .btn-primary'); await q.waitForSelector('main .loading');
    await q.evaluate(() => { location.hash = '#/'; }); await q.waitForSelector('#homeMain'); await q.waitForTimeout(1500);
    check('Rời màn vào đề lúc đang tải: trang chủ giữ nguyên', !!(await q.$('#homeMain')) && !(await q.$('#btnStart')));
    await q.unroute(/\/exec$/);
    // đang dở (hoặc hết giờ chưa nộp) bài này thì không mở được bài khác: mở là mất bài cũ
    await toi(q, B, '#/', '#homeMain'); await q.click('#homeMain .btn-primary'); await q.waitForSelector('#btnStart'); await q.fill('#goal', '7'); await q.click('#btnStart'); await q.waitForSelector('.timer');
    await q.click('.opt >> nth=0'); const doBai = await q.evaluate(() => JSON.parse(localStorage.getItem('ld_attempt')).exam.id);
    await toi(q, B, '#/', '#homeMain'); check('Đang dở: đề đó không lặp lại ở danh sách', !(await q.$(`.exam-row[href$="${doBai}"]`)));
    q.gui.length = 0; await q.click('#homeDe .exam-row >> nth=0'); await q.waitForSelector('#deVuong');
    check('Đang dở bài này, mở đề khác: báo và cho quay lại, không có nút Bắt đầu', !(await q.$('#btnStart')) && !q.gui.some((x) => x.action === 'startExam') && (await chu(q, '.vao-de .btn-primary')) === 'Tiếp tục bài đang dở');
    await shot(q, '09-dang-do-mo-de-khac');
    await q.evaluate(() => { const a = JSON.parse(localStorage.getItem('ld_attempt')); a.endAt = Date.now() - 6e5; localStorage.setItem('ld_attempt', JSON.stringify(a)); });
    await toi(q, B, '#/', '#homeMain'); await shot(q, '10-het-gio-chua-nop');
    check('Hết giờ khi tắt trang: trang chủ báo đã hết giờ, mời nộp', /Đã hết giờ/.test(await chu(q, '#homeMain')) && (await chu(q, '#homeMain .btn-primary')) === 'Nộp bài và xem kết quả');
    await q.click('#homeMain .btn-primary'); await q.waitForSelector('.score-ring');
    check('Bấm là nộp phần đã làm, ra kết quả', q.gui.some((x) => x.action === 'submitExam' && Object.keys(x.answers).length === 1) && !(await q.evaluate(() => localStorage.getItem('ld_attempt'))));
    // giờ đóng thầy gõ tay dạng dd/MM/yyyy HH:mm
    const [n1, g9] = ngay(9 * 3600000).split('T'); const deTay = await taoDe(B, tok, 'Đề gõ giờ tay', n1.split('-').reverse().join('/') + ' ' + g9);
    await toi(q, B, '#/', '#homeMain'); check('Giờ đóng gõ tay dd/MM/yyyy: vẫn là đề đóng sớm nhất, có ghi hạn', /Đề gõ giờ tay/.test(await chu(q, '#homeMain')) && /Đóng lúc/.test(await chu(q, '#homeMain')), await chu(q, '#homeMain'));
    await nopApi(B, A, deTay, {}); // em chính làm luôn, để các bước sau không còn đề mới
    await toi(q, B, '#/luyen-tap', '#ptSuaCard');
    check('TC-20.9 chưa có câu sai: không có nút Sửa, có lời chỉ sang đề nhanh', !(await q.$('#ptSua')) && /đề nhanh/.test(await chu(q, '#ptSuaMo')), await chu(q, '#ptSuaMo'));

    // ---------- TC-20.8, 20.5: mọi màn, câu chữ và bề ngang ----------
    const r = await trang(browser, 360, 740, true);
    await vao(r, B, A);
    const xau = [], tran = [], cao = [], nhan = [];
    for (const h of MAN) {
      await toi(r, B, h);
      const t = await chu(r, 'main') + ' ' + await chu(r, 'header');
      CAM.forEach((re) => { const m = re.exec(t); if (m) xau.push(h + ': "' + t.slice(Math.max(0, m.index - 20), m.index + 30) + '"'); });
      if (!(await khongTran(r))) tran.push(h);
      const dau = await r.$eval('.topbar', (e) => e.getBoundingClientRect().height);
      if (dau > 64) cao.push(h + ' ' + dau);
      if (!/Menu/.test(await chu(r, '#navToggle'))) nhan.push(h);
    }
    check('TC-20.8 không còn chữ cấm trên 12 màn học sinh', !xau.length, xau.join(' | '));
    check('TC-20.5 không màn nào kéo ngang ở 360 px', !tran.length, tran.join());
    check('TC-20.3 đầu trang ≤ 64 px ở 360 px', !cao.length, cao.join());
    check('TC-20.3 nút luôn ghi "Menu"', !nhan.length, nhan.join());
    await toi(r, B, '#/', '#homeMain'); await shot(r, '05-trang-chu-360-toi');
    const pc = await trang(browser, 1280, 800);
    await vao(pc, B, A);
    check('1280: menu hiện thẳng 5 mục, không tràn', (await pc.$$eval('#nav a', (a) => a.filter((x) => x.offsetParent).length)) === 5 && !(await pc.isVisible('#navToggle')) && await khongTran(pc));
    await shot(pc, '06-trang-chu-1280');
    // tắt luyện tập và thành tích
    await api(B, 'adminSaveSettings', { token: tok, settings: { CHO_LUYEN_TAP: 'KHONG', CHO_THANH_TICH: 'KHONG' } });
    await pc.evaluate(() => localStorage.removeItem('ld_pub')); await toi(pc, B, '#/', '#homeMain'); await toi(pc, B, '#/', '#homeMain');
    check('TC-20.2 tắt luyện tập, hết đề: chỉ báo, không có nút Đề nhanh / Sửa câu sai / Nhóm', await pc.$eval('#homeMain', (e) => e.dataset.loai) === 'trong' && !(await pc.$('#homeSua, #homePractice, #homeTuTao, #gmHome, #nhHome')) && !(await pc.isVisible('#navGroup')));
    await moTaiKhoan(pc); await pc.click('#btnLogout'); await pc.click('[data-close="ok"]');
    check('TC-20.3 Đăng xuất từ nút tên', !!(await pc.waitForSelector('#btnLogin', { timeout: 8000 })));
  } finally { srv.proc.kill(); }
}

async function may1204(browser) {
  console.log('\n== Máy chủ 1.20.4 (đang chạy thật) ==');
  const srv = await moMayChu(PORT_OLD, { SERVER_COMPAT: '1.20.4', COMPAT_BANK: '1', SETTINGS_JSON: JSON.stringify({ CHO_THANH_TICH: 'CO', CHO_LUYEN_TAP: 'CO' }) });
  try {
    const B = srv.base, tok = (await api(B, 'loginAdminPassword', { password: srv.pw })).token;
    let cur; do { const r = await api(B, 'adminPracticeSync', { token: tok, filter: {}, mode: 'them', cursor: cur }); cur = r.tiepTuc; } while (cur != null);
    const A = { id: 'HS0001', lop: '12A1', pin: '0101' };
    const p = await trang(browser, 390, 844);
    await vao(p, B, A);
    check('[1.20.4] trang chủ mới chạy được, một nút chính', /Bắt đầu làm bài/.test(await chu(p, '#homeMain')) && (await p.$$('main .btn-primary')).length === 1);
    const st = (await api(B, 'loginPin', { studentId: A.id, pin: A.pin })).token;
    const meta = await api(B, 'practiceMeta', { token: st });
    check('[1.20.4] máy chủ thật sự là bản cũ (không có suaCau)', !('suaCau' in meta));
    const s = await api(B, 'practiceStart', { token: st, kieu: 'TU_TAO', bai: [meta.cay[0].bai], so: { TN: 5 }, phut: 5 });
    await api(B, 'submitExam', { token: st, attemptToken: s.attemptToken, answers: {} });
    // sai cả đề đang mở: các câu này chưa sửa được, không được tính vào "làm được ngay"
    const mo = await taoDe(B, tok, 'Đề đang mở', ngay(DAY)); await nopApi(B, A, mo, {});
    const soSua = (await api(B, 'practiceMeta', { token: st })).soCauSai;
    await toi(p, B, '#/', '#homeSuaSo'); await p.waitForTimeout(600);
    check('[1.20.4] ô Sửa câu sai ghi đúng số câu Luyện tập cho sửa, bấm sang trang Luyện tập', soSua > 0 && (await chu(p, '#homeSuaSo')) === soSua + ' câu làm được ngay' && !(await p.$('#homeSua[data-suacau]')), await chu(p, '#homeSuaSo'));
    await p.click('#homeSua'); await p.waitForSelector('#ptSua');
    p.gui.length = 0;
    await p.click('#ptSua'); await p.waitForSelector('.timer');
    const g = p.gui.find((x) => x.action === 'practiceStart') || {};
    check('[1.20.4] nút Sửa câu gọi đúng kiểu máy chủ cũ hiểu (CAU_SAI)', g.kieu === 'CAU_SAI' && (await p.$$('.q')).length === s.questions.length, JSON.stringify(g.kieu));
    await p.click('#btnSubmit'); await p.click('[data-close="ok"]'); await p.waitForSelector('.score-ring');
    await toi(p, B, '#/so-tay', '#nbSplit'); p.gui.length = 0;
    const nb = await p.$('[data-nbstart="ON_NHANH"]');
    check('[1.20.4] Sổ tay: một nút, dùng mẫu cũ ON_NHANH', !!nb && !(await p.$('[data-nbstart="SUA_CAU"], [data-nbstart="MUOI_CAU"]')));
    if (nb) { await nb.click(); await p.waitForSelector('.timer'); check('[1.20.4] bấm vào làm được', (await p.$$('.q')).length === 5); await p.click('#btnSubmit'); await p.click('[data-close="ok"]'); await p.waitForSelector('.score-ring'); }
    const loi = [];
    for (const h of MAN) { await toi(p, B, h); if (!(await khongTran(p)) || (await chu(p, 'main')).length < 20 || await p.$('.toast.err')) loi.push(h); }
    check('[1.20.4] 12 màn đều mở được, không lỗi, không tràn ngang', !loi.length, loi.join());
    await toi(p, B, '#/', '#homeMain'); await shot(p, '07-may-chu-1204');
  } finally { srv.proc.kill(); }
}

(async () => {
  const browser = await chromium.launch();
  const kq = await Promise.allSettled([mayMoi(browser), may1204(browser)]);
  kq.forEach((k) => { if (k.status === 'rejected') errors.push('kịch bản dừng giữa chừng: ' + (k.reason.stack || k.reason).slice(0, 600)); });
  await browser.close();
  check('Không lỗi JS', !errors.some((e) => /^(pageerror|console)/.test(e)));
  console.log(errors.length ? '\nKHÔNG ĐẠT (' + errors.length + '):\n- ' + errors.join('\n- ') : `\nPHA 20 E2E ĐẠT — ${n} kiểm tra`);
  process.exit(errors.length ? 1 : 0);
})();
