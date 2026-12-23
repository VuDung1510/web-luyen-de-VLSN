// Kiểm thử độc lập Pha 20 (vai KIỂM THỬ): dọn giao diện học sinh, Sửa câu sai một nút (docs/spec/pha-20-don-giao-dien.md, TC-20.1 → TC-20.9).
// Tự mở và tự tắt dev-server ở PORT (8860); phần máy chủ cũ ở PORT_OLD (8861). Mỗi phần tối đa khoảng 1 phút, 1 trình duyệt:
//   NODE_PATH=$(npm root -g) node tests/pha20-kiem-thu.e2e.js               chạy lần lượt mọi phần
//   PHAN=home,de,menu,tat,ketqua,sua,mang,cu node tests/pha20-kiem-thu.e2e.js   chỉ chạy các phần nêu tên
// SHOTS=<thư mục ảnh> (mặc định thư mục tạm của máy, không ghi vào repo). KATEX_DIST=<…/katex/dist> nếu muốn thấy công thức.
// Mật khẩu đọc từ nhật ký dev-server lúc chạy, PIN giả lấy từ /__hs. Dữ liệu tự soạn.
'use strict';
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = +(process.env.PORT || 8860), PORT_OLD = +(process.env.PORT_OLD || 8861);
const SHOTS = path.resolve(process.env.SHOTS || path.join(os.tmpdir(), 'vlsn-pha20-kiem-thu'));
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');
const CHON = (process.env.PHAN || '').split(',').map((x) => x.trim()).filter(Boolean);
fs.mkdirSync(SHOTS, { recursive: true });
const J = JSON.stringify, HAN = 12000, NGAY = 864e5;
const loi = [], kq = [], ghi = [];
const check = (ten, dk, tin) => { kq.push((dk ? '✓ ' : '✗ ') + ten + (dk || tin == null ? '' : ' — ' + String(tin).slice(0, 700))); if (!dk) loi.push(ten + (tin == null ? '' : ': ' + String(tin).slice(0, 700))); return !!dk; };
const note = (s) => ghi.push(String(s).slice(0, 900));
const doi = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- máy chủ giả ----------
const con = new Set();
process.on('exit', () => con.forEach((p) => p.kill()));
['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => process.exit(1)));
let S; // máy chủ đang dùng { base, mk, p }
function moMayChu(port, env) {
  return new Promise((xong, hong) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(port)], { env: Object.assign({}, process.env, { PORT: String(port) }, env), stdio: ['ignore', 'pipe', 'pipe'] });
    con.add(p); let ra = '';
    const nhan = (b) => { ra += b; const m = ra.match(/mật khẩu: (.*?)\)/); if (m) { S = { base: 'http://localhost:' + port, mk: m[1], p }; xong(S); } };
    p.stdout.on('data', nhan); p.stderr.on('data', nhan);
    p.on('exit', (c) => { con.delete(p); hong(new Error('dev-server dừng (' + c + '): ' + ra.slice(0, 300))); });
    setTimeout(() => hong(new Error('dev-server không lên: ' + ra.slice(0, 300))), 40000);
  });
}
const tatMayChu = (s) => new Promise((r) => { s.p.once('exit', r); s.p.kill(); });
const DU = { CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'CO', CHO_NHOM: 'CO', CHO_HUY_HIEU: 'CO', CHO_THU_THACH: 'CO', CHO_LUYEN_TAP: 'CO', BAT_SO_TAY: 'CO', HIEN_BANG_XEP_HANG: 'CO' };
const moi = (o, env) => moMayChu(PORT, Object.assign({ HS_MAU: '6', SETTINGS_JSON: J(Object.assign({}, DU, o || {})) }, env));
const hook = (q) => (/^tua/.test(q) && (tkGv = {}), fetch(S.base + '/__' + q).then((r) => r.json())); // tua đồng hồ thì phiên của thầy hết hạn
async function goiTho(action, body) { return fetch(S.base + '/exec', { method: 'POST', body: J(Object.assign({ action }, body)) }).then((x) => x.json()); }
async function goi(action, body) { const r = await goiTho(action, body); if (!r.ok) throw new Error(action + ': ' + r.error); return r.data; }
const tkEm = async (h) => (await goi('loginPin', { studentId: h.id, pin: h.pin })).token;
const em = async (h, a, b) => goi(a, Object.assign({ token: await tkEm(h) }, b));
let tkGv = {};
const thay = async (a, b) => { tkGv[S.base + S.mk] = tkGv[S.base + S.mk] || (await goi('loginAdminPassword', { password: S.mk })).token; return goi(a, Object.assign({ token: tkGv[S.base + S.mk] }, b)); };
/** Giờ đóng/mở như trang quản trị lưu (ISO), sau "gio" giờ kể từ lúc này. */
const luc = (gio) => new Date(Date.now() + gio * 36e5).toISOString();
/** Cùng giờ đó, dạng dd/MM/yyyy HH:mm giờ VN như khi thầy gõ tay trên Google Sheet (máy chủ nhận cả hai dạng). */
const lucSheet = (gio) => { const d = new Date(Date.now() + gio * 36e5 + 7 * 36e5), z = (n) => String(n).padStart(2, '0'); return `${z(d.getUTCDate())}/${z(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`; };
const DAP = ['A', 'B', 'C', 'D', 'A', 'B'];
const cauTu = (n, ma, them) => Array.from({ length: n }, (_, i) => Object.assign({ loai: 'TN', phan: 1, noiDung: `[${ma}] Câu tự soạn số ${i + 1}: vật nặng ${100 + i} g dao động, tìm chu kì.`, A: ma + ' A' + (i + 1), B: ma + ' B' + (i + 1), C: ma + ' C' + (i + 1), D: ma + ' D' + (i + 1), dapAn: DAP[i % 6], loiGiai: 'Lời giải tự soạn.', chuDe: 'Dao động', mucDo: 'TH' }, them || {}));
/** Thầy tạo đề; trả id. */
async function de(ten, o, cau) {
  o = o || {};
  const r = await thay('adminSaveExam', { exam: Object.assign({ tieuDe: ten, trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY', loaiDe: 'KIEM_TRA', soLanLam: 0, lop: '', batDau: '', ketThuc: '' }, o), questions: cau || cauTu(4, 'M' + ten.slice(0, 3)) });
  return r.id || r.examId || (r.exam && r.exam.id);
}
async function doiDe(id, o) { const e = await thay('adminGetExam', { examId: id }); return thay('adminSaveExam', { exam: Object.assign({}, e.exam, o), questions: e.questions }); }
const xoaDe = (id) => thay('adminDeleteExam', { examId: id });
/** Em làm đề qua máy chủ, sai các câu stt nêu trong "sai". */
async function lamDe(h, id, sai) {
  const tk = await tkEm(h), s = await goi('startExam', { token: tk, examId: id, mucTieu: '5' }), a = {};
  const g = (await thay('adminGetExam', { examId: id })).questions;
  s.questions.forEach((q) => { const d = g.find((x) => +x.stt === +q.stt).dapAn, ds = q.loai === 'DS', tl = q.loai === 'TL', hong = (sai || []).includes(+q.stt); a[q.stt] = ds ? String(d).split('').map((c) => (hong ? (c === 'D' ? 'S' : 'D') : c)) : tl ? (hong ? '99999' : String(d)) : hong ? (d === 'A' ? 'B' : 'A') : d; });
  return goi('submitExam', { token: tk, attemptToken: s.attemptToken, answers: a });
}

const pinTu = (ngaySinh) => ngaySinh.slice(0, 2) + ngaySinh.slice(3, 5); // PIN mặc định là ngày + tháng sinh
/** Thầy thêm một học sinh giả; trả { id, lop, hoTen, pin }. */
async function themHs(hoTen, lop, ngaySinh) {
  await thay('adminSaveStudent', { student: { hoTen, lop, ngaySinh } });
  const d = await thay('adminListStudents', {}), l = Array.isArray(d) ? d : d.students || d.hocSinh;
  return { id: l.find((x) => x.hoTen === hoTen).id, lop, hoTen, pin: pinTu(ngaySinh) };
}

// ---------- trình duyệt ----------
let B;
async function trang(o) {
  o = o || {};
  const ctx = await B.newContext(Object.assign({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Ho_Chi_Minh', colorScheme: 'light' }, o));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await ctx.route(/cdnjs\.cloudflare\.com|jsdelivr/, (r) => { const f = path.join(KATEX, r.request().url().replace(/^.*\/KaTeX\/[^/]+\//, '').split('?')[0]); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f }) : r.fulfill({ status: 200, body: '' }); });
  return them(ctx);
}
async function them(ctx) {
  const p = await ctx.newPage();
  p.setDefaultTimeout(HAN); p.setDefaultNavigationTimeout(HAN);
  p.on('pageerror', (e) => loi.push('LỖI JS trên trang ' + p.url().replace(/^.*#/, '#') + ': ' + e.message));
  p.on('dialog', (d) => { p.hop = (p.hop || []).concat(d.message()); d.accept().catch(() => {}); });
  p.lenh = {}; p.on('request', (r) => { if (r.method() === 'POST') { try { const a = JSON.parse(r.postData()).action; p.lenh[a] = (p.lenh[a] || 0) + 1; } catch (e) { /* bỏ qua */ } } });
  return p;
}
async function vao(p, h) {
  await p.goto(S.base + '/'); await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' }); await p.selectOption('#selClass', h.lop);
  await p.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' }); await p.selectOption('#selStudent', h.id);
  await p.fill('#pin', h.pin); await p.click('#btnLogin'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(300);
}
/** Mở một trang với dữ liệu mới từ máy chủ (bỏ đệm). */
async function toi(p, hash, sel) {
  await p.evaluate(() => { if (window.App && App.clearCache) App.clearCache(); });
  await p.goto(S.base + '/' + hash); await p.reload();
  await p.waitForSelector(sel || '#app > *'); await p.waitForFunction(() => { const s = document.querySelector('#syncPill'); return !s || s.classList.contains('hidden'); }).catch(() => {}); await p.waitForTimeout(250);
}
const shot = (p, ten, full) => p.screenshot({ path: path.join(SHOTS, ten + '.png'), fullPage: !!full });
const chu = (p, s) => p.evaluate((x) => { const e = document.querySelector(x); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s || '#app');
const hien = (p, s) => p.evaluate((x) => [...document.querySelectorAll(x)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }), s);
/** Phần tử ra ngoài màn hình, chữ bị cắt mất trong nút, địa chỉ hỏng. */
const soi = (p) => p.evaluate(() => {
  const w = document.documentElement.clientWidth, o = [];
  if (document.documentElement.scrollWidth > w + 1) o.push('trang rộng ' + document.documentElement.scrollWidth + '/' + w);
  document.querySelectorAll('.topbar *, #app *, .modal *').forEach((e) => {
    const b = e.getBoundingClientRect(); if (!b.width || !b.height || e.closest('svg') || e.closest('.sr-only')) return;
    let c = e.parentElement, cuon = false; for (; c && c !== document.body; c = c.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(c).overflowX)) cuon = true;
    if (!cuon && (b.right > w + 1 || b.left < -1)) o.push('ra ngoài: ' + e.tagName + '.' + e.className + ' ' + Math.round(b.left) + '→' + Math.round(b.right));
    if (/^(A|BUTTON)$/.test(e.tagName) && getComputedStyle(e).overflowX === 'hidden' && getComputedStyle(e).textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 2) o.push('chữ bị cắt: ' + e.innerText.slice(0, 40));
  });
  return o.slice(0, 5);
});
const xau = (p) => p.evaluate(() => {
  const o = [], t = document.querySelector('#app').innerText.match(/undefined|NaN|\[object|\$\{|&(amp|lt|gt|quot|#39);|Infinity/g); if (t) o.push('chữ hỏng ' + t.join());
  document.querySelectorAll('#app a[href], .topbar a[href]').forEach((a) => { const h = a.getAttribute('href'); if (/\$\{|undefined|null|NaN/.test(h) || h === '#' || h === '') o.push('địa chỉ hỏng "' + h + '" ở nút "' + a.innerText.trim() + '"'); });
  return o; });
/** Chữ cấm ở A7. */
const CAM = /(^|[^\p{L}])(pool|chip|lên màu|điểm gốc)(?=$|[^\p{L}])/iu;
const daSoi = new Set();
async function camChu(p, ten) {
  const t = await p.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label],[title],[placeholder]')].map((e) => [e.getAttribute('aria-label'), e.getAttribute('title'), e.getAttribute('placeholder')].join(' ')).join(' '));
  const m = t.match(CAM); check(`TC-20.8 ${ten}: không có "pool", "chip", "lên màu", "điểm gốc"`, !m, m && t.slice(Math.max(0, m.index - 40), m.index + 40));
  (t.match(/[^.\n]*(^|[^\p{L}])[Bb]ạn(?=$|[^\p{L}])[^.\n]*/gu) || []).forEach((x) => { x = x.trim().slice(0, 140); if (x && !daSoi.has(x)) { daSoi.add(x); note('có chữ "bạn" ở ' + ten + ': ' + x); } });
}
/** Soi một trang ở các cỡ máy, sáng và tối, chữ 130%. */
async function nhieuCo(p, ten, ma, anh) {
  const cu = p.viewportSize(), ds = [];
  for (const [w, h, to, toiMau] of [[390, 844, 0, 0], [360, 640, 0, 0], [360, 640, 1, 0], [1280, 800, 0, 1]]) {
    await p.setViewportSize({ width: w, height: h }); await p.emulateMedia({ colorScheme: toiMau ? 'dark' : 'light' });
    await p.evaluate((x) => { document.documentElement.style.fontSize = x ? '130%' : ''; }, to); await p.waitForTimeout(150);
    (await soi(p)).forEach((x) => ds.push(`${w}${to ? ' chữ 130%' : ''}: ${x}`));
    if (anh) await shot(p, `${anh}-${w}${to ? '-to130' : ''}${toiMau ? '-toi' : ''}`, true);
  }
  await p.evaluate(() => { document.documentElement.style.fontSize = ''; }); await p.emulateMedia({ colorScheme: 'light' }); await p.setViewportSize(cu);
  check(`${ma} ${ten}: 390, 360, 360 chữ 130%, 1280 px không tràn, không cắt chữ`, !ds.length, J(ds));
  const x = await xau(p); check(`${ma} ${ten}: không có chữ hỏng, địa chỉ hỏng`, !x.length, J(x));
}
/** Bấm một nút mở bài luyện: thử bấm đúp (hộp mục tiêu không được tắt mất, không tạo hai bài), rồi vào tới bài làm. */
async function moBai(p, nut, ten, dup) {
  const truoc = p.lenh.practiceStart || 0, con1 = async () => (await hien(p, '.modal')) || (await hien(p, '#btnSubmit'));
  if (dup) { await nut.dblclick().catch(() => {}); await p.waitForTimeout(900); check(`Bấm đúp "${ten}": hộp mục tiêu còn mở hoặc đã vào bài`, await con1(), 'hộp mục tiêu vừa hiện đã tắt, em không thấy gì xảy ra'); }
  if (!(await con1())) { await nut.click(); await p.waitForFunction(() => document.querySelector('.modal, #btnSubmit')).catch(() => {}); }
  if (await hien(p, '.modal')) { const b = p.locator('.modal button').filter({ hasText: 'Bỏ qua' }); if (await b.count()) await b.first().click(); }
  await p.waitForSelector('#btnSubmit').catch(() => {}); await p.waitForTimeout(300);
  check(`"${ten}": tới được bài làm, chỉ tạo một bài`, (await hien(p, '#btnSubmit')) && (p.lenh.practiceStart || 0) - truoc === 1, 'practiceStart ' + ((p.lenh.practiceStart || 0) - truoc) + ' ' + (await chu(p, 'body')).slice(0, 160));
}
/** Bấm nút Bắt đầu, có mục tiêu điểm. */
async function batDau(p, id) {
  await toi(p, '#/lam-bai/' + id, '#btnStart'); if (await p.$('#goal')) await p.fill('#goal', '7');
  await p.click('#btnStart'); await p.waitForSelector('#btnSubmit');
}
const chinh = (p) => p.evaluate(() => { const e = document.querySelector('#homeMain'), n = e.querySelectorAll('.btn-primary'); return { loai: e.dataset.loai, chu: e.innerText.replace(/\s+/g, ' ').trim(), nut: n.length, nhan: n[0] && n[0].innerText.trim(), href: n[0] && n[0].getAttribute('href') }; });
const DAI = 'Nguyễn Hoàng Phương Khánh Ngọc Bảo Trân Thiên Nghiêm Trường';
const LA = 'Đề <b>đậm</b> & "nháy" \' <img src=x onerror=window.__xss=1> k < 5 > 2';
const TEN_DAI = 'Đề kiểm tra cuối học kì I môn Vật lý lớp 12 năm học 2026–2027 có ma trận đầy đủ ba phần dành cho các lớp chọn và lớp thường, bản chỉnh sửa lần thứ ba SieuDaiKhongDauCachABCDEFGHIJKLMNOPQRSTUVWXYZ';

const PHAN = {
  // ===== TC-20.1, 20.2, 20.8: trang chủ, cách chọn đề =====
  async home() {
    await moi(); const hs = await hook('hs'); const h = hs[0];
    await xoaDe('DEMAU');
    const p = await trang();
    // không có đề nào
    await vao(p, h);
    let c = await chinh(p);
    check('TC-20.2 không có đề nào, luyện tập bật: ô chính là "Làm đề nhanh"', /Làm đề nhanh/.test(c.nhan || '') && c.nut === 1, J(c));
    const khong = await de('Không hạn', {});
    const xa = await de('Đóng sau 5 ngày', { ketThuc: luc(120) });
    const gan = await de('Đóng sau 1 ngày', { ketThuc: luc(24) });
    const chua = await de('Ngày mai mới mở', { batDau: luc(20), ketThuc: luc(22) });
    const dong = await de('Đã hết hạn', { ketThuc: luc(-2) });
    await toi(p, '#/', '#homeMain'); c = await chinh(p);
    check('TC-20.2 ba đề đang mở: ô chính là đề đóng sớm nhất, nút "Bắt đầu làm bài"', /Đóng sau 1 ngày/.test(c.chu) && c.nhan === 'Bắt đầu làm bài' && c.nut === 1, J(c));
    // TC-20.1
    for (const [w, hh] of [[390, 844], [360, 640]]) {
      await p.setViewportSize({ width: w, height: hh }); await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const n = [...document.querySelectorAll('.btn-primary')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()).filter((b) => b.top < innerHeight && b.bottom > 0); return { n: n.length, top: n[0] && Math.round(n[0].top), bot: n[0] && Math.round(n[0].bottom), tu: document.querySelector('#app').innerText.split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length }; });
      note(`Trang chủ ${w}×${hh}, 3 đề mở: ${J(r)}`);
      check(`TC-20.1 ${w}×${hh}: đúng một nút chính trong màn đầu, nằm trọn, đỉnh ≤ 300 px`, r.n === 1 && r.top <= 300 && r.bot <= hh, J(r));
      if (w === 390) check('TC-20.1 trang chủ ≤ 130 từ khi có 3 đề mở', r.tu <= 130, r.tu);
    }
    await p.setViewportSize({ width: 390, height: 844 }); await shot(p, '01-trang-chu-3-de', true);
    await nhieuCo(p, 'trang chủ', 'TC-20.1'); await camChu(p, 'trang chủ');
    let t = await chu(p);
    check('A1 thứ tự: ô chính → hai ô → danh sách → Đề khác đang mở → Đề đã đóng', await p.evaluate(() => { const y = (s) => { const e = typeof s === 'string' ? document.querySelector(s) : s; return e ? e.getBoundingClientRect().top : NaN; }; const m = [...document.querySelectorAll('#app h2')]; const a = m.find((e) => /Đề khác đang mở/.test(e.innerText)), b = m.find((e) => /Đề (đã đóng|khác)$/.test(e.innerText)); window.__muc = m.map((e) => e.innerText); const v = [y('.chao'), y('#homeMain'), y('#homeSua'), y('#homeDs'), y(a), y(b)]; return v.every((x, i) => !Number.isNaN(x) && (!i || x > v[i - 1])); }), t);
    check('A1 không còn "Bài làm gần đây", nút 💬', !/Bài làm gần đây|💬/.test(t));
    check('TC-20.2 đề chưa tới giờ mở không nằm ở ô chính, không ghi "Bắt đầu làm bài"', !/Ngày mai mới mở/.test(c.chu));
    const oChua = await p.evaluate(() => { const e = [...document.querySelectorAll('#app .exam-row, #app .hang')].find((x) => /Ngày mai mới mở/.test(x.innerText)); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    note('Đề chưa mở hiện ở trang chủ: ' + (oChua || '(không hiện)'));
    // bấm hàng đề đã đóng, đề chưa mở
    const mo2 = await p.evaluate(() => [...document.querySelectorAll('.exam-row')].filter((e) => /Đã hết hạn|Ngày mai mới mở/.test(e.innerText)).map((e) => e.tagName + ' ' + (e.getAttribute('href') || 'không có đường dẫn')));
    check('A1.6 mỗi đề một hàng bấm được (cả đề đã đóng, đề chưa mở)', mo2.length === 2 && mo2.every((x) => /^(A|BUTTON) #/.test(x)), J(mo2) + ' · tiêu đề mục: ' + J(await p.evaluate(() => window.__muc)));
    for (const [id, ten] of [[dong, 'đề đã đóng'], [chua, 'đề chưa mở']]) {
      const a = p.locator('.exam-row').filter({ hasText: id === dong ? 'Đã hết hạn' : 'Ngày mai mới mở' }).first();
      if (await a.count()) { await a.click(); await p.waitForTimeout(700); }
      else await toi(p, '#/lam-bai/' + id);
      if (!/lam-bai|ket-qua/.test(p.url())) await toi(p, '#/lam-bai/' + id);
      t = await chu(p); note(`Mở ${ten}: ${p.url().replace(/^.*#/, '#')} → ${t.slice(0, 200)}`);
      check(`A1.6 ${ten}: bấm vào có lời giải thích, không có nút Bắt đầu`, !(await hien(p, '#btnStart')) && t.length > 20, t.slice(0, 200));
      await shot(p, '02-' + (id === dong ? 'de-dong' : 'de-chua-mo')); await toi(p, '#/', '#homeMain');
    }
    // làm lần lượt
    await lamDe(h, gan, []); await toi(p, '#/', '#homeMain'); c = await chinh(p);
    check('TC-20.2 làm xong đề gần hạn: ô chính chuyển sang đề đóng kế tiếp', /Đóng sau 5 ngày/.test(c.chu), J(c));
    await lamDe(h, xa, []); await toi(p, '#/', '#homeMain'); c = await chinh(p);
    check('TC-20.2 đề không hạn xếp sau cùng', /Không hạn/.test(c.chu), J(c));
    await lamDe(h, khong, [1]); await toi(p, '#/', '#homeMain'); c = await chinh(p);
    check('TC-20.2 hết đề chưa làm: "Làm đề nhanh"', /Làm đề nhanh/.test(c.nhan || '') && c.nut === 1, J(c));
    check('A1.3 hai ô khi hết đề: có Đề nhanh (ở ô chính) và Sửa câu sai', await hien(p, '#homeSua') && (await p.$$('.hai-o > a')).length === 2);
    await shot(p, '03-trang-chu-het-de', true); await camChu(p, 'trang chủ hết đề');
    await hook('set?k=CHO_LUYEN_TAP&v=KHONG'); await toi(p, '#/', '#homeMain'); c = await chinh(p); t = await chu(p);
    check('TC-20.2 hết đề, luyện tập tắt: báo chưa có đề, không mời làm đề nhanh', c.nut === 0 && !/đề nhanh/i.test(t) && /đề/.test(c.chu), J(c) + t.slice(0, 200));
    await shot(p, '04-het-de-tat-luyen-tap');
    await hook('set?k=CHO_LUYEN_TAP&v=CO');
    // giờ đóng gõ tay trên Sheet dạng dd/MM/yyyy HH:mm
    const s1 = await de('Sheet đóng xa', { ketThuc: lucSheet(100) }), s2 = await de('Sheet đóng gần', { ketThuc: lucSheet(10) }); await toi(p, '#/', '#homeMain'); c = await chinh(p); t = await chu(p);
    check('TC-20.2 giờ đóng gõ tay trên Sheet (dd/MM/yyyy HH:mm): vẫn chọn đề đóng sớm nhất', /Sheet đóng gần/.test(c.chu), J(c)); check('… và có ghi lúc đóng / còn mấy ngày', /(Đóng|Còn) .{0,20}Sheet đóng gần/.test(c.chu) || /Còn \d|Đóng lúc/.test(c.chu), c.chu); await xoaDe(s1); await xoaDe(s2);
    // 15 đề mở, tên dài, ký tự lạ, học sinh tên dài
    const hd = await themHs(DAI, h.lop, '09/10/2008');
    const la = await de(LA, { ketThuc: luc(3), moTa: '<i>mô tả</i> & "x"' }, cauTu(3, 'LA', { noiDung: 'Cho k < 5 & x > 2, "nháy" \' <b>đậm</b>?' })); const dai = await de(TEN_DAI, { ketThuc: luc(5) });
    for (let i = 1; i <= 10; i++) await de('Đề ôn số ' + i, { ketThuc: i % 2 ? luc(48 + i) : '', loaiDe: ['KIEM_TRA', 'LUYEN_TAP', 'THI_DUA'][i % 3] });
    await vao(p, hd); await toi(p, '#/', '#homeMain'); c = await chinh(p);
    check('TC-20.2 đề có ký tự lạ hiện đúng nguyên văn, không chạy mã', c.chu.includes(LA) && !(await p.evaluate(() => window.__xss)), J(c));
    const nMo = await p.$$eval('.exam-row', (l) => l.length); note('15 đề mở: số hàng đề ở trang chủ = ' + nMo);
    await nhieuCo(p, 'trang chủ 15 đề, tên dài, ký tự lạ', 'TC-20.1', '05-15-de');
    const r = await p.evaluate(() => { const b = document.querySelector('#homeMain .btn-primary').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; });
    note('Tên đề ký tự lạ: nút chính ở ' + r);
    await lamDe(hd, la, []); await toi(p, '#/', '#homeMain');
    const r2 = await p.evaluate(() => { const b = document.querySelector('#homeMain .btn-primary').getBoundingClientRect(); return { top: Math.round(b.top), bot: Math.round(b.bottom) }; });
    check('TC-20.1 tên đề rất dài: nút chính vẫn trọn trong màn đầu 390×844', r2.bot <= 844, J(r2)); note('Tên đề rất dài: nút chính ' + J(r2) + ' (chuẩn đỉnh ≤ 300)');
    await shot(p, '06-ten-de-dai'); await nhieuCo(p, 'trang chủ tên đề rất dài', 'TC-20.1');
    await toi(p, '#/lam-bai/' + dai, '#btnStart'); await nhieuCo(p, 'màn vào đề tên dài', 'TC-20.7', '07-vao-de-ten-dai');
    await toi(p, '#/lich-su', '#kqTab'); await nhieuCo(p, 'Bài đã làm, tên đề có ký tự lạ', 'TC-20.5'); t = await chu(p); check('TC-20.5 Bài đã làm: tên đề có ký tự lạ hiện đúng', t.includes(LA), t.slice(0, 300));
    await p.context().close();
  },

  // ===== TC-20.2, 20.7: làm dở, hết giờ, hai lượt, bấm đúp, nút Back =====
  async de() {
    await moi(); const [h, h2, h3] = await hook('hs');
    const a = await de('Đề A gần hạn', { ketThuc: luc(24), thoiGian: 30 }), b = await de('Đề B xa hạn', { ketThuc: luc(72), thoiGian: 20 });
    let p = await trang(); const ctx = p.context(); await vao(p, h);
    // TC-20.7 bấm đúp, không cần tích gì
    await toi(p, '#/lam-bai/' + b, '#btnStart');
    check('A7 màn vào đề có đúng hai dòng lưu ý và mục "Hướng dẫn" đang đóng', (await p.$$('#luuY li')).length === 2 && !(await p.$eval('#huongDan', (e) => e.open)));
    check('TC-20.7 không có ô tích trước khi làm', !(await p.$('#app input[type=checkbox]')));
    await camChu(p, 'vào đề');
    check('TC-20.7 nút Bắt đầu bấm được ngay', await p.isEnabled('#btnStart'));
    await p.click('#btnStart'); await p.waitForTimeout(500);
    const thieu = await p.evaluate(() => { const g = document.querySelector('#goal'), b = g && g.getBoundingClientRect(); return { batDau: !!document.querySelector('#btnSubmit'), toast: (document.querySelector('.toast-wrap') || {}).innerText, focus: document.activeElement === g, thay: b && b.top >= 0 && b.bottom <= innerHeight }; });
    note('Bấm Bắt đầu khi chưa nhập mục tiêu: ' + J(thieu)); await shot(p, '10-bat-dau-chua-muc-tieu');
    check('TC-20.7 chưa nhập mục tiêu điểm: bắt đầu luôn hoặc báo rõ và đưa em tới ô mục tiêu', thieu.batDau || (/mục tiêu/.test(thieu.toast || '') && thieu.thay && thieu.focus), J(thieu));
    await p.fill('#goal', '7'); await p.dblclick('#btnStart').catch(() => {}); await p.waitForSelector('#btnSubmit'); await p.waitForTimeout(500);
    check('Bấm đúp Bắt đầu: chỉ gọi máy chủ tạo một lượt', p.lenh.startExam === 1, 'startExam ' + p.lenh.startExam);
    await p.click('.q:first-of-type .opt[data-opt="C"], #q-1 .opt[data-opt="C"]'); await p.waitForTimeout(400);
    // tắt trang rồi mở lại
    await p.close(); p = await them(ctx); await p.goto(S.base + '/'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(800);
    let c = await chinh(p);
    check('TC-20.2 làm dở rồi tắt trang: ô chính "Tiếp tục làm bài" của đúng đề đang dở', /Tiếp tục làm bài/.test(c.nhan || '') && /Đề B/.test(c.chu) && c.nut === 1, J(c));
    await shot(p, '11-lam-do', true); await nhieuCo(p, 'trang chủ đang làm dở', 'TC-20.2');
    const trung = await p.evaluate(() => [...document.querySelectorAll('.exam-row')].filter((e) => /Đề B/.test(e.innerText)).map((e) => e.innerText.replace(/\s+/g, ' '))); note('Đề đang dở có hiện thêm ở danh sách: ' + J(trung));
    await p.click('#homeMain .btn-primary'); await p.waitForSelector('#btnSubmit');
    check('Tiếp tục: giữ câu đã chọn', await p.$eval('#q-1 .opt[data-opt="C"]', (e) => /sel|chon|active|on/.test(e.className) || e.getAttribute('aria-pressed') === 'true'), await p.$eval('#q-1 .opt[data-opt="C"]', (e) => e.className));
    // Back giữa lúc làm
    await p.goBack(); await p.waitForTimeout(900); note('Back khi đang làm bài: ' + p.url().replace(/^.*\/#?/, '#') + ' hộp: ' + J(p.hop || []) + ' → ' + (await chu(p)).slice(0, 120));
    if (!(await hien(p, '#homeMain'))) await p.goto(S.base + '/#/'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(500); c = await chinh(p);
    check('Back khi đang làm: về trang chủ vẫn "Tiếp tục làm bài"', /Tiếp tục/.test(c.nhan || ''), J(c));
    // mở đề khác khi đang dở
    await p.locator('.exam-row').filter({ hasText: 'Đề A' }).first().click(); await p.waitForTimeout(800);
    note('Đang dở đề B, bấm đề A: ' + (await chu(p)).slice(0, 260)); await shot(p, '12-dang-do-mo-de-khac');
    if (await hien(p, '#btnStart')) {
      await p.fill('#goal', '6'); await p.click('#btnStart'); await p.waitForTimeout(1200); note('Đang dở B vẫn bắt đầu A: ' + J(p.hop || []) + ' ' + (await chu(p, 'body')).slice(0, 200)); await shot(p, '13-hai-de-cung-do');
      if (await hien(p, '#btnSubmit')) {
        await p.goto(S.base + '/#/'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(500); c = await chinh(p); const td = await chu(p); note('Hai đề cùng dở, trang chủ: ' + td.slice(0, 500)); await shot(p, '14-trang-chu-hai-de-do', true);
        await toi(p, '#/lam-bai/' + b); await p.waitForTimeout(500); const lai = { mucTieu: await hien(p, '#btnStart'), chu: (await chu(p)).slice(0, 160) }; if (lai.mucTieu) { await p.fill('#goal', '6'); await p.click('#btnStart'); await p.waitForSelector('#btnSubmit').catch(() => {}); } lai.dongHo = await chu(p, '#timer'); lai.cau = await chu(p, '#progText'); note('Quay lại đề B: ' + J(lai)); await shot(p, '14b-quay-lai-de-b');
        check('Đang dở đề B mà mở đề A rồi quay lại B: câu đã chọn ở B còn nguyên, hoặc web đã hỏi trước khi bỏ', /^1\//.test(lai.cau) || (p.hop || []).length > 0, J(lai)); await toi(p, '#/lam-bai/' + a); if (await hien(p, '#btnStart')) { await p.fill('#goal', '6'); await p.click('#btnStart'); await p.waitForSelector('#btnSubmit'); } await p.goto(S.base + '/#/'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(400);
        check('Hai đề cùng dở: đề kia vẫn thấy là đang làm dở', /Tiếp tục/.test(c.nhan || '') && (/Đề A/.test(c.chu) ? /Đề B[^]*?(dở|Tiếp tục)/i.test(td.slice(td.indexOf(c.chu) + c.chu.length)) || /Đề B/.test(c.chu) : /Đề A[^]*?(dở|Tiếp tục)/i.test(td.slice(c.chu.length))), td.slice(0, 500));
      }
    }
    // hết giờ khi đang tắt trang
    await p.close(); await hook('tua?ms=' + 45 * 60000); await ctx.clock.install({ time: Date.now() + 45 * 60000 }); p = await them(ctx); // đồng hồ máy em và máy chủ cùng trôi 45 phút
    await p.goto(S.base + '/'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(1500);
    c = await chinh(p); let t = await chu(p); note('Hết giờ khi đang tắt trang, mở lại: ' + J(c) + ' toast: ' + (await chu(p, '.toast-wrap'))); await shot(p, '15-het-gio-mo-lai', true);
    check('Hết giờ khi đang tắt trang: ô chính báo hết giờ hoặc đã nộp, không mời "Tiếp tục" / "Bắt đầu" như bài thường', /hết giờ|nộp/i.test(c.chu + (await chu(p, '.toast-wrap'))) || !new RegExp(p.dangDo || 'Đề [AB] ').test(c.chu), J(c));
    await p.click('#homeMain .btn-primary'); await p.waitForTimeout(2500); note('Bấm nút chính sau khi hết giờ: ' + p.url().replace(/^.*#/, '#') + ' ' + (await chu(p)).slice(0, 200)); await shot(p, '16-het-gio-bam');
    await toi(p, '#/lich-su', '#kqTab'); t = await chu(p); note('Bài đã làm sau hết giờ: ' + t.slice(0, 300));
    await toi(p, '#/', '#homeMain'); note('Trang chủ sau hết giờ: ' + J(await chinh(p)));
    await ctx.close();
    // một lượt / hai lượt
    p = await trang(); const d1 = await de('Đề một lượt', { ketThuc: luc(5), soLanLam: 1 }), d2 = await de('Đề hai lượt', { ketThuc: luc(4), soLanLam: 2 });
    await lamDe(h2, d1, [1]); await lamDe(h2, d2, [1]); await vao(p, h2); await toi(p, '#/', '#homeMain');
    const hang = (ten) => p.evaluate((x) => { const e = [...document.querySelectorAll('.exam-row')].find((r) => r.innerText.includes(x)); return e ? { t: e.innerText.replace(/\s+/g, ' '), h: e.getAttribute('href') } : null; }, ten);
    const g1 = await hang('Đề một lượt'), g2 = await hang('Đề hai lượt'); note('Hàng đề: ' + J([g1, g2]));
    check('Đề hết lượt: hàng không mời "Làm lại"', g1 && !/Làm lại/.test(g1.t), J(g1)); check('Đề còn lượt: hàng ghi "Làm lại"', g2 && /Làm lại/.test(g2.t), J(g2));
    if (g1) { await p.locator('.exam-row').filter({ hasText: 'Đề một lượt' }).first().click(); await p.waitForTimeout(800); t = await chu(p); check('Đề hết lượt: bấm vào không có nút Bắt đầu', !(await hien(p, '#btnStart')), t.slice(0, 200)); }
    // hai lượt của một đề: lượt hai đang dở
    await batDau(p, d2); await p.goto(S.base + '/#/'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(500); c = await chinh(p);
    check('Lượt hai đang dở: ô chính "Tiếp tục làm bài" đề đó', /Tiếp tục/.test(c.nhan || '') && /hai lượt/.test(c.chu), J(c));
    // đề đóng trong lúc đang dở
    await doiDe(d2, { trangThai: 'DONG' }); await toi(p, '#/', '#homeMain'); c = await chinh(p); note('Thầy đóng đề khi em đang dở: ' + J(c));
    check('Thầy đóng đề khi đang dở: em vẫn vào tiếp / nộp được từ trang chủ', /Tiếp tục|nộp/i.test(c.chu), J(c));
    await p.click('#homeMain .btn-primary'); await p.waitForTimeout(1200); note(' … bấm nút chính: ' + (await chu(p)).slice(0, 160));
    // Back giữa các màn + nộp
    if (await hien(p, '#btnSubmit')) {
      await p.click('#btnSubmit'); await p.waitForSelector('.modal [data-close="ok"]'); await p.dblclick('.modal [data-close="ok"]').catch(() => {});
      await p.waitForFunction(() => /ket-qua/.test(location.hash)).catch(() => {}); await p.waitForTimeout(800);
      check('Bấm đúp nút xác nhận nộp: chỉ nộp một lần', p.lenh.submitExam === 1, 'submitExam ' + p.lenh.submitExam);
      const kqUrl = p.url(); await p.goBack(); await p.waitForTimeout(900); const sau = await chu(p); note('Back sau khi nộp: ' + p.url().replace(/^.*#/, '#') + ' → ' + sau.slice(0, 140));
      check('Back sau khi nộp: không quay lại bài đang làm', !(await hien(p, '#btnSubmit')), sau.slice(0, 200)); await p.goto(kqUrl); await p.waitForTimeout(600); await camChu(p, 'kết quả bài làm');
    }
    await toi(p, '#/', '#homeMain'); c = await chinh(p); check('Nộp xong: trang chủ hết "Tiếp tục làm bài"', !/Tiếp tục/.test(c.nhan || ''), J(c));
    await p.context().close();
    // TC-20.7: lời nhắc tải hỏng / chậm
    p = await trang(); await vao(p, h3); await lamDe(h3, a, [1, 2]); await toi(p, '#/lam-bai/' + a, '#btnStart'); await p.waitForSelector('#nbRemind li').catch(() => {});
    const vt = await p.evaluate(() => { const r = document.querySelector('#nbRemind li'), b = document.querySelector('#btnStart'); return r ? r.getBoundingClientRect().top < b.getBoundingClientRect().top : null; }); note('Lời nhắc Sổ tay ở màn vào đề: ' + vt);
    check('TC-20.7 có lời nhắc Sổ tay phía trên nút, nút vẫn bấm được', vt === true && await p.isEnabled('#btnStart')); await shot(p, '17-loi-nhac', true);
    await p.route('**/exec', (r) => { const x = r.request().postData() || ''; return /"action":"(notebook|soTay)/i.test(x) ? r.abort() : r.continue(); });
    await batDau(p, a); check('TC-20.7 Sổ tay tải hỏng: vẫn vào làm bài được', await hien(p, '#btnSubmit'));
    await p.context().close();
  },

  // ===== TC-20.3, bàn phím, Back, bấm đúp =====
  async menu() {
    await moi(); const [h, , , hl] = await hook('hs'); const hd = await themHs(DAI, h.lop, '09/10/2008'), pinMoi = pinTu('24/11/2008');
    let p = await trang({ viewport: { width: 360, height: 640 } }); await vao(p, hd);
    const TR = ['#/', '#/luyen-tap', '#/luyen-tap/nhanh', '#/luyen-tap/tu-tao', '#/so-tay', '#/nhom', '#/lich-su', '#/thong-ke', '#/bang-xep-hang', '#/thanh-tich', '#/thanh-tich/chuoi', '#/thanh-tich/thu-thach', '#/thanh-tich/huy-hieu', '#/thanh-tich/nhiem-vu', '#/thanh-tich/chon', '#/lam-bai/DEMAU', '#/khong-co-trang-nay'];
    for (const u of TR) {
      await toi(p, u);
      const r = await p.evaluate(() => ({ nhan: document.querySelector('#navToggle').innerText.replace(/\s+/g, ' ').trim(), cao: Math.round(document.querySelector('#topbar').getBoundingClientRect().height), muc: [...document.querySelectorAll('#nav a')].filter((a) => !a.classList.contains('hidden')).map((a) => a.innerText.trim() || a.textContent.trim()), on: [...document.querySelectorAll('#nav a.active')].map((a) => a.textContent.trim()) }));
      check(`TC-20.3 ${u}: nút "☰ Menu", đầu trang ≤ 64 px ở 360 px, đúng 5 mục`, r.nhan === '☰ Menu' && r.cao <= 64 && r.muc.join() === 'Trang chủ,Luyện tập,Sổ tay,Nhóm,Kết quả', J(r));
      const s = await soi(p), x = await xau(p); check(`TC-20.3 ${u}: 360 px không tràn, không địa chỉ hỏng`, !s.length && !x.length, J(s.concat(x))); await camChu(p, u);
      if (u === '#/thanh-tich') check('A2 Thành tích không còn tab Nhóm', !(await p.$$eval('.gm-tabs a', (l) => l.map((a) => a.innerText).join())).includes('Nhóm'));
      if (u === '#/thanh-tich' || u === '#/luyen-tap') await shot(p, '20-' + u.replace(/\W+/g, '-'), true);
    }
    await p.evaluate(() => { document.documentElement.style.fontSize = '130%'; }); await p.waitForTimeout(150); const cao = await p.evaluate(() => Math.round(document.querySelector('#topbar').getBoundingClientRect().height)); note('Đầu trang 360 px chữ 130%: ' + cao + ' px'); check('Đầu trang 360 px chữ 130%: vẫn một hàng (≤ 84 px), không tràn', cao <= 84 && !(await soi(p)).length, cao + J(await soi(p))); await shot(p, '21-dau-trang-130'); await p.evaluate(() => { document.documentElement.style.fontSize = ''; });
    await toi(p, '#/thanh-tich/nhom'); check('A2 đường cũ #/thanh-tich/nhom vẫn ra trang Nhóm', /^Nhóm/.test(await chu(p)));
    // menu ở điện thoại + Back
    await toi(p, '#/', '#homeMain'); await p.click('#navToggle'); await p.waitForSelector('#nav a[data-nav="practice"]', { state: 'visible' }); await shot(p, '22-menu-mo'); await p.click('#nav a[data-nav="practice"]'); await p.waitForSelector('#ptNhanhCard');
    check('Menu đóng lại sau khi chọn mục', !(await hien(p, '#nav a[data-nav="group"]')));
    await p.click('#navToggle'); await p.goBack(); await p.waitForSelector('#homeMain'); await p.waitForTimeout(300); check('Back khi menu đang mở: về trang trước và menu đóng', !(await hien(p, '#nav a[data-nav="group"]')));
    // khung tài khoản
    await p.click('#btnUser'); await p.waitForSelector('#btnLogout', { state: 'visible' }); const tk = await chu(p, '#userMenu'); check('TC-20.3 nút tên mở: họ tên đủ, lớp, Đổi PIN, Đăng xuất', tk.includes(DAI) && tk.includes(h.lop) && /Đổi PIN/.test(tk) && /Đăng xuất/.test(tk), tk); check('Khung tài khoản tên dài không tràn ở 360 px', !(await soi(p)).length, J(await soi(p))); await shot(p, '23-khung-tai-khoan');
    await p.mouse.click(20, 600); await p.waitForTimeout(200); check('Bấm ra ngoài thì khung tài khoản đóng', !(await hien(p, '#btnLogout'))); if (!(await hien(p, '#homeMain'))) await toi(p, '#/', '#homeMain');
    await p.click('#btnUser'); await p.goto(S.base + '/#/luyen-tap'); await p.waitForSelector('#ptNhanhCard'); await p.waitForTimeout(200); check('Chuyển trang thì khung tài khoản đóng', !(await hien(p, '#btnLogout')));
    await p.click('#btnUser'); const hl2 = await hien(p, '#btnLogout'); await p.click('#navToggle'); await p.waitForTimeout(200); check('Mở menu khi khung tài khoản đang mở: không chồng hai khung', !(hl2 && await hien(p, '#btnLogout') && await hien(p, '#nav a[data-nav="group"]'))); await shot(p, '24-hai-khung');
    await p.context().close();
    // chỉ dùng bàn phím, máy tính 1280
    p = await trang({ viewport: { width: 1280, height: 800 } }); await p.goto(S.base + '/'); await p.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' });
    const o = () => p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e), b = e.getBoundingClientRect(); return { id: e.id, href: e.getAttribute('href'), t: (e.innerText || '').trim().slice(0, 40), vien: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none', thay: b.width > 0 && b.bottom > 0 && b.top < innerHeight }; });
    const tab = async (dk, max) => { const qua = []; for (let i = 0; i < (max || 40); i++) { const e = await o(); if (dk(e)) return { e, i, qua }; qua.push(e); await p.keyboard.press('Tab'); } return { e: null, qua }; };
    let r = await tab((e) => e.id === 'selClass'); check('Bàn phím: Tab tới ô Lớp', !!r.e); await p.keyboard.type(h.lop); await p.keyboard.press('Tab');
    await p.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' }); r = await tab((e) => e.id === 'selStudent'); await p.keyboard.type(h.hoTen); await p.waitForTimeout(200);
    check('Bàn phím: chọn được tên', (await p.$eval('#selStudent', (e) => e.value)) === h.id, await p.$eval('#selStudent', (e) => e.value)); await tab((e) => e.id === 'pin'); await p.keyboard.type(h.pin); await p.keyboard.press('Enter');
    await p.waitForSelector('#homeMain'); await p.waitForTimeout(500);
    r = await tab((e) => /^#\/lam-bai\//.test(e.href || '')); check('Bàn phím: Tab tới "Bắt đầu làm bài" ở trang chủ, nhìn thấy viền', r.e && r.e.vien && r.e.thay, J(r.e || r.qua.slice(-3))); note('Số lần Tab từ đăng nhập xong tới nút chính: ' + r.i + ' · phần tử không thấy viền: ' + J(r.qua.filter((e) => !e.vien && (e.id || e.href)).slice(0, 5))); await shot(p, '25-ban-phim-trang-chu');
    await p.keyboard.press('Enter'); await p.waitForSelector('#btnStart'); await p.waitForTimeout(300); r = await tab((e) => e.id === 'goal'); check('Bàn phím: Tab tới ô mục tiêu', !!r.e); await p.keyboard.type('8'); r = await tab((e) => e.id === 'btnStart'); check('Bàn phím: Tab tới nút Bắt đầu', r.e && r.e.vien, J(r.e)); await p.keyboard.press('Enter'); await p.waitForSelector('#btnSubmit').catch(() => {}); check('Bàn phím: vào làm bài', await hien(p, '#btnSubmit'));
    // khung tài khoản bằng bàn phím
    await toi(p, '#/luyen-tap', '#ptNhanhCard'); await p.evaluate(() => document.activeElement.blur()); r = await tab((e) => e.id === 'btnUser', 60); check('TC-20.3 bàn phím tới nút tên', !!r.e); await p.keyboard.press('Enter'); await p.waitForTimeout(200); check('TC-20.3 Enter mở khung tài khoản', await hien(p, '#btnPin') && (await p.getAttribute('#btnUser', 'aria-expanded')) === 'true');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150); check('TC-20.3 Escape đóng khung, con trỏ về nút tên', !(await hien(p, '#btnPin')) && (await o()).id === 'btnUser', J(await o()));
    if ((await o()).id !== 'btnUser') await p.focus('#btnUser'); if (!(await hien(p, '#btnPin'))) await p.keyboard.press('Enter'); r = await tab((e) => e.id === 'btnPin', 6); check('TC-20.3 Tab vào Đổi PIN', !!r.e, J(r.qua)); await p.keyboard.press('Enter'); await p.waitForSelector('.modal'); await p.waitForTimeout(250);
    const mo = await p.evaluate(() => ({ trong: !!document.activeElement.closest('.modal'), khung: document.querySelector('#userMenu') && !document.querySelector('#userMenu').classList.contains('hidden') })); check('TC-20.3 mở Đổi PIN: con trỏ nằm trong hộp, khung tài khoản đã đóng', mo.trong && !mo.khung, J(mo)); await shot(p, '26-doi-pin');
    const oPin = await p.$$('.modal input'); if (oPin.length >= 3) {
      await oPin[0].focus(); await p.keyboard.type('9999'); await oPin[1].focus(); await p.keyboard.type(pinMoi); await oPin[2].focus(); await p.keyboard.type(pinMoi); await p.keyboard.press('Enter'); await p.waitForTimeout(700); const con1 = await hien(p, '.modal'); note('Đổi PIN sai PIN cũ: hộp ' + (con1 ? 'vẫn mở' : 'đã đóng') + ', ' + (await chu(p, 'body')).match(/PIN[^.]{0,80}/g).slice(-2)); check('TC-20.3 PIN cũ sai: hộp vẫn mở và có báo lỗi', con1);
      if (!con1) { await p.click('#btnUser'); await p.click('#btnPin'); await p.waitForSelector('.modal'); } const n = await p.$$('.modal input'); await n[0].fill(h.pin); await n[1].fill(pinMoi); await n[2].fill(pinMoi); await p.click('.modal .btn-primary'); await p.waitForSelector('.modal', { state: 'detached' }).catch(() => {}); check('TC-20.3 đổi PIN xong: PIN mới đăng nhập được', (await goiTho('loginPin', { studentId: h.id, pin: pinMoi })).ok);
    } else note('Hộp Đổi PIN có ' + oPin.length + ' ô');
    await p.focus('#btnUser'); if (!(await hien(p, '#btnLogout'))) await p.keyboard.press('Enter'); await tab((e) => e.id === 'btnLogout', 6); await p.keyboard.press('Enter'); await p.waitForTimeout(500); if (await hien(p, '.modal')) { r = await tab((e) => /^Đăng xuất$/.test(e.t) && e.id !== 'btnLogout', 6); await p.keyboard.press('Enter'); } await p.waitForSelector('#btnLogin').catch(() => {}); check('TC-20.3 đăng xuất bằng bàn phím', await hien(p, '#btnLogin'));
    await p.goBack().catch(() => {}); await p.waitForTimeout(700); check('Back sau khi đăng xuất: không thấy lại dữ liệu của em', !(await hien(p, '#homeMain')) && !/Chào/.test(await chu(p)), (await chu(p)).slice(0, 120));
    await toi(p, '#/lich-su', '#app > *'); check('Đăng xuất rồi mở đường dẫn cũ: ra trang đăng nhập', await hien(p, '#btnLogin'));
    await p.setViewportSize({ width: 1280, height: 800 }); await vao(p, hl); check('Máy tính 1280: menu một hàng, đủ 5 mục, không có nút Menu', (await p.$$eval('#nav a', (l) => l.filter((a) => a.offsetParent).length)) === 5 && (await p.$eval('#topbar', (e) => e.getBoundingClientRect().height)) <= 72); await shot(p, '27-may-tinh', true);
    await p.context().close();
  },

  // ===== tắt từng tính năng, TC-20.4, TC-20.6 =====
  async tat() {
    await moi(); const [h] = await hook('hs'); const moiTinh = await themHs('Em Mới Tinh', h.lop, '03/04/2008');
    const p = await trang(); await vao(p, moiTinh);
    // chấm báo huy hiệu của em chưa có huy hiệu nào
    const baoHh = await p.evaluate(() => /Huy hiệu mới/.test((document.querySelector('#gmHome') || {}).innerText || '')); await toi(p, '#/thanh-tich/huy-hieu', '#hhHero'); const soHh = (await chu(p, '#hhHero')).match(/^(\d+)/); note(`Em mới tinh: trang chủ ${baoHh ? 'có' : 'không có'} chữ "Huy hiệu mới", trang Huy hiệu: ${(await chu(p, '#hhHero')).slice(0, 60)}`);
    check('A2 chưa có huy hiệu nào thì trang chủ không báo "Huy hiệu mới"', !(baoHh && soHh && +soHh[1] === 0)); await shot(p, '29-huy-hieu-0');
    // TC-20.6: mỗi trang trống có nút, bấm tới chỗ làm đề (có đề mở)
    const TRONG = [['#/lich-su', 'Bài đã làm'], ['#/thong-ke', 'Tiến bộ'], ['#/bang-xep-hang', 'Xếp hạng'], ['#/thanh-tich/chuoi', 'Chuỗi ngày'], ['#/thanh-tich/thu-thach', 'Thử thách'], ['#/so-tay', 'Sổ tay']];
    const soTrong = async (nhan, coDe) => {
      for (const [u, ten] of TRONG) {
        await toi(p, u); const n = await p.evaluate(() => { const a = [...document.querySelectorAll('#app a.btn-primary, #app button.btn-primary')].filter((x) => x.offsetParent); return a.map((x) => ({ t: x.innerText.trim(), h: x.getAttribute('href') })); }); const t = await chu(p);
        if (!check(`TC-20.6 ${ten} trống (${nhan}): ${coDe ? 'có nút làm đề' : 'không mời chỗ không dùng được'}`, coDe ? n.length >= 1 : n.every((x) => !/luyen-tap|lam-bai/.test(x.h || '')), J(n) + ' ' + t.slice(0, 160)) || !n.length) { if (coDe) await shot(p, '30-trong-' + ten.replace(/\W+/g, ''), true); continue; }
        if (!coDe) continue; await p.locator('#app .btn-primary:visible').first().click(); await p.waitForTimeout(700); const s = await p.evaluate(() => ({ u: location.hash, ok: !!document.querySelector('#btnStart, #ptQuick') }));
        check(`TC-20.6 ${ten} trống (${nhan}): bấm nút tới được chỗ làm đề`, s.ok, J(n[0]) + ' → ' + J(s));
      }
    };
    await xoaDe('DEMAU'); const trongId = await de('Đề chưa ai làm', { ketThuc: luc(30) }); await soTrong('đang có đề mở', true);
    await toi(p, '#/lich-su'); await nhieuCo(p, 'Bài đã làm trống', 'TC-20.6', '31-trong-bai-da-lam');
    await xoaDe(trongId); await soTrong('không có đề, luyện tập bật', true);
    // TC-20.4
    await toi(p, '#/luyen-tap', '#ptBuilder'); check('TC-20.4 ba khối đúng thứ tự: Sửa câu sai, Đề nhanh, Tự tạo đề', await p.evaluate(() => { const y = ['#ptSuaCard', '#ptNhanhCard', '#ptBuilder'].map((s) => document.querySelector(s).getBoundingClientRect().top); return y[0] < y[1] && y[1] < y[2]; })); check('TC-20.4 Tự tạo đề đang thu lại', !(await p.$eval('#ptBuilder', (d) => d.open)));
    await nhieuCo(p, 'Luyện tập', 'TC-20.4', '32-luyen-tap'); await p.click('#ptBuilder > summary'); await p.waitForSelector('#ptTree .pt-ch', { state: 'visible' }); await nhieuCo(p, 'Luyện tập, Tự tạo đề mở', 'TC-20.4', '33-tu-tao'); await camChu(p, 'Tự tạo đề');
    await p.locator('#ptTree .pt-ch').first().check(); const nutTao = p.locator('#ptBuilder button.btn-primary').last(); note('Nút Tự tạo: ' + (await nutTao.innerText())); await moBai(p, nutTao, 'Tạo đề và bắt đầu', true); check('TC-20.4 Tự tạo đề ra được bài làm', await hien(p, '#btnSubmit'));
    await toi(p, '#/', '#homeMain'); let c = await chinh(p); check('TC-20.2 bài luyện đang dở: ô chính "Tiếp tục làm bài"', /Tiếp tục/.test(c.nhan || ''), J(c)); if (/Tiếp tục/.test(c.nhan || '')) { await p.click('#homeMain .btn-primary'); await p.waitForSelector('#btnSubmit'); await p.click('#btnSubmit'); await p.click('.modal [data-close="ok"]'); await p.waitForFunction(() => !document.querySelector('#btnSubmit')); await p.waitForTimeout(500); await camChu(p, 'kết quả bài luyện'); }
    await toi(p, '#/luyen-tap/nhanh', '#ptQuick'); const nh = await p.evaluate(() => { const b = document.querySelector('#ptQuick').getBoundingClientRect(); return { top: Math.round(b.top), bot: Math.round(b.bottom), h: innerHeight, f: document.activeElement.id }; }); note('#/luyen-tap/nhanh: ' + J(nh)); check('A3 #/luyen-tap/nhanh: thấy ngay nút Làm đề nhanh', nh.top >= 0 && nh.bot <= nh.h, J(nh));
    // tắt từng cái
    const TAT = [['CHO_LUYEN_TAP', 'Luyện tập', 'practice', ['#homePractice', '#homeTuTao'], '#/luyen-tap'], ['BAT_SO_TAY', 'Sổ tay', 'notebook', [], '#/so-tay'], ['CHO_NHOM', 'Nhóm', 'group', ['#nhHome'], '#/nhom'], ['HIEN_BANG_XEP_HANG', 'Bảng xếp hạng', null, ['#kqTab a[href="#/bang-xep-hang"]'], '#/bang-xep-hang'], ['CHO_THANH_TICH', 'Thành tích', null, ['#gmHome', '#stPill', '#nhHome'], '#/thanh-tich']];
    const HETTR = ['#/', '#/luyen-tap', '#/so-tay', '#/nhom', '#/lich-su', '#/thong-ke', '#/bang-xep-hang', '#/thanh-tich', '#/thanh-tich/chuoi'];
    const d2 = await de('Đề thử tắt', { ketThuc: luc(50) }); void d2;
    for (const [k, ten, nav, an, u] of TAT.concat([['*', 'tất cả', null, ['#homePractice', '#homeSua', '#homeTuTao', '#gmHome', '#stPill', '#nhHome'], '#/luyen-tap']])) {
      for (const x of k === '*' ? TAT.map((y) => y[0]) : [k]) await hook('set?k=' + x + '&v=KHONG');
      await toi(p, '#/', '#homeMain'); if (nav) check(`Tắt ${ten}: mất khỏi menu`, !(await p.$eval(`#nav a[data-nav="${nav}"]`, (a) => !a.classList.contains('hidden'))));
      check(`Tắt ${ten}: trang chủ không còn nút dẫn tới`, !(await p.evaluate((l) => l.filter((s) => { const x = document.querySelector(s); return x && x.offsetParent; }), an)).length, await chu(p)); c = await chinh(p); check(`Tắt ${ten}: ô chính vẫn là đề thầy giao`, /Đề thử tắt/.test(c.chu), J(c)); await shot(p, '34-tat-' + k.replace('*', 'TAT_CA'), true);
      const s = await soi(p), dsh = []; for (const v of k === '*' ? HETTR : ['#/', '#/luyen-tap', '#/lich-su', u]) { await toi(p, v); const t = await chu(p); (await xau(p)).forEach((x) => dsh.push(v + ': ' + x)); if (t.length < 15 || /Đang tải|Có lỗi/.test(t)) dsh.push(v + ' trang trơ: ' + t.slice(0, 80)); const lk = await p.$$eval('#app a[href], #nav a:not(.hidden)', (l) => l.filter((a) => a.offsetParent || a.closest('#nav')).map((a) => a.getAttribute('href'))); const cam = { CHO_LUYEN_TAP: /^#\/luyen-tap/, BAT_SO_TAY: /^#\/so-tay/, CHO_NHOM: /^#\/(nhom|thanh-tich\/nhom)/, HIEN_BANG_XEP_HANG: /^#\/bang-xep-hang/, CHO_THANH_TICH: /^#\/(thanh-tich|nhom)/ }; Object.keys(cam).filter((y) => k === '*' || y === k).forEach((y) => lk.filter((x) => cam[y].test(x || '')).forEach((x) => dsh.push(`${v} còn đường tới ${x}`))); }
      check(`Tắt ${ten}: các trang còn lại không hỏng, không dẫn tới chỗ đã tắt`, !s.length && !dsh.length, J(s.concat(dsh)));
      if (k === 'CHO_LUYEN_TAP') { await toi(p, '#/luyen-tap/nhanh'); note('Tắt Luyện tập, mở #/luyen-tap/nhanh: ' + (await chu(p)).slice(0, 120)); }
      if (k !== '*') await hook('set?k=' + k + '&v=CO');
    }
    await vao(p, { id: h.id, lop: h.lop, pin: h.pin }); check('Tắt tất cả: đăng nhập và trang chủ vẫn chạy', await hien(p, '#homeMain'));
    await p.context().close();
  },

  // ===== TC-20.5 =====
  async ketqua() {
    await moi(); const [h] = await hook('hs'); const p = await trang({ viewport: { width: 360, height: 640 } });
    const a = await de(TEN_DAI, {}, cauTu(6, 'KQ1', { chuDe: 'Vật lí nhiệt', chuong: 'Chương I. Vật lí nhiệt', bai: 'Bài 4. Nhiệt dung riêng' })), b = await de('Đề thứ hai', {}, cauTu(6, 'KQ2', { chuDe: 'Khí lí tưởng', chuong: 'Chương II. Khí lí tưởng', bai: 'Bài 9. Định luật Boyle' }));
    await lamDe(h, a, [1, 2, 3, 4, 5]); await hook('tua?ms=60000'); await lamDe(h, b, []); await hook('tua?ms=60000');
    const tk = await tkEm(h), ps = await goi('practiceStart', { token: tk, kieu: 'NHANH', bai: 'Bài 9. Định luật Boyle' }).catch((e) => { note('practiceStart nhanh: ' + e.message); return null; }); if (ps) await goi('submitExam', { token: tk, attemptToken: ps.attemptToken, answers: {} });
    await vao(p, h); await toi(p, '#/lich-su', '#kqDs');
    const tabs = await p.$$eval('#kqTab a', (l) => l.map((x) => [x.innerText.trim(), x.getAttribute('href')])); check('TC-20.5 ba tab đúng tên và đường dẫn', J(tabs) === J([['Bài đã làm', '#/lich-su'], ['Tiến bộ', '#/thong-ke'], ['Xếp hạng', '#/bang-xep-hang']]), J(tabs));
    const hg = await p.$$eval('#kqDs .kq-row', (l) => l.map((x) => ({ t: x.innerText.replace(/\s+/g, ' '), h: x.getAttribute('href'), cao: x.getBoundingClientRect().height }))); note('Bài đã làm: ' + J(hg));
    check('TC-20.5 gộp đề thi và bài luyện, mới nhất trước', hg.length >= (ps ? 3 : 2) && (!ps || !/Đề thứ hai|Đề kiểm tra/.test(hg[0].t)) && hg.findIndex((x) => /Đề thứ hai/.test(x.t)) < hg.findIndex((x) => /Đề kiểm tra/.test(x.t)), J(hg.map((x) => x.t))); check('TC-20.5 ba ô số', (await p.$$('.ba-o .stat')).length === 3); check('Hàng bài đã làm cao ≥ 44 px', hg.every((x) => x.cao >= 44));
    await nhieuCo(p, 'Bài đã làm', 'TC-20.5', '40-bai-da-lam'); await camChu(p, 'Bài đã làm');
    const t = await chu(p); check('TC-20.5 có ô "Yếu nhất" và nút "Ôn chương này"', /Yếu nhất/.test(t) && /Ôn chương này/.test(t), t.slice(0, 300)); note('Ô yếu nhất: ' + (t.match(/Yếu nhất.{0,120}/) || [''])[0]);
    for (const i of [0, hg.length - 1]) { await toi(p, '#/lich-su', '#kqDs'); await p.locator('#kqDs .kq-row').nth(i).click({ position: { x: 300, y: 10 } }); await p.waitForTimeout(700); check(`TC-20.5 bấm hàng thứ ${i + 1}: mở bài đó`, /ket-qua/.test(p.url()) && /Câu 1/.test(await chu(p)), p.url().replace(/^.*#/, '#') + ' ' + (await chu(p)).slice(0, 120)); await camChu(p, 'xem lại bài ' + (i + 1)); await p.goBack(); await p.waitForSelector('#kqDs').catch(() => {}); check('Back từ bài về danh sách', await hien(p, '#kqDs')); }
    const on = p.locator('#app a, #app button').filter({ hasText: 'Ôn chương này' }).first();
    if (await on.count()) { await moBai(p, on, 'Ôn chương này', true); check('TC-20.5 "Ôn chương này" vào bài làm', await hien(p, '#btnSubmit')); await shot(p, '41-on-chuong'); }
    for (const [u, ten] of [['#/thong-ke', 'Tiến bộ'], ['#/bang-xep-hang', 'Xếp hạng']]) { await toi(p, u, '#kqTab'); await nhieuCo(p, ten, 'TC-20.5', '42-' + u.replace(/\W+/g, '')); await camChu(p, ten); }
    await toi(p, '#/ket-qua/' + (hg[hg.length - 1].h || '').split('/').pop()); await nhieuCo(p, 'xem lại bài', 'TC-20.5'); await toi(p, '#/so-tay'); await nhieuCo(p, 'Sổ tay có câu sai', 'TC-20.5', '43-so-tay'); await camChu(p, 'Sổ tay'); const mo = p.locator('[data-nbopen]').first(); if (await mo.count()) { if (!(await mo.isVisible()) && await hien(p, '#nbTabList')) await p.click('#nbTabList'); await mo.click(); await p.waitForTimeout(500); await camChu(p, 'Sổ tay mở câu'); check('Sổ tay mở câu ở 360 px không tràn', !(await soi(p)).length, J(await soi(p))); }
    await p.context().close();
  },

  // ===== TC-20.9 =====
  async sua() {
    await moi(); const hs = await hook('hs'), h = hs[0], k = hs[1]; const p = await trang();
    const s = await themHs('Em Sạch Lỗi', h.lop, '05/06/2008');
    await xoaDe('DEMAU'); await vao(p, s);
    const meta = async (x) => (await em(x, 'practiceMeta', {})).suaCau; const sc = async (x) => (await em(x, 'notebook', {})).suaCau;
    let m = await meta(s); note('suaCau khi chưa sai câu nào: ' + J(m)); check('TC-20.9 chưa sai câu nào: san = cho = mai = 0', m && !m.san && !m.cho && !m.mai, J(m));
    const xem = async (ten, anh) => { await toi(p, '#/', '#homeMain'); const nha = await chu(p, '#homeSua'); await shot(p, anh + '-nha', true); await toi(p, '#/luyen-tap', '#ptSuaCard'); const lt = await chu(p, '#ptSuaCard'); const nut = await p.$$eval('#ptSuaCard a.btn, #ptSuaCard button', (l) => l.filter((x) => x.offsetParent).map((x) => x.innerText.trim())); await shot(p, anh + '-lt'); await camChu(p, 'Sửa câu sai: ' + ten); await toi(p, '#/so-tay'); const st = await chu(p, '#nbSua'); note(`${ten}: trang chủ "${nha}" · Luyện tập "${lt}" nút ${J(nut)} · Sổ tay "${st}"`); return { nha, lt, nut, st }; };
    let v = await xem('chưa sai câu nào', '50-chua-sai'); check('TC-20.9 chưa sai câu nào: nói lý do, không có nút Sửa', /[Cc]hưa có câu sai/.test(v.lt) && !v.nut.some((x) => /^.{0,3}(Sửa|Luyện câu)/.test(x)), J(v));
    const mo = await de('Đề đang mở', {}, cauTu(4, 'MOKIN')); await lamDe(s, mo, [1, 2, 3]);
    m = await meta(s); const m2 = await sc(s); note('Chỉ sai ở đề đang mở: ' + J([m, m2])); check('TC-20.9 câu sai của đề đang mở: san 0, cho 3; practiceMeta và notebook khớp', m && m.san === 0 && m.cho === 3 && J(m) === J(m2), J([m, m2]));
    v = await xem('chỉ có câu của đề đang mở', '51-cho-dong'); check('TC-20.9 đề đang mở: ghi 3 câu chờ đề đóng, không mời "Sửa 3 câu"', /3 câu/.test(v.lt) && /đóng/.test(v.lt) && !v.nut.some((x) => /Sửa \d/.test(x)), J(v));
    const r0 = await goiTho('practiceStart', { token: await tkEm(s), kieu: 'KHAC_PHUC', mau: 'SUA_CAU' }); note('Ép gọi SUA_CAU khi chỉ có câu của đề đang mở: ' + J(r0).slice(0, 200)); check('TC-20.9 ép gọi máy chủ: không lộ câu của đề đang mở', !/MOKIN/.test(J(r0)), J(r0).slice(0, 300));
    const dg = await de('Đề sẽ đóng', {}, cauTu(6, 'DGCAU')); await lamDe(s, dg, [1, 2]); await doiDe(dg, { trangThai: 'DONG' });
    m = await meta(s); check('TC-20.9 đề đóng có 2 câu sai: san 2, cho 3', m.san === 2 && m.cho === 3, J(m));
    v = await xem('2 câu làm được, 3 câu chờ', '52-san'); check('TC-20.9 nút ghi "Sửa 2 câu", trang chủ ghi 2 câu', v.nut.some((x) => /Sửa 2 câu/.test(x)) && /2 câu/.test(v.nha), J(v)); check('TC-20.9 Sổ tay cùng nút "Sửa 2 câu"', /Sửa 2 câu/.test(v.st), v.st);
    // làm trên giao diện
    const lam = async (dung) => { await p.waitForSelector('#btnSubmit'); await p.waitForTimeout(300); const t = await chu(p); const n = (await p.$$('.q')).length; for (const q of await p.$$('.q')) { const tq = await q.innerText(); const mm = tq.match(/\[(\w+)\] Câu tự soạn số (\d+)/); if (mm && dung !== null) { const dd = DAP[(+mm[2] - 1) % 6], nh = `${mm[1]} ${dd}${mm[2]}`; for (const o of await q.$$('.opt')) if ((await o.innerText()).includes(nh) === !!dung) { await o.click(); break; } } else { const o = await q.$('.opt'); if (o) await o.click(); } } return { t, n }; };
    const nop = async () => { await p.click('#btnSubmit'); await p.click('.modal [data-close="ok"]'); await p.waitForFunction(() => !document.querySelector('#btnSubmit')); await p.waitForTimeout(700); return chu(p); };
    await toi(p, '#/luyen-tap', '#ptSuaCard'); await moBai(p, p.locator('#ptSuaCard .btn-primary').first(), 'Sửa 2 câu', true); let r = await lam(true);
    note('Bài sửa câu sai: ' + r.n + ' câu, đồng hồ ' + (await chu(p, '#timer'))); check('TC-20.9 bài sửa câu sai: có 2 câu gốc, ≤ 5 câu, 7 phút', /\[DGCAU\] Câu tự soạn số 1:/.test(r.t) && /số 2:/.test(r.t) && r.n <= 5 && /^0?[67]:/.test(await chu(p, '#timer')), r.n + ' ' + (await chu(p, '#timer'))); check('TC-20.9 bài sửa không có câu của đề đang mở', !/MOKIN/.test(r.t)); await shot(p, '53-bai-sua', true);
    let t = await nop(); note('Kết quả sửa: ' + t.slice(0, 400)); await shot(p, '54-ket-qua-sua', true); await camChu(p, 'kết quả sửa câu sai'); check('Kết quả bài sửa: không lộ câu của đề đang mở', !/MOKIN/.test(t));
    m = await meta(s); check('TC-20.9 vừa làm đúng cả 2: san 0, mai 2', m.san === 0 && m.mai === 2, J(m)); v = await xem('đã sửa hết trong ngày', '55-sua-het'); check('TC-20.9 đã sửa hết hôm nay: nói hôm khác làm lại, không mời "Sửa N câu"', !v.nut.some((x) => /Sửa \d/.test(x)) && /mai|hôm khác|hôm nay/i.test(v.lt), J(v));
    await hook('tua?ms=' + NGAY); m = await meta(s); check('TC-20.9 hôm sau: 2 câu làm lại được', m.san === 2 && m.mai === 0, J(m)); v = await xem('hôm sau', '56-hom-sau'); check('TC-20.9 hôm sau: nút "Sửa 2 câu"', v.nut.some((x) => /Sửa 2 câu/.test(x)), J(v));
    await toi(p, '#/so-tay', '#nbSua'); await moBai(p, p.locator('#nbSua .btn-primary').first(), 'Sửa câu sai trong Sổ tay'); r = await lam(false); check('Từ Sổ tay bấm Sửa: vào thẳng bài làm', r.n >= 2, r.n); await nop(); m = await meta(s); note('Hôm sau làm sai lại cả 2: ' + J(m)); check('TC-20.9 làm sai lại: câu vẫn sửa được ngay, không mất khỏi danh sách', m.san === 2, J(m));
    // trùng câu kho giữa đề đóng và đề đang mở; câu tương tự
    const kho = (await thay('adminBankList', { filter: {}, page: 1, size: 60 })).items.filter((x) => /Boyle/.test(J(x))); const ma = kho.map((x) => x.maKho || x.ma || x.id).slice(0, 3); const cq = (await thay('adminBankToQuestions', { maKho: ma })).questions; note('Câu kho dùng: ' + J(ma));
    if (cq && cq.length >= 2) {
      const e1 = await de('Đề kho cũ', {}, cq.slice(0, 2)); await lamDe(k, e1, [1, 2]); await doiDe(e1, { trangThai: 'DONG' }); let q = await meta(k); note('Kho: 2 câu sai đề đã đóng: ' + J(q)); const n0 = q.san; const e2 = await de('Đề kho đang mở', {}, cq.slice(0, 1)); q = await meta(k); const ps = await goiTho('practiceStart', { token: await tkEm(k), kieu: 'KHAC_PHUC', mau: 'SUA_CAU' }); const nd = String(cq[0].noiDung).slice(0, 60);
      note(`Kho: đề mới đang mở dùng lại 1 câu: ${J(q)}`); check('TC-20.9 câu kho nằm trong cả đề đã đóng lẫn đề đang mở: không ra lại', !J(ps).includes(J(nd).slice(1, -1)) && q.san === n0 - 1, `trước ${n0}, sau ${J(q)} lộ=${J(ps).includes(J(nd).slice(1, -1))}`);
      const dv = ps.ok ? ps.data : null; note('SUA_CAU kho: ' + (dv ? dv.questions.length + ' câu, ' + (dv.thoiGian || (dv.exam && dv.exam.thoiGian)) + ' phút' : J(ps).slice(0, 200))); check('TC-20.9 thiếu câu gốc thì thêm câu tương tự, không quá 5', dv && dv.questions.length > 1 && dv.questions.length <= 5, dv && dv.questions.length);
      await doiDe(e1, { trangThai: 'MO' }); q = await meta(k); note('Thầy mở lại đề: ' + J(q)); await vao(p, k); v = await xem('chỉ còn câu tương tự', '57-tuong-tu'); check('TC-20.9 chỉ có câu tương tự: nút "Luyện câu tương tự"', q.san === 0 && q.tuongTu && v.nut.some((x) => /Luyện câu tương tự/.test(x)), J(q) + J(v)); const nt = p.locator('#ptSuaCard .btn-primary').first(); await toi(p, '#/luyen-tap', '#ptSuaCard'); if (await nt.count()) { await moBai(p, nt, 'Luyện câu tương tự'); r = await lam(null); check('Luyện câu tương tự: không lộ câu đề đang mở', !r.t.includes(nd) && r.n >= 1, r.n); await nop(); }
      void e2;
    }
    await hook('set?k=BAT_SO_TAY&v=KHONG'); const pm = await em(s, 'practiceMeta', {}); check('B1 tắt Sổ tay: suaCau là null', pm.suaCau === null, J(pm.suaCau)); await vao(p, s); await toi(p, '#/luyen-tap', '#ptNhanhCard'); note('Tắt Sổ tay, Luyện tập: ' + (await chu(p)).slice(0, 200)); await shot(p, '58-tat-so-tay-lt');
    for (const mau of ['ON_NHANH', 'MUOI_CAU']) { await hook('set?k=BAT_SO_TAY&v=CO'); const x = await goiTho('practiceStart', { token: await tkEm(s), kieu: 'KHAC_PHUC', mau }); check(`B1 máy chủ vẫn nhận mẫu cũ ${mau}`, x.ok, x.error); }
    await p.context().close();
  },

  // ===== mạng chậm, mất mạng =====
  async mang() {
    await moi({}, { LATENCY_MS: '1800' }); const [h, h2] = await hook('hs'); const a = await de('Đề mạng chậm', { ketThuc: luc(9) }); const b = await de('Đề mạng chậm hai', { ketThuc: luc(19) }); void b;
    let p = await trang(); await p.goto(S.base + '/'); await p.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' }); await p.selectOption('#selClass', h.lop); await p.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' }); await p.selectOption('#selStudent', h.id); await p.fill('#pin', h.pin); await p.dblclick('#btnLogin'); await p.waitForSelector('#homeMain'); check('Mạng chậm, bấm đúp Đăng nhập: một lần gọi', p.lenh.loginPin === 1, p.lenh.loginPin);
    // trang chủ khi dữ liệu chưa về: nút chính có nhảy chỗ không
    const nhay = []; const y = () => p.evaluate(() => { const e = document.querySelector('#homeMain .btn-primary'); return e ? [Math.round(e.getBoundingClientRect().top), e.innerText, document.querySelector('#homeMain h2') ? document.querySelector('#homeMain h2').innerText : ''].join('|') : 'chưa có'; });
    await p.evaluate(() => App.clearCache()); await p.reload(); for (let i = 0; i < 24; i++) { nhay.push(await y().catch(() => 'tải')); await doi(200); } const kh = [...new Set(nhay)]; note('Nút chính khi mạng chậm (1,8 giây): ' + J(kh)); check('Mạng chậm: nút chính không đổi đề, không nhảy chỗ khi dữ liệu về dần', kh.filter((x) => !/chưa có|tải/.test(x)).length <= 1, J(kh)); await shot(p, '60-mang-cham');
    await p.click('#homeMain .btn-primary'); await p.waitForTimeout(150); await shot(p, '61-bam-xong-cham'); check('Mạng chậm: bấm xong thấy phản hồi trong 0,2 giây', await p.evaluate(() => !!document.querySelector('.spinner, .skel, .skeleton, #btnStart, .loading') && !document.querySelector('#homeMain')), (await chu(p)).slice(0, 100)); await p.waitForSelector('#btnStart'); await p.fill('#goal', '7'); await p.click('#btnStart'); await p.click('#btnStart', { timeout: 500 }).catch(() => {}); await p.waitForSelector('#btnSubmit'); check('Mạng chậm, bấm Bắt đầu hai lần: một lượt', p.lenh.startExam === 1, p.lenh.startExam); await p.click('#q-1 .opt'); await p.waitForTimeout(300);
    // mất mạng khi đang làm, về trang chủ, vào lại
    await p.context().setOffline(true); await p.evaluate(() => { location.hash = '#/'; }); await p.waitForTimeout(2500); let t = await chu(p, 'body'); note('Mất mạng, về trang chủ: ' + t.slice(0, 260)); await shot(p, '62-mat-mang'); check('Mất mạng khi đang dở: trang chủ vẫn có "Tiếp tục làm bài"', /Tiếp tục làm bài/.test(t), t.slice(0, 200));
    for (const u of ['#/luyen-tap', '#/lich-su', '#/so-tay', '#/nhom', '#/thong-ke']) { await p.evaluate((x) => { location.hash = x; }, u); await p.waitForTimeout(1500); t = await chu(p); note(`Mất mạng ${u}: ${t.slice(0, 160)}`); check(`Mất mạng ${u}: có lời báo, không trơ trang hay quay mãi`, t.length > 20 && !/undefined|TypeError|Failed to fetch/i.test(t) && !(await p.$('#app .spinner')), t.slice(0, 160)); }
    await shot(p, '63-mat-mang-trang'); await p.context().setOffline(false); await p.evaluate(() => { location.hash = '#/'; }); await p.waitForSelector('#homeMain'); await p.waitForTimeout(2500); const c = await chinh(p); check('Có mạng lại: "Tiếp tục làm bài" đúng đề', /Tiếp tục/.test(c.nhan || '') && /mạng chậm/.test(c.chu), J(c)); await p.click('#homeMain .btn-primary'); await p.waitForSelector('#btnSubmit');
    await p.context().setOffline(true); await p.click('#btnSubmit'); await p.click('.modal [data-close="ok"]'); await p.waitForTimeout(2500); t = await chu(p, 'body'); note('Nộp khi mất mạng: ' + t.slice(-300)); check('Nộp khi mất mạng: bài không mất, có báo', await hien(p, '#btnSubmit') || /mạng|thử lại|gửi lại/i.test(t), t.slice(0, 200)); await shot(p, '64-nop-mat-mang'); await p.context().setOffline(false); await p.context().close();
    // máy chủ trả lỗi một nửa: luyện tập hỏng
    p = await trang(); await vao(p, h2); await p.route('**/exec', (r) => (/"action":"(practiceMeta|notebook|gamify|nhom)/i.test(r.request().postData() || '') ? r.abort() : r.continue())); await toi(p, '#/', '#homeMain'); await p.waitForTimeout(800); const c2 = await chinh(p); check('Phần phụ tải hỏng: ô chính vẫn là đề thầy giao', /Đề mạng chậm/.test(c2.chu) && c2.nut === 1, J(c2)); const x = await xau(p); check('Phần phụ tải hỏng: trang chủ không có chữ hỏng', !x.length, J(x)); await shot(p, '65-phan-phu-hong', true); void a;
    await p.context().close();
  },

  // ===== máy chủ cũ =====
  async cu() {
    for (const [v, env] of [['1.20.4', { SERVER_COMPAT: '1.20.4', COMPAT_BANK: '1', SETTINGS_JSON: J(DU) }], ['1.0.0', { SERVER_COMPAT: '1.0.0' }]]) {
      const s = await moMayChu(PORT_OLD, env); const M = 'Máy chủ ' + v + ': '; const H = { id: 'HS0001', lop: '12A1', pin: '0101' };
      if (v === '1.20.4') { let cur = null; for (let i = 0; i < 30; i++) { const r = await thay('adminPracticeSync', { filter: {}, mode: 'them', cursor: cur }); cur = r.tiepTuc; if (cur == null) break; } }
      const p = await trang(); await vao(p, H); let c = await chinh(p); check(M + 'trang chủ có ô chính là đề thầy giao', /Đề mẫu/.test(c.chu) && c.nut === 1, J(c)); await shot(p, '70-may-chu-' + v, true); await nhieuCo(p, M + 'trang chủ', 'TC-20.9');
      note(M + 'trang chủ: ' + (await chu(p)).slice(0, 400));
      // làm bài trên giao diện, để trống → sai hết
      await p.click('#homeMain .btn-primary'); await p.waitForSelector('#btnStart'); if (await hien(p, '#goal')) await p.fill('#goal', '6'); await p.click('#btnStart'); await p.waitForSelector('#btnSubmit'); await p.goto(S.base + '/#/'); await p.waitForSelector('#homeMain'); await p.waitForTimeout(400); c = await chinh(p); check(M + 'đang dở: "Tiếp tục làm bài"', /Tiếp tục/.test(c.nhan || ''), J(c)); await p.click('#homeMain .btn-primary'); await p.waitForSelector('#btnSubmit'); await p.click('#btnSubmit'); await p.click('.modal [data-close="ok"]'); await p.waitForFunction(() => /ket-qua/.test(location.hash)); await p.waitForTimeout(500);
      const an = await de('Đề đã đóng của thầy', {}, cauTu(6, 'CUDG')); await lamDe(H, an, [1, 2, 3]); await doiDe(an, { trangThai: 'DONG' });
      const pmc = await goiTho('practiceMeta', { token: await tkEm(H) }); note(M + 'practiceMeta: soCauSai=' + (pmc.data && pmc.data.soCauSai) + ' suaCau=' + (pmc.data && J(pmc.data.suaCau)) + ' ' + (pmc.error || ''));
      const dsH = []; for (const u of ['#/', '#/luyen-tap', '#/luyen-tap/nhanh', '#/so-tay', '#/nhom', '#/lich-su', '#/thong-ke', '#/bang-xep-hang', '#/thanh-tich']) { await toi(p, u); const t = await chu(p); (await xau(p)).concat(await soi(p)).forEach((x) => dsH.push(u + ': ' + x)); if (t.length < 15 || /Không có chức năng|Có lỗi/.test(t)) dsH.push(u + ' ' + t.slice(0, 80)); await camChu(p, M + u); const n = await p.evaluate(() => { const a = document.querySelector('#navToggle'); return a.innerText.replace(/\s+/g, ' ').trim(); }); if (n !== '☰ Menu') dsH.push(u + ' nút ghi ' + n); if (/luyen-tap$|so-tay|lich-su/.test(u)) await shot(p, `71-${v}-${u.replace(/\W+/g, '')}`, true); } check(M + 'mọi trang mở được, không tràn, không chữ hỏng', !dsH.length, J(dsH));
      if (v === '1.0.0') { const mu = await p.$$eval('#nav a', (l) => l.filter((a) => !a.classList.contains('hidden')).map((a) => a.textContent.trim()).join()); note(M + 'menu: ' + mu); check(M + 'menu không có Luyện tập, Sổ tay, Nhóm (máy chủ chưa có)', mu === 'Trang chủ,Kết quả', mu); await toi(p, '#/', '#homeMain'); const t = await chu(p); check(M + 'trang chủ không mời Đề nhanh, Sửa câu sai', !/Đề nhanh|Sửa câu sai/i.test(t), t.slice(0, 300)); await p.click('#btnUser'); note(M + 'khung tài khoản: ' + (await chu(p, '#userMenu'))); check(M + 'không có Đổi PIN', !(await hien(p, '#btnPin'))); check(M + 'có Đăng xuất', await hien(p, '#btnLogout')); }
      else {
        await toi(p, '#/', '#homeMain'); await p.waitForTimeout(2500); const oNha = await chu(p, '#homeSua'); check(M + 'ô Sửa câu sai ở trang chủ cho biết có câu sửa được, khớp với trang Luyện tập', /3 câu/.test(oNha) && !/đang chờ/.test(oNha), oNha + ' — trong khi máy chủ báo soCauSai = ' + pmc.data.soCauSai); await shot(p, '73-cu-nha-sua'); note(M + 'ô Sửa câu sai ở trang chủ: ' + (await chu(p, '#homeSua')) + ' · ô chính ' + J(await chinh(p))); await toi(p, '#/luyen-tap', '#ptSuaCard'); note(M + 'khối Sửa câu sai: ' + (await chu(p, '#ptSuaCard'))); const nut = p.locator('#ptSuaCard .btn-primary').first(); const co = await nut.count() && await nut.isVisible(); check(M + 'có 3 câu sai ở đề đã đóng: có nút Sửa', co, await chu(p, '#ptSuaCard')); if (co) { await moBai(p, nut, M + 'Sửa câu sai', true); const t = await chu(p); check(M + 'bấm Sửa câu sai: vào thẳng bài làm có câu đã sai', await hien(p, '#btnSubmit') && /CUDG/.test(t), (await chu(p, 'body')).slice(0, 200)); check(M + 'bài sửa không lộ câu của đề đang mở', !/nhiệt độ sôi của nước theo thang Kelvin/.test(t)); await shot(p, '72-cu-bai-sua'); }
        await toi(p, '#/luyen-tap/nhanh', '#ptQuick'); if (await hien(p, '#ptQuick')) { const tr = p.lenh.practiceStart || 0; await p.dblclick('#ptQuick').catch(() => {}); await p.waitForTimeout(1500); note(M + 'Làm đề nhanh khi bài khác đang dở: ' + J(p.hop || []) + ' ' + (await chu(p, 'body')).slice(0, 160)); check(M + 'bấm đúp Làm đề nhanh: tối đa một bài', (p.lenh.practiceStart || 0) - tr <= 1, (p.lenh.practiceStart || 0) - tr); }
      }
      await p.context().close(); await tatMayChu(s); await doi(300);
    }
  }
};

(async () => {
  const ten = CHON.length ? CHON : Object.keys(PHAN); let hong = 0;
  for (const n of ten) {
    if (!PHAN[n]) { console.error('Không có phần ' + n); process.exit(2); }
    kq.length = 0; loi.length = 0; ghi.length = 0; const t0 = Date.now(); B = await chromium.launch(); S = null;
    try { await PHAN[n](); } catch (e) {
      loi.push('DỪNG GIỮA CHỪNG: ' + (e.stack || e).toString().split('\n').filter((x) => !/node_modules|node:internal/.test(x)).slice(0, 5).join(' | '));
      try { const pg = B.contexts().flatMap((c) => c.pages())[0]; if (pg) { await shot(pg, 'zz-dung-' + n); ghi.push('Trang lúc dừng: ' + pg.url() + ' ' + (await chu(pg, 'body')).slice(0, 300)); } } catch (x) { /* bỏ qua */ }
    }
    await B.close(); if (S && con.has(S.p)) await tatMayChu(S);
    console.log(`\n===== PHẦN ${n} (${Math.round((Date.now() - t0) / 1000)} giây) =====\n` + kq.join('\n')); if (ghi.length && process.env.GHI !== '0') console.log('--- ghi nhận\n· ' + ghi.join('\n· ')); if (loi.length) console.log('--- KHÔNG ĐẠT\n- ' + loi.join('\n- ')); hong += loi.length;
  }
  console.log(hong ? `\nPHA 20 KIỂM THỬ: ${hong} chỗ KHÔNG ĐẠT` : '\nPHA 20 KIỂM THỬ ĐẠT'); console.log('Ảnh: ' + SHOTS); process.exit(hong ? 1 : 0);
})();
