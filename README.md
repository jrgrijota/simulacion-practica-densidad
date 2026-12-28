# Densidad de un sólido — Simulación Interactiva

Práctica de laboratorio simulada para **Física y Química de ESO y Bachillerato**: el alumno recibe una
**muestra desconocida**, la pesa en una balanza electrónica, mide su volumen **por inmersión**
en una probeta, calcula su densidad y busca el material en una tabla de densidades.

Es la primera de la gama **Prácticas de laboratorio** de [simulaciencia.es](https://simulaciencia.es).

## Estética de laboratorio real

Las prácticas se distinguen de las escenas, que son lúdicas: aquí manda el rigor. Luz clara de
laboratorio, ilustración técnica sin contornos gruesos, vista frontal, una sola escala (2 px por mm),
letra del sistema con cifras tabulares y contraste de 7:1 o más. La pregunta central es
**cuánto te fías de tu resultado**.

## Niveles

- **Guiada (para ensayar):** guion de prácticas con el porqué de cada paso y un cuaderno en el que
  **el alumno escribe** cada valor. La práctica lo comprueba como un técnico de laboratorio: el valor,
  las cifras y la unidad. Usa **muestras de práctica (P1 a P8)**, distintas de las numeradas, para que
  ensayar no descubra el material de ninguna muestra que el profesor vaya a evaluar.
- **Libre (para la práctica con guion en papel):** solo los instrumentos y el número de muestra
  (de 1 a 30, con la clave en la guía docente). No hay cuaderno ni corrección. Se puede elegir la
  probeta (50, 100 o 250 mL).
- **Curso:** en ESO la incertidumbre aparece escrita junto a cada lectura; en Bachillerato se añade
  la propagación (Δρ = ρ·(Δm/m + ΔV/V), con ΔV igual a una división por ser diferencia de dos lecturas).
- **Trozos:** cada muestra tiene tres trozos del mismo material (A, B y C). Con uno se hace la
  práctica básica; con dos o tres se completa la gráfica *m*–*V*, cuya pendiente es la densidad.
  La tabla se exporta en CSV.

## Errores con causa visible

No hay ruido oculto. El resultado depende de lo que hace el alumno y de la incertidumbre del instrumento:

- **Paralaje:** el ojo se arrastra a lo largo de la probeta y la vista ampliada ×5 enseña lo que ve.
  Si no está a la altura del menisco, este se ve desplazado sobre la escala.
- **Burbujas:** al meter la muestra quedan burbujas pegadas, que cuentan como volumen hasta que se
  sueltan con unos golpecitos.
- **Gota:** la muestra sale mojada de la probeta y pesa de más hasta que se seca en el papel de filtro.
- **Derrame:** la muestra se mete con la probeta inclinada, para que resbale. Si se deja caer con la
  probeta vertical, el agua salpica y hay que repetir la medida del volumen.
- **Enrase:** el frasco lavador echa agua a chorro o gota a gota.
- **Balanza:** hay que encenderla y tararla vacía, y tarda un instante en estabilizarse.

## Cómo se maneja

- La muestra, el frasco lavador y el ojo se arrastran con el ratón o con el dedo. Un toque en el
  frasco echa un chorro o una gota. ON y TARA se pulsan en la balanza.
- **Con el teclado:** el tabulador recorre teclas, ojo, frasco, trozos y botones. En un trozo, las
  flechas izquierda y derecha lo llevan a la bandeja, a la balanza o a la probeta. En el ojo, las
  flechas arriba y abajo lo mueven e Intro describe la escala. En el frasco, Intro echa agua.
- En el móvil el banco se ve por partes (balanza o probeta) y el guion y el cuaderno van en pestañas.
- El menú del engranaje tiene los temas (claro, oscuro y alto contraste), «Describir la escala» y
  «Copiar enlace para clase».

## Uso

Abre `index.html` en un navegador. No necesita instalación, conexión ni bibliotecas: el banco es SVG.

Parámetros de la dirección, para repartir la práctica:

| Parámetro | Efecto |
|---|---|
| `?nivel=libre` | Abre el nivel libre (sin él, el guiado) |
| `?muestra=7` | En el nivel libre, la muestra 7 (de 1 a 30). En el guiado, `P1` a `P8`. Sin él, sale una al azar |
| `?curso=bach` | Bachillerato (sin él, ESO) |
| `?probeta=250` | En el nivel libre, la probeta de 250 mL (50, 100 o 250) |
| `?trozos=1` | Número de trozos disponibles (de 1 a 3; por defecto, 3) |
| `?fijo=1` | Enlace del docente: fija el nivel, el curso y la muestra y oculta sus selectores |
| `?tema=oscuro` | Tema (`claro`, `oscuro` o `contraste`) |

La interfaz está preparada para español, inglés, catalán, euskera y gallego (`?lang=en`, `?lang=ca`, `?lang=eu` o `?lang=gl`; diccionarios en `js/i18n-*.js`). Los textos nuevos de esta versión están todavía solo en español.

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html` | Cabecera, banco, guion y cuaderno |
| (almacén) `laboratorio/laboratorio.css` | Estilos y temas de las prácticas de laboratorio (ver «Piezas comunes») |
| `js/muestras.js` | Tabla de densidades, las 30 muestras, las de práctica, los trozos y las probetas |
| `js/banco.js` | Dibujo del banco en SVG: balanza, probeta, vista ampliada, frasco y muestras |
| `js/cuaderno.js` | Guion, cuaderno que comprueba lo que escribe el alumno, gráfica y CSV |
| `js/practica.js` | Estado, manejo de los instrumentos, teclado, tamaño y arranque |
| (almacén) `i18n.js`, `js/i18n-en.js`, `js/i18n-ca.js`, `js/i18n-eu.js`, `js/i18n-gl.js` | Idioma de la interfaz |

## Piezas comunes (almacén)

Estas piezas no tienen copia en este repo: se cargan del almacén común [simulacion-comun](https://github.com/jrgrijota/simulacion-comun), así un arreglo se hace una sola vez para todas las prácticas.

- `laboratorio/laboratorio.css`: hoja común de las prácticas. Después va `css/practica.css` (los añadidos de esta práctica) y, la última, `laboratorio/laboratorio-horizontal.css` (móvil girado).
- `laboratorio/kit.js`: material común dibujado en SVG (degradados, lupa, manómetros, jeringa, llaves, placa, termómetro, gráfica…), cuando la práctica lo usa.
- `laboratorio/material/*.js`: piezas de la biblioteca de material de laboratorio, cuando la práctica las usa.
- `i18n.js` (motor de idiomas) y `estadisticas.js`.

Todas en `https://simulaciencia.es/simulacion-comun/v1/`.
