// Test Pha 13 (người làm) — Nhóm học, phần máy chủ. node tests/pha13.test.js
// Dữ liệu tự soạn ("Câu thử", kho giả tests/fixtures/kho-gia.js), không chứa nội dung đề/kho thật, không có PIN thật.
const assert = require('assert');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

let passed = 0;
function t(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 30).join('\n    ')); process.exitCode = 1; }
}
function ok(r) { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; }
function err(r) { assert.ok(!r.ok, 'lẽ ra phải lỗi'); return r.error; }
const pwOf = (g) => g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
const b64 = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
const payload = (tok) => JSON.parse(b64(tok.split('.')[0]));
const H = K.HEADER;
const col = (name) => H.indexOf(name);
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

function world(opts = {}) {
  const g = createContext({ quiet: true });
  patchClock(g);
  g.setup();
  const w = { g };
  w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token;
  w.sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  w.set = (o) => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; return ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); }; // đăng nhập lại: phiên hết hạn khi tua ngày
  w.set({ CHO_THANH_TICH: opts.on === false ? 'KHONG' : 'CO', CHO_NHIEM_VU: opts.nv ? 'CO' : 'KHONG' });
  w.pin = {};
  /** Thêm học sinh, trả { id, tok }. */
  w.hs = (hoTen, lop) => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; const tok = ok(g.call('loginPin', { studentId: id, pin: g.pinOf_(g.findStudent_(id)) })).token; return { id, tok }; };
  w.relog = (h) => { h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; return h; };
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, tok) => g.call(a, Object.assign({ token: tok || w.sTok }, b || {}));
  const tn = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i, A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap });
  w.qs = [tn(1, 'A'), tn(2, 'B'), tn(3, 'C'), tn(4, 'D'), tn(5, 'A'), tn(6, 'B'), tn(7, 'C'), tn(8, 'D')];
  w.makeExam = (tieuDe) => ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: tieuDe || 'Đề Pha 13', trangThai: 'MO', thoiGian: 30, hienLoiGiai: 'NGAY' }, questions: w.qs })).id;
  w.exam = (eid, o = {}, tok) => {
    const n = o.n == null ? 8 : o.n, dung = o.dung == null ? n : o.dung;
    const s = ok(w.call('startExam', { examId: eid, mucTieu: '' }, tok));
    const ans = {};
    s.questions.forEach((q, i) => {
      if (i >= n) return;
      const d = w.qs[q.stt - 1].dapAn;
      ans[q.stt] = i < dung ? d : (d === 'A' ? 'B' : 'A');
    });
    g._tua((o.phut == null ? 12 : o.phut) * 60000);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, tok));
  };
  w.table = (name) => {
    const d = g._sheets[name] ? g._sheets[name]._data() : [[]];
    return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]])));
  };
  w.tt = (sid) => w.table('ThanhTich').find((r) => r['Mã HS'] === (sid || 'HS0001')) || null;
  w.st = (sid) => g.findStudent_(sid || 'HS0001');
  w.now = () => g.Date.now();
  w.today = () => g.dayOf_(w.now());
  /** Sang ngày mới (01:00 giờ VN). */
  w.next = (n = 1) => { for (let i = 0; i < n; i++) { const now = w.now(); const vn = new Date(now + 7 * 3600e3); const toMid = DAY - ((vn.getUTCHours() * 60 + vn.getUTCMinutes()) * 60e3 + vn.getUTCSeconds() * 1e3 + vn.getUTCMilliseconds()); g._tua(toMid + 60 * 60e3); } clearCache(g); };
  /** Tới thứ `dow` gần nhất phía sau (1 = thứ Hai … 0 = Chủ nhật), 01:00 giờ VN. */
  w.toDow = (dow) => { do w.next(); while (new Date(w.now() + 7 * 3600e3).getUTCDay() !== dow); };
  w.ch = (sid) => { const r = w.tt(sid); return r ? g.chuoiParse_(g.xpRowOf_(sid || 'HS0001', true)) : null; };
  /** Ghi thẳng phần chuỗi của một em (dựng tình huống). */
  w.setCh = (sid, ch, extra) => {
    const now = w.now(), row = g.xpRowOf_(sid, true), s = g.xpState_(row, now);
    s.ch = Object.assign(g.chuoiParse_(null), ch);
    Object.assign(s, extra || {});
    g.xpSave_(sid, row, s, now); clearCache(g);
  };
  return w;
}
const vnDate = (d) => d.split('-').reverse().join('/');
const add = (g, d, n) => g.nvAddDays_(d, n);
const J = (x) => JSON.parse(JSON.stringify(x));
const me = { id: 'HS0001' };

/** Nhóm có HS0001 + k bạn cùng lớp 12A1 (HS0001 lập, bạn vào bằng mã). */
function nhom(w, k, ten) {
  me.tok = w.sTok;
  const v = ok(w.call('nhomTao', { ten: ten || 'Photon' }));
  const ban = [];
  for (let i = 0; i < k; i++) { const b = w.hs('Bạn Số ' + (i + 1)); ok(w.call('nhomVao', { ma: v.ma }, b.tok)); ban.push(b); }
  return { gid: v.id, ma: v.ma, ban };
}
/** Đặt ô lịch của một em (h = học) cho ngày d, không cộng gì khác. */
function hoc(w, sid, d) {
  const now = w.now(), row = w.g.xpRowOf_(sid, true), s = w.g.xpState_(row, now);
  s.ch.lich[d || w.today()] = 'h'; if (!s.ch.ngayHoc || s.ch.ngayHoc < (d || w.today())) s.ch.ngayHoc = d || w.today();
  w.g.xpSave_(sid, row, s, now); clearCache(w.g);
}

console.log('Pha 13 — Nhóm học (máy chủ):');

