// Arma el código de cada paso de un proyecto a partir de su app.js final.
//
// El app.js final está dividido en bloques:
//   // PASO n: título          ← empieza el bloque n (las líneas de comentario que siguen lo explican)
//   …código…
//   // FIN PASO n
// y termina con el arranque:
//   // ARRANQUE (desde el PASO n): …
// Una línea que termina en «// PASO m» se agrega recién en el paso m, aunque esté dentro de otro bloque.
//
// Con eso se puede armar el archivo tal como queda después de cualquier paso (para el esqueleto
// inicial y para verificar), y lo que hay que escribir en cada paso (para la guía).
//
// Modo «arreglar» (la cabecera tiene la línea «// MODO: arreglar»): el proyecto empieza con la app
// entera, rota a propósito, y cada paso cambia líneas en vez de escribir un bloque nuevo.
//   - Todo el código está desde el principio (paso 0), sin las marcas de los pasos.
//   - «// ANTES DEL PASO m: código» es una línea rota: está en el archivo hasta el paso m, y en
//     final/ queda como comentario, para ver qué había antes.
//   - Una línea que termina en «// PASO m» es la que la arregla: aparece en el paso m.
//   - Los bloques «// PASO n: título» solo dan el título de cada paso y ordenan el archivo.
// Lo usan la página de la guía (Astro) y herramientas/proyectos.mjs (Node).

