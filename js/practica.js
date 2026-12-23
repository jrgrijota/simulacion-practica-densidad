'use strict';
// ============================================================
//  Densidad de un sólido · práctica de laboratorio
//  Estado y manejo del banco. El dibujo está en banco.js y el
//  guion y el cuaderno, en cuaderno.js.
//
//  Criterio: nada de ruido oculto. Cada error tiene una causa que
//  se ve (paralaje, burbujas, gota, derrame, enrase) y a eso se
//  suma la incertidumbre propia del instrumento.
// ============================================================

const REDUCIDO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CLAVE_TEMA = 'sim-practica-densidad-tema';

// ── Estado ─────────────────────────────────────────────────
const E = {
    nivel: 'guiada',            // 'guiada' | 'libre'
    curso: 'eso',               // 'eso' | 'bach'
    maxTrozos: 3,
    cap: 100,
    tema: 'claro',
    def: null,                  // muestra: de práctica (P1–P8) en el nivel guiado; numerada (1–30) en el libre
    fijo: false,                // enlace del docente: nivel, curso y muestra fijados
    reserva: [],                // los tres trozos de este intento
    trozos: [],                 // los que ya están en el banco
    tz: 0,                      // trozo que se está midiendo
    papel: false,               // hay papel de filtro en la bandeja
    bal: {},
    agua: 0,                    // mL de agua en la probeta
    nivelVis: 0,                // nivel que se ve (se anima hacia el real)
    onda: 0,                    // ondulación de la superficie, que se amortigua
    tilt: 0, tiltObj: 0,        // inclinación de la probeta (grados)
    frasco: { x: FRASCO_REPOSO.x, y: FRASCO_REPOSO.y, modo: 'gotas', vertiendo: false, arrastra: false, porVerter: 0, ir: false, volverEn: 0, tGota: 0 },
    ojo: 0,                     // altura del ojo (px del banco)
    fx: [], charcos: [],
    aviso: null,                // { txt, t }
    foco: 'balanza',            // instrumento que se ha tocado el último: decide qué estado se muestra
    error: null,                // error pendiente de mostrar { tipo, t }
    bloqueado: false,
    estacion: 'balanza',        // en el móvil, parte del banco que se ve
};
let ahora = 0;

const trozoEn = lugar => E.trozos.find(t => t.lugar === lugar);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;

function rotuloTrozo(tr) {
    const donde = { bandeja: 'en la bandeja', balanza: 'en el plato de la balanza', probeta: 'dentro de la probeta', mano: 'en la mano', anim: 'moviéndose' }[tr.lugar];
    return i18n.t('Trozo {id} de la muestra, {donde}. Flechas izquierda y derecha: llevarlo a la bandeja, a la balanza o a la probeta.', { id: tr.id, donde: i18n.t(donde) });
}

// ── Parámetros del enlace ──────────────────────────────────
function leerParametros() {
    const p = new URLSearchParams(location.search);
    if (p.get('nivel') === 'libre') E.nivel = 'libre';
    else if (!p.get('nivel') && /^\d+$/.test(p.get('muestra') || '')) E.nivel = 'libre';   // enlaces antiguos con muestra numerada
    if (/^bach/i.test(p.get('curso') || '')) E.curso = 'bach';
    const pedida = buscarMuestra(p.get('muestra'));
    E.def = pedida || alAzar();
    E.fijo = p.get('fijo') === '1' && !!pedida;   // sin muestra válida no se fija nada
    const c = parseInt(p.get('probeta'), 10);
    if (PROBETAS[c] && E.nivel === 'libre') E.cap = c;
    const tz = parseInt(p.get('trozos'), 10);
    if (tz >= 1 && tz <= 3) E.maxTrozos = tz;
    let tema = p.get('tema');
    const valido = t => ['claro', 'oscuro', 'contraste'].includes(t);
    if (!valido(tema)) { try { tema = localStorage.getItem(CLAVE_TEMA); } catch (e) { tema = null; } }
    if (valido(tema)) E.tema = tema;
}
// Guiada usa muestras de práctica; Libre, las 30 numeradas de la clave del profesor
const listaMuestras = () => E.nivel === 'guiada' ? MUESTRAS_PRACTICA : MUESTRAS;
function buscarMuestra(v) {
    const s = String(v == null ? '' : v).toUpperCase();
    return listaMuestras().find(m => String(m.n) === s) || (E.nivel === 'guiada' && listaMuestras().find(m => String(m.num) === s)) || null;
}
function alAzar() {
    const l = listaMuestras().filter(m => m !== E.def);
    return l[Math.floor(Math.random() * l.length)];
}
const nombreMuestra = d => d.practica ? i18n.t('Muestra {n}', { n: d.n }) : i18n.t('Muestra n.º {n}', { n: d.n });
function rellenarMuestras() {
    const sel = document.getElementById('select-muestra');
    sel.innerHTML = '';
    listaMuestras().forEach(m => { const o = document.createElement('option'); o.value = m.n; o.textContent = nombreMuestra(m) + (m.practica ? ' · ' + i18n.t('práctica') : ''); sel.appendChild(o); });
    sel.value = String(E.def.n);
}
function enlaceClase() {
    const u = new URL(location.href);
    const p = new URLSearchParams();
    if (i18n.lang !== 'es') p.set('lang', i18n.lang);
    p.set('nivel', E.nivel); p.set('curso', E.curso); p.set('muestra', E.def.n);
    if (E.nivel === 'libre' && E.cap !== 100) p.set('probeta', E.cap);
    if (E.maxTrozos !== 3) p.set('trozos', E.maxTrozos);
    p.set('fijo', 1);
    u.search = p.toString(); u.hash = '';
    return u.toString();
}

// ── Empezar ────────────────────────────────────────────────
function nuevoTrozo(base) {
    return Object.assign({}, base, {
        lugar: 'bandeja', x: 0, y: 0, mojada: 0, aguaPegada: (4 + Math.floor(Math.random() * 6)) / 10,
        burbujas: [], px: PX, py: Y0, ang: 0, mov: null,
    });
}
function reiniciar() {
    geometria(E.cap);
    E.reserva = generarTrozos(E.def);
    E.trozos = [nuevoTrozo(E.reserva[0])];
    E.tz = 0;
    E.papel = false;
    E.bal = { on: false, prueba: false, tOn: 0, deriva: (2 + Math.floor(Math.random() * 4)) / 10, tara: 0, tarada: false, taradaVacia: false, mostrado: 0, objetivo: 0, estable: true, tCambio: -1e9, tRuido: 0 };
    E.agua = 0; E.nivelVis = 0; E.onda = 0; E.tilt = 0; E.tiltObj = 0;
    Object.assign(E.frasco, { x: FRASCO_REPOSO.x, y: FRASCO_REPOSO.y, vertiendo: false, arrastra: false, porVerter: 0, ir: false, volverEn: 0 });
    E.ojo = yML(E.cap / 2);
    E.fx = []; E.charcos = [];
    E.aviso = null; E.foco = 'balanza'; E.error = null;
    ocultarError();
    cuadernoNuevo();
    dibujarBanco();
    moverOjo(E.ojo, false); E.foco = 'balanza';
    actualizarMandos();
    actualizarInterfaz();
}
function elegirMuestra(n) {
    E.def = buscarMuestra(n) || alAzar();
    document.getElementById('select-muestra').value = String(E.def.n);
    reiniciar();
}
function sacarOtroTrozo() {
    if (E.trozos.length >= E.maxTrozos) return false;
    E.trozos.push(nuevoTrozo(E.reserva[E.trozos.length]));
    E.tz = E.trozos.length - 1;
    renderPiezas();
    anunciar(i18n.t('Trozo {id} en la bandeja.', { id: E.trozos[E.tz].id }));
    return true;
}