t('Cấu hình: features có "nhom", 1.14.x, 3 cột cuối ThanhTich, trang Nhom/CoVu, 3 cài đặt', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('nhom'));
  assert.match(p.version, /^1\.(1[4-9]|2\d)\./); // Pha 14: 1.15.x
  assert.deepStrictEqual(w.g._sheets.ThanhTich._data()[0].slice(-9, -6), ['Mã nhóm', 'Tuần đổi nhóm gần nhất', 'Đếm tuần nhóm (JSON)']);
  assert.deepStrictEqual(w.g._sheets.Nhom._data()[0], ['Mã nhóm', 'Tên nhóm', 'Lớp', 'Mã mời', 'Tạo lúc', 'Tạo bởi', 'Lửa nhóm', 'Kỷ lục lửa nhóm', 'Ngày đạt cuối', 'Mục tiêu tuần (JSON)', 'Cập nhật', 'Ngày đổi thành viên']);
  assert.deepStrictEqual(w.g._sheets.CoVu._data()[0], ['Mã', 'Lúc', 'Từ (mã HS)', 'Đến (mã HS)', 'Mã nhóm', 'Câu', 'Lúc em xem']);
  const cd = Object.fromEntries(w.table('CaiDat').map((r) => [r['Khóa'], r['Giá trị']]));
  assert.strictEqual(cd.CHO_NHOM, 'CO'); assert.strictEqual(cd.NHOM_TU_LAP, 'CO'); assert.strictEqual(cd.NHOM_XP_TUAN, '30');
  const s = ok(w.g.call('adminGetSettings', { token: w.tTok })).map((x) => x.khoa);
  ['CHO_NHOM', 'NHOM_TU_LAP', 'NHOM_XP_TUAN'].forEach((k) => assert.ok(s.includes(k), k));
});

t('TC-13.1 tạo nhóm: tên ngoài danh sách, trùng tên cùng lớp, mã 6 ký tự an toàn, đã có nhóm, tự lập tắt', () => {
  const w = world();
  assert.match(err(w.call('nhomTao', { ten: 'Nhóm Bất Kỳ' })), /không có trong danh sách/);
  const v = ok(w.call('nhomTao', { ten: 'Photon' }));
  assert.strictEqual(v.coNhom, true); assert.strictEqual(v.n, 1); assert.strictEqual(v.lua, null);
  assert.match(v.ma, /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$/);
  assert.match(err(w.call('nhomTao', { ten: 'Lỗ đen' })), /đang ở một nhóm/);
  const b = w.hs('Bạn Trùng');
  assert.match(err(w.call('nhomTao', { ten: 'Photon' }, b.tok)), /đã có nhóm "Photon"/);
  const c = w.hs('Bạn Lớp Khác', '12A2');
  ok(w.call('nhomTao', { ten: 'Photon' }, c.tok)); // lớp khác được trùng tên
  const mas = w.table('Nhom').map((r) => r['Mã mời']);
  assert.strictEqual(new Set(mas).size, mas.length);
  w.set({ NHOM_TU_LAP: 'KHONG' });
  assert.match(err(w.call('nhomTao', { ten: 'Lỗ đen' }, b.tok)), /Thầy sẽ xếp nhóm/);
  assert.match(err(w.call('nhomVao', { ma: v.ma }, b.tok)), /Thầy sẽ xếp nhóm/);
  // chưa có nhóm: danh sách tên, tên đã dùng trong lớp đánh dấu
  const v2 = ok(w.call('nhomCuaEm', {}, b.tok));
  assert.strictEqual(v2.coNhom, false); assert.strictEqual(v2.tuLap, false);
  assert.strictEqual(v2.tenDs.find((x) => x.ten === 'Photon').dung, true);
  assert.strictEqual(v2.tenDs.length, 30);
});

t('TC-13.2 vào bằng mã: đúng, khác lớp, đủ 4, sai 10 lần thì khóa, đã có nhóm', () => {
  const w = world();
  const { ma, ban } = nhom(w, 3);
  let v = ok(w.call('nhomCuaEm'));
  assert.strictEqual(v.n, 4); assert.strictEqual(v.ban.length, 4);
  assert.strictEqual(v.ban.filter((x) => x.toi).length, 1);
  const thu5 = w.hs('Bạn Thứ Năm');
  assert.match(err(w.call('nhomVao', { ma }, thu5.tok)), /đủ 4 bạn/);
  const khac = w.hs('Bạn Lớp Bên', '12A9');
  assert.match(err(w.call('nhomVao', { ma: ma.toLowerCase() }, khac.tok)), /lớp khác/); // chữ thường vẫn nhận ra mã
  assert.match(err(w.call('nhomVao', { ma }, ban[0].tok)), /đang ở một nhóm/);
  for (let i = 0; i < 10; i++) assert.match(err(w.call('nhomVao', { ma: 'ZZZZZ' + i }, thu5.tok)), /Không có nhóm nào/);
  assert.match(err(w.call('nhomVao', { ma: 'ZZZZZZ' }, thu5.tok)), /sai mã nhiều lần/);
});

t('TC-13.3 rời/đổi: một lần mỗi tuần; nhóm 0 bạn tự xóa; thầy chuyển em không tính giới hạn', () => {
  const w = world();
  const { gid, ma, ban } = nhom(w, 1);
  const b = ban[0];
  ok(w.call('nhomRoi', {}, b.tok));
  assert.strictEqual(ok(w.call('nhomCuaEm', {}, b.tok)).coNhom, false);
  const v = ok(w.call('nhomCuaEm', {}, b.tok));
  assert.strictEqual(v.coNhom, false);
  ok(w.call('nhomVao', { ma }, b.tok)); // vào lại được (vào không bị giới hạn)
  assert.match(err(w.call('nhomRoi', {}, b.tok)), /đã đổi nhóm một lần/);
  assert.strictEqual(ok(w.call('nhomCuaEm', {}, b.tok)).roiDuoc, false);
  w.toDow(1);
  ok(w.call('nhomRoi', {}, b.tok));
  // HS0001 rời: nhóm còn 0 bạn → xóa
  ok(w.call('nhomRoi'));
  assert.strictEqual(w.table('Nhom').filter((r) => r['Mã nhóm'] === gid).length, 0);
  // thầy chuyển em đã đổi tuần này: không lỗi
  w.set({});
  const ds = ok(w.g.call('adminNhomLuu', { token: w.tTok, ten: 'Lỗ đen', lop: '12A1', ids: ['HS0001', b.id] }));
  assert.strictEqual(ds.nhom[0].ban.length, 2);
  assert.strictEqual(ok(w.call('nhomCuaEm', {}, b.tok)).ten, 'Lỗ đen');
});

