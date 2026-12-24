// Kiểm thử độc lập Pha 20 mục D (vai KIỂM THỬ), viết từ đặc tả docs/spec/pha-20-don-giao-dien.md, TC-20.11 → 20.14.
//   node tests/pha20b-kiem-thu.e2e.js [thư mục ảnh]     tự bật hai dev-server ở PORT, PORT_OLD (mặc định 8862, 8863); chừng 1 phút.
// Lỗi đã báo cáo (KT-1…KT-4, docs/bao-cao/pha-20d-kiem-thu.md) mặc định tính là không đạt; GHI_NHAN=1 thì chỉ in "GHI NHẬN".
// Học sinh, đề và PIN đều giả, tạo lúc chạy.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = +process.env.PORT || 8862, PORT_OLD = +process.env.PORT_OLD || (process.env.PORT ? PORT + 1 : 8863);
const SHOTS = process.argv[2] || process.env.SHOTS || path.join(require('os').tmpdir(), 'pha20b-kiem-thu');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], notes = [];
let n = 0, choLoiMang = false;
const check = (ten, dat, tin) => { n++; if (!dat) errors.push(ten + (tin ? ': ' + tin : '')); console.log(`${dat ? '✓' : '✗'} ${ten}${dat || !tin ? '' : ' — ' + tin}`); };
const checkLoi = (ma, ten, dat, tin) => { if (dat || !process.env.GHI_NHAN) return check(`[${ma}] ${ten}`, dat, tin); notes.push(`${ma} — ${ten}${tin ? ': ' + tin : ''}`); };
const J = JSON.stringify;

/* ---------- máy chủ, học sinh, đề ---------- */
const procs = [];
function moMayChu(port, env) {
  return new Promise((ok, loi) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'dev-server.js'), String(port)], { env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
    procs.push(p);
    let out = '';
    p.stdout.on('data', (d) => { out += d; const m = out.match(/mật khẩu: (\S+)\)/); if (m) ok({ pw: m[1], B: 'http://localhost:' + port }); });
    p.stderr.on('data', (d) => { out += d; });
    p.on('exit', (c) => loi(new Error('dev-server thoát ' + c + ': ' + out.slice(-400))));
  });
}
async function api(B, action, body) {
  const r = await (await fetch(B + '/exec', { method: 'POST', body: J(Object.assign({ action }, body)) })).json();
  if (!r.ok) throw new Error(action + ': ' + r.error);
  return r.data;
}
const tua = (B, phut) => fetch(B + '/__tua?ms=' + Math.round(phut * 60000));
let soEm = 0;
async function em(S, ten) {
  const d = String(1 + (soEm++ % 28)).padStart(2, '0');
  const r = await api(S.B, 'adminSaveStudent', { token: S.tok, student: { hoTen: 'Em ' + ten, lop: '12A1', ngaySinh: d + '/06/2008' } });
  return { id: r.id, lop: '12A1', pin: d + '06' };
}
const vaoApi = async (B, h) => (await api(B, 'loginPin', { studentId: h.id, pin: h.pin })).token;
const KHOA = 'BDCA';
const dapAn = (i) => (i < 18 ? KHOA[i % 4] : i < 22 ? 'DSSD' : String(i * 2 + 1));
/** 28 câu tự soạn: 18 trắc nghiệm, 4 đúng/sai, 6 trả lời ngắn. */
const DE28 = Array.from({ length: 28 }, (_, i) => Object.assign({ dapAn: dapAn(i) },
  i < 18 ? { loai: 'TN', chuDe: ['Dao động cơ', 'Sóng cơ', 'Vật lí nhiệt'][i % 3], mucDo: 'TH', noiDung: `Một chất điểm dao động điều hòa trên đoạn thẳng dài ${10 + i} cm, mỗi phút thực hiện được ${30 + i} dao động toàn phần. Tốc độ cực đại của chất điểm gần giá trị nào nhất?`, A: `${i + 5} cm/s`, B: `${i + 15} cm/s`, C: `${i + 25} cm/s`, D: `${i + 35} cm/s`, loiGiai: 'Tốc độ cực đại bằng tích của tần số góc và biên độ.' }
    : i < 22 ? { loai: 'DS', chuDe: 'Khí lí tưởng', mucDo: 'VD', noiDung: `Khối khí thực hiện quá trình đẳng áp số ${i + 1}. Xét các phát biểu.`, A: 'Thể tích tăng khi nhiệt độ tăng.', B: 'Áp suất tăng khi nhiệt độ tăng.', C: 'Khối lượng riêng không đổi.', D: 'Khí nhận nhiệt khi dãn.', loiGiai: 'Dùng phương trình trạng thái.' }
      : { loai: 'TL', chuDe: 'Điện học', mucDo: 'VDC', noiDung: `Tính cường độ dòng điện trong mạch số ${i + 1} theo mA.`, loiGiai: 'Thay số vào định luật Ôm.' }));
