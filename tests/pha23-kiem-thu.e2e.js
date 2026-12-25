// Kiểm thử độc lập Pha 23 (vai KIỂM THỬ) — Cuốn lịch của em, giao diện (docs/spec/pha-23-cuon-lich.md). Khoảng một phút.
// Máy chủ chính: PORT=… HS_MAU=8 BANK_ROWS=600 node tests/dev-server.js, chạy kèm ADMIN_PW=<mật khẩu in ra>.
// Tự mở và tự tắt thêm: PORT_CU (máy chủ chưa có cuonLich), PORT_THANG (đổi ngày, đổi mục tiêu tháng), PORT_TAT (các công tắc).
//   PORT=… ADMIN_PW=… node tests/pha23-kiem-thu.e2e.js [thư mục ảnh]     ONLY=<chữ trong tên kịch bản> để chạy riêng
// Lỗi đã báo cáo có mã KT-n ở đầu dòng. Em, PIN, đề đều tự soạn; không có dữ liệu thật.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha23-kiem-thu');
fs.mkdirSync(SHOTS, { recursive: true });
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');
const errors = [], results = [], J = JSON.stringify, enc = encodeURIComponent, DAY = 864e5;
const check = (ten, dk, tin) => { results.push((dk ? '✓ ' : '✗ ') + ten + (dk || tin == null ? '' : ' — ' + tin)); if (!dk) errors.push(ten + (tin == null ? '' : ': ' + tin)); return !!dk; };
const con = [];

/* ---------- máy chủ ---------- */
function may(port, mk) {
  const S = { base: 'http://localhost:' + port, mk, tua: 0 };
  S.hook = (q) => fetch(S.base + '/__' + q).then((r) => r.json());
  /** Đặt đồng hồ máy chủ giả tới giờ Việt Nam đã cho, "2027-01-12 07:00". */
  S.den = async (s) => { const { now } = await S.hook('p16?m=now'); await S.hook('tua?ms=' + (Date.parse(s.replace(' ', 'T') + ':00+07:00') - now)); };
  S.goi = async (action, body) => { const r = await fetch(S.base + '/exec', { method: 'POST', body: J(Object.assign({ action }, body)) }).then((x) => x.json()); if (!r.ok) throw new Error(action + ': ' + r.error); return r.data; };
  S.thay = async (a, b) => S.goi(a, Object.assign({ token: (await S.goi('loginAdminPassword', { password: S.mk })).token }, b));
  S.em = async (h, a, b) => S.goi(a, Object.assign({ token: (await S.goi('loginPin', { studentId: h.id, pin: h.pin })).token }, b));
  S.set = (k, v) => S.hook(`set?k=${k}&v=${enc(v)}`);
  let so = 0;
  /** Em mới tinh (PIN giả = ngày + tháng của ngày sinh giả); ch: tham số /__ch để đặt sẵn chuỗi và ngày học. */
  S.moi = async (ch, lop) => { const sinh = '05/06/2008', l = lop || '12K1', { id } = await S.thay('adminSaveStudent', { student: { hoTen: 'Em Thử ' + String(++so).padStart(2, '0'), lop: l, ngaySinh: sinh } }); await S.hook(`xp?sid=${id}&xp=300&nhanVat=meo`); if (ch) await S.hook(`ch?sid=${id}&${ch}`); return { id, pin: sinh.slice(0, 5).replace('/', ''), lop: l }; };
  S.bat = async () => { for (const [k, v] of [['CHO_THANH_TICH', 'CO'], ['CHO_LUYEN_TAP', 'CO'], ['CHO_HUY_HIEU', 'CO'], ['CHO_THU_THACH', 'CO'], ['CHO_NHIEM_VU', 'KHONG'], ['BAT_SO_TAY', 'CO']]) await S.set(k, v); };
  return S;
}
function moMay(port, env) {
  return new Promise((xong, loi) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(port)], { env: Object.assign({}, process.env, { PORT: String(port), HS_MAU: '0', BANK_ROWS: '' }, env), stdio: ['ignore', 'pipe', 'pipe'] });
    con.push(p); let ra = '';
    const nghe = (b) => { ra += b; const m = /mật khẩu: ([^)\n]+)\)/.exec(ra); if (m) xong(may(port, m[1])); };
    p.stdout.on('data', nghe); p.stderr.on('data', nghe); p.on('exit', (c) => loi(new Error('dev-server dừng (' + c + '): ' + ra.slice(0, 300))));
    setTimeout(() => loi(new Error('dev-server không lên: ' + ra.slice(0, 300))), 40000).unref();
  });
}

