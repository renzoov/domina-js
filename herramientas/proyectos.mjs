// Herramientas para los proyectos (la carpeta proyectos/ es el submódulo domina-js-proyectos).
//
//   node herramientas/proyectos.mjs inicial [carpeta]    arma inicial/ a partir de final/
//   node herramientas/proyectos.mjs verificar [carpeta]  prueba el archivo de pasos (app.js o el de la librería) en cada paso
//   node herramientas/proyectos.mjs zips                 deja los zips de cada proyecto en dist/proyectos/<slug>/
//                                                        (los de Librerías, en dist/librerias/<slug>/)
//
// Sin carpeta, trabaja con todos los proyectos que tengan final/index.html y pruebas.mjs.
// «verificar» necesita Playwright: npm i -D playwright (o PLAYWRIGHT=<ruta al paquete>).

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync, rmSync, cpSync, mkdtempSync, symlinkSync, unlinkSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { deflateRawSync, crc32 } from 'node:zlib';
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { analizar, archivoEnPaso, pasosDelProyecto } from '../src/lib/pasos-proyecto.mjs';

const RAIZ = join(import.meta.dirname, '..');
const PROYECTOS = join(RAIZ, 'proyectos');

// Los proyectos de Librerías van en proyectos/librerias/<NN-slug>: su carpeta es «librerias/01-…»
const slugDe = (carpeta) => carpeta.split('/').pop().replace(/^\d+-/, '');
/** La sección del sitio donde está su guía: /proyectos/<slug> o /librerias/<slug> */
const seccionDe = (carpeta) => (carpeta.startsWith('librerias/') ? 'librerias' : 'proyectos');

// Lo que deja un proyecto al correrlo: la base de datos (26, 28), el sitio armado y su caché (29),
// lo que arma Vite (30: dist/ se sube al repo para la demo, pero no va en los zips ni en inicial/)
// y la caché del revisor de diseño (.impeccable/), que aparece al editar el CSS. Y generado/: el cliente
// que arma `prisma generate` (Librerías 8), que cada uno genera en su computadora
const SOBRA = /\.db(-wal|-shm|-journal)?$|(^|[\\/])(sitio|node_modules|dist|generado|\.impeccable)([\\/]|$)|\.tinta\.json$/;

/** ¿Se arma con Vite? Entonces cada paso se arma (vite build) antes de probarlo, y la página es la de dist/ */
const esVite = (dirFinal) => existsSync(join(dirFinal, 'vite.config.ts'));

/** ¿Es un comando para la terminal (su package.json tiene «bin»)? No tiene página: sus pruebas son todas en Node */
const esComando = (dirFinal) => existsSync(join(dirFinal, 'package.json')) && Boolean(JSON.parse(readFileSync(join(dirFinal, 'package.json'), 'utf8')).bin);

function carpetas(pedida) {
  if (pedida) return [pedida];
  const esProyecto = (c) => (existsSync(join(PROYECTOS, c, 'final', 'index.html')) || existsSync(join(PROYECTOS, c, 'final', 'publico', 'index.html')) || esComando(join(PROYECTOS, c, 'final'))) && existsSync(join(PROYECTOS, c, 'pruebas.mjs'));
  const librerias = existsSync(join(PROYECTOS, 'librerias')) ? readdirSync(join(PROYECTOS, 'librerias')).map((c) => `librerias/${c}`) : [];
  return [...readdirSync(PROYECTOS), ...librerias].filter(esProyecto).sort();
}

/** Todos los archivos de una carpeta, con su ruta relativa (con /) */
function archivos(dir) {
  const salida = [];
  const recorrer = (d) => {
    for (const nombre of readdirSync(d)) {
      const ruta = join(d, nombre);
      if (statSync(ruta).isDirectory()) recorrer(ruta);
      else salida.push(relative(dir, ruta).split(sep).join('/'));
    }
  };
  recorrer(dir);
  return salida.sort();
}

// ── inicial ─────────────────────────────────────────────────────
const ABRIR_MODULOS = `Este proyecto usa módulos (import y export), y el navegador no los carga si abres
\`index.html\` con doble clic. Ábrelo con un servidor local: en VS Code, instala la extensión
Live Server, haz clic derecho en \`index.html\` y elige «Open with Live Server».`;