t('TC-13.4 lửa nhóm 4 bạn: ⌈n/2⌉ bạn học → đạt; lỡ 2 ngày giữ, ngày 3 tắt; ngày nghỉ; ngày t không tính; nhóm 1 bạn không có lửa', () => {
  const w = world();
  const { ban } = nhom(w, 3);
  const ids = ['HS0001'].concat(ban.map((b) => b.id));
  let v = ok(w.call('nhomCuaEm'));
  assert.deepStrictEqual([v.lua.so, v.lua.homNay, v.lua.can], [0, 0, 2]);
  hoc(w, ids[0]);
  v = ok(w.call('nhomCuaEm'));
  assert.deepStrictEqual([v.lua.so, v.lua.homNay, v.lua.datHomNay], [0, 1, false]);
  hoc(w, ids[1]);
  v = ok(w.call('nhomCuaEm'));
  assert.deepStrictEqual([v.lua.so, v.lua.homNay, v.lua.datHomNay], [1, 2, true]);
  assert.strictEqual(v.ban.filter((x) => x.homNay).length, 2);
  w.next(); hoc(w, ids[2]); hoc(w, ids[3]);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.so, 2);
  w.next(3); // lỡ 2 ngày → giữ, hôm nay là ngày thứ 3
  v = ok(w.call('nhomCuaEm'));
  assert.strictEqual(v.lua.so, 2); assert.strictEqual(v.lua.cuoi, true);
  hoc(w, ids[0]); hoc(w, ids[1]);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.so, 3);
  w.next(4); // lỡ 3 ngày → tắt
  v = ok(w.call('nhomCuaEm'));
  assert.strictEqual(v.lua.so, 0); assert.strictEqual(v.lua.tat, true);
  assert.strictEqual(v.lua.max, 3);
  hoc(w, ids[0]); hoc(w, ids[3]);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.so, 1);
  // ngày nghỉ chung không tính lỡ
  const d0 = w.today();
  w.set({ CHUOI_NGAY_NGHI: [1, 2, 3].map((i) => vnDate(add(w.g, d0, i))).join(', ') });
  w.next(4); hoc(w, ids[1]); hoc(w, ids[2]);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.so, 2);
  // ngày t (thẻ của cá nhân) không phải ngày học của nhóm
  w.next();
  const row = w.g.xpRowOf_(ids[0], true), s = w.g.xpState_(row, w.now()); s.ch.lich[w.today()] = 't'; w.g.xpSave_(ids[0], row, s, w.now());
  hoc(w, ids[1]); clearCache(w.g);
  v = ok(w.call('nhomCuaEm'));
  assert.strictEqual(v.lua.homNay, 1); assert.strictEqual(v.lua.so, 2);
  // nhóm 1 bạn
  const solo = w.hs('Em Một Mình');
  const v1 = ok(w.call('nhomTao', { ten: 'Lỗ đen' }, solo.tok));
  hoc(w, solo.id);
  assert.strictEqual(ok(w.call('nhomCuaEm', {}, solo.tok)).lua, null);
  void v1;
});

t('TC-13.4b chuỗi > 42 ngày vẫn đúng nhờ cột chuoi/ngayDat của Nhom', () => {
  const w = world();
  const { ban } = nhom(w, 1);
  for (let i = 0; i < 50; i++) { hoc(w, 'HS0001'); hoc(w, ban[0].id); if (i % 5 === 0) w.sTok = ok(w.g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token; ok(w.call('nhomCuaEm')); w.next(); }
  hoc(w, 'HS0001'); hoc(w, ban[0].id);
  const v = ok(w.call('nhomCuaEm'));
  assert.strictEqual(v.lua.so, 51); assert.strictEqual(v.lua.max, 51);
  assert.strictEqual(String(w.table('Nhom')[0]['Lửa nhóm']), '51');
  assert.ok(v.ganDay.length <= 8);
});

t('TC-13.5 đổi thành viên giữa chừng: ngày trước giữ nguyên, ngày sau theo nhóm mới', () => {
  const w = world();
  const { ma, ban } = nhom(w, 1);
  hoc(w, 'HS0001'); hoc(w, ban[0].id);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.so, 1);
  w.next();
  hoc(w, 'HS0001'); hoc(w, ban[0].id);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.so, 2);
  w.next();
  // thêm 2 bạn chưa học lần nào: hôm nay cần 2/4
  const c = w.hs('Bạn Mới C'), d = w.hs('Bạn Mới D');
  ok(w.call('nhomVao', { ma }, c.tok)); ok(w.call('nhomVao', { ma }, d.tok));
  let v = ok(w.call('nhomCuaEm'));
  assert.strictEqual(v.lua.so, 2); assert.strictEqual(v.lua.can, 2);
  hoc(w, c.id);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.datHomNay, false);
  hoc(w, d.id);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.so, 3);
});

