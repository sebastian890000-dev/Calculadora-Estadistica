/* Interfaz de la calculadora: navegación por temas y render de cada tema. */
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (v, d = 4) => {
    if (v === null || v === undefined || Number.isNaN(v)) return "—";
    if (!Number.isFinite(v)) return v > 0 ? "∞" : "−∞";
    return Number(v.toFixed(d)).toLocaleString("es", { maximumFractionDigits: d }).replace("-", "−");
  };
  const pct = v => fmt(v, 2) + " %";
  const num = id => { const v = $(id).value.trim().replace(",", "."); return v === "" ? NaN : Number(v); };
  const sub = s => String(s).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);

  /* ---------- Fórmulas en LaTeX (KaTeX). Sin internet se muestran en texto plano. ---------- */
  const N = (v, d = 4) => fmt(v, d).replace(/−/g, "-").replace(/,/g, "{,}");
  const P = (v, d = 4) => v < 0 ? `(${N(v, d)})` : N(v, d); // número entre paréntesis si es negativo
  const texSim = s => s.replace(/[₀-₉]+/, m => "_{" + [...m].map(ch => "₀₁₂₃₄₅₆₇₈₉".indexOf(ch)).join("") + "}");
  function texPlano(l) {
    let s = l.replace(/\{,\}/g, ",");
    for (let i = 0; i < 6; i++) s = s
      .replace(/\\sqrt\[([^\]]*)\]\{([^{}]*)\}/g, "$1√($2)")
      .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)");
    const griegas = { mu: "μ", sigma: "σ", alpha: "α", chi: "χ", sum: "Σ", cdot: "·", pm: "±", cdots: "…", Rightarrow: "⇒", approx: "≈", prod: "Π", lfloor: "⌊", rfloor: "⌋" };
    return s.replace(/\\bar\{x\}/g, "x̄").replace(/\\hat\{p\}/g, "p̂").replace(/\\text\{([^}]*)\}/g, "$1")
      .replace(/\\(left|right)/g, "").replace(/\\([a-zA-Z]+)/g, (m, g) => griegas[g] ?? "").replace(/\\[,;%]/g, m => m === "\\%" ? "%" : " ")
      .replace(/[{}]/g, "");
  }
  function tx(latex, display = false) {
    if (window.katex) { try { return katex.renderToString(display ? latex : "\\displaystyle " + latex, { displayMode: display, throwOnError: false }); } catch (e) { /* texto plano */ } }
    return `<span class="formula">${esc(texPlano(latex))}</span>`;
  }
  const txb = latex => `<div class="f">${tx(latex, true)}</div>`;

  /* ================= Datos compartidos ================= */
  let D = null, VALORES = [], TEXTO = "";

  function leerDatos() {
    const txt = $("datos").value.trim();
    if (!txt) return { valores: [], malos: [] };
    const coma = $("comaDecimal").checked;
    const tokens = coma ? txt.split(/[\s;]+/) : txt.split(/[\s,;]+/);
    const valores = [], malos = [];
    for (let tk of tokens) {
      if (!tk) continue;
      if (coma) tk = tk.replace(",", ".");
      const v = Number(tk);
      if (Number.isFinite(v)) valores.push(v); else malos.push(tk);
    }
    return { valores, malos };
  }

  function actualizarDatos() {
    TEXTO = $("datos").value;
    const { valores, malos } = leerDatos(), est = $("estadoDatos");
    VALORES = valores;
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
    const art = $(id), caja = $("cajaDatos");
    if (art.hasAttribute("data-usa-datos")) {
      const slot = art.querySelector(".slot-datos");
      if (id === "u1-posicion" && modoPosicion() === "c") { caja.hidden = true; }
      else { slot.appendChild(caja); caja.hidden = false; }
    } else caja.hidden = true;
    pintarEjemplosDatos();
    actualizarDatos();
  }
  window.addEventListener("hashchange", () => irA(location.hash.slice(1)));

  function renderTema() {
    ({
      "u1-conceptos": renderConceptos, "u1-organizacion": renderOrganizacion, "u1-posicion": renderPosicion,
      "u1-dispersion": renderDispersion, "u4-intervalos": renderIntervalo, "u4-hipotesis": renderHipotesis, "u4-chi": renderChi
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
    const barras = filas.map((r, i) => `<rect x="${pl + i * bw}" y="${Y(r.f)}" width="${bw}" height="${H - pb - Y(r.f)}" fill="var(--tinta)" fill-opacity=".85" stroke="var(--hoja)" stroke-width="1.5"><title>[${fmt(r.li, dec)} ; ${fmt(r.ls, dec)}): ${r.f}</title></rect>`).join("");
    const poli = filas.map((r, i) => `${pl + i * bw + bw / 2},${Y(r.f)}`).join(" ");
    const etq = filas.map((r, i) => `<text x="${pl + i * bw}" y="${H - pb + 16}" text-anchor="middle">${fmt(r.li, dec)}</text>`).join("") + `<text x="${W - pr}" y="${H - pb + 16}" text-anchor="end">${fmt(filas[k - 1].ls, dec)}</text>`;
    return `<figure class="grafico"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Histograma con polígono de frecuencias">
      <g font-size="12" fill="var(--suave)">${ejesY(maxF, Y, pl, W, pr)}${etq}<text x="${(W + pl) / 2}" y="${H - 4}" text-anchor="middle">Límites de clase</text></g>
      ${barras}<polyline points="${poli}" fill="none" stroke="var(--resaltador)" stroke-width="3"/>
      ${filas.map((r, i) => `<circle cx="${pl + i * bw + bw / 2}" cy="${Y(r.f)}" r="3.5" fill="var(--resaltador)" stroke="var(--tinta)"/>`).join("")}
      <line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" stroke="var(--grafito)"/></svg>
      <figcaption>Histograma de frecuencias absolutas con su polígono de frecuencias.</figcaption></figure>`;
  }
  function columnasSVG(etiquetas, valores, titulo, bastones) {
    const W = 640, H = 270, pl = 40, pr = 12, pt = 10, pb = 44, k = etiquetas.length;
    const maxF = Math.max(...valores, 1), bw = (W - pl - pr) / k, Y = f => pt + (H - pt - pb) * (1 - f / maxF);
    const marcas = valores.map((v, i) => {
      const cx = pl + i * bw + bw / 2;
      return bastones
        ? `<line x1="${cx}" x2="${cx}" y1="${H - pb}" y2="${Y(v)}" stroke="var(--tinta)" stroke-width="4"/><circle cx="${cx}" cy="${Y(v)}" r="6" fill="var(--resaltador)" stroke="var(--tinta)" stroke-width="2"><title>${esc(etiquetas[i])}: ${v}</title></circle>`
        : `<rect x="${pl + i * bw + bw * 0.18}" y="${Y(v)}" width="${bw * 0.64}" height="${H - pb - Y(v)}" fill="var(--tinta)" rx="2"><title>${esc(etiquetas[i])}: ${v}</title></rect><text x="${cx}" y="${Y(v) - 6}" text-anchor="middle" font-size="12" fill="var(--tinta)" font-weight="700">${v}</text>`;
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
    $("cRes1").innerHTML = Number.isFinite(a) && Number.isFinite(b) && b !== 0 && a + b !== 0 ? `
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
    } else $("cRes2").innerHTML = "<p>Escribe dos valores distintos y diferentes de cero.</p>";

    const A = num("cExacto"), B = num("cAprox");
    $("cRes3").innerHTML = Number.isFinite(A) && Number.isFinite(B) && A !== 0 ? `
      <p class="grande"><mark>${pct(Math.abs(A - B) / Math.abs(A) * 100)}</mark></p>
      ${txb(`\\frac{|A-B|}{A}\\cdot 100=\\frac{|${N(A)}-${P(B)}|}{${N(A)}}\\cdot 100`)}` : "<p>El valor exacto A no puede ser cero.</p>";

    const o = num("cOcu"), p = num("cPob"), n = num("cPot");
    if (Number.isFinite(o) && p > 0 && n >= 0) {
      const tasa = o / p * 10 ** n;
      $("cRes4").innerHTML = `<p class="grande"><mark>${fmt(tasa, 3)}</mark> por cada ${(10 ** n).toLocaleString("es")} habitantes</p>
        ${txb(`\\text{Tasa}=\\frac{\\text{N.º de ocurrencias}}{\\text{N.º de población}}\\cdot 10^{n}=\\frac{${N(o)}}{${N(p)}}\\cdot 10^{${n}}=${N(tasa, 3)}`)}`;
    } else $("cRes4").innerHTML = "<p>Escribe las ocurrencias, una población mayor que cero y una potencia n.</p>";
  }
  ["cA", "cB", "cNomA", "cNomB", "cIni", "cFin", "cExacto", "cAprox", "cOcu", "cPob", "cPot"].forEach(id => $(id).addEventListener("input", renderConceptos));

  /* ================= U1 · Organización ================= */
  function tablaCuantitativa(filas, dec, conIntervalo) {
    const d = Math.max(dec, 0);
    return `<div class="tabla-scroll"><table>
      <thead><tr>${conIntervalo ? "<th>Intervalo Iᵢ</th><th>Marca xᵢ</th>" : "<th>xᵢ</th>"}<th>fᵢ</th><th>hᵢ</th><th>pᵢ %</th><th>Fᵢ</th><th>Hᵢ</th><th>Pᵢ %</th></tr></thead>
      <tbody>${filas.map(r => `<tr>${conIntervalo ? `<td>[${fmt(r.li, d)} ; ${fmt(r.ls, d)})</td><td>${fmt(r.xi, d + 1)}</td>` : `<td>${fmt(r.xi, d)}</td>`}<td>${r.f}</td><td>${fmt(r.h)}</td><td>${fmt(r.p, 2)}</td><td>${r.F}</td><td>${fmt(r.H)}</td><td>${fmt(r.P, 2)}</td></tr>`).join("")}
      <tr class="total"><td>Total</td>${conIntervalo ? "<td></td>" : ""}<td>${filas.at(-1).F}</td><td>1</td><td>100</td><td></td><td></td><td></td></tr></tbody></table></div>`;
  }

  function leerCategorias(txt) {
    const cuenta = new Map(), lineas = txt.split(/\n+/).map(l => l.trim()).filter(Boolean);
    const conConteo = lineas.length && lineas.every(l => /^(.+?)\s*[:;\t=]\s*(\d+)$/.test(l));
    if (conConteo) for (const l of lineas) { const [, c, f] = l.match(/^(.+?)\s*[:;\t=]\s*(\d+)$/); cuenta.set(c, (cuenta.get(c) || 0) + Number(f)); }
    else for (const c of txt.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean)) cuenta.set(c, (cuenta.get(c) || 0) + 1);
    return [...cuenta];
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
        ${columnasSVG(cats.map(c => c[0]), cats.map(c => c[1]), "Diagrama de columnas simple (frecuencias absolutas)")}`;
      return;
    }
    if (VALORES.length < 2) { out.innerHTML = sinDatos(); return; }
    const n = VALORES.length;
    if (tec === "inspeccion") {
      const filas = E.inspeccion(VALORES), dec = E.decimales(VALORES);
      out.innerHTML = `<h3>Técnica de simple inspección: ${filas.length} valores distintos</h3>
        ${filas.length >= 10 ? `<p class="estado error">Hay ${filas.length} valores distintos. Esta técnica es para menos de 10; usa Sturges o máximo entero.</p>` : ""}
        ${tablaCuantitativa(filas, dec, false)}
        ${columnasSVG(filas.map(r => fmt(r.xi, dec)), filas.map(r => r.f), "Diagrama de bastones", true)}`;
      return;
    }
    const kArb = Math.max(1, Math.round(num("oK")) || 5);
    const A = E.agrupar(VALORES, tec, kArb), d = A.dec;
    const avisos = [];
    if (n <= 14) avisos.push("Esta técnica requiere más de 14 datos.");
    if (tec === "maximo" && (n < 30 || n > 300)) avisos.push("La técnica del máximo entero se aplica con 30 a 300 datos.");
    if (tec === "sturges" && n >= 17000) avisos.push("Sturges se aplica con menos de 17 000 datos.");
    const nombre = { sturges: "Técnica de Sturges", maximo: "Técnica del máximo entero", arbitraria: "Técnica de distribución arbitraria" }[tec];
    out.innerHTML = `<h3>${nombre}</h3>
      ${avisos.map(a => `<p class="estado error">${a}</p>`).join("")}
      <ol class="pasos">
        <li><strong>Número de datos:</strong> n = ${n}</li>
        <li><strong>Alcance:</strong> ${tx(`a=[d\\,;\\,D]=[${N(A.d, d)}\\,;\\,${N(A.D, d)}]`)}</li>
        <li><strong>Longitud de alcance:</strong> ${tx(`l_a=D-d+c=${N(A.D, d)}-${P(A.d, d)}+${N(A.c, d)}=${N(A.la, d)}`)} <span class="nota">(c = ${fmt(A.c, d)} porque los datos tienen ${d === 0 ? "valores enteros" : d + " decimal" + (d > 1 ? "es" : "")})</span></li>
        <li><strong>Número de clases:</strong> ${tec === "sturges" ? tx(`k=1+3{,}3\\log(${n})=${N(A.kCruda, 3)}\\approx ${A.k}`)
          : tec === "maximo" ? tx(`k=\\lfloor 10\\log(${n})\\rfloor=\\lfloor ${N(A.kCruda, 3)}\\rfloor=${A.k}`)
          : `${tx(`k=${A.k}`)} <span class="nota">(elegido por el investigador)</span>`}</li>
        <li><strong>Tamaño de clase:</strong> ${tx(`t=\\frac{l_a}{k}=\\frac{${N(A.la, d)}}{${A.k}}=${N(A.tCruda, 4)}\\;\\Rightarrow\\;t=${N(A.t, d)}`)} <span class="nota">(redondeado hacia arriba a la precisión de los datos)</span></li>
        <li><strong>Configuración de la tabla:</strong></li>
      </ol>
      ${tablaCuantitativa(A.filas, d, true)}
      ${histogramaSVG(A.filas, d)}`;
  }
  $("oTecnica").addEventListener("change", actualizarDatos);
  $("oK").addEventListener("input", renderOrganizacion);

  /* ================= U1 · Posición ================= */
  const modoPosicion = () => document.querySelector('input[name="pModo"]:checked').value;
  document.querySelectorAll('input[name="pModo"]').forEach(r => r.addEventListener("change", () => {
    $("pTablaBox").hidden = modoPosicion() !== "c";
    irA("u1-posicion");
  }));

  function leerTabla() {
    const filas = [], errores = [];
    $("pTabla").value.split(/\n+/).map(l => l.trim()).filter(Boolean).forEach((l, i) => {
      const p = l.replace(/[\[\]();]/g, " ").split(/[\s,]+/).filter(Boolean).map(Number);
      if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite) && p[1] > p[0] && p[2] >= 0) filas.push({ li: p[0], ls: p[1], f: p[2] });
      else errores.push(i + 1);
    });
    return { filas, errores };
  }

  function tablaClasificada() {
    const { filas, errores } = leerTabla(), est = $("pTablaEstado");
    est.className = errores.length ? "estado error" : "estado";
    est.textContent = errores.length ? `Revisa la fila ${errores.join(", ")}: debe tener límite inferior, límite superior mayor y frecuencia.` : "";
    if (!filas.length || filas.reduce((a, r) => a + r.f, 0) === 0) return null;
    return E.completarTabla(filas);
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
    if (modoPosicion() === "nc") {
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
        </ol>`;
    } else {
      const T = tablaClasificada();
      if (!T) { out.innerHTML = sinDatos("Escribe la tabla de frecuencias arriba."); renderCuantil(); return; }
      const M = E.medidasAgrupadas(T), n = T.n;
      out.innerHTML = `<h3>Datos clasificados (n = ${n})</h3>
        <div class="tabla-scroll"><table><thead><tr><th>Iᵢ</th><th>xᵢ</th><th>fᵢ</th><th>Fᵢ</th><th>xᵢ·fᵢ</th></tr></thead><tbody>
        ${T.filas.map((r, i) => `<tr class="${i === M.mediana.i || i === M.moda.i ? "marcada" : ""}"><td>[${fmt(r.li)} ; ${fmt(r.ls)})</td><td>${fmt(r.xi)}</td><td>${r.f}</td><td>${r.F}</td><td>${fmt(r.xi * r.f)}</td></tr>`).join("")}
        <tr class="total"><td>Total</td><td></td><td>${n}</td><td></td><td>${fmt(M.sxf)}</td></tr></tbody></table></div>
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
          <li><strong>Q₃</strong>: ${pasoCuantilC(M.q3, "Q₃", 3, 4, n)}</li>
        </ol>`;
    }
    renderCuantil();
    renderPonderada();
  }

  function renderCuantil() {
    const q = Number($("pCuantil").value), k = Math.round(num("pK")), out = $("pCuantilRes");
    $("pK").max = q - 1;
    const simbolo = { 4: "Q", 10: "D", 100: "P" }[q] + sub(k);
    if (!(k >= 1 && k < q)) { out.innerHTML = `<p>k debe estar entre 1 y ${q - 1}.</p>`; return; }
    if (modoPosicion() === "nc") {
      if (!D) { out.innerHTML = ""; return; }
      const c = E.cuantilNC(D.ord, k, q);
      out.innerHTML = `<p class="grande">${simbolo} = <mark>${fmt(c.valor)}</mark></p><p>${pasoCuantilNC(c, simbolo, k, q, D.n)}</p>
        <p class="nota">El ${fmt(k * 100 / q, 2)} % de los datos es menor o igual que ${fmt(c.valor)}.</p>`;
    } else {
      const T = tablaClasificada(); if (!T) { out.innerHTML = ""; return; }
      const c = E.cuantilAgrupado(T, k, q);
      out.innerHTML = `<p class="grande">${simbolo} = <mark>${fmt(c.valor)}</mark></p><p>${pasoCuantilC(c, simbolo, k, q, T.n)}</p>
        <p class="nota">El ${fmt(k * 100 / q, 2)} % de los datos es menor que ${fmt(c.valor)}.</p>`;
    }
  }
  $("pCuantil").addEventListener("change", renderCuantil);
  $("pK").addEventListener("input", renderCuantil);
  $("pTabla").addEventListener("input", renderPosicion);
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
      <div class="tabla-scroll"><table><thead><tr><th>xᵢ</th><th>xᵢ − x̄</th><th>(xᵢ − x̄)²</th><th>|xᵢ − x̄|</th></tr></thead><tbody>
      ${filasDev.map(r => `<tr><td>${fmt(r[0])}</td><td>${fmt(r[1])}</td><td>${fmt(r[2])}</td><td>${fmt(r[3])}</td></tr>`).join("")}
      <tr class="total"><td>Σ = ${fmt(D.suma)}</td><td>${fmt(0)}</td><td>${fmt(D.sc)}</td><td>${fmt(D.sabs)}</td></tr></tbody></table></div>
      <p class="nota">Cuartiles con la posición k(n+1)/4 e interpolación lineal, como en el Tema 1, parte 3.</p>`;
    renderLimite();
  }
  function renderLimite() {
    const L = num("dLimite"), out = $("dLimRes");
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
      ${rechazo}<path d="${camino}" fill="none" stroke="var(--tinta)" stroke-width="2"/>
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
  function renderIntervalo() {
    ajustarIntervalo();
    const tp = $("iTipo").value, nivel = Number($("iNivel").value), a = 1 - nivel / 100, out = $("iRes");
    if (tp === "p") {
      const n = num("iPn"), x = num("iPx");
      if (!(n >= 1) || !(x >= 0) || x > n) { out.innerHTML = "<p>Los éxitos x deben estar entre 0 y n.</p>"; return; }
      const ph = x / n, z = E.normInv(1 - a / 2), ee = Math.sqrt(ph * (1 - ph) / n), Em = z * ee;
      const li = Math.max(0, ph - Em), ls = Math.min(1, ph + Em);
      out.innerHTML = `
        <p>Estimación puntual: ${tx(`\\hat{p}=\\frac{x}{n}=\\frac{${x}}{${n}}=${N(ph)}`)} (${pct(ph * 100)})</p>
        <p class="grande">IC ${nivel} %: <mark>${tx(`${N(li)}<p<${N(ls)}`)}</mark></p>
        <ol class="pasos">
          <li>Valor crítico: ${tx(`z_{\\alpha/2}=z_{${N(a / 2, 3)}}=${N(z, 3)}`)}</li>
          <li>Error estándar: ${tx(`EE=\\sqrt{\\frac{\\hat{p}(1-\\hat{p})}{n}}=\\sqrt{\\frac{${N(ph)}\\cdot ${N(1 - ph)}}{${n}}}=${N(ee)}`, true)}</li>
          <li>Margen de error: ${tx(`E=z_{\\alpha/2}\\cdot EE=${N(z, 3)}\\cdot ${N(ee)}=${N(Em)}`)}</li>
          <li>Intervalo: ${tx(`\\hat{p}\\pm E=${N(ph)}\\pm ${N(Em)}`)}</li>
        </ol>
        <p>Con ${nivel} % de confianza, la proporción poblacional está entre ${pct(li * 100)} y ${pct(ls * 100)}.</p>
        ${n * ph < 5 || n * (1 - ph) < 5 ? `<p class="estado error">n·p̂ = ${fmt(n * ph, 2)} y n·(1 − p̂) = ${fmt(n * (1 - ph), 2)}: hacen falta al menos 5 éxitos y 5 fracasos para la aproximación normal.</p>` : ""}`;
      return;
    }
    const n = num("iN"), x = num("iX"), s = num("iS");
    if (!(n >= 2) || !Number.isFinite(x) || !(s >= 0)) { out.innerHTML = "<p>Completa n (2 o más), la media y la desviación.</p>"; return; }
    const usaZ = tp === "z", crit = usaZ ? E.normInv(1 - a / 2) : E.tInv(1 - a / 2, n - 1);
    const ee = s / Math.sqrt(n), Em = crit * ee, sim = usaZ ? "σ" : "s";
    out.innerHTML = `
      <p>Estimación puntual: x̄ = <strong>${fmt(x)}</strong></p>
      <p class="grande">IC ${nivel} %: <mark>${tx(`${N(x - Em)}<\\mu<${N(x + Em)}`)}</mark></p>
      <ol class="pasos">
        <li>${usaZ ? `σ conocida → distribución normal Z` : `σ desconocida → t de Student con ${tx(`gl=n-1=${n - 1}`)}`}</li>
        <li>Valor crítico: ${tx(`${usaZ ? "z" : "t"}_{\\alpha/2}=${N(crit, 3)}`)}</li>
        <li>Error estándar: ${tx(`EE=\\frac{${usaZ ? "\\sigma" : "s"}}{\\sqrt{n}}=\\frac{${N(s)}}{\\sqrt{${n}}}=${N(ee)}`, true)}</li>
        <li>Margen de error: ${tx(`E=${usaZ ? "z" : "t"}_{\\alpha/2}\\cdot EE=${N(crit, 3)}\\cdot ${N(ee)}=${N(Em)}`)}</li>
        <li>Intervalo: ${tx(`\\bar{x}\\pm E=${N(x)}\\pm ${N(Em)}`)}</li>
      </ol>
      <p>Con ${nivel} % de confianza, la media poblacional está entre ${fmt(x - Em)} y ${fmt(x + Em)}.</p>
      ${usaZ ? "" : `<p class="nota">Supone independencia y normalidad aproximada de los datos.</p>`}`;
  }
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
    if (!D) { $("iRes").innerHTML = "<p>Primero escribe datos en un tema de la Unidad 1 (por ejemplo, Medidas de dispersión).</p>"; return; }
    $("iTipo").value = "t"; $("iN").value = D.n; $("iX").value = +D.media.toFixed(6); $("iS").value = +D.s.toFixed(6);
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
    if (!D) { $("hRes").innerHTML = "<p>Primero escribe datos en un tema de la Unidad 1 (por ejemplo, Medidas de dispersión).</p>"; return; }
    $("hTipo").value = "t"; $("hN").value = D.n; $("hX").value = +D.media.toFixed(6); $("hS").value = +D.s.toFixed(6);
    renderHipotesis();
  });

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

  /* ================= Cargar CSV ================= */
  let CSV = null; // { nombre, cab: [...], filas: [[...]] }

  function decodificar(buf) {
    try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); }
    catch (e) { return new TextDecoder("windows-1252").decode(buf); } // CSV guardado por Excel en español
  }

  function parsearCSV(txt) {
    txt = txt.replace(/^﻿/, "");
    const primera = txt.split(/\r?\n/).find(l => l.trim()) || "";
    const cuenta = c => primera.split(c).length - 1;
    const sep = ["\t", ";", ","].reduce((a, c) => cuenta(c) > cuenta(a) ? c : a, ",");
    const filas = [];
    let fila = [], celda = "", comillas = false;
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (comillas) {
        if (ch === '"' && txt[i + 1] === '"') { celda += '"'; i++; }
        else if (ch === '"') comillas = false;
        else celda += ch;
      } else if (ch === '"') comillas = true;
      else if (ch === sep) { fila.push(celda.trim()); celda = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && txt[i + 1] === "\n") i++;
        fila.push(celda.trim()); celda = "";
        if (fila.some(c => c !== "")) filas.push(fila);
        fila = [];
      } else celda += ch;
    }
    fila.push(celda.trim());
    if (fila.some(c => c !== "")) filas.push(fila);
    return { sep, filas };
  }

  // Convierte "3,5" o "1.234,5" a número; si no es número devuelve NaN
  function numeroCSV(t, sep) {
    t = t.replace(/\s/g, "");
    if (!t) return NaN;
    if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
    else if (sep !== "," && /^-?\d*,\d+$/.test(t)) t = t.replace(",", ".");
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? Number(t) : NaN;
  }

  function cargarCSV(nombre, txt) {
    const { sep, filas } = parsearCSV(txt);
    if (!filas.length) { $("estadoDatos").className = "estado error"; $("estadoDatos").textContent = `El archivo ${nombre} está vacío.`; return; }
    const ncol = Math.max(...filas.map(f => f.length));
    // Hay encabezado si la primera fila tiene algún texto donde la segunda tiene número
    const conCab = filas.length > 1 && filas[0].some((c, j) => Number.isNaN(numeroCSV(c, sep)) && !Number.isNaN(numeroCSV(filas[1][j] || "", sep)))
      || (filas.length > 1 && filas[0].every(c => Number.isNaN(numeroCSV(c, sep))) && ncol > 1);
    const cab = Array.from({ length: ncol }, (_, j) => (conCab && filas[0][j]) || `Columna ${j + 1}`);
    const cuerpo = conCab ? filas.slice(1) : filas;
    const cols = cab.map((nom, j) => {
      const celdas = cuerpo.map(f => f[j] || "").filter(c => c !== "");
      const nums = celdas.map(c => numeroCSV(c, sep));
      return { nom, celdas, nums, numerica: celdas.length > 0 && nums.filter(Number.isFinite).length >= celdas.length * 0.9 };
    });
    CSV = { nombre, sep, cols };
    const sel = $("csvColumna");
    sel.innerHTML = cols.map((c, j) => `<option value="${j}">${esc(c.nom)} (${c.numerica ? "numérica" : "texto"}, ${c.celdas.length})</option>`).join("");
    const cualitativa = temaActual === "u1-organizacion" && $("oTecnica").value === "cualitativa";
    const pref = cols.findIndex(c => cualitativa ? !c.numerica : c.numerica);
    sel.value = String(pref >= 0 ? pref : 0);
    $("csvNombre").textContent = nombre;
    $("csvFila").hidden = false;
    usarColumnaCSV();
  }

  function usarColumnaCSV() {
    if (!CSV) return;
    const c = CSV.cols[Number($("csvColumna").value)];
    if (c.numerica) {
      $("comaDecimal").checked = false;
      if (temaActual === "u1-organizacion" && $("oTecnica").value === "cualitativa") $("oTecnica").value = "sturges";
      $("datos").value = c.nums.filter(Number.isFinite).join("\n");
    } else {
      $("datos").value = c.celdas.join("\n");
      if (temaActual === "u1-organizacion" && $("oTecnica").value !== "cualitativa") $("oTecnica").value = "cualitativa";
    }
    actualizarDatos();
    const descartes = c.numerica ? c.celdas.length - c.nums.filter(Number.isFinite).length : 0;
    if (descartes) { const est = $("estadoDatos"); est.className = "estado error"; est.textContent += ` Se ignoraron ${descartes} celdas no numéricas de la columna.`; }
  }

  $("btnCsv").addEventListener("click", () => $("archivoCsv").click());
  $("archivoCsv").addEventListener("change", async e => {
    const f = e.target.files[0];
    if (!f) return;
    cargarCSV(f.name, decodificar(await f.arrayBuffer()));
    e.target.value = "";
  });
  $("csvColumna").addEventListener("change", usarColumnaCSV);

  // Inicio
  $("datos").value = EJEMPLOS_DATOS["u1-dispersion"][0][1];
  renderConceptos();
  renderPonderada();
  irA(location.hash.slice(1) || "u1-conceptos");
})();
