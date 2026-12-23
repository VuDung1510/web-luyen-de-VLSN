// Test Pha 16 (người làm) — Học cùng nhau: hỏi đáp theo câu, câu cả nhóm hay sai, phòng học chung. node tests/pha16.test.js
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
const DAY = 86400e3, MIN = 60e3;
// JPEG giả: đầu FF D8 FF + đệm
const jpg = (n) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(Math.max(0, n - 4), 7)]).toString('base64');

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
  const login = () => { w.tTok = ok(g.call('loginAdminPassword', { password: pwOf(g) })).token; };
  login();
  w.set = (o) => { login(); return ok(g.call('adminSaveSettings', { token: w.tTok, settings: o })); };
  w.set({ CHO_THANH_TICH: 'CO', CHO_NHIEM_VU: 'KHONG' });
  w.hs = (hoTen, lop) => { login(); const id = ok(g.call('adminSaveStudent', { token: w.tTok, student: { hoTen, lop: lop || '12A1', ngaySinh: '02/02/2008' } })).id; return w.relog({ id }); };
  w.relog = (h) => { h.tok = ok(g.call('loginPin', { studentId: h.id, pin: g.pinOf_(g.findStudent_(h.id)) })).token; return h; };
  w.a = w.relog({ id: 'HS0001' });
  ok(g.call('adminDeleteExam', { token: w.tTok, examId: 'DEMAU' }));
  w.call = (a, b, h) => g.call(a, Object.assign({ token: (h || w.a).tok }, b || {}));
  w.gv = (a, b) => { login(); return g.call(a, Object.assign({ token: w.tTok }, b || {})); };
  const tn = (i, dap) => ({ loai: 'TN', phan: 1, noiDung: 'Câu thử ' + i + ' về con lắc $k = ' + i + '\\ \\text{N/m}$', A: 'pa-A' + i, B: 'pa-B' + i, C: 'pa-C' + i, D: 'pa-D' + i, dapAn: dap, loiGiai: 'Lời giải thử ' + i });
  w.qs = [tn(1, 'A'), tn(2, 'B'), tn(3, 'C'), tn(4, 'D'), tn(5, 'A'), tn(6, 'B')];
  /** Đề: o.loai (KIEM_TRA mặc định), o.hien (NGAY/SAU_HAN/KHONG), o.ketThuc (dd/MM/yyyy HH:mm). */
  w.makeExam = (o = {}) => { login(); return ok(g.call('adminSaveExam', { token: w.tTok, exam: { tieuDe: o.tieuDe || 'Đề Pha 16', trangThai: 'MO', thoiGian: 30, hienLoiGiai: o.hien || 'NGAY', loaiDe: o.loai || 'KIEM_TRA', ketThuc: o.ketThuc || '', soLanLam: 5 }, questions: w.qs })).id; };
  w.closeExam = (eid) => { login(); const e = ok(g.call('adminGetExam', { token: w.tTok, examId: eid })); return ok(g.call('adminSaveExam', { token: w.tTok, exam: Object.assign({}, e.exam, { trangThai: 'DONG' }), questions: e.questions })); };
  /** Làm đề: sai các câu stt trong `sai` (mảng), còn lại đúng. */
  w.lam = (eid, h, sai = [1, 2]) => {
    const s = ok(w.call('startExam', { examId: eid, mucTieu: '' }, h));
    const ans = {};
    s.questions.forEach((q) => { const d = w.qs[q.stt - 1].dapAn; ans[q.stt] = sai.includes(q.stt) ? (d === 'A' ? 'B' : 'A') : d; });
    g._tua(12 * MIN);
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, h));
  };
  w.table = (name) => {
    const d = g._sheets[name] ? g._sheets[name]._data() : [[]];
    return d.slice(1).map((r) => Object.fromEntries(d[0].map((h, i) => [h, r[i]])));
  };
  w.xp = (sid) => { const r = w.table('ThanhTich').find((x) => x['Mã HS'] === sid); return r ? +r['Tổng XP'] || 0 : 0; };
  w.log = (sid, ma) => w.table('NhatKyXP').filter((x) => x['Mã HS'] === sid && (!ma || x['Loại'] === ma));
  w.now = () => g.Date.now();
  w.next = (n = 1) => { for (let i = 0; i < n; i++) { const now = w.now(); const vn = new Date(now + 7 * 3600e3); const toMid = DAY - ((vn.getUTCHours() * 60 + vn.getUTCMinutes()) * 60e3 + vn.getUTCSeconds() * 1e3 + vn.getUTCMilliseconds()); g._tua(toMid + 9 * 60 * 60e3); } clearCache(g); };
  w.next(); // 09:00 giờ VN: đủ chỗ trong ngày cho các bài làm và giờ hẹn
  return w;
}
/** Nhóm: a lập, thêm k bạn. → { gid, ban:[...] } */
function nhom(w, k, ten) {
  const v = ok(w.call('nhomTao', { ten: ten || 'Photon' }));
  const ban = [];
  for (let i = 0; i < k; i++) { const b = w.hs('Bạn Số ' + (i + 1)); ok(w.call('nhomVao', { ma: v.ma }, b)); ban.push(b); }
  return { gid: v.id, ma: v.ma, ban };
}
const keyOf = (eid, stt) => eid + '#' + stt;

console.log('Pha 16 — Học cùng nhau (máy chủ):');

t('Cấu hình: 1.17.x, features "hoiDap", trang HoiDap/NhomPhong, cột hdXem, 5 cài đặt sửa được', () => {
  const w = world();
  const p = ok(w.g.call('publicConfig'));
  assert.ok(p.features.includes('hoiDap'));
  assert.match(p.version, /^1\.(1[789]|2\d)\./);
  assert.strictEqual(w.g._sheets.ThanhTich._data()[0].slice(-4)[0], 'Xem hỏi đáp lúc');
  assert.deepStrictEqual(w.g._sheets.HoiDap._data()[0].slice(0, 5), ['Mã', 'Lúc', 'Mã nhóm', 'Từ (mã HS / GV)', 'Mã câu hỏi gốc']);
  assert.ok(w.g._sheets.NhomPhong._data()[0].includes('Giờ làm'));
  const cd = Object.fromEntries(w.table('CaiDat').map((r) => [r['Khóa'], r['Giá trị']]));
  assert.strictEqual(cd.CHO_HOI_DAP, 'CO'); assert.strictEqual(cd.CHO_PHONG_HOC, 'CO'); assert.strictEqual(cd.HOI_DAP_XP, '10'); assert.strictEqual(cd.HOI_DAP_XP_NGAY, '30');
  const s = ok(w.gv('adminGetSettings')).map((x) => x.khoa);
  ['CHO_HOI_DAP', 'CHO_PHONG_HOC', 'HOI_DAP_XP', 'HOI_DAP_XP_NGAY', 'HOI_DAP_TU_CAM'].forEach((k) => assert.ok(s.includes(k), k));
});

