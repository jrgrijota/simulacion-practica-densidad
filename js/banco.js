'use strict';
// ============================================================
//  El banco de laboratorio: dibujo en SVG
//  Vista frontal ortográfica, una sola escala (2 px por mm) y
//  profundidad solo con la luz. Cada objeto se dibuja como en el
//  boceto aprobado (capturas/practicas-laboratorio/fable-confirmado).
//  El estado (E) y la lógica están en practica.js.
// ============================================================

const NS = 'http://www.w3.org/2000/svg';
const FAM = 'system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif';
const W = 946, H = 692, APOYO = 552, CANTO = APOYO + 12, K = 2;   // K: px por mm
const PX = 612, Y0 = APOYO - 24;                                    // eje de la probeta y fondo interior
const LENTE = { x: 366, y: 204, r: 130, z: 5 };
const BANDEJA_X = 98;
const BAL = { x0: 196, w: 340, top: APOYO - 112 };
BAL.cx = BAL.x0 + BAL.w / 2;
BAL.platoY = BAL.top - 21;
const FRASCO_REPOSO = { x: 846, y: APOYO };
const PICO = { dx: -92, dy: -302 };          // punta del tubo respecto a la base del frasco
const INCLINACION = 22;                      // grados que se inclina la probeta
const RISE = 2.0 * K, LAM = 3.4 * K;         // menisco: subida en la pared y longitud capilar

// Colores del banco según el tema (el material no cambia: es el mismo laboratorio con otra luz)
const PALETAS = {
    claro: {
        pared: ['#f2f5f7', '#e5ebef', '#d7dfe5'], luz: .95, zocalo: '#cfd8de', zocaloOp: .35, zocaloLinea: '#ffffff',
        enc: ['#eef1f3', '#cdd5db'], canto: ['#6a7783', '#56636e', '#434f59'], cantoLinea: '#9aa6b0',
        mueble: ['#d6dde2', '#c6ced5'], junta: ['#aab4bd', '#e6ebee'], rotulo: '#14202b', guia: '#2a3742', carril: '#8a99a6',
        esmalte: '#14305c', vidrioBorde: '#4d6a7f', lenteFondo: '#eef2f5', lenteInt: '#f6f9fb', anillo: '#6f7f8c',
    },
    oscuro: {
        pared: ['#36434e', '#2c3842', '#232d36'], luz: .10, zocalo: '#161e25', zocaloOp: .5, zocaloLinea: '#4a5965',
        enc: ['#8a96a0', '#69757f'], canto: ['#2c363f', '#242d35', '#1b2229'], cantoLinea: '#4a5661',
        mueble: ['#2c3741', '#252f38'], junta: ['#1a222a', '#3a4651'], rotulo: '#f1f5f8', guia: '#dfe7ee', carril: '#9fb0bd',
        esmalte: '#eaf2fb', vidrioBorde: '#a9c1d2', lenteFondo: '#2b3742', lenteInt: '#33414d', anillo: '#9fb0bd',
    },
    contraste: {
        pared: ['#ffffff', '#ffffff', '#f4f6f8'], luz: 0, zocalo: '#d5dbe0', zocaloOp: .5, zocaloLinea: '#000000',
        enc: ['#e6eaed', '#c2cad1'], canto: ['#20282f', '#151b20', '#000000'], cantoLinea: '#000000',
        mueble: ['#eceff2', '#e2e6ea'], junta: ['#000000', '#ffffff'], rotulo: '#000000', guia: '#000000', carril: '#000000',
        esmalte: '#00143c', vidrioBorde: '#000000', lenteFondo: '#ffffff', lenteInt: '#ffffff', anillo: '#000000',
    },
};
let PAL = PALETAS.claro;

// Geometría de la probeta elegida
let G = {};
function geometria(cap) {
    const p = PROBETAS[cap];
    const rIn = p.d / 2 * K;
    const ml = 1000 / (Math.PI * (p.d / 2) * (p.d / 2)) * K;      // px por mL
    const yTope = Y0 - cap * ml;
    G = {
        p, cap, rIn, rOut: rIn + 3.2, ml, yTope,
        yBoca: yTope - 95,
        ojoX: PX + rIn + 3.2 + 54,
        pie: Math.max(76, rIn + 3.2 + 44),
    };
    G.borde = cap + (yTope - G.yBoca - 6) / ml;                   // mL con los que el agua llega al borde
}
const yML = v => Y0 - v * G.ml;
const mlY = y => (Y0 - y) / G.ml;

