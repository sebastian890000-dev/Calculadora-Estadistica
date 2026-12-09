/* Funciones estadísticas puras (sin interfaz). Fórmulas según los temas del curso. */
const E = (() => {
  /* ---------- Distribuciones ---------- */
  function lgamma(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015;
    for (const ci of c) s += ci / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function betacf(a, b, x) {
    const MAX = 300, EPS = 3e-14, FP = 1e-300;
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
    for (let m = 1; m <= MAX; m++) {
      const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  function gammaP(a, x) { // gamma incompleta regularizada inferior
    if (x <= 0) return 0;
    const gln = lgamma(a);
    if (x < a + 1) {
      let ap = a, sum = 1 / a, del = sum;
      for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 3e-14) break; }
      return sum * Math.exp(-x + a * Math.log(x) - gln);
    }
    const FP = 1e-300; let b = x + 1 - a, c = 1 / FP, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) {
      const an = -i * (i - a); b += 2;
      d = an * d + b; if (Math.abs(d) < FP) d = FP; c = b + an / c; if (Math.abs(c) < FP) c = FP;
      d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-14) break;
    }
    return 1 - Math.exp(-x + a * Math.log(x) - gln) * h;
  }
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  const phi = z => 0.5 * erfc(-z / Math.SQRT2);
  function normInv(p) { // Acklam
    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
    const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
    const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425; let q, r;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  function tCdf(t, df) { const x = df / (df + t * t), tail = 0.5 * ibeta(x, df / 2, 0.5); return t >= 0 ? 1 - tail : tail; }
  function biseccion(f, p, lo, hi) { for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  const tInv = (p, df) => biseccion(t => tCdf(t, df), p, -1000, 1000);
  const chi2Cdf = (x, df) => gammaP(df / 2, x / 2);
  const chi2Inv = (p, df) => biseccion(x => chi2Cdf(x, df), p, 0, 10000);

  /* ---------- Utilidades ---------- */
  function decimales(arr) {
    let m = 0;
    for (const v of arr) { const s = String(v); if (s.includes("e")) continue; const i = s.indexOf("."); if (i >= 0) m = Math.max(m, s.length - i - 1); }
    return Math.min(m, 6);
  }
  const redondear = (v, d) => Number(v.toFixed(Math.min(d + 2, 12)));

  /* ---------- Datos no clasificados ---------- */
  // Cuantil k-ésimo de q partes: posición k(n+1)/q con interpolación lineal (Tema 1, parte 3)
  function cuantilNC(ord, k, q) {
    const n = ord.length, pos = k * (n + 1) / q;
    if (pos <= 1) return { pos, valor: ord[0], ent: 1, frac: 0, extremo: true };
    if (pos >= n) return { pos, valor: ord[n - 1], ent: n, frac: 0, extremo: true };
    const ent = Math.floor(pos), frac = pos - ent;
    return { pos, ent, frac, a: ord[ent - 1], b: ord[ent], valor: ord[ent - 1] + frac * (ord[ent] - ord[ent - 1]) };
  }

  function modas(x) {
    const cuenta = new Map(); for (const v of x) cuenta.set(v, (cuenta.get(v) || 0) + 1);
    const fr = [...cuenta.values()], maxF = Math.max(...fr);
    if (maxF === 1 || fr.every(f => f === maxF)) return { valores: [], maxF, tipo: "No hay moda (amodal)" };
    const valores = [...cuenta].filter(([, f]) => f === maxF).map(([v]) => v).sort((a, b) => a - b);
    const tipo = ["", "Unimodal", "Bimodal", "Trimodal"][valores.length] || "Multimodal";
    return { valores, maxF, tipo };
  }

  function describir(x) {
    const n = x.length, ord = [...x].sort((a, b) => a - b);
    const suma = x.reduce((a, b) => a + b, 0), media = suma / n;
    const sc = x.reduce((a, v) => a + (v - media) ** 2, 0);
    const varM = n > 1 ? sc / (n - 1) : NaN, varP = sc / n;
    const sabs = x.reduce((a, v) => a + Math.abs(v - media), 0);
    const positivos = x.every(v => v > 0);
    const mg = positivos ? Math.exp(x.reduce((a, v) => a + Math.log(v), 0) / n) : NaN;
    const ma = x.every(v => v !== 0) ? n / x.reduce((a, v) => a + 1 / v, 0) : NaN;
    const mediana = n % 2 ? ord[(n - 1) / 2] : (ord[n / 2 - 1] + ord[n / 2]) / 2;
    const q1 = cuantilNC(ord, 1, 4), q3 = cuantilNC(ord, 3, 4);
    return {
      n, ord, suma, media, mg, ma, positivos, mediana, moda: modas(x), sc, varM, varP,
      s: Math.sqrt(varM), sp: Math.sqrt(varP), sabs, dm: sabs / n,
      min: ord[0], max: ord[n - 1], rango: ord[n - 1] - ord[0],
      q1, q3, ric: q3.valor - q1.valor,
      cv: media !== 0 ? Math.sqrt(varM) / Math.abs(media) * 100 : NaN
    };
  }

  /* ---------- Organización de datos ---------- */
  // Técnica de simple inspección: cada valor distinto es una fila
  function inspeccion(x) {
    const n = x.length, cuenta = new Map();
    for (const v of x) cuenta.set(v, (cuenta.get(v) || 0) + 1);
    let F = 0;
    return [...cuenta].sort((a, b) => a[0] - b[0]).map(([v, f]) => {
      F += f; return { xi: v, f, h: f / n, p: f / n * 100, F, H: F / n, P: F / n * 100 };
    });
  }

  // Técnicas arbitraria, Sturges y máximo entero (seis pasos)
  // decTexto: decimales con que se escribieron los datos (8,30 → 2), por si el número los pierde
  function agrupar(x, tecnica, kArb, decTexto = 0) {
    const n = x.length, dec = Math.max(decimales(x), decTexto), c = 10 ** -dec;
    const ord = [...x].sort((a, b) => a - b), d = ord[0], D = ord[n - 1];
    const la = redondear(D - d + c, dec);
    let kCruda, k, formulaK;
    if (tecnica === "sturges") { kCruda = 1 + 3.3 * Math.log10(n); k = Math.round(kCruda); formulaK = `k = 1 + 3,3·log(${n})`; }
    else if (tecnica === "maximo") { kCruda = 10 * Math.log10(n); k = Math.floor(kCruda); formulaK = `k = [|10·log(${n})|]`; }
    else { kCruda = kArb; k = kArb; formulaK = "k elegido por el investigador"; }
    k = Math.max(1, k);
    const tCruda = la / k;
    const t = redondear(Math.ceil(tCruda / c - 1e-9) * c, dec);
    const filas = []; let F = 0;
    for (let i = 0; i < k; i++) {
      const li = redondear(d + i * t, dec), ls = redondear(d + (i + 1) * t, dec);
      const f = ord.filter(v => v >= li - 1e-12 && v < ls - 1e-12).length;
      F += f;
      filas.push({ li, ls, xi: (li + ls) / 2, f, h: f / n, p: f / n * 100, F, H: F / n, P: F / n * 100 });
    }
    return { n, dec, c, d, D, la, kCruda, k, formulaK, tCruda, t, filas };
  }

  /* ---------- Datos clasificados ---------- */
  function completarTabla(filas) {
    const n = filas.reduce((a, r) => a + r.f, 0); let F = 0;
    return {
      n, filas: filas.map(r => {
        F += r.f; return { ...r, xi: (r.li + r.ls) / 2, t: r.ls - r.li, h: r.f / n, F, Fant: F - r.f };
      })
    };
  }

  function cuantilAgrupado(T, k, q) {
    const clave = k * T.n / q;
    let i = T.filas.findIndex(r => r.F >= clave - 1e-12);
    if (i < 0) i = T.filas.length - 1;
    const r = T.filas[i];
    const valor = r.f ? r.li + (clave - r.Fant) * r.t / r.f : r.li;
    return { clave, i, Li: r.li, Fant: r.Fant, t: r.t, fi: r.f, valor };
  }

  function medidasAgrupadas(T) {
    const { n, filas } = T;
    const sxf = filas.reduce((a, r) => a + r.xi * r.f, 0), media = sxf / n;
    const pos = filas.every(r => r.xi > 0);
    const mg = pos ? Math.exp(filas.reduce((a, r) => a + r.f * Math.log(r.xi), 0) / n) : NaN;
    const sfx = filas.every(r => r.xi !== 0) ? filas.reduce((a, r) => a + r.f / r.xi, 0) : NaN;
    const ma = n / sfx;
    const mediana = cuantilAgrupado(T, 1, 2);
    // Moda: Li + t·d1/(d1+d2)
    let im = 0; filas.forEach((r, i) => { if (r.f > filas[im].f) im = i; });
    const r = filas[im], fa = im > 0 ? filas[im - 1].f : 0, fp = im < filas.length - 1 ? filas[im + 1].f : 0;
    const d1 = r.f - fa, d2 = r.f - fp;
    const moda = { i: im, Li: r.li, t: r.t, d1, d2, valor: d1 + d2 ? r.li + r.t * d1 / (d1 + d2) : r.xi };
    const sc = filas.reduce((a, r) => a + r.f * (r.xi - media) ** 2, 0);
    const sabs = filas.reduce((a, r) => a + r.f * Math.abs(r.xi - media), 0);
    const varM = n > 1 ? sc / (n - 1) : NaN;
    return { n, sxf, media, mg, ma, sfx, mediana, moda, varM, varP: sc / n, s: Math.sqrt(varM), dm: sabs / n,
      cv: media ? Math.sqrt(varM) / Math.abs(media) * 100 : NaN,
      q1: cuantilAgrupado(T, 1, 4), q3: cuantilAgrupado(T, 3, 4) };
  }

  /* ---------- Chi-cuadrado de independencia ---------- */
  function chiCuadrado(obs) {
    const fr = obs.map(f => f.reduce((a, b) => a + b, 0));
    const fc = obs[0].map((_, j) => obs.reduce((a, f) => a + f[j], 0));
    const N = fr.reduce((a, b) => a + b, 0);
    const esp = obs.map((f, i) => f.map((_, j) => fr[i] * fc[j] / N));
    const aport = obs.map((f, i) => f.map((o, j) => (o - esp[i][j]) ** 2 / esp[i][j]));
    const chi = aport.flat().reduce((a, b) => a + b, 0);
    const gl = (obs.length - 1) * (obs[0].length - 1);
    return { fr, fc, N, esp, aport, chi, gl, minEsp: Math.min(...esp.flat()) };
  }

  return { lgamma, ibeta, phi, normInv, tCdf, tInv, chi2Cdf, chi2Inv, decimales,
    cuantilNC, modas, describir, inspeccion, agrupar, completarTabla, cuantilAgrupado, medidasAgrupadas, chiCuadrado };
})();