// ── Avisos y estado ────────────────────────────────────────
function aviso(texto) {
    E.aviso = { txt: texto, t: ahora };
    anunciar(texto);
}
let ultimoAnuncio = '';
function anunciar(texto) {
    const a = document.getElementById('anuncio');
    a.textContent = texto === ultimoAnuncio ? texto + ' ' : texto;
    ultimoAnuncio = a.textContent;
}
// Diferencia de alturas entre el ojo y el menisco, en mL (positiva: ojo por encima)
function ojoSobreMenisco() { return (yML(E.nivelVis) - E.ojo) / G.ml; }
function ojoBien() { return Math.abs(ojoSobreMenisco()) <= 0.5 * G.p.div; }

function estadoChip() {
    if (E.aviso && ahora - E.aviso.t < 7000) return { txt: E.aviso.txt, tipo: 'aviso' };
    if (E.foco === 'balanza') {
        if (!E.bal.on) return null;
        if (E.bal.prueba || !E.bal.estable) return { txt: i18n.t('Estabilizando…'), tipo: 'info' };
        return { txt: '✓ ' + i18n.t('Balanza estable'), tipo: 'ok' };
    }
    if (E.tilt > 0.5) return { txt: i18n.t('Probeta inclinada'), tipo: 'info' };
    if (E.nivel !== 'guiada' || E.nivelVis < 0.05) return null;
    const d = ojoSobreMenisco();
    if (Math.abs(d) <= 0.5 * G.p.div) return { txt: '✓ ' + i18n.t('Ojo a la altura del menisco'), tipo: 'ok' };
    const ventana = LENTE.r / LENTE.z / G.ml;
    if (Math.abs(d) * 2 / 3 > ventana) return { txt: i18n.t('Lleva el ojo hasta la altura del agua'), tipo: 'info' };
    return { txt: i18n.t(d > 0 ? 'Ojo por encima del menisco: error de paralaje' : 'Ojo por debajo del menisco: error de paralaje'), tipo: 'info' };
}
let chipAnterior = '';
function renderChip() {
    const c = estadoChip(), chip = document.getElementById('chip');
    const clave = c ? c.tipo + c.txt : '';
    if (clave === chipAnterior) return;
    chipAnterior = clave;
    chip.hidden = !c;
    if (c) { chip.textContent = c.txt; chip.className = 'estado' + (c.tipo === 'ok' ? '' : ' ' + c.tipo); }
}

// ── Balanza ────────────────────────────────────────────────
function cargaBalanza() {
    const tr = trozoEn('balanza');
    return tr ? tr.masa + tr.mojada * tr.aguaPegada : 0;
}
function lecturaBalanza() { return r1(cargaBalanza() + E.bal.deriva - E.bal.tara); }
function pulsarOn() {
    const b = E.bal;
    E.foco = 'balanza';
    b.on = !b.on;
    if (b.on) {
        b.prueba = true; b.tOn = ahora; b.tara = 0; b.tarada = false; b.taradaVacia = false;
        b.objetivo = lecturaBalanza(); b.mostrado = b.objetivo; b.estable = false;
        anunciar(i18n.t('Balanza encendida.'));
        if (E.nivel === 'guiada' && trozoEn('balanza')) aviso(i18n.t('Has encendido la balanza con la muestra en el plato. Quítala, espera a que se estabilice y pulsa TARA.'));
    } else anunciar(i18n.t('Balanza apagada.'));
    marcarTecla('on');
}
function pulsarTara() {
    const b = E.bal;
    E.foco = 'balanza';
    marcarTecla('tara');
    if (!b.on) { aviso(i18n.t('La balanza está apagada: enciéndela con la tecla ON.')); return; }
    if (b.prueba) return;
    b.tara = r1(cargaBalanza() + b.deriva);
    b.tarada = true;
    b.taradaVacia = !trozoEn('balanza');
    b.tCambio = ahora - 500;
    if (b.taradaVacia) anunciar(i18n.t('Balanza a cero.'));
    else if (E.nivel === 'guiada') aviso(i18n.t('Has tarado con la muestra en el plato: la balanza la descuenta y marca cero. Quítala y vuelve a pulsar TARA.'));
}
function marcarTecla(id) {
    const k = svg.querySelector(`[data-tecla="${id}"]`);
    if (!k) return;
    k.classList.add('pulsada');
    setTimeout(() => k.classList.remove('pulsada'), 150);
}
function avanzarBalanza() {
    const b = E.bal;
    if (!b.on) return;
    if (b.prueba) { if (ahora - b.tOn > 700) { b.prueba = false; b.tCambio = ahora; anunciar(i18n.t('La balanza marca {v} gramos.', { v: i18n.num(lecturaBalanza(), 1) })); } else return; }
    const obj = lecturaBalanza();
    if (obj !== b.objetivo) { b.objetivo = obj; b.tCambio = ahora; }
    const dt = ahora - b.tCambio;
    const estable = dt > 900;
    if (!estable) {
        // La cifra cambia dos o tres veces antes de quedarse fija
        if (ahora - b.tRuido > 230) { b.tRuido = ahora; b.mostrado = r1(obj + (Math.random() < .5 ? -1 : 1) * (1 + Math.floor(Math.random() * 3)) / 10 * (1 - dt / 900)); }
    } else if (b.mostrado !== obj || !b.estable) {
        b.mostrado = obj;
        if (!b.estable && cargaBalanza() > 0) anunciar(i18n.t('La balanza marca {v} gramos.', { v: i18n.num(obj, 1) }));
    }
    b.estable = estable;
}

// ── Agua y nivel ───────────────────────────────────────────
// Nivel real (mL): el agua más lo que desplazan la muestra sumergida y las burbujas pegadas
function nivelReal() {
    const tr = trozoEn('probeta');
    if (!tr) return E.agua;
    const burb = tr.burbujas.reduce((s, b) => s + b.ml, 0);
    const lleno = E.agua + tr.vol + burb;
    if (yML(lleno) <= tr.py - tr.h) return lleno;                 // cubierta del todo
    const k = tr.vol * G.ml / tr.h;                                // sección de la muestra / sección del tubo
    const L = (E.agua + tr.vol * (tr.py - Y0) / tr.h) / (1 - k);
    return Math.max(E.agua, L);
}
function cubierta(tr) { return yML(nivelReal()) <= tr.py - tr.h + 0.5; }

