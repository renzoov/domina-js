// Los 10 proyectos de la sección «Librerías», en orden (plan completo en docs/LIBRERIAS.md, sección 5).
// Alimenta la portada de /librerias. Mientras un proyecto no tenga su guía, su tarjeta va apagada,
// con «Próximamente»: al publicarlo, se le pone publicado: true.

export type NivelLib = 'facil' | 'intermedio' | 'avanzado';

/**
 * Tamaño de la tarjeta en el bento (rejilla de 12 columnas), como en /proyectos:
 * - destacado: 6 columnas y 2 filas, a la izquierda (el hueco lo llenan dos anchos);
 * - ancho: 6 columnas; tercio: 4 columnas.
 */
export type TamanoLib = 'destacado' | 'ancho' | 'tercio';

export interface ProyectoLib {
  numero: number;
  slug: string;
  titulo: string;
  /** Una o dos líneas, máximo 120 caracteres */
  resumen: string;
  nivel: NivelLib;
  /** Las librerías que usa, en el orden en que aparecen */
  librerias: string[];
  tamano: TamanoLib;
  /** Solo en las destacadas: lo que hace la aplicación, en tres o cuatro frases cortas */
  puntos?: string[];
  /** Con servidor de Node: se hace dos veces, con node:http y con Express */
  servidor?: boolean;
  /** Ya tiene su guía: la tarjeta enlaza a ella. Si no, se muestra apagada, con «Próximamente» */
  publicado?: boolean;
}

export const NIVELES_LIB: Record<NivelLib, { nombre: string; plural: string; color: string; nota: string }> = {
  facil: { nombre: 'Fácil', plural: 'Fáciles', color: 'lima', nota: 'en el navegador, con Vite' },
  intermedio: { nombre: 'Intermedio', plural: 'Intermedios', color: 'azul', nota: 'mapas, APIs y pruebas' },
  avanzado: { nombre: 'Avanzado', plural: 'Avanzados', color: 'naranja', nota: 'con servidor: cada uno con node:http y con Express' },
};

