'use strict';
// ============================================================
//  Materiales, muestras y probetas de la práctica
// ============================================================

// Tabla de densidades que consulta el alumno (g/cm³, a 20 °C).
// Dos vecinos se separan al menos un 13 %: así, en el nivel guiado, ninguna
// lectura que se da por buena lleva a otro material.
const MATERIALES = [
  { id: 'pvc',      nombre: 'PVC',      rho: 1.40 },
  { id: 'magnesio', nombre: 'Magnesio', rho: 1.74 },
  { id: 'teflon',   nombre: 'Teflón',   rho: 2.20 },
  { id: 'aluminio', nombre: 'Aluminio', rho: 2.70 },
  { id: 'titanio',  nombre: 'Titanio',  rho: 4.51 },
  { id: 'hierro',   nombre: 'Hierro',   rho: 7.87 },
  { id: 'cobre',    nombre: 'Cobre',    rho: 8.96 },
  { id: 'plomo',    nombre: 'Plomo',    rho: 11.34 },
];

// Las 30 muestras (una por alumno) son fijas para que el profesor pueda
// repartirlas por número y tener la clave. Todas se hunden en agua.
//   vol: volumen real (cm³); ancho: anchura dibujada (px). El alto sale del
//   volumen, para que la muestra se vea del tamaño del agua que desplaza.
//   Las de ancho menor de 30 px caben también en la probeta de 50 mL.
const MUESTRAS_DEF = [
  { n:  1, mat: 'aluminio', vol: 18.6, ancho: 38 },
  { n:  2, mat: 'hierro',   vol: 21.3, ancho: 38 },
  { n:  3, mat: 'pvc',      vol: 16.4, ancho: 40 },
  { n:  4, mat: 'cobre',    vol: 19.7, ancho: 36 },
  { n:  5, mat: 'teflon',   vol: 13.2, ancho: 29.5 },
  { n:  6, mat: 'plomo',    vol: 12.8, ancho: 29 },
  { n:  7, mat: 'aluminio', vol: 23.1, ancho: 40 },
  { n:  8, mat: 'titanio',  vol: 15.5, ancho: 33 },
  { n:  9, mat: 'magnesio', vol: 20.4, ancho: 39 },
  { n: 10, mat: 'hierro',   vol: 17.6, ancho: 36 },
  { n: 11, mat: 'cobre',    vol: 23.4, ancho: 40 },
  { n: 12, mat: 'pvc',      vol: 12.3, ancho: 29 },
  { n: 13, mat: 'plomo',    vol: 16.9, ancho: 35 },
  { n: 14, mat: 'teflon',   vol: 21.7, ancho: 40 },
  { n: 15, mat: 'aluminio', vol: 11.8, ancho: 28 },
  { n: 16, mat: 'magnesio', vol: 13.6, ancho: 33 },
  { n: 17, mat: 'hierro',   vol: 24.2, ancho: 40 },
  { n: 18, mat: 'titanio',  vol: 22.5, ancho: 38 },
  { n: 19, mat: 'cobre',    vol: 17.3, ancho: 34 },
  { n: 20, mat: 'plomo',    vol: 20.6, ancho: 37 },
  { n: 21, mat: 'pvc',      vol: 22.0, ancho: 40 },
  { n: 22, mat: 'magnesio', vol: 12.0, ancho: 29 },
  { n: 23, mat: 'titanio',  vol: 19.0, ancho: 36 },
  { n: 24, mat: 'teflon',   vol: 18.0, ancho: 37 },
  { n: 25, mat: 'hierro',   vol: 20.0, ancho: 37 },
  { n: 26, mat: 'pvc',      vol: 17.0, ancho: 35 },
  { n: 27, mat: 'cobre',    vol: 21.0, ancho: 38 },
  { n: 28, mat: 'magnesio', vol: 23.6, ancho: 40 },
  { n: 29, mat: 'teflon',   vol: 11.4, ancho: 28.5 },
  { n: 30, mat: 'titanio',  vol: 13.0, ancho: 29 },
];

const MUESTRAS = MUESTRAS_DEF.map(d => {
  const mat = MATERIALES.find(m => m.id === d.mat);
  return { n: d.n, num: d.n, mat, vol: d.vol, ancho: d.ancho, estrecha: d.ancho < 30 };
});

// Muestras de práctica del nivel guiado (P1 a P8, una por material). Son distintas de las
// 30 numeradas, que solo salen en el nivel libre: así, ensayar en el nivel guiado no
// descubre el material de ninguna muestra que el profesor vaya a evaluar.
const MUESTRAS_PRACTICA = ['titanio', 'pvc', 'cobre', 'aluminio', 'plomo', 'magnesio', 'hierro', 'teflon'].map((id, i) => (
  { n: 'P' + (i + 1), num: i + 1, mat: MATERIALES.find(m => m.id === id), estrecha: false, practica: true }
));

// Probetas disponibles, a escala (2 px por mm, como todo el banco).
//   d: diámetro interior en mm; div: valor de una división; medio: raya media;
//   etiqueta: cada cuánto lleva número; tol: tolerancia grabada en el vidrio;
//   caudal: mL por segundo que echa el frasco lavador a chorro.
const PROBETAS = {
  50:  { cap: 50,  div: 1, medio: 5,  etiqueta: 10, d: 20, tol: '0,5', caudal: 6 },
  100: { cap: 100, div: 1, medio: 5,  etiqueta: 10, d: 27, tol: '1',   caudal: 10 },
  250: { cap: 250, div: 2, medio: 10, etiqueta: 20, d: 40, tol: '2',   caudal: 22 },
};

// Cada muestra se reparte en tres trozos del mismo material (A, B y C). El material
// es fijo; el volumen de cada trozo sale al azar cada vez que se empieza y su masa es ρ·V.
//   · Trozo A (la práctica básica): con lecturas que la práctica da por buenas (± 0,5 mL
//     cada una) y la densidad con dos cifras, el resultado lleva siempre al material
//     correcto. Por eso hierro y cobre empiezan en 17,5 cm³ y el plomo, en 13 cm³.
//   · B es más pequeño y C más grande, para que la gráfica m–V tenga recorrido.
//   · Son alargados (≤ 20 mm de ancho) para que quepan en la probeta. Los de las
//     muestras estrechas caben también en la de 50 mL.
//   Dibujo: w ancho y h alto en px; el alto sale del volumen.
function generarTrozos(def, azar) {
  const rnd = azar || Math.random;
  const entre = (a, b) => Math.round((a + rnd() * (b - a)) * 10) / 10;
  const id = def.mat.id;
  const minA = (id === 'hierro' || id === 'cobre') ? 17.5 : id === 'plomo' ? 13 : 11;
  let rangos, anchos;
  if (def.estrecha) {
    rangos = [[minA, 13.5], [7, 9], [14.5, 16]];
    anchos = [30, 27, 30];
  } else {
    rangos = [[minA, Math.max(minA + 2, 16)], [minA > 12 ? 10 : 7, minA > 12 ? 13 : 10], [21, 25]];
    anchos = [38, 34, 38];
  }
  return ['A', 'B', 'C'].map((letra, i) => {
    const vol = entre(rangos[i][0], rangos[i][1]);
    const w = anchos[i];
    return {
      id: letra, vol, w,
      h: Math.round(5.04 * vol * Math.pow(38 / w, 2)),
      masa: Math.round(def.mat.rho * vol * 10) / 10,   // lo que marca la balanza tarada (0,1 g)
      forma: (def.num + i) % 3,
    };
  });
}
