// Pha 15 — Loại đề, biệt danh, xếp hạng XP tuần: kiểm thử giao diện TC-15.20 … TC-15.32 (docs/spec/pha-15-loai-de-biet-danh.md).
// Cần dev-server MỚI có học sinh giả:  PORT=8815 HS_MAU=20 node tests/dev-server.js
//   PORT=8815 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha15.e2e.js [thư mục ảnh]
// Có thêm lượt "máy chủ cũ" giả (bỏ "loaiDe" khỏi features): không nhãn, xếp hạng kiểu cũ.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha15');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const post = (b) => fetch(BASE + '/exec', { method: 'POST', body: JSON.stringify(b) }).then((r) => r.json());
const shot = (p, name, full) => p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });
const txt = (p, sel) => p.$eval(sel, (e) => e.innerText).catch(() => '');

async function newPage(browser, vp, dark, strip) {
  const opt = vp === 'pc' ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };
  if (dark) opt.colorScheme = 'dark';
  const ctx = await browser.newContext(opt);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  if (strip) { // giả máy chủ Pha 14: bỏ "loaiDe" khỏi features và mọi trường Pha 15
    await page.route(/\/exec/, async (r) => {
      const res = await r.fetch();
      const body = JSON.parse(await res.text());
      const req = JSON.parse(r.request().postData() || '{}');
      if (['bietDanhCuaEm', 'bietDanhLuu', 'xepHangXpTuan', 'adminBietDanhSua'].includes(req.action)) {
        return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: false, error: 'Không có chức năng: ' + req.action }) });
      }
      const bo = (o) => {
        if (Array.isArray(o)) return o.filter((x) => x !== 'loaiDe').map(bo);
        if (o && typeof o === 'object') { const out = {}; Object.keys(o).forEach((k) => { if (!['loaiDe', 'xhXpTuan', 'bietDanh', 'bietDanhTen', 'bietDanhDoi', 'bietDanhKhoa', 'chonDe'].includes(k)) out[k] = bo(o[k]); }); return out; }
        return /^1\.16\./.test(o) ? '1.15.3' : o;
      };
      r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(bo(body)) });
    });
  }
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
  await page.evaluate(() => { App.clearCache(); localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); });
  await page.goto(BASE + '/#/' + hash);
  await page.reload();
  try { await page.waitForSelector(sel, { timeout: 15000 }); } catch (e) {
    await shot(page, 'loi-' + hash.replace(/\W+/g, '_') + '.png');
    throw new Error('Không thấy ' + sel + ' ở #/' + hash + ': ' + (await txt(page, '#app')).slice(0, 300));
  }
  await page.waitForTimeout(300);
}
async function adminLogin(pc) {
  await pc.goto(BASE + '/admin.html#/');
  await pc.reload();
  await pc.waitForFunction(() => document.body.innerText.includes('Bài nộp mới nhất') || (document.querySelector('#pw') && document.querySelector('#pw').offsetParent));
  if (await pc.$('#pw:visible')) { await pc.fill('#pw', process.env.ADMIN_PW || ''); await pc.click('#btnLogin'); }
  await pc.waitForSelector('text=Bài nộp mới nhất');
}
async function noOverflow(page) { return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); }
function finish(browser) {
  console.log(results.join('\n'));
  return browser.close().then(() => {
    if (errors.length) { console.error('\nPHA 15 E2E KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
    console.log('\nPHA 15 E2E ĐẠT — ' + results.length + ' kiểm tra');
  });
}

(async () => {
  const browser = await chromium.launch();
  const hs = (await hook('hs')).filter((x) => x.pin !== '?');
  const a1 = hs.filter((x) => x.lop === '12A1'), a2 = hs.filter((x) => x.lop === '12A2');
  if (a1.length < 6 || !a2.length) throw new Error('Cần HS_MAU ≥ 12');
  const me = a1[0], ban = a1[1];
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_NHIEM_VU&v=KHONG');
  const aTok = (await post({ action: 'loginAdminPassword', password: process.env.ADMIN_PW })).data.token;
  const tok = {};
  for (const x of hs) tok[x.id] = (await post({ action: 'loginPin', studentId: x.id, pin: x.pin })).data.token;
  let dap = {};
  /** Làm đề qua API với khoảng tỉ lệ câu đúng r (0..1). */
  let TUA = 0; // tổng giờ đã tua đồng hồ máy chủ thử
  const lam = async (sid, examId, r) => {
    const s = (await post({ action: 'startExam', token: tok[sid], examId, mucTieu: '5' })).data;
    const k = dap[examId] || {}; const ans = {};
    if (r > 0) s.questions.forEach((q, j) => {
      const d = k[q.stt] || {}; const dung = j < Math.round(s.questions.length * r);
      if (q.loai === 'DS') ans[q.stt] = dung ? String(d.dapAn).toUpperCase().replace(/Đ/g, 'D').replace(/[^DS]/g, '').split('') : ['D', 'D', 'D', 'D'];
      else if (q.loai === 'TL') ans[q.stt] = dung ? String(d.dapAn).split('|')[0].trim() : '999';
      else ans[q.stt] = dung ? String(d.dapAn).trim() : (String(d.dapAn).trim() === 'A' ? 'B' : 'A');
    });
    const tuaMs = (6 + (sid.charCodeAt(sid.length - 1) % 5)) * 60000; TUA += tuaMs;
    await hook('tua?ms=' + tuaMs);
    const x = await post({ action: 'submitExam', token: tok[sid], attemptToken: s.attemptToken, answers: ans });
    if (!x.ok) throw new Error('submitExam: ' + x.error);
  };

  // ---------- giáo viên: loại đề (màn 1) ----------
  const td = (await hook('de2')).data.id; // đề thi đua (chép DEMAU)
  const pc = await newPage(browser, 'pc');
  await adminLogin(pc);
  await pc.goto(BASE + '/admin.html#/de-thi/sua/' + encodeURIComponent(td));
  await pc.waitForSelector('#eLoai');
  check('TC-15.20 sửa đề: 3 thẻ loại đề, đề cũ (ô trống) là Kiểm tra', (await pc.$$('#eLoai input[name="eLoai"]')).length === 3 && (await pc.$eval('#eLoai input:checked', (e) => e.value)) === 'KIEM_TRA');
  await pc.click('#eLoai input[value="THI_DUA"]');
  check('TC-15.20 chọn Thi đua: thẻ được tô', await pc.$eval('#eLoai label.on input', (e) => e.value) === 'THI_DUA');
  await pc.fill('#eTitle', 'Thi đua tuần 3 — Sóng cơ');
  await pc.fill('#eClass', '');
  await shot(pc, 'p15-01-gv-loai-de.png');
  await pc.click('#btnSave');
  await pc.waitForTimeout(1200);
  await pc.goto(BASE + '/admin.html#/de-thi');
  await pc.reload();
  await pc.waitForSelector('table');
  const rowTd = await pc.$eval('tbody', (b) => Array.from(b.rows).map((r) => r.innerText).join('\n'));
  check('TC-15.20 bảng đề có cột Loại: 🏆 Thi đua và 📋 Kiểm tra', /Loại/.test(await txt(pc, 'thead')) && /🏆 Thi đua/.test(rowTd) && /📋 Kiểm tra/.test(rowTd), rowTd.slice(0, 200));
  const ex = (await post({ action: 'adminGetExam', token: aTok, examId: td })).data;
  check('TC-15.20 máy chủ lưu loaiDe = THI_DUA, lớp trống', ex.exam.loaiDe === 'THI_DUA' && !ex.exam.lop, JSON.stringify(ex.exam).slice(0, 160));
  // đề luyện tập + đề kiểm tra còn mở (có giờ đóng)
  const lt = (await hook('de2')).data.id;
  const g1 = (await post({ action: 'adminGetExam', token: aTok, examId: lt })).data;
  await post({ action: 'adminSaveExam', token: aTok, exam: Object.assign(g1.exam, { tieuDe: 'Ôn tập Khí lí tưởng', loaiDe: 'LUYEN_TAP' }), questions: g1.questions });
  const kt2 = (await hook('de2')).data.id;
  const g2 = (await post({ action: 'adminGetExam', token: aTok, examId: kt2 })).data;
  const dong = new Date(Date.now() + 3 * 86400000); dong.setMinutes(0, 0, 0);
  await post({ action: 'adminSaveExam', token: aTok, exam: Object.assign(g2.exam, { tieuDe: 'Kiểm tra giữa kỳ (còn mở)', loaiDe: 'KIEM_TRA', ketThuc: dong.toISOString() }), questions: g2.questions });

  dap = await hook('dap');
  // bài làm: nhiều bạn làm đề thi đua, cả 12A2; em làm thấp để ra ngoài 10 bạn đầu
  const thiDua = hs.slice(0, 14);
  for (let i = 0; i < thiDua.length; i++) await lam(thiDua[i].id, td, thiDua[i].id === me.id ? 0 : 0.4 + (i % 6) * 0.1);
  await lam(me.id, kt2, 0.7);
  await lam(me.id, lt, 0.6);

  // ---------- học sinh ----------
  const page = await newPage(browser);
  await login(page, me.id, me.pin);
  await go(page, '', '#homeMain');
  const pills = await page.$$eval('#homeMain .gm-ld-loai, .exam-row .gm-ld-loai', (x) => x.map((e) => e.innerText));
  check('TC-15.21 thẻ đề có nhãn loại (Kiểm tra / Thi đua / Luyện tập)', pills.includes('🏆 Thi đua') && pills.includes('📋 Kiểm tra') && pills.includes('📝 Luyện tập'), pills.join(','));
  check('TC-15.21 trang chủ 390 px không tràn ngang', await noOverflow(page));
  await shot(page, 'p15-02-trang-chu.png');

  // giới thiệu đề thi đua: chỉ dòng giải thích, KHÔNG tự bật hộp (khách hàng Pha 15: che phần lưu ý)
  await go(page, 'lam-bai/' + encodeURIComponent(td), '#ldNote');
  await page.waitForTimeout(1200);
  check('TC-15.22 đề Thi đua: dòng giải thích có biệt danh + link chọn', /Đề thi đua/.test(await txt(page, '#ldNote')) && /Tự chọn biệt danh khác/.test(await txt(page, '#ldNoteDoi')));
  check('TC-15.22 trang giới thiệu không tự bật hộp biệt danh; nút Bắt đầu đứng trên dòng giải thích (Pha 20)', !(await page.$('#ldBdDlg')) && (await page.evaluate(() => document.getElementById('btnStart').getBoundingClientRect().top < document.getElementById('ldNote').getBoundingClientRect().top)));
  // vào bảng xếp hạng biệt danh: không hộp nào che bảng (Pha 20 mục E3); em bấm "Đổi biệt danh" thì hộp mới mở
  await go(page, 'bang-xep-hang/' + encodeURIComponent(td), '#xhList');
  await page.waitForTimeout(1200);
  check('TC-15.23 lần đầu vào bảng Thi đua: không tự bật hộp, có link Đổi biệt danh', !(await page.$('#ldBdDlg')) && !!(await page.$('#xhDoiBd')));
  await page.click('#xhDoiBd');
  await page.waitForSelector('#ldBdDlg', { timeout: 5000 }).catch(() => {});
  const dlg = await page.$('#ldBdDlg');
  check('TC-15.23 bấm Đổi biệt danh: hộp chọn mở, ≥ 3 gợi ý + 🎲', !!dlg && (await page.$$('#ldBdDlg [data-ldten]')).length >= 3 && !!(await page.$('#ldBdLai')));
  check('TC-15.23 focus nằm trong hộp', await page.evaluate(() => !!document.activeElement.closest('#ldBdDlg')));
  await shot(page, 'p15-04-chon-biet-danh.png');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  check('TC-15.23 Esc bỏ qua được', !(await page.$('#ldBdDlg')));
  await go(page, 'bang-xep-hang/' + encodeURIComponent(td), '#xhList');
  await page.waitForTimeout(1200);
  check('TC-15.23 vào lại bảng: hộp không tự bật', !(await page.$('#ldBdDlg')));
  await go(page, 'lam-bai/' + encodeURIComponent(td), '#ldNote');
  await shot(page, 'p15-03-truoc-khi-lam.png');
  // tự đặt: từ cấm → báo lỗi; tên hợp lệ → lưu
  await page.click('#ldNoteDoi');
  await page.waitForSelector('#ldBdIn');
  await page.fill('#ldBdIn', 'Photon Vcl');
  check('TC-15.24 gõ tên: nút chính đổi theo', /Photon Vcl/.test(await txt(page, '#ldBdOk')));
  await page.click('#ldBdOk');
  await page.waitForFunction(() => document.getElementById('ldBdErr').innerText.length > 0);
  check('TC-15.24 từ cấm bị từ chối, hộp vẫn mở', /không phù hợp/.test(await txt(page, '#ldBdErr')) && !!(await page.$('#ldBdDlg')));
  await page.fill('#ldBdIn', 'Mèo Lượng Tử');
  await page.click('#ldBdOk');
  await page.waitForSelector('#ldBdDlg', { state: 'detached' });
  check('TC-15.24 lưu biệt danh: dòng giải thích hiện tên mới', /Mèo Lượng Tử/.test(await txt(page, '#ldNote')));
  // đề kiểm tra: dòng giải thích có giờ đóng
  await go(page, 'lam-bai/' + encodeURIComponent(kt2), '#ldNote');
  check('TC-15.22 đề Kiểm tra: tên thật + giờ mở bảng', /tên thật/.test(await txt(page, '#ldNote')) && /mở lúc \d{2}:\d{2} \d{2}\/\d{2}/.test(await txt(page, '#ldNote')) && !(await page.$('#ldBdDlg')));

  // ---------- xếp hạng ----------
  await go(page, 'bang-xep-hang/' + encodeURIComponent(td), '#xhList');
  const tdTxt = await txt(page, '#xhList');
  const n10 = await page.$$eval('#xhList li:not(.gm-ld-gap)', (x) => x.length);
  check('TC-15.25 đề Thi đua: 10 bạn đầu + ⋯ + dòng của em', n10 === 11 && !!(await page.$('#xhList .gm-ld-gap')) && !!(await page.$('#xhList li.me:last-child')), 'n=' + n10);
  check('TC-15.25 đề Thi đua: không có tên thật, không có lớp', !hs.some((x) => tdTxt.includes(x.hoTen)) && !/12A\d/.test(tdTxt), tdTxt.slice(0, 160));
  check('TC-15.25 dòng của em có biệt danh + "(em)"; có ảnh nhân vật hoặc ô trống', /Mèo Lượng Tử \(em\)/.test(await txt(page, '#xhList li.me')) && (await page.$$('#xhList .ava')).length >= 10);
  check('TC-15.25 Thi đua: ghi rõ chỉ tính lượt làm đầu tiên', /lượt làm đầu tiên/.test(await txt(page, '#xhMo')) && /Lượt làm đầu tiên của em được tính/.test(await txt(page, '#xhMe')));
  check('TC-15.25 "Em hạng N/M" dưới bảng', /Em hạng \d+\/14/.test(await txt(page, '#xhMe')), await txt(page, '#xhMe'));
  check('TC-15.25 thanh Theo đề | XP tuần', (await page.$$('#xhSeg a')).length === 2 && /Theo đề/.test(await txt(page, '#xhSeg a.on')));
  check('TC-15.25 ô chọn đề có biểu tượng loại', (await page.$$eval('#bExam option', (o) => o.map((x) => x.textContent))).some((t) => /^🏆 /.test(t)));
  check('TC-15.25 390 px không tràn ngang', await noOverflow(page));
  await shot(page, 'p15-06-xh-thi-dua.png', true);
  // đề kiểm tra đã đóng (DEMAU không giờ đóng): tên thật + lớp
  await page.selectOption('#bExam', 'DEMAU');
  await page.waitForFunction(() => /DEMAU/.test(location.hash));
  await page.waitForSelector('#xhList');
  await page.waitForTimeout(500);
  const ktTxt = await txt(page, '#xhList');
  check('TC-15.26 đề Kiểm tra: tên thật + lớp, tối đa 10 dòng đầu', hs.some((x) => ktTxt.includes(x.hoTen)) && /12A\d/.test(ktTxt) && (await page.$$eval('#xhList li:not(.gm-ld-gap):not(.me)', (x) => x.length)) <= 10, ktTxt.slice(0, 120));
  check('TC-15.26 mô tả: Đề kiểm tra · tên thật', /Đề kiểm tra · tên thật/.test(await txt(page, '#xhMo')));
  await shot(page, 'p15-05-xh-kiem-tra.png', true);
  // đề kiểm tra còn mở: chỉ hiện điểm của em
  await page.selectOption('#bExam', kt2);
  await page.waitForSelector('#xhCho');
  check('TC-15.27 đề Kiểm tra còn mở: chưa có bảng, có giờ đóng + điểm em đã nộp', !(await page.$('#xhList')) && /hiện lúc/.test(await txt(page, '#xhCho')) && /Em đã nộp/.test(await txt(page, '#xhCho')));
  await shot(page, 'p15-05b-xh-cho-dong.png');
  // mở mục Xếp hạng không có đề: nhớ đề vừa xem
  await go(page, 'bang-xep-hang', '#bExam');
  check('TC-15.27 mở lại Xếp hạng: về đề vừa xem', (await page.$eval('#bExam', (s) => s.value)) === kt2);

  // XP tuần
  await page.click('#xhSeg a[href="#/bang-xep-hang/xp-tuan"]');
  await page.waitForSelector('#xhPham');
  await page.waitForTimeout(400);
  const xpTxt = await txt(page, '#app');
  check('TC-15.28 XP tuần: Lớp 12A1 | Cả trường, mô tả tuần', /Lớp 12A1/.test(await txt(page, '#xhPham')) && /Tuần \d{2}\/\d{2} – \d{2}\/\d{2}/.test(await txt(page, '#xhMo')));
  check('TC-15.28 XP tuần theo lớp: không có tên thật, chỉ biệt danh', !!(await page.$('#xhList')) && !hs.some((x) => xpTxt.includes(x.hoTen)) && / XP/.test(await txt(page, '#xhList')));
  check('TC-15.28 dòng gợi ý của em (hạng / cần thêm XP / đứng đầu)', /Em hạng|đứng đầu|chưa có XP/.test(await txt(page, '#xhMe')), await txt(page, '#xhMe'));
  await shot(page, 'p15-07-xp-tuan.png', true);
  const nLop = (await txt(page, '#xhMe')).match(/\/(\d+)/);
  await page.click('[data-xhpham="truong"]');
  await page.waitForFunction(() => document.querySelector('[data-xhpham="truong"].on'));
  await page.waitForSelector('#xhList');
  const nTr = (await txt(page, '#xhMe')).match(/\/(\d+)/);
  check('TC-15.28 Cả trường: nhiều bạn hơn bảng lớp', nLop && nTr && +nTr[1] > +nLop[1], (nLop || [])[1] + ' / ' + (nTr || [])[1]);
  check('TC-15.28 XP tuần 390 px không tràn ngang', await noOverflow(page));

  // Thành tích → Nhân vật: dòng biệt danh, đã đổi tuần này
  await go(page, 'thanh-tich', '#gmHero');
  await page.waitForSelector('#ldBdRow:not(.hidden)');
  check('TC-15.29 Thành tích: dòng "Biệt danh: Mèo Lượng Tử" + nút Đổi', /Biệt danh: Mèo Lượng Tử/.test(await txt(page, '#ldBdRow')) && !!(await page.$('#ldBdDoi')));
  await page.click('#ldBdDoi');
  await page.waitForSelector('#ldBdDlg');
  // lần chọn đầu không tính lượt → còn đổi được 1 lần tuần này
  check('TC-15.29 lần chọn đầu không tính lượt: còn ô tự đặt', !!(await page.$('#ldBdIn')));
  await page.click('#ldBdDlg [data-ldten]');
  await page.click('#ldBdOk');
  await page.waitForSelector('#ldBdDlg', { state: 'detached' });
  await page.waitForTimeout(300);
  check('TC-15.29 đổi xong: dòng ghi "Đổi lần tới từ thứ Hai"', /Đổi lần tới từ thứ Hai \d{2}\/\d{2}/.test(await txt(page, '#ldBdRow')), await txt(page, '#ldBdRow'));
  await shot(page, 'p15-08-thanh-tich-biet-danh.png');
  await page.click('#ldBdDoi');
  await page.waitForSelector('#ldBdDlg');
  check('TC-15.29 đã đổi trong tuần: hộp chỉ báo ngày, không có ô gõ', !(await page.$('#ldBdIn')) && /thứ Hai/.test(await txt(page, '#ldBdDlg')));
  await page.keyboard.press('Escape');

  // chế độ tối
  const dk = await newPage(browser, 'mb', true);
  await login(dk, ban.id, ban.pin);
  await go(dk, 'lam-bai/' + encodeURIComponent(lt), '#ldNote');
  check('TC-15.30 tối: đề Luyện tập có dòng giải thích', /Đề luyện tập/.test(await txt(dk, '#ldNote')));
  await go(dk, 'bang-xep-hang/' + encodeURIComponent(lt), '#xhMo');
  await dk.click('#xhDoiBd');
  await dk.waitForSelector('#ldBdDlg');
  check('TC-15.30 tối: bảng Luyện tập, bấm Đổi biệt danh thì hộp mở', true);
  await shot(dk, 'p15-04d-chon-biet-danh-toi.png');
  await dk.click('#ldBdDlg .gm-ld-x');
  check('TC-15.30 nút × đóng hộp', !(await dk.$('#ldBdDlg')));
  await go(dk, 'bang-xep-hang/' + encodeURIComponent(td), '#xhList');
  await dk.waitForTimeout(800);
  check('TC-15.30 vào bảng biệt danh khác: hộp không tự bật', !(await dk.$('#ldBdDlg')));
  await shot(dk, 'p15-06d-xh-thi-dua-toi.png');
  // em chưa chọn biệt danh, vào thẳng mục Xếp hạng: bấm Đổi biệt danh rồi giữ tên máy gán
  const c2 = await newPage(browser);
  await login(c2, a2[0].id, a2[0].pin, '12A2');
  await go(c2, 'bang-xep-hang/' + encodeURIComponent(td), '#xhList');
  await c2.click('#xhDoiBd');
  await c2.waitForSelector('#ldBdDlg', { timeout: 5000 }).catch(() => {});
  check('TC-15.30 bảng Thi đua: bấm Đổi biệt danh thì hộp mở', !!(await c2.$('#ldBdDlg')));
  await c2.click('#ldBdDlg [data-ldten]');
  await c2.click('#ldBdOk');
  await c2.waitForSelector('#ldBdDlg', { state: 'detached' });
  await c2.waitForSelector('#xhMe');
  check('TC-15.30 giữ biệt danh máy gán: máy chủ ghi là đã chọn (soát S-5)', (await post({ action: 'bietDanhCuaEm', token: tok[a2[0].id] })).data.daChon === true);

  // ---------- giáo viên: biệt danh + cài đặt (màn 9) ----------
  await pc.goto(BASE + '/admin.html#/hoc-sinh');
  await pc.reload();
  await pc.waitForSelector('[data-bdsua]');
  const stTxt = await txt(pc, '#stTable');
  check('TC-15.31 Học sinh: cột Biệt danh, em chưa chọn ghi "máy đặt" + "chưa chọn"', /Biệt danh/.test(stTxt) && /máy đặt/.test(stTxt) && /chưa chọn/.test(stTxt));
  // máy chủ thử tua đồng hồ (TUA): chạy sát nửa đêm giờ VN thì ngày máy chủ ghi khác "hôm nay" của trình duyệt
  const vn = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  const doiSv = ((await post({ action: 'adminListStudents', token: aTok })).data || []).filter((x) => x.id === me.id).map((x) => x.bietDanhDoi).join();
  check('TC-15.31 em vừa đổi hôm nay ghi "đổi hôm nay"', doiSv === vn(Date.now()) ? /đổi hôm nay/.test(stTxt) : !!doiSv, 'máy chủ ghi ' + doiSv + ', trình duyệt ' + vn(Date.now()) + ', tua ' + Math.round(TUA / 60000) + ' phút');
  await pc.click(`[data-bdsua="${ban.id}"]`);
  await pc.waitForSelector('#bdTen');
  await pc.fill('#bdTen', 'Con Lắc Kiên Trì');
  await pc.check('#bdKhoa');
  await shot(pc, 'p15-09-gv-biet-danh.png');
  await pc.click('#bdLuu');
  await pc.waitForTimeout(800);
  const rowBan = await pc.$eval(`[data-bdsua="${ban.id}"]`, (b) => b.closest('td').innerText);
  check('TC-15.31 thầy sửa + khóa: bảng cập nhật', /Con Lắc Kiên Trì/.test(rowBan) && /khóa/.test(rowBan), rowBan);
  const bdBan = (await post({ action: 'bietDanhCuaEm', token: tok[ban.id] })).data;
  check('TC-15.31 em bị khóa: máy chủ báo khóa', bdBan.khoa === true && bdBan.ten === 'Con Lắc Kiên Trì');
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.reload();
  await pc.waitForFunction(() => /Xếp hạng XP tuần/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {});
  const cd = await txt(pc, '#app');
  check('TC-15.31 Cài đặt: Xếp hạng XP tuần + Từ cấm trong biệt danh', /Xếp hạng XP tuần/.test(cd) && /Từ cấm trong biệt danh/.test(cd));
  await pc.evaluate(() => { const e = Array.from(document.querySelectorAll('label, b')).find((x) => /Xếp hạng XP tuần/.test(x.textContent)); if (e) e.scrollIntoView({ block: 'center' }); });
  await shot(pc, 'p15-09b-gv-cai-dat.png');
  // tắt XP tuần: em không còn thẻ XP tuần
  await hook('set?k=CHO_XH_XP_TUAN&v=KHONG');
  await go(page, 'bang-xep-hang/' + encodeURIComponent(td), '#xhList');
  check('TC-15.31 tắt CHO_XH_XP_TUAN: không có thanh Theo đề | XP tuần', !(await page.$('#xhSeg')));
  await go(page, 'bang-xep-hang/xp-tuan', '#bExam');
  check('TC-15.31 vào thẳng #/bang-xep-hang/xp-tuan khi tắt: về Theo đề', !(await page.$('#xhPham')));
  await hook('set?k=CHO_XH_XP_TUAN&v=CO');

  // máy tính
  const pcs = await newPage(browser, 'pc');
  await login(pcs, me.id, me.pin);
  await go(pcs, 'bang-xep-hang/' + encodeURIComponent(td), '#xhList');
  await shot(pcs, 'p15-06p-xh-thi-dua-pc.png');
  await go(pcs, '', '#homeMain');
  await shot(pcs, 'p15-02p-trang-chu-pc.png');

  // ---------- máy chủ cũ giả ----------
  const old = await newPage(browser, 'mb', false, true);
  await login(old, me.id, me.pin);
  await go(old, '', '#homeMain');
  check('TC-15.32 máy chủ cũ: không nhãn loại đề', !(await old.$('.gm-ld-loai')));
  await go(old, 'lam-bai/' + encodeURIComponent(td), '#btnStart');
  await old.waitForTimeout(800);
  check('TC-15.32 máy chủ cũ: không dòng giải thích, không hộp biệt danh', !(await old.$('#ldNote')) && !(await old.$('#ldBdDlg')));
  await go(old, 'bang-xep-hang', '#bExam');
  check('TC-15.32 máy chủ cũ: xếp hạng kiểu cũ (có "Tổng hợp", không thanh XP tuần)', /Tổng hợp/.test(await txt(old, '#bExam')) && !(await old.$('#xhSeg')));

  await finish(browser);
})().catch((e) => { console.error(e); process.exit(1); });