const INICIO = /^\/\/ PASO (\d+): (.*)$/;
const FIN = /^\/\/ FIN PASO (\d+)\s*$/;
const ARRANQUE = /^\/\/ ARRANQUE \(desde el PASO (\d+)\)/;
const ETIQUETA = /\s*\/\/ PASO (\d+)\s*$/;
const FUNCION = /^(?:export\s+)?(?:async\s+)?function\s*\*?\s*([\w$]+)\s*(?:<[^>]*>)?\s*\(/;
const MODO = /^\/\/ MODO: arreglar\s*$/;
const ANTES = /^(\s*)\/\/ ANTES DEL PASO (\d+): (.*)$/;

/** Separa una línea en su texto y el paso en que se agrega (si lo dice su etiqueta) */
function linea(texto, pasoDelBloque) {
  const antes = texto.match(ANTES);
  if (antes) return { texto: antes[1] + antes[3], paso: 0, hasta: Number(antes[2]) };
  const m = texto.match(ETIQUETA);
  return m ? { texto: texto.slice(0, m.index), paso: Number(m[1]) } : { texto, paso: pasoDelBloque };
}

export function analizar(fuente) {
  const lineas = fuente.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n');
  const cabecera = [];
  const bloques = [];
  let arranque = null;
  let actual = null;
  const arreglar = lineas.some((t) => MODO.test(t));
  for (const texto of lineas) {
    const inicio = texto.match(INICIO);
    const fin = texto.match(FIN);
    const arr = texto.match(ARRANQUE);
    if (inicio) {
      actual = { n: Number(inicio[1]), titulo: inicio[2].trim(), encabezado: texto, explicacion: [], lineas: [] };
      bloques.push(actual);
    } else if (fin) {
      if (!actual || Number(fin[1]) !== actual.n) throw new Error(`«${texto}» no cierra el PASO abierto`);
      actual = null;
    } else if (arr) {
      arranque = { desde: Number(arr[1]), encabezado: texto, lineas: [] };
      actual = null;
    } else if (actual) {
      // Los comentarios del principio del bloque son su explicación (al arreglar, todo es código)
      if (!arreglar && !actual.lineas.length && /^\/\/( |$)/.test(texto)) actual.explicacion.push(texto);
      else actual.lineas.push(linea(texto, arreglar ? 0 : actual.n));
    } else if (arranque) {
      arranque.lineas.push(linea(texto, arreglar ? 0 : arranque.desde));
    } else if (!bloques.length) {
      if (arreglar && !MODO.test(texto)) cabecera.push(linea(texto, 0));
      else if (!arreglar) cabecera.push(texto);
    } else if (texto.trim()) {
      throw new Error(`Hay código fuera de un PASO: «${texto}»`);
    }
  }
  if (actual) throw new Error(`Falta «// FIN PASO ${actual.n}»`);
  // Los pasos van en orden. Si el proyecto reparte sus pasos en dos archivos (app.js y servidor.js),
  // cada uno tiene sus números, que pueden saltar; pasosDelProyecto revisa que entre todos estén del 1 al último.
  bloques.forEach((b, i) => {
    if (i > 0 && b.n <= bloques[i - 1].n) throw new Error(`Los pasos deben ir en orden: después del PASO ${bloques[i - 1].n} vino el ${b.n}`);
    // Las líneas vacías del principio y del final del bloque no son parte del código
    while (b.lineas.length && !b.lineas[0].texto.trim()) b.lineas.shift();
    while (b.lineas.length && !b.lineas.at(-1).texto.trim()) b.lineas.pop();
  });
  return { cabecera, bloques, arranque, arreglar };
}

/** ¿La línea está en el archivo después del paso k? */
const visible = (l, k) => l.paso <= k && !(l.hasta <= k);

/** Quita la sangría común (las líneas de un if que todavía no existe quedan sin sangrar) */
function desangrar(textos) {
  const sangrias = textos.filter((t) => t.trim()).map((t) => t.match(/^\s*/)[0].length);
  const comun = sangrias.length ? Math.min(...sangrias) : 0;
  return textos.map((t) => t.slice(comun));
}

/** Las líneas del arranque que ya están después del paso k. Las vacías que separaban lo de pasos
 *  que todavía no llegan quedan juntas: de varias seguidas, queda una */
function arranqueEnPaso(an, k) {
  return an.arranque.lineas.filter((l) => l.paso <= k).filter((l, i, todas) => l.texto.trim() || (i > 0 && todas[i - 1].texto.trim()));
}

function lineasArranque(an, k) {
  if (!an.arranque || k < an.arranque.desde) return [];
  return desangrar(arranqueEnPaso(an, k).map((l) => l.texto));
}

/**
 * El app.js tal como queda después del paso k. Con k = 0 es el esqueleto inicial:
 * cada bloque conserva solo su título y su explicación.
 */
export function archivoEnPaso(an, k) {
  if (an.arreglar) return archivoArreglado(an, k);
  const salida = [...an.cabecera];
  for (const b of an.bloques) {
    salida.push(b.encabezado, ...b.explicacion);
    if (b.n <= k) salida.push(...b.lineas.filter((l) => l.paso <= k).map((l) => l.texto));
    else salida.push('', '// Tu código va aquí', '');
    salida.push(`// FIN PASO ${b.n}`, '', '');
  }
  if (an.arranque && k >= an.arranque.desde) {
    salida.push(an.arranque.encabezado, ...lineasArranque(an, k));
  }
  return salida.join('\n').replace(/\n{3,}$/, '\n').replace(/\n*$/, '\n');
}

/** Al arreglar: el archivo entero tal como queda después del paso k, sin las marcas de los pasos */
function archivoArreglado(an, k) {
  const partes = [an.cabecera, ...an.bloques.map((b) => b.lineas), an.arranque?.lineas ?? []]
    .map((ls) => ls.filter((l) => visible(l, k)).map((l) => l.texto).join('\n').replace(/^\n+|\n+$/g, ''))
    .filter(Boolean);
  return partes.join('\n\n') + '\n';
}

/**
 * Al arreglar, lo que cambia en el paso n: cada cambio muestra la parte del archivo que lo
 * contiene (la función, la clase o la instrucción de nivel superior), con lo que se quita y lo nuevo.
 */
function cambiosArreglo(an, n) {
  const todas = [...an.cabecera, ...an.bloques.flatMap((b) => b.lineas), ...(an.arranque?.lineas ?? [])];
  // Las líneas que se ven en este paso: las de después, más las que se quitan ahora
  const vistas = todas.filter((l) => visible(l, n) || l.hasta === n);
  const nivel0 = (t) => t.trim() && !/^\s/.test(t);
  const cambios = [];
  const usados = new Set();
  vistas.forEach((l, i) => {
    if (l.paso !== n && l.hasta !== n) return;
    // Sube hasta la instrucción de nivel superior que contiene la línea
    let desde = i;
    while (desde > 0 && !(nivel0(vistas[desde].texto) && !/^[}\])]/.test(vistas[desde].texto))) desde--;
    if (usados.has(desde)) return;
    usados.add(desde);
    let hasta = desde;
    if (/[{([]\s*$/.test(vistas[desde].texto)) {
      hasta++;
      while (hasta < vistas.length && !(nivel0(vistas[hasta].texto) && /^[}\])]/.test(vistas[hasta].texto))) hasta++;
    } else {
      // Una instrucción suelta: se muestran también sus vecinas que cambian
      while (hasta + 1 < vistas.length && (vistas[hasta + 1].paso === n || vistas[hasta + 1].hasta === n)) hasta++;
      for (let j = desde + 1; j <= hasta; j++) usados.add(j);
    }
    const primera = vistas[desde].texto;
    const nombre = primera.match(FUNCION)?.[1];
    const clase = primera.match(/^class\s+([\w$]+)/)?.[1];
    cambios.push({
      donde: nombre ? `${nombre}()` : clase ? `la clase ${clase}` : null,
      lineas: recortar(vistas.slice(desde, hasta + 1).map((x) => ({ texto: x.texto, nueva: x.paso === n, quitada: x.hasta === n }))),
    });
  });
  return cambios;
}

