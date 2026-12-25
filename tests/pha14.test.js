// Test Pha 14 (người làm) — Huy hiệu, phần máy chủ. node tests/pha14.test.js
// Dữ liệu tự soạn ("Câu thử"), không chứa nội dung đề/kho thật, không có PIN thật.
const assert = require('assert');
const { createContext } = require('./gas-shim');

let passed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 30).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi'); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const DAY = 86400e3;

function patchClock(g) {
  require('vm').runInContext(`(function(){ var RD = Date; var off = 0;
    function FD(a,b,c,d,e,f,h){ if (!(this instanceof FD)) return RD(); var n = arguments.length;
      return n === 0 ? new RD(RD.now() + off) : n === 1 ? new RD(a) : new RD(a,b,c===undefined?1:c,d||0,e||0,f||0,h||0); }
    FD.now = function(){ return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
    Date = FD; globalThis.__advance = function(ms){ off += ms; }; })()`, g);
  g._tua = (ms) => { g.__advance(ms); g._clock.advance(ms); };
}
const clearCache = (g) => Object.keys(g._cache).forEach((k) => { if (!/^xpo_/.test(k)) delete g._cache[k]; });

const TN = (i, dap, o) => Object.assign({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap || 'A' }, o || {});
const DS = (i, o) => Object.assign({ loai: 'DS', phan: 2, noiDung: 'Câu đúng sai thử ' + i, A: 'ý a', B: 'ý b', C: 'ý c', D: 'ý d', dapAn: 'ĐSĐS' }, o || {});
const TL = (i, dap, o) => Object.assign({ loai: 'TL', phan: 3, noiDung: 'Câu trả lời ngắn thử ' + i, dapAn: dap || '12' }, o || {});
const dung = (q) => q.loai === 'DS' ? 'DSDS' : q.loai === 'TL' ? String(q.dapAn).split('|')[0] : q.dapAn;
const sai = (q) => q.loai === 'DS' ? 'SDSD' : q.loai === 'TL' ? '99999' : (q.dapAn === 'A' ? 'B' : 'A');

function world(opts = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  const w = { g };
  w.login = () => (w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token);
  w.login();
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.set = (o) => { w.login(); return ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); };
  w.set({ CHO_THANH_TICH: opts.on === false ? 'KHONG' : 'CO', CHO_NHIEM_VU: opts.nv ? 'CO' : 'KHONG' });
  w.hs = (hoTen, lop) => { w.login(); const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; const tok = ok(g.call('loginPin', { studentId: id, pin: g.pinOf_(g.findStudent_(id)) })).token; return { id, tok }; };
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  w.de = {};
  w.qs8 = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => TN(i, 'ABCD'[i % 4]));
  /** Tạo đề mở: qs (mặc định 8 câu TN), thoiGian phút. */
  w.makeExam = (o = {}) => {
    w.login();
    const qs = o.qs || w.qs8;
    const id = ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: o.tieuDe || 'Đề Pha 14', trangThai: 'MO', thoiGian: o.thoiGian || 30, hienLoiGiai: 'NGAY' }, questions: qs })).id;
    w.de[id] = qs;
    return id;
  };
  /** Làm đề: dung = số câu đúng (theo thứ tự), n = số câu trả lời, phut = phút làm, mucTieu, roi = số lần rời trang. */
  w.exam = (eid, o = {}, tok) => {
    const qs = w.de[eid];
    const n = o.n == null ? qs.length : o.n, d = o.dung == null ? n : o.dung;
    const s = ok(w.call('startExam', { examId: eid, mucTieu: o.mucTieu == null ? '' : o.mucTieu }, tok));
    const ans = {};
    s.questions.forEach((q, i) => {
      if (i >= n) return;
      const goc = qs[q.stt - 1];
      ans[q.stt] = (o.dungStt ? o.dungStt.includes(q.stt) : i < d) ? dung(goc) : sai(goc);
    });
    g._tua((o.phut == null ? 12 : o.phut) * 60000);
    const req = { attemptToken: s.attemptToken, answers: ans };
    if (o.roi != null) req.roiTrang = { n: o.roi, s: o.roi * 5 };
    const r = ok(w.call('submitExam', req, tok));
    r._token = s.attemptToken; r._req = req;
    return r;
  };
  w.moi = (r) => ((r.xp && r.xp.huyHieu && r.xp.huyHieu.moi) || []).map((x) => x.id);
  w.table = (name) => {
    const d = g._sheets[name] ? g._sheets[name]._data() : [[]];
    return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]])));
  };
  w.tt = (sid) => w.table('ThanhTich').find((r) => r['Mã HS'] === (sid || 'HS0001')) || null;
  w.hh = (sid) => g.hhParse_((g.xpRowOf_(sid || 'HS0001', true) || {}).huyHieu);
  w.now = () => g.Date.now();
  w.today = () => g.dayOf_(w.now());
  w.next = (n = 1) => { for (let i = 0; i < n; i++) { const now = w.now(); const vn = new Date(now + 7 * 3600e3); const toMid = DAY - ((vn.getUTCHours() * 60 + vn.getUTCMinutes()) * 60e3 + vn.getUTCSeconds() * 1e3 + vn.getUTCMilliseconds()); g._tua(toMid + 9 * 60 * 60e3); } clearCache(g); };
  /** Ghi thẳng trạng thái huy hiệu của em (dựng tình huống). */
  w.setHh = (sid, fn) => {
    const now = w.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    fn(s.hh, s); s.hhDoi = true;
    g.xpSave_(sid, row, s, now); clearCache(g); g.__MEMO();
  };
  return w;
}
/** Xét một "bài" dựng tay (không qua nộp bài): trả { moi, h }. */
function xetBai(w, b, h0) {
  const g = w.g, s = g.xpState_(null, w.now());
  if (h0) s.hh = h0;
  s.hh.tl = w.today(); // không tính lại
  const items = (b.items || []).map((i) => Object.assign({ l: 'TN', md: 'TH', c: true, ans: true, r: 1, a: '', ch: '', lop: '', bai: '' }, i));
  const r = g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null, bai: Object.assign({ kind: 'thi', kieu: '', serious: true, hetLuot: false, diem: 5, goal: null, san: 5, dur: 1800, used: 900, roi: '', lanDau: null, t: w.now() }, b, { items }) });
  return { moi: r.moi, h: s.hh };
}
const cau = (n, o) => Array.from({ length: n }, () => Object.assign({}, o || {}));

