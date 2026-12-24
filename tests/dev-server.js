// Máy chủ thử nghiệm cục bộ: chạy giao diện + máy chủ giả lập (Code.gs trên Node).
// node tests/dev-server.js [cổng]   → mở http://localhost:8787
//
// Biến môi trường:
//   SERVER_COMPAT=1.0.0  nạp đúng Code.gs 1.0.0 (tests/fixtures/Code-1.0.0.gs) thay cho apps-script/Code.gs,
//                        để thử giao diện với máy chủ cũ đang chạy thật.
//   LATENCY_MS=1500      mỗi lần gọi máy chủ chậm thêm chừng ấy mili-giây (giả lập Apps Script).
//   SHEET_READ_MS=300    chi phí giả mỗi lần đọc cả một trang tính (gas-shim).
//   CACHE_MS=20          chi phí giả mỗi lần gọi CacheService (gas-shim).
//   BANK=0               không gắn kho câu hỏi giả (mặc định: máy chủ mới có kho giả tests/fixtures/kho-gia.js,
//                        KHO_CAU_HOI_ID đã điền sẵn; BANK_ROWS=3000 dùng kho lớn tự sinh thay cho kho chuẩn).
//   BO_CO=cuonLich      giả máy chủ chưa có tính năng đó: bỏ cờ khỏi FEATURES và bỏ các lệnh API trùng tên (Pha 23: thử hai trang cũ Chuỗi ngày, Thử thách).
//   COMPAT_BANK=1        (kiểm thử Pha 8) gắn kho giả cả khi SERVER_COMPAT (vd 1.8.0 đã có Ngân hàng).
//   SETTINGS_JSON='{…}'  (kiểm thử Pha 8) ghi thẳng các khóa vào CaiDat (vd CHO_BAO_LOI=KHONG).
//   KHO_SOAT=1           (Pha 8) kho giả có thêm các hàng cho tab Soát câu (đủ 5 lý do loại, cặp nghi trùng, ghi chú cần kiểm tra).
//   MAKE_COPY_MS=1000    chi phí giả (đồng hồ giả) mỗi lần chép hình từ kho.
//   PRACTICE=0           (Pha 4) để CHO_LUYEN_TAP=KHONG (mặc định máy chủ mới: CO).
//   PRACTICE_POOL=0      (Pha 4) không đưa sẵn câu kho giả vào pool luyện tập (mặc định: đưa mọi câu dùng được).
// GET /__stats trả số lần đọc trang tính / gọi CacheService / số request theo action; /__stats?reset=1 để đặt lại.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { createContext } = require('./gas-shim');

const PORT = +process.argv[2] || +process.env.PORT || 8787;
const ROOT = path.join(__dirname, '..');
const COMPAT = process.env.SERVER_COMPAT || '';
const LATENCY = +process.env.LATENCY_MS || 0;
let codePath;
if (COMPAT) {
  codePath = path.join(__dirname, 'fixtures', 'Code-' + COMPAT + '.gs');
  if (!fs.existsSync(codePath)) { console.error('Không có ' + codePath); process.exit(1); }
}
const g = createContext({ quiet: true, codePath, makeCopyMs: +process.env.MAKE_COPY_MS || 0 });
// Như Apps Script thật (Script Properties được giữ khi triển khai phiên bản mới): khóa ký phiên cố định theo cổng,
// nên dừng dev-server rồi chạy lại cùng cổng (vd 1.0.0 → máy chủ mới) thì phiên đăng nhập cũ vẫn dùng được (Pha 6).
g._props.SECRET = process.env.DEV_SECRET || 'dev-server-khoa-ky-gia-' + PORT;
// Code.gs tính "Số giây" bằng Date của chính nó → thay Date trong vm để /__tua tua được giờ (như tests/pha10.test.js).
require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
  function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
    return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
  FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
  Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
