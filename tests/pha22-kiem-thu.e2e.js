// Pha 22 — Bớt phần trò chơi: KIỂM THỬ ĐỘC LẬP (docs/spec/pha-22-bot-tro-choi.md). Các góc tests/pha22.e2e.js chưa chạm.
// Cần dev-server MỚI:  PORT=9301 HS_MAU=8 BANK_ROWS=600 node tests/dev-server.js   (in ra mật khẩu quản trị)
//   PORT=9301 ADMIN_PW=… node tests/pha22-kiem-thu.e2e.js [thư mục ảnh]
// Mọi học sinh, tên, đề ở đây là dữ liệu giả trên máy chủ thử. "≈" = ghi nhận, không tính trượt.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha22-kt');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], results = [];
let so = 0;
const check = (name, cond, info) => { so++; results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + String(info).slice(0, 300))); if (!cond) errors.push(name + (info ? ': ' + String(info).slice(0, 300) : '')); };
const ghi = (s) => results.push('≈ ' + s);
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const E = encodeURIComponent;
const DAY = 86400000;
async function goi(action, body) {
  const r = await fetch(BASE + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ action }, body)) }).then((x) => x.json());
  if (!r.ok) throw new Error(action + ': ' + r.error);
  return r.data;
}
const vaoMay = async (h) => (await goi('loginPin', { studentId: h.id, pin: h.pin })).token;

const TEN_LA = 'Trần Thị O\'"Bé<b>&quot;x'; // tên hiện ở Nhóm, Hỏi đáp là từ cuối: O'"Bé<b>&quot;x
const TEN_LA_CUOI = 'O\'"Bé<b>&quot;x';
const TEN_DAI = 'Nguyễn Hoàng Phương Khánh Linh';