console.log('Pha 14 — Huy hiệu (máy chủ):');

t('Cấu hình: features có "huyHieu", phiên bản hiện hành, cột cuối ThanhTich, trang HuyHieu đủ 99 dòng, 2 cài đặt', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('huyHieu'));
  assert.strictEqual(p.version, require('./version').APP_VERSION);
  assert.strictEqual(w.g._sheets.ThanhTich._data()[0].slice(-6)[0], 'Huy hiệu (JSON)');
  assert.deepStrictEqual(w.g._sheets.HuyHieu._data()[0], ['Mã', 'Biểu tượng', 'Tên', 'Cách mở', 'Bật']);
  const hh = w.table('HuyHieu');
  assert.strictEqual(hh.length, 99);
  assert.strictEqual(hh.filter((r) => /^CH_/.test(r['Mã'])).length, 3);
  assert.ok(hh.find((r) => r['Mã'] === 'CH_bac')['Tên'].includes('{chuong}'));
  assert.strictEqual(w.g.HH_DS.length, 96);
  const hang = {}; w.g.HH_DS.forEach((d) => { hang[d[5]] = (hang[d[5]] || 0) + 1; });
  assert.deepStrictEqual(hang, { thuong: 28, hiem: 30, quy: 19, an: 19 });
  const cd = Object.fromEntries(w.table('CaiDat').map((r) => [r['Khóa'], r['Giá trị']]));
  assert.strictEqual(cd.CHO_HUY_HIEU, 'CO'); assert.strictEqual(cd.HH_NGAY_TET, '06/02/2027');
  const ks = ok(w.g.call('adminGetSettings', { token: w.tTok })).map((x) => x.khoa);
  assert.ok(ks.includes('CHO_HUY_HIEU') && ks.includes('HH_NGAY_TET'));
  assert.match(err(w.g.call('adminSaveSettings', { token: w.tTok, settings: { HH_NGAY_TET: '6-2-2027' } })), /Ngày Tết/);
  w.set({ HH_NGAY_TET: '29/01/2028' });
  assert.strictEqual(w.g.hhNgayTet_(), '2028-01-29');
  w.g.setup(); // chạy lại không trùng dòng
  assert.strictEqual(w.table('HuyHieu').length, 99);
});

t('TC-14.1 bài nghiêm túc đầu tiên mở de1; bài chưa nghiêm túc không mở; nộp lại cùng lượt không mở lần hai', () => {
  const w = world();
  const eid = w.makeExam();
  const r0 = w.exam(eid, { n: 3 }); // 3/8 câu: chưa nghiêm túc
  assert.ok(!w.moi(r0).includes('de1'));
  assert.ok(!w.hh().co.de1);
  const r1 = w.exam(eid);
  assert.ok(w.moi(r1).includes('de1'), JSON.stringify(r1.xp.huyHieu));
  const x = r1.xp.huyHieu.moi.find((m) => m.id === 'de1');
  assert.deepStrictEqual(Object.keys(x).sort(), ['hang', 'icon', 'id', 'ten']);
  assert.strictEqual(x.ten, 'Bước chân đầu tiên');
  const truoc = JSON.stringify(w.hh());
  const r2 = ok(w.call('submitExam', r1._req)); // mạng chập chờn: gửi lại
  assert.strictEqual(r2.xp, undefined);
  assert.strictEqual(JSON.stringify(w.hh()), truoc);
  assert.strictEqual(w.hh().dem.bai, 1);
});

t('TC-14.2 đếm de10, thi10, that1 (đề 40 phút, trả lời hết, ≥ 80% giờ), yen5 (rời trang thì đếm lại), nhanh10/dekp5 theo kiểu đề luyện', () => {
  const w = world();
  const e40 = w.makeExam({ thoiGian: 40 });
  let r = w.exam(e40, { phut: 31 }); // < 80% của 40 phút
  assert.ok(!w.moi(r).includes('that1'));
  r = w.exam(e40, { phut: 33 });
  assert.ok(w.moi(r).includes('that1'));
  const e = () => w.makeExam(); // mỗi lần một đề mới: lượt 3 trở đi của một đề không đếm (soát G-2)
  for (let i = 0; i < 3; i++) w.exam(e(), { roi: 0 });
  w.exam(e(), { roi: 2 }); // rời trang: đếm lại
  assert.strictEqual(w.hh().dem.yenL, 0);
  for (let i = 0; i < 4; i++) { r = w.exam(e(), { roi: 0 }); assert.ok(!w.moi(r).includes('yen5')); }
  r = w.exam(e(), { roi: 0 });
  assert.ok(w.moi(r).includes('yen5'));
  const h = w.hh();
  assert.strictEqual(h.dem.bai, 11); assert.strictEqual(h.dem.thi, 11);
  assert.ok(h.co.de10 && h.co.thi10);
  // đề luyện: chỉ bộ đếm, không phải "đề thi"
  let x = { h: w.hh() };
  for (let i = 0; i < 10; i++) x = xetBai(w, { kind: 'luyen', kieu: 'NHANH', dur: 600, used: 400, items: cau(10) }, x.h);
  assert.ok(x.h.co.nhanh10); assert.strictEqual(x.h.dem.thi, 11);
  for (let i = 0; i < 5; i++) x = xetBai(w, { kind: 'luyen', kieu: 'KHAC_PHUC', items: cau(5) }, x.h);
  assert.ok(x.h.co.dekp5);
});