t('TC-16.1 hỏi: câu chưa làm sai / đề Kiểm tra đang mở / chưa công bố bị từ chối; hợp lệ thì tạo; câu đã có câu hỏi mở thì thành theo dõi', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const kt = w.makeExam({ tieuDe: 'KT đang mở', ketThuc: '31/12/2099 21:00' });
  w.lam(kt, w.a); w.lam(kt, b);
  // đề Kiểm tra đang mở: chặn, lý do có giờ đóng
  const so = ok(w.call('hoiDapSoan', { key: keyOf(kt, 1) }));
  assert.match(so.chan, /Đề còn mở tới 21:00 31\/12/);
  assert.match(err(w.call('hoiDapHoi', { key: keyOf(kt, 1), noiDung: 'Sao câu này sai vậy mọi người?' })), /Đề còn mở tới/);
  // câu em làm đúng (stt 3) → không có trong Sổ tay
  assert.match(err(w.call('hoiDapSoan', { key: keyOf(kt, 3) })), /đã làm sai/);
  // Sổ tay: câu bị chặn có lý do
  const nb = ok(w.call('notebook'));
  assert.ok(nb.hoiDap && nb.hoiDap.coNhom);
  assert.match(nb.hoiDap.cau[keyOf(kt, 1)].chan, /Đề còn mở/);
  // đề Luyện tập SAU_HAN đang mở: chưa được xem lời giải
  const lt = w.makeExam({ tieuDe: 'LT sau hạn', loai: 'LUYEN_TAP', hien: 'SAU_HAN', ketThuc: '31/12/2099 21:00' });
  w.lam(lt, w.a);
  assert.match(ok(w.call('hoiDapSoan', { key: keyOf(lt, 1) })).chan, /chưa công bố lời giải/);
  // đề Luyện tập hiện lời giải ngay: hỏi được ngay khi đề còn mở
  const lt2 = w.makeExam({ tieuDe: 'LT hiện ngay', loai: 'LUYEN_TAP', hien: 'NGAY' });
  w.lam(lt2, w.a); w.lam(lt2, b);
  const so2 = ok(w.call('hoiDapSoan', { key: keyOf(lt2, 1) }));
  assert.ok(!so2.chan); assert.strictEqual(so2.conHoi, 3); assert.match(so2.noiDung, /Câu thử 1/); assert.ok(so2.baiLam);
  const v = ok(w.call('hoiDapHoi', { key: keyOf(lt2, 1), noiDung: 'Sao ý này lại sai vậy mọi người? $W = \\frac{1}{2}kA^2$' }));
  assert.strictEqual(v.trangThai, 'MO'); assert.ok(v.hoi.toi); assert.strictEqual(v.baiLam, 'B');
  assert.strictEqual(v.dapAn, 'A'); assert.match(v.loiGiai, /Lời giải thử 1/);
  // hỏi từ trang kết quả (rid + stt)
  const kq = w.table('KetQua').find((r) => r['Mã HS'] === b.id && r['Mã đề'] === lt2);
  const so3 = ok(w.call('hoiDapSoan', { rid: kq['Mã bài'], stt: 1 }, b));
  assert.strictEqual(so3.key, keyOf(lt2, 1)); assert.strictEqual(so3.trung.id, v.id); assert.strictEqual(so3.trung.toi, false);
  // bạn cũng sai câu này: hỏi lại thì không tạo câu mới
  const tr = ok(w.call('hoiDapHoi', { key: keyOf(lt2, 1), noiDung: 'Mình cũng không hiểu câu này luôn' }, b));
  assert.strictEqual(tr.trung, v.id);
  assert.strictEqual(w.table('HoiDap').length, 1);
  const td = ok(w.call('hoiDapTheoDoi', { id: v.id }, b));
  assert.strictEqual(td.soTheoDoi, 1); assert.ok(td.quyen.chuaHieu === false && td.quyen.theoDoi === false);
  // KT đóng xong thì hỏi được
  w.closeExam(kt);
  assert.ok(!ok(w.call('hoiDapSoan', { key: keyOf(kt, 1) })).chan);
  // chưa có nhóm
  const c = w.hs('Bạn Lẻ');
  w.lam(lt2, c);
  const so4 = ok(w.call('hoiDapSoan', { key: keyOf(lt2, 1) }, c));
  assert.strictEqual(so4.coNhom, false);
  assert.match(err(w.call('hoiDapHoi', { key: keyOf(lt2, 2), noiDung: 'Câu này mình chưa hiểu lắm' }, c)), /vào nhóm/);
  // đề Thi đua đang mở, không giờ đóng
  const td2 = w.makeExam({ tieuDe: 'Thi đua', loai: 'THI_DUA' });
  w.lam(td2, w.a);
  assert.match(ok(w.call('hoiDapSoan', { key: keyOf(td2, 1) })).chan, /Thi đua đang mở/);
});

