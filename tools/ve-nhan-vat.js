// Vẽ hình nhân vật đồng hành (Pha 10) → assets/img/nhan-vat/<huong>-<cap>.svg
// 5 hướng mới vẽ bằng mã theo nét của web thói quen (viền #0e1814, mặt cười, vầng sáng lớn dần theo cấp).
// Tinh tú, Tu tiên: hình chép từ web thói quen (giáo viên đã cho phép), nằm sẵn trong thư mục, script này không ghi đè.
// Chạy: node tools/ve-nhan-vat.js
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'assets', 'img', 'nhan-vat');
const INK = '#0e1814';
const O = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke"`;
const T = `stroke="${INK}" stroke-width="1.4" stroke-linecap="round" fill="none"`;
const f1 = (n) => +n.toFixed(1);

/* ---------- nét chung ---------- */
const c = (x, y, r, fill, extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" ${O}${extra}/>`;
const cn = (x, y, r, fill, extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}"${extra}/>`;
const e = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" ${O}${extra}/>`;
const en = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}"${extra}/>`;
const r = (x, y, w, h, rx, fill, extra = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${rx}" fill="${fill}" ${O}${extra}/>`;
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${O}${extra}/>`;
const pn = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const ln = (d, color = INK, w = 1.4, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const g = (tr, inner) => `<g transform="${tr}">${inner}</g>`;

/** Mặt cười: mắt có chấm sáng, má hồng, miệng cười. s = tỉ lệ; mood: 'vui' | 'ngu' (nhắm) | 'tron' (tròn xoe). */
function face(x, y, s = 1, mood = 'vui') {
  const ex = 5.2 * s, er = 2.1 * s;
  let eyes;
  if (mood === 'ngu') eyes = ln(`M${f1(x - ex - 2 * s)},${f1(y)} q${f1(2 * s)},${f1(1.8 * s)} ${f1(4 * s)},0 M${f1(x + ex - 2 * s)},${f1(y)} q${f1(2 * s)},${f1(1.8 * s)} ${f1(4 * s)},0`, INK, 1.3 * s);
  else {
    const rr = mood === 'tron' ? er * 1.25 : er;
    eyes = cn(x - ex, y, rr, INK) + cn(x + ex, y, rr, INK) + cn(x - ex + .7 * s, y - .8 * s, .7 * s, '#fff') + cn(x + ex + .7 * s, y - .8 * s, .7 * s, '#fff');
  }
  const blush = en(x - ex - 2.2 * s, y + 3.4 * s, 2.3 * s, 1.3 * s, '#ff8fa3', ' opacity=".55"') + en(x + ex + 2.2 * s, y + 3.4 * s, 2.3 * s, 1.3 * s, '#ff8fa3', ' opacity=".55"');
  const mouth = ln(`M${f1(x - 2.6 * s)},${f1(y + 3.2 * s)} q${f1(2.6 * s)},${f1(2.6 * s)} ${f1(5.2 * s)},0`, INK, 1.3 * s);
  return blush + eyes + mouth;
}
/** Ngôi sao nhỏ 4 cánh. */
const spark = (x, y, R, fill) => pn(`M${x},${f1(y - R)} Q${f1(x + R * .18)},${f1(y - R * .18)} ${f1(x + R)},${y} Q${f1(x + R * .18)},${f1(y + R * .18)} ${x},${f1(y + R)} Q${f1(x - R * .18)},${f1(y + R * .18)} ${f1(x - R)},${y} Q${f1(x - R * .18)},${f1(y - R * .18)} ${x},${f1(y - R)}Z`, fill);
const star5 = (x, y, R, fill, extra = '') => {
  let d = '';
  for (let j = 0; j < 10; j++) { const rr = j % 2 ? R * .5 : R, a = Math.PI * j / 5 - Math.PI / 2; d += (j ? 'L' : 'M') + f1(x + rr * Math.cos(a)) + ',' + f1(y + rr * Math.sin(a)); }
  return p(d + 'Z', fill, extra);
};
const bolt = (x, y, s, fill = '#ffd23f') => p(`M${x},${y} l${-4 * s},${9 * s} h${4 * s} l${-3 * s},${9 * s} l${9 * s},${-12 * s} h${-4.5 * s} l${3 * s},${-6 * s}z`, fill);
const shadow = (w = 26) => en(50, 93, w, 3.2, '#0e1814', ' opacity=".12"');

/** Vầng sáng theo cấp (giống web thói quen): đậm dần; cấp 7+ có vòng chấm; cấp 9+ có quầng; cấp 10 có tia. */
function aura(k, col, glow) {
  let s = cn(50, 52, 46, col, ` opacity="${(.22 + k * .03).toFixed(2)}"`);
  if (k >= 6) s += `<circle cx="50" cy="52" r="46" fill="none" stroke="${glow}" stroke-width="1.2" stroke-dasharray="1.5 5" stroke-linecap="round" opacity="${k >= 8 ? .8 : .45}"/>`;
  if (k >= 8) s += cn(50, 56, 40, glow, ' opacity=".18"');
  if (k === 9) for (let j = 0; j < 12; j++) s += `<path transform="rotate(${j * 30} 50 52)" d="M48.6,6 L50,-2 L51.4,6Z" fill="${glow}" opacity=".9"/>`;
  return s;
}
const sparks = (k, fill) => {
  const P = [[14, 24, 3], [86, 30, 2.6], [20, 78, 2.2], [84, 76, 3], [50, 8, 2.4], [8, 52, 2], [92, 54, 2.2]];
  return P.slice(0, Math.min(P.length, Math.max(0, k - 1))).map((q) => spark(q[0], q[1], q[2], fill)).join('');
};
const svg = (inner) => `<svg viewBox="-4 -6 108 108" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

/* =================== PHI HÀNH GIA =================== */
function astronaut(x, y, s, o = {}) {
  const suit = o.suit || '#f4f6fb', trim = o.trim || '#ef5350';
  let h = '';
  if (o.pack) h += r(x - 13 * s, y + 2 * s, 26 * s, 22 * s, 5, '#cfd6e3');
  h += r(x - 11 * s, y + 6 * s, 22 * s, 22 * s, 9 * s, suit); // thân
  h += r(x - 4 * s, y + 12 * s, 8 * s, 6 * s, 1.5, trim);
  h += e(x - 13 * s, y + 15 * s, 4 * s, 7 * s, suit) + e(x + 13 * s, y + 15 * s, 4 * s, 7 * s, suit); // tay
  if (o.helmet === false) {
    h += c(x, y - 4 * s, 13 * s, '#ffd9b3');
    h += p(`M${f1(x - 14 * s)},${f1(y - 6 * s)} q${f1(14 * s)},${f1(-16 * s)} ${f1(28 * s)},0 l${f1(6 * s)},${f1(1 * s)} q-2,3 -6,2z`, o.cap || '#3f6fd8');
    if (o.goggle) h += r(x - 11 * s, y - 11 * s, 22 * s, 6 * s, 3 * s, '#9fd3ff');
    h += face(x, y - 2 * s, s * .9);
    if (o.scarf) h += p(`M${f1(x - 8 * s)},${f1(y + 7 * s)} h${f1(16 * s)} l${f1(4 * s)},${f1(8 * s)} l${f1(-5 * s)},${f1(-2 * s)} z`, '#ef5350');
  } else {
    h += c(x, y - 5 * s, 16 * s, o.helm || '#ffffff'); // mũ
    h += e(x, y - 4 * s, 11 * s, 10 * s, '#ffd9b3');
    h += face(x, y - 4 * s, s * .85);
    h += ln(`M${f1(x - 11 * s)},${f1(y - 12 * s)} a${f1(13 * s)},${f1(13 * s)} 0 0 1 ${f1(9 * s)},${f1(-6 * s)}`, '#9fd3ff', 2.4 * s);
    if (o.antenna) h += ln(`M${x},${f1(y - 21 * s)} v${f1(-5 * s)}`) + c(x, y - 27 * s, 2.4 * s, trim);
  }
  return h;
}
const ASTRO = [
  (k) => aura(k, '#eaf1ff', '#7fb8ff') + shadow(16) + astronaut(50, 54, 1.25, { helmet: false }) + p('M70,70 l6,-16 l6,16 z', '#ef5350') + r(73, 66, 6, 10, 1.5, '#f4f6fb'),
  (k) => aura(k, '#eaf1ff', '#7fb8ff') + shadow(16) + astronaut(50, 54, 1.25, { helmet: false, goggle: true, scarf: true, cap: '#6a4a2e' }) + sparks(2, '#7fb8ff'),
  (k) => aura(k, '#eaf1ff', '#7fb8ff') + shadow(18) + astronaut(50, 56, 1.25, { antenna: true, pack: true }),
  (k) => aura(k, '#dfe8ff', '#7fb8ff') + cn(50, 52, 44, '#1d2a55', ' opacity=".9"') + sparks(6, '#fff6c2') + ln('M12,30 C30,40 26,60 40,58', '#cfd6e3', 1.6) + g('rotate(-15 50 50)', astronaut(52, 52, 1.15, { pack: true })),
  (k) => aura(k, '#dfe8ff', '#7fb8ff') + cn(50, 52, 44, '#1d2a55', ' opacity=".9"') + sparks(5, '#fff6c2') + r(10, 18, 34, 10, 2, '#cfd6e3') + r(2, 14, 10, 18, 1, '#3f6fd8') + r(42, 14, 10, 18, 1, '#3f6fd8') + astronaut(62, 56, 1.15, { pack: true, antenna: true }),
  (k) => aura(k, '#eef0f4', '#9aa5b8') + cn(78, 20, 8, '#5aa0ff', ` ${O}`) + p('M6,80 Q50,62 94,80 L94,96 L6,96Z', '#c9ced8') + en(30, 84, 6, 2, '#a7aebb') + en(70, 88, 5, 1.6, '#a7aebb') + ln('M24,76 V50', INK, 1.6) + p('M24,50 h14 v9 h-14z', '#ef5350') + astronaut(58, 52, 1.15, { pack: true, antenna: true }),
  (k) => aura(k, '#ffe5d6', '#ff8a5c') + c(80, 18, 7, '#ff8a5c') + p('M6,80 Q50,64 94,80 L94,96 L6,96Z', '#e0794f') + p('M10,74 l8,-10 l8,10z', '#c65b36') + astronaut(54, 52, 1.15, { pack: true, antenna: true, trim: '#ffb02e' }),
  (k) => aura(k, '#e6e0ff', '#a48bff') + cn(50, 52, 44, '#221a4a', ' opacity=".85"') + sparks(7, '#fff6c2') + c(16, 26, 7, '#9a8578') + c(84, 70, 6, '#9a8578') + c(80, 22, 4, '#b39c8c') + c(18, 74, 4.5, '#b39c8c') + astronaut(50, 54, 1.15, { pack: true, antenna: true, trim: '#ffb02e' }),
  (k) => aura(k, '#ffeccc', '#ffb02e') + c(50, 34, 30, '#e8b07a') + ln('M22,28 Q50,22 78,28', '#c47a45', 3) + ln('M21,40 Q50,46 79,40', '#c47a45', 3) + e(62, 36, 6, 3.5, '#c0533a') + astronaut(50, 62, 1.1, { pack: true, antenna: true, trim: '#ffb02e', helm: '#fff6d8' }) + sparks(7, '#fff6c2'),
  (k) => aura(k, '#efe4ff', '#ffd23f') + `<g opacity=".9">${ln('M50,52 m-30,0 a30,12 0 1 0 60,0 a30,12 0 1 0 -60,0', '#b79bff', 3)}${ln('M50,52 m-20,-6 a24,10 -20 1 1 40,10', '#ffd23f', 2.2)}</g>` + cn(50, 52, 7, '#fff6c2') + astronaut(50, 54, 1.15, { pack: true, antenna: true, trim: '#ffd23f', suit: '#fff6d8', helm: '#fffbe8' }) + star5(50, 20, 4.5, '#ffd23f') + sparks(8, '#ffd23f')
];

/* =================== LƯỢNG TỬ =================== */
const ball = (x, y, R, fill, faceS) => c(x, y, R, fill) + cn(x - R * .35, y - R * .4, R * .28, '#fff', ' opacity=".55"') + (faceS ? face(x, y + R * .1, faceS) : '');
function orbits(n, rx, ry, col, w = 1.6) {
  let s = '';
  for (let j = 0; j < n; j++) s += `<ellipse cx="50" cy="52" rx="${rx}" ry="${ry}" fill="none" stroke="${col}" stroke-width="${w}" transform="rotate(${j * 180 / n} 50 52)"/>`;
  return s;
}
const QUAN = [
  (k) => aura(k, '#f1edff', '#9b8cff') + shadow(10) + ball(50, 56, 15, '#ff6b6b', 1),
  (k) => aura(k, '#f1edff', '#9b8cff') + shadow(16) + c(50, 54, 24, '#ffe3d6') + ball(42, 46, 7, '#ff6b6b') + ball(58, 46, 7, '#4fc3f7') + ball(50, 62, 7, '#7bd389') + ln('M42,46 L58,46 L50,62Z', '#9b8cff', 1, ' stroke-dasharray="2 2"') + face(50, 54, .55, 'tron'),
  (k) => aura(k, '#f1edff', '#9b8cff') + shadow(18) + [[40, 46], [52, 42], [62, 50], [44, 60], [56, 62], [50, 52]].map((q, i) => ball(q[0], q[1], 9, i % 2 ? '#ff6b6b' : '#4fc3f7')).join('') + face(50, 53, .8),
  (k) => aura(k, '#f1edff', '#9b8cff') + orbits(2, 40, 13, '#7c6cf0') + c(90, 52, 4.5, '#4fc3f7') + c(30, 17, 4.5, '#4fc3f7') + ball(50, 52, 15, '#ff8a65', .9),
  (k) => aura(k, '#eaf7ff', '#4fc3f7') + shadow(22) + ln('M50,52 L26,70 M50,52 L74,70', INK, 4) + ln('M50,52 L26,70 M50,52 L74,70', '#e8eef7', 2.2) + ball(26, 70, 10, '#f4f6fb') + ball(74, 70, 10, '#f4f6fb') + ball(50, 48, 17, '#ff6b6b', .9),
  (k) => aura(k, '#e6fbff', '#38c7e0') + shadow(24) + p('M50,14 L80,34 L80,70 L50,90 L20,70 L20,34Z', '#8de3f2') + p('M50,14 L80,34 L50,52 L20,34Z', '#c8f4fb') + p('M50,52 L80,34 L80,70 L50,90Z', '#5fcde4') + face(36, 58, .85),
  (k) => aura(k, '#e6f4ff', '#38a0ff') + en(50, 86, 34, 7, '#2a3b66', ` ${O}`) + en(50, 84, 30, 4, '#7fb8ff', ' opacity=".6"') + `<g opacity=".7">${ln('M28,80 Q20,60 30,44 M72,80 Q80,60 70,44', '#7fb8ff', 1.4, ' stroke-dasharray="3 3"')}</g>` + r(32, 30, 36, 34, 6, '#b9c4d6') + face(50, 47, 1) + sparks(5, '#7fb8ff'),
  (k) => aura(k, '#f5e6ff', '#c45cff') + cn(50, 52, 30, '#e3a6ff', ' opacity=".5"') + ball(50, 52, 22, '#b45cff') + [0, 72, 144, 216, 288].map((a) => g(`rotate(${a} 50 52)`, ln('M50,30 l4,-8 l-5,-4 l6,-10', '#fff2a8', 1.8))).join('') + face(50, 54, 1),
  (k) => aura(k, '#ffe6cc', '#ff9a3c') + `<ellipse cx="50" cy="54" rx="44" ry="13" fill="none" stroke="#ff9a3c" stroke-width="7" opacity=".85" transform="rotate(-12 50 54)"/><ellipse cx="50" cy="54" rx="44" ry="13" fill="none" stroke="#ffe066" stroke-width="2.5" transform="rotate(-12 50 54)"/>` + c(50, 50, 20, '#0e1814') + cn(43, 47, 2.6, '#fff') + cn(57, 47, 2.6, '#fff') + ln('M45,56 q5,4 10,0', '#fff', 1.6) + `<path d="M8,60 Q50,74 92,46" fill="none" stroke="#ffe066" stroke-width="3" opacity=".9"/>`,
  (k) => aura(k, '#fff1d6', '#ffd23f') + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a, i) => g(`rotate(${a} 50 52)`, p('M46,30 L50,0 L54,30Z', ['#ff6b6b', '#ffd23f', '#4fc3f7', '#b45cff'][i % 4]))).join('') + c(50, 52, 22, '#fff6c2') + [[30, 22], [74, 26], [80, 74], [22, 78]].map((q) => star5(q[0], q[1], 4, '#ffd23f')).join('') + face(50, 53, 1.1)
];