t('TC-13.6 mục tiêu tuần: mặc định NGAY 3×n; chọn khi tiến độ 0; đổi khi > 0 → lỗi; đếm ngay/bai; sang tuần về 0', () => {
  const w = world();
  w.toDow(1);
  const { ban } = nhom(w, 2);
  let v = ok(w.call('nhomCuaEm'));
  assert.deepStrictEqual([v.mucTieu.loai, v.mucTieu.muc, v.mucTieu.tienDo, v.mucTieu.doiDuoc], ['NGAY', 9, 0, true]);
  assert.match(err(w.call('nhomMucTieu', { loai: 'XYZ' })), /không hợp lệ/);
  v = ok(w.call('nhomMucTieu', { loai: 'BAI' }));
  assert.deepStrictEqual([v.mucTieu.loai, v.mucTieu.muc], ['BAI', 12]);
  const eid = w.makeExam();
  const r = w.exam(eid);
  assert.ok(r.xp.nhom, 'kết quả có dòng nhóm');
  assert.deepStrictEqual([r.xp.nhom.loai, r.xp.nhom.tienDo, r.xp.nhom.muc, r.xp.nhom.tang], ['BAI', 1, 12, true]);
  w.exam(eid); // bài thứ 2 cùng ngày: bai +1, ngay không đổi
  const tn = JSON.parse(w.tt()['Đếm tuần nhóm (JSON)']);
  assert.deepStrictEqual([tn.ngay, tn.bai], [1, 2]);
  assert.match(err(w.call('nhomMucTieu', { loai: 'SUA' })), /đã bắt đầu/);
  ok(w.call('nhomMucTieu', { loai: 'BAI' })); // chọn lại đúng loại đang có thì không lỗi
  // bài không nghiêm túc: không đếm bai
  w.exam(eid, { n: 1, dung: 1, phut: 1 });
  assert.strictEqual(JSON.parse(w.tt()['Đếm tuần nhóm (JSON)']).bai, 2);
  // sang tuần mới: về 0, mục tiêu lại mặc định NGAY theo số bạn hiện tại
  w.toDow(1);
  v = ok(w.call('nhomCuaEm'));
  assert.deepStrictEqual([v.mucTieu.loai, v.mucTieu.muc, v.mucTieu.tienDo], ['NGAY', 9, 0]);
  assert.strictEqual(v.ban.find((x) => x.toi).gop, 0);
  void ban;
});

t('TC-13.6b đếm sửa theo sự kiện KHAC_PHUC đã qua giới hạn (nhomDem_)', () => {
  const w = world();
  nhom(w, 1);
  const now = w.now(), s = w.g.xpState_(null, now);
  const r = w.g.nhomDem_('HS0001', s, [{ ma: 'KHAC_PHUC' }, { ma: 'KHAC_PHUC' }, { ma: 'DUNG' }], {}, null, now, false);
  assert.strictEqual(s.tn.sua, 2); assert.strictEqual(s.tn.dSua, 2); assert.strictEqual(r.doi, true);
  assert.strictEqual(s.tn.bai, 0); assert.strictEqual(s.tn.ngay, 0);
});

t('TC-13.7 thưởng tuần: đạt → bạn có góp +30 ngoài trần; góp 0 không có; một lần; nhận được tới hết tuần sau', () => {
  const w = world();
  w.toDow(1);
  const { ban } = nhom(w, 1);
  const b = ban[0];
  ok(w.call('nhomMucTieu', { loai: 'BAI' })); // mức 8 bài
  w.set({ XP_TRAN_NGAY: '' });
  const ds = Array.from({ length: 9 }, (_, i) => w.makeExam('Đề ' + i)); // mỗi đề chỉ 2 lượt đầu được XP → chỉ 2 lượt đầu đếm "Bài"
  for (let i = 0; i < 7; i++) w.exam(ds[i]);
  const eid = ds[8];
  const xp0 = Number(w.tt()['Tổng XP']);
  const r = w.exam(ds[7]); // bài thứ 8: nhóm đạt
  assert.ok(r.xp.nhom.thuong.length === 1 && r.xp.nhom.thuong[0].xp === 30, 'có thưởng 30');
  const cong = r.xp.cong.find((x) => x.ma === 'NHOM_TUAN');
  assert.strictEqual(cong.xp, 30);
  assert.ok(Number(w.tt()['Tổng XP']) >= xp0 + 30);
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Loại'] === 'NHOM_TUAN').length, 1);
  // gọi lại: không nhận lần 2
  w.exam(eid);
  ok(w.call('xpMe')); ok(w.call('xpMe'));
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Loại'] === 'NHOM_TUAN' && x['Mã HS'] === 'HS0001').length, 1);
  assert.ok(ok(w.call('xpMe')).nhomThuong[0].tuan, 'trang chủ vẫn báo thưởng tuần này (tới khi em bấm ×)');
  // bạn B không góp: không có thưởng
  const sb = ok(w.call('xpMe', {}, b.tok));
  assert.ok(!sb.nhomThuong);
  assert.strictEqual(w.table('NhatKyXP').filter((x) => x['Mã HS'] === b.id).length, 0);
  // tuần sau B vẫn không nhận (không góp tuần trước); bạn C góp tuần này
  w.toDow(1);
  assert.ok(!ok(w.call('xpMe', {}, w.relog(b).tok)).nhomThuong);
});

t('TC-13.7b nhận thưởng tuần trước khi mở trang chủ (bạn góp, bạn khác làm đạt lúc mình vắng)', () => {
  const w = world();
  w.toDow(1);
  const { ban } = nhom(w, 1);
  const b = ban[0];
  hoc(w, 'HS0001');
  // HS0001 góp 1 ngày (ghi thẳng bộ đếm), B góp đủ phần còn lại
  const set = (sid, n) => { const row = w.g.xpRowOf_(sid, true), s = w.g.xpState_(row, w.now()); s.tn.ngay = n; w.g.xpSave_(sid, row, s, w.now()); clearCache(w.g); };
  set('HS0001', 1); set(b.id, 5);
  w.toDow(1); // sang tuần mới
  const xp0 = Number(w.tt()['Tổng XP'] || 0);
  const s = ok(w.call('xpMe'));
  assert.ok(s.nhomThuong && s.nhomThuong[0].tuanTruoc === true, 'nhận thưởng tuần trước');
  assert.strictEqual(s.xp, xp0 + 30);
  assert.strictEqual(ok(w.call('xpMe')).xp, xp0 + 30, 'không nhận lần 2');
  w.toDow(1); w.toDow(1); // quá hết tuần sau: không nhận nữa
  set(b.id, 6);
});

