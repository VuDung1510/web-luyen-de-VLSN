// Kiểm thử độc lập Pha 8 (người kiểm thử) — phía máy chủ, viết theo docs/spec/pha-8-soat-cau.md (TC-8.1 → TC-8.13, Q1 = có nút báo lỗi).
// node tests/pha8-kiem-thu.test.js
// Hộp đen qua gas-shim; kho giả tự soạn (tests/fixtures/kho-gia.js + các hàng riêng của bài này). Không đọc code tính năng khi viết.
// Máy chủ 1.8.0 (TC-8.10) nạp tests/fixtures/Code-1.8.0.gs (= git show ca43daa:apps-script/Code.gs).
const assert = require('assert');
const { APP_VERSION: CUR_VERSION } = require('./version');
const path = require('path');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

const results = [];
function t(name, fn) {
  try { fn(); results.push([name, true]); console.log('  ✓ ' + name); }
  catch (e) { results.push([name, false, e.message]); console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 6).join('\n    ')); process.exitCode = 1; }
}
const info = (s) => console.log('      · ' + s);
function ok(r, what) { if (!r.ok) throw new Error((what || 'API') + ' lỗi: ' + r.error); return r.data; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const clearCache = (g) => Object.keys(g._cache).forEach((k) => delete g._cache[k]);
const KHO_TAB = 'Kho câu hỏi';
const C = (label) => K.HEADER.indexOf(label);

// ---------- Kho riêng cho Pha 8 (tự soạn) ----------
const BAI_KQ = 'Bài 98. Bài thử kết quả (tự soạn)';
const BAI_KQ2 = 'Bài 97. Bài thử kết quả 2 (tự soạn)';
const ND = 'Một khối khí lí tưởng (tự soạn) được nén đẳng nhiệt từ thể tích mười hai lít xuống bốn lít ở nhiệt độ phòng thí nghiệm của trường. Hỏi áp suất của khối khí thay đổi như thế nào so với lúc đầu?';
function myRows() {
  const rows = K.standardRows();
  const ma = {};
  const push = (o, key, patch) => { const r = K.row(o); if (patch) patch(r); rows.push(r); if (key) ma[key] = r[0]; return r; };
  // TC-8.1: đủ 5 lý do loại + tự luận
  push({ ma: 'L12C1B01-X-91001', dang: '', phan: 1, cau: 51, dapAn: 'A', nguon: 'Nguồn KT8', noiDung: 'KT8 câu không rõ dạng (tự soạn).' }, 'khongRoDang');
  push({ phan: 1, cau: 52, dapAn: '', nguon: 'Nguồn KT8', noiDung: 'KT8 câu chưa có đáp án (tự soạn).' }, 'khongDapAn');
  push({ phan: 3, cau: 53, dapAn: '\\approx 4,6', nguon: 'Nguồn KT8', noiDung: 'KT8 câu đáp án sai dạng (tự soạn).' }, 'dapAnSai');
  push({ phan: 1, cau: 54, dapAn: 'C', opts: ['Một.', 'Hai.', 'Ba.', ''], nguon: 'Nguồn KT8', noiDung: 'KT8 câu thiếu phương án (tự soạn).' }, 'thieuPhuongAn');
  push({ phan: 1, cau: 55, dapAn: 'B', noiDung: '', nguon: 'Nguồn KT8' }, 'thieuNoiDung');
  push({ phan: 4, cau: 56, dapAn: 'a) 2 m/s; b) 3 s.', nguon: 'Nguồn KT8', noiDung: 'KT8 câu tự luận có đáp án (tự soạn).' }, 'tuLuan');
  push({ phan: 4, cau: 57, dapAn: '', nguon: 'Nguồn KT8', noiDung: 'KT8 câu tự luận chưa có đáp án (tự soạn).' }, 'tuLuan2');
  // TC-8.2: nghi trùng (Chương II, Bài 9, Phần I)
  push({ phan: 1, cau: 61, ch: 1, bai: 0, dapAn: 'B', nguon: 'Nguồn KT8', noiDung: ND }, 'trA');
  push({ phan: 1, cau: 62, ch: 1, bai: 0, dapAn: 'B', nguon: 'Nguồn KT8', noiDung: ND.replace('phòng thí nghiệm', 'phòng học').replace('của trường', 'của lớp') }, 'trB');
  push({ phan: 1, cau: 63, ch: 1, bai: 0, dapAn: 'C', nguon: 'Nguồn KT8', noiDung: ND }, 'khacDapAn');
  push({ phan: 1, cau: 64, ch: 1, bai: 1, dapAn: 'B', nguon: 'Nguồn KT8', noiDung: ND }, 'khacBai');
  push({ phan: 1, cau: 65, ch: 1, bai: 0, dapAn: 'B', nguon: 'Nguồn KT8', noiDung: 'Một lò xo nhẹ (tự soạn) treo vật nặng dao động điều hòa theo phương thẳng đứng với biên độ nhỏ. Hỏi chu kì dao động thay đổi như thế nào so với lúc đầu?' }, 'khacNoiDung');
  // TC-8.3: kết quả bất thường (lớp 12, Chương I, bài riêng)
  const kq = (key, bai, dapAn, i) => push({ phan: 1, cau: 70 + i, ch: 0, dapAn, nguon: 'Nguồn KT8', noiDung: `KT8 câu kết quả ${key} (tự soạn), số ${i}.`, loiGiai: `Lời giải KT8 ${key} tự soạn dài.` }, key, (r) => { r[C('Bài')] = bai; });
  kq('kqX', BAI_KQ, 'B', 1); ['F1', 'F2', 'F3', 'F4'].forEach((f, i) => kq('kq' + f, BAI_KQ, 'ABCD'[i], 2 + i));
  kq('kqY', BAI_KQ2, 'C', 6); kq('kqZ', BAI_KQ2, 'A', 7); kq('kqW', BAI_KQ2, 'A', 8); kq('kqV', BAI_KQ2, 'D', 9);
  // TC-8.4: ghi chú cần kiểm tra
  push({ phan: 1, cau: 81, ch: 2, dapAn: 'D', nguon: 'Nguồn KT8', noiDung: 'KT8 câu ghi chú lời giải (tự soạn).', loiGiai: 'Lời giải mẫu. [CẦN GV KIỂM TRA] đáp án gốc ghi C.' }, 'gcLG');
  push({ phan: 3, cau: 82, ch: 2, dapAn: '1,2', nguon: 'Nguồn KT8', noiDung: 'KT8 câu ghi chú phân loại (tự soạn).', ghiChuPL: 'Bài gán tự động — thầy kiểm tra giúp.' }, 'gcPL');
  push({ phan: 1, cau: 83, ch: 2, dapAn: 'A', nguon: 'Nguồn KT8', noiDung: 'KT8 câu chưa tách phương án (tự soạn).', loiGiai: 'Chưa tách được phương án, xem ảnh gốc.' }, 'gcTach');
  push({ phan: 1, cau: 84, ch: 2, dapAn: 'B', nguon: 'Nguồn KT8', noiDung: 'KT8 câu cụm mới (tự soạn).', loiGiai: 'Lời giải có ghi XEM LẠI HÌNH VẼ GỐC.' }, 'gcMoi');
  return { rows, ma };
}

// ---------- Thế giới thử ----------
function world(opts = {}) {
  const g = createContext({ quiet: true, codePath: opts.codePath });
  g.setup();
  const built = opts.rows ? { rows: opts.rows, ma: {} } : myRows();
  let kho = null;
  if (opts.noPLCol) { // kho cũ: không có cột "Ghi chú phân loại"
    const khoId = 'KHO_GIA_CU_' + Math.random().toString(36).slice(2, 7);
    g._addSpreadsheet(khoId, { [KHO_TAB]: [K.HEADER.slice(0, -1)].concat(built.rows.map((r) => r.slice(0, -1))) });
    K.setSetting(g, { KHO_CAU_HOI_ID: khoId, THU_MUC_HINH_KHO_ID: '' });
    kho = { khoId, rows: built.rows };
  } else if (!opts.noBank) kho = K.install(g, { rows: built.rows, missingImages: 0 });
  K.setSetting(g, { CHO_LUYEN_TAP: 'CO' });
  const tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token;
  const w = { g, kho, ma: built.ma, rows: built.rows, tTok, st: { HS0001: null }, studentOut: [] };
  w.A = (a, b) => g.call(a, Object.assign({ token: tTok }, b || {}));
  w.S = (sid, a, b) => { const r = g.call(a, Object.assign({ token: w.st[sid || 'HS0001'] }, b || {})); w.studentOut.push([a, r]); return r; };
  w.st.HS0001 = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.ids = ['HS0001'];
  for (let i = 1; i < (opts.students || 1); i++) {
    const s = ok(w.A('adminSaveStudent', { student: { hoTen: 'HS thử ' + i, lop: '12A1', ngaySinh: '01/02/2008' } }), 'adminSaveStudent');
    w.st[s.id] = ok(g.call('loginPin', { studentId: s.id, pin: ['01', '02'].join('') })).token;
    w.ids.push(s.id);
  }
  return w;
}
const khoSheet = (w) => w.g._external[w.kho.khoId]._sheets[KHO_TAB];
const khoWrites = (w) => (w.kho ? (w.g._stats.extWrites[w.kho.khoId] || 0) : 0);
function noKhoWrites(w) { assert.strictEqual(khoWrites(w), 0, 'có lần ghi vào file kho: ' + khoWrites(w)); }
// adminReviewList: gom đủ (GHI_CHU chạy nhiều lô theo tiepTuc; gom mọi trang)
function review(w, nhom, extra = {}) {
  let cursor; let d; let n = 0;
  for (;;) {
    d = ok(w.A('adminReviewList', Object.assign({ nhom, cursor }, extra)), 'adminReviewList ' + nhom);
    if (d.tiepTuc == null || d.tiepTuc === '' || d.tiepTuc === false) break;
    cursor = d.tiepTuc; if (++n > 300) throw new Error('tiepTuc không dừng');
  }
  let items = (d.items || []).slice();
  if (!extra.trang) for (let p = 2; p <= (d.soTrang || 1); p++) items = items.concat(ok(w.A('adminReviewList', Object.assign({ nhom, trang: p }, extra))).items);
  return { d, items, batches: n + 1 };
}
const has = (items, ma) => items.filter((x) => x.ma === ma || (x.chiTiet && x.chiTiet.ma2 === ma));
const mark = (w, ma, trangThai, ghiChu) => ok(w.A('adminReviewMark', { ma, trangThai, ghiChu }), 'adminReviewMark');
const refresh = (w) => ok(w.A('adminBankMeta', { refresh: true }), 'adminBankMeta refresh');
function toQuestions(w, maKho, extra) {
  const qs = []; let cursor;
  for (let i = 0; i < 50; i++) {
    const d = ok(w.A('adminBankToQuestions', Object.assign({ maKho, cursor }, extra || {})));
    qs.push(...(d.questions || []));
    if (d.tiepTuc == null || d.tiepTuc === '' || d.tiepTuc === false) break; cursor = d.tiepTuc;
  }
  return qs;
}
const saveExam = (w, exam, questions) => ok(w.A('adminSaveExam', { exam: Object.assign({ tieuDe: 'Đề thử', lop: '12A1', thoiGian: 15, trangThai: 'MO', soLanLam: 0, hienLoiGiai: 'NGAY' }, exam), questions }), 'adminSaveExam').id;
const ndToMa = (w) => Object.fromEntries(w.rows.map((r) => [r[C('Nội dung câu hỏi')], r[0]]));
// Học sinh sid làm đề: pick(maKho|null, q) → đáp án
function doExam(w, sid, examId, pick) {
  const s = ok(w.S(sid, 'startExam', { examId }), 'startExam');
  const m = ndToMa(w); const ans = {};
  s.questions.forEach((q) => { ans[q.stt] = pick(m[q.noiDung] || null, q); });
  return ok(w.S(sid, 'submitExam', { attemptToken: s.attemptToken, answers: ans }), 'submitExam');
}
const decodeTok = (tok) => JSON.parse(Buffer.from(tok.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
const manual = (i) => ({ loai: 'TN', noiDung: `Câu tay số ${i} (tự soạn).`, A: 'một', B: 'hai', C: 'ba', D: 'bốn', dapAn: 'A', chuDe: 'Chủ đề tay', loiGiai: `Lời giải câu tay ${i} rất riêng.` });
function sync(w) {
  let cursor; let n = 0;
  for (;;) { const d = ok(w.A('adminPracticeSync', { filter: {}, mode: 'them', cursor }), 'adminPracticeSync'); if (d.tiepTuc == null || d.tiepTuc === '' || d.tiepTuc === false) break; cursor = d.tiepTuc; if (++n > 300) throw new Error('sync'); }
}
// Lưu cài đặt qua trang quản trị; nếu máy chủ bỏ qua khóa (trả ok nhưng Sheet không đổi) thì ghi thẳng CaiDat như giáo viên sửa tay.
const SETTINGS_NOTES = [];
function setSetting(w, k, v, opts = {}) {
  const sv = w.A('adminSaveSettings', { settings: { [k]: v } });
  const now = (w.g._sheets.CaiDat._data().find((r) => r[0] === k) || [])[1];
  if (sv.ok && now === v) return 'adminSaveSettings';
  SETTINGS_NOTES.push(k);
  info(`adminSaveSettings {${k}} → ${sv.ok ? 'ok nhưng Sheet KHÔNG đổi' : sv.error}; ghi thẳng CaiDat (giáo viên sửa tay)`);
  const d = w.g._sheets.CaiDat._data(); const r = d.find((x) => x[0] === k); if (r) r[1] = v; else d.push([k, v, '']);
  if (!opts.keepCache) clearCache(w.g);
  return 'tay';
}
const SECRET_RE = /"(dapAn|loiGiai|da|lg)"\s*:|docs\.google\.com\/spreadsheets|KHO_GIA/;

console.log('Kiểm thử độc lập Pha 8 — máy chủ:');

t('Chung: APP_VERSION hiện hành, features có review + reportQ, giữ các tính năng cũ', () => {
  const w = world({ noBank: true });
  const p = ok(w.g.call('publicConfig'));
  assert.strictEqual(w.g.APP_VERSION, CUR_VERSION);
  ['review', 'reportQ', 'changePin', 'goal', 'bootstrap', 'cache', 'bank', 'practice', 'notebook'].forEach((f) => assert(p.features.includes(f), 'thiếu ' + f));
  info('features: ' + p.features.join(','));
});

console.log('\nTC-8.1 — nhóm LOAI');
t('TC-8.1 đủ 5 lý do loại (khongRoDang, khongDapAn, dapAnSai, thieuPhuongAn, thieuNoiDung) → đúng câu, đúng lý do; Phần IV không vào danh sách', () => {
  const w = world();
  const { d, items } = review(w, 'LOAI');
  const want = { khongRoDang: /rõ dạng|không rõ phần/i, khongDapAn: /chưa có đáp án|thiếu đáp án/i, dapAnSai: /định dạng|sai dạng/i, thieuPhuongAn: /phương án/i, thieuNoiDung: /nội dung/i };
  for (const [code, re] of Object.entries(want)) {
    const it = has(items, w.ma[code]);
    assert.strictEqual(it.length, 1, `${code} (${w.ma[code]}) xuất hiện ${it.length} lần`);
    const x = it[0];
    assert((x.chiTiet && x.chiTiet.loi === code) || re.test(x.lyDo), `${code}: lý do "${x.lyDo}" / ${JSON.stringify(x.chiTiet)}`);
    assert(re.test(x.lyDo), `${code}: lyDo hiển thị không rõ: "${x.lyDo}"`);
    info(`${code}: "${x.lyDo}" hàng ${x.hang}`);
  }
  assert(/approx 4,6|≈ ?4,6|4,6/.test(has(items, w.ma.dapAnSai)[0].lyDo), 'lý do đáp án sai dạng nên nêu đáp án');
  assert.strictEqual(has(items, w.ma.tuLuan).length, 0, 'Phần IV có đáp án lọt vào LOAI');
  assert.strictEqual(has(items, w.ma.tuLuan2).length, 0, 'Phần IV chưa có đáp án lọt vào LOAI');
  // mọi câu Phần IV của kho đều không có
  const p4 = w.rows.filter((r) => /Phần IV/.test(r[C('Dạng câu hỏi')])).map((r) => r[0]);
  assert.deepStrictEqual(items.filter((x) => p4.includes(x.ma)).map((x) => x.ma), []);
  // danh sách không chứa đáp án đầy đủ / lời giải
  assert(!/"(dapAn|loiGiai)"\s*:/.test(JSON.stringify(d)), 'danh sách có dapAn/loiGiai');
  assert(!JSON.stringify(d).includes('Lời giải mẫu'), 'danh sách chứa lời giải');
  info(`LOAI: ${items.length} câu (dem ${JSON.stringify(d.dem)})`);
  assert.strictEqual(d.dem.LOAI, items.length, 'dem.LOAI khớp số câu');
  noKhoWrites(w);
});

console.log('\nTC-8.2 — nhóm TRUNG');
t('TC-8.2 cùng bài + phần + đáp án, khác vài chữ → đúng một cặp; khác đáp án / khác bài / khác nội dung → không', () => {
  const w = world();
  const { items } = review(w, 'TRUNG');
  const pairOf = (x) => [x.ma, x.chiTiet && x.chiTiet.ma2].sort().join('|');
  const ab = [w.ma.trA, w.ma.trB].sort().join('|');
  const pAB = items.filter((x) => pairOf(x) === ab);
  assert.strictEqual(pAB.length, 1, 'cặp trA–trB xuất hiện ' + pAB.length + ' lần');
  info(`cặp: "${pAB[0].lyDo}" (hàng ${pAB[0].hang} & ${pAB[0].chiTiet.hang2})`);
  assert(/\d+\s*%/.test(pAB[0].lyDo) && pAB[0].lyDo.includes(pAB[0].chiTiet.ma2), 'lý do nên ghi % giống và mã câu kia');
  for (const k of ['khacDapAn', 'khacBai', 'khacNoiDung']) assert.deepStrictEqual(has(items, w.ma[k]).map(pairOf), [], k + ' bị ghép cặp');
  // mỗi cặp một lần trong toàn danh sách
  const keys = items.map(pairOf); assert.strictEqual(new Set(keys).size, keys.length, 'có cặp lặp lại');
  // không câu bị loại nào trong nhóm trùng
  noKhoWrites(w);
});
function realisticRows(n, noAnsRate) {
  // 13 000 hàng văn bản ngẫu nhiên (tự sinh), câu "lỗi" (chưa có đáp án) theo tỉ lệ; vài cặp trùng cài sẵn
  // từ vựng giả ~3 000 từ ghép từ âm tiết (độ giống giữa hai câu ngẫu nhiên thấp như kho thật)
  const syl = 'ba bi bo bu ca co cu da do du ga go gu ha ho hu la lo lu ma mo mu na no nu pa po pu ra ro ru sa so su ta to tu va vo vu xa xo xu'.split(' ');
  const words = []; for (let a = 0; a < syl.length; a++) for (let b = 0; b < syl.length; b++) words.push(syl[a] + syl[b]);
  let s = 12345; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; // mulberry32
  const rows = []; let planted = 0;
  for (let i = 0; i < n; i++) {
    const phan = [1, 1, 1, 2, 3][i % 5];
    const len = 35 + Math.floor(rnd() * 25);
    const nd = 'Câu ' + i + ' (tự sinh): ' + Array.from({ length: len }, () => words[Math.floor(rnd() * words.length)]).join(' ') + ' $p_1V_1 = p_2V_2$.';
    const dapAn = rnd() < noAnsRate ? '' : phan === 1 ? 'ABCD'[i % 4] : phan === 2 ? 'a) Đúng b) Sai c) Đúng d) Sai' : '1,5';
    const r = K.row({ phan, cau: i + 1, ch: i % 3, bai: i % 2 && i % 3 !== 2 ? 1 : 0, nguon: 'Nguồn lớn ' + (i % 7), dapAn, noiDung: nd });
    rows.push(r);
    if (i % 1000 === 7 && dapAn) { const r2 = r.slice(); r2[0] = r[0] + 'T'; r2[C('Nội dung câu hỏi')] = nd.replace('(tự sinh)', '(tự sinh, bản sao)'); rows.push(r2); planted++; }
  }
  return { rows, planted };
}
function perfTrung(sets) {
  for (const [ten, mk] of sets) {
    const { rows, planted } = mk();
    const w = world({ rows });
    const t0 = Date.now(); refresh(w); const tIdx = Date.now() - t0;
    const t1 = Date.now(); const { d, items } = review(w, 'TRUNG'); const tTr = Date.now() - t1;
    clearCache(w.g);
    const t2 = Date.now(); review(w, 'TRUNG'); const tCold = Date.now() - t2;
    info(`${ten}: ${rows.length} hàng · dựng chỉ mục ${tIdx} ms · TRUNG ${tTr} ms · TRUNG khi đệm trống (gồm đọc kho) ${tCold} ms · ${d.tong} cặp${d.trungDu ? ' (bị cắt)' : ''}`);
    assert(tTr < 10000 && tCold < 10000, 'TRUNG quá 10 giây');
    if (planted != null) {
      const found = items.filter((x) => String(x.chiTiet && x.chiTiet.ma2).endsWith('T') || String(x.ma).endsWith('T')).length;
      info(`  cặp cài sẵn: ${planted}, tìm được ${found}`);
      assert.strictEqual(found, planted, 'thiếu cặp cài sẵn');
    }
    noKhoWrites(w);
  }
}
t('TC-8.2 (hiệu năng) kho giả 13 000 hàng văn bản tự sinh (72 % và 10 % chưa đáp án, có cặp trùng cài sẵn): TRUNG < 10 giây, tìm đủ cặp', () => {
  perfTrung([['ngẫu nhiên, 72% chưa đáp án', () => realisticRows(13000, 0.72)], ['ngẫu nhiên, 10% chưa đáp án', () => realisticRows(13000, 0.10)]]);
});
t('TC-8.2 (hiệu năng, trường hợp xấu nhất) kho bigRows 13 000 hàng gần giống hệt nhau: TRUNG < 10 giây', () => {
  perfTrung([['bigRows (mọi câu gần giống)', () => ({ rows: K.bigRows(13000), planted: null })]]);
});

console.log('\nTC-8.3 — nhóm KQ');
t('TC-8.3 12 lượt/1 đúng → có; 12 lượt/8 chọn cùng phương án sai → có; 9 lượt/0 đúng → không; đếm cả KetQua và KetQuaLuyenTap', () => {
  const w = world({ students: 12 });
  sync(w);
  const M = w.ma;
  // 5 lượt luyện tập (Bài 98: đúng 5 câu TN → mọi bài luyện đều có X); chỉ học sinh 1 làm đúng X
  for (let i = 0; i < 5; i++) {
    const sid = w.ids[i];
    const st = ok(w.S(sid, 'practiceStart', { kieu: 'TU_TAO', bai: [BAI_KQ], so: { TN: 5 }, phut: 5 }), 'practiceStart');
    const qids = decodeTok(st.attemptToken).qids;
    assert(qids.includes(M.kqX), 'bài luyện không có X');
    const ans = {}; qids.forEach((q, k) => { ans[k + 1] = q === M.kqX ? (i === 0 ? 'B' : 'D') : 'A'; });
    ok(w.S(sid, 'submitExam', { attemptToken: st.attemptToken, answers: ans }), 'submit luyện tập');
  }
  const kqPractice = review(w, 'KQ').items;
  info('sau 5 lượt luyện: KQ có X? ' + (has(kqPractice, M.kqX).length ? 'có (SAI: < 10 lượt)' : 'không (đúng: < 10 lượt)'));
  assert.strictEqual(has(kqPractice, M.kqX).length, 0, 'X mới 5 lượt đã vào KQ');
  // Đề X: 7 lượt, sai cả (đáp án X = B)
  const eX = saveExam(w, { tieuDe: 'Đề X' }, toQuestions(w, [M.kqX]));
  for (let i = 5; i < 12; i++) doExam(w, w.ids[i], eX, () => 'ACD'[i % 3]);
  // Đề Y/W/V: 12 lượt
  const eY = saveExam(w, { tieuDe: 'Đề YWV' }, toQuestions(w, [M.kqY, M.kqW, M.kqV]));
  w.ids.forEach((sid, i) => doExam(w, sid, eY, (ma) => (ma === M.kqY ? (i < 8 ? 'A' : 'C')
    : ma === M.kqW ? (i < 6 ? 'A' : 'BBCCDD'[i - 6]) : (i < 2 ? 'D' : 'AAAABBBCCC'[i - 2]))));
  // Đề Z: 9 lượt, sai cả
  const eZ = saveExam(w, { tieuDe: 'Đề Z' }, toQuestions(w, [M.kqZ]));
  for (let i = 0; i < 9; i++) doExam(w, w.ids[i], eZ, () => 'B');
  const stale = review(w, 'KQ').items;
  info('ngay sau khi có thêm bài nộp (chưa Đọc lại kho): KQ = [' + stale.map((x) => x.ma).join(', ') + ']');
  refresh(w);
  const { d, items } = review(w, 'KQ');
  const X = has(items, M.kqX)[0]; const Y = has(items, M.kqY)[0];
  assert(X, 'X (12 lượt = 7 KetQua + 5 KetQuaLuyenTap, 1 đúng) không có trong KQ'); info('X: ' + X.lyDo + ' ' + JSON.stringify(X.chiTiet));
  assert(/12 lượt/.test(X.lyDo), 'X phải đếm 12 lượt (cả KetQuaLuyenTap): ' + X.lyDo);
  assert(/\b8\s*%/.test(X.lyDo), 'X tỉ lệ đúng ~8 %: ' + X.lyDo);
  assert(Y, 'Y (12 lượt, 8 chọn A) không có trong KQ'); info('Y: ' + Y.lyDo);
  assert(/12 lượt/.test(Y.lyDo) && /67\s*%/.test(Y.lyDo) && /\bA\b/.test(Y.lyDo), 'Y nên ghi 12 lượt, 67 % chọn A: ' + Y.lyDo);
  assert.strictEqual(has(items, M.kqZ).length, 0, 'Z (9 lượt) không được vào KQ');
  assert.strictEqual(has(items, M.kqW).length, 0, 'W (50 % đúng, sai rải) không được vào KQ');
  assert.strictEqual(has(items, M.kqV).length, 0, 'V (16,7 % đúng, sai rải ≤ 33 %) không được vào KQ');
  assert(!/"(dapAn|loiGiai)"\s*:/.test(JSON.stringify(d)));
  info(`KQ: ${items.length} câu`);
  noKhoWrites(w);
});

console.log('\nTC-8.4 — nhóm GHI_CHU');
t('TC-8.4 "[CẦN GV KIỂM TRA]" trong lời giải, "thầy kiểm tra giúp" ở Ghi chú phân loại, "Chưa tách được phương án" → có; cụm mới có hiệu lực sau Đọc lại kho', () => {
  const w = world();
  const r1 = review(w, 'GHI_CHU');
  info(`GHI_CHU lần 1: ${r1.items.length} câu, ${r1.batches} lượt gọi; tuKhoa ${JSON.stringify(r1.d.tuKhoa)}`);
  for (const k of ['gcLG', 'gcPL', 'gcTach']) assert.strictEqual(has(r1.items, w.ma[k]).length, 1, k + ' thiếu');
  assert.strictEqual(has(r1.items, w.ma.gcMoi).length, 0, 'cụm chưa khai báo đã khớp');
  assert(!JSON.stringify(r1.d).includes('đáp án gốc ghi C'), 'danh sách chứa lời giải nguyên văn');
  const cur = w.g._sheets.CaiDat._data().find((r) => r[0] === 'TU_KHOA_CAN_SOAT');
  assert(cur, 'CaiDat thiếu TU_KHOA_CAN_SOAT sau setup');
  const how = setSetting(w, 'TU_KHOA_CAN_SOAT', cur[1] + '; XEM LẠI HÌNH VẼ', { keepCache: true });
  refresh(w);
  let r2 = review(w, 'GHI_CHU');
  if (how === 'tay') {
    info('sửa tay CaiDat rồi bấm Đọc lại kho ngay (đệm CaiDat còn): cụm mới ' + (has(r2.items, w.ma.gcMoi).length ? 'CÓ hiệu lực' : 'CHƯA có hiệu lực') + ' (kiểm riêng ở ca "TC-8.4 (ngay)"); xóa đệm CaiDat rồi đọc lại:');
    Object.keys(w.g._cache).forEach((k) => { if (/CaiDat|setting|cfg/i.test(k)) delete w.g._cache[k]; });
    refresh(w); r2 = review(w, 'GHI_CHU');
  }
  assert.strictEqual(has(r2.items, w.ma.gcMoi).length, 1, 'cụm mới không có hiệu lực sau Đọc lại kho');
  info('sau khi thêm cụm + Đọc lại kho: ' + has(r2.items, w.ma.gcMoi)[0].lyDo);
  noKhoWrites(w);
});
t('TC-8.4 (ngay) giáo viên thêm cụm vào TU_KHOA_CAN_SOAT (Cài đặt hoặc sửa CaiDat) rồi bấm "Đọc lại kho" ngay: cụm mới có hiệu lực', () => {
  const w = world();
  review(w, 'GHI_CHU'); // giáo viên đã mở tab trước đó (đệm CaiDat đang còn)
  const cur = w.g._sheets.CaiDat._data().find((r) => r[0] === 'TU_KHOA_CAN_SOAT');
  const how = setSetting(w, 'TU_KHOA_CAN_SOAT', cur[1] + '; XEM LẠI HÌNH VẼ', { keepCache: true });
  refresh(w);
  const r = review(w, 'GHI_CHU');
  info('cách lưu: ' + how + '; cụm mới ' + (has(r.items, w.ma.gcMoi).length ? 'có' : 'CHƯA có') + ' hiệu lực ngay sau Đọc lại kho');
  assert.strictEqual(has(r.items, w.ma.gcMoi).length, 1, 'phải chờ đệm CaiDat hết hạn mới có hiệu lực');
});
t('TC-8.4 kho không có cột "Ghi chú phân loại": mọi nhóm vẫn chạy, GHI_CHU vẫn tìm được ghi chú trong lời giải', () => {
  const w = world({ noPLCol: true });
  for (const n of ['LOAI', 'TRUNG', 'KQ', 'GHI_CHU', 'BAO_LOI']) review(w, n);
  const r = review(w, 'GHI_CHU');
  assert.strictEqual(has(r.items, w.ma.gcLG).length, 1);
  assert.strictEqual(has(r.items, w.ma.gcPL).length, 0);
  ok(w.A('adminBankList', { filter: {}, page: 1, size: 20 }));
  noKhoWrites(w);
});
t('TC-8.4 (chia lô) GHI_CHU trên kho 13 000 hàng, Sheet chậm: chạy nhiều lượt theo tiepTuc, mỗi lượt < 6 phút, đủ kết quả', () => {
  const rows = realisticRows(13000, 0.5).rows;
  rows[12000][C('Lời giải')] = 'Ở cuối kho: [CẦN GV KIỂM TRA].';
  const w = world({ rows });
  refresh(w);
  // giả lập Sheet thật chậm: mỗi lần đọc một vùng của trang kho tốn 30 giây (đồng hồ giả; Pha 20: chỉ mục đã nhớ tạm được nên mức 20 giây xong trong một lượt) → máy chủ phải chia lượt
  const ks = khoSheet(w); const gr = ks.getRange;
  ks.getRange = (...a) => { const rg = gr(...a); const gv = rg.getValues; rg.getValues = () => { w.g._clock.advance(30000); return gv(); }; return rg; };
  let cursor; let n = 0; let maxMs = 0; let d;
  for (;;) {
    const c0 = w.g._clock.offset(); const t0 = Date.now();
    d = ok(w.A('adminReviewList', { nhom: 'GHI_CHU', cursor }));
    maxMs = Math.max(maxMs, Date.now() - t0 + (w.g._clock.offset() - c0));
    n++;
    if (d.tiepTuc == null || d.tiepTuc === '' || d.tiepTuc === false) break; cursor = d.tiepTuc; if (n > 300) throw new Error('không dừng');
  }
  info(`${n} lượt gọi (mỗi lần đọc vùng kho = 30 s giả), lượt lâu nhất ${(maxMs / 1000).toFixed(0)} s, ${d.tong} câu; tìm thấy câu ở hàng 12 000: ${has(d.items, rows[12000][0]).length ? 'có' : 'không'}`);
  assert(n >= 2, 'không chia lượt');
  assert(maxMs < 6 * 60000, 'một lượt vượt 6 phút');
  assert(has(d.items, rows[12000][0]).length === 1, 'thiếu câu ở cuối kho');
  noKhoWrites(w);
});

console.log('\nTC-8.5 — đánh dấu soát');
t('TC-8.5 Đã soát → ẩn; Hiện cả câu đã soát → hiện với nhãn; sửa kho + Đọc lại kho → hiện lại "Đã đổi sau khi soát"; đánh dấu 2 lần không tạo 2 hàng', () => {
  const w = world();
  const ma = w.ma.khongDapAn;
  const before = review(w, 'LOAI');
  assert.strictEqual(has(before.items, ma).length, 1);
  mark(w, ma, 'DA_SOAT');
  const after = review(w, 'LOAI');
  assert.strictEqual(has(after.items, ma).length, 0, 'câu đã soát vẫn hiện');
  assert.strictEqual(after.d.dem.LOAI, before.d.dem.LOAI - 1, 'đếm nhóm không giảm');
  const all = review(w, 'LOAI', { hienDaSoat: true });
  const x = has(all.items, ma)[0];
  assert(x && /DA_SOAT/.test(x.trangThai), 'hienDaSoat: câu không hiện / thiếu nhãn: ' + JSON.stringify(x));
  mark(w, ma, 'DA_SOAT');
  const rowsOf = () => w.g._sheets.SoatCau._data().slice(1).filter((r) => r[0] === ma);
  assert.strictEqual(rowsOf().length, 1, 'đánh dấu 2 lần tạo ' + rowsOf().length + ' hàng');
  info('hàng SoatCau: ' + JSON.stringify(rowsOf()[0]));
  assert(/mật khẩu quản trị/i.test(rowsOf()[0].join('|')), 'cột người soát nên ghi "mật khẩu quản trị"');
  // sửa nội dung câu trong kho giả (như giáo viên sửa trên Sheet kho), đọc lại kho
  const kd = khoSheet(w)._data(); const ri = kd.findIndex((r) => r[0] === ma);
  kd[ri][C('Nội dung câu hỏi')] = 'KT8 câu chưa có đáp án (tự soạn), giáo viên đã sửa lời.';
  refresh(w);
  const again = review(w, 'LOAI');
  const y = has(again.items, ma)[0];
  assert(y, 'sửa kho rồi đọc lại: câu không hiện lại');
  assert(/Đã đổi sau khi soát/.test(JSON.stringify(y)) || /DOI|đổi/i.test(y.trangThai), 'thiếu nhãn "Đã đổi sau khi soát": ' + JSON.stringify(y));
  info('hiện lại: trangThai=' + JSON.stringify(y.trangThai));
  // CAN_SUA luôn hiện, kèm ghi chú
  const m2 = w.ma.thieuPhuongAn;
  mark(w, m2, 'CAN_SUA', 'Thiếu phương án D, cần bổ sung');
  const z = has(review(w, 'LOAI').items, m2)[0];
  assert(z && /CAN_SUA/.test(z.trangThai) && /Thiếu phương án D/.test(JSON.stringify(z)), 'CAN_SUA phải hiện kèm ghi chú: ' + JSON.stringify(z));
  // trangThai rỗng = xóa dấu → hiện lại bình thường
  mark(w, m2, '');
  const z2 = has(review(w, 'LOAI').items, m2)[0];
  assert(z2 && !z2.trangThai, 'xóa dấu: ' + JSON.stringify(z2));
  // ghi chú > 500 ký tự
  const long = w.A('adminReviewMark', { ma: m2, trangThai: 'CAN_SUA', ghiChu: 'x'.repeat(800) });
  const gc = w.g._sheets.SoatCau._data().find((r) => r[0] === m2)[3];
  info('ghi chú 800 ký tự → ' + (long.ok ? 'lưu ' + String(gc).length + ' ký tự' : 'từ chối "' + long.error + '"'));
  assert(String(gc).length <= 500, 'ghi chú vượt 500 ký tự');
  // cặp nghi trùng: đánh dấu cả hai câu → cặp ẩn
  const ab = [w.ma.trA, w.ma.trB];
  const trBefore = review(w, 'TRUNG').items.filter((p) => ab.includes(p.ma) && ab.includes(p.chiTiet.ma2)).length;
  ok(w.A('adminReviewMark', { ma: ab, trangThai: 'DA_SOAT' }), 'đánh dấu cả cặp');
  const trAfter = review(w, 'TRUNG').items.filter((p) => ab.includes(p.ma) && ab.includes(p.chiTiet.ma2)).length;
  info(`cặp trùng: trước ${trBefore}, sau "Đã soát cả hai" ${trAfter}`);
  assert.strictEqual(trBefore, 1); assert.strictEqual(trAfter, 0);
  // mã lạ / trạng thái lạ
  assert(!w.A('adminReviewMark', { ma: w.ma.trA, trangThai: 'XOA_HET' }).ok, 'trạng thái lạ phải bị từ chối');
  noKhoWrites(w);
});

console.log('\nTC-8.6 — kho chỉ đọc');
t('TC-8.6 chạy mọi action của pha (list 5 nhóm, mark, báo lỗi, bankList caLoi, toQuestions caLoi, meta refresh) → 0 lần ghi vào file kho', () => {
  const w = world({ students: 2 });
  w.g._resetStats();
  for (const n of ['LOAI', 'TRUNG', 'KQ', 'GHI_CHU', 'BAO_LOI']) { review(w, n); review(w, n, { hienDaSoat: true, lop: 'Lớp 12' }); }
  refresh(w);
  mark(w, w.ma.khongDapAn, 'DA_SOAT'); mark(w, w.ma.dapAnSai, 'CAN_SUA', 'ghi chú'); mark(w, w.ma.dapAnSai, '');
  ok(w.A('adminBankList', { filter: { q: w.ma.khongDapAn }, caLoi: true, page: 1, size: 20 }));
  toQuestions(w, [w.ma.khongDapAn, w.ma.trA], { caLoi: true });
  const e = saveExam(w, { tieuDe: 'Đề báo lỗi' }, toQuestions(w, [w.ma.trA, w.ma.gcLG]));
  const res = doExam(w, null, e, () => 'A');
  ok(w.S(null, 'reportQuestion', { resultId: res.id, stt: 1, lyDo: 'DAP_AN', ghiChu: 'thử' }), 'reportQuestion');
  mark(w, w.ma.trA, 'DA_SOAT');
  ok(w.A('adminBankMeta'));
  const s = w.g._stats;
  info(`ghi vào file kho: ${s.extWrites[w.kho.khoId] || 0}; openById ${s.openById}; ghi Sheet web: ${JSON.stringify(s.writes)}`);
  noKhoWrites(w);
  assert(!Object.keys(s.writes).some((n) => n === KHO_TAB), 'có ghi vào trang "Kho câu hỏi"');
});

console.log('\nTC-8.7 — liên kết Sheet kho');
t('TC-8.7 bankMeta.link có id kho + gid của "Kho câu hỏi"; hang của mỗi câu đúng số hàng trong Sheet kho; không có trong phản hồi học sinh', () => {
  const w = world();
  const meta = ok(w.A('adminBankMeta'));
  const gid = khoSheet(w).getSheetId();
  info('link: ' + meta.link);
  assert(meta.link && meta.link.includes('/spreadsheets/d/' + w.kho.khoId + '/'), 'link thiếu id kho');
  assert(new RegExp('[#&?]gid=' + gid + '(\\D|$)').test(meta.link), 'gid sai (cần ' + gid + ')');
  const rowNo = (ma) => khoSheet(w)._data().findIndex((r) => r[0] === ma) + 1;
  let n = 0;
  for (const nhom of ['LOAI', 'TRUNG', 'GHI_CHU']) {
    for (const x of review(w, nhom).items) {
      assert.strictEqual(+x.hang, rowNo(x.ma), `${nhom} ${x.ma}: hang ${x.hang} ≠ ${rowNo(x.ma)}`); n++;
      if (x.chiTiet && x.chiTiet.ma2) { assert.strictEqual(+x.chiTiet.hang2, rowNo(x.chiTiet.ma2), 'hang2 sai'); n++; }
    }
  }
  const bl = ok(w.A('adminBankList', { filter: { q: w.ma.trA }, page: 1, size: 5 })).items[0];
  assert.strictEqual(+bl.hang, rowNo(w.ma.trA), 'adminBankList hang sai');
  info(`${n} số hàng khớp Sheet kho`);
  // phía học sinh
  const e = saveExam(w, { tieuDe: 'Đề link' }, toQuestions(w, [w.ma.trA, w.ma.gcLG]));
  const res = doExam(w, null, e, () => 'B');
  ok(w.S(null, 'reportQuestion', { resultId: res.id, stt: 1, lyDo: 'HINH', ghiChu: 'thử' }));
  w.S(null, 'myResults'); w.S(null, 'publicConfig'); w.S(null, 'notebook'); w.S(null, 'bootstrap');
  const pc = w.g.call('publicConfig'); w.studentOut.push(['publicConfig (không token)', pc]);
  const bad = w.studentOut.filter(([, r]) => /docs\.google\.com\/spreadsheets|gid=/.test(JSON.stringify(r)) || JSON.stringify(r).includes(w.kho.khoId));
  assert.deepStrictEqual(bad.map(([a]) => a), [], 'phản hồi học sinh có link/id kho');
  info('đã soi ' + w.studentOut.length + ' phản hồi học sinh: ' + [...new Set(w.studentOut.map(([a]) => a))].join(', '));
});

console.log('\nTC-8.8 — Ngân hàng tìm cả câu bị loại');
t('TC-8.8 không caLoi: như cũ (không câu lỗi); caLoi + mã câu lỗi → thấy, có loi/lyDo; đề gốc, ma trận, giỏ không lấy câu lỗi', () => {
  const w = world();
  const errs = ['khongRoDang', 'khongDapAn', 'dapAnSai', 'thieuPhuongAn', 'thieuNoiDung'].map((k) => w.ma[k]);
  const listAll = (extra) => { const out = []; let page = 1; for (;;) { const d = ok(w.A('adminBankList', Object.assign({ filter: {}, page, size: 100 }, extra))); out.push(...d.items); if (!d.items.length || out.length >= d.tong) return { items: out, tong: d.tong }; page++; } };
  const plain = listAll();
  assert.deepStrictEqual(plain.items.filter((x) => x.loi || errs.includes(x.maKho)).map((x) => x.maKho), [], 'không tick mà có câu lỗi');
  for (const m of errs) {
    assert.strictEqual(ok(w.A('adminBankList', { filter: { q: m }, page: 1, size: 20 })).items.length, 0, 'không tick: tìm được ' + m);
    const it = ok(w.A('adminBankList', { filter: { q: m }, caLoi: true, page: 1, size: 20 })).items.filter((x) => x.maKho === m);
    assert.strictEqual(it.length, 1, 'tick: không tìm được ' + m);
    assert(it[0].loi && it[0].lyDo, 'câu lỗi thiếu loi/lyDo: ' + JSON.stringify(it[0]));
  }
  const withErr = listAll({ caLoi: true });
  info(`không tick: ${plain.tong} câu; tick: ${withErr.tong} câu`);
  assert(withErr.tong > plain.tong);
  // câu dùng được trong danh sách tick giống hệt danh sách không tick
  const strip = (x) => JSON.stringify(Object.assign({}, x, { daDung: 0 }));
  const good = withErr.items.filter((x) => !x.loi);
  assert.deepStrictEqual(good.map(strip).sort(), plain.items.map(strip).sort(), 'câu dùng được bị thay đổi khi tick');
  // đề gốc, ma trận
  const meta = ok(w.A('adminBankMeta'));
  const src = meta.nguon.find((n) => /KT8/.test(n.ten));
  const s = ok(w.A('adminBankSource', { nguon: src.ma != null ? src.ma : src.ten }));
  assert.deepStrictEqual(s.items.filter((x) => errs.includes(x.maKho)).map((x) => x.maKho), [], 'Lấy đề gốc có câu lỗi');
  for (const seed of [1, 2, 3, 4, 5]) {
    const mx = ok(w.A('adminBankMatrix', { so: { TN: 30, DS: 8, TL: 8 }, seed }));
    assert.deepStrictEqual(mx.maKho.filter((x) => errs.includes(x)), [], 'ma trận chọn câu lỗi');
  }
  // giỏ: adminBankToQuestions không caLoi không trả câu lỗi
  const q = toQuestions(w, errs);
  assert.deepStrictEqual(q.map((x) => x.maKho).filter((x) => errs.includes(x)), [], 'giỏ lấy được câu lỗi');
  // caLoi (Xem đầy đủ) trả câu lỗi → lưu vào đề phải bị từ chối
  const qe = toQuestions(w, [w.ma.khongDapAn], { caLoi: true });
  info('adminBankToQuestions caLoi → ' + qe.length + ' câu (dùng cho Xem đầy đủ)');
  if (qe.length) {
    const r = w.A('adminSaveExam', { exam: { tieuDe: 'Đề có câu lỗi', lop: '12A1', thoiGian: 10 }, questions: qe });
    info('lưu đề với câu lỗi: ' + (r.ok ? 'ĐƯỢC NHẬN' : '"' + r.error + '"'));
    assert(!r.ok, 'đề lưu được câu lỗi');
  }
  noKhoWrites(w);
});

console.log('\nTC-8.9 — phân quyền');
t('TC-8.9 học sinh / không token gọi adminReviewList, adminReviewMark (và adminBankList caLoi) → bị từ chối, không ghi SoatCau', () => {
  const w = world();
  const before = w.g._sheets.SoatCau._data().length;
  for (const [a, b] of [['adminReviewList', { nhom: 'LOAI' }], ['adminReviewMark', { ma: w.ma.khongDapAn, trangThai: 'DA_SOAT' }], ['adminBankList', { filter: { q: w.ma.khongDapAn }, caLoi: true, page: 1, size: 5 }], ['adminBankToQuestions', { maKho: [w.ma.khongDapAn], caLoi: true }]]) {
    const r1 = w.S(null, a, b); const r2 = w.g.call(a, b); const r3 = w.g.call(a, Object.assign({ token: 'giả.mạo' }, b));
    assert(!r1.ok && !r2.ok && !r3.ok, a + ' không bị từ chối');
    assert(!SECRET_RE.test(JSON.stringify([r1, r2, r3])), a + ': phản hồi từ chối lộ dữ liệu');
    info(`${a}: "${r1.error}" / "${r2.error}"`);
  }
  assert.strictEqual(w.g._sheets.SoatCau._data().length, before);
});

console.log('\nTC-8.10 — tương thích');
t('TC-8.10 máy chủ 1.8.0 (fixture): không có review/reportQ; adminReviewList "Không có chức năng"; Sheet cũ chưa có SoatCau/BaoLoiCau: danh sách chạy, lần ghi đầu tự tạo', () => {
  const o = world({ codePath: path.join(__dirname, 'fixtures', 'Code-1.8.0.gs') });
  const p = ok(o.g.call('publicConfig'));
  assert.strictEqual(o.g.APP_VERSION, '1.8.0');
  assert(!p.features.includes('review') && !p.features.includes('reportQ'), 'features 1.8.0: ' + p.features);
  const r = o.A('adminReviewList', { nhom: 'LOAI' });
  assert(!r.ok && /Không có chức năng/.test(r.error), r.error);
  info('1.8.0: ' + r.error);
  // Sheet cũ (đã chạy 1.8.0): không có SoatCau, BaoLoiCau, 2 dòng CaiDat mới
  const w = world({ students: 1 });
  const ss = w.g.SpreadsheetApp.getActiveSpreadsheet();
  ['SoatCau', 'BaoLoiCau'].forEach((n) => ss.deleteSheet(ss.getSheetByName(n)));
  const cd = w.g._sheets.CaiDat._data();
  for (let i = cd.length - 1; i >= 0; i--) if (/^(TU_KHOA_CAN_SOAT|CHO_BAO_LOI)$/.test(cd[i][0])) cd.splice(i, 1);
  clearCache(w.g);
  for (const n of ['LOAI', 'TRUNG', 'KQ', 'GHI_CHU', 'BAO_LOI']) review(w, n);
  assert.strictEqual(has(review(w, 'GHI_CHU').items, w.ma.gcLG).length, 1, 'thiếu TU_KHOA_CAN_SOAT: phải dùng mặc định');
  assert.strictEqual(ok(w.g.call('publicConfig')).baoLoi, true, 'thiếu CHO_BAO_LOI: mặc định CO');
  mark(w, w.ma.khongDapAn, 'DA_SOAT');
  assert(w.g._sheets.SoatCau, 'lần ghi đầu không tạo SoatCau');
  assert.strictEqual(w.g._sheets.SoatCau._data().slice(1).filter((x) => x[0] === w.ma.khongDapAn).length, 1);
  const e = saveExam(w, { tieuDe: 'Đề cũ' }, [manual(1), manual(2)]);
  const res = doExam(w, null, e, () => 'B');
  ok(w.S(null, 'reportQuestion', { resultId: res.id, stt: 1, lyDo: 'KHAC', ghiChu: 'Sheet cũ' }));
  assert(w.g._sheets.BaoLoiCau && w.g._sheets.BaoLoiCau._data().length === 2, 'lần báo lỗi đầu không tạo BaoLoiCau');
  info('SoatCau, BaoLoiCau tự tạo; tiêu đề: ' + JSON.stringify(w.g._sheets.SoatCau._data()[0]) + ' / ' + JSON.stringify(w.g._sheets.BaoLoiCau._data()[0]));
  // setup chạy lại an toàn: không trùng dòng CaiDat, không mất dữ liệu
  w.g.setup(); w.g.setup();
  const cnt = (k) => w.g._sheets.CaiDat._data().filter((x) => x[0] === k).length;
  assert.strictEqual(cnt('TU_KHOA_CAN_SOAT'), 1); assert.strictEqual(cnt('CHO_BAO_LOI'), 1);
  assert.strictEqual(w.g._sheets.SoatCau._data().length, 2); assert.strictEqual(w.g._sheets.BaoLoiCau._data().length, 2);
});

console.log('\nTC-8.11 — học sinh báo lỗi');
t('TC-8.11 báo lỗi câu trong bài đã nộp + đã xem đáp án → ghi BaoLoiCau, nhóm BAO_LOI đếm số em; báo lại cùng câu → cập nhật; ghi chú HTML giữ nguyên văn', () => {
  const w = world({ students: 3 });
  const e = saveExam(w, { tieuDe: 'Đề có đáp án' }, toQuestions(w, [w.ma.trA, w.ma.gcLG]).concat([manual(1)]));
  const res = w.ids.map((sid) => doExam(w, sid, e, () => 'A'));
  const qOrder = ok(w.A('adminGetExam', { examId: e })).questions;
  const sttOf = (ma) => qOrder.find((q) => q.maKho === ma).stt;
  const XSS = '<img src=x onerror="window.__xss=1"><b>đậm</b> & "nháy"';
  const r1 = ok(w.S(w.ids[0], 'reportQuestion', { resultId: res[0].id, stt: sttOf(w.ma.trA), lyDo: 'DAP_AN', ghiChu: XSS }));
  info('phản hồi: ' + JSON.stringify(r1));
  assert(!SECRET_RE.test(JSON.stringify(r1)), 'phản hồi báo lỗi chứa thêm dữ liệu');
  ok(w.S(w.ids[1], 'reportQuestion', { resultId: res[1].id, stt: sttOf(w.ma.trA), lyDo: 'HINH', ghiChu: 'Hình mờ' }));
  const bl = () => w.g._sheets.BaoLoiCau._data();
  assert.strictEqual(bl().length, 3);
  const h = bl()[0]; const row0 = bl()[1];
  assert.strictEqual(row0[h.indexOf('Mã câu kho')], w.ma.trA); assert.strictEqual(row0[h.indexOf('Khóa câu')], w.ma.trA);
  assert.strictEqual(row0[h.indexOf('Ghi chú')], XSS, 'ghi chú bị đổi');
  // báo lại cùng câu → cập nhật hàng cũ
  const r3 = ok(w.S(w.ids[0], 'reportQuestion', { resultId: res[0].id, stt: sttOf(w.ma.trA), lyDo: 'THIEU_DU_KIEN', ghiChu: XSS + ' (sửa)' }));
  assert.strictEqual(bl().length, 3, 'báo trùng tạo hàng mới'); info('báo lại: ' + JSON.stringify(r3));
  assert.strictEqual(bl()[1][h.indexOf('Lý do')], 'THIEU_DU_KIEN');
  // câu gõ tay → khóa examId#stt
  ok(w.S(w.ids[2], 'reportQuestion', { resultId: res[2].id, stt: qOrder.find((q) => !q.maKho).stt, lyDo: 'KHAC', ghiChu: '' }));
  assert(bl().some((r) => r[0] === e + '#' + qOrder.find((q) => !q.maKho).stt), 'câu tay phải có khóa examId#stt');
  const { items } = review(w, 'BAO_LOI');
  const x = items.find((i) => i.ma === w.ma.trA);
  assert(x, 'câu bị báo không vào BAO_LOI');
  assert(/2 học sinh/.test(x.lyDo) || (x.chiTiet && +x.chiTiet.soEm === 2), 'phải đếm 2 em: ' + x.lyDo);
  assert(JSON.stringify(x).includes(JSON.stringify(XSS + ' (sửa)').slice(1, -1)), 'ghi chú phải giữ nguyên văn trong danh sách');
  info('BAO_LOI: ' + items.map((i) => `${i.ma}: ${i.lyDo}`).join(' | '));
  // Đã soát → các báo lỗi chuyển DA_XU_LY, câu rời nhóm BAO_LOI
  mark(w, w.ma.trA, 'DA_SOAT');
  const xl = bl().filter((r) => r[1] === w.ma.trA).map((r) => r[h.indexOf('Xử lý')]);
  assert.deepStrictEqual(xl, ['DA_XU_LY', 'DA_XU_LY'], 'Xử lý: ' + xl);
  assert(!review(w, 'BAO_LOI').items.some((i) => i.ma === w.ma.trA), 'đã xử lý vẫn ở BAO_LOI');
  noKhoWrites(w);
});
t('TC-8.11 từ chối: đề chưa cho xem đáp án (KHONG, SAU_HAN đang mở); câu không có trong bài; bài của em khác; lý do lạ; lần thứ 11 trong ngày', () => {
  const w = world({ students: 2 });
  const eK = saveExam(w, { tieuDe: 'Đề KHONG', hienLoiGiai: 'KHONG' }, [manual(1), manual(2)]);
  const eS = saveExam(w, { tieuDe: 'Đề SAU_HAN', hienLoiGiai: 'SAU_HAN' }, [manual(3), manual(4)]);
  const rK = doExam(w, null, eK, () => 'A'); const rS = doExam(w, null, eS, () => 'A');
  info(`reveal: KHONG=${rK.reveal}, SAU_HAN=${rS.reveal}; có items.dapAn? KHONG ${JSON.stringify(rK).includes('"dapAn"')}`);
  const chk = (body, why, sid) => { const r = w.S(sid, 'reportQuestion', body); assert(!r.ok, why + ' phải bị từ chối'); assert(!SECRET_RE.test(JSON.stringify(r)), why + ': lộ'); info(`${why}: "${r.error}"`); };
  chk({ resultId: rK.id, stt: 1, lyDo: 'DAP_AN' }, 'đề KHONG');
  chk({ resultId: rS.id, stt: 1, lyDo: 'DAP_AN' }, 'đề SAU_HAN đang mở');
  const e = saveExam(w, { tieuDe: 'Đề 12 câu' }, Array.from({ length: 12 }, (_, i) => manual(10 + i)));
  const r = doExam(w, null, e, () => 'A');
  chk({ resultId: r.id, stt: 99, lyDo: 'DAP_AN' }, 'stt không có trong bài');
  chk({ resultId: r.id, stt: 1, lyDo: 'BUA' }, 'lý do lạ');
  chk({ resultId: r.id, stt: 1, lyDo: 'DAP_AN' }, 'bài của em khác', w.ids[1]);
  chk({ resultId: 'KQ_KHONG_CO', stt: 1, lyDo: 'DAP_AN' }, 'mã bài không có');
  // đóng đề SAU_HAN → được xem đáp án → báo được
  const ex = ok(w.A('adminGetExam', { examId: eS }));
  ok(w.A('adminSaveExam', { exam: Object.assign({}, ex.exam, { trangThai: 'DONG' }), questions: ex.questions }));
  clearCache(w.g);
  const rr = w.S(null, 'reportQuestion', { resultId: rS.id, stt: 1, lyDo: 'DAP_AN' });
  info('đề SAU_HAN đã đóng (đã công bố): ' + (rr.ok ? 'báo được' : '"' + rr.error + '"'));
  assert(rr.ok, 'đề SAU_HAN đã đóng mà vẫn không báo được');
  const before = w.g._sheets.BaoLoiCau._data().length;
  for (let i = 1; i <= 9; i++) ok(w.S(null, 'reportQuestion', { resultId: r.id, stt: i, lyDo: 'KHAC', ghiChu: 'lần ' + i }), 'báo lần ' + i);
  chk({ resultId: r.id, stt: 11, lyDo: 'KHAC' }, 'lần thứ 11 trong ngày (1 lần ở đề SAU_HAN + 9 lần)');
  assert.strictEqual(w.g._sheets.BaoLoiCau._data().length, before + 9);
  // em khác vẫn báo được (giới hạn theo em)
  const r2 = doExam(w, w.ids[1], e, () => 'A');
  ok(w.S(w.ids[1], 'reportQuestion', { resultId: r2.id, stt: 11, lyDo: 'KHAC' }), 'em khác bị chặn oan');
  // ghi chú dài
  const r3 = doExam(w, w.ids[1], e, () => 'A');
  const lg = w.S(w.ids[1], 'reportQuestion', { resultId: r3.id, stt: 1, lyDo: 'KHAC', ghiChu: 'y'.repeat(900) });
  const mx = Math.max(...w.g._sheets.BaoLoiCau._data().slice(1).map((r) => String(r[6]).length));
  info('ghi chú 900 ký tự → ' + (lg.ok ? 'nhận' : 'từ chối "' + lg.error + '"') + '; ghi chú dài nhất trong BaoLoiCau ' + mx);
  assert(mx <= 300, 'ghi chú > 300 ký tự');
});
t('TC-8.11 báo lỗi câu trong bài luyện tập đã nộp (có lời giải ngay) → nhận, khóa = mã câu kho', () => {
  const w = world();
  sync(w);
  const st = ok(w.S(null, 'practiceStart', { kieu: 'TU_TAO', bai: [BAI_KQ], so: { TN: 5 }, phut: 5 }));
  const sub = ok(w.S(null, 'submitExam', { attemptToken: st.attemptToken, answers: { 1: 'A' } }));
  const qids = decodeTok(st.attemptToken).qids;
  const r = w.S(null, 'reportQuestion', { resultId: sub.id, stt: 1, lyDo: 'DAP_AN', ghiChu: 'luyện tập' });
  info('báo lỗi bài luyện tập: ' + (r.ok ? JSON.stringify(r.data) : '"' + r.error + '"'));
  assert(r.ok, 'không báo được câu luyện tập');
  const lastRow = w.g._sheets.BaoLoiCau._data().slice(-1)[0];
  assert.strictEqual(lastRow[1], qids[0], 'mã câu kho của câu luyện tập');
});
t('TC-8.11 CHO_BAO_LOI = KHONG → publicConfig.baoLoi false, reportQuestion bị từ chối', () => {
  const w = world();
  const e = saveExam(w, { tieuDe: 'Đề' }, [manual(1)]);
  const r = doExam(w, null, e, () => 'A');
  setSetting(w, 'CHO_BAO_LOI', 'KHONG');
  assert.strictEqual(ok(w.g.call('publicConfig')).baoLoi, false);
  const x = w.S(null, 'reportQuestion', { resultId: r.id, stt: 1, lyDo: 'DAP_AN' });
  assert(!x.ok); info('"' + x.error + '"');
  assert.strictEqual(w.g._sheets.BaoLoiCau._data().length, 1);
});

console.log('\nTC-8.12 — xem tests/pha8-kiem-thu.e2e.js');

console.log('\nTC-8.13 — kích thước chỉ mục (khuyến nghị)');
function idxBytes(codePath, rows, unlimited) {
  const g = createContext({ quiet: true, codePath }); g.setup();
  if (unlimited) g.BANK_INDEX_MAX_BYTES = 1e12; // chỉ để ĐO kích thước thật khi chỉ mục vượt giới hạn (không được nhớ tạm)
  K.install(g, { rows, missingImages: 0 });
  const tok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token;
  const k0 = new Set(Object.keys(g._cache));
  ok(g.call('adminBankMeta', { token: tok, refresh: true }));
  const by = {};
  Object.keys(g._cache).filter((k) => !k0.has(k) && /^bk/.test(k)).forEach((k) => { const p = k.replace(/_.*/, ''); by[p] = (by[p] || 0) + Buffer.byteLength(g._cache[k].v, 'utf8'); });
  g._resetStats();
  ok(g.call('adminBankList', { token: tok, filter: {}, page: 1, size: 10 }));
  const reread = (g._stats.reads[KHO_TAB] || 0) + (g._stats.ranges[KHO_TAB] || 0);
  return { by, reread };
}
function measure13(sets) {
  const MB = (b) => (b / 1048576).toFixed(2) + ' MB';
  const fmt = (by) => Object.entries(by).map(([k, v]) => k + ' ' + MB(v)).join(', ') || '—';
  const old = path.join(__dirname, 'fixtures', 'Code-1.8.0.gs');
  const over = [];
  for (const [ten, mk] of sets) {
    const rows = mk();
    for (const [ver, cp] of [['1.8.0', old], [CUR_VERSION, null]]) {
      const a = idxBytes(cp, rows, false); const b = idxBytes(cp, rows, true);
      info(`${ten} · ${ver}: kích thước thật [${fmt(b.by)}]; với giới hạn 2 MB: nhớ tạm [${fmt(a.by)}], mở danh sách đọc lại kho ${a.reread ? 'CÓ' : 'không'}`);
      if (ver === CUR_VERSION) Object.entries(b.by).forEach(([k, v]) => { if (v >= 2 * 1048576 && k !== 'bkgen') over.push(`${ten}: ${k} ${MB(v)}`); });
    }
  }
  assert.deepStrictEqual(over, [], 'khối chỉ mục ≥ 2 MB');
}
t('TC-8.13 chỉ mục kho 13 000 hàng (v = 2) dưới 2 MB — kho giống hiện nay (72 % chưa có đáp án); so với 1.8.0', () => {
  measure13([['ngẫu nhiên, 72% chưa đáp án', () => realisticRows(13000, 0.72).rows]]);
});
t('TC-8.13 (kho đã điền gần đủ đáp án) chỉ mục 13 000 hàng dưới 2 MB; so với 1.8.0', () => {
  measure13([['ngẫu nhiên, 10% chưa đáp án', () => realisticRows(13000, 0.10).rows], ['bigRows, mọi câu có đáp án', () => K.bigRows(13000)]]);
});

console.log('\nVòng 2 — kiểm thêm theo các sửa của người làm');
t('V2 K-2: adminGetSettings có TU_KHOA_CAN_SOAT, CHO_BAO_LOI; adminSaveSettings lưu được và có hiệu lực ngay (không xóa đệm)', () => {
  const w = world();
  const list = ok(w.A('adminGetSettings'));
  const keys = list.map((x) => x.khoa);
  info('trang Cài đặt có: ' + keys.filter((k) => /SOAT|BAO_LOI/.test(k)).join(', '));
  assert(keys.includes('TU_KHOA_CAN_SOAT') && keys.includes('CHO_BAO_LOI'), 'thiếu khóa trên trang Cài đặt');
  review(w, 'GHI_CHU'); ok(w.g.call('publicConfig'));
  ok(w.A('adminSaveSettings', { settings: { TU_KHOA_CAN_SOAT: 'XEM LẠI HÌNH VẼ', CHO_BAO_LOI: 'KHONG' } }));
  const cd = w.g._sheets.CaiDat._data();
  assert.strictEqual(cd.find((r) => r[0] === 'TU_KHOA_CAN_SOAT')[1], 'XEM LẠI HÌNH VẼ');
  assert.strictEqual(cd.find((r) => r[0] === 'CHO_BAO_LOI')[1], 'KHONG');
  assert.strictEqual(ok(w.g.call('publicConfig')).baoLoi, false, 'tắt báo lỗi chưa có hiệu lực ngay');
  const r = review(w, 'GHI_CHU');
  assert.strictEqual(has(r.items, w.ma.gcMoi).length, 1, 'cụm mới chưa có hiệu lực (chưa bấm Đọc lại kho)');
  assert.strictEqual(has(r.items, w.ma.gcLG).length, 0, 'cụm cũ đã bỏ vẫn còn khớp');
  info('lưu qua Cài đặt: có hiệu lực ngay, kể cả chưa bấm Đọc lại kho');
  // Sheet cũ chưa có dòng → ô hiện mặc định
  const w2 = world();
  const cd2 = w2.g._sheets.CaiDat._data();
  for (let i = cd2.length - 1; i >= 0; i--) if (/^(TU_KHOA_CAN_SOAT|CHO_BAO_LOI)$/.test(cd2[i][0])) cd2.splice(i, 1);
  clearCache(w2.g);
  const l2 = ok(w2.A('adminGetSettings'));
  info('Sheet cũ: ' + JSON.stringify(l2.filter((x) => /SOAT|BAO_LOI/.test(x.khoa)).map((x) => [x.khoa, x.giaTri])));
  ok(w2.A('adminSaveSettings', { settings: { CHO_BAO_LOI: 'KHONG' } }));
  assert.strictEqual(w2.g._sheets.CaiDat._data().filter((r) => r[0] === 'CHO_BAO_LOI').length, 1, 'lưu ở Sheet cũ phải thêm đúng 1 dòng');
  assert.strictEqual(ok(w2.g.call('publicConfig')).baoLoi, false);
});
t('V2 R-1: câu gõ tay bị báo lỗi rồi bị xóa khỏi đề → Đã soát được, báo lỗi rời nhóm BAO_LOI; câu kho bị xóa khỏi kho cũng vậy', () => {
  const w = world({ students: 2 });
  const e = saveExam(w, { tieuDe: 'Đề sẽ sửa' }, [manual(1), manual(2), manual(3)].concat(toQuestions(w, [w.ma.trA])));
  const res = doExam(w, null, e, () => 'B');
  const qs = ok(w.A('adminGetExam', { examId: e })).questions;
  const sttBank = qs.find((q) => q.maKho === w.ma.trA).stt;
  ok(w.S(null, 'reportQuestion', { resultId: res.id, stt: 2, lyDo: 'KHAC', ghiChu: 'câu 2 lỗi' }));
  ok(w.S(null, 'reportQuestion', { resultId: res.id, stt: sttBank, lyDo: 'DAP_AN', ghiChu: 'câu kho lỗi' }));
  const key = e + '#2';
  assert(review(w, 'BAO_LOI').items.some((x) => x.ma === key));
  // xóa câu 2 khỏi đề
  const ex = ok(w.A('adminGetExam', { examId: e }));
  ok(w.A('adminSaveExam', { exam: ex.exam, questions: ex.questions.filter((q) => q.noiDung !== manual(2).noiDung) }));
  clearCache(w.g);
  const it = review(w, 'BAO_LOI').items.find((x) => x.ma === key);
  info('sau khi xóa câu khỏi đề: ' + (it ? JSON.stringify(it).slice(0, 400) : 'không còn trong nhóm'));
  const m = w.A('adminReviewMark', { ma: key, trangThai: 'DA_SOAT' });
  info('Đã soát câu đã xóa: ' + (m.ok ? 'được' : '"' + m.error + '"'));
  assert(m.ok, 'không đánh dấu được câu đã xóa');
  if (it && it.tom !== manual(2).noiDung) info('K-4: báo lỗi của "Câu tay số 2" nay hiện kèm nội dung "' + it.tom + '" (câu sau dồn lên stt 2)');
  assert(!review(w, 'BAO_LOI').items.some((x) => x.ma === key), 'báo lỗi vẫn ở nhóm BAO_LOI');
  assert.strictEqual(w.g._sheets.BaoLoiCau._data().find((r) => r[0] === key)[8], 'DA_XU_LY');
  // K-4 (ghi nhận vòng 2): xóa câu giữa đề làm các câu sau dồn số → khóa examId#stt trỏ sang câu khác
  w.g.__k4 = it && it.tom;
  // xóa câu CUỐI đề (không dồn số) → nhãn "đã bị xóa"
  const e2 = saveExam(w, { tieuDe: 'Đề xóa câu cuối' }, [manual(7), manual(8)]);
  const r2 = doExam(w, null, e2, () => 'B');
  ok(w.S(null, 'reportQuestion', { resultId: r2.id, stt: 2, lyDo: 'KHAC', ghiChu: 'câu cuối' }));
  const ex2 = ok(w.A('adminGetExam', { examId: e2 }));
  ok(w.A('adminSaveExam', { exam: ex2.exam, questions: ex2.questions.slice(0, 1) }));
  clearCache(w.g);
  const it3 = review(w, 'BAO_LOI').items.find((x) => x.ma === e2 + '#2');
  info('xóa câu cuối đề: ' + JSON.stringify(it3 && { tom: it3.tom, go: it3.go, chiTiet: it3.chiTiet && it3.chiTiet.go }));
  assert(ok(w.A('adminReviewMark', { ma: e2 + '#2', trangThai: 'DA_SOAT' })));
  // câu kho bị xóa khỏi kho
  const kd = khoSheet(w)._data(); kd.splice(kd.findIndex((r) => r[0] === w.ma.trA), 1);
  refresh(w);
  const it2 = review(w, 'BAO_LOI').items.find((x) => x.ma === w.ma.trA);
  info('câu kho đã xóa khỏi kho: ' + (it2 ? `"${it2.lyDo}" khongCo=${it2.khongCo}` : 'không còn'));
  const m2 = w.A('adminReviewMark', { ma: w.ma.trA, trangThai: 'DA_SOAT' });
  assert(m2.ok, 'không đánh dấu được câu đã xóa khỏi kho: ' + m2.error);
  assert(!review(w, 'BAO_LOI').items.some((x) => x.ma === w.ma.trA));
  // mã lạ (không ở kho, không có báo lỗi) vẫn bị từ chối
  assert(!w.A('adminReviewMark', { ma: 'L12C9B99-P1-99999', trangThai: 'DA_SOAT' }).ok, 'mã lạ phải bị từ chối');
  noKhoWrites(w);
});
t('V2 R-5: KQ không đếm lượt bỏ trống; mỗi em chỉ tính lượt đầu', () => {
  const w = world({ students: 12 });
  const M = w.ma;
  // Y: một em làm sai 12 lần → chỉ 1 lượt → không vào KQ
  const eY = saveExam(w, { tieuDe: 'Đề một em làm nhiều lần' }, toQuestions(w, [M.kqY]));
  for (let i = 0; i < 12; i++) doExam(w, null, eY, () => 'A');
  // Z: 12 em bỏ trống → không vào KQ
  const eZ = saveExam(w, { tieuDe: 'Đề bỏ trống' }, toQuestions(w, [M.kqZ]));
  w.ids.forEach((sid) => doExam(w, sid, eZ, () => ''));
  // W: 10 em sai (lượt đầu), 2 em bỏ trống; lượt sau của 10 em đều đúng → vẫn vào KQ với 10 lượt
  const eW = saveExam(w, { tieuDe: 'Đề W' }, toQuestions(w, [M.kqW]));
  w.ids.forEach((sid, i) => doExam(w, sid, eW, () => (i < 10 ? 'B' : '')));
  w.ids.slice(0, 10).forEach((sid) => doExam(w, sid, eW, () => 'A'));
  refresh(w);
  const it = review(w, 'KQ').items;
  info('KQ: ' + it.map((x) => `${x.ma}: ${x.lyDo}`).join(' | '));
  assert.strictEqual(has(it, M.kqY).length, 0, 'một em làm 12 lần vẫn vào KQ');
  assert.strictEqual(has(it, M.kqZ).length, 0, '12 lượt trống vẫn vào KQ');
  const W = has(it, M.kqW)[0];
  assert(W && /10 lượt/.test(W.lyDo) && /\b0\s*%/.test(W.lyDo), 'W phải: 10 lượt, 0 % đúng: ' + (W && W.lyDo));
});
t('V2 R-3/R-4: hàng thiếu mã câu và hai hàng trùng mã → nhóm LOAI đúng lý do; trùng mã không đánh dấu được', () => {
  const base = myRows();
  const rows = base.rows;
  const noMa = K.row({ phan: 1, cau: 91, dapAn: 'A', noiDung: 'KT8 hàng thiếu mã (tự soạn).' }); noMa[0] = '';
  const d1 = K.row({ phan: 1, cau: 92, dapAn: 'A', noiDung: 'KT8 mã trùng thứ nhất (tự soạn).' });
  const d2 = K.row({ phan: 1, cau: 93, dapAn: 'B', noiDung: 'KT8 mã trùng thứ hai (tự soạn).' }); d2[0] = d1[0];
  rows.push(noMa, d1, d2);
  const w = world({ rows }); w.ma = base.ma;
  const it = review(w, 'LOAI').items;
  const rowNo = (nd) => khoSheet(w)._data().findIndex((r) => r[C('Nội dung câu hỏi')] === nd) + 1;
  const a = it.find((x) => +x.hang === rowNo('KT8 hàng thiếu mã (tự soạn).'));
  const dups = it.filter((x) => x.ma === d1[0]);
  info('thiếu mã: ' + (a ? `"${a.lyDo}" hàng ${a.hang}` : 'không có') + '; trùng mã: ' + dups.map((x) => `"${x.lyDo}" hàng ${x.hang}`).join(' | '));
  assert(a && /thiếu mã/.test(a.lyDo), 'hàng thiếu mã không vào LOAI');
  assert.strictEqual(dups.length, 2, 'cả hai hàng trùng mã phải vào LOAI');
  assert(dups.every((x) => /trùng/.test(x.lyDo)));
  assert(!w.A('adminReviewMark', { ma: d1[0], trangThai: 'DA_SOAT' }).ok, 'đánh dấu mã trùng phải bị từ chối');
  const bl = ok(w.A('adminBankList', { filter: { q: d1[0] }, page: 1, size: 5 })).items;
  info('Ngân hàng (không tick) với mã trùng: ' + bl.length + ' câu' + (bl.length ? ' — ' + bl.map((x) => x.tom.slice(0, 30)).join(' | ') : '') + ' (ghi nhận, đặc tả không nói)');
  noKhoWrites(w);
});
t('V2 G-1: sau khi đã lập danh sách, adminBootstrap/adminOverview trả soatDem cho nhãn tab', () => {
  const w = world();
  review(w, 'LOAI');
  const b = w.A('adminBootstrap'); const o = w.A('adminOverview');
  const sd = (b.ok && b.data.soatDem) || (o.ok && o.data.soatDem);
  info('soatDem: ' + JSON.stringify(sd));
  assert(sd, 'không có soatDem');
});

const pass = results.filter((r) => r[1]).length;
console.log(`\n${pass}/${results.length} ca đạt`);
