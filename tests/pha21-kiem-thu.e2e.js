// Kiểm thử độc lập Pha 21 (vai KIỂM THỬ) — giao diện (docs/spec/pha-21-de-danh-cau.md: TC-21.1, 2, 4, 8–11, 13, 15).
//   NODE_PATH=$(npm root -g) node tests/pha21-kiem-thu.e2e.js [thư mục ảnh]      (PORT mặc định 8940; ONLY=15 chạy một TC)
// Tự bật dev-server (phát file giao diện) và tắt khi xong. Lệnh /exec được chuyển vào gas-shim trong tiến trình này,
// để mỗi ca có kho giả riêng và TC-21.13 chạy đúng Code.gs 1.22.0. Dữ liệu tự soạn.
const { chromium } = require('playwright');
const { spawn, execFileSync, execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');
const { navClick } = require('./nav-helper');

const ROOT = path.join(__dirname, '..');
const PORT = +(process.env.PORT || 8940), BASE = 'http://localhost:' + PORT;
const SHOTS = process.argv[2] || path.join(os.tmpdir(), 'pha21-kiem-thu-anh');
fs.mkdirSync(SHOTS, { recursive: true });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kt21e-'));
const J = JSON.stringify;
const ok = (r) => { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PHAN = ['TN', 'DS', 'TL'];

/* ---------- dữ liệu ---------- */
const DAP = (p, i) => (p === 1 ? 'ABCD'[i % 4] : p === 2 ? 'a) Đúng b) Sai c) Đúng d) Sai' : String(i + 2));
function bai(n, o = {}) {
  const rows = [];
  n.forEach((so, p) => { for (let i = 0; i < so; i++) rows.push(K.row(Object.assign({ phan: p + 1, cau: i + 1, ch: 0, bai: 0, dapAn: DAP(p + 1, i) }, o))); });
  return rows;
}
const phanCua = (m) => PHAN[/-P(\d)-/.exec(m)[1] - 1];
const dem = (ds) => { const o = { TN: 0, DS: 0, TL: 0 }; ds.forEach((m) => o[phanCua(m)]++); return o; };
function world(rows, o = {}) {
  const g = createContext({ quiet: true, codePath: o.code });
  g.setup();
  K.install(g, { rows, missingImages: 0 });
  K.setSetting(g, { CHO_LUYEN_TAP: 'CO' });
  const mk = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  const gTok = ok(g.call('loginAdminPassword', { password: mk })).token;
  const w = { g, mk, rows };
  w.A = (a, b) => g.call(a, Object.assign({ token: gTok }, b));
  w.them = (ds) => { for (let i = 0; i < ds.length; i += 100) ok(w.A('adminPracticeSync', { maKho: ds.slice(i, i + 100), mode: 'them' })); };
  w.tat = (ds) => ok(w.A('adminPracticeToggle', { maKho: ds, bat: 'KHONG' }));
  w.co = () => { const s = g._sheets.LuyenTap; if (!s) return []; const d = s._data(), l = Object.fromEntries(g.SCHEMA.LuyenTap.map((x) => [x[0], x[1]])), a = d[0].indexOf(l.maKho), b = d[0].indexOf(l.bat); return d.slice(1).filter((r) => r[a] && r[b] !== 'KHONG').map((r) => String(r[a])); };
  w.of = (p, a, b) => rows.filter((r) => phanCua(r[0]) === p).map((r) => r[0]).slice(a, b);
  return w;
}

/* ---------- trình duyệt ---------- */
let browser;
const jsLoi = [];
async function mo(w, o = {}) {
  const ctx = await browser.newContext({ viewport: o.vp || { width: 1280, height: 800 }, timezoneId: 'Asia/Ho_Chi_Minh' });
  const p = await ctx.newPage();
  p.lenh = []; p.cham = 0; p.on('pageerror', (e) => jsLoi.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) jsLoi.push('console: ' + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|googleusercontent\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  if (o.tinh) {
    await p.route(BASE + '/**', (r) => {
      let f = new URL(r.request().url()).pathname;
      if (f === '/assets/js/config.js' || f === '/exec') return r.fallback();
      if (f.endsWith('/')) f += 'index.html';
      const t = path.join(o.tinh, f);
      return fs.existsSync(t) ? r.fulfill({ path: t }) : r.fulfill({ status: 404, body: '' });
    });
  }
  await p.route('**/exec', async (r) => {
    const body = r.request().postData(); const a = JSON.parse(body).action;
    p.lenh.push(a);
    if (p.cham && a === 'adminPracticeSync') await sleep(p.cham);
    w.g.__MEMO();
    await r.fulfill({ status: 200, contentType: 'application/json', body: w.g.doPost({ postData: { contents: body } }).getContent() });
  });
  await p.goto(BASE + '/admin.html');
  await p.fill('input[type=password]', w.mk);
  await p.getByRole('button', { name: /Đăng nhập/ }).first().click();
  await p.waitForSelector('#nav:not(.hidden)', { state: 'attached' });
  await nganHang(p);
  return p;
}
async function nganHang(p) { await navClick(p, '[data-nav="bank"]'); await p.waitForSelector('.bank-item'); await nghi(p); }
const nghi = (p, ms) => p.waitForTimeout(ms || 500);
const chu = (p, s) => p.locator(s).first().innerText().then((t) => t.replace(/[ \t\n]+/g, ' ').trim()).catch(() => '');
const hop = (p) => chu(p, '.overlay [role=dialog]');
const nutDuaCa = (p) => p.getByRole('button', { name: /Đưa cả .* câu vào luyện tập/ });
const oTiLe = (p) => p.getByLabel('Để dành cho đề kiểm tra');
const nutDua = (p) => p.locator('.overlay').getByRole('button', { name: /^Đưa( \d[\d.]*)? câu vào luyện tập$|^Đưa \d/ });
async function moHop(p) { await nutDuaCa(p).click(); await oTiLe(p).waitFor({ timeout: 15000 }); await nghi(p, 200); }
async function dong(p) { while (await p.locator('.overlay').count()) { await p.locator('.overlay').last().getByRole('button', { name: /^(Hủy|Đóng)$/ }).first().click(); await nghi(p, 200); } }
/** Bảng trong hộp: {dua:[I,II,III,Cộng], deDanh:[…]} */
async function bang(p) {
  return p.locator('.overlay tr').evaluateAll((trs) => {
    const o = {};
    trs.forEach((tr) => { const c = [...tr.children].map((x) => x.textContent.trim()); if (c[0] === 'Đưa vào') o.dua = c.slice(1).map(Number); if (c[0] === 'Để dành') o.deDanh = c.slice(1).map(Number); });
    return o;
  });
}
async function choXong(p, so) { const t0 = Date.now(); let cu = -1; while (Date.now() - t0 < 180000) { const n = p.lenh.filter((a) => a === 'adminPracticeSync').length; await nghi(p, 1500); if (n === cu && (so == null || n >= so)) return; cu = n; } }
const shot = (p, ten) => p.screenshot({ path: path.join(SHOTS, ten + '.png') });
const col = (n) => K.HEADER.indexOf(n);

/* ---------- khung TC ---------- */
let truot = 0;
async function tc(ma, ten, fn) {
  if (process.env.ONLY && process.env.ONLY !== ma) return;
  const loi = [], ghi = [];
  const chk = (t, dk, tin) => { if (!dk) loi.push(t + (tin !== undefined ? ' → ' + (typeof tin === 'string' ? tin : J(tin)).slice(0, 400) : '')); };
  jsLoi.length = 0;
  try { await fn(chk, (s) => ghi.push(s)); } catch (e) { loi.push('dừng giữa chừng: ' + String(e.message).split('\n').slice(0, 4).join(' | ')); }
  chk('không có lỗi JS / console', !jsLoi.length, jsLoi);
  console.log(`TC-21.${ma} (giao diện) ${loi.length ? 'KHÔNG ĐẠT' : 'ĐẠT'} — ${ten}`);
  ghi.forEach((x) => console.log('      · ' + x));
  loi.forEach((x) => console.log('      ✗ ' + x));
  if (loi.length) { truot++; process.exitCode = 1; }
  for (const c of browser.contexts()) await c.close();
}

const BA_BAI = () => bai([70, 12, 18]).concat(bai([70, 12, 18], { ch: 1 }), bai([70, 12, 18], { ch: 2 }));

async function chay() {
  await tc('1', 'hộp tỉ lệ: bảng 49/8/13 – 21/4/5, đổi % tính lại ngay, số xem trước = số ghi; máy nhớ lần chọn', async (chk, log) => {
    const w = world(BA_BAI()); const p = await mo(w);
    await p.locator(`input[data-f="chuong"][value="${w.rows[0][col('Chương')]}"]`).check(); await nghi(p, 900);
    await moHop(p);
    chk('mặc định 30%', (await oTiLe(p).inputValue()) === '30', await oTiLe(p).inputValue());
    chk('các mức 0/20/30/40/50', J(await oTiLe(p).locator('option').evaluateAll((o) => o.map((x) => x.value))) === J(['0', '20', '30', '40', '50']));
    let b = await bang(p);
    chk('bảng 30%', J(b) === J({ dua: [49, 8, 13, 70], deDanh: [21, 4, 5, 30] }), b);
    chk('nút ghi "Đưa 70 câu vào luyện tập"', await p.locator('.overlay').getByRole('button', { name: 'Đưa 70 câu vào luyện tập' }).count() === 1, await hop(p));
    chk('dòng bằng 0 thì ẩn', !/bỏ qua|để tắt|để yên|không còn đủ/.test(await hop(p)), await hop(p));
    await shot(p, '01-hop-30');
    const n = p.lenh.length;
    await oTiLe(p).selectOption('0'); b = await bang(p);
    chk('0% đưa hết', J(b) === J({ dua: [70, 12, 18, 100], deDanh: [0, 0, 0, 0] }), b);
    await oTiLe(p).selectOption('50'); b = await bang(p);
    chk('50%', J(b) === J({ dua: [35, 6, 9, 50], deDanh: [35, 6, 9, 50] }), b);
    chk('đổi % không gọi lại máy chủ / không ghi', p.lenh.length === n, p.lenh.slice(n));
    await oTiLe(p).selectOption('30'); b = await bang(p);
    await nutDua(p).click(); await choXong(p, 1);
    chk('ghi thật đúng như xem trước', J(dem(w.co())) === J({ TN: 49, DS: 8, TL: 13 }), dem(w.co()));
    log(`xem trước ${J(b)}; LuyenTap ${J(dem(w.co()))}`);
    await dong(p); await nghi(p, 1000);
    chk('sau khi đưa, danh sách hiện nhãn mà không cần tải lại', /đang ở luyện tập/.test(await chu(p, '#app')));
    await moHop(p); chk('mở lại: "Đã đủ: phần còn lại đang để dành"', /Đã đủ: phần còn lại đang để dành/.test(await hop(p)), await hop(p));
    chk('mở lại: báo 70 câu đã có: bỏ qua', /70 câu đã có trong luyện tập: bỏ qua/.test(await hop(p)), await hop(p));
    const s0 = p.lenh.filter((a) => a === 'adminPracticeSync').length;
    const nut = p.locator('.overlay .modal-actions button:not([data-close=""])');
    if (await nut.count() && await nut.first().isEnabled() && await nut.first().isVisible()) await nut.first().click();
    await nghi(p, 1200);
    chk('không còn gì để đưa thì không ghi', p.lenh.filter((a) => a === 'adminPracticeSync').length === s0 && w.co().length === 70);
    await shot(p, '02-da-du'); await dong(p);
    await moHop(p); await oTiLe(p).selectOption('40'); await dong(p);
    await moHop(p); log('đổi 40% rồi Hủy, mở lại đang chọn: ' + await oTiLe(p).inputValue() + '%'); await dong(p);
    await p.locator('#bkClear').click(); await nghi(p, 800); await moHop(p); await oTiLe(p).selectOption('20'); await nutDua(p).click(); await choXong(p); await dong(p);
    await p.reload(); await p.waitForSelector('#nav:not(.hidden)', { state: 'attached' }); await nganHang(p); await moHop(p);
    chk('máy nhớ lần chọn trước (20%) sau khi tải lại trang', (await oTiLe(p).inputValue()) === '20', await oTiLe(p).inputValue());
  });

  await tc('2', 'bấm Dừng giữa chừng rồi bấm lại: mỗi bài vẫn 49/8/13', async (chk, log) => {
    const w = world(BA_BAI()); const p = await mo(w);
    await moHop(p); p.cham = 1500;
    await nutDua(p).click();
    const dung = p.getByRole('button', { name: /^Dừng/ }); await dung.waitFor({ timeout: 10000 }); await shot(p, '03-dang-chay'); await dung.click();
    await nghi(p, 5000);
    const giua = w.co().length;
    chk('đã dừng giữa chừng (0 < số đã ghi < 210)', giua > 0 && giua < 210, giua);
    p.cham = 0; await shot(p, '04-da-dung'); await dong(p);
    await p.reload(); await p.waitForSelector('#nav:not(.hidden)', { state: 'attached' }); await nganHang(p);
    await moHop(p); const b = await bang(p);
    chk('xem trước lần hai = phần còn lại', b.dua && b.dua[3] === 210 - giua, b);
    await nutDua(p).click(); await choXong(p);
    const theoBai = {}; w.co().forEach((m) => { const k = m.split('-')[0]; (theoBai[k] = theoBai[k] || []).push(m); });
    chk('mỗi bài 49/8/13', Object.keys(theoBai).length === 3 && Object.values(theoBai).every((x) => J(dem(x)) === J({ TN: 49, DS: 8, TL: 13 })), Object.values(theoBai).map(dem));
    log(`dừng ở ${giua}/210; tổng cuối ${w.co().length}`);
    await dong(p); await moHop(p); chk('bấm lại lần nữa: Đã đủ', /Đã đủ/.test(await hop(p)), await hop(p));
  });

  await tc('4', 'các dòng phụ: đã có / đã tắt / trong đề / "N bài không còn đủ câu để dành" (bấm xem tên bài)', async (chk, log) => {
    const w = world(BA_BAI());
    const theo = (k) => w.rows.filter((r) => r[col('Chương')] === w.rows[k * 100][col('Chương')] && phanCua(r[0]) === 'TN').map((r) => r[0]);
    [0, 1, 2].forEach((k) => w.them(theo(k).slice(0, 65)));
    w.tat(theo(0).slice(0, 2));
    const qs = ok(w.A('adminBankToQuestions', { maKho: theo(0).slice(65, 68) })).questions;
    ok(w.A('adminSaveExam', { exam: { tieuDe: 'Đề nháp', trangThai: 'NHAP', thoiGian: 15 }, questions: qs }));
    const p = await mo(w); await moHop(p);
    let t = await hop(p);
    chk('193 câu đã có: bỏ qua', /193 câu đã có trong luyện tập: bỏ qua/.test(t), t);
    chk('2 câu thầy đã tắt: vẫn để tắt', /2 câu thầy đã tắt: vẫn để tắt/.test(t), t);
    chk('3 câu đang nằm trong đề chưa đóng: để yên', /3 câu đang nằm trong đề chưa đóng[^•]*để yên/.test(t), t);
    chk('3 bài không còn đủ câu để dành', /3 bài không còn đủ câu để dành/.test(t), t);
    const an = !/Bài 1\. Cấu trúc/.test(t);
    await p.locator('.overlay').getByText(/3 bài không còn đủ câu để dành/).click(); await nghi(p, 300);
    t = await hop(p);
    chk('bấm thì thấy tên 3 bài', /Bài 1\. Cấu trúc/.test(t) && /Bài 9\. Định luật Boyle/.test(t) && /Bài 14\. Từ trường/.test(t), t);
    log('hộp: ' + t.slice(0, 900)); log('tên bài ẩn trước khi bấm: ' + an);
    await shot(p, '05-dong-phu');
  });

  await tc('8', 'nhãn, bộ lọc Luyện tập ba mức, số câu; "Đưa cả …" không đổi khi bật bộ lọc', async (chk, log) => {
    const w = world(bai([20, 3, 3])); const ds = w.of('TN', 0, 10); w.them(ds); w.tat(ds.slice(0, 3));
    const p = await mo(w);
    const item = (m) => chu(p, `.bank-item:has-text("${m}")`);
    chk('nhãn đang ở luyện tập', /đang ở luyện tập/.test(await item(ds[5])), await item(ds[5]));
    chk('nhãn đã tắt ở luyện tập', /đã tắt ở luyện tập/.test(await item(ds[0])), await item(ds[0]));
    chk('chưa đưa vào: không nhãn', !/ở luyện tập/.test(await item(w.of('TN', 10, 11)[0])), await item(w.of('TN', 10, 11)[0]));
    await shot(p, '06-nhan');
    const loc = p.getByLabel('Luyện tập', { exact: true });
    chk('ba mức bộ lọc', J(await loc.locator('option').allTextContents()) === J(['Tất cả', 'Chưa ở luyện tập', 'Đang ở luyện tập']), await loc.locator('option').allTextContents());
    const so = [];
    for (const [ten, n] of [['Tất cả', 26], ['Chưa ở luyện tập', 19], ['Đang ở luyện tập', 7]]) {
      await loc.selectOption({ label: ten }); await nghi(p, 900);
      const app = await chu(p, '#app'), nut = await nutDuaCa(p).innerText();
      so.push(`${ten}: ${(app.match(/(\d+) câu phù hợp/) || [])[1]} / ${nut}`);
      chk(`${ten}: ${n} câu phù hợp`, app.includes(n + ' câu phù hợp'), so[so.length - 1]);
      chk(`${ten}: nút vẫn "Đưa cả 26 câu vào luyện tập"`, /Đưa cả 26 câu/.test(nut), nut);
      await moHop(p); const b = await bang(p); chk(`${ten}: hộp tỉ lệ không đổi`, b.dua && b.dua[3] + b.deDanh[3] >= 16, b); so.push(J(b)); await dong(p);
    }
    chk('ba lần hộp tỉ lệ giống nhau', so[1] === so[3] && so[3] === so[5], so);
    log(so.join(' · '));
    await loc.selectOption({ label: 'Chưa ở luyện tập' }); await nghi(p, 900);
    await p.getByRole('button', { name: 'Bỏ lọc' }).click(); await nghi(p, 900);
    chk('"Bỏ lọc" đưa ô Luyện tập về Tất cả', (await loc.inputValue()) === '' && (await chu(p, '#app')).includes('26 câu phù hợp'));
    await loc.selectOption({ label: 'Đang ở luyện tập' }); await nghi(p, 900);
    await p.getByLabel('Phần II', { exact: true }).check(); await nghi(p, 900);
    const t0 = await chu(p, '#app');
    chk('lọc ra 0 câu vẫn còn nút và không lỗi', /0 câu phù hợp/.test(t0), t0.slice(-300));
    log('Đang ở luyện tập + Phần II (0 câu), nút Đưa cả: ' + (await nutDuaCa(p).count() ? await nutDuaCa(p).innerText() + (await nutDuaCa(p).isEnabled() ? '' : ' (tắt)') : 'không hiện'));
    await shot(p, '07-loc-0');
  });

  await tc('9', 'ma trận trên giao diện: dòng báo đã/chưa ở luyện tập; "Chưa ở luyện tập" báo thiếu', async (chk, log) => {
    const w = world(bai([30, 6, 8])); w.them(w.of('TN', 0, 10).concat(w.of('DS', 0, 4), w.of('TL', 0, 3)));
    const p = await mo(w);
    const mx = async () => { await p.getByRole('button', { name: 'Tạo ma trận' }).click(); await p.locator('.overlay').waitFor(); await nghi(p, 300); const t = await hop(p); await dong(p); return t; };
    let t = await mx();
    chk('18/4/6: 2 câu Phần II và 1 câu Phần III đã ở luyện tập', /3 câu đã có ở luyện tập \(Phần II 2, Phần III 1\): học sinh có thể đã gặp/.test(t), t);
    log('thiếu câu mới: ' + t);
    for (const [i, v] of [['#soTN', '5'], ['#soDS', '2'], ['#soTL', '2']]) await p.fill(i, v);
    t = await mx(); chk('đủ câu mới: "Cả 9 câu chưa có … luyện tập"', /Cả 9 câu chưa có (trong|ở) luyện tập/.test(t), t); log('đủ câu mới: ' + t);
    await p.getByLabel('Luyện tập', { exact: true }).selectOption({ label: 'Chưa ở luyện tập' }); await nghi(p, 900);
    for (const [i, v] of [['#soTN', '18'], ['#soDS', '4'], ['#soTL', '6']]) await p.fill(i, v);
    t = await mx(); chk('bật bộ lọc: 25 câu (18 + 2 + 5), thiếu 2 câu Phần II và 1 câu Phần III, không lấy câu luyện tập', /Tìm được 25 câu/.test(t) && /Phần II:[^P]*thiếu 2/.test(t) && /Phần III:[^P]*thiếu 1/.test(t) && /Cả 25 câu chưa có/.test(t), t); log('bật lọc: ' + t);
    await p.getByRole('button', { name: 'Tạo ma trận' }).click(); await p.locator('.overlay').waitFor(); await shot(p, '08-ma-tran-thieu');
  });

  await tc('10', 'lấy đề gốc và trang soạn đề báo đúng câu đã ở luyện tập; lưu đề xong câu ẩn khỏi luyện tập', async (chk, log) => {
    const w = world(bai([8, 2, 2])); const pool = [w.of('TN', 0, 1)[0], w.of('TN', 3, 4)[0], w.of('DS', 0, 1)[0]]; w.them(pool);
    const p = await mo(w);
    await p.getByLabel('Nguồn (đề gốc)').selectOption('Nguồn mẫu A'); await nghi(p, 800);
    await p.getByRole('button', { name: 'Lấy đề gốc' }).click(); await p.locator('.overlay').waitFor(); await nghi(p, 300);
    let t = await hop(p);
    chk('hộp lấy đề gốc: 3 câu (Phần I 2, Phần II 1)', /3 câu đã có ở luyện tập \(Phần I 2, Phần II 1\): học sinh có thể đã gặp/.test(t), t); log('đề gốc: ' + t);
    await shot(p, '09-de-goc');
    await p.locator('.overlay').getByRole('button', { name: 'Nạp vào giỏ' }).click(); await nghi(p, 800);
    await p.getByRole('button', { name: /Tạo đề \(\d+ câu\)/ }).click();
    await p.locator('#eTitle').waitFor({ timeout: 15000 }); await nghi(p, 1500);
    if (!(await chu(p, '#app')).includes(pool[0])) log('DEBUG không thấy mã ' + pool[0] + ': ' + (await chu(p, '#app')).slice(0, 600));
    const nhan = () => p.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => !e.children.length && e.textContent.trim() === 'đã có ở luyện tập' && e.offsetParent).map((e) => { let x = e; while (x && !/Kho: /.test(x.textContent)) x = x.parentElement; return (x.textContent.match(/Kho: (L\d+C\d+B\d+-P\d-\d{5})/) || [])[1]; }));
    let n = await nhan();
    chk('trang soạn đề (chưa lưu): đúng 3 nhãn đúng câu', J(n.sort()) === J(pool.slice().sort()), n);
    await p.getByText('đã có ở luyện tập', { exact: true }).first().scrollIntoViewIfNeeded().catch(() => {});
    await shot(p, '10-soan-de');
    await p.locator('#eTitle').fill('Đề kiểm tra KT21'); await p.locator('#app select:has(option:text-is("Đang mở"))').first().selectOption({ label: 'Đang mở' });
    await p.getByRole('button', { name: /Lưu đề|^Lưu$/ }).first().click(); await nghi(p, 2000);
    chk('lưu không bị chặn', p.lenh.includes('adminSaveExam'));
    const ds = ok(w.A('adminBootstrap', {})); const ex = (ds.exams || []).find((x) => x.tieuDe === 'Đề kiểm tra KT21');
    chk('đề đã lưu', !!ex, Object.keys(ds));
    if (ex) {
      await p.reload(); await p.waitForSelector('#nav:not(.hidden)', { state: 'attached' }); await navClick(p, '[data-nav="exams"]'); await nghi(p, 1200);
      await p.locator(`a[href*="${ex.id}"]:has-text("Sửa"), a[href*="${ex.id}"]`).first().click();
      await p.locator('#eTitle').waitFor({ timeout: 15000 }); await nghi(p, 1500);
      n = await nhan(); chk('mở lại đề đã lưu: vẫn đúng 3 nhãn', J(n.sort()) === J(pool.slice().sort()), n);
    }
    const sTok = ok(w.g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
    const tong = ok(w.g.call('practiceMeta', { token: sTok })).cay.reduce((s, x) => s + x.dem.TN + x.dem.DS + x.dem.TL, 0);
    chk('câu trong đề ẩn khỏi luyện tập', tong === 0, tong); log('học sinh còn luyện được sau khi lưu: ' + tong);
  });

  await tc('11', 'giới hạn 3000 xét theo số sẽ đưa + số đang bật, không theo số câu bộ lọc; vượt thì không ghi', async (chk, log) => {
    const w = world(K.bigRows(4200)); const p = await mo(w);
    const dongBo = () => p.lenh.filter((a) => a === 'adminPracticeSync').length;
    const thu = async (muc) => {
      await moHop(p); await oTiLe(p).selectOption(muc);
      const truoc = dongBo(), nut = p.locator('.overlay .modal-actions button:not([data-close=""])').first();
      if (await nut.isVisible() && await nut.isEnabled()) await nut.click();
      await nghi(p, 2500);
      return { gui: dongBo() - truoc, chu: (await hop(p)) + ' | ' + (await chu(p, '.toast-wrap')) };
    };
    let r = await thu('0');
    chk('0% (4200 > 3000): không ghi gì', r.gui === 0 && w.co().length === 0, r);
    chk('0%: báo rõ giới hạn 3000', /3[.\s]?000/.test(r.chu), r.chu);
    log('0%: ' + r.chu.slice(0, 600)); await shot(p, '11-vuot-3000'); await dong(p);
    await nghi(p, 4000);
    r = await thu('30');
    chk('30% (đưa 2940 ≤ 3000 dù bộ lọc 4200 câu): được đưa', r.gui > 0, r);
    await choXong(p); await dong(p);
    chk('đã ghi 2940', w.co().length === 2940, w.co().length); log('30%: ghi ' + w.co().length);
    await nghi(p, 4000);
    r = await thu('20');
    chk('20% thêm 420 (2940 + 420 > 3000): không ghi gì', r.gui === 0 && w.co().length === 2940, { gui: r.gui, co: w.co().length, chu: r.chu });
    chk('20%: báo rõ giới hạn 3000', /3[.\s]?000/.test(r.chu), r.chu);
    log('20%: ' + r.chu.slice(0, 600)); await shot(p, '12-vuot-cong-don');
  });

  // Bản 1.22.0 = `main` ngay trước khi gộp Pha 21 (PR #17). Ghim cứng: origin/main nay đã là bản mới hơn. Bản tải nông thiếu commit thì tải thêm.
  const BAN_CU = '9bb82c905e2d0c4c66d841dc2bd6294150d9b787';
  await tc('13', 'máy chủ 1.22.0 (PR #17) + giao diện mới: màn Ngân hàng như cũ', async (chk, log) => {
    const cuCode = path.join(TMP, 'Code-cu.gs'), cuWeb = path.join(TMP, 'web');
    try { execFileSync('git', ['cat-file', '-e', BAN_CU + '^{commit}'], { cwd: ROOT, stdio: 'ignore' }); } catch (e) { execFileSync('git', ['fetch', '--depth=1', 'origin', BAN_CU], { cwd: ROOT, stdio: 'ignore' }); }
    fs.writeFileSync(cuCode, execFileSync('git', ['show', BAN_CU + ':apps-script/Code.gs'], { cwd: ROOT, maxBuffer: 1 << 26 }));
    fs.mkdirSync(cuWeb);
    execSync(`git archive ${BAN_CU} admin.html index.html assets | tar -x -C "${cuWeb}"`, { cwd: ROOT });
    const rows = K.standardRows();
    const chup = async (tinh, ten) => {
      const w = world(rows, { code: cuCode }); ok(w.A('adminPracticeSync', { maKho: rows.slice(0, 10).map((r) => r[0]), mode: 'them' }));
      const p = await mo(w, { tinh }); const out = {};
      const sach = (s) => s.replace(/đọc lúc [\d/]+ [\d:]+/, 'đọc lúc …').replace(/\d\d:\d\d:\d\d/g, '…');
      out.man = sach(await chu(p, '#app'));
      out.o = await p.locator('#app input, #app select, #app button').evaluateAll((x) => x.map((e) => e.tagName + ':' + (e.id || e.value || e.textContent.trim())).join(';'));
      await shot(p, ten);
      await nutDuaCa(p).click(); await p.locator('.overlay').waitFor(); out.hop = await hop(p); await dong(p);
      await p.getByRole('button', { name: 'Tạo ma trận' }).click(); await p.locator('.overlay').waitFor(); await nghi(p, 300); out.mx = sach(await hop(p)); await dong(p);
      await p.getByLabel('Nguồn (đề gốc)').selectOption('Nguồn mẫu A'); await nghi(p, 800);
      await p.getByRole('button', { name: 'Lấy đề gốc' }).click(); await p.locator('.overlay').waitFor(); await nghi(p, 300); out.goc = await hop(p);
      await p.locator('.overlay').getByRole('button', { name: 'Nạp vào giỏ' }).click(); await nghi(p, 500);
      await p.getByRole('button', { name: /Tạo đề \(\d+ câu\)/ }).click(); await p.getByText(/^Kho: /).first().waitFor({ timeout: 15000 }); await nghi(p, 800);
      out.soan = await chu(p, '#app');
      out.plan = p.lenh.includes('adminPracticePlan');
      return out;
    };
    const cu = await chup(cuWeb, '13a-giao-dien-cu-may-chu-cu');
    const moi = await chup(null, '13b-giao-dien-moi-may-chu-cu');
    // Khác biệt thầy duyệt 25/12/2026 (mặc định đề Kiểm tra, xem mac-dinh-de.e2e.js): bỏ đúng các chữ này rồi mới so
    for (const [a, b] of [['Đề mới: Kiểm tra làm 1 lần, lời giải hiện sau khi đóng đề; hai loại kia làm lại thoải mái, hiện lời giải ngay. Thầy đổi được ở dưới. ', ''],
      [/\s*Đề chưa đặt giờ đóng: học sinh chỉ xem được lời giải sau khi thầy bấm Đóng đề\./, '']]) moi.soan = moi.soan.replace(a, b);
    cu.soan = cu.soan.replace('Sau khi đề đóng / hết hạn', 'Sau khi đóng đề');
    for (const [k, ten] of [['man', 'chữ màn Ngân hàng'], ['o', 'ô nhập/nút'], ['hop', 'hộp Đưa cả'], ['mx', 'hộp ma trận'], ['goc', 'hộp lấy đề gốc'], ['soan', 'trang soạn đề']]) {
      let i = 0; while (i < cu[k].length && cu[k][i] === moi[k][i]) i++;
      chk(ten + ' giống bản cũ', cu[k] === moi[k], `khác từ vị trí ${i}: cũ "${cu[k].slice(i - 40, i + 120)}" / mới "${moi[k].slice(i - 40, i + 120)}"`);
    }
    chk('không gọi adminPracticePlan', !moi.plan);
    chk('không có chữ mới (tỉ lệ, nhãn, bộ lọc)', !/Để dành|ở luyện tập/.test(moi.man + moi.hop + moi.mx + moi.goc + moi.soan));
    log('hộp cũ: ' + moi.hop.slice(0, 300));
    const v = (s) => [...new Set(s.match(/\?v=[\w.]+/g) || [])].join(',');
    const va = v(fs.readFileSync(path.join(cuWeb, 'admin.html'), 'utf8')), vb = v(fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8'));
    chk('?v= đã tăng', va !== vb, va + ' → ' + vb); log(`?v=: bản cũ ${va} → nhánh ${vb}`);
  });

  await tc('15', 'hộp tỉ lệ ở 390×844, 1280×800, 360×800: không kéo ngang, dùng được bằng bàn phím', async (chk, log) => {
    for (const [W, H] of [[390, 844], [1280, 800], [360, 800]]) {
      const k = `${W}×${H}`;
      const w = world(BA_BAI());
      const tn = w.rows.filter((r) => phanCua(r[0]) === 'TN').map((r) => r[0]); w.them(tn.slice(0, 65).concat(tn.slice(70, 135), tn.slice(140, 205))); w.tat(tn.slice(0, 2));
      const p = await mo(w, { vp: { width: W, height: H } });
      const ngang = () => p.evaluate(() => { const d = document.documentElement, m = document.querySelector('.overlay [role=dialog]'); const ra = []; if (d.scrollWidth > d.clientWidth + 1) ra.push('trang ' + d.scrollWidth + '>' + d.clientWidth); if (m) { [m, ...m.querySelectorAll('*')].forEach((e) => { const b = e.getBoundingClientRect(); if (b.width && (b.right > d.clientWidth + 1 || b.left < -1)) ra.push('tràn ' + e.tagName + ' ' + Math.round(b.left) + '..' + Math.round(b.right)); else if (e.scrollWidth > e.clientWidth + 2 && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX)) ra.push('cuộn ngang ' + e.tagName + '#' + e.id); }); } return ra.slice(0, 4); });
      chk(k + ': màn Ngân hàng không kéo ngang', !(await ngang()).length, await ngang());
      await shot(p, `15-man-${W}`);
      const cur = () => p.evaluate(() => { const e = document.activeElement; return (e.closest('.overlay') ? 'hộp:' : 'ngoài:') + e.tagName + ':' + (e.id || e.textContent.trim().slice(0, 40)); });
      await nutDuaCa(p).focus(); await p.keyboard.press('Enter'); await oTiLe(p).waitFor(); await nghi(p, 300);
      const dau = await cur(); log(`${k}: focus khi hộp mở = ${dau}`);
      chk(k + ': hộp không kéo ngang (bảng, dòng phụ)', !(await ngang()).length, await ngang());
      await p.locator('.overlay').getByText(/bài không còn đủ/).click(); await nghi(p, 300);
      chk(k + ': mở danh sách tên bài không kéo ngang', !(await ngang()).length, await ngang());
      await shot(p, `15-hop-${W}`);
      await p.keyboard.press('Escape'); await nghi(p, 300);
      chk(k + ': Esc đóng hộp', (await p.locator('.overlay').count()) === 0);
      await nutDuaCa(p).focus(); await p.keyboard.press('Enter'); await oTiLe(p).waitFor(); await nghi(p, 300);
      const di = [await cur()];
      for (let i = 0; i < 60 && !/SELECT:/.test(di[di.length - 1]); i++) { await p.keyboard.press('Tab'); di.push(await cur()); }
      const soTab = di.length - 1;
      chk(k + ': Tab tới được ô tỉ lệ', /hộp:SELECT/.test(di[di.length - 1]), di.slice(0, 8));
      log(`${k}: số lần Tab tới ô tỉ lệ = ${soTab}${di.some((x, i) => i && /^ngoài/.test(x)) ? ' (focus đi ra ngoài hộp: ' + di.filter((x) => /^ngoài/.test(x)).slice(0, 3).join(', ') + '…)' : ''}`);
      const b0 = J(await bang(p)), v0 = await oTiLe(p).inputValue();
      await p.keyboard.press('ArrowDown'); await nghi(p, 200);
      chk(k + ': mũi tên đổi tỉ lệ, bảng tính lại', (await oTiLe(p).inputValue()) !== v0 && J(await bang(p)) !== b0, [v0, await oTiLe(p).inputValue(), b0, J(await bang(p))]);
      await p.keyboard.press('ArrowUp'); chk(k + ': mũi tên lên trả lại', (await oTiLe(p).inputValue()) === v0);
      for (const phim of ['Tab', 'Shift+Tab']) {
        await oTiLe(p).focus(); const nut = [];
        for (let i = 0; i < 8; i++) { await p.keyboard.press(phim); nut.push(await cur()); }
        chk(`${k}: ${phim} tới được cả Hủy và nút Đưa (hộp có dòng "bài không còn đủ")`, nut.some((x) => /hộp:BUTTON:Hủy/.test(x)) && nut.some((x) => /hộp:BUTTON:(pfGo|Đưa)/.test(x)), [...new Set(nut)]);
      }
      await p.locator('.overlay').getByRole('button', { name: 'Hủy' }).focus();
      const s0 = p.lenh.filter((a) => a === 'adminPracticeSync').length;
      await p.keyboard.press('Enter'); await nghi(p, 500);
      chk(k + ': Enter ở Hủy đóng hộp, không ghi', (await p.locator('.overlay').count()) === 0 && p.lenh.filter((a) => a === 'adminPracticeSync').length === s0);
      await nutDuaCa(p).focus(); await p.keyboard.press('Enter'); await oTiLe(p).waitFor(); await nghi(p, 300);
      await p.keyboard.press('Enter'); await nghi(p, 800);
      log(`${k}: bấm Enter lần nữa ngay sau khi hộp mở → ${await p.locator('.overlay').count()} hộp, ${p.lenh.filter((a) => a === 'adminPracticeSync').length - s0} lệnh ghi`);
      chk(k + ': Enter lần hai không mở chồng hộp thứ hai', (await p.locator('.overlay').count()) <= 1, await p.locator('.overlay').count());
      await p.keyboard.press('Escape'); await nghi(p, 300); await dong(p);
      await nutDuaCa(p).focus(); await p.keyboard.press('Enter'); await oTiLe(p).waitFor(); await nghi(p, 300);
      await nutDua(p).focus(); await p.keyboard.press('Enter'); await choXong(p, s0 + 1);
      chk(k + ': Enter ở nút Đưa ghi vào luyện tập', p.lenh.filter((a) => a === 'adminPracticeSync').length > s0);
      for (const c of browser.contexts()) await c.close();
      // hộp không có dòng phụ: thứ tự Tab bình thường
      const p2 = await mo(world(bai([20, 3, 3])), { vp: { width: W, height: H } });
      await nutDuaCa(p2).focus(); await p2.keyboard.press('Enter'); await oTiLe(p2).waitFor(); await nghi(p2, 300);
      const ds = [];
      for (let i = 0; i < 3; i++) { await p2.keyboard.press('Tab'); ds.push(await p2.evaluate(() => document.activeElement.id || document.activeElement.textContent.trim())); }
      chk(k + ': hộp không có dòng phụ: Tab đi Hủy → Đưa → ô tỉ lệ', J(ds) === J(['Hủy', 'pfGo', 'ddTiLe']), ds);
      for (const c of browser.contexts()) await c.close();
    }
  });
}

(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(PORT)], { env: Object.assign({}, process.env, { BANK: '0' }), stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise((res, rej) => { let out = ''; srv.stdout.on('data', (d) => { out += d; if (/Đang chạy/.test(out)) res(); }); srv.stderr.on('data', (d) => { out += d; }); srv.on('exit', (c) => rej(new Error('dev-server dừng ' + c + ' ' + out.slice(0, 300)))); setTimeout(() => rej(new Error('dev-server không lên')), 30000); });
    browser = await chromium.launch();
    console.log('Pha 21 — kiểm thử độc lập (giao diện):');
    await chay();
    console.log(truot ? `\n${truot} TC KHÔNG ĐẠT (giao diện)` : '\nGiao diện: mọi TC ĐẠT');
  } catch (e) { console.error(e); process.exitCode = 1; } finally {
    if (browser) await browser.close();
    srv.kill(); fs.rmSync(TMP, { recursive: true, force: true });
  }
})();