t('TC-14.3 điểm: mt1 chỉ khi mục tiêu ≥ mức sàn; mt3 liền; bac3; vuot; d7–d10 chỉ đề từ 20 câu; on7', () => {
  const w = world();
  const qs20 = Array.from({ length: 20 }, (_, i) => TN(i + 1, 'ABCD'[i % 4]));
  const e20s = [0, 1, 2].map(() => w.makeExam({ qs: qs20 }));
  let e20 = e20s[0];
  let r = w.exam(e20, { dung: 14, mucTieu: 4 }); // 7 điểm, mục tiêu 4 < sàn 5
  assert.ok(!w.moi(r).includes('mt1'));
  assert.ok(w.moi(r).includes('d7') && !w.moi(r).includes('d8'));
  r = w.exam(e20, { dung: 16, mucTieu: 7 }); // sàn = 7; 8 điểm = cao nhất trước (7) + 1
  assert.ok(w.moi(r).includes('mt1') && w.moi(r).includes('d8') && w.moi(r).includes('vuot'));
  e20 = e20s[1]; // lượt 3 của một đề không tính (soát G-2) → sang đề khác cùng câu
  r = w.exam(e20, { dung: 18, mucTieu: 7.5 });
  assert.ok(w.moi(r).includes('d9'));
  assert.ok(!w.moi(r).includes('mt3'));
  r = w.exam(e20, { dung: 20, mucTieu: 8 }); // 10 điểm: bậc thang 3 lần tăng, mt3
  ['d10', 'bac3', 'mt3'].forEach((k) => assert.ok(w.moi(r).includes(k), k + ' ' + w.moi(r)));
  e20 = e20s[2];
  r = w.exam(e20, { dung: 14 }); // 7 — on7: 5 bài đủ liền từ 7
  assert.ok(w.moi(r).includes('on7'));
  // đề 8 câu: không tính mốc điểm
  const w2 = world();
  const e8 = w2.makeExam();
  r = w2.exam(e8);
  assert.ok(!w2.moi(r).includes('d10') && !w2.moi(r).includes('d7'));
  // vượt bóng mình: hơn cao nhất trước đây từ 1 điểm
  const e8b = w2.makeExam();
  const w3 = world();
  const ea = w3.makeExam();
  w3.exam(ea, { dung: 4 }); // 5
  r = w3.exam(ea, { dung: 5 }); // 6.25: +1.25
  assert.ok(w3.moi(r).includes('vuot'));
  assert.ok(e8b);
});

t('TC-14.4 ba phần đề: p1het (≥ 12 câu Phần I), p2a, p2het, p3het (≥ 4 câu), p3_20, vd10, vdc1; đề luyện không mở huy hiệu "của một đề thi"', () => {
  const w = world();
  const qs = Array.from({ length: 12 }, (_, i) => TN(i + 1, 'ABCD'[i % 4], { mucDo: i < 2 ? 'VDC' : 'TH' }))
    .concat([1, 2, 3, 4].map((i) => DS(i, { mucDo: 'VD' }))).concat([1, 2, 3, 4].map((i) => TL(i, String(10 + i), { mucDo: 'VD' })));
  const e = w.makeExam({ qs, thoiGian: 50 });
  let r = w.exam(e, { phut: 30 });
  ['p1het', 'p2a', 'p2het', 'p3het', 'vd10', 'vdc1', 'lien10', 'hotme'].forEach((k) => assert.ok(w.moi(r).includes(k), k + ': ' + w.moi(r)));
  assert.strictEqual(w.hh().dem.p3, 4);
  // 11 câu Phần I thì không có p1het
  const w2 = world();
  const e2 = w2.makeExam({ qs: Array.from({ length: 11 }, (_, i) => TN(i + 1, 'A')) });
  r = w2.exam(e2);
  assert.ok(!w2.moi(r).includes('p1het'));
  // đề luyện: cộng bộ đếm tổng nhưng không mở p1het/p2het/p3het
  let x = xetBai(w2, { kind: 'luyen', items: cau(12, { l: 'TN' }).concat(cau(4, { l: 'DS' }), cau(16, { l: 'TL' })) });
  assert.ok(!x.moi.includes('p1het') && !x.moi.includes('p2het') && !x.moi.includes('p3het'));
  x = xetBai(w2, { kind: 'luyen', items: cau(4, { l: 'TL' }) }, x.h);
  assert.ok(x.moi.includes('p3_20'));
  // lượt 3 trở đi của một đề thi: không đếm câu
  const w3 = world();
  const e3 = w3.makeExam({ qs: [TL(1, '5'), TL(2, '6')] });
  w3.exam(e3); w3.exam(e3); w3.exam(e3);
  assert.strictEqual(w3.hh().dem.p3, 4);
});

t('TC-14.5 Sổ tay: pl10, gc10 (ghi chú rác không đếm), vượt giới hạn XP ngày vẫn đếm; kp/kpLoai theo loại lỗi; quenmat', () => {
  const w = world();
  const qs = Array.from({ length: 24 }, (_, i) => TN(i + 1, 'A'));
  const e = w.makeExam({ qs });
  w.exam(e, { dung: 0, n: 24 }); // 24 câu sai vào Sổ tay
  const nb = ok(w.call('notebook'));
  const keys = nb.items.map((x) => x.key);
  assert.strictEqual(keys.length, 24);
  ok(w.call('notebookTag', { items: keys.slice(0, 9).map((k) => ({ key: k, ma: 'CONG_THUC' })) }));
  assert.ok(!w.hh().co.pl10);
  ok(w.call('notebookTag', { items: [{ key: keys[9], ma: 'DOC_DE' }] }));
  assert.ok(w.hh().co.pl10, 'phân loại câu thứ 10 → pl10');
  ok(w.call('notebookTag', { items: keys.slice(10).map((k) => ({ key: k, ma: 'TINH_TOAN' })) }));
  ok(w.call('notebookNote', { key: keys[0], text: 'aaaa aaaa aaaa' })); // rác: 1 từ
  // 22 ghi chú hợp lệ: vượt giới hạn 20 lần GHI_CHU/ngày của XP nhưng huy hiệu vẫn đếm
  for (let i = 1; i <= 22; i++) ok(w.call('notebookNote', { key: keys[i], text: 'quên đổi đơn vị lần ' + i }));
  let h = w.hh();
  assert.ok(h.co.gc10);
  assert.strictEqual(h.dem.gc, 22);
  assert.ok(+w.tt()['XP trong ngày'] < 22 * 2 + 200, 'XP ghi chú vẫn theo giới hạn');
  // khắc phục: từ Sổ tay (màu xanh), đếm theo loại lỗi
  const s = w.g.xpState_(null, w.now()); s.hh.tl = w.today();
  const items = [];
  for (let i = 0; i < 10; i++) items.push({ key: 'k' + i, mau: 'xanh', chuong: 'C1', loi: { ma: 'CONG_THUC' } });
  items.push({ key: 'x', mau: 'vang', chuong: 'C1', loi: { ma: 'DOC_DE' } });
  w.g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null, nb: { items } });
  ['kp1', 'kpct'].forEach((k) => assert.ok(s.hh.co[k], k));
  assert.ok(!s.hh.co.kp25 && !s.hh.co.kpdd);
  assert.strictEqual(s.hh.dem.kp, 10);
  // quenmat: câu đã khắc phục bị sai lại rồi khắc phục lần nữa
  const r = w.g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null, quenmat: true });
  assert.ok(r.moi.includes('quenmat'));
});