/** Bài làm: dung(i) câu nào đúng; phan(i) câu đúng/sai được 2/4 ý; trong(i) câu bỏ trống. */
function bai(dung, them) {
  them = them || {};
  const a = {};
  for (let i = 0; i < 28; i++) {
    if (them.trong && them.trong(i)) continue;
    const dap = dapAn(i);
    if (them.phan && them.phan(i)) a[i + 1] = ['D', 'D', 'D', 'D'];
    else if (dung(i)) a[i + 1] = i >= 18 && i < 22 ? dap.split('') : dap;
    else a[i + 1] = i < 18 ? KHOA[(i + 1) % 4] : i < 22 ? ['S', 'D', 'D', 'S'] : '777';
  }
  return a;
}
const taoDe = async (S, them) => (await api(S.B, 'adminSaveExam', { token: S.tok, exam: Object.assign({ tieuDe: 'Đề kiểm thử 28 câu', lop: '', thoiGian: 15, trangThai: 'MO', soLanLam: 9, hienLoiGiai: 'NGAY', ketThuc: '' }, them), questions: DE28 })).id;
async function nop(B, h, examId, answers, phut) {
  const token = await vaoApi(B, h), s = await api(B, 'startExam', { token, examId, mucTieu: 8 });
  await tua(B, phut || 10);
  return api(B, 'submitExam', { token, attemptToken: s.attemptToken, answers });
}
/** Bài luyện tự tạo; soDung câu đầu làm đúng, còn lại sai; ds = chỉ câu đúng/sai (câu sai vẫn đúng 3/4 ý); boTrong = nộp trắng. */
async function luyen(B, h, soDung, o) {
  o = o || {};
  const token = await vaoApi(B, h), m = await api(B, 'practiceMeta', { token });
  const s = await api(B, 'practiceStart', { token, kieu: 'TU_TAO', bai: m.cay.map((c) => c.bai), so: { TN: o.ds ? 0 : 10, DS: o.ds ? 5 : 0, TL: 0 }, phut: 10 });
  const qids = JSON.parse(Buffer.from(s.attemptToken.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).qids;
  const dap = await (await fetch(B + '/__nrdap?ma=' + encodeURIComponent(qids.join(',')))).json(), a = {};
  if (!o.boTrong) s.questions.forEach((q, i) => { const d = dap[qids[i]].dap; a[q.stt] = i < soDung ? d : o.ds ? [d[0] === 'D' ? 'S' : 'D'].concat(d.slice(1)) : d === 'A' ? 'B' : 'A'; });
  await tua(B, o.phut || 6);
  return api(B, 'submitExam', { token, attemptToken: s.attemptToken, answers: a });
}

/* ---------- trình duyệt ---------- */
let browser;
async function trang(w, h, toi) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: toi ? 'dark' : 'light', timezoneId: 'Asia/Ho_Chi_Minh' });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.gui = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !(choLoiMang && /Failed to load resource/.test(m.text()))) errors.push('console: ' + m.text()); });
  p.on('request', (r) => { if (/\/exec$/.test(r.url())) try { p.gui.push(JSON.parse(r.postData())); } catch (e) { /* bỏ qua */ } });
  await p.route(/^https:\/\//, (r) => r.fulfill({ status: 200, body: '' }));
  return p;
}
async function vao(p, B, h) {
  await p.goto(B + '/');
  await p.waitForSelector(`#selClass option[value="${h.lop}"]`, { state: 'attached' }); await p.selectOption('#selClass', h.lop);
  await p.waitForSelector(`#selStudent option[value="${h.id}"]`, { state: 'attached' }); await p.selectOption('#selStudent', h.id);
  await p.fill('#pin', h.pin); await p.click('#btnLogin'); await p.waitForSelector('#homeMain');
}
async function toi(p, B, hash, sel) {
  await p.evaluate(() => App.clearCache());
  await p.goto(B + '/' + hash); await p.reload(); await p.waitForSelector(sel);
  await p.waitForFunction(() => !document.querySelector('main .skeleton, main .spinner'));
  await p.waitForTimeout(300);
}
/** Mở trang kết quả như lúc vừa nộp (r = trả lời của máy chủ). */
async function moKq(p, B, r) {
  await p.goto(B + '/#/luyen-tap'); await p.waitForTimeout(200);
  await p.evaluate((v) => { App.store.set('ld_lastResult', v); location.hash = '#/ket-qua/' + encodeURIComponent(v.id); }, r);
  await p.waitForSelector('main .score-ring'); await p.waitForTimeout(700);
  if (await p.$('#gmLvOk')) await p.click('#gmLvOk'); // bảng chúc mừng lên cấp
}
const chu = (p, s) => p.$eval(s, (e) => e.innerText.replace(/\s+/g, ' ').trim()).catch(() => '');
const chup = (p, ten, ca) => p.screenshot({ path: path.join(SHOTS, ten + '.png'), fullPage: !!ca });
const tran = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const man = (p) => p.evaluate(() => +(document.documentElement.scrollHeight / window.innerHeight).toFixed(1));
const cauHien = (p) => p.$$eval('#rvDetail .q', (q) => q.filter((x) => x.offsetParent).length);
const day = (p, s) => p.$eval(s, (e) => Math.round(e.getBoundingClientRect().bottom));
const the = (p) => p.$$eval('main .card', (c) => c.map((x) => x.id).filter(Boolean));
const lenh = (p, ten) => p.gui.filter((x) => x.action === ten);
/** Chữ trong màu nền phẳng có tương phản dưới 4,5 (chữ lớn: 3), sai số 0,05. */
const tuongPhan = (p, goc) => p.evaluate((goc) => {
  const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const doc = (s) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const tron = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const sang = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const ra = new Set(), w = document.createTreeWalker(document.querySelector(goc), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const e = w.currentNode.parentElement, t = w.currentNode.data.trim();
    if (!t || !e.offsetParent || e.closest('[disabled], svg')) continue;
    const lop = []; let anh = false;
    for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none') anh = true; const c = doc(s.backgroundColor); if (c[3] > 0) lop.push(c); if (c[3] === 1) break; }
    if (anh) continue;
    const nen = lop.reverse().reduce((a, c) => tron(c, a), [255, 255, 255, 1]), s = getComputedStyle(e), a = sang(tron(doc(s.color), nen)), b = sang(nen);
    const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), co = parseFloat(s.fontSize), lon = co >= 24 || (co >= 18.66 && +s.fontWeight >= 700);
    if (k < (lon ? 3 : 4.5) - 0.05) ra.add(t.slice(0, 30) + ' ' + k.toFixed(2));
  }
  return [...ra];
}, goc);
const nopTrenWeb = async (p) => { await p.click('#btnSubmit'); await p.click('[data-close="ok"]'); await p.waitForSelector('.score-ring'); await p.waitForTimeout(600); };