/* ---------- trình duyệt ---------- */
let browser;
async function trang(o = {}) {
  const w = o.w || 390, ctx = o.ctx || await browser.newContext({ viewport: { width: w, height: w > 700 ? 900 : 780 }, colorScheme: o.toi ? 'dark' : 'light', timezoneId: 'Asia/Ho_Chi_Minh', hasTouch: !!o.cham, isMobile: !!o.cham, reducedMotion: o.dong ? 'no-preference' : 'reduce' });
  const p = await ctx.newPage(); p.lenh = {}; p.goi = []; p.tai = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  p.on('request', (r) => { if (/cuon-lich|Sriracha/.test(r.url())) p.tai.push(r.url()); if (r.method() === 'POST') { try { const b = JSON.parse(r.postData()); p.lenh[b.action] = (p.lenh[b.action] || 0) + 1; p.goi.push(b); } catch (e) { /* bỏ qua */ } } });
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await p.route(/cdnjs\.cloudflare\.com/, (r) => { const f = path.join(KATEX, r.request().url().replace(/^.*\/KaTeX\/[^/]+\//, '')); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f }) : r.fulfill({ status: 200, body: '' }); });
  return p;
}
async function dangNhap(p, h) {
  await p.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' }); await p.selectOption('#selClass', h.lop);
  await p.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' }); await p.selectOption('#selStudent', h.id);
  await p.fill('#pin', h.pin); await p.click('#btnLogin');
}
async function vao(S, p, h) {
  p.S = S; await p.goto(S.base + '/'); await dangNhap(p, h); await p.waitForSelector('#homeMain');
  await p.waitForTimeout(200); for (let i = 0; i < 4 && await p.$('.overlay, .gm-dim'); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(120); }
}
const im = (p) => p.waitForFunction(() => { const s = document.getElementById('syncPill'); return document.querySelector('.cl-luoi') && (!s || s.classList.contains('hidden')); }, null, { timeout: 15000 }).then(() => p.waitForTimeout(120));
async function lich(p, h) { await p.goto(p.S.base + '/' + (h || '#/thanh-tich/lich')); await p.reload(); await im(p); }
const chu = (p, s) => p.$eval(s, (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
const shot = (p, ten, full = true) => p.screenshot({ path: path.join(SHOTS, ten + '.jpg'), type: 'jpeg', quality: 70, fullPage: full });
const xongLuu = (p) => p.waitForFunction(() => /Đã lưu/.test((document.getElementById('clLuu') || {}).textContent), null, { timeout: 9000 }).then(() => true, () => false);
/** Nhãn trên tờ: tên, vị trí, cỡ, góc (góc -11° và 349° là một; làm tròn 0,1 như máy chủ). */
const nhan = (p) => p.$$eval('.cl-to .cl-nhan', (a) => a.map((e) => { const so = (v) => Math.round(+(v.match(/-?[\d.]+(?=\)|deg|px)/g) || [0]).pop() * 10) / 10; return [e.getAttribute('aria-label'), so(e.style.left), so(e.style.top), so(e.style.width), (Math.round(so(e.style.transform.replace(/\)$/, ''))) + 360) % 360].join('|'); }));
const con4 = async (p) => +((await chu(p, '#clBen h3')).match(/\d+/) || [0])[0];
const choDen = (p, fn, a) => p.waitForFunction(fn, a, { timeout: 6000 }).then(() => true, () => false);
const oNgay = (p, d) => p.$eval(`[data-d="${d}"]`, (e) => e.getAttribute('aria-label')).catch(() => '(không có ô ' + d + ')');
const thangXem = (p) => p.$eval('.cl-o', (e) => e.dataset.d.slice(0, 7));
/** Giữ (không cho tới máy chủ) các lệnh khớp cho tới khi gọi hàm trả về. */
async function giu(p, ten) { let mo; const cua = new Promise((r) => { mo = r; }); let giuDuoc = 0; await p.route('**/exec', async (r) => { let a = ''; try { a = JSON.parse(r.request().postData()).action; } catch (e) { /* bỏ qua */ } if (a === ten) { giuDuoc++; await cua; } await r.continue().catch(() => {}); }); return { mo, dem: () => giuDuoc }; }

/** Soát mắt máy: tràn ngang, chữ bị cắt trong khung, vùng chạm, tương phản, chữ hỏng. */
async function soat(p, ten) {
  const r = await p.evaluate(() => {
    const v = document.documentElement.clientWidth, tran = [], cham = [], cat = [], mau = [], goc = document.getElementById('cl');
    if (document.documentElement.scrollWidth > v + 1) tran.push('trang rộng ' + document.documentElement.scrollWidth);
    const hien = (e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
    goc.querySelectorAll('*').forEach((e) => { if (e.closest('svg, .cl-bias, .cl-ngang, .cl-gc .cl-hang, .cl-nhan') || !hien(e)) return; const b = e.getBoundingClientRect(); if (b.width && (b.right > v + 1 || b.left < -1)) tran.push(e.tagName + '.' + e.className); });
    goc.querySelectorAll('button, a, summary, input').forEach((e) => { if (!hien(e) || e.matches('.cl-nhan')) return; const b = e.getBoundingClientRect(); if (b.height < 43.5 || (b.width < 43.5 && !e.matches('.cl-o'))) cham.push((e.id || e.textContent.trim().slice(0, 16) || e.className) + ' ' + Math.round(b.width) + '×' + Math.round(b.height)); });
    goc.querySelectorAll('button:not(.cl-o):not(.cl-nhan), h2, h3, .cl-chuoi div').forEach((e) => { if (hien(e) && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') cat.push(e.textContent.trim().slice(0, 24)); });
    const so = (s) => (s.match(/[\d.]+/g) || []).map(Number), l = (c) => { const k = c.slice(0, 3).map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
    const nen = (e) => { const ds = []; for (; e; e = e.parentElement) { const vet = e.matches('.cl-o em i') && (getComputedStyle(e).backgroundImage.match(/rgb\([^)]*\)/) || [])[0]; /* nền tô bút dạ quang là dải màu */ const c = so(vet || getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > 0) { ds.push(c); if (c.length === 3 || c[3] === 1) break; } } let k = ds.length && (ds[ds.length - 1].length === 3 || ds[ds.length - 1][3] === 1) ? ds.pop() : [255, 255, 255]; while (ds.length) { const c = ds.pop(); k = [0, 1, 2].map((i) => c[i] * c[3] + k[i] * (1 - c[3])); } return k; };
    const mo = (e) => { let o = 1; for (; e && e !== goc; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
    [...goc.querySelectorAll('*')].filter((e) => !e.closest('svg') && hien(e) && !e.closest('button:disabled') && [...e.childNodes].some((n) => n.nodeType === 3 && /[\p{L}\d]/u.test(n.data))).forEach((e) => {
      const cs = getComputedStyle(e), b = nen(e), k = mo(e), c0 = so(cs.color), a = (c0.length > 3 ? c0[3] : 1) * k, c = [0, 1, 2].map((i) => c0[i] * a + b[i] * (1 - a)), x = l(c), y = l(b), px = parseFloat(cs.fontSize), to = px >= 24 || (px >= 18.6 && +cs.fontWeight >= 700), t = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      if (t < (to ? 3 : 4.5) - 0.05) mau.push(`${(e.className || e.tagName).toString().slice(0, 12)} "${e.textContent.trim().slice(0, 14)}" ${t.toFixed(2)}`);
    });
    const hong = goc.innerText.match(/undefined|NaN|\[object|null\b|Infinity/g) || [];
    return { tran: [...new Set(tran)].slice(0, 4), cham: [...new Set(cham)].slice(0, 5), cat: [...new Set(cat)].slice(0, 4), mau: [...new Set(mau)].slice(0, 8), hong };
  });
  check(`TC-23.14 ${ten}: không tràn ngang, nút không cắt chữ, không chữ hỏng`, !r.tran.length && !r.cat.length && !r.hong.length, J([r.tran, r.cat, r.hong]));
  check(`${/chi tiết ngày/.test(ten) ? 'KT-12 ' : ''}TC-23.14 ${ten}: vùng chạm ≥ 44 px`, !r.cham.length, J(r.cham));
  return r.mau;
}
async function lamDe(p, id, S) {
  await p.goto(S.base + '/#/lam-bai/' + enc(id)); await p.waitForSelector('#btnStart'); await p.waitForTimeout(400); if (!(await p.inputValue('#goal').catch(() => 'x'))) await p.fill('#goal', '8');
  await p.click('#btnStart'); await p.waitForSelector('.q', { timeout: 15000 });
  for (const q of await p.$$('.q')) await (await q.$(`[data-opt="${'ABCDAB'[+/Câu thử (\d+)/.exec(await q.innerText())[1] - 1]}"]`)).click();
  await S.hook('tua?ms=' + 12 * 60e3); await p.click('#btnSubmit'); await p.click('[data-close="ok"]'); await p.waitForSelector('#gmXp', { timeout: 20000 }); await p.waitForTimeout(300);
}

/* ================= KỊCH BẢN ================= */
const kb = {};
const NAY = '2027-01-12'; // thứ Ba, máy chủ chính đứng yên ở ngày này
const truoc = (n) => new Date(Date.parse(NAY) + n * DAY).toISOString().slice(0, 10);

kb['chinh luồng thật'] = async (S) => {
  const h = await S.moi('so=1&max=1&the=1&hoc=-1'), de = (await S.hook('p16?m=de&ten=' + enc('Đề luồng thật'))).data.id, de2 = (await S.hook('p16?m=de&ten=' + enc('Đề thứ hai'))).data.id;
  const p = await trang(); await vao(S, p, h); await lamDe(p, de, S);
  check('TC-23.15 trang chủ, trang làm bài, trang kết quả không tải mã, phông của lịch, không gọi cuonLich', !p.tai.length && !p.lenh.cuonLich, J([p.tai, p.lenh.cuonLich]));
  check('Mục 6: trang kết quả có nút "Dán nhãn lên lịch" ở dòng ngày học, không tự bật hộp', /Dán nhãn lên lịch/.test(await chu(p, '#stRes #stLich')) && !(await p.$('.overlay, .gm-dim')), await chu(p, '#gmXp'));
  check('nút "Dán nhãn lên lịch" cao ≥ 44 px', (await p.$eval('#stLich', (e) => e.getBoundingClientRect().height)) >= 43.5); await shot(p, 'kt-ket-qua-390');
  await p.click('#stLich'); await im(p);
  check('TC-23.1 từ trang kết quả sang Lịch: ô hôm nay đã học, mời chọn nhãn, còn 6 nhãn (4 + 2 ngày)', /đã học/.test(await oNgay(p, NAY)) && /còn 6 nhãn/.test(await chu(p, '#clThuong')), await oNgay(p, NAY) + ' / ' + await chu(p, '#clThuong'));
  await p.click('[data-thuong="tenlua"]'); check('chọn nhãn thưởng thì lưu ngay', await xongLuu(p), await chu(p, '#clLuu')); const n1 = await nhan(p);
  await p.reload(); await im(p); check('tải lại: nhãn còn nguyên chỗ, không mời lần hai', J(await nhan(p)) === J(n1) && n1.length === 1 && !(await p.$('#clThuong')), J(await nhan(p)));
  await p.click('#clTT'); check('TC-23.1 sau khi dán còn 5 nhãn', (await con4(p)) === 5, String(await con4(p))); await p.click('#clTT');
  const m2 = await trang({ w: 1280 }); await vao(S, m2, h); await lich(m2); check('KT-1 máy khác: em đã nhận nhãn hôm nay thì không mời "Chọn nhãn thưởng" lần nữa', (await nhan(m2)).length === 1 && !(await m2.$('#clThuong')), await chu(m2, '#clThuong'));
  await m2.context().close(); await lamDe(p, de2, S); check('bài thứ hai trong ngày: trang kết quả không còn dòng ngày học mới và nút dán nhãn', !(await p.$('#stLich')));
  await lich(p); await p.click('#clTT'); check('TC-23.1 bài thứ hai trong ngày không thêm nhãn', (await con4(p)) === 5, String(await con4(p))); await p.context().close();
};
kb['chinh thử thách lớp'] = async (S) => {
  const a = await S.moi('so=1&max=1&the=1&hoc=-1', '12K2'), b = await S.moi('', '12K2'), p = await trang(); await vao(S, p, a); await lich(p); check('Mục 1: lớp chưa có thử thách thì trang Lịch không có khung', !(await p.$('#tcLop')));
  await S.thay('adminThuThachLuu', { tc: { lop: '12K2', loai: 'NGAY', muc: 10, den: '20/01/2027', loiHua: 'Chữa đề & <b>quà</b> nhỏ' } }); await S.hook(`tc?sid=${a.id}&gop=4`);
  await p.evaluate(() => App.clearCache()); await p.goto(S.base + '/#/'); await p.reload(); await p.waitForSelector('#tcHome'); check('Mục 6: dòng thử thách ở trang chủ dẫn tới Lịch', (await p.getAttribute('#tcHome', 'href')) === '#/thanh-tich/lich/lop');
  await p.click('#tcHome'); await im(p); await p.waitForTimeout(300);
  const thay = await p.$eval('#tcLop', (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), innerHeight]; }).catch(() => null);
  check('TC-23.12 …/lich/lop cuộn tới khung thử thách', thay && thay[0] >= -5 && thay[0] < thay[2] / 2, J(thay));
  const t = await chu(p, '#tcLop'); check('TC-23.12 khung có lời hứa (thẻ HTML thành chữ), phần em góp, nút hành động', t.includes('<b>quà</b>') && /Em góp 4/.test(t) && !!(await p.$('#tcLop #tcGo')), t); await shot(p, 'kt-thu-thach-390');
  await p.goto(S.base + '/#/thanh-tich/thu-thach/lop'); await p.reload(); await im(p); check('Q3: địa chỉ cũ …/thu-thach/lop dẫn về …/lich/lop', p.url().endsWith('#/thanh-tich/lich/lop') && !!(await p.$('#tcLop')), p.url());
  // lớp đạt mốc nhờ bạn: b làm bài thật trên máy chủ
  await S.hook(`tc?sid=${b.id}&gop=5`); const de = (await S.hook('p16?m=de&ten=' + enc('Đề của bạn'))).data.id; await S.hook(`p16?m=lam&sid=${b.id}&de=${de}&phut=12`);
  await p.goto('about:blank'); await p.goto(S.base + '/#/thanh-tich/lich'); await p.waitForSelector('#tcPop', { timeout: 9000 }).catch(() => {});
  const pop = await chu(p, '#tcPop'); check('TC-23.12 lớp đạt mốc: mở thẳng trang Lịch thấy hộp chúc mừng kèm XP và lời hứa', /Lớp 12K2 đạt mốc/.test(pop) && /\+\d+ XP/.test(pop) && pop.includes('<b>quà</b>'), pop); await shot(p, 'kt-chuc-mung-390', false);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await im(p); check('TC-23.12 sau khi đóng: khung ghi đã đạt, đã nhận XP; hộp không chồng hai lần', /đã đạt/.test(await chu(p, '#tcLop')) && /Em đã nhận \+\d+ XP/.test(await chu(p, '#tcLop')) && !(await p.$('.overlay, .gm-dim, #tcPop')), await chu(p, '#tcLop'));
  await p.reload(); await im(p); await p.waitForTimeout(300); check('TC-23.12 mở lại: hộp chúc mừng không hiện nữa', !(await p.$('#tcPop')));
  const xp = (await S.em(a, 'xpMe', {})).xp; check('TC-23.12 xpMe và cuonLich gọi song song: thưởng cộng đúng một lần', xp === 300 + +(pop.match(/\+(\d+) XP/) || [0, 0])[1], String(xp)); await p.context().close();
};
kb['chinh các trạng thái chuỗi'] = async (S) => {
  const bang = [['ngày cuối', 'so=5&max=9&the=0&hoc=-3,-4', /ngày cuối giữ chuỗi 5 ngày/, /^5chuỗi/], ['đã tắt', 'so=5&max=9&the=0&hoc=-6,-7', /Ngọn lửa 5 ngày đã tắt, kỷ lục 9 ngày vẫn là của em/, /^0chuỗi/], ['đứng yên', 'so=4&max=4&the=1&hoc=-2,-3', /Em đã lỡ 1 ngày, chuỗi vẫn giữ/, /^4chuỗi/], ['chưa học bao giờ', '', /đến lượt em/, /^0chuỗi/]];
  await Promise.all(bang.map(async ([ten, ch, re, so], i) => {
    const h = await S.moi(ch), p = await trang({ w: 390 }); await vao(S, p, h); await lich(p); const v = await chu(p, '#clHomNay');
    check(`Mục 1: chuỗi ${ten}: khung việc nói đúng, có nút làm đề`, re.test(v) && !!(await p.$('#clHomNay a.btn')), v); check(`chuỗi ${ten}: dòng số đúng`, so.test(await chu(p, '#clChuoi')), await chu(p, '#clChuoi'));
    check(`chuỗi ${ten}: ô hôm nay "Đến lượt em!"`, /Đến lượt em!/.test(await chu(p, '.cl-nay')) && /hôm nay/.test(await oNgay(p, NAY)), await chu(p, '.cl-nay')); if (i < 2) await shot(p, 'kt-chuoi-' + i + '-390'); await p.context().close();
  }));
  const h = await S.moi('so=5&max=5&the=2&hoc=-5'), p = await trang(); await vao(S, p, h); await lich(p); const n = []; for (let i = 1; i < 5; i++) n.push(/thẻ giữ lửa/.test(await oNgay(p, truoc(-i))) ? 1 : 0);
  check('Mục 2: lỡ 4 ngày, có 2 thẻ: đúng 2 ngày sau hiện dấu thẻ giữ lửa', J(n) === '[1,1,0,0]', J(n)); await p.click(`[data-d="${truoc(-1)}"]`); check('bấm ngày dùng thẻ: nói rõ đã dùng thẻ', /dùng một thẻ giữ lửa/.test(await chu(p, '#clNgay'))); await p.context().close();
};
kb['chinh đổi người dùng'] = async (S) => {
  const a = await S.moi('so=1&max=1&the=1&hoc=-1'), b = await S.moi('so=1&max=1&the=1&hoc=-1'), p = await trang(); await vao(S, p, a); await lich(p);
  await p.route('**/exec', (r) => (/cuonLichLuu/.test(r.request().postData() || '') ? r.abort() : r.continue()));
  await p.click('#clTT'); await p.click('[data-nhan="meo"]'); await p.click('#clTT'); await p.click('.cl-nay'); await p.fill('#clGhi', 'BIMAT A'); await p.keyboard.press('Enter');
  await p.waitForFunction(() => /Chưa lưu được/.test(document.getElementById('clLuu').textContent), null, { timeout: 9000 }).catch(() => {}); check('TC-23.9 mất mạng: báo chưa lưu được', /Chưa lưu được/.test(await chu(p, '#clLuu')));
  await p.unroute('**/exec'); await p.click('#btnUser'); await p.click('#btnLogout'); await p.click('[data-close="ok"]'); await p.waitForSelector('#selClass'); await p.waitForTimeout(500);
  const bao = await p.$$eval('.toast-wrap .toast', (x) => x.map((e) => e.textContent.trim())); check('KT-2 đăng xuất từ trang Lịch khi còn phần chưa lưu: không hiện lỗi đỏ về phiên đăng nhập', !bao.some((x) => /[Pp]hiên|đăng nhập lại|hết hạn/.test(x)), J(bao));
  p.goi = []; await dangNhap(p, b); await p.waitForSelector('#homeMain'); await lich(p); await p.waitForTimeout(400);
  check('đổi người dùng cùng máy: lịch của bạn trống, không thấy nhãn và ghi chú của em trước, không gửi hộ', !(await nhan(p)).length && !/BIMAT/.test(await p.content()) && !p.goi.some((g) => g.action === 'cuonLichLuu'), J(p.goi.filter((g) => g.action === 'cuonLichLuu').map((g) => g.ghi)));
  check('máy chủ: lịch của bạn vẫn trống', !J(await S.em(b, 'cuonLich', {})).includes('BIMAT'));
  await p.click('#btnUser'); await p.click('#btnLogout'); await p.click('[data-close="ok"]'); await dangNhap(p, a); await p.waitForSelector('#homeMain'); await lich(p); await p.waitForTimeout(500);
  const x = await S.em(a, 'cuonLich', {}); check('TC-23.9 em cũ đăng nhập lại: bản nháp tự gửi đủ nhãn và ghi chú', x.ghi[NAY] === 'BIMAT A' && x.to['2027-01'].n.length === 1 && (await nhan(p)).length === 1, J([x.ghi, x.to])); await p.context().close();
  // lượt lưu còn đang bay khi bạn khác đăng nhập
  const c = await S.moi('so=1&max=1&the=1&hoc=-1'), d = await S.moi('so=1&max=1&the=1&hoc=-1'), q = await trang(); await vao(S, q, c); await lich(q); const cua = await giu(q, 'cuonLichLuu');
  await q.click('.cl-nay'); await q.fill('#clGhi', 'ghi một'); await q.keyboard.press('Enter'); await q.waitForTimeout(150); await q.fill('#clGhi', 'BIMAT C'); await q.keyboard.press('Enter'); await q.waitForTimeout(100);
  await q.click('#btnUser'); await q.click('#btnLogout'); await q.click('[data-close="ok"]'); await dangNhap(q, d); await q.waitForSelector('#homeMain'); cua.mo(); await q.waitForTimeout(1200);
  const y = await S.em(d, 'cuonLich', {}); check('KT-3 em đăng xuất khi máy còn đang lưu, bạn khác đăng nhập: ghi chú của em không bị ghi vào lịch của bạn', !J(y.ghi).includes('BIMAT'), 'lịch của bạn: ' + J(y.ghi) + ', lịch của em: ' + J((await S.em(c, 'cuonLich', {})).ghi)); await q.context().close();
  // rời trang lúc đăng xuất: lời gọi không còn phiên trả lời muộn
  const e = await S.moi('so=1&max=1&the=1&hoc=-1'), f = await S.moi(''), r = await trang(); await vao(S, r, e); await lich(r); await r.click('#clTT'); await r.click('[data-nhan="sao"]'); const cua2 = await giu(r, 'cuonLichLuu');
  await r.click('#btnUser'); await r.click('#btnLogout'); await r.click('[data-close="ok"]'); await dangNhap(r, f); await r.waitForSelector('#homeMain'); cua2.mo(); await r.waitForTimeout(900);
  check('KT-2 em trước đăng xuất khi đang trang trí, mạng chậm: bạn vừa đăng nhập không bị đẩy ra', !!(await r.$('#homeMain')) && !(await r.$('#selClass')), r.url() + ' ' + J(await r.$$eval('.toast-wrap .toast', (x) => x.map((k) => k.textContent.trim())))); await r.context().close();
};
kb['chinh dữ liệu mới về khi đang trang trí'] = async (S) => {
  const h = await S.moi('so=3&max=3&the=1&hoc=-1,-2,-3'), p = await trang(), q = await trang({ w: 1280 }); await Promise.all([vao(S, p, h), vao(S, q, h)]); await lich(p); // máy 1 có bản lưu cũ (trống)
  await lich(q); await q.click('#clTT'); for (const k of ['sao', 'tim', 'set']) await q.click(`[data-nhan="${k}"]`); await q.click('#clTT'); await xongLuu(q); // máy 2 dán ba nhãn
  const cua = await giu(p, 'cuonLich'); await p.goto(S.base + '/#/'); await p.waitForSelector('#homeMain'); await p.goto(S.base + '/#/thanh-tich/lich'); await p.waitForSelector('.cl-luoi'); // mạng chậm: đang hiện bản lưu
  check('bản lưu trên máy hiện ngay trong lúc chờ máy chủ', cua.dem() === 1 && !(await nhan(p)).length);
  // sửa sau phát hiện KT-4: chưa có bản mới thì chưa cho trang trí (không ghi đè tờ của máy khác), có dòng báo; bản mới về thì mở khóa và hiện đủ
  check('KT-4 trong lúc chờ bản mới: nút Trang trí khóa, có dòng báo', await p.isDisabled('#clTT') && /Đang lấy bản mới nhất/.test(await chu(p, '#clLuu')), await chu(p, '#clLuu'));
  cua.mo(); await im(p); check('KT-4 bản mới về: hiện đủ ba nhãn, nút mở khóa', (await nhan(p)).length === 3 && !(await p.isDisabled('#clTT')), J(await nhan(p)));
  await p.click('#clTT'); await p.click('[data-nhan="meo"]');
  await p.click('#clTT'); await xongLuu(p); const x = await S.em(h, 'cuonLich', {});
  check('KT-4 máy đang hiện bản lưu cũ, em dán thêm một nhãn: ba nhãn đã dán ở máy khác không bị mất', x.to['2027-01'].n.length === 4, 'còn ' + J(x.to['2027-01'].n.map((n) => n[0])));
  await p.context().close(); await q.context().close();
};
kb['chinh kéo chạm và nhãn'] = async (S) => {
  const h = await S.moi('so=1&max=1&the=1&hoc=-1'), p = await trang({ cham: true }); await vao(S, p, h); await lich(p); await p.tap('#clTT'); await p.waitForTimeout(150);
  for (let i = 5; i > 0; i--) { check(`TC-23.6 còn ${i} nhãn`, (await con4(p)) === i, await chu(p, '#clBen h3')); await p.tap('[data-nhan="sao"]'); await p.waitForTimeout(60); }
  check('hết nhãn: nói rõ, khóa mọi nút dán, chỉ cách có thêm', /Hết nhãn/.test(await chu(p, '#clBen h3')) && (await p.$$('.cl-kho [data-nhan]:not([disabled])')).length === 0 && /Học thêm một ngày/.test(await chu(p, '#clBen'))); await shot(p, 'kt-het-nhan-390');
  const o = await p.$('.cl-nhan.cl-on'); await o.scrollIntoViewIfNeeded(); const r = await o.boundingBox(), y0 = await p.evaluate(() => scrollY), x = r.x + r.width / 2, y = r.y + r.height / 2, c = await p.context().newCDPSession(p);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 8; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 8 * i, y: y + 14 * i }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(150);
  const r2 = await (await p.$('.cl-nhan.cl-on')).boundingBox(), y1 = await p.evaluate(() => scrollY); check('kéo nhãn bằng ngón tay: nhãn đi theo, trang không cuộn', Math.abs(r2.x - r.x + 64) < 8 && Math.abs(r2.y - r.y - 112) < 8 && y1 === y0, J([r2.x - r.x, r2.y - r.y, y1 - y0]));
  const b0 = await p.$eval('#clTo', (e) => { const q = e.getBoundingClientRect(); return [q.left, q.right, q.top, q.bottom]; }); const n = await (await p.$('.cl-nhan.cl-on')).boundingBox();
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: n.x + n.width / 2, y: n.y + n.height / 2 }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 385, y: 5 }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 389, y: 2 }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const n2 = await (await p.$('.cl-nhan.cl-on')).boundingBox(); check('kéo ra ngoài tờ: nhãn dừng ở mép, tâm vẫn trong tờ', n2.x + n2.width / 2 <= b0[1] && n2.y + n2.height / 2 >= b0[2], J([n2, b0]));
  for (let i = 0; i < 9; i++) await p.tap('[data-v="to"]'); const rong = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); check('KT-13 TC-23.14 nhãn to nhất nằm sát mép phải: trang không tràn ngang', rong[0] <= rong[1] + 1, J(rong));
  await p.tap('[data-v="go"]'); check('gỡ một nhãn khi đã hết: dùng lại được ngay', (await con4(p)) === 1 && (await p.$$('.cl-kho [data-nhan]:not([disabled])')).length === 20); await p.tap('#clTT'); await xongLuu(p); const truocTai = await nhan(p); await lich(p); check('TC-23.6 tải lại sau khi kéo: đúng vị trí', truocTai.length === 4 && J(await nhan(p)) === J(truocTai)); await p.context().close();
  // 40 nhãn một tờ
  const k = await S.moi('so=39&max=39&the=1&hoc=' + Array.from({ length: 39 }, (_, i) => -1 - i).join(',')), q = await trang({ w: 390, toi: true }); await vao(S, q, k); await lich(q); await q.click('#clTT'); const tong = await con4(q); check('TC-23.3 39 ngày học: có 43 nhãn', tong === 43, String(tong));
  await q.evaluate(() => { for (let i = 0; i < 41; i++) { const b = document.querySelectorAll('.cl-kho [data-nhan]'); b[i % 20].click(); } }); check('Mục 3: nhãn thứ 41 bị từ chối, có lời báo tối đa 40', (await nhan(q)).length === 40 && /tối đa 40 nhãn/.test(await chu(q, '.toast-wrap')) && (await con4(q)) === 3, J([(await nhan(q)).length, await con4(q)]));
  for (let i = 0; i < 40; i += 1) await q.evaluate((j) => { const e = document.querySelectorAll('.cl-nhan')[j]; e.focus(); for (let s = 0; s < (j * 7) % 40; s++) document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: j % 2 ? 'ArrowDown' : 'ArrowRight', bubbles: true })); }, i);
  await q.click('#clTT'); check('lưu tờ 40 nhãn', await xongLuu(q), await chu(q, '#clLuu')); const n40 = await nhan(q); await lich(q); check('TC-23.6 tờ 40 nhãn tải lại còn đủ, đúng chỗ', n40.length === 40 && J(await nhan(q)) === J(n40)); await shot(q, 'kt-40-nhan-390-toi');
  await q.click('#clSau'); check('nhãn dùng chung cả năm: tháng sau còn 3 nhãn', (await q.click('#clTT').then(() => con4(q))) === 3); await q.context().close();
};
kb['chinh ghi chú và lưu nhanh'] = async (S) => {
  const h = await S.moi('so=1&max=1&the=1&hoc=-1'), p = await trang({ w: 360 }); await vao(S, p, h); await lich(p); const s24 = 'Ôn tập chương Khí lí tưở', d1 = truoc(3), d2 = truoc(4), d3 = truoc(5);
  await p.click(`[data-d="${d1}"]`); await p.click('#clGhi'); await p.keyboard.type(s24 + 'ng và sóng'); check('ô ghi chú không cho gõ quá 24 ký tự có dấu', (await p.inputValue('#clGhi')) === s24, await p.inputValue('#clGhi')); await p.keyboard.press('Enter'); await xongLuu(p);
  await p.click(`[data-d="${d2}"]`); await p.click('#clGhi'); await p.keyboard.insertText('🚀'.repeat(20)); const g = Array.from(await p.inputValue('#clGhi')).length; check('KT-5 ghi chú 20 biểu tượng (≤ 24 ký tự) gõ được trọn', g === 20, 'ô chỉ nhận ' + g); await p.keyboard.press('Enter'); await xongLuu(p);
  await p.click(`[data-d="${d3}"]`); await p.fill('#clGhi', '👨‍👩‍👧 về quê'); await p.keyboard.press('Enter'); await xongLuu(p); await lich(p); await p.click(`[data-d="${d3}"]`); check('KT-5 biểu tượng ghép (gia đình) lưu rồi mở lại không bị tách', (await p.inputValue('#clGhi')) === '👨‍👩‍👧 về quê', await p.inputValue('#clGhi'));
  check('ghi chú 24 ký tự còn nguyên sau khi tải lại, máy đọc màn hình đọc đủ', (await oNgay(p, d1)).endsWith('ghi chú: ' + s24), await oNgay(p, d1)); await p.click('#clDong');
  await p.click(`[data-d="${d1}"]`); await p.fill('#clGhi', ''); await p.click('#clDong'); await xongLuu(p); await lich(p); check('xóa trắng ghi chú rồi bấm Đóng: ghi chú mất thật', !/ghi chú/.test(await oNgay(p, d1)), await oNgay(p, d1));
  await p.click(`[data-d="${d1}"]`); await p.fill('#clGhi', 'chưa bấm gì'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); check('KT-6 gõ ghi chú rồi bấm Esc: không mất chữ đang gõ', /chưa bấm gì/.test(await oNgay(p, d1)), await oNgay(p, d1));
  // lưu lặp nhanh, máy chủ chậm
  await p.route('**/exec', async (r) => { await new Promise((x) => setTimeout(x, 250)); await r.continue().catch(() => {}); }); p.goi = [];
  for (const v of ['kem', 'hong', 'bacha', 'troi']) { await p.click('#clTT'); await p.click('[data-tab="giay"]'); await p.click(`[data-giay="${v}"]`); await p.click('#clTT'); }
  for (let i = 6; i < 11; i++) { await p.click(`[data-d="${truoc(i)}"]`); await p.click('[data-ghi="KT 15 phút"]'); } await p.waitForTimeout(1800); check('lưu lặp nhanh: cuối cùng báo Đã lưu', await xongLuu(p), await chu(p, '#clLuu'));
  const x = await S.em(h, 'cuonLich', {}); check('lưu lặp nhanh: máy chủ có bản cuối cùng và đủ 5 ghi chú, không hai lệnh lưu chạy chồng', x.to['2027-01'].g === 'troi' && [6, 7, 8, 9, 10].every((i) => x.ghi[truoc(i)] === 'KT 15 phút') && p.lenh.cuonLichLuu < 20, J([x.to['2027-01'].g, x.ghi])); await p.unroute('**/exec');
  await lich(p); await shot(p, 'kt-ghi-chu-360'); const cat = await p.$$eval('.cl-o em', (a) => [...new Set(a.filter((e) => e.scrollHeight > e.clientHeight + 2).map((e) => e.textContent))]); check('360 px: chữ mẫu "KT 15 phút" đọc trọn trong ô', !cat.includes('KT 15 phút'), J(cat)); await p.context().close();
};
kb['chinh bàn phím, trước sau, kệ'] = async (S) => {
  const h = await S.moi('so=3&max=3&the=1&hoc=-1,-13,-25'), p = await trang({ w: 1280 }); await vao(S, p, h); await lich(p); const dau = await thangXem(p);
  check('mở trang là tháng này', dau === '2027-01', dau); const cd = await p.evaluate(() => [document.getElementById('cl'), ...document.querySelectorAll('#cl *')].filter((e) => { const c = getComputedStyle(e); return c.animationName !== 'none' || c.transitionDuration.split(',').some((x) => parseFloat(x) > 0); }).map((e) => e.className || e.tagName)); check('KT-15 TC-23.14 máy đặt giảm chuyển động: trang Lịch không còn hiệu ứng nào', !cd.length, J(cd)); check('tờ sau bật, tờ trước bật (tháng 12 có ngày học)', !(await p.isDisabled('#clTruoc')) && !(await p.isDisabled('#clSau')));
  await p.focus('#clTruoc'); await p.keyboard.press('Enter'); check('Trước → tháng 12, tới tờ đầu thì khóa Trước', (await thangXem(p)) === '2026-12' && await p.isDisabled('#clTruoc'), await thangXem(p)); check('tháng cũ không có khung "đến lượt em"', !(await p.$('#clHomNay')) && /đã học/.test(await oNgay(p, '2026-12-30')), await oNgay(p, '2026-12-30'));
  await p.click('#clSau'); await p.click('#clSau'); check('Sau hai lần → tháng 2, khóa Sau', (await thangXem(p)) === '2027-02' && await p.isDisabled('#clSau'));
  const ke = await p.$$eval('#clBias > *', (a) => a.map((e) => [e.tagName, e.textContent.trim(), e.getAttribute('aria-current')])); check('kệ: tháng 12 → tháng 5 (khối chưa khai kỳ thi), ba tờ đầu bấm được, tháng xa chỉ hiện số', ke.length === 6 && ke.filter((k) => k[0] === 'BUTTON').length === 3 && ke[2][2] === 'true' && /Chưa mở/.test(ke[5][1]), J(ke));
  await p.focus('[data-th="2026-12"]'); await p.keyboard.press('Enter'); check('kệ: chọn tờ bằng bàn phím', (await thangXem(p)) === '2026-12' && (await p.getAttribute('[data-th="2026-12"]', 'aria-current')) === 'true');
  await p.click('[data-th="2027-01"]'); await p.focus(`[data-d="${truoc(1)}"]`); await p.keyboard.press('Enter'); check('bàn phím: Enter ở một ngày mở chi tiết', !!(await p.$('#clNgay'))); await p.keyboard.press('Escape'); check('Esc đóng, con trỏ về lại ngày đó', !(await p.$('#clNgay')) && (await p.evaluate(() => document.activeElement.dataset.d)) === truoc(1));
  await p.focus('#clTT'); await p.keyboard.press('Enter'); await p.focus('[data-nhan="loxo"]'); await p.keyboard.press('Enter'); await p.focus('.cl-nhan'); const n0 = (await nhan(p))[0]; for (const k of ['ArrowLeft', 'ArrowUp', 'ArrowUp']) await p.keyboard.press(k); check('dán và dời nhãn chỉ bằng bàn phím', (await nhan(p))[0] !== n0);
  await p.focus('[data-v="go"]'); await p.keyboard.press('Enter'); const o = await p.evaluate(() => document.activeElement === document.body ? 'body' : document.activeElement.id || document.activeElement.className); check('KT-7 gỡ nhãn bằng bàn phím: con trỏ không rơi về đầu trang', o !== 'body', o);
  await p.click('#clLui'); check('hoàn tác bằng nút sau khi gỡ', (await nhan(p)).length === 1); await p.click('#clSau'); await p.click('[data-tab="tranh"]'); await p.click('[data-tranh="lab"]'); await p.click('#clTruoc'); await p.click('#clTT'); await xongLuu(p); const x = await S.em(h, 'cuonLich', {}); check('đang trang trí, sang tháng khác sửa tiếp: cả hai tờ đều lưu', x.to['2027-01'].n.length === 1 && x.to['2027-02'].t === 'lab', J(x.to));
  check('mỗi ngày trong tờ là một nút có tên đọc được, đủ 31 ngày', (await p.$$eval('.cl-o', (a) => a.filter((e) => e.tagName === 'BUTTON' && /^Ngày \d+\/1/.test(e.getAttribute('aria-label'))).length)) === 31); await p.context().close();
};
kb['chinh cỡ màn hình'] = async (S) => {
  const lop = '12K3'; await S.thay('adminThuThachLuu', { tc: { lop: await S.moi('', lop).then(() => S.moi('', lop)).then(() => lop), loai: 'BAI', muc: 40, den: '30/01/2027', loiHua: 'Thầy chữa trọn một đề do cả lớp bình chọn' } });
  const deId = (await S.thay('adminSaveExam', { exam: { tieuDe: 'Kiểm tra giữa kì hai chương Khí lí tưởng và Từ trường', trangThai: 'MO', thoiGian: 45, lop, hienLoiGiai: 'NGAY', loaiDe: 'KIEM_TRA', ketThuc: '15/01/2027 21:00' }, questions: [{ stt: 1, loai: 'TN', phan: 1, noiDung: 'x', A: '1', B: '2', C: '3', D: '4', dapAn: 'A', diem: 1 }] })).id;
  await Promise.all([[360, 1], [390, 0], [768, 1], [1280, 0], [1280, 1]].map(async ([w, toi]) => {
    const h = await S.moi('so=11&max=11&the=2&hoc=-1,-2,-3,-5,-6,-7,-8,-9,-10,-11&dung=-4', lop), t = w + (toi ? ' tối' : ' sáng'), ten = 'kt-' + w + (toi ? '-toi' : '');
    await S.em(h, 'cuonLichLuu', { thang: '2027-01', to: { t: toi ? 'bien' : 'lab', g: toi ? 'dem' : 'oly', m: 'cam', d: 'gach', c: 'phich', n: [['meo', 20, 90, 14, 10], ['sao', 80, 20, 12, 0]] }, ghi: { '2027-01-15': 'Mang máy tính', '2027-01-20': 'Thi học kỳ', '2027-01-22': 'Ôn Sổ tay' } });
    const p = await trang({ w, toi }); await vao(S, p, h); await lich(p); let mau = await soat(p, t + ', xem lịch'); await shot(p, ten);
    const nho = await p.$$eval('.cl-o', (a) => Math.min(...a.map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)))); if (w === 360) check('360: ô ngày bấm được ≥ 40 px cả hai chiều', nho >= 40, nho.toFixed(1));
    check(`TC-23.10 ${t}: hạn nộp ưu tiên trên ghi chú trong ô, bấm vào thấy cả hai`, /Hạn nộp/.test(await chu(p, '[data-d="2027-01-15"]')) && !/Mang máy/.test(await chu(p, '[data-d="2027-01-15"]')) && await p.click('[data-d="2027-01-15"]').then(async () => /Kiểm tra giữa kì/.test(await chu(p, '#clNgay')) && (await p.inputValue('#clGhi')) === 'Mang máy tính'));
    check(`${t}: tên đề trong ngày dẫn vào làm bài`, (await p.getAttribute('.cl-dsHan a', 'href').catch(() => '')) === '#/lam-bai/' + deId); mau = mau.concat(await soat(p, t + ', chi tiết ngày')); await shot(p, ten + '-ngay'); await p.click('#clDong');
    await p.click('#clCach summary'); mau = mau.concat(await soat(p, t + ', cách tính mở')); await p.click('#clTT'); for (const k of ['tranh', 'giay', 'nhan']) { await p.click(`[data-tab="${k}"]`); mau = mau.concat(await soat(p, t + ', trang trí ' + k)); await shot(p, `${ten}-${k}`); }
    const so = mau.filter((x) => /^cl-so/.test(x)), khac = mau.filter((x) => !/^cl-so/.test(x)); check(`TC-23.14 ${t}: chữ đủ tương phản (4,5; chữ to 3)`, !khac.length, J([...new Set(khac)].slice(0, 8)));
    check(`KT-11 ${t}: số ngày chưa tới đủ tương phản`, !so.length, J([...new Set(so)].slice(0, 6))); await p.context().close();
  }));
};

