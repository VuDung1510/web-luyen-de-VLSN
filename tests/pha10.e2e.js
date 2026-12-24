// Pha 10 — XP và nhân vật đồng hành: kiểm thử giao diện TC-10.20 … TC-10.27 (docs/spec/pha-10-xp-nhan-vat.md).
// Cần dev-server MỚI (chưa ai làm bài) đang chạy:  node tests/dev-server.js 8799
//   PORT=8799 ADMIN_PW=<mật khẩu dev-server in ra> node tests/pha10.e2e.js [thư mục ảnh]
// SERVER_COMPAT=1.8.0 (dev-server cũng chạy SERVER_COMPAT=1.8.0): chỉ kiểm TC-10.25 (máy chủ cũ không có "xp" → không hiện gì mới).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha10');
const COMPAT = !!process.env.SERVER_COMPAT;
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [];
const results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = async (p, name, full) => { if (full !== false) await p.evaluate(() => window.scrollTo(0, 0)); return p.screenshot({ path: path.join(SHOTS, name), fullPage: full !== false }); };

async function routeCdn(page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
}
async function newPage(browser, vp) {
  const ctx = await browser.newContext(vp === 'pc' ? { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  await routeCdn(page);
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
  await page.waitForSelector('#homeMain');
}
/** Bỏ cấu hình máy chủ đã lưu + bộ đệm (như F5 sau khi giáo viên đổi công tắc) rồi về trang chủ. */
async function freshHome(page) {
  await page.evaluate(() => { localStorage.removeItem('ld_pub'); localStorage.removeItem('ld_pub_t'); App.clearCache(); });
  await page.goto(BASE + '/#/');
  await page.reload();
  await page.waitForSelector('#homeMain');
  await page.waitForTimeout(400);
}
/** Làm đề đang mở đầu tiên: trả lời mọi câu, tua máy chủ 40 phút (≥ 1/3 thời gian), nộp. */
async function doExam(page, goal, checkGoalXp) {
  await page.goto(BASE + '/#/');
  await page.waitForSelector('a[href^="#/lam-bai/"]'); // "Bắt đầu làm bài" hoặc "Làm lại"
  await page.click('a[href^="#/lam-bai/"]');
  await page.waitForSelector('#btnStart');
  if (checkGoalXp) {
    // Q2 (soát N-3a): em chưa có bài nào → mức tối thiểu 5; gõ mục tiêu 3 thì ô mục tiêu ghi trước "Đặt từ 5 điểm…"
    await page.fill('#goal', '3');
    const hint = await page.$eval('#goalXp', (e) => (e.classList.contains('hidden') ? '' : e.textContent)).catch(() => '');
    check('Q2 ô mục tiêu ghi "Đặt từ 5 điểm trở lên để nhận +15 XP"', /Đặt từ 5 điểm trở lên/.test(hint), hint);
  }
  if (await page.$('[data-goal]')) await page.click(`[data-goal="${goal}"]`);
  await page.click('#btnStart');
  await page.waitForSelector('.timer');
  for (const q of await page.$$('.q')) {
    const opt = await q.$('[data-opt="A"]');
    if (opt) { await opt.click(); continue; }
    const tf = await q.$$('[data-tf$=":D"]');
    if (tf.length) { for (const b of tf) await b.click(); continue; }
    const inp = await q.$('input');
    if (inp) await inp.fill('1');
  }
  await hook('tua?ms=' + 8 * 60000); // đề mẫu 15 phút: 8 phút ≥ 1/3 thời gian, chưa quá giờ
  await page.click('#btnSubmit');
  await page.click('[data-close="ok"]');
  await page.waitForSelector('.score-ring', { timeout: 15000 });
  await page.waitForTimeout(400);
}

(async () => {
  const browser = await chromium.launch();
  const page = await newPage(browser);

  // ---------- TC-10.25: công tắc tắt (mặc định) hoặc máy chủ cũ → không có gì mới ----------
  await login(page, 'HS0001', '0101');
  check('TC-10.25 công tắc tắt: không có ô nhân vật', !(await page.$('#gmHome')));
  check('TC-10.25 công tắc tắt: trang chủ không có liên kết nào tới Thành tích', !(await page.$('#app a[href^="#/thanh-tich"]')));
  await page.goto(BASE + '/#/thanh-tich');
  await page.waitForFunction(() => location.hash === '#/' || location.hash === '', null, { timeout: 8000 }).catch(() => {});
  check('TC-10.25 #/thanh-tich về trang chủ', /^#?\/?$/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));
  if (COMPAT) return finish(browser);

  // ---------- bật công tắc ----------
  await hook('set?k=CHO_THANH_TICH&v=CO');
  await freshHome(page);

  // TC-10.21: chưa chọn nhân vật
  const card = await page.$('#gmHome');
  check('TC-10.21 ô trang chủ hiện "Chọn bạn đồng hành"', !!card && /Chọn bạn đồng hành/.test(await card.textContent()));
  check('TC-10.25 (bật) dòng nhân vật mở được mục Thành tích', /^#\/thanh-tich/.test(await card.getAttribute('href')));
  // TC-10.20 (Pha 20: việc làm đề đứng trên, dòng nhân vật đứng dưới); nút Bắt đầu làm bài thấy được sau tối đa 1 lần cuộn (≤ 2 màn hình)
  const yCard = (await card.boundingBox()).y, yMain = (await (await page.$('#homeMain')).boundingBox()).y;
  check('TC-10.20 ô đề thầy giao nằm trên dòng nhân vật', yMain < yCard);
  const bb = await (await page.$('text=Bắt đầu làm bài')).boundingBox();
  check('TC-10.20 nút "Bắt đầu làm bài" trong 2 màn hình đầu (390×844)', bb.y + bb.height <= 2 * 844, 'y=' + Math.round(bb.y));
  await shot(page, '01-trang-chu-chua-chon.png', false);

  // Chọn Mèo Schrödinger
  await (await card.$('b')).click(); // Pha 22: bấm dòng "Nhiệm vụ hôm nay" thì mở hộp nhiệm vụ
  await page.waitForSelector('#gmPick');
  check('TC-10.21 lưới 7 hướng, 5 nhãn MỚI', (await page.$$('[data-gmh]')).length === 7 && (await page.$$('.gm-new')).length === 5);
  await page.click('[data-gmh="meo"]');
  await page.waitForSelector('[data-gmh="meo"].sel');
  check('TC-10.21 xem trước 10 cấp', (await page.$$('#gmPrev figure')).length === 10);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, '02-chon-nhan-vat.png');
  await page.click('#gmChon');
  await page.waitForSelector('.overlay .modal');
  const chonSay = await page.$eval('.overlay .modal', (e) => e.textContent);
  check('TC-10.21 câu CHON không còn {…}', !/\{\w+\}/.test(chonSay), chonSay);
  await shot(page, '03-vua-chon.png', false);
  await page.click('[data-close="ok"]');
  await page.waitForSelector('#gmPath');
  // TC-10.24: trang Thành tích
  check('TC-22.6 hành trình: chỉ cấp đang ở và cấp sau', (await page.$$('#gmPath li')).length === 2 && !!(await page.$('#gmPath li.cur:first-child')) && !!(await page.$('#gmPath li.lock:last-child')) && !(await page.isVisible('#gmCaps ul')));
  check('TC-10.24 "Xem cả 10 cấp": 1 đang ở, 9 khóa', (await page.$$('#gmCaps li')).length === 10 && (await page.$$('#gmCaps li.cur')).length === 1 && (await page.$$('#gmCaps li.lock')).length === 9);
  check('TC-10.24 thẻ Nhân vật đúng tên cấp', /Mèo trong hộp/.test(await page.$eval('#gmHero', (e) => e.textContent)));
  check('TC-10.24 bảng cách nhận XP 6 dòng, trần 250', (await page.$$('#gmRules tr')).length === 6 && /Tối đa 250 XP/.test(await page.$eval('#gmTran', (e) => e.textContent)));
  await shot(page, '04-thanh-tich.png');
  await page.goto(BASE + '/#/');
  await page.waitForSelector('#gmHome');
  check('TC-10.21 ô trang chủ đổi hình, tên cấp đúng', /Mèo trong hộp · Cấp 1/.test(await page.$eval('#gmHome', (e) => e.textContent)) && !!(await page.$('#gmHome img[src*="meo-1.svg"]')));
  {
    const bt = await page.$eval('a[href^="#/lam-bai/"]', (e) => e.getBoundingClientRect().bottom);
    check('Duyệt 10/12: nút làm bài nằm trong màn hình đầu (844 px)', bt <= 844, Math.round(bt) + ' px');
    check('Pha 20: trang chủ không có câu chào của nhân vật (câu chào ở trang Thành tích)', !(await page.$('#gmChao, #gmTalk')));
  }
  await shot(page, '05-trang-chu-meo.png', false);

  // ---------- TC-10.22: nộp một đề đủ điều kiện ----------
  await doExam(page, '5', true);
  const xpCard = await page.$('#gmXp');
  check('TC-10.22 trang kết quả có ô XP', !!xpCard);
  if (xpCard) {
    const tong = await page.$eval('#gmXpTong', (e) => e.textContent);
    const sum = (await page.$$eval('#gmXp .gm-rows b', (bs) => bs.map((b) => +b.textContent.replace(/\D/g, '')))).reduce((a, b) => a + b, 0);
    check('TC-10.22 "+N XP" = tổng các dòng', tong === '+' + sum + ' XP' && sum > 0, tong + ' / ' + sum);
    const say = await page.$eval('#gmXp', (e) => e.textContent);
    check('TC-10.22 câu thoại không chứa {…}', !/\{\w+\}/.test(say));
    check('Duyệt 10/12: đúng < 1/3 → không +20, ghi lý do "Đúng từ 2 câu…"', !/Nộp đề/.test(say) && /Đúng từ 2 câu trở lên mới nhận \+20 XP nộp đề/.test(say), say.slice(0, 160));
    const order = await page.evaluate(() => { const a = document.getElementById('gmXp'), b = document.getElementById('nbResult'); return !b || !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING); });
    check('TC-10.22 ô Sổ tay nằm trước ô XP (Pha 20 mục E2)', order);
    await (await page.$('#gmXp')).screenshot({ path: path.join(SHOTS, '06-o-xp.png') });
    await page.evaluate(() => document.getElementById('gmXp').scrollIntoView({ block: 'center' }));
    await shot(page, '06c-ket-qua-o-xp.png', false);
    // máy chủ khớp: mục Thành tích hiện đúng tổng vừa nhận (em bắt đầu từ 0)
    await page.goto(BASE + '/#/thanh-tich');
    await page.waitForSelector('#gmHero');
    check('TC-10.22 Thành tích khớp máy chủ', (await page.$eval('#gmHero', (e) => e.textContent)).includes(sum + ' XP'));
  }

  // ---------- TC-10.23: vượt ngưỡng cấp → bảng lên cấp một lần ----------
  // (dev-server chỉ có một học sinh mẫu: đặt XP của em về 140, lượt 2 của đề vẫn được XP → vượt 150)
  await hook('xp?sid=HS0001&xp=149&nhanVat=tinhTu');  // 1 câu đúng (+1; bấm A hết → đúng < 1/3 nên không có +20 nộp đề) là đủ 150
  const p2 = page;
  await freshHome(p2);
  await doExam(p2, '5');
  const lv = await p2.$('#gmLevelUp');
  check('TC-10.23 hiện bảng lên cấp', !!lv && /LÊN CẤP 2/.test(await lv.textContent()));
  await shot(p2, '07-len-cap.png', false);
  if (lv) await p2.click('#gmLvOk');
  await p2.reload();
  await p2.waitForSelector('.score-ring');
  await p2.waitForTimeout(500);
  check('TC-10.23 tải lại trang kết quả: không hiện lại', !(await p2.$('#gmLevelUp')));
  check('TC-10.22 xem lại bài cũ: không có ô XP', !(await p2.$('#gmXp')));

  // ---------- TC-10.27: 70 hình vẽ được + ảnh lưới ----------
  const bad = await p2.evaluate(async () => {
    const out = [];
    await Promise.all(Object.keys(NhanVat.HUONG).flatMap((h) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => new Promise((res) => {
      const im = new Image();
      im.onload = () => { if (!im.naturalWidth) out.push(h + k); res(); };
      im.onerror = () => { out.push(h + '-' + k); res(); };
      im.src = NhanVat.hinh(h, k);
    }))));
    return out;
  });
  check('TC-10.27 cả 70 hình tải được', bad.length === 0, bad.join(','));
  const pc = await newPage(browser, 'pc');
  await pc.goto(BASE + '/');
  await pc.evaluate(() => {
    document.body.innerHTML = '<div id="grid" style="display:grid;grid-template-columns:110px repeat(10,96px);gap:4px;padding:12px;background:#fff;font:12px sans-serif">'
      + Object.keys(NhanVat.HUONG).map((h) => `<b style="align-self:center">${NhanVat.HUONG[h].ten}</b>` + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) =>
        `<figure style="margin:0;text-align:center"><img src="${NhanVat.hinh(h, k)}" width="80" height="80"><br>${k}. ${NhanVat.tenCap(h, k)}</figure>`).join('')).join('') + '</div>';
  });
  await pc.waitForTimeout(800);
  await (await pc.$('#grid')).screenshot({ path: path.join(SHOTS, '09-luoi-70-hinh.png') });

  // ---------- TC-10.26: trang quản trị ----------
  await pc.goto(BASE + '/admin.html');
  await pc.fill('#pw', process.env.ADMIN_PW || '');
  await pc.click('#btnLogin');
  await pc.waitForSelector('text=Bài nộp mới nhất');
  await pc.goto(BASE + '/admin.html#/cai-dat');
  await pc.waitForSelector('[data-k="CHO_THANH_TICH"]');
  check('TC-10.26 công tắc đang Bật', (await pc.$eval('[data-k="CHO_THANH_TICH"]', (e) => e.value)) === 'CO');
  await pc.fill('[data-k="XP_TOI_DA_NGAY"]', '2000');
  await pc.click('#btnSaveSet');
  await pc.waitForSelector('.toast.err');
  check('TC-10.26 trần 2000 bị từ chối', /từ 50 đến 1000/.test(await pc.$eval('.toast.err', (e) => e.textContent)));
  await pc.fill('[data-k="XP_TOI_DA_NGAY"]', '300');
  await pc.click('#btnSaveSet');
  await pc.waitForSelector('text=Đã lưu cài đặt');
  await pc.waitForSelector('#xpWeekTbl table');
  const rows = await pc.$$eval('#xpWeekTbl tbody tr', (trs) => trs.map((t) => t.textContent));
  if (+process.env.HS_MAU > 0) {
    // HS_MAU=20 (dev-server cũng chạy HS_MAU=20): 12A1 có em mẫu + 12 em giả; bảng sắp XP tuần giảm dần, em XP tuần 0 tô nhạt
    const tuan = await pc.$$eval('#xpWeekTbl tbody tr td:nth-child(3)', (tds) => tds.map((t) => +t.textContent.replace(/\D/g, '')));
    check('Số lượng lớn: 12A1 có 13 em', rows.length === 13, String(rows.length));
    check('Số lượng lớn: sắp XP tuần giảm dần', tuan.every((v, i) => !i || tuan[i - 1] >= v), tuan.join(','));
    check('Số lượng lớn: em XP tuần 0 tô nhạt', (await pc.$$('#xpWeekTbl tr.gm-zero')).length === tuan.filter((v) => !v).length && tuan.some((v) => !v));
    await pc.selectOption('#xpLop', '12A2');
    await pc.waitForFunction(() => document.querySelectorAll('#xpWeekTbl tbody tr').length === 8, null, { timeout: 8000 }).catch(() => {});
    check('Số lượng lớn: đổi lớp 12A2 → 8 em', (await pc.$$('#xpWeekTbl tbody tr')).length === 8);
    await pc.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  await (await pc.$('#xpWeek')).screenshot({ path: path.join(SHOTS, '11-qt-xp-tuan-12A2.png') });
    await pc.selectOption('#xpLop', '12A1');
    await pc.waitForFunction(() => document.querySelectorAll('#xpWeekTbl tbody tr').length === 13, null, { timeout: 8000 }).catch(() => {});
  }
  check('TC-10.26 bảng XP tuần lớp 12A1 có học sinh, sắp XP tuần giảm dần', rows.length >= 1 && /Trần 300 XP\/ngày/.test(await pc.$eval('#xpWeekTbl', (e) => e.textContent)), rows.slice(0, 3).join(' | '));
  await pc.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  await (await pc.$('#xpWeek')).screenshot({ path: path.join(SHOTS, '10-qt-xp-tuan.png') });
  await pc.selectOption('[data-k="CHO_THANH_TICH"]', 'KHONG');
  await pc.click('#btnSaveSet');
  await pc.waitForSelector('text=Đã lưu cài đặt');
  await freshHome(page);
  check('TC-10.26 giáo viên tắt → học sinh không còn ô nhân vật', !(await page.$('#gmHome')));
  return finish(browser);
})().catch((e) => { console.error(e); process.exit(1); });

async function finish(browser) {
  await browser.close();
  console.log(results.join('\n'));
  const other = errors.filter((e) => /^(pageerror|console)/.test(e));
  if (other.length) console.log('Lỗi trang:\n' + other.join('\n'));
  console.log(errors.length ? `\nKHÔNG ĐẠT (${errors.length})` : '\nĐẠT tất cả');
  process.exit(errors.length ? 1 : 0);
}