t('TC-14.6 "Sạch lỗi ngoo": chương có 5 câu sai ngoo đã khắc phục hết thì mở; 4 câu hoặc còn câu chưa khắc phục thì không', () => {
  const w = world();
  const mk = (n, mau) => Array.from({ length: n }, (_, i) => ({ key: 'q' + i + mau, mau, chuong: 'Chương I. Thử', loi: { ma: ['CONG_THUC', 'DOC_DE', 'TINH_TOAN', 'SOT'][i % 4] } }));
  const xet = (items) => { const s = w.g.xpState_(null, w.now()); s.hh.tl = w.today(); return w.g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null, nb: { items } }).moi; };
  assert.ok(!xet(mk(4, 'xanh')).includes('sach'));
  assert.ok(!xet(mk(5, 'xanh').concat(mk(1, 'vang'))).includes('sach'));
  assert.ok(xet(mk(5, 'xanh').concat([{ key: 'h', mau: 'do', chuong: 'Chương I. Thử', loi: { ma: 'HONG_KT' } }])).includes('sach'), 'câu Chưa biết làm không tính');
});

t('TC-14.7 chương: Đồng ở câu đúng thứ 20; Bạc 40 câu ≥ 70%; Vàng 60 câu ≥ 85% + 10 câu VD/VDC; 60 câu gần nhất trượt; tụt vẫn giữ', () => {
  const w = world();
  const ch = 'Khí lí tưởng';
  let x = xetBai(w, { items: cau(19, { ch, lop: '12' }) });
  assert.ok(!x.h.co['CH:' + ch + ':dong']);
  x = xetBai(w, { items: cau(1, { ch }) }, x.h);
  assert.ok(x.moi.includes('CH:' + ch + ':dong'));
  x = xetBai(w, { items: cau(10, { ch, c: false, r: 0 }) }, x.h); // 30 câu, 20/30 = 67%
  x = xetBai(w, { items: cau(9, { ch }) }, x.h); // 39 câu
  assert.ok(!x.h.co['CH:' + ch + ':bac']);
  x = xetBai(w, { items: cau(1, { ch }) }, x.h); // 40 câu, 30/40 = 75%
  assert.ok(x.moi.includes('CH:' + ch + ':bac'));
  x = xetBai(w, { items: cau(20, { ch }) }, x.h); // 60 câu, 50/60 = 83% < 85%
  assert.ok(!x.h.co['CH:' + ch + ':vang']);
  x = xetBai(w, { items: cau(10, { ch, md: 'VD' }) }, x.h); // 70 câu: 60 câu gần nhất vẫn còn 10 câu sai → 83%
  assert.strictEqual(x.h.ch[ch].g.length, 60);
  assert.strictEqual(w.g.hhTiLeCh_(x.h.ch[ch]), 83);
  assert.ok(!x.h.co['CH:' + ch + ':vang']);
  x = xetBai(w, { items: cau(20, { ch }) }, x.h); // 90 câu: 10 câu sai đã trượt ra ngoài 60 câu gần nhất
  assert.strictEqual(x.h.ch[ch].n, 90);
  assert.strictEqual(w.g.hhTiLeCh_(x.h.ch[ch]), 100);
  assert.ok(x.moi.includes('CH:' + ch + ':vang'));
  x = xetBai(w, { items: cau(60, { ch, c: false, r: 0 }) }, x.h); // tụt về 0%
  assert.ok(x.h.co['CH:' + ch + ':vang'], 'đã mở thì giữ');
  // tên chương lấy từ cột Chương ("Chương II. …" bỏ tiền tố), Phần II đúng 3/4 ý tính một phần
  const w2 = world();
  const qs = [TN(1, 'A', { chuong: 'Chương II. Khí lí tưởng', mucDo: 'NB' }), DS(1, { chuong: 'Chương II. Khí lí tưởng' })];
  const e = w2.makeExam({ qs });
  w2.exam(e);
  const c = w2.hh().ch['Khí lí tưởng'];
  assert.ok(c, JSON.stringify(w2.hh().ch));
  assert.strictEqual(c.n, 2); assert.strictEqual(c.d, 2);
  assert.ok(w2.g.hhTenChuong_('Chương III. Từ trường') === 'Từ trường' && w2.g.hhTenChuong_('Khác') === '');
});