/* =================== NĂNG LƯỢNG =================== */
const ENER = [
  (k) => aura(k, '#fff8e1', '#ffc94d') + shadow(14) + r(36, 26, 28, 60, 7, '#43a047') + r(36, 26, 28, 18, 7, '#ffd23f') + r(44, 18, 12, 8, 2, '#b0bac5') + face(50, 60, 1) + ln('M58,74 h0', '#fff') + pn('M47,32 h6 M50,29 v6', 'none', ` stroke="${INK}" stroke-width="1.6"`),
  (k) => aura(k, '#fff8e1', '#ffc94d') + shadow(10) + [0, 1, 2, 3, 4].map((j) => ln(`M${f1(50 + 36 * Math.cos(Math.PI * (1.05 + j * .225)))},${f1(40 + 36 * Math.sin(Math.PI * (1.05 + j * .225)))} l${f1(5 * Math.cos(Math.PI * (1.05 + j * .225)))},${f1(5 * Math.sin(Math.PI * (1.05 + j * .225)))}`, '#f5b700', 3)).join('') + p('M50,14 a24,24 0 0 1 14,43 v6 h-28 v-6 a24,24 0 0 1 14,-43z', '#ffe066') + r(37, 63, 26, 16, 4, '#b0bac5') + ln('M38,69 H62') + p('M44,79 h12 l-3,6 h-6z', '#7b8794') + face(50, 38, 1),
  (k) => aura(k, '#fff3e0', '#ffa94d') + shadow(26) + r(20, 62, 60, 10, 2, '#7b8794') + r(24, 34, 52, 32, 10, '#4f7bd9') + [30, 38, 46, 54, 62, 70].map((x) => ln(`M${x},36 V64`, '#2c4f9e', 1.6)).join('') + r(76, 46, 14, 6, 2, '#b0bac5') + r(36, 40, 28, 20, 6, '#cfe0ff') + face(50, 50, .9),
  (k) => aura(k, '#fff3e0', '#ffa94d') + shadow(26) + r(22, 40, 50, 44, 8, '#e05a47') + ln('M72,56 h10 v-14 h6', INK, 2.6) + c(88, 42, 3, '#b0bac5') + r(30, 48, 34, 22, 6, '#ffe3d6') + face(47, 59, .9) + bolt(48, 14, 1.2),
  (k) => aura(k, '#e8f7ff', '#4fc3f7') + p('M47,90 L49,46 h4 L55,90z', '#f4f6fb') + [0, 120, 240].map((a) => g(`rotate(${a} 51 42)`, p('M49,42 Q46,22 51,8 Q56,22 53,42z', '#f4f6fb'))).join('') + c(51, 42, 8, '#cfe0ff') + face(51, 42, .55) + ln('M8,30 q8,-4 16,0 M76,70 q8,-4 16,0', '#7fb8ff', 1.6) + en(51, 93, 14, 2.5, '#0e1814', ' opacity=".12"'),
  (k) => aura(k, '#e3f6ff', '#3fa9f5') + p('M10,28 L60,28 L56,92 L10,92Z', '#b9c4d6') + p('M60,40 Q76,60 72,92 L56,92 Z', '#4fc3f7') + ln('M62,50 q6,10 4,22 M66,58 q4,10 2,20', '#e8f7ff', 1.4) + r(16, 36, 36, 26, 6, '#dfe6ef') + face(34, 49, .9) + p('M60,92 Q78,86 96,92 V96 H60Z', '#4fc3f7'),
  (k) => aura(k, '#fffbe0', '#ffc94d') + c(80, 20, 10, '#ffd23f') + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => g(`rotate(${a} 80 20)`, ln('M80,6 v-4', '#ffc94d', 2.2))).join('') + ln('M50,64 V88', INK, 3) + p('M14,64 L78,44 L86,62 L22,82Z', '#2f5fcf') + ln('M30,59 L38,77 M46,54 L54,72 M62,49 L70,67 M18,73 L82,53', '#9fc3ff', 1.2) + face(50, 63, .95) + shadow(14),
  (k) => aura(k, '#eafff0', '#38d39f') + p('M22,92 Q30,60 24,34 H76 Q70,60 78,92Z', '#e7edf3') + en(50, 34, 26, 5, '#cfd6e3') + `<g opacity=".8">${c(40, 20, 8, '#f4f6fb')}${c(52, 14, 10, '#f4f6fb')}${c(64, 20, 7, '#f4f6fb')}</g>` + orbits(3, 12, 4.5, '#38d39f', 1.4).replace(/cx="50" cy="52"/g, 'cx="50" cy="66"').replace(/50 52\)/g, '50 66)') + cn(50, 66, 3, '#38d39f') + face(50, 52, .95),
  (k) => aura(k, '#fff0e0', '#ff7a3c') + `<ellipse cx="50" cy="56" rx="40" ry="16" fill="none" stroke="${INK}" stroke-width="12"/><ellipse cx="50" cy="56" rx="40" ry="16" fill="none" stroke="#9aa5b8" stroke-width="9"/>` + ln('M18,56 h0 M82,56 h0', '#cfd6e3', 9) + cn(50, 50, 22, '#ffb347', ' opacity=".5"') + ball(50, 50, 15, '#ff7a3c', 1) + `<ellipse cx="50" cy="56" rx="40" ry="16" fill="none" stroke="#9aa5b8" stroke-width="9" stroke-dasharray="0 63 63 0"/>`,
  (k) => aura(k, '#eaf0ff', '#9fb6ff') + `<path d="M50,52 L40,-4 L60,-4Z M50,52 L40,108 L60,108Z" fill="#cfe0ff" opacity=".85"/>` + ln('M50,52 C10,20 10,84 50,52 C90,20 90,84 50,52', '#7f9cff', 1.6) + cn(50, 52, 20, '#cfe0ff', ' opacity=".6"') + ball(50, 52, 13, '#ffffff', .8) + sparks(8, '#9fb6ff')
];