const ABRIR_SW = `Puedes abrir \`index.html\` con doble clic, pero el Service Worker (que lo hace funcionar sin conexión
y lo deja instalar) solo trabaja servido por http. Para probarlo, en VS Code instala la extensión
Live Server, haz clic derecho en \`index.html\` y elige «Open with Live Server».`;

const ABRIR_WORKER = `Este proyecto lee las fotos de ejemplo con fetch y las comprime en un Web Worker, y el navegador
no deja hacer ninguna de las dos cosas si abres \`index.html\` con doble clic. Ábrelo con un servidor local:
en VS Code, instala la extensión Live Server, haz clic derecho en \`index.html\` y elige «Open with Live Server».`;

const ABRIR_OPFS = `Este proyecto guarda los archivos en el disco privado del navegador (OPFS), y el navegador
no lo deja usar si abres \`index.html\` con doble clic. Ábrelo con un servidor local: en VS Code, instala
la extensión Live Server, haz clic derecho en \`index.html\` y elige «Open with Live Server».`;

const ABRIR_WEBRTC = `Este proyecto conecta dos pestañas con WebRTC y lee los archivos de ejemplo con fetch. Ábrelo con
un servidor local: en VS Code, instala la extensión Live Server, haz clic derecho en \`index.html\` y elige
«Open with Live Server». Después abre la misma dirección en otra pestaña o ventana.`;

const ABRIR_CLI = `Este proyecto es un comando para la terminal, hecho con Node y sin librerías: necesitas Node 22.13 o
más nuevo. Desde esta carpeta, en una terminal, corre \`node tinta.js --ayuda\`. Cuando el paso 6 esté hecho,
\`npm run build\` arma el sitio en sitio/, y desde el paso 11, \`npm run servir\` lo muestra en http://localhost:4000.`;

// Con un Service Worker (public/sw.js, en el 30), la versión armada es la que funciona sin conexión
const ABRIR_VITE = (conSw, pruebasPropias = false) => `Este proyecto se arma con Vite y está escrito en TypeScript: necesitas Node 20.19 o más nuevo.
Desde esta carpeta, en una terminal, corre \`npm install\` (una sola vez) y después:

- \`npm run dev\`: abre la app en http://localhost:5173 y la recarga cada vez que guardas.
- \`npm test\`: corre las pruebas de Vitest (los archivos \`.test.ts\`${pruebasPropias ? ': algunas las escribes tú' : ', que ya están hechos'}).
- \`npm run revisar\`: revisa los tipos (tsc) y el estilo (ESLint), y corre las pruebas.
- \`npm run build\` y \`npm run preview\`: arman la versión final en \`dist/\` y la muestran.${conSw ? ` Ahí funciona
  el Service Worker: puedes probar la app sin conexión e instalarla.` : ''}`;

const ABRIR_SERVIDOR =`Este proyecto es un servidor hecho con Node, sin librerías: necesitas Node 22.13 o más nuevo. Desde
esta carpeta, en una terminal, corre \`npm run dev\` (es \`node --watch --env-file=.env servidor.js\`) y abre
http://localhost:3000. La clave para entrar al panel está en el archivo \`.env\`.`;

// Un servidor con librerías (Librerías 7 en adelante): se instalan con npm
// La versión de Node y los comandos salen de su package.json
const ABRIR_SERVIDOR_LIB = (pkg) => {
  const node = (pkg.engines?.node ?? '22.13').replace(/^[^\d]*/, '');
  const que = {
    dev: /pino-pretty/.test(pkg.scripts?.dev ?? '')
      ? 'arranca el servidor en http://localhost:3000, lo reinicia cada vez que guardas y\n  muestra el registro de pino con colores (pino-pretty).'
      : 'arranca el servidor en http://localhost:3000 y lo reinicia cada vez que guardas.',
    test: 'corre las pruebas del servidor con node:test.',
    studio: 'abre Prisma Studio, para ver y editar las tablas de la base en el navegador.',
  };
  const comandos = Object.keys(pkg.scripts ?? {}).filter((n) => que[n]).map((n) => `- \`npm run ${n}\`: ${que[n]}`.replace('npm run test', 'npm test'));
  const prisma = pkg.dependencies?.prisma ? `

La base de datos todavía no existe: la creas tú con Prisma, desde el paso 2 (la guía te dice qué correr).` : pkg.dependencies?.['drizzle-kit'] ? `

La base de datos todavía no existe: la creas tú con drizzle-kit, desde el paso 2 (la guía te dice qué correr).` : '';
  return `Este proyecto es un servidor de Node con librerías: necesitas Node ${node} o más nuevo. Desde esta
carpeta, en una terminal, corre \`npm install\` (una sola vez) y después:

${comandos.join('\n')}${prisma}`;
};