function avanzarAgua(dt) {
    const real = nivelReal();
    // derrame por el borde
    if (real > G.borde && !E.error && !E.bloqueado) {
        E.agua -= real - G.borde + 1.5;
        E.charcos.push({ x: PX - G.pie - 16, w: 22 }, { x: PX + G.pie + 14, w: 18 });
        for (let i = 0; i < 8; i++) E.fx.push({ tipo: 'salpica', x: PX + (i % 2 ? 1 : -1) * (G.rOut + 3), y: G.yBoca + 10 + i * 12, vx: (i % 2 ? 1 : -1) * 20, vy: 60, s: 1, vida: 1.6 });
        E.frasco.porVerter = 0;
        E.error = { tipo: 'rebose', t: ahora };
    }
    const dif = real - E.nivelVis;
    if (Math.abs(dif) > 0.004) {
        E.nivelVis += dif * Math.min(1, dt * (REDUCIDO ? 60 : 9));
        if (Math.abs(real - E.nivelVis) < 0.004) E.nivelVis = real;
        sucio.interior = sucio.vista = true;
    }
    if (E.onda > 0) { E.onda = Math.max(0, E.onda - dt * 1.6); sucio.interior = true; }
}

function ponerEstacion(e) {
    if (E.estacion === e) return;
    E.estacion = e;
    document.body.dataset.estacion = e;
    document.querySelectorAll('[data-estacion]').forEach(b => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.dataset.estacion === e); });
    ajustar();
}

// ── Frasco lavador ─────────────────────────────────────────
function posicionVerter() { return { x: PX - PICO.dx, y: G.yBoca - 14 - PICO.dy }; }
function picoSobreBoca() {
    const tx = E.frasco.x + PICO.dx, ty = E.frasco.y + PICO.dy;
    return Math.abs(tx - PX) <= G.rIn - 1 && ty > G.yBoca - 90 && ty < G.yBoca + 30;
}
function echarConBoton() {
    const f = E.frasco;
    E.foco = 'probeta';
    if (E.tilt > 0.5 || E.tiltObj) { aviso(i18n.t('Pon la probeta vertical antes de echar agua.')); return; }
    f.ir = true; f.volverEn = 0;
    f.porVerter += f.modo === 'chorro' ? G.p.caudal / 2 : 0.1;
}
function avanzarFrasco(dt) {
    const f = E.frasco, antes = f.vertiendo;
    if (!f.arrastra) {
        const dest = f.ir ? posicionVerter() : FRASCO_REPOSO;
        const dx = dest.x - f.x, dy = dest.y - f.y, d = Math.hypot(dx, dy);
        if (d > 0.5) {
            const paso = Math.min(d, (REDUCIDO ? 5000 : 900) * dt);
            f.x += dx / d * paso; f.y += dy / d * paso;
            sucio.frasco = true;
        } else if (d > 0) { f.x = dest.x; f.y = dest.y; sucio.frasco = true; }
    }
    const enSitio = picoSobreBoca() && E.tilt < 0.5 && !E.bloqueado && !E.error;
    let vierte = false;
    if (enSitio && f.arrastra) vierte = true;
    else if (enSitio && f.ir && f.porVerter > 0) vierte = true;
    if (vierte) {
        if (f.modo === 'chorro') {
            let v = G.p.caudal * dt;
            if (!f.arrastra) { v = Math.min(v, f.porVerter); f.porVerter -= v; }
            E.agua += v;
        } else if (ahora - f.tGota > 280) {
            f.tGota = ahora;
            E.agua = Math.round((E.agua + 0.1) * 1000) / 1000;
            if (!f.arrastra) f.porVerter = Math.max(0, f.porVerter - 0.1);
            E.fx.push({ tipo: 'gota', x: f.x + PICO.dx - 1, y: f.y + PICO.dy + 6, vx: 0, vy: 260, s: .8, vida: 2, hastaAgua: true });
        }
        if (f.porVerter < 1e-6) f.porVerter = 0;
        sucio.fx = true;
    }
    f.vertiendo = vierte;
    if (f.ir && !f.arrastra && f.porVerter <= 0) {
        if (!f.volverEn) f.volverEn = ahora + 1100;
        else if (ahora > f.volverEn) { f.ir = false; f.volverEn = 0; }
    }
    if (antes && !vierte) alTerminarDeVerter();
    if (antes !== vierte) sucio.fx = true;
}
function alTerminarDeVerter() {
    const real = nivelReal();
    if (real > G.cap + 0.05 && !E.error) {
        if (trozoEn('probeta')) E.error = { tipo: 'encima', t: ahora };
        else aviso(i18n.t('El agua pasa de la última raya: ahí no se puede leer. Vacía la probeta y echa menos.'));
    }
    anunciar(i18n.t('Agua en la probeta, cerca de {v} mL.', { v: Math.round(real / (G.p.etiqueta / 2)) * (G.p.etiqueta / 2) }));
}
function vaciarProbeta() {
    E.foco = 'probeta';
    if (trozoEn('probeta')) { aviso(i18n.t('Saca antes la muestra de la probeta.')); return; }
    if (E.agua <= 0) return;
    E.agua = 0;
    anunciar(i18n.t('Probeta vacía.'));
}

// ── Probeta: inclinar y golpecitos ─────────────────────────
function inclinar() {
    E.foco = 'probeta';
    if (E.frasco.vertiendo) return;
    E.tiltObj = E.tiltObj ? 0 : INCLINACION;
    actualizarMandos();
    anunciar(i18n.t(E.tiltObj ? 'Probeta inclinada: la muestra resbalará por la pared.' : 'Probeta vertical.'));
}
function golpecitos() {
    E.foco = 'probeta';
    if (E.tilt > 0.5) return;
    E.golpe = ahora;
    E.onda = Math.max(E.onda, .35);
    const tr = trozoEn('probeta');
    if (tr && tr.burbujas.length && !tr.mov) {
        const b = tr.burbujas.pop();
        E.fx.push({ tipo: 'burbuja', x: tr.px + b.u * tr.w, y: tr.py - b.v * tr.h, r: b.r, vx: 0, vy: -150, vida: 3 });
        anunciar(tr.burbujas.length ? i18n.t('Se ha soltado una burbuja. Quedan {n}.', { n: tr.burbujas.length }) : i18n.t('Se ha soltado la última burbuja.'));
    } else anunciar(i18n.t('Golpecitos en la probeta.'));
    sucio.interior = true;
}

// ── Mover los trozos ───────────────────────────────────────
function anclaje(tr, lugar) {
    if (lugar === 'bandeja') return { x: sitioBandeja(E.trozos.indexOf(tr)).x, y: APOYO - 16 };
    if (lugar === 'balanza') return { x: BAL.cx + 2, y: BAL.platoY - 1.5 };
    const boca = girado(PX, G.yBoca - 6);
    return { x: boca.x, y: boca.y };
}
function cabe(tr) { return tr.w * 1.12 + 3 <= 2 * G.rIn; }

function coger(tr) {
    // Al salir del agua se lleva agua pegada
    if (tr.lugar === 'probeta') {
        const mojado = yML(E.nivelVis) < tr.py;
        const p = girado(tr.px, tr.py - tr.h / 2);
        tr.x = p.x; tr.y = p.y + tr.h / 2;
        tr.burbujas = [];
        if (mojado) { tr.mojada = 1; E.papel = true; E.agua = Math.max(0, E.agua - tr.aguaPegada); dibujarBandeja(); }
        sucio.interior = true;
    } else if (tr.lugar !== 'mano' && tr.lugar !== 'anim') {
        const a = anclaje(tr, tr.lugar); tr.x = a.x; tr.y = a.y;
    }
    tr.origen = tr.lugar === 'mano' || tr.lugar === 'anim' ? (tr.origen || 'bandeja') : tr.lugar;
    tr.lugar = 'mano';
    tr.mov = null;
}

