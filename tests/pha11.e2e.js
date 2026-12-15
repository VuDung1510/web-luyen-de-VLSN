// Pha 11 — Nhiệm vụ ngày: kiểm thử giao diện TC-11.18 … TC-11.25 (docs/spec/pha-11-nhiem-vu-ngay.md).
// Cần dev-server MỚI (chưa ai làm bài) đang chạy:  node tests/dev-server.js 8799
//   PORT=8799 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha11.e2e.js [thư mục ảnh]
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm TC-11.23 (máy chủ cũ → không có nhiệm vụ).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha11');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = async (p, name, full) => { if (full) await p.evaluate(() => window.scrollTo(0, 0)); return p.screenshot({ path: path.join(SHOTS, name), fullPage: !!full }); };
const hash = (p) => p.evaluate(() => location.hash);

async function newPage(browser, vp) {
  const ctx = await browser.newContext(vp === 'pc' ? { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  return page;
}
async function login(page, sid, pin) {
  await page.goto(BASE + '/');
  await page.waitForSelector('#selClass option[value="12A1"]', { state: 'attached' });
  await page.selectOption('#selClass', '12A1');
  await page.waitForSelector(`#selStudent option[value="${sid}"]`, { state: 'attached' });
  await page.selectOption('#selStudent', sid);
  await page.fill('#pin', pin);
  await page.click('#btnLogin');
  await page.waitForSelector('text=Đề đang mở');
}
/** Như F5 sau khi giáo viên đổi công tắc / qua ngày: bỏ cấu hình đã lưu + bộ đệm rồi về trang chủ. */
async function freshHome(page) {
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/');
  await page.reload();
  await page.waitForSelector('text=Đề đang mở');
  await page.waitForTimeout(500);
}
/** Đang ở trang làm đề mẫu (6 câu): đúng câu 1, 2, 5 (+ nửa câu Đ/S), sai câu 3, 6 → đúng ≥ 1/3, Sổ tay có câu đỏ. */
async function answerDemau(page) {
  await page.waitForSelector('.timer');
  const qs = await page.$$('.q');
  const tn = ['C', 'B', 'B'];
  let i = 0, tl = 0;
  for (const q of qs) {
    const opt = await q.$('[data-opt="A"]');
    if (opt) { await (await q.$(`[data-opt="${tn[i++]}"]`)).click(); continue; }
    const tf = await q.$$('[data-tf$=":D"]');
    if (tf.length) { for (const b of tf) await b.click(); continue; }
    const inp = await q.$('input');
    if (inp) await inp.fill(tl++ === 0 ? '420' : '1');
  }
}
async function submit(page) {
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(500);
}

(async () => {
  const browser = await chromium.launch();
  const page = await newPage(browser);

  // ---------- TC-11.23: máy chủ cũ / Thành tích tắt → không có nhiệm vụ ----------
  await login(page, 'HS0001', '0101');
  check('TC-11.23 Thành tích tắt: không có ô nhiệm vụ', !(await page.$('#nvHome')));
  if (COMPAT) {
    await page.goto(BASE + '/#/thanh-tich/nhiem-vu');
    await page.waitForTimeout(1500);
    check('TC-11.23 máy chủ cũ: #/thanh-tich/nhiem-vu không mở thẻ Nhiệm vụ', !(await page.$('#nvToday')) && !(await page.$('.gm-tabs')));
    return finish(browser);
  }

  // ---------- bật Thành tích + Luyện tập (CHO_NHIEM_VU mặc định CÓ) ----------
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await hook('set?k=CHO_LUYEN_TAP&v=CO');
  await hook('xp?sid=HS0001&xp=0&nhanVat=meo');
  await freshHome(page);

  // TC-11.18 (thu gọn theo duyệt 10/12): một dòng nhiệm vụ nằm trong ô nhân vật, nút làm bài vẫn trong màn hình đầu
  const box = await page.$('#gmHome #nvHome');
  check('TC-11.18 trang chủ có dòng "Nhiệm vụ 0/1" trong ô nhân vật', !!box && /Nhiệm vụ 0\/1/.test(await box.textContent()), box ? await box.textContent() : '');
  if (box) {
    const y = (s) => page.$eval(s, (e) => e.getBoundingClientRect().top);
    check('TC-11.18 dòng nhiệm vụ trên .stats', (await y('#nvHome')) < (await y('.stats')));
  }
  const bt = await page.$eval('.exam-card a.btn-primary', (e) => e.getBoundingClientRect().bottom);
  check('Duyệt thu gọn 10/12: nút "Bắt đầu làm bài" trong màn hình đầu (≤ 844): ' + Math.round(bt) + ' px', bt <= 844, Math.round(bt) + ' px');
  check('TC-11.18 em chưa làm đề mở nào → nhiệm vụ "Làm đề thi"', !!(await page.$('#nvHome [data-nvgo="DE_THI"]')));
  await shot(page, '01-trang-chu.png');

  // TC-11.19 (DE_THI) + TC-11.20/21: bấm "Làm đề →", làm đủ điều kiện → xong nhiệm vụ duy nhất = xong hết
  await page.click('#nvHome [data-nvgo="DE_THI"]');
  await page.waitForSelector('#btnStart');
  check('TC-11.19 "Làm đề →" mở đúng đề', /^#\/lam-bai\/DEMAU/.test(await hash(page)), await hash(page));
  if (await page.$('[data-goal]')) await page.click('[data-goal="5"]');
  await page.click('#btnStart');
  await answerDemau(page);
  await hook('tua?ms=' + 8 * 60000);
  await submit(page);
  const xpTxt = await page.$eval('#gmXp', (e) => e.textContent).catch(() => '');
  check('TC-11.20 trang kết quả có "✓ Nhiệm vụ: … +10"', /✓ Nhiệm vụ: [^\n]*\s*\+10/.test(await page.$eval('#gmXp .gm-rows', (e) => e.innerText).catch(() => '')), xpTxt.slice(0, 200));
  check('TC-11.21 có dòng thưởng "Xong hết nhiệm vụ" +15', /Xong hết nhiệm vụ hôm nay\s*\+15/.test(xpTxt));
  check('TC-11.21 khung "Xong hết nhiệm vụ!" hiện', !!(await page.$('#nvAll')) || !!(await page.$('#nvAllDlg')));
  check('TC-11.25 câu thoại không còn {…}', !/\{\w+\}/.test(xpTxt));
  {
    const tong = await page.$eval('#gmXpTong', (e) => e.textContent);
    const sum = (await page.$$eval('#gmXp .gm-rows b', (bs) => bs.map((b) => +b.textContent.replace(/\D/g, '')))).reduce((a, b) => a + b, 0);
    check('TC-11.20 "+N XP" = tổng các dòng (kể cả nhiệm vụ)', tong === '+' + sum + ' XP', tong + ' / ' + sum);
  }
  await page.evaluate(() => (document.getElementById('nvAll') || document.getElementById('gmXp')).scrollIntoView({ block: 'center' }));
  await shot(page, '02-ket-qua-xong-het.png');
  await page.reload();
  await page.waitForSelector('.score-ring');
  await page.waitForTimeout(500);
  check('TC-11.21 tải lại trang kết quả: không hiện lại khung', !(await page.$('#nvAll')) && !(await page.$('#nvAllDlg')));
  await page.goto(BASE + '/#/');
  await page.waitForSelector('#nvHome');
  check('TC-11.21 dòng trang chủ báo "Xong hết"', await page.$eval('#nvHome', (e) => e.classList.contains('nv-done') && /Xong hết nhiệm vụ hôm nay/.test(e.textContent)));
  await shot(page, '03-trang-chu-xong.png');

  // ---------- giáo viên mở thêm một đề (để ngày 2 nhóm Làm đề có 2 việc → đổi được) ----------
  const pc = await newPage(browser, 'pc');
  await pc.goto(BASE + '/admin.html');
  await pc.fill('#pw', process.env.ADMIN_PW || '');
  await pc.click('#btnLogin');
  await pc.waitForSelector('text=Bài nộp mới nhất');
  await pc.evaluate(() => App.api('adminSaveExam', { exam: { tieuDe: 'Đề thử Pha 11', thoiGian: 10, trangThai: 'MO' }, questions: [
    { loai: 'TN', noiDung: 'Đơn vị của cảm ứng từ là', A: 'tesla', B: 'vêbe', C: 'henry', D: 'vôn', dapAn: 'A' }] }, { tokenKey: App.tokenKey }));
  // đóng đề mẫu: câu sai của đề đã đóng (có lời giải) mới làm lại được trong đề khắc phục → mới giao "Sửa câu"
  await pc.evaluate(async () => {
    const ex = await App.api('adminGetExam', { examId: 'DEMAU' });
    await App.api('adminSaveExam', { exam: Object.assign({}, ex.exam, { trangThai: 'DONG' }), questions: ex.questions });
  });

  // ---------- ngày hôm sau: nhiệm vụ theo Sổ tay ----------
  await hook('tua?ms=' + 24 * 3600000);
  await page.evaluate(() => { Object.keys(localStorage).filter((k) => /^ld_nv_all_/.test(k)).forEach((k) => localStorage.removeItem(k)); });
  await freshHome(page);
  check('Ngày 2: dòng trang chủ chỉ hiện 1 việc tiếp theo, "Nhiệm vụ 0/3"', (await page.$$('#nvHome [data-nvgo]')).length === 1 && /Nhiệm vụ 0\/3/.test(await page.$eval('#nvHome', (e) => e.textContent)));
  await shot(page, '04-trang-chu-ngay-2.png');
  await page.goto(BASE + '/#/thanh-tich/nhiem-vu');
  await page.waitForSelector('#nvToday');
  const mas = await page.$$eval('#nvToday [data-nvgo]', (bs) => bs.map((b) => b.dataset.nvgo));
  check('Ngày 2: có nhiệm vụ Sửa lỗi + Hiểu lỗi từ Sổ tay', mas.includes('SUA_CAU') && mas.includes('GHI_CHU'), mas.join(','));
  check('Ngày 2: nhóm Làm đề là đề thi mới mở', mas.includes('DE_THI'), mas.join(','));

  // TC-11.22: thẻ Nhiệm vụ, Vì sao, 7 ngày, đổi 1 lần
  await page.goto(BASE + '/#/thanh-tich/nhiem-vu');
  await page.waitForSelector('#nvToday');
  check('TC-11.22 thẻ "Nhiệm vụ" đang chọn', /Nhiệm vụ/.test(await page.$eval('.gm-tabs .on', (e) => e.textContent)));
  check('TC-11.22 mỗi nhiệm vụ có "Vì sao"', (await page.$$('#nvToday .nv-why')).length === mas.length, String((await page.$$('#nvToday .nv-why')).length));
  const week = await page.$$eval('#nvWeek > div', (ds) => ds.map((d) => d.textContent));
  check('TC-11.22 7 ngày qua: 7 ô, hôm qua 1/1', week.length === 7 && week[5].startsWith('1/1'), week.join(' '));
  await shot(page, '05-the-nhiem-vu.png', true);
  if (await page.$('#nvDoiBtn')) {
    await page.click('#nvDoiBtn');
    await page.waitForSelector('#nvSheet .nv-opt, #nvSheet p');
    await page.waitForTimeout(300);
    await shot(page, '06-bang-doi.png');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    check('Kiểm thử G-1: Tab vòng trong bảng đổi', await page.evaluate(() => !!document.activeElement.closest('#nvSheet')));
    await page.keyboard.press('Escape');
    check('Kiểm thử G-1: Esc đóng bảng đổi', !(await page.$('#nvSheet')));
    await page.click('#nvDoiBtn');
    await page.waitForSelector('#nvSheet .nv-opt, #nvSheet p');
    await page.evaluate(() => document.getElementById('nvDoiBtn').click());
    await page.waitForTimeout(300);
    check('Kiểm thử G-1: không mở chồng bảng thứ hai', (await page.$$('#nvSheet')).length === 1);
    // chọn nhóm có việc khác để đổi
    let ok = !!(await page.$('#nvSheet .nv-opt'));
    for (const b of await page.$$('#nvSheet [data-nvcur]')) {
      if (ok) break;
      await b.click();
      await page.waitForSelector('#nvSheet .nv-opt, #nvSheet p');
      ok = !!(await page.$('#nvSheet .nv-opt'));
    }
    if (ok) {
      const moi = await page.$eval('#nvSheet .nv-opt.sel', (e) => e.dataset.nvmoi);
      await page.click('#nvSwap');
      await page.waitForSelector('text=Đã đổi nhiệm vụ.');
      await page.waitForSelector('#nvToday');
      await page.waitForTimeout(300);
      check('TC-11.22 đổi thành công: có nhiệm vụ mới, nút đổi ẩn', !!(await page.$(`#nvToday [data-nvma="${moi}"]`)) && !(await page.$('#nvDoiBtn')) && /đã đổi 1 nhiệm vụ/.test(await page.$eval('#nvToday', (e) => e.textContent)), moi);
    } else check('TC-11.22 có việc cùng nhóm để đổi', false, 'không nhóm nào có việc khác');
  } else check('TC-11.22 có nút "Đổi 1 nhiệm vụ"', false);

  // TC-11.19: "Làm ngay →" từng loại
  await freshHome(page);
  const ma0 = await page.$eval('#nvHome [data-nvgo]', (b) => b.dataset.nvgo);
  await page.goto(BASE + '/#/thanh-tich/nhiem-vu');
  await page.waitForSelector('#nvToday');
  check('TC-11.19 nút trên trang chủ là việc đầu tiên chưa xong', ma0 === (await page.$eval('#nvToday [data-nvgo]', (b) => b.dataset.nvgo)), ma0);
  for (const ma of await page.$$eval('#nvToday [data-nvgo]', (bs) => bs.map((b) => b.dataset.nvgo))) {
    await page.goto(BASE + '/#/thanh-tich/nhiem-vu');
    await page.waitForSelector(`#nvToday [data-nvgo="${ma}"]`);
    const bai = await page.$eval(`#nvToday [data-nvgo="${ma}"]`, (b) => b.dataset.bai || '');
    await page.click(`#nvToday [data-nvgo="${ma}"]`);
    if (ma === 'SUA_CAU' || ma === 'GHI_CHU') {
      await page.waitForSelector('#nbActive .nb-pill', { timeout: 8000 }).catch(() => {});
      const h = await hash(page), txt = await page.evaluate(() => document.getElementById('app').innerText);
      const want = ma === 'SUA_CAU' ? ['#/so-tay/nv-sua', /Câu đỏ\/vàng \(nhiệm vụ Sửa lỗi\)/] : ['#/so-tay/nv-ghichu', /Câu chưa tự phân loại lỗi \(nhiệm vụ Ghi chú\)/];
      check(`TC-11.19 ${ma} → Sổ tay đúng bộ lọc`, h === want[0] && want[1].test(txt), h);
      await shot(page, `07-di-${ma}.png`);
      if (ma === 'GHI_CHU') {
        const k0 = await page.$eval('[data-nbopen]', (b) => b.dataset.nbopen);
        await page.click(`[data-nbopen="${k0}"]`);
        await page.waitForSelector('[data-nbma="DOC_DE"]');
        await page.click('[data-nbma="DOC_DE"]');
        await page.waitForSelector('[data-nbma="DOC_DE"].on', { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(600);
        check('Khách hàng: chọn loại lỗi khi đang lọc "chưa phân loại" → câu vẫn còn để viết ghi chú', !!(await page.$(`[data-nbopen="${k0}"]`)) && !!(await page.$('textarea')));
        await shot(page, '07b-ghi-chu-sau-chon-loi.png');
      }
    } else if (ma === 'DE_THI') {
      await page.waitForSelector('#btnStart');
      check('TC-11.19 DE_THI → trang làm đề đúng đề', /^#\/lam-bai\/./.test(await hash(page)) && !/DEMAU/.test(await hash(page)), await hash(page));
    } else if (ma === 'LUYEN_DE') {
      await page.waitForTimeout(500);
      check('TC-11.19 LUYEN_DE → trang Luyện tập', (await hash(page)) === '#/luyen-tap', await hash(page));
    } else {
      if (await page.waitForSelector('#ptGoalSkip', { timeout: 3000 }).catch(() => null)) await page.click('#ptGoalSkip');
      await page.waitForSelector('.timer', { timeout: 10000 }).catch(() => {});
      const att = await page.evaluate(() => JSON.parse(localStorage.getItem('ld_attempt') || 'null'));
      check(`TC-11.19 ${ma} → bắt đầu đề luyện đúng loại`, !!att && (ma !== 'DE_NHANH' || att.kieu === 'NHANH'), att ? att.kieu + ' ' + bai : 'không có bài');
      await page.evaluate(() => localStorage.removeItem('ld_attempt'));
    }
  }

  // ---------- TC-11.24: trang quản trị (đã tua 1 ngày → phiên cũ hết hạn, đăng nhập lại) ----------
  await pc.evaluate(() => localStorage.clear());
  await pc.goto(BASE + '/admin.html');
  await pc.fill('#pw', process.env.ADMIN_PW || '');
  await pc.click('#btnLogin');
  await pc.waitForSelector('text=Bài nộp mới nhất');
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.waitForSelector('[data-k="CHO_NHIEM_VU"]');
  check('TC-11.24 công tắc CHO_NHIEM_VU đang Bật', (await pc.$eval('[data-k="CHO_NHIEM_VU"]', (e) => e.value)) === 'CO');
  await pc.waitForSelector('#xpWeekTbl table');
  const head = await pc.$eval('#xpWeekTbl thead', (e) => e.textContent);
  check('TC-11.24 bảng lớp có 2 cột "NV hôm nay", "Ngày đủ NV"', /NV hôm nay/.test(head) && /Ngày đủ NV/.test(head), head);
  await pc.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  await (await pc.$('#xpWeek')).screenshot({ path: path.join(SHOTS, '08-qt-bang-lop.png') });
  await pc.selectOption('[data-k="CHO_NHIEM_VU"]', 'KHONG');
  await pc.click('#btnSaveSet');
  await pc.waitForSelector('text=Đã lưu cài đặt');
  await pc.reload();
  await pc.waitForSelector('#xpWeekTbl table');
  check('TC-11.24 tắt (tải lại trang) → bảng lớp bỏ 2 cột', !/NV hôm nay/.test(await pc.$eval('#xpWeekTbl', (e) => e.textContent)));

  // TC-11.23: giáo viên tắt → học sinh không còn nhiệm vụ, ô nhân vật vẫn như cũ
  await freshHome(page);
  check('TC-11.23 tắt CHO_NHIEM_VU: không có ô nhiệm vụ', !(await page.$('#nvHome')));
  check('TC-11.23 tắt CHO_NHIEM_VU: ô nhân vật Pha 10 vẫn còn', !!(await page.$('#gmHome')));
  await page.goto(BASE + '/#/thanh-tich/nhiem-vu');
  await page.waitForSelector('#gmHero');
  // Pha 12: thanh thẻ vẫn có "Nhân vật | Chuỗi ngày", chỉ không còn thẻ "Nhiệm vụ"
  check('TC-11.23 #/thanh-tich/nhiem-vu về #/thanh-tich, không có thẻ Nhiệm vụ', (await hash(page)) === '#/thanh-tich' && !/Nhiệm vụ/.test(await page.$eval('.gm-tabs', (e) => e.textContent).catch(() => '')), await hash(page));
  await shot(page, '09-tat-nhiem-vu.png', true);
  return finish(browser);
})().catch((e) => { console.error(e); finish(null, 1); });

async function finish(browser, code) {
  if (browser) await browser.close();
  const other = errors.filter((e) => /^(pageerror|console)/.test(e));
  check('TC-11.25 không lỗi console', !other.length, other.join(' | '));
  console.log(results.join('\n'));
  if (other.length) console.log('Lỗi trang:\n' + other.join('\n'));
  console.log(errors.length || code ? `\nKHÔNG ĐẠT (${errors.length})` : '\nĐẠT tất cả');
  process.exit(errors.length || code ? 1 : 0);
}
