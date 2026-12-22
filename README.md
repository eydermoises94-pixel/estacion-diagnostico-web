# Estación de Diagnóstico — guía del taller

Web-guía del taller de diagnóstico de equipos del Institut Pedralbes: los PC rotos
del centro se examinan a sí mismos (arrancando desde fuera de su disco) y vuelven al aula.

Inspirada en el formato de `rousmedina/proyectos-raspberry` (React + esbuild +
contenido en `data.json` + GitHub Pages), con diseño y contenido propios.

## Estructura

- `fuente/src/data.json` / `data.ca.json` — TODO el contenido en castellano y catalán
  (piezas, flujo por red, programas de la Pi, montaje paso a paso, pruebas,
  pacientes del simulador, material, fallos). Editar aquí, no en el código.
- `fuente/src/app.tsx` — pinta los datos, anima (motion) y hace interactivas las secciones.
- `fuente/src/escena.tsx` — la placa isométrica del servidor que se desmonta con el scroll (canvas 2D, carga diferida).
- `fuente/src/simulador-logica.ts` — máquina de estados pura del simulador (con tests).
- `fuente/src/tipos.ts` — tipos de los datos y del simulador. `i18n.ts` — textos de interfaz es/ca.
- `fuente/src/estilo.css` — tema propio (salvia/petróleo/coral; simulador en panel oscuro).
- `fuente/src/fonts/` — Archivo y Archivo Black (SIL OFL, en el repo).
- `index.html` / `estilo.css` / `app.js` / `sw.js` / `manifest.webmanifest` — **generados**, no editar a mano.

## Construir y probar

```bash
cd fuente && npm install
npm run typecheck   # tsc --noEmit (TypeScript strict)
npm test            # tests de la máquina de estados del simulador
npm run build       # raíz del repo, con prerender + service worker
```

El build prerenderiza el HTML (la guía se lee sin JavaScript), genera el
service worker de la PWA (offline tras la primera visita) y deja sello de
versión anti-caché. Con `BUILD_OUT=../dist npm run build` sale a `dist/`
(es lo que hace CI).

## Servir en local (para probarla)

```bash
python3 -m http.server 8899   # → http://127.0.0.1:8899
```

Los módulos ES no funcionan con `file://`: hace falta un servidor.

## Publicar

GitHub Actions (`.github/workflows/pages.yml`): en cada push a `main` corre
typecheck + tests, construye a `dist/` y despliega en GitHub Pages
(`configure-pages` con `enablement: true` activa Pages la primera vez).
La web queda en `https://eydermoises94-pixel.github.io/estacion-diagnostico-web/`.

## Estado

- Montaje paso a paso desde cero (Pi, SSD, PXE proxy + TFTP, SystemRescue por
  NFS, menú de arranque, cuaderno Flask y primera prueba), con comandos,
  tiempos y verificación de cada paso, en castellano y catalán.
- Simulador completo (paciente → arranque PXE → pruebas → informe con veredicto),
  informe descargable en PDF (impresión de solo la ficha), FAQ y aviso honesto al pie.
- Bilingüe es/ca con selector en la barra (se recuerda la elección).
- PWA instalable y offline; HTML prerenderizado.
- Código en TypeScript strict; CI con typecheck y tests antes de publicar.