// Lleva el trozo por el aire hasta un sitio (teclado, o vuelta a su sitio)
function llevar(tr, destino) {
    if (tr.lugar === 'anim') return;
    if (tr.lugar !== 'mano') coger(tr);
    const a = anclaje(tr, destino);
    tr.lugar = 'anim';
    tr.mov = { x0: tr.x, y0: tr.y, x1: a.x, y1: a.y, t: 0, dur: REDUCIDO ? 0.01 : 0.7, destino, g0: tr.giro || 0, g1: giroDe(tr, destino) };
}
function avanzarTrozos(dt) {
    E.trozos.forEach(tr => {
        if (tr.lugar === 'anim' && tr.mov) {
            const m = tr.mov; m.t += dt / m.dur;
            const s = Math.min(1, m.t), e = s * s * (3 - 2 * s);
            const alto = Math.min(m.y0, m.y1) - 40;
            tr.x = m.x0 + (m.x1 - m.x0) * e;
            tr.y = s < .5 ? m.y0 + (alto - m.y0) * (1 - Math.pow(1 - 2 * s, 2)) : alto + (m.y1 - alto) * Math.pow(2 * s - 1, 2);
            tr.giro = m.g0 + (m.g1 - m.g0) * e;
            sucio.piezas = true;
            if (s >= 1) { tr.mov = null; llegar(tr, m.destino); }
        } else if (tr.lugar === 'probeta' && tr.mov) {
            // Dentro de la probeta: resbala por la pared (inclinada) o cae (vertical)
            const m = tr.mov; m.t += dt;
            const antes = tr.py;
            if (m.tipo === 'resbala') {
                const s = Math.min(1, m.t / m.dur), e = 1 - Math.pow(1 - s, 2.2);
                tr.py = m.y0 + (Y0 + 1 - m.y0) * e;
                if (s >= 1) { tr.mov = null; tr.py = Y0 + 1; E.enderezar = ahora + 350; anunciar(i18n.t('El trozo ha resbalado hasta el fondo sin salpicar.')); }
            } else {
                m.v += 2600 * dt; tr.py = Math.min(Y0 + 1, tr.py + m.v * dt);
                if (tr.py >= Y0 + 1) tr.mov = null;
            }
            const ySup = yML(E.nivelVis);
            if (E.agua > 0.5 && antes < ySup && tr.py >= ySup) alTocarAgua(tr, m.tipo);
            sucio.interior = sucio.piezas = true;
        }
        // En la mano se pone de pie; al dejarlo, se tumba si le toca
        if (tr.lugar !== 'anim' && tr.lugar !== 'probeta') {
            const obj = giroDe(tr, tr.lugar), paso = (REDUCIDO ? 9000 : 420) * dt;
            if (tr.giro == null) tr.giro = obj;
            if (tr.giro !== obj) { tr.giro = Math.abs(obj - tr.giro) <= paso ? obj : tr.giro + Math.sign(obj - tr.giro) * paso; sucio.piezas = true; }
        } else if (tr.lugar === 'probeta') tr.giro = 0;
        // secado sobre el papel de filtro
        if (tr.mojada > 0 && tr.lugar === 'bandeja') {
            const g0 = Math.ceil(tr.mojada * 4);
            tr.mojada = Math.max(0, tr.mojada - dt / 5);
            if (Math.ceil(tr.mojada * 4) !== g0) { sucio.piezas = true; if (tr.mojada === 0) anunciar(i18n.t('El trozo {id} ya está seco.', { id: tr.id })); }
        }
    });
    if (E.enderezar && ahora > E.enderezar) { E.enderezar = 0; if (E.tiltObj) { E.tiltObj = 0; actualizarMandos(); } }
}
function alTocarAgua(tr, tipo) {
    E.onda = .5;
    if (tipo === 'cae') {
        // Salpica: se pierde agua y la medida ya no vale
        const perdida = 2 + Math.random() * 2;
        E.agua = Math.max(0, E.agua - perdida);
        for (let i = 0; i < 12; i++) {
            const a = -Math.PI / 2 + (i - 5.5) * .22;
            E.fx.push({ tipo: 'salpica', x: PX + (i - 5.5) * 3, y: G.yBoca, vx: Math.cos(a) * (140 + Math.random() * 120), vy: Math.sin(a) * (180 + Math.random() * 140), s: .8 + Math.random() * .5, vida: 2.2, suelo: true });
        }
        E.error = { tipo: 'caida', t: ahora };
    } else {
        // Quedan burbujas pegadas, que cuentan como volumen hasta que se sueltan
        const n = 2 + Math.floor(Math.random() * 2);
        tr.burbujas = [];
        for (let i = 0; i < n; i++) {
            const ml = n === 2 ? 0.45 + Math.random() * 0.15 : 0.3 + Math.random() * 0.12;
            tr.burbujas.push({ ml, r: Math.cbrt(3 * ml * 1000 / (4 * Math.PI)) * K, u: (i % 2 ? .36 : -.22), v: .22 + i * .26 + Math.random() * .08 });
        }
    }
}

