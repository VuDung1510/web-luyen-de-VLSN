// Pha 13 — Nhóm học: kiểm thử giao diện TC-13.20 … TC-13.26 (docs/spec/pha-13-nhom-hoc.md).
// Cần dev-server MỚI (chưa ai làm bài), có học sinh giả:  PORT=8799 HS_MAU=20 node tests/dev-server.js
//   PORT=8799 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha13.e2e.js [thư mục ảnh]
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm TC-13.26 (máy chủ cũ → không có tab Nhóm).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha13');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
let TUA = 0; // đã tua đồng hồ máy chủ giả bao nhiêu
const hook = (q) => { TUA += +(/^tua\?ms=(\d+)/.exec(q) || [0, 0])[1]; return fetch(BASE + '/__' + q).then((r) => r.json()); };
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });

async function newPage(browser, vp, dark) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
  if (dark) opt.colorScheme = 'dark';
  const ctx = await browser.newContext(opt);
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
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
async function freshHome(page) {
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/');
  await page.reload();
  await page.waitForSelector('#homeMain');
  await page.waitForTimeout(500);
}
async function tabNhom(page) {
  await page.evaluate(() => App.clearCache());
  await page.goto(BASE + '/#/thanh-tich/nhom');
  await page.reload(); // cùng địa chỉ: goto không tải lại
  await page.waitForSelector('#nhIntro, #nhCard');
  await page.waitForTimeout(200);
}
async function adminLogin(pc) {
  await pc.goto(BASE + '/admin.html#/');
  await pc.reload();
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
}
async function doExam(page, examId) {
  await page.goto(BASE + '/#/');
  await page.waitForSelector('a[href^="#/lam-bai/"]');
  if (examId) await page.goto(BASE + '/#/lam-bai/' + encodeURIComponent(examId));
  else await page.click('a[href^="#/lam-bai/"]');
  await page.waitForSelector('#btnStart');
  if (await page.$('[data-goal]')) await page.click('[data-goal]');
  await page.click('#btnStart');
  await page.waitForSelector('.timer');
  // 1.14.3: mục tiêu "Bài" chỉ đếm bài được XP (đúng từ 1/3) → làm đúng theo đáp án lấy từ /__dap
  const ma = decodeURIComponent((page.url().match(/#\/lam-bai\/([^/?]+)/) || [])[1] || '');
  const dap = (await hook('dap'))[ma] || {};
  for (const q of await page.$$('.q')) {
    const k = dap[await q.getAttribute('data-stt')] || { dapAn: '' };
    if (k.loai === 'DS') {
      const key = String(k.dapAn).toUpperCase().replace(/Đ/g, 'D').replace(/[^DS]/g, '');
      for (let i = 0; i < 4; i++) { const b = await q.$(`[data-tf="${i}:${key[i] || 'D'}"]`); if (b) await b.click(); }
      continue;
    }
    const opt = await q.$(`[data-opt="${String(k.dapAn).toUpperCase().trim() || 'A'}"]`); if (opt) { await opt.click(); continue; }
    const inp = await q.$('input'); if (inp) await inp.fill(String(k.dapAn).split('|')[0].trim() || '1');
  }
  await hook('tua?ms=' + 8 * 60000);
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(500);
}
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 13 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 13 E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();
  // Đồng hồ máy chủ giả tới 07:00 (giờ VN) kế tiếp: chạy buổi tối mà tua thêm vài giờ thì qua nửa đêm, lệch ngày.
  if (!process.env.SERVER_COMPAT) await hook('tua?ms=' + (86400e3 - Date.now() % 86400e3));
  const page = await newPage(browser);

  if (COMPAT) { // ---------- TC-13.26 ----------
    await login(page, 'HS0001', '0101');
    await page.goto(BASE + '/#/thanh-tich/nhom');
    await page.waitForTimeout(1200);
    check('TC-13.26 máy chủ cũ: không có tab Nhóm, #/thanh-tich/nhom không mở thẻ Nhóm', !(await page.$('#nhIntro, #nhCard')) && !(await page.$('.topbar #navGroup:not(.hidden)')));
    check('TC-13.26 trang chủ không có ô cổ vũ', !(await page.$('.gm-nh-note')));
    return finish(browser);
  }

  const hs = (await hook('hs')).filter((x) => x.lop === '12A1' && x.pin !== '?');
  if (hs.length < 4) throw new Error('Cần HS_MAU ≥ 7 (4 em lớp 12A1)');
  const [B, C, D, E] = hs;
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('xp?sid=HS0001&xp=640&nhanVat=tinhTu');

  // ---------- TC-13.20 (trước): chiều cao ô nhân vật khi chưa có nhóm ----------
  await login(page, 'HS0001', '0101');
  await freshHome(page);
  const h0 = await page.$eval('#gmHome', (e) => e.getBoundingClientRect().height);

  // ---------- TC-13.21: tạo nhóm, mã mời, bạn vào bằng mã ----------
  await tabNhom(page);
  check('TC-13.21 menu có mục Nhóm, đang chọn', !!(await page.$('#navGroup.active:not(.hidden)')));
  check('TC-13.21 chưa có nhóm: giới thiệu + 2 nút', !!(await page.$('#nhTaoBtn')) && !!(await page.$('#nhVaoBtn')));
  await shot(page, '01-chua-co-nhom.png', true);
  await page.click('#nhTaoBtn');
  await page.waitForSelector('#nhTaoCard');
  check('Pha 20: tạo nhóm chỉ hiện 6 tên gợi ý, chọn sẵn một tên', (await page.$$('[data-nhten]')).length === 6 && (await page.$$('[data-nhten].on')).length === 1);
  await page.click('#nhTenKhac');
  check('TC-13.21 lưới 30 tên Vật lý, nút cao ≥ 44 px', (await page.$$('[data-nhten]')).length === 30 && (await page.$eval('[data-nhten]', (b) => b.getBoundingClientRect().height)) >= 44);
  await page.click('[data-nhten="Lực hấp dẫn"]');
  check('TC-13.21 chọn tên → nút ghi tên', /Tạo nhóm "Lực hấp dẫn"/.test(await page.textContent('#nhTaoOk')));
  await shot(page, '02-chon-ten.png', true);
  await page.click('#nhTaoOk');
  await page.waitForSelector('#nhCard');
  const ma = (await page.textContent('#nhMa')).trim();
  check('TC-13.21 mã mời 6 ký tự', /^[A-Z2-9]{6}$/.test(ma), ma);
  check('TC-13.21 nhóm 1 bạn: chờ bạn vào, chưa có lửa/mục tiêu', /chờ bạn vào/.test(await page.textContent('#nhCard')) && !(await page.$('#nhGoal')) && !(await page.$('.gm-nh-tile')));
  await page.click('#nhChep');
  await page.waitForTimeout(300);
  check('TC-13.21 Chép mã → clipboard', (await page.evaluate(() => navigator.clipboard.readText())) === ma);
  await shot(page, '03-nhom-moi-ma-moi.png', true);

  const pB = await newPage(browser);
  await login(pB, B.id, B.pin);
  await tabNhom(pB);
  await pB.click('#nhVaoBtn');
  await pB.fill('#nhMa', 'ZZZZZZ');
  await pB.click('#nhVaoOk');
  await pB.waitForSelector('.toast');
  check('TC-13.21 sai mã → báo lỗi', /Không có nhóm nào/.test(await pB.textContent('.toast')));
  await pB.fill('#nhMa', ma.toLowerCase());
  await pB.click('#nhVaoOk');
  await pB.waitForSelector('#nhCard');
  check('TC-13.21 bạn B vào bằng mã (chữ thường vẫn được) → thấy 2 bạn', (await pB.$$('#nhMem li')).length === 2);
  await tabNhom(page);
  check('TC-13.21 em A tải lại thấy B', (await page.$$('#nhMem li')).length === 2 && /\(em\)/.test(await page.textContent('#nhMem')));
  // thêm C, D cho đủ 4 bạn (nhóm chưa bắt đầu tuần → mức mặc định theo 4 bạn)
  for (const X of ['HS0001', B.id, C.id, D.id]) await hook(`tn?sid=${X}&ngay=0&bai=0&sua=0`);
  for (const X of [C, D]) {
    const p = await newPage(browser);
    await login(p, X.id, X.pin);
    await tabNhom(p);
    await p.click('#nhVaoBtn'); await p.fill('#nhMa', ma); await p.click('#nhVaoOk');
    await p.waitForSelector('#nhCard');
    await p.context().close();
  }
  for (const X of ['HS0001', B.id, C.id, D.id]) await hook(`tn?sid=${X}&ngay=0&bai=0&sua=0`);
  await hook(`ch?sid=${B.id}&so=3&max=3&hoc=0,-1,-2`); // B đã học hôm nay
  await hook(`ch?sid=${C.id}&so=0`); await hook(`ch?sid=${D.id}&so=0`); // học sinh giả đã nộp bài lúc dựng máy: xóa lịch để đếm rõ

  // thầy chốt 11/12: tuần nhóm được lập thì mức tính theo số ngày còn lại (theo ngày giờ VN của máy chủ thử)
  const dowVN = (new Date(Date.now() + TUA + 7 * 3600e3).getUTCDay() + 6) % 7; // thứ Hai = 0
  const MUC = (m) => (7 - dowVN >= 7 ? m : Math.max(1, Math.ceil(m * (7 - dowVN) / 7)));
  // ---------- TC-13.22: thẻ Nhóm ----------
  await tabNhom(page);
  const tiles = await page.$$eval('#nhCard .gm-nh-tile', (t) => t.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
  check(`TC-13.22 3 ô: lửa nhóm · 1/4 đã học, cần 2 · mục tiêu tuần 0/${MUC(12)}`, tiles.length === 3 && /ngày lửa nhóm/.test(tiles[0]) && /1\/4 đã học · cần 2/.test(tiles[1]) && new RegExp(`0/${MUC(12)} mục tiêu tuần`).test(tiles[2]), tiles.join(' | '));
  check('TC-13.22 4 bạn, B "✓ Đã học"', (await page.$$('#nhMem li')).length === 4 && (await page.$$('#nhMem .gm-nh-ok.co')).length === 1);
  const goalTxt = await page.textContent('#nhGoal');
  check(`TC-13.22 mục tiêu tuần mặc định ${MUC(12)} ngày học`, new RegExp(`Mục tiêu tuần: ${MUC(12)} ngày học`).test(goalTxt), goalTxt);
  check('thầy chốt 11/12: gợi ý "Câu Sổ tay … lên điểm nhất"; tuần đầu ghi rõ tính theo ngày còn lại', /Câu Sổ tay: cùng sửa câu sai/.test(goalTxt) && (dowVN === 0 || /Tuần đầu của nhóm: mức tính theo \d ngày còn lại/.test(goalTxt)), goalTxt);
  check('TC-13.22 Gần đây không có dòng "đã học hôm nay" (thầy chốt 11/12: ô bạn đã cho biết)', !(await page.$('#nhFeed')) || !/đã học hôm nay/.test(await page.textContent('#nhFeed')));
  const memTxt = await page.$$eval('#nhMem li', (l) => l.map((x) => x.innerText.replace(/\s+/g, ' ')));
  check('TC-13.22 dòng bạn chỉ có tên, cấp, đã học/chưa, cổ vũ — không điểm, XP, chuỗi', memTxt.every((t) => !/XP|điểm|🔥|\d+[,.]\d/.test(t.replace(/Cấp \d+/, ''))), memTxt.join(' | '));
  await shot(page, '04-nhom-cua-em.png', true);

  // mục tiêu: chọn BAI khi tiến độ 0
  await page.click('[data-nhmt="BAI"]');
  await page.waitForFunction((m) => new RegExp(`Mục tiêu tuần: ${m} bài`).test((document.querySelector('#nhGoal') || {}).textContent || ''), MUC(16));
  check(`TC-13.22 chọn mục tiêu "Bài" → ${MUC(16)} bài (4 × 4, tuần đầu theo ngày còn lại)`, true);
  check('soát G-11: chọn loại xong focus vẫn ở nút "Bài"', await page.evaluate(() => document.activeElement && document.activeElement.dataset.nhmt === 'BAI'));

  // ---------- TC-13.23: cổ vũ ----------
  await page.click(`[data-nhcv="${C.id}"]`);
  await page.waitForSelector('#nhCvDlg');
  await page.waitForTimeout(700); // chờ hiệu ứng mở bảng
  const btns = await page.$$('#nhCvDlg [data-cvloai]');
  check('TC-13.23 bảng cổ vũ 4 nút ≥ 44 px', btns.length === 4 && (await btns[0].evaluate((b) => b.getBoundingClientRect().height)) >= 44);
  await shot(page, '05-bang-co-vu.png');
  await page.keyboard.press('Escape');
  check('TC-13.23 Esc đóng bảng', !(await page.$('#nhCvDlg')));
  // soát G-4: đóng bảng bằng nút Quay lại (đổi địa chỉ) → phím Tab vẫn chạy
  await page.click(`[data-nhcv="${C.id}"]`);
  await page.waitForSelector('#nhCvDlg');
  await page.evaluate(() => { location.hash = '#/thanh-tich'; });
  await page.waitForSelector('#nhCvDlg', { state: 'detached' });
  await page.waitForTimeout(400);
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  check('soát G-4: đóng bảng cổ vũ bằng Quay lại, Tab vẫn chuyển ô', await page.evaluate(() => document.activeElement && document.activeElement !== document.body));
  await tabNhom(page);
  await page.click(`[data-nhcv="${C.id}"]`);
  await page.click('#nhCvDlg [data-cvloai="COLEN"]');
  await page.waitForSelector(`#nhMem .gm-nh-cv.done`);
  check('TC-13.23 gửi → "✓ Đã cổ vũ", còn 2 lượt', /còn 2 lượt/.test(await page.textContent('#nhBan')));
  check('soát G-11: gửi xong focus ở nút Cổ vũ kế tiếp, không rơi về đầu trang', await page.evaluate(() => !!document.activeElement.closest('#nhBan')));
  check('Gần đây có dòng cổ vũ', /cổ vũ/.test(await page.textContent('#nhFeed')));
  await page.click(`[data-nhcv="${B.id}"]`); await page.click('#nhCvDlg [data-cvloai="GIULUA"]'); await page.waitForSelector('#nhCvDlg', { state: 'detached' }); await page.waitForTimeout(300);
  await page.click(`[data-nhcv="${D.id}"]`); await page.click('#nhCvDlg [data-cvloai="LAMDE"]'); await page.waitForSelector('#nhCvDlg', { state: 'detached' }); await page.waitForTimeout(300);
  check('TC-13.23 hết lượt → không còn nút Cổ vũ, ghi "còn 0 lượt"', !(await page.$('[data-nhcv]')) && /còn 0 lượt/.test(await page.textContent('#nhBan')));
  // B cũng cổ vũ C → C thấy gộp tên
  await tabNhom(pB);
  await pB.click(`[data-nhcv="${C.id}"]`); await pB.click('#nhCvDlg [data-cvloai="HOCCUNG"]'); await pB.waitForSelector('#nhCvDlg', { state: 'detached' });

  // ---------- TC-13.20: trang chủ của C: ô cổ vũ; chiều cao; × ----------
  const pC = await newPage(browser);
  await login(pC, C.id, C.pin);
  await freshHome(pC);
  const note = await pC.$('#stNote.gm-nh-note');
  check('TC-13.20 C thấy ô cổ vũ trên trang chủ', !!note);
  const nt = note ? await note.textContent() : '';
  check('TC-13.20 ô cổ vũ gộp tên 2 bạn + "nhóm k/n bạn đã học"', / và /.test(nt) && /cổ vũ em/.test(nt) && /nhóm 1\/4 bạn đã học/.test(nt), nt);
  await shot(pC, '06-trang-chu-co-vu.png');
  await pC.click('#stNote [data-stx="covu"]');
  check('TC-13.20 bấm × → ô mất', !(await pC.$('#stNote')));
  await pC.waitForTimeout(600);
  await freshHome(pC);
  check('TC-13.20 tải lại: không hiện lại', !(await pC.$('#stNote.gm-nh-note')));
  await freshHome(page);
  const h1 = await page.$eval('#gmHome', (e) => e.getBoundingClientRect().height);
  check('TC-13.20 ô nhân vật không cao thêm khi có nhóm (Cách A)', Math.abs(h1 - h0) < 1, `${h0} → ${h1}`);
  const btnBottom = await page.$eval('a[href^="#/lam-bai/"]', (b) => b.getBoundingClientRect().bottom);
  check('TC-13.20 có nhóm (không có ô thông báo): nút làm bài trong màn hình đầu (≤ 844 px)', btnBottom <= 844, String(Math.round(btnBottom)));

  // ---------- TC-13.24: trang kết quả ----------
  await doExam(page);
  let nr = await page.$('#nhRes');
  check('TC-13.24 kết quả có dòng nhóm', !!nr);
  const nrt = nr ? await nr.textContent() : '';
  check(`TC-13.24 dòng nhóm: 2/4 bạn đã học hôm nay, đủ giữ lửa, mục tiêu 1/${MUC(16)} bài`, /2\/4 bạn đã học hôm nay/.test(nrt) && /Đủ giữ lửa nhóm/.test(nrt) && new RegExp(`1/${MUC(16)} bài`).test(nrt), nrt);
  check('TC-13.24 dòng nhóm nằm sau dòng chuỗi', await page.evaluate(() => { const a = document.getElementById('stRes'), b = document.getElementById('nhRes'); return !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); }));
  await (await page.$('#gmXp')).screenshot({ path: path.join(SHOTS, '07-ket-qua-dong-nhom.png') });
  { // B + C + D = mức − 2 (A đã có 1 bài) → bài kế của A chạm mức
    const n = MUC(16) - 2, b = Math.ceil(n / 3), c = Math.ceil((n - b) / 2);
    await hook(`tn?sid=${B.id}&bai=${b}`); await hook(`tn?sid=${C.id}&bai=${c}`); await hook(`tn?sid=${D.id}&bai=${n - b - c}`);
  }
  await doExam(page);
  nr = await page.$('#nhRes');
  const nrt2 = nr ? await nr.textContent() : '';
  check('TC-13.24 bài làm nhóm đạt mục tiêu → dòng 🎯 +30 XP', /đạt mục tiêu tuần/.test(nrt2) && /\+30 XP/.test(nrt2), nrt2);
  check('TC-13.24 bảng XP có dòng "Nhóm đạt mục tiêu tuần"', /Nhóm đạt mục tiêu tuần/.test(await page.textContent('#gmXp .gm-rows')));
  await (await page.$('#gmXp')).screenshot({ path: path.join(SHOTS, '08-ket-qua-dat-muc-tieu.png') });
  // khách hàng Pha 13: đã nhận +30 trước đó → bài sau ghi rõ "Nhóm đã đạt — em đã nhận +30 XP"
  // DEMAU đã hết 2 lượt XP → bài thứ 3 làm đề bản 2 (bài được XP mới tính "Bài"), xong xóa đề này
  const de2 = await hook('de2');
  const de2Id = de2 && de2.data && de2.data.id;
  await doExam(page, de2Id);
  const nrt3 = await page.textContent('#nhRes').catch(() => '');
  check('khách hàng: bài sau khi đã nhận → "✓ Nhóm đã đạt — em đã nhận +30 XP"', /Nhóm đã đạt — em đã nhận \+30 XP/.test(nrt3), nrt3);
  await (await page.$('#gmXp')).screenshot({ path: path.join(SHOTS, '08b-ket-qua-da-nhan.png') });
  if (de2Id) await hook('de2?xoa=' + encodeURIComponent(de2Id));
  // D có góp → mở trang chủ thì nhận thưởng, ô 🎯
  const pD = await newPage(browser);
  await login(pD, D.id, D.pin);
  await freshHome(pD);
  check('TC-13.24 D: ô cổ vũ đứng trước (ưu tiên), bấm × rồi mới tới ô mục tiêu', /cổ vũ em/.test(await pD.textContent('#stNote')));
  await pD.click('#stNote .x');
  await pD.waitForTimeout(600);
  await freshHome(pD);
  const nd = await pD.$('#stNote.gm-nh-note');
  check('TC-13.24 D mở trang chủ: ô "Nhóm … đạt mục tiêu tuần! +30 XP"', !!nd && /đạt mục tiêu tuần/.test(await nd.textContent()) && /\+30 XP/.test(await nd.textContent()));
  await shot(pD, '09-trang-chu-dat-muc-tieu.png');
  await pD.click('#stNote .x');
  await freshHome(pD);
  check('TC-13.24 × → không hiện lại', !(await pD.$('#stNote.gm-nh-note')));
  await freshHome(pD);

  // ---------- chế độ tối + máy tính ----------
  const dk = await newPage(browser, 'm', true);
  await login(dk, B.id, B.pin);
  await tabNhom(dk);
  await shot(dk, '10-nhom-toi.png', true);
  const pcS = await newPage(browser, 'pc');
  await login(pcS, 'HS0001', '0101');
  await tabNhom(pcS);
  await shot(pcS, '11-nhom-may-tinh.png', true);

  // ---------- TC-13.25: giáo viên ----------
  const pc = await newPage(browser, 'pc');
  await adminLogin(pc);
  await pc.goto(BASE + '/admin.html#/hoc-sinh');
  await pc.waitForSelector('.gm-nh-seg');
  await pc.click('.gm-nh-seg a[href="#/hoc-sinh/nhom"]');
  await pc.waitForSelector('#nhaBody .gm-nh-grp');
  await pc.selectOption('#nhaLop', '12A1');
  await pc.waitForSelector('[data-gid]');
  check('TC-13.25 Nhóm học: thấy nhóm Lực hấp dẫn 4 bạn', /Lực hấp dẫn/.test(await pc.textContent('#nhaBody')) && /4 bạn/.test(await pc.textContent('#nhaBody')));
  const chuaTruoc = (await pc.$$('#nhaChua .gm-nh-chip')).length;
  await shot(pc, '12-gv-nhom-hoc.png', true);
  await pc.click('#nhaXep');
  await pc.click('[data-close="ok"]');
  await pc.waitForFunction(() => /Mọi em trong lớp đã có nhóm/.test((document.getElementById('nhaChua') || {}).textContent || ''));
  check('TC-13.25 xếp tự động: hết em chưa có nhóm, mỗi nhóm 2–4 bạn', await pc.$$eval('[data-gid]', (gs) => gs.every((g) => { const n = g.querySelectorAll('.gm-nh-chip').length; return n >= 2 && n <= 4; })), String(chuaTruoc));
  await shot(pc, '13-gv-xep-nhom.png', true);
  await pc.click('[data-gid] [data-nhsua]');
  await pc.waitForSelector('#nhaTen');
  check('TC-13.25 hộp sửa: tên, chọn Giữ/Chuyển/Bỏ, thêm em, Đổi mã, Xóa', (await pc.$$('[data-nhban]')).length >= 2 && !!(await pc.$('#nhaDoiMa')) && !!(await pc.$('#nhaXoa')));
  await shot(pc, '14-gv-sua-nhom.png');
  // chuyển em đầu tiên sang nhóm khác
  const opt = await pc.$eval('[data-nhban]', (s) => (Array.from(s.options).find((o) => /Chuyển sang/.test(o.textContent)) || {}).value || '');
  if (opt) {
    await pc.selectOption('[data-nhban] >> nth=0', opt);
    await pc.click('#nhaLuu');
    await pc.waitForFunction(() => Array.from(document.querySelectorAll('.toast')).some((t) => /Đã lưu nhóm|quá/.test(t.textContent)));
    check('TC-13.25 chuyển em sang nhóm khác → lưu được', true);
  }
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.waitForSelector('[data-k="CHO_NHOM"]');
  check('TC-13.25 Cài đặt có 3 mục Nhóm học', !!(await pc.$('[data-k="NHOM_TU_LAP"]')) && !!(await pc.$('[data-k="NHOM_XP_TUAN"]')));
  await (await pc.$('[data-k="CHO_NHOM"]')).scrollIntoViewIfNeeded();
  await shot(pc, '15-gv-cai-dat.png');
  // tắt CHO_NHOM → học sinh không thấy tab
  await hook('set?k=CHO_NHOM&v=KHONG');
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/thanh-tich');
  await page.reload();
  await page.waitForSelector('.gm-hero');
  check('TC-13.11 CHO_NHOM tắt → không có tab Nhóm', !(await page.$('.topbar #navGroup:not(.hidden)')));
  await hook('set?k=CHO_NHOM&v=CO');

  return finish(browser);
})().catch((e) => { console.log(results.join("\n")); console.error(errors.join("\n")); console.error(e); process.exit(1); });
