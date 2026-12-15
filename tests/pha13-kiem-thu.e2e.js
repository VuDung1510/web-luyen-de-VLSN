// Kiểm thử độc lập Pha 13 (vai Kiểm thử) — giao diện nhóm học: điện thoại 390 px, máy tính 1280 px, chế độ tối;
// riêng tư trên màn hình (không lộ XP, họ tên, PIN của bạn), ô có viền nổi, "Gần đây" ≤ 5 dòng, hỏi lại trước khi rời,
// công tắc "Cho em tự lập nhóm" / "Nhóm học", trang chủ và trang kết quả khi chưa có nhóm, máy chủ cũ.
// Cần dev-server MỚI:  PORT=8901 HS_MAU=20 node tests/dev-server.js
//   PORT=8901 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha13-kiem-thu.e2e.js [thư mục ảnh]
// Máy chủ cũ: SERVER_COMPAT=1.8.0 cho cả dev-server và script này.
// PIN là PIN giả của dev-server (HS0001: 0101; HS_MAU: ngày + tháng sinh giả), không phải dữ liệu thật.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8901);
const SHOTS = process.argv[2] || path.join(__dirname, '..', 'docs', 'bao-cao', 'anh', 'pha-13', 'kiem-thu');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (info ? ' — ' + info : '')); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full, type: 'jpeg', quality: 80 });
const VP = { mb: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } };

async function newPage(browser, vp, dark) {
  const ctx = await browser.newContext({ viewport: VP[vp || 'mb'], deviceScaleFactor: vp === 'pc' ? 1 : 2, colorScheme: dark ? 'dark' : 'light' });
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
  await page.waitForSelector('text=Đề đang mở');
  await page.waitForTimeout(300);
}
async function freshHome(page) {
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/');
  await page.reload();
  await page.waitForSelector('text=Đề đang mở');
  await page.waitForTimeout(500);
}
async function tabNhom(page) {
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/thanh-tich/nhom');
  await page.reload();
  await page.waitForSelector('#nhIntro, #nhCard');
  await page.waitForTimeout(250);
}
async function doExam(page) {
  await page.goto(BASE + '/#/');
  await page.waitForSelector('.exam-card a.btn-primary');
  await page.click('.exam-card a.btn-primary');
  await page.waitForSelector('#btnStart');
  if (await page.$('[data-goal]')) await page.click('[data-goal]');
  await page.click('#btnStart');
  await page.waitForSelector('.timer');
  for (const q of await page.$$('.q')) {
    const opt = await q.$('[data-opt="A"]'); if (opt) { await opt.click(); continue; }
    const tf = await q.$$('[data-tf$=":D"]'); if (tf.length) { for (const b of tf) await b.click(); continue; }
    const inp = await q.$('input'); if (inp) await inp.fill('1');
  }
  await hook('tua?ms=' + 8 * 60000);
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(500);
}
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
/** Tỉ lệ tương phản chữ / nền (nền: phần tử gần nhất có màu nền không trong suốt). */
const contrastOf = (p, sel) => p.$eval(sel, (el) => {
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = (c) => { const a = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const fg = rgb(getComputedStyle(el).color);
  let e = el, bg = null;
  while (e) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) { bg = c; break; } e = e.parentElement; }
  bg = bg || [255, 255, 255];
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
});
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 13 KIỂM THỬ E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 13 KIỂM THỬ E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();

  if (COMPAT) { // ---------- máy chủ cũ 1.8.0 ----------
    for (const [vp, dark] of [['mb', false], ['pc', true]]) {
      const p = await newPage(browser, vp, dark);
      await login(p, 'HS0001', '0101');
      check(`cũ ${vp}: trang chủ không có ô nhóm/cổ vũ`, !(await p.$('.gm-nh-note')) && !(await p.$('#stNote.gm-nh-note')));
      await p.goto(BASE + '/#/thanh-tich');
      await p.waitForTimeout(1200);
      check(`cũ ${vp}: Thành tích không có tab Nhóm`, !(await p.$('a[href="#/thanh-tich/nhom"]')));
      await p.goto(BASE + '/#/thanh-tich/nhom');
      await p.waitForTimeout(1200);
      check(`cũ ${vp}: gõ thẳng #/thanh-tich/nhom không mở thẻ Nhóm, không lỗi`, !(await p.$('#nhCard, #nhIntro')));
      check(`cũ ${vp}: không tràn ngang`, await noOverflow(p));
      await shot(p, `cu-${vp}${dark ? '-toi' : ''}-thanh-tich.jpg`, true);
      await doExam(p);
      check(`cũ ${vp}: trang kết quả không có dòng nhóm`, !(await p.$('#nhRes')));
      await p.context().close();
    }
    return finish(browser);
  }

  const hs = await hook('hs');
  const A1 = hs.filter((x) => x.lop === '12A1' && x.pin !== '?');
  const A2 = hs.filter((x) => x.lop === '12A2' && x.pin !== '?');
  if (A1.length < 6 || !A2.length) throw new Error('Cần HS_MAU=20');
  const [B, C, D, E, F] = A1;
  const ten = (h) => h.hoTen.split(/\s+/).pop();
  await hook('set?k=CHO_THANH_TICH&v=CO');

  // ---------- 1. Chưa có nhóm: 390 tối; tắt "tự lập" ----------
  const pA = await newPage(browser, 'mb', true);
  await login(pA, 'HS0001', '0101');
  await tabNhom(pA);
  check('390 tối: chưa có nhóm → giới thiệu + Tạo nhóm / Vào bằng mã', !!(await pA.$('#nhTaoBtn')) && !!(await pA.$('#nhVaoBtn')));
  check('390 tối: thẻ Nhóm không tràn ngang', await noOverflow(pA));
  await shot(pA, '01-mb-toi-chua-co-nhom.jpg', true);
  await hook('set?k=NHOM_TU_LAP&v=KHONG');
  await tabNhom(pA);
  check('NHOM_TU_LAP tắt: "Thầy sẽ xếp nhóm cho em", không có nút tạo/vào', /Thầy sẽ xếp nhóm cho em/.test(await pA.textContent('#nhIntro')) && !(await pA.$('#nhTaoBtn')) && !(await pA.$('#nhVaoBtn')));
  await shot(pA, '02-mb-toi-thay-xep.jpg', true);
  await hook('set?k=NHOM_TU_LAP&v=CO');

  // ---------- 2. Chưa có nhóm: trang chủ, kết quả không có gì về nhóm ----------
  const pF = await newPage(browser, 'mb');
  await login(pF, F.id, F.pin);
  await freshHome(pF);
  check('chưa có nhóm: trang chủ không có ô nhóm', !(await pF.$('.gm-nh-note')));
  await doExam(pF);
  check('chưa có nhóm: trang kết quả không có dòng nhóm', !(await pF.$('#nhRes')));

  // ---------- 3. Bạn lớp khác nhập mã ----------
  await tabNhom(pA);
  await pA.click('#nhTaoBtn'); await pA.waitForSelector('#nhTaoCard');
  await pA.click('[data-nhten="Photon"]'); await pA.click('#nhTaoOk');
  await pA.waitForSelector('#nhCard');
  const ma = (await pA.textContent('#nhMa')).trim();
  const pK = await newPage(browser, 'mb');
  await login(pK, A2[0].id, A2[0].pin, '12A2');
  await tabNhom(pK);
  await pK.click('#nhVaoBtn'); await pK.fill('#nhMa', ma); await pK.click('#nhVaoOk');
  await pK.waitForSelector('.toast');
  check('bạn lớp 12A2 nhập mã nhóm 12A1 → "lớp khác"', /lớp khác/.test(await pK.textContent('.toast')));
  await pK.context().close();

  // ---------- 4. Nhóm 4 bạn, dữ liệu riêng của B rất "lộ" ----------
  for (const X of [B, C, D]) {
    const p = await newPage(browser, 'mb');
    await login(p, X.id, X.pin);
    await tabNhom(p);
    await p.click('#nhVaoBtn'); await p.fill('#nhMa', ma); await p.click('#nhVaoOk');
    await p.waitForSelector('#nhCard');
    await p.context().close();
  }
  await hook(`xp?sid=${B.id}&xp=98765&nhanVat=meo`);
  await hook(`ch?sid=${B.id}&so=57&max=61&hoc=0,-1`);
  await hook(`ch?sid=${C.id}&so=0`); await hook(`ch?sid=${D.id}&so=0`); await hook('ch?sid=HS0001&so=0');

  const pM = await newPage(browser, 'mb');
  await login(pM, 'HS0001', '0101');
  await tabNhom(pM);
  const html = await pM.content();
  const txt = await pM.evaluate(() => ['#nhCard', '#nhBan', '#nhMem', '#nhGoal', '#nhFeed'].map((q) => { const e = document.querySelector(q); return e ? e.innerText : ''; }).join('\n'));
  check('RIÊNG TƯ 390: không có XP của B (98765 / 98.765)', !/98[.,]?765/.test(html));
  check('RIÊNG TƯ 390: không có chuỗi cá nhân của B (57 / 61 ngày)', !/\b57\b|\b61\b/.test(txt), txt.match(/\b(57|61)\b/g));
  const lo = [B, C, D].filter((X) => html.includes(X.hoTen)).map((X) => { const i = html.indexOf(X.hoTen); return html.slice(Math.max(0, i - 120), i + 40); });
  check('RIÊNG TƯ 390: chỉ tên gọi, không có họ tên đầy đủ của bạn', !lo.length && [B, C, D].every((X) => txt.includes(ten(X))), lo.join(' ¦ '));
  check('RIÊNG TƯ 390: không có PIN của bạn trong trang', [B, C, D].every((X) => !html.includes('>' + X.pin + '<') && !html.includes('"' + X.pin + '"')));
  check('RIÊNG TƯ 390: không có chữ "XP", "điểm" trong thẻ Nhóm (trừ dòng thưởng +30 XP)', !/điểm/i.test(txt) && !/\d+\s*XP/.test(txt.replace(/\+\s*30\s*XP/g, '')), txt.slice(0, 200));
  const tiles = await pM.$$('#nhCard .gm-nh-tile');
  check('390: 3 ô thống kê', tiles.length === 3);
  const vien = await pM.$$eval('#nhCard .gm-nh-tile', (ts) => ts.map((t) => { const s = getComputedStyle(t); return (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none') || (s.boxShadow && s.boxShadow !== 'none'); }));
  check('giao diện gọn: mỗi ô có viền nổi (viền hoặc bóng)', vien.length === 3 && vien.every(Boolean), JSON.stringify(vien));
  check('390: ô thống kê không tràn, cùng một hàng hoặc xếp gọn', await noOverflow(pM));
  const t1 = (await tiles[1].innerText()).replace(/\s+/g, ' ');
  check('390: 1/4 đã học · cần 2', /1\/4 ?đã học/.test(t1) && /cần 2/.test(t1), t1);
  await shot(pM, '03-mb-nhom-4-ban.jpg', true);

  // ---------- 5. Hỏi lại trước khi rời; Hủy thì vẫn ở nhóm ----------
  await pM.click('#nhRoi');
  await pM.waitForSelector('.modal [data-close="ok"]');
  const hoi = await pM.textContent('.modal');
  check('Rời nhóm: hỏi lại, nhắc "mỗi tuần chỉ đổi 1 lần"', /Rời nhóm\?/.test(hoi) && /1 lần/.test(hoi));
  await shot(pM, '04-mb-hoi-lai-roi-nhom.jpg');
  await pM.click('.modal [data-close=""]');
  await pM.waitForTimeout(300);
  check('bấm Hủy → vẫn ở nhóm', !!(await pM.$('#nhCard')) && (await pM.$$('#nhMem li')).length === 4);

  // D rời rồi vào lại → "Tuần này em đã đổi nhóm", không còn nút Rời
  const pD = await newPage(browser, 'mb');
  await login(pD, D.id, D.pin);
  await tabNhom(pD);
  await pD.click('#nhRoi'); await pD.click('.modal [data-close="ok"]');
  await pD.waitForSelector('#nhIntro');
  check('D rời → về màn "chưa có nhóm"', !!(await pD.$('#nhTaoBtn')));
  await pD.click('#nhVaoBtn'); await pD.fill('#nhMa', ma); await pD.click('#nhVaoOk');
  await pD.waitForSelector('#nhCard');
  const dTxt = (await pD.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
  check('D vào lại → "Tuần này em đã đổi nhóm", không có nút Rời', !(await pD.$('#nhRoi')) && /Tuần này em đã đổi nhóm/.test(dTxt), dTxt.slice(-200));

  // ---------- 6. Cổ vũ: nút ≥ 44 px ở 390; Gần đây ≤ 5 dòng ----------
  await tabNhom(pM);
  for (const [X, loai] of [[B, 'COLEN'], [C, 'GIULUA'], [D, 'LAMDE']]) {
    await pM.click(`[data-nhcv="${X.id}"]`);
    await pM.waitForSelector('#nhCvDlg');
    await pM.waitForTimeout(300);
    if (X === B) {
      const hs44 = await pM.$$eval('#nhCvDlg [data-cvloai]', (bs) => bs.map((b) => b.getBoundingClientRect().height));
      check('390: bảng cổ vũ 4 nút, mỗi nút ≥ 44 px, không có ô gõ chữ', hs44.length === 4 && hs44.every((h) => h >= 44) && !(await pM.$('#nhCvDlg input, #nhCvDlg textarea')), hs44.join(','));
      await shot(pM, '05-mb-bang-co-vu.jpg');
    }
    await pM.click(`#nhCvDlg [data-cvloai="${loai}"]`);
    await pM.waitForSelector('#nhCvDlg', { state: 'detached' });
    await pM.waitForTimeout(250);
  }
  for (const X of [B, C, D]) {
    const p = await newPage(browser, 'mb');
    await login(p, X.id, X.pin);
    await tabNhom(p);
    const den = await p.$(`[data-nhcv="HS0001"]`);
    if (den) { await den.click(); await p.waitForSelector('#nhCvDlg'); await p.click('#nhCvDlg [data-cvloai="HOCCUNG"]'); await p.waitForSelector('#nhCvDlg', { state: 'detached' }); }
    await p.context().close();
  }
  await tabNhom(pM);
  const feed = await pM.$$eval('#nhFeed li', (l) => l.map((x) => x.innerText.replace(/\s+/g, ' ')));
  check('Gần đây: tối đa 5 dòng (6 lượt cổ vũ trong nhóm)', feed.length === 5, String(feed.length));
  check('Gần đây: không có "đã học hôm nay", không có điểm/XP', feed.every((t) => !/đã học hôm nay|XP|điểm/.test(t)), feed.join(' | '));
  check('hết 3 lượt: không còn nút Cổ vũ', !(await pM.$('[data-nhcv]')));
  await shot(pM, '06-mb-gan-day-5-dong.jpg', true);

  // ---------- 7. Trang chủ của em A (3 bạn cổ vũ): gộp tên, ô thông báo một ô, nút làm bài ----------
  await freshHome(pM);
  const note = await pM.$('#stNote.gm-nh-note');
  const nt = note ? await note.innerText() : '';
  check('trang chủ A: một ô cổ vũ gộp tên 3 bạn', !!note && [B, C, D].every((X) => nt.includes(ten(X))) && (await pM.$$('#stNote')).length === 1, nt);
  check('trang chủ A: ô cổ vũ không có họ tên đầy đủ', [B, C, D].every((X) => !nt.includes(X.hoTen)));
  const btnB = await pM.$eval('.exam-card a.btn-primary', (b) => b.getBoundingClientRect().bottom);
  check('trang chủ A (có ô cổ vũ): nút làm bài trong một lần cuộn (≤ 2 × 844 px)', btnB <= 1688, String(Math.round(btnB)));
  await shot(pM, '07-mb-trang-chu-co-vu-gop-ten.jpg');
  await pM.click('#stNote [data-stx="covu"]');
  await pM.waitForTimeout(500);
  await freshHome(pM);
  check('× rồi tải lại: không hiện lại', !(await pM.$('#stNote.gm-nh-note')));

  // ---------- 8. Trang kết quả: dòng nhóm không có điểm/XP của bạn ----------
  await doExam(pM);
  const nr = await pM.$('#nhRes');
  const nrt = nr ? await nr.innerText() : '';
  check('kết quả: có dòng nhóm, không có XP/tên đầy đủ của bạn', !!nr && !/98[.,]?765/.test(nrt) && [B, C, D].every((X) => !nrt.includes(X.hoTen)), nrt);
  await (await pM.$('#gmXp')).screenshot({ path: path.join(SHOTS, '08-mb-ket-qua-dong-nhom.jpg'), type: 'jpeg', quality: 80 });

  // ---------- 9. Máy tính 1280 tối: tương phản, không tràn ----------
  const pc = await newPage(browser, 'pc', true);
  await login(pc, B.id, B.pin);
  await tabNhom(pc);
  check('1280 tối: không tràn ngang', await noOverflow(pc));
  const cr = [];
  for (const sel of ['#nhCard .gm-nh-tile', '#nhMem li', '#nhGoal']) if (await pc.$(sel)) cr.push(+(await contrastOf(pc, sel)).toFixed(1));
  check('1280 tối: tương phản chữ ô / bạn / mục tiêu ≥ 4,5', cr.length === 3 && cr.every((x) => x >= 4.5), cr.join(', '));
  const vienT = await pc.$$eval('#nhCard .gm-nh-tile', (ts) => ts.every((t) => { const s = getComputedStyle(t); return (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none') || s.boxShadow !== 'none'; }));
  check('1280 tối: ô vẫn có viền nổi', vienT);
  const htmlB = await pc.content();
  check('1280: B xem — không thấy điểm số bài A vừa làm', !/score-ring/.test(htmlB) && !/\d+[,.]\d+\s*điểm/.test(htmlB));
  await shot(pc, '09-pc-toi-nhom.jpg', true);
  const pcL = await newPage(browser, 'pc');
  await login(pcL, C.id, C.pin);
  await tabNhom(pcL);
  const crL = [];
  for (const sel of ['#nhCard .gm-nh-tile', '#nhMem li', '#nhGoal']) if (await pcL.$(sel)) crL.push(+(await contrastOf(pcL, sel)).toFixed(1));
  check('1280 sáng: tương phản ≥ 4,5', crL.length === 3 && crL.every((x) => x >= 4.5), crL.join(', '));
  await shot(pcL, '10-pc-sang-nhom.jpg', true);

  // ---------- 10. Giáo viên ở 390 px: không tràn, không có PIN ----------
  const ad = await newPage(browser, 'mb');
  await ad.goto(BASE + '/admin.html#/');
  await ad.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await ad.$('#pw:visible')) { await ad.fill('#pw', process.env.ADMIN_PW || ''); await ad.click('#btnLogin'); }
  await ad.waitForSelector('text=Bài nộp mới nhất');
  await ad.goto(BASE + '/admin.html#/hoc-sinh/nhom');
  await ad.waitForSelector('#nhaBody');
  if (await ad.$('#nhaLop')) { await ad.selectOption('#nhaLop', '12A1'); }
  await ad.waitForSelector('[data-gid]');
  const adTxt = await ad.textContent('#nhaBody');
  check('GV 390: thấy nhóm Photon và họ tên đầy đủ (thầy thấy tất cả)', /Photon/.test(adTxt) && adTxt.includes(B.hoTen));
  check('GV 390: không có PIN học sinh trong phần Nhóm học', [B, C, D, E].every((X) => !new RegExp('\\b' + X.pin + '\\b').test(adTxt)));
  check('GV 390: trang không tràn ngang', await noOverflow(ad));
  await shot(ad, '11-gv-mb-nhom-hoc.jpg', true);

  // ---------- 11. Tắt CHO_NHOM: không ô, không tab, không dòng kết quả ----------
  await hook('set?k=CHO_NHOM&v=KHONG');
  const pB = await newPage(browser, 'mb');
  await login(pB, B.id, B.pin);
  await freshHome(pB);
  check('CHO_NHOM tắt: trang chủ B không có ô cổ vũ', !(await pB.$('.gm-nh-note')));
  await pB.goto(BASE + '/#/thanh-tich'); await pB.waitForSelector('.gm-hero');
  check('CHO_NHOM tắt: không có tab Nhóm', !(await pB.$('a[href="#/thanh-tich/nhom"]')));
  await doExam(pB);
  check('CHO_NHOM tắt: trang kết quả không có dòng nhóm', !(await pB.$('#nhRes')));
  await hook('set?k=CHO_NHOM&v=CO');
  await freshHome(pB);
  check('bật lại: B thấy ô cổ vũ chưa xem', !!(await pB.$('#stNote.gm-nh-note')));

  return finish(browser);
})().catch((e) => { console.log(results.join('\n')); console.error(errors.join('\n')); console.error(e); process.exit(1); });