function llegar(tr, destino) {
    const origen = tr.origen || 'bandeja';
    const volver = (texto) => { if (texto) aviso(texto); tr.lugar = 'mano'; llevar(tr, origen === destino || origen === 'probeta' ? 'bandeja' : origen); };
    if (destino === 'balanza') {
        E.foco = 'balanza';
        const otro = trozoEn('balanza');
        if (otro && otro !== tr) return volver(i18n.t('Ya hay un trozo en el plato de la balanza.'));
        tr.lugar = 'balanza';
        if (E.nivel === 'guiada' && tr.mojada > 0 && E.bal.on) aviso(i18n.t('La muestra está mojada: el agua que lleva pegada también pesa.'));
        anunciar(i18n.t('Trozo {id} en el plato de la balanza.', { id: tr.id }));
    } else if (destino === 'probeta') {
        E.foco = 'probeta';
        const otro = trozoEn('probeta');
        if (otro && otro !== tr) return volver(i18n.t('Ya hay un trozo dentro de la probeta.'));
        if (!cabe(tr)) return volver(i18n.t('El trozo no cabe por la boca de esta probeta. Elige una probeta más ancha.'));
        if (E.frasco.vertiendo) return volver('');
        const inclinada = E.tilt > INCLINACION * .6;
        tr.lugar = 'probeta';
        tr.px = inclinada ? PX - G.rIn + tr.w * .56 + 3 : PX + 3;
        tr.ang = -6;
        tr.py = G.yBoca + tr.h * .6;
        tr.mov = inclinada ? { tipo: 'resbala', t: 0, y0: tr.py, dur: REDUCIDO ? 0.05 : 1.7 } : { tipo: 'cae', t: 0, v: 200 };
        if (!inclinada && E.agua < 0.5 && E.nivel === 'guiada') aviso(i18n.t('En seco no salpica, pero con agua sí: mete la muestra con la probeta inclinada.'));
        sucio.interior = true;
    } else {
        tr.lugar = 'bandeja';
        if (tr.mojada > 0) { E.papel = true; dibujarBandeja(); anunciar(i18n.t('Trozo {id} sobre el papel de filtro: se está secando.', { id: tr.id })); }
    }
    tr.origen = null;
    sucio.piezas = true;
    if (document.body.classList.contains('movil')) ponerEstacion(destino === 'probeta' ? 'probeta' : E.estacion);
}
// Al soltar con el ratón o con el dedo: ¿dónde ha quedado?
function soltar(tr) {
    const cx = tr.x, cy = tr.y - tr.h / 2;
    const boca = girado(PX, G.yBoca), fondo = girado(PX, Y0);
    // distancia al eje de la probeta (también inclinada)
    const ex = fondo.x - boca.x, ey = fondo.y - boca.y, l2 = ex * ex + ey * ey;
    const s = ((cx - boca.x) * ex + (cy - boca.y) * ey) / l2;
    const dEje = Math.abs((cx - boca.x) * ey - (cy - boca.y) * ex) / Math.sqrt(l2);
    let destino = null;
    if (dEje < G.rOut + 22 && s > -0.45 && s < 1) destino = 'probeta';
    else if (Math.abs(cx - BAL.cx) < 125 && tr.y > BAL.platoY - 170 && tr.y < BAL.platoY + 40) destino = 'balanza';
    else if (Math.abs(cx - BANDEJA_X) < 95 && tr.y > APOYO - 190) destino = 'bandeja';
    if (!destino) {
        aviso(i18n.t('Las muestras solo se dejan en la bandeja, en el plato de la balanza o dentro de la probeta.'));
        llevar(tr, tr.origen && tr.origen !== 'probeta' ? tr.origen : 'bandeja');
        return;
    }
    if (destino === 'probeta') { const a = anclaje(tr, 'probeta'); tr.x = a.x; tr.y = a.y; }
    llegar(tr, destino);
}

// ── Errores que obligan a repetir la medida del volumen ────
const ERRORES = {
    caida: {
        titulo: 'Se ha salido agua de la probeta',
        texto: 'Has dejado caer la muestra con la probeta vertical y el agua ha salpicado fuera. Ya no se sabe cuánta agua queda, así que el volumen inicial no vale. Hay que repetir la medida del volumen: echa agua de nuevo y mete la muestra con la probeta inclinada, para que resbale por la pared.',
    },
    rebose: {
        titulo: 'Se ha derramado agua de la probeta',
        texto: 'El agua ha pasado del borde y se ha salido. Con parte del agua fuera ya no se sabe cuánta hay dentro, así que las medidas de volumen no valen. Hay que repetirlas: echa menos agua, de modo que con la muestra dentro no pase de la última raya, o usa una probeta más grande.',
    },
    encima: {
        titulo: 'El agua está por encima de la escala',
        texto: 'El agua ha quedado por encima de la última raya de la probeta. Ahí no hay rayas, así que no se puede leer el volumen. Hay que repetir la medida: echa menos agua, de modo que con la muestra dentro siga por debajo de la última raya, o usa una probeta más grande.',
    },
};
const VINETAS = {
    caida: '<svg viewBox="0 0 160 100"><line class="v-mesa" x1="4" y1="92" x2="156" y2="92"/><rect class="v-vidrio-relleno" x="62" y="22" width="36" height="66"/><rect class="v-agua" x="63" y="52" width="34" height="36"/><polygon class="v-muestra" points="72,41 86,38 91,48 85,57 73,55 68,47"/><path class="v-vidrio" d="M56 22H104M62 22V88H98V22M52 92 58 86H102L108 92"/><path class="v-mov" d="M74 24V32M80 21V30M86 24V32"/><path class="v-gota" transform="translate(48 18) rotate(-40)" d="M0-5C3-1 3.5 3 0 3.5-3.5 3-3-1 0-5Z"/><path class="v-gota" transform="translate(112 14) rotate(40)" d="M0-5C3-1 3.5 3 0 3.5-3.5 3-3-1 0-5Z"/><path class="v-gota" transform="translate(36 36) rotate(-60)" d="M0-5C3-1 3.5 3 0 3.5-3.5 3-3-1 0-5Z"/><path class="v-gota" transform="translate(124 32) rotate(60)" d="M0-5C3-1 3.5 3 0 3.5-3.5 3-3-1 0-5Z"/><ellipse class="v-agua" cx="38" cy="91" rx="12" ry="2.5"/><ellipse class="v-agua" cx="124" cy="91" rx="10" ry="2.5"/></svg>',
    rebose: '<svg viewBox="0 0 160 100"><line class="v-mesa" x1="4" y1="92" x2="156" y2="92"/><rect class="v-vidrio-relleno" x="62" y="14" width="36" height="74"/><rect class="v-agua" x="63" y="16" width="34" height="72"/><path class="v-agua" d="M58 15Q80 4 102 15Z"/><path class="v-chorro" d="M57 15C55 30 56 60 55 86M103 15C105 30 104 60 105 86"/><path class="v-vidrio" d="M56 14H104M62 14V88H98V14M52 92 58 86H102L108 92"/><ellipse class="v-agua" cx="40" cy="91" rx="16" ry="2.8"/><ellipse class="v-agua" cx="120" cy="91" rx="16" ry="2.8"/></svg>',
    encima: '<svg viewBox="0 0 160 100"><line class="v-mesa" x1="4" y1="92" x2="156" y2="92"/><rect class="v-vidrio-relleno" x="62" y="10" width="36" height="78"/><rect class="v-agua" x="63" y="17" width="34" height="71"/><rect class="v-zona" x="63" y="17" width="34" height="9"/><path class="v-raya" d="M62 26H76M62 36H70M62 46H76M62 56H70M62 66H76M62 76H70"/><path class="v-vidrio" d="M56 10H104M62 10V88H98V10M52 92 58 86H102L108 92"/><path class="v-ojo" d="M24 21Q32 14 40 21Q32 28 24 21Z"/><circle class="v-pupila" cx="32" cy="21" r="2.6"/><path class="v-mira" d="M44 21H60"/><text class="v-interroga" x="118" y="27">?</text></svg>',
};
function mostrarError(tipo) {
    const e = ERRORES[tipo];
    document.getElementById('error-vineta').innerHTML = VINETAS[tipo];
    document.getElementById('error-titulo').textContent = i18n.t(e.titulo);
    document.getElementById('error-texto').textContent = i18n.t(e.texto);
    document.getElementById('error-lab').hidden = false;
    E.bloqueado = true;
    soltarArrastre();
    document.getElementById('app').inert = true;
    document.getElementById('error-reiniciar').focus();
}
function ocultarError() {
    const caja = document.getElementById('error-lab');
    if (caja.hidden) return;
    caja.hidden = true;
    E.bloqueado = false;
    document.getElementById('app').inert = false;
}
// Tras el error: probeta vacía, el trozo a secar y las lecturas de volumen de este trozo, borradas
function repetirVolumen() {
    ocultarError();
    E.error = null;
    const tr = trozoEn('probeta');
    if (tr) { tr.lugar = 'bandeja'; tr.mojada = 1; tr.burbujas = []; tr.mov = null; E.papel = true; dibujarBandeja(); }
    E.agua = 0; E.nivelVis = 0; E.charcos = []; E.fx = [];
    E.tiltObj = 0;
    cuadernoRepetirVolumen();
    actualizarMandos();
    sucio.todo = true;
    const b = [...document.querySelectorAll('[data-accion="vaciar"]')].find(n => n.offsetParent !== null);
    if (b) b.focus();
    anunciar(i18n.t('Probeta vacía. El trozo se seca en el papel de filtro.'));
}

