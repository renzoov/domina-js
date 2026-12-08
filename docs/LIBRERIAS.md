# Plan: sección «Librerías»

> Estado: **completa (7-dic-2026).** Los 10 proyectos están publicados, con su guía, sus zips y sus pruebas. /librerias muestra los 10 en un bento por nivel y el índice de las librerías. Los datos están en `src/data/librerias.ts` (cada proyecto con `publicado: true`). El código va en el submódulo, en `proyectos/librerias/<NN-slug>/`; la guía, en `src/content/librerias/<slug>.mdx` (página `src/pages/librerias/[slug].astro`); `herramientas/proyectos.mjs` también los arma, verifica y comprime (zips en `dist/librerias/<slug>/`). El progreso se guarda como `libreria/<slug>/paso-n`.
> Es la continuación de [`PROYECTOS.md`](PROYECTOS.md): primero los 30 proyectos con JavaScript solo, después estos 10 con las librerías más usadas para hacer aplicaciones.

## 1. Objetivo

En el trabajo real casi nadie escribe todo desde cero: se apoya en librerías probadas. Esta sección enseña **las más usadas para hacer aplicaciones**, en 10 proyectos guiados. No son frameworks de interfaz (React, Vue y compañía están en la sección 17 del curso, a alto nivel). Son piezas concretas: validar datos, guardar contraseñas, hablar con una base de datos, dibujar un mapa, generar un PDF.

Tres ideas guían la sección:

- **Primero lo nativo, después la librería.** Quien llega acá ya hizo los 30 proyectos con JavaScript solo. Cada proyecto muestra qué resuelve la librería que antes había que programar a mano, y cuándo **no** hace falta instalarla.
- **Comparar.** Varias librerías aparecen de a pares para ver sus diferencias: ws y Socket.IO, Prisma y Drizzle, bcrypt y argon2, axios y `fetch`, uuid y `crypto.randomUUID()`. Y en los proyectos 7 y 9 el servidor se escribe primero con `node:http` y después con Express.
- **Pocas librerías por proyecto:** dos o tres, cuatro como máximo, para que se entienda qué hace cada una.

## 2. Formato

Es el mismo de la sección Proyectos (ver `PROYECTOS.md`, secciones 2 a 5), con estas diferencias:

- **Se instala con npm.** Cada proyecto trae un `package.json` con las versiones **fijas** (sin `^`) y su `package-lock.json`, para que la guía coincida siempre con lo instalado. El primer paso es `npm install`. Los zips no incluyen `node_modules`.
- **«Lo nuevo de este proyecto» presenta las librerías:** qué problema resuelven, cómo se instalan, su documentación oficial (con el componente `Oficial`, que abre otra pestaña) y, cuando aplica, **qué ofrece ya el lenguaje** sin instalar nada.
- **Los proyectos en el navegador (1 a 6)** usan Vite 8 con TypeScript 6, Vitest 5 y ESLint 10. Tienen demo en línea: `final/dist/` va commiteado, y `proyectos/_redirects` lleva tres líneas por proyecto (`final`, `final/` y `final/index.html` → `final/dist/`).
- **Los proyectos con servidor (7 a 10)** corren en tu computadora con Node 22.13 o más nuevo, sin demo en línea (`sinDemo: true`). El servidor entrega una página ya hecha, en `publico/`, que muestra lo que pasa por dentro (paquetes, sentencias SQL, tiempos, memoria). La guía es sobre el servidor. Ver la sección 4.
- **Las pruebas:** cada paso tiene su prueba en `pruebas.mjs`, y `node herramientas/proyectos.mjs verificar` comprueba que cada paso pase y que el siguiente todavía falle. Los proyectos con Vite suman sus pruebas de Vitest.
- **Diseño:** la portada y las guías usan el sistema del sitio, con el **naranja** (`--naranja`) como color de la sección. Cada proyecto tiene su propio diseño, elegido de una ronda de 10 bocetos hecha con un generador propio (sin Impeccable).

## 3. Las 24 librerías

