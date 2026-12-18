# Estación de Diagnóstico — guía del taller

Web-guía del taller de diagnóstico de equipos del Institut Pedralbes: los PC rotos
del centro se examinan a sí mismos (arrancando desde fuera de su disco) y vuelven al aula.

Inspirada en el formato de `rousmedina/proyectos-raspberry` (React + esbuild +
contenido en `data.json` + GitHub Pages), con diseño y contenido propios.

## Estructura

- `fuente/src/data.json` — TODO el contenido (piezas, flujo por red, programas de la Pi,
  pruebas, pacientes del simulador, material, fallos). Editar aquí, no en el código.
- `fuente/src/app.jsx` — pinta `data.json`, anima (motion) y hace interactivas las secciones.
- `fuente/src/escena.jsx` — la placa 3D del servidor que se desmonta con el scroll (three.js, carga diferida).
- `fuente/src/estilo.css` — tema propio (papel + cobre; simulador en panel oscuro).
- `fuente/src/fonts/` — Archivo y Archivo Black (SIL OFL, en el repo).
- `index.html` / `estilo.css` / `app.js` — **generados**, no editar a mano.

## Construir

```bash
cd fuente && npm install && npm run build
```

El build deja la web lista en la raíz con sello de versión anti-caché.

## Servir en local (para probarla)

```bash
python3 -m http.server 8899   # → http://127.0.0.1:8899
```

Los módulos ES no funcionan con `file://`: hace falta un servidor.

## Publicar

Subir el repo a GitHub y activar Pages (raíz de la rama `main`).

## Estado

- Construida y verificada en navegador: flujo completo del simulador
  (paciente → arranque USB → pruebas RAM/SMART → informe con veredicto), FAQ,
  propuesta imprimible (Ctrl+P) y aviso honesto al pie.
- Pendiente: publicar en GitHub Pages cuando se confirme.
