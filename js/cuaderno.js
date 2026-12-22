'use strict';
// ============================================================
//  Guion de la práctica y cuaderno de laboratorio (nivel guiado)
//  El alumno escribe cada valor y la práctica lo comprueba como
//  lo haría un técnico de laboratorio: valor, cifras y unidad.
// ============================================================

const PASOS = [
    ['Encender y tarar la balanza', '¿Por qué? Sin tarar, la balanza puede no partir de cero.'],
    ['Pesar la muestra seca', '¿Por qué? Una gota de agua también pesaría.'],
    ['Echar unos 50 mL de agua', '¿Por qué? La muestra tiene que quedar cubierta y el agua no puede pasar de la escala.'],
    ['Enrasar y leer el volumen inicial', 'Gota a gota hasta una raya, y con el ojo a la altura del menisco.'],
    ['Meter la muestra inclinando la probeta', '¿Por qué? Si la dejas caer, el agua salpica y se pierde.'],
    ['Quitar burbujas y leer el volumen final', '¿Por qué? Una burbuja contaría como muestra.'],
    ['Calcular V y la densidad', 'V = V₁ − V₀ y ρ = m / V. Recuerda: 1 mL = 1 cm³.'],
    ['Buscar el material en la tabla', 'Elige el valor más cercano a tu densidad.'],
];
const N_PASOS = PASOS.length;

// Cuaderno: una hoja por trozo
let CU = { hojas: [], material: null, materialOk: false, tecMaterial: null, vista: 'hoja', guionAbierto: true };
function hojaNueva() { return { txt: {}, val: {}, ok: {}, tec: {}, aguaV0: null }; }
function cuadernoNuevo() {
    CU = { hojas: [hojaNueva()], material: null, materialOk: false, tecMaterial: null, vista: 'hoja', guionAbierto: true };
}
const hoja = () => CU.hojas[E.tz];

function campos() {
    const inc = i18n.num(G.p.div / 2, 1);
    const c = [
        { id: 'm', sim: 'm', nom: 'masa', inc: '± ' + i18n.num(0.1, 1), u: 'g', paso: 2 },
        { id: 'v0', sim: 'V₀', nom: 'agua sola', inc: '± ' + inc, u: 'mL', paso: 4 },
        { id: 'v1', sim: 'V₁', nom: 'agua + muestra', inc: '± ' + inc, u: 'mL', paso: 6 },
        { id: 'v', sim: 'V', nom: '= V₁ − V₀', inc: '', u: 'cm³', paso: 7 },
        { id: 'rho', sim: 'ρ', nom: '= m / V', inc: '', u: 'g/cm³', paso: 7 },
    ];
    if (E.curso === 'bach') c.push({ id: 'drho', sim: 'Δρ', nom: '= ρ·(Δm/m + ΔV/V)', inc: '', u: 'g/cm³', paso: 7 });
    return c;
}
function hojaCompleta(h) { return !!(h.ok.v && h.ok.rho && (E.curso !== 'bach' || h.ok.drho)); }

function llenadoBien() { return E.agua >= 40 && E.agua <= 65 && !E.frasco.vertiendo && !trozoEn('probeta'); }
function pasoActual() {
    if (E.nivel !== 'guiada') return 0;
    const h = hoja(), tr = E.trozos[E.tz];
    if (!h.ok.m && !(E.bal.on && E.bal.taradaVacia)) return 1;
    if (!h.ok.m) return 2;
    if (!h.ok.v0 && !llenadoBien()) return 3;
    if (!h.ok.v0) return 4;
    if (!h.ok.v1 && !(tr.lugar === 'probeta' && !tr.mov)) return 5;
    if (!h.ok.v1) return 6;
    if (!hojaCompleta(h)) return 7;
    if (!CU.materialOk) return 8;
    return 9;
}