export const proyectosLib: ProyectoLib[] = [
  // ── Fácil ──
  { numero: 1, slug: 'importador-de-contactos', titulo: 'Importador de contactos', nivel: 'facil', tamano: 'destacado',
    resumen: 'Un CSV con miles de contactos que se lee por partes, sin congelar la página, y sale limpio.',
    puntos: [
      'Papa Parse lee el archivo de a pedazos, con una barra de avance',
      'Zod valida cada fila y marca el error en la celda exacta',
      'Corriges ahí mismo, y exportas el CSV limpio',
      'Ids con crypto.randomUUID() y con uuid v7, ordenables por fecha',
    ],
    librerias: ['Papa Parse', 'Zod', 'uuid'], publicado: true },
  { numero: 2, slug: 'notas-markdown', titulo: 'Notas en Markdown seguras', nivel: 'facil', tamano: 'ancho',
    resumen: 'Una libreta en Markdown con vista previa. Una nota trampa trae un ataque XSS, y DOMPurify lo desarma.',
    librerias: ['marked', 'DOMPurify'], publicado: true },
  { numero: 3, slug: 'planificador-animado', titulo: 'Planificador del día animado', nivel: 'facil', tamano: 'ancho',
    resumen: 'Tareas que se arrastran entre mañana, tarde y noche, también con el dedo, y un reloj de 24 horas que GSAP acomoda solo.',
    librerias: ['SortableJS', 'GSAP'], publicado: true },

  // ── Intermedio ──
  { numero: 4, slug: 'explorador-de-ciudades', titulo: 'Explorador de ciudades', nivel: 'intermedio', tamano: 'tercio',
    resumen: 'Un mapa donde «barselona» encuentra Barcelona. Las favoritas quedan marcadas y guardadas.',
    librerias: ['Leaflet', 'Fuse.js', 'idb'], publicado: true },
  { numero: 5, slug: 'panel-del-clima', titulo: 'Panel del clima', nivel: 'intermedio', tamano: 'tercio',
    resumen: 'El pronóstico de tus ciudades en gráficos, con axios y con fetch, para ver qué agrega cada uno.',
    librerias: ['axios', 'Chart.js'], publicado: true },
  { numero: 6, slug: 'pruebas-sin-internet', titulo: 'Pruebas sin internet', nivel: 'intermedio', tamano: 'tercio',
    resumen: 'Pruebas del panel del clima sin la API real: respuestas normales, errores, lentitud y datos vacíos.',
    librerias: ['MSW'], publicado: true },

  // ── Avanzado ──
  { numero: 7, slug: 'chat-con-salas', titulo: 'Chat con salas', nivel: 'avanzado', tamano: 'ancho', servidor: true,
    resumen: 'Primero con ws, programando a mano el latido y la reconexión; después con Socket.IO, con salas.',
    librerias: ['ws', 'Socket.IO', 'Zod', 'pino'], publicado: true },
  { numero: 8, slug: 'biblioteca-de-prestamos', titulo: 'Biblioteca de préstamos', nivel: 'avanzado', tamano: 'ancho', servidor: true,
    resumen: 'Libros, socios y préstamos en una base de datos con migraciones, y sesiones con contraseña.',
    librerias: ['Prisma', 'bcrypt'], publicado: true },
  { numero: 9, slug: 'api-de-pedidos', titulo: 'API de pedidos para la tienda', nivel: 'avanzado', tamano: 'ancho', servidor: true,
    resumen: 'El backend de la tienda: el carrito se vuelve pedido en una transacción, con tokens JWT.',
    librerias: ['Drizzle', 'argon2', 'jose', 'Zod'], publicado: true },
  { numero: 10, slug: 'generador-de-certificados', titulo: 'Generador de certificados', nivel: 'avanzado', tamano: 'ancho', servidor: true,
    resumen: 'Subes un logo y una lista de nombres, y bajas un ZIP con un certificado en PDF por persona.',
    librerias: ['sharp', 'pdf-lib', 'fflate'], publicado: true },
];

/** Las 24 librerías (más Express), para qué sirven, en el orden del índice de la portada */
export const LIBRERIAS: { nombre: string; para: string }[] = [
  { nombre: 'Zod', para: 'validar datos' },
  { nombre: 'Papa Parse', para: 'leer y escribir CSV' },
  { nombre: 'uuid', para: 'identificadores únicos' },
  { nombre: 'marked', para: 'Markdown a HTML' },
  { nombre: 'DOMPurify', para: 'HTML seguro' },
  { nombre: 'SortableJS', para: 'arrastrar y ordenar' },
  { nombre: 'GSAP', para: 'animar' },
  { nombre: 'Leaflet', para: 'mapas' },
  { nombre: 'Fuse.js', para: 'buscar aunque escribas mal' },
  { nombre: 'idb', para: 'IndexedDB con promesas' },
  { nombre: 'axios', para: 'peticiones HTTP' },
  { nombre: 'Chart.js', para: 'gráficos' },
  { nombre: 'MSW', para: 'simular una API en las pruebas' },
  { nombre: 'ws', para: 'WebSocket en Node' },
  { nombre: 'Socket.IO', para: 'tiempo real con salas' },
  { nombre: 'pino', para: 'registros del servidor' },
  { nombre: 'Prisma', para: 'base de datos' },
  { nombre: 'Drizzle', para: 'base de datos, con SQL a la vista' },
  { nombre: 'bcrypt', para: 'guardar contraseñas' },
  { nombre: 'argon2', para: 'guardar contraseñas' },
  { nombre: 'jose', para: 'tokens JWT' },
  { nombre: 'sharp', para: 'imágenes en el servidor' },
  { nombre: 'pdf-lib', para: 'crear PDF' },
  { nombre: 'fflate', para: 'comprimir en ZIP' },
  { nombre: 'Express', para: 'servidor, frente a node:http' },
];