// ── Describir la escala (para quien no ve la vista ampliada) ──
function describirEscala() {
    if (E.nivelVis < 0.05) { aviso(i18n.t('La probeta está vacía.')); return; }
    const v = lecturaAparente(), d = G.p.div;
    const abajo = Math.floor(v / d + 1e-6) * d, enRaya = Math.abs(v - Math.round(v / d) * d) < 0.12 * d;
    let texto = enRaya
        ? i18n.t('Desde la altura del ojo, el fondo del menisco se ve en la raya de {a} mL.', { a: Math.round(v / d) * d })
        : i18n.t('Desde la altura del ojo, el fondo del menisco se ve entre la raya de {a} y la de {b} mL.', { a: abajo, b: abajo + d });
    if (!ojoBien()) texto += ' ' + i18n.t(ojoSobreMenisco() > 0 ? 'El ojo está por encima del menisco.' : 'El ojo está por debajo del menisco.');
    aviso(texto);
}
function moverOjo(y, iman) {
    const tope = yML(G.cap) - 8;
    let v = clamp(y, tope, Y0 - 2);
    if (iman && E.nivelVis > 0.05 && Math.abs(v - yML(E.nivelVis)) < 1.3) v = yML(E.nivelVis);
    E.ojo = v;
    E.foco = 'probeta';
    sucio.vista = true;
    const o = capa.ojo;
    o.setAttribute('aria-valuemin', 0); o.setAttribute('aria-valuemax', G.cap);
    o.setAttribute('aria-valuenow', r1(mlY(v)));
    o.setAttribute('aria-valuetext', i18n.t('Ojo a la altura de {v} mL', { v: i18n.num(r1(mlY(v)), 1) }));
}

// ── Bucle ──────────────────────────────────────────────────
const sucio = { todo: true };
let previo = 0, pasoAnterior = -1;
function tic(t) {
    ahora = t;
    const dt = Math.min(0.05, (t - previo) / 1000 || 0);
    previo = t;

    if (E.tilt !== E.tiltObj) {
        const paso = (REDUCIDO ? 2000 : 70) * dt;
        E.tilt = Math.abs(E.tiltObj - E.tilt) <= paso ? E.tiltObj : E.tilt + Math.sign(E.tiltObj - E.tilt) * paso;
        sucio.interior = sucio.vista = sucio.piezas = true;
    }
    avanzarFrasco(dt);
    avanzarTrozos(dt);
    avanzarAgua(dt);
    const lect = E.bal.mostrado, est = E.bal.estable, pr = E.bal.prueba, on = E.bal.on;
    avanzarBalanza();
    if (lect !== E.bal.mostrado || est !== E.bal.estable || pr !== E.bal.prueba || on !== E.bal.on) sucio.pantalla = true;

    // partículas
    if (E.fx.length) {
        const ySup = yML(E.nivelVis);
        E.fx.forEach(p => {
            p.vida -= dt;
            if (p.tipo === 'burbuja') { p.y += p.vy * dt; if (p.y < ySup + p.r) p.vida = 0; sucio.interior = true; }
            else {
                if (p.tipo === 'salpica') p.vy += 900 * dt;
                p.x += p.vx * dt; p.y += p.vy * dt;
                if (p.hastaAgua && p.y > Math.min(ySup, Y0) - 3) p.vida = 0;
                if (p.y > APOYO - 2 && !p.hastaAgua) { p.vida = 0; if (p.suelo && Math.abs(p.x - PX) > G.pie && E.charcos.length < 7) E.charcos.push({ x: p.x, w: 7 + Math.random() * 8 }); }
            }
        });
        E.fx = E.fx.filter(p => p.vida > 0);
        sucio.fx = true;
    }
    // golpecitos: la probeta tiembla un instante
    if (E.golpe) {
        const s = (ahora - E.golpe) / 320;
        capa.probeta.style.transform = s < 1 && !REDUCIDO ? `translateX(${(Math.sin(s * 28) * 2.2 * (1 - s)).toFixed(2)}px)` : '';
        if (s >= 1) E.golpe = 0;
    }
    if (E.error && !E.bloqueado && ahora - E.error.t > 1100) mostrarError(E.error.tipo);

    try {   // un fallo en el cuaderno no debe parar el banco
        cuadernoVigilar();
        const paso = pasoActual();
        if (paso !== pasoAnterior) { pasoAnterior = paso; actualizarInterfaz(); }
    } catch (err) { console.error(err); }

    if (sucio.todo) { sucio.pantalla = sucio.interior = sucio.vista = sucio.fx = sucio.piezas = sucio.frasco = true; sucio.todo = false; }
    if (sucio.pantalla) { renderPantalla(); sucio.pantalla = false; }
    if (sucio.interior) { renderInterior(); sucio.interior = false; }
    if (sucio.vista) { renderVista(); sucio.vista = false; }
    if (sucio.frasco) { colocarFrasco(); sucio.frasco = false; sucio.fx = true; }
    if (sucio.fx) { renderFx(); sucio.fx = false; }
    if (sucio.piezas) { renderPiezas(); sucio.piezas = false; }
    renderChip();
    requestAnimationFrame(tic);
}