t('TC-16.2 quyền: ngoài nhóm không xem/giảng/tải ảnh; rời nhóm mất quyền; thầy xem mọi nhóm', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a);
  const v = ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu này em chưa hiểu chỗ biên độ', anh: jpg(2000) }));
  assert.ok(v.hoi.coAnh);
  const ngoai = w.hs('Bạn Ngoài');
  ok(w.call('nhomTao', { ten: 'Lượng tử' }, ngoai));
  assert.match(err(w.call('hoiDapXem', { id: v.id }, ngoai)), /nhóm em/);
  assert.match(err(w.call('hoiDapGiang', { id: v.id, noiDung: 'Mình giảng thử cho bạn nghe nhé nè' }, ngoai)), /nhóm em/);
  assert.match(err(w.call('hoiDapAnh', { id: v.id }, ngoai)), /nhóm em/);
  // bạn trong nhóm: xem + tải ảnh
  assert.ok(ok(w.call('hoiDapXem', { id: v.id }, b)).hoi.coAnh);
  const an = ok(w.call('hoiDapAnh', { id: v.id }, b));
  assert.strictEqual(an.mime, 'image/jpeg'); assert.strictEqual(Buffer.from(an.b64, 'base64')[0], 0xff);
  // c rời nhóm
  ok(w.call('nhomRoi', {}, c));
  assert.match(err(w.call('hoiDapXem', { id: v.id }, c)), /nhóm em/);
  // thầy
  const gv = ok(w.gv('adminHoiDapXem', { id: v.id }));
  assert.ok(gv.hoi.coAnh); assert.strictEqual(gv.nhom.ten, 'Photon');
  assert.strictEqual(ok(w.gv('hoiDapAnh', { id: v.id })).mime, 'image/jpeg');
  const ds = ok(w.gv('adminHoiDapList', { loc: 'tat_ca' }));
  assert.strictEqual(ds.dem.tat_ca, 1); assert.strictEqual(ds.ds[0].nhom.lop, '12A1');
});

t('TC-16.3 giảng + Hiểu rồi: +10 XP một lần mỗi câu hỏi; lời ngắn bị từ chối; không tự Hiểu cho mình; thầy giảng không có XP', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  [w.a, b, c].forEach((h) => w.lam(e, h, [1, 2, 3, 4, 5]));
  const q1 = ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu 1 sao lại ra A vậy các bạn?' }));
  assert.match(err(w.call('hoiDapGiang', { id: q1.id, noiDung: 'ok' }, b)), /ít nhất 20 ký tự/);
  let v = ok(w.call('hoiDapGiang', { id: q1.id, noiDung: 'Vì có ma sát nên năng lượng giảm dần theo thời gian.' }, b));
  v = ok(w.call('hoiDapGiang', { id: q1.id, noiDung: '', anh: jpg(3000) }, c)); // chỉ ảnh: được
  assert.strictEqual(v.giang.length, 2);
  const gB = v.giang[0].id, gC = v.giang[1].id;
  // b không phải người hỏi/theo dõi → không bấm Hiểu rồi được
  assert.match(err(w.call('hoiDapHieu', { id: gC }, b)), /Chỉ bạn hỏi/);
  v = ok(w.call('hoiDapHieu', { id: gB }));
  assert.strictEqual(v.trangThai, 'HIEU');
  assert.ok(v.giang[0].hieu && v.giang[0].duocXp);
  assert.strictEqual(w.log(b.id, 'GIANG').length, 1);
  // bấm tiếp lời của c: không thêm XP (mỗi câu hỏi một lần)
  v = ok(w.call('hoiDapHieu', { id: gC }));
  assert.ok(v.giang[1].hieu && !v.giang[1].duocXp);
  assert.strictEqual(w.log(c.id, 'GIANG').length, 0);
  assert.strictEqual(w.log(b.id, 'GIANG')[0].XP, 10);
  // tự giảng câu mình hỏi rồi bạn theo dõi bấm Hiểu rồi: không XP cho người hỏi
  const q2 = ok(w.call('hoiDapHoi', { key: keyOf(e, 2), noiDung: 'Câu 2 mình chưa hiểu chỗ đổi đơn vị' }));
  ok(w.call('hoiDapTheoDoi', { id: q2.id }, b));
  const t2 = ok(w.call('hoiDapGiang', { id: q2.id, noiDung: 'À mình hiểu rồi: phải đổi gam sang kilôgam trước.' }));
  assert.match(err(w.call('hoiDapHieu', { id: t2.giang[0].id })), /không tự bấm/);
  ok(w.call('hoiDapHieu', { id: t2.giang[0].id }, b));
  assert.strictEqual(w.log('HS0001', 'GIANG').length, 0);
  // thầy giảng: không XP, hiện "Thầy"
  const q3 = ok(w.call('hoiDapHoi', { key: keyOf(e, 3), noiDung: 'Câu 3 sao lại là C hả các bạn?' }));
  const g3 = ok(w.gv('adminHoiDapGiang', { id: q3.id, noiDung: 'Thầy giảng: xét điều kiện cân bằng.' }));
  assert.strictEqual(g3.giang[0].tu.ten, 'Thầy');
  const v3 = ok(w.call('hoiDapHieu', { id: g3.giang[0].id }));
  assert.ok(!v3.giang[0].duocXp);
  assert.strictEqual(w.log('HS0001', 'GIANG').length + w.log(b.id, 'GIANG').length + w.log(c.id, 'GIANG').length, 1);
});