/**
 * Una función larga se muestra recortada: su primera línea, las líneas nuevas con dos de contexto
 * a cada lado y su cierre. Lo que se salta queda como «// …» con la sangría del código.
 */
const LARGA = 16;
const CONTEXTO = 2;
function recortar(lineas) {
  if (lineas.length <= LARGA) return lineas;
  const ver = new Set([0, lineas.length - 1]);
  lineas.forEach((l, i) => {
    if (!l.nueva && !l.quitada) return;
    for (let j = i - CONTEXTO; j <= i + CONTEXTO; j++) if (j >= 0 && j < lineas.length) ver.add(j);
  });
  const salida = [];
  let saltando = false;
  lineas.forEach((l, i) => {
    if (ver.has(i)) {
      salida.push(l);
      saltando = false;
    } else if (!saltando) {
      const siguiente = lineas.slice(i).find((x) => x.texto.trim()) ?? l;
      salida.push({ texto: `${siguiente.texto.match(/^\s*/)[0]}// …`, nueva: false, omitido: true });
      saltando = true;
    }
  });
  return salida;
}

/**
 * Lo que hay que escribir en el paso n:
 * - codigo: el bloque n, sin su explicación (ya está en la guía);
 * - cambios: código que ya existía y crece en este paso. Cada cambio muestra la función
 *   (o el arranque) entera, tal como queda, con las líneas nuevas marcadas.
 */
export function paso(an, n) {
  const b = an.bloques.find((x) => x.n === n);
  if (!b) throw new Error(`No existe el PASO ${n}`);
  if (an.arreglar) return { n, titulo: b.titulo, explicacion: [], codigo: '', cambios: cambiosArreglo(an, n), arreglar: true };
  return {
    n,
    titulo: b.titulo,
    explicacion: b.explicacion.map((t) => t.replace(/^\/\/ ?/, '')),
    codigo: b.lineas.filter((l) => l.paso <= n).map((l) => l.texto).join('\n'),
    cambios: cambiosEn(an, n),
  };
}

/**
 * El código que ya existía y crece en el paso n: cada cambio muestra la función (o el arranque)
 * tal como queda, con las líneas nuevas marcadas. Sirve también para un archivo que no tiene el
 * bloque n pero sí líneas que se agregan en ese paso (el main.ts de un proyecto con varios archivos).
 */
export function cambiosEn(an, n) {
  const cambios = [];
  for (const otro of an.bloques) {
    if (otro.n >= n) continue;
    const visibles = otro.lineas.filter((l) => l.paso <= n);
    const vistos = new Set();
    visibles.forEach((l, i) => {
      if (l.paso !== n) return;
      // La función de nivel superior que contiene la línea: desde «function x(» hasta su «}»
      // Subiendo, una línea sin sangría que no abre una función (un «}» que cierra otra, una ruta, un
      // import) dice que la línea no está dentro de ninguna
      let desde = i;
      while (desde >= 0 && !FUNCION.test(visibles[desde].texto)) {
        const t = visibles[desde].texto;
        if (desde < i && t.trim() && !/^\s/.test(t)) {
          desde = -1;
          break;
        }
        desde--;
      }
      if (desde < 0) {
        // Fuera de una función: la instrucción de nivel superior que la contiene (una ruta de Express,
        // un model de Prisma) entera, o, si es de una sola línea (un import), las nuevas que van juntas
        let ini = i;
        while (ini > 0 && (/^\s/.test(visibles[ini].texto) || !visibles[ini].texto.trim())) ini--;
        if (vistos.has(`t${ini}`)) return;
        vistos.add(`t${ini}`);
        let fin = ini;
        if (/[{([]\s*$/.test(visibles[ini].texto)) {
          fin++;
          while (fin < visibles.length && !/^[}\])]/.test(visibles[fin].texto)) fin++;
        } else {
          while (fin + 1 < visibles.length && visibles[fin + 1].paso === n) vistos.add(`t${++fin}`);
        }
        const primera = visibles[ini].texto;
        const ruta = primera.match(/^\w+\.(get|post|put|patch|delete)\(\s*'([^']+)'/);
        const modelo = primera.match(/^model\s+(\w+)/);
        cambios.push({
          donde: ruta ? `${ruta[1].toUpperCase()} ${ruta[2]}` : modelo ? `model ${modelo[1]}` : `el PASO ${otro.n}`,
          bloque: !ruta && !modelo,
          paso: otro.n,
          lineas: recortar(visibles.slice(ini, fin + 1).map((x) => ({ texto: x.texto, nueva: x.paso === n }))),
        });
        return;
      }
      if (vistos.has(desde)) return;
      vistos.add(desde);
      let hasta = desde;
      while (hasta < visibles.length && visibles[hasta].texto !== '}') hasta++;
      const nombre = visibles[desde].texto.match(FUNCION)[1];
      cambios.push({
        donde: `${nombre}()`,
        paso: otro.n,
        lineas: recortar(visibles.slice(desde, hasta + 1).map((x) => ({ texto: x.texto, nueva: x.paso === n }))),
      });
    });
  }

  if (an.arranque && n >= an.arranque.desde) {
    const ahora = arranqueEnPaso(an, n);
    if (ahora.some((l) => l.paso === n)) {
      const textos = desangrar(ahora.map((l) => l.texto));
      const lineas = ahora.map((l, i) => ({ texto: textos[i], nueva: l.paso === n }));
      // Un arranque largo (el main.ts que junta todo) se muestra recortado alrededor de lo nuevo
      cambios.push({ donde: 'el arranque', lineas: lineas.every((l) => l.nueva) ? lineas : recortar(lineas) });
    }
  }
  return cambios;
}