g.setup();
let kho = null;
if ((!COMPAT || process.env.COMPAT_BANK === '1') && process.env.BANK !== '0') {
  const K = require('./fixtures/kho-gia');
  kho = K.install(g, process.env.BANK_ROWS ? { rows: K.bigRows(+process.env.BANK_ROWS, { hinh: true }), missingImages: 0 }
    : process.env.KHO_SOAT === '1' ? { rows: K.reviewRows().rows } : {});
}
(process.env.BO_CO || '').split(',').filter(Boolean).forEach((c) => {
  g.FEATURES = g.FEATURES.filter((f) => f !== c);
  Object.keys(g.ROUTES).forEach((r) => { if (r.indexOf(c) === 0) delete g.ROUTES[r]; });
});
if (!COMPAT) {
  // Pha 4: bật luyện tập và đưa sẵn câu kho giả vào pool (giáo viên làm việc này ở tab Ngân hàng)
  const K = require('./fixtures/kho-gia');
  K.setSetting(g, { CHO_LUYEN_TAP: process.env.PRACTICE === '0' ? 'KHONG' : 'CO' });
  if (kho && process.env.PRACTICE_POOL !== '0') {
    const pw = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
    const tok = JSON.parse(g.doPost({ postData: { contents: JSON.stringify({ action: 'loginAdminPassword', password: pw }) } }).getContent()).data.token;
    let cur, r;
    do {
      g.__MEMO();
      r = JSON.parse(g.doPost({ postData: { contents: JSON.stringify({ action: 'adminPracticeSync', token: tok, filter: {}, mode: 'them', cursor: cur }) } }).getContent());
      cur = r.ok ? r.data.tiepTuc : null;
    } while (cur != null);
    if (!r.ok) console.error('Không đưa được câu vào pool:', r.error);
  }
}
// CONG_THUC='[{"Mã bài":"…","Tên gợi nhớ":"…",…}]' (Pha 7b, kiểm thử): gieo hàng vào trang CongThuc (giáo viên nhập tay trên Sheet thật).
if (process.env.CONG_THUC && g._sheets.CongThuc) {
  const d = g._sheets.CongThuc._data();
  JSON.parse(process.env.CONG_THUC).forEach((o) => d.push(d[0].map((h) => (o[h] != null ? o[h] : ''))));
}
// SETTINGS_JSON='{"CHO_BAO_LOI":"KHONG"}' (kiểm thử Pha 8): ghi thẳng vào CaiDat như giáo viên sửa tay trên Sheet.
if (process.env.SETTINGS_JSON) require('./fixtures/kho-gia').setSetting(g, JSON.parse(process.env.SETTINGS_JSON));
const adminPw = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
// HS_MAU=20 (Pha 10, kiểm thử số lượng lớn): thêm 20 học sinh giả (tên tự đặt, không phải người thật) ở 12A1/12A2;
// mỗi em làm 0–3 lượt đề mẫu qua máy chủ (đủ điều kiện XP), chọn nhân vật khác nhau. PIN = ngày + tháng sinh (in ra khi chạy).
let hsMau = [];
if (!COMPAT && +process.env.HS_MAU > 0) hsMau = seedStudents(+process.env.HS_MAU);
function seedStudents(n) {
  const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
  const DEM = ['Văn', 'Thị', 'Minh', 'Gia', 'Đức', 'Ngọc', 'Hải', 'Thu'];
  const TEN = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Khoa', 'Lan', 'Mai', 'Nam', 'Oanh', 'Phúc', 'Quân', 'Sơn', 'Trang', 'Uyên', 'Việt', 'Xuân', 'Yến', 'Tùng'];
  const HUONG = ['tinhTu', 'tuTien', 'phiHanhGia', 'luongTu', 'nangLuong', 'tocDo', 'meo'];
  const call = (a, b) => { const r = g.call(a, b); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
  const tTok = call('loginAdminPassword', { password: adminPw }).token;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const d = 1 + (i * 7) % 28, m = 1 + (i * 5) % 12;
    rows.push({ hoTen: `${HO[i % HO.length]} ${DEM[i % DEM.length]} ${TEN[i % TEN.length]}`, lop: i < Math.ceil(n * 0.6) ? '12A1' : '12A2', ngaySinh: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/2008` });
  }
  call('adminImportStudents', { token: tTok, rows });
  const all = call('adminListStudents', { token: tTok });
  const list = (Array.isArray(all) ? all : all.students || all.hocSinh || []).filter((x) => rows.some((r) => r.hoTen === x.hoTen));
  const out = [];
  list.forEach((st, i) => {
    const [dd, mm] = String(st.ngaySinh).split(/[\/-]/).length === 3 && /^\d{4}/.test(st.ngaySinh) ? String(st.ngaySinh).split('-').reverse() : String(st.ngaySinh).split('/');
    const pin = dd + mm;
    const lg = g.call('loginPin', { studentId: st.id, pin });
    if (!lg.ok) { out.push({ id: st.id, hoTen: st.hoTen, lop: st.lop, pin: '?' }); return; }
    const tok = lg.data.token;
    for (let k = 0; k < i % 4; k++) {
      const s = call('startExam', { token: tok, examId: 'DEMAU', mucTieu: '5' });
      const ans = {};
      s.questions.forEach((q, j) => { if ((j + i + k) % 3 !== 0) ans[q.stt] = q.loai === 'DS' ? ['D', 'S', 'D', 'S'] : q.loai === 'TL' ? '1' : 'ABCD'[(i + j) % 4]; });
      g._tua(6 * 60000);
      call('submitExam', { token: tok, attemptToken: s.attemptToken, answers: ans });
    }
    if (i % 5 !== 4) { // 1/5 số em chưa chọn nhân vật
      const now = Date.now(), row = g.xpRowOf_(st.id, true), x = g.xpState_(row, now);
      x.nhanVat = HUONG[i % HUONG.length];
      g.xpSave_(st.id, row, x, now);
    }
    out.push({ id: st.id, hoTen: st.hoTen, lop: st.lop, pin });
  });
  g.__MEMO();
  return out;
}
let actions = {};

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/exec')) {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const run = () => {
        try { const a = JSON.parse(body).action; actions[a] = (actions[a] || 0) + 1; } catch (e) { /* bỏ qua */ }
        g.__MEMO();
        const out = g.doPost({ postData: { contents: body } });
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(out.getContent());
      };
      if (LATENCY) setTimeout(run, LATENCY); else run();
    });
    return;
  }
  // Pha 10 (kiểm thử): /__tua?ms=N tua đồng hồ của máy chủ giả (bài thi cần ≥ 1/3 thời gian mới có XP);
  // /__xp?sid=HS0002&xp=140[&nhanVat=meo] đặt sẵn XP của một em; /__set?k=CHO_THANH_TICH&v=CO ghi CaiDat như sửa tay trên Sheet.
  // Pha 12: /__ch?sid=HS0002&so=9&max=12&the=1&hoc=-1,-2&dung=-5[&mat=11] đặt sẵn chuỗi (ngày tính theo hôm nay, âm = trước).
  // Pha 13: /__hs → danh sách học sinh giả HS_MAU (mã, lớp, PIN giả); /__nh?ids=HS0001,HS0002&ten=Photon dựng sẵn một nhóm (như thầy lập).
  if (!COMPAT && /^\/__hs\b/.test(req.url)) { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(hsMau)); }
  // Pha 13: /__tn?sid=HS0002&ngay=3&bai=5&sua=0 đặt bộ đếm tuần nhóm (tuần này) của một em.
  if (!COMPAT && /^\/__tn\?/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams;
    const sid = q.get('sid'), now = g.Date.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    ['ngay', 'bai', 'sua'].forEach((k) => { if (q.has(k)) s.tn[k] = +q.get(k) || 0; });
    g.xpSave_(sid, row, s, now); g.__MEMO();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end('{"ok":true}');
  }
  // Pha 13 (1.14.3): /__dap → { mãĐề: { stt: { loai, dapAn } } } để e2e làm bài đúng (mục tiêu "Bài" chỉ đếm bài được XP).
  if (!COMPAT && /^\/__dap\b/.test(req.url)) {
    const out = {};
    g.readTable_('CauHoi').forEach((q) => { (out[String(q.examId)] = out[String(q.examId)] || {})[String(q.stt)] = { loai: String(q.loai || ''), dapAn: String(q.dapAn || '') }; });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(out));
  }
  // Pha 13 (1.14.3): /__de2 chép đề mẫu DEMAU thành một đề mới đang mở (lượt 3 của DEMAU hết XP → bài không tính "Bài"); /__de2?xoa=ID xóa đề đó.
  if (!COMPAT && /^\/__de2\b/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams;
    const tok = g.call('loginAdminPassword', { password: adminPw }).data.token;
    let r;
    if (q.get('xoa')) r = g.call('adminDeleteExam', { token: tok, examId: q.get('xoa') });
    else {
      const src = g.call('adminGetExam', { token: tok, examId: 'DEMAU' }).data;
      const ex = Object.assign({}, src.exam, { id: '', tieuDe: src.exam.tieuDe + ' (bản 2)', trangThai: 'MO', soLanLam: 0 });
      r = g.call('adminSaveExam', { token: tok, exam: ex, questions: src.questions });
    }
    g.__MEMO();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(r));
  }
  // Pha 14: /__hh?sid=HS0002&co=de1,d8,CH:Dao động:dong&moi=d8&trung=de1&tl=1&tlDs=de1&ch={json}&dem={json}
  // đặt sẵn huy hiệu của một em (ngày mở = hôm nay; id~N = N ngày trước). tl=0: chưa tính lại từ bài cũ (khung "có sẵn"); xoa=1: xóa hết trước.
  if (!COMPAT && /^\/__hh\?/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams;
    const sid = q.get('sid'), now = g.Date.now(), today = g.dayOf_(now);
    const row = g.xpRowOf_(sid, true), s = g.xpState_(row, now), h = s.hh;
    if (q.get('xoa') === '1') { h.co = {}; h.moi = []; h.trung = []; h.tlDs = []; h.dem = {}; h.ch = {}; } // như máy chủ trước 1.15.0
    const ids = (k) => String(q.get(k) || '').split(',').map((x) => x.trim()).filter(Boolean);
    ids('co').forEach((x) => { const m = x.match(/^(.*)~(\d+)$/); h.co[m ? m[1] : x] = m ? g.nvAddDays_(today, -m[2]) : today; });
    if (q.has('moi')) h.moi = ids('moi').map((x) => x.replace(/~\d+$/, ''));
    if (q.has('trung')) h.trung = ids('trung');
    if (q.has('tlDs')) { h.tlDs = ids('tlDs'); h.tlXem = ''; }
    if (q.get('tl') === '0') { h.tl = ''; h.tlXem = ''; } else if (!h.tl) h.tl = today;
    if (q.has('ch')) h.ch = JSON.parse(q.get('ch'));
    if (q.has('dem')) Object.assign(h.dem, JSON.parse(q.get('dem')));
    s.hhDoi = true;
    g.xpSave_(sid, row, s, now); g.__MEMO();
    try { const st = g.findStudent_(sid); g.scriptCache_().remove('hhtl_' + String(st.lop).replace(/[^\w]/g, '_')); } catch (e) { /* bỏ qua */ }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end('{"ok":true}');
  }
  // Pha 16: /__p16?m=de → tạo đề Luyện tập (hiện lời giải ngay) 6 câu TN tự soạn, trả { id, dap };
  //   (&loai=KIEM_TRA&ket=31/12/2099 21:00 cho đề Kiểm tra còn mở); /__p16?m=now → giờ của máy chủ giả;
  //   /__p16?m=lam&sid=HS0002&de=ID&sai=1,2 → em đó làm đề (sai các câu stt trong "sai"); /__p16?m=dong&de=ID → thầy đóng đề.
  //   Pha 17: m=de&n=20&tg=30 (số câu, phút); m=lam&...&phut=11 (tua đồng hồ trước khi nộp).
  if (!COMPAT && /^\/__p16\?/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams;
    const tok = g.call('loginAdminPassword', { password: adminPw }).data.token;
    const DAP = ['A', 'B', 'C', 'D', 'A', 'B'];
    let r;
    if (q.get('m') === 'de') {
      const soCau = Math.max(1, Math.min(60, +q.get('n') || 6)); // Pha 17: &n=20 cho đề Kiểm tra từ 20 câu
      const qs = Array.from({ length: soCau }, (x, i) => DAP[i % DAP.length]).map((d, i) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + (i + 1) + ': con lắc lò xo có $k = ' + (40 + i) + '\\,\\text{N/m}$, tìm chu kì.', A: 'Đáp số A' + (i + 1), B: 'Đáp số B' + (i + 1), C: 'Đáp số C' + (i + 1), D: 'Đáp số D' + (i + 1), dapAn: d, loiGiai: 'Lời giải thử: $T = 2\\pi\\sqrt{m/k}$.' }));
      r = g.call('adminSaveExam', { token: tok, exam: { tieuDe: q.get('ten') || 'Ôn tập Dao động cơ', trangThai: 'MO', thoiGian: +q.get('tg') || 30, hienLoiGiai: 'NGAY', loaiDe: q.get('loai') || 'LUYEN_TAP', ketThuc: q.get('ket') || '', soLanLam: 5 }, questions: qs });
    } else if (q.get('m') === 'now') {
      r = { now: g.Date.now() };
    } else if (q.get('m') === 'dong') {
      const e = g.call('adminGetExam', { token: tok, examId: q.get('de') }).data;
      r = g.call('adminSaveExam', { token: tok, exam: Object.assign({}, e.exam, { trangThai: 'DONG' }), questions: e.questions });
    } else {
      const sid = q.get('sid'), sai = String(q.get('sai') || '').split(',').filter(Boolean).map(Number);
      const st = g.call('loginPin', { studentId: sid, pin: g.pinOf_(g.findStudent_(sid)) }).data.token;
      const s = g.call('startExam', { token: st, examId: q.get('de'), mucTieu: '' }).data;
      const ans = {};
      if (+q.get('phut')) g._tua(+q.get('phut') * 60000); // Pha 17: ở lại đủ lâu để bài được tính nghiêm túc
      s.questions.forEach((x) => { const d = DAP[(x.stt - 1) % DAP.length]; ans[x.stt] = sai.includes(x.stt) ? (d === 'A' ? 'B' : 'A') : d; });
      r = g.call('submitExam', { token: st, attemptToken: s.attemptToken, answers: ans });
    }
    g.__MEMO();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(r));
  }
  if (!COMPAT && /^\/__nh\?/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams;
    const tok = g.call('loginAdminPassword', { password: adminPw }).data.token;
    const r = g.call('adminNhomLuu', { token: tok, ten: q.get('ten') || 'Photon', lop: q.get('lop') || '', ids: String(q.get('ids') || '').split(',').filter(Boolean) });
    g.__MEMO();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(r));
  }
  // Pha 18: ghi thẳng bộ đếm chương (bản đồ chương nước rút) của một em: /__nr?sid=HS0001&ch=Vật lí nhiệt:40:20,Khí lí tưởng:75:30
  if (!COMPAT && /^\/__nr\?/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams;
    const sid = q.get('sid'), now = g.Date.now();
    const row = g.xpRowOf_(sid, true), hh = g.hhParse_(row && row.huyHieu);
    hh.tl = g.dayOf_(now);
    String(q.get('ch') || '').split(',').filter(Boolean).forEach((x) => { const [k, pct, n] = x.split(':'); hh.ch[k] = { d: 0, n: +n, vd: 0, g: Array(+n).fill(+pct), l: '12' }; });
    g.withLock_(() => g.hhGhi_(sid, g.xpRowOf_(sid, true), hh));
    g.__MEMO();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end('{"ok":true}');
  }
  // Pha 18: /__nrdap?ma=a,b → đáp án đúng của câu luyện tập (e2e làm đề thi thử trên giao diện);
  // /__nrtt?sid=HS0002&sai=5&phut=40 → em làm đề thi thử tuần này qua máy chủ, sai 5 câu đầu.
  if (!COMPAT && /^\/__nr(dap|tt)\?/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams;
    const dung = (x) => (x.loai === 'DS' ? String(x.dapAn).split('') : String(x.dapAn));
    const sai = (x) => (x.loai === 'DS' ? String(x.dapAn).split('').map((c) => (c === 'D' ? 'S' : 'D')) : x.loai === 'TN' ? (x.dapAn === 'A' ? 'B' : 'A') : '99999');
    let out;
    if (req.url.startsWith('/__nrdap')) {
      const m = g.practiceQuestions_(String(q.get('ma') || '').split(',').filter(Boolean));
      out = {}; Object.keys(m).forEach((k) => { out[k] = { loai: m[k].loai, dap: dung(m[k]) }; });
    } else {
      const h = hsMau.find((x) => x.id === q.get('sid'));
      const tok = g.call('loginPin', { studentId: h.id, pin: h.pin }).data.token;
      const st = g.call('thiThuStart', { token: tok });
      if (!st.ok) out = st;
      else {
        const qids = JSON.parse(Buffer.from(st.data.attemptToken.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).qids;
        const m = g.practiceQuestions_(qids), ans = {}, n = +q.get('sai') || 0;
        qids.forEach((k, i) => { ans[i + 1] = i < n ? sai(m[k]) : dung(m[k]); });
        g._tua((+q.get('phut') || 40) * 60e3);
        out = g.call('submitExam', { token: tok, attemptToken: st.data.attemptToken, answers: ans });
      }
      g.__MEMO();
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(out));
  }
  // Pha 19: /__tc?sid=HS0002&gop=3,5 đặt phần góp (theo tuần) của em vào thử thách mới nhất của lớp em; trả trạng thái thử thách lưu trên ThanhTich.
  if (!COMPAT && /^\/__tc\?/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams, sid = q.get('sid'), now = g.Date.now();
    const lop = g.findStudent_(sid).lop, t = g.tcDs_(true).find((x) => x.lop === lop);
    const row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    if (t && q.has('gop')) { s.tt.gop[t.id] = q.get('gop').split(',').map(Number); s.ttDoi = true; g.xpSave_(sid, row, s, now); }
    g.__MEMO();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(s.tt));
  }
  if (!COMPAT && /^\/__(tua|xp|set|ch)\?/.test(req.url)) {
    const q = new URL(req.url, 'http://x').searchParams;
    if (req.url.startsWith('/__tua')) g._tua(+q.get('ms') || 0);
    else if (req.url.startsWith('/__ch')) {
      const sid = q.get('sid'), now = g.Date.now(), today = g.dayOf_(now);
      const row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
      const off = (k) => String(q.get(k) || '').split(',').filter(Boolean).map((n) => g.nvAddDays_(today, +n));
      const lich = {};
      off('dung').forEach((d) => { lich[d] = 't'; });
      off('hoc').forEach((d) => { lich[d] = 'h'; });
      const hoc = off('hoc').sort();
      s.ch = Object.assign(g.chuoiParse_(null), { so: +q.get('so') || 0, max: +q.get('max') || 0, the: +q.get('the') || 0,
        tuanThe: g.xpWeek_(now), ngayHoc: hoc[hoc.length - 1] || '', lich, mat: null });
      g.xpSave_(sid, row, s, now);
      g.__MEMO();
    }
    else if (req.url.startsWith('/__set')) { require('./fixtures/kho-gia').setSetting(g, { [q.get('k')]: q.get('v') }); g.__MEMO(); }
    else {
      const sid = q.get('sid'), now = Date.now();
      const row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
      s.xp = +q.get('xp') || 0;
      if (q.has('nhanVat')) s.nhanVat = q.get('nhanVat');
      g.xpSave_(sid, row, s, now);
      g.__MEMO();
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, now: g.Date.now() })); // now: giờ máy chủ giả sau khi tua
  }
  if (req.url.startsWith('/__stats')) {
    const s = g._stats;
    const out = JSON.stringify({ compat: COMPAT || null, reads: s.reads, writes: s.writes, cacheCalls: s.cacheCalls, actions });
    if (/reset=1/.test(req.url)) { g._resetStats(); actions = {}; }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(out);
  }
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/assets/js/config.js') {
    res.writeHead(200, { 'Content-Type': TYPES['.js'] });
    return res.end(`window.APP_CONFIG = { API_URL: 'http://localhost:${PORT}/exec' };`);
  }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Đang chạy: http://localhost:${PORT}  (quản trị: /admin.html, mật khẩu: ${adminPw})` +
    (COMPAT ? `  [máy chủ giả lập ${COMPAT}]` : '') + (LATENCY ? `  [trễ ${LATENCY} ms]` : ''));
  console.log('Học sinh mẫu: lớp 12A1, Học Sinh Mẫu, PIN 0101');
  if (hsMau.length) console.log(`HS_MAU: thêm ${hsMau.length} học sinh giả: ` + hsMau.map((x) => `${x.id} ${x.lop} PIN ${x.pin}`).join(', '));
  if (kho) console.log(`Kho câu hỏi giả: ${kho.rows.length} hàng (Ngân hàng câu hỏi ở /admin.html#/ngan-hang)`);
});
module.exports = { server, adminPw, g, kho };