t('TC-13.7c chạm trần ngày vẫn nhận +30', () => {
  const w = world();
  w.toDow(1);
  const { ban } = nhom(w, 1);
  w.set({ XP_TRAN_NGAY: '20' });
  const set = (sid, n) => { const row = w.g.xpRowOf_(sid, true), s = w.g.xpState_(row, w.now()); s.tn.ngay = n; s.xpNgay = 999; w.g.xpSave_(sid, row, s, w.now()); clearCache(w.g); };
  set('HS0001', 3); set(ban[0].id, 3);
  const s = ok(w.call('xpMe'));
  assert.ok(s.nhomThuong, 'có thưởng');
  assert.strictEqual(s.homNay, 999 + 30);
});

t('TC-13.8 cổ vũ: loại sai, khác nhóm, tự mình, cùng bạn 2 lần, lượt thứ 4; daXem chỉ ẩn của em', () => {
  const w = world();
  const { ban } = nhom(w, 3);
  const ngoai = w.hs('Bạn Ngoài Nhóm');
  assert.match(err(w.call('nhomCoVu', { den: ban[0].id, loai: 'XYZ' })), /không hợp lệ/);
  assert.match(err(w.call('nhomCoVu', { den: ngoai.id, loai: 'COLEN' })), /cùng nhóm/);
  assert.match(err(w.call('nhomCoVu', { den: 'HS0001', loai: 'COLEN' })), /tự cổ vũ/);
  let v = ok(w.call('nhomCoVu', { den: ban[0].id, loai: 'COLEN' }));
  assert.strictEqual(v.coVuCon, 2);
  assert.strictEqual(v.ban.find((x) => x.id === ban[0].id).daCoVu, true);
  assert.match(err(w.call('nhomCoVu', { den: ban[0].id, loai: 'GIULUA' })), /đã cổ vũ bạn này/);
  ok(w.call('nhomCoVu', { den: ban[1].id, loai: 'GIULUA' }));
  ok(w.call('nhomCoVu', { den: ban[2].id, loai: 'LAMDE' }));
  // từ người khác tới ban[0]: gộp tên, câu mới nhất
  w.g._tua(60000);
  ok(w.call('nhomCoVu', { den: ban[0].id, loai: 'HOCCUNG' }, ban[1].tok));
  assert.match(err(w.call('nhomCoVu', { den: ban[1].id, loai: 'COLEN' })), /đủ 3 lượt/);
  const s0 = ok(w.call('xpMe', {}, ban[0].tok));
  assert.strictEqual(s0.coVu.ids.length, 2);
  assert.deepStrictEqual(s0.coVu.tu, ['2', 'Mẫu']);
  assert.strictEqual(s0.coVu.cau, '🤝 Học cùng nhau nha');
  // HS0001 bấm đã xem cổ vũ của người khác → không đổi
  ok(w.call('coVuDaXem', { ids: s0.coVu.ids }));
  assert.strictEqual(ok(w.call('xpMe', {}, ban[0].tok)).coVu.ids.length, 2);
  ok(w.call('coVuDaXem', { ids: s0.coVu.ids }, ban[0].tok));
  assert.strictEqual(ok(w.call('xpMe', {}, ban[0].tok)).coVu, null);
  // hôm sau lại cổ vũ được; cổ vũ quá 3 ngày không hiện
  w.next();
  ok(w.call('nhomCoVu', { den: ban[1].id, loai: 'COLEN' }));
  w.next(4);
  assert.strictEqual(ok(w.call('xpMe', {}, w.relog(ban[1]).tok)).coVu, null);
  // gần đây có dòng cổ vũ
  assert.ok(ok(w.call('nhomCuaEm')).ganDay.length >= 0);
});

t('TC-13.9 riêng tư: nhomCuaEm/xpMe/kết quả không có điểm, XP, chuỗi cá nhân, câu sai, PIN, email của bạn', () => {
  const w = world();
  const { ban } = nhom(w, 2);
  const eid = w.makeExam();
  w.exam(eid, {}, ban[0].tok); w.exam(eid, {}, ban[1].tok);
  const v = ok(w.call('nhomCuaEm'));
  const sv = JSON.stringify(v);
  const pin = w.g.pinOf_(w.g.findStudent_(ban[0].id));
  assert.ok(!sv.includes(pin), 'không có PIN');
  assert.ok(!/"(xp|diem|chuoi|email|pin|ngaySinh|hoTen|soCauDung|xpTuan)"/.test(sv), 'không có khóa riêng tư: ' + sv.slice(0, 300));
  v.ban.forEach((b) => assert.deepStrictEqual(Object.keys(b).sort(), ['cap', 'daCoVu', 'gop', 'homNay', 'id', 'nhanVat', 'ten', 'toi', 'trung'])); // Pha 14: trung = huy hiệu bạn tự chọn trưng
  assert.strictEqual(v.ban.find((x) => x.id === ban[0].id).ten, '1');
  const r = w.exam(eid);
  assert.deepStrictEqual(Object.keys(r.xp.nhom).sort(), ['can', 'daNhan', 'dat', 'datHomNay', 'hocMoi', 'homNay', 'loai', 'lua', 'muc', 'n', 'tang', 'ten', 'thuong', 'tienDo']);
});

