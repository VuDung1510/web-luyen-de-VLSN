// Pha 20 mục E — Để sau, Sổ tay trước XP, hộp biệt danh không tự bật (docs/spec/pha-20-don-giao-dien.md, TC-20.15 → 20.17).
//   node tests/pha20e.e2e.js [thư mục ảnh]        tự bật dev-server ở PORT, PORT_OLD (mặc định 8854, 8855)
// Hai máy chủ: bản mới và 1.20.4 (bản đang chạy thật). PIN là PIN giả của dev-server.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = +process.env.PORT || 8854, PORT_OLD = +process.env.PORT_OLD || PORT + 1;
const SHOTS = process.argv[2] || process.env.SHOTS || path.join(require('os').tmpdir(), 'pha20e-e2e');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
let n = 0;
const check = (ten, dat, tin) => { n++; if (!dat) errors.push(ten + (tin ? ': ' + tin : '')); console.log(`${dat ? '✓' : '✗'} ${ten}${dat || !tin ? '' : ' — ' + tin}`); };
const shot = (p, ten, full) => p.screenshot({ path: path.join(SHOTS, ten + '.png'), fullPage: !!full });
const chu = (p, sel) => p.$eval(sel, (e) => e.innerText.replace(/\s+/g, ' ').trim()).catch(() => '');
const khongTran = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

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
}
async function toi(p, base, hash, sel) {
  await p.evaluate(() => App.clearCache());
  await p.goto(base + '/' + hash);
  await p.reload();
  await p.waitForSelector(sel, { timeout: 15000 });
  await p.waitForFunction(() => !document.querySelector('main .skeleton, main .spinner'), null, { timeout: 15000 });
  await p.waitForTimeout(500);
}
const cau = () => Array.from({ length: 12 }, (_, i) => ({ loai: 'TN', chuDe: 'Nhiệt học', mucDo: 'TH', noiDung: `Câu thử số ${i + 1}: chọn phương án đúng.`, A: 'một', B: 'hai', C: 'ba', D: 'bốn', dapAn: 'A', loiGiai: 'Vì định luật.' }));
const coBai = (p) => p.evaluate(() => !!App.store.get('ld_attempt', null));
async function nop(base, h, examId, dung) {
  const token = (await api(base, 'loginPin', { studentId: h.id, pin: h.pin })).token;
  const s = await api(base, 'startExam', { token, examId, mucTieu: 8 });
  await fetch(base + '/__tua?ms=600000');
  const answers = {}; for (let i = 1; i <= 12; i++) answers[i] = i <= dung ? 'A' : 'B';
  return api(base, 'submitExam', { token, attemptToken: s.attemptToken, answers });
}
async function vaoSua(p, base) {
  await toi(p, base, '#/luyen-tap', '#ptSua');
  await p.click('#ptSua');
  await p.waitForSelector('#examWrap .q');
}