function el(t, a, p) { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
function txt(p, x, y, s, a = {}) { const t = el('text', Object.assign({ x, y, 'font-family': FAM }, a), p); t.textContent = s; return t; }
function vaciar(g) { while (g.firstChild) g.removeChild(g.firstChild); }

let svg, defs, capa = {};

function crearLienzo() {
    svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': i18n.t('Banco de laboratorio') }, document.getElementById('lienzo'));
    defs = el('defs', {}, svg);
    ['fondo', 'tabla', 'bandeja', 'balanza', 'pantalla', 'lente', 'probeta', 'vista', 'ojo', 'frasco', 'chorro', 'fx', 'piezas'].forEach(n => { capa[n] = el('g', {}, svg); });
    capa.pie = el('g', {}, capa.probeta);
    capa.interior = el('g', {}, capa.probeta);
    capa.vidrio = el('g', {}, capa.probeta);
}

function gradientes() {
    const P = PAL;
    defs.innerHTML = `
<linearGradient id="gPared" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.pared[0]}"/><stop offset=".7" stop-color="${P.pared[1]}"/><stop offset="1" stop-color="${P.pared[2]}"/></linearGradient>
<radialGradient id="gLuz" cx=".55" cy="-.2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity="${P.luz}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="gEnc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.enc[0]}"/><stop offset="1" stop-color="${P.enc[1]}"/></linearGradient>
<linearGradient id="gCanto" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.canto[0]}"/><stop offset=".2" stop-color="${P.canto[1]}"/><stop offset="1" stop-color="${P.canto[2]}"/></linearGradient>
<linearGradient id="gMueble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.mueble[0]}"/><stop offset="1" stop-color="${P.mueble[1]}"/></linearGradient>
<linearGradient id="gCarc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".12" stop-color="#f1f4f6"/><stop offset=".7" stop-color="#e2e7eb"/><stop offset="1" stop-color="#c2cbd2"/></linearGradient>
<linearGradient id="gCarcLat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8e9aa4" stop-opacity=".35"/><stop offset=".06" stop-color="#8e9aa4" stop-opacity="0"/><stop offset=".94" stop-color="#6f7c87" stop-opacity="0"/><stop offset="1" stop-color="#6f7c87" stop-opacity=".4"/></linearGradient>
<linearGradient id="gPanel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4651"/><stop offset="1" stop-color="#252d35"/></linearGradient>
<linearGradient id="gLCD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6dfd1"/><stop offset="1" stop-color="#bcc8b7"/></linearGradient>
<linearGradient id="gAcero" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9eaab4"/><stop offset=".18" stop-color="#e9eef1"/><stop offset=".34" stop-color="#fbfcfd"/><stop offset=".6" stop-color="#cfd7dd"/><stop offset=".85" stop-color="#e3e8ec"/><stop offset="1" stop-color="#96a2ad"/></linearGradient>
<linearGradient id="gAceroV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#4b5964" stop-opacity=".35"/></linearGradient>
<linearGradient id="gTecla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset="1" stop-color="#d5dce2"/></linearGradient>
<linearGradient id="gVidrio" x1="0" y1="0" x2="1" y2="0">
 <stop offset="0" stop-color="#48657a" stop-opacity=".70"/><stop offset=".05" stop-color="#8fa9ba" stop-opacity=".40"/>
 <stop offset=".11" stop-color="#ffffff" stop-opacity=".10"/><stop offset=".17" stop-color="#ffffff" stop-opacity=".70"/>
 <stop offset=".23" stop-color="#ffffff" stop-opacity=".08"/><stop offset=".78" stop-color="#eaf2f7" stop-opacity=".05"/>
 <stop offset=".88" stop-color="#ffffff" stop-opacity=".30"/><stop offset=".93" stop-color="#93abbb" stop-opacity=".35"/>
 <stop offset="1" stop-color="#405d72" stop-opacity=".75"/></linearGradient>
<linearGradient id="gAgua" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1f67a8" stop-opacity=".78"/><stop offset=".14" stop-color="#5aa9e0" stop-opacity=".50"/><stop offset=".5" stop-color="#8ccbf2" stop-opacity=".38"/><stop offset=".86" stop-color="#4f9fd8" stop-opacity=".50"/><stop offset="1" stop-color="#1c5f9c" stop-opacity=".80"/></linearGradient>
<linearGradient id="gPE" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9c5ce"/><stop offset=".12" stop-color="#eef2f5"/><stop offset=".26" stop-color="#ffffff"/><stop offset=".62" stop-color="#eaeff3"/><stop offset=".88" stop-color="#d3dbe2"/><stop offset="1" stop-color="#a9b6c0"/></linearGradient>
<linearGradient id="gTapon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c5a94"/><stop offset=".3" stop-color="#3f8fd0"/><stop offset=".6" stop-color="#2a74b5"/><stop offset="1" stop-color="#174d80"/></linearGradient>
<linearGradient id="gBandeja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9e0e5"/></linearGradient>
<filter id="fS" x="-50%" y="-400%" width="200%" height="900%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="fS2" x="-50%" y="-400%" width="200%" height="900%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="fHoja" x="-10%" y="-10%" width="125%" height="125%"><feDropShadow dx="1" dy="3" stdDeviation="3" flood-color="#1b2f40" flood-opacity=".18"/></filter>
<filter id="fLupa" x="-20%" y="-20%" width="140%" height="145%"><feDropShadow dx="0" dy="4" stdDeviation="7" flood-color="#1b2f40" flood-opacity=".25"/></filter>
<filter id="fMano" x="-40%" y="-20%" width="180%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#1b2f40" flood-opacity=".28"/></filter>
<linearGradient id="gMenP" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef6fb" stop-opacity=".55"/><stop offset=".45" stop-color="#b9d8ee" stop-opacity=".45"/><stop offset="1" stop-color="#5d94c2" stop-opacity=".55"/></linearGradient>
<linearGradient id="gMenL" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef6fb" stop-opacity=".55"/><stop offset=".45" stop-color="#b9d8ee" stop-opacity=".45"/><stop offset="1" stop-color="#5d94c2" stop-opacity=".55"/></linearGradient>
<clipPath id="cInt"><rect x="${PX - G.rIn}" y="${G.yBoca}" width="${2 * G.rIn}" height="${Y0 - G.yBoca + 3}"/></clipPath>
<clipPath id="cL"><circle cx="${LENTE.x}" cy="${LENTE.y}" r="${LENTE.r}"/></clipPath>
<clipPath id="cFr"><path d="${cuerpoFrasco()}"/></clipPath>`;
}

// ── Piezas comunes ─────────────────────────────────────────
function sombra(g, cx, w, op = .3) {
    el('ellipse', { cx, cy: APOYO + 6, rx: w / 2, ry: 5, fill: '#1f2e3a', opacity: op, filter: 'url(#fS)' }, g);
    el('ellipse', { cx, cy: APOYO + 1.5, rx: w / 2 * .9, ry: 1.6, fill: '#18232c', opacity: op * 1.1, filter: 'url(#fS2)' }, g);
}
function placa(g, cx, s) {
    const w = s.length * 8.6 + 28, y = CANTO + 34;
    el('rect', { x: cx - w / 2, y, width: w, height: 28, rx: 3, fill: '#f7f9fa', stroke: '#9ba8b3' }, g);
    el('rect', { x: cx - w / 2 + 1, y: y + 1, width: w - 2, height: 5, rx: 2, fill: '#fff' }, g);
    [cx - w / 2 + 7, cx + w / 2 - 7].forEach(x => el('circle', { cx: x, cy: y + 14, r: 1.8, fill: '#8e9ba6' }, g));
    txt(g, cx, y + 19.5, s, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, fill: '#1e2b36' });
}

// Muestras: trozos alargados, pintura ciruela mate. Base centrada en (x, y); w ancho, h alto.
function trozo(g, x, y, w, h, o = {}) {
    const gg = el('g', { transform: `translate(${x} ${y}) rotate(${o.ang || 0}) scale(${o.sx || 1} 1)` }, g);
    const v = [[0, .03, .05, .04], [.04, .0, .03, .06], [.02, .05, .0, .03]][o.forma || 0];
    const P = [[-w / 2 + w * v[0], 0], [-w / 2, -h * .22], [-w / 2 + w * .05, -h * .62], [-w / 2 + w * (.02 + v[1]), -h * .9], [-w * .2, -h], [w * .22, -h * (1 - v[2])], [w / 2 - w * .04, -h * .88], [w / 2, -h * .5], [w / 2 - w * v[3], -h * .12], [w / 2 - w * .1, 0]];
    const d = P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + 'Z';
    el('path', { d, fill: '#6b425c', stroke: '#6b425c', 'stroke-width': 3, 'stroke-linejoin': 'round' }, gg);
    const xr = w * .16;   // cara derecha en sombra, cara superior iluminada
    el('path', { d: `M${xr} ${-h * .9} L${P[5][0]} ${P[5][1]} L${P[6][0]} ${P[6][1]} L${P[7][0]} ${P[7][1]} L${P[8][0]} ${P[8][1]} L${P[9][0]} 0 L${xr + w * .03} 0 Z`, fill: '#4f2f44', opacity: .9, 'stroke-linejoin': 'round' }, gg);
    el('path', { d: `M${P[3][0]} ${P[3][1]} L${P[4][0]} ${P[4][1]} L${P[5][0]} ${P[5][1]} L${xr} ${-h * .9} L${-w * .3} ${-h * .86} Z`, fill: '#9a6c8b' }, gg);
    el('path', { d: `M${P[1][0] + 1.5} ${P[1][1]} L${P[2][0] + 1.5} ${P[2][1]} L${P[3][0] + 1.5} ${P[3][1]}`, fill: 'none', stroke: '#8d6080', 'stroke-width': 1.6, opacity: .8, 'stroke-linecap': 'round' }, gg);
    if (o.borde) el('path', { d, fill: 'none', stroke: '#005a80', 'stroke-width': 2, 'stroke-linejoin': 'round' }, gg);
    // Gotas de agua pegadas (muestra recién sacada de la probeta)
    if (o.gotas) {
        [[-.28, .25], [.1, .55], [-.05, .8], [.3, .3]].slice(0, o.gotas).forEach(([u, vv]) => {
            const gx = u * w, gy = -vv * h;
            el('path', { d: `M${gx} ${gy - 4.5} C${gx + 3} ${gy - .5} ${gx + 3.4} ${gy + 3} ${gx} ${gy + 3.4} C${gx - 3.4} ${gy + 3} ${gx - 3} ${gy - .5} ${gx} ${gy - 4.5}Z`, fill: '#9fd0f2', stroke: '#e9f6ff', 'stroke-width': .8, opacity: .95 }, gg);
        });
    }
    return gg;
}
function gotaLagrima(g, x, y, s = 1, color = '#5aa9e0') {
    return el('path', { d: `M${x} ${y - 5 * s} C${x + 3 * s} ${y - s} ${x + 3.5 * s} ${y + 3 * s} ${x} ${y + 3.5 * s} C${x - 3.5 * s} ${y + 3 * s} ${x - 3 * s} ${y - s} ${x} ${y - 5 * s}Z`, fill: color, opacity: .9 }, g);
}

