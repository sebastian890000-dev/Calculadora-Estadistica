/* Interfaz de la calculadora: navegación por temas y render de cada tema. */
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (v, d = 4) => {
    if (v === null || v === undefined || Number.isNaN(v)) return "—";
    if (!Number.isFinite(v)) return v > 0 ? "∞" : "−∞";
    return Number(v.toFixed(d)).toLocaleString("es", { maximumFractionDigits: d }).replace("-", "−");
  };
  // Con decimales fijos: 1,60 en vez de 1,6 (límites de intervalos)
  const fmtF = (v, d) => !Number.isFinite(v) ? fmt(v) : Number(v.toFixed(d)).toLocaleString("es", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const pct = v => fmt(v, 2) + " %";
  const num = id => { const v = $(id).value.trim().replace(",", "."); return v === "" ? NaN : Number(v); };
  const sub = s => String(s).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);

  /* ---------- Fórmulas en LaTeX (KaTeX). Sin internet se muestran en texto plano. ---------- */
  const N = (v, d = 4) => fmt(v, d).replace(/−/g, "-").replace(/,/g, "{,}");
  const P = (v, d = 4) => v < 0 ? `(${N(v, d)})` : N(v, d); // número entre paréntesis si es negativo
  const NF = (v, d) => fmtF(v, d).replace(/−/g, "-").replace(/,/g, "{,}");
  const texSim = s => s.replace(/[₀-₉]+/, m => "_{" + [...m].map(ch => "₀₁₂₃₄₅₆₇₈₉".indexOf(ch)).join("") + "}");
  function texPlano(l) {
    let s = l.replace(/\{,\}/g, ",");
    for (let i = 0; i < 6; i++) s = s
      .replace(/\\sqrt\[([^\]]*)\]\{([^{}]*)\}/g, "$1√($2)")
      .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)");
    const griegas = { mu: "μ", sigma: "σ", alpha: "α", chi: "χ", sum: "Σ", cdot: "·", pm: "±", cdots: "…", Rightarrow: "⇒", approx: "≈", prod: "Π", lfloor: "⌊", rfloor: "⌋", theta: "θ", quad: "  ", qquad: "    " };
    return s.replace(/\\bar\{x\}/g, "x̄").replace(/\\hat\{p\}/g, "p̂").replace(/\\hat\{q\}/g, "q̂").replace(/\\hat\{\\theta\}/g, "θ̂").replace(/\\hat\{\\mu\}/g, "μ̂").replace(/\\text\{([^}]*)\}/g, "$1")
      .replace(/\\(left|right)/g, "").replace(/\\([a-zA-Z]+)/g, (m, g) => griegas[g] ?? "").replace(/\\[,;%]/g, m => m === "\\%" ? "%" : " ")
      .replace(/[{}]/g, "");
  }
  function tx(latex, display = false) {
    if (window.katex) { try { return katex.renderToString(display ? latex : "\\displaystyle " + latex, { displayMode: display, throwOnError: false }); } catch (e) { /* texto plano */ } }
    return `<span class="formula">${esc(texPlano(latex))}</span>`;
  }
  const txb = latex => `<div class="f">${tx(latex, true)}</div>`;

  /* ================= Datos compartidos ================= */
  let D = null, VALORES = [], TEXTO = "", DEC_TXT = 0;
  // Decimales tal como se escribieron ("8,30" tiene 2 aunque valga 8,3)
  const decimalesTexto = toks => toks.reduce((m, t) => { const i = t.indexOf("."); return /e/i.test(t) || i < 0 ? m : Math.max(m, t.length - i - 1); }, 0);

  function leerDatos() {
    const txt = $("datos").value.trim();
    if (!txt) return { valores: [], malos: [], dec: 0 };
    const coma = $("comaDecimal").checked;
    const tokens = coma ? txt.split(/[\s;]+/) : txt.split(/[\s,;]+/);
    const valores = [], malos = [], buenos = [];
    for (let tk of tokens) {
      if (!tk) continue;
      if (coma) tk = tk.replace(",", ".");
      const v = Number(tk);
      if (Number.isFinite(v)) { valores.push(v); buenos.push(tk); } else malos.push(tk);
    }
    return { valores, malos, dec: Math.min(decimalesTexto(buenos), 6) };
  }

  function actualizarDatos() {
    TEXTO = $("datos").value;
    const { valores, malos, dec } = leerDatos(), est = $("estadoDatos");
    VALORES = valores; DEC_TXT = dec;
    D = valores.length >= 2 ? E.describir(valores) : null;
    est.className = "estado";
    if (temaActual === "u1-organizacion" && $("oTecnica").value === "cualitativa") {
      est.textContent = "";
    } else if (!valores.length && !malos.length) {
      est.textContent = "";
    } else {
      est.textContent = valores.length < 2 ? "Escribe al menos 2 valores." : `${valores.length} valores leídos.`;
      if (malos.length) { est.className = "estado error"; est.textContent += ` Se ignoraron ${malos.length} entradas que no son números: ${malos.slice(0, 5).join(" ")}${malos.length > 5 ? "…" : ""}`; }
    }
    renderTema();
  }

  const EJEMPLOS_DATOS = {
    "u1-organizacion": [
      ["Notas de 36 taxistas", "45 52 61 38 70 55 48 66 59 72 41 63 57 50 68 46 74 53 60 39 65 58 49 71 44 62 56 67 51 47 69 54 43 64 58 60"],
      ["Relojes en 40 viviendas", "2 1 3 0 2 1 2 4 1 2 3 2 1 0 2 3 1 2 2 4 1 3 2 1 2 0 3 2 1 2 2 3 1 4 2 1 2 3 0 2"],
      ["Bebidas preferidas", "Coca-Cola: 9\nPepsi: 6\nFanta: 4\nSprite: 3\nGuaraná: 3", "cualitativa"]
    ],
    "u1-posicion": [
      ["Llamadas diarias", "5, 7, 2, 9, 3, 7, 4"],
      ["Atrasos (n par)", "0; 2; 8; 16; 19; 12; 2; 0"],
      ["Llamadas FELC-V", "8; 7; 15; 4; 10; 9; 1"],
      ["Infracciones", "3; 8; 6; 5; 0; 1; 4; 3; 5; 6"],
      ["Velocidades atleta", "2 1.6 1.3 1"],
      ["Crecimiento (factores)", "1.08 1.10 1.15 1.20"]
    ],
    "u1-dispersion": [
      ["Servidor, 10 pruebas", "32, 35, 37, 40, 40, 42, 45, 48, 50, 55"],
      ["Latencia, 15 pruebas", "18, 22, 25, 28, 30, 32, 35, 40, 45, 48, 50, 52, 60, 72, 85"],
      ["Varianza servidor", "120, 135, 142, 150, 155, 160, 168, 172, 185, 198"],
      ["Ejercicio 1 (ms)", "120, 135, 142, 130, 125, 138, 150, 122"],
      ["Ejercicio 2 (MB)", "8.5, 12.3, 10.7, 15.2, 9.8, 11.6, 14.1, 9.2, 13.7, 10.4"]
    ]
  };

  function pintarEjemplosDatos() {
    const cont = $("ejemplosDatos"); cont.innerHTML = "";
    for (const [nombre, valores, tecnica] of EJEMPLOS_DATOS[temaActual] || []) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = nombre;
      b.addEventListener("click", () => {
        CSV = null; $("csvFila").hidden = true;
        $("comaDecimal").checked = false;
        $("datos").value = valores;
        if (temaActual === "u1-organizacion") {
          const actual = $("oTecnica").value;
          if (tecnica) $("oTecnica").value = tecnica;
          else if (actual === "cualitativa") $("oTecnica").value = nombre.startsWith("Relojes") ? "inspeccion" : "sturges";
          else if (nombre.startsWith("Relojes")) $("oTecnica").value = "inspeccion";
          $("oKLabel").hidden = $("oTecnica").value !== "arbitraria";
        }
        if (temaActual === "u1-dispersion" && nombre.startsWith("Ejercicio 2")) $("dLimite").value = 15;
        if (temaActual === "u1-dispersion" && nombre.startsWith("Ejercicio 1")) $("dLimite").value = 150;
        actualizarDatos();
      });
      cont.appendChild(b);
    }
  }

  /* ================= Navegación ================= */
  let temaActual = null;
  const temas = [...document.querySelectorAll("article.tema")];
  function irA(id) {
    if (!temas.some(t => t.id === id)) id = "u1-conceptos";
    temaActual = id;
    temas.forEach(t => t.hidden = t.id !== id);
    document.querySelectorAll("[data-tema]").forEach(a => {
      if (a.dataset.tema === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    const art = $(id), caja = $("cajaDatos"), tablaBox = $("pTablaBox");
    const slotTabla = art.querySelector(".slot-tabla"), usaTabla = !!slotTabla && modoTabla() === "c";
    if (usaTabla) { slotTabla.appendChild(tablaBox); tablaBox.hidden = false; } else tablaBox.hidden = true;
    if (art.hasAttribute("data-usa-datos") && !usaTabla) { art.querySelector(".slot-datos").appendChild(caja); caja.hidden = false; }
    else caja.hidden = true;
    art.classList.remove("entra"); void art.offsetWidth; art.classList.add("entra"); // animación al cambiar de tema
    pintarEjemplosDatos();
    actualizarDatos();
  }
  window.addEventListener("hashchange", () => irA(location.hash.slice(1)));

  function renderTema() {
    ({
      "u1-conceptos": renderConceptos, "u1-organizacion": renderOrganizacion, "u1-posicion": renderPosicion,
      "u1-dispersion": renderDispersion, "u4-intervalos": renderIntervalo, "u4-hipotesis": renderHipotesis, "u4-chi": renderChi, "formulario": renderFormulario
    }[temaActual] || (() => {}))();
  }

  const sinDatos = msg => `<p class="vacio">${msg || "Escribe al menos dos números en “Tus datos” o elige un ejemplo."}</p>`;

  /* ================= Gráficos ================= */
  function ejesY(maxV, Y, pl, W, pr) {
    const paso = Math.max(1, Math.ceil(maxV / 5)); let s = "";
    for (let f = 0; f <= maxV; f += paso) s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(f)}" y2="${Y(f)}" stroke="var(--cuadro)"/><text x="${pl - 6}" y="${Y(f) + 4}" text-anchor="end">${f}</text>`;
    return s;
  }
  function histogramaSVG(filas, dec) {
    const W = 640, H = 280, pl = 40, pr = 12, pt = 10, pb = 44, k = filas.length;
    const maxF = Math.max(...filas.map(r => r.f), 1), bw = (W - pl - pr) / k, Y = f => pt + (H - pt - pb) * (1 - f / maxF);
    const barras = filas.map((r, i) => `<rect class="barra" style="--i:${i}" x="${pl + i * bw}" y="${Y(r.f)}" width="${bw}" height="${H - pb - Y(r.f)}" fill="var(--tinta)" fill-opacity=".85" stroke="var(--hoja)" stroke-width="1.5"><title>[${fmtF(r.li, dec)} ; ${fmtF(r.ls, dec)}): ${r.f}</title></rect>`).join("");
    const poli = filas.map((r, i) => `${pl + i * bw + bw / 2},${Y(r.f)}`).join(" ");
    const etq = filas.map((r, i) => `<text x="${pl + i * bw}" y="${H - pb + 16}" text-anchor="middle">${fmtF(r.li, dec)}</text>`).join("") + `<text x="${W - pr}" y="${H - pb + 16}" text-anchor="end">${fmtF(filas[k - 1].ls, dec)}</text>`;
    return `<figure class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Histograma con polígono de frecuencias">
      <g font-size="12" fill="var(--suave)">${ejesY(maxF, Y, pl, W, pr)}${etq}<text x="${(W + pl) / 2}" y="${H - 4}" text-anchor="middle">Límites de clase</text></g>
      ${barras}<polyline class="trazo" pathLength="1" points="${poli}" fill="none" stroke="var(--resaltador)" stroke-width="3"/>
      ${filas.map((r, i) => `<circle cx="${pl + i * bw + bw / 2}" cy="${Y(r.f)}" r="3.5" fill="var(--resaltador)" stroke="var(--tinta)"/>`).join("")}
      <line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="var(--grafito)"/></svg>
      <figcaption>Histograma de frecuencias absolutas con su polígono de frecuencias.</figcaption></figure>`;
  }
  /* ---------- Ojivas «menor que» y «mayor que» ----------
     filas: [{ li, ls, f }] seguidas. En cada límite de clase L:
     «menor que» = datos por debajo de L (Fᵢ) y «mayor que» = datos desde L en adelante (n − Fᵢ). */
  function puntosOjiva(filas) {
    const n = filas.reduce((a, r) => a + r.f, 0);
    const pts = [{ L: filas[0].li, menor: 0 }];
    let F = 0;
    for (const r of filas) { F += r.f; pts.push({ L: r.ls, menor: F }); }
    return { n, pts: pts.map(p => ({ ...p, mayor: n - p.menor })) };
  }
  function ojivasSVG(filas, dec) {
    const { n, pts } = puntosOjiva(filas);
    const W = 640, H = 320, pl = 44, pr = 16, pt = 40, pb = 48;
    const x0 = pts[0].L, x1 = pts.at(-1).L, X = v => pl + (v - x0) / (x1 - x0 || 1) * (W - pl - pr), Y = f => pt + (H - pt - pb) * (1 - f / (n || 1));
    // Las dos ojivas se cruzan en n/2: la abscisa del cruce es la mediana
    const k = pts.findIndex(p => p.menor >= n / 2), a = pts[Math.max(k - 1, 0)], b = pts[k];
    const me = b.menor === a.menor ? b.L : a.L + (n / 2 - a.menor) * (b.L - a.L) / (b.menor - a.menor);
    const linea = (campo, color) => `<polyline class="trazo" pathLength="1" points="${pts.map(p => `${X(p.L)},${Y(p[campo])}`).join(" ")}" fill="none" stroke="${color}" stroke-width="3"/>`
      + pts.map(p => `<circle cx="${X(p.L)}" cy="${Y(p[campo])}" r="4" fill="${color}" stroke="var(--hoja)" stroke-width="1.5"><title>${campo === "menor" ? "Menos de" : "Desde"} ${fmtF(p.L, dec)}: ${p[campo]} datos</title></circle>`).join("");
    const etq = pts.map(p => `<text x="${X(p.L)}" y="${H - pb + 16}" text-anchor="middle">${fmtF(p.L, dec)}</text>`).join("");
    return `<figure class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ojivas menor que y mayor que; se cruzan en la mediana ${fmt(me)}">
      <g font-size="12" fill="var(--suave)">${ejesY(n, Y, pl, W, pr)}${etq}<text x="${(W + pl) / 2}" y="${H - 6}" text-anchor="middle">Límites de clase</text></g>
      <line x1="${X(me)}" x2="${X(me)}" y1="${Y(n / 2)}" y2="${H - pb}" stroke="var(--grafito)" stroke-dasharray="5 4"/>
      <line x1="${pl}" x2="${X(me)}" y1="${Y(n / 2)}" y2="${Y(n / 2)}" stroke="var(--grafito)" stroke-dasharray="5 4"/>
      ${linea("menor", "var(--tinta)")}${linea("mayor", "var(--rojo)")}
      <circle cx="${X(me)}" cy="${Y(n / 2)}" r="6" fill="var(--resaltador)" stroke="var(--tinta)" stroke-width="2"><title>Cruce: mediana ≈ ${fmt(me)}</title></circle>
      <text x="${X(me) + 8}" y="${Y(n / 2) - 8}" font-size="12" font-weight="700" fill="var(--tinta)">Me ≈ ${fmt(me, 2)}</text>
      <line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="var(--grafito)"/>
      <g font-size="12" fill="var(--tinta)"><rect x="${pl}" y="10" width="18" height="4" fill="var(--tinta)"/><text x="${pl + 24}" y="16">Ojiva «menor que» (ascendente)</text>
      <rect x="${pl + 250}" y="10" width="18" height="4" fill="var(--rojo)"/><text x="${pl + 274}" y="16">Ojiva «mayor que» (descendente)</text></g></svg>
      <figcaption>Ojivas de frecuencias acumuladas. La «menor que» sube desde 0 hasta n = ${n}; la «mayor que» baja de n a 0. Se cruzan a la altura n/2 = ${fmt(n / 2)}, sobre la mediana.</figcaption></figure>`;
  }
  function ojivasHTML(filas, dec) {
    const { n, pts } = puntosOjiva(filas), d = Math.max(dec, 0);
    return `<h3>Ojivas «menor que» y «mayor que»</h3>
      <p class="ayuda">Se trabaja con los límites de clase. «Menor que» cuenta los datos que están por debajo de cada límite (es la Fᵢ); «mayor que» cuenta los datos desde ese límite en adelante: n − Fᵢ.</p>
      <div class="tabla-scroll"><table class="calc"><thead><tr><th>Límite L</th><th>Menos de L</th><th>% «menor que»</th><th>L o más</th><th>% «mayor que»</th></tr></thead><tbody>
      ${pts.map((p, i) => `<tr><td>${fmtF(p.L, d)}</td><td>${p.menor}</td><td>${fmt(p.menor / n * 100, 2)}</td><td>${txs(i === 0 ? `${n}` : `${n}-${p.menor}=${p.mayor}`)}</td><td>${fmt(p.mayor / n * 100, 2)}</td></tr>`).join("")}
      </tbody></table></div>
      ${ojivasSVG(filas, d)}`;
  }

  function columnasSVG(etiquetas, valores, titulo, bastones) {
    const W = 640, H = 270, pl = 40, pr = 12, pt = 10, pb = 44, k = etiquetas.length;
    const maxF = Math.max(...valores, 1), bw = (W - pl - pr) / k, Y = f => pt + (H - pt - pb) * (1 - f / maxF);
    const marcas = valores.map((v, i) => {
      const cx = pl + i * bw + bw / 2;
      return bastones
        ? `<line class="baston" style="--i:${i}" x1="${cx}" x2="${cx}" y1="${H - pb}" y2="${Y(v)}" stroke="var(--tinta)" stroke-width="4"/><circle cx="${cx}" cy="${Y(v)}" r="6" fill="var(--resaltador)" stroke="var(--tinta)" stroke-width="2"><title>${esc(etiquetas[i])}: ${v}</title></circle>`
        : `<rect class="barra" style="--i:${i}" x="${pl + i * bw + bw * 0.18}" y="${Y(v)}" width="${bw * 0.64}" height="${H - pb - Y(v)}" fill="var(--tinta)" rx="2"><title>${esc(etiquetas[i])}: ${v}</title></rect><text x="${cx}" y="${Y(v) - 6}" text-anchor="middle" font-size="12" fill="var(--tinta)" font-weight="700">${v}</text>`;
    }).join("");
    const etq = etiquetas.map((e, i) => `<text x="${pl + i * bw + bw / 2}" y="${H - pb + 16}" text-anchor="middle">${esc(String(e).slice(0, 14))}</text>`).join("");
    return `<figure class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">
      <g font-size="12" fill="var(--suave)">${ejesY(maxF, Y, pl, W, pr)}${etq}</g>${marcas}
      <line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="var(--grafito)"/></svg><figcaption>${esc(titulo)}</figcaption></figure>`;
  }
  function cajaSVG(d) {
    const W = 640, H = 110, pad = 30, lo = d.min, hi = d.max, span = hi - lo || 1;
    const X = v => pad + (v - lo) / span * (W - 2 * pad), q1 = d.q1.valor, q3 = d.q3.valor;
    const tk = [...Array(6)].map((_, i) => lo + span * i / 5);
    return `<figure class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama de caja: mínimo ${fmt(lo)}, Q1 ${fmt(q1)}, mediana ${fmt(d.mediana)}, Q3 ${fmt(q3)}, máximo ${fmt(hi)}">
      <g stroke="var(--tinta)" stroke-width="1.5" fill="none">
        <line x1="${X(lo)}" y1="45" x2="${X(q1)}" y2="45"/><line x1="${X(q3)}" y1="45" x2="${X(hi)}" y2="45"/>
        <line x1="${X(lo)}" y1="33" x2="${X(lo)}" y2="57"/><line x1="${X(hi)}" y1="33" x2="${X(hi)}" y2="57"/>
        <rect x="${X(q1)}" y="22" width="${Math.max(1, X(q3) - X(q1))}" height="46" fill="var(--resaltador)" fill-opacity=".55"/>
        <line x1="${X(d.mediana)}" y1="22" x2="${X(d.mediana)}" y2="68" stroke-width="3"/></g>
      <circle cx="${X(d.media)}" cy="45" r="4" fill="var(--rojo)"><title>Media ${fmt(d.media)}</title></circle>
      <g font-size="12" fill="var(--suave)" text-anchor="middle">${tk.map(v => `<line x1="${X(v)}" y1="82" x2="${X(v)}" y2="86" stroke="var(--suave)"/><text x="${X(v)}" y="101">${fmt(v, 2)}</text>`).join("")}</g>
      <line x1="${pad}" y1="82" x2="${W - pad}" y2="82" stroke="var(--suave)"/></svg>
      <figcaption>Diagrama de caja: la caja va de Q₁ a Q₃, la línea gruesa es la mediana y el punto rojo la media.</figcaption></figure>`;
  }

  /* ================= U1 · Conceptos ================= */
  function renderConceptos() {
    const a = num("cA"), b = num("cB"), na = esc($("cNomA").value || "a"), nb = esc($("cNomB").value || "b");
    $("cRes1").innerHTML = (a < 0 || b < 0) ? `<p class="estado error">a y b son cantidades: no pueden ser negativas.</p>`
      : Number.isFinite(a) && Number.isFinite(b) && b !== 0 && a + b !== 0 ? `
      <div class="medidas">
        <div class="medida"><h4>Razón</h4>${txb(`\\frac{a}{b}=\\frac{${N(a)}}{${N(b)}}=${N(a / b)}`)}<p>Por cada 1 de «${nb}» hay ${fmt(a / b, 2)} de «${na}».</p></div>
        <div class="medida"><h4>Índice</h4>${txb(`\\frac{a}{b}\\cdot 100=\\frac{${N(a)}}{${N(b)}}\\cdot 100=${N(a / b * 100, 2)}`)}<p>Por cada 100 de «${nb}» hay ${fmt(a / b * 100, 2)} de «${na}».</p></div>
        <div class="medida"><h4>Proporción</h4>${txb(`\\frac{a}{a+b}=\\frac{${N(a)}}{${N(a + b)}}=${N(a / (a + b))}`)}${txb(`\\frac{b}{a+b}=\\frac{${N(b)}}{${N(a + b)}}=${N(b / (a + b))}`)}</div>
        <div class="medida"><h4>Porcentaje</h4>${txb(`${N(a / (a + b))}\\cdot 100=${N(a / (a + b) * 100, 2)}\\,\\%`)}<p>${na}: ${pct(a / (a + b) * 100)}; ${nb}: ${pct(b / (a + b) * 100)}.</p></div>
      </div>` : `<p>Escribe a y b (b distinto de cero).</p>`;

    const ini = num("cIni"), fin = num("cFin");
    if (Number.isFinite(ini) && Number.isFinite(fin) && ini !== fin && Math.min(ini, fin) !== 0) {
      const h = Math.min(ini, fin), H = Math.max(ini, fin), sube = fin > ini;
      $("cRes2").innerHTML = `
        <p class="grande"><mark>${sube ? "Incremento" : "Decremento"} de ${pct(sube ? (H - h) / h * 100 : (H - h) / H * 100)}</mark></p>
        ${txb(`\\frac{H-h}{${sube ? "h" : "H"}}\\cdot 100=\\frac{${N(H)}-${P(h)}}{${N(sube ? h : H)}}\\cdot 100=${N(sube ? (H - h) / h * 100 : (H - h) / H * 100, 2)}\\,\\%`)}
        <p class="nota">h es el valor menor y H el mayor. El incremento se divide entre h y el decremento entre H.</p>`;
    } else if (Number.isFinite(ini) && ini === fin && ini !== 0) {
      $("cRes2").innerHTML = `<p class="grande"><mark>Sin cambio: 0 %</mark></p><p class="nota">El valor inicial y el final son iguales (${fmt(ini)}).</p>`;
    } else $("cRes2").innerHTML = "<p>Escribe dos valores diferentes de cero.</p>";

    const A = num("cExacto"), B = num("cAprox");
    $("cRes3").innerHTML = Number.isFinite(A) && Number.isFinite(B) && A !== 0 ? `
      <p class="grande"><mark>${pct(Math.abs(A - B) / Math.abs(A) * 100)}</mark></p>
      ${txb(`\\frac{|A-B|}{|A|}\\cdot 100=\\frac{|${N(A)}-${P(B)}|}{|${N(A)}|}\\cdot 100=${N(Math.abs(A - B) / Math.abs(A) * 100, 2)}\\,\\%`)}` : "<p>El valor exacto A no puede ser cero.</p>";

    const o = num("cOcu"), p = num("cPob"), n = num("cPot");
    if (Number.isFinite(o) && p > 0 && n >= 0) {
      const tasa = o / p * 10 ** n;
      $("cRes4").innerHTML = `<p class="grande"><mark>${fmt(tasa, 3)}</mark> por cada ${(10 ** n).toLocaleString("es")} habitantes</p>
        ${txb(`\\text{Tasa}=\\frac{\\text{N.º de ocurrencias}}{\\text{N.º de población}}\\cdot 10^{n}=\\frac{${N(o)}}{${N(p)}}\\cdot 10^{${n}}=${N(tasa, 3)}`)}`;
    } else $("cRes4").innerHTML = "<p>Escribe las ocurrencias, una población mayor que cero y una potencia n.</p>";
  }
  ["cA", "cB", "cNomA", "cNomB", "cIni", "cFin", "cExacto", "cAprox", "cOcu", "cPob", "cPot"].forEach(id => $(id).addEventListener("input", renderConceptos));

  /* ---------- Tablas "Cómo se calcula": la operación de cada celda ---------- */
  // Fórmula en tamaño de texto (sin \displaystyle) para que quepa en una celda
  function txs(latex) {
    if (window.katex) { try { return katex.renderToString(latex, { throwOnError: false }); } catch (e) { /* texto plano */ } }
    return `<span class="formula">${esc(texPlano(latex))}</span>`;
  }
  const bloqueCalculos = (titulo, cuerpo) => `<details class="calculos" open><summary>${titulo}</summary>${cuerpo}</details>`;

  // filas: { li, ls, xi, f, F } o { xi, f, F }; datos: valores ordenados (opcional) para mostrar el conteo
  function tablaCalculos(filas, { n, dec = 0, conIntervalo, datos, conXF }) {
    const d = Math.max(dec, 0);
    const enc = [
      conIntervalo ? "<th>Intervalo Iᵢ</th>" : "<th>xᵢ</th>",
      conIntervalo ? `<th>${txs("x_i=\\frac{L_i+L_s}{2}")}</th>` : "",
      datos ? `<th class="izq">Datos que caen en el intervalo</th>` : "",
      `<th>${txs(datos || !conIntervalo ? "f_i" : "f_i")}</th>`,
      `<th>${txs("h_i=\\frac{f_i}{n}")}</th>`, `<th>${txs("p_i=h_i\\cdot 100")}</th>`,
      `<th>${txs("F_i=F_{i-1}+f_i")}</th>`, `<th>${txs("H_i=\\frac{F_i}{n}")}</th>`, `<th>${txs("P_i=H_i\\cdot 100")}</th>`,
      conXF ? `<th>${txs("x_i\\cdot f_i")}</th>` : ""
    ].join("");
    const cuerpo = filas.map((r, i) => {
      const h = r.f / n, H = r.F / n, Fant = r.F - r.f;
      const enI = datos ? datos.filter(v => v >= r.li - 1e-12 && v < r.ls - 1e-12) : null;
      return `<tr>
        ${conIntervalo ? `<td>[${fmtF(r.li, d)} ; ${fmtF(r.ls, d)})</td><td>${txs(`\\frac{${NF(r.li, d)}+${NF(r.ls, d)}}{2}=${N(r.xi)}`)}</td>` : `<td>${fmtF(r.xi, d)}</td>`}
        ${datos ? `<td class="datos-int">${enI.length ? enI.map(v => fmtF(v, d)).join("; ") : "ninguno"}</td>` : ""}
        <td>${datos ? `<strong>${r.f}</strong>` : r.f}</td>
        <td>${txs(`\\frac{${r.f}}{${n}}=${N(h)}`)}</td>
        <td>${txs(`${N(h)}\\cdot 100=${N(h * 100, 2)}`)}</td>
        <td>${txs(i === 0 ? `F_1=f_1=${r.F}` : `${Fant}+${r.f}=${r.F}`)}</td>
        <td>${txs(`\\frac{${r.F}}{${n}}=${N(H)}`)}</td>
        <td>${txs(`${N(H)}\\cdot 100=${N(H * 100, 2)}`)}</td>
        ${conXF ? `<td>${txs(`${N(r.xi)}\\cdot ${r.f}=${N(r.xi * r.f)}`)}</td>` : ""}
      </tr>`;
    }).join("");
    const sumaH = filas.map(r => N(r.f / n)).join("+");
    return bloqueCalculos("Cómo se calcula cada columna", `
      <p class="ayuda">n = ${n}. ${conIntervalo ? "La marca de clase es el punto medio del intervalo. " : ""}${datos ? "fᵢ cuenta los datos que cumplen Lᵢ ≤ x < Lₛ (el límite superior no se incluye). " : ""}Fᵢ suma las frecuencias hasta esa fila; la última Fᵢ debe ser n.</p>
      <div class="tabla-scroll"><table class="calc"><thead><tr>${enc}</tr></thead><tbody>${cuerpo}</tbody></table></div>
      <p class="nota">Comprobación: ${txs(`\\sum f_i=${filas.map(r => r.f).join("+")}=${n}`)}${filas.length <= 10 ? ` y ${txs(`\\sum h_i=${sumaH}\\approx 1`)}` : ""}.</p>`);
  }

  function tablaCalculosCualitativa(cats, n) {
    const cuerpo = cats.map(([c, f]) => `<tr><td>${esc(c)}</td><td>${f}</td><td>${txs(`\\frac{${f}}{${n}}=${N(f / n)}`)}</td><td>${txs(`${N(f / n)}\\cdot 100=${N(f / n * 100, 2)}`)}</td></tr>`).join("");
    return bloqueCalculos("Cómo se calcula cada columna", `
      <p class="ayuda">fᵢ es cuántas veces aparece cada categoría; n = ${n} es el total de respuestas.</p>
      <div class="tabla-scroll"><table class="calc"><thead><tr><th>Categoría</th><th>${txs("f_i")}</th><th>${txs("h_i=\\frac{f_i}{n}")}</th><th>${txs("p_i=h_i\\cdot 100")}</th></tr></thead><tbody>${cuerpo}</tbody></table></div>
      <p class="nota">Comprobación: ${txs(`\\sum f_i=${cats.map(c => c[1]).join("+")}=${n}`)}.</p>`);
  }

  /* ================= U1 · Organización ================= */
  function tablaCuantitativa(filas, dec, conIntervalo) {
    const d = Math.max(dec, 0);
    return `<div class="tabla-scroll"><table>
      <thead><tr>${conIntervalo ? "<th>Intervalo Iᵢ</th><th>Marca xᵢ</th>" : "<th>xᵢ</th>"}<th>fᵢ</th><th>hᵢ</th><th>pᵢ %</th><th>Fᵢ</th><th>Hᵢ</th><th>Pᵢ %</th></tr></thead>
      <tbody>${filas.map(r => `<tr>${conIntervalo ? `<td>[${fmtF(r.li, d)} ; ${fmtF(r.ls, d)})</td><td>${fmt(r.xi, d + 1)}</td>` : `<td>${fmtF(r.xi, d)}</td>`}<td>${r.f}</td><td>${fmt(r.h)}</td><td>${fmt(r.p, 2)}</td><td>${r.F}</td><td>${fmt(r.H)}</td><td>${fmt(r.P, 2)}</td></tr>`).join("")}
      <tr class="total"><td>Total</td>${conIntervalo ? "<td></td>" : ""}<td>${filas.at(-1).F}</td><td>1</td><td>100</td><td></td><td></td><td></td></tr></tbody></table></div>`;
  }

  function leerCategorias(txt) {
    // «rojo», «Rojo» y « ROJO » son la misma categoría: se agrupan sin mayúsculas y se muestra la primera forma escrita
    const cuenta = new Map(), nombre = new Map(), lineas = txt.split(/\n+/).map(l => l.trim()).filter(Boolean);
    const sumar = (c, f) => { const k = c.replace(/\s+/g, " ").toLocaleLowerCase("es"); if (!nombre.has(k)) nombre.set(k, c); cuenta.set(k, (cuenta.get(k) || 0) + f); };
    const conConteo = lineas.length && lineas.every(l => /^(.+?)\s*[:;\t=]\s*(\d+)$/.test(l));
    if (conConteo) for (const l of lineas) { const [, c, f] = l.match(/^(.+?)\s*[:;\t=]\s*(\d+)$/); sumar(c, Number(f)); }
    else {
      // Una sola línea sin comas ni punto y coma ("Si No Si Si"): los espacios separan las respuestas
      const unaLinea = !/[\n,;]/.test(txt.trim()) && txt.trim().split(/\s+/).length >= 3;
      for (const c of txt.split(unaLinea ? /\s+/ : /[\n,;]+/).map(s => s.trim()).filter(Boolean)) sumar(c, 1);
    }
    return [...cuenta].map(([k, f]) => [nombre.get(k), f]);
  }

  function renderOrganizacion() {
    const tec = $("oTecnica").value, out = $("oRes");
    $("oKLabel").hidden = tec !== "arbitraria";
    if (tec === "cualitativa") {
      const cats = leerCategorias(TEXTO);
      if (!cats.length) { out.innerHTML = sinDatos("Escribe las respuestas separadas por comas (Pepsi, Fanta, Pepsi…) o una categoría por línea con su frecuencia (Pepsi: 6)."); return; }
      const n = cats.reduce((a, [, f]) => a + f, 0);
      $("estadoDatos").textContent = `${cats.length} categorías, ${n} datos.`;
      out.innerHTML = `<h3>Tabla estadística de variable cualitativa</h3>
        <div class="tabla-scroll"><table><thead><tr><th>Categoría</th><th>fᵢ</th><th>hᵢ = fᵢ/n</th><th>pᵢ %</th></tr></thead><tbody>
        ${cats.map(([c, f]) => `<tr><td>${esc(c)}</td><td>${f}</td><td>${fmt(f / n)}</td><td>${fmt(f / n * 100, 2)}</td></tr>`).join("")}
        <tr class="total"><td>Total</td><td>${n}</td><td>1</td><td>100</td></tr></tbody></table></div>
        ${tablaCalculosCualitativa(cats, n)}
        ${columnasSVG(cats.map(c => c[0]), cats.map(c => c[1]), "Diagrama de columnas simple (frecuencias absolutas)")}`;
      return;
    }
    if (VALORES.length < 2) { out.innerHTML = sinDatos(); return; }
    const n = VALORES.length;
    if (tec === "inspeccion") {
      const filas = E.inspeccion(VALORES), dec = Math.max(E.decimales(VALORES), DEC_TXT);
      out.innerHTML = `<h3>Técnica de simple inspección: ${filas.length} valores distintos</h3>
        ${filas.length >= 10 ? `<p class="estado error">Hay ${filas.length} valores distintos. Esta técnica es para menos de 10; usa Sturges o máximo entero.</p>` : ""}
        ${tablaCuantitativa(filas, dec, false)}
        ${tablaCalculos(filas, { n, dec, conIntervalo: false })}
        ${columnasSVG(filas.map(r => fmtF(r.xi, dec)), filas.map(r => r.f), "Diagrama de bastones", true)}`;
      return;
    }
    const kArb = Math.max(1, Math.round(num("oK")) || 5);
    const A = E.agrupar(VALORES, tec, kArb, DEC_TXT), d = A.dec;
    const avisos = [];
    if (n <= 14) avisos.push("Esta técnica requiere más de 14 datos.");
    if (tec === "maximo" && (n < 30 || n > 300)) avisos.push("La técnica del máximo entero se aplica con 30 a 300 datos.");
    if (tec === "sturges" && n >= 17000) avisos.push("Sturges se aplica con menos de 17 000 datos.");
    const vacias = A.filas.length - 1 - A.filas.findLastIndex(r => r.f > 0);
    if (vacias > 0) avisos.push(`Al redondear t hacia arriba, ${vacias === 1 ? "la última clase quedó vacía" : `las últimas ${vacias} clases quedaron vacías`} (el dato mayor es ${fmt(A.D)}). Se conservan las k = ${A.k} clases que pide la técnica; si tu docente lo permite, puedes quitarlas.`);
    const nombre = { sturges: "Técnica de Sturges", maximo: "Técnica del máximo entero", arbitraria: "Técnica de distribución arbitraria" }[tec];
    out.innerHTML = `<h3>${nombre}</h3>
      ${avisos.map(a => `<p class="estado error">${a}</p>`).join("")}
      <ol class="pasos">
        <li><strong>Número de datos:</strong> n = ${n}</li>
        <li><strong>Alcance:</strong> ${tx(`a=[d\\,;\\,D]=[${NF(A.d, d)}\\,;\\,${NF(A.D, d)}]`)}</li>
        <li><strong>Longitud de alcance:</strong> ${tx(`l_a=D-d+c=${NF(A.D, d)}-${A.d < 0 ? `(${NF(A.d, d)})` : NF(A.d, d)}+${NF(A.c, d)}=${NF(A.la, d)}`)} <span class="nota">(c = ${fmtF(A.c, d)} porque los datos tienen ${d === 0 ? "valores enteros" : d + " decimal" + (d > 1 ? "es" : "")})</span></li>
        <li><strong>Número de clases:</strong> ${tec === "sturges" ? tx(`k=1+3{,}3\\log(${n})=${N(A.kCruda, 3)}\\approx ${A.k}`)
          : tec === "maximo" ? tx(`k=\\lfloor 10\\log(${n})\\rfloor=\\lfloor ${N(A.kCruda, 3)}\\rfloor=${A.k}`)
          : `${tx(`k=${A.k}`)} <span class="nota">(elegido por el investigador)</span>`}</li>
        <li><strong>Tamaño de clase:</strong> ${tx(`t=\\frac{l_a}{k}=\\frac{${NF(A.la, d)}}{${A.k}}=${N(A.tCruda, 4)}\\;\\Rightarrow\\;t=${NF(A.t, d)}`)} <span class="nota">(redondeado hacia arriba a la precisión de los datos)</span></li>
        <li><strong>Configuración de la tabla:</strong></li>
      </ol>
      ${tablaCuantitativa(A.filas, d, true)}
      ${tablaCalculos(A.filas, { n, dec: d, conIntervalo: true, datos: [...VALORES].sort((a, b) => a - b) })}
      ${histogramaSVG(A.filas, d)}
      ${ojivasHTML(A.filas, d)}`;
  }
  $("oTecnica").addEventListener("change", actualizarDatos);
  $("oK").addEventListener("input", renderOrganizacion);

  /* ================= U1 · Posición ================= */
  // Posición y dispersión comparten el modo (no clasificados / tabla) y la tabla de frecuencias
  // Si ningún botón está marcado (p. ej. un guardado antiguo del navegador) se usa el otro tema o la tabla
  const modoTabla = () => (document.querySelector('input[name="pModo"]:checked') || document.querySelector('input[name="dModo"]:checked') || { value: "c" }).value;
  const sincronizarModo = v => document.querySelectorAll(`input[name="pModo"][value="${v}"], input[name="dModo"][value="${v}"]`).forEach(x => x.checked = true);
  document.querySelectorAll('input[name="pModo"], input[name="dModo"]').forEach(r => r.addEventListener("change", () => {
    sincronizarModo(r.value);
    irA(temaActual);
  }));

  function leerTabla() {
    const filas = [], errores = [], toks = [];
    $("pTabla").value.split(/\n+/).map(l => l.trim()).filter(Boolean).forEach((l, i) => {
      const t = l.replace(/[\[\]();]/g, " ").split(/[\s,]+/).filter(Boolean), p = t.map(Number);
      toks.push(...t.slice(0, 2));
      if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite) && p[1] > p[0] && p[2] >= 0 && Number.isInteger(p[2])) filas.push({ li: p[0], ls: p[1], f: p[2] });
      else errores.push(i + 1);
    });
    return { filas, errores, dec: Math.min(decimalesTexto(toks), 6) };
  }

  function tablaClasificada() {
    const { filas, errores, dec } = leerTabla(), est = $("pTablaEstado");
    // Los intervalos deben ir seguidos: el límite superior de una clase es el inferior de la siguiente
    const saltos = [];
    for (let i = 1; i < filas.length; i++) {
      const a = filas[i - 1], b = filas[i];
      if (Math.abs(b.li - a.ls) > 1e-9) saltos.push(`${b.li < a.ls ? "se superponen" : "hay un hueco entre"} [${fmt(a.li)} ; ${fmt(a.ls)}) y [${fmt(b.li)} ; ${fmt(b.ls)})`);
    }
    const msgs = [];
    if (errores.length) msgs.push(`Revisa la fila ${errores.join(", ")}: debe tener límite inferior, límite superior mayor y una frecuencia entera no negativa.`);
    if (saltos.length) msgs.push(`Los intervalos deben ir seguidos y ordenados: ${saltos.slice(0, 3).join("; ")}${saltos.length > 3 ? "…" : ""}.`);
    est.className = msgs.length ? "estado error" : "estado";
    est.textContent = msgs.join(" ");
    if (!filas.length || filas.reduce((a, r) => a + r.f, 0) === 0) return null;
    return { ...E.completarTabla(filas), dec };
  }

  function pasoCuantilNC(c, simbolo, k, q, n) {
    const s = texSim(simbolo);
    const p = `Posición ${tx(`\\frac{${k === 1 ? "" : k}(n+1)}{${q}}=\\frac{${k === 1 ? "" : k}(${n}+1)}{${q}}=${N(c.pos)}`)}`;
    if (c.extremo) return `${p}. Queda fuera de los datos, se toma el ${c.ent === 1 ? "primer" : "último"} dato: ${tx(`${s}=${N(c.valor)}`)}`;
    if (c.frac === 0) return `${p}. ${tx(`${s}=x_{${c.ent}}=${N(c.valor)}`)}`;
    return `${p}. Interpolando entre ${tx(`x_{${c.ent}}=${N(c.a)}`)} y ${tx(`x_{${c.ent + 1}}=${N(c.b)}`)}:${txb(`${s}=${N(c.a)}+${N(c.frac)}\\cdot(${N(c.b)}-${P(c.a)})=${N(c.valor)}`)}`;
  }
  function pasoCuantilC(c, simbolo, k, q, n) {
    const s = texSim(simbolo), kn = k === 1 ? "n" : `${k}n`, knN = k === 1 ? `${n}` : `${k}\\cdot ${n}`;
    return `Clave ${tx(`\\frac{${kn}}{${q}}=\\frac{${knN}}{${q}}=${N(c.clave)}`)} → clase ${c.i + 1}.
      ${txb(`${s}=L_i+\\frac{\\left(\\frac{${kn}}{${q}}-F_{i-1}\\right)t}{f_i}=${N(c.Li)}+\\frac{(${N(c.clave)}-${c.Fant})\\cdot ${N(c.t)}}{${c.fi}}=${N(c.valor)}`)}`;
  }

  function renderPosicion() {
    const out = $("pRes");
    if (modoTabla() === "nc") {
      if (!D) { out.innerHTML = sinDatos(); renderCuantil(); return; }
      const n = D.n, o = D.ord, m = D.moda;
      const med = n % 2
        ? `n = ${n} es impar:${txb(`m=x_{\\frac{n+1}{2}}=x_{${(n + 1) / 2}}=${N(D.mediana)}`)}`
        : `n = ${n} es par:${txb(`m=\\frac{x_{${n / 2}}+x_{${n / 2 + 1}}}{2}=\\frac{${N(o[n / 2 - 1])}+${P(o[n / 2])}}{2}=${N(D.mediana)}`)}`;
      out.innerHTML = `<h3>Datos no clasificados (n = ${n})</h3>
        <p class="nota" style="margin-top:0">Ordenados: ${o.map(v => fmt(v)).join("; ")}</p>
        <div class="medidas" style="margin-top:14px">
          <div class="medida"><h4>Media aritmética x̄</h4><p class="v"><mark>${fmt(D.media)}</mark></p>${txb(`\\bar{x}=\\frac{\\sum x_i}{n}=\\frac{${N(D.suma)}}{${n}}`)}</div>
          <div class="medida"><h4>Media geométrica x̄g</h4><p class="v">${D.positivos ? fmt(D.mg) : "No aplica"}</p>${D.positivos
            ? txb(`\\bar{x}_g=\\sqrt[n]{x_1 x_2\\cdots x_n}=\\sqrt[${n}]{${n <= 8 ? o.map(v => N(v)).join("\\cdot ") : "\\prod x_i"}}`)
            : "<p>Carece de sentido con datos negativos o ceros.</p>"}</div>
          <div class="medida"><h4>Media armónica x̄h</h4><p class="v">${fmt(D.ma)}</p>${txb(`\\bar{x}_h=\\frac{n}{\\sum \\frac{1}{x_i}}=\\frac{${n}}{${N(n / D.ma)}}`)}</div>
          <div class="medida"><h4>Mediana m</h4><p class="v">${fmt(D.mediana)}</p><p>${med}</p></div>
          <div class="medida"><h4>Moda mo</h4><p class="v">${m.valores.length ? m.valores.map(v => fmt(v)).join("; ") : "—"}</p><p>${m.tipo}${m.valores.length ? `, se repite ${m.maxF} veces` : ""}.</p></div>
        </div>
        <h4>Cuartiles</h4>
        <ol class="pasos" style="list-style:none;padding:0">
          <li><strong>Q₁</strong>: ${pasoCuantilNC(D.q1, "Q₁", 1, 4, n)}</li>
          <li><strong>Q₂</strong>: ${pasoCuantilNC(E.cuantilNC(o, 2, 4), "Q₂", 2, 4, n)}</li>
          <li><strong>Q₃</strong>: ${pasoCuantilNC(D.q3, "Q₃", 3, 4, n)}</li>
          <li><strong>Q₄</strong>: ${pasoCuantilNC(E.cuantilNC(o, 4, 4), "Q₄", 4, 4, n)}</li>
        </ol>`;
    } else {
      const T = tablaClasificada();
      if (!T) { out.innerHTML = sinDatos("Escribe la tabla de frecuencias arriba."); renderCuantil(); return; }
      const M = E.medidasAgrupadas(T), n = T.n;
      out.innerHTML = `<h3>Datos clasificados (n = ${n})</h3>
        <div class="tabla-scroll"><table><thead><tr><th>Iᵢ</th><th>xᵢ</th><th>fᵢ</th><th>hᵢ</th><th>pᵢ %</th><th>Fᵢ</th><th>Hᵢ</th><th>Pᵢ %</th><th>xᵢ·fᵢ</th></tr></thead><tbody>
        ${T.filas.map((r, i) => `<tr class="${i === M.mediana.i || i === M.moda.i ? "marcada" : ""}"><td>[${fmtF(r.li, T.dec)} ; ${fmtF(r.ls, T.dec)})</td><td>${fmt(r.xi)}</td><td>${r.f}</td><td>${fmt(r.h)}</td><td>${fmt(r.h * 100, 2)}</td><td>${r.F}</td><td>${fmt(r.F / n)}</td><td>${fmt(r.F / n * 100, 2)}</td><td>${fmt(r.xi * r.f)}</td></tr>`).join("")}
        <tr class="total"><td>Total</td><td></td><td>${n}</td><td>1</td><td>100</td><td></td><td></td><td></td><td>${fmt(M.sxf)}</td></tr></tbody></table></div>
        ${tablaCalculos(T.filas, { n, dec: T.dec, conIntervalo: true, conXF: true })}
        <p class="nota">Filas resaltadas: clase mediana (${M.mediana.i + 1}) y clase modal (${M.moda.i + 1}).</p>
        <div class="medidas" style="margin-top:14px">
          <div class="medida"><h4>Media aritmética x̄</h4><p class="v"><mark>${fmt(M.media)}</mark></p>${txb(`\\bar{x}=\\frac{\\sum x_i f_i}{n}=\\frac{${N(M.sxf)}}{${n}}`)}</div>
          <div class="medida"><h4>Media geométrica x̄g</h4><p class="v">${fmt(M.mg)}</p>${txb(`\\bar{x}_g=\\sqrt[n]{x_1^{f_1}\\,x_2^{f_2}\\cdots x_k^{f_k}}`)}</div>
          <div class="medida"><h4>Media armónica x̄h</h4><p class="v">${fmt(M.ma)}</p>${txb(`\\bar{x}_h=\\frac{n}{\\sum \\frac{f_i}{x_i}}=\\frac{${n}}{${N(M.sfx)}}`)}</div>
          <div class="medida"><h4>Mediana m</h4><p class="v">${fmt(M.mediana.valor)}</p><p>${pasoCuantilC(M.mediana, "m", 1, 2, n)}</p></div>
          <div class="medida"><h4>Moda mo</h4><p class="v">${fmt(M.moda.valor)}</p><p>Clase modal ${M.moda.i + 1}: ${tx(`d_1=${M.moda.d1}`)}, ${tx(`d_2=${M.moda.d2}`)}</p>${txb(`m_o=L_i+t\\cdot\\frac{d_1}{d_1+d_2}=${N(M.moda.Li)}+${N(M.moda.t)}\\cdot\\frac{${M.moda.d1}}{${M.moda.d1}+${P(M.moda.d2)}}=${N(M.moda.valor)}`)}</div>
        </div>
        <h4>Cuartiles</h4>
        <ol class="pasos" style="list-style:none;padding:0">
          <li><strong>Q₁</strong>: ${pasoCuantilC(M.q1, "Q₁", 1, 4, n)}</li>
          <li><strong>Q₂</strong>: ${pasoCuantilC(E.cuantilAgrupado(T, 2, 4), "Q₂", 2, 4, n)}</li>
          <li><strong>Q₃</strong>: ${pasoCuantilC(M.q3, "Q₃", 3, 4, n)}</li>
          <li><strong>Q₄</strong>: ${pasoCuantilC(E.cuantilAgrupado(T, 4, 4), "Q₄", 4, 4, n)}</li>
        </ol>
        ${ojivasHTML(T.filas, T.dec)}`;
    }
    renderCuantil();
    renderPonderada();
    renderConteo();
  }

  function renderCuantil() {
    const q = Number($("pCuantil").value), k = Math.round(num("pK")), out = $("pCuantilRes");
    $("pK").max = q;
    const simbolo = { 4: "Q", 10: "D", 100: "P" }[q] + sub(k);
    if (!(k >= 1 && k <= q)) { out.innerHTML = `<p>k debe estar entre 1 y ${q}.</p>`; return; }
    const notaMax = k === q ? `<p class="nota">${simbolo} acumula el 100 % de los datos: siempre es el valor máximo (Q₄ = D₁₀ = P₁₀₀).</p>` : "";
    if (modoTabla() === "nc") {
      if (!D) { out.innerHTML = ""; return; }
      const c = E.cuantilNC(D.ord, k, q);
      out.innerHTML = `<p class="grande">${simbolo} = <mark>${fmt(c.valor)}</mark></p><p>${pasoCuantilNC(c, simbolo, k, q, D.n)}</p>
        <p class="nota">El ${fmt(k * 100 / q, 2)} % de los datos es menor o igual que ${fmt(c.valor)}.</p>${notaMax}`;
    } else {
      const T = tablaClasificada(); if (!T) { out.innerHTML = ""; return; }
      const c = E.cuantilAgrupado(T, k, q);
      out.innerHTML = `<p class="grande">${simbolo} = <mark>${fmt(c.valor)}</mark></p><p>${pasoCuantilC(c, simbolo, k, q, T.n)}</p>
        <p class="nota">El ${fmt(k * 100 / q, 2)} % de los datos es ${k === q ? "menor o igual" : "menor"} que ${fmt(c.valor)}.</p>${notaMax}`;
    }
  }
  $("pCuantil").addEventListener("change", renderCuantil);
  $("pK").addEventListener("input", renderCuantil);
  $("pTabla").addEventListener("input", () => renderTema());
  $("pDesdeDatos").addEventListener("click", () => {
    if (VALORES.length < 2) { $("pTablaEstado").className = "estado error"; $("pTablaEstado").textContent = "Primero escribe tus datos en el modo “Datos no clasificados”."; return; }
    const A = E.agrupar(VALORES, "sturges");
    $("pTabla").value = A.filas.map(r => `${r.li} ${r.ls} ${r.f}`).join("\n");
    renderPosicion();
  });

  function renderPonderada() {
    const v = $("pPondV").value.split(/[\s,;]+/).filter(Boolean).map(Number), w = $("pPondW").value.split(/[\s,;]+/).filter(Boolean).map(Number), out = $("pPondRes");
    if (!v.length || v.length !== w.length || ![...v, ...w].every(Number.isFinite)) { out.innerHTML = "<p>Escribe la misma cantidad de valores y de pesos.</p>"; return; }
    const sw = w.reduce((a, b) => a + b, 0), swx = v.reduce((a, x, i) => a + x * w[i], 0);
    if (!sw) { out.innerHTML = "<p>La suma de los pesos no puede ser cero.</p>"; return; }
    out.innerHTML = `<p class="grande">x̄ponderada = <mark>${fmt(swx / sw)}</mark></p>
      ${txb(`\\bar{x}_p=\\frac{\\sum w_i x_i}{\\sum w_i}=\\frac{${v.map((x, i) => `${N(w[i])}\\cdot ${P(x)}`).join("+")}}{${N(sw)}}=\\frac{${N(swx)}}{${N(sw)}}`)}
      <p class="nota">Media simple de los mismos valores: ${fmt(v.reduce((a, b) => a + b, 0) / v.length)}.</p>`;
  }
  ["pPondV", "pPondW"].forEach(id => $(id).addEventListener("input", renderPonderada));

  /* ================= U1 · Dispersión ================= */
  function renderDispersion() {
    if (modoTabla() === "c") { renderDispersionC(); return; }
    const out = $("dRes");
    if (!D) { out.innerHTML = sinDatos(); $("dLimRes").innerHTML = ""; return; }
    const n = D.n, x = VALORES, filasDev = x.map(v => [v, v - D.media, (v - D.media) ** 2, Math.abs(v - D.media)]);
    const cvTxt = D.cv < 10 ? "baja (datos homogéneos)" : D.cv <= 30 ? "moderada" : "alta (datos heterogéneos)";
    out.innerHTML = `
      <div class="destacados">
        <div class="dato"><div class="v">${fmt(D.rango)}</div><div class="n">Rango R</div></div>
        <div class="dato"><div class="v">${fmt(D.varM)}</div><div class="n">Varianza s²</div></div>
        <div class="dato"><div class="v"><mark>${fmt(D.s)}</mark></div><div class="n">Desviación estándar s</div></div>
        <div class="dato"><div class="v">${pct(D.cv)}</div><div class="n">Coef. de variación</div></div>
      </div>
      <div class="medidas">
        <div class="medida"><h4>Rango</h4>${txb(`R=x_{\\text{máx}}-x_{\\text{mín}}=${N(D.max)}-${P(D.min)}=${N(D.rango)}`)}<p>Indica la amplitud total de los datos.</p></div>
        <div class="medida"><h4>Varianza</h4>${txb(`s^2=\\frac{\\sum (x_i-\\bar{x})^2}{n-1}=\\frac{${N(D.sc)}}{${n - 1}}=${N(D.varM)}`)}${txb(`\\sigma^2=\\frac{\\sum (x_i-\\mu)^2}{N}=\\frac{${N(D.sc)}}{${n}}=${N(D.varP)}`)}<p>Se expresa en unidades al cuadrado.</p></div>
        <div class="medida"><h4>Desviación estándar</h4>${txb(`s=\\sqrt{s^2}=\\sqrt{${N(D.varM)}}=${N(D.s)}`)}${txb(`\\sigma=\\sqrt{\\sigma^2}=${N(D.sp)}`)}<p>En promedio, los datos se alejan ${fmt(D.s, 2)} de la media.</p></div>
        <div class="medida"><h4>Rango intercuartil</h4>${txb(`RIC=Q_3-Q_1=${N(D.q3.valor)}-${P(D.q1.valor)}=${N(D.ric)}`)}<p>Q₁ en la posición ${tx(`\\frac{n+1}{4}=${N(D.q1.pos)}`)}; Q₃ en ${tx(`\\frac{3(n+1)}{4}=${N(D.q3.pos)}`)}. El 50 % central está entre ${fmt(D.q1.valor)} y ${fmt(D.q3.valor)}.</p></div>
        <div class="medida"><h4>Desviación media</h4>${txb(`DM=\\frac{\\sum |x_i-\\bar{x}|}{n}=\\frac{${N(D.sabs)}}{${n}}=${N(D.dm)}`)}<p>Desviación absoluta promedio respecto a la media.</p></div>
        <div class="medida"><h4>Coeficiente de variación</h4>${txb(`CV=\\frac{s}{\\bar{x}}\\cdot 100\\,\\%=\\frac{${N(D.s)}}{${N(D.media)}}\\cdot 100\\,\\%=${N(D.cv, 2)}\\,\\%`)}<p>Variabilidad ${cvTxt}.</p></div>
      </div>
      ${cajaSVG(D)}
      <h4>Tabla de desviaciones (x̄ = ${fmt(D.media)})</h4>
      <p class="ayuda">Cada fila muestra la operación: se resta la media, se eleva al cuadrado y se toma el valor absoluto. Las sumas de la última fila son las que entran en la varianza y la desviación media.</p>
      <div class="tabla-scroll"><table class="calc"><thead><tr><th>${txs("x_i")}</th><th>${txs("x_i-\\bar{x}")}</th><th>${txs("(x_i-\\bar{x})^2")}</th><th>${txs("|x_i-\\bar{x}|")}</th></tr></thead><tbody>
      ${filasDev.map(r => `<tr><td>${fmt(r[0])}</td><td>${txs(`${N(r[0])}-${P(D.media)}=${N(r[1])}`)}</td><td>${txs(`${P(r[1])}^2=${N(r[2])}`)}</td><td>${txs(`|${N(r[1])}|=${N(r[3])}`)}</td></tr>`).join("")}
      <tr class="total"><td>Σ = ${fmt(D.suma)}</td><td>${fmt(0)}</td><td>${fmt(D.sc)}</td><td>${fmt(D.sabs)}</td></tr></tbody></table></div>
      <p class="nota">Cuartiles con la posición k(n+1)/4 e interpolación lineal, como en el Tema 1, parte 3.</p>`;
    renderLimite();
  }
  function renderLimite() {
    const L = num("dLimite"), out = $("dLimRes");
    if (modoTabla() === "c") {
      const T = tablaClasificada();
      if (!T || !Number.isFinite(L)) { out.innerHTML = ""; return; }
      const A = acumuladaEn(T, L), c = T.n - A.F;
      out.innerHTML = `<p class="grande"><mark>${pct(c / T.n * 100)}</mark> de los datos supera ${fmt(L)}</p>
        <p>Interpolando en la tabla: ${tx(`n-F(${N(L)})=${T.n}-${N(A.F)}=${N(c)}`)} datos.</p>`;
      return;
    }
    if (!D || !Number.isFinite(L)) { out.innerHTML = ""; return; }
    const c = VALORES.filter(v => v > L).length;
    out.innerHTML = `<p class="grande"><mark>${pct(c / D.n * 100)}</mark> de los datos supera ${fmt(L)}</p><p>${c} de ${D.n} datos son mayores que ${fmt(L)}.</p>`;
  }
  $("dLimite").addEventListener("input", renderLimite);

  /* ================= U4 · Curva de la distribución ================= */
  function curvaSVG({ tipo, gl, est, crit, cola, titulo }) {
    const W = 640, H = 200, pl = 16, pr = 16, pt = 12, pb = 34;
    const dens = tipo === "t"
      ? z => Math.exp(E.lgamma((gl + 1) / 2) - E.lgamma(gl / 2)) / Math.sqrt(gl * Math.PI) * (1 + z * z / gl) ** (-(gl + 1) / 2)
      : tipo === "chi"
        ? x => x <= 0 ? 0 : Math.exp((gl / 2 - 1) * Math.log(x) - x / 2 - (gl / 2) * Math.log(2) - E.lgamma(gl / 2))
        : z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
    let lo, hi;
    if (tipo === "chi") { lo = 0; hi = Math.max(crit * 1.6, est * 1.15, gl + 4 * Math.sqrt(2 * gl)); }
    else { const m = Math.max(4, Math.abs(est) + 0.6, Math.abs(crit) + 0.6); lo = -m; hi = m; }
    const N = 240, xs = [...Array(N + 1)].map((_, i) => lo + (hi - lo) * i / N);
    const ys = xs.map(dens), maxY = Math.max(...ys.filter(Number.isFinite)) * 1.08 || 1;
    const X = v => pl + (v - lo) / (hi - lo) * (W - pl - pr), Y = v => pt + (H - pt - pb) * (1 - Math.min(v, maxY) / maxY);
    const camino = xs.map((x, i) => `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join("");
    const area = (a, b) => {
      a = Math.max(a, lo); b = Math.min(b, hi); if (b <= a) return "";
      const pts = xs.filter(x => x >= a && x <= b);
      return `<path d="M${X(a)},${Y(0)} L${X(a)},${Y(dens(a))} ${pts.map(x => `L${X(x).toFixed(1)},${Y(dens(x)).toFixed(1)}`).join(" ")} L${X(b)},${Y(dens(b))} L${X(b)},${Y(0)} Z" fill="var(--rojo)" fill-opacity=".28"/>`;
    };
    let rechazo = "", marcas = [];
    if (cola === "dos") { rechazo = area(lo, -crit) + area(crit, hi); marcas = [-crit, crit]; }
    else if (cola === "izq") { rechazo = area(lo, crit); marcas = [crit]; }
    else { rechazo = area(crit, hi); marcas = [crit]; }
    const ex = Math.min(Math.max(est, lo), hi);
    return `<figure class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">
      <g class="rechazo">${rechazo}</g><path class="trazo" pathLength="1" d="${camino}" fill="none" stroke="var(--tinta)" stroke-width="2"/>
      <line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--grafito)"/>
      <g font-size="12" fill="var(--rojo)" text-anchor="middle">${marcas.map(c => `<line x1="${X(c)}" x2="${X(c)}" y1="${Y(0)}" y2="${pt}" stroke="var(--rojo)" stroke-dasharray="4 3"/><text x="${X(c)}" y="${H - 18}">${fmt(c, 3)}</text>`).join("")}</g>
      <line x1="${X(ex)}" x2="${X(ex)}" y1="${Y(0)}" y2="${pt}" stroke="var(--tinta)" stroke-width="3"/>
      <rect x="${X(ex) - 46}" y="${pt}" width="92" height="20" rx="3" fill="var(--resaltador)"/>
      <text x="${X(ex)}" y="${pt + 14}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--tinta)">${tipo === "chi" ? "χ²" : tipo === "t" ? "t" : "z"} = ${fmt(est, 3)}</text>
    </svg><figcaption>${esc(titulo)}. En rojo, la región de rechazo; la línea azul gruesa es el estadístico calculado.</figcaption></figure>`;
  }

  function botonesEjemplo(contId, lista, aplicar) {
    const cont = $(contId);
    for (const ej of lista) {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = ej.nombre;
      b.addEventListener("click", () => aplicar(ej)); cont.appendChild(b);
    }
  }

  /* ================= U4 · Intervalos ================= */
  function ajustarIntervalo() {
    const tp = $("iTipo").value;
    $("iMedia").hidden = tp === "p"; $("iProp").hidden = tp !== "p"; $("iDesdeDatos").hidden = tp === "p";
    $("iDesvLabel").textContent = tp === "z" ? "Desviación poblacional σ" : "Desviación muestral s";
  }
  function datosIntervalo() {
    const tp = $("iTipo").value, nivel = Number($("iNivel").value);
    if (tp === "p") {
      const n = num("iPn"), x = num("iPx");
      if (!(n >= 1) || !(x >= 0) || x > n) return { error: "Los éxitos x deben estar entre 0 y n." };
      return { tp, nivel, n, x, ph: x / n };
    }
    const n = num("iN"), x = num("iX"), s = num("iS");
    if (!(n >= 2) || !Number.isFinite(x) || !(s >= 0)) return { error: "Completa n (2 o más), la media y la desviación." };
    return { tp, nivel, n, x, s };
  }
  // Valor crítico, error estándar y margen para un nivel y un n dados
  function calcIC(I, nivel, n = I.n) {
    const a = 1 - nivel / 100;
    if (I.tp === "p") { const crit = E.normInv(1 - a / 2), ee = Math.sqrt(I.ph * (1 - I.ph) / n); return { crit, ee, Em: crit * ee, c: I.ph }; }
    const crit = I.tp === "z" ? E.normInv(1 - a / 2) : E.tInv(1 - a / 2, n - 1), ee = I.s / Math.sqrt(n);
    return { crit, ee, Em: crit * ee, c: I.x };
  }

  function renderIntervalo() {
    ajustarIntervalo();
    const I = datosIntervalo(), out = $("iRes");
    if (I.error) { out.innerHTML = `<p>${I.error}</p>`; $("iRes2").innerHTML = ""; return; }
    const { tp, nivel, n, x } = I, a = 1 - nivel / 100, R = calcIC(I, nivel);
    const comparar = () => {
      const filas = [90, 95, 99].map(lv => {
        const r = calcIC(I, lv), li = tp === "p" ? Math.max(0, r.c - r.Em) : r.c - r.Em, ls = tp === "p" ? Math.min(1, r.c + r.Em) : r.c + r.Em;
        return `<tr class="${lv === nivel ? "marcada" : ""}"><td>${lv} %</td><td>${fmt(r.crit, 3)}</td><td>${fmt(r.Em, tp === "p" ? 6 : 4)}</td><td>[${fmt(li, 4)} ; ${fmt(ls, 4)}]</td><td>${fmt(ls - li, 4)}</td></tr>`;
      }).join("");
      return `<h4>Comparación de niveles de confianza</h4>
        <div class="tabla-scroll"><table><thead><tr><th>Confianza</th><th>${tp === "t" ? "t" : "z"} crítico</th><th>Margen E</th><th>Intervalo</th><th>Amplitud 2E</th></tr></thead><tbody>${filas}</tbody></table></div>
        <p class="nota">A mayor confianza, mayor valor crítico y un intervalo más amplio, es decir, menos preciso.</p>`;
    };
    if (tp === "p") {
      const ph = I.ph, qh = 1 - ph, { crit: z, ee, Em } = R;
      const li = Math.max(0, ph - Em), ls = Math.min(1, ph + Em), qi = Math.max(0, qh - Em), qs = Math.min(1, qh + Em);
      out.innerHTML = `
        <p>Estimación puntual: ${tx(`\\hat{p}=\\frac{x}{n}=\\frac{${x}}{${n}}=${N(ph)}`)} (${pct(ph * 100)}) y ${tx(`\\hat{q}=1-\\hat{p}=${N(qh)}`)} (${pct(qh * 100)})</p>
        <p class="grande">IC ${nivel} % de p: <mark>${tx(`${N(li)}<p<${N(ls)}`)}</mark></p>
        <ol class="pasos">
          <li>Valor crítico: ${tx(`z_{\\alpha/2}=z_{${N(a / 2, 3)}}=${N(z, 3)}`)}</li>
          <li>Error estándar: ${tx(`EE=\\sqrt{\\frac{\\hat{p}\\,\\hat{q}}{n}}=\\sqrt{\\frac{${N(ph)}\\cdot ${N(qh)}}{${n}}}=${N(ee, 6)}`, true)}</li>
          <li>Margen de error: ${tx(`E=z_{\\alpha/2}\\cdot EE=${N(z, 3)}\\cdot ${N(ee, 6)}=${N(Em, 6)}`)}</li>
          <li>Intervalo de p (éxitos): ${tx(`\\hat{p}\\pm E=${N(ph)}\\pm ${N(Em, 6)}=[${N(li)}\\,;\\,${N(ls)}]`)} → ${pct(li * 100)} a ${pct(ls * 100)}</li>
          <li>Intervalo de q (fracasos): ${tx(`\\hat{q}\\pm E=${N(qh)}\\pm ${N(Em, 6)}=[${N(qi)}\\,;\\,${N(qs)}]`)} → ${pct(qi * 100)} a ${pct(qs * 100)}</li>
          <li>Amplitud: ${tx(`2E=${N(2 * Em, 6)}`)}</li>
        </ol>
        <p>Con ${nivel} % de confianza, la proporción de éxitos está entre ${pct(li * 100)} y ${pct(ls * 100)}, y la de fracasos entre ${pct(qi * 100)} y ${pct(qs * 100)}.</p>
        ${n * ph < 5 || n * qh < 5 ? `<p class="estado error">n·p̂ = ${fmt(n * ph, 2)} y n·q̂ = ${fmt(n * qh, 2)}: hacen falta al menos 5 éxitos y 5 fracasos para la aproximación normal.</p>` : ""}
        ${comparar()}`;
    } else {
      const usaZ = tp === "z", s = I.s, { crit, ee, Em } = R;
      out.innerHTML = `
        <p>Estimación puntual: ${tx(`\\hat{\\mu}=\\bar{x}=${N(x)}`)}</p>
        <p class="grande">IC ${nivel} %: <mark>${tx(`${N(x - Em)}<\\mu<${N(x + Em)}`)}</mark></p>
        <ol class="pasos">
          <li>${usaZ ? `σ conocida → distribución normal Z` : `σ desconocida → t de Student con ${tx(`gl=n-1=${n - 1}`)}`}</li>
          <li>Valor crítico: ${tx(`${usaZ ? "z" : "t"}_{\\alpha/2}=${N(crit, 3)}`)}</li>
          <li>Error estándar: ${tx(`EE=\\frac{${usaZ ? "\\sigma" : "s"}}{\\sqrt{n}}=\\frac{${N(s)}}{\\sqrt{${n}}}=${N(ee)}`, true)}</li>
          <li>Margen de error: ${tx(`E=${usaZ ? "z" : "t"}_{\\alpha/2}\\cdot EE=${N(crit, 3)}\\cdot ${N(ee)}=${N(Em)}`)}</li>
          <li>Intervalo: ${tx(`\\bar{x}\\pm E=${N(x)}\\pm ${N(Em)}=[${N(x - Em)}\\,;\\,${N(x + Em)}]`)}</li>
          <li>Amplitud: ${tx(`2E=${N(2 * Em)}`)}</li>
        </ol>
        <p>Con ${nivel} % de confianza, la media poblacional está entre ${fmt(x - Em)} y ${fmt(x + Em)}.</p>
        ${usaZ ? "" : `<p class="nota">Supone independencia y normalidad aproximada de los datos.</p>`}
        ${comparar()}`;
    }
    renderIntervalo2(I);
  }

  // Tamaño de muestra mínimo y efecto de cambiar n
  function renderIntervalo2(I) {
    const out = $("iRes2"), { tp, nivel, n } = I, a = 1 - nivel / 100, z = E.normInv(1 - a / 2);
    let Em = num("iME"), html = "";
    if (tp === "p" && Em >= 1) Em = Em / 100; // 3 → 0,03
    if (Em > 0) {
      if (tp === "p") {
        const pq = I.ph * (1 - I.ph), nr = z * z * pq / (Em * Em), nc = z * z * 0.25 / (Em * Em);
        html += `<h4>Tamaño de muestra mínimo</h4>
          ${txb(`n=\\frac{z_{\\alpha/2}^2\\,\\hat{p}\\,\\hat{q}}{E^2}=\\frac{${N(z, 3)}^2\\cdot ${N(I.ph)}\\cdot ${N(1 - I.ph)}}{${N(Em)}^2}=${N(nr)}\\;\\Rightarrow\\;n=${Math.ceil(nr - 1e-9)}`)}
          <p>Para un margen de ${pct(Em * 100)} con ${nivel} % de confianza hacen falta al menos <mark>${Math.ceil(nr - 1e-9)}</mark> observaciones.</p>
          <p class="nota">Sin una estimación previa de p se usa p = 0,5 (el caso más exigente): ${tx(`n=\\frac{${N(z, 3)}^2\\cdot 0{,}25}{${N(Em)}^2}=${N(nc)}`)} → ${Math.ceil(nc - 1e-9)}.</p>`;
      } else {
        const nr = (z * I.s / Em) ** 2;
        html += `<h4>Tamaño de muestra mínimo</h4>
          ${txb(`n=\\left(\\frac{z_{\\alpha/2}\\,${tp === "z" ? "\\sigma" : "s"}}{E}\\right)^2=\\left(\\frac{${N(z, 3)}\\cdot ${N(I.s)}}{${N(Em)}}\\right)^2=${N(nr)}\\;\\Rightarrow\\;n=${Math.ceil(nr - 1e-9)}`)}
          <p>Para un margen de ${fmt(Em)} con ${nivel} % de confianza hacen falta al menos <mark>${Math.ceil(nr - 1e-9)}</mark> observaciones (se redondea hacia arriba).</p>
          ${tp === "t" ? `<p class="nota">Con σ desconocida se usa s como estimación y el valor z.</p>` : ""}`;
      }
    }
    const otros = $("iN2").value.split(/[\s,;]+/).map(Number).filter(v => Number.isInteger(v) && v >= 2);
    if (otros.length) {
      const base = calcIC(I, nivel);
      const filas = [...new Set([n, ...otros])].sort((p, q) => p - q).map(m => {
        const r = calcIC(I, nivel, m), li = tp === "p" ? Math.max(0, r.c - r.Em) : r.c - r.Em, ls = tp === "p" ? Math.min(1, r.c + r.Em) : r.c + r.Em;
        const red = (base.ee - r.ee) / base.ee * 100;
        return `<tr class="${m === n ? "marcada" : ""}"><td>${m}</td><td>${fmt(r.ee, 6)}</td><td>${fmt(r.ee * r.ee, 6)}</td><td>${fmt(r.Em, 4)}</td><td>[${fmt(li, 4)} ; ${fmt(ls, 4)}]</td><td>${m === n ? "—" : (red >= 0 ? "−" : "+") + fmt(Math.abs(red), 2) + " %"}</td></tr>`;
      }).join("");
      const desv = tp === "p" ? "\\sqrt{\\hat{p}\\hat{q}/n}" : `${tp === "z" ? "\\sigma" : "s"}/\\sqrt{n}`;
      html += `<h4>Efecto del tamaño de muestra</h4>
        <p class="ayuda">${tx(`EE=${desv}`)}, ${tx(`V(\\bar{x})=EE^2`)} y reducción del EE respecto a n = ${n}: ${tx(`\\frac{EE_1-EE_2}{EE_1}\\cdot 100`)}. La fila resaltada es la muestra actual.</p>
        <div class="tabla-scroll"><table><thead><tr><th>n</th><th>Error estándar</th><th>Varianza de la ${tp === "p" ? "proporción" : "media"}</th><th>Margen E</th><th>IC ${nivel} %</th><th>Cambio del EE</th></tr></thead><tbody>${filas}</tbody></table></div>
        <p class="nota">Con la misma desviación, al aumentar n el error estándar baja en proporción a 1/√n: cuadruplicar n lo reduce a la mitad.</p>`;
    }
    out.innerHTML = html || "<p>Escribe un margen de error o algún tamaño de muestra.</p>";
  }
  ["iME", "iN2"].forEach(id => $(id).addEventListener("input", renderIntervalo));

  /* ----- Sesgo, eficiencia y ECM ----- */
  function renderSesgo() {
    const out = $("sRes"), th = num("sTheta");
    const est = $("sEst").value.split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => {
      const p = (/[;\t]/.test(l) ? l.split(/\s*[;\t]\s*/) : l.split(/\s*,\s*/)).map(x => x.trim());
      return { nom: p[0], e: Number((p[1] || "").replace(",", ".")), v: Number((p[2] || "").replace(",", ".")) };
    }).filter(r => r.nom && Number.isFinite(r.e) && Number.isFinite(r.v) && r.v >= 0);
    if (!Number.isFinite(th) || !est.length) { out.innerHTML = "<p>Escribe θ y al menos un estimador con su valor esperado y su varianza.</p>"; return; }
    for (const r of est) { r.sesgo = r.e - th; r.ecm = r.v + r.sesgo ** 2; }
    const ins = est.filter(r => Math.abs(r.sesgo) < 1e-12), minV = ins.length ? Math.min(...ins.map(r => r.v)) : NaN, minE = Math.min(...est.map(r => r.ecm));
    const efic = ins.filter(r => r.v === minV).map(r => esc(r.nom)), mejor = est.filter(r => r.ecm === minE).map(r => esc(r.nom));
    out.innerHTML = `
      ${txb(`\\text{Sesgo}(\\hat{\\theta})=E(\\hat{\\theta})-\\theta \\qquad ECM(\\hat{\\theta})=V(\\hat{\\theta})+\\text{Sesgo}^2`)}
      <div class="tabla-scroll"><table><thead><tr><th>Estimador</th><th>E(θ̂)</th><th>Sesgo</th><th>V(θ̂)</th><th>ECM</th><th>¿Insesgado?</th></tr></thead><tbody>
      ${est.map(r => `<tr class="${r.ecm === minE ? "marcada" : ""}"><td>${esc(r.nom)}</td><td>${fmt(r.e)}</td><td>${fmt(r.sesgo)}</td><td>${fmt(r.v)}</td><td>${fmt(r.ecm)}</td><td>${Math.abs(r.sesgo) < 1e-12 ? "Sí" : "No"}</td></tr>`).join("")}
      </tbody></table></div>
      <ol class="pasos">
        ${est.map(r => `<li>${esc(r.nom)}: ${tx(`\\text{Sesgo}=${N(r.e)}-${P(th)}=${N(r.sesgo)},\\quad ECM=${N(r.v)}+${P(r.sesgo)}^2=${N(r.ecm)}`)}</li>`).join("")}
      </ol>
      <p>${ins.length ? `Insesgados: ${ins.map(r => esc(r.nom)).join(", ")}. Entre ellos, el más eficiente (menor varianza) es <mark>${efic.join(", ")}</mark>.` : "Ningún estimador es insesgado."}
      Con el criterio del ECM, el más conveniente es <mark>${mejor.join(", ")}</mark>.</p>`;
  }
  ["sTheta", "sEst"].forEach(id => $(id).addEventListener("input", renderSesgo));
  ["iN", "iX", "iS", "iPn", "iPx"].forEach(id => $(id).addEventListener("input", renderIntervalo));
  ["iTipo", "iNivel"].forEach(id => $(id).addEventListener("change", renderIntervalo));
  botonesEjemplo("iEjemplos", [
    { nombre: "Latencia de red", tipo: "z", n: 100, x: 80, s: 20 },
    { nombre: "Procesamiento servidor", tipo: "z", n: 64, x: 250, s: 32 },
    { nombre: "API REST", tipo: "t", n: 25, x: 180, s: 25 },
    { nombre: "Exactitud ML", tipo: "p", n: 400, k: 360 },
    { nombre: "Disponibilidad nube", tipo: "p", n: 2000, k: 1980 }
  ], ej => {
    $("iTipo").value = ej.tipo; $("iNivel").value = "95";
    if (ej.tipo === "p") { $("iPn").value = ej.n; $("iPx").value = ej.k; }
    else { $("iN").value = ej.n; $("iX").value = ej.x; $("iS").value = ej.s; }
    renderIntervalo();
  });
  $("iDesdeDatos").addEventListener("click", () => {
    if (!D) { $("iRes").innerHTML = "<p>Primero escribe al menos dos números en «Tus datos», arriba.</p>"; return; }
    $("iTipo").value = "t"; ajustarIntervalo(); $("iN").value = D.n; $("iX").value = +D.media.toFixed(6); $("iS").value = +D.s.toFixed(6);
    renderIntervalo();
  });

  /* ================= U4 · Pruebas Z y t ================= */
  function ajustarHipotesis() {
    const tp = $("hTipo").value;
    $("hMedia").hidden = tp === "p"; $("hProp").hidden = tp !== "p"; $("hDesdeDatos").hidden = tp === "p";
    $("hDesvLabel").textContent = tp === "z" ? "Desviación poblacional σ" : "Desviación muestral s";
  }
  function colas(est, cdf, inv, alfa, cola) {
    if (cola === "dos") return { crit: inv(1 - alfa / 2), pv: Math.min(1, 2 * (1 - cdf(Math.abs(est)))) };
    if (cola === "izq") return { crit: inv(alfa), pv: cdf(est) };
    return { crit: inv(1 - alfa), pv: 1 - cdf(est) };
  }
  function renderHipotesis() {
    ajustarHipotesis();
    const tp = $("hTipo").value, cola = $("hCola").value, alfa = Number($("hAlfa").value), h0 = num("hH0"), out = $("hRes");
    const sg = { dos: "≠", izq: "<", der: ">" }[cola];
    let est, info, formula, par, cdf, inv, gl = null, nombre;
    if (tp === "p") {
      const n = num("hPn"), x = num("hPx");
      if (!(n >= 1) || !(x >= 0) || x > n || !(h0 > 0 && h0 < 1)) { out.innerHTML = "<p>Los éxitos deben estar entre 0 y n, y el valor de referencia p₀ entre 0 y 1 (por ejemplo 0.90).</p>"; return; }
      const ph = x / n, ee = Math.sqrt(h0 * (1 - h0) / n);
      est = (ph - h0) / ee; par = "p"; nombre = "z";
      info = "Z para una proporción (aproximación normal)";
      formula = `z=\\frac{\\hat{p}-p_0}{\\sqrt{\\frac{p_0(1-p_0)}{n}}}=\\frac{${N(ph)}-${P(h0)}}{\\sqrt{\\frac{${N(h0)}\\cdot ${N(1 - h0)}}{${n}}}}=\\frac{${N(ph - h0)}}{${N(ee)}}`;
      cdf = E.phi; inv = E.normInv;
    } else {
      const n = num("hN"), x = num("hX"), s = num("hS");
      if (!(n >= 2) || !Number.isFinite(x) || !(s > 0) || !Number.isFinite(h0)) { out.innerHTML = "<p>Completa n (2 o más), la media, la desviación y el valor de referencia.</p>"; return; }
      const ee = s / Math.sqrt(n); est = (x - h0) / ee; par = "μ";
      if (tp === "z") { nombre = "z"; info = "Z para la media (σ conocida)"; cdf = E.phi; inv = E.normInv; }
      else { nombre = "t"; gl = n - 1; info = `t de Student con gl = n − 1 = ${gl}`; cdf = v => E.tCdf(v, gl); inv = p => E.tInv(p, gl); }
      formula = `${nombre}=\\frac{\\bar{x}-\\mu_0}{${tp === "z" ? "\\sigma" : "s"}/\\sqrt{n}}=\\frac{${N(x)}-${P(h0)}}{${N(s)}/\\sqrt{${n}}}=\\frac{${N(x - h0)}}{${N(ee)}}`;
    }
    const { crit, pv } = colas(est, cdf, inv, alfa, cola), rechaza = pv < alfa;
    const region = cola === "dos" ? `|${nombre}| > ${fmt(Math.abs(crit), 3)}` : cola === "izq" ? `${nombre} < ${fmt(crit, 3)}` : `${nombre} > ${fmt(crit, 3)}`;
    const conclusion = rechaza
      ? `Hay evidencia suficiente, al ${fmt(alfa * 100, 0)} % de significación, para afirmar que ${par} ${sg} ${fmt(h0)}.`
      : `No hay evidencia suficiente, al ${fmt(alfa * 100, 0)} % de significación, para afirmar que ${par} ${sg} ${fmt(h0)}. No rechazar H₀ no demuestra que sea verdadera.`;
    out.innerHTML = `
      <ol class="pasos">
        <li><strong>Hipótesis:</strong> H₀: ${par} = ${fmt(h0)} &nbsp; H₁: ${par} ${sg} ${fmt(h0)} (${cola === "dos" ? "bilateral" : cola === "izq" ? "unilateral izquierda" : "unilateral derecha"})</li>
        <li><strong>Significación:</strong> α = ${fmt(alfa)}</li>
        <li><strong>Prueba:</strong> ${info}</li>
        <li><strong>Estadístico:</strong>${txb(`${formula}=${N(est)}`)}</li>
        <li><strong>Región crítica:</strong> rechazar H₀ si ${region}. <strong>Valor p</strong> = ${fmt(pv)}</li>
        <li><strong>Decisión:</strong> <span class="decision ${rechaza ? "rechaza" : "no-rechaza"}">${rechaza ? "Se rechaza H₀" : "No se rechaza H₀"}</span> (valor p ${rechaza ? "<" : "≥"} α)</li>
        <li><strong>Interpretación:</strong> ${conclusion}</li>
      </ol>
      ${curvaSVG({ tipo: tp === "t" ? "t" : "z", gl, est, crit: cola === "dos" ? Math.abs(crit) : crit, cola, titulo: tp === "t" ? `Distribución t con ${gl} gl` : "Distribución normal estándar Z" })}`;
  }
  ["hN", "hX", "hS", "hPn", "hPx", "hH0"].forEach(id => $(id).addEventListener("input", renderHipotesis));
  ["hTipo", "hCola", "hAlfa"].forEach(id => $(id).addEventListener("change", renderHipotesis));
  botonesEjemplo("hEjemplos", [
    { nombre: "Z-1 Servidor web", tipo: "z", cola: "izq", h0: 200, n: 64, x: 192, s: 24 },
    { nombre: "Z-2 Velocidad de red", tipo: "z", cola: "der", h0: 100, n: 100, x: 104, s: 15 },
    { nombre: "t-1 Memoria RAM", tipo: "t", cola: "izq", h0: 600, n: 16, x: 570, s: 40 },
    { nombre: "t-2 Consultas SQL", tipo: "t", cola: "dos", h0: 80, n: 25, x: 85, s: 15 },
    { nombre: "API REST < 200 ms", tipo: "t", cola: "izq", h0: 200, n: 25, x: 180, s: 25 },
    { nombre: "Red neuronal", tipo: "t", cola: "izq", h0: 150, n: 36, x: 138, s: 24 },
    { nombre: "SPAM > 90 %", tipo: "p", cola: "der", h0: 0.9, n: 500, k: 465 },
    { nombre: "Nube > 99 %", tipo: "p", cola: "der", h0: 0.99, n: 2000, k: 1980 }
  ], ej => {
    $("hTipo").value = ej.tipo; $("hCola").value = ej.cola; $("hH0").value = ej.h0; $("hAlfa").value = "0.05";
    if (ej.tipo === "p") { $("hPn").value = ej.n; $("hPx").value = ej.k; }
    else { $("hN").value = ej.n; $("hX").value = ej.x; $("hS").value = ej.s; }
    renderHipotesis();
  });
  $("hDesdeDatos").addEventListener("click", () => {
    if (!D) { $("hRes").innerHTML = "<p>Primero escribe al menos dos números en «Tus datos», arriba.</p>"; return; }
    $("hTipo").value = "t"; ajustarHipotesis(); $("hN").value = D.n; $("hX").value = +D.media.toFixed(6); $("hS").value = +D.s.toFixed(6);
    renderHipotesis();
  });

  // En la Unidad 4, al escribir o cargar datos en «Tus datos» se pasan solos n, x̄ y s (no al solo cambiar de tema)
  function datosAUnidad4() {
    if (!D) return;
    if (temaActual === "u4-intervalos" && $("iTipo").value !== "p") $("iDesdeDatos").click();
    if (temaActual === "u4-hipotesis" && $("hTipo").value !== "p") $("hDesdeDatos").click();
  }
  // setTimeout: corre después de actualizarDatos, que se registra más abajo y recalcula D
  $("datos").addEventListener("input", () => setTimeout(datosAUnidad4));
  $("comaDecimal").addEventListener("change", () => setTimeout(datosAUnidad4));

  /* ================= U4 · Chi-cuadrado ================= */
  const EJ_CHI = {
    "Sistemas operativos y errores": "SO, Errores, Sin errores\nWindows, 30, 70\nLinux, 10, 90",
    "Navegadores y compatibilidad": "Navegador, Errores, Sin errores\nChrome, 10, 90\nFirefox, 20, 80\nEdge, 30, 70"
  };
  $("xTabla").value = Object.values(EJ_CHI)[0];
  function renderChi() {
    const out = $("xRes"), alfa = Number($("xAlfa").value);
    const lineas = $("xTabla").value.split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => l.split(/\s*[,;\t]\s*/));
    if (lineas.length < 3) { out.innerHTML = sinDatos("Hace falta una fila de encabezados y al menos dos filas de datos."); return; }
    const cab = lineas[0], filas = lineas.slice(1), nombres = filas.map(f => f[0]);
    const obs = filas.map(f => f.slice(1).map(Number)), cols = obs[0].length;
    if (cols < 2 || obs.some(f => f.length !== cols || !f.every(v => Number.isFinite(v) && v >= 0))) { out.innerHTML = `<p class="estado error">Cada fila debe tener su nombre y ${Math.max(cols, 2)} frecuencias no negativas.</p>`; return; }
    const encab = cab.length === cols + 1 ? cab : [cab[0] || "", ...obs[0].map((_, j) => cab[j + 1] || `Col ${j + 1}`)];
    const R = E.chiCuadrado(obs);
    if (R.fc.includes(0) || R.fr.includes(0)) { out.innerHTML = `<p class="estado error">Ninguna fila ni columna puede sumar cero.</p>`; return; }
    const crit = E.chi2Inv(1 - alfa, R.gl), pv = 1 - E.chi2Cdf(R.chi, R.gl), rechaza = pv < alfa;
    const tabla = (titulo, m, d) => `<h4>${titulo}</h4><div class="tabla-scroll"><table><thead><tr>${encab.map(h => `<th>${esc(h)}</th>`).join("")}<th>Total</th></tr></thead><tbody>
      ${m.map((f, i) => `<tr><td>${esc(nombres[i])}</td>${f.map(v => `<td>${fmt(v, d)}</td>`).join("")}<td>${R.fr[i]}</td></tr>`).join("")}
      <tr class="total"><td>Total</td>${R.fc.map(v => `<td>${v}</td>`).join("")}<td>${R.N}</td></tr></tbody></table></div>`;
    out.innerHTML = `
      ${tabla("Frecuencias observadas (O)", obs, 0)}
      ${tabla("Frecuencias esperadas E = (total fila · total columna) / N", R.esp, 3)}
      ${bloqueCalculos("Cómo se calcula cada celda", `
        <h4>Frecuencia esperada</h4>
        <p class="ayuda">${txs("E=\\frac{\\text{total de la fila}\\cdot\\text{total de la columna}}{N}")}</p>
        <div class="tabla-scroll"><table class="calc"><thead><tr>${encab.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>
        ${R.esp.map((f, i) => `<tr><td>${esc(nombres[i])}</td>${f.map((e, j) => `<td>${txs(`\\frac{${R.fr[i]}\\cdot ${R.fc[j]}}{${R.N}}=${N(e, 3)}`)}</td>`).join("")}</tr>`).join("")}
        </tbody></table></div>
        <h4>Aporte de cada celda al χ²</h4>
        <p class="ayuda">${txs("\\frac{(O-E)^2}{E}")}; la suma de todos los aportes es el estadístico χ².</p>
        <div class="tabla-scroll"><table class="calc"><thead><tr>${encab.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>
        ${R.aport.map((f, i) => `<tr><td>${esc(nombres[i])}</td>${f.map((v, j) => `<td>${txs(`\\frac{(${obs[i][j]}-${N(R.esp[i][j], 3)})^2}{${N(R.esp[i][j], 3)}}=${N(v, 3)}`)}</td>`).join("")}</tr>`).join("")}
        </tbody></table></div>`)}
      <ol class="pasos" style="margin-top:14px">
        <li><strong>Hipótesis:</strong> H₀: «${esc(encab[0] || "variable fila")}» y «${esc(encab.slice(1).join(" / "))}» son independientes. H₁: existe asociación.</li>
        <li><strong>Significación:</strong> α = ${fmt(alfa)}</li>
        <li><strong>Estadístico:</strong>${txb(`\\chi^2=\\sum\\frac{(O-E)^2}{E}=${R.aport.flat().map(v => N(v, 3)).join("+")}=${N(R.chi)}`)}</li>
        <li><strong>Grados de libertad:</strong> ${tx(`gl=(f-1)(c-1)=(${obs.length}-1)(${cols}-1)=${R.gl}`)}</li>
        <li><strong>Región crítica:</strong> rechazar H₀ si χ² > ${fmt(crit, 3)}. <strong>Valor p</strong> = ${fmt(pv)}</li>
        <li><strong>Decisión:</strong> <span class="decision ${rechaza ? "rechaza" : "no-rechaza"}">${rechaza ? "Se rechaza H₀" : "No se rechaza H₀"}</span></li>
        <li><strong>Interpretación:</strong> ${rechaza ? "Existe asociación entre las variables, no necesariamente causalidad." : "No hay evidencia suficiente de asociación entre las variables."}</li>
      </ol>
      ${R.minEsp < 5 ? `<p class="estado error">Hay frecuencias esperadas menores que 5 (mínima ${fmt(R.minEsp, 2)}): el resultado puede no ser confiable.</p>` : ""}
      ${curvaSVG({ tipo: "chi", gl: R.gl, est: R.chi, crit, cola: "der", titulo: `Distribución χ² con ${R.gl} gl` })}`;
  }
  $("xTabla").addEventListener("input", renderChi);
  $("xAlfa").addEventListener("change", renderChi);
  botonesEjemplo("xEjemplos", Object.keys(EJ_CHI).map(nombre => ({ nombre })), ej => { $("xTabla").value = EJ_CHI[ej.nombre]; renderChi(); });

  /* ================= Datos: eventos ================= */
  $("datos").addEventListener("input", actualizarDatos);
  $("comaDecimal").addEventListener("change", actualizarDatos);
  $("btnLimpiar").addEventListener("click", () => { CSV = null; $("csvFila").hidden = true; $("datos").value = ""; $("datos").focus(); actualizarDatos(); });

  /* ================= Cargar archivos (Excel o CSV) ================= */
  let CSV = null;    // { nombre, sep, hojas, cols } para la caja de datos

  function decodificar(buf) {
    try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); }
    catch (e) { return new TextDecoder("windows-1252").decode(buf); } // CSV guardado por Excel en español
  }

  function parsearCSV(txt) {
    txt = txt.replace(/^\uFEFF/, "");
    const lineas = txt.split(/\r?\n/).filter(l => l.trim());
    const primera = lineas[0] || "";
    const cuenta = (l, c) => l.split(c).length - 1;
    let sep = ["\t", ";", ","].reduce((a, c) => cuenta(primera, c) > cuenta(primera, a) ? c : a, ",");
    // Encabezado sin separadores ("Monto"): el archivo tiene una sola columna, así que la coma
    // de "1.234,50" o "980,75" es decimal y no separa columnas (salvo que el resto use ; o tabulador)
    if (!["\t", ";", ","].some(c => cuenta(primera, c))) {
      const resto = lineas.slice(1, 20);
      sep = ["\t", ";"].find(c => resto.length && resto.every(l => cuenta(l, c) > 0)) || "\u0000";
    }
    const filas = [];
    let fila = [], celda = "", comillas = false, citada = false;
    // Una celda entre comillas como "1,5" en un CSV separado por comas es un número con coma decimal
    const cerrar = () => {
      let c = celda.trim();
      if (citada && sep === "," && /^[-+]?\d+,\d+$/.test(c)) c = c.replace(",", ".");
      fila.push(c); celda = ""; citada = false;
    };
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (comillas) {
        if (ch === '"' && txt[i + 1] === '"') { celda += '"'; i++; }
        else if (ch === '"') comillas = false;
        else celda += ch;
      } else if (ch === '"') { comillas = true; citada = true; }
      else if (ch === sep) cerrar();
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && txt[i + 1] === "\n") i++;
        cerrar();
        if (fila.some(c => c !== "")) filas.push(fila);
        fila = [];
      } else celda += ch;
    }
    cerrar();
    if (fila.some(c => c !== "")) filas.push(fila);
    return { sep, filas };
  }

  // Excel: cada celda como texto; los números conservan los decimales del formato (8,30 sigue siendo 8.30)
  function filasHoja(ws) {
    if (!ws["!ref"]) return [];
    const R = XLSX.utils.decode_range(ws["!ref"]), filas = [];
    for (let r = R.s.r; r <= R.e.r; r++) {
      const fila = [];
      for (let c = R.s.c; c <= R.e.c; c++) {
        const cel = ws[XLSX.utils.encode_cell({ r, c })];
        let t = "";
        if (cel && cel.v !== undefined && cel.v !== null) {
          if (cel.t === "n") { const m = /\.(0+)/.exec(cel.z || ""); t = m && !String(cel.z).includes("%") ? cel.v.toFixed(m[1].length) : String(+cel.v.toPrecision(12)); }
          else t = String(cel.w ?? cel.v).trim();
        }
        fila.push(t);
      }
      if (fila.some(c => c !== "")) filas.push(fila);
    }
    return filas;
  }

  function cargarScript(src) {
    return new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = () => mal(new Error("No se pudo abrir el lector de Excel."));
      document.head.appendChild(s);
    });
  }

  // Devuelve { nombre, sep, hojas: [{ nombre, filas: [[texto]] }] }
  async function leerArchivo(f) {
    const buf = await f.arrayBuffer();
    if (/\.(xlsx|xlsm|xls|ods)$/i.test(f.name)) {
      // Un Excel/ODS real empieza con la firma ZIP (PK), la de Excel 97 (D0 CF) o es XML/HTML
      const b = new Uint8Array(buf.slice(0, 8));
      const firma = (b[0] === 0x50 && b[1] === 0x4B) || (b[0] === 0xD0 && b[1] === 0xCF) || /^\s*</.test(new TextDecoder().decode(b));
      if (!firma) throw new Error(`${f.name} no es un archivo de Excel válido. Ábrelo en Excel y guárdalo de nuevo como .xlsx o .csv.`);
      if (!window.XLSX) await cargarScript("vendor/sheetjs/xlsx.full.min.js");
      const wb = XLSX.read(buf, { cellNF: true });
      const hojas = wb.SheetNames.map(nombre => ({ nombre, filas: filasHoja(wb.Sheets[nombre]) })).filter(h => h.filas.length);
      return { nombre: f.name, sep: "excel", hojas };
    }
    const { sep, filas } = parsearCSV(decodificar(buf));
    return { nombre: f.name, sep, hojas: filas.length ? [{ nombre: "", filas }] : [] };
  }

  // Un solo selector de archivos para toda la página
  let alElegirArchivo = null;
  function pedirArchivo(estado, cb) {
    alElegirArchivo = { estado, cb };
    $("archivoGeneral").click();
  }
  $("archivoGeneral").addEventListener("change", async e => {
    const f = e.target.files[0], pedido = alElegirArchivo;
    e.target.value = "";
    if (!f || !pedido) return;
    const est = $(pedido.estado);
    try {
      const libro = await leerArchivo(f);
      if (!libro.hojas.length) throw new Error(`El archivo ${f.name} está vacío.`);
      est.className = "estado"; est.textContent = "";
      pedido.cb(libro);
    } catch (err) {
      est.className = "estado error";
      est.textContent = /Excel|vacío/.test(err.message) ? err.message : `No se pudo leer ${f.name}. Guárdalo como .xlsx o .csv e inténtalo de nuevo.`;
    }
  });

  // "8,30" → "8.30", "1.234,5" → "1234.5"; null si no es número
  function textoNum(t, sep) {
    t = String(t).replace(/\s/g, "").replace(/%$/, "");
    if (!t) return null;
    if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
    else if (sep !== "," && /^-?\d*,\d+$/.test(t)) t = t.replace(",", ".");
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? t : null;
  }
  const numeroCSV = (t, sep) => { const s = textoNum(t, sep); return s === null ? NaN : Number(s); };

  // Columnas de una hoja, detectando si la primera fila es encabezado
  function columnas(filas, sep) {
    const ncol = Math.max(...filas.map(f => f.length));
    const esNum = c => textoNum(c, sep) !== null;
    // Una sola columna de texto (Bebida, Coca-Cola, Pepsi, Coca-Cola…): la primera fila es encabezado
    // si no se repite en ninguna otra fila mientras que las respuestas sí se repiten
    const unaColumnaTexto = () => {
      if (ncol !== 1 || filas.length < 3 || filas.some(f => esNum(f[0] || ""))) return false;
      const resto = filas.slice(1).map(f => String(f[0]).trim().toLowerCase()), cab = String(filas[0][0]).trim().toLowerCase();
      return !resto.includes(cab) && new Set(resto).size < resto.length;
    };
    const conCab = filas.length > 1 && (filas[0].some((c, j) => c !== "" && !esNum(c) && esNum(filas[1][j] || ""))
      || (ncol > 1 && filas[0].every(c => !esNum(c))) || unaColumnaTexto());
    const cuerpo = conCab ? filas.slice(1) : filas;
    return Array.from({ length: ncol }, (_, j) => {
      const celdas = cuerpo.map(f => f[j] || "").filter(c => c !== "" && !/^total/i.test(c));
      const txts = celdas.map(c => textoNum(c, sep));
      const buenos = txts.filter(t => t !== null);
      return { nom: (conCab && filas[0][j]) || `Columna ${j + 1}`, celdas, txts: buenos, numerica: celdas.length > 0 && buenos.length >= celdas.length * 0.9 };
    });
  }

  // Primera hoja de la que se obtiene algo útil (los libros a veces traen una portada)
  function primeraHojaUtil(libro, extraer) {
    for (const h of libro.hojas) { const r = extraer(h.filas); if (r) return r; }
    return null;
  }

  /* ----- Caja "Tus datos" ----- */
  function cargarEnDatos(libro) {
    CSV = { nombre: libro.nombre, sep: libro.sep, hojas: libro.hojas };
    $("csvNombre").textContent = libro.nombre;
    $("csvHoja").innerHTML = libro.hojas.map((h, i) => `<option value="${i}">${esc(h.nombre)}</option>`).join("");
    $("csvHojaLabel").hidden = libro.hojas.length < 2;
    $("csvFila").hidden = false;
    const util = libro.hojas.findIndex(h => columnas(h.filas, libro.sep).some(c => c.numerica));
    $("csvHoja").value = String(Math.max(util, 0));
    elegirHojaCSV();
  }

  function elegirHojaCSV() {
    if (!CSV) return;
    CSV.cols = columnas(CSV.hojas[Number($("csvHoja").value) || 0].filas, CSV.sep);
    const sel = $("csvColumna");
    sel.innerHTML = CSV.cols.map((c, j) => `<option value="${j}">${esc(c.nom)} (${c.numerica ? "numérica" : "texto"}, ${c.celdas.length})</option>`).join("");
    const cualitativa = temaActual === "u1-organizacion" && $("oTecnica").value === "cualitativa";
    // Una columna 1, 2, 3, … n solo numera las filas (N.º, Transmisión): se prefiere la siguiente columna numérica
    const esIndice = c => c.txts.length > 2 && c.txts.every((t, i) => Number(t) === Number(c.txts[0]) + i);
    let pref = CSV.cols.findIndex(c => cualitativa ? !c.numerica : c.numerica && !esIndice(c));
    if (pref < 0) pref = CSV.cols.findIndex(c => cualitativa ? !c.numerica : c.numerica);
    sel.value = String(pref >= 0 ? pref : 0);
    usarColumnaCSV();
  }

  function usarColumnaCSV() {
    if (!CSV) return;
    const c = CSV.cols[Number($("csvColumna").value)];
    if (c.numerica) {
      $("comaDecimal").checked = false;
      if (temaActual === "u1-organizacion" && $("oTecnica").value === "cualitativa") $("oTecnica").value = "sturges";
      $("datos").value = c.txts.join("\n");
    } else {
      $("datos").value = c.celdas.join("\n");
      if (temaActual === "u1-organizacion" && $("oTecnica").value !== "cualitativa") $("oTecnica").value = "cualitativa";
    }
    actualizarDatos();
    datosAUnidad4();
    const descartes = c.numerica ? c.celdas.length - c.txts.length : 0;
    if (descartes) { const est = $("estadoDatos"); est.className = "estado error"; est.textContent += ` Se ignoraron ${descartes} celdas no numéricas de la columna.`; }
  }

  $("btnCsv").addEventListener("click", () => pedirArchivo("estadoDatos", cargarEnDatos));
  $("csvHoja").addEventListener("change", elegirHojaCSV);
  $("csvColumna").addEventListener("change", usarColumnaCSV);

  /* ----- Tabla de datos clasificados: Li, Ls, fi (o "[Li; Ls)" y fi) ----- */
  function numerosFila(f, sep) {
    const nums = [];
    for (const c of f) {
      const m = String(c).trim().match(/^[\[(]?\s*(-?[\d.,]+)\s*(?:;|–|—|-|\s)\s*(-?[\d.,]+)\s*[\])]?$/);
      const a = m && textoNum(m[1], ";"), b = m && textoNum(m[2], ";");
      if (a !== null && b !== null && m) nums.push(a, b);
      else { const t = textoNum(c, sep); if (t !== null) nums.push(t); }
    }
    return nums;
  }
  $("pArchivo").addEventListener("click", () => pedirArchivo("pTablaEstado", libro => {
    const lineas = primeraHojaUtil(libro, filas => {
      const l = [];
      for (const f of filas) {
        if (/^total/i.test(String(f[0]).trim())) continue;
        const n = numerosFila(f, libro.sep);
        if (n.length >= 3 && Number(n[1]) > Number(n[0]) && Number(n[2]) >= 0) l.push(`${n[0]} ${n[1]} ${n[2]}`);
      }
      return l.length ? l : null;
    }) || [];
    const est = $("pTablaEstado");
    if (!lineas.length) { est.className = "estado error"; est.textContent = `No encontré filas con límite inferior, límite superior y frecuencia en ${libro.nombre}.`; return; }
    $("pTabla").value = lineas.join("\n");
    renderTema();
    const aviso = est.classList.contains("error") ? " " + est.textContent : ""; // conserva avisos de huecos o solapes
    est.textContent = `${lineas.length} intervalos leídos de ${libro.nombre}.${aviso}`;
  }));

  /* ----- Media ponderada: valores y pesos ----- */
  $("pPondArchivo").addEventListener("click", () => pedirArchivo("pPondEstado", libro => {
    // Se leen fila por fila para que un valor sin peso (celda vacía) no desplace los demás
    const par = primeraHojaUtil(libro, filas => {
      const cols = columnas(filas, libro.sep), j = cols.map((c, i) => c.numerica ? i : -1).filter(i => i >= 0);
      if (j.length < 2) return null;
      const v = [], w = []; let saltadas = 0;
      filas.forEach((f, i) => {
        const a = textoNum(f[j[0]] ?? "", libro.sep), b = textoNum(f[j[1]] ?? "", libro.sep);
        if (a !== null && b !== null) { v.push(a); w.push(b); }
        else if (i > 0 || a !== null || b !== null) saltadas++; // la primera fila sin números es el encabezado
      });
      return v.length ? { v, w, saltadas } : null;
    });
    const est = $("pPondEstado");
    if (!par) { est.className = "estado error"; est.textContent = `${libro.nombre} necesita dos columnas con números: valores y pesos.`; return; }
    $("pPondV").value = par.v.join(", ");
    $("pPondW").value = par.w.join(", ");
    renderPonderada();
    const saltadas = par.saltadas;
    est.className = saltadas ? "estado error" : "estado";
    est.textContent = `${par.v.length} pares leídos de ${libro.nombre}.${saltadas ? ` Se omitie${saltadas === 1 ? "ó 1 fila a la que" : `ron ${saltadas} filas a las que`} le${saltadas === 1 ? "" : "s"} faltaba el valor o el peso.` : ""}`;
  }));

  /* ----- Chi-cuadrado: tabla de contingencia ----- */
  // Datos sin agrupar (una fila por persona: Sexo, Fuma): se cuentan las combinaciones de las dos primeras columnas
  function tablaCruzada(filas, sep) {
    const cuerpo = filas.slice(1).filter(f => (f[0] ?? "") !== "" && (f[1] ?? "") !== "");
    if (filas[0].length < 2 || cuerpo.length < 2 || cuerpo.some(f => textoNum(f[0], sep) !== null && textoNum(f[1], sep) !== null)) return null;
    const fil = [...new Set(cuerpo.map(f => f[0]))], col = [...new Set(cuerpo.map(f => f[1]))];
    if (fil.length < 2 || col.length < 2) return null;
    const m = fil.map(a => col.map(b => cuerpo.filter(f => f[0] === a && f[1] === b).length));
    return { n: cuerpo.length, tabla: [[filas[0][0], ...col], ...fil.map((a, i) => [a, ...m[i].map(String)])] };
  }
  $("xArchivo").addEventListener("click", () => pedirArchivo("xEstado", libro => {
    const conNumeros = libro.hojas.some(h => h.filas.slice(1).some(f => f.slice(1).some(c => textoNum(c, libro.sep) !== null)));
    const cruzada = !conNumeros && tablaCruzada(libro.hojas[0].filas, libro.sep);
    if (cruzada) {
      $("xTabla").value = cruzada.tabla.map(f => f.map(c => String(c).replace(/,/g, " ")).join(", ")).join("\n");
      renderChi();
      $("xEstado").className = "estado";
      $("xEstado").textContent = `${libro.nombre} tiene una fila por persona: se contaron ${cruzada.n} respuestas para armar la tabla de contingencia.`;
      return;
    }
    let filas = (primeraHojaUtil(libro, fs => fs.length >= 3 && fs.slice(1).some(f => f.slice(1).some(c => textoNum(c, libro.sep) !== null)) ? fs : null) || libro.hojas[0].filas)
      .filter(f => !/^total/i.test(String(f[0]).trim()));
    const totalCol = filas[0].findIndex(c => /^total/i.test(String(c).trim()));
    if (totalCol > 0) filas = filas.map(f => f.filter((_, j) => j !== totalCol));
    filas = filas.map(f => { while (f.length && f[f.length - 1] === "") f.pop(); return f; });
    $("xTabla").value = filas.map((f, i) => f.map((c, j) => i > 0 && j > 0 ? (textoNum(c, libro.sep) ?? c) : String(c).replace(/,/g, " ")).join(", ")).join("\n");
    renderChi();
    $("xEstado").className = "estado"; $("xEstado").textContent = `Tabla leída de ${libro.nombre}.`;
  }));

  /* ----- Sesgo y ECM: nombre, E(θ̂), V(θ̂) ----- */
  $("sArchivo").addEventListener("click", () => pedirArchivo("sEstado", libro => {
    const lineas = primeraHojaUtil(libro, filas => {
      const l = [];
      for (const f of filas) {
        const nums = f.map(c => textoNum(c, libro.sep)).filter(t => t !== null);
        const nombre = f.find(c => c !== "" && textoNum(c, libro.sep) === null) || `Estimador ${l.length + 1}`;
        if (nums.length >= 2) l.push(`${nombre.replace(/[;,]/g, " ")}; ${nums[0]}; ${nums[1]}`);
      }
      return l.length ? l : null;
    }) || [];
    if (!lineas.length) { const est = $("sEstado"); est.className = "estado error"; est.textContent = `No encontré filas con nombre, valor esperado y varianza en ${libro.nombre}.`; return; }
    $("sEst").value = lineas.join("\n");
    renderSesgo();
  }));

  /* ================= U1 · Cuentas al revés ================= */
  const CASOS_REVES = {
    total: ["Parte", "Porcentaje (%)", 8, 20],
    parte: ["Total", "Porcentaje (%)", 36, 25],
    indice: ["Total (a + b)", "Índice de a respecto a b", 36, 25],
    razon: ["Total (a + b)", "Razón a/b", 50, 0.25]
  };
  function ajustarReves(conValores) {
    const c = CASOS_REVES[$("rCaso").value];
    $("rL1").textContent = c[0]; $("rL2").textContent = c[1];
    if (conValores) { $("r1").value = c[2]; $("r2").value = c[3]; }
  }
  function renderReves() {
    ajustarReves(false);
    const caso = $("rCaso").value, a = num("r1"), b = num("r2"), out = $("rRes");
    if (!Number.isFinite(a) || !Number.isFinite(b)) { out.innerHTML = "<p>Completa los dos valores.</p>"; return; }
    const entero = v => Math.abs(v - Math.round(v)) < 1e-9 ? "" : `<p class="nota">No da un número entero; en la práctica se redondea a ${fmt(Math.round(v), 0)}.</p>`;
    if (caso === "total") {
      if (!b) { out.innerHTML = "<p>El porcentaje no puede ser cero.</p>"; return; }
      const N0 = a * 100 / b;
      out.innerHTML = `<p class="grande">Total = <mark>${fmt(N0)}</mark></p>
        ${txb(`\\frac{\\text{parte}}{\\text{total}}\\cdot 100=p\\;\\Rightarrow\\;\\text{total}=\\frac{\\text{parte}\\cdot 100}{p}=\\frac{${N(a)}\\cdot 100}{${N(b)}}=${N(N0)}`)}
        <p>Si ${fmt(a)} representa el ${fmt(b)} %, el total es ${fmt(N0)}.</p>${entero(N0)}`;
    } else if (caso === "parte") {
      const p0 = a * b / 100;
      out.innerHTML = `<p class="grande">Parte = <mark>${fmt(p0)}</mark></p>
        ${txb(`\\text{parte}=\\frac{\\text{total}\\cdot p}{100}=\\frac{${N(a)}\\cdot ${N(b)}}{100}=${N(p0)}`)}${entero(p0)}`;
    } else {
      const r = caso === "indice" ? b / 100 : b;
      if (r <= -1) { out.innerHTML = "<p>La razón debe ser mayor que −1.</p>"; return; }
      const vb = a / (1 + r), va = a - vb;
      out.innerHTML = `<p class="grande">a = <mark>${fmt(va)}</mark> y b = <mark>${fmt(vb)}</mark></p>
        <ol class="pasos">
          ${caso === "indice" ? `<li>El índice es la razón por 100: ${tx(`\\frac{a}{b}\\cdot 100=${N(b)}\\;\\Rightarrow\\;\\frac{a}{b}=${N(r)}`)}</li>` : `<li>La razón es ${tx(`\\frac{a}{b}=${N(r)}`)}, es decir, ${tx(`a=${N(r)}\\,b`)}.</li>`}
          <li>Como ${tx(`a+b=${N(a)}`)}: ${tx(`${N(r)}\\,b+b=${N(a)}\\;\\Rightarrow\\;b=\\frac{${N(a)}}{1+${N(r)}}=${N(vb)}`)}</li>
          <li>${tx(`a=${N(a)}-${N(vb)}=${N(va)}`)}</li>
        </ol>${entero(va)}`;
    }
  }
  $("rCaso").addEventListener("change", () => { ajustarReves(true); renderReves(); });
  ["r1", "r2"].forEach(id => $(id).addEventListener("input", renderReves));

  /* ================= U1 · Muestreo estratificado y por conglomerados ================= */
  function leerEstratos(txt) {
    const filas = []; let ult = "";
    for (const l of txt.split(/\n+/).map(x => x.trim()).filter(Boolean)) {
      const p = /[;\t]/.test(l) ? l.split(/\s*[;\t]\s*/) : l.split(/\s*,\s*/);
      const N0 = Number(String(p[p.length - 1]).replace(/\s/g, ""));
      if (p.length < 2 || !Number.isFinite(N0) || N0 < 0 || /^total/i.test(p[0])) continue;
      if (p.length >= 3) { const e = p[0] || ult; ult = e; filas.push({ estrato: e, sub: p.slice(1, -1).join(" "), N: N0 }); }
      else filas.push({ estrato: p[0] || `Estrato ${filas.length + 1}`, sub: null, N: N0 });
    }
    return filas;
  }
  function renderMuestreo() {
    const out = $("mRes"), n = Math.round(num("mN")), filas = leerEstratos($("mTabla").value);
    if (!filas.length) { out.innerHTML = "<p>Escribe al menos un estrato con su cantidad.</p>"; return; }
    const Nt = filas.reduce((a, f) => a + f.N, 0);
    if (!(n >= 1) || n > Nt) { out.innerHTML = `<p>n debe estar entre 1 y N = ${Nt}.</p>`; return; }
    const con = filas.some(f => f.sub !== null), fr = n / Nt;
    const exact = filas.map(f => f.N * n / Nt), red = exact.map(Math.round);
    let final = red, ajuste = false;
    if (red.reduce((a, b) => a + b, 0) !== n) { // método del mayor residuo
      final = exact.map(Math.floor);
      const orden = exact.map((e, i) => [e - final[i], i]).sort((x, y) => y[0] - x[0]);
      const faltan = n - final.reduce((a, b) => a + b, 0); // se calcula una sola vez: dentro del for cambiaría en cada vuelta
      for (let j = 0; j < faltan; j++) final[orden[j % orden.length][1]]++;
      ajuste = true;
    }
    const grupos = [...new Set(filas.map(f => f.estrato))];
    out.innerHTML = `
      <p class="grande">Fracción de muestreo f = <mark>${fmt(fr)}</mark></p>
      ${txb(`f=\\frac{n}{N}=\\frac{${n}}{${Nt}}=${N(fr)}`)}
      <p>Cada ${con ? "subestrato" : "estrato"} aporta a la muestra en la misma proporción que tiene en la población: ${tx(`n_i=N_i\\cdot\\frac{n}{N}`)}.</p>
      <div class="tabla-scroll"><table class="calc"><thead><tr><th>Estrato</th>${con ? "<th>Subestrato</th>" : ""}<th>${txs("N_i")}</th><th>${txs("n_i=N_i\\cdot f")}</th><th>Cuota ${txs("n_i")}</th></tr></thead><tbody>
      ${filas.map((f, i) => `<tr><td>${esc(f.estrato)}</td>${con ? `<td>${esc(f.sub)}</td>` : ""}<td>${f.N}</td><td>${txs(`${f.N}\\cdot ${N(fr)}=${N(exact[i])}`)}</td><td><strong>${final[i]}</strong></td></tr>`).join("")}
      <tr class="total"><td>Total</td>${con ? "<td></td>" : ""}<td>${Nt}</td><td>${fmt(exact.reduce((a, b) => a + b, 0))}</td><td>${final.reduce((a, b) => a + b, 0)}</td></tr></tbody></table></div>
      ${con ? `<p>Por estrato: ${grupos.map(g => { const ix = filas.map((f, i) => f.estrato === g ? i : -1).filter(i => i >= 0); return `<strong>${esc(g)}</strong> ${ix.map(i => final[i]).join(" + ")} = ${ix.reduce((a, i) => a + final[i], 0)}`; }).join("; ")}.</p>` : ""}
      <p class="nota">${ajuste ? `Al redondear normalmente la suma no daba ${n}; se usó el método del mayor residuo: primero se toma la parte entera y las unidades que faltan van a los estratos con mayor parte decimal.` : `Cada cuota se redondea al entero más cercano y la suma da n = ${n}.`}</p>`;
  }
  ["mN", "mTabla"].forEach(id => $(id).addEventListener("input", renderMuestreo));
  botonesEjemplo("mEjemplos", [
    { nombre: "Ej. 7: establecimientos", n: 15, t: "Farmacias, 12\nRestaurantes, 8\nColegios, 36\nLibrerías, 4" },
    { nombre: "Ej. 8: conglomerados", n: 28, t: "Empleados, Públicos, 84\n, Privados, 62\nIndependientes, Comerciantes, 120\n, Productores, 41\n, Transportistas, 93" }
  ], ej => { $("mN").value = ej.n; $("mTabla").value = ej.t; renderMuestreo(); });

  /* ================= ¿Cuántos datos hay en un rango? ================= */
  // F(x) interpolada en la tabla: datos menores que x
  function acumuladaEn(T, x) {
    const f = T.filas;
    if (x <= f[0].li) return { F: 0, fuera: "abajo" };
    if (x >= f[f.length - 1].ls) return { F: T.n, fuera: "arriba" };
    const i = f.findIndex(r => x >= r.li && x < r.ls), r = f[i];
    return { F: r.Fant + (x - r.li) * r.f / r.t, i, r };
  }
  function pasoAcumulada(T, x, A) {
    if (A.fuera === "abajo") return `${tx(`F(${N(x)})=0`)} (está por debajo de la tabla)`;
    if (A.fuera === "arriba") return `${tx(`F(${N(x)})=n=${T.n}`)} (está por encima de la tabla)`;
    return `${N(x).replace(/\{,\}/g, ",")} está en la clase ${A.i + 1} [${fmt(A.r.li)} ; ${fmt(A.r.ls)}):${txb(`F(${N(x)})=F_{i-1}+\\frac{(x-L_i)\\,f_i}{t}=${A.r.Fant}+\\frac{(${N(x)}-${P(A.r.li)})\\cdot ${A.r.f}}{${N(A.r.t)}}=${N(A.F)}`)}`;
  }
  function renderConteo() {
    const tipo = $("kTipo").value, a = num("kA"), b = num("kB"), out = $("kRes");
    $("kBLabel").hidden = tipo !== "entre";
    if (!Number.isFinite(a) || (tipo === "entre" && !(b > a))) { out.innerHTML = `<p>${tipo === "entre" ? "Escribe a y un b mayor que a." : "Escribe el valor a."}</p>`; return; }
    const texto = { lt: `menos de ${fmt(a)}`, le: `${fmt(a)} o menos`, gt: `más de ${fmt(a)}`, ge: `${fmt(a)} o más`, eq: `exactamente ${fmt(a)}`, entre: `entre ${fmt(a)} y ${fmt(b)}` }[tipo];
    if (modoTabla() === "nc") {
      if (!D) { out.innerHTML = sinDatos(); return; }
      const prueba = { lt: v => v < a, le: v => v <= a, gt: v => v > a, ge: v => v >= a, eq: v => v === a, entre: v => v > a && v < b }[tipo];
      const si = D.ord.filter(prueba);
      out.innerHTML = `<p class="grande"><mark>${si.length}</mark> de ${D.n} datos (${pct(si.length / D.n * 100)}) son ${texto}.</p>
        <p class="nota">${si.length ? `Datos que cumplen: ${si.length <= 80 ? si.map(v => fmt(v)).join("; ") : si.slice(0, 80).map(v => fmt(v)).join("; ") + "…"}` : "Ningún dato cumple la condición."}</p>`;
      return;
    }
    const T = tablaClasificada();
    if (!T) { out.innerHTML = sinDatos("Escribe la tabla de frecuencias arriba."); return; }
    if (tipo === "eq") { out.innerHTML = `<p>En datos agrupados en intervalos no se puede saber cuántos valen exactamente ${fmt(a)}. Usa «a o menos» y «menos de», o la tabla de simple inspección.</p>`; return; }
    const A = acumuladaEn(T, a), B = tipo === "entre" ? acumuladaEn(T, b) : null;
    const res = tipo === "lt" || tipo === "le" ? A.F : tipo === "entre" ? B.F - A.F : T.n - A.F;
    const formula = tipo === "lt" || tipo === "le" ? `F(${N(a)})=${N(A.F)}` : tipo === "entre" ? `F(${N(b)})-F(${N(a)})=${N(B.F)}-${N(A.F)}=${N(res)}` : `n-F(${N(a)})=${T.n}-${N(A.F)}=${N(res)}`;
    out.innerHTML = `<p class="grande">≈ <mark>${fmt(Math.round(res), 0)}</mark> datos son ${texto} <span class="nota">(${fmt(res)}; ${pct(res / T.n * 100)})</span></p>
      <ol class="pasos">
        <li>${pasoAcumulada(T, a, A)}</li>
        ${B ? `<li>${pasoAcumulada(T, b, B)}</li>` : ""}
        <li>${tx(formula)}</li>
      </ol>
      <p class="nota">F(x) es la cantidad estimada de datos menores que x. En datos continuos, «menos de» y «a o menos» dan lo mismo.</p>`;
  }
  $("kTipo").addEventListener("change", renderConteo);
  ["kA", "kB"].forEach(id => $(id).addEventListener("input", renderConteo));

  /* ================= U1 · Dispersión con datos clasificados ================= */
  function renderDispersionC() {
    const out = $("dRes"), T = tablaClasificada();
    if (!T) { out.innerHTML = sinDatos("Escribe la tabla de frecuencias arriba."); $("dLimRes").innerHTML = ""; return; }
    const M = E.medidasAgrupadas(T), n = T.n, f = T.filas, xm = M.media;
    const filas = f.map(r => { const d = r.xi - xm; return { ...r, d, d2: d * d, fd2: r.f * d * d, fad: r.f * Math.abs(d) }; });
    const sc = filas.reduce((a, r) => a + r.fd2, 0), sabs = filas.reduce((a, r) => a + r.fad, 0);
    const varM = sc / (n - 1), varP = sc / n, s = Math.sqrt(varM), sp = Math.sqrt(varP), dm = sabs / n, cv = s / Math.abs(xm) * 100;
    const R = f[f.length - 1].ls - f[0].li, q1 = M.q1.valor, q3 = M.q3.valor;
    const cvTxt = cv < 10 ? "baja (datos homogéneos)" : cv <= 30 ? "moderada" : "alta (datos heterogéneos)";
    out.innerHTML = `
      <div class="destacados">
        <div class="dato"><div class="v">${fmt(R)}</div><div class="n">Rango R</div></div>
        <div class="dato"><div class="v">${fmt(varM)}</div><div class="n">Varianza s²</div></div>
        <div class="dato"><div class="v"><mark>${fmt(s)}</mark></div><div class="n">Desviación estándar s</div></div>
        <div class="dato"><div class="v">${pct(cv)}</div><div class="n">Coef. de variación</div></div>
      </div>
      <div class="medidas">
        <div class="medida"><h4>Media</h4>${txb(`\\bar{x}=\\frac{\\sum x_i f_i}{n}=\\frac{${N(M.sxf)}}{${n}}=${N(xm)}`)}<p>Se usa la marca de clase xᵢ como representante de cada intervalo.</p></div>
        <div class="medida"><h4>Rango</h4>${txb(`R=L_{s,\\text{última}}-L_{i,\\text{primera}}=${N(f[f.length - 1].ls)}-${P(f[0].li)}=${N(R)}`)}</div>
        <div class="medida"><h4>Varianza</h4>${txb(`s^2=\\frac{\\sum f_i(x_i-\\bar{x})^2}{n-1}=\\frac{${N(sc)}}{${n - 1}}=${N(varM)}`)}${txb(`\\sigma^2=\\frac{\\sum f_i(x_i-\\mu)^2}{N}=\\frac{${N(sc)}}{${n}}=${N(varP)}`)}</div>
        <div class="medida"><h4>Desviación estándar</h4>${txb(`s=\\sqrt{${N(varM)}}=${N(s)}`)}${txb(`\\sigma=\\sqrt{${N(varP)}}=${N(sp)}`)}</div>
        <div class="medida"><h4>Rango intercuartil</h4>${txb(`RIC=Q_3-Q_1=${N(q3)}-${P(q1)}=${N(q3 - q1)}`)}<p>Cuartiles con ${tx(`L_i+\\frac{(\\frac{kn}{4}-F_{i-1})\\,t}{f_i}`)}.</p></div>
        <div class="medida"><h4>Desviación media</h4>${txb(`DM=\\frac{\\sum f_i|x_i-\\bar{x}|}{n}=\\frac{${N(sabs)}}{${n}}=${N(dm)}`)}</div>
        <div class="medida"><h4>Coeficiente de variación</h4>${txb(`CV=\\frac{s}{\\bar{x}}\\cdot 100\\,\\%=\\frac{${N(s)}}{${N(xm)}}\\cdot 100\\,\\%=${N(cv, 2)}\\,\\%`)}<p>Variabilidad ${cvTxt}.</p></div>
      </div>
      <h4>Tabla de desviaciones (x̄ = ${fmt(xm)})</h4>
      <div class="tabla-scroll"><table class="calc"><thead><tr><th>Iᵢ</th><th>${txs("x_i")}</th><th>${txs("f_i")}</th><th>${txs("x_i-\\bar{x}")}</th><th>${txs("(x_i-\\bar{x})^2")}</th><th>${txs("f_i(x_i-\\bar{x})^2")}</th><th>${txs("f_i|x_i-\\bar{x}|")}</th></tr></thead><tbody>
      ${filas.map(r => `<tr><td>[${fmtF(r.li, T.dec)} ; ${fmtF(r.ls, T.dec)})</td><td>${fmt(r.xi)}</td><td>${r.f}</td><td>${txs(`${N(r.xi)}-${P(xm)}=${N(r.d)}`)}</td><td>${txs(`${P(r.d)}^2=${N(r.d2)}`)}</td><td>${txs(`${r.f}\\cdot ${N(r.d2)}=${N(r.fd2)}`)}</td><td>${txs(`${r.f}\\cdot ${N(Math.abs(r.d))}=${N(r.fad)}`)}</td></tr>`).join("")}
      <tr class="total"><td>Total</td><td></td><td>${n}</td><td></td><td></td><td>${fmt(sc)}</td><td>${fmt(sabs)}</td></tr></tbody></table></div>`;
    renderLimite();
  }

  /* ================= Formulario por tema ================= */
  const FORMULARIO = [
    ["Conceptos y medidas cualitativas", "u1-conceptos", [
      ["Razón", "\\frac{a}{b}"], ["Índice", "\\frac{a}{b}\\cdot 100"], ["Proporción", "\\frac{a}{a+b}"], ["Porcentaje", "\\frac{a}{a+b}\\cdot 100"],
      ["Incremento", "\\frac{H-h}{h}\\cdot 100"], ["Decremento", "\\frac{H-h}{H}\\cdot 100"], ["Porcentaje de error", "\\frac{|A-B|}{A}\\cdot 100"],
      ["Tasa", "\\frac{\\text{ocurrencias}}{\\text{población}}\\cdot 10^n"], ["Muestreo proporcional", "n_i=N_i\\cdot\\frac{n}{N}"]]],
    ["Organización de datos", "u1-organizacion", [
      ["Sturges", "k=1+3{,}3\\log n"], ["Máximo entero", "k=\\lfloor 10\\log n\\rfloor"], ["Longitud de alcance", "l_a=D-d+c"],
      ["Tamaño de clase", "t=\\frac{l_a}{k}\\;(\\text{hacia arriba})"], ["Marca de clase", "x_i=\\frac{L_i+L_s}{2}"],
      ["Frecuencia relativa", "h_i=\\frac{f_i}{n}"], ["Porcentaje", "p_i=h_i\\cdot 100"], ["Acumulada", "F_i=F_{i-1}+f_i"], ["Relativa acumulada", "H_i=\\frac{F_i}{n}"],
      ["Ojiva «menor que»", "(L_s,\\;F_i)\\text{, desde }(L_1,\\;0)"], ["Ojiva «mayor que»", "(L_i,\\;n-F_{i-1})\\text{, hasta }(L_{s,k},\\;0)"]]],
    ["Medidas de posición", "u1-posicion", [
      ["Media (no clasificados)", "\\bar{x}=\\frac{\\sum x_i}{n}"], ["Media (clasificados)", "\\bar{x}=\\frac{\\sum x_i f_i}{n}"], ["Media geométrica", "\\bar{x}_g=\\sqrt[n]{x_1x_2\\cdots x_n}"],
      ["Media armónica", "\\bar{x}_h=\\frac{n}{\\sum \\frac{1}{x_i}}"], ["Media ponderada", "\\bar{x}_p=\\frac{\\sum w_i x_i}{\\sum w_i}"],
      ["Cuantil (no clasificados)", "\\text{posición}=\\frac{k(n+1)}{q}"], ["Cuantil (clasificados)", "L_i+\\frac{\\left(\\frac{kn}{q}-F_{i-1}\\right)t}{f_i}"],
      ["Moda (clasificados)", "m_o=L_i+t\\cdot\\frac{d_1}{d_1+d_2}"], ["Datos menores que x", "F(x)=F_{i-1}+\\frac{(x-L_i)\\,f_i}{t}"]]],
    ["Medidas de dispersión", "u1-dispersion", [
      ["Rango", "R=x_{\\text{máx}}-x_{\\text{mín}}"], ["Varianza muestral", "s^2=\\frac{\\sum (x_i-\\bar{x})^2}{n-1}"], ["Varianza poblacional", "\\sigma^2=\\frac{\\sum (x_i-\\mu)^2}{N}"],
      ["Varianza (clasificados)", "s^2=\\frac{\\sum f_i(x_i-\\bar{x})^2}{n-1}"], ["Desviación estándar", "s=\\sqrt{s^2}"],
      ["Rango intercuartil", "RIC=Q_3-Q_1"], ["Desviación media", "DM=\\frac{\\sum |x_i-\\bar{x}|}{n}"], ["Coeficiente de variación", "CV=\\frac{s}{\\bar{x}}\\cdot 100\\,\\%"]]],
    ["Estimación e intervalos de confianza", "u4-intervalos", [
      ["Error estándar (media)", "EE=\\frac{\\sigma}{\\sqrt{n}}"], ["Error estándar (proporción)", "EE=\\sqrt{\\frac{\\hat{p}\\hat{q}}{n}}"], ["Intervalo Z", "\\bar{x}\\pm z_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}}"],
      ["Intervalo t", "\\bar{x}\\pm t_{\\alpha/2,\\,n-1}\\frac{s}{\\sqrt{n}}"], ["Intervalo de proporción", "\\hat{p}\\pm z_{\\alpha/2}\\sqrt{\\frac{\\hat{p}\\hat{q}}{n}}"],
      ["Tamaño de muestra (media)", "n=\\left(\\frac{z_{\\alpha/2}\\,\\sigma}{E}\\right)^2"], ["Tamaño de muestra (proporción)", "n=\\frac{z_{\\alpha/2}^2\\,\\hat{p}\\hat{q}}{E^2}"],
      ["Sesgo", "\\text{Sesgo}=E(\\hat{\\theta})-\\theta"], ["Error cuadrático medio", "ECM=V(\\hat{\\theta})+\\text{Sesgo}^2"]]],
    ["Pruebas de hipótesis", "u4-hipotesis", [
      ["Z para la media", "z=\\frac{\\bar{x}-\\mu_0}{\\sigma/\\sqrt{n}}"], ["t para la media", "t=\\frac{\\bar{x}-\\mu_0}{s/\\sqrt{n}},\\quad gl=n-1"],
      ["Z para la proporción", "z=\\frac{\\hat{p}-p_0}{\\sqrt{p_0q_0/n}}"], ["Decisión", "\\text{valor } p<\\alpha\\;\\Rightarrow\\;\\text{se rechaza }H_0"]]],
    ["Chi-cuadrado de independencia", "u4-chi", [
      ["Frecuencia esperada", "E=\\frac{\\text{total fila}\\cdot\\text{total columna}}{N}"], ["Estadístico", "\\chi^2=\\sum\\frac{(O-E)^2}{E}"], ["Grados de libertad", "gl=(f-1)(c-1)"]]]
  ];
  let formularioListo = false;
  function renderFormulario() {
    if (formularioListo) return;
    $("fRes").innerHTML = FORMULARIO.map(([titulo, id, items]) => `
      <section class="hoja">
        <h3><a href="#${id}">${titulo}</a></h3>
        <dl class="formulas">${items.map(([nom, l]) => `<dt>${nom}</dt><dd>${tx(l)}</dd>`).join("")}</dl>
      </section>`).join("");
    formularioListo = true;
  }

  /* ================= Imprimir o guardar PDF ================= */
  let detallesCerrados = [];
  window.addEventListener("beforeprint", () => {
    detallesCerrados = [...document.querySelectorAll("details:not([open])")];
    detallesCerrados.forEach(d => d.open = true);
    document.title = `${$(temaActual).querySelector("h2").textContent} · Calculadora Estadística`;
  });
  window.addEventListener("afterprint", () => { detallesCerrados.forEach(d => d.open = false); document.title = "Calculadora Estadística"; });
  $("btnImprimir").addEventListener("click", () => window.print());

  /* ================= Modo oscuro ================= */
  const raiz = document.documentElement;
  function pintarBotonTema() {
    const oscuro = raiz.dataset.tema === "oscuro" || (!raiz.dataset.tema && matchMedia("(prefers-color-scheme: dark)").matches);
    $("btnTema").textContent = oscuro ? "Modo claro" : "Modo oscuro";
    $("btnTema").setAttribute("aria-pressed", String(oscuro));
    return oscuro;
  }
  $("btnTema").addEventListener("click", () => {
    const nuevo = pintarBotonTema() ? "claro" : "oscuro";
    raiz.classList.add("cambiando-tema");
    raiz.dataset.tema = nuevo;
    try { localStorage.setItem("calc-tema", nuevo); } catch (e) { /* sin almacenamiento */ }
    pintarBotonTema();
    setTimeout(() => raiz.classList.remove("cambiando-tema"), 400);
  });
  pintarBotonTema();

  /* ================= Guardado automático ================= */
  const CLAVE = "calc-estadistica-v1";
  const campos = () => [...document.querySelectorAll("main input[id], main textarea[id], main select[id], main input[type=radio]")].filter(e => e.type !== "file");
  function guardar() {
    const datos = {};
    for (const e of campos()) {
      if (e.type === "radio") { if (e.checked) datos["radio:" + e.name] = e.value; }
      else datos[e.id] = e.type === "checkbox" ? e.checked : e.value;
    }
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* lleno o bloqueado */ }
  }
  let reloj = null;
  const guardarPronto = () => { clearTimeout(reloj); reloj = setTimeout(guardar, 400); };
  ["input", "change", "click"].forEach(ev => document.addEventListener(ev, guardarPronto));
  function restaurar() {
    let datos;
    try { datos = JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (e) { datos = null; }
    if (!datos) return false;
    for (const e of campos()) {
      if (e.type === "radio") {
        // Solo se restaura si el valor guardado existe todavía; si no, el grupo quedaría sin ninguna opción marcada
        const v = datos["radio:" + e.name];
        if (v !== undefined && document.querySelector(`input[name="${e.name}"][value="${v}"]`)) e.checked = v === e.value;
      }
      else if (e.id in datos) { if (e.type === "checkbox") e.checked = !!datos[e.id]; else e.value = datos[e.id]; }
    }
    return true;
  }
  $("btnOlvidar").addEventListener("click", () => {
    if (!confirm("¿Borrar todo lo que se guardó en este navegador y volver a los ejemplos?")) return;
    try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ }
    ["input", "change", "click"].forEach(ev => document.removeEventListener(ev, guardarPronto));
    location.reload();
  });

  $("mArchivo").addEventListener("click", () => pedirArchivo("mEstado", libro => {
    const lineas = primeraHojaUtil(libro, filas => {
      const l = filas.filter(f => !/^total/i.test(String(f[0]).trim()))
        .map(f => { while (f.length && f[f.length - 1] === "") f.pop(); return f; })
        .filter(f => f.length >= 2 && textoNum(f[f.length - 1], libro.sep) !== null)
        .map(f => [...f.slice(0, -1).map(c => String(c).replace(/[,;]/g, " ")), textoNum(f[f.length - 1], libro.sep)].join(", "));
      return l.length ? l : null;
    });
    if (!lineas) { $("mEstado").className = "estado error"; $("mEstado").textContent = `No encontré filas con un nombre y una cantidad en ${libro.nombre}.`; return; }
    $("mTabla").value = lineas.join("\n"); renderMuestreo();
    $("mEstado").className = "estado"; $("mEstado").textContent = `${lineas.length} filas leídas de ${libro.nombre}.`;
  }));

  // Inicio
  $("datos").value = EJEMPLOS_DATOS["u1-dispersion"][0][1];
  restaurar();
  sincronizarModo(modoTabla());
  ajustarReves(false);
  renderConceptos();
  renderReves();
  renderMuestreo();
  renderPonderada();
  renderSesgo();
  irA(location.hash.slice(1) || "u1-conceptos");
})();