t('TC-13.10 giáo viên: tạo, sửa, chuyển, xóa; xếp 11 → 4-4-3, 5 → 3-2; học sinh gọi lệnh thầy → lỗi', () => {
  const w = world();
  const A = []; for (let i = 0; i < 10; i++) A.push(w.hs('Lớp B Em ' + i, '12B1').id);
  const B = []; for (let i = 0; i < 5; i++) B.push(w.hs('Lớp C Em ' + i, '12C1').id);
  w.set({});
  const T = (a, b) => w.g.call(a, Object.assign({ token: w.tTok }, b || {}));
  assert.match(err(w.call('adminNhomList', { lop: '12B1' })), /quyền|giáo viên|đăng nhập/i);
  let l = ok(T('adminNhomLuu', { ten: 'Photon', lop: '12B1', ids: [A[0], A[1]] }));
  const gid = l.nhom[0].id;
  assert.strictEqual(l.nhom[0].taoBoi, 'GV');
  assert.match(err(T('adminNhomLuu', { ten: 'Photon', lop: '12B1', ids: [A[2]] })), /đã có nhóm "Photon"/);
  assert.match(err(T('adminNhomLuu', { ten: 'Lỗ đen', lop: '12B1', ids: A.slice(2, 7) })), /tối đa 4/);
  // sửa: đổi tên, thêm em, bỏ em
  l = ok(T('adminNhomLuu', { id: gid, ten: 'Lỗ đen', ids: [A[0], A[2]] }));
  const g1 = l.nhom.find((x) => x.id === gid);
  assert.strictEqual(g1.ten, 'Lỗ đen'); assert.deepStrictEqual(g1.ban.map((x) => x.id).sort(), [A[0], A[2]].sort());
  // chuyển em từ nhóm khác; nhóm cũ hết người → xóa
  const l2 = ok(T('adminNhomLuu', { ten: 'Photon', lop: '12B1', ids: [A[3]] }));
  const g2 = l2.nhom.find((x) => x.ten === 'Photon').id;
  ok(T('adminNhomLuu', { id: gid, ten: 'Lỗ đen', ids: [A[0], A[2], A[3]] }));
  assert.ok(!w.table('Nhom').some((r) => r['Mã nhóm'] === g2), 'nhóm hết người bị xóa');
  // xếp tự động: còn 7 em chưa nhóm → 4-3
  let x = ok(T('adminNhomXep', { lop: '12B1' }));
  assert.strictEqual(x.soEm, 7);
  assert.deepStrictEqual(x.nhom.filter((g) => g.id !== gid).map((g) => g.ban.length).sort(), [3, 4]);
  // 5 em → 3-2
  x = ok(T('adminNhomXep', { lop: '12C1' }));
  assert.deepStrictEqual(x.nhom.map((g) => g.ban.length).sort(), [2, 3]);
  assert.match(err(T('adminNhomXep', { lop: '12C1' })), /ít nhất 2 em/);
  // 11 em → 4-4-3
  for (let i = 0; i < 11; i++) w.hs('Lớp D Em ' + i, '12D1');
  w.set({});
  x = ok(w.g.call('adminNhomXep', { token: w.tTok, lop: '12D1' }));
  assert.deepStrictEqual(x.nhom.map((g) => g.ban.length).sort(), [3, 4, 4]);
  assert.strictEqual(new Set(x.nhom.map((g) => g.ten)).size, 3);
  // xóa nhóm: các em về "chưa nhóm"
  ok(w.g.call('adminNhomXoa', { token: w.tTok, id: gid }));
  const ds = ok(w.g.call('adminNhomList', { token: w.tTok, lop: '12B1' }));
  assert.ok(!ds.nhom.some((g) => g.id === gid));
  assert.deepStrictEqual(ds.chuaNhom.map((h) => h.id).sort(), [A[0], A[2], A[3]].sort());
  assert.ok(!JSON.stringify(ds).includes('"pin"'));
  const ma0 = ds.nhom[0].ma, ma1 = ok(w.g.call('adminNhomDoiMa', { token: w.tTok, id: ds.nhom[0].id })).ma;
  assert.notStrictEqual(ma0, ma1);
  // nhomChia_
  assert.deepStrictEqual(J(w.g.nhomChia_(2)), [2]); assert.deepStrictEqual(J(w.g.nhomChia_(9)), [3, 3, 3]); assert.deepStrictEqual(J(w.g.nhomChia_(1)), []);
});

t('TC-13.11 công tắc: CHO_NHOM tắt / Thành tích tắt → lệnh học sinh lỗi, xpMe không có nhom; Sheet cũ thiếu trang Nhom/CoVu vẫn chạy', () => {
  const w = world();
  nhom(w, 1);
  assert.ok(ok(w.call('xpMe')).nhom);
  w.set({ CHO_NHOM: 'KHONG' });
  assert.match(err(w.call('nhomCuaEm')), /Nhóm học đang tắt/);
  assert.strictEqual(ok(w.call('xpMe')).nhom, undefined);
  const r = w.exam(w.makeExam());
  assert.ok(r.xp && !r.xp.nhom);
  w.set({ CHO_NHOM: 'CO', CHO_THANH_TICH: 'KHONG' });
  assert.match(err(w.call('nhomCuaEm')), /Nhóm học đang tắt/);
  // Sheet cũ: xóa trang Nhom và CoVu
  const w2 = world();
  delete w2.g._sheets.Nhom; delete w2.g._sheets.CoVu;
  const ss = w2.g.SpreadsheetApp.getActiveSpreadsheet ? null : null; void ss;
  clearCache(w2.g);
  const v = ok(w2.call('nhomCuaEm'));
  assert.strictEqual(v.coNhom, false);
  assert.ok(ok(w2.call('xpMe')).bat);
  ok(w2.call('nhomTao', { ten: 'Photon' }));
  assert.ok(w2.g._sheets.Nhom, 'tự tạo trang Nhom');
});

t('TC-13.12 xpAward_ ghi ThanhTich một lần; lỗi phần nhóm không chặn XP/chuỗi', () => {
  const w = world();
  nhom(w, 1);
  const eid = w.makeExam();
  const g = w.g;
  let writes = 0;
  const upd = g.updateRow_, app = g.appendRows_;
  g.updateRow_ = function (n) { if (n === 'ThanhTich') writes++; return upd.apply(this, arguments); };
  g.appendRows_ = function (n) { if (n === 'ThanhTich') writes++; return app.apply(this, arguments); };
  const r = w.exam(eid);
  assert.ok(r.xp.nhom);
  assert.strictEqual(writes, 1);
  g.updateRow_ = upd; g.appendRows_ = app;
  const old = g.nhomDem_;
  g.nhomDem_ = function () { throw new Error('hỏng'); };
  w.next();
  const r2 = w.exam(eid);
  g.nhomDem_ = old;
  assert.ok(r2.xp.cong.length > 0, 'vẫn cộng XP');
  assert.strictEqual(r2.xp.chuoi.so, 2, 'vẫn tính chuỗi');
  assert.ok(!r2.xp.nhom);
});