// Si el agua cambia después de leer el volumen inicial, esa lectura ya no vale
function cuadernoVigilar() {
    if (E.nivel !== 'guiada') return;
    const h = hoja();
    if (h.ok.v0 && !h.ok.v1 && h.aguaV0 !== null && !trozoEn('probeta') && !E.frasco.vertiendo && Math.abs(E.agua - h.aguaV0) > 0.04) {
        h.ok.v0 = false; h.txt.v0 = ''; h.aguaV0 = null;
        h.tec.v0 = { tipo: 'revisa', msg: i18n.t('El agua de la probeta ha cambiado: vuelve a leer el volumen inicial.') };
        renderCuaderno();
    }
}
function cuadernoRepetirVolumen() {
    if (E.nivel !== 'guiada') return;
    const h = hoja();
    if (hojaCompleta(h)) return;
    ['v0', 'v1', 'v', 'rho', 'drho'].forEach(k => { h.ok[k] = false; h.txt[k] = ''; delete h.tec[k]; });
    h.aguaV0 = null;
    renderCuaderno();
}

// ── Guion ──────────────────────────────────────────────────
function renderGuion() {
    if (E.nivel !== 'guiada') return;
    const a = pasoActual() - 1, completo = a >= N_PASOS;
    const lista = document.getElementById('lista-pasos');
    lista.innerHTML = PASOS.map((p, i) => i < a
        ? `<li class="hecho"><i aria-hidden="true">✓</i><span class="sr-only">${i18n.t('Hecho:')} </span>${i18n.t(p[0])}</li>`
        : i === a ? `<li class="ahora" aria-current="step"><i>${i + 1}</i><div><b>${i18n.t(p[0])}</b><span>${i18n.t(p[1])}</span></div></li>`
            : `<li><i>${i + 1}</i>${i18n.t(p[0])}</li>`).join('');
    const nota = document.getElementById('guion-paso');
    const varios = E.trozos.length > 1 ? i18n.t('Trozo {id}', { id: E.trozos[E.tz].id }) + ' · ' : '';
    nota.textContent = completo ? '✓ ' + i18n.t('{n} de {n}', { n: N_PASOS }) : varios + i18n.t('Paso {a} de {n}', { a: a + 1, n: N_PASOS });
    nota.classList.toggle('completo', completo);
    const cab = document.getElementById('guion-cab');
    cab.setAttribute('aria-expanded', String(CU.guionAbierto));
    document.getElementById('guion-cuerpo').hidden = !CU.guionAbierto;
}

// ── Leer lo que escribe el alumno ──────────────────────────
function leerEntrada(texto) {
    const s = String(texto).trim().replace('−', '-');
    const m = /^(-?\d+(?:[.,]\d+)?)\s*(.*)$/.exec(s);
    if (!m) return null;
    const num = m[1].replace(',', '.');
    const dec = num.includes('.') ? num.split('.')[1].length : 0;
    const cifras = num.replace('-', '').replace('.', '').replace(/^0+/, '').length;
    const unidad = m[2].toLowerCase().replace(/\s+/g, '').replace('³', '3').replace(/\.$/, '');
    return { x: parseFloat(num), dec, cifras, unidad };
}
const UNIDADES = { m: ['g'], v0: ['ml'], v1: ['ml'], v: ['cm3', 'ml'], rho: ['g/cm3', 'g/ml'], drho: ['g/cm3', 'g/ml'] };
const NOMBRE_UNIDAD = { m: 'la masa se mide en gramos (g)', v0: 'la probeta mide en mililitros (mL)', v1: 'la probeta mide en mililitros (mL)', v: 'el volumen de la muestra va en cm³ (1 mL = 1 cm³)', rho: 'la densidad va en g/cm³', drho: 'la incertidumbre de la densidad va en g/cm³' };

// Valores «redondos» que se dan por buenos para un nivel de agua: los múltiplos de media división a ± media división
function lecturasValidas(real) {
    const d = G.p.div, paso = d / 2, vals = [];
    for (let v = Math.ceil((real - paso - 1e-6) / paso) * paso; v <= real + paso + 1e-6; v += paso) vals.push(Math.round(v * 10) / 10);
    return vals;
}
function lista(vals) {
    const t = vals.map(v => i18n.num(v));
    return t.length > 1 ? t.slice(0, -1).join(', ') + ' ' + i18n.t('o') + ' ' + t[t.length - 1] : t[0];
}