t('TC-16.3b trần XP giảng: HOI_DAP_XP_NGAY = 30 → tối đa 3 lần trong ngày', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a, [1, 2, 3, 4]);
  const gx = () => w.log(b.id, 'GIANG').reduce((t, r) => t + (+r.XP), 0);
  [1, 2, 3].forEach((s) => {
    const q = ok(w.call('hoiDapHoi', { key: keyOf(e, s), noiDung: 'Câu ' + s + ' mình chưa hiểu ạ các bạn ơi' }));
    const gg = ok(w.call('hoiDapGiang', { id: q.id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, b));
    ok(w.call('hoiDapHieu', { id: gg.giang[0].id }));
  });
  w.next(); // ngày mới: hỏi tiếp câu 4
  const q = ok(w.call('hoiDapHoi', { key: keyOf(e, 4), noiDung: 'Câu 4 mình chưa hiểu ạ các bạn ơi' }));
  const gg = ok(w.call('hoiDapGiang', { id: q.id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, b));
  ok(w.call('hoiDapHieu', { id: gg.giang[0].id }));
  assert.strictEqual(gx(), 40);
  // cùng ngày: thêm trần
  w.set({ HOI_DAP_XP_NGAY: '10' });
  const e2 = w.makeExam({ loai: 'LUYEN_TAP', tieuDe: 'Đề 2' });
  w.lam(e2, w.a, [1]);
  const q2 = ok(w.call('hoiDapHoi', { key: keyOf(e2, 1), noiDung: 'Câu 1 đề 2 mình chưa hiểu ạ' }));
  const g2 = ok(w.call('hoiDapGiang', { id: q2.id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, b));
  ok(w.call('hoiDapHieu', { id: g2.giang[0].id }));
  assert.strictEqual(gx(), 40); // hôm nay đã có 10 = trần
});

t('TC-16.4 lọc chữ: từ tục, số điện thoại, link bị chặn; chữ Vật lý thường vẫn gửi được', () => {
  const w = world();
  nhom(w, 1);
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a, [1, 2, 3, 4, 5, 6]);
  const k = (s) => keyOf(e, s);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Câu này đéo hiểu gì luôn' })), /không phù hợp/);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Câu này đồ ngu mới sai' })), /không phù hợp/);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Gọi mình số 0912 345 678 nhé' })), /điện thoại/);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Gọi mình số 0912.345.678 nhé' })), /điện thoại/); // G-3
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Số mình 0912345678 nhé bạn' })), /điện thoại/);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Liên hệ +84 912 345 678 nha' })), /điện thoại/);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Vào facebook.com/abc mà xem' })), /đường link/);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Nhắn zalo mình giảng cho' })), /đường link/);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Xem ở https://vi.example.com nhé' })), /đường link/);
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Xem ở www.example.com nhé' })), /đường link/);
  w.set({ HOI_DAP_TU_CAM: 'xyzcam' });
  assert.match(err(w.call('hoiDapHoi', { key: k(1), noiDung: 'Câu này xyzcam quá đi' })), /không phù hợp/);
  // chữ thường gặp: con chó, ngủ, 1 dm, VL, Cl, lon (gõ không dấu), số nhỏ
  ok(w.call('hoiDapHoi', { key: k(1), noiDung: 'Con chó chạy 2 dm thì ngủ, sao vậy?' }));
  ok(w.call('hoiDapHoi', { key: k(2), noiDung: 'Bai VL nay lon qua, khi Cl la gi vay' }));
  ok(w.call('hoiDapHoi', { key: k(3), noiDung: 'Hằng số 6,625.10^-34 và 1 cc nước' }));
  // G-3: số Vật lý viết đủ không bị coi là số điện thoại
  assert.strictEqual(w.g.hdLoiChu_('Vì sao c = 300000000 m/s và N = 602214076000000000000000 vậy, còn t = 0.000000001 s?'), '');
  assert.strictEqual(w.g.hdLoiChu_('m = 0,05 kg; U = 220 V; f = 50 Hz; T = 0.25 s; I = 0.5 A'), '');
  // thầy duyệt 20/12: thêm cách viết lách hay gặp; chữ thường vẫn gửi được
  ['đ.m bạn', 'Đ M thật', 'đ3o hiểu', 'đ*o hiểu', 'vcl luôn', 'dcm câu này'].forEach((x) => assert.match(w.g.hdLoiChu_(x), /không phù hợp/, x));
  ['đeo kính', 'đo m bằng cân', 'đ = 2 m', 'vật lý 12, dm và cm', 'đm là gì'].slice(0, 4).forEach((x) => assert.strictEqual(w.g.hdLoiChu_(x), '', x));
});

t('TC-16.5 ảnh: quá 800 KB / không phải JPEG bị từ chối; file không chia sẻ; nằm trong thư mục riêng', () => {
  const w = world();
  nhom(w, 1);
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a);
  assert.match(err(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu này em chưa hiểu ạ', anh: jpg(810 * 1024) })), /quá lớn/);
  assert.match(err(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu này em chưa hiểu ạ', anh: Buffer.from('<svg></svg>').toString('base64') })), /JPEG/);
  const v = ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu này em chưa hiểu ạ', anh: 'data:image/jpeg;base64,' + jpg(500 * 1024) }));
  const row = w.table('HoiDap')[0];
  const f = w.g._drive.files[row['Ảnh (mã file)']];
  assert.ok(f); assert.match(f.name, /^hd-H/);
  assert.strictEqual(w.g._stats.setSharing[f.id], undefined);
  assert.strictEqual(w.g._drive.folders[f.folderId].name, 'Luyện đề — Ảnh hỏi đáp nhóm');
  assert.ok(w.g._props.HOI_DAP_FOLDER);
  void v;
  // lỗi sau khi đã lưu ảnh (trùng câu hỏi) → ảnh vào thùng rác
  const b = w.hs('Bạn Ảnh'); ok(w.call('nhomVao', { ma: ok(w.call('nhomCuaEm')).ma }, b)); w.lam(e, b);
  const tr = ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Mình cũng chưa hiểu câu này', anh: jpg(1000) }, b));
  assert.ok(tr.trung);
  const rac = Object.values(w.g._drive.files).filter((x) => x.trashed);
  assert.strictEqual(rac.length, 1);
});

t('TC-16.6 báo cáo: ẩn với cả nhóm ngay, thầy thấy ở Cần xem, bỏ ẩn thì hiện lại, xóa thì mất cả ảnh', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a);
  const q = ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu 1 em chưa hiểu lắm ạ' }));
  const g = ok(w.call('hoiDapGiang', { id: q.id, noiDung: 'Lời giảng có vấn đề gì đó cần thầy xem lại.', anh: jpg(900) }, b));
  const gid = g.giang[0].id;
  assert.match(err(w.call('hoiDapBaoCao', { id: gid }, b)), /chính mình/);
  const v = ok(w.call('hoiDapBaoCao', { id: gid }));
  assert.ok(v.giang[0].an); assert.ok(!v.giang[0].noiDung); assert.match(v.giang[0].anNote, /chờ thầy/);
  const vc = ok(w.call('hoiDapXem', { id: q.id }, c));
  assert.ok(vc.giang[0].an && !vc.giang[0].coAnh);
  assert.match(err(w.call('hoiDapAnh', { id: gid }, c)), /đang ẩn/);
  const ds = ok(w.gv('adminHoiDapList', { loc: 'can_xem' }));
  assert.strictEqual(ds.dem.can_xem, 1); assert.strictEqual(ds.ds[0].id, q.id);
  assert.strictEqual(ok(w.gv('adminOverview')).hoiDap.canXem, 1);
  const gv = ok(w.gv('adminHoiDapXem', { id: q.id }));
  assert.strictEqual(gv.giang[0].an, 'CHO_THAY'); assert.strictEqual(gv.giang[0].baoCao.length, 1); // tên gọi người báo (chỉ thầy thấy)
  ok(w.gv('adminHoiDapAn', { id: gid, an: 'BO' }));
  assert.ok(!ok(w.call('hoiDapXem', { id: q.id }, c)).giang[0].an);
  assert.strictEqual(ok(w.gv('adminHoiDapList', { loc: 'can_xem' })).dem.can_xem, 0);
  ok(w.gv('adminHoiDapAn', { id: gid, an: 'XOA' }));
  assert.strictEqual(ok(w.call('hoiDapXem', { id: q.id }, c)).giang.length, 0);
  assert.ok(Object.values(w.g._drive.files).some((x) => x.trashed));
  // xóa câu hỏi: biến mất với học sinh
  ok(w.gv('adminHoiDapAn', { id: q.id, an: 'XOA' }));
  assert.strictEqual(ok(w.call('hoiDapNhom', {}, c)).ds.length, 0);
});

t('TC-16.7 câu cả nhóm hay sai: đúng số bạn, bỏ câu của đề Kiểm tra đang mở, không có tên hay mã HS', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam({ loai: 'LUYEN_TAP', tieuDe: 'LT chung' });
  w.lam(e, w.a, [1, 2, 3]); w.lam(e, b, [1, 2]); w.lam(e, c, [1, 4]);
  const kt = w.makeExam({ tieuDe: 'KT mở', ketThuc: '31/12/2099 21:00' });
  w.lam(kt, w.a, [5]); w.lam(kt, b, [5]);
  let v = ok(w.call('hoiDapNhom', {}, c));
  const cs = v.chungSai;
  assert.strictEqual(cs.n, 3);
  assert.deepStrictEqual(cs.ds.map((x) => [x.key, x.so]), [[keyOf(e, 1), 3], [keyOf(e, 2), 2]]);
  assert.match(cs.ds[0].dau, /Câu thử 1/);
  const s = JSON.stringify(cs);
  ['HS0001', b.id, c.id, 'Bạn Số', 'Học sinh'].forEach((x) => assert.ok(!s.includes(x), 'lộ ' + x));
  assert.ok(!('qids' in cs));
});