| Para qué | Librerías |
|---|---|
| Validar datos | **Zod** |
| Leer y escribir CSV | **Papa Parse** |
| Identificadores únicos | **uuid** (frente a `crypto.randomUUID()`) |
| Markdown y HTML seguro | **marked**, **DOMPurify** |
| Arrastrar y animar | **SortableJS**, **GSAP** |
| Mapas, búsqueda y almacenamiento | **Leaflet**, **Fuse.js**, **idb** |
| Peticiones y gráficos | **axios** (frente a `fetch`), **Chart.js** |
| Pruebas | **MSW** |
| Tiempo real y registros | **ws**, **Socket.IO**, **pino** |
| Bases de datos | **Prisma**, **Drizzle** |
| Contraseñas y sesiones | **bcrypt**, **argon2**, **jose** |
| Archivos | **sharp**, **pdf-lib**, **fflate** |
| Servidor (7 a 10) | **Express** |

**Lo que reemplaza a librerías viejas** (Temporal, `structuredClone`, `Object.groupBy`, `node --env-file`, `styleText` y `parseArgs`) ya se usa en los 30 proyectos de JavaScript, así que acá no se repite. Solo se suman dos comparaciones: `crypto.randomUUID()` con uuid (proyecto 1) y `fetch` con axios (proyecto 5).

## 4. Los servidores: `node:http` y Express

Al principio el plan era hacer cada proyecto con servidor dos veces, en `final-nativo/` y `final-express/`, con la guía en pestañas. Al construirlos se decidió otra cosa: **un solo `final/`**, y la comparación va dentro de la misma guía, solo donde enseña algo.

| Proyecto | Servidor |
|---|---|
| 7. Chat con salas | `node:http` con ws en la parte A; en la parte C, Express con Socket.IO sobre el mismo servidor |
| 8. Biblioteca de préstamos | Express desde el principio: lo nuevo es Prisma y las sesiones |
| 9. API de pedidos | `node:http` en los pasos 1 a 9 (rutas como datos); en el 10, Express atiende la **misma lista de rutas** sin cambiarlas |
| 10. Generador de certificados | Express desde el principio: lo nuevo son los archivos (multipart con `Request.formData()`, sin multer) |

Todos usan Express 5, que ya atrapa los errores de las funciones `async`, y terminan con un manejador de errores de cuatro parámetros.

## 5. Lista de proyectos

Cada uno con el diseño que se eligió.

### Fácil

**1. Importador de contactos** · Papa Parse, Zod, uuid · diseño «Bandeja» · 11 pasos
El CSV del Club Ciclista Rímac, de 2.384 filas con 43 errores, se lee por partes sin trabar la página. Zod revisa cada fila y marca el error en la celda exacta, para corregirlo ahí mismo. Los ids comparan uuid con `crypto.randomUUID()`. Al final se baja el CSV limpio.

**2. Notas en Markdown seguras** · marked, DOMPurify · diseño «En la compu y en el teléfono» · 10 pasos
Una libreta en Markdown con vista previa en una laptop y en un teléfono a la vez. La nota trampa «Me llegó por WhatsApp» trae un XSS que lee la cookie: primero corre con solo marked, y después DOMPurify lo desarma. Se compara con el parser del proyecto 18.

**3. Planificador del día animado** · SortableJS, GSAP · diseño «El reloj del día» · 10 pasos
Las tareas se arrastran entre mañana, tarde y noche, con el mouse, el dedo o el teclado. Un reloj de 24 horas tiene un arco por tarea, que GSAP lleva hasta su hora nueva. Respeta `prefers-reduced-motion`.

### Intermedio

**4. Explorador de ciudades** · Leaflet, Fuse.js, idb · diseño «Buscar con errores» · 10 pasos
Un mapa oscuro de OpenStreetMap donde «barselona» encuentra Barcelona. Las favoritas se guardan con idb.

**5. Panel del clima** · axios, Chart.js · diseño «¿Llevo paraguas?» · 10 pasos
El pronóstico de lluvia de Open-Meteo (sin clave) para dos ciudades, pedido con `fetch` y con axios (interceptores, tiempo máximo, cancelación). Los gráficos mezclan barras y línea, y se pueden ensayar errores.

**6. Pruebas sin internet** · MSW · diseño «El doble» · 10 pasos
El panel del 5, probado sin la API real. Los mismos handlers sirven para Vitest y para la página, donde eliges el escenario: normal, 400, 500, lento, vacío o sin conexión.