const ABRIR_NODE = `Tiene dos partes. La primera funciona solo en el navegador, entre pestañas: ábrela con un servidor
local, como la extensión Live Server de VS Code (clic derecho en \`index.html\`, «Open with Live Server»).
Con doble clic anda en Chrome y Firefox, pero no en Safari, que no deja que dos pestañas de archivos
de tu computadora se hablen. La segunda parte agrega un servidor hecho con Node: desde esta carpeta,
en la terminal, \`node servidor.js\`, y abre la dirección que te muestra. Necesitas Node 22.13 o más nuevo.`;

const LEEME_INICIAL = (titulo, slug, carpeta, lista, modulos, desdeMain = 4, conSw = false, conLibrerias = false) => {
  const nombres = new Intl.ListFormat('es').format(lista.map((a) => `\`${a}\``));
  // En un proyecto de pruebas (Librerías 6), algunas pruebas son pasos: las escribe quien sigue la guía
  const pruebasPropias = lista.some((a) => /\.test\.ts$/.test(a));
  return `# ${titulo}: el punto de partida

${modulos === 'cli' ? 'Las plantillas, los estilos y los posts ya están hechos' : modulos === 'vite' ? (pruebasPropias ? 'El HTML, el CSS, los datos de ejemplo y parte de las pruebas ya están hechos' : 'El HTML, el CSS, los datos de ejemplo y las pruebas ya están hechos') : conLibrerias ? 'La página (el HTML, el CSS y app.js) ya está hecha' : 'El HTML y el CSS ya están hechos'}. Tú escribes el ${modulos === 'vite' ? 'código' : 'JavaScript'} en ${nombres}, paso a paso,
siguiendo la guía: https://domina-js.pages.dev/${slug}

${modulos === 'servidor' || modulos === 'cli' ? `Así queda cuando lo terminas: la carpeta \`final/\` del proyecto terminado. No tiene demo en línea, porque\nes ${modulos === 'cli' ? 'un comando' : 'un servidor'}: corre en tu computadora.` : `Así queda cuando lo terminas: https://domina-js-proyectos.pages.dev/${carpeta}/final/`}

Cada paso tiene su lugar en ${lista.length > 1 ? 'su archivo' : nombres}, entre \`// PASO n\` y \`// FIN PASO n\`.${modulos === 'vite' ? `
Además, desde el paso ${desdeMain}, cada paso agrega unas líneas en \`src/main.ts\`, que junta todo: la guía te dice cuáles.` : ''}

${modulos === 'vite' ? ABRIR_VITE(conSw, pruebasPropias) : modulos === 'cli' ? ABRIR_CLI : modulos === 'servidor' ? (conLibrerias ? ABRIR_SERVIDOR_LIB(conLibrerias) : ABRIR_SERVIDOR) : modulos === 'node' ? ABRIR_NODE : modulos === 'modulos' ? ABRIR_MODULOS : modulos === 'sw' ? ABRIR_SW : modulos === 'worker' ? ABRIR_WORKER : modulos === 'opfs' ? ABRIR_OPFS : modulos === 'webrtc' ? ABRIR_WEBRTC : 'Para verlo, abre `index.html` con doble clic en tu navegador.'}
`;
};

// Un proyecto para arreglar (// MODO: arreglar) empieza con la app entera, rota a propósito
const LEEME_ARREGLAR = (titulo, slug, carpeta, archivo) => `# ${titulo}: el punto de partida

La app ya está escrita, pero funciona mal a propósito: tiene fallas escondidas en \`${archivo}\`.
Tú las encuentras con las DevTools (F12) y las arreglas, una por una, siguiendo la guía:
https://domina-js.pages.dev/${slug}

Así queda cuando la arreglas: https://domina-js-proyectos.pages.dev/${carpeta}/final/

Para verla, abre \`index.html\` con doble clic en tu navegador.
`;