/* ---------- TC-20.11: Sửa câu sai vào thẳng bài ---------- */
async function d1(S) {
  console.log('\n== TC-20.11 Sửa câu sai một nút ==');
  const B = S.B;
  const CHO = [['trang chủ', '#/', '#homeSua[data-suacau]', 'dblclick'], ['Luyện tập', '#/luyen-tap', '#ptSua', 'click'], ['Sổ tay', '#/so-tay', '[data-nbstart="SUA_CAU"]', 'dblclick']];
  let p;
  for (const [ten, hash, sel, cach] of CHO) {
    const h = await em(S, 'Sửa ' + ten);
    await luyen(B, h, 0, { boTrong: true });
    if (p) await p.context().close();
    p = await trang(390, 844); await vao(p, B, h); await toi(p, B, hash, sel); p.gui.length = 0;
    await p[cach](sel); await p.waitForSelector('.timer'); await p.waitForTimeout(300);
    const g = lenh(p, 'practiceStart');
    check(`TC-20.11 ${ten}: ${cach === 'click' ? 'bấm' : 'bấm đúp'} vào thẳng bài 5 câu, một lệnh, không hỏi mục tiêu`, g.length === 1 && g[0].mau === 'SUA_CAU' && !('mucTieu' in g[0]) && (await p.$$('.q')).length === 5 && !(await p.$('.overlay, #ptGoal')), J(g));
  }
  await p.goBack(); await p.waitForSelector('#homeMain');
  check('TC-20.11 nút Back giữa bài: về trang chủ, bài còn đó để làm tiếp', /Tiếp tục làm bài/.test(await chu(p, '#homeMain')) && !!(await p.evaluate(() => localStorage.getItem('ld_attempt'))));
  await toi(p, B, '#/so-tay', '[data-nbstart="SUA_CAU"]'); p.gui.length = 0;
  await p.click('[data-nbstart="SUA_CAU"]'); await p.waitForSelector('.toast');
  check('TC-20.11 đang dở bài khác: báo, không mở bài mới', /đang làm dở/.test(await chu(p, '.toast')) && !lenh(p, 'practiceStart').length, await chu(p, '.toast'));
  await toi(p, B, '#/', '#homeMain'); await p.click('#homeMain .btn-primary'); await p.waitForSelector('.timer'); await nopTrenWeb(p);

  await toi(p, B, '#/lam-bai/DEMAU', '#btnStart');
  check('TC-20.11 đề thi vẫn có ô mục tiêu', !!(await p.$('#goal')));
  await toi(p, B, '#/luyen-tap', '#ptQuick'); p.gui.length = 0;
  await p.click('#ptQuick'); await p.waitForSelector('#ptGoal'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  check('TC-20.11 Đề nhanh vẫn hỏi mục tiêu; Esc thì thôi', !lenh(p, 'practiceStart').length && !(await p.$('.overlay')));
  await p.click('#ptBuilder > summary'); await p.check('.pt-ch >> nth=0'); await p.click('#ptStart');
  check('TC-20.11 Tự tạo đề vẫn hỏi mục tiêu', !!(await p.waitForSelector('#ptGoal').catch(() => null))); await p.keyboard.press('Escape');
  const h2 = await em(S, 'Ôn Lỗi'); await luyen(B, h2, 0, { boTrong: true });
  const tk = await vaoApi(B, h2), nb = await api(B, 'notebook', { token: tk });
  await api(B, 'notebookTag', { token: tk, items: nb.items.map((x) => ({ key: x.key, ma: 'CONG_THUC', y: '' })) });
  await p.context().close(); p = await trang(390, 844); await vao(p, B, h2); await toi(p, B, '#/so-tay', '[data-nbstart="MOT_LOI"]'); p.gui.length = 0;
  await p.click('[data-nbstart="MOT_LOI"] >> nth=0'); await p.waitForSelector('#ptGoal'); await p.click('#ptGoalSkip'); await p.waitForSelector('.timer');
  check('TC-20.11 "Ôn lỗi này" vẫn hỏi mục tiêu rồi mới vào bài', lenh(p, 'practiceStart').length === 1 && lenh(p, 'practiceStart')[0].mau === 'MOT_LOI');
  await p.context().close();
  const h3 = await em(S, 'Mất Mạng'); await luyen(B, h3, 0, { boTrong: true });
  p = await trang(390, 844); await vao(p, B, h3); await toi(p, B, '#/', '#homeSua[data-suacau]');
  choLoiMang = true;
  await p.route(/\/exec$/, (r) => (/practiceStart/.test(r.request().postData() || '') ? r.abort() : r.continue()));
  await p.click('#homeSua'); await p.waitForSelector('.toast', { timeout: 30000 });
  await p.unroute(/\/exec$/); choLoiMang = false;
  await p.click('#homeSua'); await p.waitForSelector('.timer');
  check('TC-20.11 mất mạng khi bấm: báo lỗi, có mạng bấm lại vào được', (await p.$$('.q')).length === 5);
  await p.context().close();
}

/* ---------- TC-20.12: trang kết quả ---------- */
async function d2(S) {
  console.log('\n== TC-20.12 Trang kết quả ==');
  const B = S.B, de = await taoDe(S), h = await em(S, 'Kết Quả');
  // đúng 10: câu 1, 4, 7…; câu 20, 21 được 2/4 ý; câu 6, 27 bỏ trống
  const r = await nop(B, h, de, bai((i) => i % 3 === 0, { phan: (i) => i === 19 || i === 20, trong: (i) => i === 5 || i === 26 }));
  for (const [w, cao, toiMau] of [[360, 740, true], [390, 844, false], [1280, 800, true], [1280, 800, false]]) {
    const p = await trang(w, cao, toiMau), ten = `${w} px nền ${toiMau ? 'tối' : 'sáng'}`;
    await vao(p, B, h); await moKq(p, B, r);
    const nut = await p.$eval('[data-showwrong]', (b) => { const k = b.getBoundingClientRect(); return { chu: b.innerText.trim(), day: Math.round(k.bottom), cao: Math.round(k.height) }; });
    check(`TC-20.12 ${ten}: nút "Xem lời giải 18 câu chưa đúng" trong màn đầu, cao từ 44 px`, /Xem lời giải 18 câu chưa đúng/.test(nut.chu) && nut.day <= cao && nut.cao >= 44, J(nut));
    const khoi = await p.evaluate(() => { const y = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top : NaN; }; return [y('.score-ring'), y('#nbResult'), y('.goal-card'), y('#gmXp'), y('.part-cards'), y('#rvThem'), y('#rvDetail')]; });
    check(`TC-20.12 ${ten}: thứ tự điểm, Sổ tay, mục tiêu, XP, từng phần, hai mục gập`, khoi.every((y, i) => !i || y > khoi[i - 1]), J(khoi));
    check(`TC-20.12 ${ten}: không quá 6 màn, không tràn ngang, chi tiết đang thu`, (await man(p)) <= 6 && (await tran(p)) <= 0 && (await cauHien(p)) === 0 && !(await p.$eval('#rvThem', (d) => d.open)), `${await man(p)} màn, tràn ${await tran(p)}`);
    await chup(p, `d2-${w}-${toiMau ? 'toi' : 'sang'}`, true);
    await p.click('[data-showwrong]'); await p.waitForTimeout(w === 390 ? 1800 : 900);
    check(`TC-20.12 ${ten}: bấm nút hiện đúng 18 câu kèm lời giải`, (await cauHien(p)) === 18 && /Lời giải/.test(await chu(p, '#rv-2')), String(await cauHien(p)));
    const mo = await tuongPhan(p, 'main');
    check(`TC-20.12 ${ten}: chữ đủ tương phản, mở ra vẫn không tràn`, !mo.length && (await tran(p)) <= 0, mo.join(' ; '));
    if (w === 390) {
      const cheBoi = await p.evaluate(() => ({ dauTrang: Math.round(document.querySelector('.topbar').getBoundingClientRect().bottom), tieuDe: Math.round(document.querySelector('#rvDetail h2').getBoundingClientRect().top), loc: Math.round(document.querySelector('#rvDetail .seg').getBoundingClientRect().top) }));
      await chup(p, 'kt1-tieu-de-bi-che');
      checkLoi('KT-1', 'bấm "Xem lời giải…": tiêu đề và nút lọc không bị thanh đầu trang che', cheBoi.tieuDe >= cheBoi.dauTrang - 1 && cheBoi.loc >= cheBoi.dauTrang - 1, J(cheBoi));
      await p.evaluate(() => window.scrollTo(0, 0)); await p.click('#rvDetail [data-rvfilter="all"]');
      check('TC-20.12 "Tất cả" hiện đủ 28 câu', (await cauHien(p)) === 28);
      await p.click('[data-jump="21"]'); await p.waitForTimeout(1500);
      check('TC-20.12 bấm "Câu 21": tới đúng câu, không bị che', await p.$eval('#rv-21', (e) => { const y = e.getBoundingClientRect().top; return y >= 55 && y < 300; }));
    }
    await p.context().close();
  }

  // --- khung "Em sai vì sao?" ---
  const h2 = await em(S, 'Lý Do'), r2 = await nop(B, h2, de, bai((i) => i > 5, { trong: (i) => i === 2 })); // sai câu 1–6, câu 3 bỏ trống
  const p = await trang(390, 844); await vao(p, B, h2); await moKq(p, B, r2);
  const dauKhung = () => chu(p, '#nbWhyH'), chon = (ma) => p.click(`#nbResult [data-whyma="${ma}"]`), nutKhung = (k) => p.click(`#nbResult [data-why="${k}"]`);
  const soTay = async () => (await api(B, 'notebook', { token: await vaoApi(B, h2) })).items.filter((x) => x.loi.nguon === 'HS').map((x) => x.key.split('#').pop() + ':' + x.loi.ma).sort().join();
  const thap = await p.$$eval('#nbResult [data-whyma]', (b) => b.map((x) => Math.round(x.getBoundingClientRect().height)).filter((y) => y < 44));
  checkLoi('KT-2', 'các nút lý do cao từ 44 px', !thap.length, `${thap.length} nút cao ${thap[0]} px`);
  check('TC-20.12 hỏi từng câu: hiện 1/6, có Bỏ qua và Để sau, chưa có Lưu', /1\/6/.test(await dauKhung()) && (await p.$$('#nbResult .nb-why-item')).length === 1 && !!(await p.$('[data-why="skip"]')) && /Bỏ qua câu này/.test(await chu(p, '#nbResult')) && !(await p.$('#nbWhySave')));
  await chon('DOC_DE'); check('TC-20.12 chọn lý do là sang câu kế, có nút Lưu ngay', /2\/6/.test(await dauKhung()) && /Lưu 1 câu/.test(await chu(p, '#nbWhySave')));
  await nutKhung('sau'); check('TC-20.12 bỏ qua câu 2, câu bỏ trống có lý do máy chọn sẵn', /3\/6/.test(await dauKhung()) && !!(await p.$('#nbResult [data-whyma="SOT"][aria-pressed="true"]')));
  await nutKhung('truoc'); await nutKhung('truoc'); check('TC-20.12 quay lại câu 1: lý do vẫn còn', /1\/6/.test(await dauKhung()) && !!(await p.$('#nbResult [data-whyma="DOC_DE"][aria-pressed="true"]')));
  await chon('DOC_DE'); check('TC-20.12 chạm lại lý do đang chọn thì bỏ chọn, ở nguyên câu', /1\/6/.test(await dauKhung()) && !(await p.$('#nbResult [aria-pressed="true"]')) && !(await p.$('#nbWhySave')));
  await chon('TINH_TOAN'); await nutKhung('sau'); await nutKhung('sau'); // câu 1 chọn, câu 2 bỏ qua, câu 3 đồng ý với máy
  choLoiMang = true;
  await p.route(/\/exec$/, (x) => (/notebookTag/.test(x.request().postData() || '') ? x.abort() : x.continue()));
  await p.click('#nbWhySave'); await p.waitForSelector('.toast.err', { timeout: 30000 });
  check('TC-20.12 mất mạng khi lưu: báo lỗi, lựa chọn còn nguyên', /4\/6/.test(await dauKhung()) && /Lưu 2 câu/.test(await chu(p, '#nbWhySave')) && (await soTay()) === '', await chu(p, '#nbResult'));
  await p.unroute(/\/exec$/); choLoiMang = false; p.gui.length = 0;
  await p.dblclick('#nbWhySave'); await p.waitForSelector('#nbResult [data-why="open"]');
  check('TC-20.12 lưu giữa chừng (bấm đúp): gửi một lần, máy chủ giữ đúng câu và lý do', lenh(p, 'notebookTag').length === 1 && (await soTay()) === '1:TINH_TOAN,3:SOT', await soTay());
  await toi(p, B, '#/lich-su', '#kqDs .kq-row'); await p.click('#kqDs .kq-row'); await p.waitForSelector('#nbResult');
  check('TC-20.12 mở lại từ Kết quả: vẫn trang gọn, khung lý do thu lại', (await cauHien(p)) === 0 && !!(await p.$('[data-showwrong]')) && !!(await p.$('#nbResult [data-why="open"]')) && !(await p.$('#nbWhyH')));
  await nutKhung('open'); check('TC-20.12 mở lại khung: vào thẳng câu chưa có lý do', /2\/6/.test(await dauKhung()), await dauKhung());
  await p.click('#nbResult [data-jump="2"]'); await p.waitForTimeout(1300);
  check('TC-20.12 "Xem lời giải" trong khung tới đúng câu 2', await p.$eval('#rv-2', (e) => { const y = e.getBoundingClientRect().top; return y >= 55 && y < 300; }));
  await p.dblclick('#nbResult [data-whyma="DOAN_MO"]');
  checkLoi('KT-3', 'chạm đúp một lý do: chỉ ghi cho câu đang hỏi', /3\/6/.test(await dauKhung()) && /Lưu 1 câu/.test(await chu(p, '#nbWhySave')), (await dauKhung()) + ' · ' + (await chu(p, '#nbWhySave')));
  await nutKhung('skip'); check('TC-20.12 Để sau: khung thu lại, không tự ghi', !!(await p.$('#nbResult [data-why="open"]')) && (await soTay()) === '1:TINH_TOAN,3:SOT');

  // --- in (dựng PDF thật để có beforeprint/afterprint) ---
  await moKq(p, B, r2);
  const inPdf = async () => { await p.evaluate(() => { window.__in = null; window.matchMedia('print').addEventListener('change', (e) => { if (e.matches) window.__in = { cau: [...document.querySelectorAll('#rvDetail .q')].filter((x) => x.getClientRects().length).length, nx: document.querySelector('#rvThem').open }; }); }); await p.pdf({ format: 'A4' }); await p.waitForTimeout(200); return p.evaluate(() => window.__in); };
  const in1 = await inPdf(); check('TC-20.12 in ngay: đủ 28 câu và phần nhận xét, xong thu lại', !!in1 && in1.cau === 28 && in1.nx && (await cauHien(p)) === 0 && !(await p.$eval('#rvThem', (d) => d.open)), J(in1));
  await p.click('[data-showwrong]'); await p.waitForTimeout(800);
  const in2 = await inPdf(); check('TC-20.12 bấm lời giải rồi in: vẫn đủ 28 câu, màn hình vẫn lọc 6 câu', !!in2 && in2.cau === 28 && in2.nx && (await cauHien(p)) === 6, J(in2));

  // --- đúng hết, đề kín, đề hiện sau khi đóng ---
  const h3 = await em(S, 'Nhiều Kiểu');
  const q = await trang(390, 844); await vao(q, B, h3);
  await moKq(q, B, await nop(B, h3, de, bai(() => true)));
  check('TC-20.12 đúng hết: không nút lời giải câu sai, không khung lý do, vẫn mở được 28 câu', !(await q.$('[data-showwrong], #nbWhyH')) && await q.click('[data-rvfilter="all"]').then(() => cauHien(q)) === 28);
  await moKq(q, B, await nop(B, h3, de, bai((i) => i < 18 || i > 21, { phan: (i) => i > 17 && i < 22 })));
  check('TC-20.12 bốn câu được một phần điểm: tính là chưa đúng', /Xem lời giải 4 câu chưa đúng/.test(await chu(q, '[data-showwrong]')));
  for (const hien of ['KHONG', 'SAU_HAN']) {
    const kin = await taoDe(S, { tieuDe: 'Đề ' + hien, hienLoiGiai: hien }), rk = await nop(B, h3, kin, bai((i) => i < 9));
    await moKq(q, B, rk);
    const cao = await day(q, '#rvNote').catch(() => 9999);
    check(`TC-20.12 ${hien}: lời báo thay nút, trong màn đầu; bảng trả lời gập; không lộ đáp án`, !(await q.$('[data-showwrong], #rvDetail .q')) && cao <= 844 && (hien === 'KHONG' ? /không công bố/ : /sau khi đề đóng/).test(await chu(q, '#rvNote')) && !(await q.$eval('#rvBang', (d) => d.open)) && !/"dapAn":"[^"]/.test(J(rk)));
    await q.click('#rvBang > summary'); check(`TC-20.12 ${hien}: mở bảng đủ 28 dòng, không tràn`, (await q.$$('#rvBang tbody tr')).length === 28 && (await tran(q)) <= 0);
    if (hien === 'SAU_HAN') {
      const e = await api(B, 'adminGetExam', { token: S.tok, examId: kin });
      await api(B, 'adminSaveExam', { token: S.tok, exam: Object.assign({}, e.exam, { trangThai: 'DONG' }), questions: e.questions });
      await toi(q, B, '#/lich-su', '#kqDs .kq-row'); await q.click('#kqDs .kq-row'); await q.waitForSelector('.score-ring');
      check('TC-20.12 SAU_HAN, đề đã đóng: mở lại có nút xem lời giải 19 câu', /19 câu chưa đúng/.test(await chu(q, '[data-showwrong]')));
    }
  }
  // --- bài luyện tập, làm trên web ---
  await toi(q, B, '#/luyen-tap', '#ptQuick'); await q.click('#ptQuick'); await q.click('#ptGoalSkip'); await q.waitForSelector('.timer'); await nopTrenWeb(q);
  const chinh = await q.$$eval('main .btn-primary', (b) => b.filter((x) => x.offsetParent && x.getBoundingClientRect().top < 844).map((x) => x.innerText.trim()));
  check('TC-20.12 bài luyện: một nút chính là Xem lời giải, chi tiết đang thu', chinh.length === 1 && /Xem lời giải/.test(chinh[0]) && (await cauHien(q)) === 0, chinh.join(' | '));
  await q.context().close(); await p.context().close();

  // --- trang của thầy ---
  const gv = await trang(1280, 800); await gv.goto(B + '/admin.html'); await gv.fill('input[type=password]', S.pw); await gv.keyboard.press('Enter'); await gv.waitForTimeout(1200);
  await gv.goto(B + '/admin.html#/ket-qua/xem/' + encodeURIComponent(r.id)); await gv.waitForSelector('.score-ring');
  check('TC-20.12 trang của thầy: đủ 28 câu ngay, không mục gập, có Nhận xét và Theo chủ đề', (await cauHien(gv)) === 28 && !(await gv.$('.kq-gap, .gon, [data-showwrong]')) && /Nhận xét/.test(await chu(gv, 'main')) && /Theo chủ đề/.test(await chu(gv, 'main')));
  await gv.click('[data-rvfilter="wrong"]'); check('TC-20.12 trang của thầy: lọc "Chỉ câu sai" còn 18', (await cauHien(gv)) === 18 && /Chỉ câu sai \(18\)/.test(await chu(gv, '#rvDetail .seg')));
  await gv.context().close();
}