t('TC-14.8 chuỗi, nhiệm vụ, nhóm, cấp: c3, the1, nv1/nvngay, nh1, nhmt, cv20, cap3', () => {
  const w = world();
  const e = w.makeExam();
  w.exam(e); w.next(); w.exam(e); w.next();
  const r = w.exam(e);
  assert.ok(w.moi(r).includes('c3'), w.moi(r));
  // thẻ giữ lửa cứu chuỗi
  const s = w.g.xpState_(null, w.now()); s.hh.tl = w.today();
  let m = w.g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null, chRes: { moi: true, dungThe: 1 } }).moi;
  assert.ok(m.includes('the1'));
  m = w.g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null, nvRes: { moiXong: ['DE_THI'], duMoi: true } }).moi;
  assert.ok(m.includes('nv1') && m.includes('nvngay'));
  s.xp = 400;
  s.tn = { nhan: ['2026-12-07'] };
  m = w.g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null }).moi;
  assert.ok(m.includes('cap3') && m.includes('nhmt'), m);
  // vào nhóm → nh1 (ghi ngay trong lệnh nhóm)
  const v = ok(w.call('nhomTao', { ten: 'Photon' }));
  assert.ok(w.hh().co.nh1);
  // cổ vũ lượt thứ 20 → cv20
  const b = w.hs('Bạn Số Một');
  ok(w.call('nhomVao', { ma: v.ma }, b.tok));
  assert.ok(w.hh(b.id).co.nh1);
  w.setHh('HS0001', (h) => { h.dem.cv = 19; });
  ok(w.call('nhomCoVu', { den: b.id, loai: Object.keys(w.g.COVU_LOAI)[0] }));
  assert.ok(w.hh().co.cv20);
  assert.ok(w.hh().moi.includes('cv20'));
});

t('TC-14.9 ẩn: ghost, newton (9,8 / 9,81 / 9,80), pi, khaibut, xongdat, lodang, lien10, phut89, chamchac, tiachop, thamtu, hotme, sankho', () => {
  const w = world();
  const e = w.makeExam({ qs: [TL(1, '9,8'), TL(2, '9,81'), TN(1, 'A'), TN(2, 'B')] });
  let r = w.exam(e, { dungStt: [3, 4] });
  assert.ok(!w.moi(r).includes('newton'));
  r = w.exam(e);
  assert.ok(w.moi(r).includes('newton'));
  assert.ok(w.g.parseNum_('9,80') === 9.8);
  // vắng 7 ngày rồi quay lại
  w.next(8);
  r = w.exam(e);
  assert.ok(w.moi(r).includes('ghost'), w.moi(r));
  const ngay = (d) => Date.parse(d + 'T03:00:00Z'); // 10:00 giờ VN
  let x = xetBai(w, { t: ngay('2027-03-14'), items: cau(4) });
  assert.ok(x.moi.includes('pi'));
  x = xetBai(w, { t: ngay('2027-01-01'), items: cau(4) });
  assert.ok(x.moi.includes('khaibut'));
  x = xetBai(w, { t: ngay('2027-02-06'), items: cau(4) });
  assert.ok(x.moi.includes('xongdat'));
  x = xetBai(w, { t: ngay('2027-02-06'), serious: false, items: cau(4) });
  assert.ok(!x.moi.includes('xongdat'), 'bài chưa nghiêm túc');
  x = xetBai(w, { items: cau(2, { md: 'VDC' }).concat([{ md: 'NB', c: false, r: 0 }]) });
  assert.ok(x.moi.includes('lodang'));
  x = xetBai(w, { items: cau(1, { md: 'VDC' }).concat([{ md: 'NB', c: false, r: 0 }]) });
  assert.ok(!x.moi.includes('lodang'), 'cần từ 2 câu VDC');
  x = xetBai(w, { items: cau(9).concat([{ c: false, r: 0 }], cau(9)) });
  assert.ok(!x.moi.includes('lien10'));
  x = xetBai(w, { goal: 5, san: 5, diem: 6, dur: 1800, used: 1750, items: cau(4) });
  assert.ok(x.moi.includes('phut89'));
  x = xetBai(w, { goal: 7, san: 5, diem: 6, dur: 1800, used: 1750, items: cau(4) });
  assert.ok(!x.moi.includes('phut89'), 'không đạt mục tiêu');
  x = xetBai(w, { dur: 1000, used: 920, items: cau(8).concat(cau(2, { c: false, r: 0 })) });
  assert.ok(x.moi.includes('chamchac'));
  x = xetBai(w, { kind: 'luyen', kieu: 'NHANH', dur: 600, used: 290, items: cau(10) });
  assert.ok(x.moi.includes('tiachop'));
  x = xetBai(w, { kind: 'luyen', kieu: 'NHANH', dur: 600, used: 310, items: cau(10) });
  assert.ok(!x.moi.includes('tiachop'));
  // thám tử: em báo lỗi, thầy đánh dấu "Cần sửa"
  w.g._sheets.BaoLoiCau._data().push(['L12C-T1', 'L12C-T1', '', '', 'HS0001', 'SAI_DAP_AN', '', '', '']);
  w.g._sheets.SoatCau._data().push(['L12C-T1', '', 'CAN_SUA', '', '', '']);
  clearCache(w.g); w.g.__MEMO();
  assert.strictEqual(w.g.hhThamTu_({ id: 'HS0001' }), true);
  assert.strictEqual(w.g.hhThamTu_({ id: 'HS9999' }), false);
  const v = ok(w.call('huyHieuCuaEm'));
  assert.ok(v.ds.find((d) => d.id === 'thamtu').ngay);
  // sankho: 10 huy hiệu ẩn
  const s = w.g.xpState_(null, w.now()); s.hh.tl = w.today();
  ['ghost', 'dungday', 'gaclua', 'phoenix', 'newton', 'pi', 'khaibut', 'xongdat', 'lodang'].forEach((k) => { s.hh.co[k] = w.today(); });
  let m = w.g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null }).moi;
  assert.ok(!m.includes('sankho'));
  s.hh.co.lien10 = w.today();
  m = w.g.hhXet_({ id: 'HS0001' }, s, { now: w.now(), row: null }).moi;
  assert.ok(m.includes('sankho'));
});

