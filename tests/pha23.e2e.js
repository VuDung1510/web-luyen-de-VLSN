// Pha 23 — Cuốn lịch của em: kiểm thử giao diện (docs/spec/pha-23-cuon-lich.md). Khoảng 40 giây.
// Cần dev-server MỚI:  PORT=8799 HS_MAU=8 BANK_ROWS=600 node tests/dev-server.js
//   PORT=8799 node tests/pha23.e2e.js [thư mục ảnh]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:' + (process.env.PORT || 8787);
const SHOTS = process.argv[2] || path.join(__dirname, 'screenshots-pha23');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], results = [];
const check = (name, cond, info) => { results.push((cond ? '✓ ' : '✗ ') + name + (cond || !info ? '' : ' — ' + info)); if (!cond) errors.push(name + (info ? ': ' + info : '')); };
const hook = (q) => fetch(BASE + '/__' + q).then((r) => r.json());
const shot = (p, name) => p.screenshot({ path: path.join(SHOTS, name), fullPage: true });
const tran = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const hash = (p) => p.evaluate(() => location.hash);
const cho = (p, ms) => p.waitForTimeout(ms);
const chu = (p, s) => p.$eval(s, (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
const DAY = 86400000;

async function moTrang(browser, w, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: w || 390, height: w > 700 ? 900 : 844 }, colorScheme: o.toi ? 'dark' : 'light', reducedMotion: o.em ? 'reduce' : 'no-preference', timezoneId: 'Asia/Ho_Chi_Minh', deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.taiFile = [];
  p.on('request', (r) => { if (/assets\//.test(r.url())) p.taiFile.push(r.url()); });
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|cdnjs\.cloudflare\.com/, (r) => r.fulfill({ status: 200, body: '' }));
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
  await cho(p, 300);
  for (let i = 0; i < 4 && await p.$('.overlay, .gm-dim'); i++) { await p.keyboard.press('Escape'); await cho(p, 150); }
}
async function lich(p, h) {
  await p.goto(BASE + '/' + (h || '#/thanh-tich/lich'));
  await p.reload();
  await p.waitForSelector('.cl-luoi', { timeout: 15000 });
  await p.waitForFunction(() => !document.querySelector('.sync-pill.show'), null, { timeout: 5000 }).catch(() => {});
  await cho(p, 500);
}
const xongLuu = (p) => p.waitForFunction(() => /Đã lưu/.test(document.getElementById('clLuu').textContent), null, { timeout: 8000 }).then(() => true, () => false);
/** Trong bốn ngày trước hôm nay (có thể vắt sang tháng trước) của em A: -1, -2, -4 đã học, -3 dùng thẻ. Trả true hoặc chữ sai. */
const docThu = (p) => p.evaluate(() => {
  const n = document.querySelector('.cl-nay').dataset.d, sai = [];
  [[1, 'đã học'], [2, 'đã học'], [3, 'dùng thẻ giữ lửa'], [4, 'đã học']].forEach(([k, c]) => {
    const e = document.querySelector(`[data-d="${new Date(Date.parse(n) - k * 864e5).toISOString().slice(0, 10)}"]`);
    if (e && !e.getAttribute('aria-label').includes(c)) sai.push(e.getAttribute('aria-label'));
  });
  return sai.length ? sai : true;
});
const nhanTo = (p) => p.$$eval('.cl-to .cl-nhan', (a) => a.map((e) => e.getAttribute('aria-label') + '|' + e.style.left + '|' + e.style.top + '|' + e.style.width + '|' + e.style.transform));

(async () => {
  const browser = await chromium.launch();
  await hook('tua?ms=' + (DAY - Date.now() % DAY)); // 07:00 giờ VN
  const [A, B, C, D] = (await hook('hs')).filter((x) => x.lop === '12A1' && x.pin !== '?');
  for (const [k, v] of [['CHO_THANH_TICH', 'CO'], ['CHO_LUYEN_TAP', 'CO'], ['CHO_HUY_HIEU', 'CO'], ['CHO_THU_THACH', 'CO'], ['CHO_NHIEM_VU', 'KHONG']]) await hook(`set?k=${k}&v=${v}`);
  for (const h of [A, B, C, D]) await hook(`xp?sid=${h.id}&xp=300&nhanVat=meo`);
  await hook(`ch?sid=${A.id}&so=3&max=9&the=1&hoc=-1,-2,-4&dung=-3`);
  await hook(`ch?sid=${B.id}&so=2&max=2&the=1&hoc=-1,-2`);
  await hook(`ch?sid=${D.id}&so=0&max=0&the=0&hoc=`);
  const nay = new Date((await hook('p16?m=now')).now + 7 * 3600e3).toISOString().slice(0, 10), d0 = +nay.slice(8);
  const de = (await hook('p16?m=de&ten=' + encodeURIComponent('Đề có hạn') + '&ket=' + encodeURIComponent(`${String(d0).padStart(2, '0')}/${nay.slice(5, 7)}/${nay.slice(0, 4)} 23:00`))).data;

  /* ---- em A: trang trí, lưu, ghi chú ---- */
  const emA = async () => {
    const p = await moTrang(browser, 390); await vao(p, A);
    check('TC-23.15 trang chủ không tải cuon-lich', !p.taiFile.some((u) => /cuon-lich/.test(u)));
    check('nhãn chuỗi ngày ở trang chủ dẫn tới Lịch', (await p.getAttribute('#stPill', 'href')) === '#/thanh-tich/lich');
    await lich(p, '#/thanh-tich/chuoi'); check('TC-23.11 #/thanh-tich/chuoi dẫn về Lịch', (await hash(p)) === '#/thanh-tich/lich', await hash(p));
    await lich(p, '#/thanh-tich/thu-thach'); check('TC-23.11 #/thanh-tich/thu-thach dẫn về Lịch', (await hash(p)) === '#/thanh-tich/lich', await hash(p));
    check('Thành tích còn ba thẻ: Nhân vật, Lịch, Huy hiệu', (await p.$$eval('.gm-tabs a', (a) => a.map((e) => e.textContent.trim()).join('|'))) === 'Nhân vật|Lịch|Huy hiệu');
    check('chưa học hôm nay: khung việc có nút Làm đề nhanh, ô hôm nay ghi "Hạn nộp" (đề có hạn hôm nay)', /đến lượt em/.test(await chu(p, '#clHomNay')) && await p.$('#clHomNay a.btn') && /Hạn nộp/.test(await chu(p, '.cl-nay')), await chu(p, '.cl-nay'));
    await p.click('.cl-nay'); check('bấm ngày có hạn: thấy tên đề, dẫn vào làm bài', (await p.getAttribute('#clNgay .cl-dsHan a', 'href').catch(() => '')) === '#/lam-bai/' + de.id, await chu(p, '#clNgay'));
    check('ngày đã học và ngày dùng thẻ đọc được bằng máy đọc màn hình', (await docThu(p)) === true, JSON.stringify(await docThu(p)));
    // ghi chú
    await p.fill('#clGhi', 'Quà <b>cô</b> & "me"'); await p.keyboard.press('Enter');
    check('TC-23.8 ghi chú lưu được', await xongLuu(p), await chu(p, '#clLuu'));
    await p.click('#clDong');
    // trang trí
    await p.click('#clTT'); await cho(p, 200);
    const con0 = +(await chu(p, '#clBen h3')).match(/\d+/)[0]; check('số nhãn = 4 + số ngày học', con0 === 7, String(con0));
    check('TC-23.5 ba tranh thưởng còn khóa, ba tranh sẵn mở', await p.click('[data-tab="tranh"]').then(() => p.$$eval('[data-tranh]', (a) => a.map((e) => +e.disabled).join(''))) === '000111');
    await p.click('[data-tranh="lab"]'); await p.click('[data-tab="giay"]'); await p.click('[data-giay="hong"]'); await p.click('[data-mau="tim"]'); await p.click('[data-dau="lua"]'); await p.click('[data-chu="tron"]');
    await p.click('[data-tab="nhan"]'); await p.click('[data-nhan="maytinh"]'); await cho(p, 500);
    const n = await p.$('.cl-nhan.cl-on'); await n.scrollIntoViewIfNeeded(); const q = await n.boundingBox(), x = q.x + q.width / 2, y = q.y + q.height / 2;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 60, y + 40, { steps: 6 }); await p.mouse.up();
    const q2 = await (await p.$('.cl-nhan.cl-on')).boundingBox(); check('kéo nhãn đi theo tay', Math.abs(q2.x - q.x + 60) < 5 && Math.abs(q2.y - q.y - 40) < 5, JSON.stringify([q, q2]));
    await p.focus('.cl-nhan.cl-on'); const truoc = (await nhanTo(p))[0]; await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown');
    check('phím mũi tên dời nhãn, giữ chỗ chọn', (await nhanTo(p))[0] !== truoc && await p.evaluate(() => document.activeElement.classList.contains('cl-nhan')));
    for (const v of ['xoay', 'to', 'nho']) await p.click(`[data-v="${v}"]`);
    await p.click('[data-nhan="sao"]'); await cho(p, 300); await p.click('[data-v="go"]'); check('gỡ nhãn trả lại số nhãn', (await chu(p, '#clBen h3')) === `Em còn ${con0 - 1} nhãn`, await chu(p, '#clBen h3'));
    await p.click('#clLui'); check('TC-23.6 hoàn tác lấy lại nhãn vừa gỡ', (await nhanTo(p)).length === 2); await p.click('#clLui'); check('hoàn tác lần nữa bỏ nhãn vừa dán', (await nhanTo(p)).length === 1);
    const cuoi = await nhanTo(p); await p.click('#clTT'); check('TC-23.6 bấm Trang trí xong thì lưu', await xongLuu(p), await chu(p, '#clLuu'));
    await shot(p, 'lich-A-390.png');
    const p2 = await moTrang(browser, 768, { toi: true }); await vao(p2, A); await lich(p2);
    check('TC-23.6 máy khác thấy y nguyên tranh, nhãn', JSON.stringify(await nhanTo(p2)) === JSON.stringify(cuoi) && /phòng thí nghiệm/i.test(await p2.$eval('.cl-tranh svg', (e) => e.getAttribute('aria-label') || '')), JSON.stringify([await nhanTo(p2), cuoi]));
    await p2.click('.cl-nay'); check('TC-23.8 ghi chú là chữ thường ở máy khác', (await p2.inputValue('#clGhi')) === 'Quà <b>cô</b> & "me"' && !(await p2.$('.cl-to b b, .cl-o b')), await p2.inputValue('#clGhi'));
    // mất mạng lúc lưu
    await p.route('**/exec', (r) => (/cuonLichLuu/.test(r.request().postData() || '') ? r.abort() : r.continue()));
    await p.click('#clTT'); await p.click('[data-tab="tranh"]'); await p.click('[data-tranh="bien"]'); await p.click('#clTT');
    await p.waitForFunction(() => /Chưa lưu được/.test(document.getElementById('clLuu').textContent), null, { timeout: 8000 }).catch(() => {});
    check('TC-23.9 mất mạng: báo chưa lưu được', /Chưa lưu được/.test(await chu(p, '#clLuu')), await chu(p, '#clLuu'));
    await p.unroute('**/exec'); await lich(p); await cho(p, 800);
    const tranh = (q3) => q3.evaluate(() => getComputedStyle(document.getElementById('cl')).getPropertyValue('--nen'));
    await lich(p2); check('TC-23.9 mở lại thì tự gửi, máy khác thấy bản mới', (await tranh(p)) === (await tranh(p2)) && !(await p.evaluate((id) => localStorage.getItem('ld_lich_nhap_' + id), A.id)), [await tranh(p), await tranh(p2)].join());
    // rời trang khi đang trang trí
    await p.click('#clTT'); await p.click('[data-nhan="meo"]'); await cho(p, 200); await p.click('.gm-tabs a[href="#/thanh-tich"]'); await cho(p, 900); await lich(p2);
    check('rời trang khi đang trang trí vẫn lưu', (await nhanTo(p2)).length === 2, String((await nhanTo(p2)).length));
    await p.context().close(); await p2.context().close();
  };
  /* ---- em B: học xong thì chọn nhãn thưởng ---- */
  const emB = async () => {
    await hook(`p16?m=lam&sid=${B.id}&de=${de.id}&phut=11`);
    const p = await moTrang(browser, 1280); await vao(p, B); await lich(p);
    check('TC-23.1 vừa học xong: ô hôm nay có dấu, mời chọn nhãn thưởng', await p.$('.cl-nay.cl-h') && (await p.$$('[data-thuong]')).length === 10);
    check('nhãn thưởng: còn 7 nhãn (4 + 3 ngày)', /còn 7 nhãn/.test(await chu(p, '#clThuong')), await chu(p, '#clThuong'));
    await shot(p, 'lich-thuong-1280.png');
    await p.click('[data-thuong="sao"]'); await cho(p, 700);
    const v = await p.evaluate(() => { const o = document.querySelector('.cl-nay').getBoundingClientRect(), n = document.querySelector('.cl-nhan').getBoundingClientRect(), x = n.left + n.width / 2, y = n.top + n.height / 2; return x > o.left && x < o.right && y > o.top && y < o.bottom + 4; });
    check('nhãn thưởng nằm ở ô hôm nay, lưu ngay', v && await xongLuu(p), await chu(p, '#clLuu'));
    await lich(p); check('đã nhận thì không mời lại', !(await p.$('#clThuong')) && (await nhanTo(p)).length === 1);
    await p.click('#clSau'); await cho(p, 300); check('tháng sau trang trí được, không có nút Sau nữa', await p.isDisabled('#clSau') && !(await p.isDisabled('#clTT')) && /chưa tới/.test(await chu(p, '#clThe')));
    await p.context().close();
  };
  /* ---- em C, D: cỡ màn hình, sáng tối, vùng chạm ---- */
  const co = (w, o, hs) => async () => {
    const p = await moTrang(browser, w, o); await vao(p, hs); await lich(p); const t = `${w}${o.toi ? '-toi' : ''}`;
    check(`TC-23.14 ${t}: không tràn ngang`, await tran(p));
    const nho = async (ten) => { const b = await p.$$eval('#cl button, #cl a, #cl summary, #cl input', (a) => a.filter((e) => e.offsetParent && !e.matches('.cl-nhan, .cl-o')).map((e) => [e.id || e.className || e.textContent.slice(0, 20), Math.round(e.getBoundingClientRect().height)]).filter((x) => x[1] < 44)); check(`TC-23.14 ${t}: ${ten} vùng chạm ≥ 44 px`, !b.length, JSON.stringify(b)); };
    await nho('xem lịch'); await p.click('.cl-o:not(.cl-nay)'); await nho('chi tiết ngày'); await shot(p, `lich-ngay-${t}.png`);
    await p.keyboard.press('Escape'); check(`${t}: Escape đóng chi tiết ngày`, !(await p.$('#clNgay')));
    await p.click('#clTT'); for (const k of ['nhan', 'tranh', 'giay']) { await p.click(`[data-tab="${k}"]`); await nho('trang trí ' + k); check(`${t}: thẻ ${k} không tràn`, await tran(p)); await shot(p, `lich-${k}-${t}.png`); }
    if (o.em) check('TC-23.14 giảm chuyển động: không có hiệu ứng', await p.$$eval('#cl *', (a) => a.every((e) => getComputedStyle(e).animationName === 'none')));
    await p.context().close();
  };
  await Promise.all([emA(), emB(), co(360, { toi: true, em: true }, C)(), co(768, {}, D)(), co(1280, { toi: true }, C)()]);
  await browser.close();
  console.log(results.join('\n'));
  console.log(errors.length ? `\nKHÔNG ĐẠT ${errors.length}:\n` + errors.join('\n') : `\n${results.length} mục đạt`);
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error(e); process.exit(1); });
