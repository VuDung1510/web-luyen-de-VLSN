// Test đơn vị Pha 21 (người làm) — để dành câu cho đề kiểm tra. node tests/pha21.test.js
const assert = require('assert');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');
let passed = 0, failed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 5).join('\n    ')); process.exitCode = 1; }
}
const ok = (r) => { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; };
const DA = { 1: 'A', 2: 'a) Đúng b) Sai c) Sai d) Đúng', 3: '12' };
const MUC = ['Biết', 'Hiểu', 'Vận dụng', 'Vận dụng cao'];
const bo = (n1, n2, n3, o) => [[1, n1], [2, n2], [3, n3]].flatMap(([phan, n]) => Array.from({ length: n }, (_, i) => K.row(Object.assign({ phan, dapAn: DA[phan], muc: MUC[i % 4] }, o))));

function world(rows) {
  const g = createContext({ quiet: true });
  g.setup();
  K.install(g, { rows });
  const pw = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  const token = ok(g.call('loginAdminPassword', { password: pw })).token;
  const sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  const T = (a, b) => ok(g.call(a, Object.assign({ token }, b)));
  const plan = (tiLe, filter) => T('adminPracticePlan', Object.assign({ filter: filter || {} }, tiLe == null ? {} : { tiLe }));
  const dua = (ma) => { for (let i = 0; i < ma.length; i += 100) { let c; do { const r = T('adminPracticeSync', { maKho: ma.slice(i, i + 100), mode: 'them', cursor: c }); c = r.tiepTuc; } while (c != null); } };
  const de = (ma, x) => T('adminSaveExam', { exam: Object.assign({ tieuDe: 'Đề thử', thoiGian: 50, trangThai: 'NHAP', hienLoiGiai: 'NGAY' }, x), questions: T('adminBankToQuestions', { maKho: ma }).questions });
  return { g, T, plan, dua, de, sTok, token };
}
const so = (o) => [o.TN, o.DS, o.TL].join('/');

