// Pha 17 — Thưởng điểm thi cao: kiểm thử giao diện (docs/spec/pha-17-thuong-diem-cao.md §6–7, mẫu docs/spec/mau/pha-17.html).
// Cần dev-server MỚI, có học sinh giả:  PORT=8799 HS_MAU=8 node tests/dev-server.js
//   PORT=8799 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha17.e2e.js [thư mục ảnh]
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm máy chủ cũ → không có gì mới.
// Dữ liệu là câu tự soạn ("Câu thử …"); không có PIN thật (PIN lấy từ /__hs của máy chủ giả).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha17');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = async (p, name, full) => {
  if (full) await p.addStyleTag({ content: '.topbar{position:static!important}' }).catch(() => {});
  return p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
};
const DAP = ['A', 'B', 'C', 'D', 'A', 'B'];
const KATEX = process.env.KATEX_DIST || path.join(__dirname, '..', 'node_modules', 'katex', 'dist');

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
  if (dark) opt.colorScheme = 'dark';
  opt.timezoneId = 'Asia/Ho_Chi_Minh';
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  await page.route(/cdnjs\.cloudflare\.com/, (r) => {
    const f = path.join(KATEX, r.request().url().replace(/^.*\/KaTeX\/[^/]+\//, ''));
    if (fs.existsSync(KATEX) && fs.existsSync(f)) return r.fulfill({ path: f });
    return r.fulfill({ status: 200, body: '' });
  });
  return page;
}
async function login(page, sid, pin, lop) {
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector(`#selClass option[value="${lop || '12A1'}"]`, { state: 'attached' });
  await page.selectOption('#selClass', lop || '12A1');
  await page.waitForSelector(`#selStudent option[value="${sid}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', sid);
  await page.fill('#pin', pin);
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
/** Làm đề trên giao diện: sai các câu trong "sai", ở lại "phut" phút rồi nộp. */
async function lamUi(page, examId, sai, phut) {
  await go(page, '#/lam-bai/' + encodeURIComponent(examId), '#btnStart');
  await page.waitForTimeout(600);
  if (lamUi.intro !== undefined) {
    lamUi.intro = (await page.$('#tdIntro')) ? await page.textContent('#tdIntro') : '';
    if (lamUi.intro) { await page.$eval('#tdIntro', (el) => el.scrollIntoView({ block: 'center' })); await shot(page, 's0-vao-de-moc-thuong.png'); }
  }
  if (!(await page.inputValue('#goal').catch(() => 'x'))) await page.fill('#goal', '8');
  await page.click('#btnStart');
  await page.waitForSelector('.timer', { timeout: 15000 });
  for (const q of await page.$$('.q')) {
    const n = +((/Câu thử (\d+)/.exec(await q.innerText()) || [])[1] || 1);
    const d = DAP[(n - 1) % DAP.length];
    const o = await q.$(`[data-opt="${sai.includes(n) ? (d === 'A' ? 'B' : 'A') : d}"]`);
    if (o) await o.click();
  }
  await hook('tua?ms=' + phut * 60000);
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForSelector('#gmXp', { timeout: 15000 });
  await page.waitForTimeout(400);
}
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 17 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 17 E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();
  const A = await newPage(browser);

  if (COMPAT) {
    const hs0 = (await hook('hs')).filter((x) => x.pin !== '?')[0];
    await login(A, hs0.id, hs0.pin, hs0.lop);
    await A.goto(BASE + '/#/vinh-danh'); await A.waitForTimeout(1200);
    check('máy chủ cũ: #/vinh-danh về trang chủ, không có thẻ Vinh danh / khung vàng', !(await A.$('#tdHome, .td-vang, #tdNv')) && /Chào \S/.test(await A.textContent('#app')));
    return finish(browser);
  }

  const all = await hook('hs');
  const hs = all.filter((x) => x.lop === '12A1' && x.pin !== '?');
  const [me, B, C, D] = hs;
  if (!D) throw new Error('Cần HS_MAU ≥ 8 (4 em lớp 12A1 có PIN)');
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_NHIEM_VU&v=KHONG');
  for (const [sid, nv] of [[me.id, 'tinhTu'], [B.id, 'meo'], [C.id, 'cu'], [D.id, 'meo']]) await hook(`xp?sid=${sid}&xp=640&nhanVat=${nv}`);
  await hook(`nh?ids=${me.id},${B.id},${C.id}&ten=Photon&lop=12A1`);
  const KT1 = (await hook('p16?m=de&n=20&loai=KIEM_TRA&ket=' + encodeURIComponent('31/12/2099 21:00') + '&ten=' + encodeURIComponent('Kiểm tra 15 phút — Dao động'))).data.id;
  const KT2 = (await hook('p16?m=de&n=20&loai=KIEM_TRA&ket=' + encodeURIComponent('31/12/2099 21:00') + '&ten=' + encodeURIComponent('Kiểm tra giữa kỳ — Dao động và Sóng'))).data.id;
  const LT = (await hook('p16?m=de&ten=' + encodeURIComponent('Ôn tập Sóng cơ'))).data.id;
  // đề Kiểm tra đầu tiên: mốc của mỗi em (em 6,0 điểm; B 10; C 9; D 7)
  await hook(`p16?m=lam&sid=${me.id}&de=${KT1}&sai=1,2,3,4,5,6,7,8&phut=11`);
  await hook(`p16?m=lam&sid=${B.id}&de=${KT1}&phut=11`);
  await hook(`p16?m=lam&sid=${C.id}&de=${KT1}&sai=1,2&phut=11`);
  await hook(`p16?m=lam&sid=${D.id}&de=${KT1}&sai=1,2,3,4,5,6&phut=11`);
  await hook(`p16?m=lam&sid=${me.id}&de=${LT}&phut=11`);

  // ---------- em làm KT2 trên giao diện: 9,0 điểm → Bứt phá 6 → 9 + chờ Đỉnh (màn 3) ----------
  await login(A, me.id, me.pin);
  await go(A, '#/', '#gmHome'); // trang chủ lưu sẵn mốc thưởng cho màn vào đề
  lamUi.intro = '';
  await lamUi(A, KT2, [1, 2], 11);
  check('Màn vào đề Kiểm tra lượt đầu: báo mốc Bứt phá (từ 7 điểm) và Đỉnh (từ 8,5 điểm)', /từ 7 điểm.*Bứt phá/i.test(lamUi.intro) && /8,5 điểm/.test(lamUi.intro), lamUi.intro);
  delete lamUi.intro;
  const res = (await A.$('#tdRes')) ? await A.textContent('#tdRes') : '';
  check('Kết quả: 🚀 "Bứt phá! 6 → 9"', /Bứt phá! 6 → 9/.test(res), res);
  check('Kết quả: +1 thẻ giữ lửa và mở nền tên Bình minh (có nền mẫu)', /\+1 thẻ giữ lửa/.test(res) && !!(await A.$('#tdRes .gm-td-nen.nen-binhMinh')), res);
  check('Kết quả: ⛰️ "Em đạt mốc Đỉnh (từ 8,5 điểm)" + giờ hiện vinh danh', /Em đạt mốc Đỉnh \(từ 8,5 điểm\)/.test(res) && /hiện (lúc \d\d:\d\d|khi đề đóng)/.test(res), res);
  check('Kết quả: ghi rõ không cộng XP, không cộng điểm thật', /Không cộng XP, không cộng vào điểm thật/.test(res));
  check('Kết quả 390 px không tràn ngang', await noOverflow(A));
  await A.evaluate(() => document.getElementById('tdRes').scrollIntoView({ block: 'center' }));
  await shot(A, 's3-ket-qua-but-pha.png');
  await A.click('#tdRes [data-tdnen]');
  await A.waitForFunction(() => /Đang dùng/.test(document.querySelector('#tdRes [data-tdnen]').textContent), null, { timeout: 8000 }).catch(() => {});
  check('"Dùng nền này" → "✓ Đang dùng nền này"', /Đang dùng/.test(await A.textContent('#tdRes [data-tdnen]')));

  // bạn cùng lớp làm KT2: B 9,5; C 8,5 (Đỉnh); D 7 (không)
  await hook(`p16?m=lam&sid=${B.id}&de=${KT2}&sai=1&phut=11`);
  await hook(`p16?m=lam&sid=${C.id}&de=${KT2}&sai=1,2,3&phut=11`);
  await hook(`p16?m=lam&sid=${D.id}&de=${KT2}&sai=1,2,3,4,5,6&phut=11`);

  // trước giờ bảng mở: chưa có vinh danh
  await go(A, '#/', '#gmHome');
  check('Trước khi đóng đề: trang chủ chưa có thẻ Vinh danh, chưa có khung vàng', !(await A.$('#tdHome')) && !(await A.$('#gmHome .td-vang')));

  // thầy đóng đề → bảng mở sau 30 + 2 phút
  await hook(`p16?m=dong&de=${KT2}`);
  await hook('tua?ms=' + 33 * 60000);

  // ---------- Trang chủ: chúc mừng (màn 2), thẻ Vinh danh (màn 1) ----------
  await go(A, '#/', '#tdHome');
  await A.waitForSelector('#tdPop', { timeout: 5000 }).catch(() => {});
  const pop = (await A.$('#tdPop')) ? await A.textContent('#tdPop') : '';
  check('Hộp chúc mừng "Em lên Đỉnh! ⛰️" + 9 điểm + khung vàng 7 ngày', /Em lên Đỉnh/.test(pop) && /9 điểm/.test(pop) && /Khung vàng/.test(pop), pop);
  check('Hộp chúc mừng có ảnh khung vàng', !!(await A.$('#tdPop .td-vang')));
  await shot(A, 's2-chuc-mung-dinh.png');
  await A.click('.overlay [data-close="ok"]');
  const card = await A.textContent('#tdHome');
  check('Thẻ "🏆 Vinh danh lớp 12A1" có em (đầu tiên) + 2 bạn, "còn 7 ngày"', /Vinh danh lớp 12A1/.test(card) && /\(em\)/.test(card) && (await A.$$('#tdHome .gm-td-grid .p')).length === 3 && /còn 7 ngày/.test(card), card);
  check('Thẻ Vinh danh: em đứng đầu (tô màu chính)', !!(await A.$('#tdHome .gm-td-grid .p.toi:first-child')));
  check('Thẻ Vinh danh: D (7 điểm) không có tên', !card.includes(D.hoTen));
  check('Ảnh nhân vật trang chủ có khung vàng', !!(await A.$('#gmHome .gm-ava.td-vang')));
  check('Trang chủ 390 px không tràn ngang', await noOverflow(A));
  await shot(A, 's1-trang-chu-vinh-danh.png', true);
  await go(A, '#/', '#tdHome');
  await A.waitForTimeout(500);
  check('Mở lại trang chủ: không hiện lại hộp chúc mừng', !(await A.$('#tdPop')));

  await hook('tua?ms=' + 86400000);
  await go(A, '#/', '#tdHome');
  check('Ngày thứ 2: thẻ Vinh danh thu gọn "🏆 3 bạn lớp 12A1 lên Đỉnh · còn 6 ngày"', !!(await A.$('#tdHome.gm-td-gon')) && /3 bạn lớp 12A1 lên Đỉnh/.test(await A.textContent('#tdHome')) && /còn 6 ngày/.test(await A.textContent('#tdHome')));
  check('Thẻ thu gọn 390 px không tràn ngang', await noOverflow(A));
  await shot(A, 's1c-trang-chu-ngay-2.png');
  // ---------- Danh sách vinh danh + ẩn tên (màn 4) ----------
  await A.click('#tdHome');
  await A.waitForSelector('#tdDs');
  const ds = await A.textContent('#tdDs');
  check('#/vinh-danh: đề "Kiểm tra giữa kỳ" + 3 bạn', /Kiểm tra giữa kỳ/.test(ds) && (await A.$$('#tdDs .gm-td-list li')).length === 3, ds);
  check('#/vinh-danh 390 px không tràn ngang', await noOverflow(A));
  await shot(A, 's4-danh-sach-vinh-danh.png', true);

  // B thấy em trong thẻ của lớp; sau khi em ẩn tên thì không thấy
  const pB = await newPage(browser);
  await login(pB, B.id, B.pin);
  await go(pB, '#/', '#tdHome');
  await pB.waitForTimeout(400);
  if (await pB.$('.overlay [data-close="ok"]')) await pB.click('.overlay [data-close="ok"]');
  await go(pB, '#/vinh-danh', '#tdDs');
  check('B: danh sách Vinh danh có tên em', (await pB.textContent('#tdDs')).includes(me.hoTen.split(' ').slice(-1)[0]));
  await A.check('#tdAn');
  await A.waitForTimeout(800);
  await go(pB, '#/', '#tdHome');
  await go(pB, '#/vinh-danh', '#tdDs');
  await pB.waitForTimeout(300);
  check('Em bấm "Ẩn tên em khỏi vinh danh" → B không thấy em, chỉ 2 bạn', !(await pB.textContent('#tdDs')).includes(me.hoTen) && (await pB.$$('#tdDs .gm-td-list li')).length === 2);
  await go(A, '#/', '#tdHome');
  await go(A, '#/vinh-danh', '#tdDs');
  check('Em ẩn tên: em vẫn thấy mình + khung vàng', /\(em\)/.test(await A.textContent('#tdDs')) && !!(await A.$('#tdDs .td-vang')));
  await go(A, '#/vinh-danh', '#tdAn');
  await A.uncheck('#tdAn');
  await A.waitForTimeout(800);

  // ---------- Thẻ Nhân vật: nền tên (màn 5) ----------
  await go(A, '#/thanh-tich', '#gmThe');
  check('TC-22.1 trang Nhân vật không còn khung chọn nền tên', !(await A.$('#tdNv')));
  await A.click('#gmThe');
  await A.waitForSelector('#theEm #tdNv');
  const nv = await A.textContent('#tdNv');
  check('Nhân vật: 1/8 nền, Đỉnh 1 lần · Bứt phá 1 lần, khung vàng còn 6 ngày', /1\/8/.test(nv) && /Đỉnh 1 lần/.test(nv) && /Bứt phá 1 lần/.test(nv) && /Khung vàng còn 6 ngày/.test(nv), nv);
  check('Nhân vật: ảnh lớn có khung vàng', !!(await A.$('#gmHero .art.td-vang')));
  check('Thẻ của em: chỉ hiện nền đã mở, một dòng nền sắp mở, Bình minh đang chọn', (await A.$$('#tdNens label')).length === 2 && /🔒 Bứt phá lần nữa để mở nền /.test(nv) && !!(await A.$('#tdNens input[value="binhMinh"]:checked')));
  await A.click('#tdNens input[value=""]');
  await A.waitForTimeout(800);
  check('Chọn "Không dùng nền" → tên em không còn nền', !(await A.$('#theTen .gm-td-nen')));
  await A.click('#tdNens input[value="binhMinh"]');
  await A.waitForTimeout(800);
  check('Chọn lại Bình minh → tên em có nền', !!(await A.$('#theTen .gm-td-nen.nen-binhMinh')));
  check('Nhân vật 390 px không tràn ngang', await noOverflow(A));
  await shot(A, 's5-nhan-vat-nen-ten.png');
  await go(A, '#/thanh-tich/lich', '#clCach'); // Pha 23: trang Chuỗi ngày gộp vào Lịch
  const facts = (await A.textContent('#clChuoi')) + ' | ' + (await A.textContent('#clCach'));
  check('Lịch: thẻ giữ lửa ghi đúng (vượt 2 thì ghi "thẻ thưởng Bứt phá")', /3\/3thẻ giữ lửa.*thêm 1 thẻ thưởng Bứt phá/.test(facts) || (/[0-2]\/2thẻ giữ lửa/.test(facts) && !/thẻ thưởng Bứt phá/.test(facts)), facts);

  // ---------- Nhóm, XP tuần, chế độ tối (màn 6) ----------
  const K = await newPage(browser, 'm', true);
  await login(K, me.id, me.pin);
  await go(K, '#/thanh-tich/nhom', '.gm-nh-mem');
  if (await K.$('.overlay [data-close="ok"]')) await K.click('.overlay [data-close="ok"]');
  check('Nhóm: 3 bạn có khung vàng (em, B, C)', (await K.$$('.gm-nh-mem .ava.td-vang')).length === 3);
  check('TC-22.1 Nhóm: tên trong danh sách không có nền', !(await K.$('.gm-nh-mem .gm-td-nen')));
  await K.click('.gm-nh-mem [aria-label="Xem thẻ của em"]');
  await K.waitForSelector('#theEm #tdNv');
  check('TC-22.1 bấm ảnh của em trong Nhóm: thẻ có nền Bình minh, khung vàng', !!(await K.$('#theTen .gm-td-nen.nen-binhMinh')) && !!(await K.$('#theEm .td-vang')));
  const ink = await K.evaluate(() => { const e = document.querySelector('#theTen .gm-td-nen'); return e ? getComputedStyle(e).color : ''; });
  check('Chế độ tối: chữ trên nền tên vẫn tối (#1b1f2a)', ink === 'rgb(27, 31, 42)', ink);
  await K.keyboard.press('Escape');
  check('Nhóm 390 px tối không tràn ngang', await noOverflow(K));
  await shot(K, 's6-nhom-toi.png', true);
  // đồng hồ giả có thể đã sang tuần mới (tua nhiều lần): cho 3 em làm đề luyện để có XP tuần này
  for (const x of [me, B, C]) await hook(`p16?m=lam&sid=${x.id}&de=${LT}&phut=11`);
  await go(K, '#/bang-xep-hang/xp-tuan', '#xhPham');
  await K.waitForSelector('#xhList');
  check('XP tuần (biệt danh): chỉ dòng của em có khung vàng; tên không có nền', (await K.$$('#xhList .ava.td-vang')).length === 1 && !!(await K.$('#xhList li.me .ava.td-vang')) && !(await K.$('#xhList .gm-td-nen')));
  await K.click('#xhList li.me .gm-the-nut');
  await K.waitForSelector('#theTen .gm-td-nen');
  check('TC-22.1 bấm ảnh ở bảng xếp hạng: thẻ dùng biệt danh, không lộ tên thật', !(await K.textContent('#theTen')).includes(me.hoTen));
  await K.keyboard.press('Escape');
  check('XP tuần 390 px không tràn ngang', await noOverflow(K));
  await shot(K, 's6b-xp-tuan-toi.png', true);

  // ---------- Giáo viên: Kết quả (màn 7), Cài đặt (màn 8), Tổng quan (màn 9) ----------
  const pc = await newPage(browser, 'pc');
  await adminLogin(pc);
  check('Tổng quan: "🏆 7 ngày qua: 3 Đỉnh, 1 Bứt phá"', /7 ngày qua: 3 Đỉnh, 1 Bứt phá/.test(await pc.textContent('#tdOv').catch(() => '')));
  await shot(pc, 's9-gv-tong-quan.png');
  await pc.evaluate((id) => localStorage.setItem('ld_res_filter', JSON.stringify({ examId: id, lop: '', studentId: '' })), KT2);
  await pc.evaluate(() => App.clearCache());
  await pc.goto(BASE + '/admin.html#/ket-qua');
  await pc.reload();
  await pc.waitForSelector('#tdGvCard', { timeout: 15000 });
  const gv = await pc.textContent('#tdGvCard');
  check('Kết quả: "⛰️ Đỉnh (3)" + "🚀 Bứt phá (1)"', /Đỉnh \(3\)/.test(gv) && /Bứt phá \(1\)/.test(gv), gv);
  check('Kết quả: Bứt phá ghi "6 → 9" và "+1 thẻ giữ lửa, nền Bình minh"', /6 → 9/.test(gv) && /\+1 thẻ giữ lửa, nền Bình minh/.test(gv), gv);
  const boC = await pc.$(`#tdGvCard [data-tdbo][aria-label$="${C.hoTen}"]`);
  await boC.click();
  await pc.waitForFunction(() => /Đỉnh \(2\)/.test(document.querySelector('#tdGvCard').textContent));
  check('Bỏ Đỉnh của C → "Đỉnh (2)", dòng gạch ngang + nút "Trả lại"', !!(await pc.$('#tdGvCard tr.gm-td-bo')) && /Trả lại/.test(await pc.textContent('#tdGvCard')));
  await go(pB, '#/', '#tdHome');
  check('Sau khi thầy bỏ: C rời thẻ Vinh danh', !(await pB.textContent('#tdHome')).includes(C.hoTen));
  await shot(pc, 's7-gv-thuong-diem-cao.png', true);
  await pc.click('#tdGvCard [data-tdbo][data-bo=""]');
  await pc.waitForFunction(() => /Đỉnh \(3\)/.test(document.querySelector('#tdGvCard').textContent));
  check('Trả lại → "Đỉnh (3)"', true);
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.waitForSelector('[data-k="DINH_DIEM"]');
  check('Cài đặt: có 4 ô (công tắc, mốc 8.5, top 3, Bứt phá 1)', (await pc.inputValue('[data-k="DINH_DIEM"]')) === '8.5' && (await pc.inputValue('[data-k="DINH_TOP"]')) === '3'
    && (await pc.inputValue('[data-k="BUT_PHA_DIEM"]')) === '1' && !!(await pc.$('select[data-k="CHO_THUONG_DIEM_CAO"]')));
  await pc.evaluate(() => document.querySelector('[data-k="CHO_THUONG_DIEM_CAO"]').closest('.field').scrollIntoView({ block: 'center' }));
  await shot(pc, 's8-gv-cai-dat.png');
  await pc.fill('[data-k="DINH_DIEM"]', '8,75');
  await pc.click('#btnSaveSet');
  await pc.waitForTimeout(800);
  check('Cài đặt: gõ "8,75" (dấu phẩy) lưu được', /Đã lưu/.test(await pc.textContent('body')));
  await pc.fill('[data-k="DINH_DIEM"]', '11');
  await pc.click('#btnSaveSet');
  await pc.waitForTimeout(500);
  check('Cài đặt: mốc 11 bị chặn', /từ 5 đến 10/.test(await pc.textContent('body')));
  await hook('set?k=DINH_DIEM&v=8.5');

  // ---------- Máy tính 1280 px ----------
  const P = await newPage(browser, 'pc');
  await login(P, me.id, me.pin);
  await go(P, '#/', '#tdHome');
  if (await P.$('.overlay [data-close="ok"]')) await P.click('.overlay [data-close="ok"]');
  check('1280 px: trang chủ không tràn ngang', await noOverflow(P));
  await shot(P, 's1b-trang-chu-may-tinh.png');

  // ---------- Thầy tắt công tắc: ẩn hết ----------
  await hook('set?k=CHO_THUONG_DIEM_CAO&v=KHONG');
  await go(A, '#/', '#gmHome');
  check('Tắt CHO_THUONG_DIEM_CAO: không thẻ Vinh danh, không khung vàng', !(await A.$('#tdHome')) && !(await A.$('.td-vang')));
  await go(A, '#/thanh-tich', '#gmHero');
  check('Tắt: thẻ Nhân vật không có mục Nền tên', !(await A.$('#tdNv')));
  await go(A, '#/thanh-tich/nhom', '.gm-nh-mem');
  check('Tắt: nhóm không còn nền tên / khung vàng', !(await A.$('.gm-nh-mem .gm-td-nen, .gm-nh-mem .td-vang')));
  await hook('set?k=CHO_THUONG_DIEM_CAO&v=CO');

  return finish(browser);
})().catch((e) => { console.error(e); process.exit(1); });