t('TC-14.10 tính lại: bài cũ, Sổ tay, kỷ lục chuỗi → có sẵn đúng huy hiệu, không thêm NhatKyXP, XP không đổi, chạy lại không trùng; 300 bài vẫn nhanh', () => {
  const w = world();
  const qs20 = Array.from({ length: 20 }, (_, i) => TN(i + 1, 'ABCD'[i % 4], { chuong: 'Chương I. Vật lí nhiệt' }));
  const e = w.makeExam({ qs: qs20 });
  w.exam(e, { dung: 16 }); w.exam(e, { dung: 18 });
  for (let i = 0; i < 8; i++) w.exam(w.makeExam());
  // giả lập dữ liệu có từ trước khi phát hành: xóa cột huy hiệu, đặt kỷ lục chuỗi
  w.setHh('HS0001', (h, s) => { Object.keys(h).forEach((k) => delete h[k]); Object.assign(h, w.g.hhParse_(null)); s.ch.max = 8; });
  const xp0 = +w.tt()['Tổng XP'], nk0 = w.table('NhatKyXP').length;
  const v = ok(w.call('huyHieuCuaEm'));
  const coSan = v.coSan.map((x) => x.id);
  ['de1', 'de10', 'thi10', 'd7', 'd8', 'd9', 'vuot', 'c3', 'c7', 'CH:Vật lí nhiệt:dong', 'lien10'].forEach((k) => assert.ok(coSan.includes(k), k + ': ' + coSan));
  assert.ok(!coSan.includes('d10') && !coSan.includes('c21'));
  assert.strictEqual(v.moi.length, 0, 'tính lại không vào "mới"');
  assert.strictEqual(+w.tt()['Tổng XP'], xp0); assert.strictEqual(w.table('NhatKyXP').length, nk0);
  const h = w.hh();
  assert.strictEqual(h.dem.bai, 10); assert.strictEqual(h.dem.thi, 10);
  const v2 = ok(w.call('huyHieuCuaEm'));
  assert.strictEqual(v2.coSan, undefined, 'khung có sẵn chỉ hiện một lần');
  assert.strictEqual(v2.tong, v.tong);
  // nộp bài sau đó: không tính lại lần nữa
  w.exam(w.makeExam());
  assert.strictEqual(w.hh().dem.bai, 11);
  // 320 bài cũ: chỉ tính 300 gần nhất, dưới 3 giây
  const w3 = world();
  const e3 = w3.makeExam();
  w3.exam(e3);
  const kq = w3.g._sheets.KetQua._data(), mau = kq[kq.length - 1];
  const H = kq[0], cid = H.indexOf('Mã bài'), eidc = H.indexOf('Mã đề');
  for (let i = 0; i < 320; i++) { const r = mau.slice(); r[cid] = 'R' + i; r[eidc] = 'DE' + i; kq.push(r); } // mỗi bài một đề (lượt 3+ của một đề không tính)
  w3.setHh('HS0001', (h0) => { Object.keys(h0).forEach((k) => delete h0[k]); Object.assign(h0, w3.g.hhParse_(null)); });
  const t0 = Date.now();
  ok(w3.call('huyHieuCuaEm'));
  const ms = Date.now() - t0;
  assert.ok(ms < 3000, ms + ' ms');
  assert.strictEqual(w3.hh().dem.bai, 300);
  assert.ok(w3.hh().co.de100);
});

t('TC-14.11 trang HuyHieu: tắt thì không mở nữa và ẩn (đã có vẫn giữ), sửa tên thì hiện tên mới, thiếu trang thì dùng mặc định', () => {
  const w = world();
  const hh = w.g._sheets.HuyHieu._data(), H = hh[0];
  const row = (ma) => hh.find((r) => r[0] === ma);
  row('de1')[H.indexOf('Bật')] = 'KHONG';
  row('c3')[H.indexOf('Tên')] = 'Ba ngày đẹp trời';
  row('CH_dong')[H.indexOf('Tên')] = 'Đồng chương {chuong}';
  clearCache(w.g); w.g.__MEMO();
  const e = w.makeExam();
  const r = w.exam(e);
  assert.ok(!w.moi(r).includes('de1'));
  const v = ok(w.call('huyHieuCuaEm'));
  assert.ok(!v.ds.some((d) => d.id === 'de1'));
  assert.strictEqual(v.ds.find((d) => d.id === 'c3').ten, 'Ba ngày đẹp trời');
  assert.strictEqual(v.toiDa, 95 + v.ch.length * 0 + Object.keys(w.g.hhChuongDs_()).length * 3);
  assert.strictEqual(w.g.hhInfo_('CH:Sóng:dong').ten, 'Đồng chương Sóng');
  // em đã có rồi thầy mới tắt: vẫn giữ trong dữ liệu, không hiện
  row('de1')[H.indexOf('Bật')] = 'CO'; clearCache(w.g); w.g.__MEMO();
  w.setHh('HS0001', (h) => { h.co.de1 = w.today(); });
  row('de1')[H.indexOf('Bật')] = 'KHONG'; clearCache(w.g); w.g.__MEMO();
  assert.ok(!ok(w.call('huyHieuCuaEm')).ds.some((d) => d.id === 'de1'));
  assert.ok(w.hh().co.de1);
  // xóa hẳn trang HuyHieu → mặc định
  delete w.g._sheets.HuyHieu; clearCache(w.g); w.g.__MEMO();
  const v3 = ok(w.call('huyHieuCuaEm'));
  assert.strictEqual(v3.ds.find((d) => d.id === 'c3').ten, 'Nhóm lửa');
  assert.ok(v3.ds.some((d) => d.id === 'de1'));
});

