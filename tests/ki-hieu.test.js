// Kiểm thử chuẩn hóa kí hiệu khi hiển thị: chuanToan(), chỉ số viết thường, phông Symbol cũ, ghi chú giáo viên (assets/js/common.js).
// node tests/ki-hieu.test.js   (có gói katex trong LIBS_DIR thì kiểm thêm KaTeX hiển thị được)
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const mem = { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
function nap() {
  const window = { APP_CONFIG: { API_URL: 'x' } };
  const ctx = { window, document: { addEventListener() {}, documentElement: {} }, localStorage: mem, sessionStorage: mem, setTimeout: () => 0, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'common.js'), 'utf8'), ctx);
  window.App.cuaSo = window;
  return window.App;
}
const App = nap(), { rich, chuanToan, richGon } = App;
let katex = null;
try { katex = require(path.join(process.env.LIBS_DIR || '', 'katex')); } catch (e) { try { katex = require('katex'); } catch (e2) { /* không có gói: bỏ qua phần KaTeX */ } }

let passed = 0;
function t(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); } catch (e) { console.error('  ✗ ' + name + '\n    ' + (e.stack || e)); process.exitCode = 1; }
}
const P = (n) => String.fromCharCode(0xF000 + n);

console.log('Công thức LaTeX:');
t('mũ đặt sau khoảng cách mỏng', () => assert.strictEqual(chuanToan('25\\,^{\\circ}\\text{C}'), '25\\,{}^{\\circ}\\text{C}'));
t('ngoặc thừa sau dấu phẩy thập phân', () => assert.strictEqual(chuanToan('7,{25.10}^{-3}'), '7{,}25.10^{-3}'));
t('phẩy thập phân giữ như cũ', () => assert.strictEqual(chuanToan('2,67'), '2{,}67'));
t('max/min/tan đứng, kể cả trong chỉ số', () => {
  assert.strictEqual(chuanToan('v_{max}').replace(/ /g, ''), 'v_{\\max}');
  assert.strictEqual(chuanToan('tan\\alpha').replace(/ /g, ''), '\\tan\\alpha');
  assert.strictEqual(chuanToan('\\text{max}'), '\\text{max}');
  assert.strictEqual(chuanToan('\\max'), '\\max');
});
t('chữ tiếng Việt trong công thức thành chữ đứng', () => {
  assert.strictEqual(chuanToan('W_{đ}'), 'W_{\\text{đ}}');
  assert.strictEqual(chuanToan('W_đ'), 'W_{\\text{đ}}');
  assert.strictEqual(chuanToan('Q_{tỏa ra}'), 'Q_{\\text{tỏa ra}}');
  assert.strictEqual(chuanToan('F tăng'), 'F \\text{ tăng}');
  assert.strictEqual(chuanToan('\\text{của vật}'), '\\text{của vật}');
  assert.strictEqual(chuanToan('a × b ÷ λ'), 'a × b ÷ λ');
});
t('dấu nằm trong \\mathcal', () => assert.strictEqual(chuanToan('U\\mathcal{= E -}Ir'), 'U=\\mathcal{E}-Ir'));
t('phần trăm không nuốt phần sau', () => { assert.strictEqual(chuanToan('H=80% x'), 'H=80\\% x'); assert.strictEqual(chuanToan('80\\%'), '80\\%'); });
t('phân số trong dòng to; trong số mũ, chỉ số, phân số khác thì giữ', () => {
  assert.strictEqual(chuanToan('v = \\frac{s}{t} + \\sqrt{\\frac{k}{m}}'), 'v = \\dfrac{s}{t} + \\sqrt{\\dfrac{k}{m}}');
  assert.strictEqual(chuanToan('e^{-\\frac{t}{T}} + \\frac{a}{b}'), 'e^{-\\frac{t}{T}} + \\dfrac{a}{b}');
  assert.strictEqual(chuanToan('\\frac{\\frac{a}{b}}{c}\\frac{1}{2}'), '\\dfrac{\\frac{a}{b}}{c}\\dfrac{1}{2}');
  assert.strictEqual(chuanToan('2^\\frac12 x_1\\frac12\\frac12'), '2^\\frac12 x_1\\dfrac12\\dfrac12');
  assert.strictEqual(chuanToan('\\left\\{ \\frac{a}{b} \\right\\}'), '\\left\\{ \\dfrac{a}{b} \\right\\}');
});
if (katex) {
  t('KaTeX hiển thị được mọi ca trên', () => ['25\\,^{\\circ}\\text{C}', '7,{25.10}^{-3}', 'v_{max}', 'v_max', 'W_đ', 'Q_{tỏa ra}', '4200\\ \\text{J/(kg·K)}', 'U\\mathcal{= E -}Ir', 'x\\RightarrowT', 'H=80% x', '_{-1}^{\\mspace{6mu} 0}e']
    .forEach((x) => katex.renderToString(chuanToan(x), { throwOnError: true, strict: false })));
  t('chữ đứng: chỉ số không bị kéo lệch vào chân chữ', () => {
    Object.assign(App.cuaSo, { katex, renderMathInElement() {} });
    App.math({ querySelectorAll: () => [] });
    ['V_1', 'F_{2}', 'T_0', 'P_1', 'W_1'].forEach((x) => assert.ok(!/margin-left:-0\.(?!0[0-3])/.test(katex.renderToString(x, { output: 'html' })), x));
    katex.renderToString('\\lambda_1 \\omega^2 \\varphi \\Phi', { throwOnError: true });
  });
} else console.log('  (không có gói katex, bỏ qua phần hiển thị)');

