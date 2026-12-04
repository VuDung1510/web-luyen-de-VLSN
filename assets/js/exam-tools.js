/* Pha 9: công cụ trong trang làm bài — máy tính bỏ túi khoa học và giấy nháp.
 * Chỉ chạy trên trình duyệt của học sinh, không gửi gì lên máy chủ.
 * Máy tính dùng bộ phân tích biểu thức tự viết (không dùng eval / Function). */
(function (root) {
  'use strict';

  /* ===================== MÁY TÍNH: phân tích & tính ===================== */
  const FUNCS = {
    'sin⁻¹': 'asin', 'cos⁻¹': 'acos', 'tan⁻¹': 'atan', sin: 'sin', cos: 'cos', tan: 'tan', ln: 'ln', log: 'log'
  };
  const FUNC_NAMES = Object.keys(FUNCS).sort((a, b) => b.length - a.length); // dài trước: "sin⁻¹" trước "sin"

  class CalcError extends Error { constructor(kind) { super(kind); this.kind = kind; } }
  const syntax = () => new CalcError('syntax');
  const mathErr = () => new CalcError('math');

  /** Tách chuỗi biểu thức thành các từ tố. */
  function tokenize(src) {
    const s = String(src).replace(/\s+/g, '');
    const out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.,]/.test(c)) {
        let j = i, dot = false, txt = '';
        while (j < s.length && /[0-9.,]/.test(s[j])) {
          if (s[j] === '.' || s[j] === ',') { if (dot) throw syntax(); dot = true; txt += '.'; } else txt += s[j];
          j++;
        }
        if (txt === '.') throw syntax();
        if (s[j] === 'E') { // ×10ˣ
          let k = j + 1, exp = '';
          if (s[k] === '+' || s[k] === '-' || s[k] === '−') { exp = s[k] === '+' ? '' : '-'; k++; }
          let digits = '';
          while (k < s.length && /[0-9]/.test(s[k])) digits += s[k++];
          if (!digits) throw syntax();
          txt += 'e' + exp + digits; j = k;
        }
        out.push({ t: 'num', v: parseFloat(txt) }); i = j; continue;
      }
      if (s.startsWith('Ans', i)) { out.push({ t: 'ans' }); i += 3; continue; }
      const fn = FUNC_NAMES.find((f) => s.startsWith(f, i));
      if (fn) { out.push({ t: 'fn', v: FUNCS[fn] }); i += fn.length; continue; }
      if (c === 'π') { out.push({ t: 'num', v: Math.PI }); i++; continue; }
      if (c === 'e') { out.push({ t: 'num', v: Math.E }); i++; continue; }
      if (c === '√') { out.push({ t: 'sqrt' }); i++; continue; }
      if (c === '²') { out.push({ t: 'sq' }); i++; continue; }
      if (c === '+') { out.push({ t: 'op', v: '+' }); i++; continue; }
      if (c === '-' || c === '−') { out.push({ t: 'op', v: '-' }); i++; continue; }
      if (c === '*' || c === '×') { out.push({ t: 'op', v: '*' }); i++; continue; }
      if (c === '/' || c === '÷') { out.push({ t: 'op', v: '/' }); i++; continue; }
      if (c === '^') { out.push({ t: 'op', v: '^' }); i++; continue; }
      if (c === '(') { out.push({ t: 'lp' }); i++; continue; }
      if (c === ')') { out.push({ t: 'rp' }); i++; continue; }
      throw syntax();
    }
    return out;
  }

  /** Tính biểu thức. opts: { deg: true|false, ans: số } → số; lỗi ném CalcError(kind = 'syntax' | 'math'). */
  function evaluate(src, opts) {
    const o = Object.assign({ deg: true, ans: 0 }, opts || {});
    const tk = tokenize(src);
    if (!tk.length) throw syntax();
    let p = 0;
    const peek = () => tk[p];
    const startsPrimary = (x) => x && (x.t === 'num' || x.t === 'ans' || x.t === 'fn' || x.t === 'lp' || x.t === 'sqrt');
    const toRad = (x) => (o.deg ? x * Math.PI / 180 : x);
    const fromRad = (x) => (o.deg ? x * 180 / Math.PI : x);
    const snap = (x) => (Math.abs(x) < 1e-12 ? 0 : x);

    function expr() {
      let v = term();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = tk[p++].v;
        const r = term();
        v = op === '+' ? v + r : v - r;
      }
      return v;
    }
    function term() {
      let v = unary();
      for (;;) {
        const x = peek();
        if (x && x.t === 'op' && (x.v === '*' || x.v === '/')) {
          p++;
          const r = unary();
          if (x.v === '/') { if (r === 0) throw mathErr(); v /= r; } else v *= r;
        } else if (startsPrimary(x)) { // nhân ngầm: 2π, 3(4+1), 2sin30
          v *= power();
        } else return v;
      }
    }
    // Chặn lồng quá sâu (ngoặc, dấu liên tiếp, lũy thừa): báo lỗi thay vì tràn ngăn xếp. Đếm độ lồng, không đếm số hạng.
    let depth = 0;
    function nest(fn) {
      if (++depth > 200) throw syntax();
      try { return fn(); } finally { depth--; }
    }
    function unary() {
      return nest(() => {
        const x = peek();
        if (x && x.t === 'op' && (x.v === '-' || x.v === '+')) { p++; const v = unary(); return x.v === '-' ? -v : v; }
        return power();
      });
    }
    function power() {
      const b = postfix();
      const x = peek();
      if (x && x.t === 'op' && x.v === '^') { p++; return pow(b, unary()); } // kết hợp phải: 2^3^2 = 2^9
      return b;
    }
    function pow(b, e) {
      const v = Math.pow(b, e);
      if (!isFinite(v) || isNaN(v)) throw mathErr();
      return v;
    }
    function postfix() {
      let v = primary();
      while (peek() && peek().t === 'sq') { p++; v = pow(v, 2); }
      return v;
    }
    /** Đối số của √ và hàm không có ngoặc: cho phép dấu ở đầu (√−4, sin−30). */
    function arg() {
      const x = peek();
      return x && x.t === 'op' && (x.v === '-' || x.v === '+') ? unary() : power();
    }
    function group() { // "(" expr ")" — thiếu ")" ở cuối biểu thức thì tự đóng
      p++;
      const v = expr();
      if (peek() && peek().t === 'rp') p++;
      else if (peek()) throw syntax();
      return v;
    }
    function primary() {
      const x = peek();
      if (!x) throw syntax();
      if (x.t === 'num') { p++; return x.v; }
      if (x.t === 'ans') { p++; return o.ans; }
      if (x.t === 'lp') return group();
      if (x.t === 'sqrt') { p++; const v = arg(); if (v < 0) throw mathErr(); return Math.sqrt(v); }
      if (x.t === 'fn') {
        p++;
        const a = peek() && peek().t === 'lp' ? group() : arg();
        switch (x.v) {
          case 'sin': return snap(Math.sin(toRad(a)));
          case 'cos': return snap(Math.cos(toRad(a)));
          case 'tan': { const c = Math.cos(toRad(a)); if (Math.abs(c) < 1e-12) throw mathErr(); return snap(Math.sin(toRad(a)) / c); }
          case 'asin': if (a < -1 || a > 1) throw mathErr(); return fromRad(Math.asin(a));
          case 'acos': if (a < -1 || a > 1) throw mathErr(); return fromRad(Math.acos(a));
          case 'atan': return fromRad(Math.atan(a));
          case 'ln': if (a <= 0) throw mathErr(); return Math.log(a);
          case 'log': if (a <= 0) throw mathErr(); return Math.log10(a);
        }
      }
      throw syntax();
    }

    const v = expr();
    if (p < tk.length) throw syntax();
    if (!isFinite(v) || isNaN(v)) throw mathErr();
    return v;
  }

  /** Số → chữ hiển thị: tối đa 10 chữ số có nghĩa, dấu phẩy thập phân; rất lớn/rất nhỏ thì a×10^n. */
  function format(v) {
    if (v === 0 || Object.is(v, -0)) return '0';
    const r = parseFloat(v.toPrecision(10)); // làm tròn trước rồi mới chọn dạng (9999999999,5 → 1×10^10)
    const a = Math.abs(r);
    let s;
    if (a >= 1e10 || a < 1e-6) { // dưới 1e-6 JS tự viết "e-7": dễ nhầm với hằng số e → luôn viết a×10^n
      const [m, e] = r.toExponential(9).split('e');
      s = String(parseFloat(m)).replace('.', ',') + '×10^' + String(+e).replace('-', '−');
    } else s = String(r).replace('.', ',');
    return s.replace(/^-/, '−');
  }

  /** Như evaluate nhưng trả { ok, value, text } — text là kết quả hoặc "Lỗi cú pháp" / "Lỗi toán". */
  function compute(src, opts) {
    try { const v = evaluate(src, opts); return { ok: true, value: v, text: format(v) }; }
    catch (e) {
      if (e instanceof CalcError) return { ok: false, text: e.kind === 'math' ? 'Lỗi toán' : 'Lỗi cú pháp' };
      throw e;
    }
  }

  const calc = { tokenize, evaluate, format, compute, CalcError };

  if (typeof module !== 'undefined' && module.exports) { module.exports = { calc }; return; }

  /* ===================== GIAO DIỆN (chỉ trình duyệt) ===================== */
  const doc = root.document;
  const NHAP_KEY = 'ld_nhap';
  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* đầy bộ nhớ: bỏ qua */ } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* bỏ qua */ } };
  const narrow = () => root.innerWidth < 600;

  /** Khung nổi kéo được bằng thanh tiêu đề. */
  function makePanel(id, title, cls) {
    const el = doc.createElement('div');
    el.className = 'tool-panel card no-print hidden ' + (cls || '');
    el.id = id;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', title);
    el.innerHTML = `<div class="tool-head"><b>${title}</b><span class="tool-head-btns"></span><button type="button" class="btn btn-sm btn-ghost" data-close aria-label="Đóng ${title.toLowerCase()}">✕</button></div><div class="tool-body"></div>`;
    doc.body.appendChild(el);
    const head = el.querySelector('.tool-head');
    let drag = null;
    head.addEventListener('pointerdown', (e) => {
      if (narrow() || e.target.closest('button')) return;
      const r = el.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const bar = doc.querySelector('.exam-bar');
      const minTop = bar ? bar.getBoundingClientRect().bottom + 4 : 0; // không che thanh có nút Nộp bài
      const x = Math.min(Math.max(0, e.clientX - drag.dx), root.innerWidth - el.offsetWidth);
      const y = Math.min(Math.max(minTop, e.clientY - drag.dy), root.innerHeight - 40);
      Object.assign(el.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    });
    const end = () => { drag = null; };
    head.addEventListener('pointerup', end);
    head.addEventListener('pointercancel', end);
    return { el, body: el.querySelector('.tool-body'), headBtns: el.querySelector('.tool-head-btns') };
  }

  /* ---------- máy tính ---------- */
  const KEYS = [
    ['sin', 'cos', 'tan', 'DEG'],
    ['sin⁻¹', 'cos⁻¹', 'tan⁻¹', 'π'],
    ['√', 'x²', '^', 'e'],
    ['ln', 'log', '(', ')'],
    ['7', '8', '9', 'DEL', 'AC'],
    ['4', '5', '6', '×', '÷'],
    ['1', '2', '3', '+', '−'],
    ['0', ',', '×10ˣ', 'Ans', '=']
  ];
  const INSERT = { sin: 'sin(', cos: 'cos(', tan: 'tan(', 'sin⁻¹': 'sin⁻¹(', 'cos⁻¹': 'cos⁻¹(', 'tan⁻¹': 'tan⁻¹(', ln: 'ln(', log: 'log(', 'x²': '²', '×10ˣ': 'E' };

  function mountCalc(panel) {
    const st = { toks: [], deg: true, ans: 0, justDone: false, hist: '' };
    panel.body.innerHTML = `<div class="calc-screen" tabindex="0" aria-label="Màn hình máy tính">
        <div class="calc-hist" aria-live="polite"></div><div class="calc-expr"></div><div class="calc-res" aria-live="polite"></div></div>
      <div class="calc-keys">${KEYS.map((row) => `<div class="calc-row">${row.map((k) =>
        `<button type="button" class="calc-key ${/^[0-9,]$/.test(k) ? 'num' : ''} ${k === '=' ? 'eq' : ''} ${k === 'AC' || k === 'DEL' ? 'del' : ''}" data-k="${k}">${k === 'DEG' ? 'DEG' : k}</button>`).join('')}</div>`).join('')}</div>`;
    const $ = (s) => panel.body.querySelector(s);
    const draw = (res) => {
      $('.calc-expr').textContent = st.toks.join('') || '0';
      if (res != null) $('.calc-res').textContent = res;
      $('.calc-hist').textContent = st.hist;
      panel.body.querySelector('[data-k="DEG"]').textContent = st.deg ? 'DEG' : 'RAD';
    };
    const press = (k) => {
      if (k === 'DEG') { st.deg = !st.deg; draw(); return; }
      if (k === 'AC') { st.toks = []; st.justDone = false; draw(''); return; }
      if (k === 'DEL') { st.toks.pop(); st.justDone = false; draw(); return; }
      if (k === '=') {
        if (!st.toks.length) return;
        const expr = st.toks.join('');
        const r = compute(expr, { deg: st.deg, ans: st.ans });
        if (r.ok) { st.ans = r.value; st.hist = expr + ' = ' + r.text; st.justDone = true; }
        draw(r.text);
        return;
      }
      const ins = INSERT[k] || k;
      // vừa bấm "=": gõ toán tử thì nối tiếp Ans, gõ số/hàm thì bắt đầu biểu thức mới
      if (st.justDone) { st.toks = /^[+−×÷^²E]$/.test(ins) ? ['Ans'] : []; st.justDone = false; }
      st.toks.push(ins);
      draw();
    };
    panel.body.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
    const KB = { '*': '×', '/': '÷', '-': '−', '.': ',', Enter: '=', '=': '=', Backspace: 'DEL', Escape: 'AC', p: 'π' };
    panel.el.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = KB[e.key] || (/^[0-9+,()^]$/.test(e.key) ? e.key : e.key === 'E' ? '×10ˣ' : e.key === 'e' ? 'e' : null);
      if (!k) return;
      e.preventDefault();
      press(k);
    });
    draw('');
    return { focus: () => $('.calc-screen').focus() };
  }

  /* ---------- giấy nháp ---------- */
  function mountDraft(panel, draftId) {
    panel.body.innerHTML = `<canvas class="draft-canvas" aria-label="Giấy nháp, vẽ bằng chuột hoặc ngón tay"></canvas>`;
    panel.headBtns.innerHTML = `<button type="button" class="btn btn-sm draft-tool sel" data-tool="pen" aria-pressed="true">✎ Bút</button>
      <button type="button" class="btn btn-sm draft-tool" data-tool="eraser" aria-pressed="false">⌫ Tẩy</button>
      <button type="button" class="btn btn-sm" data-tool="clear">Xóa hết</button>`;
    const cv = panel.body.querySelector('canvas');
    const ctx = cv.getContext('2d');
    let tool = 'pen', last = null, saveT = null, sized = false;
    const ink = () => getComputedStyle(doc.documentElement).getPropertyValue('--text').trim() || getComputedStyle(doc.body).color;
    const save = () => {
      clearTimeout(saveT);
      saveT = setTimeout(() => { try { lsSet(NHAP_KEY, { id: draftId, img: cv.toDataURL('image/png') }); } catch (e) { /* bỏ qua */ } }, 300);
    };
    const restore = (img) => new Promise((ok) => {
      if (!img) return ok();
      const im = new Image();
      im.onload = () => { ctx.drawImage(im, 0, 0, cv.width, cv.height); ok(); };
      im.onerror = () => ok();
      im.src = img;
    });
    /** Đặt kích thước canvas theo khung (giữ nội dung đang có). */
    async function fit() {
      const w = Math.max(200, Math.round(cv.clientWidth)), h = Math.max(160, Math.round(cv.clientHeight));
      const ratio = Math.min(root.devicePixelRatio || 1, 1.5); // ảnh nháp nhỏ, không làm đầy bộ nhớ trình duyệt
      if (sized && cv.width === Math.round(w * ratio) && cv.height === Math.round(h * ratio)) return;
      const keep = sized ? cv.toDataURL('image/png') : ((lsGet(NHAP_KEY) || {}).id === draftId ? lsGet(NHAP_KEY).img : null);
      cv.width = Math.round(w * ratio); cv.height = Math.round(h * ratio);
      sized = true;
      await restore(keep);
    }
    const pos = (e) => { const r = cv.getBoundingClientRect(); const k = cv.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); last = pos(e); stroke(last, last); });
    cv.addEventListener('pointermove', (e) => { if (!last) return; const p = pos(e); stroke(last, p); last = p; });
    const up = () => { if (last) { last = null; save(); } };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    function stroke(a, b) {
      const ratio = cv.width / Math.max(1, cv.clientWidth);
      ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = ink();
      ctx.lineWidth = (tool === 'eraser' ? 18 : 2.2) * ratio;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] + 0.01, b[1]); ctx.stroke();
    }
    panel.headBtns.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tool]');
      if (!b) return;
      if (b.dataset.tool === 'clear') { ctx.clearRect(0, 0, cv.width, cv.height); save(); return; }
      tool = b.dataset.tool;
      panel.headBtns.querySelectorAll('.draft-tool').forEach((x) => { const on = x.dataset.tool === tool; x.classList.toggle('sel', on); x.setAttribute('aria-pressed', String(on)); });
    });
    const onResize = () => { if (!panel.el.classList.contains('hidden')) fit(); };
    root.addEventListener('resize', onResize);
    return { fit, destroy: () => { root.removeEventListener('resize', onResize); clearTimeout(saveT); } };
  }

  /**
   * Gắn công cụ vào trang làm bài.
   * opts: { draftId (mã lượt làm), btnDraft, btnCalc (nút bật/tắt) } → { destroy() }
   */
  function mount(opts) {
    const old = lsGet(NHAP_KEY);
    if (old && old.id !== opts.draftId) lsDel(NHAP_KEY); // nháp của lượt trước
    const pDraft = makePanel('toolDraft', 'Giấy nháp', 'tool-draft');
    const pCalc = makePanel('toolCalc', 'Máy tính', 'tool-calc');
    const draft = mountDraft(pDraft, opts.draftId);
    const cal = mountCalc(pCalc);
    const btnOf = { toolDraft: opts.btnDraft, toolCalc: opts.btnCalc };
    function toggle(p, show) {
      if (show == null) show = p.el.classList.contains('hidden');
      if (show && narrow()) [pDraft, pCalc].forEach((q) => { if (q !== p) toggle(q, false); }); // màn hẹp: mỗi lúc một khung
      p.el.classList.toggle('hidden', !show);
      const b = btnOf[p.el.id];
      if (b) { b.setAttribute('aria-expanded', String(show)); b.classList.toggle('on', show); }
      if (show && p === pDraft) draft.fit();
      if (show && p === pCalc) cal.focus();
    }
    [pDraft, pCalc].forEach((p) => p.el.querySelector('[data-close]').addEventListener('click', () => toggle(p, false)));
    if (opts.btnDraft) opts.btnDraft.onclick = () => toggle(pDraft);
    if (opts.btnCalc) opts.btnCalc.onclick = () => toggle(pCalc);
    return {
      destroy() { draft.destroy(); pDraft.el.remove(); pCalc.el.remove(); }
    };
  }

  root.ExamTools = { calc, mount, clearDraft: () => lsDel(NHAP_KEY), NHAP_KEY };
})(typeof window !== 'undefined' ? window : this);
