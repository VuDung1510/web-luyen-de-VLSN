// Kiểm thử độc lập Pha 18 (vai KIỂM THỬ) — giao diện "Nước rút trước kỳ thi", mã G-… (docs/spec/pha-18-nuoc-rut.md).
// Cần dev-server MỚI (đồng hồ chưa tua), kho lớn và học sinh giả; máy chủ cũ là tùy chọn:
//   PORT=8798 HS_MAU=8 BANK_ROWS=600 node tests/dev-server.js
//   PORT=8799 SERVER_COMPAT=1.8.0 node tests/dev-server.js
//   PORT=8798 COMPAT_PORT=8799 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha18-kiem-thu.e2e.js [thư mục ảnh]
// KATEX_DIST=<…/katex/dist>. Lỗi đã báo cáo in "GHI NHẬN" (chỉ khi GHI_NHAN=1; mặc định tính là không đạt, vì KT-1…KT-8 đã sửa ở 1.19.3). PIN lấy từ /__hs lúc chạy; dữ liệu tự soạn.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha18-kiem-thu');
fs.mkdirSync(SHOTS, { recursive: true });
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');
const errors = [], results = [], notes = [];
let choLoi = false; // đang cố ý làm mất mạng: bỏ qua lỗi console
const check = (ten, dk, tin) => { results.push((dk ? '✓ ' : '✗ ') + ten + (dk || !tin ? '' : ' — ' + tin)); if (!dk) errors.push(ten + (tin ? ': ' + tin : '')); return !!dk; };
/** Kiểm đúng mong đợi; trượt vì lỗi đã báo cáo thì ghi nhận. */
const checkLoi = (ma, ten, dk, tin) => { if (dk || !process.env.GHI_NHAN) return check(ten, dk, tin); notes.push(`${ma} — ${ten}${tin ? ': ' + tin : ''}`); return false; };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const enc = encodeURIComponent;
const shot = async (p, name, full) => { // JPG ≤ 200 KB
  for (const quality of [70, 50, 35]) { const b = await p.screenshot({ type: 'jpeg', quality, fullPage: !!full }); if (b.length <= 200 * 1024 || quality === 35) { fs.writeFileSync(path.join(SHOTS, name), b); return; } }
};
const txt = (p, s) => p.textContent(s, { timeout: 3000 }).catch(() => '');
const khongTran = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
/** Nút / đường dẫn dạng nút trong vùng `goc` thấp hơn 44 px. */
const nutNho = (p, goc) => p.$$eval(`${goc} button, ${goc} a.btn`, (a) => a.filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).map((x) => (x.id || x.textContent.trim().slice(0, 30)) + ' ' + Math.round(x.getBoundingClientRect().height)));

