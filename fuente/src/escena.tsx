// escena.tsx — ilustración isométrica de la placa (canvas 2D, sin dependencias)
// Proyector isométrico propio: cajas y prismas con caras sombreadas, explosión suave
// ligada al scroll y piezas interactivas: al pasar el puntero (o tocar) se ilumina la
// pieza y sale su nombre; al tocarla queda fijada.
import React, { useEffect, useRef, useState } from 'react';

const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

/* paleta de la escena, en armonía con la página */
const C = {
  placa: '#24555a',
  placaLuz: '#34727a',
  placaSombra: '#173b3f',
  crema: '#f3eee1',
  cremaSombra: '#c9c1ad',
  metal: '#d9d3c4',
  metalSombra: '#9a9383',
  chip: '#1f2c33',
  chipLuz: '#2c3c45',
  oro: '#e8b84b',
  oroHondo: '#b98a2b',
  sombra: 'rgba(18, 42, 46, .20)',
  traza: 'rgba(243, 238, 225, .28)',
};

/* piezas: posición, tamaño, altura, desplazamiento al explotar y radio de toque */
interface Pieza {
  id: string; nom: string; x: number; z: number; w: number; d: number;
  h: number; r: number; tipo: string; sube: number; saleX?: number; toque: number;
}
const PIEZAS: Pieza[] = [
  { id: 'soc',     nom: 'SoC',      x: 0.05,  z: -0.1,  w: 1.3,  d: 1.3,  h: 0.16, r: 0.14, tipo: 'chip',      sube: 1.7,  toque: 1.15 },
  { id: 'ram',     nom: 'RAM',      x: 1.55,  z: -0.55, w: 0.75, d: 1.0,  h: 0.1,  r: 0.08, tipo: 'chip',      sube: 1.25, toque: 0.9 },
  { id: 'wifi',    nom: 'Wi‑Fi',    x: -2.15, z: -1.15, w: 1.55, d: 1.05, h: 0.12, r: 0.1,  tipo: 'escaparate', sube: 1.0,  toque: 1.1 },
  { id: 'gpio',    nom: 'GPIO',     x: -0.1,  z: 2.05,  w: 4.7,  d: 0.55, h: 0.14, r: 0.08, tipo: 'gpio',      sube: 1.55, toque: 2.2 },
  { id: 'usb',     nom: 'USB',      x: 3.95,  z: 0.7,   w: 0.8,  d: 1.3,  h: 0.78, r: 0.1,  tipo: 'puerto',    sube: 0.55, saleX: 1.0, toque: 1.0 },
  { id: 'rj45',    nom: 'Ethernet', x: 3.75,  z: -0.95, w: 1.25, d: 1.0,  h: 0.76, r: 0.1,  tipo: 'puerto',    sube: 0.45, saleX: 0.9, toque: 0.95 },
  { id: 'usbc',    nom: 'USB‑C',    x: -3.9,  z: 1.35,  w: 0.62, d: 0.32, h: 0.26, r: 0.12, tipo: 'puerto',    sube: 0.35, saleX: -0.8, toque: 0.62 },
  { id: 'microsd', nom: 'microSD',  x: -3.9,  z: -1.3,  w: 0.42, d: 0.85, h: 0.07, r: 0.06, tipo: 'puerto',    sube: 0.3,  saleX: -0.7, toque: 0.62 },
  { id: 'hdmi',    nom: 'HDMI',     x: -3.9,  z: 0.1,   w: 0.5,  d: 0.34, h: 0.18, r: 0.08, tipo: 'puerto',    sube: 0.3,  saleX: -0.8, toque: 0.62 },
];

