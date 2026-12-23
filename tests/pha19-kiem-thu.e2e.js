// Kiểm thử độc lập Pha 19 (vai KIỂM THỬ) — giao diện thử thách tháng, thử thách lớp, mã G19-… (docs/spec/pha-19-thu-thach.md §6–8, 11).
// Tự mở (và tự tắt) hai dev-server: máy chủ mới ở PORT_NEW (8795), máy chủ cũ 1.8.0 ở PORT_OLD (8796). Khoảng 60 giây:
//   NODE_PATH=$(npm root -g) KATEX_DIST=<…/katex/dist> node tests/pha19-kiem-thu.e2e.js [thư mục ảnh]
// ONLY=moi | cu chỉ chạy một máy chủ. Lỗi đã báo cáo có mã KT-…: GHI_NHAN=1 thì chỉ in ra, mặc định tính là không đạt.
// Mật khẩu lấy từ nhật ký dev-server lúc chạy, PIN giả lấy từ /__hs. Dữ liệu tự soạn.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = +(process.env.PORT_NEW || 8795), PORT_OLD = +(process.env.PORT_OLD || 8796);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha19-kiem-thu');
fs.mkdirSync(SHOTS, { recursive: true });
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');
const errors = [], results = [], notes = [];
const J = JSON.stringify, enc = encodeURIComponent;
const check = (ten, dk, tin) => { results.push((dk ? '✓ ' : '✗ ') + ten + (dk || !tin ? '' : ' — ' + tin)); if (!dk) errors.push(ten + (tin ? ': ' + tin : '')); return !!dk; };
const checkLoi = (ma, ten, dk, tin) => { if (dk || !process.env.GHI_NHAN) return check((dk ? '' : ma + ' — ') + ten, dk, tin); notes.push(`${ma} — ${ten}${tin ? ': ' + tin : ''}`); return false; };
const con = [];
function moMayChu(port, env) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'dev-server.js')], { env: Object.assign({}, process.env, { PORT: String(port) }, env), stdio: ['ignore', 'pipe', 'pipe'] });
    con.push(p); let out = '';
    const nhan = (b) => { out += b; const m = out.match(/mật khẩu: (.*?)\)/); if (m) resolve({ base: 'http://localhost:' + port, mk: m[1] }); };
    p.stdout.on('data', nhan); p.stderr.on('data', nhan); p.on('exit', (c) => reject(new Error('dev-server dừng (' + c + '): ' + out.slice(0, 300))));
    setTimeout(() => reject(new Error('dev-server không lên: ' + out.slice(0, 300))), 40000);
  });
}
let S, daTua = 0;
const hook = (q) => { daTua += +(q.match(/^tua\?ms=(-?\d+)/) || [0, 0])[1]; return fetch(S.base + '/__' + q).then((r) => r.json()); };
/** Đồng hồ máy chủ giả tới h giờ (VN) ngày d. */
const den = (d, h = 7) => hook('tua?ms=' + (Date.parse(d + 'T00:00:00Z') + (h - 7) * 36e5 - Date.now() - daTua));
const goi = async (action, body) => { const r = await fetch(S.base + '/exec', { method: 'POST', body: J(Object.assign({ action }, body)) }).then((x) => x.json()); if (!r.ok) throw new Error(action + ': ' + r.error); return r.data; };
const thay = async (a, b) => goi(a, Object.assign({ token: (await goi('loginAdminPassword', { password: S.mk })).token }, b));
const em = async (h, a, b) => goi(a, Object.assign({ token: (await goi('loginPin', { studentId: h.id, pin: h.pin })).token }, b));
const qidsCua = (tok) => JSON.parse(Buffer.from(tok.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).qids;
const shot = async (p, name, full) => { for (const quality of [70, 50, 35]) { const b = await p.screenshot({ type: 'jpeg', quality, fullPage: !!full }); if (b.length <= 200 * 1024 || quality === 35) { fs.writeFileSync(path.join(SHOTS, name + '.jpg'), b); return; } } };
const txt = (p, s) => p.textContent(s, { timeout: 3000 }).then((x) => x.replace(/\s+/g, ' ').trim()).catch(() => '');

async function moTrang(browser, vp, toi) {
  const ctx = await browser.newContext({ viewport: vp || { width: 390, height: 844 }, timezoneId: 'Asia/Ho_Chi_Minh', colorScheme: toi ? 'dark' : 'light' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await p.route(/cdnjs\.cloudflare\.com/, (r) => { const f = path.join(KATEX, r.request().url().replace(/^.*\/KaTeX\/[^/]+\//, '')); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f }) : r.fulfill({ status: 200, body: '' }); });
  p.lenh = {}; p.on('request', (r) => { if (r.method() === 'POST') { try { const a = JSON.parse(r.postData()).action; p.lenh[a] = (p.lenh[a] || 0) + 1; } catch (e) { /* bỏ qua */ } } });
  return p;
}
async function vao(p, h) {
  await p.goto(S.base + '/'); await p.evaluate(() => { const giu = {}; Object.keys(localStorage).filter((k) => /tc_xem/.test(k)).forEach((k) => { giu[k] = localStorage[k]; }); localStorage.clear(); Object.assign(localStorage, giu); }); await p.reload();
  await p.waitForFunction((l) => [...document.querySelectorAll('#selClass option')].some((o) => o.value === l), h.lop); await p.selectOption('#selClass', h.lop);
  await p.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' }); await p.selectOption('#selStudent', h.id);
  await p.fill('#pin', h.pin); await p.click('#btnLogin'); await p.waitForSelector('#homeMain');
}
async function toi(p, hash, sel) { await p.evaluate(() => App.clearCache()); await p.goto(S.base + '/' + hash); await p.reload(); if (sel) await p.waitForSelector(sel, { timeout: 15000 }); await p.waitForTimeout(250); }
async function vaoThay(p) { await p.goto(S.base + '/admin.html#/'); await p.waitForSelector('#pw:visible'); await p.fill('#pw', S.mk); await p.click('#btnLogin'); await p.waitForSelector('text=Bài nộp mới nhất'); }
async function gv(p, hash, sel) { await p.goto(S.base + '/admin.html' + hash); await p.reload(); await p.waitForSelector(sel, { timeout: 15000 }); await p.waitForTimeout(250); }

const CO = [[390, 844], [360, 740], [1280, 800]];
/** Soát một màn ở 3 cỡ, sáng và tối: tràn ngang, chữ ra khỏi khung, vùng chạm, tương phản, chữ hỏng. */
async function soat(p, ma, goc, ten, anh, opt) {
  opt = opt || {}; const cu = p.viewportSize(), loi = { tran: [], cham: [], mau: [], chu: '' };
  for (const [w, h] of CO) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(60);
    const r = await p.evaluate((g) => { const v = document.documentElement.clientWidth, o = [];
      if (document.documentElement.scrollWidth > v + 1) o.push('trang rộng ' + document.documentElement.scrollWidth);
      document.querySelectorAll(g).forEach((k) => [k, ...k.querySelectorAll('*')].forEach((e) => { const b = e.getBoundingClientRect(); if (b.width && (b.right > v + 1 || b.left < -1) && !e.closest('.table-wrap')) o.push(e.tagName + '.' + e.className + ' ' + Math.round(b.right)); else if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'hidden' && e.textContent.trim()) o.push('bị cắt ' + e.className); }));
      return o.slice(0, 4); }, goc);
    r.forEach((x) => loi.tran.push(w + ': ' + x));
    if (w < 1000) (await p.$$eval(goc, (gs) => gs.flatMap((g) => [...(g.matches('a,button') ? [g] : []), ...g.querySelectorAll('button, a, select, input:not([type=radio])')]).filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).map((x) => (x.id || x.textContent.trim().slice(0, 24)) + ' ' + Math.round(x.getBoundingClientRect().height)))).forEach((x) => loi.cham.push(w + ': ' + x));
    if (anh && w !== 360) await shot(p, anh + '-' + w, true);
  }
  await p.setViewportSize(cu);
  for (const sac of ['light', 'dark']) {
    await p.emulateMedia({ colorScheme: sac }); await p.waitForTimeout(350);
    const m = await p.evaluate((g) => { const so = (s) => (s.match(/[\d.]+/g) || []).map(Number), l = (c) => { const v = c.slice(0, 3).map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const nen = (e) => { const ds = []; for (; e; e = e.parentElement) { const c = so(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > 0) { ds.push(c); if (c.length === 3 || c[3] === 1) break; } } let k = ds.length && (ds[ds.length - 1].length === 3 || ds[ds.length - 1][3] === 1) ? ds.pop() : [255, 255, 255]; while (ds.length) { const c = ds.pop(); k = [0, 1, 2].map((i) => c[i] * c[3] + k[i] * (1 - c[3])); } return k; };
      return [...document.querySelectorAll(g)].flatMap((k) => [k, ...k.querySelectorAll('*')]).filter((e) => e.offsetParent && !e.disabled && [...e.childNodes].some((n) => n.nodeType === 3 && /[\p{L}\d]/u.test(n.data))).map((e) => { const cs = getComputedStyle(e), x = l(so(cs.color)), y = l(nen(e)), px = parseFloat(cs.fontSize), to = px >= 24 || (px >= 18.6 && +cs.fontWeight >= 700); return { t: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), can: to ? 3 : 4.5, c: e.textContent.trim().slice(0, 24) }; }).filter((x) => x.t < x.can - 0.02).map((x) => x.c + ' ' + x.t.toFixed(2)).slice(0, 5); }, goc);
    m.forEach((x) => loi.mau.push((sac === 'dark' ? 'tối: ' : 'sáng: ') + x));
    if (anh && sac === 'dark') await shot(p, anh + '-toi', true);
  }
  await p.emulateMedia({ colorScheme: 'light' });
  loi.chu = (await p.$$eval(goc, (g) => g.map((x) => x.innerText).join(' '))).match(/undefined|NaN|\[object|null\b|Infinity|\+0 XP/g);
  check(`${ma} ${ten}: 390 / 360 / 1280 px không tràn ngang, không mất chữ`, !loi.tran.length, J(loi.tran));
  if (!opt.khongCham) (opt.kt ? (a, b, c) => checkLoi(opt.kt, a, b, c) : check)(`${ma} ${ten}: vùng chạm ≥ 44 px ở điện thoại`, !loi.cham.length, J([...new Set(loi.cham)]));
  (opt.ktMau ? (a, b, c) => checkLoi(opt.ktMau, a, b, c) : check)(`${ma} ${ten}: chữ tương phản đủ (4,5; chữ to 3) ở nền sáng và tối`, !loi.mau.length, J(loi.mau)); check(`${ma} ${ten}: không có chữ hỏng (undefined, NaN, +0 XP)`, !loi.chu, J(loi.chu));
}
/** Làm đề khắc phục trong Sổ tay trên giao diện, đúng hết; trả số câu đỏ/vàng máy ghi "lên màu". */
async function suaTrenUi(p) {
  await toi(p, '#/so-tay', '[data-nbstart="SUA_CAU"]'); await p.click('[data-nbstart="SUA_CAU"]'); await p.click('.modal button:has-text("Bỏ qua")'); await p.waitForSelector('.timer', { timeout: 15000 });
  const q = await p.evaluate(() => Object.values(localStorage).map((v) => { try { return JSON.parse(v); } catch (e) { return null; } }).find((v) => v && v.attemptToken).attemptToken).then(qidsCua), dap = await hook('nrdap?ma=' + enc(q.join(','))), o = await p.$$('.q');
  for (let i = 0; i < o.length; i++) { const d = dap[q[i]]; if (d.loai === 'TN') await (await o[i].$(`[data-opt="${d.dap}"]`)).click(); else if (d.loai === 'DS') for (let k = 0; k < 4; k++) await (await o[i].$(`[data-tf="${k}:${d.dap[k]}"]`)).click(); else await (await o[i].$('[data-short]')).fill(d.dap); }
  await hook('tua?ms=240000'); await p.click('#btnSubmit'); await p.click('[data-close="ok"]'); await p.waitForSelector('#gmXp', { timeout: 20000 }); await p.waitForTimeout(500);
}

async function mayMoi(browser) {
  S = await moMayChu(PORT, { HS_MAU: '9', BANK_ROWS: '300' }); daTua = 0; await den('2027-01-19');
  const hs = (await hook('hs')).filter((x) => x.pin !== '?'), [a, b, c, d] = hs.filter((x) => x.lop === '12A1'), k2 = hs.filter((x) => x.lop === '12A2')[0];
  if (!d || !k2) throw new Error('Cần HS_MAU ≥ 9');
  for (const k of ['CHO_THANH_TICH', 'BAT_SO_TAY', 'CHO_NHIEM_VU']) await hook('set?k=' + k + '&v=CO');
  const LOP = 'Đội tuyển HSG Vật lí 12 Chuyên'.toUpperCase(); const dai = [], SINH = '05/06/2008'; // PIN giả = ngày + tháng sinh giả
  for (const t of ['Nguyễn Hoàng Phương Thảo Nguyên', 'Trần Dài Tên']) dai.push({ id: (await thay('adminSaveStudent', { student: { hoTen: t, lop: LOP, ngaySinh: SINH } })).id, pin: SINH.slice(0, 5).replace('/', ''), lop: LOP });
  for (const h of [a, b, c, k2, ...dai]) await hook(`xp?sid=${h.id}&xp=600&nhanVat=tinhTu`);
  // hôm qua em A làm sai 4 câu (để hôm nay sửa trong Sổ tay)
  await hook(`ch?sid=${a.id}&hoc=-2,-4,-6,-8,-10&dung=-3&so=3&max=5&the=1`);
  const s0 = await em(a, 'practiceStart', { kieu: 'TU_TAO', so: { TN: 6 }, phut: 10 }), q0 = qidsCua(s0.attemptToken), d0 = await hook('nrdap?ma=' + enc(q0.join(','))), tl = {};
  q0.forEach((m, i) => { tl[i + 1] = i < 4 ? (d0[m].dap === 'A' ? 'B' : 'A') : d0[m].dap; }); await hook('tua?ms=300000'); await em(a, 'submitExam', { attemptToken: s0.attemptToken, answers: tl });
  await den('2027-01-20');

  // G19-1 chưa có thử thách lớp (màn 1, 2)
  const A = await moTrang(browser); await vao(A, a); await toi(A, '#/', '#gmHome');
  check('G19-1 lớp chưa có thử thách: trang chủ không thêm dòng, không thêm thẻ', !(await A.$('#tcHome')) && !/Thử thách/i.test(await txt(A, '#gmHome')));
  await toi(A, '#/thanh-tich/thu-thach', '#tcThang'); const th = await txt(A, '#tcThang');
  check('G19-1 tháng: 6/21 ngày học (ngày dùng thẻ không tính), còn 1 ngày tới mốc 7, ba mốc +20 / +30 / +50 và tem', /6\/21 ngày học/.test(th) && /Còn 1 ngày học nữa là tới mốc 7/.test(th) && /7 ngày\+20 XP.*14 ngày\+30 XP.*21 ngày\+50 XP, tem/.test(th), th);
  const lich = await A.$$eval('#tcLich span', (x) => x.map((e) => [e.textContent, e.getAttribute('aria-label') || '', e.className, e.offsetLeft]));
  const cotT = await A.$$eval('#tcLich b', (x) => x.map((e) => Math.round(e.getBoundingClientRect().left))), t6 = await A.$eval('#tcLich span', (e) => Math.round(e.getBoundingClientRect().left));
  check('G19-1 lịch: 31 ô, 01/01/2027 nằm ở cột thứ Sáu, 6 ô "đã học", 1 ô "dùng thẻ"', lich.length === 31 && Math.abs(t6 - cotT[4]) <= 3 && lich.filter((x) => /đã học/.test(x[1])).length === 6 && lich.filter((x) => /thẻ/.test(x[1])).length === 1, J([t6, cotT]));
  checkLoi('KT-5', 'G19-1 lịch: trình đọc màn hình biết ô nào là hôm nay (hiện chỉ có viền màu)', lich.some((x) => /hôm nay/i.test(x[1])) || !!(await A.$('#tcLich [aria-current]')), 'ô 20 đọc là "' + lich[19][1] + '"');
  check('G19-1 không có chữ gây nản ("hết cơ hội", "trễ", "không kịp")', !/hết cơ hội|không kịp|muộn|thất bại|kém/i.test(th));
  await soat(A, 'G19-1', '#tcThang, #tcTem, #app h1', 'màn 2 (chưa có thử thách lớp)');

  // G19-2 thầy: danh sách rỗng, mở thử thách (màn 6, 7)
  const T = await moTrang(browser, { width: 1280, height: 800 }); await vaoThay(T); await gv(T, '#/hoc-sinh/thu-thach', '#tcDang');
  check('G19-2 màn 6 rỗng: chưa có lớp nào, có bảng tháng 1/2027 với ba cột mốc', /Chưa có lớp nào/.test(await txt(T, '#tcDang')) && /tháng 1\/2027/.test(await txt(T, '#tcThangGv')) && /7 ngày.*14 ngày.*21 ngày/.test(await txt(T, '#tcThangGv')));
  await T.click('#tcMo'); await T.waitForSelector('#tcLuu'); await T.selectOption('#tcLop', '12A1'); const si = +(await T.$eval('#tcLop option:checked', (o) => o.textContent.match(/\((\d+) em\)/)[1]));
  const goiY = (hs1, ngay) => Math.max(10, Math.round(hs1 * si * ngay / 7 / 10) * 10);
  check('G19-2 màn 7: mặc định câu sửa Sổ tay, tới 31/01/2027, mốc gợi ý = 1,5 × sĩ số × số tuần', (await T.$eval('[name=tcLoai]:checked', (x) => x.value)) === 'SUA' && (await T.inputValue('#tcDen')) === '31/01/2027' && +(await T.inputValue('#tcMuc')) === goiY(1.5, 12), await T.inputValue('#tcMuc'));
  await T.focus('[name=tcLoai]:checked'); await T.keyboard.press('ArrowDown'); await T.keyboard.press('ArrowDown'); await T.waitForTimeout(100);
  check('G19-2 bàn phím: phím mũi tên đổi loại sang Ngày học, mốc gợi ý đổi theo (2,5)', (await T.$eval('[name=tcLoai]:checked', (x) => x.value)) === 'NGAY' && +(await T.inputValue('#tcMuc')) === goiY(2.5, 12), await T.inputValue('#tcMuc'));
  await T.keyboard.press('ArrowUp'); await T.keyboard.press('ArrowUp');
  check('G19-2 mọi ô nhập có nhãn gắn đúng', (await T.$$eval('.gm-tc-form input, .gm-tc-form select', (x) => x.filter((e) => !(e.labels && e.labels.length)).map((e) => e.id || e.name))).length === 0);
  checkLoi('KT-5', 'G19-2 nhóm chọn "Cả lớp cùng" có tên cho trình đọc màn hình (fieldset hoặc role=radiogroup)', !!(await T.$('.gm-tc-form fieldset legend, .gm-tc-form [role=radiogroup][aria-label], .gm-tc-form [role=radiogroup][aria-labelledby]')));
  for (const [o, v, re] of [['#tcDen', '25/01/2027', /7 đến 31 ngày/], ['#tcDen', '31/02/2027', /Ngày kết thúc|7 đến 31/], ['#tcMuc', '5', /10 đến 5000/]]) { const cu = await T.inputValue(o); await T.fill(o, v); await T.click('#tcLuu'); await T.waitForTimeout(450); check(`G19-2 nhập sai ${o === '#tcMuc' ? 'mốc' : 'ngày'} "${v}": báo lỗi, không mất chữ đã nhập`, re.test(await txt(T, '.toast-wrap')) && (await T.inputValue(o)) === v, await txt(T, '.toast-wrap')); await T.fill(o, cu); await T.waitForTimeout(100); }
  const HUA = 'Thầy sẽ chữa trọn một đề do cả lớp bình chọn, kèm buổi giải đáp & <b>quà</b> nhỏ cho các bạn cùng góp câu nhé cả lớp!';
  const hua = HUA; if (hua.length < 110 || hua.length > 120) throw new Error('lời hứa mẫu dài ' + hua.length); await T.fill('#tcMuc', '20'); await T.fill('#tcHua', hua); await soat(T, 'G19-2', '.gm-tc-form', 'màn 7 (mở thử thách)', 'g2-mo', { kt: 'KT-4' });
  T.lenh = {}; await T.evaluate(() => { const x = document.getElementById('tcLuu'); for (let i = 0; i < 5; i++) x.click(); }); await T.waitForSelector('#tcCt'); check('G19-2 bấm Mở 5 lần liền: gửi một lệnh, sang trang chi tiết 0 / 20 câu sửa', T.lenh.adminThuThachLuu === 1 && /0\/ 20 câu sửa/.test(await txt(T, '#tcCt')), J(T.lenh) + await txt(T, '#tcCt'));
  await thay('adminThuThachLuu', { tc: { lop: LOP, loai: 'SUA', muc: 5000, den: '19/02/2027', loiHua: 'X'.repeat(60) + ' ' + 'ữ'.repeat(59) } });
  await thay('adminThuThachLuu', { tc: { lop: '12A2', loai: 'BAI', muc: 30, den: '27/01/2027', loiHua: '' } });
  await hook(`tc?sid=${dai[0].id}&gop=2500`); await hook(`tc?sid=${dai[1].id}&gop=2499`); await hook(`tc?sid=${k2.id}&gop=26`);

  // G19-3 trang chủ (màn 1) và sửa câu trong Sổ tay thật (màn 3)
  await hook(`tc?sid=${b.id}&gop=11`); await toi(A, '#/', '#tcHome'); const d1 = await txt(A, '#tcHome');
  check('G19-3 màn 1: đúng một hàng "Thử thách lớp 12A1 · 11/20 câu sửa · em góp 0" trong danh sách trang chủ', /Thử thách lớp 12A1\s*11\/20 câu sửa · em góp 0/.test(d1) && (await A.$$('#homeDs #tcHome')).length === 1, d1);
  await soat(A, 'G19-3', '#tcHome', 'màn 1', 'g3-trang-chu'); await A.focus('#tcHome'); await A.keyboard.press('Enter'); await A.waitForSelector('#tcLop'); check('G19-3 bàn phím: Enter ở dòng thử thách mở trang Thử thách', /thu-thach/.test(A.url()));
  const l1 = await txt(A, '#tcLop'); check('G19-3 thẻ lớp: tổng, số bạn đã góp, phần của em, cần góp từ 2 câu để được +50 XP, lời hứa không thành thẻ HTML', /11 \/ 20 câu/.test(l1) && new RegExp(`1/${si} bạn đã góp`).test(l1) && /Em góp 0 câu/.test(l1) && /Góp từ 2 câu thì được \+50 XP/.test(l1) && l1.includes('<b>quà</b>'), l1);
  check('G19-3 không có tên bạn nào', !hs.some((h) => h.id !== a.id && l1.includes(h.hoTen))); await soat(A, 'G19-3', '#tcThang, #tcLop, #tcTem', 'màn 2 (có thử thách lớp, lời hứa 120 ký tự)', 'g3-thu-thach', { ktMau: 'KT-6' });
  check('G19-3 nút trong thẻ dẫn thẳng tới Sổ tay', (await A.getAttribute('#tcGo', 'href')) === '#/so-tay');
  await suaTrenUi(A); const k1 = await txt(A, '#gmXp'), g1 = +(k1.match(/Em góp (\d+) câu cho lớp/) || [0, 0])[1], xm = +(k1.match(/Khắc phục (\d+) câu trong Sổ tay/) || [0, 0])[1], tong1 = 11 + g1;
  const mau1 = (await em(a, 'notebook')).items.filter((x) => x.mau !== 'do').length;
  check('G19-3 màn 3: số câu góp = số câu "Khắc phục" trong ô phần thưởng = số câu đổi màu trong Sổ tay (hơn 0)', g1 > 0 && g1 === xm && g1 === mau1, J([g1, xm, mau1]));
  check('G19-3 màn 3: "Em góp n câu cho lớp: (11 + n)/20" và "Cả lớp còn … câu, tới 31/01"', k1.includes(`Em góp ${g1} câu cho lớp: ${tong1}/20`) && k1.includes(`Cả lớp còn ${20 - tong1} câu, tới 31/01`), k1);
  check('G19-3 màn 3: qua mốc 7 ngày: dòng +20 và "7/21 ngày học trong tháng 1, còn 7 ngày học nữa là tới mốc 14"', /Mốc 7 ngày học trong tháng\s*\+20/.test(k1) && /7\/21 ngày học trong tháng 1/.test(k1) && /Còn 7 ngày học nữa là tới mốc 14/.test(k1), k1);
  await soat(A, 'G19-3', '#tcResThang, #tcResLop', 'màn 3 (trang kết quả)', 'g3-ket-qua', { khongCham: true });
  await toi(A, '#/', '#tcHome'); check('G19-3 về trang chủ: dòng thử thách tăng từ 11 lên 11 + n, em góp n', (await txt(A, '#tcHome')).includes(`${tong1}/20 câu sửa · em góp ${g1}`), await txt(A, '#tcHome')); check('G19-3 lớp chưa đạt: không có khung chúc mừng', !(await A.$('#tcPop')));
  const B = await moTrang(browser); await vao(B, b); await toi(B, '#/', '#tcHome'); check('G19-3 bạn cùng lớp cũng thấy tổng mới, và phần của mình', (await txt(B, '#tcHome')).includes(`${tong1}/20 câu sửa · em góp 11`));

  // G19-4 tên lớp dài, số lớn 5000
  const L = await moTrang(browser, { width: 360, height: 740 }); await vao(L, dai[0]); await toi(L, '#/', '#tcHome'); const lx = await txt(L, '#tcHome');
  check('G19-4 tên lớp dài, số lớn: trang chủ ghi "4.999/5.000 câu sửa · em góp 2.500"', lx.includes(LOP) && /4\.999\/5\.000 câu sửa · em góp 2\.500/.test(lx), lx); await soat(L, 'G19-4', '#tcHome', 'tên lớp dài ở trang chủ', 'g4-dai');
  await toi(L, '#/thanh-tich/thu-thach', '#tcLop'); check('G19-4 còn thiếu 1 câu: thanh ghi 99%, không làm tròn thành 100%', (await L.getAttribute('#tcLop [role=img]', 'aria-label')) === '99%'); await soat(L, 'G19-4', '#tcLop', 'thẻ lớp, lời hứa 120 ký tự không dấu cách', 'g4-dai-the', { ktMau: 'KT-6' });

  // G19-5 lớp đạt mốc, khung chúc mừng (màn 4)
  await den('2027-01-24'); await hook(`tc?sid=${c.id}&gop=1`); await hook(`tc?sid=${b.id}&gop=${13 - g1}`); await hook(`tc?sid=${d.id}&gop=5`); // tối đa mỗi em ⌈80 / 7⌉ = 12
  await vao(A, a); await toi(A, '#/', '#tcHome'); check('G19-5 trước khi đạt: 19/20', /19\/20/.test(await txt(A, '#tcHome')), await txt(A, '#tcHome'));
  await suaTrenUi(A); const k2x = await txt(A, '#gmXp'); check('G19-5 trang kết quả: "Lớp 12A1 vừa đạt mốc 20 câu sửa!", +50 XP có dòng riêng', /Lớp 12A1 vừa đạt mốc 20 câu sửa/.test(k2x) && /Lớp đạt mốc thử thách\s*\+50/.test(k2x), k2x);
  await A.goto(S.base + '/#/'); await A.waitForSelector('#tcPop', { timeout: 10000 }); await A.waitForTimeout(300); const pop = await txt(A, '.modal');
  check('G19-5 màn 4: 4 bạn cùng nhau đạt 20 câu sửa, sớm 7 ngày, +50 XP, lời hứa đủ chữ', /4 bạn cùng nhau đạt 20 câu sửa, sớm 7 ngày/.test(pop) && /\+50 XP/.test(pop) && pop.includes(hua.trim()), pop);
  const hop = await A.evaluate(() => { const m = document.querySelector('.modal'), d = m.closest('[role=dialog]') || m.querySelector('[role=dialog]'); return { vai: !!d, trong: m.contains(document.activeElement), ten: d && (d.getAttribute('aria-label') || d.getAttribute('aria-labelledby')) }; });
  check('G19-5 khung là hộp thoại (role=dialog), con trỏ bàn phím nằm trong khung', hop.vai && hop.trong, J(hop)); await soat(A, 'G19-5', '.modal', 'màn 4 (khung chúc mừng)', 'g5-dat-moc');
  await A.keyboard.press('Escape'); await A.waitForTimeout(300); check('G19-5 phím Esc đóng khung', !(await A.$('#tcPop')));
  for (const h of ['#/', '#/thanh-tich/thu-thach', '#/']) await toi(A, h, '#app .card'); await vao(A, a); await A.waitForTimeout(500); check('G19-5 tải lại 3 lần, đăng nhập lại trên cùng máy: khung không hiện lại', !(await A.$('#tcPop')));
  const A2 = await moTrang(browser); await vao(A2, a); await A2.waitForTimeout(700); checkLoi('KT-1', 'G19-5 em mở bằng máy khác (điện thoại rồi máy tính): khung chúc mừng không hiện lần hai', !(await A2.$('#tcPop')), 'hiện lại, vẫn ghi "+50 XP"'); await A2.context().close();
  await toi(B, '#/', '#tcPop'); check('G19-5 bạn đã góp đủ mở web sau: khung chúc mừng kèm "+50 XP"', (await txt(B, '#tcPop')).includes(`Em góp ${13 - g1} câu · +50 XP`), await txt(B, '#tcPop')); await B.click('.modal [data-close="ok"]'); await toi(B, '#/thanh-tich/thu-thach', '#tcLop'); check('G19-5 trang Thử thách của bạn: "đã đạt", đã nhận +50 XP, không hiện khung lần hai', /✓ đã đạt/.test(await txt(B, '#tcLop')) && /Em đã nhận \+50 XP/.test(await txt(B, '#tcLop')) && !(await B.$('#tcPop')));
  const C = await moTrang(browser, null, true); await vao(C, c); await C.waitForSelector('#tcPop'); check('G19-5 bạn góp thiếu 1 câu: khung mời "góp thêm 1 câu trước hết ngày 31/01", không trách', /góp thêm 1 câu trước hết ngày 31\/01 thì cũng được \+50 XP/.test(await txt(C, '#tcPop')), await txt(C, '#tcPop')); await C.click('.modal [data-close="ok"]'); await toi(C, '#/', '#tcHome'); check('G19-5 bạn góp thiếu: trang chủ nhắc "Góp thêm 1 câu để nhận +50 XP"', /[Đđ]ã đạt 20 câu sửa! Góp thêm 1 câu để nhận \+50 XP/.test(await txt(C, '#tcHome')), await txt(C, '#tcHome'));

  // G19-6 thầy: danh sách, chi tiết, sửa, kết thúc sớm (màn 6, 8)
  await vaoThayLai(T); await gv(T, '#/hoc-sinh/thu-thach', '#tcXong'); check('G19-6 màn 6: hai lớp đang mở, 12A1 ở "Đã xong ✓ Đạt 24/01"', (await T.$$('#tcDang tbody tr')).length === 2 && /12A1.*✓ Đạt 24\/01/.test(await txt(T, '#tcXong')), await txt(T, '#tcXong')); check('G19-6 màn 6: số lớn có dấu chấm nghìn, 4.999 (99%)', /5\.000 câu sửa/.test(await txt(T, '#tcDang')) && /4\.999 \(99%\)/.test(await txt(T, '#tcDang')), await txt(T, '#tcDang')); await soat(T, 'G19-6', '#tcDang, #tcXong, #tcThangGv', 'màn 6 (danh sách)', 'g6-danh-sach', { kt: 'KT-4' });
  await T.click('#tcXong a'); await T.waitForSelector('#tcEm'); const em8 = await T.$$eval('#tcEm tbody tr', (r) => r.map((x) => x.innerText.replace(/\s+/g, ' '))), tong8 = await txt(T, '#tcCt .stat');
  check('G19-6 màn 8: đủ sĩ số, xếp theo số đã góp, ghi "chưa góp" và "chưa đủ 2"', em8.length === si && em8.some((x) => /chưa đủ 2/.test(x)) && em8.filter((x) => /chưa góp/.test(x)).length === si - 4 && em8.map((x) => +(x.match(/(\d+) \d+$/) || [0, 0])[1]).every((n, i, k) => !i || k[i - 1] >= n), J(em8)); check('G19-6 màn 8: cộng các em (có trần) = tổng lớp', em8.reduce((s, x) => s + Math.min(12, +x.match(/(\d+) \d+$/)[1]), 0) === +tong8.match(/^(\d+)/)[1], tong8); await soat(T, 'G19-6', '#tcCt, #app .card', 'màn 8 (chi tiết, đã đạt)', 'g6-chi-tiet', { kt: 'KT-4' });
  await gv(T, '#/hoc-sinh/thu-thach', '#tcDang'); await T.click('#tcDang tr:has-text("12A2") a'); await T.waitForSelector('#tcSua'); await soat(T, 'G19-6', '#tcCt', 'màn 8 (đang chạy)', null, { kt: 'KT-4' }); await T.click('#tcSua'); await T.waitForSelector('#tcLuu'); check('G19-6 sửa: đã có em góp thì khóa loại, nói rõ lý do; ghi "Từ 20/01/2027 tới"', (await T.$$('#tcLoai input:disabled')).length === 2 && /không đổi loại được/.test(await txt(T, '.gm-tc-form')) && /Từ 20\/01\/2027 tới/.test(await txt(T, '.gm-tc-form'))); await T.fill('#tcMuc', '40'); await T.click('#tcLuu'); await T.waitForSelector('#tcCt'); check('G19-6 sửa mốc 30 → 40: lưu được', /\/ 40 bài nghiêm túc/.test(await txt(T, '#tcCt')));

  // G19-7 hết hạn chưa đạt (màn 5)
  await den('2027-01-28'); const D = await moTrang(browser); await vao(D, k2); await toi(D, '#/', '#gmHome'); check('G19-7 hết hạn chưa đạt: trang chủ bỏ dòng thử thách, không có khung chúc mừng', !(await D.$('#tcHome')) && !(await D.$('#tcPop')));
  await toi(D, '#/thanh-tich/thu-thach', '#tcLop'); const het = await txt(D, '#tcLop'); check('G19-7 màn 5: "Lớp đã đi được 65% đường", phần em đã góp 26 bài, không phạt, không nêu tên, không còn nút', /Lớp đã đi được 65% đường/.test(het) && /Em góp 26 bài/.test(het) && !(await D.$('#tcGo')) && !/phạt|chưa góp|tiếc/i.test(het), het); await soat(D, 'G19-7', '#tcLop', 'màn 5 (hết hạn)', 'g7-het-han', { ktMau: 'KT-6' });
  await gvLai(T); check('G19-7 thầy: thử thách hết hạn nằm ở "Đã xong", 26 (65%)', /12A2.*26 \(65%\)/.test(await txt(T, '#tcXong')), await txt(T, '#tcXong'));
  await T.click('#tcDang a[href*="/xem/"]'); await T.waitForSelector('#tcKet'); await T.click('#tcKet'); await T.waitForSelector('.modal'); check('G19-7 kết thúc sớm: hỏi lại, nói rõ không có thưởng', /không có thưởng/.test(await txt(T, '.modal'))); await T.keyboard.press('Escape'); await T.waitForTimeout(300); check('G19-7 bấm Esc: không kết thúc', !!(await T.$('#tcKet')) && !T.lenh.adminThuThachKet); await T.click('#tcKet'); await T.click('.modal [data-close="ok"]'); await T.waitForSelector('#tcDang'); await vao(L, dai[0]); await toi(L, '#/', '#gmHome'); check('G19-7 sau khi thầy kết thúc sớm: em không còn thấy thử thách', !(await L.$('#tcHome')));

  // G19-8 đủ 21 ngày, tháng mới, nước rút
  await hook(`ch?sid=${a.id}&hoc=${Array.from({ length: 20 }, (_, i) => -1 - i).join(',')}&so=20&max=20&the=1`); const s9 = await em(a, 'practiceStart', { kieu: 'TU_TAO', so: { TN: 6 }, phut: 10 }), q9 = qidsCua(s9.attemptToken), d9 = await hook('nrdap?ma=' + enc(q9.join(','))), t9 = {}; q9.forEach((m, i) => { t9[i + 1] = d9[m].dap; }); await hook('tua?ms=300000'); await em(a, 'submitExam', { attemptToken: s9.attemptToken, answers: t9 });
  await vao(A, a); await toi(A, '#/thanh-tich/thu-thach', '#tcTem'); check('G19-8 đủ 21 ngày: ✓ ba mốc, "đã đạt thử thách tháng này", tem 1/2027 (hoặc 01/2027)', (await A.$$('.gm-tc-xl .co')).length === 3 && /đã đạt thử thách tháng này/.test(await txt(A, '#tcThang')) && /Tem\s*0?1\/2027/.test(await txt(A, '#tcTem')), await txt(A, '#tcTem')); await soat(A, 'G19-8', '#tcThang, #tcTem', 'đủ 21 ngày, có tem', 'g8-tem');
  await den('2027-02-01'); await hook('set?k=CHUOI_NGAY_NGHI&v=' + enc('03/02/2027-12/02/2027')); await vao(A, a); await toi(A, '#/thanh-tich/thu-thach', '#tcTem'); const t2 = await txt(A, '#tcThang'); check('G19-8 tháng 2 nghỉ Tết 10 ngày: 0/14 ngày học, mốc 5 / 10 / 14, giải thích vì có 10 ngày nghỉ; tem tháng 1 còn', /0\/14 ngày học/.test(t2) && /5 ngày.*10 ngày.*14 ngày/.test(t2) && /có 10 ngày nghỉ nên mục tiêu là 14 ngày/.test(t2) && /Tem\s*0?1\/2027/.test(await txt(A, '#tcTem')), t2); check('G19-8 lịch tháng 2: 28 ô, 10 ô "ngày nghỉ"', (await A.$$('#tcLich span')).length === 28 && (await A.$$('#tcLich [aria-label*="nghỉ"]')).length === 10);
  await thay('adminKyThi', { op: 'luu', ky: { ten: 'Thi thử tốt nghiệp', ngay: '20/02/2027', lop: '12', soNgay: '' } }); await thay('adminThuThachLuu', { tc: { lop: '12A1', loai: 'BAI', muc: 40, den: '20/02/2027', loiHua: '' } }); await vao(A, a); await toi(A, '#/', '#nrHome'); check('G19-8 lúc nước rút: vẫn còn dòng thử thách trong thẻ nhân vật, thẻ Nước rút riêng, không chồng nhau', !!(await A.$('#homeDs #tcHome')) && await A.evaluate(() => { const x = document.querySelector('#tcHome').getBoundingClientRect(), y = document.querySelector('#nrHome').getBoundingClientRect(); return x.bottom <= y.top + 1 || y.bottom <= x.top + 1; })); await soat(A, 'G19-8', '#tcHome', 'trang chủ lúc nước rút', 'g8-nuoc-rut', { khongCham: true });
  // mất mạng ở trang Thử thách
  const truoc = errors.length; await toi(A, '#/thanh-tich', '#gmHero'); await A.route('**/exec', (r) => (/"thuThach"/.test(r.request().postData() || '') ? r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":false,"error":"Máy chủ đang bận, em thử lại nhé."}' }) : r.continue())); await A.evaluate(() => { location.hash = '#/thanh-tich/thu-thach'; }); await A.waitForFunction(() => /đang bận/.test(document.querySelector('#app').innerText), null, { timeout: 15000 }).catch(() => {}); check('G19-8 máy chủ báo bận khi mở trang Thử thách: có lời báo, còn các tab để đi tiếp', /đang bận/.test(await txt(A, '#app')) && !!(await A.$('#app a[href="#/thanh-tich"]')) && errors.length === truoc); await A.unroute('**/exec');
}
const vaoThayLai = async (p) => { await p.evaluate(() => localStorage.clear()); await p.goto('about:blank'); await vaoThay(p).catch(async () => { await p.goto(S.base + '/admin.html#/'); await p.waitForSelector('text=Bài nộp mới nhất'); }); };
const gvLai = async (p) => { await vaoThayLai(p); await gv(p, '#/hoc-sinh/thu-thach', '#tcXong'); p.lenh = {}; };

async function mayCu(browser) {
  S = await moMayChu(PORT_OLD, { SERVER_COMPAT: '1.8.0' }); const O = await moTrang(browser); await vao(O, { id: 'HS0001', pin: '0101', lop: '12A1' });
  check('G19-9 máy chủ 1.8.0: trang chủ không có dòng thử thách', !(await O.$('#tcHome'))); await O.goto(S.base + '/#/thanh-tich/thu-thach'); await O.reload(); await O.waitForTimeout(900); check('G19-9 gõ thẳng #/thanh-tich/thu-thach: không trang trắng, không gọi lệnh mới', !(await O.$('#tcThang')) && (await txt(O, '#app')).length > 20 && !O.lenh.thuThach, await txt(O, '#app'));
  const T = await moTrang(browser, { width: 1280, height: 800 }); await vaoThay(T); await T.goto(S.base + '/admin.html#/hoc-sinh/thu-thach'); await T.reload(); await T.waitForTimeout(1000); check('G19-9 trang thầy: không có tab Thử thách, vẫn hiện danh sách học sinh', !/Thử thách/.test(await txt(T, '#app')) && !T.lenh.adminThuThach && (await txt(T, '#app')).length > 30); await T.goto(S.base + '/admin.html#/cai-dat'); await T.waitForSelector('#btnSaveSet'); check('G19-9 cài đặt máy chủ cũ: không có mục thử thách', !(await T.$('[data-k="CHO_THU_THACH"]')));
}
(async () => {
  const browser = await chromium.launch(), t0 = Date.now();
  try { if (process.env.ONLY !== 'cu') await mayMoi(browser); if (process.env.ONLY !== 'moi') await mayCu(browser); } catch (e) { errors.push('DỪNG GIỮA CHỪNG: ' + String(e.stack || e).slice(0, 900)); }
  await browser.close(); con.forEach((p) => { p.removeAllListeners('exit'); p.kill(); });
  console.log(results.join('\n')); console.log(`\npha19-kiem-thu.e2e: ${results.filter((r) => r[0] === '✓').length} đạt, ${results.filter((r) => r[0] === '✗').length} không đạt, ${notes.length} ghi nhận, ${Math.round((Date.now() - t0) / 1000)} giây`);
  if (notes.length) console.log('GHI NHẬN:\n- ' + notes.join('\n- ')); if (errors.length) { console.error('\nKHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); } process.exit(0);
})();