async function moTrang(browser, vp, toi) {
  const ctx = await browser.newContext(Object.assign(vp === 'pc' ? { viewport: { width: 1280, height: 800 } } : { viewport: { width: 390, height: 844 }, hasTouch: true }, { timezoneId: 'Asia/Ho_Chi_Minh', colorScheme: toi ? 'dark' : 'light' }));
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !choLoi && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await p.route(/cdnjs\.cloudflare\.com/, (r) => { const f = path.join(KATEX, r.request().url().replace(/^.*\/KaTeX\/[^/]+\//, '')); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f }) : r.fulfill({ status: 200, body: '' }); });
  p.lenh = {}; // đếm lệnh gửi máy chủ
  p.on('request', (r) => { if (r.method() === 'POST') { try { const a = JSON.parse(r.postData()).action; p.lenh[a] = (p.lenh[a] || 0) + 1; } catch (e) { /* bỏ qua */ } } });
  return p;
}
async function vao(p, h, goc) {
  await p.goto((goc || BASE) + '/'); await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' }); await p.selectOption('#selClass', h.lop);
  await p.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' }); await p.selectOption('#selStudent', h.id);
  await p.fill('#pin', h.pin); await p.click('#btnLogin'); await p.waitForSelector('#homeMain');
}
async function toi(p, hash, sel, goc) {
  await p.evaluate(() => App.clearCache()); await p.goto((goc || BASE) + '/' + hash); await p.reload();
  if (sel) await p.waitForSelector(sel, { timeout: 15000 });
  await p.waitForTimeout(350);
}
async function vaoThay(p) {
  await p.goto(BASE + '/admin.html#/'); await p.reload();
  await p.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await p.$('#pw:visible')) { await p.fill('#pw', process.env.ADMIN_PW || ''); await p.click('#btnLogin'); }
  await p.waitForSelector('text=Bài nộp mới nhất');
}
async function ngaySau(n) {
  const { now } = await hook('tua?ms=0'); // giờ máy chủ giả: các bước trước đã tua, chạy gần nửa đêm thì khác ngày với máy này
  const d = new Date(now + n * 864e5 + 7 * 3600e3), p2 = (x) => String(x).padStart(2, '0');
  return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}
const luot = (p) => p.evaluate(() => { const a = Object.values(localStorage).map((v) => { try { return JSON.parse(v); } catch (e) { return null; } }).find((v) => v && v.attemptToken); return a && { token: a.attemptToken, answers: a.answers }; });
const qidsCua = (tok) => JSON.parse(Buffer.from(tok.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).qids;
/** Trả lời các câu từ tu tới den (0-based, không gồm den), sai `sai` câu đầu. */
async function traLoi(p, tu, den, sai) {
  const q = qidsCua((await luot(p)).token), dap = await hook('nrdap?ma=' + enc(q.join(','))), o = await p.$$('.q');
  for (let i = tu; i < Math.min(den, o.length); i++) {
    const d = dap[q[i]], s = i < sai; let e;
    if (d.loai === 'TN') e = [`[data-opt="${s ? (d.dap === 'A' ? 'B' : 'A') : d.dap}"]`];
    else if (d.loai === 'DS') e = [0, 1, 2, 3].map((k) => `[data-tf="${k}:${s ? (d.dap[k] === 'D' ? 'S' : 'D') : d.dap[k]}"]`);
    if (e) for (const x of e) { const b = await o[i].$(x); if (b) await b.click(); } else await (await o[i].$('[data-short]')).fill(s ? '99999' : d.dap);
  }
  return o.length;
}
async function nopBai(p, phut) {
  await hook('tua?ms=' + phut * 60000); await p.click('#btnSubmit'); await p.click('[data-close="ok"]');
  await p.waitForSelector('#nrRes', { timeout: 20000 }); await p.waitForTimeout(400);
}
async function ketThuc(browser) {
  await browser.close(); console.log(results.join('\n'));
  console.log(`\npha18-kiem-thu.e2e: ${results.filter((r) => r[0] === '✓').length} đạt, ${results.filter((r) => r[0] === '✗').length} không đạt, ${notes.length} ghi nhận`);
  if (notes.length) console.log('GHI NHẬN:\n- ' + notes.join('\n- '));
  if (errors.length) { console.error('\nKHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
}

(async () => {
  const browser = await chromium.launch();
  try {
    const hs = (await hook('hs')).filter((x) => x.lop === '12A1' && x.pin !== '?'), [a, b, c] = hs;
    if (!c) throw new Error('Cần HS_MAU ≥ 8');
    // Bài thử tua đồng hồ máy chủ giả khoảng 2 giờ: bắt đầu từ 8 giờ sáng (giờ Việt Nam) để không vắt qua nửa đêm giữa chừng.
    const vnGio = new Date((await hook('tua?ms=0')).now + 7 * 3600e3), toi8 = (32 - vnGio.getUTCHours()) % 24 * 60 - vnGio.getUTCMinutes();
    await hook('tua?ms=' + (toi8 < 0 ? toi8 + 1440 : toi8) * 60000);
    await hook('set?k=CHO_THANH_TICH&v=CO'); await hook('set?k=CHO_NHIEM_VU&v=CO');
    for (const h of [a, b, c]) await hook(`xp?sid=${h.id}&xp=300&nhanVat=tinhTu`);

    // G-1 chưa có kỳ thi
    const A = await moTrang(browser); await vao(A, b);
    check('G-1 chưa khai kỳ: trang chủ không có thẻ Nước rút', !(await A.$('#nrHome')));
    for (const h of ['#/nuoc-rut', '#/nuoc-rut/thi-thu', '#/nuoc-rut/tien-bo', '#/nuoc-rut/linh-tinh']) { await toi(A, h, '#nrOff'); check(`G-1 gõ ${h}: báo "chưa ở chế độ nước rút", có nút về trang chủ`, /chưa ở chế độ nước rút/.test(await txt(A, '#nrOff')) && !!(await A.$('#nrOff a[href="#/"]'))); }
    await shot(A, 'g1-chua-co-ky.jpg');

    // G-2 thầy khai sai, sửa, xóa
    const T = await moTrang(browser, 'pc'); await vaoThay(T);
    await T.goto(BASE + '/admin.html#/cai-dat'); await T.waitForSelector('#nrKyThem'); await T.waitForTimeout(600);
    await T.click('#nrKyThem'); await T.waitForSelector('#kyTen');
    const dien = async (x) => { for (const [s, v] of Object.entries(x)) await T.fill('#ky' + s, v); await T.click('#kyLuu'); await T.waitForTimeout(500); };
    const saiKy = [['thiếu tên', { Ten: '', Ngay: await ngaySau(20), Lop: '12', So: '' }, /tên/i], ['ngày 31/02', { Ten: 'Thi thử tỉnh', Ngay: '31/02/2027' }, /ngày/i], ['thiếu lớp', { Ngay: await ngaySau(20), Lop: '' }, /lớp|khối/i], ['số ngày 500', { Lop: '12', So: '500' }, /ngày/i]];
    for (const [ten, x, re] of saiKy) { await dien(x); check(`G-2 khai kỳ ${ten}: báo lỗi, hộp vẫn mở, không mất chữ đã gõ`, re.test(await txt(T, '.toast-wrap')) && !!(await T.$('#kyTen')) && (await T.inputValue('#kyTen')) === (ten === 'thiếu tên' ? '' : 'Thi thử tỉnh'), await txt(T, '.toast-wrap')); await T.waitForTimeout(3800); }
    await shot(T, 'g2-khai-sai.jpg');
    await dien({ So: '' }); await T.waitForSelector('#nrKyTbl tbody tr');
    check('G-2 sửa lại cho đúng: lưu được, bảng 1 dòng', (await T.$$('#nrKyTbl tbody tr')).length === 1 && /Thi thử tỉnh/.test(await txt(T, '#nrKyTbl')));
    await T.click('[data-kysua]'); await T.waitForSelector('#kyBat'); await dien({ Ten: 'Thi <b>thử</b> tỉnh' }); await T.waitForTimeout(500);
    check('G-2 sửa tên có ký tự <b>: hiện nguyên chữ, không thành thẻ', /Thi <b>thử<\/b> tỉnh/.test(await txt(T, '#nrKyTbl')));
    await T.click('[data-kyxoa]'); await T.waitForSelector('.overlay'); await T.click('.overlay [data-close]:not([data-close="ok"])'); await T.waitForTimeout(300);
    check('G-2 bấm Xóa rồi Hủy: kỳ còn nguyên', (await T.$$('#nrKyTbl tbody tr')).length === 1);
    await T.click('[data-kyxoa]'); await T.click('.overlay [data-close="ok"]'); await T.waitForTimeout(900);
    check('G-2 Xóa: hết dòng', !(await T.$('[data-kyxoa]')));
    const khai = async (n) => { await T.goto(BASE + '/admin.html#/cai-dat'); await T.reload(); await T.waitForSelector('#nrKyThem'); await T.waitForTimeout(500); await T.click('#nrKyThem'); await T.waitForSelector('#kyTen'); await dien({ Ten: 'Thi thử tốt nghiệp', Ngay: await ngaySau(n), Lop: '12', So: '' }); await T.waitForSelector('#nrKyTbl tbody tr'); };
    await khai(25);
    check('G-2 trang Cài đặt 1280 px không tràn ngang', await khongTran(T)); await shot(T, 'g2-ky-thi.jpg');

    // G-3 trang chủ, trang Nước rút, bấm liền Đổi bài
    await toi(A, '#/', '#nrHome'); // em B đã mở web trước khi thầy khai kỳ: giữ nhiệm vụ thường của hôm nay
    const chan = await txt(A, '#nrHome > .muted.small');
    checkLoi('KT-8', 'G-3 em đã nhận nhiệm vụ thường trước khi thầy khai kỳ: dòng thưởng +15 không gắn chữ "(nước rút)"', !/\+15 XP \(nước rút\)/.test(chan), chan.trim());
    await vao(A, a); await toi(A, '#/', '#nrHome');
    check('G-3 trang chủ: còn 25 ngày, bài hôm nay, có nút vào đề thi thử', /25/.test(await txt(A, '.gm-nr-dem')) && !!(await A.$('#nrBai')) && !!(await A.$('#nrNv [data-nvgo="THI_THU"]')), await txt(A, '#nrHome'));
    check('G-3 trang chủ 390 px: không tràn, nút trong thẻ ≥ 44 px', (await khongTran(A)) && !(await nutNho(A, '#nrHome')).length, J(await nutNho(A, '#nrHome'))); await shot(A, 'g3-trang-chu.jpg');
    await toi(A, '#/nuoc-rut', '#nrDoi');
    const bai0 = await txt(A, '#nrToday .gm-nr-ch b'); A.lenh = {};
    await A.evaluate(() => { const x = document.getElementById('nrDoi'); for (let i = 0; i < 6; i++) x.click(); }); await A.waitForFunction(() => !document.getElementById('nrDoi')); await A.waitForTimeout(500);
    check('G-3 bấm Đổi bài 6 lần liền: gửi 1 lệnh, đổi đúng 1 lần, không báo lỗi', A.lenh.nuocRutDoiBai === 1 && (await txt(A, '#nrToday .gm-nr-ch b')) !== bai0 && !(await A.$('.toast.err')), J(A.lenh));
    check('G-3 sau khi đổi: "đã đổi 1 lần", 7 ngày tới bắt đầu bằng bài mới', /đã đổi 1 lần/.test(await txt(A, '#nrToday')) && (await A.$$('#nrWeek > div')).length === 7);
    check('G-3 trang Nước rút 390 px: không tràn, nút ≥ 44 px', (await khongTran(A)) && !(await nutNho(A, '#app')).length, J(await nutNho(A, '#app'))); await shot(A, 'g3-lo-trinh.jpg', true);

    // G-4 mất mạng khi mở trang
    choLoi = true; await A.evaluate(() => { location.hash = '#/'; }); await A.waitForTimeout(500); await A.evaluate(() => App.clearCache());
    await A.route('**/exec', (r) => r.abort()); await A.evaluate(() => { location.hash = '#/nuoc-rut'; }); await A.waitForTimeout(500);
    await A.waitForFunction(() => /mạng|kết nối|máy chủ/i.test(document.querySelector('#app').innerText) && !document.querySelector('#nrMap'), null, { timeout: 60000 }).catch(() => {});
    const loiMang = (await A.innerText('#app')).slice(0, 200);
    check('G-4 mất mạng lúc mở Nước rút: báo lỗi tiếng Việt, không trang trắng', /mạng|kết nối|máy chủ/i.test(loiMang) && !/undefined|TypeError|Failed/.test(loiMang), loiMang); await shot(A, 'g4-mat-mang.jpg');
    await A.unroute('**/exec'); choLoi = false; await toi(A, '#/nuoc-rut', '#nrMap'); check('G-4 có mạng lại, tải lại trang: vào được', !!(await A.$('#nrToday')));

    // G-5 bấm liền Bắt đầu, tải lại giữa bài, nộp vội
    await toi(A, '#/nuoc-rut/thi-thu', '#nrTTStart'); check('G-5 trang giới thiệu 390 px: không tràn, nút ≥ 44 px', (await khongTran(A)) && !(await nutNho(A, '#app')).length, J(await nutNho(A, '#app')));
    A.lenh = {}; await A.evaluate(() => { const x = document.getElementById('nrTTStart'); for (let i = 0; i < 6; i++) x.click(); }); await A.waitForSelector('.timer', { timeout: 15000 }); await A.waitForTimeout(500);
    check('G-5 bấm Bắt đầu 6 lần liền: chỉ mở một lượt', A.lenh.thiThuStart === 1, J(A.lenh));
    const soCau = await traLoi(A, 0, 6, 0); check('G-5 đề đủ 28 câu', soCau === 28, String(soCau));
    const t1 = await luot(A); await hook('tua?ms=120000'); await A.reload(); await A.waitForSelector('.timer', { timeout: 15000 }); await A.waitForTimeout(600); const t2 = await luot(A);
    check('G-5 tải lại giữa bài: vẫn lượt cũ, còn 6 câu đã chọn', t2 && t1.token === t2.token && (await A.$$('.q .opt.sel')).length === 6, String((await A.$$('.q .opt.sel')).length));
    check('G-5 phòng làm bài 390 px không tràn ngang', await khongTran(A));
    await A.goto(BASE + '/#/'); await A.reload(); await A.waitForSelector('#homeMain[data-loai="do-dang"]'); check('G-5 về trang chủ giữa bài: có lối "Tiếp tục làm bài"', true);
    await A.click('text=Tiếp tục làm bài'); await A.waitForSelector('.timer');
    await nopBai(A, 1);
    check('G-6 nộp 6/28 câu: nhãn "Chưa tính", giải thích và lối làm lại', /Chưa tính/.test(await txt(A, '#nrRes')) && /chưa tới nửa số câu/.test(await txt(A, '#nrChuaTinh')) && !!(await A.$('#nrRes a[href="#/nuoc-rut/thi-thu"]')));
    const an = await A.$$eval('.q-hidden', (x) => x.map((e) => e.textContent)); check('G-6 cả 28 câu ẩn đáp án, có câu giải thích; không hiện đáp án / lời giải', an.length === 28 && !(await A.$('.opt.right, .solution, .key-mark')), String(an.length));
    check('G-6 trang kết quả "Chưa tính" không tràn ngang', await khongTran(A)); await shot(A, 'g6-chua-tinh.jpg');
    const tag = await A.$$eval('.review-tag.ok', (x) => x.length); await A.click('#rvDetail [data-rvfilter="all"]'); await A.$eval('.q-hidden', (x) => x.scrollIntoView({ block: 'center' })); await shot(A, 'g6-lo-dung-sai.jpg');
    checkLoi('KT-1', 'G-6 bài "Chưa tính" không cho biết câu nào đúng, câu nào sai', tag === 0, `hiện "✓ Đúng" ở ${tag} câu (dò được đáp án bằng cách nộp vội nhiều lượt)`);
    await A.reload(); await A.waitForSelector('.q-hidden', { state: 'attached' }); await A.waitForTimeout(500); check('G-6 tải lại trang kết quả: vẫn ẩn', (await A.$$('.q-hidden')).length === 28);
    checkLoi('KT-7', 'G-6 tải lại (hoặc mở lại) trang kết quả thi thử: vẫn còn thẻ "Chưa tính" và lối làm lại', !!(await A.$('#nrRes')), 'thẻ kết quả thi thử biến mất'); await shot(A, 'g6-tai-lai-mat-the.jpg');
    await toi(A, '#/nuoc-rut', '#nrTT'); check('G-6 trang Nước rút vẫn ghi "chưa làm", chưa có điểm hiện tại', /chưa làm/.test(await txt(A, '#nrTT')) && /Em chưa làm đề thi thử nào/.test(await txt(A, '#nrTT')));

    // G-7 làm lại đủ
    await toi(A, '#/nuoc-rut/thi-thu', '#nrTTStart'); await A.click('#nrTTStart'); await A.waitForSelector('.timer'); await traLoi(A, 0, 28, 3); await nopBai(A, 40);
    check('G-7 làm lại đủ: "Lượt đầu · tính vào tiến bộ", hiện lời giải, không còn câu ẩn', /Lượt đầu/.test(await txt(A, '#nrRes')) && !(await A.$('.q-hidden, #nrChuaTinh')) && !!(await A.$('.opt.right')));
    check('G-7 có 3 điểm phần và huy hiệu / nút ôn bài mất điểm, không tràn, nút ≥ 44 px', (await A.$$('.gm-nr-parts > div')).length === 3 && !!(await A.$('#nrRes [data-nrbai]')) && (await khongTran(A)) && !(await nutNho(A, '#nrRes')).length, J(await nutNho(A, '#nrRes'))); await shot(A, 'g7-luot-dau.jpg');
    const diem = await txt(A, '.score-ring b, .score-ring');
    await A.reload(); await A.waitForSelector('.score-ring'); await A.waitForTimeout(500); checkLoi('KT-7', 'G-7 mở lại kết quả lượt đầu: vẫn còn điểm 3 phần, so tuần trước, bài mất điểm', !!(await A.$('.gm-nr-parts')), 'mất cả thẻ'); await toi(A, '#/nuoc-rut/tien-bo', '#nrTienBo');
    check('G-7 đường tiến bộ có 1 đề, điểm khớp trang kết quả', (await A.$$('#nrTienBo tbody tr')).length === 1 && diem.includes((await txt(A, '#nrTienBo tbody tr td:last-child')).trim()), diem + ' / ' + (await txt(A, '#nrTienBo tbody tr'))); await shot(A, 'g7-tien-bo.jpg');
    await toi(A, '#/', '#nrHome'); check('G-7 trang chủ: nhiệm vụ thi thử đã gạch', !!(await A.$('#nrNv li.xong[data-nvma="THI_THU"]')));

    // G-8 chế độ tối: em B 390, máy tính 1280
    for (const [vp, h] of [['dt', b], ['pc', b]]) {
      const D = await moTrang(browser, vp, true); await vao(D, h);
      for (const [x, s] of [['#/', '#nrHome'], ['#/nuoc-rut', '#nrMap'], ['#/nuoc-rut/thi-thu', '#nrTTIntro'], ['#/nuoc-rut/tien-bo', '#nrTienBo']]) { await toi(D, x, s); check(`G-8 tối, ${vp === 'pc' ? 1280 : 390} px, ${x}: không tràn ngang`, await khongTran(D)); await shot(D, `g8-toi-${vp}-${x.replace(/\W+/g, '') || 'home'}.jpg`); }
      const tp = await D.evaluate(() => { const l = (s) => { const v = s.match(/[\d.]+/g).slice(0, 3).map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const nen = (e) => { while (e) { const c = getComputedStyle(e).backgroundColor; if (!/, 0\)$|transparent/.test(c)) return c; e = e.parentElement; } return 'rgb(255,255,255)'; };
        return [...document.querySelectorAll('#app h1, #app h3, #app p, #app .muted, #app td, #app b')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => { const x = l(getComputedStyle(e).color), y = l(nen(e)); return [(Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), e.textContent.trim().slice(0, 30)]; }).filter((r) => r[0] < 4.5); });
      check(`G-8 tối, ${vp}: chữ trang Đường tiến bộ tương phản ≥ 4,5`, !tp.length, J(tp)); await D.context().close();
    }

    // G-9 thầy xem bảng, bỏ câu khóa vì đã có em làm
    await T.goto(BASE + '/admin.html#/hoc-sinh/nuoc-rut'); await T.reload(); await T.waitForSelector('#nrHsTbl'); if (await T.$('#nrLop')) { await T.selectOption('#nrLop', '12A1'); await T.waitForTimeout(700); }
    check('G-9 bảng thầy có đủ em lớp 12A1, không tràn trang', (await T.$$('#nrHsTbl tbody tr')).length >= hs.length && (await khongTran(T)), String((await T.$$('#nrHsTbl tbody tr')).length)); await shot(T, 'g9-thay-lop.jpg');
    const dA = (await T.$$eval('#nrHsTbl tbody tr', (r) => r.map((x) => x.innerText))).filter((s) => /\d,\d|\b10\b/.test(s)); check('G-9 điểm của em A ở bảng thầy khớp trang kết quả', dA.some((s) => s.includes((diem.match(/\d+(,\d+)?/) || ['?'])[0])), diem + ' / ' + J(dA));
    await T.click('#nrXemDe'); await T.waitForSelector('#nrDeTbl'); check('G-9 đã có em làm: không còn nút Bỏ câu dùng được', !(await T.$('[data-nrbo]:not([disabled])'))); await shot(T, 'g9-thay-de.jpg');

    // G-10 ngày nghỉ chung
    await hook('set?k=CHUOI_NGAY_NGHI&v=' + enc(await ngaySau(0))); await toi(A, '#/', '#nrHome');
    check('G-10 ngày nghỉ: "Hôm nay là ngày nghỉ", không có nhiệm vụ, vẫn đếm ngày và vào được lộ trình', /Hôm nay là ngày nghỉ/.test(await txt(A, '#nrHome')) && !(await A.$('#nrNv, [data-nvgo]')) && /25/.test(await txt(A, '.gm-nr-dem')) && !!(await A.$('#nrGo'))); await shot(A, 'g10-ngay-nghi.jpg');
    await hook('set?k=CHUOI_NGAY_NGHI&v=');

    // G-11 thầy xóa kỳ lúc em đang làm bài, và lúc em còn nhiệm vụ
    const C = await moTrang(browser); await vao(C, c); await toi(C, '#/', '#nrNv [data-nvgo="THI_THU"]');
    await toi(A, '#/nuoc-rut/thi-thu', '#nrTTStart'); await A.click('#nrTTStart'); await A.waitForSelector('.timer'); await traLoi(A, 0, 28, 0);
    await T.goto(BASE + '/admin.html#/cai-dat'); await T.reload(); await T.waitForSelector('[data-kyxoa]'); await T.click('[data-kyxoa]'); await T.click('.overlay [data-close="ok"]'); await T.waitForTimeout(900);
    await nopBai(A, 20); check('G-11 thầy xóa kỳ lúc em đang làm: vẫn nộp được, có điểm và lời giải', /10/.test(await txt(A, '.score-ring')) && !(await A.$('.q-hidden')));
    await toi(C, '#/', '#homeMain'); check('G-11 trang chủ em C hết thẻ Nước rút', !(await C.$('#nrHome')));
    const nut = await C.$('[data-nvgo="THI_THU"]'); let bao = '';
    if (nut) { await shot(C, 'g11-nhiem-vu-ket.jpg'); await nut.click(); await C.waitForTimeout(1200); bao = await C.evaluate(() => (document.querySelector('.toast-wrap') || {}).innerText + ' | ' + document.querySelector('#app').innerText.slice(0, 120)); await shot(C, 'g11-nhiem-vu-ket-bam.jpg'); }
    checkLoi('KT-3', 'G-11 sau khi thầy xóa kỳ, nhiệm vụ của em C không còn việc "Đề thi thử" không làm được', !nut, 'bấm vào thì thấy: ' + bao.replace(/\s+/g, ' '));

    // G-12 mai thi, ngày thi, tổng kết
    await khai(1); await toi(A, '#/', '#nrHome'); check('G-12 còn 1 ngày: "Mai em thi rồi!"', /Mai em thi rồi/.test(await txt(A, '#nrHome'))); await shot(A, 'g12-mai-thi.jpg');
    await hook('tua?ms=86400000'); await vao(A, a); await toi(A, '#/', '#nrHome'); check('G-12 ngày thi: "Chúc em thi tốt!"', /Chúc em thi tốt/.test(await txt(A, '#nrHome'))); await shot(A, 'g12-ngay-thi.jpg');
    await hook('tua?ms=86400000'); await vao(A, a); await toi(A, '#/', '#nrHome'); check('G-12 hôm sau: "Em đã về đích!" kèm số đề', /Em đã về đích/.test(await txt(A, '#nrHome')) && /đề thi thử/.test(await txt(A, '#nrHome')), await txt(A, '#nrHome')); await shot(A, 'g12-tong-ket.jpg');
    await A.click('#nrHome a.btn'); await A.waitForSelector('#nrTienBo'); check('G-12 tổng kết: mở được Đường tiến bộ', true);
    await hook('tua?ms=86400000'); await vao(A, a); await toi(A, '#/', '#homeMain'); check('G-12 qua hai ngày: hết thẻ Nước rút', !(await A.$('#nrHome')));

    // G-13 máy chủ cũ
    if (process.env.COMPAT_PORT) {
      const G = 'http://localhost:' + process.env.COMPAT_PORT, O = await moTrang(browser); await vao(O, { id: 'HS0001', pin: '0101', lop: '12A1' }, G); // học sinh mẫu của setup
      for (const h of ['#/nuoc-rut', '#/nuoc-rut/thi-thu', '#/nuoc-rut/tien-bo']) { await toi(O, h, '#homeMain', G); check(`G-13 máy chủ 1.8.0, ${h}: về trang chủ, không gọi lệnh mới`, !(await O.$('#nrHome, #nrMap, #nrOff')) && !O.lenh.nuocRut); }
    } else console.log('(bỏ qua G-13: chưa có COMPAT_PORT)');
  } catch (e) { errors.push('DỪNG GIỮA CHỪNG: ' + (e.stack || e)); }
  await ketThuc(browser);
})();
function J(x) { return JSON.stringify(x); }