/* =================== TỐC ĐỘ =================== */
const wheel = (x, y, R, rim = '#3a3f4a') => c(x, y, R, rim) + c(x, y, R * .45, '#cfd6e3');
const lines = (y0, n = 3, col = '#7fb8ff') => Array.from({ length: n }, (_, j) => ln(`M${4 + j * 3},${y0 + j * 7} h${14 - j * 3}`, col, 2)).join('');
const SPEED = [
  (k) => aura(k, '#eafaf0', '#38d39f') + shadow(30) + c(28, 72, 15, 'none') + c(72, 72, 15, 'none') + ln('M28,72 L44,50 L66,50 L72,72 M44,50 L50,72 L28,72 M66,50 L62,40 h-8 M44,50 L42,44 h-6', INK, 2.4) + c(50, 72, 3, '#ef5350') + r(56, 34, 16, 12, 4, '#ffd23f') + face(64, 40, .55),
  (k) => aura(k, '#eafaf0', '#38d39f') + shadow(30) + wheel(26, 76, 10) + wheel(74, 76, 10) + p('M22,72 Q26,56 44,60 L62,60 L70,40 L78,40 L76,48 L74,72 Z', '#ef5350') + r(36, 52, 22, 8, 4, '#3a3f4a') + c(76, 46, 4, '#ffe066') + face(52, 68, .7) + lines(56),
  (k) => aura(k, '#eaf4ff', '#4fc3f7') + shadow(36) + wheel(28, 78, 10) + wheel(72, 78, 10) + p('M12,76 V62 Q14,54 26,52 L34,38 Q36,34 42,34 H62 Q68,34 72,40 L80,52 Q90,54 90,62 V76Z', '#4f7bd9') + p('M38,40 H48 V52 H31Z M52,40 H64 L72,52 H52Z', '#cfe9ff') + face(50, 64, .9) + c(86, 60, 2.5, '#ffe066'),
  (k) => aura(k, '#fff0e6', '#ff7a3c') + shadow(40) + wheel(24, 76, 10) + wheel(76, 76, 10) + p('M6,74 L10,60 L40,56 L50,44 L66,44 L72,56 L94,62 L94,74Z', '#ff4d3d') + p('M52,48 H64 L68,56 H48Z', '#cfe9ff') + p('M6,60 L2,50 L14,50 L14,58Z', '#3a3f4a') + c(32, 64, 6, '#fff') + `<text x="32" y="67" font-size="8" font-family="Arial" font-weight="700" text-anchor="middle" fill="${INK}">1</text>` + face(62, 64, .75) + lines(40, 3, '#ff9a5c'),
  (k) => aura(k, '#eef4ff', '#7fb8ff') + shadow(42) + p('M6,80 V58 Q6,46 22,44 L60,44 Q86,46 96,72 L96,80Z', '#f4f6fb') + p('M70,48 Q84,54 90,66 L72,66 Q68,56 70,48Z', '#3a3f4a') + ln('M6,70 H94', '#3f6fd8', 3) + [14, 30, 46].map((x) => r(x, 52, 10, 8, 2, '#cfe9ff')).join('') + face(80, 60, .7) + c(20, 82, 4, '#3a3f4a') + c(76, 82, 4, '#3a3f4a'),
  (k) => aura(k, '#f1edff', '#9b8cff') + r(4, 86, 92, 6, 2, '#7b8794') + `<g opacity=".7">${ln('M20,84 v-6 M40,84 v-6 M60,84 v-6 M80,84 v-6', '#9b8cff', 2, ' stroke-dasharray="2 2"')}</g>` + p('M6,72 V58 Q8,46 24,44 L66,44 Q90,48 96,66 L96,72Z', '#ffffff') + p('M72,48 Q88,54 92,64 L74,64 Q70,56 72,48Z', '#6a4cff') + ln('M6,66 H96', '#9b8cff', 3) + [14, 30, 46].map((x) => r(x, 52, 10, 7, 2, '#e6e0ff')).join('') + face(82, 58, .65) + lines(40, 3, '#9b8cff'),
  (k) => aura(k, '#e8f5ff', '#4fc3f7') + ln('M8,92 q10,-4 20,0', '#7fb8ff', 1.6) + p('M12,56 Q14,48 30,48 L78,48 Q94,50 96,56 Q94,62 78,64 L30,64 Q14,64 12,56Z', '#f4f6fb') + p('M44,50 L30,24 L40,24 L60,50Z M44,62 L32,86 L42,86 L60,62Z', '#4f7bd9') + p('M14,54 L4,40 L12,40 L24,50Z', '#4f7bd9') + p('M84,50 Q92,52 94,56 L84,56Z', '#3a3f4a') + [52, 60, 68].map((x) => c(x, 56, 2.4, '#9fd3ff')).join('') + face(76, 58, .55) + sparks(4, '#7fb8ff'),
  (k) => aura(k, '#fff0e6', '#ff9a3c') + p('M42,82 Q50,104 58,82Z', '#ffb02e') + p('M45,82 Q50,96 55,82Z', '#fff2a8') + p('M50,6 Q66,22 64,60 L64,82 H36 L36,60 Q34,22 50,6Z', '#f4f6fb') + p('M36,64 L24,82 L36,80Z M64,64 L76,82 L64,80Z', '#ef5350') + c(50, 38, 9, '#9fd3ff') + face(50, 38, .7) + ln('M36,70 H64', '#ef5350', 3) + sparks(6, '#ffd23f'),
  (k) => aura(k, '#eaf6ff', '#38c7e0') + Array.from({ length: 6 }, (_, j) => ln(`M${2 + j * 2},${38 + j * 6} h${30 - j * 3}`, ['#ff6b6b', '#ffd23f', '#7bd389', '#4fc3f7', '#7c6cf0', '#ff8fd8'][j], 2.4)).join('') + p('M30,60 Q40,40 70,44 Q94,48 98,56 Q94,64 70,68 Q40,72 30,60Z', '#e8f7ff') + p('M58,46 Q74,46 84,54 L60,54Z', '#38c7e0') + face(66, 60, .7) + sparks(8, '#38c7e0'),
  (k) => aura(k, '#f5edff', '#ffd23f') + `<g opacity=".8">${ln('M50,52 m-40,0 a40,40 0 1 1 80,0', '#b79bff', 2, ' stroke-dasharray="4 4"')}${ln('M50,52 m-32,6 a34,34 0 1 0 64,-10', '#ffd23f', 2, ' stroke-dasharray="3 5"')}</g>` + e(50, 70, 34, 10, '#7b8794') + c(50, 52, 24, '#ffe9a8') + c(50, 52, 19, '#fffbe8') + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => g(`rotate(${a} 50 52)`, ln('M50,35 v3', INK, 1.4))).join('') + ln('M50,52 L50,40 M50,52 L60,56', INK, 2) + face(50, 60, .55) + [[14, 70], [86, 70]].map((q) => c(q[0], q[1], 5, '#ffd23f') + c(q[0], q[1], 2, '#b37b00')).join('') + sparks(8, '#ffd23f')
];