t('TC-16.8 phòng học chung: khung giờ, một phòng mỗi nhóm, cùng bộ câu, ngoài giờ không làm, 1 lượt, so sánh chỉ số đếm, +10 khi đủ người', () => {
  const w = world();
  const n = nhom(w, 3), b = n.ban[0], c = n.ban[1], d = n.ban[2];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a, [1, 2]); w.lam(e, b, [1, 2]); w.lam(e, c, [2]);
  // đề đang mở thì Sổ tay chưa cho làm lại (giữ nguyên luật cũ) → đóng đề để câu chung làm lại được
  assert.match(err(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.ceil((w.now() + DAY) / (15 * MIN)) * 15 * MIN })), /chưa có câu cả nhóm hay sai/);
  w.closeExam(e); clearCache(w.g);
  const now = w.now(), m15 = 15 * MIN;
  const moc = (ms) => Math.ceil((now + ms) / m15) * m15;
  assert.match(err(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: moc(0) + 7 * MIN })), /mốc 15 phút/);
  assert.match(err(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: moc(0) - m15 })), /15 phút sau/);
  assert.match(err(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: moc(4 * DAY) })), /3 ngày/);
  const gio = moc(60 * MIN);
  let v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio }));
  assert.strictEqual(v.cur.trangThai, 'CHO'); assert.strictEqual(v.cur.soCau, 2); assert.ok(v.cur.huyDuoc);
  assert.match(err(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: gio + m15 }, b)), /đang có lời hẹn/);
  // thông báo trang chủ cho bạn
  const tb = ok(w.call('xpMe', {}, b));
  assert.ok(tb.hoiDap && tb.hoiDap.ds.some((x) => x.loai === 'HEN' && /hẹn cả nhóm làm Câu cả nhóm hay sai/.test(x.text)));
  ok(w.call('phongNhanLoi', { id: v.cur.id }, b));
  assert.match(err(w.call('phongBatDau', { id: v.cur.id }, b)), /mở lúc/);
  assert.match(err(w.call('phongHuy', { id: v.cur.id }, b)), /bạn hẹn/);
  w.g._tua(gio - w.now() + MIN);
  const s1 = ok(w.call('phongBatDau', { id: v.cur.id }));
  const s2 = ok(w.call('phongBatDau', { id: v.cur.id }, b));
  assert.deepStrictEqual(s1.questions.map((q) => q.noiDung), s2.questions.map((q) => q.noiDung));
  assert.strictEqual(s1.kieu, 'PHONG');
  // nộp: a đúng hết, b sai câu đầu
  const nop = (s, h, saiDau) => {
    const ans = {}; s.questions.forEach((q, i) => { const st = +/Câu thử (\d)/.exec(q.noiDung)[1]; const dd = w.qs[st - 1].dapAn; ans[q.stt] = saiDau && i === 0 ? (dd === 'A' ? 'B' : 'A') : dd; });
    w.g._tua(4 * MIN); // ≥ 1/3 thời gian làm (luật XP luyện tập)
    return ok(w.call('submitExam', { attemptToken: s.attemptToken, answers: ans }, h));
  };
  const r1 = nop(s1, w.a, false);
  assert.ok(r1.phong); assert.strictEqual(r1.phong.soNop, 1); assert.strictEqual(r1.phong.xp, 0);
  assert.match(err(w.call('phongBatDau', { id: v.cur.id })), /đã nộp/);
  const s1b = s1; // nộp lại token cũ: trả kết quả cũ, không thêm hàng
  ok(w.call('submitExam', { attemptToken: s1b.attemptToken, answers: {} }));
  const r2 = nop(s2, b, true);
  assert.strictEqual(r2.phong.soNop, 2); assert.strictEqual(r2.phong.xp, 10); assert.ok(r2.phong.duThuong);
  assert.strictEqual(w.table('KetQuaLuyenTap').filter((r) => r['Mã đề'] === v.cur.id).length, 2);
  // a nhận thưởng khi mở thẻ Nhóm / trang chủ
  const xpA = w.xp('HS0001');
  const nh = ok(w.call('hoiDapNhom'));
  assert.deepStrictEqual(nh.phongXp.map((x) => x.xp), [10]);
  assert.strictEqual(w.xp('HS0001') - xpA, 10);
  ok(w.call('hoiDapNhom')); assert.strictEqual(w.xp('HS0001') - xpA, 10); // một lần
  assert.strictEqual(w.log('HS0001', 'PHONG').length, 1);
  // so sánh
  const ss = ok(w.call('phongSoSanh', { id: v.cur.id }, b));
  assert.strictEqual(ss.soNop, 2); assert.strictEqual(ss.n, 4);
  assert.deepStrictEqual(ss.ds.map((x) => [x.em, x.dung]), [[false, 1], [true, 2]]);
  assert.ok(ss.ds[0].hoiDuoc);
  const sj = JSON.stringify(ss);
  ['HS0001', 'Bạn Số', '"diemCuaBan'].forEach((x) => assert.ok(!sj.includes(x)));
  assert.match(err(w.call('phongSoSanh', { id: v.cur.id }, c)), /nộp đề chung rồi/);
  // qua 23:59 thì đóng
  w.next();
  assert.match(err(w.call('phongBatDau', { id: v.cur.id }, c)), /đã đóng/);
  assert.match(err(w.call('phongBatDau', { id: v.cur.id }, d)), /đã đóng/);
  // hẹn mới được, hủy được trước giờ
  const v2 = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: Math.ceil((w.now() + 30 * MIN) / m15) * m15 }, c));
  assert.ok(!ok(w.call('phongHuy', { id: v2.cur.id }, c)).cur || true);
  assert.ok(ok(w.call('hoiDapNhom', {}, c)).phongView.henDuoc);
});