/* ---- máy chủ đổi ngày, đổi mục tiêu tháng (chạy nối tiếp vì chung đồng hồ) ---- */
kb['thang mốc tháng 15 ngày và dấu ĐẠT'] = async (S) => {
  await S.set('THU_THACH_NGAY', '15'); await S.den('2027-01-21 07:00'); const de = (await S.hook('p16?m=de&ten=' + enc('Đề mốc'))).data.id, ngay = (n) => Array.from({ length: n }, (_, i) => -1 - i).join(',');
  const ds = [[4, 1, 'Mốc 1'], [9, 2, 'Mốc 2'], [14, 3, 'Mốc 3']];
  await Promise.all(ds.map(async ([n, bac]) => {
    const h = await S.moi(`so=${n}&max=${n}&the=1&hoc=${ngay(n)}`), p = await trang({ w: bac === 3 ? 1280 : 390 }); await vao(S, p, h); await lich(p);
    const o = await p.$$eval('#clThe .cl-tem span', (a) => [a.length, a.filter((e) => e.classList.contains('cl-co')).length]); check(`TC-23.5 mục tiêu 15: thẻ có đúng 15 ô, đã đóng ${n}`, J(o) === J([15, n]), J(o));
    const c = await chu(p, '#clThe'); check(`TC-23.5 còn 1 ngày tới mốc ${bac}: nói đúng tranh sắp mở và +${[20, 30, 50][bac - 1]} XP${bac === 3 ? ', dấu ĐẠT' : ''}`, /Thêm 1 ngày học nữa/.test(c) && c.includes(`+${[20, 30, 50][bac - 1]} XP`) && (bac < 3 || /ĐẠT/.test(c)) && !(await p.$('.cl-dat')), c);
    const kq = await S.hook(`p16?m=lam&sid=${h.id}&de=${de}&phut=11`), xp = J(kq).match(/"ma":"THANG_MOC","xp":(\d+)/); check(`TC-23.5 nộp bài qua mốc ${bac}: +${[20, 30, 50][bac - 1]} XP`, xp && +xp[1] >= [20, 30, 50][bac - 1], J(xp));
    await lich(p); if (await p.$('#clDeSau')) { await p.click('#clDeSau'); check('"Để sau": khung mời nhãn đóng lại', !(await p.$('#clThuong'))); }
    check(`TC-23.5 mốc ${bac}: dấu ĐẠT ${bac === 3 ? 'có trên tờ và ở kệ' : 'chưa có'}`, !!(await p.$('.cl-to .cl-dat')) === (bac === 3) && /· ĐẠT/.test(await chu(p, '[data-th="2027-01"]')) === (bac === 3));
    if (bac === 3) check('TC-23.5 đủ mốc: thẻ nói đã đủ, kệ đếm 1 tờ ĐẠT', /đủ cả thẻ/.test(await chu(p, '#clThe')) && /1 tờ đã có dấu ĐẠT/.test(await chu(p, '#clKeTxt')), await chu(p, '#clKeTxt')); await shot(p, 'kt-moc-' + bac);
    await p.click('#clTT'); await p.click('[data-tab="tranh"]'); const kh = await p.$$eval('[data-tranh]', (a) => a.map((e) => +e.disabled).join('')); check(`TC-23.5 mốc ${bac}: mở đúng ${bac} tranh thưởng`, kh === '000' + '0'.repeat(bac) + '1'.repeat(3 - bac), kh);
    if (bac === 1) { const g = await chu(p, '#clBen .cl-can'); check('KT-8 mục tiêu 15 ngày: lời ở tranh còn khóa không nói "thường là 14 ngày học" (mốc 2 của em là 10)', !/14 ngày/.test(g), g.slice(0, 200)); await shot(p, 'kt-tranh-khoa-15');
      const dinh = await p.$$eval('.cl-can small', (a) => a.filter((e) => { const t = document.createRange(); t.selectNodeContents(e.previousSibling); return e.getClientRects()[0].top < t.getBoundingClientRect().bottom - 4; }).map((e) => e.parentElement.textContent.slice(0, 24))); check('KT-14 tên tranh còn khóa và lời "Mở khi…" không dính liền nhau', !dinh.length, J(dinh)); }
    await p.click('[data-tranh]:nth-child(' + (3 + bac) + ')'); await p.click('#clTT'); check(`dùng được tranh vừa mở ở mốc ${bac}`, await xongLuu(p) && !!(await S.em(h, 'cuonLich', {})).to['2027-01']); await p.context().close();
  }));
};
kb['thang nghỉ chung'] = async (S) => {
  await S.set('THU_THACH_NGAY', '21'); await S.den('2027-01-27 07:00'); await S.set('CHUOI_NGAY_NGHI', '28/01/2027-30/01/2027, 01/02/2027-26/02/2027'); const h = await S.moi('so=1&max=1&the=1&hoc=-1'), p = await trang(); await vao(S, p, h); await lich(p);
  check('Mục 2: ngày nghỉ chung có chữ "nghỉ", máy đọc màn hình đọc "ngày nghỉ"', /nghỉ/.test(await chu(p, '[data-d="2027-01-29"]')) && /ngày nghỉ/.test(await oNgay(p, '2027-01-29')) && !/nghỉ/.test(await oNgay(p, '2027-01-31')), await oNgay(p, '2027-01-29'));
  const mo = (d) => p.$eval(`[data-d="${d}"] .cl-so`, (e) => +getComputedStyle(e).opacity); check('KT-9 Mục 2: ngày nghỉ chung: số ngày mờ hơn ngày thường', (await mo('2027-01-29')) < (await mo('2027-01-31')), J([await mo('2027-01-29'), await mo('2027-01-31')]));
  await p.click('[data-d="2027-01-29"]'); check('bấm ngày nghỉ: nói không tính lỡ chuỗi', /không tính là lỡ/.test(await chu(p, '#clNgay')), await chu(p, '#clNgay')); await p.click('#clDong');
  await p.click('#clSau'); check('TC-23.5 tháng nghỉ gần hết: không có thẻ đóng dấu, vẫn trang trí được', !(await p.$('#clThe')) && !(await p.isDisabled('#clTT')) && (await p.$$eval('.cl-o', (a) => a.filter((e) => /ngày nghỉ/.test(e.getAttribute('aria-label'))).length)) === 26); await shot(p, 'kt-thang-nghi'); await p.context().close();
};
kb['thang sang tháng mới, tờ sáu hàng'] = async (S) => {
  await S.set('CHUOI_NGAY_NGHI', ''); await S.thay('adminKyThi', { op: 'luu', ky: { ten: 'Thi tốt nghiệp', ngay: '11/06/2027', lop: '12', soNgay: '' } });
  await S.den('2027-05-31 07:00'); const h = await S.moi('so=2&max=2&the=1&hoc=-1,-2'), p = await trang(); await vao(S, p, h); const de = (await S.hook('p16?m=de&ten=' + enc('Đề cuối tháng'))).data.id; await S.hook(`p16?m=lam&sid=${h.id}&de=${de}&phut=11`); await lich(p);
  check('tháng 5/2027 (ngày 31 ở hàng thứ sáu): mời chọn nhãn', !!(await p.$('#clThuong'))); await p.click('[data-thuong="tim"]'); await xongLuu(p); const nam = () => p.evaluate(() => { const o = document.querySelector('[data-d="2027-05-31"]').getBoundingClientRect(), n = document.querySelector('.cl-nhan').getBoundingClientRect(), x = n.left + n.width / 2, y = n.top + n.height / 2; return x > o.left && x < o.right && y > o.top && y < o.bottom + 3; });
  const v1 = await nam(); await lich(p); check('nhãn thưởng ở hàng cuối nằm đúng ô ngày 31, tải lại không trôi', v1 && await nam(), J([v1, await nam()])); await shot(p, 'kt-sau-hang');
  check('TC-23.10 tháng thi hiện trên kệ', /Tháng thi|Trang trí trước/.test(await chu(p, '#clBias > :last-child')) && (await p.$$('#clBias > *')).length === 2, await chu(p, '#clBias')); await p.click('#clSau'); check('TC-23.10 ngày thi hiện đúng ô 11/6', /Ngày thi/.test(await chu(p, '[data-d="2027-06-11"]')) && /Thi tốt nghiệp/.test(await oNgay(p, '2027-06-11')), await oNgay(p, '2027-06-11'));
  await p.goto(S.base + '/#/'); await p.waitForSelector('#homeMain'); await S.den('2027-06-01 07:00'); await p.goto(S.base + '/#/thanh-tich/lich'); await p.waitForSelector('.cl-luoi'); await im(p); await p.waitForTimeout(300);
  check('KT-10 sang tháng mới, máy còn bản lưu của hôm qua: mở Lịch là tờ tháng này, có lời "đến lượt em"', (await thangXem(p)) === '2027-06' && !!(await p.$('#clHomNay')), 'đang hiện ' + await thangXem(p)); await p.context().close();
};

