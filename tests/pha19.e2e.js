// Pha 19 — Thử thách tháng, thử thách lớp: kiểm thử giao diện (docs/spec/pha-19-thu-thach.md §6–7, mẫu docs/spec/mau/pha-19.html).
// Cần dev-server MỚI (đồng hồ chưa tua), kho lớn và học sinh giả:
//   PORT=8799 HS_MAU=8 BANK_ROWS=600 node tests/dev-server.js
//   PORT=8799 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha19.e2e.js [thư mục ảnh]
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm máy chủ cũ → không có gì mới.
// Dữ liệu là câu tự soạn của kho giả; không có PIN thật (PIN lấy từ /__hs của máy chủ giả).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha19');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => {
  daTua += +(q.match(/^tua\?ms=(\d+)/) || [0, 0])[1] + (/^nrtt/.test(q) ? 6e4 * +(q.match(/phut=(\d+)/) || [0, 40])[1] : 0);
  return fetch(BASE + '/__' + q).then((r) => r.json());
};
let daTua = 0; // số ms đã tua đồng hồ máy chủ giả
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
const DAY = 864e5;
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
  if (dark) opt.colorScheme = 'dark';
  opt.timezoneId = 'Asia/Ho_Chi_Minh';
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|googleusercontent\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await page.route(/cdnjs\.cloudflare\.com/, (r) => {
    const f = path.join(KATEX, r.request().url().replace(/^.*\/KaTeX\/[^/]+\//, ''));
    if (fs.existsSync(KATEX) && fs.existsSync(f)) return r.fulfill({ path: f });
    return r.fulfill({ status: 200, body: '' });
  });
  return page;
}
async function login(page, h) {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' });
  await page.selectOption('#selClass', h.lop);
  await page.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', h.id);
  await page.fill('#pin', h.pin);
  await page.click('#btnLogin');
  await page.waitForSelector('#homeMain');
}
async function go(page, hash, sel) {
  await page.evaluate(() => App.clearCache());
  await page.goto(BASE + '/' + hash);
  await page.reload();
  if (sel) await page.waitForSelector(sel, { timeout: 15000 });
  await page.waitForTimeout(300);
}
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function adminLogin(pc) {
  await pc.goto(BASE + '/admin.html#/');
  await pc.reload();
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
}
/** Ngày dd/MM/yyyy sau n ngày theo đồng hồ của máy chủ giả (giờ thật + số đã tua). */
async function ngaySau(n) {
  const d = new Date(Date.now() + daTua + n * DAY + 7 * 3600e3);
  return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();
}
/** Làm đề thi thử trên giao diện: sai "sai" câu đầu, ở lại "phut" phút rồi nộp. */
async function thiThuUi(page, sai, phut) {
  await go(page, '#/nuoc-rut/thi-thu', '#nrTTStart');
  await page.click('#nrTTStart');
  await page.waitForSelector('.timer', { timeout: 15000 });
  const qids = await page.evaluate(() => {
    const a = JSON.parse(localStorage.getItem('ld_attempt') || 'null') || Object.values(localStorage).map((v) => { try { return JSON.parse(v); } catch (e) { return null; } }).find((v) => v && v.attemptToken);
    const t = a.attemptToken.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(t)))).qids;
  });
  const dap = await hook('nrdap?ma=' + encodeURIComponent(qids.join(',')));
  const qs = await page.$$('.q');
  for (let i = 0; i < qs.length; i++) {
    const d = dap[qids[i]];
    if (!d) continue;
    const sai1 = i < sai;
    if (d.loai === 'TN') { const o = await qs[i].$(`[data-opt="${sai1 ? (d.dap === 'A' ? 'B' : 'A') : d.dap}"]`); if (o) await o.click(); }
    else if (d.loai === 'DS') { for (let k = 0; k < 4; k++) { const v = sai1 ? (d.dap[k] === 'D' ? 'S' : 'D') : d.dap[k]; const b = await qs[i].$(`[data-tf="${k}:${v}"]`); if (b) await b.click(); } }
    else { const inp = await qs[i].$('[data-short]'); if (inp) await inp.fill(sai1 ? '99999' : d.dap); }
  }
  await hook('tua?ms=' + phut * 60000);
  await page.reload(); await page.waitForSelector('.timer'); // đồng hồ trang theo máy chủ
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('#nrRes', { timeout: 20000 });
  await page.waitForTimeout(400);
  return qids.length;
}
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 19 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 19 E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