// ── Ratón, dedo y teclado ──────────────────────────────────
let arrastre = null;
// Corta cualquier arrastre en curso (al saltar un error): el frasco vuelve a su sitio y el trozo, a la bandeja
function soltarArrastre() {
    const a = arrastre; arrastre = null;
    if (typeof svg !== 'undefined' && svg) svg.querySelectorAll('.cogido').forEach(n => n.classList.remove('cogido'));
    Object.assign(E.frasco, { arrastra: false, ir: false, porVerter: 0 });
    if (a && a.que === 'trozo' && a.tr.lugar === 'mano') llevar(a.tr, 'bandeja');
}   // { que: 'trozo' | 'frasco' | 'ojo', ... }
function puntoBanco(e) {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
}
function prepararPuntero() {
    svg.addEventListener('pointerdown', e => {
        if (E.bloqueado || e.button > 0 || arrastre) return;
        const q = puntoBanco(e);
        const gt = e.target.closest('[data-trozo]');
        if (gt) {
            const tr = E.trozos[+gt.dataset.trozo];
            if (!tr || tr.lugar === 'anim' || (tr.lugar === 'probeta' && tr.mov)) return;
            const base = tr.lugar === 'probeta' ? girado(tr.px, tr.py) : anclaje(tr, tr.lugar);
            coger(tr);
            arrastre = { que: 'trozo', tr, dx: tr.x - q.x, dy: tr.y - q.y, id: e.pointerId };
            if (Math.abs(arrastre.dx) > 60 || Math.abs(arrastre.dy) > tr.h + 20) { arrastre.dx = 0; arrastre.dy = tr.h / 2; }
            gt.classList.add('cogido');
            sucio.piezas = true;
        } else if (e.target.closest('[data-tecla]')) {
            const id = e.target.closest('[data-tecla]').dataset.tecla;
            if (id === 'on') pulsarOn(); else pulsarTara();
            e.preventDefault();
            return;
        } else if (capa.frasco.contains(e.target)) {
            const f = E.frasco;
            f.arrastra = true; f.ir = false; f.porVerter = 0; f.volverEn = 0;
            E.foco = 'probeta';
            arrastre = { que: 'frasco', dx: f.x - q.x, dy: f.y - q.y, x0: q.x, y0: q.y, movido: false, id: e.pointerId };
            capa.frasco.classList.add('cogido');
        } else if (capa.ojo.contains(e.target)) {
            const fl = e.target.dataset && e.target.dataset.flecha;
            arrastre = { que: 'ojo', dy: E.ojo - q.y, y0: q.y, movido: false, flecha: fl ? +fl : 0, id: e.pointerId };
            capa.ojo.classList.add('cogido');
        } else return;
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
        e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
        if (!arrastre || e.pointerId !== arrastre.id) return;
        const q = puntoBanco(e);
        if (arrastre.que === 'trozo') {
            const tr = arrastre.tr;
            tr.x = clamp(q.x + arrastre.dx, 14, W - 14); tr.y = clamp(q.y + arrastre.dy, 30, APOYO - 4);
            sucio.piezas = true;
        } else if (arrastre.que === 'frasco') {
            if (Math.hypot(q.x - arrastre.x0, q.y - arrastre.y0) > 6) arrastre.movido = true;
            const f = E.frasco;
            f.x = clamp(q.x + arrastre.dx, 100, W - 70); f.y = clamp(q.y + arrastre.dy, 310, APOYO);
            sucio.frasco = true;
        } else {
            if (Math.abs(q.y - arrastre.y0) > 3) arrastre.movido = true;
            if (arrastre.movido) moverOjo(q.y + arrastre.dy, true);
        }
    });
    const fin = e => {
        if (!arrastre || e.pointerId !== arrastre.id) return;
        const a = arrastre; arrastre = null;
        svg.querySelectorAll('.cogido').forEach(n => n.classList.remove('cogido'));
        if (a.que === 'trozo') soltar(a.tr);
        else if (a.que === 'frasco') { E.frasco.arrastra = false; if (!a.movido) echarConBoton(); }
        else if (!a.movido && a.flecha) moverOjo(E.ojo - a.flecha * G.p.div * G.ml / 2, false);
    };
    svg.addEventListener('pointerup', fin);
    svg.addEventListener('pointercancel', fin);

    // Teclado sobre los objetos del banco
    svg.addEventListener('keydown', e => {
        if (E.bloqueado) return;
        const k = e.key, intro = k === 'Enter' || k === ' ';
        const tecla = e.target.closest('[data-tecla]');
        if (tecla && intro) { if (tecla.dataset.tecla === 'on') pulsarOn(); else pulsarTara(); e.preventDefault(); return; }
        const gt = e.target.closest('[data-trozo]');
        if (gt) {
            const tr = E.trozos[+gt.dataset.trozo];
            if (!tr || tr.lugar === 'anim' || tr.lugar === 'mano' || (tr.lugar === 'probeta' && tr.mov)) return;
            const orden = ['bandeja', 'balanza', 'probeta'], i = orden.indexOf(tr.lugar);
            let j = -1;
            if (k === 'ArrowRight' || intro) j = intro ? (i + 1) % 3 : Math.min(2, i + 1);
            else if (k === 'ArrowLeft') j = Math.max(0, i - 1);
            if (j >= 0 && j !== i) { llevar(tr, orden[j]); e.preventDefault(); }
            return;
        }
        if (e.target === capa.frasco && intro) { echarConBoton(); e.preventDefault(); return; }
        if (e.target === capa.ojo) {
            const paso = G.p.div * G.ml / 2;
            let y = null;
            if (k === 'ArrowUp') y = E.ojo - paso; else if (k === 'ArrowDown') y = E.ojo + paso;
            else if (k === 'PageUp') y = E.ojo - paso * 10; else if (k === 'PageDown') y = E.ojo + paso * 10;
            else if (k === 'Home') y = Y0; else if (k === 'End') y = yML(G.cap);
            else if (intro) { describirEscala(); e.preventDefault(); return; }
            if (y !== null) { moverOjo(Math.round(y / paso) * paso + (Y0 % paso), false); e.preventDefault(); }
        }
    });
}