async function chay(browser, ten, port, env) {
  const srv = await moMayChu(port, Object.assign({ SETTINGS_JSON: JSON.stringify({ CHO_THANH_TICH: 'CO', CHO_LUYEN_TAP: 'CO', HIEN_BANG_XEP_HANG: 'CO' }) }, env));
  const ck = (t, d, tin) => check(`[${ten}] ${t}`, d, tin);
  try {
    const B = srv.base, tok = (await api(B, 'loginAdminPassword', { password: srv.pw })).token;
    const A = { id: 'HS0001', lop: '12A1', pin: '0101' };
    const taoDe = async (them) => (await api(B, 'adminSaveExam', { token: tok, exam: Object.assign({ lop: '', thoiGian: 15, trangThai: 'MO', soLanLam: 9, hienLoiGiai: 'NGAY', ketThuc: '' }, them), questions: cau() })).id;
    const td = await taoDe({ tieuDe: 'Đề thi đua', loaiDe: 'THI_DUA' }), lt = await taoDe({ tieuDe: 'Đề luyện tập', loaiDe: 'LUYEN_TAP' });
    const r = await nop(B, A, td, 5);
    await nop(B, A, lt, 6);
    // làm sai một đề luyện từ kho: có câu cho nút Sửa câu sai
    if (env.SERVER_COMPAT) { let cur; do { const k = await api(B, 'adminPracticeSync', { token: tok, filter: {}, mode: 'them', cursor: cur }); cur = k.tiepTuc; } while (cur != null); }
    const tk0 = (await api(B, 'loginPin', { studentId: A.id, pin: A.pin })).token, meta = await api(B, 'practiceMeta', { token: tk0 });
    const s0 = await api(B, 'practiceStart', { token: tk0, kieu: 'TU_TAO', bai: meta.cay.map((x) => x.bai), so: { TN: 6 }, phut: 5 });
    await api(B, 'submitExam', { token: tk0, attemptToken: s0.attemptToken, answers: {} });
    const p = await trang(browser, 390, 844);
    await vao(p, B, A);

    // ---------- TC-20.17: hộp biệt danh ----------
    for (const [t, h] of [['Thi đua', '#/bang-xep-hang/' + encodeURIComponent(td)], ['Luyện tập', '#/bang-xep-hang/' + encodeURIComponent(lt)], ['XP tuần', '#/bang-xep-hang/xp-tuan']]) {
      await toi(p, B, h, '#xhMe');
      await p.waitForTimeout(900);
      ck(`TC-20.17 bảng ${t}: không hộp nào tự bật, có link Đổi biệt danh, không tràn ngang`, !(await p.$('#ldBdDlg')) && /Đổi biệt danh/.test(await chu(p, '#xhMe')) && await khongTran(p), await chu(p, '#xhMe'));
    }
    await shot(p, ten + '-e3-xp-tuan');
    await p.click('#xhDoiBd'); await p.waitForSelector('#ldBdDlg');
    const moi = await p.$$eval('#ldBdDlg [data-ldten]', (b) => b[1].dataset.ldten);
    await p.click('#ldBdDlg [data-ldten] >> nth=1'); await p.click('#ldBdOk');
    await p.waitForSelector('#ldBdDlg', { state: 'detached' });
    const tkA = (await api(B, 'loginPin', { studentId: A.id, pin: A.pin })).token;
    const bd = await api(B, 'bietDanhCuaEm', { token: tkA });
    ck('TC-20.17 bấm link: hộp mở, chọn tên khác lưu được, vẫn ở bảng XP tuần', bd.ten === moi && bd.daChon === true && !!(await p.$('#xhPham')), JSON.stringify([bd.ten, moi]));

    // ---------- TC-20.16: Sổ tay trước XP ----------
    await p.goto(B + '/#/luyen-tap'); await p.waitForTimeout(300);
    await p.evaluate((v) => { App.store.set('ld_lastResult', v); location.hash = '#/ket-qua/' + encodeURIComponent(v.id); }, r);
    await p.waitForSelector('#nbResult'); await p.waitForTimeout(500);
    const y = await p.evaluate(() => ['.score-ring', '#nbResult', '.goal-card', '#gmXp', '.part-cards'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top + scrollY)));
    ck('TC-20.16 điểm → Sổ tay → mục tiêu → XP → từng phần', y.every((v, i) => !i || v > y[i - 1]), y.join());
    ck('TC-20.16 khung Sổ tay bắt đầu ngay trong màn đầu', y[1] < 844, y[1] + ' px');
    await shot(p, ten + '-e2-ket-qua');

    // ---------- TC-20.15: Để sau ----------
    await vaoSua(p, B);
    const nut = await p.$eval('#boBaiNut', (b) => { const k = b.getBoundingClientRect(); return { cao: Math.round(k.height), day: Math.round(k.bottom), tren: k.bottom <= document.querySelector('.q').getBoundingClientRect().top + 1 }; }).catch(() => null);
    ck('TC-20.15 Sửa câu sai: có nút "Để sau" trên câu 1, cao từ 44 px, không tràn ngang', !!nut && nut.cao >= 44 && nut.tren && await khongTran(p), JSON.stringify(nut));
    await shot(p, ten + '-e1-de-sau');
    await p.click('#boBaiNut'); await p.waitForSelector('#homeMain');
    ck('TC-20.15 bấm: về trang chủ, không còn bài dở, thanh đầu trang hiện lại', !(await coBai(p)) && (await p.getAttribute('#homeMain', 'data-loai')) !== 'do-dang' && await p.$eval('#topbar', (e) => !!e.offsetParent), await chu(p, '#homeMain'));
    await p.waitForTimeout(1200);
    ck('TC-20.15 đồng hồ bài cũ đã dừng, không tự nộp', !(await coBai(p)) && /^#\/$|^$/.test(await p.evaluate(() => location.hash)));
    await toi(p, B, '#/lam-bai/' + encodeURIComponent(td), '#btnStart');
    ck('TC-20.15 mở được đề thi ngay, không bị chặn', !(await p.$('#deVuong')));
    await p.click('#btnStart'); await p.waitForSelector('#examWrap .q');
    ck('TC-20.15 đề thi: không có nút "Để sau"', !(await p.$('#boBai')));
    await p.evaluate(() => App.store.del('ld_attempt'));
    // trả lời rồi thì hết nút, câu đang chạm đứng yên
    await vaoSua(p, B);
    const c1 = () => p.$eval('.q', (e) => Math.round(e.getBoundingClientRect().top));
    const truoc = await c1();
    await p.click('.q [data-opt]');
    ck('TC-20.15 trả lời câu đầu: nút ẩn, câu hỏi không nhảy', !(await p.isVisible('#boBaiNut')) && (await c1()) === truoc, truoc + ' → ' + await c1());
    await p.click('.q [data-opt]'); // bỏ chọn
    ck('TC-20.15 bỏ chọn lại: bài trống nên nút hiện lại, câu hỏi không nhảy', await p.isVisible('#boBaiNut') && (await c1()) === truoc);
    await p.click('.q [data-opt]');
    await p.reload(); await p.waitForSelector('#examWrap .q');
    ck('TC-20.15 đã làm rồi tải lại: không có nút, bài còn nguyên', !(await p.$('#boBai')) && await coBai(p));
    // tải lại khi chưa làm: nút còn; đề chung và đề thi thử: không có
    await p.evaluate(() => { const a = App.store.get('ld_attempt'); delete a.times; a.answers = {}; App.store.set('ld_attempt', a); });
    await p.reload(); await p.waitForSelector('#examWrap .q');
    ck('TC-20.15 chưa làm mà tải lại: nút vẫn còn', await p.isVisible('#boBaiNut'));
    for (const [t, k] of [['đề chung của nhóm', { phong: 'P1' }], ['đề thi thử', { kieu: 'THI_THU' }]]) {
      await p.evaluate((o) => { const a = Object.assign(App.store.get('ld_attempt'), o); App.store.set('ld_attempt', a); }, k);
      await p.reload(); await p.waitForSelector('#examWrap .q');
      ck(`TC-20.15 ${t}: không có nút`, !(await p.$('#boBai')));
      await p.evaluate(() => { const a = App.store.get('ld_attempt'); delete a.phong; a.kieu = 'KHAC_PHUC'; App.store.set('ld_attempt', a); });
    }
    // thoát bằng Back khi chưa làm: ba chỗ báo bài dở đều có nút bỏ
    await p.evaluate(() => { const a = App.store.get('ld_attempt'); delete a.times; a.answers = {}; App.store.set('ld_attempt', a); });
    const giu = await p.evaluate(() => App.store.get('ld_attempt'));
    for (const [t, h, sel] of [['trang chủ', '#/', '#homeMain'], ['vào đề thi', '#/lam-bai/' + encodeURIComponent(td), '#deVuong'], ['Luyện tập', '#/luyen-tap', '#ptSuaCard']]) {
      await p.evaluate((a) => App.store.set('ld_attempt', a), giu);
      await toi(p, B, h, sel);
      const cao = await p.$eval('[data-bobai]', (b) => Math.round(b.getBoundingClientRect().height)).catch(() => 0);
      if (cao) await p.click('[data-bobai]');
      await p.waitForTimeout(700);
      ck(`TC-20.15 ${t}: "Bỏ bài đó" cao từ 44 px, bấm là hết bài dở, vẫn ở trang này`, cao >= 44 && !(await coBai(p)) && !(await p.$('[data-bobai], #deVuong')) && !!(await p.$(h === '#/' ? '#homeMain' : h === '#/luyen-tap' ? '#ptSua:not([disabled])' : '#btnStart')), cao + ' px');
    }
    await p.evaluate((a) => { a.answers = { 1: 'A' }; App.store.set('ld_attempt', a); }, giu);
    await toi(p, B, '#/lam-bai/' + encodeURIComponent(td), '#deVuong');
    ck('TC-20.15 bài dở đã trả lời: không có nút bỏ, vẫn nhắc nộp', !(await p.$('[data-bobai]')) && /Nộp bài đó xong/.test(await chu(p, '#deVuong')));
    await p.evaluate(() => App.store.del('ld_attempt'));
    // bấm bắt đầu ở cuối trang dài: vào bài thấy câu 1
    await toi(p, B, '#/luyen-tap', '#ptQuick');
    await p.evaluate(() => { document.body.style.paddingBottom = '2000px'; window.scrollTo(0, 500); });
    await p.evaluate(() => document.getElementById('ptSua').click());
    await p.waitForSelector('#examWrap .q'); await p.waitForTimeout(300);
    ck('Vào bài từ cuối trang: đứng ở đầu bài', (await p.evaluate(() => Math.round(scrollY))) === 0);
    await p.evaluate(() => App.store.del('ld_attempt'));
    // mạng chậm: khung Sổ tay về muộn, phần bên dưới gần như đứng yên
    for (const [w, caoMan] of [[390, 844], [1280, 800]]) {
      const m = await trang(browser, w, caoMan);
      await vao(m, B, A);
      await m.route('**/exec', async (route) => { if (/"notebookResult"/.test(route.request().postData() || '')) await new Promise((k) => setTimeout(k, 1800)); await route.continue(); });
      await m.goto(B + '/#/luyen-tap'); await m.waitForTimeout(300);
      await m.evaluate((v) => { App.store.set('ld_lastResult', v); location.hash = '#/ket-qua/' + encodeURIComponent(v.id); }, r);
      await m.waitForSelector('#nbCho'); await m.waitForTimeout(300);
      const y0 = await m.$eval('.goal-card', (e) => e.getBoundingClientRect().top);
      await m.waitForSelector('#nbResult'); await m.waitForTimeout(300);
      const lech = Math.round((await m.$eval('.goal-card', (e) => e.getBoundingClientRect().top)) - y0);
      ck(`TC-20.16 ${w} px, khung Sổ tay về muộn: khung mục tiêu lệch dưới 120 px`, Math.abs(lech) < 120 && !(await m.$('#nbCho')), lech + ' px');
      console.log('  (lệch ' + lech + ' px)');
      await m.unroute('**/exec');
      await m.route('**/exec', (route) => (/"notebookResult"/.test(route.request().postData() || '') ? route.abort() : route.continue()));
      await m.reload(); await m.waitForSelector('.score-ring'); await m.waitForFunction(() => !document.getElementById('nbCho'), null, { timeout: 20000 }).catch(() => {});
      ck(`TC-20.16 ${w} px, mất mạng: khung chờ tự mất`, !(await m.$('#nbCho')));
      await m.context().close();
    }
    const t = await trang(browser, 360, 740, true);
    await vao(t, B, A); await vaoSua(t, B);
    ck('TC-20.15 360 px nền tối: nút trong màn đầu, không tràn ngang', await khongTran(t) && await t.$eval('#boBaiNut', (b) => b.getBoundingClientRect().bottom < 740));
    await shot(t, ten + '-e1-360-toi');
  } finally { srv.proc.kill(); }
}

(async () => {
  const browser = await chromium.launch();
  const kq = await Promise.allSettled([chay(browser, 'moi', PORT, {}), chay(browser, '1.20.4', PORT_OLD, { SERVER_COMPAT: '1.20.4', COMPAT_BANK: '1' })]);
  kq.forEach((k) => { if (k.status === 'rejected') errors.push(String(k.reason && k.reason.stack || k.reason)); });
  await browser.close();
  if (errors.length) { console.log('\nCÓ LỖI:'); errors.forEach((e) => console.log(' - ' + e)); process.exit(1); }
  console.log(`\nPHA 20E E2E ĐẠT — ${n} kiểm tra`);
})();