/* ---- công tắc ---- */
kb['tat các công tắc'] = async (S) => {
  await S.den(NAY + ' 07:00'); const h = await S.moi('so=2&max=2&the=1&hoc=-1,-2'), p = await trang(); await S.set('CHO_THU_THACH', 'KHONG'); await vao(S, p, h); await lich(p);
  const t = await chu(p, '#clThe'); check('TC-23.11 tắt Thử thách: lịch, thẻ đóng dấu còn, không ghi XP, không khung lớp', /2 dấu trong tháng 1/.test(t) && !/XP/.test(t) && !(await p.$('#tcLop')) && !p.lenh.thuThach, t); check('TC-23.11 tắt Thử thách: dán nhãn vẫn lưu', await p.click('#clTT').then(() => p.click('[data-nhan="meo"]')).then(() => p.click('#clTT')).then(() => xongLuu(p)));
  await S.set('CHO_THANH_TICH', 'KHONG'); await p.evaluate(() => { Object.keys(localStorage).filter((k) => !/ld_(token|user)/.test(k)).forEach((k) => localStorage.removeItem(k)); }); p.lenh = {}; p.tai = []; await p.goto(S.base + '/#/thanh-tich/lich'); await p.reload(); await p.waitForSelector('#homeMain'); await p.waitForTimeout(400);
  check('TC-23.11 tắt Thành tích: gõ thẳng địa chỉ Lịch thì về trang chủ, không tải mã, không gọi cuonLich, không còn lối vào', (await p.evaluate(() => location.hash)) === '#/' && !p.lenh.cuonLich && !p.tai.length && !(await p.$('a[href*="thanh-tich"]:not(.hidden)')), J([p.url(), p.lenh, p.tai, await p.$$eval('a[href*="thanh-tich"]', (a) => a.map((e) => e.outerHTML.slice(0, 90)))]));
  await p.context().close();
};
kb['cu máy chủ chưa có cuonLich'] = async (S) => {
  await S.den(NAY + ' 07:00'); const h = await S.moi('so=2&max=2&the=1&hoc=-1,-2'), p = await trang(), de = (await S.hook('p16?m=de&ten=' + enc('Đề máy cũ'))).data.id; await vao(S, p, h);
  check('TC-23.11 máy chủ cũ: nhãn chuỗi dẫn tới Chuỗi ngày', (await p.getAttribute('#stPill', 'href')) === '#/thanh-tich/chuoi'); await p.goto(S.base + '/#/thanh-tich/chuoi'); await p.waitForSelector('.gm-tabs'); const tab = await p.$$eval('.gm-tabs a', (a) => a.map((e) => e.textContent.trim()).join('|')); check('TC-23.11 máy chủ cũ: giữ hai mục Chuỗi ngày và Thử thách, không có Lịch', tab === 'Nhân vật|Chuỗi ngày|Thử thách|Huy hiệu' && /2/.test(await chu(p, '#app')), tab);
  await p.goto(S.base + '/#/thanh-tich/thu-thach'); await p.waitForSelector('#tcThang'); await p.goto(S.base + '/#/thanh-tich/lich'); await p.reload(); await p.waitForSelector('.gm-tabs'); await p.waitForTimeout(400); check('TC-23.11 máy chủ cũ: gõ thẳng địa chỉ Lịch về Nhân vật, không trang trắng', (await p.evaluate(() => location.hash)) === '#/thanh-tich' && (await chu(p, '#app')).length > 40, p.url());
  await lamDe(p, de, S); check('TC-23.11 máy chủ cũ: trang kết quả có dòng chuỗi, không có nút dán nhãn', !!(await p.$('#stRes')) && !(await p.$('#stLich'))); check('TC-23.11 máy chủ cũ: không lần nào gọi cuonLich, cuonLichLuu hay tải mã lịch', !p.lenh.cuonLich && !p.lenh.cuonLichLuu && !p.tai.length, J([p.lenh, p.tai])); await p.context().close();
};