const moi = [];
async function moTrang(browser, w, dark) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w > 800 ? 800 : 844 }, deviceScaleFactor: w > 800 ? 1 : 2, colorScheme: dark ? 'dark' : 'light', timezoneId: 'Asia/Ho_Chi_Minh' });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errors.push(`pageerror ${w}: ` + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`console ${w}: ` + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
  moi.push(p);
  return p;
}
async function vao(p, hs) {
  await p.goto(BASE + '/');
  await p.waitForSelector(`#selClass option[value="${hs.lop}"]`, { state: 'attached' });
  await p.selectOption('#selClass', hs.lop);
  await p.waitForSelector(`#selStudent option[value="${hs.id}"]`, { state: 'attached' });
  await p.selectOption('#selStudent', hs.id);
  await p.fill('#pin', hs.pin);
  await p.click('#btnLogin');
  await p.waitForSelector('#homeMain');
  await boHop(p);
}
/** Mở lại hẳn trang (bỏ bộ nhớ đệm). */
async function toi(p, h, sel) {
  await p.evaluate(() => { App.clearCache(); });
  await p.goto(BASE + '/' + h);
  await p.reload();
  if (sel) await p.waitForSelector(sel);
  await p.waitForTimeout(250);
}
/** Đổi một công tắc ở CaiDat rồi cho các trang nhận cấu hình mới. */
async function congTac(k, v, ...ds) {
  await hook(`set?k=${k}&v=${v}`);
  for (const p of ds) {
    await p.evaluate(() => localStorage.removeItem('ld_pub'));
    await toi(p, '#/', '#homeMain');
    await p.waitForFunction(() => localStorage.getItem('ld_pub'));
    await boHop(p);
  }
}
/** Đi trong trang như bấm đường dẫn (giữ lịch sử của trình duyệt). */
async function di(p, h, sel) { await p.evaluate((x) => { location.hash = x; }, h); if (sel) await p.waitForSelector(sel); await p.waitForTimeout(150); }
const HOP = '.overlay, .gm-dim, .nv-dim';
async function boHop(p) { await p.waitForTimeout(200); for (let i = 0; i < 5 && await p.$(HOP); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(100); } }
const hash = (p) => p.evaluate(() => location.hash);
const nha = async (p) => /^#?\/?$/.test(await hash(p));
const soHop = (p) => p.$$eval(HOP, (l) => l.length);
const shot = (p, ten, full) => p.screenshot({ path: path.join(SHOTS, ten), fullPage: !!full });
const tran = (p) => p.evaluate(() => {
  const x = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) x.push('trang ' + document.documentElement.scrollWidth + '>' + innerWidth);
  document.querySelectorAll('.modal, .nv-sheet, .gm-modal').forEach((m) => { const r = m.getBoundingClientRect(); if (m.scrollWidth > m.clientWidth + 1 || r.right > innerWidth + 1 || r.left < -1) x.push('hộp ' + m.scrollWidth + '>' + m.clientWidth); });
  return x.join('; ');
});
const khongTran = async (p, ten) => { const t = await tran(p); check(ten + ' không tràn ngang', !t, t); };
const toast = (p) => p.evaluate(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '));
const trongHopTren = (p) => p.evaluate(() => [...document.querySelectorAll('.overlay')].pop().contains(document.activeElement));
async function buoc(ten, fn) { try { await fn(); } catch (e) { for (const [i, x] of moi.entries()) if (!x.isClosed()) await shot(x, `loi-${ten.replace(/[^\p{L}\d]+/gu, '-')}-${i}.png`).catch(() => {}); check(ten + ': chạy hết bước', false, String(e.message).split('\n').slice(0, 3).join(' ')); } }
const ANH_BAN = '#nhMem li:not(:has-text("(em)")) .gm-the-nut';
/** Bảng đổi: chọn nhóm Sửa lỗi → "Luyện lại câu đã sai" (nhiệm vụ vào thẳng đề luyện). */
async function chonCauSai(p) { const nh = await p.$('#nvSheet [data-nvcur="SUA_CAU"]'); if (nh) await nh.click(); await p.click('#nvSheet [data-nvmoi="CAU_SAI"]'); }
const dongThe = async (p) => { await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.overlay')); };

(async () => {
  const browser = await chromium.launch();
  const t0 = Date.now();

  /* ===== DỮ LIỆU GIẢ ===== */
  await hook('tua?ms=' + (DAY - Date.now() % DAY)); // 07:00 giờ VN
  for (const k of ['CHO_THANH_TICH', 'CHO_NHIEM_VU', 'CHO_LUYEN_TAP', 'CHO_HUY_HIEU', 'CHO_NHOM', 'CHO_HOI_DAP', 'CHO_THUONG_DIEM_CAO', 'CHO_XH_XP_TUAN']) await hook(`set?k=${k}&v=CO`);
  const [me, B, D, , C] = (await hook('hs')).filter((x) => x.pin !== '?'); // C (em thứ 5) chưa chọn nhân vật
  const MAU = { id: 'HS0001', lop: '12A1', pin: '0101' };
  const adm = (await goi('loginAdminPassword', { password: process.env.ADMIN_PW || '' })).token;
  const ds = await goi('adminListStudents', { token: adm });
  const doiTen = (h, hoTen) => { h.hoTen = hoTen; const s = (Array.isArray(ds) ? ds : ds.students).find((x) => x.id === h.id); return goi('adminSaveStudent', { token: adm, student: { id: h.id, hoTen, lop: h.lop, ngaySinh: s.ngaySinh } }); };
  await doiTen(B, TEN_LA);
  await doiTen(D, TEN_DAI);
  await hook(`xp?sid=${me.id}&xp=900&nhanVat=meo`);
  await hook(`xp?sid=${B.id}&xp=500&nhanVat=tuTien`);
  await hook(`xp?sid=${D.id}&xp=300&nhanVat=tinhTu`);
  await hook(`xp?sid=${MAU.id}&xp=50&nhanVat=meo`);
  await hook(`nh?ids=${[me, B, C, D].map((x) => x.id).join()}&ten=Photon&lop=12A1`);
  const de = async (q) => (await hook('p16?m=de&' + q)).data.id;
  const lam = (h, d, sai) => hook(`p16?m=lam&sid=${h.id}&de=${d}&sai=${sai || ''}&phut=11`);
  const TD = await de('loai=THI_DUA&ten=' + E('Thi đua tuần này'));
  const LT = await de('ten=' + E('Ôn tập Sóng cơ'));
  const KT1 = await de('n=20&loai=KIEM_TRA&ket=' + E('31/12/2099 21:00') + '&ten=KT1');
  const KT2 = await de('n=20&loai=KIEM_TRA&ket=' + E('31/12/2099 21:00') + '&ten=KT2');
  for (const h of [me, B, D, C]) { await lam(h, TD, '1'); await lam(h, LT, '1,2'); }
  for (const h of [me, D]) { await lam(h, KT1, '1,2,3,4,5,6,7,8,9,10'); await lam(h, KT2, '1,2'); } // Bứt phá → có nền tên
  // làm sai một đề nhanh → hôm sau đổi được "Sửa câu" lấy "Luyện lại câu đã sai" (nhiệm vụ vào thẳng đề luyện)
  for (const h of [me, B, D]) {
    const token = await vaoMay(h);
    const s = await goi('practiceStart', { token, kieu: 'NHANH', bai: ['Bài 4. Nhiệt dung riêng'] });
    const ans = {};
    s.questions.forEach((q) => { ans[q.stt] = q.loai === 'DS' ? ['D', 'D', 'D', 'D'] : q.loai === 'TL' ? '99999' : 'A'; });
    await hook('tua?ms=' + 9 * 60000);
    await goi('submitExam', { token, attemptToken: s.attemptToken, answers: ans });
  }
  const hoi = await goi('hoiDapHoi', { token: await vaoMay(me), key: LT + '#1', noiDung: 'Vì sao câu này lại ra đáp án A vậy các bạn?' });
  await goi('hoiDapGiang', { token: await vaoMay(B), id: hoi.id, noiDung: 'Chu kì chỉ phụ thuộc khối lượng và độ cứng thôi bạn nhé.' });
  await hook('tua?ms=' + DAY);
  await hook(`hh?sid=${me.id}&co=de1,d8&trung=de1&moi=d8&tl=1`);
  await hook(`hh?sid=${B.id}&co=de1,d8&trung=de1,d8&tl=1`);
  await hook(`hh?sid=${D.id}&co=de1,d8&trung=de1,d8&tl=1&moi=`);
  await hook(`hh?sid=${C.id}&co=de1&moi=de1&tl=1`);
  await hook(`xp?sid=${C.id}&xp=60`);
  await lam(MAU, TD, '1'); // Học Sinh Mẫu: nhiệm vụ hôm nay chỉ có một việc "làm đề", làm xong là xong hết
  await hook(`hh?sid=${MAU.id}&moi=`); // không còn huy hiệu mới: dòng "Xong hết" phải dẫn tới Thành tích
  const TEN_THAT = [me, B, D, C].map((h) => h.hoTen);

  /* ===== 390 px, sáng — em ===== */
  const p = await moTrang(browser, 390);
  await vao(p, me);
  moi.B = await moTrang(browser, 1280); // bạn B, máy tính
  await vao(moi.B, B);

  await buoc('Huy hiệu mới + còn nhiệm vụ', async () => {
    await toi(p, '#/', '#nvHome'); await boHop(p);
    const row = await p.textContent('#gmHome');
    check('Trang chủ có cả nhãn "Huy hiệu mới" và "Nhiệm vụ hôm nay: 0/N"', /Huy hiệu mới/.test(row) && /Nhiệm vụ hôm nay: 0\/\d/.test(row), row);
    await shot(p, '01-trang-chu-huy-hieu-moi.png', true);
    await p.click('#nvHome');
    await p.waitForSelector('#nvToday');
    check('Bấm dòng nhiệm vụ (còn nhãn huy hiệu): mở hộp, có "Xem huy hiệu mới"', await nha(p) && /Xem huy hiệu mới/.test(await p.textContent('.modal-actions')) && (await soHop(p)) === 1);
    check('Hộp: mọi nhiệm vụ có lý do và nút làm ngay', await p.$$eval('#nvToday .nv-it', (l) => l.length > 1 && l.every((x) => /Vì sao: \S/.test(x.textContent) && x.querySelector('.nv-go'))));
    await shot(p, '02-hop-huy-hieu-moi.png');
    await p.keyboard.press('Escape');
    check('Esc đóng hộp, trỏ về dòng ở trang chủ', !(await soHop(p)) && await p.evaluate(() => document.activeElement.id === 'gmHome'));
    await p.click('#gmHome .badge');
    await p.waitForSelector('#hhHero');
    check('Bấm nhãn "Huy hiệu mới": tới trang Huy hiệu, không mở hộp', (await hash(p)) === '#/thanh-tich/huy-hieu' && !(await p.$('#nvToday')), await hash(p));
    check('Trang Huy hiệu: có mục "Mới mở"', /Mới mở/.test(await p.textContent('#hhMoi')));
    await p.goBack(); await p.waitForSelector('#nvHome'); await boHop(p);
    check('Quay lại từ trang Huy hiệu: về trang chủ, không tự mở hộp', await nha(p) && !(await p.$('#nvToday')));
  });

  await buoc('Đổi nhiệm vụ', async () => {
    await toi(p, '#/', '#nvHome'); await boHop(p);
    await p.click('#gmHome'); await p.waitForSelector('#nvToday');
    check('Đã xem huy hiệu: hộp đổi thành "Xem Thành tích"', /Xem Thành tích/.test(await p.textContent('.modal-actions')));
    const truoc = await p.$$eval('#nvToday [data-nvma]', (l) => l.map((x) => x.dataset.nvma));
    await p.click('#nvDoiBtn');
    await p.waitForSelector('#nvSheet .nv-opt');
    check('Bảng đổi thay chỗ hộp (không chồng)', !(await p.$('.overlay')) && (await soHop(p)) === 1);
    await khongTran(p, '390 px: bảng đổi nhiệm vụ');
    await chonCauSai(p);
    await shot(p, '03-bang-doi.png');
    await p.click('#nvSwap');
    await p.waitForSelector('#nvToday');
    await p.waitForTimeout(500);
    const sau = await p.$$eval('#nvToday [data-nvma]', (l) => l.map((x) => x.dataset.nvma));
    check('Đổi xong: hộp hiện lại, có việc mới, bỏ việc cũ, hết nút Đổi', sau.includes('CAU_SAI') && sau.length === truoc.length && !sau.includes('SUA_CAU') && !(await p.$('#nvDoiBtn')) && (await soHop(p)) === 1, truoc + ' → ' + sau);
    await shot(p, '04-doi-xong.png');
    await p.keyboard.press('Escape');
    check('Đóng hộp sau khi đổi: trang chủ dùng được, bấm lại vẫn là việc mới', !(await soHop(p)));
    await p.click('#gmHome');
    check('Mở lại hộp: vẫn có việc mới', !!(await p.waitForSelector('#nvToday [data-nvma="CAU_SAI"]').catch(() => null)));
  });

  await buoc('Làm nhiệm vụ đề luyện từ hộp', async () => {
    if (!(await p.$('#nvToday'))) { await toi(p, '#/', '#nvHome'); await boHop(p); await p.click('#gmHome'); }
    const nut = '#nvToday [data-nvgo="CAU_SAI"]';
    await p.click(nut);
    await p.waitForSelector('#ptGoal');
    check('Hộp mục tiêu mở đè lên hộp nhiệm vụ', (await soHop(p)) === 2 && await trongHopTren(p));
    await shot(p, '05-hop-muc-tieu-de.png');
    let lot = 0;
    for (let i = 0; i < 10; i++) { await p.keyboard.press('Tab'); if (!(await trongHopTren(p))) lot++; }
    for (let i = 0; i < 10; i++) { await p.keyboard.press('Shift+Tab'); if (!(await trongHopTren(p))) lot++; }
    check('Tab / Shift+Tab luôn ở trong hộp mục tiêu', lot === 0, lot + ' lần lọt ra ngoài');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    check('Esc lần 1: đóng hộp mục tiêu, hộp nhiệm vụ còn, trỏ về nút vừa bấm', !(await p.$('#ptGoal')) && !!(await p.$('#nvToday')) && await p.evaluate((s) => document.activeElement === document.querySelector(s), nut));
    lot = 0;
    for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); if (!(await trongHopTren(p))) lot++; }
    check('Sau đó Tab ở lại trong hộp nhiệm vụ', lot === 0, lot);
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    check('Esc lần 2: đóng hộp nhiệm vụ', !(await soHop(p)));
    // Quay lại của trình duyệt khi hai hộp đang chồng
    await di(p, '#/lich-su'); await di(p, '#/', '#nvHome');
    await p.click('#gmHome'); await p.click(nut); await p.waitForSelector('#ptGoal');
    await p.goBack(); await p.waitForTimeout(500);
    check('Quay lại khi hai hộp chồng nhau: cả hai đóng, về màn trước', !(await soHop(p)) && (await hash(p)) === '#/lich-su', (await soHop(p)) + ' ' + await hash(p));
    await p.goForward(); await p.waitForSelector('#nvHome');
    await p.click('#gmHome'); await p.click(nut); await p.waitForSelector('#ptGoal');
    await p.fill('#ptGoal', '7');
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    if (await p.$('#ptGoal')) await p.click('.overlay:last-of-type .btn-primary');
    await p.waitForSelector('.timer');
    check('Vào bài: mọi hộp đóng, đúng màn làm bài', !(await soHop(p)) && (await hash(p)) === '#/luyen-tap/lam', (await soHop(p)) + ' ' + await hash(p));
    await shot(p, '06-vao-bai.png');
    // đang làm dở: bấm nhiệm vụ đề luyện thì báo, không vỡ
    await toi(p, '#/', '#nvHome');
    await p.click('#gmHome'); await p.click(nut); await p.waitForTimeout(300);
    check('Đang làm dở bài khác: báo rõ, không mở hộp mục tiêu', !(await p.$('#ptGoal')) && /làm dở/.test(await toast(p)), await toast(p));
    await p.evaluate(() => localStorage.removeItem('ld_attempt'));
  });

  await buoc('Địa chỉ cũ + Quay lại', async () => {
    await toi(p, '#/lich-su');
    await di(p, '#/thanh-tich/nhiem-vu', '#nvToday');
    check('Địa chỉ cũ khi đang ở màn khác: về trang chủ và mở hộp', await nha(p) && (await soHop(p)) === 1);
    await p.goBack(); await p.waitForTimeout(400);
    check('Quay lại: đóng hộp, về màn trước (không kẹt vòng)', (await hash(p)) === '#/lich-su' && !(await soHop(p)), await hash(p));
    await di(p, '#/', '#nvHome');
    check('Về trang chủ bình thường: hộp không tự mở lần nữa', !(await p.$('#nvToday')));
    await p.click('#gmHome'); await p.click('.modal-actions a[href="#/thanh-tich"]');
    await p.waitForSelector('#gmHero');
    await p.goBack(); await p.waitForSelector('#nvHome'); await p.waitForTimeout(300);
    check('Hộp → Xem Thành tích → Quay lại: về trang chủ, không còn hộp', await nha(p) && !(await soHop(p)));
  });

  /* ---- Nhóm: tên bạn có nháy, thẻ của em, nền tên ---- */
  await buoc('Thẻ bạn có tên đặc biệt', async () => {
    await toi(p, '#/nhom', '#nhMem li'); await boHop(p);
    const ds2 = await p.$$eval('#nhMem .who b', (l) => l.map((x) => x.textContent));
    check('Nhóm: tên có nháy, < >, & hiện đúng nguyên văn', ds2.includes(TEN_LA_CUOI), ds2.join(' | '));
    check('Nhóm: danh sách không có nền tên, huy hiệu trưng', !(await p.$('#nhMem .gm-td-nen, #nhMem .gm-hh')));
    await p.click(`#nhMem li:has-text("${TEN_LA_CUOI.replace(/"/g, '\\"')}") .gm-the-nut`);
    await p.waitForSelector('#theBan');
    check('Thẻ bạn: tên nguyên văn, không thành thẻ HTML', (await p.textContent('#theTen')) === TEN_LA_CUOI && !(await p.$('#theTen b')), await p.innerHTML('#theTen'));
    check('Thẻ bạn: đúng 2 huy hiệu trưng kèm tên, có cấp', (await p.$$eval('#theHh li b', (l) => l.filter((x) => x.textContent.trim()).length)) === 2 && /Cấp \d/.test(await p.textContent('#theBan')));
    await shot(p, '07-the-ban-ten-la.png');
    await khongTran(p, '390 px: thẻ bạn tên đặc biệt');
    await dongThe(p);
    const nhan = await p.evaluate(() => document.activeElement.getAttribute('aria-label'));
    check('Esc: trỏ về đúng ảnh vừa bấm, nhãn đọc đúng tên', nhan === 'Xem thẻ của ' + TEN_LA_CUOI, nhan);
    await p.click('#nhMem li:has(b:text-is("Giang")) .gm-the-nut');
    await p.waitForSelector('#theBan');
    check('Thẻ bạn chưa chọn nhân vật: có ô "?", cấp, không có huy hiệu trưng', !!(await p.$('#theBan .gm-gift')) && /Cấp \d/.test(await p.textContent('#theBan')) && !(await p.$('#theHh')) && !/undefined|null/.test(await p.innerHTML('#theBan')));
    await shot(p, '08-the-ban-chua-nhan-vat.png');
    await dongThe(p);
  });

  await buoc('Thẻ của em ở Nhóm, đổi nền tên', async () => {
    await p.click('#nhMem [aria-label="Xem thẻ của em"]');
    await p.waitForSelector('#theEm #tdNens');
    const co = await p.$$eval('#tdNens input', (l) => l.map((i) => i.value));
    check('Thẻ của em ở Nhóm: có chọn nền tên (chỉ nền đã mở) và "Chọn huy hiệu"', co.length >= 2 && co.length < 9 && !!(await p.$('#theEm a[href$="/trung"]')) && /🔒.*mở nền/.test(await p.textContent('#tdNenSau')), co.join());
    check('Thẻ của em ở Nhóm: có huy hiệu đang trưng', (await p.$$('#theEm #theHh li')).length === 1);
    await p.click(`#tdNens input[value="${co[1]}"]`);
    await p.waitForSelector(`#theTen .gm-td-nen.nen-${co[1]}`);
    await shot(p, '09-the-cua-em-nen.png');
    // mất mạng lúc chọn nền: báo, trả về nền cũ
    await p.route('**/exec', (r) => (/"action":"nenTenChon"/.test(r.request().postData() || '') ? r.abort() : r.fallback()));
    await p.click('#tdNens input[value=""]');
    await p.waitForFunction(() => /Không kết nối/.test([...document.querySelectorAll('.toast')].map((t) => t.textContent).join()));
    check('Mất mạng khi chọn nền: báo lỗi, giữ nền cũ, vẫn chọn lại được', !!(await p.$(`#theTen .nen-${co[1]}`)) && await p.isChecked(`#tdNens input[value="${co[1]}"]`) && await p.isEnabled('#tdNens input[value=""]'));
    await p.unroute('**/exec');
    await p.click('#theEm a[href$="/trung"]');
    await p.waitForSelector('#hhTrungSel');
    check('"Chọn huy hiệu": tới đúng trang, thẻ đóng', !(await soHop(p)));
    await p.goBack(); await p.waitForSelector('#nhMem'); await p.waitForTimeout(300);
    check('Quay lại: về Nhóm, thẻ không tự mở', !(await soHop(p)) && /nhom$/.test(await hash(p)), await hash(p));

    const q = moi.B;
    await toi(q, '#/nhom', '#nhMem li'); await boHop(q);
    check('Bạn mở Nhóm: tên em trong danh sách không có nền', !(await q.$('#nhMem .gm-td-nen')));
    await q.click('#nhMem [aria-label="Xem thẻ của An"]');
    await q.waitForSelector('#theBan');
    check('Bạn bấm ảnh em: thấy nền tên vừa chọn, không có chỗ sửa', !!(await q.$(`#theTen .nen-${co[1]}`)) && !(await q.$('#theBan input, #theBan a')));
    await khongTran(q, '1280 px: thẻ bạn');
    await shot(q, '10-ban-thay-nen-1280.png');
    await dongThe(q);
  });

  /* ---- Hỏi đáp ---- */
  await buoc('Hỏi đáp', async () => {
    const h = '#/hoi-dap/' + E(hoi.id);
    await toi(p, h, '#hdMsgs .gm-the-nut'); await boHop(p);
    check('Hỏi đáp: tên không có nền, không huy hiệu; ảnh là nút', !(await p.$('#hdMsgs .gm-td-nen, #hdMsgs .gm-hh')) && (await p.$$('#hdMsgs .gm-the-nut')).length === 2);
    const nutAnh = await p.$$eval('#hdMsgs .gm-the-nut', (l) => l.map((b) => { const r = b.getBoundingClientRect(), k = b.closest('.gm-hd-msg').getBoundingClientRect(), v = b.querySelector('.ava').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(v.top - k.top)]; }));
    check('Hỏi đáp: nút ảnh tròn, ảnh nằm ngang dòng tên (không bị kéo giãn theo chiều cao lời nhắn)', nutAnh.every((x) => Math.abs(x[0] - x[1]) <= 2 && x[2] <= 20), 'rộng, cao, cách đỉnh: ' + JSON.stringify(nutAnh));
    await p.click('#hdMsgs .gm-the-nut:not([aria-label="Xem thẻ của em"])');
    await p.waitForSelector('#theBan');
    check('Hỏi đáp: thẻ bạn giảng bài, tên nguyên văn', (await p.textContent('#theTen')) === TEN_LA_CUOI, await p.textContent('#theTen'));
    if (!(await p.$('#theHh'))) ghi('Hỏi đáp: thẻ bạn không có huy hiệu trưng (bạn đang trưng 2 cái, thẻ ở Nhóm thì có)');
    await shot(p, '11-hoi-dap-the-ban.png');
    await dongThe(p);
    let goiMay = 0;
    await p.route('**/exec', async (r) => { if (/"action":"xpMe"/.test(r.request().postData() || '')) { goiMay++; await new Promise((x) => setTimeout(x, 400)); } r.fallback(); });
    await p.click('#hdMsgs [aria-label="Xem thẻ của em"]');
    check('Hỏi đáp: thẻ của em mở ngay (đang tải), không để màn trống', !!(await p.waitForSelector('#theEm')) && !(await p.$('#theEm #tdNv')));
    await p.waitForSelector('#theEm #tdNens');
    check('Hỏi đáp: thẻ của em gọi máy chủ 1 lần, có nền và chỗ chọn', goiMay === 1 && !!(await p.$('#theTen .gm-td-nen')), 'gọi ' + goiMay);
    await p.waitForSelector('#theEm #theHh li', { timeout: 4000 }).catch(() => {});
    check('Hỏi đáp: thẻ của em có huy hiệu em đang trưng', (await p.$$('#theEm #theHh li')).length === 1, await p.textContent('#theEm'));
    await dongThe(p);
    // đóng thẻ trước khi máy chủ trả lời
    await p.click('#hdMsgs [aria-label="Xem thẻ của em"]'); await p.waitForSelector('#theEm');
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    check('Đóng thẻ khi đang tải: không hiện lại, không lỗi', !(await soHop(p)));
    await p.unroute('**/exec');
    // mất mạng
    await p.route('**/exec', (r) => (/"action":"xpMe"/.test(r.request().postData() || '') ? r.abort() : r.fallback()));
    await p.click('#hdMsgs [aria-label="Xem thẻ của em"]'); await p.waitForSelector('#theEm');
    await p.waitForFunction(() => !document.querySelector('.overlay'), null, { timeout: 6000 }).catch(() => {});
    check('Mất mạng khi mở thẻ của em: báo lỗi và đóng thẻ', !(await soHop(p)) && /Không kết nối/.test(await toast(p)), (await soHop(p)) + ' ' + await toast(p));
    await shot(p, '12-the-em-mat-mang.png');
    check('Sau lỗi: trỏ về ảnh vừa bấm', await p.evaluate(() => document.activeElement.getAttribute('aria-label') === 'Xem thẻ của em'));
    await p.unroute('**/exec');
    await toi(p, h, '#hdMsgs .gm-the-nut'); await boHop(p);
    await p.route('**/exec', (r) => (/"action":"nhomCuaEm"/.test(r.request().postData() || '') ? r.abort() : r.fallback()));
    await p.click('#hdMsgs [aria-label="Xem thẻ của em"]'); await p.waitForSelector('#theEm #tdNens');
    await p.waitForTimeout(1500);
    const tr = await p.textContent('#theEm');
    check('Mất mạng riêng phần huy hiệu: không báo sai "Em vào nhóm thì…" với em đã có nhóm', !/Em vào nhóm thì/.test(tr) && !/Đang tải/.test(tr), tr);
    await dongThe(p);
    await p.unroute('**/exec');
  });

  /* ---- Bảng xếp hạng ---- */
  await buoc('Bảng xếp hạng', async () => {
    const q = moi.B;
    for (const [w, de1, ten] of [[p, TD, 'Thi đua'], [p, LT, 'Luyện tập'], [q, TD, 'Thi đua (bạn xem)']]) {
      const emTen = w === p ? me.hoTen : B.hoTen;
      await toi(w, '#/bang-xep-hang/' + E(de1), '#xhList .gm-the-nut'); await boHop(w);
      const html = await w.innerHTML('#app');
      const lo = TEN_THAT.filter((t) => html.includes(t)).concat([me, B, D, C].filter((h) => html.includes(h.id)).map((h) => h.id));
      check(`${ten}: trang và dữ liệu nút không chứa tên thật, mã học sinh`, !lo.length, lo.join());
      check(`${ten}: danh sách tên không có nền`, !(await w.$('#xhList .gm-td-nen')));
      const the = await w.$$eval('#xhList li:not(.me) [data-the]', (l) => l.map((b) => JSON.parse(b.dataset.the)));
      check(`${ten}: dữ liệu bạn không kèm huy hiệu trưng, khung vàng (không đoán ra ai)`, the.length >= 1 && the.every((x) => !x.trung && !x.vang), JSON.stringify(the));
      const nen = the.filter((x) => x.nen).length;
      if (nen) ghi(`${ten}: thẻ của ${nen} bạn có nền tên (đặc tả cho phép; cùng nhân vật + cấp + nền thì bạn trong nhóm dễ đoán ra ai)`);
      await w.click('#xhList li:not(.me) .gm-the-nut');
      await w.waitForSelector('#theBan');
      const t = await w.textContent('#theBan');
      check(`${ten}: thẻ bạn chỉ có biệt danh, cấp; không huy hiệu trưng`, (await w.textContent('#theTen')) === the[0].ten && !(await w.$('#theHh')) && !TEN_THAT.some((x) => t.includes(x)), t);
      if (w === p) await shot(w, `13-xh-the-ban-${de1 === TD ? 'thi-dua' : 'luyen-tap'}.png`);
      await dongThe(w);
      await w.click('#xhList li.me .gm-the-nut');
      await w.waitForSelector('#theEm #tdNv');
      check(`${ten}: thẻ của em ở bảng không có phần huy hiệu trưng`, !(await w.$('#theEm #theHh, #theEm a[href$="/trung"]')));
      check(`${ten}: thẻ của em ở bảng dùng biệt danh`, !(await w.textContent('#theEm')).includes(emTen) && (await w.textContent('#theTen')).length > 2, await w.textContent('#theTen'));
      await dongThe(w);
    }
    const oTrong = await p.$$eval('#xhList li', (l) => l.filter((x) => !x.querySelector('.gm-the-nut') && x.querySelector('.ava')).length);
    if (oTrong) ghi('Bảng xếp hạng: bạn chưa chọn nhân vật có ô ảnh trống, không bấm được (ở Nhóm thì có ô "?" bấm được)');
    // bấm trúng vùng mở rộng 44 px của ảnh vẫn mở đúng thẻ
    await toi(p, '#/bang-xep-hang/kt-khong-co', '#app'); // đề không tồn tại: không vỡ
    check('Địa chỉ đề không có: báo lỗi tử tế, không vỡ', (await p.textContent('#app')).trim().length > 10);
  });

  /* ---- Em chưa chọn nhân vật ---- */
  await buoc('Em chưa chọn nhân vật', async () => {
    const c = await moTrang(browser, 390);
    await vao(c, C);
    await toi(c, '#/', '#gmHome'); await boHop(c);
    const row = await c.textContent('#gmHome');
    await shot(c, '14-chua-nhan-vat-trang-chu.png', true);
    check('Chưa chọn nhân vật: trang chủ mời chọn, có dòng nhiệm vụ', /Chọn bạn đồng hành/.test(row) && /Nhiệm vụ hôm nay/.test(row), row);
    if (await c.$('#gmHome .badge')) {
      await c.click('#gmHome .badge'); await c.waitForTimeout(500);
      check('Chưa chọn nhân vật: bấm nhãn "Huy hiệu mới" vẫn tới trang Huy hiệu', (await hash(c)) === '#/thanh-tich/huy-hieu', await hash(c));
      await toi(c, '#/', '#gmHome'); await boHop(c);
    } else check('Chưa chọn nhân vật: có nhãn "Huy hiệu mới" (dữ liệu bài thử)', false, row);
    await c.click('#nvHome'); await c.waitForTimeout(500);
    await shot(c, '14b-chua-nhan-vat-hop.png');
    check('Chưa chọn nhân vật: bấm dòng nhiệm vụ mở được hộp nhiệm vụ (đặc tả C2)', !!(await c.$('#nvToday')), 'tới ' + await hash(c));
    await c.goto('about:blank'); await c.goto(BASE + '/#/thanh-tich/nhiem-vu'); // tải trang mới, như bấm dấu trang đã lưu
    check('Mở thẳng địa chỉ cũ từ dấu trang (em chưa chọn nhân vật): về trang chủ, mở hộp', !!(await c.waitForSelector('#nvToday', { timeout: 3000 }).catch(() => null)));
    await boHop(c);
    await toi(c, '#/thanh-tich', '#gmHero'); await boHop(c);
    check('Chưa chọn nhân vật: trang Thành tích có đường mở "Thẻ của em" (đặc tả C1)', !!(await c.$('#gmHero [data-the]')));
    check('Chưa chọn nhân vật: 2 dòng cấp, không vỡ', (await c.$$('#gmPath li')).length === 2);
    await shot(c, '15-chua-nhan-vat-thanh-tich.png', true);
    await toi(c, '#/nhom', '#nhMem li'); await boHop(c);
    await c.click('#nhMem [aria-label="Xem thẻ của em"]');
    await c.waitForSelector('#theEm #tdNv');
    const t = await c.textContent('#theEm');
    check('Chưa chọn nhân vật: thẻ của em có ô "?", chỉ một dòng ghi nền sắp mở', !!(await c.$('#theEm .gm-gift')) && !(await c.$('#tdNens')) && /🔒 Bứt phá ở đề Kiểm tra/.test(t) && !/undefined|NaN|null/.test(t), t);
    check('Chưa trưng huy hiệu: ghi "Em chưa trưng huy hiệu nào"', /Em chưa trưng huy hiệu nào/.test(t));
    await khongTran(c, 'Chưa chọn nhân vật: thẻ của em');
    await shot(c, '16-chua-nhan-vat-the-em.png');
    await c.context().close();
  });

  /* ---- Xong hết nhiệm vụ ---- */
  await buoc('Xong hết nhiệm vụ', async () => {
    const m = await moTrang(browser, 390);
    await vao(m, MAU);
    await toi(m, '#/', '#nvHome'); await boHop(m);
    check('Làm xong thật: dòng trang chủ "Xong hết nhiệm vụ hôm nay"', /Xong hết nhiệm vụ hôm nay/.test(await m.textContent('#nvHome')), await m.textContent('#nvHome'));
    await shot(m, '17-xong-het.png', true);
    await m.click('#nvHome'); await m.waitForSelector('#gmHero');
    check('Xong hết: bấm dòng tới Thành tích, không mở hộp', (await hash(m)) === '#/thanh-tich' && !(await m.$('#nvToday')), await hash(m));
    await di(m, '#/thanh-tich/nhiem-vu', '#nvToday');
    check('Xong hết + địa chỉ cũ: hộp ghi "Xong hết rồi", không còn nút làm', /Xong hết rồi/.test(await m.textContent('#nvToday')) && !(await m.$('#nvToday .nv-go')));
    await m.context().close();
  });

  /* ---- 360 px tối, 1280 px sáng: đi hết các màn ---- */
  await buoc('360 px tối và 1280 px', async () => {
    const t = await moTrang(browser, 360, true);
    await vao(t, D);
    for (const [w, ten] of [[t, '360 tối'], [moi.B, '1280']]) {
      const f = ten.replace(' ', '-');
      await toi(w, '#/', '#nvHome'); await boHop(w);
      await khongTran(w, `${ten}: trang chủ`);
      await w.click('#gmHome'); await w.waitForSelector('#nvToday');
      await khongTran(w, `${ten}: hộp nhiệm vụ`);
      await shot(w, `18-hop-${f}.png`);
      await w.click('#nvDoiBtn'); await w.waitForSelector('#nvSheet .nv-opt');
      await khongTran(w, `${ten}: bảng đổi`);
      await shot(w, `19-doi-${f}.png`);
      await chonCauSai(w); await w.click('#nvSwap');
      await w.click('#nvToday [data-nvgo="CAU_SAI"]'); await w.waitForSelector('#ptGoal');
      await khongTran(w, `${ten}: hộp mục tiêu đè hộp nhiệm vụ`);
      await shot(w, `20-chong-${f}.png`);
      await w.click('#ptGoalSkip'); await w.waitForSelector('.timer');
      check(`${ten}: "Bỏ qua" mục tiêu → vào bài, mọi hộp đóng`, !(await soHop(w)));
      await w.evaluate(() => localStorage.removeItem('ld_attempt'));
      await toi(w, '#/thanh-tich', '#gmHero'); await boHop(w);
      await khongTran(w, `${ten}: trang Thành tích`);
      await w.click('#gmThe'); await w.waitForSelector('#theEm #tdNv');
      if (w === t) {
        await w.click('#tdNens label:nth-child(2) input'); await w.waitForSelector('#theTen .gm-td-nen');
        const c = await w.$eval('#theTen .gm-td-nen', (e) => [e.scrollWidth, e.clientWidth, e.textContent]);
        check(`${ten}: tên dài "${TEN_DAI}" trên nền hiện đủ, không bị cắt "…"`, c[0] <= c[1] + 1, c.join());
      }
      await khongTran(w, `${ten}: thẻ của em, tên dài`);
      check(`${ten}: tên trong thẻ là họ tên đầy đủ, nguyên văn`, (await w.textContent('#theTen')) === (w === t ? D : B).hoTen, await w.textContent('#theTen'));
      await shot(w, `21-the-em-${f}.png`);
      await dongThe(w);
      await toi(w, '#/nhom', '#nhMem li'); await boHop(w);
      await khongTran(w, `${ten}: Nhóm`);
      await w.click(w === t ? '#nhMem li:has-text("Bé") .gm-the-nut' : ANH_BAN); await w.waitForSelector('#theBan');
      await khongTran(w, `${ten}: thẻ bạn`);
      await shot(w, `22-the-ban-${f}.png`);
      await dongThe(w);
      await toi(w, '#/hoi-dap/' + E(hoi.id), '#hdMsgs .gm-the-nut'); await boHop(w);
      await khongTran(w, `${ten}: Hỏi đáp`);
      await toi(w, '#/bang-xep-hang/' + E(TD), '#xhList .gm-the-nut'); await boHop(w);
      await khongTran(w, `${ten}: bảng Thi đua`);
      await shot(w, `23-xep-hang-${f}.png`);
      await toi(w, '#/thanh-tich/huy-hieu', '#hhBo'); await boHop(w);
      await w.click('#hhBo > summary');
      await khongTran(w, `${ten}: Huy hiệu, bộ sưu tập mở`);
      await shot(w, `24-huy-hieu-${f}.png`, true);
    }
    await t.context().close();
  });

  /* ---- Tắt từng công tắc ---- */
  await buoc('Tắt CHO_NHIEM_VU', async () => {
    await congTac('CHO_NHIEM_VU', 'KHONG', p, moi.B);
    await toi(p, '#/', '#gmHome'); await boHop(p);
    check('Tắt nhiệm vụ: trang chủ không còn dòng nhiệm vụ', !(await p.$('#nvHome')) && !/Nhiệm vụ/.test(await p.textContent('#homeDs')));
    await p.click('#gmHome'); await p.waitForSelector('#gmHero');
    check('Tắt nhiệm vụ: bấm dòng nhân vật tới Thành tích', (await hash(p)) === '#/thanh-tich' && !(await soHop(p)));
    await di(p, '#/thanh-tich/nhiem-vu', '#homeMain'); await p.waitForTimeout(400);
    check('Tắt nhiệm vụ: địa chỉ cũ chỉ về trang chủ', await nha(p) && !(await p.$('#nvToday')), await hash(p));
    await congTac('CHO_NHIEM_VU', 'CO', p, moi.B);
  });
  await buoc('Tắt CHO_HUY_HIEU', async () => {
    await congTac('CHO_HUY_HIEU', 'KHONG', p, moi.B);
    await toi(p, '#/nhom', '#nhMem li'); await boHop(p);
    await p.click('#nhMem li:has-text("Bé") .gm-the-nut'); await p.waitForSelector('#theBan');
    check('Tắt huy hiệu: thẻ bạn không có huy hiệu, vẫn có cấp', !(await p.$('#theHh')) && /Cấp \d/.test(await p.textContent('#theBan')));
    await dongThe(p);
    await p.click('#nhMem [aria-label="Xem thẻ của em"]'); await p.waitForSelector('#theEm #tdNv');
    check('Tắt huy hiệu: thẻ của em không có phần huy hiệu, vẫn chọn được nền', !/[Hh]uy hiệu/.test(await p.textContent('#theEm')) && !!(await p.$('#tdNens')));
    await shot(p, '25-tat-huy-hieu.png');
    await dongThe(p);
    await di(p, '#/thanh-tich/huy-hieu/trung', '#gmHero');
    check('Tắt huy hiệu: địa chỉ Huy hiệu về trang Thành tích', (await hash(p)) === '#/thanh-tich' && !(await p.$('#hhTrungSel')), await hash(p));
    await di(p, '#/', '#nvHome'); await p.click('#gmHome'); await p.waitForSelector('#nvToday');
    check('Tắt huy hiệu: hộp nhiệm vụ vẫn mở, nút là "Xem Thành tích"', /Xem Thành tích/.test(await p.textContent('.modal-actions')) && !(await p.$('.modal-actions a[href*="huy-hieu"]')));
    await boHop(p);
    await congTac('CHO_HUY_HIEU', 'CO', p, moi.B);
  });
  await buoc('Tắt CHO_THUONG_DIEM_CAO', async () => {
    await congTac('CHO_THUONG_DIEM_CAO', 'KHONG', p, moi.B);
    await toi(p, '#/thanh-tich', '#gmThe'); await boHop(p);
    await p.click('#gmThe'); await p.waitForSelector('#theEm #theTen');
    check('Tắt thưởng điểm cao: thẻ của em không có nền tên, vẫn có huy hiệu', !(await p.$('#theEm #tdNv, #theEm .gm-td-nen, #theEm .td-vang')) && !!(await p.$('#theEm a[href$="/trung"]')));
    await shot(p, '26-tat-thuong.png');
    await dongThe(p);
    await toi(moi.B, '#/nhom', '#nhMem li'); await boHop(moi.B);
    await moi.B.click('#nhMem [aria-label="Xem thẻ của An"]'); await moi.B.waitForSelector('#theBan');
    check('Tắt thưởng điểm cao: bạn mở thẻ em, không có nền', !(await moi.B.$('#theBan .gm-td-nen, #theBan .td-vang')));
    await dongThe(moi.B);
    await congTac('CHO_THUONG_DIEM_CAO', 'CO', p, moi.B);
  });
  await buoc('Tắt CHO_NHOM', async () => {
    await congTac('CHO_NHOM', 'KHONG', p, moi.B);
    await toi(p, '#/thanh-tich', '#gmThe'); await boHop(p);
    await p.click('#gmThe'); await p.waitForSelector('#theEm #tdNv');
    check('Tắt nhóm: thẻ của em không mời trưng huy hiệu, vẫn chọn nền', !(await p.$('#theEm a[href$="/trung"]')) && !!(await p.$('#tdNens')));
    await shot(p, '27-tat-nhom.png');
    await p.keyboard.press('Escape');
    await toi(p, '#/nhom', '#homeMain'); await boHop(p);
    check('Tắt nhóm: #/nhom về trang chủ, hộp nhiệm vụ vẫn mở được', !(await p.$('#nhMem')) && !!(await p.click('#gmHome').then(() => p.waitForSelector('#nvToday'))));
    await p.click('.modal-actions [data-close]');
    await toi(p, '#/thanh-tich/huy-hieu', '#hhHero'); await boHop(p);
    check('Tắt nhóm: trang Huy hiệu vẫn chạy', /Huy hiệu của em/.test(await p.textContent('#hhHero')));
    await toi(p, '#/thanh-tich/huy-hieu/trung', '#app .card'); await boHop(p);
    check('Tắt nhóm: trang chọn huy hiệu trưng không vỡ', !(await p.$('.empty:has-text("Có lỗi")')));
    await congTac('CHO_NHOM', 'CO', p, moi.B);
  });

  console.log(results.join('\n'));
  await browser.close();
  console.log(`\n${so} kiểm tra, ${results.filter((x) => x[0] === '✗').length} trượt, ${Math.round((Date.now() - t0) / 1000)} giây`);
  if (errors.length) { console.error('\nPHA 22 KIỂM THỬ KHÔNG ĐẠT:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('PHA 22 KIỂM THỬ ĐẠT');
})().catch((e) => { console.log(results.join('\n')); console.error(e); process.exit(1); });