// ── Pared, encimera y mueble ───────────────────────────────
function dibujarFondo() {
    const g = capa.fondo, P = PAL; vaciar(g);
    el('rect', { x: 0, y: 0, width: W, height: APOYO, fill: 'url(#gPared)' }, g);
    el('rect', { x: 0, y: 0, width: W, height: APOYO, fill: 'url(#gLuz)' }, g);
    el('rect', { x: 0, y: APOYO - 34, width: W, height: 34, fill: P.zocalo, opacity: P.zocaloOp }, g);   // zócalo de la pared
    el('line', { x1: 0, y1: APOYO - 34, x2: W, y2: APOYO - 34, stroke: P.zocaloLinea, opacity: .7 }, g);
    el('rect', { x: 0, y: APOYO, width: W, height: 12, fill: 'url(#gEnc)' }, g);
    el('rect', { x: 0, y: CANTO, width: W, height: 18, fill: 'url(#gCanto)' }, g);
    el('line', { x1: 0, y1: CANTO + .5, x2: W, y2: CANTO + .5, stroke: P.cantoLinea }, g);
    el('rect', { x: 0, y: CANTO + 18, width: W, height: H - CANTO - 18, fill: 'url(#gMueble)' }, g);
    el('rect', { x: 0, y: CANTO + 18, width: W, height: 6, fill: '#1d2a35', opacity: .10 }, g);
    [184, 482, 762].forEach(x => { el('line', { x1: x, y1: CANTO + 24, x2: x, y2: H, stroke: P.junta[0] }, g); el('line', { x1: x + 1, y1: CANTO + 24, x2: x + 1, y2: H, stroke: P.junta[1] }, g); });
    // placas y barra de escala
    placa(g, 89, nombreMuestra(E.def));
    placa(g, BAL.cx, i18n.t('Balanza electrónica'));
    placa(g, PX + 1, i18n.t('Probeta · división {d} mL', { d: G.p.div }));
    placa(g, FRASCO_REPOSO.x, i18n.t('Frasco lavador'));
    const bx = BAL.cx - 40, by = CANTO + 86;
    el('path', { d: `M${bx} ${by - 5} L${bx} ${by + 5} M${bx} ${by} L${bx + 80} ${by} M${bx + 80} ${by - 5} L${bx + 80} ${by + 5}`, stroke: P.guia, 'stroke-width': 1.5, fill: 'none' }, g);
    txt(g, bx + 90, by + 5, '4 cm', { 'font-size': 15, fill: P.guia });
    txt(g, bx - 10, by + 5, i18n.t('Escala real'), { 'font-size': 15, 'text-anchor': 'end', fill: P.guia });
}

// ── Tabla de densidades plastificada ───────────────────────
function dibujarTabla() {
    const g0 = capa.tabla; vaciar(g0);
    const x = 30, y = 58, w = 200, h = 274;
    const g = el('g', { filter: 'url(#fHoja)', transform: `rotate(-.6 ${x + w / 2} ${y + h / 2})`, role: 'img', 'aria-label': i18n.t('Tabla de densidades a 20 °C, en g/cm³') }, g0);
    el('rect', { x, y, width: w, height: h, rx: 2, fill: '#fdfdfb' }, g);
    el('rect', { x: x + .5, y: y + .5, width: w - 1, height: h - 1, rx: 2, fill: 'none', stroke: '#dfe3de' }, g);
    el('path', { d: `M${x + w * .55} ${y + 1} L${x + w - 1} ${y + 1} L${x + w - 1} ${y + h * .5} Z`, fill: '#fff', opacity: .55 }, g);
    el('path', { d: `M${x + w * .55} ${y + 1} L${x + w - 1} ${y + h * .5}`, stroke: '#eef1f3' }, g);
    [[x + 26, -7], [x + w - 26, 6]].forEach(([cx, a]) => el('rect', { x: cx - 19, y: y - 7, width: 38, height: 15, fill: '#efe9cf', opacity: .8, stroke: '#ddd5b4', 'stroke-width': .6, transform: `rotate(${a} ${cx} ${y})` }, g));
    txt(g, x + 16, y + 34, i18n.t('DENSIDADES'), { 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.6, fill: '#14202b' });
    txt(g, x + w - 16, y + 34, i18n.t('a 20 °C'), { 'font-size': 15, 'text-anchor': 'end', fill: '#3a4855' });
    el('line', { x1: x + 16, y1: y + 44, x2: x + w - 16, y2: y + 44, stroke: '#14202b', 'stroke-width': 1.6 }, g);
    txt(g, x + w - 16, y + 62, 'g/cm³', { 'font-size': 15, 'text-anchor': 'end', fill: '#3a4855' });
    txt(g, x + 16, y + 62, i18n.t('Material'), { 'font-size': 15, fill: '#3a4855' });
    el('line', { x1: x + 16, y1: y + 70, x2: x + w - 16, y2: y + 70, stroke: '#14202b', 'stroke-width': .8 }, g);
    MATERIALES.forEach((m, i) => {
        const yy = y + 91 + i * 23.5; if (i % 2 === 0) el('rect', { x: x + 10, y: yy - 16, width: w - 20, height: 23, fill: '#f1f4f5' }, g);
        txt(g, x + 16, yy, i18n.t(m.nombre), { 'font-size': 15, fill: '#1e2b36' });
        txt(g, x + w - 16, yy, i18n.num(m.rho, 2), { 'font-size': 15, 'text-anchor': 'end', 'font-weight': 600, fill: '#1e2b36' });
    });
}