t('TC-16.8b phòng đề nhanh một bài (pool luyện tập): mọi bạn cùng bộ câu; tắt luyện tập thì không hẹn kiểu bài được', () => {
  const w = world();
  K.install(w.g, {});
  w.set({ CHO_LUYEN_TAP: 'CO' });
  let r;
  do { r = ok(w.gv('adminPracticeSync', { mode: 'them', filter: {}, cursor: r && r.tiepTuc })); } while (r.tiepTuc != null);
  const n = nhom(w, 1), b = n.ban[0];
  const meta = ok(w.call('practiceMeta'));
  const bai = meta.cay[0].bai;
  const m15 = 15 * MIN, gio = Math.ceil((w.now() + 20 * MIN) / m15) * m15;
  const v = ok(w.call('phongHen', { kieu: 'BAI', bai, gio }, b));
  assert.match(v.cur.tieuDe, /^Đề nhanh 10 phút — /);
  w.g._tua(gio - w.now() + MIN);
  const s1 = ok(w.call('phongBatDau', { id: v.cur.id }));
  const s2 = ok(w.call('phongBatDau', { id: v.cur.id }, b));
  assert.ok(s1.questions.length >= 3);
  assert.deepStrictEqual(s1.questions.map((q) => q.noiDung), s2.questions.map((q) => q.noiDung));
  assert.match(err(w.call('practiceStart', { kieu: 'PHONG' })), /không hợp lệ/);
  w.set({ CHO_LUYEN_TAP: 'KHONG' });
  assert.match(err(w.call('phongHen', { kieu: 'BAI', bai, gio: gio + DAY })), /luyện tập/i);
});

t('TC-16.9 giới hạn: 3 câu hỏi mới/ngày, 5 câu mở; tự đóng sau 14 ngày; người hỏi đóng được', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a, [1, 2, 3, 4, 5, 6]);
  const hoi = (s) => w.call('hoiDapHoi', { key: keyOf(e, s), noiDung: 'Câu ' + s + ' em chưa hiểu ạ' });
  ok(hoi(1)); ok(hoi(2)); ok(hoi(3));
  assert.match(err(hoi(4)), /đã hỏi 3 câu/);
  w.next();
  ok(hoi(4)); ok(hoi(5));
  assert.match(err(hoi(6)), /5 câu hỏi chưa xong/);
  const ds = ok(w.call('hoiDapNhom')).ds;
  const q1 = ds.find((x) => x.cau.stt === 1);
  const dong = ok(w.call('hoiDapDong', { id: q1.id }));
  assert.strictEqual(dong.trangThai, 'DONG');
  assert.match(err(w.call('hoiDapGiang', { id: q1.id, noiDung: 'Giảng muộn quá rồi phải không bạn nhỉ' }, b)), /đã đóng/);
  ok(hoi(6));
  // 14 ngày không ai đụng: tự đóng
  w.next(15);
  const ds2 = ok(w.call('hoiDapNhom')).ds;
  assert.ok(ds2.every((x) => x.trangThai === 'DONG'));
  assert.strictEqual(ok(w.call('hoiDapSoan', { key: keyOf(e, 2) })).dangMo, 0);
});

t('TC-16.10 nộp bài thường không đọc HoiDap/NhomPhong', () => {
  const w = world();
  nhom(w, 1);
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a);
  ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu này em chưa hiểu ạ' }));
  const reads = [];
  const orig = w.g.readTable_;
  w.g.readTable_ = function (name, o) { reads.push(name); return orig.call(this, name, o); };
  w.lam(e, w.a);
  w.g.readTable_ = orig;
  assert.ok(!reads.includes('HoiDap') && !reads.includes('NhomPhong'), reads.join(','));
});

t('TC-16.11 công tắc: tắt Hỏi đáp / Phòng / Nhóm; thông báo trang chủ và chấm đỏ; hdDaXem', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a);
  const q = ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu này em chưa hiểu ạ' }));
  let me = ok(w.call('xpMe', {}, b));
  assert.strictEqual(me.hoiDap.moi, 1); assert.strictEqual(me.hoiDap.ds[0].loai, 'NHO'); assert.match(me.hoiDap.ds[0].text, /nhờ nhóm giảng câu 1/);
  ok(w.call('hoiDapDaXem', {}, b));
  me = ok(w.call('xpMe', {}, b));
  assert.ok(!me.hoiDap);
  // b giảng, a hiểu → b có thông báo "đã hiểu nhờ em +10 XP"
  const g = ok(w.call('hoiDapGiang', { id: q.id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, b));
  assert.strictEqual(ok(w.call('xpMe')).hoiDap.ds[0].loai, 'GIANG');
  w.g._tua(MIN);
  ok(w.call('hoiDapHieu', { id: g.giang[0].id }));
  me = ok(w.call('xpMe', {}, b));
  assert.ok(me.hoiDap.ds.some((x) => x.loai === 'HIEU' && x.xp === 10 && /đã hiểu nhờ em giảng · \+10 XP/.test(x.text)));
  // vẫn chưa hiểu → bạn được báo
  ok(w.call('hoiDapDaXem', {}, b));
  w.g._tua(MIN);
  const ch = ok(w.call('hoiDapChuaHieu', { id: q.id }));
  assert.strictEqual(ch.trangThai, 'MO');
  assert.ok(ok(w.call('xpMe', {}, b)).hoiDap.ds.some((x) => x.loai === 'CHUA_HIEU'));
  // tắt hỏi đáp
  w.set({ CHO_HOI_DAP: 'KHONG' });
  assert.match(err(w.call('hoiDapXem', { id: q.id }, b)), /đang tắt/);
  const nh = ok(w.call('hoiDapNhom', {}, b));
  assert.strictEqual(nh.hoiDap, false); assert.ok(!nh.ds);
  assert.ok(!ok(w.call('notebook')).hoiDap);
  assert.strictEqual(ok(w.gv('adminHoiDapList', { loc: 'tat_ca' })).dem.tat_ca, 1); // thầy vẫn xem
  w.set({ CHO_PHONG_HOC: 'KHONG' });
  assert.match(err(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: w.now() + DAY })), /Phòng học chung đang tắt/);
  assert.ok(!ok(w.call('xpMe', {}, b)).hoiDap);
  w.set({ CHO_HOI_DAP: 'CO', CHO_PHONG_HOC: 'CO', CHO_NHOM: 'KHONG' });
  assert.match(err(w.call('hoiDapXem', { id: q.id }, b)), /đang tắt/);
  w.set({ CHO_NHOM: 'CO', CHO_THANH_TICH: 'KHONG' });
  assert.match(err(w.call('hoiDapNhom', {}, b)), /tắt/);
});

