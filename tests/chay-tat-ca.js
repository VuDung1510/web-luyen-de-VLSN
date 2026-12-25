// Chạy mọi kiểm thử bằng một lệnh, nhiều bộ cùng lúc, mỗi bộ một cổng và một máy chủ giả riêng.
//   node tests/chay-tat-ca.js                 cả kiểm thử máy chủ (*.test.js) lẫn giao diện (*.e2e.js)
//   node tests/chay-tat-ca.js --nhanh         chỉ *.test.js (khoảng nửa phút)
//   node tests/chay-tat-ca.js pha12 so-tay    chỉ các file có tên chứa một trong các chữ này
// Biến môi trường:
//   LIBS_DIR=<node_modules có jszip, xlsx, katex, chart.js>  thiếu thì các bộ cần thư viện được ghi BỎ QUA (không tính là đạt)
//   VIEC=4          số bộ chạy cùng lúc (mặc định: số nhân CPU + 2)
//   CONG_DAU=8810   cổng đầu tiên (mỗi bộ giao diện dùng 1–6 cổng); đổi khi chạy hai lượt cùng lúc
//   NHAT_KY=<thư mục>  nơi ghi nhật ký và ảnh chụp (mặc định: thư mục tạm của máy, không ghi vào repo)
// Mã thoát 0 khi không có lỗi MỚI. Lỗi đã biết từ trước khai ở BIET_TRUOC, kèm lý do; bộ đó đạt trở lại thì báo để gỡ khỏi danh sách.
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = __dirname;
const LIBS = process.env.LIBS_DIR || '';
const OUT = path.resolve(process.env.NHAT_KY || path.join(os.tmpdir(), 'vlsn-kiem-thu'));
const VIEC = +process.env.VIEC || Math.max(2, os.cpus().length + 2); // bộ giao diện chủ yếu là chờ, nên chạy nhiều hơn số nhân
const args = process.argv.slice(2);
const NHANH = args.includes('--nhanh');
const LOC = args.filter((a) => !a.startsWith('--'));
const HAN_MS = 10 * 60000;

// Bộ giao diện không tự bật máy chủ: cần dev-server với các biến sau.
// BO_CO=cuonLich: giả máy chủ trước 1.24.0, để hai trang Chuỗi ngày và Thử thách (chỉ còn hiện với máy chủ cũ) vẫn được thử.
const MAY_CHU = {
  'e2e.js': {}, 'bank.e2e.js': {}, 'docx.e2e.js': {}, 'pha1-r1.e2e.js': {}, 'pha10.e2e.js': {}, 'pha11.e2e.js': {},
  'pha8.e2e.js': { KHO_SOAT: '1' },
  'pha12.e2e.js': { HS_MAU: '20', BO_CO: 'cuonLich' }, 'pha12-kiem-thu.e2e.js': { HS_MAU: '20', BO_CO: 'cuonLich' },
  'pha13.e2e.js': { HS_MAU: '20' }, 'pha13-kiem-thu.e2e.js': { HS_MAU: '20' },
  'pha14.e2e.js': { HS_MAU: '20' }, 'pha14-kiem-thu.e2e.js': { HS_MAU: '20' },
  'pha15.e2e.js': { HS_MAU: '20' },
  'pha16.e2e.js': { HS_MAU: '8' }, 'pha16-kiem-thu.e2e.js': { HS_MAU: '8' },
  'pha17.e2e.js': { HS_MAU: '8' }, 'pha17-kiem-thu.e2e.js': { HS_MAU: '8' },
  'pha18.e2e.js': { HS_MAU: '8', BANK_ROWS: '600' }, 'pha18-kiem-thu.e2e.js': { HS_MAU: '8', BANK_ROWS: '600' },
  'pha19.e2e.js': { HS_MAU: '8', BANK_ROWS: '600', BO_CO: 'cuonLich' },
  'pha22.e2e.js': { HS_MAU: '8', BANK_ROWS: '600' },  'pha22-kiem-thu.e2e.js': { HS_MAU: '8', BANK_ROWS: '600' },
  'pha23.e2e.js': { HS_MAU: '8', BANK_ROWS: '600' }, 'pha23-kiem-thu.e2e.js': { HS_MAU: '8', BANK_ROWS: '600' }
};
const CAN_LIBS = ['docx.test.js', 'pha3-kiem-thu.test.js', 'pha6b-hinh-kiem-thu.test.js'];

// Trượt từ trước, đã biết lý do. Đừng thêm vào đây để che lỗi mới.
const BIET_TRUOC = {
  'pha5.test.js': 'TC-5.1: danh sách mã màu chốt ở Pha 5, chưa có các màu thêm hợp lệ từ Pha 7–19 (vàng vinh danh, huy hiệu, lịch…)'
};

let congKe = +process.env.CONG_DAU || 8810; // 8780–8809 để dành cho dev-server chạy tay
const cong = () => congKe++;

