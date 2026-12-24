// Kiểm thử độc lập Pha 21 (vai KIỂM THỬ) — máy chủ: để dành câu cho đề kiểm tra. node tests/pha21-kiem-thu.test.js
// Viết theo docs/spec/pha-21-de-danh-cau.md (TC-21.1 → 21.12, 21.14). TC-21.13, 21.15 ở pha21-kiem-thu.e2e.js; 21.16: chay-tat-ca.js.
// ONLY=14 chỉ chạy một TC. BASE_CODE=<Code.gs 1.22.0> (mặc định: git show BAN_CU). Dữ liệu tự soạn.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

// Bản 1.22.0 = `main` ngay trước khi gộp Pha 21 (PR #17). Ghim cứng: origin/main nay đã là bản mới hơn. Bản tải nông thiếu commit thì tải thêm.
const BAN_CU = '9bb82c905e2d0c4c66d841dc2bd6294150d9b787';
let baseCode = process.env.BASE_CODE || '';
function codeCu() {
  if (!baseCode) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kt21-'));
    baseCode = path.join(d, 'Code-cu.gs');
    const git = (...a) => execFileSync('git', a, { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
    try { git('cat-file', '-e', BAN_CU + '^{commit}'); } catch (e) { git('fetch', '--depth=1', 'origin', BAN_CU); }
    fs.writeFileSync(baseCode, git('show', BAN_CU + ':apps-script/Code.gs'));
    process.on('exit', () => fs.rmSync(d, { recursive: true, force: true }));
  }
  return baseCode;
}

const J = JSON.stringify;
const col = (n) => K.HEADER.indexOf(n);
const ok = (r) => { if (!r.ok) throw new Error('API lỗi: ' + r.error); return r.data; };
const payload = (tok) => JSON.parse(Buffer.from(tok.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
const PHAN = ['TN', 'DS', 'TL'];
const DAP = (phan, i) => (phan === 1 ? 'ABCD'[i % 4] : phan === 2 ? 'a) Đúng b) Sai c) Đúng d) Sai' : String(i + 2));
const eq = (a, b, m) => assert.deepStrictEqual(JSON.parse(J(a)), b, m + ': được ' + J(a) + ', cần ' + J(b));

let truot = 0;
const notes = [];
function tc(ma, ten, fn) {
  if (process.env.ONLY && process.env.ONLY !== ma) return;
  const loi = [], bang = [];
  const chk = (ten2, f) => { try { f(); } catch (e) { loi.push(ten2 + ' → ' + String(e.message).split('\n')[0].slice(0, 400)); } };
  try { fn(chk, (s) => bang.push(s)); } catch (e) { loi.push('dừng giữa chừng: ' + String(e.stack || e).split('\n').slice(0, 4).join(' | ')); }
  console.log(`TC-21.${ma} ${loi.length ? 'KHÔNG ĐẠT' : 'ĐẠT'} — ${ten}`);
  bang.forEach((x) => console.log('      · ' + x));
  loi.forEach((x) => console.log('      ✗ ' + x));
  if (loi.length) { truot++; process.exitCode = 1; }
}

/** Các hàng kho: một bài (ch, bai) với n = [TN, DS, TL] câu. */
function bai(n, o = {}) {
  const rows = [];
  n.forEach((so, p) => { for (let i = 0; i < so; i++) rows.push(K.row(Object.assign({ phan: p + 1, cau: i + 1, ch: 0, bai: 0, dapAn: DAP(p + 1, i), muc: ['Biết', 'Hiểu', 'Vận dụng'][i % 3] }, o))); });
  return rows;
}
function world(rows, o = {}) {
  const g = createContext({ quiet: true, codePath: o.code });
  g.setup();
  const k = K.install(g, { rows, missingImages: 0 });
  K.setSetting(g, { CHO_LUYEN_TAP: 'CO' });
  const pw = g._sheets.CaiDat._data().find((r) => r[0] === 'MAT_KHAU_QUAN_TRI')[1];
  const gTok = ok(g.call('loginAdminPassword', { password: pw })).token;
  const sTok = ok(g.call('loginPin', { studentId: 'HS0001', pin: '0101' })).token;
  const w = { g, k, gTok, sTok, rows };
  w.A = (a, b) => g.call(a, Object.assign({ token: gTok }, b));
  w.by = Object.fromEntries(rows.map((r) => [r[0], r]));
  w.phan = (m) => PHAN[/-P(\d)-/.exec(m)[1] - 1];
  w.dem = (ds) => { const o2 = { TN: 0, DS: 0, TL: 0 }; ds.forEach((m) => o2[w.phan(m)]++); return o2; };
  /** Mã trong LuyenTap: {CO:Set, KHONG:Set} */
  w.pool = () => {
    const sh = g._sheets.LuyenTap; const out = { CO: new Set(), KHONG: new Set() };
    if (!sh) return out;
    const d = sh._data(), lab = Object.fromEntries(g.SCHEMA.LuyenTap.map((x) => [x[0], x[1]]));
    const iM = d[0].indexOf(lab.maKho), iB = d[0].indexOf(lab.bat);
    assert(iM >= 0 && iB >= 0, 'không thấy cột mã/bật của LuyenTap');
    d.slice(1).filter((r) => r[iM]).forEach((r) => out[r[iB] === 'KHONG' ? 'KHONG' : 'CO'].add(String(r[iM])));
    return out;
  };
  w.plan = (tiLe, filter) => ok(w.A('adminPracticePlan', { filter: filter || {}, tiLe }));
  w.them = (ds) => { for (let i = 0; i < ds.length; i += 100) { let cur, r; do { r = ok(w.A('adminPracticeSync', { maKho: ds.slice(i, i + 100), mode: 'them', cursor: cur })); cur = r.tiepTuc; } while (cur != null); } };
  w.tat = (ds) => ok(w.A('adminPracticeToggle', { maKho: ds, bat: 'KHONG' }));
  w.apply = (tiLe, filter) => { const p = w.plan(tiLe, filter); if (p.ma.length) w.them(p.ma); return p; };
  w.de = (ma, o2) => {
    const qs = ok(w.A('adminBankToQuestions', { maKho: ma })).questions;
    assert.strictEqual(qs.length, ma.length, 'đổi mã sang câu đề');
    return ok(w.A('adminSaveExam', { exam: Object.assign({ id: o2 && o2.id || '', tieuDe: 'Đề KT21', thoiGian: 15, trangThai: 'MO', hienLoiGiai: 'NGAY' }, o2), questions: qs })).id;
  };
  w.luyen = (so) => { const s = ok(g.call('practiceStart', { token: sTok, kieu: 'TU_TAO', so, phut: 10 })); const qids = payload(s.attemptToken).qids; const a = {}; qids.forEach((q, i) => { a[i + 1] = w.phan(q) === 'DS' ? ['D', 'S', 'D', 'S'] : 'A'; }); ok(g.call('submitExam', { token: sTok, attemptToken: s.attemptToken, answers: a })); return qids; };
  w.of = (p, n) => rows.filter((r) => w.phan(r[0]) === p).map((r) => r[0]).slice(0, n);
  return w;
}
const bang30 = (p, muc) => p.bang[muc == null ? 30 : muc];
const tri = (o) => ({ TN: (o && o.TN) || 0, DS: (o && o.DS) || 0, TL: (o && o.TL) || 0 });

console.log('Pha 21 — kiểm thử độc lập (máy chủ):');

tc('1', 'bài 70/12/18, để dành 30% → đưa 49/8/13, để dành 21/4/5; xem trước = ghi thật', (chk, log) => {
  const rows = bai([70, 12, 18]), w = world(rows);
  chk('cờ deDanh, phiên bản hiện hành', () => { const c = ok(w.g.call('publicConfig')); assert(c.features.includes('deDanh'), J(c.features)); assert.strictEqual(c.version, require('./version').APP_VERSION); });
  w.g._resetStats();
  const xem = ok(w.A('adminPracticePlan', { filter: {} }));
  chk('không gửi tiLe: đủ 5 mức, không có ma', () => { eq(Object.keys(xem.bang).map(Number).sort((a, b) => a - b), [0, 20, 30, 40, 50], 'các mức'); assert(!xem.ma, 'không được trả ma'); });
  const p = w.plan(30);
  chk('adminPracticePlan chỉ đọc (0 lần ghi Sheet web và kho)', () => { eq(w.g._stats.writes, {}, 'ghi web'); eq(w.g._stats.extWrites, {}, 'ghi kho'); });
  chk('bảng 30%', () => { eq(tri(bang30(p).dua), { TN: 49, DS: 8, TL: 13 }, 'đưa'); eq(tri(bang30(p).deDanh), { TN: 21, DS: 4, TL: 5 }, 'để dành'); eq(bang30(p).thieu, [], 'thiếu'); });
  chk('danh sách ma khớp bảng, không trùng', () => { eq(w.dem(p.ma), { TN: 49, DS: 8, TL: 13 }, 'ma'); assert.strictEqual(new Set(p.ma).size, p.ma.length); });
  chk('chọn theo mã băm: gọi lại ra đúng tập cũ', () => eq(w.plan(30).ma.slice().sort(), p.ma.slice().sort(), 'ma'));
  w.g._resetStats(); w.them(p.ma);
  chk('ghi thật trong LuyenTap', () => { eq(w.dem([...w.pool().CO]), { TN: 49, DS: 8, TL: 13 }, 'LuyenTap'); eq([...w.pool().CO].sort(), p.ma.slice().sort(), 'đúng mã đã xem'); eq(w.g._stats.extWrites, {}, 'ghi kho'); });
  chk('phần để dành chia theo mức độ (lệch ≤ 1 so với 30% mỗi mức)', () => {
    const giu = rows.filter((r) => !w.pool().CO.has(r[0]));
    PHAN.forEach((ph) => ['Biết', 'Hiểu', 'Vận dụng'].forEach((m) => {
      const tong = rows.filter((r) => w.phan(r[0]) === ph && r[col('Mức độ')] === m).length, n = giu.filter((r) => w.phan(r[0]) === ph && r[col('Mức độ')] === m).length;
      assert(Math.abs(n - 0.3 * tong) <= 1, `${ph} ${m}: để ${n}/${tong}`);
      if (ph === 'TN') log(`để dành ${ph} mức ${m}: ${n}/${tong}`);
    }));
  });
  chk('tiLe ngoài 0–50 báo lỗi', () => [-1, 51, 100, 'x'].forEach((v) => assert(!w.A('adminPracticePlan', { filter: {}, tiLe: v }).ok, 'tiLe=' + J(v) + ' không bị chặn')));
  log(`xem trước đưa ${J(tri(bang30(p).dua))}, để dành ${J(tri(bang30(p).deDanh))}; LuyenTap bật ${J(w.dem([...w.pool().CO]))}`);
});

tc('2', 'bấm lại thêm 0; dừng giữa chừng rồi bấm lại vẫn 49/8/13; lọc hẹp nhiều lần không ăn dần', (chk, log) => {
  const w = world(bai([70, 12, 18])); w.apply(30);
  const l2 = w.plan(30);
  chk('lần hai đưa thêm 0', () => { eq(l2.ma, [], 'ma'); eq(tri(bang30(l2).dua), { TN: 0, DS: 0, TL: 0 }, 'đưa'); eq(l2.boQua.daCo, 70, 'đã có'); });
  [1, 7, 33, 69].forEach((dung) => chk(`dừng sau ${dung} câu rồi bấm lại`, () => {
    const w2 = world(w.rows); const p = w2.plan(30); w2.them(p.ma.slice(0, dung));
    const p2 = w2.plan(30); eq(p2.ma.slice().sort(), p.ma.slice(dung).sort(), 'phần còn lại đúng bằng phần chưa ghi'); w2.them(p2.ma);
    eq(w2.dem([...w2.pool().CO]), { TN: 49, DS: 8, TL: 13 }, 'tổng cuối');
  }));
  chk('đưa lần lượt từng mức độ rồi cả bộ: tổng vẫn 49/8/13', () => {
    const w3 = world(w.rows); const moc = [];
    ['NB', 'TH', 'VD'].forEach((m) => { w3.apply(30, { mucDo: [m] }); moc.push(J(w3.dem([...w3.pool().CO]))); });
    w3.apply(30); w3.apply(30); log('sau NB/TH/VD: ' + moc.join(' → '));
    eq(w3.dem([...w3.pool().CO]), { TN: 49, DS: 8, TL: 13 }, 'tổng cuối');
  });
  chk('lọc một nguồn (10/70 câu) không để kho còn dưới 21 câu mới', () => {
    const rs = bai([60, 0, 0], { nguon: 'Nguồn to' }).concat(bai([10, 0, 0], { nguon: 'Nguồn nhỏ' })); const w4 = world(rs);
    const p = w4.apply(30, { nguon: 'Nguồn nhỏ' }); log(`lọc nguồn 10 câu trên bài 70 câu: đưa ${p.ma.length}`);
    assert(70 - w4.pool().CO.size >= 21); w4.apply(30); eq(w4.pool().CO.size, 49, 'sau khi bấm cả bộ');
  });
});

tc('3', 'kho thêm 10 câu Phần I → đưa thêm 7, để dành thêm 3', (chk, log) => {
  const rows = bai([70, 12, 18]), w = world(rows); w.apply(30);
  const them = bai([10, 0, 0]);
  const sh = w.g._external[w.k.khoId]._sheets['Kho câu hỏi'];
  sh._setData(sh._data().concat(them)); w.rows.push(...them);
  chk('đọc lại kho thấy 110 câu', () => eq(ok(w.A('adminBankMeta', { refresh: true })).tong, 110, 'tong'));
  const p = w.plan(30);
  chk('đưa thêm 7', () => { eq(tri(bang30(p).dua), { TN: 7, DS: 0, TL: 0 }, 'đưa'); eq(p.ma.length, 7, 'ma'); });
  w.them(p.ma);
  chk('để dành 24 (21 + 3)', () => { const all = rows.filter((r) => /-P1-/.test(r[0])); eq(all.length, 80, 'kho'); eq(all.filter((r) => !w.pool().CO.has(r[0])).length, 24, 'còn để dành'); });
  log(`đưa thêm ${p.ma.length}; bảng để dành ${J(tri(bang30(p).deDanh))}; còn lại Phần I ${80 - w.dem([...w.pool().CO]).TN}`);
});

tc('4', '0% đưa hết như 1.22.0; phần 1 câu thì vào luyện tập; nhiều bài đúng tỉ lệ từng bài, từng phần', (chk, log) => {
  const mk = () => { let r = []; [[0, 0, [7, 3, 5]], [0, 1, [1, 1, 1]], [1, 0, [20, 4, 9]], [2, 0, [13, 2, 6]]].forEach(([ch, b, n]) => { r = r.concat(bai(n, { ch, bai: b })); }); return r; };
  const rows = mk(), w = world(rows), cu = world(rows, { code: codeCu() });
  let cur, r; do { r = ok(cu.A('adminPracticeSync', { filter: {}, mode: 'them', cursor: cur })); cur = r.tiepTuc; } while (cur != null);
  const p0 = w.plan(0);
  chk('0% = đúng tập bản 1.22.0 đưa', () => { eq(p0.ma.slice().sort(), [...cu.pool().CO].sort(), 'tập mã'); eq(p0.ma.length, rows.length, 'đủ cả kho'); eq(tri(bang30(p0, 0).deDanh), { TN: 0, DS: 0, TL: 0 }, 'để dành'); });
  log(`1.22.0 đưa ${cu.pool().CO.size} câu; 1.23.0 0% đưa ${p0.ma.length}`);
  [20, 30, 40, 50].forEach((muc) => {
    const p = w.plan(muc);
    chk(`mức ${muc}% từng bài, từng phần`, () => {
      const sai = [];
      [...new Set(rows.map((x) => x[col('Bài')]))].forEach((b) => PHAN.forEach((ph) => {
        const ds = rows.filter((x) => x[col('Bài')] === b && w.phan(x[0]) === ph).map((x) => x[0]);
        const giu = ds.filter((m) => !p.ma.includes(m)).length;
        const can = ds.length === 1 && muc <= 30 ? 0 : Math.round(muc * ds.length / 100);
        if (ds.length > 1 || muc <= 30) if (giu !== can) sai.push(`${b.slice(0, 6)} ${ph}: ${ds.length} câu, để ${giu}, cần ${can}`);
      }));
      eq(sai, [], 'bài/phần lệch');
    });
    chk(`mức ${muc}% bảng cộng đúng`, () => eq(tri(p.bang[muc].dua), w.dem(p.ma), 'bảng so với ma'));
  });
  chk('bài 1 câu mỗi phần: cả 3 vào luyện tập ở 30%', () => { const p = w.plan(30); const mot = rows.filter((x) => x[col('Bài')] === rows[15][col('Bài')]).map((x) => x[0]); eq(mot.length, 3, 'số câu bài nhỏ'); assert(mot.every((m) => p.ma.includes(m))); });
});

tc('5', 'câu đã tắt không bị bật lại; tắt chưa ai luyện tính vào để dành, đã có em luyện thì không', (chk, log) => {
  const rows = bai([70, 0, 0]);
  const chay = (luyen) => {
    const w = world(rows); const sau = w.of('TN', 6); w.them(sau);
    if (luyen) eq(w.luyen({ TN: 6 }).slice().sort(), sau.slice().sort(), 'em luyện đúng 6 câu');
    w.tat(sau);
    const p = w.plan(30); w.them(p.ma);
    return { w, sau, p };
  };
  const a = chay(false), b = chay(true);
  log(`tắt chưa ai luyện: đưa ${a.p.ma.length}, bảng để dành ${J(tri(bang30(a.p).deDanh))}, boQua ${J(a.p.boQua)}`);
  log(`tắt đã có em luyện: đưa ${b.p.ma.length}, bảng để dành ${J(tri(bang30(b.p).deDanh))}, boQua ${J(b.p.boQua)}`);
  chk('không bật lại (cả hai)', () => [a, b].forEach((x) => { x.sau.forEach((m) => { assert(!x.p.ma.includes(m), 'ma chứa câu đã tắt'); assert(x.w.pool().KHONG.has(m), m + ' bị bật lại'); }); }));
  chk('chưa ai luyện: tính vào số để dành → đưa 70−6−15 = 49', () => { eq(a.p.ma.length, 49, 'đưa'); eq(a.p.boQua.daTat, 6, 'daTat'); eq(70 - a.w.pool().CO.size, 21, 'không ở luyện tập'); });
  chk('đã có em luyện: không tính → đưa 70−6−21 = 43', () => { eq(b.p.ma.length, 43, 'đưa'); eq(b.p.boQua.daTat, 6, 'daTat'); });
  chk('bấm lại: thêm 0', () => [a, b].forEach((x) => eq(x.w.plan(30).ma, [], 'ma')));
});

tc('6', 'câu trong đề nháp / đang mở / không cho xem: để yên; đề đóng cho xem: lần sau được đưa vào', (chk, log) => {
  const rows = bai([70, 0, 0]), w = world(rows), ds = w.of('TN', 70);
  const nhom = { nhap: ds.slice(0, 2), mo: ds.slice(2, 4), moSauHan: ds.slice(4, 6), dongKhong: ds.slice(6, 8), dongNgay: ds.slice(8, 10), dongSauHan: ds.slice(10, 12) };
  w.de(nhom.nhap, { trangThai: 'NHAP' });
  w.de(nhom.mo, { trangThai: 'MO', hienLoiGiai: 'NGAY' });
  const e3 = w.de(nhom.moSauHan, { trangThai: 'MO', hienLoiGiai: 'SAU_HAN' });
  w.de(nhom.dongKhong, { trangThai: 'DONG', hienLoiGiai: 'KHONG' });
  w.de(nhom.dongNgay, { trangThai: 'DONG', hienLoiGiai: 'NGAY' });
  w.de(nhom.dongSauHan, { trangThai: 'DONG', hienLoiGiai: 'SAU_HAN' });
  const yen = [].concat(nhom.nhap, nhom.mo, nhom.moSauHan, nhom.dongKhong), dong = nhom.dongNgay.concat(nhom.dongSauHan);
  const p = w.plan(50);
  chk('để yên 8 câu', () => { yen.forEach((m) => assert(!p.ma.includes(m), 'đưa câu đang trong đề: ' + m)); eq(p.boQua.trongDe, 8, 'boQua.trongDe'); });
  chk('đề đóng cho xem: luôn đưa (kể cả mức 50%)', () => dong.forEach((m) => assert(p.ma.includes(m), 'thiếu ' + m)));
  const p30 = w.apply(30);
  chk('30%: đưa (70−12−21) + 4 = 41', () => eq(p30.ma.length, 41, 'đưa'));
  log(`30%: đưa ${p30.ma.length}, trongDe ${p30.boQua.trongDe}`);
  const g3 = ok(w.A('adminGetExam', { examId: e3 }));
  ok(w.A('adminSaveExam', { exam: Object.assign({}, g3.exam, { trangThai: 'DONG' }), questions: g3.questions }));
  const p2 = w.apply(30);
  chk('đóng đề SAU_HAN rồi bấm lại: 2 câu của đề đó được đưa vào', () => { nhom.moSauHan.forEach((m) => assert(w.pool().CO.has(m), 'thiếu ' + m)); eq(p2.ma.slice().sort(), nhom.moSauHan.slice().sort(), 'chỉ đưa 2 câu đó'); });
});

tc('7', 'hai câu giống hệt không hình đi cùng phía; có hình thì xét như hai câu khác nhau', (chk, log) => {
  const cap = (so, o, nhan) => { const r = []; for (let i = 0; i < so; i++) { const c = Object.assign({ phan: 1, ch: 0, bai: 0, muc: 'Hiểu', dapAn: 'ABCD'[i % 4], noiDung: `Cặp ${nhan} số ${i}: tính chu kì con lắc.`, opts: ['1 s', '2 s', '3 s', '4 s'] }, o); r.push(K.row(c), K.row(c)); } return r; };
  const pairs = (rows) => { const out = []; for (let i = 0; i < rows.length; i += 2) out.push([rows[i][0], rows[i + 1][0]]); return out; };
  const tach = (w, ps) => ps.filter(([x, y]) => w.pool().CO.has(x) !== w.pool().CO.has(y)).length;
  const r1 = cap(20, {}, 'trơn'), w1 = world(r1); w1.apply(30);
  log(`20 cặp không hình: tách ${tach(w1, pairs(r1))} cặp, để dành ${40 - w1.pool().CO.size}/40 (cần 12)`);
  chk('không hình: không cặp nào bị tách', () => eq(tach(w1, pairs(r1)), 0, 'số cặp tách'));
  chk('để dành ≈ 12 (±1)', () => assert(Math.abs(40 - w1.pool().CO.size - 12) <= 1, String(40 - w1.pool().CO.size)));
  const r2 = cap(20, { hinh: true }, 'hình'), w2 = world(r2); w2.apply(30);
  log(`20 cặp có hình: tách ${tach(w2, pairs(r2))} cặp, để dành ${40 - w2.pool().CO.size}/40`);
  chk('có hình: xét riêng từng câu (có cặp bị tách, để đúng 12)', () => { assert(tach(w2, pairs(r2)) > 0, 'không cặp nào tách'); eq(40 - w2.pool().CO.size, 12, 'để dành'); });
  chk('một bản đã ở luyện tập → bản kia cũng vào', () => {
    const w3 = world(r1), ps = pairs(r1); w3.them(ps.map((x) => x[0]).slice(0, 8)); const p = w3.plan(30);
    ps.slice(0, 8).forEach(([, y]) => assert(p.ma.includes(y), 'bản giống ' + y + ' còn để dành'));
  });
  chk('một bản thầy đã tắt (chưa ai luyện) → bản kia không vào', () => {
    const w4 = world(r1), ps = pairs(r1); w4.them([ps[0][0], ps[1][0], ps[2][0]]); w4.tat([ps[0][0], ps[1][0], ps[2][0]]); const p = w4.plan(30);
    eq([ps[0][1], ps[1][1], ps[2][1]].filter((m) => p.ma.includes(m)), [], 'bản giống của câu tắt bị đưa vào');
  });
  chk('cùng chữ khác đáp án: hai câu khác nhau', () => {
    const r = []; for (let i = 0; i < 20; i++) { const c = { phan: 1, ch: 0, bai: 0, muc: 'Hiểu', noiDung: `Khác đáp án ${i}.`, opts: ['1', '2', '3', '4'] }; r.push(K.row(Object.assign({ dapAn: 'A' }, c)), K.row(Object.assign({ dapAn: 'B' }, c))); }
    const w = world(r); w.apply(30); assert(tach(w, pairs(r)) > 0, 'không cặp nào tách'); eq(40 - w.pool().CO.size, 12, 'để dành');
  });
  chk('cặp giống hệt nằm ở hai bài khác nhau cũng cùng phía', () => {
    const r = []; for (let i = 0; i < 20; i++) { const c = { phan: 1, ch: 0, muc: 'Hiểu', dapAn: 'A', noiDung: `Hai bài ${i}.`, opts: ['1', '2', '3', '4'] }; r.push(K.row(Object.assign({ bai: 0 }, c)), K.row(Object.assign({ bai: 1 }, c))); }
    const w = world(r); w.apply(30); log(`20 cặp giống hệt ở hai bài: tách ${tach(w, pairs(r))} cặp`);
    eq(tach(w, pairs(r)), 0, 'số cặp tách');
  });
});

tc('8', 'nhãn luyenTap và bộ lọc Luyện tập đúng, số khớp; "Đưa cả" không đổi theo bộ lọc này', (chk, log) => {
  const rows = bai([20, 6, 6]).concat(bai([10, 2, 2], { ch: 1 })), w = world(rows), ds = w.of('TN', 10);
  w.them(ds); w.tat(ds.slice(0, 3));
  const L = (f, extra) => ok(w.A('adminBankList', Object.assign({ filter: f, page: 1, size: 100 }, extra)));
  const all = L({}), chua = L({ luyenTap: 'CHUA' }), co = L({ luyenTap: 'CO' });
  chk('số câu ba mức', () => { eq([all.tong, chua.tong, co.tong], [46, 39, 7], 'tổng'); eq([all.items.length, chua.items.length, co.items.length], [46, 39, 7], 'items'); });
  chk('nhãn từng câu', () => all.items.forEach((x) => eq(x.luyenTap, ds.slice(0, 3).includes(x.maKho) ? 'TAT' : ds.includes(x.maKho) ? 'CO' : '', x.maKho)));
  chk('tongDua không xét ô Luyện tập', () => eq([all.tongDua, chua.tongDua, co.tongDua], [46, 46, 46], 'tongDua'));
  chk('adminPracticePlan bỏ qua khóa luyenTap', () => { const a = w.plan(30); eq(w.plan(30, { luyenTap: 'CO' }).ma, JSON.parse(J(a.ma)), 'CO'); eq(w.plan(30, { luyenTap: 'CHUA' }).ma, JSON.parse(J(a.ma)), 'CHUA'); });
  chk('kết hợp bộ lọc chương', () => { const ch = rows[rows.length - 1][col('Chương')]; eq([L({ chuong: [ch], luyenTap: 'CHUA' }).tong, L({ chuong: [ch], luyenTap: 'CO' }).tong], [14, 0], 'chương 2'); });
  chk('nhãn cập nhật ngay sau khi tắt thêm', () => { w.tat([ds[5]]); eq(L({ luyenTap: 'CO' }).tong, 6, 'sau tắt'); eq(L({}).items.find((x) => x.maKho === ds[5]).luyenTap, 'TAT', 'nhãn'); });
  chk('lấy đề gốc cũng trả nhãn', () => { const s = ok(w.A('adminBankSource', { nguon: 'Nguồn mẫu A' })); eq(s.items.filter((x) => x.luyenTap === 'CO').length, 6, 'CO'); eq(s.items.filter((x) => x.luyenTap === 'TAT').length, 4, 'TAT'); });
  chk('luyện tập tắt ở Cài đặt: nhãn và bộ lọc vẫn chạy', () => { K.setSetting(w.g, { CHO_LUYEN_TAP: 'KHONG' }); eq(L({ luyenTap: 'CO' }).tong, 6, 'CO'); assert(w.plan(30).ma.length > 0); });
  log('tổng/chưa/đang = ' + [all.tong, chua.tong, co.tong].join('/'));
});

tc('9', 'ma trận: đủ câu mới → 0 câu luyện tập; thiếu → lấy thêm, báo đúng; "Chưa ở luyện tập" → không lấy, báo thiếu', (chk, log) => {
  const rows = bai([30, 8, 8]), w = world(rows);
  const pool = w.of('TN', 20).concat(w.of('DS', 4), w.of('TL', 5)); w.them(pool);
  const M = (so, extra) => ok(w.A('adminBankMatrix', Object.assign({ so, filter: {} }, extra)));
  const trong = (m) => w.dem(m.maKho.filter((x) => pool.includes(x)));
  chk('đủ câu mới (10/4/3), 20 lần thử: 0 câu đang ở luyện tập', () => { for (let s = 1; s <= 20; s++) { const m = M({ TN: 10, DS: 4, TL: 3 }, { seed: s }); eq(trong(m), { TN: 0, DS: 0, TL: 0 }, 'seed ' + s); eq(tri(m.daLuyen), { TN: 0, DS: 0, TL: 0 }, 'daLuyen'); eq(m.maKho.length, 17, 'số câu'); } });
  chk('thiếu: lấy thêm và báo đúng từng phần', () => { const m = M({ TN: 15, DS: 6, TL: 4 }); eq(m.maKho.length, 25, 'số câu'); eq(trong(m), { TN: 5, DS: 2, TL: 1 }, 'lấy từ luyện tập'); eq(tri(m.daLuyen), { TN: 5, DS: 2, TL: 1 }, 'daLuyen'); eq(tri(m.thieu), { TN: 0, DS: 0, TL: 0 }, 'thieu'); log('thiếu câu mới: daLuyen ' + J(m.daLuyen)); });
  chk('bật CHUA: không lấy, báo thiếu', () => { const m = M({ TN: 15, DS: 6, TL: 4 }, { luyenTap: 'CHUA' }); eq(trong(m), { TN: 0, DS: 0, TL: 0 }, 'lấy từ luyện tập'); eq(tri(m.thieu), { TN: 5, DS: 2, TL: 1 }, 'thieu'); eq(tri(m.daLuyen), { TN: 0, DS: 0, TL: 0 }, 'daLuyen'); }); // giao diện gửi luyenTap ở cấp ngoài (ghi từ yêu cầu thật)
  chk('thứ tự số lần xuất hiện: mới (0) < đề 1 lần = luyện tập (1) < cả hai (2)', () => {
    const rs = bai([20, 0, 0]), w2 = world(rs), d = w2.of('TN', 20);
    const moi = d.slice(0, 5), chiDe = d.slice(5, 10), chiLt = d.slice(10, 15), caHai = d.slice(15);
    w2.de(chiDe.concat(caHai), { trangThai: 'DONG' }); w2.them(chiLt.concat(caHai));
    const dem = { chiDe: 0, chiLt: 0 };
    for (let s = 1; s <= 30; s++) {
      const m = ok(w2.A('adminBankMatrix', { so: { TN: 10, DS: 0, TL: 0 }, seed: s })).maKho;
      assert(moi.every((x) => m.includes(x)), 'seed ' + s + ' bỏ sót câu mới'); assert(!m.some((x) => caHai.includes(x)), 'seed ' + s + ' lấy câu 2 lần khi còn câu 1 lần');
      dem.chiDe += m.filter((x) => chiDe.includes(x)).length; dem.chiLt += m.filter((x) => chiLt.includes(x)).length;
    }
    log('30 lần, 5 suất mức 1: từ đề ' + dem.chiDe + ', từ luyện tập ' + dem.chiLt); assert(dem.chiDe > 0 && dem.chiLt > 0, 'hai nhóm mức 1 không ngang nhau');
  });
  chk('câu đã tắt mà có em luyện tính là đã gặp; tắt chưa ai luyện thì không', () => {
    const rs = bai([12, 0, 0]), w3 = world(rs), d = w3.of('TN', 12);
    w3.them(d.slice(0, 6)); w3.luyen({ TN: 6 }); w3.them(d.slice(6, 9)); w3.tat(d.slice(0, 9));
    const m = ok(w3.A('adminBankMatrix', { so: { TN: 6, DS: 0, TL: 0 }, seed: 3 }));
    eq(tri(m.daLuyen), { TN: 0, DS: 0, TL: 0 }, '6 suất, đủ 6 câu chưa gặp'); eq(m.maKho.slice().sort(), d.slice(6).sort(), 'chọn');
    const m2 = ok(w3.A('adminBankMatrix', { so: { TN: 9, DS: 0, TL: 0 }, seed: 3 })); eq(m2.daLuyen.TN, 3, 'daLuyen khi lấy 9');
  });
});

tc('10', 'lấy đề gốc / đổi sang câu đề / trang soạn đề báo đúng câu đã ở luyện tập; lưu đề xong câu ẩn khỏi luyện tập', (chk, log) => {
  const rows = bai([12, 3, 3]), w = world(rows);
  const pool = w.of('TN', 6).concat(w.of('DS', 1), w.of('TL', 2)); w.them(pool);
  const src = ok(w.A('adminBankSource', { nguon: 'Nguồn mẫu A' }));
  chk('lấy đề gốc: daLuyen theo phần', () => eq(tri(src.daLuyen), { TN: 6, DS: 1, TL: 2 }, 'daLuyen'));
  const chon = [pool[0], pool[1], w.of('TN', 12)[11], w.of('DS', 3)[2]];
  const q = ok(w.A('adminBankToQuestions', { maKho: chon }));
  chk('adminBankToQuestions.daLuyen', () => eq(q.daLuyen.slice().sort(), [pool[0], pool[1]].sort(), 'daLuyen'));
  const tong = () => ok(w.g.call('practiceMeta', { token: w.sTok })).cay.reduce((s, x) => s + x.dem.TN + x.dem.DS + x.dem.TL, 0);
  const truoc = tong();
  const id = ok(w.A('adminSaveExam', { exam: { tieuDe: 'Đề có câu đã luyện', thoiGian: 15, trangThai: 'MO', hienLoiGiai: 'NGAY' }, questions: q.questions })).id;
  chk('lưu đề không bị chặn; adminGetExam.daLuyen', () => eq(ok(w.A('adminGetExam', { examId: id })).daLuyen.slice().sort(), [pool[0], pool[1]].sort(), 'daLuyen'));
  chk('câu trong đề ẩn khỏi luyện tập', () => { eq([truoc, tong()], [9, 7], 'số câu học sinh luyện được'); for (let i = 0; i < 10; i++) { const s = ok(w.g.call('practiceStart', { token: w.sTok, kieu: 'TU_TAO', so: { TN: 5 }, phut: 5 })); assert(!payload(s.attemptToken).qids.some((x) => chon.includes(x)), 'lộ câu đang trong đề'); } });
  log(`đề gốc daLuyen ${J(src.daLuyen)}; học sinh luyện được ${truoc} → ${tong()}`);
});

tc('11', 'vượt 3000: máy chủ trả số sẽ đưa, số đang bật, giới hạn (chặn ở giao diện — xem e2e)', (chk, log) => {
  const w = world(K.bigRows(4200)); const p = w.plan(30);
  log(`kho 4200: 30% đưa ${p.ma.length}, đang bật ${p.dangBat}, tối đa ${p.toiDa}`);
  chk('toiDa/dangBat', () => eq([p.dangBat, p.toiDa], [0, 3000], 'số'));
  w.them(p.ma); const p2 = w.plan(20);
  log(`sau khi đưa: đang bật ${p2.dangBat}; chọn 20% đưa thêm ${p2.ma.length} → ${p2.dangBat + p2.ma.length}`);
  chk('dangBat đúng bằng số đang bật', () => eq(p2.dangBat, w.pool().CO.size, 'dangBat'));
  chk('dangBat + đưa vượt 3000 ở 20%', () => assert(p2.dangBat + p2.ma.length > 3000));
  chk('dangBat không tính câu đã tắt', () => { w.tat([...w.pool().CO].slice(0, 100)); eq(w.plan(20).dangBat, p2.dangBat - 100, 'dangBat'); });
});

tc('12', 'học sinh gọi adminPracticePlan bị chặn; dữ liệu trả cho học sinh không đổi', (chk, log) => {
  const rows = bai([12, 3, 3]), w = world(rows), cu = world(rows, { code: codeCu() });
  chk('học sinh / không đăng nhập / token rác bị chặn', () => [w.sTok, '', 'a.b', undefined].forEach((t) => { const r = w.g.call('adminPracticePlan', { token: t, filter: {}, tiLe: 30 }); assert(!r.ok && !r.data, J(r).slice(0, 200)); }));
  const r = w.g.call('adminPracticePlan', { token: w.sTok, filter: {} }); log('lỗi trả cho học sinh: ' + r.error);
  const shape = (o) => (Array.isArray(o) ? (o.length ? [shape(o[0])] : []) : o && typeof o === 'object' ? Object.keys(o).sort().reduce((a, k) => { a[k] = shape(o[k]); return a; }, {}) : typeof o);
  [w, cu].forEach((x) => x.them(x.of('TN', 8).concat(x.of('DS', 2))));
  const hs = (x) => {
    const meta = ok(x.g.call('practiceMeta', { token: x.sTok }));
    const s = ok(x.g.call('practiceStart', { token: x.sTok, kieu: 'TU_TAO', so: { TN: 5 }, phut: 5 }));
    const res = ok(x.g.call('submitExam', { token: x.sTok, attemptToken: s.attemptToken, answers: { 1: 'A' } }));
    const boot = ok(x.g.call('bootstrap', { token: x.sTok }));
    return { meta, s: shape(s), res: shape(res), boot: shape(boot), raw: J([meta, s, res, boot]) };
  };
  const a = hs(w), b = hs(cu);
  chk('practiceMeta giống hệt 1.22.0', () => eq(a.meta, JSON.parse(J(b.meta)), 'meta'));
  ['s', 'res', 'boot'].forEach((k) => chk('cấu trúc ' + k + ' giống 1.22.0', () => eq(a[k], JSON.parse(J(b[k])), k)));
  const khoa = (x) => [...new Set(x.raw.match(/"(luyenTap|daLuyen|tongDua)"\s*:\s*[^,}\]]*/g) || [])];
  chk('không có trường luyenTap/daLuyen/tongDua nào mới so với 1.22.0', () => eq(khoa(a), khoa(b), 'trường'));
});

tc('14', 'đo: kho 15 000 câu, 3000 câu luyện tập (giả lập Node, KHÔNG phải Apps Script thật)', (chk, log) => {
  const rows = K.bigRows(15000);
  const dung = (code) => {
    const w = world(rows, { code });
    const ma = rows.filter((r, i) => i % 5 === 0).map((r) => r[0]).slice(0, 3000);
    w.them(ma);
    for (let i = 0; i < 20; i++) w.luyen({ TN: 10, DS: 2, TL: 3 });
    return w;
  };
  const xoa = (w) => Object.keys(w.g._cache).forEach((k) => delete w.g._cache[k]);
  const do_ = (w, a, b, lanh) => {
    const ms = []; let st;
    for (let i = 0; i < 6; i++) {
      if (lanh) xoa(w); w.g._resetStats(); const t = process.hrtime.bigint(); ok(w.A(a, b)); const d = Number(process.hrtime.bigint() - t) / 1e6;
      if (lanh || i) ms.push(d);
      const s = w.g._stats; st = `đọc trang ${J(s.reads)}, ô ${J(s.cells)}, mở kho ${s.openById}, cache ${s.cacheCalls}`;
    }
    ms.sort((x, y) => x - y); return { ms: Math.round(ms[Math.floor(ms.length / 2)]), st };
  };
  const moi = dung(), cu = dung(codeCu());
  const viec = [['mở danh sách', 'adminBankList', { filter: {}, page: 1, size: 20 }], ['tạo ma trận 18-4-6', 'adminBankMatrix', { so: { TN: 18, DS: 4, TL: 6 }, seed: 1 }], ['tính tỉ lệ', 'adminPracticePlan', { filter: {} }], ['tính tỉ lệ + ma (30%)', 'adminPracticePlan', { filter: {}, tiLe: 30 }]];
  const chay = (nhan) => viec.forEach(([ten, a, b]) => [true, false].forEach((lanh) => {
    if (nhan && a === 'adminBankList') return;
    const n = do_(moi, a, b, lanh), o = a === 'adminPracticePlan' ? null : do_(cu, a, b, lanh);
    log(`${nhan}${ten} [${lanh ? 'đệm trống' : 'có đệm'}]: 1.23.0 ${n.ms} ms; 1.22.0 ${o ? o.ms + ' ms' : 'không có lệnh'}`);
    if (lanh) log(`    1.23.0: ${n.st}`); if (lanh && o) log(`    1.22.0: ${o.st}`);
  }));
  chay('');
  [moi, cu].forEach((w) => w.tat([...w.pool().CO].slice(0, 50)));
  chay('(có 50 câu đã tắt) ');
  chk('đo đủ: 3000 câu trong LuyenTap', () => eq([moi.pool().CO.size, cu.pool().CO.size], [2950, 2950], 'sau khi tắt 50'));
});

console.log(truot ? `\n${truot} TC KHÔNG ĐẠT (phía máy chủ)` : '\nPhía máy chủ: mọi TC ĐẠT');