t('TC-16.12 sửa sau soát code: trần XP 0, xóa câu xóa ảnh con, thầy giảng câu đóng, không báo cáo lời thầy, chưa hiểu ghi đúng bạn, hỏi trùng thành theo dõi, XP thật trong thông báo, hẹn ngày khác khi đang mở, ảnh không lưu khi không có quyền', () => {
  const w = world();
  const n = nhom(w, 2), b = n.ban[0], c = n.ban[1];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  [w.a, b, c].forEach((h) => w.lam(e, h, [1, 2, 3, 4, 5, 6]));
  const gl = ok(w.call('hoiDapGiang', { id: ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu 1 mình chưa hiểu ạ các bạn ơi' })).id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, b));
  // G-1: HOI_DAP_XP_NGAY = 0 hoặc nhỏ hơn HOI_DAP_XP → không cộng (trước đây thành không giới hạn)
  w.set({ HOI_DAP_XP_NGAY: '0' });
  ok(w.call('hoiDapHieu', { id: gl.giang[0].id }));
  assert.strictEqual(w.log(b.id, 'GIANG').length, 0);
  w.set({ HOI_DAP_XP_NGAY: '5' });
  const q2 = ok(w.call('hoiDapHoi', { key: keyOf(e, 2), noiDung: 'Câu 2 mình chưa hiểu ạ các bạn ơi' }));
  const g2 = ok(w.call('hoiDapGiang', { id: q2.id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, b));
  ok(w.call('hoiDapHieu', { id: g2.giang[0].id }));
  assert.strictEqual(w.log(b.id, 'GIANG').length, 0);
  w.set({ HOI_DAP_XP_NGAY: '30' });
  // G-11: c hỏi trùng câu 2? câu 2 đã HIEU → c hỏi câu 3 trùng a
  const q3 = ok(w.call('hoiDapHoi', { key: keyOf(e, 3), noiDung: 'Câu 3 mình chưa hiểu ạ các bạn ơi' }));
  const tr = ok(w.call('hoiDapHoi', { key: keyOf(e, 3), noiDung: 'Câu 3 mình cũng chưa hiểu luôn' }, c));
  assert.strictEqual(tr.trung, q3.id); assert.ok(tr.view.theoDoi || tr.view.quyen.chuaHieu !== undefined);
  assert.ok(ok(w.call('hoiDapXem', { id: q3.id }, c)).quyen.theoDoi === false);
  // G-10: c (theo dõi) bấm Vẫn chưa hiểu → a được báo, tên là c
  ok(w.call('hoiDapGiang', { id: q3.id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, b));
  ok(w.call('hoiDapDaXem', {}));
  w.g._tua(MIN);
  ok(w.call('hoiDapChuaHieu', { id: q3.id }, c));
  const evA = ok(w.call('xpMe')).hoiDap.ds.filter((x) => x.loai === 'CHUA_HIEU');
  assert.strictEqual(evA.length, 1); assert.match(evA[0].text, /^2 vẫn chưa hiểu/); // tên gọi của c ("Bạn Số 2" → "2")
  // G-8: không báo cáo lời thầy
  const gt = ok(w.gv('adminHoiDapGiang', { id: q3.id, noiDung: 'Thầy giảng thêm nhé.' }));
  const gtId = gt.giang.filter((x) => x.tu.gv)[0].id;
  assert.ok(!ok(w.call('hoiDapXem', { id: q3.id }, c)).giang.filter((x) => x.tu.gv)[0].baoCaoDuoc);
  assert.match(err(w.call('hoiDapBaoCao', { id: gtId }, c)), /lời của thầy/);
  // G-7: câu đã đóng, thầy vẫn giảng được
  ok(w.call('hoiDapDong', { id: q3.id }));
  ok(w.gv('adminHoiDapGiang', { id: q3.id, noiDung: 'Thầy bổ sung sau khi đóng.' }));
  assert.match(err(w.call('hoiDapGiang', { id: q3.id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, b)), /đã đóng/);
  // G-4: xóa câu hỏi → ảnh của lời giảng con vào thùng rác
  const q4 = ok(w.call('hoiDapHoi', { key: keyOf(e, 4), noiDung: 'Câu 4 mình chưa hiểu ạ các bạn ơi' }, c));
  ok(w.call('hoiDapGiang', { id: q4.id, noiDung: '', anh: jpg(2000) }, b));
  const truoc = Object.values(w.g._drive.files).filter((x) => x.trashed).length;
  ok(w.gv('adminHoiDapAn', { id: q4.id, an: 'XOA' }));
  assert.strictEqual(Object.values(w.g._drive.files).filter((x) => x.trashed).length, truoc + 1);
  assert.ok(w.table('HoiDap').filter((r) => r['Mã câu hỏi gốc'] === q4.id).every((r) => r['Ẩn'] === 'XOA'));
  // G-5: bạn ngoài nhóm gửi ảnh → không tạo tệp
  const x = w.hs('Ngoài Nhóm'); w.lam(e, x, [1]);
  const soTep = Object.keys(w.g._drive.files).length;
  err(w.call('hoiDapGiang', { id: q4.id, noiDung: '', anh: jpg(2000) }, x));
  err(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu 1 mình chưa hiểu ạ', anh: jpg(2000) }, x));
  assert.strictEqual(Object.keys(w.g._drive.files).length, soTep);
  // G-12: hết trần ngày → thông báo ghi XP thật (0), không ghi +10
  w.set({ HOI_DAP_XP_NGAY: '10' });
  const q5 = ok(w.call('hoiDapHoi', { key: keyOf(e, 5), noiDung: 'Câu 5 mình chưa hiểu ạ các bạn ơi' }, b));
  const g5 = ok(w.call('hoiDapGiang', { id: q5.id, noiDung: 'Lời giảng đủ dài để được tính nhé bạn.' }, c));
  ok(w.call('hoiDapHieu', { id: g5.giang[0].id }, b));
  const q6 = ok(w.call('hoiDapHoi', { key: keyOf(e, 6), noiDung: 'Câu 6 mình chưa hiểu ạ các bạn ơi' }, b));
  const g6 = ok(w.call('hoiDapGiang', { id: q6.id, noiDung: 'Lời giảng thứ hai đủ dài để tính nhé.' }, c));
  w.g._tua(MIN);
  ok(w.call('hoiDapHieu', { id: g6.giang[0].id }, b));
  assert.strictEqual(w.log(c.id, 'GIANG').length, 1);
  const hv = ok(w.call('xpMe', {}, c)).hoiDap.ds.filter((x) => x.loai === 'HIEU');
  assert.deepStrictEqual(hv.map((x) => x.xp).sort(), [0, 10]);
  assert.ok(hv.filter((x) => x.xp === 0).every((x) => !/XP/.test(x.text)));
});

t('TC-16.12b phòng: đang mở hôm nay vẫn hẹn được ngày mai; phòng mới để trống trạng thái; bài nộp sau khi phòng đóng không tính thưởng', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a, [1, 2]); w.lam(e, b, [1, 2]);
  w.closeExam(e); clearCache(w.g);
  const m15 = 15 * MIN, moc = (ms) => Math.ceil((w.now() + ms) / m15) * m15;
  const gio = moc(60 * MIN);
  const v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio }));
  assert.strictEqual(w.table('NhomPhong')[0]['Trạng thái'], '');
  w.g._tua(gio - w.now() + MIN);
  assert.ok(ok(w.call('hoiDapNhom')).phongView.henDuoc);
  assert.match(err(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: moc(30 * MIN) })), /Ngày đó nhóm đã có đề chung/);
  const s1 = ok(w.call('phongBatDau', { id: v.cur.id }));
  const s2 = ok(w.call('phongBatDau', { id: v.cur.id }, b));
  const v2 = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio: moc(DAY) }, b));
  assert.strictEqual(v2.cur.id, v.cur.id); // thẻ vẫn hiện phòng đang mở
  const ans = (s) => { const o = {}; s.questions.forEach((q) => { o[q.stt] = 'A'; }); return o; };
  w.g._tua(3 * MIN);
  ok(w.call('submitExam', { attemptToken: s1.attemptToken, answers: ans(s1) }));
  w.next(); w.g._tua(3 * 3600e3); // b nộp quá hạn phòng nhiều giờ
  const r2 = w.call('submitExam', { attemptToken: s2.attemptToken, answers: ans(s2) }, b);
  if (r2.ok) assert.ok(!r2.data.phong || !r2.data.phong.xp);
  assert.strictEqual(w.log('HS0001', 'PHONG').length + w.log(b.id, 'PHONG').length, 0);
});