console.log('Pha 21 — để dành câu:');
t('70/12/18 câu, 30%: đưa 49/8/13, để dành 21/4/5; bấm lại không đưa thêm; dừng giữa chừng vẫn ra đúng tổng', () => {
  const w = world(bo(70, 12, 18));
  const r = w.plan(30);
  assert.strictEqual(so(r.bang[30].dua), '49/8/13'); assert.strictEqual(so(r.bang[30].deDanh), '21/4/5');
  assert.strictEqual(r.ma.length, 70); assert.deepStrictEqual(r.bang[30].thieu, []);
  w.dua(r.ma.slice(0, 31));
  const r2 = w.plan(30); assert.strictEqual(r2.ma.length, 39); assert.strictEqual(so(r2.bang[30].deDanh), '21/4/5'); assert.strictEqual(r2.boQua.daCo, 31);
  w.dua(r2.ma);
  const r3 = w.plan(30); assert.strictEqual(r3.ma.length, 0); assert.strictEqual(so(r3.bang[30].deDanh), '21/4/5'); assert.strictEqual(r3.dangBat, 70);
});
t('Xem trước mọi mức trong một lần gọi, khớp với từng mức', () => {
  const w = world(bo(70, 12, 18)), all = w.plan().bang;
  assert.deepStrictEqual(Object.keys(all).map(Number).sort((a, b) => a - b), [0, 20, 30, 40, 50]);
  Object.keys(all).forEach((k) => assert.deepStrictEqual(all[k], w.plan(+k).bang[k]));
  assert.strictEqual(so(all[0].dua), '70/12/18');
});
t('Lọc hẹp theo mức độ nhiều lần không ăn dần vào phần để dành', () => {
  const w = world(bo(40, 0, 0));
  ['NB', 'TH', 'VD', 'VDC'].forEach((m) => w.dua(w.plan(30, { mucDo: [m] }).ma));
  const r = w.plan(30); assert.strictEqual(r.ma.length, 0); assert.strictEqual(r.dangBat, 28);
});
t('Phần để dành rải đều theo mức độ', () => {
  const w = world(bo(80, 0, 0)), giu = new Set(w.plan(50).ma), c = {};
  w.T('adminBankList', { filter: {}, page: 1, size: 100 }).items.forEach((x) => { if (!giu.has(x.maKho)) c[x.mucDo] = (c[x.mucDo] || 0) + 1; });
  assert.deepStrictEqual(c, { NB: 10, TH: 10, VD: 10, VDC: 10 });
});
t('Phần chỉ có 1 câu: vào luyện tập', () => assert.strictEqual(so(world(bo(1, 1, 1)).plan(30).bang[30].dua), '1/1/1'));
t('Câu thầy tắt: để yên, chưa ai luyện thì tính là để dành', () => {
  const w = world(bo(10, 0, 0)); w.dua(w.plan(0).ma);
  const ma = w.T('adminBankList', { filter: {}, page: 1, size: 100 }).items.map((x) => x.maKho);
  w.T('adminPracticeToggle', { maKho: ma.slice(0, 2), bat: 'KHONG' });
  const r = w.plan(30); assert.strictEqual(r.ma.length, 0); assert.strictEqual(r.boQua.daTat, 2);
  assert.deepStrictEqual(r.bang[30].thieu.map((x) => [x.can, x.con]), [[3, 2]]);
});
t('Đề chưa đóng: để yên; đề đã đóng và cho xem: đưa vào luyện tập', () => {
  const w = world(bo(10, 0, 0)), ma = w.T('adminBankList', { filter: {}, page: 1, size: 100 }).items.map((x) => x.maKho);
  const e = w.de(ma.slice(0, 3)), id = e.id || e.exam && e.exam.id || e.examId;
  const a = w.plan(30); assert.strictEqual(a.boQua.trongDe, 3); assert.strictEqual(a.ma.length, 4);
  const d = w.T('adminGetExam', { examId: id }); w.T('adminSaveExam', { exam: Object.assign(d.exam, { trangThai: 'DONG' }), questions: d.questions });
  const b = w.plan(30); assert.strictEqual(b.boQua.trongDe, 0); assert.strictEqual(b.ma.length, 7); ma.slice(0, 3).forEach((x) => assert(b.ma.includes(x)));
});
t('Hai câu giống hệt: cùng một phía, kể cả khác bài', () => {
  const doi = Array.from({ length: 10 }, (_, i) => [0, 1].map((bai) => K.row({ phan: 1, dapAn: 'A', bai, noiDung: 'Câu trùng số ' + i }))).flat();
  const w = world(doi), r = w.plan(50), it = w.T('adminBankList', { filter: {}, page: 1, size: 100 }).items, phia = {};
  it.forEach((x) => { (phia[x.tom] = phia[x.tom] || new Set()).add(r.ma.includes(x.maKho)); });
  Object.values(phia).forEach((s) => assert.strictEqual(s.size, 1));
  w.dua(r.ma); assert.strictEqual(w.plan(50).ma.length, 0);
});
t('Nhãn, bộ lọc Luyện tập và tongDua', () => {
  const w = world(bo(10, 0, 0)), r = w.plan(30); w.dua(r.ma);
  const L = (luyenTap) => w.T('adminBankList', { filter: { luyenTap }, page: 1, size: 100 });
  assert.deepStrictEqual([L('').tong, L('CHUA').tong, L('CO').tong], [10, 3, 7]);
  assert.strictEqual(L('CO').tongDua, 10); assert(L('CO').items.every((x) => x.luyenTap === 'CO')); assert(L('CHUA').items.every((x) => x.luyenTap === ''));
  assert.strictEqual(w.plan(30, { luyenTap: 'CO' }).ma.length, 0);
});
t('Ma trận: câu mới trước, thiếu thì lấy thêm và báo số; lọc "Chưa ở luyện tập" thì báo thiếu', () => {
  const w = world(bo(10, 0, 0)); w.dua(w.plan(30).ma);
  const M = (n, x) => w.T('adminBankMatrix', Object.assign({ so: { TN: n, DS: 0, TL: 0 } }, x));
  assert.strictEqual(M(3).daLuyen.TN, 0); assert.strictEqual(M(5).daLuyen.TN, 2);
  const c = M(5, { luyenTap: 'CHUA' }); assert.strictEqual(c.maKho.length, 3); assert.strictEqual(c.thieu.TN, 2);
  const q = w.T('adminBankToQuestions', { maKho: M(5).maKho }); assert.strictEqual(q.daLuyen.length, 2);
});
const maCua = (w, f) => w.T('adminBankList', { filter: f || {}, page: 1, size: 100 }).items.map((x) => x.maKho);
t('Soát S-1: câu giống hệt ở hai chương, lọc từng chương hai lượt → lượt hai không đưa thêm, để dành vẫn đủ', () => {
  const rows = [0, 1].flatMap((ch) => Array.from({ length: 50 }, (_, i) => K.row(Object.assign({ phan: 1, dapAn: 'A', ch }, i < 12 ? { noiDung: 'Câu trùng số ' + i } : {}))));
  const w = world(rows), chuong = [...new Set(w.T('adminBankMeta', {}).cay.map((c) => c.chuong))];
  assert.strictEqual(chuong.length, 2);
  chuong.forEach((c) => w.dua(w.plan(30, { chuong: [c] }).ma));
  chuong.forEach((c) => { const r = w.plan(30, { chuong: [c] }); assert.strictEqual(r.ma.length, 0); assert.ok(r.bang[30].deDanh.TN >= 15, r.bang[30].deDanh.TN); assert.deepStrictEqual(r.bang[30].thieu, []); });
  assert.strictEqual(w.T('adminBankMatrix', { chuong: [chuong[0]], so: { TN: 15, DS: 0, TL: 0 } }).daLuyen.TN, 0);
});
t('Soát S-2: bản giống hệt của câu trong đề chưa đóng cũng để yên', () => {
  const w = world([0, 1].flatMap((bai) => Array.from({ length: 6 }, (_, i) => K.row({ phan: 1, dapAn: 'A', bai, noiDung: 'Câu trùng số ' + i }))));
  const b1 = w.T('adminBankMeta', {}).cay[0].bai;
  w.de(maCua(w, { bai: [b1] }));
  const r = w.plan(0); assert.strictEqual(r.ma.length, 0); assert.strictEqual(r.boQua.trongDe, 12);
});
t('Soát S-4: mở đề không có câu nào đã tắt thì không đọc trang KetQuaLuyenTap', () => {
  const w = world(bo(12, 0, 0)), ma = maCua(w);
  w.dua(ma.slice(0, 8)); w.T('adminPracticeToggle', { maKho: [ma[0]], bat: 'KHONG' });
  const kq = w.g._sheets.KetQuaLuyenTap._data(), cot = kq[0].indexOf('Chi tiết (JSON)');
  assert.ok(cot >= 0); kq.push(kq[0].map((_, i) => (i === cot ? JSON.stringify([{ q: ma[0] }]) : i ? '' : 'LT1')));
  const mo = (ds) => { const e = w.de(ds), id = e.id || e.exam && e.exam.id || e.examId; w.g._resetStats(); const d = w.T('adminGetExam', { examId: id }); return [d.daLuyen.length, w.g._stats.cells.KetQuaLuyenTap || 0]; };
  assert.deepStrictEqual(mo(ma.slice(1, 10)), [7, 0]);
  const co = mo(ma.slice(0, 10)); assert.strictEqual(co[0], 8); assert.ok(co[1] > 0);
});
t('Soát S-5, S-6: mã trùng mà hàng đầu bị loại, hoặc trống mã câu → không nằm mãi trong danh sách cần đưa', () => {
  const x = K.row({ phan: 1, dapAn: '' }), y = K.row({ phan: 1, dapAn: 'A' }), z = K.row({ phan: 1, dapAn: 'A' }); y[0] = x[0]; z[0] = '';
  const w = world([x, y, z].concat(bo(3, 0, 0)));
  assert.strictEqual(w.T('adminBankList', { filter: {}, page: 1, size: 20 }).tongDua, 3);
  const r = w.plan(0); assert.strictEqual(r.ma.length, 3); w.dua(r.ma); assert.strictEqual(w.plan(0).ma.length, 0);
});
t('Soát S-8: ma trận lọc "Chưa ở luyện tập" bỏ cả bản giống hệt câu đang ở luyện tập', () => {
  const w = world([0, 1].flatMap((bai) => Array.from({ length: 5 }, (_, i) => K.row({ phan: 1, dapAn: 'A', bai, noiDung: 'Câu trùng số ' + i }))));
  w.dua(maCua(w, { bai: [w.T('adminBankMeta', {}).cay[0].bai] }));
  const m = w.T('adminBankMatrix', { luyenTap: 'CHUA', so: { TN: 3, DS: 0, TL: 0 } }); assert.strictEqual(m.maKho.length, 0); assert.strictEqual(m.thieu.TN, 3);
});
t('Chỉ giáo viên gọi được; phần trăm sai bị từ chối; không ghi gì', () => {
  const w = world(bo(5, 0, 0));
  assert.strictEqual(w.g.call('adminPracticePlan', { token: w.sTok, filter: {} }).ok, false);
  [-1, 51, 'abc'].forEach((x) => assert.strictEqual(w.g.call('adminPracticePlan', { token: w.token, filter: {}, tiLe: x }).ok, false));
  w.plan(30); assert.strictEqual(w.T('adminPracticeList', { filter: {} }).dem.tong, 0);
});
console.log(`pha21.test: ${passed}/${passed + failed} đạt`);