export default function EscenaEstacion() {
  const raiz = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const prog = useRef(0);
  const datos = useRef<{ pos: Record<string, number[]>; hover: number; pin: number; px: number; py: number }>({ pos: {}, hover: -1, pin: -1, px: 0, py: 0 });
  const [rotulo, setRotulo] = useState('');

  /* progreso 0→1 con el scroll dentro de la portada alta */
  useEffect(() => {
    const sec = raiz.current?.closest('.escena');
    if (!sec) return;
    let raf = 0;
    const medir = () => {
      const r = sec.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      prog.current = total > 0 ? Math.min(Math.max(-r.top / total, 0), 1) : 0;
    };
    medir();
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(medir); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', medir);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', medir); cancelAnimationFrame(raf); };
  }, []);

  /* interacción: el puntero inclina la placa y elige pieza; un toque la fija */
  useEffect(() => {
    const canvas = lienzo.current;
    if (!canvas) return;

    const mover = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const d = datos.current;
      d.px = (x / r.width - 0.5) * 2;
      d.py = (y / r.height - 0.5) * 2;
      let mejor = '', dist = Infinity;
      for (const q of PIEZAS) {
        const p = d.pos[q.id];
        if (!p) continue;
        const dd = Math.hypot(p[0] - x, p[1] - y) / (q.toque * p[2]);
        if (dd < 1 && dd < dist) { dist = dd; mejor = q.id; }
      }
      const idx = PIEZAS.findIndex(q => q.id === mejor);
      if (idx !== d.hover) { d.hover = idx; if (d.pin < 0) setRotulo(idx >= 0 ? PIEZAS[idx].nom : ''); }
    };
    const salir = () => { const d = datos.current; d.hover = -1; d.px = 0; d.py = 0; if (d.pin < 0) setRotulo(''); };
    const tocar = (e: PointerEvent) => {
      mover(e);
      const d = datos.current;
      d.pin = d.hover;
      setRotulo(d.pin >= 0 ? PIEZAS[d.pin].nom : '');
    };

    canvas.addEventListener('pointermove', mover);
    canvas.addEventListener('pointerleave', salir);
    canvas.addEventListener('pointerdown', tocar);
    canvas.style.cursor = 'pointer';
    return () => {
      canvas.removeEventListener('pointermove', mover);
      canvas.removeEventListener('pointerleave', salir);
      canvas.removeEventListener('pointerdown', tocar);
    };
  }, []);

  useEffect(() => {
    const canvas = lienzo.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cv: HTMLCanvasElement = canvas;
    const g: CanvasRenderingContext2D = ctx;
    const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 1, H = 1, S = 30, OX = 0, OY = 0, raf = 0, visible = true;
    let inclinacionX = 0, inclinacionY = 0, vertical = false, oy = 0;

    function medir() {
      const p = cv.parentElement;
      if (!p) return;
      W = p.clientWidth; H = p.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      vertical = W / H < 1;
      if (!vertical) { S = Math.min(W, H) / 19.6; OX = W * 0.735; OY = H * 0.67; oy = OY; }
      else { S = W / 20; OX = W * 0.5; oy = H * 0.86; OY = oy; }
    }
    medir();
    addEventListener('resize', medir);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.02 });
    io.observe(cv);

    /* proyector isométrico: mundo (x, y arriba, z) → pantalla */
    function pr(x: number, y: number, z: number): [number, number] {
      return [(x - z) * COS * S + OX, (x + z) * SIN * S - y * S + OY];
    }
    /* prisma redondeado por extrusión de capas (caras superior y laterales) */
    function prisma(cx: number, cz: number, w: number, d: number, h: number, y0: number, colorTop: string, colorLado: string, r: number, sombra = true) {
      const pasos = Math.max(2, Math.ceil(h * 14));
      if (sombra) {
        const [sx, sy] = pr(cx + 0.12, 0.02, cz + 0.1);
        g.save();
        g.transform(COS * S, SIN * S, -COS * S, SIN * S, sx, sy);
        g.fillStyle = C.sombra;
        g.beginPath(); g.roundRect(-w / 2, -d / 2, w, d, r + 0.05); g.fill();
        g.restore();
      }
      for (let i = 0; i < pasos; i++) {
        const y = y0 + (h * i) / (pasos - 1);
        const [px, py] = pr(cx, y, cz);
        g.save();
        g.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
        g.fillStyle = i === pasos - 1 ? colorTop : colorLado;
        g.beginPath(); g.roundRect(-w / 2, -d / 2, w, d, r); g.fill();
        g.restore();
      }
    }
    function circuloEnPlano(cx: number, y: number, cz: number, r: number, color: string) {
      const [px, py] = pr(cx, y, cz);
      g.save();
      g.translate(px, py);
      g.scale(1, SIN);
      g.beginPath(); g.arc(0, 0, r * S * 1.15, 0, Math.PI * 2);
      g.fillStyle = color; g.fill();
      g.restore();
    }
    function rectEnPlano(cx: number, y: number, cz: number, w: number, d: number, color: string, r = 0.02) {
      const [px, py] = pr(cx, y, cz);
      g.save();
      g.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
      g.fillStyle = color;
      g.beginPath(); g.roundRect(-w / 2, -d / 2, w, d, r); g.fill();
      g.restore();
    }

    /* etiqueta flotante sobre la pieza activa */
    function rotuloPieza(q: Pieza, x: number, y: number, fijada: boolean) {
      g.save();
      g.font = '600 ' + Math.max(11, Math.min(13, S * 0.42)) + 'px "IBM Plex Mono", ui-monospace, monospace';
      const ancho = g.measureText(q.nom).width + 26;
      const alto = 26;
      let lx = x - ancho / 2, ly = y - alto - 14;
      lx = Math.max(8, Math.min(W - ancho - 8, lx));
      ly = Math.max(8, ly);
      g.fillStyle = fijada ? '#d4633d' : '#173036';
      g.beginPath(); g.roundRect(lx, ly, ancho, alto, 13); g.fill();
      g.beginPath(); g.moveTo(x - 5, ly + alto); g.lineTo(x + 5, ly + alto); g.lineTo(x, ly + alto + 7); g.closePath(); g.fill();
      g.fillStyle = '#f6f1e6';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(q.nom, lx + ancho / 2, ly + alto / 2 + 0.5);
      g.restore();
    }

    function dibujar(t: number) {
      g.clearRect(0, 0, W, H);

      /* en vertical la placa baja en la portada y sube en los capítulos */
      if (vertical) {
        const sec = cv.closest('.escena');
        if (sec) {
          const r = sec.getBoundingClientRect();
          const i = Math.min(4, Math.max(0, Math.round(-r.top / Math.max(1, r.height / 5))));
          const objetivo = H * (i === 0 ? 0.86 : 0.34);
          oy += (calma ? 1 : 0.09) * (objetivo - oy);
          OY = oy;
        }
      }

      const p = calma ? 0 : prog.current;
      const k = Math.min(1, Math.max(0, (p - 0.08) / 0.78));
      const e = Math.min(1, k * k * (3 - 2 * k) + (calma ? 0 : 0.10 + Math.sin(t / 1800) * 0.05));
      const flotar = calma ? 0 : Math.sin(t / 1100) * 0.14;
      const balanceo = calma ? -0.26 : -0.26 + Math.sin(t / 2200) * 0.07;

      const d = datos.current;
      inclinacionX += ((calma ? 0 : d.px * 0.085) - inclinacionX) * 0.06;
      inclinacionY += ((calma ? 0 : d.py * 0.05) - inclinacionY) * 0.06;

      g.save();
      g.translate(OX, OY);
      g.rotate(balanceo + inclinacionX);
      g.translate(-OX, -OY);
      g.translate(0, flotar * S + inclinacionY * S);

      /* sombra de la placa sobre el fondo */
      const [bx, by] = pr(0.15, 0, 0.25);
      g.save();
      g.translate(bx, by + 0.35 * S);
      g.rotate(-0.5);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, 5.4 * S);
      grad.addColorStop(0, 'rgba(20, 48, 52, .30)');
      grad.addColorStop(0.55, 'rgba(20, 48, 52, .14)');
      grad.addColorStop(1, 'rgba(20, 48, 52, 0)');
      g.fillStyle = grad;
      g.beginPath(); g.ellipse(0, 0, 5.6 * S, 3.2 * S, 0, 0, Math.PI * 2); g.fill();
      g.restore();

      /* placa PCB: capa inferior oscura + cara superior con degradado */
      prisma(0, 0, 8.4, 5.4, 0.2, 0, '#2e686f', C.placaSombra, 0.34, false);
      {
        const [px, py] = pr(0, 0.202, 0);
        g.save();
        g.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
        const grad2 = g.createLinearGradient(-4.2, -2.7, 4.2, 2.7);
        grad2.addColorStop(0, C.placaLuz);
        grad2.addColorStop(0.55, C.placa);
        grad2.addColorStop(1, '#1d4a4f');
        g.fillStyle = grad2;
        g.beginPath(); g.roundRect(-4.2, -2.7, 8.4, 5.4, 0.34); g.fill();
        g.restore();
      }

      /* agujeros de montaje */
      for (const [mx, mz] of [[-3.75, -2.35], [3.75, -2.35], [-3.75, 2.35], [3.75, 2.35]]) {
        circuloEnPlano(mx, 0.21, mz, 0.28, '#e6dfcd');
        circuloEnPlano(mx, 0.21, mz, 0.16, '#123236');
      }

      /* pistas y serigrafía sutil sobre la placa */
      const yT = 0.212;
      const pistas = [
        [-1.0, -0.2, 1.4, 0.045], [-2.1, -0.2, 0.045, 1.1], [-2.1, -0.82, 0.8, 0.045],
        [1.3, -0.25, 0.5, 0.045], [2.05, -0.9, 0.045, 1.0], [0.1, 1.15, 0.045, 0.55],
        [0.1, 1.62, 1.7, 0.045], [2.45, 0.4, 0.045, 1.0], [2.45, 0.9, 1.0, 0.045],
        [-1.35, 1.0, 1.0, 0.045], [-1.8, 0.6, 0.045, 0.85], [-3.35, 0.45, 0.75, 0.045],
        [-0.4, -1.7, 0.9, 0.04], [0.6, -1.7, 0.04, 0.9],
      ];
      for (const [x, z, w, dd] of pistas) rectEnPlano(x, yT, z, w, dd, C.traza, 0.02);
      const smd = [[2.7, -1.75], [3.0, -1.75], [3.3, -1.75], [-2.95, 0.6], [-3.25, 0.6], [1.85, 1.5], [2.1, 1.5], [-1.05, 1.7], [-0.8, 1.7]];
      for (const [x, z] of smd) rectEnPlano(x, 0.33, z, 0.26, 0.11, '#d8d0bd', 0.03);

      /* orden de dibujo: de atrás hacia delante */
      const orden = [...PIEZAS].sort((a, b) => (a.z + a.x) - (b.z + b.x));
      const pos: Record<string, number[]> = {};

      for (const q of orden) {
        const lift = e * q.sube;
        const dx = e * (q.saleX || 0);
        const cx = q.x + dx, cz = q.z;
        const y0 = 0.21 + lift;

        if (q.tipo === 'chip') {
          prisma(cx, cz, q.w, q.d, q.h, y0, C.chipLuz, C.chip, q.r);
          const [px, py] = pr(cx, y0 + q.h, cz);
          g.save(); g.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
          g.fillStyle = q.id === 'soc' ? 'rgba(243,238,225,.14)' : 'rgba(243,238,225,.08)';
          g.beginPath(); g.roundRect(-q.w * 0.36, -q.d * 0.36, q.w * 0.72, q.d * 0.72, 0.04); g.fill();
          if (q.id === 'soc') {
            g.fillStyle = 'rgba(243,238,225,.4)';
            g.beginPath(); g.roundRect(-q.w * 0.2, -q.d * 0.12, q.w * 0.4, q.d * 0.24, 0.03); g.fill();
          }
          g.restore();
        } else if (q.tipo === 'escaparate') {
          prisma(cx, cz, q.w, q.d, q.h, y0, C.metal, C.metalSombra, q.r);
          const [px, py] = pr(cx, y0 + q.h, cz);
          g.save(); g.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
          g.strokeStyle = 'rgba(120,112,96,.35)'; g.lineWidth = 0.035;
          for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(-q.w * 0.36, j * 0.18); g.lineTo(q.w * 0.36, j * 0.18); g.stroke(); }
          g.restore();
        } else if (q.tipo === 'gpio') {
          prisma(cx, cz, q.w, q.d, q.h, y0, '#243338', '#182327', q.r);
          for (let i = 0; i < 20; i++) {
            for (const fz of [-0.13, 0.13]) {
              const px2 = -2.28 + i * 0.236;
              prisma(px2, cz + fz, 0.075, 0.075, 0.5, y0 + q.h, '#f0c65a', C.oroHondo, 0.02, false);
            }
          }
        } else if (q.tipo === 'puerto') {
          prisma(cx, cz, q.w, q.d, q.h, y0, C.crema, C.cremaSombra, q.r);
          const [px, py] = pr(cx, y0 + q.h, cz);
          g.save(); g.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
          g.fillStyle = '#1d2a2e';
          if (q.id === 'usb') {
            g.beginPath(); g.roundRect(-q.w * 0.32, -q.d * 0.36, q.w * 0.64, q.d * 0.3, 0.03); g.fill();
            g.beginPath(); g.roundRect(-q.w * 0.32, q.d * 0.08, q.w * 0.64, q.d * 0.3, 0.03); g.fill();
          } else if (q.id === 'rj45') {
            g.beginPath(); g.roundRect(-q.w * 0.3, -q.d * 0.28, q.w * 0.6, q.d * 0.5, 0.04); g.fill();
          } else if (q.id === 'usbc') {
            g.beginPath(); g.roundRect(-q.w * 0.3, -q.d * 0.2, q.w * 0.6, q.d * 0.4, 0.06); g.fill();
          } else if (q.id === 'microsd') {
            g.fillStyle = '#b8a37d';
            g.beginPath(); g.roundRect(-q.w * 0.4, -q.d * 0.35, q.w * 0.8, q.d * 0.7, 0.03); g.fill();
          } else if (q.id === 'hdmi') {
            g.beginPath(); g.roundRect(-q.w * 0.3, -q.d * 0.2, q.w * 0.6, q.d * 0.4, 0.02); g.fill();
          }
          g.restore();
        }
        const [ux, uy] = pr(cx, y0 + q.h, cz);
        pos[q.id] = [ux, uy, S];
      }
      g.restore();

      // posiciones en pantalla con la inclinación ya aplicada
      datos.current.pos = pos;

      /* pieza activa: halo + etiqueta */
      const activo = d.pin >= 0 ? d.pin : d.hover;
      if (activo >= 0) {
        const q = PIEZAS[activo];
        const pp = pos[q.id];
        if (pp) {
          g.save();
          g.strokeStyle = d.pin >= 0 ? '#d4633d' : 'rgba(212,99,61,.85)';
          g.lineWidth = 2.5;
          g.setLineDash(d.pin >= 0 ? [] : [5, 5]);
          g.beginPath();
          g.ellipse(pp[0], pp[1] + q.h * S * 0.4, (q.w * 0.62) * S, (q.d * 0.62) * S * SIN, -0.5, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          rotuloPieza(q, pp[0], pp[1] - q.h * S * 0.1, d.pin >= 0);
        }
      }
    }

    function animar(t: number) {
      raf = requestAnimationFrame(animar);
      if (!visible) return;
      dibujar(t);
    }
    if (calma) dibujar(0); else animar(performance.now());
    cv.classList.add('lista');

    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      removeEventListener('resize', medir);
    };
  }, []);

  return (
    <div className="fondo" ref={raiz} aria-hidden="true">
      <div className="lienzo">
        <canvas ref={lienzo} role="img" aria-label={rotulo ? 'Ilustración isométrica de la Raspberry Pi: ' + rotulo : 'Ilustración isométrica de la Raspberry Pi del taller'} />
      </div>
    </div>
  );
}