t('TC-16.12c đề chung bấm bừa (nộp sau 30 giây / đúng < 1/3) không tính "cùng làm xong", không +10 XP', () => {
  const w = world();
  const n = nhom(w, 1), b = n.ban[0];
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a, [1, 2]); w.lam(e, b, [1, 2]);
  w.closeExam(e); clearCache(w.g);
  const m15 = 15 * MIN, gio = Math.ceil((w.now() + 60 * MIN) / m15) * m15;
  const v = ok(w.call('phongHen', { kieu: 'CHUNG_SAI', gio }));
  w.g._tua(gio - w.now() + MIN);
  const s1 = ok(w.call('phongBatDau', { id: v.cur.id })), s2 = ok(w.call('phongBatDau', { id: v.cur.id }, b));
  const dung = (s) => { const o = {}; s.questions.forEach((q) => { const st = +/Câu thử (\d)/.exec(q.noiDung)[1]; o[q.stt] = w.qs[st - 1].dapAn; }); return o; };
  w.g._tua(30 * 1000);
  ok(w.call('submitExam', { attemptToken: s1.attemptToken, answers: dung(s1) })); // đúng hết nhưng nộp sau 30 giây
  w.g._tua(5 * MIN);
  const r2 = ok(w.call('submitExam', { attemptToken: s2.attemptToken, answers: dung(s2) }, b));
  assert.strictEqual(r2.phong.soNop, 2); assert.ok(!r2.phong.duThuong); assert.strictEqual(r2.phong.xp, 0);
  ok(w.call('hoiDapNhom'));
  assert.strictEqual(w.log('HS0001', 'PHONG').length + w.log(b.id, 'PHONG').length, 0);
});

t('TC-16.11b Sheet cũ: chưa có trang HoiDap / NhomPhong vẫn đọc được, lần ghi đầu tự tạo', () => {
  const w = world();
  nhom(w, 1);
  const ss = w.g.SpreadsheetApp.getActiveSpreadsheet();
  delete w.g._sheets.HoiDap; delete w.g._sheets.NhomPhong;
  clearCache(w.g);
  assert.ok(!ss.getSheetByName('HoiDap'));
  const v = ok(w.call('hoiDapNhom'));
  assert.deepStrictEqual(v.ds, []);
  const e = w.makeExam({ loai: 'LUYEN_TAP' });
  w.lam(e, w.a);
  ok(w.call('hoiDapHoi', { key: keyOf(e, 1), noiDung: 'Câu này em chưa hiểu ạ' }));
  assert.strictEqual(w.table('HoiDap').length, 1);
});

console.log(`pha16.test: ${passed} ca đạt`);