/** ¿La página carga sus scripts como módulos? Entonces necesita servirse por http */
const usaModulos = (dirFinal) => /type="module"/.test(readFileSync(join(dirFinal, 'index.html'), 'utf8'));
/** ¿El app.js crea un Web Worker y lee archivos con fetch? fetch no funciona con file:// (un Worker solo, desde un Blob, sí) */
const usaWorker = (dirFinal) => {
  if (!existsSync(join(dirFinal, 'app.js'))) return false;
  const codigo = readFileSync(join(dirFinal, 'app.js'), 'utf8');
  return /new Worker\(/.test(codigo) && /\bfetch\(/.test(codigo);
};
/** ¿El app.js guarda en el disco privado del navegador (OPFS)? Chromium no lo deja usar con file:// */
const usaOpfs = (dirFinal) => existsSync(join(dirFinal, 'app.js')) && /navigator\.storage\.getDirectory\(/.test(readFileSync(join(dirFinal, 'app.js'), 'utf8'));
/** ¿El app.js conecta pestañas con WebRTC? Con file:// no lee los ejemplos con fetch, y Safari no comparte BroadcastChannel */
const usaWebrtc = (dirFinal) => existsSync(join(dirFinal, 'app.js')) && /new RTCPeerConnection\(/.test(readFileSync(join(dirFinal, 'app.js'), 'utf8'));
/** ¿Hay que servirla por http? Con un servidor propio (servidor.js, que corre con Node), con módulos, con un Service Worker (sw.js), con un Web Worker, con OPFS o con WebRTC: ninguno anda bien con file:// */
const necesitaServidor = (dirFinal) => (esVite(dirFinal) ? 'vite' : esComando(dirFinal) ? 'cli' : existsSync(join(dirFinal, 'servidor.js')) ? (existsSync(join(dirFinal, 'publico')) ? 'servidor' : 'node') : usaModulos(dirFinal) ? 'modulos' : existsSync(join(dirFinal, 'sw.js')) ? 'sw' : usaWorker(dirFinal) ? 'worker' : usaOpfs(dirFinal) ? 'opfs' : usaWebrtc(dirFinal) ? 'webrtc' : null);

async function inicial(carpeta) {
  const base = join(PROYECTOS, carpeta);
  const final = join(base, 'final');
  const destino = join(base, 'inicial');
  const { archivos: dePasos, bloques } = await pasosDelProyecto(final);
  const nombres = dePasos.map((x) => x.archivo);
  rmSync(destino, { recursive: true, force: true });
  // Ni los archivos de pasos (van como esqueleto), ni el LEEME, ni lo que deja el proyecto al correr (SOBRA)
  // Las migraciones de Prisma tampoco: las crea quien sigue la guía, con `prisma migrate dev`
  const fuera = (origen) => nombres.some((a) => origen.replaceAll(sep, '/').endsWith('/' + a)) || origen.endsWith(sep + 'LEEME.md') || SOBRA.test(origen) || /[\\/](prisma[\\/]migrations|drizzle)([\\/]|$)/.test(origen);
  cpSync(final, destino, { recursive: true, filter: (origen) => !fuera(origen) });
  for (const { archivo, an } of dePasos) writeFileSync(join(destino, archivo), archivoEnPaso(an, 0));
  const an = dePasos[0].an;
  const titulo = readFileSync(join(base, 'README.md'), 'utf8').match(/^# \d+\. (.+)$/m)?.[1] ?? carpeta;
  // La dirección de la guía: proyectos/<slug> o librerias/<slug>
  const ruta = `${seccionDe(carpeta)}/${slugDe(carpeta)}`;
  writeFileSync(join(destino, 'LEEME.md'), an.arreglar ? LEEME_ARREGLAR(titulo, ruta, carpeta, nombres[0]) : LEEME_INICIAL(titulo, ruta, carpeta, nombres, necesitaServidor(final), dePasos.find((x) => x.an.arranque)?.an.arranque.desde, existsSync(join(final, 'public', 'sw.js')), existsSync(join(final, 'package.json')) && JSON.parse(readFileSync(join(final, 'package.json'), 'utf8')).dependencies ? JSON.parse(readFileSync(join(final, 'package.json'), 'utf8')) : false));
  console.log(`${carpeta}: inicial/ armado (${bloques.length} pasos)`);
}

// ── verificar ───────────────────────────────────────────────────
async function cargarPlaywright() {
  try {
    return await import(process.env.PLAYWRIGHT ? pathToFileURL(join(process.env.PLAYWRIGHT, 'index.mjs')).href : 'playwright');
  } catch {
    console.error('Falta Playwright: npm i -D playwright, o PLAYWRIGHT=<ruta a node_modules/playwright>');
    process.exit(1);
  }
}

// Una prueba puede correr en tres lugares:
//   - sin «donde», en la página (servida como file:// o por http, según el proyecto);
//   - con «donde: 'servidor'», en la página servida por el servidor.js del proyecto, corriendo con Node;
//   - con «donde: 'node'», en Node: su código es una función async que recibe la dirección del servidor
//     la carpeta del proyecto en ese paso (para correr, por ejemplo, `node --test` ahí) y el contexto del
//     navegador (para abrir una página que armó el proyecto). Un comando (modo 'cli') no tiene página:
//     todas sus pruebas son de Node, y lo corren ellas mismas.
async function verificar(carpeta, pw) {
  const base = join(PROYECTOS, carpeta);
  const { archivos: dePasos, bloques } = await pasosDelProyecto(join(base, 'final'));
  const modulos = necesitaServidor(join(base, 'final'));
  // preparar(dir, k), si el proyecto la tiene, deja lo que el paso necesita antes de probarlo (la base de datos)
  const { pruebas, preparar } = await import(pathToFileURL(join(base, 'pruebas.mjs')).href);
  const total = bloques.length;
  const fallas = [];
  const conNode = pruebas.some((p) => p.donde);

  // Cada paso en la guía tiene su prueba, y cada prueba es de un paso que existe
  for (let n = 1; n <= total; n++) if (!pruebas.some((p) => p.paso === n)) fallas.push(`el PASO ${n} no tiene prueba`);

  const navegador = await pw.chromium.launch();
  const tmp = mkdtempSync(join(tmpdir(), 'proyecto-'));
  for (let k = 0; k <= total; k++) {
    const dir = join(tmp, `paso-${k}`);
    cpSync(join(base, 'final'), dir, { recursive: true, filter: (o) => !SOBRA.test(o) });
    for (const { archivo, an } of dePasos) writeFileSync(join(dir, archivo), archivoEnPaso(an, k));
    // Con Vite, el paso se arma (con las dependencias de final/, enlazadas) y se prueba lo armado
    const vite = modulos === 'vite';
    // Un servidor con librerías (package.json con dependencias) también usa las de final/, enlazadas
    const enlazar = vite || existsSync(join(base, 'final', 'node_modules'));
    if (enlazar) symlinkSync(join(base, 'final', 'node_modules'), join(dir, 'node_modules'), 'junction');
    if (preparar) {
      const problema = await preparar(dir, k);
      if (problema) fallas.push(`después del PASO ${k}, no se pudo preparar: ${problema}`);
    }
    if (vite) {
      const armado = spawnSync(process.execPath, [join(dir, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'error'], { cwd: dir, encoding: 'utf8' });
      if (armado.status !== 0) fallas.push(`después del PASO ${k}, vite build falla: ${(armado.stderr || armado.stdout).trim().split('\n').slice(0, 3).join(' / ')}`);
    }
    // Un contexto nuevo por paso: así lo que guarda un paso (localStorage) no le llega al siguiente
    const contexto = await navegador.newContext();
    const pagina = await contexto.newPage();
    const errores = [];
    pagina.on('pageerror', (e) => errores.push(e.message));
    // Con módulos, la página se sirve por http: con file:// el navegador no carga import ni export
    const comando = modulos === 'cli';
    const servidor = modulos && !comando ? await servir(vite ? join(dir, 'dist') : dir) : null;
    if (!comando) {
      await pagina.goto(servidor ? `http://127.0.0.1:${servidor.address().port}/index.html` : pathToFileURL(join(dir, 'index.html')).href);
      await pagina.waitForTimeout(modulos ? 400 : 150);
    }
    if (errores.length) fallas.push(`después del PASO ${k}, la página da errores: ${errores.join(' | ')}`);
    // El servidor del proyecto, con Node, si alguna prueba lo usa (antes de escribirlo, no contesta)
    // Con Vite, las pruebas de Node reciben la dirección de lo armado (para abrir otra pestaña, o cortar la red)
    const sinServidor = (base) => ({ base, listo: true, errores: () => [], cerrar: async () => {} });
    const node = comando ? sinServidor(null) : vite ? sinServidor(`http://127.0.0.1:${servidor.address().port}`) : conNode ? await correrNode(dir) : null;
    let paginaNode = null;
    // Las pruebas de los pasos hechos pasan; la del paso siguiente todavía no
    for (const prueba of pruebas.filter((p) => p.paso <= k + 1)) {
      let ok = false;
      try {
        if (prueba.donde === 'node') ok = node.listo && (await conLimite(prueba.codigo(node.base, dir, contexto), 8000)) === true;
        else if (prueba.donde === 'servidor') {
          if (node.listo && !paginaNode) {
            paginaNode = await contexto.newPage();
            paginaNode.on('pageerror', (e) => errores.push(`(servida por Node) ${e.message}`));
            await paginaNode.goto(`${node.base}/`);
            await paginaNode.waitForTimeout(600);
          }
          ok = node.listo && (await paginaNode.evaluate(prueba.codigo)) === true;
        } else ok = (await pagina.evaluate(prueba.codigo)) === true;
      } catch {}
      if (prueba.paso <= k && !ok) fallas.push(`después del PASO ${k} falla la prueba del PASO ${prueba.paso}: ${prueba.que}`);
      if (prueba.paso === k + 1 && ok) fallas.push(`la prueba del PASO ${prueba.paso} ya pasa antes de escribirlo: ${prueba.que}`);
    }
    if (node?.errores().length) fallas.push(`después del PASO ${k}, el servidor da errores: ${node.errores().join(' | ')}`);
    await contexto.close();
    servidor?.close();
    await node?.cerrar();
    // El enlace se quita antes de borrar la carpeta: borrarla no debe tocar el node_modules de final/
    if (enlazar) unlinkSync(join(dir, 'node_modules'));
  }
  await navegador.close();
  rmSync(tmp, { recursive: true, force: true });

  // inicial/ debe ser exactamente el esqueleto que sale de final/
  for (const { archivo, an } of dePasos) {
    const ini = join(base, 'inicial', archivo);
    if (!existsSync(ini)) fallas.push(`falta inicial/${archivo} (node herramientas/proyectos.mjs inicial)`);
    else if (readFileSync(ini, 'utf8') !== archivoEnPaso(an, 0)) fallas.push(`inicial/${archivo} no coincide con final/: vuelve a armarlo`);
  }

  console.log(fallas.length ? `${carpeta}: ${fallas.length} fallas\n  - ${fallas.join('\n  - ')}` : `${carpeta}: los ${total} pasos funcionan`);
  return fallas.length === 0;
}

const conLimite = (promesa, ms) => Promise.race([promesa, new Promise((_, no) => setTimeout(() => no(new Error('tardó demasiado')), ms))]);

/** Un puerto libre: se abre un servidor en el puerto 0 y se mira cuál le tocó */
const puertoLibre = () => new Promise((listo) => {
  const s = createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => listo(port));
  });
});

/** Corre `node servidor.js` en la carpeta, con PUERTO, y espera a que conteste (o a que pasen 3 segundos) */
async function correrNode(dir) {
  const puerto = await puertoLibre();
  const base = `http://127.0.0.1:${puerto}`;
  const hijo = spawn(process.execPath, [...(existsSync(join(dir, '.env')) ? ['--env-file=.env'] : []), 'servidor.js'], { cwd: dir, env: { ...process.env, PUERTO: String(puerto), NODE_NO_WARNINGS: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  let termino = false;
  hijo.stderr.on('data', (d) => (stderr += d));
  hijo.stdout.on('data', () => {});
  hijo.on('exit', () => (termino = true));
  let listo = false;
  for (let i = 0; i < 30 && !termino && !listo; i++) {
    try {
      await fetch(`${base}/`, { signal: AbortSignal.timeout(300) });
      listo = true;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  return {
    base,
    listo,
    errores: () => (stderr.trim() ? [stderr.trim().split('\n').slice(0, 3).join(' / ')] : []),
    cerrar: () => (termino ? Promise.resolve() : new Promise((r) => { hijo.on('exit', r); hijo.kill(); })),
  };
}

/** Un servidor de archivos mínimo en un puerto libre, para las páginas con módulos */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.pdf': 'application/pdf', '.webm': 'video/webm', '.mp4': 'video/mp4' };
function servir(dir) {
  const servidor = createServer((pedido, respuesta) => {
    let ruta = join(dir, decodeURIComponent(new URL(pedido.url, 'http://x').pathname));
    // una carpeta se contesta con su index.html, como cualquier servidor (lo pide el Service Worker con './')
    if (existsSync(ruta) && statSync(ruta).isDirectory()) ruta = join(ruta, 'index.html');
    if (!ruta.startsWith(dir) || !existsSync(ruta)) return respuesta.writeHead(404).end();
    const punto = ruta.lastIndexOf('.');
    respuesta.writeHead(200, { 'Content-Type': TIPOS[ruta.slice(punto)] ?? 'application/octet-stream' });
    respuesta.end(readFileSync(ruta));
  });
  return new Promise((listo) => servidor.listen(0, '127.0.0.1', () => listo(servidor)));
}

// ── zips ────────────────────────────────────────────────────────
// Un zip mínimo: cada archivo comprimido con deflate, más el directorio central
function zip(entradas) {
  const partes = [];
  const central = [];
  let desplazamiento = 0;
  for (const { nombre, datos } of entradas) {
    const nombreB = Buffer.from(nombre, 'utf8');
    const comprimido = deflateRawSync(datos, { level: 9 });
    const crc = crc32(datos);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // nombres en UTF-8
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt32LE(0, 10); // fecha y hora: no importan
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comprimido.length, 18);
    local.writeUInt32LE(datos.length, 22);
    local.writeUInt16LE(nombreB.length, 26);
    partes.push(local, nombreB, comprimido);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(comprimido.length, 20);
    c.writeUInt32LE(datos.length, 24);
    c.writeUInt16LE(nombreB.length, 28);
    c.writeUInt32LE(desplazamiento, 42);
    central.push(c, nombreB);
    desplazamiento += 30 + nombreB.length + comprimido.length;
  }
  const centralB = Buffer.concat(central);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(entradas.length, 8);
  fin.writeUInt16LE(entradas.length, 10);
  fin.writeUInt32LE(centralB.length, 12);
  fin.writeUInt32LE(desplazamiento, 16);
  return Buffer.concat([...partes, centralB, fin]);
}

function zips() {
  for (const carpeta of carpetas()) {
    const slug = slugDe(carpeta);
    const destino = join(RAIZ, 'dist', seccionDe(carpeta), slug);
    mkdirSync(destino, { recursive: true });
    for (const tipo of ['inicial', 'final']) {
      const dir = join(PROYECTOS, carpeta, tipo);
      if (!existsSync(dir)) continue;
      // Sin la base de datos que deja el servidor al correr (26, 28)
      const entradas = archivos(dir).filter((r) => !SOBRA.test(r)).map((r) => ({ nombre: `${slug}/${r}`, datos: readFileSync(join(dir, r)) }));
      writeFileSync(join(destino, `proyecto-${tipo}.zip`), zip(entradas));
    }
    console.log(`${carpeta}: zips en dist/${seccionDe(carpeta)}/${slug}/`);
  }
}

// ── main ────────────────────────────────────────────────────────
const [comando, carpeta] = process.argv.slice(2);
if (comando === 'inicial') for (const c of carpetas(carpeta)) await inicial(c);
else if (comando === 'zips') zips();
else if (comando === 'verificar') {
  const pw = await cargarPlaywright();
  let ok = true;
  for (const c of carpetas(carpeta)) ok = (await verificar(c, pw)) && ok;
  process.exit(ok ? 0 : 1);
} else {
  console.log('Uso: node herramientas/proyectos.mjs <inicial|verificar|zips> [carpeta]');
  process.exit(1);
}