let pintando = false;   // al rehacer el cuaderno, la casilla que desaparece lanza «change»: no se comprueba dos veces
function comprobar(id) {
    const h = hoja(), tr = E.trozos[E.tz], texto = (h.txt[id] || '').trim();
    if (pintando || !texto || h.ok[id]) return;
    // el técnico solo dice una cosa cada vez: lo último que ha revisado
    const bien = msg => { h.ok[id] = true; h.tec = { [id]: { tipo: 'bien', msg } }; };
    const revisa = msg => { h.ok[id] = false; h.tec = { [id]: { tipo: 'revisa', msg } }; };
    CU.tecMaterial = null;
    const e = leerEntrada(texto);
    const T = (s, v) => i18n.t(s, v);
    const hecho = () => { renderCuaderno(true); const t = h.tec[id]; if (t) anunciar((t.tipo === 'bien' ? '' : T('Revisa:') + ' ') + t.msg); };

    if (!e) { revisa(T('Escribe el número que has leído, por ejemplo {ej}.', { ej: i18n.num(12.5, 1) })); return hecho(); }
    if (e.unidad && !UNIDADES[id].includes(e.unidad)) { revisa(T('Revisa la unidad: {u}.', { u: T(NOMBRE_UNIDAD[id]) })); return hecho(); }
    h.val[id] = e.x;
    const d = G.p.div;

    if (id === 'm') {
        const b = E.bal, enPlato = trozoEn('balanza');
        if (!b.on || !b.estable || b.prueba) revisa(T('Espera a que la balanza esté encendida y estable.'));
        else if (!enPlato) revisa(T('Pon la muestra en el plato de la balanza y copia lo que marca la pantalla.'));
        else if (enPlato !== tr) revisa(T('En el plato está el trozo {a}: ahora toca pesar el trozo {b}.', { a: enPlato.id, b: tr.id }));
        else if (!b.taradaVacia) revisa(T('Has tarado con algo en el plato. Quita la muestra, pulsa TARA con el plato vacío y vuelve a pesar.'));
        else if (tr.mojada > 0) revisa(T('La muestra está mojada y el agua también pesa. Déjala secar en el papel de filtro de la bandeja y vuelve a pesarla.'));
        else if (e.dec > 1) revisa(T('Sobran cifras: esta balanza solo da décimas de gramo.'));
        else if (Math.abs(e.x - b.mostrado) > 0.049) {
            if (e.dec === 0 && Math.abs(e.x - Math.trunc(b.mostrado)) < 0.01) revisa(T('Faltan cifras: la balanza da décimas de gramo. Copia también el decimal.'));
            else revisa(T('Revisa: copia el número de la pantalla de la balanza, con su decimal.'));
        } else if (e.dec === 0) revisa(T('Faltan cifras: escribe {v}. El cero también es una cifra que da la balanza.', { v: i18n.num(b.mostrado, 1) }));
        else bien(T('Bien: la balanza da décimas de gramo.'));
    } else if (id === 'v0' || id === 'v1') {
        const dentro = trozoEn('probeta'), real = nivelReal();
        const aparente = lecturaAparente(), contacto = real + RISE / G.ml;
        const cerca = v => lecturasValidas(v).some(x => Math.abs(e.x - x) < 0.001);
        if (E.tilt > 0.5 || E.tiltObj) revisa(T('Pon la probeta vertical para leer el volumen.'));
        else if (E.frasco.vertiendo || Math.abs(E.nivelVis - real) > 0.05) revisa(T('Espera a que el agua se quede quieta.'));
        else if (real < 0.5) revisa(T('La probeta está vacía: echa agua con el frasco lavador.'));
        else if (id === 'v0' && dentro) revisa(T('Saca la muestra: el volumen inicial se lee con el agua sola.'));
        else if (id === 'v1' && dentro !== tr) revisa(T('Mete el trozo {id} en la probeta antes de leer el volumen final.', { id: tr.id }));
        else if (id === 'v1' && tr.mov) revisa(T('Espera a que la muestra llegue al fondo.'));
        else if (id === 'v1' && !cubierta(tr)) revisa(T('La muestra no queda cubierta por el agua, así que no desplaza todo su volumen. Sácala, echa más agua y vuelve a leer el volumen inicial.'));
        else if (real > G.cap + 0.05) revisa(T('El agua pasa de la última raya: ahí no se puede leer.'));
        else if (e.dec > 1) revisa(T('Sobran cifras: con rayas de {d} mL no se puede afinar hasta la centésima.', { d }));
        else if (id === 'v1' && tr.burbujas.length && cerca(real)) revisa(T('Hay burbujas pegadas a la muestra y cuentan como volumen. Da unos golpecitos a la probeta y vuelve a leer.'));
        else if (cerca(real)) {
            const raya = Math.round(real / d) * d;
            if (Math.abs(real - raya) < 0.12 * d) bien(T('Bien: el menisco está justo en la raya de {v}.', { v: raya }));
            else bien(T('Válida: entre {a} y {b} valen {vals}.', { a: Math.floor(real / d) * d, b: Math.floor(real / d) * d + d, vals: lista(lecturasValidas(real)) }));
            if (id === 'v0') h.aguaV0 = E.agua;
        }
        else if (!ojoBien() && Math.abs(e.x - aparente) <= d / 2 + 0.011) revisa(T(ojoSobreMenisco() > 0
            ? 'Revisa: tu ojo está por encima del menisco y por eso lees de más. Ponlo a su altura y vuelve a leer.'
            : 'Revisa: tu ojo está por debajo del menisco y por eso lees de menos. Ponlo a su altura y vuelve a leer.'));
        else if (Math.abs(e.x - contacto) <= d * 0.4 && e.x > real) revisa(T('Revisa: se lee en el fondo del menisco, no donde el agua toca el vidrio.'));
        else if (Math.abs(e.x - real) <= 3 * d) revisa(T('Casi. Cuenta las rayas desde el número más cercano: cada raya vale {d} mL.', { d }));
        else revisa(T('Revisa la lectura: lleva el ojo a la altura del agua y mira la vista ampliada.'));
    } else if (id === 'v') {
        const esp = h.val.v1 - h.val.v0;
        if (e.dec > 1) revisa(T('Sobran cifras: tus lecturas de volumen tienen, como mucho, un decimal.'));
        else if (Math.abs(e.x - esp) <= 0.051) bien(T('Bien: lo que sube el agua es el volumen de la muestra.'));
        else if (Math.abs(e.x - h.val.v1) <= 0.051) revisa(T('Ese es el volumen del agua con la muestra. El de la muestra es lo que ha subido el agua: V = V₁ − V₀.'));
        else revisa(T('Revisa la resta: V = V₁ − V₀.'));
    } else if (id === 'rho') {
        if (!h.ok.v) { revisa(T('Calcula antes el volumen de la muestra.')); return hecho(); }
        const esp = h.val.m / h.val.v, tol = 0.5 * Math.pow(10, -e.dec) + 1e-9;
        if (Math.abs(e.x - h.val.v / h.val.m) <= tol && Math.abs(e.x - esp) > tol) revisa(T('Lo has dividido al revés: la densidad es la masa entre el volumen, ρ = m / V.'));
        else if (Math.abs(e.x - esp) > tol) revisa(T('Revisa la división: ρ = m / V, con tu masa y tu volumen.'));
        else if (e.cifras > 3) revisa(T('Sobran cifras: tu volumen tiene una incertidumbre de ± {d} cm³. ¿Tiene sentido escribir tantas? Redondea a dos o tres cifras.', { d }));
        else if (e.cifras < 2) revisa(T('Faltan cifras: da la densidad con dos cifras.'));
        else if (e.cifras === 3) bien(T('Vale, aunque con un volumen de ± {d} cm³ la tercera cifra ya es dudosa.', { d }));
        else bien(T('Bien: dos cifras, las que permite la probeta.'));
    } else if (id === 'drho') {
        if (!h.ok.rho) { revisa(T('Calcula antes la densidad.')); return hecho(); }
        const esp = h.val.rho * (0.1 / h.val.m + d / h.val.v);
        if (Math.abs(e.x - esp) <= 0.5 * Math.pow(10, -e.dec) + 0.1 * esp) {
            if (e.cifras > 2) revisa(T('Sobran cifras: una incertidumbre se da con una cifra, o dos como mucho.'));
            else bien(T('Bien: casi toda la incertidumbre viene del volumen (ΔV = {d} cm³, por ser la diferencia de dos lecturas).', { d }));
        } else revisa(T('Revisa: Δρ = ρ · (Δm / m + ΔV / V), con Δm = {dm} g y ΔV = {d} cm³.', { dm: i18n.num(0.1, 1), d }));
    }
    if (h.ok[id]) {
        h.txt[id] = texto;
        if (hojaCompleta(h) && CU.materialOk) { CU.vista = 'resumen'; CU.guionAbierto = false; }
    }
    hecho();
    renderGuion();
}