// ── Botones y cabecera ─────────────────────────────────────
function actualizarMandos() {
    document.querySelectorAll('[data-accion="inclinar"]').forEach(b => { b.setAttribute('aria-pressed', !!E.tiltObj); b.textContent = i18n.t(E.tiltObj ? 'Enderezar' : 'Inclinar'); });
    document.querySelectorAll('[data-accion="chorro"]').forEach(b => b.setAttribute('aria-pressed', E.frasco.modo === 'chorro'));
    document.querySelectorAll('[data-accion="gotas"]').forEach(b => b.setAttribute('aria-pressed', E.frasco.modo === 'gotas'));
    if (capa.frasco) colocarFrasco();
}
function accion(a) {
    if (E.bloqueado) return;
    if (a === 'inclinar') inclinar();
    else if (a === 'golpecitos') golpecitos();
    else if (a === 'vaciar') vaciarProbeta();
    else if (a === 'chorro' || a === 'gotas') { E.frasco.modo = a; actualizarMandos(); anunciar(i18n.t(a === 'chorro' ? 'Frasco a chorro.' : 'Frasco gota a gota.')); }
    else if (a === 'echar') echarConBoton();
    else if (a === 'on') pulsarOn();
    else if (a === 'tara') pulsarTara();
}
function setNivel(n) {
    E.nivel = n;
    document.body.classList.toggle('nivel-guiada', n === 'guiada');
    document.body.classList.toggle('nivel-libre', n === 'libre');
    document.getElementById('nivel-guiada').setAttribute('aria-pressed', n === 'guiada');
    document.getElementById('nivel-libre').setAttribute('aria-pressed', n === 'libre');
    if (n === 'guiada') E.cap = 100;
    else document.getElementById('select-probeta').value = String(E.cap);
}
function setCurso(c) {
    E.curso = c;
    document.body.classList.toggle('curso-eso', c === 'eso');
    document.body.classList.toggle('curso-bach', c === 'bach');
    document.getElementById('curso-eso').setAttribute('aria-pressed', c === 'eso');
    document.getElementById('curso-bach').setAttribute('aria-pressed', c === 'bach');
}
function setTema(tema, guardar) {
    E.tema = tema;
    PAL = PALETAS[tema];
    document.body.dataset.tema = tema;
    document.querySelectorAll('.menu-temas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === tema));
    if (guardar) { try { localStorage.setItem(CLAVE_TEMA, tema); } catch (e) { /* sin almacenamiento */ } }
    if (svg) dibujarBanco();
}
function actualizarInterfaz() {
    renderGuion();
    renderCuaderno();
    const n = E.trozos.length;
    document.getElementById('btn-otro-trozo').disabled = n >= E.maxTrozos;
    document.getElementById('nota-trozos').textContent = n >= E.maxTrozos && E.maxTrozos > 1 ? i18n.t('Ya están los {n} trozos en la bandeja.', { n }) : i18n.t('Trozos en el banco: {n} de {m}.', { n, m: E.maxTrozos });
    if (document.body.classList.contains('movil') && E.nivel === 'guiada') {
        const p = pasoActual();
        ponerEstacion(p <= 2 ? 'balanza' : p <= 6 ? 'probeta' : E.estacion);
    }
}
function prepararControles() {
    const sel = document.getElementById('select-muestra');
    rellenarMuestras();
    sel.addEventListener('change', () => elegirMuestra(sel.value));
    sel.disabled = E.fijo;
    const cambiarNivel = n => { if (E.nivel === n) return; setNivel(n); E.def = alAzar(); rellenarMuestras(); reiniciar(); };
    document.getElementById('nivel-guiada').addEventListener('click', () => cambiarNivel('guiada'));
    document.getElementById('nivel-libre').addEventListener('click', () => cambiarNivel('libre'));
    document.body.classList.toggle('fijo', E.fijo);
    document.getElementById('curso-eso').addEventListener('click', () => { setCurso('eso'); actualizarInterfaz(); });
    document.getElementById('curso-bach').addEventListener('click', () => { setCurso('bach'); actualizarInterfaz(); });
    document.getElementById('select-probeta').addEventListener('change', e => { E.cap = +e.target.value; reiniciar(); });
    document.getElementById('btn-otro-trozo').addEventListener('click', () => { sacarOtroTrozo(); actualizarInterfaz(); });
    document.getElementById('btn-reiniciar').addEventListener('click', reiniciar);
    document.addEventListener('click', e => { const b = e.target.closest('[data-accion]'); if (b) accion(b.dataset.accion); });
    document.querySelectorAll('button[data-estacion]').forEach(b => b.addEventListener('click', () => ponerEstacion(b.dataset.estacion)));
    document.getElementById('error-reiniciar').addEventListener('click', repetirVolumen);

    // menú de ajustes
    const menu = document.getElementById('menu-ajustes'), bAj = document.getElementById('btn-ajustes');
    const cerrar = () => { menu.hidden = true; bAj.setAttribute('aria-expanded', 'false'); };
    bAj.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; bAj.setAttribute('aria-expanded', String(!menu.hidden)); });
    document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) cerrar(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { cerrar(); bAj.focus(); } });
    menu.querySelectorAll('.menu-temas button').forEach(b => b.addEventListener('click', () => setTema(b.dataset.tema, true)));
    document.getElementById('btn-azar').addEventListener('click', () => { elegirMuestra(alAzar().n); cerrar(); });
    document.getElementById('btn-describir').addEventListener('click', () => { describirEscala(); cerrar(); });
    document.getElementById('btn-enlace').addEventListener('click', () => {
        const url = enlaceClase(), nota = document.getElementById('nota-enlace');
        const hecho = () => { nota.textContent = i18n.t('Enlace copiado.'); anunciar(i18n.t('Enlace copiado.')); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(hecho, () => { nota.textContent = url; });
        else nota.textContent = url;
    });
    document.getElementById('btn-pantalla').addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    });
    const sello = document.getElementById('sello');
    if (['en', 'ca', 'eu', 'gl', 'va', 'pt'].includes(i18n.lang)) sello.href = 'https://simulaciencia.es/' + i18n.lang + '/';

    // pestañas del móvil
    const pest = p => {
        document.body.dataset.pestana = p;
        document.getElementById('tab-guion').setAttribute('aria-selected', p === 'guion');
        document.getElementById('tab-cuaderno').setAttribute('aria-selected', p === 'cuaderno');
    };
    document.getElementById('tab-guion').addEventListener('click', () => pest('guion'));
    document.getElementById('tab-cuaderno').addEventListener('click', () => pest('cuaderno'));
    pest('guion');
    document.body.dataset.estacion = E.estacion;
}

// ── Tamaño: el diseño de 1366 × 768 se escala entero ───────
function ajustar() {
    // En el móvil, innerWidth crece si el contenido desborda: manda el ancho real de la página
    const raiz = document.documentElement;
    const vw = Math.min(window.innerWidth, raiz.clientWidth || window.innerWidth), vh = Math.min(window.innerHeight, raiz.clientHeight || window.innerHeight), b = document.body;
    const app = document.getElementById('app'), banco = document.getElementById('banco'), esc = document.getElementById('escenario');
    // Móvil girado (apaisado y con poco alto): el banco entero a la izquierda, a todo el alto,
    // y el guion y el cuaderno a la derecha con su propio desplazamiento
    const apaisado = vw >= 700 && vh <= 560 && vw > vh;
    const modo = apaisado ? 'apaisado' : vw < 700 ? 'movil' : vw < 1000 ? 'apilado' : 'escritorio';
    b.classList.toggle('escritorio', modo === 'escritorio');
    b.classList.toggle('apilado', modo === 'apilado' || modo === 'movil');
    b.classList.toggle('apaisado', modo === 'apaisado');
    banco.style.width = '';
    b.classList.toggle('movil', modo === 'movil');
    if (modo === 'apaisado') {
        app.style.height = ''; app.style.transform = '';
        const cab = app.querySelector('.cabecera');
        const ew = esc.offsetWidth || 946, eh = esc.offsetHeight || 692;
        const s = Math.max(0.2, Math.min((vh - (cab ? cab.offsetHeight : 44) - 14) / eh, vw * 0.62 / ew));
        esc.style.transform = `scale(${s})`;
        banco.style.width = (ew * s) + 'px';
        banco.style.height = (eh * s) + 'px';
        return;
    }
    if (modo === 'escritorio') {
        const s = Math.min(vw / 1366, vh / 768);
        app.style.height = (vh / s) + 'px';
        app.style.transform = `translate(${Math.max(0, (vw - 1366 * s) / 2)}px, 0) scale(${s})`;
        esc.style.transform = ''; banco.style.height = '';
    } else {
        app.style.height = ''; app.style.transform = '';
        const bw = banco.clientWidth;
        if (modo === 'movil') {
            // El banco se ve por partes (740 de sus 946 unidades de ancho) para que la letra no encoja tanto
            const s = bw / 740, x0 = E.estacion === 'probeta' ? 206 : 0;
            esc.style.transform = `scale(${s}) translate(${-x0}px, -30px)`;
            banco.style.height = (552 * s) + 'px';
        } else {
            const s = bw / W;
            esc.style.transform = `scale(${s})`;
            banco.style.height = (H * s) + 'px';
        }
    }
}

// ── Arranque ───────────────────────────────────────────────
function arrancar() {
    leerParametros();
    setNivel(E.nivel);
    setCurso(E.curso);
    setTema(E.tema, false);
    geometria(E.cap);
    crearLienzo();
    prepararControles();
    prepararCuaderno();
    prepararPuntero();
    ajustar();
    reiniciar();
    window.addEventListener('resize', ajustar);
    requestAnimationFrame(tic);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
else arrancar();