function chay(file, env, argv) {
  return new Promise((xong) => {
    const log = path.join(OUT, file + '.log');
    const fd = fs.openSync(log, 'w');
    const t0 = Date.now();
    const p = spawn(process.execPath, [path.join(DIR, file)].concat(argv || []), { env, stdio: ['ignore', fd, fd] });
    const han = setTimeout(() => { fs.writeSync(fd, '\nQUÁ HẠN ' + HAN_MS / 60000 + ' phút\n'); p.kill('SIGKILL'); }, HAN_MS);
    p.on('exit', (code) => { clearTimeout(han); fs.closeSync(fd); xong({ file, code, giay: Math.round((Date.now() - t0) / 1000), log }); });
  });
}

function batMayChu(port, env) {
  return new Promise((xong, loi) => {
    const p = spawn(process.execPath, [path.join(DIR, 'dev-server.js'), String(port)], { env: Object.assign({}, process.env, { PORT: String(port) }, env), stdio: ['ignore', 'pipe', 'pipe'] });
    let ra = '';
    const han = setTimeout(() => { p.kill(); loi(new Error('dev-server không khởi động: ' + ra)); }, 60000);
    const nghe = (d) => {
      ra += d;
      const m = /mật khẩu: ([^)\n]+)\)/.exec(ra);
      if (m) { clearTimeout(han); xong({ p, pw: m[1] }); }
    };
    p.stdout.on('data', nghe); p.stderr.on('data', nghe);
    p.on('exit', () => { clearTimeout(han); loi(new Error('dev-server thoát sớm: ' + ra)); });
  });
}

async function motBo(file) {
  if (CAN_LIBS.includes(file) && !LIBS) return { file, boQua: 'thiếu LIBS_DIR' };
  const anh = path.join(OUT, 'anh', file.replace(/\.js$/, ''));
  fs.mkdirSync(anh, { recursive: true });
  const env = Object.assign({}, process.env, { SHOTS: anh });
  if (LIBS) env.KATEX_DIST = path.join(LIBS, 'katex', 'dist');
  if (/\.test\.js$/.test(file)) return chay(file, env);
  // mọi biến cổng mà bộ này đọc (PORT, PORT_NEW, PORT_150…) đều được cấp một cổng riêng
  new Set(['PORT'].concat(fs.readFileSync(path.join(DIR, file), 'utf8').match(/\bPORT_[A-Z0-9]+\b/g) || [])).forEach((k) => { env[k] = String(cong()); });
  if (!MAY_CHU[file]) return chay(file, env, file === 'pha15-kiem-thu.e2e.js' || file === 'pha19-kiem-thu.e2e.js' ? [anh] : []);
  const mc = await batMayChu(+env.PORT, MAY_CHU[file]);
  try { return await chay(file, Object.assign(env, { ADMIN_PW: mc.pw }), [anh]); } finally { mc.p.kill(); }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let ds = fs.readdirSync(DIR).filter((f) => /\.test\.js$/.test(f) || (!NHANH && /(^|\.)e2e\.js$/.test(f)));
  if (LOC.length) ds = ds.filter((f) => LOC.some((x) => f.includes(x)));
  // bộ giao diện lâu hơn: chạy trước để đỡ phải chờ ở cuối
  ds.sort((a, b) => /e2e/.test(b) - /e2e/.test(a) || fs.statSync(path.join(DIR, b)).size - fs.statSync(path.join(DIR, a)).size);
  const kq = [];
  const t0 = Date.now();
  await Promise.all(Array.from({ length: VIEC }, async () => {
    while (ds.length) {
      const f = ds.shift();
      const r = await motBo(f).catch((e) => ({ file: f, code: -1, giay: 0, log: '', loi: e.message }));
      kq.push(r);
      const biet = BIET_TRUOC[f];
      const nhan = r.boQua ? 'BỎ QUA' : r.code === 0 ? (biet ? 'ĐẠT (gỡ khỏi BIET_TRUOC)' : 'đạt') : biet ? 'lỗi đã biết' : 'TRƯỢT';
      console.log(`${nhan.padEnd(12)} ${f} ${r.boQua || r.loi || (r.giay + ' giây')}${biet && r.code ? ' — ' + biet : ''}`);
    }
  }));
  const truot = kq.filter((r) => !r.boQua && r.code !== 0 && !BIET_TRUOC[r.file]);
  const dem = (f) => kq.filter(f).length;
  console.log(`\n${kq.length} bộ trong ${Math.round((Date.now() - t0) / 1000)} giây: ${dem((r) => r.code === 0)} đạt, ${truot.length} trượt, ${dem((r) => r.code && BIET_TRUOC[r.file])} lỗi đã biết, ${dem((r) => r.boQua)} bỏ qua. Nhật ký: ${OUT}`);
  truot.forEach((r) => console.log('  TRƯỢT ' + r.file + '  ' + r.log));
  process.exit(truot.length ? 1 : 0);
})();