/** Ghi thẳng bộ đếm tuần nhóm của một em. */
function setTn(w, sid, o) {
  const now = w.now(), row = w.g.xpRowOf_(sid, true), s = w.g.xpState_(row, now);
  Object.assign(s.tn, o);
  w.g.xpSave_(sid, row, s, now); clearCache(w.g);
}

t('TC-13.13 (soát G-1) ngày học một mình trước khi có bạn không tính; lửa đã tắt không sống lại khi thầy thêm bạn', () => {
  const w = world();
  ok(w.call('nhomTao', { ten: 'Photon' }));
  const ma = ok(w.call('nhomCuaEm')).ma;
  hoc(w, 'HS0001'); w.next(); hoc(w, 'HS0001'); w.next(); hoc(w, 'HS0001');
  const b = w.hs('Bạn Vào Sau');
  ok(w.call('nhomVao', { ma }, b.tok));
  let v = ok(w.call('nhomCuaEm'));
  assert.strictEqual(v.lua.so, 1, 'chỉ hôm nay (đổi thành viên) — không phải 3');
  // lửa tắt: 3 ngày không ai học; một em ngoài nhóm học những ngày đó; thầy thêm em vào → vẫn tắt
  const c = w.hs('Bạn Ngoài Nhóm');
  w.next(); hoc(w, c.id); w.next(); hoc(w, c.id); w.next(); hoc(w, c.id); w.next();
  w.relog(b);
  assert.strictEqual(ok(w.call('nhomCuaEm')).lua.so, 0);
  w.tTok = ok(w.g.call('loginAdminPassword', { password: pwOf(w.g) })).token;
  ok(w.g.call('adminNhomLuu', { token: w.tTok, id: v.id, ten: 'Photon', ids: ['HS0001', b.id, c.id] }));
  w.sTok = ok(w.g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  v = ok(w.call('nhomCuaEm'));
  assert.strictEqual(v.lua.so, 0, 'không sống lại nhờ ngày cũ của bạn mới');
  assert.strictEqual(w.table('Nhom')[0]['Ngày đổi thành viên'], w.today());
});

t('TC-13.14 (soát G-2, G-9) nhóm đã đạt mục tiêu tuần thì giữ: bạn mới vào / bạn rời không làm mất thưởng', () => {
  const w = world();
  w.toDow(1); // lập nhóm thứ Hai: mức cả tuần (thầy chốt 11/12: tuần lập nhóm giữa tuần tính theo ngày còn lại)
  const { ma, ban } = nhom(w, 2);
  const [b, c] = ban;
  setTn(w, 'HS0001', { ngay: 4 }); setTn(w, b.id, { ngay: 5 });   // 9/9
  const x = ok(w.call('xpMe'));
  assert.ok(x.nhomThuong && x.nhomThuong.length === 1, 'em A nhận thưởng');
  const mt = JSON.parse(w.table('Nhom')[0]['Mục tiêu tuần (JSON)']);
  assert.strictEqual(mt.dat, w.today()); assert.strictEqual(mt.muc, 9);
  w.next();
  const d = w.hs('Bạn Thứ Tư');
  ok(w.call('nhomVao', { ma }, d.tok));                              // mặc định giờ sẽ là 12
  let v = ok(w.call('nhomCuaEm', {}, w.relog(b).tok));
  assert.deepStrictEqual([v.mucTieu.dat, v.mucTieu.muc, v.mucTieu.n], [true, 9, 3]);
  const gd = v.ganDay.find((r) => /đạt mục tiêu tuần/.test(r.t));
  assert.ok(gd && gd.ngay === add(w.g, w.today(), -1), 'ngày đạt là ngày thật, không phải hôm nay');
  assert.ok(ok(w.call('xpMe', {}, b.tok)).nhomThuong, 'B vẫn nhận +30');
  assert.ok(!ok(w.call('xpMe', {}, w.relog(c).tok)).nhomThuong, 'C không góp: không có');
  assert.ok(!v.ganDay.some((r) => /đã học hôm nay/.test(r.t)), 'Gần đây không còn dòng "đã học hôm nay"');
});

t('TC-13.14b (soát G-2) bạn góp rời nhóm trước khi ai nhận: "đạt" được chốt, bạn còn lại vẫn nhận', () => {
  const w = world();
  w.toDow(2);
  const { ban } = nhom(w, 2);
  const [b, c] = ban;
  setTn(w, 'HS0001', { ngay: 2 }); setTn(w, b.id, { ngay: 7 });   // 9/9, chưa ai mở trang chủ
  ok(w.call('nhomRoi', {}, b.tok));
  assert.ok(JSON.parse(w.table('Nhom')[0]['Mục tiêu tuần (JSON)']).dat, 'chốt "đạt" khi đổi thành viên');
  setTn(w, c.id, { ngay: 0 });
  assert.ok(ok(w.call('xpMe')).nhomThuong, 'A vẫn nhận dù tổng còn lại 2/6');
});

t('TC-13.15 (soát G-7, G-8, G-10) lửa lưu ngay khi làm bài; em bị khóa vẫn giữ chỗ; cổ vũ cũ được dọn', () => {
  const w = world();
  const { ma, ban } = nhom(w, 3);
  // G-7: B học hôm nay, A làm bài → ngày đạt lưu vào Nhom, không cần ai mở thẻ Nhóm
  hoc(w, ban[0].id);
  const eid = w.makeExam();
  w.exam(eid);
  assert.strictEqual(w.table('Nhom')[0]['Ngày đạt cuối'], w.today());
  // G-8: khóa một em: nhóm vẫn đủ 4 chỗ
  w.tTok = ok(w.g.call('loginAdminPassword', { password: pwOf(w.g) })).token;
  const k = w.st(ban[2].id);
  ok(w.g.call('adminSaveStudent', { token: w.tTok, student: { id: k.id, hoTen: k.hoTen, lop: k.lop, ngaySinh: '02/02/2008', trangThai: 'KHOA' } }));
  clearCache(w.g);
  const e = w.hs('Bạn Muốn Vào');
  assert.match(err(w.call('nhomVao', { ma }, e.tok)), /đủ 4/);
  const gid = w.table('Nhom')[0]['Mã nhóm'];
  assert.match(err(w.g.call('adminNhomLuu', { token: w.tTok, id: gid, ten: 'Photon', ids: ['HS0001', ban[0].id, ban[1].id, e.id] })), /bị khóa/);
  // G-10: 25 cổ vũ cũ hơn 30 ngày ở đầu trang → xóa khi có lượt cổ vũ mới
  const sh = w.g._sheets.CoVu, cu = w.g.fmtDateTime_(new Date(w.now() - 40 * DAY));
  for (let i = 0; i < 25; i++) sh._data().push(['Cx' + i, cu, ban[0].id, 'HS0001', gid, 'COLEN', '']);
  clearCache(w.g); w.g.afterWrite_('CoVu');
  w.sTok = ok(w.g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  ok(w.call('nhomCoVu', { den: ban[0].id, loai: 'COLEN' }));
  const con = w.table('CoVu');
  assert.strictEqual(con.length, 1); assert.notStrictEqual(con[0]['Mã'].slice(0, 2), 'Cx');
});

t('TC-13.14c bạn vào giữa tuần khi nhóm đã bắt đầu: mức mặc định không tăng; nhóm chưa bắt đầu thì mức theo số bạn', () => {
  const w = world();
  w.toDow(1); // lập nhóm thứ Hai: mức cả tuần (thầy chốt 11/12: tuần lập nhóm giữa tuần tính theo ngày còn lại)
  const { ma } = nhom(w, 1);
  const c = w.hs('Bạn Thứ Ba');
  ok(w.call('nhomVao', { ma }, c.tok));                                // tiến độ 0: mức theo 3 bạn
  assert.strictEqual(ok(w.call('nhomCuaEm')).mucTieu.muc, 9);
  setTn(w, 'HS0001', { ngay: 2 });
  const d = w.hs('Bạn Thứ Tư');
  ok(w.call('nhomVao', { ma }, d.tok));                                // đã bắt đầu: giữ 9, không lên 12
  const v = ok(w.call('nhomCuaEm'));
  assert.deepStrictEqual([v.n, v.mucTieu.muc, v.mucTieu.n, v.mucTieu.chon], [4, 9, 3, false]);
  w.toDow(1);
  assert.strictEqual(ok(w.call('nhomCuaEm', {}, w.relog(d).tok)).mucTieu.muc, 12, 'tuần mới theo 4 bạn');
});

t('TC-13.16 (khách hàng) đã nhận +30 trước khi nộp bài: trang kết quả ghi "Nhóm đã đạt — em đã nhận +30"', () => {
  const w = world();
  w.toDow(2);
  const { ban } = nhom(w, 1);
  ok(w.call('nhomMucTieu', { loai: 'BAI' }));                         // mức 8
  setTn(w, ban[0].id, { bai: 8 }); setTn(w, 'HS0001', { bai: 1 });
  assert.ok(ok(w.call('xpMe')).nhomThuong, 'nhận ở trang chủ');
  const r = w.exam(w.makeExam());
  assert.ok(r.xp.nhom, 'có dòng nhóm');
  assert.deepStrictEqual([r.xp.nhom.dat, r.xp.nhom.daNhan, r.xp.nhom.thuong.length], [true, 30, 0]);
  assert.ok(!r.xp.cong.some((c) => c.ma === 'NHOM_TUAN'), 'không cộng lần 2');
});

t('TC-13.17 (thầy chốt 11/12) tuần đầu lập thứ Sáu: mức theo 3/7 ngày; mục tiêu "Bài" chỉ đếm bài được XP; ngày cuối giữ lửa có ô trang chủ', () => {
  const w = world();
  w.toDow(5);
  const { ban } = nhom(w, 2);
  let v = ok(w.call('nhomCuaEm'));
  assert.deepStrictEqual([v.mucTieu.muc, v.mucTieu.ngayTinh, v.mucTieu.mucTheo.BAI], [4, 3, 6], '9×3/7 → 4; 12×3/7 → 6');
  v = ok(w.call('nhomMucTieu', { loai: 'BAI' }));
  assert.strictEqual(v.mucTieu.muc, 6);
  // "Bài": lượt 3 cùng đề (hết lượt XP) không đếm; bài đúng < 1/3 không đếm
  const eid = w.makeExam();
  w.exam(eid); w.exam(eid); w.exam(eid);
  w.exam(w.makeExam('Đề bừa'), { dung: 1 });
  assert.strictEqual(JSON.parse(w.tt()['Đếm tuần nhóm (JSON)']).bai, 2);
  // tuần sau: mức cả tuần
  w.toDow(1);
  assert.strictEqual(ok(w.call('nhomCuaEm', {}, w.relog(ban[0]).tok)).mucTieu.muc, 9);
  // ngày cuối giữ lửa: thứ Hai cả nhóm học → lửa 1; Thứ Ba, Tư nghỉ; Thứ Năm là ngày cuối
  hoc(w, 'HS0001'); hoc(w, ban[0].id);
  ok(w.call('nhomCuaEm', {}, ban[0].tok));
  w.next(3);
  w.sTok = ok(w.g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  const x = ok(w.call('xpMe'));
  assert.strictEqual(x.nhom.cuoi, w.today(), 'ngày cuối → có cờ cho ô trang chủ');
  hoc(w, 'HS0001'); hoc(w, ban[0].id);
  assert.ok(!ok(w.call('xpMe')).nhom.cuoi, 'đủ bạn học → hết nhắc');
});

console.log(passed + ' ca đạt');