/* ---------- TC-20.13: trang Nhóm ---------- */
async function d3(S) {
  console.log('\n== TC-20.13 Trang Nhóm ==');
  const B = S.B, ds = []; for (const t of ['Nhóm A', 'Nhóm B', 'Nhóm C', 'Nhóm D']) ds.push(await em(S, t));
  const p = await trang(390, 844); await vao(p, B, ds[0]); await toi(p, B, '#/nhom', '#nhIntro');
  const boTen = new Set(); let sai6 = 0;
  for (let i = 0; i < 5; i++) { await p.click('#nhTaoBtn'); const t = await p.$$eval('[data-nhten]', (b) => b.map((x) => x.dataset.nhten)); if (new Set(t).size !== 6) sai6++; boTen.add(t.sort().join()); }
  check('TC-20.13 mỗi lần mở có đúng 6 tên, lấy ngẫu nhiên', !sai6 && boTen.size > 1, J([...boTen].length));
  await p.focus('[data-nhten] >> nth=3'); const ten = await p.$eval('[data-nhten] >> nth=3', (b) => b.dataset.nhten); await p.keyboard.press('Space');
  await p.focus('#nhTenKhac'); await p.keyboard.press('Enter');
  check('TC-20.13 bàn phím: chọn tên bằng dấu cách, "Xem tên khác" mở đủ danh sách và giữ tên', (await p.$$('[data-nhten]')).length > 20 && (await chu(p, '#nhTaoOk')).includes(ten) && await p.evaluate((t) => document.activeElement.dataset.nhten === t, ten) && (await tran(p)) <= 0);
  const khac = await p.$$eval('[data-nhten]:not([disabled])', (b, t) => b.map((x) => x.dataset.nhten).filter((x) => x !== t).pop(), ten);
  await p.click(`[data-nhten="${khac}"]`); p.gui.length = 0; await p.dblclick('#nhTaoOk'); await p.waitForSelector('#nhMaCard');
  check('TC-20.13 tạo nhóm bằng tên ngoài 6 tên, bấm đúp chỉ gửi một lần', (await chu(p, '#nhCard')).includes(khac) && lenh(p, 'nhomTao').length === 1);
  let t = await the(p);
  check('TC-20.13 một bạn: Mã mời ngay dưới tên nhóm, trong màn đầu, không có phòng học', t[0] === 'nhCard' && t[1] === 'nhMaCard' && (await day(p, '#nhMaCard')) <= 844 && !(await p.$('#phZone, #hdZone, .loading')), t.join());
  const ma = await chu(p, '#nhMa');
  const p2 = await trang(360, 740, true); await vao(p2, B, ds[1]); await toi(p2, B, '#/nhom', '#nhIntro'); await p2.click('#nhTaoBtn');
  check('TC-20.13 tên lớp đã dùng không nằm trong 6 tên', !(await p2.$$eval('[data-nhten]', (b) => b.map((x) => x.dataset.nhten))).includes(khac));
  await p2.click('#nhVaoBtn'); await p2.fill('#nhMa', ma.toLowerCase()); await p2.keyboard.press('Enter'); await p2.waitForSelector('#phCard');
  t = await the(p2);
  check('TC-20.13 hai bạn, 360 px: Phòng học chung ngay dưới tên nhóm, nút hẹn trong màn đầu, Mã mời xuống cuối', t[0] === 'nhCard' && t[1] === 'phCard' && t[t.length - 1] === 'nhMaCard' && (await day(p2, '#phHenBtn')) <= 740 && (await tran(p2)) <= 0, t.join());
  await toi(p, B, '#/nhom', '#phHenBtn'); await p.focus('#phHenBtn'); await p.keyboard.press('Enter'); await p.waitForSelector('#phOk'); await p.focus('#phOk'); await p.keyboard.press('Enter'); await p.waitForSelector('[data-phhuy]');
  check('TC-20.13 hẹn bằng bàn phím: hiện giờ hẹn, con trỏ ở trong thẻ phòng học', /Em hẹn/.test(await chu(p, '#phCard')) && await p.evaluate(() => !!document.activeElement.closest('#phCard')));
  for (const h of ds.slice(2)) await api(B, 'nhomVao', { token: await vaoApi(B, h), ma });
  await toi(p2, B, '#/nhom', '[data-phnhan]'); await p2.click('[data-phnhan]'); await p2.waitForFunction(() => /2\/4/.test(document.querySelector('#phCard').innerText));
  check('TC-20.13 bốn bạn: nhận lời được, bạn không hẹn thì không có nút Hủy, không tràn', !(await p2.$('[data-phnhan], [data-phhuy]')) && (await tran(p2)) <= 0); await chup(p2, 'd3-bon-ban', true);
  await toi(p, B, '#/nhom', '[data-phhuy]'); await p.click('[data-phhuy]'); await p.click('[data-close="ok"]'); await p.waitForSelector('#phHenBtn');
  check('TC-20.13 người hẹn hủy được, nút hẹn trở lại', true);
  const dat = async (k, v) => { await fetch(`${B}/__set?k=${k}&v=${v}`); await p.evaluate(() => localStorage.removeItem('ld_pub')); await p.goto(B + '/#/'); await p.reload(); await p.waitForSelector('#homeMain'); await toi(p, B, '#/nhom', '#nhCard'); await p.waitForTimeout(300); return the(p); };
  t = await dat('CHO_HOI_DAP', 'KHONG'); check('TC-20.13 tắt Hỏi đáp: còn Phòng học, không còn khối hỏi đáp', t[1] === 'phCard' && !t.includes('hdList') && !(await p.$('#hdZone')), t.join());
  t = await dat('CHO_PHONG_HOC', 'KHONG'); check('TC-20.13 tắt cả hai: không để lại ô trống', t[1] === 'nhBan' && !(await p.$('#phZone, #hdZone, main .loading')), t.join());
  t = await dat('CHO_HOI_DAP', 'CO'); check('TC-20.13 chỉ tắt Phòng học: còn Hỏi đáp', !t.includes('phCard') && t.includes('hdList'), t.join());
  await fetch(B + '/__set?k=CHO_PHONG_HOC&v=CO');
  await p.context().close(); await p2.context().close();
}