function elegirMaterial(idMat) {
    const h = CU.hojas[0];
    CU.material = idMat;
    if (!idMat) return;
    const mat = MATERIALES.find(m => m.id === idMat), rho = h.val.rho;
    let cercano = MATERIALES[0];
    MATERIALES.forEach(m => { if (Math.abs(m.rho - rho) < Math.abs(cercano.rho - rho)) cercano = m; });
    const nombre = i18n.t(mat.nombre).toLowerCase();
    h.tec = {};
    if (mat === E.def.mat) {
        CU.materialOk = true; CU.tecMaterial = null; CU.vista = 'resumen'; CU.guionAbierto = false;
        anunciar(i18n.t('Correcto: la muestra {n} es de {mat}.', { n: E.def.n, mat: nombre }));
    } else if (mat !== cercano) {
        CU.tecMaterial = { tipo: 'revisa', msg: i18n.t('No es {mat}. Busca en la tabla el valor más cercano a tu densidad ({r} g/cm³).', { mat: nombre, r: i18n.num(rho) }) };
    } else {
        CU.tecMaterial = { tipo: 'revisa', msg: i18n.t('No es {mat}, aunque es el valor más cercano a tu medida. Con una probeta que solo aprecia {d} mL no se distinguen bien los materiales de densidad parecida. Prueba con el siguiente más cercano.', { mat: nombre, d: G.p.div }) };
    }
    if (CU.tecMaterial) anunciar(i18n.t('Revisa:') + ' ' + CU.tecMaterial.msg);
    renderGuion();
    renderCuaderno(true);
}

