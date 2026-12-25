// Pha 20b — Bốn điểm thầy duyệt sau báo cáo Pha 20: kiểm thử giao diện (docs/spec/pha-20-don-giao-dien.md, mục D, TC-20.11 → 20.14).
//   node tests/pha20b.e2e.js [thư mục ảnh]        tự bật dev-server ở PORT, PORT_OLD (mặc định 8852, 8853)
// Đề 28 câu tự soạn; hai máy chủ: bản mới (cờ chuoiDung) và 1.20.4. PIN là PIN giả của dev-server.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = +process.env.PORT || 8852, PORT_OLD = +process.env.PORT_OLD || PORT + 1;
const SHOTS = process.argv[2] || process.env.SHOTS || path.join(require('os').tmpdir(), 'pha20b-e2e');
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
const DAP = 'ABCD';
const dapTN = (i) => DAP[i % 4];
/** 18 trắc nghiệm, 4 đúng/sai, 6 trả lời ngắn. */
const de28 = () => Array.from({ length: 28 }, (_, i) => (i < 18
  ? { loai: 'TN', chuDe: i % 2 ? 'Dao động cơ' : 'Sóng cơ', mucDo: 'TH', noiDung: `Câu thử số ${i + 1}. Một vật dao động điều hòa có biên độ ${i + 2} cm và chu kì ${i + 1} giây. Quãng đường vật đi trong một chu kì là bao nhiêu?`, A: 'a' + i, B: 'b' + i, C: 'c' + i, D: 'd' + i, dapAn: dapTN(i), loiGiai: 'Trong một chu kì vật đi bốn lần biên độ.' }
  : i < 22 ? { loai: 'DS', chuDe: 'Nhiệt học', mucDo: 'VD', noiDung: `Câu đúng sai số ${i + 1}.`, A: 'ý một', B: 'ý hai', C: 'ý ba', D: 'ý bốn', dapAn: 'DSDS', loiGiai: 'Xem định luật I.' }
    : { loai: 'TL', chuDe: 'Điện học', mucDo: 'VD', noiDung: `Câu trả lời ngắn số ${i + 1}.`, dapAn: String(i), loiGiai: 'Thay số.' }));
/** Bài làm đúng các câu 1..k (chỉ phần trắc nghiệm), còn lại sai. */
const baiLam = (k) => { const a = {}; for (let i = 0; i < 18; i++) a[i + 1] = i < k ? dapTN(i) : DAP[(i + 1) % 4]; for (let i = 18; i < 22; i++) a[i + 1] = 'SDSD'; for (let i = 22; i < 28; i++) a[i + 1] = '999'; return a; };
async function nop(base, h, examId, k) {
  const token = (await api(base, 'loginPin', { studentId: h.id, pin: h.pin })).token;
  const s = await api(base, 'startExam', { token, examId, mucTieu: 8 });
  await fetch(base + '/__tua?ms=' + 600000);
  return api(base, 'submitExam', { token, attemptToken: s.attemptToken, answers: baiLam(k) });
}
/** Ghi kết quả vừa nộp vào máy em rồi mở trang kết quả, như lúc vừa bấm Nộp bài. */
async function moKq(p, base, r) {
  await p.goto(base + '/#/luyen-tap'); await p.waitForTimeout(300);
  await p.evaluate((v) => { App.store.set('ld_lastResult', v); location.hash = '#/ket-qua/' + encodeURIComponent(v.id); }, r);
  await p.waitForSelector('.score-ring'); await p.waitForTimeout(900);
}
const man = (p) => p.evaluate(() => +(document.documentElement.scrollHeight / window.innerHeight).toFixed(1));
const cauHien = (p) => p.$$eval('#rvDetail .q', (q) => q.filter((x) => x.offsetParent).length);