/* ---------- TC-20.14: ngày học cần đúng ít nhất 1 câu ---------- */
async function d4(S) {
  console.log('\n== TC-20.14 Ngày học ==');
  const B = S.B, de = await taoDe(S), KHONG = () => false, MOT = (i) => i === 3, NOI = /chưa tính ngày học.*đúng ít nhất 1 câu/;
  const p = await trang(390, 844); let dang = null;
  const xem = async (h, r) => { if (dang !== h) { await p.context().clearCookies(); await p.goto(B + '/'); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await vao(p, B, h); dang = h; } await moKq(p, B, r); return chu(p, '#gmXp'); };
  const a = await em(S, 'Ngày Học A');
  let r = await nop(B, a, de, bai(KHONG)); let c = await xem(a, r);
  check('TC-20.14 đề thi 0 câu đúng: chưa tính, có lý do', !r.xp.chuoi && NOI.test(c), c.slice(0, 160)); await chup(p, 'd4-sai-het');
  r = await nop(B, a, de, bai(MOT)); c = await xem(a, r);
  check('TC-20.14 cùng ngày, bài sau đúng 1 câu: tính ngày học', !!r.xp.chuoi && r.xp.chuoi.so === 1 && !NOI.test(c) && /Ngày học đầu tiên/.test(c), c.slice(0, 160));
  r = await nop(B, a, de, bai(KHONG)); c = await xem(a, r);
  check('TC-20.14 đã có ngày học rồi làm bài sai hết: không báo "chưa tính", chuỗi giữ 1', !NOI.test(c) && !/chưa tính ngày học/.test(c), c.slice(0, 160));
  await toi(p, B, '#/', '#homeMain'); check('TC-20.14 trang chủ ghi 1 ngày', /1 ngày/.test(await chu(p, 'main')));
  const b = await em(S, 'Ngày Học B'); r = await nop(B, b, de, bai(KHONG, { phan: (i) => i > 17 && i < 22 })); c = await xem(b, r);
  check('TC-20.14 chỉ được điểm một phần ở câu Đúng/Sai: chưa tính, có lý do', r.diem > 0 && r.soCauDung === 0 && !r.xp.chuoi && NOI.test(c), c.slice(0, 160));
  const d = await em(S, 'Ngày Học C'); r = await luyen(B, d, 0); c = await xem(d, r);
  check('TC-20.14 bài luyện 0 câu đúng: chưa tính, đã đủ câu, đủ phút thì lý do chỉ nói phần còn thiếu', !r.xp.chuoi && NOI.test(c) && !/làm từ \d+ câu|ở lại từ/.test(c), c.slice(0, 200));
  r = await luyen(B, d, 1); check('TC-20.14 bài luyện đúng 1 câu, đủ câu đủ phút: tính', !!r.xp.chuoi && r.soCauDung === 1);
  r = await luyen(B, d, 0); c = await xem(d, r); check('TC-20.14 bài luyện sai hết khi đã có ngày học: không báo', !/chưa tính ngày học/.test(c), c.slice(0, 160));
  const e = await em(S, 'Ngày Học D'); r = await luyen(B, e, 0, { ds: true }); check('TC-20.14 bài luyện Đúng/Sai được 3/4 ý mọi câu: vẫn chưa tính', r.diem > 0 && r.soCauDung === 0 && !r.xp.chuoi && !!r.xp.chuoiSai);
  // kéo theo: lửa nhóm, thử thách tháng, Cần nhắc
  const g1 = await em(S, 'Lửa A'), g2 = await em(S, 'Lửa B'), g = await api(B, 'nhomTao', { token: await vaoApi(B, g1), ten: 'Tinh vân' }); await api(B, 'nhomVao', { token: await vaoApi(B, g2), ma: g.ma });
  const xemNhom = async () => { const v = await api(B, 'nhomCuaEm', { token: await vaoApi(B, g1) }), t = await api(B, 'thuThach', { token: await vaoApi(B, g1) }); return [v.lua.homNay, v.lua.so, v.ban[0].homNay, t.thang.ngay]; };
  await nop(B, g1, de, bai(KHONG)); const n1 = await xemNhom(); await nop(B, g1, de, bai(MOT)); const n2 = await xemNhom();
  check('TC-20.14 lửa nhóm và thử thách tháng ăn theo: sai hết 0, đúng 1 câu thì lên 1', J(n1) === '[0,0,false,0]' && J(n2) === '[1,1,true,1]', J([n1, n2]));
  const nhac = async (h) => { const x = (await api(B, 'adminCanNhac', { token: S.tok })).hocSinh.find((y) => y.id === h.id); return !!x && x.lyDo.some((l) => l.ma === 'VANG'); };
  const cu = await em(S, 'Nhắc Cũ'); await fetch(`${B}/__ch?sid=${cu.id}&so=3&max=3&hoc=-7,-6,-5`); await nop(B, cu, de, bai(KHONG)); const con = await nhac(cu); await nop(B, cu, de, bai(MOT));
  check('TC-20.14 Cần nhắc: em từng có ngày học, sai hết thì còn trong danh sách, đúng 1 câu thì rời', con && !(await nhac(cu)));
  const moi = await em(S, 'Nhắc Mới'), truoc = await nhac(moi); await nop(B, moi, de, bai(KHONG));
  checkLoi('KT-4', 'Cần nhắc: em chưa có ngày học nào, nộp bài sai hết thì vẫn còn trong danh sách', truoc && await nhac(moi), 'em rời danh sách dù chưa có ngày học');
  await toi(p, B, '#/thanh-tich/lich', '#clCach'); check('TC-20.14 "Cách tính ngày học và giữ chuỗi" ghi đúng ít nhất 1 câu', /đúng ít nhất 1 câu/.test(await p.$eval('#clCach', (e) => e.textContent)));
  await p.context().close();
}

