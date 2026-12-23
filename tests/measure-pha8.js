// Đo kích thước chỉ mục kho (TC-8.13): Code.gs 1.8.0 (chỉ mục v1) so với Code.gs hiện tại (v2, chính + phụ).
// node tests/measure-pha8.js   — kho giả 13 000 hàng tự sinh (không phải nội dung kho thật).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');
const { createContext } = require('./gas-shim');
const K = require('./fixtures/kho-gia');

const BASE = process.env.BASE || 'aa4f7a0'; // commit cuối của Code.gs 1.8.0 trước Pha 8
const old = path.join(os.tmpdir(), 'Code-1.8.0-do-pha8.gs');
fs.writeFileSync(old, execSync(`git show ${BASE}:apps-script/Code.gs`, { cwd: path.join(__dirname, '..') }));

function varied(n, badPct) {
  let s = 777;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32
  const am = ['vật', 'khối', 'lượng', 'nhiệt', 'độ', 'áp', 'suất', 'thể', 'tích', 'khí', 'lí', 'tưởng', 'dòng', 'điện', 'từ', 'trường', 'cảm', 'ứng', 'hạt', 'nhân', 'phóng', 'xạ', 'năng', 'lượng', 'công', 'suất', 'bình', 'chứa', 'pittông', 'xilanh'];
  const rows = [];
  for (let i = 0; i < n; i++) {
    const phan = [1, 1, 1, 2, 3][i % 5];
    const words = Array.from({ length: 40 }, () => am[Math.floor(rnd() * am.length)]).join(' ');
    const bad = rnd() < badPct;
    rows.push(K.row({ phan, cau: (i % 40) + 1, ch: i % 3, bai: i % 2, nguon: 'Nguồn ' + (i % 300),
      dapAn: bad ? '' : phan === 1 ? 'ABCD'[i % 4] : phan === 2 ? 'a) Đúng b) Sai c) Đúng d) Sai' : '1,5',
      noiDung: `Câu ${i + 1}. Một ${words} với $p_{1}V_{1} = p_{2}V_{2}$ và $\\Delta U = A + Q$.` }));
  }
  return rows;
}
const mb = (b) => (b / 1048576).toFixed(2) + ' MB';
for (const bad of [0.72, 0.1]) {
  const rows = varied(13000, bad);
  const out = [];
  for (const [ten, cp] of [['1.8.0 (v1)', old], ['hiện tại (v2)', null]]) {
    const g = createContext({ quiet: true, codePath: cp || undefined });
    g.setup();
    K.install(g, { rows });
    g.__MEMO();
    const pk = g.bankBuildIndex_();
    if (g.bankSplit_) {
      const sp = g.bankSplit_(pk);
      const a = Buffer.byteLength(sp.dau || sp.chinh, 'utf8'), b = Math.max(0, ...(sp.khoi || [sp.phu]).map((x) => Buffer.byteLength(x, 'utf8')));
      out.push(`${ten}: chính ${a} byte (${mb(a)}) + phụ ${b} byte (${mb(b)})`);
    } else {
      const b = Buffer.byteLength(JSON.stringify(pk), 'utf8');
      out.push(`${ten}: ${b} byte (${mb(b)})`);
    }
  }
  // vòng 2 (R-2): "nền" danh sách soát (đệm rvb_<thế hệ>), cũng phải dưới 2 MB để đệm được
  {
    const g = createContext({ quiet: true });
    g.setup();
    K.install(g, { rows });
    g.__MEMO();
    const base = g.reviewBase_();
    const n = Buffer.byteLength(JSON.stringify(Object.assign({}, base, { gen: undefined })), 'utf8');
    out.push(`nền Soát câu ${n} byte (${mb(n)})`);
  }
  console.log(`13 000 hàng, ${Math.round(bad * 100)} % hàng chưa có đáp án — ` + out.join(' · '));
}
fs.unlinkSync(old);