/** Tua đồng hồ máy chủ giả tới 07:00 (giờ VN) ngày yyyy-MM-dd. */
const den = (d) => hook('tua?ms=' + (Date.parse(d + 'T00:00:00Z') - Date.now() - daTua));

(async () => {
  const browser = await chromium.launch();
  const A = await newPage(browser);

  if (COMPAT) {
    await login(A, { id: 'HS0001', pin: '0101', lop: '12A1' });
    check('Máy chủ cũ: trang chủ không có dòng thử thách', !(await A.$('#tcHome')));
    await A.goto(BASE + '/#/thanh-tich/thu-thach'); await A.waitForTimeout(1000);
    check('Máy chủ cũ: không có mục Thử thách', !(await A.$('#tcThang')) && !/Thử thách/.test(await A.textContent('body')));
    const pc = await newPage(browser, 'pc');
    await adminLogin(pc);
    await pc.goto(BASE + '/admin.html#/hoc-sinh/thu-thach'); await pc.waitForTimeout(1200);
    check('Máy chủ cũ: trang thầy không có tab Thử thách', !(await pc.$('#tcMo')) && !/Thử thách/.test(await pc.textContent('#app')));
    return finish(browser);
  }

  await den('2027-01-20');
  const hs = (await hook('hs')).filter((x) => x.lop === '12A1' && x.pin !== '?');
  const [me, B, C] = hs;
  if (!C) throw new Error('Cần HS_MAU ≥ 6 (3 em lớp 12A1 có PIN)');
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_NHIEM_VU&v=CO');
  for (const h of [me, B, C]) await hook(`xp?sid=${h.id}&xp=640&nhanVat=tinhTu`);
  await hook(`ch?sid=${me.id}&hoc=-1,-2,-4,-6,-8,-9,-22&dung=-3&so=3&max=5&the=1`);

  // ---------- chưa có thử thách lớp ----------
  await login(A, me);
  await go(A, '#/', '#gmHome');
  check('Lớp chưa có thử thách: trang chủ không có dòng nào thêm', !(await A.$('#tcHome')));
  await go(A, '#/thanh-tich/thu-thach', '#tcThang');
  check('Trang Thử thách: chưa có thử thách lớp thì chỉ có tháng và tem', !(await A.$('#tcLop')) && !!(await A.$('#tcTem')));
  const th = await A.textContent('#tcThang');
  check('Tháng: 6/21 ngày học (ngày dùng thẻ, ngày tháng trước không tính)', /6\/21 ngày học/.test(th), th);
  check('Tháng: 3 mốc 7/14/21, +20/+30/+50', /7 ngày\+20 XP/.test(th) && /14 ngày\+30 XP/.test(th) && /21 ngày\+50 XP, tem/.test(th), th);
  check('Tháng: còn 1 ngày học nữa tới mốc 7', /Còn 1 ngày học nữa là tới mốc 7/.test(th), th);
  check('Lịch: 31 ô, 6 ô học, 1 ô thẻ, hôm nay là 20', (await A.$$('#tcLich span')).length === 31 && (await A.$$('#tcLich span.h')).length === 6 && (await A.$$('#tcLich span.t')).length === 1 && (await A.textContent('#tcLich span.nay')) === '20');
  check('Lịch: 01/01/2027 là thứ Sáu (4 ô trống đầu)', (await A.$$('#tcLich i')).length === 4);

  // ---------- thầy: cài đặt, mở thử thách (màn 6, 7) ----------
  const pc = await newPage(browser, 'pc');
  await adminLogin(pc);
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.waitForSelector('#btnSaveSet');
  check('Cài đặt: có 3 cài đặt thử thách', (await pc.$$('[data-k="CHO_THU_THACH"], [data-k="THU_THACH_NGAY"], [data-k="THU_THACH_XP_LOP"]')).length === 3);
  await pc.click('#nrKyThem'); // kỳ thi để có đề thi thử (kiểm luôn lúc nước rút)
  await pc.fill('#kyTen', 'Thi tốt nghiệp THPT 2027'); await pc.fill('#kyNgay', '16/02/2027'); await pc.fill('#kyLop', '12');
  await pc.click('#kyLuu'); await pc.waitForSelector('#nrKyTbl');
  await pc.goto(BASE + '/admin.html#/hoc-sinh/thu-thach');
  await pc.waitForSelector('#tcDang');
  const g0 = await pc.textContent('#app');
  check('Thầy: chưa có lớp nào, bảng tháng 1/2027 có 3 mốc 7/14/21', /Chưa có lớp nào/.test(g0) && /tháng 1\/2027/.test(g0) && /Từ 7 ngày/.test(g0) && /Đủ 21 ngày/.test(g0), g0.slice(0, 400));
  await pc.click('#tcMo');
  await pc.waitForSelector('#tcLuu');
  await pc.selectOption('#tcLop', '12A1');
  const si = +(await pc.$eval('#tcLop option:checked', (o) => o.textContent.match(/\((\d+) em\)/)[1]));
  const goi = Math.max(10, Math.round(1.5 * si * 12 / 7 / 10) * 10);
  check('Mở: mặc định sửa câu Sổ tay, tới cuối tháng 31/01/2027, máy điền mốc gợi ý', (await pc.$eval('[name=tcLoai]:checked', (x) => x.value)) === 'SUA' && (await pc.inputValue('#tcDen')) === '31/01/2027' && +(await pc.inputValue('#tcMuc')) === goi, goi + ' / ' + await pc.inputValue('#tcMuc'));
  check('Mở: ghi phần mỗi em, phần tối đa, phần được thưởng', /mỗi em\. Một em tính tối đa \d+ câu; góp từ \d+ câu thì được thưởng/.test(await pc.textContent('#tcGoiY')), await pc.textContent('#tcGoiY'));
  await pc.fill('#tcDen', '22/01/2027');
  check('Mở: ngắn quá 7 ngày thì báo ngay', /từ 7 đến 31 ngày/.test(await pc.textContent('#tcGoiY')));
  await pc.click('#tcLuu'); await pc.waitForTimeout(500);
  check('Mở: máy chủ chặn, vẫn ở trang mở', !!(await pc.$('#tcLuu')) && (await pc.$$('.toast-wrap .toast')).length > 0);
  await pc.fill('#tcDen', '31/01/2027');
  await pc.click('#tcLoai label:has([value=BAI])');
  await pc.fill('#tcMuc', '10');
  await pc.fill('#tcHua', 'Thầy chữa một đề do cả lớp chọn');
  await pc.waitForFunction(() => !document.querySelector('.toast-wrap .toast'), null, { timeout: 15000 }).catch(() => {}); // chờ thông báo cũ tắt để ảnh sạch
  await pc.evaluate(() => window.scrollTo(0, 0));
  await pc.screenshot({ path: path.join(SHOTS, 's7-gv-mo.png'), fullPage: true });
  await pc.click('#tcLuu');
  await pc.waitForSelector('#tcCt');
  const x0 = await pc.textContent('#app');
  check('Chi tiết: 0/10 bài nghiêm túc, có lời hứa', /\/ 10 bài nghiêm túc/.test(x0) && x0.includes('cả lớp chọn'), x0.slice(0, 300));
  await pc.goto(BASE + '/admin.html#/hoc-sinh/thu-thach/mo'); await pc.waitForSelector('.gm-tc-form, #tcHetLop');
  check('Mở lần nữa: lớp 12A1 đang có thử thách nên không còn trong danh sách', !(await pc.$('#tcLop option[value="12A1"]')));

  // ---------- em: trang chủ, trang Thử thách (màn 1, 2) ----------
  const toiThieu = Math.max(1, Math.ceil(10 / si / 2 - 1e-9)), toiDa = Math.ceil(40 / si - 1e-9);
  const gB = Math.min(toiDa, 4), gC = Math.min(toiDa, 5 - (4 - gB));
  await hook(`tc?sid=${B.id}&gop=${gB}`); await hook(`tc?sid=${C.id}&gop=${gC}`);
  await go(A, '#/', '#tcHome');
  const line = (await A.textContent('#tcHome')).replace(/\s+/g, ' ');
  check('Trang chủ: một hàng "Thử thách lớp 12A1 9/10 bài nghiêm túc · em góp 0"', new RegExp(`Thử thách lớp 12A1\\s*${gB + gC}/10 bài nghiêm túc · em góp 0`).test(line), line);
  check('Trang chủ: hàng thử thách nằm trong danh sách, còn thẻ Nước rút', !!(await A.$('#homeDs #tcHome')) && !!(await A.$('#nrHome')));
  check('Trang chủ: vùng chạm dòng thử thách ≥ 32px, không tràn ngang', (await A.$eval('#tcHome', (e) => e.getBoundingClientRect().height)) >= 32 && await noOverflow(A));
  check('Lớp chưa đạt: không có khung chúc mừng', !(await A.$('#tcPop')));
  await shot(A, 's1-trang-chu.png');
  await A.click('#tcHome');
  await A.waitForSelector('#tcLop');
  const lop = await A.textContent('#tcLop');
  check('Thẻ lớp: tổng, 2 bạn đã góp, lời hứa, phần cần góp', /2\/\d+ bạn đã góp/.test(lop) && /Lời hứa của thầy: Thầy chữa một đề/.test(lop) && new RegExp(`Góp từ ${toiThieu} bài thì được \\+50 XP khi lớp đạt mốc\\. Em cần thêm ${toiThieu}`).test(lop), lop);
  check('Thẻ lớp: không có tên bạn nào', ![B, C].some((h) => h.hoTen && lop.includes(h.hoTen)));
  check('Trang Thử thách 390px không tràn ngang', await noOverflow(A));
  await A.evaluate(() => window.scrollTo(0, 0));
  await shot(A, 's2-thu-thach.png', true);

  // ---------- nộp bài: qua mốc 7 ngày, lớp đạt (màn 3, 4) ----------
  await hook(`tc?sid=${me.id}&gop=${toiThieu - 1}`);
  await hook(`tc?sid=${B.id}&gop=${gB}`); await hook(`tc?sid=${C.id}&gop=${Math.max(1, 9 - gB - (toiThieu - 1))}`);
  await thiThuUi(A, 6, 40);
  await A.waitForSelector('#gmXp');
  const kq = (await A.textContent('#gmXp')).replace(/\s+/g, ' ');
  check('Kết quả: dòng XP "Mốc 7 ngày học trong tháng +20" và "Lớp đạt mốc thử thách +50"', /Mốc 7 ngày học trong tháng\s*\+20/.test(kq) && /Lớp đạt mốc thử thách\s*\+50/.test(kq), kq);
  check('Kết quả: 7/21 ngày học, còn 7 ngày nữa tới mốc 14', /7\/21 ngày học trong tháng 1/.test(kq) && /Còn 7 ngày học nữa là tới mốc 14/.test(kq), kq);
  check('Kết quả: lớp vừa đạt mốc, em được +50 XP', /Lớp 12A1 vừa đạt mốc 10 bài nghiêm túc/.test(kq) && /được \+50 XP/.test(kq), kq);
  await (await A.$('#gmXp')).screenshot({ path: path.join(SHOTS, 's3-ket-qua.png') });
  await A.goto(BASE + '/#/'); await A.waitForSelector('#tcPop', { timeout: 15000 }); // không tải lại: khung chỉ hiện một lần
  const pop = (await A.textContent('.modal')).replace(/\s+/g, ' ');
  check('Khung chúc mừng: 3 bạn, sớm 11 ngày, +50 XP, lời hứa', /Lớp 12A1 đạt mốc/.test(pop) && /3 bạn cùng nhau đạt 10 bài nghiêm túc, sớm 11 ngày/.test(pop) && /\+50 XP/.test(pop) && /Lời hứa của thầy/.test(pop), pop);
  check('Đã nộp thì trang chủ không còn "Bạn đang làm dở"', !/đang làm dở/.test(await A.textContent('#app')));
  await shot(A, 's4-dat-moc.png');
  await A.click('.modal [data-close="ok"]');
  await go(A, '#/', '#tcHome');
  await A.waitForTimeout(300);
  check('Khung chúc mừng chỉ hiện một lần; dòng trang chủ ghi "đã đạt"', !(await A.$('#tcPop')) && /đã đạt/i.test(await A.textContent('#tcHome')), await A.textContent('#tcHome'));
  await go(A, '#/thanh-tich/thu-thach', '#tcLop');
  check('Trang Thử thách sau khi đạt: "đã nhận +50 XP", mốc 7 có dấu ✓', /Em đã nhận \+50 XP/.test(await A.textContent('#tcLop')) && /✓ 7 ngày/.test(await A.textContent('#tcThang')));

  // em góp chưa đủ: được nhắc góp thêm (tối, máy khác)
  const D = await newPage(browser, 'mb', true);
  if (toiThieu > 1) await hook(`tc?sid=${C.id}&gop=${toiThieu - 1}`);
  await login(D, C);
  await D.waitForSelector('#tcPop');
  const popC = await D.textContent('#tcPop');
  if (toiThieu > 1) check('Bạn góp chưa đủ: khung nhắc góp thêm trước hạn', /góp thêm \d+ bài trước hết ngày 31\/01/.test(popC), popC);
  await shot(D, 's4d-dat-moc-toi.png');
  await D.click('.modal [data-close="ok"]');
  await go(D, '#/thanh-tich/thu-thach', '#tcLop');
  await shot(D, 's2d-thu-thach-toi.png', true);
  await D.context().close();

  // ---------- thầy: chi tiết, bảng em (màn 8) ----------
  await pc.goto(BASE + '/admin.html#/hoc-sinh/thu-thach'); await pc.reload();
  await pc.waitForSelector('#tcXong');
  check('Thầy: thử thách chuyển xuống "Đã xong" với ✓ Đạt 20/01', /✓ Đạt 20\/01/.test(await pc.textContent('#tcXong')));
  await pc.click('#tcXong a');
  await pc.waitForSelector('#tcEm');
  const ct = await pc.textContent('#app');
  check('Chi tiết: tên từng em, số ngày học tháng, đã đạt thì không còn nút sửa', ct.includes(me.hoTen || me.id) || (await pc.$$('#tcEm tbody tr')).length === si, ct.slice(0, 200));
  check('Chi tiết: đã đạt không có nút Sửa / Kết thúc', !(await pc.$('#tcSua')) && !(await pc.$('#tcKet')) && /Ngày học tháng 1/.test(ct));

  // ---------- thử thách 2: sửa, hết hạn chưa đạt (màn 5) ----------
  await pc.goto(BASE + '/admin.html#/hoc-sinh/thu-thach/mo'); await pc.waitForSelector('#tcLuu');
  await pc.selectOption('#tcLop', '12A1');
  await pc.fill('#tcDen', '27/01/2027'); await pc.fill('#tcMuc', '30'); await pc.fill('#tcHua', 'Hứa <b>đậm</b>');
  await pc.click('#tcLuu'); await pc.waitForSelector('#tcCt');
  check('Lời hứa thoát HTML', (await pc.textContent('#app')).includes('Hứa <b>đậm</b>'));
  await hook(`tc?sid=${me.id}&gop=6`); await hook(`tc?sid=${B.id}&gop=9`);
  await pc.reload(); await pc.waitForSelector('#tcCt');
  await pc.screenshot({ path: path.join(SHOTS, 's8-gv-chi-tiet.png'), fullPage: true });
  await pc.click('#tcSua'); await pc.waitForSelector('#tcLuu');
  await pc.fill('#tcHua', '');
  check('Sửa: đã có em góp thì khóa loại', (await pc.$$('#tcLoai input:disabled')).length === 2);
  await pc.fill('#tcMuc', '20'); await pc.click('#tcLuu'); await pc.waitForSelector('#tcCt');
  check('Sửa mốc 30 → 20 được, còn 15/20', /\/ 20 câu sửa/.test(await pc.textContent('#tcCt')));
  await pc.goto(BASE + '/admin.html#/hoc-sinh/thu-thach'); await pc.reload(); await pc.waitForSelector('#tcDang table');
  await pc.screenshot({ path: path.join(SHOTS, 's6-gv-danh-sach.png'), fullPage: true });
  const gm = await newPage(browser);
  await adminLogin(gm); await gm.goto(BASE + '/admin.html#/hoc-sinh/thu-thach'); await gm.waitForSelector('#tcDang table');
  check('Trang thầy 390px không tràn ngang', await noOverflow(gm));
  await shot(gm, 's6m-gv-dien-thoai.png', true); await gm.context().close();
  await go(A, '#/', '#tcHome');
  check('Em: thử thách mới thay thử thách đã đạt ở trang chủ', /15\/20 câu sửa · em góp 6/.test(await A.textContent('#tcHome')), await A.textContent('#tcHome'));
  await go(A, '#/thanh-tich/nhiem-vu', '.gm-nv, .nv-it, .card');
  await den('2027-01-28');
  await login(A, me);
  await go(A, '#/', '#gmHome');
  check('Hết hạn chưa đạt: trang chủ bỏ dòng thử thách', !(await A.$('#tcHome')));
  await go(A, '#/thanh-tich/thu-thach', '#tcLop');
  const het = await A.textContent('#tcLop');
  check('Hết hạn: "Lớp đã đi được 75% đường", em góp 6, không có nút, không trách', /đã đi được 75% đường/.test(het) && /Em góp 6/.test(het) && !(await A.$('#tcGo')), het);
  await (await A.$('#tcLop')).screenshot({ path: path.join(SHOTS, 's5-het-han.png') });

  // ---------- thử thách 3: kết thúc sớm ----------
  await adminLogin(pc);
  await pc.goto(BASE + '/admin.html#/hoc-sinh/thu-thach/mo'); await pc.waitForSelector('#tcLuu');
  await pc.selectOption('#tcLop', '12A1');
  check('Mở gần cuối tháng: máy điền ngày 30 ngày tới (26/02/2027)', (await pc.inputValue('#tcDen')) === '26/02/2027', await pc.inputValue('#tcDen'));
  await pc.click('#tcLuu'); await pc.waitForSelector('#tcKet');
  await pc.click('#tcKet'); await pc.waitForSelector('.modal');
  check('Kết thúc sớm: hộp hỏi lại nói rõ không có thưởng', /không có thưởng/.test(await pc.textContent('.modal')));
  await pc.click('.modal [data-close="ok"]'); await pc.waitForSelector('#tcDang');
  check('Kết thúc sớm: không còn trong "đang mở"', !(await pc.$('#tcDang table')));

  // ---------- mốc 21: tem tháng ----------
  await hook(`ch?sid=${me.id}&hoc=${Array.from({ length: 21 }, (_, i) => -1 - i).join(',')}&so=21&max=21&the=1`);
  await go(A, '#/thanh-tich/thu-thach', '#tcThang');
  check('Đủ 21 ngày nhưng chưa nhận XP (hook ghi thẳng lịch): ghi rõ nhận ở ngày học kế tiếp, ✓ cả 3 mốc', /XP và tem sẽ nhận ở ngày học kế tiếp/.test(await A.textContent('#tcThang')) && (await A.$$('.gm-tc-xl .co')).length === 3);
  await shot(A, 's2b-du-21-ngay.png', true);

  // ---------- tắt ----------
  await hook('set?k=CHO_THU_THACH&v=KHONG');
  await login(A, me);
  await go(A, '#/thanh-tich/thu-thach', '#gmHero');
  check('Tắt CHO_THU_THACH: không còn tab, địa chỉ cũ về Thành tích', !/Thử thách/.test(await A.textContent('#app .gm-nh-seg, #app [role=tablist], #app nav').catch(() => '')) && !(await A.$('#tcThang')));
  await hook('set?k=CHO_THU_THACH&v=CO');
  return finish(browser);
})().catch((e) => { console.log(results.join('\n')); console.error(e); process.exit(1); });
