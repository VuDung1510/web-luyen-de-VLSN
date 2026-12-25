/* Pha 23 — Cuốn lịch của em (#/thanh-tich/lich). Đặc tả: docs/spec/pha-23-cuon-lich.md, mẫu: docs/spec/mau/c3-cuon-lich.html.
 * app.js chỉ tải file này (cùng assets/css/cuon-lich.css và phông riêng) khi em mở trang Lịch: App.cuonLich(ctx).mo(x, goi).
 * Phần 1 là hình vẽ (nhãn dán, tranh), chép từ bản mẫu thầy duyệt; phần 2 là trang. Mã tranh, nhãn, giấy… phải khớp CL_* trong Code.gs. */
(function () {
  'use strict';
  /* ================= 1. HÌNH VẼ ================= */
  /* nhãn dán 64×64, vẽ hai lớp: viền trắng rồi tới hình */
  const N={
   nguyentu:['Nguyên tử','<circle cx="32" cy="32" r="25" fill="#e7f0ff"/><g fill="none" stroke="#2f5fd0" stroke-width="3"><ellipse cx="32" cy="32" rx="25" ry="9"/><ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(120 32 32)"/></g><circle cx="32" cy="32" r="6" fill="#ef5b3c"/><circle cx="55" cy="28" r="3.6" fill="#1b3f9c"/><circle cx="17" cy="13" r="3.6" fill="#1b3f9c"/><circle cx="21" cy="53" r="3.6" fill="#1b3f9c"/>'],
   namcham:['Nam châm','<path d="M10 14h14v20a8 8 0 0 0 16 0V14h14v20a22 22 0 0 1-44 0z" fill="#d93a35"/><path d="M10 14h14v11H10zM40 14h14v11H40z" fill="#e8edf1"/><path d="M14 34a18 18 0 0 0 9 15" fill="none" stroke="#ff8b7d" stroke-width="3.5" stroke-linecap="round"/><path d="M12 8l4-5M22 8l-3-5M43 8l-2-5M52 8l4-5" stroke="#f4a917" stroke-width="2.6" stroke-linecap="round"/>'],
   nhietke:['Nhiệt kế','<path d="M25 11a7 7 0 0 1 14 0v26a13 13 0 1 1-14 0z" fill="#eaf4fb" stroke="#5b7d92" stroke-width="2.5"/><path d="M30 22h4v18a8 8 0 1 1-4 0z" fill="#e23b32"/><path d="M41 14h7M41 21h5M41 28h7" stroke="#5b7d92" stroke-width="2.6" stroke-linecap="round"/><circle cx="29" cy="46" r="2.2" fill="#ffb1a8"/>'],
   bongden:['Bóng đèn','<path d="M32 5a19 19 0 0 0-11 34c3 2 3 5 3 7h16c0-2 0-5 3-7A19 19 0 0 0 32 5z" fill="#ffd34d"/><path d="M43 39a19 19 0 0 0-5-33c9 9 8 24-3 30v10h5c0-2 0-5 3-7z" fill="#f2ae1c"/><path d="M26 24l4 5 2-6 2 6 4-5M30 29v17M34 29v17" fill="none" stroke="#a9620a" stroke-width="2"/><rect x="24" y="47" width="16" height="9" rx="3" fill="#8b98a3"/><path d="M24 51h16" stroke="#66737e" stroke-width="2"/><path d="M20 18a13 13 0 0 1 7-7" stroke="#fff6cf" stroke-width="3" fill="none" stroke-linecap="round"/>'],
   tenlua:['Tên lửa','<path d="M22 40l-9 10 2 6 11-6zM42 40l9 10-2 6-11-6z" fill="#d93a35"/><path d="M32 3c10 8 13 20 11 33l-4 13H25l-4-13C19 23 22 11 32 3z" fill="#f3f6f9"/><path d="M32 3c10 8 13 20 11 33l-4 13h-7z" fill="#cfd9e3"/><path d="M32 3c4 3 7 7 9 12H23c2-5 5-9 9-12z" fill="#d93a35"/><circle cx="32" cy="26" r="6" fill="#3f8fd8" stroke="#46586a" stroke-width="2.4"/><path d="M26 50h12l-6 12z" fill="#ffa928"/>'],
   loxo:['Con lắc lò xo','<path d="M12 6h40" stroke="#5a4636" stroke-width="5" stroke-linecap="round"/><path d="M32 7v4l-10 3 20 5-20 5 20 5-20 5 10 4v3" fill="none" stroke="#6b7a89" stroke-width="3.2" stroke-linejoin="round"/><rect x="20" y="40" width="24" height="19" rx="4" fill="#2f8a5b"/><path d="M36 40h4a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4h-4z" fill="#1f6a43"/><path d="M25 46h7" stroke="#8fd6af" stroke-width="3" stroke-linecap="round"/>'],
   hanhtinh:['Hành tinh','<circle cx="32" cy="32" r="17" fill="#f0a24b"/><path d="M41 18a17 17 0 0 1-18 28 20 20 0 0 0 18-28z" fill="#cf7a2c"/><path d="M17 27q14 5 29-2M16 35q15 5 32-1" stroke="#fbd09a" stroke-width="3" fill="none"/><path d="M16 38C6 44 3 49 6 51c6 4 24-4 38-15S62 14 58 12c-3-2-9 0-15 4" fill="none" stroke="#7a68c8" stroke-width="4" stroke-linecap="round"/>'],
   binhcau:['Bình cầu','<path d="M26 6h12v16l13 26a7 7 0 0 1-6 10H19a7 7 0 0 1-6-10l13-26z" fill="#e6f3f8" stroke="#5b7d92" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 38h24l6 11a5 5 0 0 1-5 7H19a5 5 0 0 1-5-7z" fill="#8a5bd1"/><circle cx="27" cy="47" r="3" fill="#cdb2f5"/><circle cx="36" cy="43" r="2.2" fill="#cdb2f5"/><path d="M23 6h18" stroke="#5b7d92" stroke-width="4" stroke-linecap="round"/>'],
   lua:['Ngọn lửa','<path d="M33 3c3 11 17 17 17 35a18 18 0 0 1-36 1c0-9 6-13 8-21 4 3 6 6 6 10 5-6 7-15 5-25z" fill="#f2642b"/><path d="M33 27c2 7 9 10 9 18a10 10 0 0 1-20 1c0-6 4-8 5-13 3 2 4 4 4 6 2-4 3-7 2-12z" fill="#ffc42e"/>'],
   set:['Tia sét','<circle cx="32" cy="32" r="26" fill="#3a5bbf"/><path d="M58 32a26 26 0 0 1-40 22A30 30 0 0 0 50 13a26 26 0 0 1 8 19z" fill="#2a4497"/><path d="M36 9L18 35h12l-4 20 20-27H33z" fill="#ffd34d"/>'],
   khicau:['Khí cầu','<path d="M32 4c13 0 20 9 20 19S42 41 38 46H26C22 41 12 33 12 23S19 4 32 4z" fill="#ef5b53"/><path d="M32 4c6 0 9 9 9 19s-4 18-6 23h-6c-2-5-6-13-6-23S26 4 32 4z" fill="#ffd77a"/><path d="M44 8c5 4 8 9 8 15 0 10-10 18-14 23h-3c4-6 12-17 9-38z" fill="#c43e3a"/><path d="M27 46l1 7M37 46l-1 7" stroke="#6b4a2f" stroke-width="2"/><rect x="26" y="52" width="12" height="9" rx="2" fill="#a56a35"/>'],
   song:['Sóng','<rect x="6" y="14" width="52" height="36" rx="8" fill="#12343b"/><path d="M11 32c4-17 9-17 13 0s9 17 13 0 9-17 13 0" fill="none" stroke="#5ff0c0" stroke-width="3.6" stroke-linecap="round"/><path d="M10 32h44" stroke="#3d7078" stroke-width="1.6" stroke-dasharray="3 3"/>'],
   meo:['Mèo Schrödinger','<path d="M12 34h40v22H12z" fill="#c98c4c"/><path d="M36 34h16v22H36z" fill="#a86f34"/><path d="M18 36V14l8 7h12l8-7v22z" fill="#3c4152"/><circle cx="26" cy="28" r="3.4" fill="#ffd34d"/><path d="M35 26l5 5M40 26l-5 5" stroke="#ffd34d" stroke-width="2.4" stroke-linecap="round"/><path d="M8 34h48v6H8z" fill="#e0a663"/><text x="32" y="53" font-size="10" font-weight="700" text-anchor="middle" fill="#5d3a14" style="font-family:var(--dam)">50%</text>'],
   sao:['Ngôi sao','<path d="M32 4l8.500 18 19.500 2.500-14.500 13.500 4 19.500L32 48l-17.500 9.500 4-19.500L4 24.500 23.500 22z" fill="#ffc933"/><path d="M32 4l8.500 18 19.500 2.500-14.500 13.500 4 19.500L32 48z" fill="#f0a516"/><circle cx="26" cy="31" r="2.500" fill="#6b4100"/><circle cx="38" cy="31" r="2.500" fill="#6b4100"/><path d="M27 37q5 5 10 0" stroke="#6b4100" stroke-width="2.500" fill="none" stroke-linecap="round"/>'],
   tim:['Số 10','<circle cx="32" cy="32" r="26" fill="#fff" stroke="#d93a35" stroke-width="4"/><text x="32" y="42" font-size="28" font-weight="800" text-anchor="middle" fill="#d93a35" style="font-family:var(--dam)">10</text><path d="M14 52q18 8 36 0" stroke="#d93a35" stroke-width="3" fill="none" stroke-linecap="round"/>'],
   congthuc:['pV = nRT','<rect x="4" y="18" width="56" height="28" rx="6" fill="#1f5b3b"/><path d="M4 40h56v0a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#17462d"/><text x="32" y="36" font-size="13" font-weight="700" text-anchor="middle" fill="#fdfbe8" font-family="Be Vietnam Pro,sans-serif">pV=nRT</text>'],
   trasua:['Trà sữa','<path d="M37 2l5 1-4 15h-5z" fill="#ef5b53"/><path d="M14 20h36l-5 38a5 5 0 0 1-5 4H24a5 5 0 0 1-5-4z" fill="#e9c39b"/><path d="M38 20h12l-5 38a5 5 0 0 1-5 4h-6c4-12 6-27 4-42z" fill="#cf9d6d"/><path d="M11 15h42v7H11z" fill="#fff"/><path d="M40 15h13v7H40z" fill="#dfe6ea"/><g fill="#4a2c1c"><circle cx="25" cy="55" r="3.400"/><circle cx="33" cy="56" r="3.400"/><circle cx="40" cy="53" r="3.400"/><circle cx="29" cy="48" r="3.400"/><circle cx="37" cy="46" r="3.400"/></g><circle cx="26" cy="33" r="2" fill="#5a3216"/><circle cx="37" cy="33" r="2" fill="#5a3216"/><path d="M28 37q3.500 4 7 0" stroke="#5a3216" stroke-width="2" fill="none" stroke-linecap="round"/>'],
   maytinh:['Máy tính','<rect x="13" y="3" width="38" height="58" rx="6" fill="#33415c"/><path d="M42 3h3a6 6 0 0 1 6 6v46a6 6 0 0 1-6 6h-3z" fill="#232e45"/><rect x="18" y="9" width="28" height="14" rx="2" fill="#cfe8c9"/><text x="43" y="20" font-size="11" font-weight="700" text-anchor="end" fill="#26352a" font-family="Be Vietnam Pro,sans-serif">9,75</text><g fill="#f1f4f8"><rect x="18" y="29" width="7" height="6" rx="1.500"/><rect x="28.500" y="29" width="7" height="6" rx="1.500"/><rect x="18" y="38" width="7" height="6" rx="1.500"/><rect x="28.500" y="38" width="7" height="6" rx="1.500"/><rect x="18" y="47" width="7" height="6" rx="1.500"/><rect x="28.500" y="47" width="7" height="6" rx="1.500"/></g><rect x="39" y="29" width="7" height="6" rx="1.500" fill="#ff9a2e"/><rect x="39" y="38" width="7" height="15" rx="1.500" fill="#ef5b53"/>'],
   colen:['Cố lên!','<path d="M3 24l58-9 1 26-58 9z" fill="#ff6a3d"/><path d="M4 42l58-9v8l-58 9z" fill="#d6481f"/><text x="33" y="38" font-size="18" font-weight="800" text-anchor="middle" fill="#fff" style="font-family:var(--tron)" transform="rotate(-9 33 33)">Cố lên!</text>'],
   dinh:['Quá đỉnh','<path d="M32 3l7 7 10-2 2 10 9 5-4 9 4 9-9 5-2 10-10-2-7 7-7-7-10 2-2-10-9-5 4-9-4-9 9-5 2-10 10 2z" fill="#6a45d1"/><text x="32" y="31" font-size="17" font-weight="800" text-anchor="middle" fill="#ffd93d" style="font-family:var(--tron)">Quá</text><text x="32" y="46" font-size="17" font-weight="800" text-anchor="middle" fill="#fff" style="font-family:var(--tron)">đỉnh</text>']};

  /* ---- tranh tháng 400×250: mỗi tranh có lớp sau, số tháng đứng giữa, lớp trước che chân số ---- */
  const R=(s)=>()=>(s=(s*16807)%2147483647)/2147483647,f1=(x)=>+x.toFixed(1);
  const gr=(id,...c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x,i)=>{const[a,o]=[].concat(x);return `<stop offset="${f1(i/(c.length-1)*100)}%" stop-color="${a}"${o==null?'':` stop-opacity="${o}"`}/>`}).join('')}</linearGradient>`;
  const nen=(id)=>`<rect width="400" height="250" fill="url(#${id})"/>`;
  const sao=(n,h,s=7)=>{const r=R(s);return Array.from({length:n},()=>{const k=r();return `<circle cx="${f1(r()*400)}" cy="${f1(r()*h)}" r="${k>.93?1.7:k>.6?1:.6}" fill="${k>.8?'#ffe9b8':'#fff'}" opacity="${f1(.45+r()*.55)}"/>`}).join('')};
  /* sống núi mềm; tra(x) trả độ cao để đặt cây */
  const nui=(y,a,s,n=7)=>{const r=R(s),p=Array.from({length:n+1},(_,i)=>[i*400/n,y+(r()-.5)*2*a]);let d=`M0 250V${f1(p[0][1])}`;for(let i=0;i<n;i++){const m=(p[i][0]+p[i+1][0])/2;d+=`C${f1(m)} ${f1(p[i][1])} ${f1(m)} ${f1(p[i+1][1])} ${f1(p[i+1][0])} ${f1(p[i+1][1])}`}return{d:d+'V250z',tra:(x)=>{const i=Math.min(n-1,Math.max(0,Math.floor(x*n/400))),t=(x-p[i][0])/(400/n),e=t*t*(3-2*t);return p[i][1]*(1-e)+p[i+1][1]*e}}};
  const thong=(x,y,h,c,c2)=>{const w=h*.3,k=(f)=>[0,1,2].map((i)=>{const t=y-h+i*h*.24,b=t+h*.42,v=w*(.55+i*.3);return f?`M${f1(x)} ${f1(t)}L${f1(x+v)} ${f1(b)}H${f1(x)}z`:`M${f1(x)} ${f1(t)}L${f1(x+v)} ${f1(b)}H${f1(x-v)}z`}).join('');return `<path d="M${f1(x-1)} ${f1(y-h*.14)}h2v${f1(h*.2)}h-2z${k(0)}" fill="${c}"/>${c2?`<path d="${k(1)}" fill="${c2}"/>`:''}`};
  const rung=(n,m,s,h,c,c2,tu=0,den=400)=>{const r=R(s);return Array.from({length:n},()=>tu+r()*(den-tu)).sort((a,b)=>a-b).map((x)=>thong(x,m.tra(x)+3,h*(.65+r()*.7),c,c2)).join('')};
  const may=(x,y,k,c,c2)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0a15 15 0 0 1 14-19 22 22 0 0 1 41-7 17 17 0 0 1 25 10 13 13 0 0 1 9 16z" fill="${c}"/><path d="M0 0a15 15 0 0 1 3-11c8 6 20 6 30 3 12 6 34 5 47-8a13 13 0 0 1 9 16z" fill="${c2}"/></g>`;
  const khi=(x,y,k,a,b,c)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-46c28 0 44 19 44 42 0 22-21 36-30 48h-28C-23 32-44 18-44-4c0-23 16-42 44-42z" fill="${a}"/><path d="M0-46c12 0 19 19 19 42S11 32 6 44H-6C-11 32-19 19-19-4S-12-46 0-46z" fill="${b}"/><path d="M18-42C34-35 44-20 44-4 44 18 23 32 14 44H6C22 26 36-8 18-42z" fill="${c}" opacity=".85"/><path d="M-34-18c3-9 9-16 17-20" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".55"/><path d="M-14 44h28l-3 6h-22z" fill="${c}"/><path d="M-9 50l2 13M9 50L7 63M0 50v13" stroke="#5c3d22" stroke-width="1.600"/><path d="M-10 62h20l-2 14H-8z" fill="#a56a35"/><path d="M2 62h8l-2 14H2z" fill="#7b4a22"/><path d="M-11 61h22v4h-22z" fill="#c98c4c"/></g>`;
  const T={
   dem:['Đài thiên văn',0,'#232a63','#fff3d6',()=>{const r=R(5);return `<defs>${gr('a1','#0b1038','#28317c','#7a5fae','#f5a583')}${gr('a2',['#fff1b8',.55],['#fff1b8',0])}</defs>${nen('a1')}<path d="M120-20L400 120V40L240-20z" fill="#8fa2ff" opacity=".13"/><path d="M175-20L400 92V62L230-20z" fill="#d9c8ff" opacity=".16"/>${sao(90,150)}${Array.from({length:110},()=>{const t=r(),w=(r()+r()-1)*34;return `<circle cx="${f1(190+t*215)}" cy="${f1(-12+t*100+w)}" r="${f1(.4+r()*.8)}" fill="#fff" opacity="${f1(.4+r()*.6)}"/>`}).join('')}<path d="M352 28a22 22 0 1 0 20 31 18 18 0 0 1-20-31z" fill="#fff0c2"/><path d="M222 20l-46 22" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".9"/><circle cx="222" cy="20" r="2.600" fill="#fff"/>`},
   ()=>{const a=nui(176,14,31),b=nui(196,12,77,6),c=nui(222,9,15,6);return `<path d="M287 128L400-6V62z" fill="url(#a2)" opacity=".7"/><path d="${a.d}" fill="#6a589f"/><path d="${b.d}" fill="#3c3a80"/>${rung(26,b,9,20,'#33316f',null)}
   <path d="M236 180h78v26h-78z" fill="#d9d3ea"/><path d="M280 180h34v26h-34z" fill="#a79fc8"/><path d="M238 180a37 37 0 0 1 74 0z" fill="#f4eff8"/><path d="M281 143.500a37 37 0 0 1 31 36.500h-24c6-13 4-27-7-36.500z" fill="#b9b0d6"/><path d="M279 150l16-14 9 10-17 15z" fill="#ffcf5c"/><path d="M291 139l5-4 9 10-5 4z" fill="#d99327"/><path d="M232 178h86v6h-86z" fill="#8c83b4"/><path d="M252 206v-12a7 7 0 0 1 14 0v12z" fill="#ffd77a"/><path d="M288 191h12v9h-12z" fill="#ffd77a"/>
   <path d="${c.d}" fill="#161a46"/>${rung(17,c,23,34,'#0f1238','#1c2257',0,150)}${rung(9,c,41,38,'#0f1238','#1c2257',330,400)}
   <g fill="#0c0f30"><circle cx="196" cy="${f1(c.tra(196)-25)}" r="5"/><path d="M190 ${f1(c.tra(196)+3)}v-18a6 6 0 0 1 12 0v18z"/><path d="M200 ${f1(c.tra(196)-15)}l10-2v3l-10 3zM214 ${f1(c.tra(216)+4)}l5-20 5 20h-2.500l-2.500-12-2.500 12z"/><path d="M207 ${f1(c.tra(216)-14)}l22-12 3.500 6-22 12z"/></g>`}],
   bien:['Hoàng hôn trên biển',0,'#5a2f5f','#fff0d2',()=>`<defs>${gr('b1','#4b3679','#d9557c','#ff9a6c','#ffd98f')}${gr('b2','#e8806f','#3f7f97','#0f4d63')}</defs>${nen('b1')}<circle cx="262" cy="130" r="62" fill="#ffe3a0" opacity=".28"/><circle cx="262" cy="130" r="46" fill="#fff0bd"/><path d="M190 112h64v5h-64zM240 126h86v5h-86zM206 141h70v5h-70z" fill="#ffb47d"/>${may(150,96,.6,'#ff9d8a','#d96a86')}${may(304,46,1.05,'#ffb591','#e27a83')}${may(212,34,.55,'#e2708a','#b9567f')}<path d="M196 72q6-6 10 0 4-6 10 0M222 84q5-5 8 0 3-5 8 0M206 92q4-4 6 0 2-4 6 0" stroke="#5a2f5f" stroke-width="2" fill="none" stroke-linecap="round"/>`,
   ()=>{const w=(y,b,h,o)=>{let d=`M${-o} ${y}`;for(let x=-o;x<420;x+=b)d+=`q${b/2} ${h} ${b} 0`;return d};return `<rect y="156" width="400" height="94" fill="url(#b2)"/><path d="M228 163h68M240 170h48M222 178h76M250 186h40M236 194h50" stroke="#ffe7ad" stroke-width="3" stroke-linecap="round" opacity=".85"/>
   <path d="M318 250l8-66 18-22 34-8 22 6v90z" fill="#5c3550"/><path d="M360 157l18-3 22 6v90h-30c6-30 4-62-10-93z" fill="#3f2440"/><path d="M349 158l5-62h18l5 62z" fill="#fff6e6"/><path d="M364 96h8l5 62h-9z" fill="#d9c4b8"/><path d="M352.500 114h20l1.300 14h-22.500zM350.200 140h25l1.400 14h-27.500z" fill="#e2483f"/><path d="M365 114h7.500l1.300 14h-8zM366.500 140h8.700l1.400 14h-9.300z" fill="#b0312f"/><path d="M351 88h24v8h-24z" fill="#3f2440"/><path d="M355 76h16v12h-16z" fill="#ffe27a"/><path d="M352 76l11-10 11 10z" fill="#e2483f"/><path d="M355 82L300 66v30z" fill="#fff3b0" opacity=".5"/>
   <path d="M172 184h54l-9 15h-37z" fill="#7a2f35"/><path d="M196 199h21l9-15h-26z" fill="#5c2230"/><path d="M198 124v56h-32z" fill="#fffaf0"/><path d="M203 132v48h24z" fill="#ffcf9a"/><path d="M200 118v66" stroke="#4a2230" stroke-width="2.400"/><path d="M200 118l12 4-12 4z" fill="#e2483f"/>
   <path d="${w(202,44,16,10)}V250H-10z" fill="#1d6d80"/><path d="${w(202,44,16,10)}" stroke="#ffd9b8" stroke-width="2" fill="none" opacity=".75"/><path d="${w(218,54,20,30)}V250H-30z" fill="#12536a"/><path d="${w(218,54,20,30)}" stroke="#e9fbff" stroke-width="2.600" fill="none"/><path d="${w(238,66,24,14)}V250H-14z" fill="#0b3b51"/><path d="${w(238,66,24,14)}" stroke="#bfeaf0" stroke-width="2.200" fill="none"/>`}],
   lab:['Phòng thí nghiệm',0,'#6d3f1f','#fdfbe8',()=>`<defs>${gr('l1','#28604c','#1a4637')}${gr('l2','#c98246','#8f5429')}</defs><rect width="400" height="250" fill="#e9b872"/><path d="M0 0h400v210H0z" fill="#a5672f"/><path d="M8 0h384v202H8z" fill="url(#l1)"/><path d="M30 0L190 202H90L0 60V0z" fill="#fff" opacity=".035"/><g fill="none" stroke="#e9f3e6" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M206 44h100M206 20v48"/><path d="M206 44q12-34 24 0t24 0 24 0 24 0" stroke="#ffd36b" stroke-width="2.800"/><path d="M330 16h50M355 16l-20 50"/><path d="M355 16v44" stroke-dasharray="3 5"/><path d="M340 50q8 5 15 3" stroke="#8fd0ff"/></g><circle cx="333" cy="70" r="7" fill="#ff8f77"/><g fill="#e9f3e6" font-family="Mali,cursive" font-weight="600"><text x="218" y="92" font-size="17">f = 1 / T</text><text x="306" y="104" font-size="17">E = mc²</text></g>`,
   ()=>{const m=['#f0483e','#ff9a2e','#ffd93d','#4cc46a','#3aa7e8','#6a5be0'];return `<path d="M0 204h400v46H0z" fill="url(#l2)"/><path d="M0 204h400v5H0z" fill="#e2a366"/><path d="M0 224h400M0 238h400" stroke="#7a4420" stroke-width="1" opacity=".5"/>
   <path d="M150 176L247 160" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${m.map((c,i)=>`<path d="M262 ${157+i*2}L400 ${150+i*10}v10L262 ${159+i*2}z" fill="${c}"/>`).join('')}
   <path d="M254 126l44 78h-88z" fill="#d8f0f5" opacity=".72"/><path d="M254 126l44 78h-30z" fill="#8fc6d6" opacity=".7"/><path d="M254 126l44 78h-88z" fill="none" stroke="#fff" stroke-width="2.600" stroke-linejoin="round"/><path d="M247 160L262 158" stroke="#fff" stroke-width="3" opacity=".8"/>
   <path d="M18 192h96v14H18z" fill="#d9483b"/><path d="M18 195h90v8H18z" fill="#fff3dc"/><path d="M26 179h84v13H26z" fill="#2f6fb5"/><path d="M26 182h78v7H26z" fill="#fff3dc"/><path d="M14 203h100v3H14z" fill="#a32f28"/><path d="M52 176c-10-3-13-14-7-21 4-5 9-3 12-1 4-3 10-3 13 2 6 9 0 20-8 20-4 0-6-1-10 0z" fill="#e2483f"/><path d="M64 154c7 0 10 12 3 21 8-1 11-12 6-19-2-3-6-3-9-2z" fill="#a32f28"/><path d="M58 154q0-7 6-9" stroke="#5c3a1c" stroke-width="2.200" fill="none"/>
   <g transform="translate(318 168)"><path d="M0 0h18v14l19 31a7 7 0 0 1-6 10h-44a7 7 0 0 1-6-10l19-31z" fill="#eafafa" opacity=".55"/><path d="M-9 28h36l11 17a7 7 0 0 1-6 10h-45a7 7 0 0 1-6-10z" fill="#22b39a"/><path d="M12 28h15l11 17a7 7 0 0 1-6 10H18c6-9 2-18-6-27z" fill="#14806f"/><path d="M-3 0h24" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="2" cy="42" r="3.500" fill="#a9f2e2"/><circle cx="13" cy="36" r="2.400" fill="#a9f2e2"/><circle cx="8" cy="18" r="2" fill="#a9f2e2"/><path d="M-6 40l-6 10" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".7"/></g>
   <path d="M140 168h22v16h-22z" fill="#3a3f55"/><path d="M162 171h6v10h-6z" fill="#ffe27a"/><path d="M150 184h4v22h-4z" fill="#3a3f55"/><path d="M138 203h28v4h-28z" fill="#23273a"/>`}],
   doi:['Mùa khinh khí cầu',7,'#1f5f7a','#ffffff',()=>`<defs>${gr('c1','#2f9fd0','#8fd6e6','#fff0c4')}</defs>${nen('c1')}<circle cx="196" cy="112" r="38" fill="#fff6cf" opacity=".4"/><circle cx="196" cy="112" r="25" fill="#fff3b0"/>${may(196,34,.7,'#fff','#d5eef4')}${may(330,120,.8,'#fff','#d5eef4')}${may(130,150,.6,'#fff','#d5eef4')}${khi(330,40,.42,'#7a5be0','#ffd36b','#5a3fc0')}`,
   ()=>{const a=nui(158,16,12,9),b=nui(172,12,55,6);let o='';const mau=['#cfd65a','#a7c24a','#e9c84f','#86b045','#d9b23f','#6f9f3f','#e6c24a','#558a39'];for(let i=0;i<8;i++){const y=176+i*i*.55+i*6.4,p=(k)=>`M0 ${f1(y+k)}C60 ${f1(y-16+k)} 110 ${f1(y+14+k)} 178 ${f1(y-2+k)}S300 ${f1(y-18+k)} 400 ${f1(y+4+k)}`;o+=`<path d="${p(0)}V250H0z" fill="${mau[i]}"/><path d="${p(0)}" stroke="#fff6bd" stroke-width="1.600" fill="none" opacity=".85"/><path d="${p(3.2)}" stroke="#3f6b2c" stroke-width="2.400" fill="none" opacity=".35"/>`}
   return `<path d="${a.d}" fill="#6fb3bd"/><path d="${b.d}" fill="#4b9488"/>${rung(30,b,19,10,'#3d8076',null)}${khi(196,146,.3,'#ff8f3f','#fff0c4','#d9601f')}${o}
   <path d="M84 196h34v13H84z" fill="#8a5630"/><path d="M104 196h14v13h-14z" fill="#66391b"/><path d="M78 197l22-15 24 15z" fill="#d98a3a"/><path d="M100 182l24 15h-14z" fill="#a8611f"/><path d="M87 209v7M99 209v7M115 209v7" stroke="#66391b" stroke-width="2.200"/>
   ${khi(272,84,1.05,'#ef4f43','#ffd36b','#b52f35')}`}],
   hoa:['Trạm Sao Hỏa',14,'#6b2320','#ffe9cf',()=>`<defs>${gr('d1','#23103a','#8a2f45','#f08a4f','#ffc88a')}${gr('d2','#d2653a','#8f3322')}</defs>${nen('d1')}${sao(60,90,11)}<circle cx="332" cy="48" r="25" fill="#2f7fd0"/><path d="M314 38q8-14 20-9 4 8-6 11-3 9-14-2zM332 58q12-8 22-2-2 12-14 15-8-3-8-13z" fill="#5fc07a"/><path d="M340 24a25 25 0 0 1-22 45 25 25 0 1 0 22-45z" fill="#10305f" opacity=".4"/><path d="M311 50q20 7 44-4" stroke="#fff" stroke-width="3" opacity=".75" fill="none" stroke-linecap="round"/><circle cx="376" cy="92" r="6" fill="#e9d3c4"/><circle cx="378" cy="93" r="4.500" fill="#b58f80"/>`,
   ()=>{const c=nui(218,8,28,6);return `<path d="M0 250v-82l22-2 8-14h38l10 16 36 6 14-18h30l12 20 44 8 26-6 12-30h46l10 26 40 6 14-16h38v94z" fill="#b34a3a"/><path d="M52 152h16l10 16 36 6v76H70c2-40-4-70-18-98zM282 138h16l10 26 40 6v80h-54c4-40 0-80-12-112z" fill="#8a3230"/><path d="M0 196q90-22 190-6t210-12v72H0z" fill="url(#d2)"/><path d="M30 214q20-7 40 0-20 7-40 0zM340 206q18-6 36 0-18 6-36 0z" fill="#7a2a1f"/><path d="M30 214q20-7 40 0" stroke="#f0a070" stroke-width="1.800" fill="none"/>
   <path d="M232 208a44 44 0 0 1 88 0z" fill="#bfeaf2" opacity=".6"/><path d="M285 165a44 44 0 0 1 35 43h-26c6-14 3-31-9-43z" fill="#6fb0c4" opacity=".6"/><g fill="#2f8f55"><path d="M258 208v-18M258 196q-10-2-11-11 11 0 11 11M258 194q9-3 9-12-9 1-9 12M278 208v-24" stroke="#1f6a3e" stroke-width="2"/><path d="M278 190q-13-2-14-14 14 0 14 14zM278 188q12-4 12-15-12 1-12 15z"/></g><path d="M232 208a44 44 0 0 1 88 0M276 164v44M246 176q30 14 60 0" fill="none" stroke="#fff" stroke-width="2.200"/><path d="M226 206h100v7H226z" fill="#f4ede6"/><path d="M276 206h50v7h-50z" fill="#c9b8b0"/><path d="M242 183q4-9 12-13" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".9"/>
   <path d="M320 213v-15a16 16 0 0 1 32 0v15z" fill="#f4ede6"/><path d="M338 183a16 16 0 0 1 14 15v15h-12z" fill="#c9b8b0"/><path d="M328 213v-10a7 7 0 0 1 14 0v10z" fill="#4a5a78"/>
   <path d="${c.d}" fill="#7a2a22"/><g transform="translate(196 ${f1(c.tra(196)-37)})"><path d="M-9 14h18v17H-9z" fill="#c9d3dd"/><circle cx="0" cy="4" r="10" fill="#fff"/><path d="M-6 3a7 5.500 0 0 1 13 0 7 5.500 0 0 1-13 0z" fill="#f2a53c"/><path d="M-8 13H8l2 14H-9z" fill="#fff"/><path d="M2 13h6l2 14H3z" fill="#cdd6df"/><path d="M-6 27h5v11h-6zM2 27h5l1 11H2z" fill="#fff"/><path d="M8 15l9-10" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M-8 16l-7 9" stroke="#e3e9ef" stroke-width="5" stroke-linecap="round"/></g><g transform="translate(168 ${f1(c.tra(168)-40)})"><path d="M0 0v44" stroke="#f4ede6" stroke-width="2.400"/><path d="M0 1h-24v16H0z" fill="#e0342c"/><path d="M-12 4l1.500 3.500 3.800.3-2.900 2.500.9 3.700-3.300-2-3.300 2 .9-3.700-2.900-2.500 3.800-.3z" fill="#ffd93d"/></g>`}],
   cucquang:['Cực quang',21,'#0b3a49','#f0fff8',()=>{const ri=(y,a,h,g,s,n=100)=>{const r=R(s);return Array.from({length:n},(_,i)=>{const x=i*400/n,q=y+Math.sin(i/n*7+s)*a+Math.sin(i/n*17+s)*a*.3,k=h*(.6+r()*.6);return `<path d="M${f1(x-1)} ${f1(q)}h${f1(400/n+1.5)}v${f1(-k)}h${f1(-400/n-1.5)}z" fill="url(#${g})" opacity="${f1(.5+r()*.5)}"/>`}).join('')};return `<defs>${gr('e1','#030c26','#0a2b4a','#15606a')}${gr('e2',['#59ffb0',0],['#59ffb0',.5],['#d6ffe9',.9],['#59ffb0',0])}${gr('e3',['#c06bff',0],['#c06bff',.45],['#ff9ae0',.75],['#c06bff',0])}${gr('e4','#1b6a75','#0b2c42')}</defs>${nen('e1')}${sao(90,150,3)}${ri(84,16,78,'e3',2.4)}${ri(118,18,92,'e2',.8)}`},
   ()=>{const c=nui(226,6,61,6);return `<path d="M0 192V160l34-34 26 22 40-46 46 50 26-22 44 40 44-56 42 44 28-24 70 52v6z" fill="#1c4a62"/><path d="M34 126l-18 18 12-2 6 8 8-8 9 2zM100 102l-22 25 11-3 8 9 9-10 9 6 7-4zM260 114l-20 25 11-3 7 9 9-10 12 5z" fill="#eafcff"/><path d="M100 102l46 50 0 40h-34c6-30 2-60-12-90zM260 114l42 44v34h-30c4-28 0-54-12-78z" fill="#0f3249" opacity=".55"/><rect y="188" width="400" height="62" fill="url(#e4)"/><path d="M20 198h70M120 204h90M40 212h50M230 197h70M260 208h80M150 216h60" stroke="#8fffd0" stroke-width="2.600" stroke-linecap="round" opacity=".55"/>
   <path d="${c.d}" fill="#e9f8fb"/><path d="M0 236q110-12 210 0t190-4v18H0z" fill="#b8dbe6"/>${rung(12,c,8,46,'#0f3b3f','#175659',0,120)}${rung(9,c,14,52,'#0f3b3f','#175659',318,400)}
   <path d="M222 228l34-46 38 46z" fill="#ff9a3d"/><path d="M256 182l38 46h-24z" fill="#d9601f"/><path d="M240 228l16-34 12 34z" fill="#ffe9a0"/><path d="M256 182l-3-7M256 182l4-7" stroke="#5c3d22" stroke-width="2"/><path d="M214 230q42-10 88 0-44 8-88 0z" fill="#ffd98f" opacity=".6"/><g transform="translate(200 210)"><circle cx="0" cy="0" r="5" fill="#ffd9b8"/><path d="M-5-1a5 5 0 0 1 10 0z" fill="#e2483f"/><circle cx="0" cy="-6" r="2" fill="#fff"/><path d="M-6 18V9a6 6 0 0 1 12 0v9z" fill="#3a5bd0"/><path d="M-5 5h10v3H-5z" fill="#ffd36b"/></g>`}]};
  const tenTh=(th,k)=>{const n=+th.slice(5);return `<g class="cl-chuT" fill="${T[k][3]}"><text x="${n>9?22:30}" y="172" class="cl-soT">${n}</text><text x="26" y="40" class="cl-thT">Tháng<tspan dx="9" class="cl-thN">${th.slice(0,4)}</tspan></text></g>`};
  const ve1=(k,th)=>`<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" ${th?`role="img" aria-label="Tháng ${+th.slice(5)} năm ${th.slice(0,4)}, tranh ${T[k][0]}"`:'aria-hidden="true"'}>${T[k][4]()}${th?tenTh(th,k):''}${T[k][5]()}</svg>`;

  const hinh=(k)=>`<svg viewBox="-4 -4 72 72" aria-hidden="true"><g class="cl-ol">${N[k][1].replace(/<text.*?<\/text>/g,'')}</g>${N[k][1]}</svg>`;
  /* giấy: tên, nền, mép, chữ, kẻ, bút ghi chú, màu Chủ nhật */
  const G={oly:['Ô ly','#fffef9','#e6e0d2','#2a2633','#c9d6ea','#2447a8','#c9302c'],kem:['Kem','#fdf3dc','#eadbb8','#3a2c18','#e8d6ae','#2447a8','#c2410c'],hong:['Hồng phấn','#fde4e8','#f0c6cf','#42202a','#f1c4ce','#7d2562','#b3243a'],bacha:['Bạc hà','#dcf5e7','#bfe2cf','#17382a','#bce0cd','#1f4f96','#b8361c'],troi:['Xanh trời','#deedfc','#bfd8f2','#1a2c48','#bdd6f0','#6f3412','#b8322c'],dem:['Giấy đen','#1f2430','#12161f','#f6f1e4','#3d4557','#ffd98a','#ff9a86']};
  const M={luc:['#12793f','#6fe0a0','xanh lục'],lam:['#2358d0','#9cc0ff','xanh lam'],cam:['#d2470f','#ffa873','cam'],tim:['#7440c8','#d0b0ff','tím']};
  /* dấu ngày học, khung 60×50. Mọi ngày dùng chung MỘT nét khoanh, không xoay, để cả tờ lịch đều nhau; hôm nay (nét đứt) và ngày dùng thẻ cũng theo nét này. */
  const VK='M40 7C25 1 7 8 6 24.500S18 44 32 44s23-9 22-21S38 3 19 8.500';
  const DAU={khoanh:['Khoanh bút',(c)=>`<path d="${VK}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`],to:['Tô kín',(c)=>`<path d="M31 4c14-1 23 8 23 20S45 44 31 44 6 37 6 24 17 5 31 4z" fill="${c}"/>`],gach:['Bút dạ quang',(c)=>`<path d="M8 26L52 22" stroke="${c}" stroke-width="25" opacity=".3"/><path d="M8 32L52 29" stroke="${c}" stroke-width="11" opacity=".2"/>`],lua:['Ngọn lửa',(c)=>`<path d="M32-4c2 9 21 14 21 30a23 20 0 0 1-46 0c0-9 7-11 9-18 4 2 5 4 6 7 6-5 10-11 10-19z" fill="${c}" opacity=".32"/>`]};
  /* bốn kiểu chữ số tháng, đều là chữ viết tay (mã giữ nguyên như Code.gs) */
  const C={phich:['Bút dạ','400 1.7rem Sriracha,cursive'],but:['Bút lông','400 1.5rem Pacifico,cursive'],viet:['Bút bi','400 1.9rem "Patrick Hand",cursive'],tron:['Tròn trịa','700 1.6rem Mali,cursive']};
  const hinhDau=(trong,them='')=>`<svg class="cl-dau-h${them}" viewBox="0 0 60 50" aria-hidden="true">${trong}</svg>`;

  /* ================= 2. TRANG LỊCH ================= */
  const THUONG = ['colen', 'dinh', 'trasua', 'sao', 'tenlua', 'tim', 'maytinh', 'meo', 'khicau', 'set']; // nhãn mời dán sau khi học xong
  const MO_TRANH = ['doi', 'hoa', 'cucquang']; // mở ở mốc 1, 2, 3
  const SAN = ['dem', 'bien', 'lab'];
  const TO_DA = 40;
  const p2 = (n) => String(n).padStart(2, '0');
  const soNgay = (th) => new Date(Date.UTC(+th.slice(0, 4), +th.slice(5), 0)).getUTCDate();
  const cong = (th, k) => new Date(Date.UTC(+th.slice(0, 4), +th.slice(5) - 1 + k, 1)).toISOString().slice(0, 7);
  const vn = (d) => `${+d.slice(8)}/${+d.slice(5, 7)}`;
  const bit = (n, d) => !!((n || 0) & (1 << (d - 1)));
  const dem = (n) => { let c = 0; for (n = n >>> 0; n; n >>>= 1) c += n & 1; return c; };
  const chep = (o) => JSON.parse(JSON.stringify(o));
  const u = (n) => `calc(var(--u) * ${n})`; // 1 = 1% bề ngang tờ lịch

  let roiTruoc = null; // trang Lịch mở trước mà chưa đóng (app.js vẽ lại không qua đổi địa chỉ)
  App.cuonLich = function (ctx) {
    const { $app, esc, store, toast, uid, token, tabsHtml, lamDeNut, lopCard, popup } = ctx;
    // Luôn gửi bằng phiên của em đã mở trang này: em đăng xuất hay bạn khác đăng nhập ở tab bên cạnh thì không ghi nhầm người.
    const api = (a, b, o) => ctx.api(a, Object.assign({ token }, b), o);
    const NHAP = 'ld_lich_nhap_' + uid, THUONG_KEY = 'ld_lich_thuong_' + uid, MO_KEY = 'ld_lich_mo_' + uid;

    function mo(x, goi) {
      if (roiTruoc) roiTruoc();
      let D = null, moiVe = false, tuChon = false, xem = '', tt = false, chon = -1, ngay = '', tab = 'nhan', lui = [], dangGui = null, keo = false, xong = false, gioAn = '';
      const ngayVN = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      /* Phần chưa gửi được lên máy chủ: nhap.to[tháng], nhap.ghi[ngày] = { moi, goc, gui } — bản mới, bản trên máy chủ lúc em bắt đầu sửa,
       * bản đã gửi mà chưa biết kết quả. Mở lại trang chỉ gửi tiếp khi máy chủ vẫn còn giữ goc hoặc gui; đã khác thì máy khác sửa sau, bỏ bản nháp. */
      const docNhap = () => { const o = store.get(NHAP, null) || {}; return { to: o.to || {}, ghi: o.ghi || {} }; };
      const nhap = docNhap();
      const may = { to: {}, ghi: {} }; // bản đang có trên máy chủ
      const chuoi = JSON.stringify;
      $app.innerHTML = `<h1>Thành tích</h1>${tabsHtml(x)}<div class="cl" id="cl"><div class="cl-dau"><h2>Cuốn lịch của em</h2><div class="cl-chuoi" id="clChuoi"></div></div>
        <section class="cl-viec" id="clViec" hidden></section>
        <section class="cl-trai" aria-label="Tờ lịch tháng"><div class="cl-khung"><div class="cl-chan"></div><div class="cl-lx" aria-hidden="true">${'<i></i>'.repeat(14)}</div><div class="cl-to" id="clTo"><div class="cl-cho">Đang mở lịch…</div></div></div>
          <div class="cl-cc" id="clCc" hidden><button type="button" class="cl-nut" data-v="xoay">Xoay</button><button type="button" class="cl-nut" data-v="to">To hơn</button><button type="button" class="cl-nut" data-v="nho">Nhỏ lại</button><button type="button" class="cl-nut" data-v="go">Gỡ ra</button></div>
          <div class="cl-dh"><button type="button" class="cl-nut" id="clTruoc" aria-label="Tháng trước" disabled>Trước</button><button type="button" class="cl-nut cl-ch" id="clTT" disabled>Trang trí lịch</button><button type="button" class="cl-nut" id="clSau" aria-label="Tháng sau" disabled>Sau</button></div>
          <p class="cl-luu" id="clLuu" role="status"></p></section>
        <section class="cl-ben" id="clBen"></section>
        <section class="cl-ke" id="clKe" aria-label="Bộ lịch năm học" hidden><h2>Bộ lịch năm học của em</h2><p id="clKeTxt"></p><div class="cl-bias" id="clBias"></div></section></div>`;
      const goc = document.getElementById('cl'), $ = (i) => document.getElementById(i), to = $('clTo'), ben = $('clBen'), viec = $('clViec');
      const doCo = () => { const w = to.clientWidth; if (w) to.style.setProperty('--u', w / 100 + 'px'); };
      doCo();
      const ro = window.ResizeObserver ? new ResizeObserver(doCo) : null;
      if (ro) ro.observe(to); else window.addEventListener('resize', doCo);

      /* ---- dữ liệu ---- */
      const nay = () => D.homNay, thNay = () => D.homNay.slice(0, 7);
      const T0 = (th) => D.thang[th] || { hoc: 0, the: 0, nghi: 0, muc: 0, moc: [], dat: 0 };
      const daHoc = (d) => bit(T0(d.slice(0, 7)).hoc, +d.slice(8));
      const macDinh = (th) => ({ t: SAN[(+th.slice(5)) % 3], g: 'oly', m: 'luc', d: 'khoanh', c: 'phich', n: [] });
      const toi = (th) => D.to[th] || macDinh(th);
      const sua = (th) => D.to[th] || (D.to[th] = macDinh(th));
      const con = () => Math.max(0, D.tong - Object.keys(D.to).reduce((s, th) => s + D.to[th].n.length, 0));
      const hanNgay = (d) => D.han.filter((h) => h.ngay === d);
      const hanChinh = (d) => (d < nay() ? null : hanNgay(d).find((h) => h.loai === 'THI') || hanNgay(d).find((h) => !h.xong) || null);
      const mucTranh = (k) => MO_TRANH.indexOf(k) + 1; // 0 = có sẵn
      const chuaNhan = () => moiVe && daHoc(nay()) && con() > 0 && store.get(THUONG_KEY, '') !== nay();

      /* ---- lưu ---- */
      const baoLuu = (t) => { const e = $('clLuu'); if (e && goc.isConnected) e.textContent = t; };
      const coNhap = () => Object.keys(nhap.to).length + Object.keys(nhap.ghi).length > 0;
      /** Ghi một mục nháp xuống máy; đọc lại kho trước để không xóa mục của tab khác. */
      const ghiNhap = (loai, k) => {
        const o = docNhap();
        if (nhap[loai][k]) o[loai][k] = nhap[loai][k]; else delete o[loai][k];
        if (Object.keys(o.to).length + Object.keys(o.ghi).length) store.set(NHAP, o); else store.del(NHAP);
      };
      const themNhap = (loai, k, moi) => { const c = nhap[loai][k]; nhap[loai][k] = { moi, goc: c ? c.goc : may[loai][k] || '', gui: c ? c.gui : undefined }; ghiNhap(loai, k); };
      const nhapTo = (th) => { themNhap('to', th, chep(toi(th))); baoLuu(''); };
      const goiGui = () => {
        const ds = Object.keys(nhap.to).map((th) => ({ thang: th, to: chep(nhap.to[th].moi) })), ghi = {};
        Object.keys(nhap.ghi).forEach((d) => { ghi[d] = nhap.ghi[d].moi; });
        if (Object.keys(ghi).length) { if (ds.length) ds[0].ghi = ghi; else ds.push({ ghi }); }
        ds.forEach((g) => {
          if (g.to) { nhap.to[g.thang].gui = chuoi(g.to); ghiNhap('to', g.thang); }
          Object.keys(g.ghi || {}).forEach((d) => { nhap.ghi[d].gui = g.ghi[d]; ghiNhap('ghi', d); });
        });
        return ds;
      };
      /** Rời trang, ẩn tab: gửi hết, kể cả chữ đang gõ dở; đang có lượt lưu chạy thì gửi thêm ngay, không chờ. */
      const guiNot = () => {
        const o = $('clGhi');
        if (o && !o.disabled && ngay && goc.isConnected) luuGhi(ngay, o.value, true);
        if (!coNhap() || !moiVe) return;
        if (dangGui) goiGui().forEach((g) => api('cuonLichLuu', g, { keepalive: true }).catch(() => {}));
        else gui({ keepalive: true });
      };
      /** Gửi phần chưa lưu, mỗi lần một tờ. Đang gửi mà em sửa tiếp thì phần sửa sau vẫn nằm trong bản nháp và được gửi lượt kế. */
      function gui(opts) {
        if (dangGui || !coNhap() || !moiVe) return dangGui || Promise.resolve();
        const ds = goiGui();
        baoLuu('Đang lưu…');
        dangGui = (async () => {
          let bo = 0;
          for (const g of ds) {
            let r;
            try { r = await api('cuonLichLuu', g, opts); } catch (e) {
              if (g.to && /chưa mở/.test(e.message)) { delete nhap.to[g.thang]; ghiNhap('to', g.thang); if (g.ghi) ds.push({ ghi: g.ghi }); continue; } // tờ đã ra ngoài năm học: bỏ bản nháp
              throw e;
            }
            if (g.to) {
              const n = nhap.to[g.thang];
              may.to[g.thang] = chuoi(r.to);
              if (n && chuoi(n.moi) === chuoi(g.to)) {
                delete nhap.to[g.thang];
                if (r.boNhan) { D.to[g.thang] = r.to; bo += r.boNhan; }
              } else if (n) n.goc = may.to[g.thang];
              ghiNhap('to', g.thang);
            }
            Object.keys(g.ghi || {}).forEach((d) => {
              const n = nhap.ghi[d], co = (r.ghi && r.ghi[d]) || '';
              may.ghi[d] = co;
              if (n && n.moi === g.ghi[d]) {
                delete nhap.ghi[d];
                if (co) D.ghi[d] = co; else delete D.ghi[d];
              } else if (n) n.goc = co;
              ghiNhap('ghi', d);
            });
            D.tong = r.tong;
          }
          App.cacheDel('cuonLich');
          if (!coNhap()) baoLuu('Đã lưu.');
          if (bo) { toast(`Em hết nhãn nên ${bo} nhãn dán sau cùng chưa giữ được.`); if (goc.isConnected && !keo) { chon = -1; ve(); } }
        })().then(() => { dangGui = null; if (coNhap() && !tt) return gui(opts); return undefined; }, (e) => {
          dangGui = null;
          if (e.auth) return;
          baoLuu('Chưa lưu được. Phần em vừa sửa vẫn giữ trên máy này, mở lại Lịch là máy tự gửi.');
        });
        App.lichDangLuu = dangGui; // mở lại Lịch ngay thì chờ lượt lưu này xong rồi mới đọc
        return dangGui;
      }
      const an = () => { // ẩn tab thì gửi; mở lại tab mà đã sang ngày khác thì tải lại trang Lịch
        if (document.visibilityState === 'hidden') { gioAn = ngayVN(); guiNot(); } else if (gioAn && gioAn !== ngayVN() && goc.isConnected) window.dispatchEvent(new Event('hashchange'));
      };
      const roi = () => { // rời trang Lịch
        if (xong) return;
        xong = true; if (roiTruoc === roi) roiTruoc = null;
        document.removeEventListener('visibilitychange', an);
        window.removeEventListener('hashchange', roi); window.removeEventListener('pagehide', guiNot);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', doCo);
        guiNot();
      };
      roiTruoc = roi; document.addEventListener('visibilitychange', an);
      window.addEventListener('hashchange', roi); window.addEventListener('pagehide', guiNot);

      /* ---- vẽ ---- */
      const bia = (th) => { const t = toi(th); return ve1(t.t, th).replace('class="cl-chuT"', `class="cl-chuT cl-${t.c}"`); };
      const nhanO = (d) => { // chữ nhỏ dưới số ngày: hạn nộp → ghi chú → đến lượt em → giữ lửa → nghỉ
        const h = hanChinh(d), o = T0(d.slice(0, 7));
        if (h) return `<em class="cl-han"><i>${h.loai === 'THI' ? 'Ngày thi' : 'Hạn nộp'}</i></em>`;
        if (D.ghi[d]) return `<em><i>${esc(D.ghi[d])}</i></em>`;
        if (d === nay() && !daHoc(d)) return '<em class="cl-luot"><i>Đến lượt em!</i></em>';
        return bit(o.the, +d.slice(8)) && !daHoc(d) ? '<em class="cl-mo">giữ lửa</em>' : bit(o.nghi, +d.slice(8)) ? '<em class="cl-mo">nghỉ</em>' : '';
      };
      const docO = (d) => {
        const o = T0(d.slice(0, 7)), n = +d.slice(8), h = hanNgay(d);
        return `Ngày ${vn(d)}${d === nay() ? ', hôm nay' : ''}${bit(o.hoc, n) ? ', đã học' : bit(o.the, n) ? ', dùng thẻ giữ lửa' : ''}${bit(o.nghi, n) ? ', ngày nghỉ' : ''}${h.map((k) => (k.loai === 'THI' ? ', ngày thi ' : ', hạn nộp ') + k.ten).join('')}${D.ghi[d] ? ', ghi chú: ' + D.ghi[d] : ''}`;
      };
      const DAT = `<svg class="cl-dat" viewBox="0 0 100 100" role="img" aria-label="Dấu ĐẠT của tháng"><circle cx="50" cy="50" r="47" fill="#fffdf4"/><path d="M50 4l7 5 8-3 5 7 9 0 2 8 8 3-1 9 6 6-4 8 4 8-6 6 1 9-8 3-2 8-9 0-5 7-8-3-7 5-7-5-8 3-5-7-9 0-2-8-8-3 1-9-6-6 4-8-4-8 6-6-1-9 8-3 2-8 9 0 5-7 8 3z" fill="#c8321f"/><circle cx="50" cy="48" r="33" fill="none" stroke="#fffdf4" stroke-width="2"/><text x="50" y="58" font-size="29" font-weight="900" text-anchor="middle" fill="#fffdf4" style="font-family:var(--dam)">ĐẠT</text></svg>`;
      function veTo(vua) {
        const th = xem, t = toi(th), g = G[t.g] || G.oly, toiMau = t.g === 'dem', cc = M[t.m][toiMau ? 1 : 0], o = T0(th), n = soNgay(th);
        const lech = (new Date(th + '-01T00:00:00Z').getUTCDay() + 6) % 7;
        goc.style.setProperty('--nen', T[t.t][2]); goc.style.setProperty('--sang', T[t.t][3]);
        to.className = 'cl-to' + (tt ? ' cl-trangtri' : '');
        Object.entries({ '--giay': g[1], '--giay2': g[2], '--muc2': g[3], '--ke': g[4], '--butbi': g[5], '--do': g[6], '--muc': cc, '--nguoc': toiMau ? '#1f2430' : '#fff', '--daq': toiMau ? '#5b4a14' : '#ffe873' }).forEach(([k, v]) => to.style.setProperty(k, v));
        const cell = (i) => {
          const d = th + '-' + p2(i + 1), co = bit(o.hoc, i + 1), la = d === nay();
          const cls = ['cl-o', co && 'cl-h', co && t.d === 'to' && 'cl-kin', (lech + i) % 7 === 6 && 'cl-cn', la && 'cl-nay', la && !co && 'cl-doi', bit(o.nghi, i + 1) && !co && 'cl-nghi', d > nay() && 'cl-sau', d === ngay && !tt && 'cl-chon'].filter(Boolean).join(' ');
          const hinhO = co ? hinhDau(DAU[t.d][1](cc), d === vua ? ' cl-ve' : '')
            : la ? hinhDau(`<path d="${VK}" fill="none" stroke="${cc}" stroke-width="3" stroke-dasharray="6 6.500" stroke-linecap="round"/>`)
              : bit(o.the, i + 1) ? hinhDau(`<path d="${VK}" fill="#7cc7ee3d" stroke="#4fa9d8" stroke-width="3" stroke-linecap="round"/>`) : '';
          return `<button type="button" class="${cls}" data-d="${d}"${tt ? ' tabindex="-1"' : ''} aria-label="${esc(docO(d))}"${d === ngay ? ' aria-pressed="true"' : ''}>${hinhO}<span class="cl-so">${i + 1}</span>${nhanO(d)}</button>`;
        };
        to.innerHTML = `<div class="cl-tranh">${bia(th)}</div>${o.dat ? DAT : ''}
          <div class="cl-luoi${t.g === 'oly' ? ' cl-oly' : ''}">${['Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'CN'].map((k, i) => `<b${i > 5 ? ' class="cl-cn"' : ''}>${k}</b>`).join('')}${'<span></span>'.repeat(lech)}${Array.from({ length: n }, (_, i) => cell(i)).join('')}${'<span></span>'.repeat((7 - (lech + n) % 7) % 7)}</div>
          ${t.n.map((k, i) => `<button type="button" class="cl-nhan${i === chon ? ' cl-on' : ''}" data-i="${i}" ${tt ? '' : 'tabindex="-1" aria-hidden="true"'} aria-label="Nhãn ${esc(N[k[0]][0])}" style="left:${u(k[1])};top:${u(k[2])};width:${u(k[3])};transform:translate(-50%,-50%) rotate(${k[4]}deg)">${hinh(k[0])}</button>`).join('')}`;
      }
      /** Vẽ lại, giữ chỗ đang chọn bằng bàn phím. */
      function ve(o) {
        const a = document.activeElement, tim = !a || !goc.contains(a) ? '' : a.id ? '#' + a.id : a.dataset.d ? `[data-d="${a.dataset.d}"]` : a.dataset.i ? `.cl-nhan[data-i="${a.dataset.i}"]` : (() => { const k = Object.keys(a.dataset)[0]; return k ? `[data-${k}="${a.dataset[k]}"]` : ''; })();
        veTo(o && o.vua); veBen(); veKe();
        const c = D.chuoi;
        $('clChuoi').innerHTML = `<div class="cl-lua">${hinh('lua')}<div><b>${+c.so || 0}</b>chuỗi ngày học</div></div><div><b>${+c.kyLuc || 0}</b>kỷ lục</div><div><b>${+c.theCon || 0}/${Math.max(+c.theToiDa || 2, +c.theCon || 0)}</b>thẻ giữ lửa</div>`;
        $('clCc').hidden = !(tt && chon >= 0);
        const bt = $('clTT'); bt.disabled = !moiVe; bt.textContent = tt ? 'Trang trí xong' : 'Trang trí lịch';
        $('clTruoc').disabled = xem <= D.dau; $('clSau').disabled = xem >= D.sua;
        if (tim) { const f = [tim, tt && '.cl-nhan', '#clTT'].map((q) => q && goc.querySelector(q)).find((e) => e && !e.disabled && !e.closest('[hidden]')); if (f && f !== document.activeElement) f.focus({ preventScroll: true }); }
      }
      function veKe() {
        const ds = []; for (let th = D.dau; th <= D.cuoi && ds.length < 13; th = cong(th, 1)) ds.push(th);
        const dat = ds.filter((th) => T0(th).dat).length, thi = D.han.filter((h) => h.loai === 'THI').map((h) => h.ngay.slice(0, 7));
        $('clKe').hidden = false;
        $('clKeTxt').textContent = dat ? `${dat} tờ đã có dấu ĐẠT.` : 'Tháng nào đủ ngày học thì tờ lịch đó có dấu ĐẠT.';
        const b = $('clBias'), cu = b.scrollLeft, dau = !b.firstChild;
        b.innerHTML = ds.map((th) => (th <= D.sua
          ? `<button type="button" class="cl-bia" data-th="${th}"${th === xem ? ' aria-current="true"' : ''} aria-label="Tháng ${+th.slice(5)}/${th.slice(0, 4)}"><div aria-hidden="true">${bia(th)}</div><span>${th > thNay() ? (thi.includes(th) ? 'Tháng thi, trang trí trước' : 'Trang trí trước') : `${dem(T0(th).hoc)} ngày học${T0(th).dat ? ' · ĐẠT' : ''}`}</span></button>`
          : `<div class="cl-bia cl-trong"><div>${+th.slice(5)}</div><span>${thi.includes(th) ? 'Tháng thi' : 'Chưa mở'}</span></div>`)).join('');
        const la = dau && b.querySelector('[aria-current]');
        b.scrollLeft = la ? Math.max(0, la.offsetLeft - b.offsetLeft - 44) : cu;
      }
      let tabVe = '';
      function veBen() {
        const cuonX = ben.querySelector('.cl-ngang'), x0 = cuonX ? cuonX.scrollLeft : 0;
        const v = tt ? '' : khungViec(); viec.innerHTML = v; viec.hidden = !v;
        goc.classList.toggle('cl-tt', tt);
        ben.innerHTML = tt ? bangTrangTri() : (ngay && ngay.slice(0, 7) === xem ? ngayHtml(ngay) : '') + (chuaMoc() ? '' : theDau()) + lop() + cachTinh();
        const m = ben.querySelector('.cl-ngang'); if (m && tabVe === tab) m.scrollLeft = x0;
        tabVe = tab;
        goc.style.setProperty('--day', ben.offsetHeight + 'px');
      }

      /* ---- cột bên: trang trí ---- */
      function bangTrangTri() {
        const t = toi(xem), k = con(), moc = T0(thNay()).moc;
        const muc = tab === 'nhan' ? `<h3 class="cl-t">${k ? `Em còn ${k} nhãn` : 'Hết nhãn rồi'}</h3><p class="cl-nho cl-an">${k ? 'Bấm một nhãn để dán, rồi kéo tới chỗ em thích.' : 'Học thêm một ngày là có thêm một nhãn. Gỡ nhãn cũ ra cũng dùng lại được.'}</p>
            <div class="cl-kho cl-ngang">${Object.keys(N).map((c) => `<button type="button" data-nhan="${c}" aria-label="Dán ${esc(N[c][0])}" title="${esc(N[c][0])}"${k ? '' : ' disabled'}>${hinh(c)}</button>`).join('')}</div>`
          : tab === 'tranh' ? `<h3 class="cl-t cl-an">Tranh của tháng</h3><p class="cl-nho cl-an">Đổi tranh thì cả trang đổi màu theo.</p><div class="cl-can cl-ngang">${Object.keys(T).map((c) => { const khoa = mucTranh(c) > D.mo;
            return `<button type="button" data-tranh="${c}" aria-pressed="${t.t === c}"${khoa ? ' disabled' : ''}>${ve1(c)}<span>${T[c][0]}${khoa ? ` <small>Mở khi một tháng đạt mốc ${mucTranh(c)}${moc[mucTranh(c) - 1] ? ` (tháng này là ${moc[mucTranh(c) - 1]} ngày học)` : ''}</small>` : ''}</span></button>`; }).join('')}</div>`
            : `<div class="cl-gc"><h3>Kiểu chữ số tháng</h3><div class="cl-hang">${Object.keys(C).map((c) => `<button type="button" class="cl-r" data-chu="${c}" aria-pressed="${t.c === c}" aria-label="${C[c][0]}" title="${C[c][0]}" style='font:${C[c][1]}'>${+xem.slice(5)}</button>`).join('')}</div>
            <h3>Giấy</h3><div class="cl-hang">${Object.keys(G).map((c) => `<button type="button" data-giay="${c}" aria-pressed="${t.g === c}" aria-label="${G[c][0]}" title="${G[c][0]}" style="background:${c === 'oly' ? 'linear-gradient(#5b8fd666 1px,#0000 1px) 0 0/10px 10px,linear-gradient(90deg,#5b8fd666 1px,#0000 1px) 0 0/10px 10px,' : ''}${G[c][1]}"></button>`).join('')}</div>
            <h3>Màu mực</h3><div class="cl-hang">${Object.keys(M).map((c) => `<button type="button" data-mau="${c}" aria-pressed="${t.m === c}" aria-label="Mực ${M[c][2]}" title="${M[c][2]}" style="background:${M[c][0]}"></button>`).join('')}</div>
            <h3>Cách đánh dấu ngày học</h3><div class="cl-hang">${Object.keys(DAU).map((c) => `<button type="button" data-dau="${c}" aria-pressed="${t.d === c}" aria-label="${DAU[c][0]}" title="${DAU[c][0]}"><svg viewBox="0 0 60 50" aria-hidden="true">${DAU[c][1](M[t.m][0])}</svg></button>`).join('')}</div></div>`;
        return `<div class="cl-giay cl-bang"><div class="cl-tab" role="group" aria-label="Chọn phần trang trí">${[['nhan', 'Nhãn dán'], ['tranh', 'Tranh'], ['giay', 'Giấy, chữ']].map(([c, v]) => `<button type="button" aria-pressed="${tab === c}" data-tab="${c}">${v}</button>`).join('')}</div>${muc}
          <div class="cl-cuoi"><button type="button" class="cl-nut" id="clLui"${lui.length ? '' : ' disabled'}>Hoàn tác</button><button type="button" class="cl-nut cl-ch" id="clXong">Trang trí xong</button></div></div>`;
      }
      /* ---- cột bên: việc của em ---- */
      /** Ô hôm nay đã có nhãn (em nhận nhãn thưởng ở máy khác) thì không mời chọn lần nữa. */
      const coNhanHomNay = () => {
        const o = to.querySelector('.cl-nay').getBoundingClientRect(), q = to.getBoundingClientRect(), w = q.width / 100;
        return toi(xem).n.some((k) => { const a = q.left + k[1] * w, b = q.top + k[2] * w; return a > o.left && a < o.right && b > o.top && b < o.bottom + o.height * 0.15; });
      };
      function khungViec() {
        const d = nay();
        if (xem !== thNay()) return '';
        if (chuaNhan() && !coNhanHomNay()) return `<div class="cl-giay cl-bang" id="clThuong"><h3 class="cl-t">Xong ngày ${vn(d)}! Chọn nhãn thưởng</h3><p class="cl-nho">Bấm một nhãn để dán vào ngày hôm nay. Em còn ${con()} nhãn.</p><div class="cl-kho">${THUONG.map((k) => `<button type="button" data-thuong="${k}" aria-label="Dán ${esc(N[k][0])}" title="${esc(N[k][0])}">${hinh(k)}</button>`).join('')}</div><button type="button" class="cl-nut" id="clDeSau" style="margin-top:12px">Để sau</button></div>`;
        const nr = x.nr || {};
        if (daHoc(d) || nr.homThi || nr.nghi || nr.conNgay === 1) return '';
        const c = D.chuoi;
        const cau = c.trangThai === 'cuoi' ? `Hôm nay là ngày cuối giữ chuỗi <b>${+c.so} ngày</b>. ` : c.trangThai === 'khep' ? `Ngọn lửa ${c.khep ? +c.khep.so + ' ngày ' : ''}đã tắt, kỷ lục <b>${+c.kyLuc} ngày</b> vẫn là của em. ` : +c.lo > 0 ? `Em đã lỡ ${+c.lo} ngày, chuỗi vẫn giữ. ` : '';
        return `<div class="cl-giay cl-bang" id="clHomNay"><h3 class="cl-t">Hôm nay ${vn(d)}, đến lượt em!</h3><p>${cau}Nộp một bài làm nghiêm túc là em được khoanh ngày này và có thêm một nhãn dán.${D.ghi[d] ? ` Em có ghi cho hôm nay: <b>${esc(D.ghi[d])}</b>.` : ''}</p>${lamDeNut()}</div>`;
      }
      function ngayHtml(d) {
        const o = T0(d.slice(0, 7)), n = +d.slice(8), h = hanNgay(d);
        const cau = bit(o.hoc, n) ? 'Em đã học ngày này.' : bit(o.the, n) ? 'Em nghỉ ngày này và đã dùng một thẻ giữ lửa.' : d === nay() ? 'Hôm nay em chưa học.' : bit(o.nghi, n) ? 'Ngày nghỉ chung, không tính là lỡ chuỗi.' : d > nay() ? 'Ngày sắp tới. Em ghi việc cần nhớ vào đây.' : 'Ngày này em không có bài làm nào.';
        return `<div class="cl-giay cl-bang" id="clNgay"><div class="cl-hai"><h3 class="cl-t">Ngày ${vn(d)}</h3><button type="button" class="cl-nut cl-nho2" id="clDong">Đóng</button></div><p>${cau}</p>
          ${h.length ? `<ul class="cl-dsHan">${h.map((k) => `<li><b>${k.loai === 'THI' ? 'Ngày thi' : 'Hạn nộp'}:</b> ${k.loai === 'HAN' && k.mo && !k.xong ? `<a href="#/lam-bai/${encodeURIComponent(k.id)}">${esc(k.ten)}</a>` : esc(k.ten)}${k.xong ? ' (em đã nộp)' : ''}</li>`).join('')}</ul>` : ''}
          <label for="clGhi">Ghi chú của em</label><input type="text" id="clGhi" autocomplete="off" placeholder="Ví dụ: KT Bài 9" value="${esc(D.ghi[d] || '')}"${moiVe ? '' : ' disabled'}><p class="cl-nho" style="margin:6px 0 0">Tối đa 24 ký tự. Bạn bè không thấy ghi chú này.</p>
          <div class="cl-chip">${['KT 15 phút', 'Thi học kỳ', 'Ôn Sổ tay'].map((k) => `<button type="button" data-ghi="${k}"${moiVe ? '' : ' disabled'}>${k}</button>`).join('')}</div></div>`;
      }
      const chuaMoc = () => !T0(xem).muc; // tháng gần như nghỉ cả tháng: không có thẻ đóng dấu
      function theDau() {
        const o = T0(xem), h = dem(o.hoc), m = o.moc, th = +xem.slice(5), cot = Math.max(m[0], m[1] - m[0], m[2] - m[1]);
        const hang = m.map((den, r) => {
          const tu = r ? m[r - 1] : 0, k = MO_TRANH[r], coTranh = D.mo > r;
          return Array.from({ length: cot }, (_, i) => { const s = tu + i + 1; return s > den ? '<i></i>' : s <= h ? '<span class="cl-co"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5.500 6L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' : `<span class="${s === h + 1 ? 'cl-tiep' : ''}">${s}</span>`; }).join('')
            + `<figure class="${coTranh ? 'cl-co' : ''}" title="Tranh ${T[k][0]}">${ve1(k)}</figure>`;
        }).join('');
        const r = o.dat ? -1 : m.findIndex((v) => v > h), ke = r < 0 ? 0 : m[r], thieu = ke - h;
        let conNgay = 0; // số ngày còn học được trong tháng
        if (xem === thNay()) for (let i = +nay().slice(8); i <= soNgay(xem); i++) if (!bit(o.nghi, i) && !(i === +nay().slice(8) && daHoc(nay()))) conNgay++;
        const duoc = ke ? [D.mo > r ? '' : `mở tranh <b>${T[MO_TRANH[r]][0]}</b>`, D.xp && r >= (o.nhan || 0) ? `được <b>+${+D.xp[r]} XP</b>` : '', r === 2 ? 'có dấu <b>ĐẠT</b>' : ''].filter(Boolean).join(', ') : '';
        const cau = xem > thNay() ? 'Tháng này chưa tới. Em chọn tranh và ghi trước việc cần nhớ được rồi.'
          : !ke ? 'Em đã đủ cả thẻ và có dấu <b>ĐẠT</b> của tháng.'
            : xem < thNay() ? `Tháng ${th} em có ${h} ngày học.`
              : conNgay >= thieu ? `Thêm <b>${thieu} ngày học</b> nữa là em ${duoc || 'đủ ' + ke + ' ngày'}.` : 'Mỗi ngày học vẫn giữ lửa và có thêm một nhãn. Sang tháng mới, em bắt đầu thẻ mới.';
        const nghi = dem(o.nghi);
        return `<div class="cl-giay" id="clThe"><h3 class="cl-t">${h ? `${h} dấu trong tháng ${th}` : `Thẻ đóng dấu tháng ${th}`}</h3><p class="cl-nho">Mỗi ngày học một dấu, không cần liền nhau.${o.giam ? ` Tháng này ${nghi ? `có ${nghi} ngày nghỉ` : 'ngắn'} nên chỉ cần ${o.muc} ngày.` : ''}</p>
          <div class="cl-tem${cot > 8 ? ' cl-hep' : ''}" style="grid-template-columns:repeat(${cot},minmax(0,1fr)) minmax(0,1.9fr)" role="img" aria-label="${h} trên ${o.muc} ngày học">${hang}</div><p style="margin:0">${cau}</p></div>`;
      }
      const lop = () => { const t = D.tt && (D.tt.lop || D.tt.truoc); return t ? `<div class="cl-lop">${lopCard(t)}</div>` : ''; };
      function cachTinh() {
        const c = D.chuoi, lo = +c.loToiDa || 2;
        return `<details class="cl-giay" id="clCach"><summary>Cách tính ngày học và giữ chuỗi</summary><ul>
          <li><b>Ngày học</b> là ngày em nộp ít nhất một bài làm nghiêm túc: làm từ nửa số câu, từ 1/3 thời gian, đúng ít nhất 1 câu. Bài luyện đúng dưới 1/3 thì cần làm từ 80% số câu và ở lại từ nửa thời gian.</li>
          <li>Mỗi ngày học có một nhãn dán. Nhãn chưa dán để dành được, không mất khi sang tháng.</li>
          <li>Lỡ 1–${lo} ngày liền: chuỗi đứng yên. Từ ngày thứ ${lo + 1}, mỗi ngày tự dùng một thẻ giữ lửa. Mỗi thứ Hai được một thẻ, giữ tối đa ${+c.theToiDa || 2} thẻ.${+c.theCon > (+c.theToiDa || 2) ? ` Em đang có thêm ${+c.theCon - (+c.theToiDa || 2)} thẻ thưởng Bứt phá.` : ''}</li>
          <li>Số ngày lỡ nhiều hơn số thẻ đang có thì chuỗi về 0. Khi đó thẻ không bị trừ và kỷ lục vẫn giữ. Ngày nghỉ chung thầy đặt không tính là lỡ.</li>
          <li>Chuỗi và lịch không cộng vào điểm thật.</li></ul></details>`;
      }

      /* ---- thao tác ---- */
      const hep = () => window.innerWidth < 900, em = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const cuon = (e, block) => e && e.scrollIntoView({ block: block || 'start', behavior: em ? 'smooth' : 'auto' });
      /** Chỉ cuộn khi tờ lịch đang khuất: bấm nhãn liên tiếp thì trang đứng yên. */
      const lenTren = () => { const r = to.getBoundingClientRect(); if (hep() && (r.top < 40 || r.top > window.innerHeight * 0.35)) cuon(to); };
      const nho = () => { lui.push(JSON.stringify([xem, toi(xem)])); if (lui.length > 30) lui.shift(); };
      const doiThang = (th) => { tuChon = true; xem = th; chon = -1; ngay = ''; ve(); to.classList.add('cl-lat'); };
      const danMoi = (k, a, b, w) => {
        if (con() < 1) return false;
        if (toi(xem).n.length >= TO_DA) { toast(`Mỗi tờ dán được tối đa ${TO_DA} nhãn.`); return false; }
        nho(); sua(xem).n.push([k, Math.round(a * 10) / 10, Math.round(b * 10) / 10, w, Math.round(Math.random() * 24 - 12)]); nhapTo(xem);
        return true;
      };
      const luuGhi = (d, v, khoan) => { v = v.replace(/\s+/g, ' ').trim(); if (v === (D.ghi[d] || '')) return; if (v) D.ghi[d] = v; else delete D.ghi[d]; themNhap('ghi', d, v); if (!khoan) gui(); };
      /** Đổi chữ ngay trong ô, không vẽ lại cả trang: em gõ xong bấm luôn sang chỗ khác thì cú bấm đó không mất. */
      const capO = (d) => { const o = to.querySelector(`[data-d="${d}"]`); if (!o) return; const e = o.querySelector('em'); if (e) e.remove(); o.insertAdjacentHTML('beforeend', nhanO(d)); o.setAttribute('aria-label', docO(d)); };
      goc.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b || b.disabled || !D) return;
        const d = b.dataset;
        if (b.id === 'clTruoc') doiThang(cong(xem, -1));
        else if (b.id === 'clSau') doiThang(cong(xem, 1));
        else if (b.id === 'clTT' || b.id === 'clXong') { tt = !tt; chon = -1; ngay = ''; if (tt) lui = []; ve(); if (tt) lenTren(); else { if (b.id === 'clXong') $('clTT').focus({ preventScroll: true }); gui(); } }
        else if (d.th) { doiThang(d.th); cuon(to, 'center'); }
        else if (d.d) { ngay = ngay === d.d ? '' : d.d; ve(); if (ngay && hep()) cuon($('clNgay'), 'nearest'); }
        else if (b.id === 'clDong') { const cu = ngay; ngay = ''; ve(); const o = to.querySelector(`[data-d="${cu}"]`); if (o) o.focus({ preventScroll: true }); }
        else if (b.id === 'clDeSau') { store.set(THUONG_KEY, nay()); ve(); }
        else if (d.ghi) { $('clGhi').value = d.ghi; luuGhi(ngay, d.ghi); capO(ngay); }
        else if (d.thuong) {
          const o = to.querySelector('.cl-nay').getBoundingClientRect(), q = to.getBoundingClientRect(), w = q.width / 100;
          if (!danMoi(d.thuong, (o.left + o.width / 2 - q.left) / w, (o.top + o.height * 0.8 - q.top) / w, 10.5)) return;
          store.set(THUONG_KEY, nay()); ve(); const c = to.querySelectorAll('.cl-nhan'); c[c.length - 1].classList.add('cl-moi'); lenTren(); gui();
          toast(`Đã dán nhãn “${N[d.thuong][0]}”. Bấm “Trang trí lịch” để kéo tới chỗ khác.`);
        } else if (d.tab) { tab = d.tab; ve(); }
        else if (d.nhan) { if (danMoi(d.nhan, [54, 72, 88, 40, 63, 80][toi(xem).n.length % 6] + Math.random() * 4, [22, 34, 46][toi(xem).n.length % 3] + Math.random() * 4, 15)) { chon = toi(xem).n.length - 1; ve(); const c = to.querySelector('.cl-on'); if (c) c.classList.add('cl-moi'); lenTren(); } }
        else if (d.tranh || d.giay || d.mau || d.dau || d.chu) { nho(); const t = sua(xem); [['tranh', 't'], ['giay', 'g'], ['mau', 'm'], ['dau', 'd'], ['chu', 'c']].forEach(([k, v]) => { if (d[k]) t[v] = d[k]; }); nhapTo(xem); ve(); lenTren(); }
        else if (b.id === 'clLui') { const [th, t] = JSON.parse(lui.pop()); D.to[th] = t; xem = th; chon = -1; nhapTo(th); ve(); }
        else if (d.v) {
          const t = sua(xem), k = t.n[chon];
          if (!k) return;
          nho();
          if (d.v === 'xoay') k[4] = (k[4] + 15) % 360;
          if (d.v === 'to') k[3] = Math.min(34, k[3] + 2.5);
          if (d.v === 'nho') k[3] = Math.max(7, k[3] - 2.5);
          if (d.v === 'go') { t.n.splice(chon, 1); chon = -1; }
          nhapTo(xem); ve();
        }
      });
      const cat24 = (e) => { const o = e.target; if (o.id !== 'clGhi' || e.isComposing) return; const a = Array.from(o.value); if (a.length > 24) o.value = a.slice(0, 24).join(''); }; // maxlength đếm một biểu tượng thành hai ký tự
      goc.addEventListener('input', cat24); goc.addEventListener('compositionend', cat24);
      goc.addEventListener('change', (e) => { if (e.target.id === 'clGhi' && ngay) { luuGhi(ngay, e.target.value); capO(ngay); } });
      goc.addEventListener('keydown', (e) => {
        if (e.target.id === 'clGhi' && e.key === 'Enter') { e.preventDefault(); luuGhi(ngay, e.target.value); capO(ngay); return; }
        if (e.key === 'Escape' && ngay) { if (!$('clGhi').disabled) luuGhi(ngay, $('clGhi').value); $('clDong').click(); return; }
        const v = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key], b = e.target.closest && e.target.closest('.cl-nhan');
        if (!tt || !b || !v) return;
        e.preventDefault(); chon = +b.dataset.i; nho();
        const k = sua(xem).n[chon], cao = to.clientHeight / (to.clientWidth / 100);
        k[1] = Math.max(3, Math.min(97, k[1] + v[0])); k[2] = Math.max(3, Math.min(cao - 3, k[2] + v[1])); nhapTo(xem); ve();
      });
      to.addEventListener('focusin', (e) => { const b = e.target.closest('.cl-nhan'); if (b && tt && !keo && +b.dataset.i !== chon) { chon = +b.dataset.i; to.querySelectorAll('.cl-nhan').forEach((k) => k.classList.toggle('cl-on', k === b)); $('clCc').hidden = false; } });
      to.addEventListener('pointerdown', (e) => {
        if (!tt || !D) return;
        const b = e.target.closest('.cl-nhan');
        if (!b) { if (chon >= 0) { chon = -1; ve(); } return; }
        e.preventDefault();
        const i = +b.dataset.i;
        chon = i; to.querySelectorAll('.cl-nhan').forEach((k) => k.classList.toggle('cl-on', k === b)); $('clCc').hidden = false;
        const w = to.clientWidth / 100, cao = to.clientHeight / w, k = sua(xem).n[i], x0 = k[1], y0 = k[2], cx = e.clientX, cy = e.clientY;
        let di = false; keo = true;
        try { b.setPointerCapture(e.pointerId); } catch (er) { /* trình duyệt cũ */ }
        const mv = (v) => {
          if (!di) { if (Math.hypot(v.clientX - cx, v.clientY - cy) < 3) return; di = true; nho(); }
          k[1] = Math.round(Math.max(3, Math.min(97, x0 + (v.clientX - cx) / w)) * 10) / 10; k[2] = Math.round(Math.max(3, Math.min(cao - 3, y0 + (v.clientY - cy) / w)) * 10) / 10;
          b.style.left = u(k[1]); b.style.top = u(k[2]);
        };
        const up = () => { keo = false; b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); if (di) { nhapTo(xem); veBen(); } };
        b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      });

      /** Nhận dữ liệu (bản lưu trên máy, rồi bản mới của máy chủ). Phần em sửa mà chưa gửi thì đè lên trên. */
      function nhanDuLieu(d, o) {
        d = chep(d);
        if (!o.stale) {
          moiVe = true; baoLuu('');
          Object.keys(d.to).forEach((th) => { may.to[th] = chuoi(d.to[th]); });
          Object.assign(may.ghi, d.ghi);
          let bo = 0;
          ['to', 'ghi'].forEach((l) => Object.keys(nhap[l]).forEach((k) => {
            const n = nhap[l][k], c = may[l][k] || '';
            if (c === n.goc || c === n.gui) return;
            if (c !== (l === 'to' ? chuoi(n.moi) : n.moi)) bo++;
            delete nhap[l][k]; ghiNhap(l, k);
          }));
          if (bo) toast('Lịch đã được sửa ở máy khác sau đó, nên máy này hiện bản mới nhất.');
        } else baoLuu('Đang lấy bản mới nhất…');
        Object.keys(nhap.to).forEach((th) => { if (th >= d.dau && th <= d.sua) d.to[th] = chep(nhap.to[th].moi); });
        Object.keys(nhap.ghi).forEach((k) => { if (nhap.ghi[k].moi) d.ghi[k] = nhap.ghi[k].moi; else delete d.ghi[k]; });
        D = d;
        if (!tuChon || xem < D.dau || xem > D.sua) { if (xem && xem !== thNay()) ngay = ''; xem = thNay(); }
        ve({ vua: chuaNhan() ? nay() : '' });
        if (moiVe && D.mo > (+store.get(MO_KEY, 0) || 0)) { store.set(MO_KEY, D.mo); toast(`Em mở được tranh mới: ${T[MO_TRANH[D.mo - 1]][0]}. Bấm “Trang trí lịch” rồi chọn Tranh để dùng.`); }
      }
      let taiXong = false;
      return App.cached('cuonLich', () => goi().then((d) => { taiXong = true; return d; }), nhanDuLieu, {}).then((d) => {
        if (!goc.isConnected || !d) return;
        if (!moiVe && taiXong) nhanDuLieu(d, { stale: false }); // bản mới y hệt bản lưu trên máy: chỉ cần mở khóa phần sửa
        if (!moiVe) { baoLuu('Chưa có mạng nên em chỉ xem được lịch. Có mạng thì mở lại để trang trí.'); return; }
        if (location.hash.split('/')[3] === 'lop' && $('tcLop')) $('tcLop').scrollIntoView({ block: 'start' });
        if (d && d.tt && d.tt.lop) popup({ tt: { lop: d.tt.lop, moiNhan: d.tt.moiNhan } });
        gui();
      }).catch((e) => { roi(); throw e; });
    }
    return { mo };
  };
}());