/* ---------- máy chủ 1.20.4 ---------- */
async function mayCu() {
  const S = await moMayChu(PORT_OLD, { SERVER_COMPAT: '1.20.4', COMPAT_BANK: '1', SETTINGS_JSON: J({ CHO_THANH_TICH: 'CO', CHO_LUYEN_TAP: 'CO' }) }), B = S.B;
  S.tok = (await api(B, 'loginAdminPassword', { password: S.pw })).token;
  let cur; do { cur = (await api(B, 'adminPracticeSync', { token: S.tok, filter: {}, mode: 'them', cursor: cur })).tiepTuc; } while (cur != null);
  const de = await taoDe(S, { thoiGian: 1 }), a = await em(S, 'Cũ A'), b = await em(S, 'Cũ B');
  // không tua được giờ ở máy chủ cũ: đề 1 phút, chờ thật hơn 1/3 thời gian
  const tk = await vaoApi(B, a), s = await api(B, 'startExam', { token: tk, examId: de, mucTieu: 8 });
  const t0 = Date.now(), tb = await vaoApi(B, b), m = await api(B, 'practiceMeta', { token: tb });
  const l = await api(B, 'practiceStart', { token: tb, kieu: 'TU_TAO', bai: [m.cay[0].bai], so: { TN: 5 }, phut: 5 }); await api(B, 'submitExam', { token: tb, attemptToken: l.attemptToken, answers: {} });
  const p = await trang(390, 844); await vao(p, B, b);
  for (const [ten, hash, sel] of [['trang chủ → Luyện tập', '#/luyen-tap', '#ptSua'], ['Sổ tay', '#/so-tay', '[data-nbstart="ON_NHANH"]']]) {
    await toi(p, B, hash, sel); p.gui.length = 0; await p.click(sel); await p.waitForSelector('.timer');
    check(`[1.20.4] TC-20.11 ${ten}: Sửa câu sai vào thẳng bài`, lenh(p, 'practiceStart').length === 1 && !(await p.$('#ptGoal'))); await nopTrenWeb(p);
  }
  await p.waitForTimeout(Math.max(0, 23000 - (Date.now() - t0)));
  const r = await api(B, 'submitExam', { token: tk, attemptToken: s.attemptToken, answers: bai(() => false) });
  const q = await trang(390, 844); await vao(q, B, a); await moKq(q, B, r);
  const c = await chu(q, '#gmXp');
  check('[1.20.4] TC-20.14 sai hết vẫn tính ngày học như luật cũ, không báo luật mới', !!r.xp.chuoi && !/đúng ít nhất 1 câu/.test(c) && /Ngày học đầu tiên/.test(c), c.slice(0, 160));
  check('[1.20.4] TC-20.12 trang kết quả gọn', /Xem lời giải 28 câu chưa đúng/.test(await chu(q, '[data-showwrong]')) && (await cauHien(q)) === 0 && (await man(q)) <= 6);
  await q.click('#nbResult [data-whyma="DOC_DE"]'); await q.click('#nbWhySave'); await q.waitForSelector('#nbResult [data-why="open"]');
  check('[1.20.4] TC-20.12 lưu lý do vào Sổ tay được', (await api(B, 'notebook', { token: await vaoApi(B, a) })).items.some((x) => x.loi.nguon === 'HS' && x.loi.ma === 'DOC_DE'));
  await toi(q, B, '#/thanh-tich/chuoi', '#stHero'); check('[1.20.4] TC-20.14 "Cách giữ chuỗi" giữ câu chữ cũ', /làm từ nửa số câu/.test(await chu(q, '.gm-st-rule')) && !/đúng ít nhất/.test(await chu(q, '.gm-st-rule')));
  const g = await api(B, 'nhomTao', { token: await vaoApi(B, a), ten: 'Photon' }); await toi(q, B, '#/nhom', '#nhMaCard'); const t1 = await the(q);
  await api(B, 'nhomVao', { token: await vaoApi(B, b), ma: g.ma }); await toi(q, B, '#/nhom', '#phCard'); const t2 = await the(q);
  check('[1.20.4] TC-20.13 một bạn: Mã mời; hai bạn: Phòng học chung ngay dưới tên nhóm', t1[1] === 'nhMaCard' && t2[1] === 'phCard', J([t1, t2]));
}
async function mayMoi() {
  const S = await moMayChu(PORT, { SETTINGS_JSON: J({ CHO_THANH_TICH: 'CO', CHO_LUYEN_TAP: 'CO', HIEN_BANG_XEP_HANG: 'CO' }) });
  // mỗi phần chạy riêng: một phần dừng giữa chừng không che các phần sau. Đăng nhập lại vì đồng hồ giả bị tua dần.
  for (const f of [d1, d2, d3, d4]) {
    S.tok = (await api(S.B, 'loginAdminPassword', { password: S.pw })).token; choLoiMang = false;
    try { await f(S); } catch (e) { errors.push(`${f.name} dừng giữa chừng: ` + String(e.stack || e).slice(0, 500)); }
  }
}

(async () => {
  browser = await chromium.launch();
  const kq = await Promise.allSettled([mayMoi(), mayCu()]);
  kq.forEach((k) => { if (k.status === 'rejected') errors.push('dừng giữa chừng: ' + String(k.reason && k.reason.stack || k.reason).slice(0, 500)); });
  await browser.close(); procs.forEach((p) => p.kill());
  if (notes.length) console.log('\nGHI NHẬN (lỗi đã báo cáo):\n- ' + notes.join('\n- '));
  console.log(errors.length ? `\nKHÔNG ĐẠT (${errors.length}/${n}):\n- ` + errors.join('\n- ') : `\nPHA 20D KIỂM THỬ ĐẠT — ${n} kiểm tra`);
  process.exit(errors.length ? 1 : 0);
})();