// ── Resultado con los trozos medidos ───────────────────────
function resultado() {
    const hechas = CU.hojas.map((h, i) => ({ h, tr: E.trozos[i] })).filter(o => o.tr && hojaCompleta(o.h));
    const sVV = hechas.reduce((s, o) => s + o.h.val.v * o.h.val.v, 0), sMV = hechas.reduce((s, o) => s + o.h.val.m * o.h.val.v, 0), sMM = hechas.reduce((s, o) => s + o.h.val.m * o.h.val.m, 0);
    const rho = sMV / sVV;                                       // recta por el origen: pendiente = densidad
    const delta = rho * (0.1 / Math.sqrt(sMM) + G.p.div / Math.sqrt(sVV));
    const orden = Math.pow(10, Math.floor(Math.log10(delta)));
    const dR = Math.round(delta / orden) * orden, dec = Math.max(0, -Math.floor(Math.log10(dR) + 1e-9));
    const dos = Math.max(0, 1 - Math.floor(Math.log10(rho)));    // decimales para dos cifras
    return { hechas, rho, delta: dR, dec, dos };
}

// ── Gráfica m–V ────────────────────────────────────────────
function grafica(cont, puntos, pend) {
    const gw = 368, gh = 212, ml = 46, mb = 40, mt = 12, mr = 16;
    cont.innerHTML = '';
    const gs = el('svg', { viewBox: `0 0 ${gw} ${gh}`, role: 'img', 'aria-label': i18n.t('Gráfica de la masa frente al volumen. Pendiente: {p} g/cm³.', { p: i18n.num(pend, 2) }) }, cont);
    el('rect', { x: .5, y: .5, width: gw - 1, height: gh - 1, rx: 8, fill: '#fff', stroke: '#d9e1e7' }, gs);
    const vMax = Math.max(15, Math.ceil((Math.max(...puntos.map(p => p.v)) + 2) / 5) * 5);
    const mBruto = Math.max(...puntos.map(p => p.m), pend * vMax) * 1.04;
    const pasoM = [5, 10, 20, 50, 100, 200].find(s => mBruto / s <= 4.5) || 200, mMax = Math.ceil(mBruto / pasoM) * pasoM;
    const Vx = v => ml + (v / vMax) * (gw - ml - mr), My = m => gh - mb - (m / mMax) * (gh - mb - mt);
    for (let v = 5; v <= vMax; v += 5) el('line', { x1: Vx(v), y1: My(0), x2: Vx(v), y2: My(mMax), stroke: '#e9eef2' }, gs);
    for (let m = pasoM; m <= mMax; m += pasoM) el('line', { x1: Vx(0), y1: My(m), x2: Vx(vMax), y2: My(m), stroke: '#e9eef2' }, gs);
    for (let v = 0; v <= vMax; v += 5) txt(gs, Vx(v), gh - mb + 17, String(v), { 'text-anchor': 'middle', 'font-size': 15, fill: '#3a4855' });
    for (let m = 0; m <= mMax - pasoM / 2; m += pasoM) txt(gs, ml - 7, My(m) + 5, String(m), { 'text-anchor': 'end', 'font-size': 15, fill: '#3a4855' });
    el('path', { d: `M${Vx(0)} ${My(mMax)} L${Vx(0)} ${My(0)} L${Vx(vMax)} ${My(0)}`, fill: 'none', stroke: '#14202b', 'stroke-width': 1.3 }, gs);
    txt(gs, (Vx(0) + Vx(vMax)) / 2, gh - 6, 'V (cm³)', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 650, fill: '#14202b' });
    txt(gs, ml + 8, mt + 13, 'm (g)', { 'font-size': 15, 'font-weight': 650, fill: '#14202b' });
    const vFin = Math.min(vMax, mMax / pend);
    el('line', { x1: Vx(0), y1: My(0), x2: Vx(vFin), y2: My(pend * vFin), stroke: '#14305c', 'stroke-width': 2 }, gs);
    const dv = G.p.div;
    puntos.forEach(p => {
        el('path', { d: `M${Vx(p.v - dv)} ${My(p.m)} L${Vx(p.v + dv)} ${My(p.m)} M${Vx(p.v - dv)} ${My(p.m) - 5} l0 10 M${Vx(p.v + dv)} ${My(p.m) - 5} l0 10`, stroke: '#14202b', 'stroke-width': 1.5, fill: 'none' }, gs);
        el('circle', { cx: Vx(p.v), cy: My(p.m), r: 5, fill: '#6b425c', stroke: '#fff', 'stroke-width': 1.8 }, gs);
        txt(gs, Vx(p.v) + 10, My(p.m) + 19, p.id, { 'font-size': 15, 'font-weight': 700, fill: '#14202b' });
    });
    txt(gs, ml + 8, mt + 34, i18n.t('pendiente = {p} g/cm³', { p: i18n.num(pend, 2) }), { 'font-size': 15, 'font-weight': 650, fill: '#14305c' });
}

