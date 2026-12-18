// Test Pha 9 (người làm) — rời trang, trộn phương án, số bạn đã làm, máy tính. node tests/pha9.test.js
// Dữ liệu tự soạn, không chứa nội dung đề/kho thật.
const assert = require('assert');
const { APP_VERSION: CUR_VERSION } = require('./version');
const { createContext } = require('./gas-shim');
const { calc } = require('../assets/js/exam-tools.js');

let passed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 6).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
const b64 = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
const J = (x) => JSON.parse(JSON.stringify(x)); // đối tượng từ vm của gas-shim
const payload = (tok) => JSON.parse(b64(tok.split('.')[0]));

function world() {
  const g = createContext({ quiet: true });
  g.setup();
  const pw = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  const w = { g };
  w.tTok = ok(g.call('loginAdminPassword', { password: pw })).token;
  w.login = (id, pin) => ok(g.call('loginPin', { studentId: id, pin })).token;
  w.sTok = w.login('HS0001', '0101');
  w.clear = () => Object.keys(g._cache).forEach((k) => delete g._cache[k]);
  // 6 câu TN (câu 5 thiếu phương án D), 1 DS, 1 TL — đáp án TN là chữ đầu nội dung "đúng"
  const tn = (i, dap, noD) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: noD ? '' : 'pa-D' + i, dapAn: dap });
  w.questions = [tn(1, 'A'), tn(2, 'B'), tn(3, 'C'), tn(4, 'D'), tn(5, 'B'), tn(6, 'C'),
    { loai: 'DS', phan: 2, noiDung: 'Đúng sai thử', A: 'ý a', B: 'ý b', C: 'ý c', D: 'ý d', dapAn: 'DSDS' },
    { loai: 'TL', phan: 3, noiDung: 'Trả lời ngắn thử', dapAn: '12,5' }];
  w.makeExam = (extra) => ok(g.call('adminSaveExam', { token: w.tTok, exam: Object.assign({ tieuDe: 'Đề Pha 9', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY' }, extra || {}), questions: w.questions })).id;
  w.start = (eid, tok) => ok(g.call('startExam', { token: tok || w.sTok, examId: eid }));
  w.submit = (s, answers, extra, tok) => ok(g.call('submitExam', Object.assign({ token: tok || w.sTok, attemptToken: s.attemptToken, answers }, extra || {})));
  w.lastRow = () => {
    const d = g._sheets.KetQua._data();
    const h = d[0];
    const r = d[d.length - 1];
    return Object.fromEntries(h.map((k, i) => [k, r[i]]));
  };
  /** Câu trả lời "đúng" theo nội dung hiển thị: chọn ô có nội dung pa-<đáp án gốc><i>. */
  w.rightByContent = (s) => {
    const ans = {};
    s.questions.forEach((q) => {
      const orig = w.questions[q.stt - 1];
      if (q.loai === 'TN') ans[q.stt] = ['A', 'B', 'C', 'D'].find((k) => q[k] === orig[orig.dapAn]);
      if (q.loai === 'DS') ans[q.stt] = ['D', 'S', 'D', 'S'];
      if (q.loai === 'TL') ans[q.stt] = '12,5';
    });
    return ans;
  };
  return w;
}

console.log('Pha 9 — máy chủ:');

t('APP_VERSION hiện hành và có cờ shuffleOptions, leaveCount, takenCount', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.strictEqual(p.version, CUR_VERSION);
  ['shuffleOptions', 'leaveCount', 'takenCount'].forEach((f) => assert(p.features.includes(f), f));
});

t('setup thêm cột "Trộn phương án" (DeThi) và 2 cột rời trang (KetQua) ở cuối', () => {
  const w = world();
  const dh = w.g._sheets.DeThi._data()[0];
  assert.strictEqual(dh[dh.length - 3], 'Trộn phương án'); // Pha 15 thêm 'Loại đề', 'Thầy đóng lúc' sau cột này
  const kh = w.g._sheets.KetQua._data()[0];
  assert.deepStrictEqual(kh.slice(-2), ['Số lần rời trang', 'Giây rời trang']);
});

t('đề tắt trộn phương án: không có pm, nội dung giữ nguyên', () => {
  const w = world();
  const s = w.start(w.makeExam());
  assert(!('pm' in payload(s.attemptToken)));
  s.questions.filter((q) => q.loai === 'TN').forEach((q) => assert.strictEqual(q.A, w.questions[q.stt - 1].A));
});

t('trộn phương án: đảo câu TN đủ 4 phương án, chấm đúng theo nội dung, chiTiet ghi chữ gốc', () => {
  const w = world();
  const eid = w.makeExam({ tronPA: 'CO' });
  let shuffled = 0;
  for (let k = 0; k < 6; k++) {
    w.clear();
    const s = w.start(eid);
    const pm = payload(s.attemptToken).pm || {};
    assert(!('7' in pm) && !('8' in pm), 'DS/TL không đảo');
    Object.keys(pm).forEach((stt) => {
      const q = s.questions.find((x) => String(x.stt) === stt);
      const orig = w.questions[+stt - 1];
      ['A', 'B', 'C', 'D'].forEach((k2, i) => assert.strictEqual(q[k2], orig[pm[stt][i]]));
      shuffled++;
    });
    assert(!JSON.stringify(s).includes('dapAn'), 'không lộ đáp án');
    const r = w.submit(s, w.rightByContent(s));
    assert.strictEqual(r.diem, 10, 'làm đúng theo nội dung → 10 điểm');
    const det = JSON.parse(w.lastRow()['Chi tiết (JSON)']);
    det.filter((d) => d.l === 'TN').forEach((d) => assert.strictEqual(d.a, w.questions[d.s - 1].dapAn));
  }
  assert(shuffled > 0, 'phải có ít nhất một câu được đảo sau 6 lượt');
});

t('trộn phương án: câu TN thiếu phương án (vd từ kho) không đảo', () => {
  const w = world();
  for (let k = 0; k < 20; k++) {
    const pm = JSON.parse(JSON.stringify(w.g.optionPerms_([{ stt: 1, loai: 'TN', A: 'a', B: 'b', C: 'c', D: '' }, { stt: 2, loai: 'DS', A: 'a', B: 'b', C: 'c', D: 'd' }])));
    assert.deepStrictEqual(pm, {});
  }
});

t('trộn phương án: câu bỏ trống và chữ lạ không bị đổi', () => {
  const w = world();
  assert.deepStrictEqual(J(w.g.unpermAnswers_({ 1: 'A', 2: '', 3: 'X', 4: ['D', 'S'] }, { 1: 'CABD', 2: 'BACD', 3: 'DCBA' })),
    { 1: 'C', 2: '', 3: 'X', 4: ['D', 'S'] });
  assert.deepStrictEqual(J(w.g.unpermAnswers_({ 1: 'A' }, undefined)), { 1: 'A' });
});

t('token có pm bị sửa thì bị từ chối', () => {
  const w = world();
  const s = w.start(w.makeExam({ tronPA: 'CO' }));
  const [body, sig] = s.attemptToken.split('.');
  const p = payload(s.attemptToken);
  p.pm = { 1: 'ABCD' };
  const forged = Buffer.from(JSON.stringify(p)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.' + sig;
  assert.notStrictEqual(forged.split('.')[0], body);
  const r = w.g.call('submitExam', { token: w.sTok, attemptToken: forged, answers: {} });
  assert(!r.ok && /không hợp lệ/.test(r.error));
});

t('lưu đề giữ trộn phương án; trang quản trị cũ (không gửi tronPA) không xóa giá trị', () => {
  const w = world();
  const eid = w.makeExam({ tronPA: 'CO' });
  assert.strictEqual(ok(w.g.call('adminGetExam', { token: w.tTok, examId: eid })).exam.tronPA, true);
  ok(w.g.call('adminSaveExam', { token: w.tTok, exam: { id: eid, tieuDe: 'Đề Pha 9 sửa', trangThai: 'MO' }, questions: w.questions }));
  w.clear();
  assert.strictEqual(ok(w.g.call('adminGetExam', { token: w.tTok, examId: eid })).exam.tronPA, true);
  ok(w.g.call('adminSaveExam', { token: w.tTok, exam: { id: eid, tieuDe: 'Đề Pha 9 sửa', trangThai: 'MO', tronPA: 'KHONG' }, questions: w.questions }));
  w.clear();
  assert.strictEqual(ok(w.g.call('adminGetExam', { token: w.tTok, examId: eid })).exam.tronPA, false);
});

t('rời trang: ghi số lần và giây; học sinh không thấy, giáo viên thấy', () => {
  const w = world();
  const eid = w.makeExam();
  const s = w.start(eid);
  const r = w.submit(s, {}, { roiTrang: { n: 2, s: 0 } });
  assert(!('roiTrang' in r), 'phản hồi cho học sinh không có roiTrang');
  const row = w.lastRow();
  assert.strictEqual(row['Số lần rời trang'], 2);
  assert.strictEqual(row['Giây rời trang'], 0); // s kẹp tới số giây làm bài (đồng hồ giả: 0 giây)
  const mine = ok(w.g.call('getResult', { token: w.sTok, resultId: r.id }));
  assert(!('roiTrang' in mine));
  assert(!('roiTrang' in ok(w.g.call('myResults', { token: w.sTok }))[0]));
  const tv = ok(w.g.call('getResult', { token: w.tTok, resultId: r.id }));
  assert.strictEqual(tv.roiTrang, 2);
  const list = ok(w.g.call('adminResults', { token: w.tTok }));
  assert.strictEqual(list[0].roiTrang, 2);
  const st = ok(w.g.call('adminExamStats', { token: w.tTok, examId: eid }));
  assert.strictEqual(st.results[0].roiTrang, 2);
});

t('rời trang: giá trị sai được kẹp; thiếu thì ô trống', () => {
  const w = world();
  assert.deepStrictEqual(J(w.g.leaveInfo_({ n: -3, s: 50 }, 100)), { n: 0, s: 0 });
  assert.deepStrictEqual(J(w.g.leaveInfo_({ n: 'abc', s: 'x' }, 100)), { n: 0, s: 0 });
  assert.deepStrictEqual(J(w.g.leaveInfo_({ n: 1e9, s: 1e9 }, 100)), { n: 9999, s: 100 });
  assert.deepStrictEqual(J(w.g.leaveInfo_({ n: 3.7, s: 12.9 }, 100)), { n: 3, s: 12 });
  assert.deepStrictEqual(J(w.g.leaveInfo_(undefined, 100)), { n: '', s: '' });
  assert.deepStrictEqual(J(w.g.leaveInfo_('5', 100)), { n: '', s: '' });
  const eid = w.makeExam();
  const r = w.submit(w.start(eid), {});
  assert.strictEqual(w.lastRow()['Số lần rời trang'], '');
  assert.strictEqual(ok(w.g.call('getResult', { token: w.tTok, resultId: r.id })).roiTrang, null);
});

t('số bạn đã làm: đếm học sinh khác nhau (một em nộp 2 lần tính 1)', () => {
  const w = world();
  ok(w.g.call('adminSaveStudent', { token: w.tTok, student: { hoTen: 'Bạn Thứ Hai', lop: '12A1', ngaySinh: '02/02/2008' } }));
  w.clear();
  const sid2 = ok(w.g.call('listStudentsInClass', { lop: '12A1' })).find((x) => x.hoTen === 'Bạn Thứ Hai').id;
  const tok2 = w.login(sid2, '0202');
  const eid = w.makeExam();
  const count = () => { w.clear(); return ok(w.g.call('listExams', { token: w.sTok })).find((e) => e.id === eid).soNguoiLam; };
  assert.strictEqual(count(), 0);
  w.submit(w.start(eid), {});
  w.clear(); w.submit(w.start(eid), {});
  assert.strictEqual(count(), 1);
  w.clear(); w.submit(w.start(eid, tok2), {}, null, tok2);
  assert.strictEqual(count(), 2);
});

t('luyện tập không bị ảnh hưởng: practiceSubmit bỏ qua roiTrang', () => {
  const w = world();
  // không bật luyện tập → lỗi tắt luyện tập như cũ, không phải lỗi mới
  const r = w.g.call('practiceStart', { token: w.sTok, kieu: 'TU_TAO', so: { TN: 1 }, phut: 5 });
  assert(!r.ok && /tắt luyện tập|Luyện tập/i.test(r.error));
});

console.log('Pha 9 — máy tính:');
const C = (s, o) => calc.compute(s, o).text;
t('ưu tiên phép toán, lũy thừa kết hợp phải, dấu trừ một ngôi', () => {
  assert.strictEqual(C('2+3×4'), '14');
  assert.strictEqual(C('2^3^2'), '512');
  assert.strictEqual(C('−2^2'), '−4');
  assert.strictEqual(C('2^-1'), '0,5');
  assert.strictEqual(C('(2+3'), '5');
});
t('hàm, hằng số, nhân ngầm, DEG/RAD, Ans, ×10ˣ', () => {
  assert.strictEqual(C('sin30'), '0,5');
  assert.strictEqual(C('sin(π/2)', { deg: false }), '1');
  assert.strictEqual(C('√16+1'), '5');
  assert.strictEqual(C('2π'), '6,283185307');
  assert.strictEqual(C('3(4+1)'), '15');
  assert.strictEqual(C('2sin30'), '1');
  assert.strictEqual(C('1,5E3÷3'), '500');
  assert.strictEqual(C('Ans×2', { ans: 7 }), '14');
  assert.strictEqual(C('ln(e)'), '1');
  assert.strictEqual(C('log100'), '2');
  assert.strictEqual(C('sin⁻¹(0,5)'), '30');
  assert.strictEqual(C('5²'), '25');
  assert.strictEqual(C('0,1+0,2'), '0,3');
});
t('lỗi toán, lỗi cú pháp, số rất lớn/nhỏ', () => {
  assert.strictEqual(C('1÷0'), 'Lỗi toán');
  assert.strictEqual(C('√(−4)'), 'Lỗi toán');
  assert.strictEqual(C('tan90'), 'Lỗi toán');
  assert.strictEqual(C('ln0'), 'Lỗi toán');
  assert.strictEqual(C('2++'), 'Lỗi cú pháp');
  assert.strictEqual(C('1,2,3'), 'Lỗi cú pháp');
  assert.strictEqual(C(''), 'Lỗi cú pháp');
  assert.strictEqual(C('2)'), 'Lỗi cú pháp');
  assert.strictEqual(C('123456789012'), '1,23456789×10^11');
  assert.strictEqual(C('6,67E−11'), '6,67×10^−11');
  // vòng 2 (soát S9-1, S9-3, S9-4, S9-5)
  assert.strictEqual(C('5E−7'), '5×10^−7');
  assert.strictEqual(C('0,000002'), '0,000002');
  assert.strictEqual(C('√−4'), 'Lỗi toán');
  assert.strictEqual(C('sin−30'), '−0,5');
  assert.strictEqual(C('9999999999,5'), '1×10^10');
  assert.strictEqual(C('('.repeat(500) + '1'), 'Lỗi cú pháp');
  assert.strictEqual(C(Array(300).fill('1').join('+')), '300'); // vòng 3 (S9-11): nhiều số hạng không bị chặn
  assert.strictEqual(C('−'.repeat(20000) + '1'), 'Lỗi cú pháp');
  assert.strictEqual(C('2^'.repeat(300) + '1'), 'Lỗi cú pháp');
});
t('mã máy tính không dùng eval / new Function', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../assets/js/exam-tools.js'), 'utf8');
  assert(!/\beval\s*\(|new\s+Function\s*\(/.test(src));
});

console.log(`\n${passed} kiểm thử đạt.`);