### Avanzado (servidor con Node)

**7. Chat con salas** · ws, Socket.IO, Zod, pino, Express · diseño «Entre dos» · 11 pasos
Primero con ws, programando a mano las salas, el latido y la reconexión; después con Express y Socket.IO. Zod revisa cada mensaje y pino lo anota. Lleva pruebas con `node:test`.

**8. Biblioteca de préstamos** · Prisma, bcrypt, Express · diseño «El esquema vivo» · 9 pasos
La Biblioteca del Barrio en SQLite: tablas, relaciones y migraciones con Prisma 7, transacciones, contraseñas con bcrypt y sesiones en la base con una cookie `HttpOnly`.

**9. API de pedidos para la tienda** · Drizzle, argon2, jose, Zod, Express · diseño «Todo o nada» · 10 pasos
La API de la Ferretería Don Lucho del proyecto 5: el carrito se vuelve pedido dentro de una transacción, con contraseñas en argon2, tokens JWT con jose y Zod en la puerta. Hace par con el 8 (Drizzle frente a Prisma, argon2 frente a bcrypt, tokens frente a sesiones).

**10. Generador de certificados** · sharp, pdf-lib, fflate, Express · diseño «La pila» · 7 pasos
Subes un logo y una lista de nombres, y bajas un ZIP con un PDF por persona. sharp endereza y recorta el logo. pdf-lib dibuja cada certificado con una fuente incrustada y achica los nombres largos. fflate arma el ZIP de una vez y por partes, con límites de subida, píxeles y nombres.

## 6. Qué librería va en cada proyecto, y su versión

| Librería | Proyecto | Versión |
|---|---|---|
| Zod | 1, 7, 9 | 4.6.7 |
| Papa Parse | 1 | 5.7.1 |
| uuid | 1 | 14.0.3 |
| marked, DOMPurify | 2 | 18.4.0, 3.5.1 |
| SortableJS, GSAP | 3 | 1.15.7, 3.15.1 |
| Leaflet, Fuse.js, idb | 4 | 1.9.4, 7.5.0, 8.0.4 |
| axios, Chart.js | 5, 6 | 1.22.0, 4.6.3 |
| MSW | 6 | 3.0.9 |
| ws, Socket.IO, pino | 7 | 8.23.1, 4.8.4, 10.4.0 |
| Prisma, bcrypt | 8 | 7.10.1, 6.0.0 |
| Drizzle (drizzle-orm, drizzle-kit), argon2, jose | 9 | 0.45.4, 0.31.11, 0.45.2, 6.3.0 |
| sharp, pdf-lib (con @pdf-lib/fontkit), fflate | 10 | 0.35.6, 1.17.1 (1.1.1), 0.8.4 |
| Express | 7, 8, 9, 10 | 5.3.0 |

Las herramientas que acompañan no se cuentan entre las 24: Vite 8.4.1, TypeScript 6.0.3, Vitest 5.1.2, ESLint 10.16.0, jsdom, fake-indexeddb, Testing Library, better-sqlite3 (8 y 9) y pino-pretty.

## 7. Decisiones

**Tomadas (2026-11-23):**

- Son 10 proyectos con 24 librerías, más Express en los cuatro proyectos con servidor.
- Nada de frameworks de interfaz, ni Bun, ni Deno.

**Tomadas al construir (6 y 7 de diciembre de 2026):**

- **Las versiones** se fijaron al empezar cada proyecto, con la última estable de ese día (la tabla de la sección 6). Prisma quedó en la 7 y no en la 8, que todavía era una versión de prueba.
- **La sección se publicó después de Proyectos**, cuando ya estaban los 30.
- **El proyecto piloto fue el 1**, el Importador de contactos. Con él se armó la colección `librerias`, la página de la guía y el modo de la herramienta de pasos.
- **Un solo `final/` por proyecto con servidor**, en lugar de una versión nativa y otra con Express (la sección 4).
- **Los diseños, sin Impeccable:** 10 bocetos por proyecto, con un generador propio y una galería local.

No quedan decisiones pendientes.