console.log('Chỉ số viết thường:');
t('X1, x2, V0, p1V1', () => {
  assert.strictEqual(rich('Cho X1 và X2'), 'Cho X<sub>1</sub> và X<sub>2</sub>');
  assert.strictEqual(rich('x1 = 3, x2 = 5'), 'x<sub>1</sub> = 3, x<sub>2</sub> = 5');
  assert.strictEqual(rich('V0'), 'V<sub>0</sub>');
  assert.strictEqual(rich('p1V1 = p2V2'), 'p<sub>1</sub>V<sub>1</sub> = p<sub>2</sub>V<sub>2</sub>');
});
t('bằng chứng nằm trong công thức', () => assert.strictEqual(rich('$t_{1}$ rồi t2'), '$t_{1}$ rồi t<sub>2</sub>'));
t('mơ hồ (có thể là bình phương) thì để nguyên', () => ['v2 chia r', 'sàn rộng 20 m2', 'S2'].forEach((x) => assert.strictEqual(rich(x), x)));
t('"20 m2" không thành m₂ dù đoạn có m1', () => assert.ok(!/m<sub>2/.test(rich('Vật m1 đặt trên sàn 20 m2.'))));
t('không đụng mã câu, link, ảnh, số thường, tên lớp', () => {
  ['L12C1B05-P1-00005', 'lớp 12A1', 'https://vd.vn/t1/x_1', 'Câu 1. Bài 2', 't1,5'].forEach((x) => assert.strictEqual(rich(x), x));
  assert.ok(rich('![h1](https://vd.vn/a_1/t1.png)').includes('src="https://vd.vn/a_1/t1.png" alt="h1"'));
});
t('lũy thừa, mũ âm, đơn vị', () => {
  assert.strictEqual(rich('3.10^-6 C'), '3.10<sup>−6</sup> C');
  assert.strictEqual(rich('3.10^−⁴ T'), '3.10<sup>−4</sup> T');
  assert.strictEqual(rich('s^−1'), 's<sup>−1</sup>');
  assert.strictEqual(rich('m/s2, kg/m3, 5 cm2'), 'm/s<sup>2</sup>, kg/m<sup>3</sup>, 5 cm<sup>2</sup>');
  assert.strictEqual(rich('A^1/3'), 'A^1/3');
  assert.strictEqual(rich('tăng 1^°C, 25^oC'), 'tăng 1°C, 25°C');
});
t('chỉ số gõ bằng "_"; đoạn PDF đảo chữ để nguyên', () => {
  assert.strictEqual(rich('m_A và c_đồng'), 'm<sub>A</sub> và c<sub>đồng</sub>');
  ['Q c = _m t Δ', 'k = N_AR', 'π_₂'].forEach((x) => assert.strictEqual(rich(x), x));
});
t('CO2, H2O', () => assert.strictEqual(rich('CO2 và H2O'), 'CO<sub>2</sub> và H<sub>2</sub>O'));
t('trong bảng cũng có chỉ số', () => assert.ok(/<th>t<sub>1<\/sub><\/th>/.test(rich('[BẢNG] t1 | t2\n1 | 2'))));
t('chữ học sinh vẫn được thoát HTML', () => assert.strictEqual(rich('<b>t1</b>'), '&lt;b&gt;t<sub>1</sub>&lt;/b&gt;'));

console.log('Phông Symbol cũ, ghi chú, trích câu:');
t('kí tự riêng thành Unicode', () => {
  assert.strictEqual(rich(`Q ${P(0x3E)} 0 ${P(0xDE)} ${P(0x46)} ${P(0xA3)} 1`), 'Q &gt; 0 ⇒ Φ ≤ 1');
  assert.strictEqual(rich(P(0x61) + P(0x70) + P(0x77) + P(0x44) + P(0xB0) + P(0xBC) + P(0xC4) + P(0xD1) + P(0xD5) + P(0xDB)), 'απωΔ°…⊗∇∏⇔');
  assert.strictEqual(rich(P(0xE6) + P(0xE7) + P(0xE8) + 'x' + P(0xF6) + P(0xF7) + P(0xF8)), '(x)');
});
t('ghi chú [CẦN GV KIỂM TRA]: học sinh không thấy, giáo viên thấy', () => {
  const s = 'a) Đúng. [CẦN GV KIỂM TRA] số mũ mờ.\nb) Sai.';
  assert.strictEqual(rich(s), 'a) Đúng.<br>b) Sai.');
  App.giuGhiChu = true;
  assert.ok(rich(s).includes('[CẦN GV KIỂM TRA] số mũ mờ.'));
  App.giuGhiChu = false;
});
t('lời giải chỉ có ghi chú: không hiện khung trống', () => assert.ok(!App.questionReviewHtml({ stt: 1, loai: 'TL', noiDung: 'x', dapAn: '1', loiGiai: '[CẦN GV KIỂM TRA] xem lại' }).includes('solution')));
t('trích câu không cắt giữa công thức', () => {
  assert.strictEqual(richGon('Cho bảng sau: [BẢNG] a | b 1 | 2'), 'Cho bảng sau: …');
  assert.strictEqual(richGon('Nhiệt dung $c = 4200\\ \\text{J'), 'Nhiệt dung …');
  assert.strictEqual(richGon('![](https://vd.vn/a.png) Cho $x$', 90), 'Cho $x$');
  assert.strictEqual(richGon('một hai ba', 7), 'một hai …');
});
t('thanh 0% không có vệt màu', () => assert.ok(/width:0%/.test(App.barsHtml([{ name: 'a', count: 1, pct: 0 }]))));

console.log(`\n${passed} ca đạt`);