(async () => {
  const t0 = Date.now(), ho = (n) => +(process.env[n] || 0);
  browser = await chromium.launch();
  const chay = async (S, ten) => { if (process.env.ONLY && !ten.includes(process.env.ONLY)) return; const t = Date.now(); try { await kb[ten](S); } catch (e) { check('DỪNG GIỮA CHỪNG: ' + ten, false, String(e.stack || e).slice(0, 700)); } if (process.env.GIO) console.log(ten, Math.round((Date.now() - t) / 100) / 10 + ' giây'); };
  const nhom = (k) => Object.keys(kb).filter((x) => x.startsWith(k + ' '));
  try {
    await Promise.all([
      (async () => { const S = may(+process.env.PORT || 8787, process.env.ADMIN_PW); await S.den(NAY + ' 07:00'); await S.bat(); await Promise.all(nhom('chinh').map((k) => chay(S, k))); })(),
      (async () => { const S = await moMay(ho('PORT_THANG') || 8788, {}); await S.bat(); for (const k of nhom('thang')) await chay(S, k); })(),
      (async () => { const S = await moMay(ho('PORT_TAT') || 8789, {}); await S.bat(); for (const k of nhom('tat')) await chay(S, k); })(),
      (async () => { const S = await moMay(ho('PORT_CU') || 8786, { BO_CO: 'cuonLich' }); await S.bat(); for (const k of nhom('cu')) await chay(S, k); })()
    ]);
  } catch (e) { errors.push('DỪNG: ' + String(e.stack || e).slice(0, 900)); }
  await browser.close(); con.forEach((p) => { p.removeAllListeners('exit'); p.kill(); });
  console.log(results.join('\n')); console.log(`\npha23-kiem-thu.e2e: ${results.filter((r) => r[0] === '✓').length} đạt, ${results.filter((r) => r[0] === '✗').length} không đạt, ${Math.round((Date.now() - t0) / 1000)} giây`);
  if (errors.length) console.log('\nKHÔNG ĐẠT ' + errors.length + ':\n- ' + errors.join('\n- ')); process.exit(errors.length ? 1 : 0);
})();