/* =================== MÈO SCHRÖDINGER =================== */
function cat(x, y, s, o = {}) {
  const fur = o.fur || '#ffb547', op = o.op != null ? ` opacity="${o.op}"` : '';
  let h = '';
  h += p(`M${f1(x - 15 * s)},${f1(y - 6 * s)} L${f1(x - 13 * s)},${f1(y - 22 * s)} L${f1(x - 3 * s)},${f1(y - 13 * s)}Z`, fur) + p(`M${f1(x + 15 * s)},${f1(y - 6 * s)} L${f1(x + 13 * s)},${f1(y - 22 * s)} L${f1(x + 3 * s)},${f1(y - 13 * s)}Z`, fur);
  h += pn(`M${f1(x - 12.5 * s)},${f1(y - 9 * s)} L${f1(x - 12 * s)},${f1(y - 18 * s)} L${f1(x - 6 * s)},${f1(y - 12.5 * s)}Z M${f1(x + 12.5 * s)},${f1(y - 9 * s)} L${f1(x + 12 * s)},${f1(y - 18 * s)} L${f1(x + 6 * s)},${f1(y - 12.5 * s)}Z`, '#ff8fa3');
  h += e(x, y, 18 * s, 15 * s, fur);
  if (o.stripes !== false) h += ln(`M${f1(x - 4 * s)},${f1(y - 14 * s)} v${f1(4 * s)} M${x},${f1(y - 15 * s)} v${f1(5 * s)} M${f1(x + 4 * s)},${f1(y - 14 * s)} v${f1(4 * s)}`, '#c97a1e', 1.4 * s);
  h += face(x, y + 1 * s, s * .9, o.mood || 'vui');
  h += ln(`M${f1(x - 10 * s)},${f1(y + 5 * s)} h${f1(-8 * s)} M${f1(x - 10 * s)},${f1(y + 7.5 * s)} l${f1(-7 * s)},${f1(2 * s)} M${f1(x + 10 * s)},${f1(y + 5 * s)} h${f1(8 * s)} M${f1(x + 10 * s)},${f1(y + 7.5 * s)} l${f1(7 * s)},${f1(2 * s)}`, INK, .9 * s);
  return op ? `<g${op}>${h}</g>` : h;
}
const box = (open) => p('M18,58 L82,58 L82,92 L18,92Z', '#d9a066') + ln('M18,66 H82', '#b97f45', 1.2) + (open ? p('M18,58 L6,44 L40,44 L50,58Z', '#e8b77e') + p('M82,58 L94,44 L60,44 L50,58Z', '#e8b77e') : p('M14,52 L86,52 L82,60 L18,60Z', '#e8b77e'));
const qmark = (x, y, s, col = '#7c6cf0') => `<text x="${x}" y="${y}" font-size="${14 * s}" font-family="Arial" font-weight="900" text-anchor="middle" fill="${col}" stroke="${INK}" stroke-width="${1.2 * s}" paint-order="stroke">?</text>`;
const CAT = [
  (k) => aura(k, '#fff1dc', '#ffb547') + shadow(32) + box(false) + p('M30,52 L33,40 L40,50Z M70,52 L67,40 L60,50Z', '#ffb547') + qmark(50, 80, 1.3) + `<text x="50" y="72" font-size="7" font-family="Arial" font-weight="700" text-anchor="middle" fill="#8a5a2b">MEO?</text>`,
  (k) => aura(k, '#fff1dc', '#ffb547') + shadow(32) + box(true) + cat(50, 52, 1.05, { mood: 'ngu' }) + r(18, 58, 64, 4, 1, '#d9a066'),
  (k) => aura(k, '#fff1dc', '#ffb547') + shadow(24) + cat(42, 56, 1.1, { mood: 'ngu', op: .55 }) + cat(58, 52, 1.1, { op: .85 }) + `<text x="78" y="28" font-size="9" font-family="Arial" font-weight="700" fill="#7c6cf0">z</text><text x="84" y="20" font-size="7" font-family="Arial" font-weight="700" fill="#7c6cf0">z</text>`,
  (k) => aura(k, '#fff1dc', '#ffb547') + shadow(24) + cat(46, 52, 1.15, { mood: 'tron' }) + c(72, 70, 9, '#e8f7ff') + ln('M78,76 L88,88', INK, 3.2) + ln('M78,76 L88,88', '#8a5a2b', 2) + r(14, 76, 30, 7, 1.5, '#ffe066') + ln('M18,76 v3 M23,76 v4 M28,76 v3 M33,76 v4 M38,76 v3', INK, 1),
  (k) => aura(k, '#fff1dc', '#ffb547') + shadow(34) + ln('M30,54 C40,34 60,74 70,54', '#7c6cf0', 2, ' stroke-dasharray="3 3"') + cat(26, 58, .85) + cat(74, 58, .85, { fur: '#8f8f9f', stripes: false }) + spark(50, 44, 4, '#7c6cf0'),
  (k) => aura(k, '#fff1dc', '#ffb547') + shadow(28) + cat(40, 54, 1.1) + r(54, 22, 14, 70, 2, '#c9ced8', ' opacity=".9"') + ln('M58,30 h6 M58,44 h6 M58,58 h6 M58,72 h6', '#a7aebb', 1.2) + g('translate(30 0)', `<g opacity=".45">${p('M40,66 q10,8 22,0', '#ffb547')}</g>`) + ln('M76,40 l6,-3 M78,50 h7 M76,60 l6,3', '#7c6cf0', 1.6),
  (k) => aura(k, '#fff1dc', '#ffb547') + shadow(26) + ln('M10,74 Q20,60 30,74 T50,74 T70,74', '#7c6cf0', 3) + [74, 82, 90].map((x, i) => cn(x, 74 - i * 2, 2.6 - i * .5, '#7c6cf0')).join('') + cat(50, 50, 1.1),
  (k) => aura(k, '#f1edff', '#9b8cff') + shadow(24) + cat(36, 52, 1.05, { op: .3 }) + cat(64, 52, 1.05, { op: .3 }) + cat(50, 52, 1.1) + qmark(84, 30, 1) + qmark(16, 34, .8),
  (k) => aura(k, '#ece6ff', '#9b8cff') + [[24, 30, '#ffb547'], [76, 28, '#8f8f9f'], [22, 74, '#ffffff'], [78, 74, '#3a3f4a']].map((q) => c(q[0], q[1], 14, '#e6e0ff', ' opacity=".9"') + cat(q[0], q[1] + 3, .5, { fur: q[2], stripes: false })).join('') + cat(50, 54, 1.05),
  (k) => aura(k, '#f3ecff', '#ffd23f') + `<g opacity=".85">${ln('M50,74 m-36,0 a36,10 0 1 0 72,0 a36,10 0 1 0 -72,0', '#b79bff', 3)}</g>` + cn(50, 74, 8, '#fff6c2') + Array.from({ length: 8 }, (_, j) => { const a = Math.PI * 2 * j / 8, x = 50 + 40 * Math.cos(a), y = 46 + 36 * Math.sin(a); return c(x, y, 6.5, '#e6e0ff') + cat(x, y + 1.5, .24, { fur: ['#ffb547', '#8f8f9f', '#ffffff', '#3a3f4a'][j % 4], stripes: false }); }).join('') + cat(50, 52, 1.05) + p('M40,30 L42,22 L46,27 L50,19 L54,27 L58,22 L60,30Z', '#ffd23f')
];

const LINES = { phiHanhGia: ASTRO, luongTu: QUAN, nangLuong: ENER, tocDo: SPEED, meo: CAT };
if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  let n = 0;
  Object.keys(LINES).forEach((h) => LINES[h].forEach((fn, k) => { fs.writeFileSync(path.join(OUT, `${h}-${k + 1}.svg`), svg(fn(k))); n++; }));
  console.log('Đã vẽ ' + n + ' hình vào ' + path.relative(process.cwd(), OUT));
}
module.exports = { LINES, svg };