// ── Cuaderno ───────────────────────────────────────────────
function tablaMovil() {
    return `<details class="tabla-movil"><summary>${i18n.t('Tabla de densidades (g/cm³, a 20 °C)')}</summary><table>${MATERIALES.map(m => `<tr><td>${i18n.t(m.nombre)}</td><td>${i18n.num(m.rho, 2)}</td></tr>`).join('')}</table></details>`;
}
function renderCuaderno(mantenerFoco) {
    if (E.nivel !== 'guiada' || pintando) return;
    pintando = true;
    try { pintarCuaderno(mantenerFoco); } finally { pintando = false; }
}
function pintarCuaderno(mantenerFoco) {
    const cuerpo = document.getElementById('cuaderno-cuerpo'), pie = document.getElementById('cuaderno-pie'), nota = document.getElementById('cuaderno-nota');
    const activo = document.activeElement, idFoco = activo && cuerpo.contains(activo) ? activo.id : null;
    const paso = pasoActual(), h = hoja(), tr = E.trozos[E.tz];
    const csv = `<button type="button" class="bot" id="btn-csv">⤓ ${i18n.t('Exportar CSV')}</button>`;

    // Al pasar a Bachillerato con la hoja terminada en ESO, falta Δρ: se vuelve a la hoja
    if (CU.vista === 'resumen' && (!hojaCompleta(h) || !resultado().hechas.length)) { CU.vista = 'hoja'; CU.guionAbierto = true; }
    if (CU.vista === 'resumen') {
        const R = resultado(), bach = E.curso === 'bach', n = R.hechas.length;
        nota.textContent = (n === 1 ? i18n.t('Un trozo') : i18n.t('{n} trozos', { n })) + ' · 1 mL = 1 cm³';
        const dV = G.p.div, a = R.hechas[0].h.val;
        const filas = R.hechas.map(o => `<tr><td>${o.tr.id}</td><td>${esc(o.h.txt.m)}</td><td>${esc(o.h.txt.v0)}</td><td>${esc(o.h.txt.v1)}</td><td class="calc">${esc(o.h.txt.v)}</td><td class="calc">${esc(o.h.txt.rho)}</td></tr>`).join('');
        const rhoTxt = bach ? `${i18n.num(R.rho, R.dec)} ± ${i18n.num(R.delta, R.dec)}` : i18n.num(R.rho, R.dos);
        const quedan = E.trozos.length < E.maxTrozos, sig = quedan ? E.reserva[E.trozos.length].id : '';
        cuerpo.innerHTML = `<table class="t3"><tr><th scope="col">${i18n.t('Trozo')}</th><th scope="col">m<small>g</small></th><th scope="col">V₀<small>mL</small></th><th scope="col">V₁<small>mL</small></th><th scope="col">V<small>cm³</small></th><th scope="col">ρ<small>g/cm³</small></th></tr>
            <tr class="incert"><td>${i18n.t('Incert.')}</td><td>± ${i18n.num(0.1, 1)}</td><td>± ${i18n.num(dV / 2, 1)}</td><td>± ${i18n.num(dV / 2, 1)}</td><td>± ${dV}</td><td></td></tr>${filas}</table>
            <div class="grafica" id="grafica"></div>
            <div class="res"><b>ρ = ${rhoTxt} g/cm³</b> &nbsp;→&nbsp; <b class="mat">${i18n.t(E.def.mat.nombre).toLowerCase()}</b> (${i18n.num(E.def.mat.rho, 2)})</div>
            <div class="fia"><b>${i18n.t('¿Cuánto te fías?')}</b> ${i18n.t('En el trozo A la incertidumbre del volumen es del {pv} % y la de la masa, del {pm} %. Lo que limita tu resultado es la probeta.', { pv: i18n.num(Math.round(dV / a.v * 100)), pm: i18n.num(Math.round(0.1 / a.m * 1000) / 10) })}${n > 1 ? ' ' + i18n.t('Los {n} trozos caen en la misma recta: la densidad no depende del tamaño.', { n }) : ''}</div>
            ${quedan ? `<div class="otro"><button type="button" class="bot bot-lleno" id="btn-otro">${i18n.t('Medir otro trozo ({id}) y completar la gráfica', { id: sig })}</button></div>` : ''}`;
        grafica(document.getElementById('grafica'), R.hechas.map(o => ({ v: o.h.val.v, m: o.h.val.m, id: o.tr.id })), R.rho);
        pie.innerHTML = `<button type="button" class="bot" id="btn-ampliar">⤢ ${i18n.t('Ampliar gráfica')}</button>${csv}`;
        document.getElementById('btn-ampliar').addEventListener('click', () => {
            const dlg = document.getElementById('dlg-grafica');
            grafica(document.getElementById('grafica-grande'), R.hechas.map(o => ({ v: o.h.val.v, m: o.h.val.m, id: o.tr.id })), R.rho);
            if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
        });
        const otro = document.getElementById('btn-otro');
        if (otro) otro.addEventListener('click', () => {
            if (!sacarOtroTrozo()) return;
            CU.hojas.push(hojaNueva()); CU.vista = 'hoja'; CU.guionAbierto = true;
            pasoAnterior = -1;
            actualizarInterfaz();
        });
    } else {
        nota.textContent = (E.trozos.length > 1 ? i18n.t('Trozo {id}', { id: tr.id }) + ' · ' : '') + i18n.t('Tú escribes; el técnico revisa');
        let primera = true, html = '<div class="filas">';
        campos().forEach(c => {
            const ok = !!h.ok[c.id];
            let abierto = !ok && c.paso <= paso;
            if (c.id === 'rho' && !h.ok.v) abierto = false;
            if (c.id === 'drho' && !h.ok.rho) abierto = false;
            const clase = ok ? 'caja hecha' : abierto && primera ? 'caja activa' : 'caja';
            if (abierto) primera = false;
            const rot = `${c.sim} ${i18n.t(c.nom)}, ${i18n.t('en')} ${c.u}`;
            html += `<div class="fila"><label class="mag" for="dato-${c.id}"><b>${c.sim}</b> <span>${i18n.t(c.nom)}</span></label>
                <input id="dato-${c.id}" class="${clase}" type="text" inputmode="decimal" autocomplete="off" aria-label="${rot}" value="${esc(h.txt[c.id] || '')}" ${ok ? 'readonly' : abierto ? '' : 'disabled'} aria-describedby="tec-${c.id}">
                <div class="inc">${c.inc ? c.inc + ' ' : ''}${c.u}</div><div class="tic" aria-hidden="true">${ok ? '✓' : ''}</div></div>`;
            const t = h.tec[c.id];
            html += `<p class="tecnico${t && t.tipo === 'revisa' ? ' revisa' : ''}" id="tec-${c.id}" ${t ? '' : 'hidden'}>${t ? (t.tipo === 'revisa' ? '<span class="sr-only">' + i18n.t('Revisa:') + ' </span>' : '') + esc(t.msg) : ''}</p>`;
        });
        if (E.tz === 0) {
            const ab = paso === 8;
            html += `<div class="fila material"><label class="mag" for="dato-mat"><b>${i18n.t('Material')}</b></label>
                <select id="dato-mat" class="caja${ab ? ' activa' : ''}" ${ab ? '' : 'disabled'}><option value="">${ab ? i18n.t('Elige en la tabla…') : ''}</option>${MATERIALES.map(m => `<option value="${m.id}"${CU.material === m.id ? ' selected' : ''}>${i18n.t(m.nombre)}</option>`).join('')}</select><div></div></div>`;
            if (CU.tecMaterial) html += `<p class="tecnico revisa">${esc(CU.tecMaterial.msg)}</p>`;
            html += tablaMovil();
        }
        cuerpo.innerHTML = html + '</div>';
        pie.innerHTML = `<span class="nota">1 mL = 1 cm³</span>${csv}`;
        cuerpo.querySelectorAll('input.caja').forEach(inp => {
            const id = inp.id.slice(5);
            inp.addEventListener('input', () => { h.txt[id] = inp.value; });
            inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); comprobar(id); } });
            inp.addEventListener('change', () => comprobar(id));
        });
        const visible = cuerpo.querySelector('.tecnico:not([hidden])');
        if (visible && visible.scrollIntoView && cuerpo.scrollHeight > cuerpo.clientHeight) visible.scrollIntoView({ block: 'nearest' });
        const sel = document.getElementById('dato-mat');
        if (sel) sel.addEventListener('change', () => elegirMaterial(sel.value));
        // el foco sigue en el cuaderno: en la misma casilla si hay que corregirla, o en la siguiente
        if (idFoco || mantenerFoco) {
            let destino = idFoco && document.getElementById(idFoco);
            if (!destino || destino.readOnly || destino.disabled) destino = cuerpo.querySelector('.caja.activa');
            if (destino && (idFoco || mantenerFoco === true) && activo !== document.body) destino.focus();
        }
    }
    document.getElementById('btn-csv').addEventListener('click', exportarCSV);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ── CSV para corregir ──────────────────────────────────────