t('TC-14.12 riêng tư: nhóm chỉ thấy huy hiệu bạn tự trưng; trưng tối đa 3 và chỉ huy hiệu đã có; tỉ lệ lớp không lộ tên; học sinh gọi lệnh thầy bị từ chối', () => {
  const w = world();
  const v = ok(w.call('nhomTao', { ten: 'Photon' }));
  const b = w.hs('Bạn Số Một');
  ok(w.call('nhomVao', { ma: v.ma }, b.tok));
  const e = w.makeExam();
  w.exam(e, {}, b.tok);
  w.exam(e);
  let n = ok(w.call('nhomCuaEm'));
  n.ban.forEach((x) => assert.deepStrictEqual(x.trung, []));
  assert.match(err(w.call('huyHieuTrung', { ids: ['d10'] })), /chưa có/);
  assert.match(err(w.call('huyHieuTrung', { ids: ['de1', 'nh1', 'p2a', 'c3'] })), /tối đa 3/);
  const tr = ok(w.call('huyHieuTrung', { ids: ['de1', 'nh1'] }));
  assert.deepStrictEqual(tr.trung.map((x) => x.id), ['de1', 'nh1']);
  n = ok(w.call('nhomCuaEm', {}, b.tok));
  const toi = n.ban.find((x) => x.id === 'HS0001');
  assert.deepStrictEqual(toi.trung.map((x) => x.id), ['de1', 'nh1']);
  assert.deepStrictEqual(Object.keys(toi.trung[0]).sort(), ['hang', 'icon', 'id', 'ten']);
  const sv = JSON.stringify(n);
  assert.ok(!/"(co|dem|ch|moi|tl)"/.test(sv), 'không lộ bộ đếm / danh sách đã mở');
  assert.strictEqual(ok(w.call('huyHieuCuaEm')).ds.find((d) => d.id === 'de1').tiLe, undefined, 'lớp dưới 10 em: không có %'); // soát G-7
  w.g.HH_TL_LOP_MIN = 1; clearCache(w.g);
  const hv = ok(w.call('huyHieuCuaEm'));
  const sh = JSON.stringify(hv);
  assert.ok(!sh.includes('Bạn Số Một') && !sh.includes(b.id), 'tỉ lệ lớp không có tên / mã bạn');
  assert.strictEqual(hv.ds.find((d) => d.id === 'de1').tiLe, 100);
  assert.ok(hv.trung.length === 2);
  assert.match(err(w.call('adminHuyHieuLop', { lop: '12A1' })), /quyền|giáo viên|đăng nhập/i);
  assert.match(err(w.call('adminHuyHieuEm', { studentId: b.id })), /quyền|giáo viên|đăng nhập/i);
  // huy hiệu ẩn chưa mở không lộ tên / cách mở
  const an = hv.ds.filter((d) => d.hang === 'an' && !d.ngay);
  assert.ok(an.length > 10);
  an.forEach((d) => { assert.strictEqual(d.ten, ''); assert.strictEqual(d.moTa, ''); assert.strictEqual(d.icon, '?'); assert.ok(d.goiY); });
  const ten = w.g.HH_DS.filter((d) => d[5] === 'an').map((d) => d[4]);
  w.g.HH_DS.filter((x) => x[5] === 'an' && !hv.ds.some((d) => d.id === x[0])).forEach((x) => {
    assert.ok(!sh.includes(x[4]) && !sh.includes(x[3]) && !sh.includes('"' + x[0] + '"'), x[0]); // soát G-4: không lộ cả mã
  });
  an.forEach((d) => assert.match(d.id, /^an\d+$/));
  assert.ok(ten.length === 19);
  // giáo viên
  w.login();
  const gl = ok(w.g.call('adminHuyHieuLop', { token: w.tTok, lop: '12A1' }));
  assert.strictEqual(gl.em.length, 2);
  assert.ok(gl.em.every((x) => x.tong >= 1 && x.tuan >= 1));
  assert.ok(gl.moiTuan.some((x) => x.id === 'de1' && x.hoTen === 'Bạn Số Một'));
  const ge = ok(w.g.call('adminHuyHieuEm', { token: w.tTok, studentId: b.id }));
  assert.ok(ge.ds.find((d) => d.id === 'de1').ngay);
  assert.ok(ge.ds.filter((d) => d.hang === 'an').every((d) => d.ten), 'thầy thấy tên huy hiệu ẩn');
  const xl = ok(w.g.call('adminXpLop', { token: w.tTok, lop: '12A1' }));
  assert.ok(xl.huyHieu === true && xl.hocSinh.every((x) => x.huyHieu && x.huyHieu.tong >= 1));
});

t('TC-14.13 CHO_HUY_HIEU tắt (hoặc Thành tích tắt): em không thấy gì, huy hiệu vẫn ghi âm thầm', () => {
  const w = world();
  w.set({ CHO_HUY_HIEU: 'KHONG' });
  const e = w.makeExam();
  const r = w.exam(e);
  assert.strictEqual(r.xp.huyHieu, undefined);
  assert.deepStrictEqual(ok(w.call('huyHieuCuaEm')), { bat: false });
  assert.match(err(w.call('huyHieuTrung', { ids: [] })), /đang tắt/);
  assert.strictEqual(ok(w.call('xpMe')).hhMoi, undefined);
  assert.ok(w.hh().co.de1, 'vẫn ghi');
  w.set({ CHO_HUY_HIEU: 'CO' });
  assert.ok(ok(w.call('xpMe')).hhMoi >= 1);
  const w2 = world({ on: false });
  const e2 = w2.makeExam();
  const r2 = w2.exam(e2);
  assert.strictEqual(r2.xp, undefined);
  assert.deepStrictEqual(ok(w2.call('huyHieuCuaEm')), { bat: false });
  assert.ok(w2.hh().co.de1);
});

t('TC-14.14 bài nộp: không thêm hàng nào, ThanhTich ghi một lần (cùng lần ghi XP)', () => {
  const w = world();
  const e = w.makeExam();
  w.exam(e);
  const rows = (n) => (w.g._sheets[n] ? w.g._sheets[n]._data().length : 0);
  const truoc = { TT: rows('ThanhTich'), NK: rows('NhatKyXP'), HH: rows('HuyHieu') };
  w.g._resetStats();
  const r = w.exam(e, { roi: 0 });
  assert.ok(r.xp);
  assert.strictEqual(rows('ThanhTich'), truoc.TT); assert.strictEqual(rows('HuyHieu'), truoc.HH);
  const nk = w.table('NhatKyXP').slice(truoc.NK - 1);
  assert.ok(nk.every((x) => x['Loại'] !== 'HUY_HIEU'), 'không có XP huy hiệu (Q1)');
  assert.ok((w.g._stats.writes.ThanhTich || 0) <= 1, JSON.stringify(w.g._stats.writes));
});