/**
 * El archivo de pasos de un proyecto: el .js de final/ que tiene «// PASO 1:».
 * Casi siempre es app.js; una librería con módulos puede tener otro nombre (zona-toasts.js).
 */
export async function archivoDePasos(dirFinal) {
  return (await archivosDePasos(dirFinal))[0] ?? 'app.js';
}

/**
 * Todos los archivos con pasos de final/, empezando por el que tiene el PASO 1. Casi siempre es uno
 * solo; un proyecto con servidor reparte sus pasos entre app.js (el navegador) y servidor.js (Node),
 * y uno con Vite, entre varios .ts de src/ (más el main.ts, que solo tiene el arranque).
 */
export async function archivosDePasos(dirFinal) {
  const { readdirSync, readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  // También en subcarpetas (publico/app.js, cuando el servidor solo entrega esa carpeta), con «/» siempre
  const candidatos = readdirSync(dirFinal, { recursive: true })
    .map((n) => n.replaceAll('\\', '/'))
    // Los .test.ts también: en un proyecto de pruebas (Librerías 6), las pruebas son lo que se escribe.
    // Y el schema.prisma (Librerías 8): sus comentarios también son «//», así que sus pasos se marcan igual
    .filter((n) => /\.(js|ts|prisma)$/.test(n) && !/\.config\.(ts|js)$|\.d\.ts$/.test(n) && !/(^|\/)(node_modules|dist|generado)\//.test(n))
    .sort((a, b) => (a === 'app.js' ? -1 : b === 'app.js' ? 1 : a.localeCompare(b)));
  // Con un bloque de algún paso, o con un arranque que crece paso a paso (el main.ts de un proyecto con Vite)
  const con = candidatos.filter((n) => /^\/\/ (PASO \d+:|ARRANQUE \(desde el PASO)/m.test(readFileSync(join(dirFinal, n), 'utf8')));
  const primero = con.find((n) => /^\/\/ PASO 1:/m.test(readFileSync(join(dirFinal, n), 'utf8')));
  return primero ? [primero, ...con.filter((n) => n !== primero)] : con;
}

/**
 * Los pasos de todo el proyecto: cada archivo con su análisis, y los bloques de todos, en orden.
 * Revisa que entre todos los archivos estén los pasos del 1 al último, sin repetir ninguno.
 */
export async function pasosDelProyecto(dirFinal) {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const archivos = (await archivosDePasos(dirFinal)).map((archivo) => ({ archivo, an: analizar(readFileSync(join(dirFinal, archivo), 'utf8')) }));
  const bloques = archivos.flatMap(({ archivo, an }) => an.bloques.map((b) => ({ ...b, archivo }))).sort((a, b) => a.n - b.n);
  bloques.forEach((b, i) => {
    if (b.n !== i + 1) throw new Error(`Faltan pasos o hay uno repetido: se esperaba el PASO ${i + 1} y vino el ${b.n} (${b.archivo})`);
  });
  const de = (n) => archivos.find(({ an }) => an.bloques.some((b) => b.n === n));
  return { archivos, bloques, de };
}