function exportarCSV() {
    const sep = i18n.lang === 'en' ? ',' : ';';
    const filas = [[i18n.t('Muestra'), i18n.t('Curso'), i18n.t('Nivel'), i18n.t('Trozo'), 'm (g)', 'V0 (mL)', 'V1 (mL)', 'V (cm3)', i18n.t('densidad') + ' (g/cm3)', i18n.t('Material')]];
    CU.hojas.forEach((h, i) => {
        const v = k => { if (!h.ok[k]) return ''; const m = String(h.txt[k]).match(/-?\d+(?:[.,]\d+)?/); return m ? m[0] : ''; };
        filas.push([E.def.n, E.curso === 'bach' ? i18n.t('Bachillerato') : i18n.t('ESO'), i18n.t('Guiada'), E.trozos[i] ? E.trozos[i].id : '', v('m'), v('v0'), v('v1'), v('v'), v('rho'), CU.materialOk ? i18n.t(E.def.mat.nombre) : '']);
    });
    const texto = '﻿' + filas.map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(sep)).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
    a.download = `densidad-muestra-${E.def.n}-${E.curso}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function prepararCuaderno() {
    document.getElementById('guion-cab').addEventListener('click', () => { CU.guionAbierto = !CU.guionAbierto; renderGuion(); });
    document.getElementById('dlg-cerrar').addEventListener('click', () => document.getElementById('dlg-grafica').close());
}