async function mayMoi(browser) {
  console.log('\n== Máy chủ mới ==');
  const srv = await moMayChu(PORT, { HS_MAU: '4', SETTINGS_JSON: JSON.stringify({ CHO_THANH_TICH: 'CO', CHO_LUYEN_TAP: 'CO', HIEN_BANG_XEP_HANG: 'CO' }) });
  try {
    const B = srv.base, tok = (await api(B, 'loginAdminPassword', { password: srv.pw })).token;
    const A = { id: 'HS0001', lop: '12A1', pin: '0101' };
    const taoDe = async (them) => (await api(B, 'adminSaveExam', { token: tok, exam: Object.assign({ tieuDe: 'Đề 28 câu', lop: '', thoiGian: 15, trangThai: 'MO', soLanLam: 9, hienLoiGiai: 'NGAY', ketThuc: '' }, them), questions: de28() })).id;
    const de = await taoDe();
    const p = await trang(browser, 390, 844);
    await vao(p, B, A);

    // ---------- TC-20.14: sai hết thì chưa tính ngày học ----------
    const r0 = await nop(B, A, de, 0);
    await moKq(p, B, r0);
    check('TC-20.14 sai hết: trang kết quả nói rõ vì sao chưa tính ngày học', /chưa tính ngày học.*đúng ít nhất 1 câu/.test(await chu(p, '#gmXp')) && !r0.xp.chuoi, await chu(p, '#gmXp'));

    // ---------- TC-20.12: trang kết quả ----------
    const r = await nop(B, A, de, 10);
    check('TC-20.14 đúng 10 câu: tính ngày học', !!r.xp.chuoi && r.xp.chuoi.so === 1);
    await moKq(p, B, r);
    const nut = await p.$eval('[data-showwrong]', (b) => { const k = b.getBoundingClientRect(); return { chu: b.innerText.trim(), day: Math.round(k.bottom), cao: Math.round(k.height), duoiDiem: k.top >= document.querySelector('.score-ring').getBoundingClientRect().bottom - 1 }; });
    check('TC-20.12 nút chính "Xem lời giải 18 câu chưa đúng" ngay dưới điểm, trong màn đầu', /Xem lời giải 18 câu chưa đúng/.test(nut.chu) && nut.day <= 844 && nut.cao >= 44 && nut.duoiDiem, JSON.stringify(nut));
    check('TC-20.12 chỉ một nút "Xem lời giải…" và một nút chính trong màn đầu', (await p.$$('[data-showwrong]')).length === 1 && (await p.$$eval('.btn-primary', (b) => b.filter((x) => x.offsetParent && x.getBoundingClientRect().top < 844).length)) === 1);
    const dai = await man(p);
    check('TC-20.12 trang kết quả đề 28 câu không quá 6 màn (trước hơn 20)', dai <= 6, dai + ' màn');
    check('TC-20.12 chi tiết từng câu đang thu, phần nhận xét đang gập', (await cauHien(p)) === 0 && await p.$eval('#rvThem', (d) => !d.open));
    check('TC-20.12 không tràn ngang', await khongTran(p));
    await shot(p, '01-ket-qua-dau'); await shot(p, '02-ket-qua-ca-trang', true);
    console.log('  (dài ' + dai + ' màn)');
    // em sai vì sao: từng câu
    check('TC-20.12 "Em sai vì sao?" hiện một câu, ghi 1/18', (await p.$$('#nbResult .nb-why-item')).length === 1 && /1\/18/.test(await chu(p, '#nbWhyH')), await chu(p, '#nbWhyH'));
    await p.click('#nbResult [data-whyma="DOC_DE"]');
    check('TC-20.12 chọn lý do thì tự sang câu kế', /2\/18/.test(await chu(p, '#nbWhyH')));
    await p.click('#nbResult [data-why="truoc"]');
    check('TC-20.12 quay lại câu trước, lý do vừa chọn còn đó', (await p.$$('#nbResult [data-whyma="DOC_DE"][aria-pressed="true"]')).length === 1 && /1\/18/.test(await chu(p, '#nbWhyH')));
    for (let i = 0; i < 18; i++) await p.click('#nbResult [data-why="sau"]');
    check('TC-20.12 hết câu: màn chốt có nút Lưu', !(await p.$('#nbResult .nb-why-item')) && /Lưu \d+ câu/.test(await chu(p, '#nbWhySave')), await chu(p, '#nbResult'));
    await p.click('#nbWhySave'); await p.waitForSelector('#nbResult [data-why="open"]');
    const nb = await api(B, 'notebook', { token: (await api(B, 'loginPin', { studentId: A.id, pin: A.pin })).token });
    check('TC-20.12 lý do đã lưu vào Sổ tay', nb.items.some((x) => x.loi.ma === 'DOC_DE' && x.loi.nguon === 'HS'));
    // mở lời giải
    await p.click('[data-showwrong]'); await p.waitForTimeout(700);
    check('TC-20.12 bấm nút: hiện đúng 18 câu chưa đúng, có lời giải, trọng tâm ở tiêu đề', (await cauHien(p)) === 18 && /Lời giải/.test(await chu(p, '#rv-11')) && await p.evaluate(() => document.activeElement.closest('#rvDetail') !== null));
    await p.click('#rvDetail [data-rvfilter="all"]');
    check('TC-20.12 "Tất cả" hiện đủ 28 câu', (await cauHien(p)) === 28);
    await moKq(p, B, r);
    await p.click('[data-jump="15"]'); await p.waitForTimeout(900);
    check('TC-20.12 bấm "Câu 15" khi đang thu: mở và cuộn tới đúng câu', await p.$eval('#rv-15', (e) => { const k = e.getBoundingClientRect(); return !!e.offsetParent && k.top > -50 && k.top < 500; }));
    // bản in đủ nội dung
    await moKq(p, B, r);
    await p.emulateMedia({ media: 'print' }); await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    check('TC-20.12 bản in: đủ 28 câu, phần nhận xét mở sẵn', (await cauHien(p)) === 28 && await p.$eval('#rvThem', (d) => d.open));
    await p.emulateMedia({ media: 'screen' }); await p.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    check('TC-20.12 in xong thu lại như cũ', (await cauHien(p)) === 0 && await p.$eval('#rvThem', (d) => !d.open));
    // in sau khi đã bấm nút lời giải (đang lọc câu chưa đúng)
    await p.click('[data-showwrong]'); await p.emulateMedia({ media: 'print' });
    check('TC-20.12 bấm lời giải rồi in: bản in vẫn đủ 28 câu', (await cauHien(p)) === 28, (await cauHien(p)) + ' câu');
    await p.emulateMedia({ media: 'screen' });
    check('TC-20.12 trên màn hình vẫn đang lọc 18 câu', (await cauHien(p)) === 18);
    await p.click('[data-jump="15"]'); await p.waitForTimeout(700);
    check('TC-20.12 "Câu 15" giữ bộ lọc', (await cauHien(p)) === 18);
    // khung Sổ tay về muộn, em đã bấm xem lời giải trước đó: chỗ đang đọc không bị đẩy lệch
    for (const [cho, neo] of [[250, ''], [2000, ''], [2000, 'none']]) {
      const rm = await nop(B, A, de, 9);
      const cham = async (route) => {
        if (/"notebookResult"/.test(route.request().postData() || '')) await new Promise((k) => setTimeout(k, cho + 1000));
        await route.continue();
      };
      await p.route('**/exec', cham);
      await moKq(p, B, rm);
      if (neo) await p.addStyleTag({ content: '* { overflow-anchor: none !important; }' });
      await p.click('[data-showwrong]');
      await p.waitForSelector('#nbResult');
      await p.waitForTimeout(900);
      await p.unroute('**/exec', cham);
      const top = await p.$eval('#rvDetail', (e) => Math.round(e.getBoundingClientRect().top));
      check(`TC-20.12 khung Sổ tay về muộn ${cho} ms${neo ? ', máy không tự giữ chỗ' : ''}: phần lời giải vẫn ở đầu màn`, top > -20 && top < 120, top + ' px');
      await p.reload(); await p.waitForTimeout(300);
    }
    // lý do máy chọn sẵn: chạm để đồng ý thì sang câu kế, không bị bỏ chọn
    const tk = (await api(B, 'loginPin', { studentId: A.id, pin: A.pin })).token;
    const s2 = await api(B, 'startExam', { token: tk, examId: de });
    await fetch(B + '/__tua?ms=600000');
    const bl = baiLam(18);
    bl[18] = '';
    for (let i = 18; i < 22; i++) bl[i + 1] = 'DSDS';
    for (let i = 22; i < 28; i++) bl[i + 1] = String(i);
    const r1 = await api(B, 'submitExam', { token: tk, attemptToken: s2.attemptToken, answers: bl });
    await moKq(p, B, r1);
    const san = await p.$('#nbResult [data-whyma][aria-pressed="true"]');
    check('TC-20.12 một câu bỏ trống: máy chọn sẵn, chưa có nút Lưu khi em chưa chạm', !!san && !(await p.$('#nbWhySave')), await chu(p, '#nbResult'));
    if (san) await san.click();
    check('TC-20.12 chạm lý do máy chọn sẵn = đồng ý', /1\/1 câu/.test(await chu(p, '#nbWhyH')) && /Lưu 1 câu/.test(await chu(p, '#nbWhySave')), await chu(p, '#nbResult'));
    await p.click('#nbWhySave'); await p.waitForSelector('#nbResult [data-why="open"]');
    check('TC-20.12 lưu xong trọng tâm về nút "Phân loại lỗi"', await p.evaluate(() => document.activeElement && document.activeElement.dataset.why === 'open'));
    // ---------- khách hàng góp ý 24/12: lý do sai tự lưu khi rời trang, đường quay lại, câu chữ ----------
    const rq = await nop(B, A, de, 9);
    await moKq(p, B, rq);
    if (!(await p.$('#nbResult .nb-why-item'))) await p.click('#nbResult [data-why="open"]');
    const caoLyDo = await p.$$eval('#nbResult .nb-chip', (e) => Math.min(...e.map((x) => Math.round(x.getBoundingClientRect().height))));
    check('Nút lý do cao từ 44 px', caoLyDo >= 44, caoLyDo + ' px');
    const so0 = +(await chu(p, '#nbWhyH')).match(/(\d+)\//)[1];
    await p.dblclick('#nbResult [data-whyma="TINH_TOAN"]'); await p.waitForTimeout(500);
    check('Chạm đúp một lý do chỉ tính một câu', +(await chu(p, '#nbWhyH')).match(/(\d+)\//)[1] === so0 + 1 && /Lưu 1 câu/.test(await chu(p, '#nbWhySave')), await chu(p, '#nbResult'));
    await p.click('#nbResult [data-why="skip"]'); await p.reload(); await p.waitForSelector('#nbResult'); await p.waitForTimeout(500);
    check('Bấm "Để sau" rồi tải lại: khung không tự mở', !(await p.$('#nbResult .nb-why-item')) && !!(await p.$('#nbResult [data-why="open"]')));
    await p.click('#nbResult [data-why="open"]');
    check('Mở lại thì lựa chọn cũ vẫn còn', /Lưu 1 câu/.test(await chu(p, '#nbWhySave')), await chu(p, '#nbResult'));
    await p.click('[data-showwrong]'); await p.waitForTimeout(1200);
    const dau = await p.evaluate(() => [document.querySelector('.topbar').getBoundingClientRect().bottom, document.querySelector('#rvDetail h2').getBoundingClientRect().top]);
    check('Bấm nút lời giải: tiêu đề không bị thanh đầu trang che', dau[1] >= dau[0] - 1, dau.join(' / '));
    const rl = await nop(B, A, de, 9);
    await moKq(p, B, rl);
    check('Đề còn mở: không rủ "+5 XP", nói đề đóng mới sửa được', /đề đóng là em sửa được/.test(await chu(p, '#gmXp')) && !/\+5 XP/.test(await chu(p, '#gmXp')), await chu(p, '#gmXp'));
    await p.click('#nbResult [data-whyma="DOAN_MO"]'); await p.waitForTimeout(450); await p.click('#nbResult [data-whyma="CONG_THUC"]');
    const cauDang = await chu(p, '#nbWhyH');
    await p.click('#nbResult [data-jump]'); await p.waitForTimeout(900);
    check('Xem lời giải trong khung lý do: có nút quay lại ở câu đó', await p.$eval('#nbVe', (b) => !!b.closest('.q') && !!b.offsetParent));
    await p.click('#nbVe'); await p.waitForTimeout(900);
    check('Bấm quay lại: về đúng câu đang chọn', cauDang === await chu(p, '#nbWhyH') && await p.$eval('#nbResult', (e) => Math.abs(e.getBoundingClientRect().top) < 120) && !(await p.$('#nbVe')), await chu(p, '#nbWhyH'));
    const hs1 = async () => (await api(B, 'notebookResult', { token: tkA, resultId: rl.id })).items.filter((x) => x.loi.nguon === 'HS').map((x) => x.loi.ma);
    const tkA = (await api(B, 'loginPin', { studentId: A.id, pin: A.pin })).token;
    const truoc = await hs1();
    await p.click('main a[href="#/"]'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(900);
    const sau = await hs1();
    check('Rời trang khi chưa bấm Lưu: lý do đã chọn vẫn được lưu', !truoc.includes('DOAN_MO') && sau.includes('DOAN_MO') && sau.includes('CONG_THUC'), truoc.join() + ' → ' + sau.join());
    // mất mạng lúc rời trang: nhớ trên máy, mở lại bài thì chọn tiếp
    const chanLuu = (route) => (/"notebookTag"/.test(route.request().postData() || '') ? route.abort() : route.continue());
    await p.route('**/exec', chanLuu);
    await moKq(p, B, rl);
    if (!(await p.$('#nbResult .nb-why-item'))) await p.click('#nbResult [data-why="open"]');
    const dang = await chu(p, '#nbWhyH');
    await p.click('#nbResult [data-whyma="SOT"]');
    await p.click('main a[href="#/"]'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(6000);
    await p.unroute('**/exec', chanLuu);
    await moKq(p, B, rl);
    check('Mất mạng lúc rời trang: mở lại bài, lý do vừa chọn còn đó', /Lưu 1 câu/.test(await chu(p, '#nbWhySave')), dang + ' → ' + await chu(p, '#nbResult'));
    await p.click('#nbWhySave'); await p.waitForSelector('#nbResult [data-why="open"]');
    check('Lưu được sau khi có mạng lại', (await hs1()).length === sau.length + 1 && await p.evaluate(() => !App.store.get('ld_nbnhap', null)));
    // đề chưa cho xem đáp án
    const kin = await taoDe({ tieuDe: 'Đề kiểm tra kín', hienLoiGiai: 'KHONG' });
    const rk = await nop(B, A, kin, 9);
    await moKq(p, B, rk);
    check('TC-20.12 đề chưa cho xem đáp án: không có nút lời giải, lời báo nằm ngay dưới điểm, bảng trả lời gập', !(await p.$('[data-showwrong]')) && (await chu(p, '#rvNote')).length > 10 && await p.$eval('#rvBang', (d) => !d.open) && !(await p.$('#rvDetail .q')), await chu(p, '#rvNote'));
    check('TC-20.12 đề kín: không quá 5 màn', (await man(p)) <= 5, (await man(p)) + ' màn');
    await p.click('#rvBang > summary');
    check('TC-20.12 mở bảng trả lời: đủ 28 dòng, không tràn ngang', (await p.$$('#rvBang tbody tr')).length === 28 && await khongTran(p));
    await shot(p, '03-ket-qua-de-kin');
    const t = await trang(browser, 360, 740, true);
    await vao(t, B, A); await moKq(t, B, r); await shot(t, '04-ket-qua-360-toi', true);
    check('TC-20.12 360 px nền tối không tràn ngang', await khongTran(t));
    const pc = await trang(browser, 1280, 800);
    await vao(pc, B, A); await moKq(pc, B, r); await shot(pc, '05-ket-qua-1280');
    check('TC-20.12 1280 px: nút lời giải trong màn đầu', await pc.$eval('[data-showwrong]', (b) => b.getBoundingClientRect().bottom < 800));
    // trang của thầy giữ nguyên
    const gv = await trang(browser, 1280, 800);
    await gv.goto(B + '/admin.html');
    await gv.evaluate((k) => localStorage.setItem('ld_admin_token', JSON.stringify(k)), tok).catch(() => {});
    const thay = await gv.evaluate((v) => App.resultHtml(v, { showName: true }), r);
    check('TC-20.12 trang của thầy: đủ câu ngay, không có nút hay mục gập của học sinh', !/data-showwrong|kq-gap|class="[^"]*\bgon\b/.test(thay) && /Nhận xét<\/h2>/.test(thay) && (thay.match(/id="rv-/g) || []).length === 28);

    // ---------- TC-20.13: trang Nhóm ----------
    await toi(p, B, '#/nhom', '#nhIntro');
    await p.click('#nhTaoBtn'); await p.waitForSelector('#nhTaoCard');
    const ten6 = await p.$$eval('[data-nhten]', (b) => b.map((x) => x.dataset.nhten));
    check('TC-20.13 tạo nhóm: 6 tên gợi ý, chọn sẵn một, nút tạo trọn trong màn', ten6.length === 6 && new Set(ten6).size === 6 && !(await p.isDisabled('#nhTaoOk')) && await p.$eval('#nhTaoOk', (b) => b.getBoundingClientRect().bottom <= 844));
    await shot(p, '06-tao-nhom');
    await p.click('#nhTenKhac');
    check('TC-20.13 "Xem tên khác" mở đủ danh sách, giữ tên đang chọn', (await p.$$('[data-nhten]')).length > 6 && (await p.$$eval('[data-nhten].on', (b) => b.map((x) => x.dataset.nhten))).join() === ten6[0] && !(await p.$('#nhTenKhac')));
    await p.click('#nhTaoOk'); await p.waitForSelector('#nhCard');
    const thu = () => p.$$eval('main .card', (c) => c.map((x) => x.id).filter(Boolean));
    const t1 = await thu();
    check('TC-20.13 nhóm mới có mình em: Mã mời ngay dưới tên nhóm, không gọi phần đề chung', t1[0] === 'nhCard' && t1[1] === 'nhMaCard' && !(await p.$('#phZone, #hdZone')), t1.join());
    await shot(p, '07-nhom-mot-ban');
    const ma = (await p.textContent('#nhMa')).trim();
    const hs = (await (await fetch(B + '/__hs')).json()).filter((x) => x.pin !== '?' && x.lop === '12A1' && x.id !== A.id);
    await api(B, 'nhomVao', { token: (await api(B, 'loginPin', { studentId: hs[0].id, pin: hs[0].pin })).token, ma });
    await toi(p, B, '#/nhom', '#phCard');
    const t2 = await thu();
    check('TC-20.13 có bạn: Phòng học chung ngay dưới tên nhóm, Mã mời xuống cuối', t2[0] === 'nhCard' && t2[1] === 'phCard' && t2[t2.length - 1] === 'nhMaCard', t2.join());
    const h = await p.$eval('#phHenBtn', (b) => { const k = b.getBoundingClientRect(); return { chu: b.textContent.trim(), day: Math.round(k.bottom + window.scrollY) }; });
    check('TC-20.13 nút "Hẹn giờ làm đề chung" trọn trong màn đầu', h.chu === 'Hẹn giờ làm đề chung' && h.day <= 844, JSON.stringify(h));
    check('TC-20.13 không tràn ngang', await khongTran(p));
    await shot(p, '08-nhom-hai-ban');
    await toi(p, B, '#/thanh-tich/lich', '#clCach');
    check('TC-20.14 Cách giữ chuỗi ghi "đúng ít nhất 1 câu"', /đúng ít nhất 1 câu/.test(await p.$eval('#clCach', (e) => e.textContent)));
  } finally { srv.proc.kill(); }
}

async function may1204(browser) {
  console.log('\n== Máy chủ 1.20.4 ==');
  const srv = await moMayChu(PORT_OLD, { SERVER_COMPAT: '1.20.4', SETTINGS_JSON: JSON.stringify({ CHO_THANH_TICH: 'CO', CHO_LUYEN_TAP: 'CO' }) });
  try {
    const B = srv.base, tok = (await api(B, 'loginAdminPassword', { password: srv.pw })).token;
    const A = { id: 'HS0001', lop: '12A1', pin: '0101' };
    const de = (await api(B, 'adminSaveExam', { token: tok, exam: { tieuDe: 'Đề 28 câu', lop: '', thoiGian: 15, trangThai: 'MO', soLanLam: 9, hienLoiGiai: 'NGAY', ketThuc: '' }, questions: de28() })).id;
    const r = await nop(B, A, de, 10);
    const p = await trang(browser, 390, 844);
    await vao(p, B, A); await moKq(p, B, r);
    check('[1.20.4] trang kết quả gọn, nút lời giải dưới điểm', !!(await p.$('[data-showwrong]')) && (await cauHien(p)) === 0 && (await man(p)) <= 6, (await man(p)) + ' màn');
    await toi(p, B, '#/thanh-tich/chuoi', '#stHero');
    check('[1.20.4] Cách giữ chuỗi giữ câu cũ (máy chủ chưa có luật mới)', !/đúng ít nhất 1 câu/.test(await chu(p, 'main')));
    await toi(p, B, '#/nhom', '#nhIntro'); await p.click('#nhTaoBtn'); await p.waitForSelector('#nhTaoCard');
    check('[1.20.4] tạo nhóm: 6 tên gợi ý', (await p.$$('[data-nhten]')).length === 6);
    await p.click('#nhTaoOk'); await p.waitForSelector('#nhMaCard');
    check('[1.20.4] tạo nhóm chạy được, có mã mời', /^[A-Z0-9]{5,8}$/.test(await chu(p, '#nhMa')), await chu(p, '#nhMa'));
  } finally { srv.proc.kill(); }
}

(async () => {
  const browser = await chromium.launch();
  const kq = await Promise.allSettled([mayMoi(browser), may1204(browser)]);
  kq.forEach((k) => { if (k.status === 'rejected') errors.push(String(k.reason && k.reason.stack || k.reason)); });
  await browser.close();
  if (errors.length) { console.log('\nCÓ LỖI:'); errors.forEach((e) => console.log(' - ' + e)); process.exit(1); }
  console.log(`\nPHA 20B E2E ĐẠT — ${n} kiểm tra`);
})();