t('TC-14.15 Sheet cũ thiếu cột huyHieu / trang HuyHieu vẫn chạy; lần ghi đầu thêm cột; setup tạo đủ; kiemTraSauTrienKhai báo đúng', () => {
  const w = world();
  const tt = w.g._sheets.ThanhTich._data();
  const cot = tt[0].indexOf('Huy hiệu (JSON)'); tt.forEach((r) => r.splice(cot)); // bỏ cột huyHieu và mọi cột thêm sau nó
  delete w.g._sheets.HuyHieu;
  clearCache(w.g); w.g.__MEMO();
  const e = w.makeExam();
  const r = w.exam(e);
  assert.ok(w.moi(r).includes('de1'));
  assert.strictEqual(w.g._sheets.ThanhTich._data()[0].slice(-6)[0], 'Huy hiệu (JSON)');
  const k0 = w.g.kiemTraSauTrienKhai();
  assert.ok(k0.dong.some((d) => /Thiếu trang tính "HuyHieu"/.test(d)), k0.dong.join('\n'));
  w.g.setup();
  assert.strictEqual(w.table('HuyHieu').length, 99);
  w.g.__MEMO();
  const k = w.g.kiemTraSauTrienKhai();
  assert.strictEqual(k.loi, 0, k.dong.join('\n'));
  assert.ok(k.dong.some((d) => /HuyHieu: đủ 5 cột, 99 hàng/.test(d)));
});

t('Trang chủ: hhMoi = số huy hiệu mới (+1 khi có khung "có sẵn"); mở thẻ Huy hiệu thì về 0', () => {
  const w = world();
  assert.strictEqual(ok(w.call('xpMe')).hhMoi, 1, 'mục mới mở, chưa xem lần nào');
  const e = w.makeExam();
  w.exam(e);
  const n = ok(w.call('xpMe')).hhMoi;
  assert.strictEqual(n, 1, 'de1 (đã tính lại lúc nộp bài, không có bài cũ nên không có khung "có sẵn")');
  const v = ok(w.call('huyHieuCuaEm'));
  assert.ok(v.moi.includes('de1'));
  assert.ok(v.ds.find((d) => d.id === 'de1').moi);
  assert.strictEqual(ok(w.call('xpMe')).hhMoi, 0);
  const v2 = ok(w.call('huyHieuCuaEm'));
  assert.strictEqual(v2.moi.length, 0);
  // tiến độ huy hiệu chưa mở, 10 bộ sưu tập
  assert.deepStrictEqual(v2.ds.find((d) => d.id === 'de10').tienDo, [1, 10]);
  assert.strictEqual(v2.bo.length, 12);
  assert.strictEqual(v2.tong, v2.ds.filter((d) => d.ngay).length + v2.ch.reduce((t0, c) => t0 + Object.values(c.hang).filter(Boolean).length, 0));
});

t('Soát G-1/G-2/G-3: chỉ cột Chương; ô huyHieu giữ gọn; lượt 3 của một đề không đếm; lửa nhóm chỉ tính từ khi vào nhóm', () => {
  const w = world(), g = w.g;
  // G-1: Chủ đề nhập tay không thành chương
  const c = g.hhCau_({ loai: 'TN', correct: true, answered: true, score: 1, max: 1, chuDe: 'Bài kiểm tra 15 phút' }, { chuDe: 'Ôn tập tuần 3' });
  assert.strictEqual(c.ch, '');
  assert.strictEqual(g.hhCau_({ loai: 'TN', score: 1, max: 1 }, { chuong: 'Chương II. Khí lí tưởng' }).ch, 'Khí lí tưởng');
  g.MEMO_.__hhChKho = { 'khí lí tưởng': 'Khí lí tưởng' }; // Chủ đề câu nhập tay trùng tên chương trong kho → nhận
  assert.strictEqual(g.hhCau_({ loai: 'TN', score: 1, max: 1 }, { chuDe: 'khí lí tưởng' }).ch, 'Khí lí tưởng');
  assert.strictEqual(g.hhCau_({ loai: 'TN', score: 1, max: 1 }, { chuDe: 'Ôn tập tuần 3' }).ch, '');
  delete g.MEMO_.__hhChKho;
  // G-1: 200 "chương" → ô vẫn dưới 40 000 ký tự, chương đã có hạng được giữ
  const h = g.hhParse_(null);
  for (let i = 0; i < 200; i++) h.ch['Chương giả số ' + i + ' có tên khá dài để thử'] = { d: i, n: i, vd: 0, g: Array(60).fill(77), l: '12' };
  h.co['CH:Chương giả số 0 có tên khá dài để thử:dong'] = w.today();
  g.hhGon_(h);
  assert.ok(JSON.stringify(h).length <= 40000, String(JSON.stringify(h).length));
  assert.ok(Object.keys(h.ch).length <= 40);
  assert.ok(h.ch['Chương giả số 0 có tên khá dài để thử'], 'chương đã có hạng được giữ');
  // G-2: lượt 3 của một đề: không đếm, không mở mốc điểm; "làm lại tiến bộ" vẫn mở
  let x = xetBai(w, { diem: 9, hetLuot: true, lanDau: 5, items: cau(20) });
  assert.strictEqual(x.moi.join(), 'lamlai');
  assert.ok(!x.h.dem.bai && !x.h.co.d9);
  // G-3: vào nhóm đang có lửa 30 ngày: chưa có nhl7/nhl30; thêm 7 ngày lửa mới có nhl7
  const b = w.hs('Bạn Số Hai');
  const tao = ok(w.call('nhomTao', { ten: 'Photon' }, b.tok));
  const nh = w.g._sheets.Nhom._data(), H = nh[0];
  const lab = (k) => g.SCHEMA.Nhom.find((x2) => x2[0] === k)[1];
  const row = nh.find((r) => r[H.indexOf(lab('ma'))] === tao.ma);
  row[H.indexOf(lab('chuoi'))] = 30; row[H.indexOf(lab('chuoiMax'))] = 30;
  g.__MEMO();
  ok(w.call('nhomVao', { ma: tao.ma }));
  ok(w.call('huyHieuCuaEm'));
  assert.ok(!w.hh().co.nhl7 && !w.hh().co.nhl30, 'không nhận kỷ lục cũ của nhóm');
  row[H.indexOf(lab('chuoi'))] = 37; g.__MEMO(); clearCache(g);
  ok(w.call('huyHieuCuaEm'));
  assert.ok(w.hh().co.nhl7 && !w.hh().co.nhl30);
});

console.log(process.exitCode ? 'CÓ LỖI' : `pha14.test: ${passed} ca đạt`);