// ── Bandeja ────────────────────────────────────────────────
function dibujarBandeja() {
    const g = capa.bandeja, cx = BANDEJA_X; vaciar(g);
    sombra(g, cx, 150, .22);
    el('path', { d: `M${cx - 72} ${APOYO} L${cx - 66} ${APOYO - 12} L${cx + 66} ${APOYO - 12} L${cx + 72} ${APOYO} Z`, fill: 'url(#gBandeja)', stroke: '#a5b1bb' }, g);
    el('path', { d: `M${cx - 70} ${APOYO - 13.5} L${cx + 70} ${APOYO - 13.5}`, stroke: '#c3ccd4', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    el('path', { d: `M${cx - 69} ${APOYO - 14.5} L${cx + 69} ${APOYO - 14.5}`, stroke: '#fff', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, g);
    el('rect', { x: cx - 21, y: APOYO - 10, width: 42, height: 9, rx: 1, fill: '#fff', stroke: '#b9c3cb', 'stroke-width': .6 }, g);   // etiqueta
    if (E.papel) el('path', { d: `M${cx - 60} ${APOYO - 15} Q${cx} ${APOYO - 19} ${cx + 60} ${APOYO - 15} L${cx + 60} ${APOYO - 14} L${cx - 60} ${APOYO - 14} Z`, fill: '#fbfaf5', stroke: '#d8d6cb', 'stroke-width': .8 }, g);
}

// ── Balanza ────────────────────────────────────────────────
const SEG = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '' };
function sieteSeg(g, x, y, ch, w, h, t, coma) {
    const q = t / 2, m = h / 2, sk = .10, g1 = 1.5;
    const Hs = (x1, x2, yc) => [[x1, yc], [x1 + q, yc - q], [x2 - q, yc - q], [x2, yc], [x2 - q, yc + q], [x1 + q, yc + q]];
    const Vs = (xc, y1, y2) => [[xc, y1], [xc + q, y1 + q], [xc + q, y2 - q], [xc, y2], [xc - q, y2 - q], [xc - q, y1 + q]];
    const seg = { a: Hs(q + g1, w - q - g1, q), g: Hs(q + g1, w - q - g1, m), d: Hs(q + g1, w - q - g1, h - q), f: Vs(q, q + g1, m - g1), b: Vs(w - q, q + g1, m - g1), e: Vs(q, m + g1, h - q - g1), c: Vs(w - q, m + g1, h - q - g1) };
    for (let i = 0; i < 4; i++) {
        const dx = x + i * (w + 9) + (i === 3 ? 9 : 0);
        for (const k of 'abcdefg') {
            const on = (SEG[ch[i]] || '').includes(k);
            el('polygon', { points: seg[k].map(([px, py]) => `${(dx + px + sk * (h - py)).toFixed(1)},${(y + py).toFixed(1)}`).join(' '), fill: '#161d18', opacity: on ? .92 : .055 }, g);
        }
        if (i === 2 && coma) el('rect', { x: dx + w + 4.5, y: y + h - t - .3, width: t + .6, height: t + .6, rx: 1, fill: '#161d18', opacity: .92 }, g);
    }
}

function dibujarBalanza() {
    const g = capa.balanza; vaciar(g);
    const { x0, w, cx, top } = BAL;
    sombra(g, cx, w + 6, .34);
    [x0 + 30, x0 + w - 30].forEach(px => { el('rect', { x: px - 16, y: APOYO - 7, width: 32, height: 7, rx: 2, fill: '#49545e' }, g); el('rect', { x: px - 16, y: APOYO - 7, width: 32, height: 2, fill: '#6d7984' }, g); });
    const carc = `M${x0 + 10} ${APOYO - 6} Q${x0} ${APOYO - 6} ${x0} ${APOYO - 16} L${x0 + 6} ${top + 14} Q${x0 + 8} ${top} ${x0 + 24} ${top} L${x0 + w - 24} ${top} Q${x0 + w - 8} ${top} ${x0 + w - 6} ${top + 14} L${x0 + w} ${APOYO - 16} Q${x0 + w} ${APOYO - 6} ${x0 + w - 10} ${APOYO - 6} Z`;
    el('path', { d: carc, fill: 'url(#gCarc)' }, g); el('path', { d: carc, fill: 'url(#gCarcLat)' }, g); el('path', { d: carc, fill: 'none', stroke: '#98a4ae' }, g);
    el('path', { d: `M${x0 + 22} ${top + 1.5} L${x0 + w - 22} ${top + 1.5}`, stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
    el('line', { x1: x0 + 5, y1: top + 22, x2: x0 + w - 5, y2: top + 22, stroke: '#b5bfc7' }, g); el('line', { x1: x0 + 5, y1: top + 23, x2: x0 + w - 5, y2: top + 23, stroke: '#fff' }, g);
    // panel y pantalla
    el('rect', { x: x0 + 12, y: top + 32, width: w - 24, height: 62, rx: 9, fill: 'url(#gPanel)' }, g);
    el('rect', { x: x0 + 12.5, y: top + 32.5, width: w - 25, height: 61, rx: 9, fill: 'none', stroke: '#11171c', opacity: .6 }, g);
    el('rect', { x: x0 + 20, y: top + 40, width: 192, height: 46, rx: 3, fill: 'url(#gLCD)' }, g);
    el('rect', { x: x0 + 20, y: top + 40, width: 192, height: 46, rx: 3, fill: 'none', stroke: '#0d1114', 'stroke-width': 1.5, opacity: .7 }, g);
    el('path', { d: `M${x0 + 22} ${top + 42} L${x0 + 210} ${top + 42} L${x0 + 204} ${top + 52} L${x0 + 22} ${top + 52} Z`, fill: '#fff', opacity: .13 }, g);
    txt(g, x0 + 18, top + 17, i18n.t('Máx 600 g'), { 'font-size': 15, fill: '#3a4855' }); txt(g, x0 + 104, top + 17, 'd = ' + i18n.num(0.1, 1) + ' g', { 'font-size': 15, fill: '#3a4855' });
    el('circle', { cx: x0 + w - 24, cy: top + 12, r: 6.5, fill: '#dcebdf', stroke: '#7f8c97' }, g); el('circle', { cx: x0 + w - 24, cy: top + 12, r: 3.4, fill: 'none', stroke: '#7f8c97', 'stroke-width': .7 }, g); el('circle', { cx: x0 + w - 23, cy: top + 11.4, r: 2.1, fill: '#fff', stroke: '#93a79a', 'stroke-width': .5 }, g);
    // plato
    el('rect', { x: cx - 24, y: top - 11, width: 48, height: 11, fill: '#5c6872' }, g); el('rect', { x: cx - 24, y: top - 11, width: 48, height: 3, fill: '#2f3940', opacity: .5 }, g);
    el('rect', { x: cx - 104, y: top - 21, width: 208, height: 11, rx: 3, fill: 'url(#gAcero)' }, g);
    el('rect', { x: cx - 104, y: top - 21, width: 208, height: 11, rx: 3, fill: 'url(#gAceroV)' }, g);
    el('rect', { x: cx - 104, y: top - 21, width: 208, height: 11, rx: 3, fill: 'none', stroke: '#7d8a95', 'stroke-width': .9 }, g);
    // teclas (se pueden pulsar: borde azul)
    [['ON', x0 + 220, 'on', i18n.t('Tecla ON: encender o apagar la balanza')], ['TARA', x0 + 274, 'tara', i18n.t('Tecla TARA: poner la balanza a cero')]].forEach(([t, tx, id, rotulo]) => {
        const k = el('g', { class: 'tecla', tabindex: 0, role: 'button', 'aria-label': rotulo, 'data-tecla': id }, g);
        el('rect', { class: 'foco', x: tx - 4, y: top + 39, width: 56, height: 48, rx: 9, fill: 'none', stroke: '#7fd0f2', 'stroke-width': 3 }, k);
        el('rect', { x: tx, y: top + 45, width: 48, height: 38, rx: 6, fill: '#0c1115' }, k);
        const cara = el('g', { class: 'cara' }, k);
        el('rect', { x: tx, y: top + 43, width: 48, height: 38, rx: 6, fill: 'url(#gTecla)', stroke: '#005a80', 'stroke-width': 2 }, cara);
        txt(cara, tx + 24, top + 67.5, t, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14202b' });
    });
}

// Pantalla de la balanza: lo que cambia
function renderPantalla() {
    const g = capa.pantalla; vaciar(g);
    const { x0, top } = BAL, b = E.bal;
    let ch = '    ', coma = false, menos = false;
    if (b.on) {
        if (b.prueba) { ch = '8888'; coma = true; }
        else {
            const v = b.mostrado;
            ch = Math.abs(v).toFixed(1).replace('.', '').padStart(4, ' ');
            coma = true;
            if (v < -0.04) { const i = ch.search(/\S/); if (i > 0) ch = ch.slice(0, i - 1) + '-' + ch.slice(i); else menos = true; }
        }
    }
    sieteSeg(g, x0 + 74, top + 46, ch, 20, 34, 4.2, coma);
    if (menos) el('rect', { x: x0 + 62, y: top + 61, width: 9, height: 4, rx: 1, fill: '#161d18', opacity: .92 }, g);
    if (b.on) {
        txt(g, x0 + 200, top + 80, 'g', { 'text-anchor': 'start', 'font-size': 17, 'font-weight': 700, fill: '#161d18' });
        if (b.estable && !b.prueba) el('circle', { cx: x0 + 34, cy: top + 53, r: 4.2, fill: '#161d18', opacity: .9 }, g);
        if (b.estable && !b.prueba && b.tarada && Math.abs(b.mostrado) < 0.04) txt(g, x0 + 25, top + 80, '→0←', { 'font-size': 15, 'font-weight': 700, fill: '#161d18', 'letter-spacing': -.5 });
    }
}

// ── Frasco lavador ─────────────────────────────────────────
function cuerpoFrasco() {
    const cx = 0, bw = 130, base = 0, bh = 236, ty = base - bh;
    return `M${cx - bw / 2 + 12} ${base} Q${cx - bw / 2} ${base} ${cx - bw / 2} ${base - 12} L${cx - bw / 2} ${ty + 44} Q${cx - bw / 2} ${ty + 18} ${cx - 34} ${ty + 8} Q${cx - 25} ${ty + 4} ${cx - 25} ${ty - 4} L${cx + 25} ${ty - 4} Q${cx + 25} ${ty + 4} ${cx + 34} ${ty + 8} Q${cx + bw / 2} ${ty + 18} ${cx + bw / 2} ${ty + 44} L${cx + bw / 2} ${base - 12} Q${cx + bw / 2} ${base} ${cx + bw / 2 - 12} ${base} Z`;
}
// Se dibuja con la base en (0, 0); la capa se traslada a donde esté el frasco
function dibujarFrasco() {
    const g0 = capa.frasco; vaciar(g0);
    const cx = 0, bw = 130, base = 0, bh = 236, ty = base - bh;
    g0.setAttribute('class', 'coger');
    g0.setAttribute('tabindex', 0);
    g0.setAttribute('role', 'button');
    el('rect', { class: 'foco', x: -100, y: ty - 92, width: 172, height: bh + 98, rx: 12, fill: 'none', stroke: '#005a80', 'stroke-width': 3 }, g0);
    const gs = el('g', { class: 'sombra-frasco' }, g0);
    el('ellipse', { cx, cy: 6, rx: (bw + 10) / 2, ry: 5, fill: '#1f2e3a', opacity: .28, filter: 'url(#fS)' }, gs);
    el('ellipse', { cx, cy: 1.5, rx: (bw + 10) / 2 * .9, ry: 1.6, fill: '#18232c', opacity: .3, filter: 'url(#fS2)' }, gs);
    const g = el('g', {}, g0);
    const cuerpo = cuerpoFrasco();
    el('path', { d: cuerpo, fill: 'url(#gPE)', opacity: .9 }, g);
    const gi = el('g', { 'clip-path': 'url(#cFr)' }, g), yw = base - bh * .62;
    el('rect', { x: cx - bw / 2, y: yw, width: bw, height: base - yw, fill: '#4f9bd6', opacity: .30 }, gi);
    el('rect', { x: cx - bw / 2, y: yw, width: 10, height: base - yw, fill: '#2b6ea8', opacity: .25 }, gi); el('rect', { x: cx + bw / 2 - 12, y: yw, width: 12, height: base - yw, fill: '#2b6ea8', opacity: .28 }, gi);
    el('path', { d: `M${cx - bw / 2} ${yw} Q${cx} ${yw + 3} ${cx + bw / 2} ${yw}`, fill: 'none', stroke: '#2f76b4', 'stroke-width': 1.4, opacity: .6 }, gi);
    el('line', { x1: cx + 3, y1: ty, x2: cx + 9, y2: base - 12, stroke: '#8fa2b1', 'stroke-width': 5, opacity: .33 }, gi);   // tubo interior
    el('rect', { x: cx - bw / 2 + 13, y: ty + 40, width: 7, height: bh - 64, rx: 3.5, fill: '#fff', opacity: .9 }, gi);
    el('rect', { x: cx + bw / 2 - 16, y: ty + 50, width: 2.5, height: bh - 90, rx: 1.2, fill: '#fff', opacity: .6 }, gi);
    el('path', { d: cuerpo, fill: 'none', stroke: '#8496a3', 'stroke-width': 1.1 }, g);
    // etiqueta impresa
    el('rect', { x: cx - 46, y: base - 150, width: 92, height: 62, rx: 3, fill: '#fff', stroke: '#1f5f9e', 'stroke-width': 1.6 }, g);
    el('rect', { x: cx - 46, y: base - 150, width: 92, height: 9, fill: '#1f5f9e' }, g);
    txt(g, cx, base - 119, i18n.t('AGUA'), { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.2, fill: '#14305c' });
    txt(g, cx, base - 100, i18n.t('destilada'), { 'text-anchor': 'middle', 'font-size': 15, fill: '#14305c' });
    // tapón roscado
    el('rect', { x: cx - 29, y: ty - 34, width: 58, height: 32, rx: 4, fill: 'url(#gTapon)', stroke: '#123f6b' }, g);
    for (let i = 0; i < 9; i++) el('line', { x1: cx - 24 + i * 6, y1: ty - 31, x2: cx - 24 + i * 6, y2: ty - 5, stroke: '#0f3a63', opacity: .45 }, g);
    el('rect', { x: cx - 29, y: ty - 34, width: 58, height: 4, rx: 2, fill: '#7fb9ea', opacity: .7 }, g);
    // tubo de salida, hacia la probeta
    const tb = `M${cx} ${ty - 34} L${cx} ${ty - 70} Q${cx} ${ty - 86} ${cx - 16} ${ty - 84} L${cx - 70} ${ty - 72}`;
    el('path', { d: tb, fill: 'none', stroke: '#93a4b1', 'stroke-width': 8, 'stroke-linecap': 'round' }, g);
    el('path', { d: tb, fill: 'none', stroke: '#e9eef2', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    el('path', { d: tb, fill: 'none', stroke: '#fff', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: .9 }, g);
    el('path', { d: `M${cx - 68} ${ty - 76.5} L${cx - 92} ${ty - 66} L${cx - 70} ${ty - 68} Z`, fill: '#e9eef2', stroke: '#93a4b1', 'stroke-linejoin': 'round' }, g);
    // contorno de «se puede coger» y zona cómoda para el dedo
    el('path', { d: cuerpo, fill: 'none', stroke: '#005a80', 'stroke-width': 1.6, opacity: .75 }, g);
    el('rect', { x: -96, y: ty - 90, width: 164, height: bh + 92, fill: 'transparent' }, g0);
}
function colocarFrasco() {
    const f = E.frasco;
    capa.frasco.setAttribute('transform', `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})`);
    const s = capa.frasco.querySelector('.sombra-frasco');
    if (s) s.setAttribute('opacity', f.y > APOYO - 3 ? 1 : 0);
    capa.frasco.setAttribute('aria-label', i18n.t('Frasco lavador, en modo {m}. Intro echa agua en la probeta.', { m: i18n.t(f.modo === 'chorro' ? 'chorro' : 'gotas') }));
}

// ── Probeta ────────────────────────────────────────────────
// Menisco real: el agua moja el vidrio y sube unos 2 mm en la pared. De frente se ve una media
// luna fina y clara, casi del tono del agua: arriba, la línea de contacto con el vidrio; abajo,
// el fondo del menisco, que es donde se lee.
const perfil = (x, ya) => ya - RISE * Math.cosh((x - PX) / LAM) / Math.cosh(G.rIn / LAM);

function dibujarProbeta() {
    const P = PAL, L = PX - G.rOut, R = PX + G.rOut, pieY = APOYO - 16, yb = G.yBoca, pw = G.pie;
    let g = capa.pie; vaciar(g);
    // pie hexagonal de vidrio
    const pie = `M${PX - pw} ${APOYO} L${PX - pw + 6} ${pieY + 3} Q${PX - pw + 8} ${pieY} ${PX - pw + 12} ${pieY} L${PX + pw - 12} ${pieY} Q${PX + pw - 8} ${pieY} ${PX + pw - 6} ${pieY + 3} L${PX + pw} ${APOYO} Z`;
    el('path', { d: pie, fill: '#dbe7ee', opacity: .92 }, g);
    el('path', { d: `M${PX - pw / 2} ${pieY} L${PX - pw / 2 - 3} ${APOYO} M${PX + pw / 2} ${pieY} L${PX + pw / 2 + 3} ${APOYO}`, stroke: '#9fb5c4' }, g);
    el('path', { d: `M${PX - pw / 2 + 2} ${pieY + 2} L${PX + pw / 2 - 2} ${pieY + 2} L${PX + pw / 2} ${APOYO - 2} L${PX - pw / 2} ${APOYO - 2} Z`, fill: '#fff', opacity: .45 }, g);
    el('path', { d: pie, fill: 'none', stroke: '#6f8a9c' }, g);
    el('line', { x1: PX - pw + 13, y1: pieY + 1.2, x2: PX + pw - 13, y2: pieY + 1.2, stroke: '#fff', 'stroke-width': 1.4 }, g);
    // fondo macizo
    el('path', { d: `M${L} ${pieY} L${L} ${Y0 - 4} L${R} ${Y0 - 4} L${R} ${pieY} Z`, fill: '#c4d6e2', opacity: .9 }, g);
    el('path', { d: `M${PX - G.rIn} ${Y0} Q${PX} ${Y0 + 7} ${PX + G.rIn} ${Y0}`, fill: 'none', stroke: '#f2f8fb', 'stroke-width': 1.4 }, g);

    g = capa.vidrio; vaciar(g);
    el('rect', { x: L, y: yb, width: 2 * G.rOut, height: pieY - yb, fill: 'url(#gVidrio)' }, g);
    el('line', { x1: L + .5, y1: yb, x2: L + .5, y2: pieY, stroke: P.vidrioBorde, 'stroke-width': 1.2 }, g);
    el('line', { x1: R - .5, y1: yb, x2: R - .5, y2: pieY, stroke: P.vidrioBorde, 'stroke-width': 1.2 }, g);
    // boca con pico
    const boca = `M${L} ${yb + 10} Q${L - 1} ${yb + 2} ${L - 10} ${yb - 6} L${R + 3} ${yb - 4} Q${R + 1} ${yb} ${R} ${yb + 8}`;
    el('path', { d: boca, fill: '#e9f1f6', opacity: .75 }, g);
    el('path', { d: boca, fill: 'none', stroke: P.vidrioBorde, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
    el('path', { d: `M${L - 8} ${yb - 5} L${R + 2} ${yb - 3.4}`, stroke: '#fff', 'stroke-width': 1.2 }, g);
    // escala esmaltada
    const p = G.p, estrecha = G.rIn < 24, xs = PX - G.rIn + 5, largo = estrecha ? [18, 12, 8] : [22, 15, 9];
    for (let v = p.div; v <= p.cap + 1e-6; v += p.div) {
        const y = yML(v), dec = v % p.etiqueta === 0, len = dec ? largo[0] : v % p.medio === 0 ? largo[1] : largo[2];
        el('line', { x1: xs, y1: y, x2: xs + len, y2: y, stroke: P.esmalte, 'stroke-width': dec ? 1.7 : 1.05 }, g);
        if (dec) txt(g, xs + len + 3, y + 5.4, String(v), { 'font-size': 15, 'font-weight': 700, fill: P.esmalte, 'letter-spacing': estrecha ? -.8 : -.4 });
    }
    el('line', { x1: xs, y1: yML(p.cap), x2: xs, y2: yML(p.div), stroke: P.esmalte, 'stroke-width': .9 }, g);
    const ls = estrecha ? -.9 : -.3;
    txt(g, PX + 1, yb + 30, p.cap + ' mL', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: P.esmalte, 'letter-spacing': ls });
    if (!estrecha) txt(g, PX + 1, yb + 49, '± ' + (i18n.lang === 'en' ? p.tol.replace(',', '.') : p.tol) + ' mL', { 'text-anchor': 'middle', 'font-size': 15, fill: P.esmalte, 'letter-spacing': ls });
    txt(g, PX + 1, yb + (estrecha ? 49 : 68), '20 °C', { 'text-anchor': 'middle', 'font-size': 15, fill: P.esmalte, 'letter-spacing': ls });
}

// Interior de la probeta: agua, menisco, muestra y burbujas (lo que cambia)
function renderInterior() {
    const g0 = capa.interior; vaciar(g0);
    capa.probeta.setAttribute('transform', E.tilt ? `rotate(${-E.tilt} ${PX - G.pie} ${APOYO})` : '');
    const gi = el('g', { 'clip-path': 'url(#cInt)' }, g0);
    const nivel = E.nivelVis, ya = yML(nivel), xa = PX - G.rIn, xb = PX + G.rIn;
    const tr = trozoEn('probeta');
    if (tr) {
        trozo(gi, tr.px, tr.py, tr.w, tr.h, { forma: tr.forma, ang: tr.ang, sx: 1.12 });   // sx: la probeta con agua hace de lente
    }
    if (nivel > 0.02) {
        if (E.tilt > 0.5) {
            // Probeta inclinada: la superficie sigue horizontal
            const k = Math.tan(E.tilt * Math.PI / 180);
            el('path', { d: `M${xa} ${ya - G.rIn * k} L${xb} ${ya + G.rIn * k} L${xb} ${Y0 + 4} L${xa} ${Y0 + 4} Z`, fill: 'url(#gAgua)' }, gi);
            el('line', { x1: xa, y1: ya - G.rIn * k, x2: xb, y2: ya + G.rIn * k, stroke: '#5d88ad', 'stroke-width': .8, opacity: .8 }, gi);
        } else {
            const onda = E.onda ? Math.sin(E.onda * 22) * E.onda * 2.2 : 0;
            const n = 60, yr = ya - RISE; let d = '';
            for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n; d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + (perfil(x, ya) + onda * Math.sin((x - xa) / (xb - xa) * Math.PI * 2)).toFixed(1) + ' '; }
            const lg = defs.querySelector('#gMenP'); lg.setAttribute('y1', yr); lg.setAttribute('y2', ya);
            el('path', { d: d + `L${xb} ${Y0 + 4} L${xa} ${Y0 + 4} Z`, fill: 'url(#gAgua)' }, gi);               // agua por debajo del fondo del menisco
            el('path', { d: d + `L${xb} ${yr} L${xa} ${yr} Z`, fill: 'url(#gMenP)' }, gi);                          // banda del menisco
            el('line', { x1: xa, y1: yr, x2: xb, y2: yr, stroke: '#5d88ad', 'stroke-width': .6, opacity: .75 }, gi);   // línea de contacto con el vidrio: fina
            el('path', { d, fill: 'none', stroke: '#2c5c88', 'stroke-width': .9, opacity: .85, 'stroke-linecap': 'round' }, gi);   // fondo del menisco, un tono más oscuro
            const c1 = PX - G.rIn * .7, c2 = PX + G.rIn * .7;
            el('line', { x1: c1, y1: ya + 1.1, x2: c2, y2: ya + 1.1, stroke: '#f0f9ff', 'stroke-width': .5, opacity: .55, 'stroke-linecap': 'round' }, gi);   // reflejo tenue debajo
        }
    }
    // burbujas pegadas a la muestra (cuentan como volumen) y burbujas que suben al dar golpecitos
    const burbuja = (bx, by, r) => {
        el('circle', { cx: bx, cy: by, r, fill: '#f4fbff', opacity: .82, stroke: '#2c5c88', 'stroke-width': .9 }, gi);
        el('path', { d: `M${bx - r * .55} ${by - r * .15} A${r * .6} ${r * .6} 0 0 1 ${bx - r * .05} ${by - r * .6}`, fill: 'none', stroke: '#fff', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, gi);
    };
    if (tr) tr.burbujas.forEach(b => { const by = tr.py - b.v * tr.h; if (by >= ya + b.r) burbuja(tr.px + b.u * tr.w, by, b.r); });
    E.fx.forEach(f => { if (f.tipo === 'burbuja') burbuja(f.x, f.y, f.r); });
}

// Punto del banco que corresponde a un punto de la probeta cuando está inclinada
function girado(x, y) {
    if (!E.tilt) return { x, y };
    const a = -E.tilt * Math.PI / 180, cx = PX - G.pie, cy = APOYO, dx = x - cx, dy = y - cy;
    return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
}

// ── Ojo ────────────────────────────────────────────────────
// El asa se dibuja a la altura 0 y la capa se traslada a la altura del ojo
function dibujarOjo() {
    const g = capa.ojo, ex = G.ojoX; vaciar(g);
    g.setAttribute('class', 'coger');
    g.setAttribute('tabindex', 0);
    g.setAttribute('role', 'slider');
    g.setAttribute('aria-orientation', 'vertical');
    g.setAttribute('aria-label', i18n.t('Ojo: altura desde la que se lee la probeta. Flechas arriba y abajo para moverlo; Intro describe la escala.'));
    el('rect', { class: 'foco', x: ex - 23, y: -40, width: 58, height: 80, rx: 14, fill: 'none', stroke: PAL === PALETAS.oscuro ? '#7fd0f2' : '#005a80', 'stroke-width': 3 }, g);
    el('rect', { x: ex - 24, y: -38, width: 60, height: 76, fill: 'transparent' }, g);   // zona cómoda para el dedo
    el('rect', { x: ex - 17, y: -18, width: 46, height: 36, rx: 18, fill: '#fff', stroke: '#005a80', 'stroke-width': 2 }, g);
    el('path', { d: `M${ex - 9} 0 Q${ex + 6} -12 ${ex + 21} 0 Q${ex + 6} 12 ${ex - 9} 0 Z`, fill: '#fff', stroke: '#14202b', 'stroke-width': 1.7 }, g);
    el('circle', { cx: ex + 5, cy: 0, r: 5, fill: '#14202b' }, g); el('circle', { cx: ex + 3.4, cy: -1.6, r: 1.4, fill: '#fff' }, g);
    const col = PAL === PALETAS.oscuro ? '#7fd0f2' : PAL === PALETAS.contraste ? '#003b55' : '#005a80';
    el('path', { d: `M${ex} -25 l6 -7 l6 7`, fill: 'none', stroke: col, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    el('path', { d: `M${ex} 25 l6 7 l6 -7`, fill: 'none', stroke: col, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    el('rect', { x: ex - 8, y: -38, width: 28, height: 18, fill: 'transparent', 'data-flecha': 1 }, g);
    el('rect', { x: ex - 8, y: 20, width: 28, height: 18, fill: 'transparent', 'data-flecha': -1 }, g);
}

// Lectura que se ve desde la altura del ojo. La escala está en la pared de delante y el fondo
// del menisco, en el eje del tubo: si el ojo no está a su altura, se ve desplazado sobre la
// escala (error de paralaje). Con el ojo dibujado a 2R del vidrio, el desplazamiento es 1/3
// de la diferencia de alturas.
function paralaje() { return (E.ojo - yML(E.nivelVis)) / 3; }           // px (hacia abajo si el ojo está más bajo)
function lecturaAparente() { return E.nivelVis - paralaje() / G.ml; }   // mL

// Línea de visión, zona ampliada y vista ampliada ×5 (lo que ve el ojo)
function renderVista() {
    const P = PAL, C = LENTE, Z = C.z, yo = E.ojo, ex = G.ojoX, xc = PX - G.rIn + 17;
    capa.ojo.setAttribute('transform', `translate(0 ${yo.toFixed(1)})`);
    const inclinada = E.tilt > 0.5, hayAgua = E.nivelVis > 0.02;
    capa.ojo.setAttribute('opacity', inclinada ? .35 : 1);

    // en el banco: carril, línea de visión y marco de la zona ampliada
    let g = capa.vista; vaciar(g);
    el('line', { x1: ex + 6, y1: G.yBoca + 30, x2: ex + 6, y2: Y0, stroke: P.carril, 'stroke-width': 1.2, 'stroke-dasharray': '2 5' }, g);
    const hz = C.r / Z, fx = xc - hz, fy = yo - hz;
    if (!inclinada) {
        el('line', { x1: PX + G.rOut + 3, y1: yo, x2: ex - 17, y2: yo, stroke: P.rotulo, 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }, g);
        el('path', { d: `M${PX + G.rOut + 2} ${yo} l9 -4.5 l0 9 z`, fill: P.rotulo }, g);
        el('rect', { x: fx, y: fy, width: 2 * hz, height: 2 * hz, rx: 3, fill: 'none', stroke: P.guia, 'stroke-width': 1.3 }, g);
        const a1 = -.38, a2 = .44;
        el('line', { x1: fx, y1: fy, x2: C.x + C.r * Math.cos(a1), y2: C.y + C.r * Math.sin(a1), stroke: P.guia, 'stroke-width': 1 }, g);
        el('line', { x1: fx, y1: fy + 2 * hz, x2: C.x + C.r * Math.cos(a2), y2: C.y + C.r * Math.sin(a2), stroke: P.guia, 'stroke-width': 1 }, g);
    }

    // la lente
    g = capa.lente; vaciar(g);
    txt(g, C.x, C.y - C.r - 18, i18n.t('VISTA AMPLIADA ×5'), { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.5, fill: P.rotulo });
    el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: '#fff', filter: 'url(#fLupa)' }, g);
    const atenuada = inclinada || !hayAgua;
    const gl = el('g', { 'clip-path': 'url(#cL)' }, g), X = x => C.x + (x - xc) * Z, Y = y => C.y + (y - yo) * Z;
    if (inclinada) g.setAttribute('opacity', .3); else g.removeAttribute('opacity');
    const gc = el('g', { opacity: atenuada ? .32 : 1 }, gl);
    el('rect', { x: C.x - C.r, y: C.y - C.r, width: 2 * C.r, height: 2 * C.r, fill: P.lenteFondo }, gc);
    el('rect', { x: X(PX - G.rIn), y: C.y - C.r, width: 2 * C.r, height: 2 * C.r, fill: P.lenteInt }, gc);      // interior del tubo
    const xa = PX - G.rIn, xb = Math.min(PX + G.rIn, xa + 48);
    if (hayAgua && !inclinada) {
        // Lo que ve el ojo: borde delantero (en la pared de la escala), fondo del menisco (en el eje) y borde trasero
        const ya = yML(E.nivelVis), yr = ya - RISE, dl = yo - ya, n = 60;
        const cc = x => Math.sqrt(Math.max(0, 1 - Math.pow((x - PX) / G.rIn, 2)));
        const fDel = x => yr + dl * (1 - cc(x)) / (3 - cc(x));
        const fTra = x => yr + dl * (1 + cc(x)) / (3 + cc(x));
        const fMen = x => perfil(x, ya) + dl / 3;
        const camino = (f, inv) => { let d = ''; for (let i = 0; i <= n; i++) { const x = inv ? xb - (xb - xa) * i / n : xa + (xb - xa) * i / n; d += (i || inv ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(f(x)).toFixed(1) + ' '; } return d; };
        const fCuerpo = x => Math.max(fDel(x), fMen(x));
        el('path', { d: camino(fCuerpo) + `L${C.x + C.r} ${C.y + C.r} L${X(xa)} ${C.y + C.r} Z`, fill: '#7dbde9', opacity: .5 }, gc);       // agua
        if (Math.abs(dl) > 1.5) el('path', { d: camino(fDel) + camino(fTra, true) + 'Z', fill: dl < 0 ? '#cfe6f6' : '#a9d2ee', opacity: Math.min(.75, Math.abs(dl) / 12) }, gc);   // la superficie, vista desde arriba o desde abajo
        const y1 = Y(Math.min(yr, yr + dl / 3)), y2 = Y(Math.max(ya, ya + dl / 3));
        const lg = defs.querySelector('#gMenL'); lg.setAttribute('y1', y1); lg.setAttribute('y2', y2);
        el('path', { d: camino(fDel) + camino(fMen, true) + 'Z', fill: 'url(#gMenL)' }, gc);                                                 // banda del menisco
        el('path', { d: camino(fDel), fill: 'none', stroke: '#5d88ad', 'stroke-width': 1.2, opacity: .75 }, gc);                            // línea de contacto
        if (Math.abs(dl) > 1.5) el('path', { d: camino(fTra), fill: 'none', stroke: '#5d88ad', 'stroke-width': 1.2, opacity: Math.min(.7, Math.abs(dl) / 10) }, gc);
        el('path', { d: camino(fMen), fill: 'none', stroke: '#2c5c88', 'stroke-width': 1.8, opacity: .85, 'stroke-linecap': 'round' }, gc); // fondo del menisco
        if (Math.abs(dl) < 1.5) el('line', { x1: X(Math.max(xa, PX - G.rIn * .7)), y1: Y(ya) + 5.5, x2: X(xb), y2: Y(ya) + 5.5, stroke: '#f0f9ff', 'stroke-width': 1, opacity: .55, 'stroke-linecap': 'round' }, gc);
    }
    // escala
    const p = G.p, estrecha = G.rIn < 24, largo = estrecha ? [18, 12, 8] : [22, 15, 9], xs = X(PX - G.rIn + 5);
    el('line', { x1: xs, y1: Math.max(C.y - C.r, Y(yML(p.cap))), x2: xs, y2: Math.min(C.y + C.r, Y(yML(p.div))), stroke: P.esmalte, 'stroke-width': 2.4 }, gc);
    const medio = mlY(yo), ventana = C.r / Z / G.ml + p.div;
    for (let v = Math.max(p.div, Math.ceil((medio - ventana) / p.div) * p.div); v <= Math.min(p.cap, medio + ventana); v += p.div) {
        const y = Y(yML(v)), dec = v % p.etiqueta === 0, len = (dec ? largo[0] : v % p.medio === 0 ? largo[1] : largo[2]) * Z * .62;
        el('line', { x1: xs, y1: y, x2: xs + len, y2: y, stroke: P.esmalte, 'stroke-width': dec ? 4.6 : 3 }, gc);
        if (dec) txt(gc, xs + len + 10, y + 12, String(v), { 'font-size': 34, 'font-weight': 700, fill: P.esmalte, 'letter-spacing': -1 });
    }
    // pared de vidrio ampliada
    el('rect', { x: X(PX - G.rOut), y: C.y - C.r, width: (G.rOut - G.rIn) * Z, height: 2 * C.r, fill: '#b9cddb' }, gc);
    el('rect', { x: X(PX - G.rOut), y: C.y - C.r, width: 4, height: 2 * C.r, fill: '#55748a' }, gc);
    el('rect', { x: X(PX - G.rOut) + 6, y: C.y - C.r, width: 4, height: 2 * C.r, fill: '#fff', opacity: .85 }, gc);
    el('rect', { x: X(PX - G.rIn) - 1.2, y: C.y - C.r, width: 1.6, height: 2 * C.r, fill: '#7c97aa' }, gc);
    // retícula: altura del ojo (marcas en los bordes, sin tapar el menisco)
    el('line', { x1: C.x - C.r, y1: C.y, x2: C.x + C.r, y2: C.y, stroke: P.rotulo, 'stroke-width': 1, opacity: .38, 'stroke-dasharray': '3 5' }, gc);
    el('path', { d: `M${C.x + C.r} ${C.y} l-30 0 M${C.x + C.r - 34} ${C.y} l10 -5.5 l0 11 z`, stroke: P.rotulo, 'stroke-width': 2.2, fill: P.rotulo }, gc);
    el('circle', { cx: C.x, cy: C.y, r: C.r, fill: 'none', stroke: P.anillo, 'stroke-width': 2.4 }, g);
    el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: 'none', stroke: '#bcc6ce' }, g);
    el('path', { d: `M${C.x - C.r * .78} ${C.y - C.r * .5} A${C.r - 9} ${C.r - 9} 0 0 1 ${C.x - C.r * .2} ${C.y - C.r + 12}`, fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: .75, 'stroke-linecap': 'round' }, g);
    if (atenuada && !inclinada) {
        const lineas = inclinada ? [i18n.t('Pon la probeta vertical'), i18n.t('para leer el volumen')] : [i18n.t('Echa agua para'), i18n.t('leer el volumen')];
        el('rect', { x: C.x - 104, y: C.y - 30, width: 208, height: 60, rx: 10, fill: '#fff', opacity: .94, stroke: '#b7c3cd' }, g);
        lineas.forEach((s, i) => txt(g, C.x, C.y - 5 + i * 21, s, { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 650, fill: '#14202b' }));
    }
}

// ── Chorro, gotas, salpicaduras y charcos ──────────────────
function renderFx() {
    let g = capa.chorro; vaciar(g);
    const f = E.frasco;
    if (f.vertiendo) {
        const tx = f.x + PICO.dx, ty = f.y + PICO.dy + 2, yFin = Math.min(Y0, yML(E.nivelVis));
        if (f.modo === 'chorro') {
            el('path', { d: `M${tx} ${ty} Q${tx - 2} ${ty + 30} ${tx - 1.5} ${yFin}`, fill: 'none', stroke: '#4f9fd8', 'stroke-width': 3.2, 'stroke-linecap': 'round', opacity: .85 }, g);
            el('path', { d: `M${tx - .8} ${ty + 4} Q${tx - 2.6} ${ty + 30} ${tx - 2.2} ${yFin}`, fill: 'none', stroke: '#e6f4fd', 'stroke-width': 1, opacity: .8 }, g);
        }
    }
    g = capa.fx; vaciar(g);
    E.charcos.forEach(c => el('ellipse', { cx: c.x, cy: APOYO + 1, rx: c.w, ry: 2.6, fill: '#5aa9e0', opacity: .55 }, g));
    E.fx.forEach(p => {
        if (p.tipo === 'gota') gotaLagrima(g, p.x, p.y, p.s || .8);
        else if (p.tipo === 'salpica') gotaLagrima(g, p.x, p.y, p.s || 1);
    });
}

// ── Trozos fuera de la probeta ─────────────────────────────
// Cada trozo tiene su propio grupo, que no se destruye: así conserva el foco del teclado.
const grupoTrozo = [];
function sitioBandeja(i) {
    const n = E.trozos.length;
    if (n === 1) return { x: BANDEJA_X, tumbado: true };
    if (n === 2) return i === 0 ? { x: BANDEJA_X - 32, tumbado: false } : { x: BANDEJA_X + 32, tumbado: false };
    return { x: BANDEJA_X + (i - 1) * 46, tumbado: false };
}
// Giro del trozo según dónde descansa: tumbado (90°) o de pie (0°). Es siempre el
// mismo trozo, con la misma forma: al cogerlo se ve cómo gira, no cambia de forma.
function giroDe(tr, lugar) {
    if (lugar === 'bandeja') return sitioBandeja(E.trozos.indexOf(tr)).tumbado ? 90 : 0;
    if (lugar === 'balanza') return tr.h > 74 ? 90 : 0;
    return 0;
}
// Dibuja el trozo apoyado en (x, y) con su giro actual; devuelve la caja que ocupa.
function trozoGirado(g, x, y, tr, gotas) {
    const a = (tr.giro || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
    const ancho = tr.w * c + tr.h * sn, alto = tr.h * c + tr.w * sn;
    const gg = el('g', { transform: `translate(${x} ${y - alto / 2}) rotate(${tr.giro || 0})` }, g);
    trozo(gg, 0, tr.h / 2, tr.w, tr.h, { forma: tr.forma, borde: true, gotas });
    return [x - ancho / 2, y - alto, ancho, alto];
}
function renderPiezas() {
    E.trozos.forEach((tr, i) => {
        let g = grupoTrozo[i];
        if (!g) {
            g = grupoTrozo[i] = el('g', { class: 'coger', tabindex: 0, role: 'button', 'data-trozo': i }, capa.piezas);
        }
        vaciar(g);
        g.removeAttribute('transform');
        g.setAttribute('aria-label', rotuloTrozo(tr));
        const varios = E.trozos.length > 1;
        const gotas = Math.ceil(tr.mojada * 4);
        let caja;   // zona para el dedo y recuadro de foco
        if (tr.giro == null) tr.giro = giroDe(tr, tr.lugar);
        if (tr.lugar === 'bandeja') {
            const s = sitioBandeja(i), y = APOYO - 16;
            caja = trozoGirado(g, s.x, y, tr, gotas);
            if (varios) etiquetaTrozo(g, s.x, caja[1] - 16, tr.id);
        } else if (tr.lugar === 'balanza') {
            const x = BAL.cx + 2, y = BAL.platoY - 1.5;
            const ancho = tr.giro > 45 ? tr.h : tr.w;
            el('ellipse', { cx: x, cy: BAL.platoY, rx: ancho / 2 + 4, ry: 2.4, fill: '#141c23', opacity: .4, filter: 'url(#fS2)' }, g);
            caja = trozoGirado(g, x, y, tr, gotas);
            if (varios) etiquetaTrozo(g, x + caja[2] / 2 + 16, y - caja[3] / 2, tr.id);
        } else if (tr.lugar === 'probeta') {
            // El dibujo va dentro de la probeta (renderInterior); aquí, solo la zona para cogerlo
            g.setAttribute('transform', E.tilt ? `rotate(${-E.tilt} ${PX - G.pie} ${APOYO})` : '');
            caja = [PX - G.rIn, tr.py - tr.h, 2 * G.rIn, tr.h];
        } else {   // en la mano o moviéndose
            const gm = el('g', { filter: 'url(#fMano)' }, g);
            caja = trozoGirado(gm, tr.x, tr.y, tr, gotas);
        }
        const m = 7;
        el('rect', { x: caja[0] - m, y: caja[1] - m, width: caja[2] + 2 * m, height: caja[3] + 2 * m, fill: 'transparent' }, g);
        el('rect', { class: 'foco', x: caja[0] - m, y: caja[1] - m, width: caja[2] + 2 * m, height: caja[3] + 2 * m, rx: 8, fill: 'none', stroke: PAL === PALETAS.oscuro ? '#7fd0f2' : '#005a80', 'stroke-width': 3 }, g);
    });
    while (grupoTrozo.length > E.trozos.length) grupoTrozo.pop().remove();
}
function etiquetaTrozo(g, x, y, letra) {
    el('circle', { cx: x, cy: y, r: 11, fill: '#fff', stroke: '#3a4855', 'stroke-width': 1.2 }, g);
    txt(g, x, y + 5, letra, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14202b' });
}

// Todo lo que no cambia mientras se trabaja (se rehace al cambiar de tema, de muestra o de probeta)
function dibujarBanco() {
    gradientes();
    dibujarFondo();
    dibujarTabla();
    dibujarBandeja();
    dibujarBalanza();
    dibujarFrasco();
    dibujarProbeta();
    dibujarOjo();
    colocarFrasco();
    renderPantalla();
    renderInterior();
    renderVista();
    renderFx();
    renderPiezas();
}
