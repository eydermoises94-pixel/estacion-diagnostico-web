// escena.jsx — ilustración isométrica de la placa (canvas 2D, sin dependencias)
// Se apoya en un proyector isométrico propio: cajas y prismas con caras sombreadas,
// y una explosión suave de las piezas ligada al scroll de la portada.
import React, { useEffect, useRef } from 'react';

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

/* piezas: posición, tamaño, altura y desplazamiento al explotar */
const PIEZAS = [
  { id: 'soc',     x: 0.05, z: -0.1,  w: 1.3,  d: 1.3,  h: 0.16, r: 0.14, tipo: 'chip',  sube: 1.7 },
  { id: 'ram',     x: 1.55, z: -0.55, w: 0.75, d: 1.0,  h: 0.1,  r: 0.08, tipo: 'chip',  sube: 1.25 },
  { id: 'wifi',    x: -2.15, z: -1.15, w: 1.55, d: 1.05, h: 0.12, r: 0.1, tipo: 'escaparate', sube: 1.0 },
  { id: 'gpio',    x: -0.1, z: 2.05,  w: 4.7,  d: 0.55, h: 0.14, r: 0.08, tipo: 'gpio',   sube: 1.55 },
  { id: 'usb',     x: 3.95, z: 0.7,   w: 0.8,  d: 1.3,  h: 0.78, r: 0.1,  tipo: 'puerto', sube: 0.55, saleX: 1.0 },
  { id: 'rj45',    x: 3.75, z: -0.95, w: 1.25, d: 1.0,  h: 0.76, r: 0.1,  tipo: 'puerto', sube: 0.45, saleX: 0.9 },
  { id: 'usbc',    x: -3.9, z: 1.35,  w: 0.62, d: 0.32, h: 0.26, r: 0.12, tipo: 'puerto', sube: 0.35, saleX: -0.8 },
  { id: 'microsd', x: -3.9, z: -1.3, w: 0.42, d: 0.85, h: 0.07, r: 0.06, tipo: 'puerto', sube: 0.3, saleX: -0.7 },
  { id: 'hdmi',    x: -3.9, z: 0.1,  w: 0.5,  d: 0.34, h: 0.18, r: 0.08, tipo: 'puerto', sube: 0.3, saleX: -0.8 },
];

export default function EscenaEstacion() {
  const raiz = useRef(null);
  const lienzo = useRef(null);
  const prog = useRef(0);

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

  useEffect(() => {
    const canvas = lienzo.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 1, H = 1, S = 30, OX = 0, OY = 0, raf = 0, visible = true, t0 = performance.now();

    function medir() {
      const p = canvas.parentElement;
      W = p.clientWidth; H = p.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (W / H >= 1) { S = Math.min(W, H) / 18.5; OX = W * 0.69; OY = H * 0.64; }
      else { S = W / 15.5; OX = W * 0.5; OY = H * 0.56; }
    }
    medir();
    addEventListener('resize', medir);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.02 });
    io.observe(canvas);

    /* proyector isométrico: mundo (x, y arriba, z) → pantalla */
    function pr(x, y, z) {
      return [(x - z) * COS * S + OX, (x + z) * SIN * S - y * S + OY];
    }
    /* prisma redondeado por extrusión de capas (caras superior y laterales) */
    function prisma(cx, cz, w, d, h, y0, colorTop, colorLado, r, sombra = true) {
      const pasos = Math.max(2, Math.ceil(h * 14));
      // sombra proyectada sobre la placa
      if (sombra) {
        const [sx, sy] = pr(cx + 0.12, 0.02, cz + 0.1);
        ctx.save();
        ctx.transform(COS * S, SIN * S, -COS * S, SIN * S, sx, sy);
        ctx.fillStyle = C.sombra;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -d / 2, w, d, r + 0.05);
        ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < pasos; i++) {
        const y = y0 + (h * i) / (pasos - 1);
        const [px, py] = pr(cx, y, cz);
        ctx.save();
        ctx.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
        ctx.fillStyle = i === pasos - 1 ? colorTop : colorLado;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -d / 2, w, d, r);
        ctx.fill();
        ctx.restore();
      }
    }
    function circuloEnPlano(cx, y, cz, r, color, colorBorde) {
      const [px, py] = pr(cx, y, cz);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, SIN);
      ctx.beginPath(); ctx.arc(0, 0, r * S * 1.15, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
      if (colorBorde) { ctx.lineWidth = 1.5; ctx.strokeStyle = colorBorde; ctx.stroke(); }
      ctx.restore();
    }
    function rectEnPlano(cx, y, cz, w, d, color, r = 0.02) {
      const [px, py] = pr(cx, y, cz);
      ctx.save();
      ctx.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(-w / 2, -d / 2, w, d, r); ctx.fill();
      ctx.restore();
    }

    function dibujar(t) {
      ctx.clearRect(0, 0, W, H);

      const p = calma ? 0 : prog.current;
      const k = Math.min(1, Math.max(0, (p - 0.08) / 0.78));
      const e = k * k * (3 - 2 * k);
      const flotar = calma ? 0 : Math.sin(t / 1400) * 0.06;
      const balanceo = calma ? -0.26 : -0.26 + Math.sin(t / 2600) * 0.035;

      ctx.save();
      ctx.translate(OX, OY);
      ctx.rotate(balanceo);
      ctx.translate(-OX, -OY);
      ctx.translate(0, flotar * S);

      /* sombra de la placa sobre el fondo */
      const [bx, by] = pr(0.15, 0, 0.25);
      ctx.save();
      ctx.translate(bx, by + 0.35 * S);
      ctx.rotate(-0.5);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 5.4 * S);
      grad.addColorStop(0, 'rgba(20, 48, 52, .30)');
      grad.addColorStop(0.55, 'rgba(20, 48, 52, .14)');
      grad.addColorStop(1, 'rgba(20, 48, 52, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(0, 0, 5.6 * S, 3.2 * S, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      /* placa PCB: capa inferior oscura + cara superior con degradado */
      prisma(0, 0, 8.4, 5.4, 0.2, 0, '#2e686f', C.placaSombra, 0.34, false);
      {
        const [px, py] = pr(0, 0.202, 0);
        ctx.save();
        ctx.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
        const g = ctx.createLinearGradient(-4.2, -2.7, 4.2, 2.7);
        g.addColorStop(0, C.placaLuz);
        g.addColorStop(0.55, C.placa);
        g.addColorStop(1, '#1d4a4f');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.roundRect(-4.2, -2.7, 8.4, 5.4, 0.34); ctx.fill();
        ctx.restore();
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
      for (const [x, z, w, d] of pistas) rectEnPlano(x, yT, z, w, d, C.traza, 0.02);
      // pequeños componentes superficiales
      const smd = [[2.7, -1.75], [3.0, -1.75], [3.3, -1.75], [-2.95, 0.6], [-3.25, 0.6], [1.85, 1.5], [2.1, 1.5], [-1.05, 1.7], [-0.8, 1.7]];
      for (const [x, z] of smd) { rectEnPlano(x, 0.33, z, 0.26, 0.11, '#d8d0bd', 0.03); }

      /* orden de dibujo: de atrás hacia delante, y los que se elevan van después */
      const orden = [...PIEZAS].sort((a, b) => (a.z + a.x) - (b.z + b.x));

      for (const q of orden) {
        const lift = e * q.sube;
        const dx = e * (q.saleX || 0);
        const cx = q.x + dx, cz = q.z;
        const y0 = 0.21 + lift;

        if (q.tipo === 'chip') {
          prisma(cx, cz, q.w, q.d, q.h, y0, C.chipLuz, C.chip, q.r);
          // tapa metálica / logo en la cara superior
          const [px, py] = pr(cx, y0 + q.h, cz);
          ctx.save(); ctx.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
          ctx.fillStyle = q.id === 'soc' ? 'rgba(243,238,225,.14)' : 'rgba(243,238,225,.08)';
          ctx.beginPath(); ctx.roundRect(-q.w * 0.36, -q.d * 0.36, q.w * 0.72, q.d * 0.72, 0.04); ctx.fill();
          if (q.id === 'soc') {
            ctx.fillStyle = 'rgba(243,238,225,.4)';
            ctx.beginPath(); ctx.roundRect(-q.w * 0.2, -q.d * 0.12, q.w * 0.4, q.d * 0.24, 0.03); ctx.fill();
          }
          ctx.restore();
        } else if (q.tipo === 'escaparate') {
          prisma(cx, cz, q.w, q.d, q.h, y0, C.metal, C.metalSombra, q.r);
          // líneas del escudo
          const [px, py] = pr(cx, y0 + q.h, cz);
          ctx.save(); ctx.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
          ctx.strokeStyle = 'rgba(120,112,96,.35)'; ctx.lineWidth = 0.035;
          for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.moveTo(-q.w * 0.36, j * 0.18); ctx.lineTo(q.w * 0.36, j * 0.18); ctx.stroke(); }
          ctx.restore();
        } else if (q.tipo === 'gpio') {
          prisma(cx, cz, q.w, q.d, q.h, y0, '#243338', '#182327', q.r);
          // 2 filas de 20 pines dorados
          for (let i = 0; i < 20; i++) {
            for (const fz of [-0.13, 0.13]) {
              const px2 = -2.28 + i * 0.236;
              prisma(px2, cz + fz, 0.075, 0.075, 0.5, y0 + q.h, '#f0c65a', C.oroHondo, 0.02, false);
            }
          }
        } else if (q.tipo === 'puerto') {
          prisma(cx, cz, q.w, q.d, q.h, y0, C.crema, C.cremaSombra, q.r);
          // bocas oscuras según la pieza
          const [px, py] = pr(cx, y0 + q.h, cz);
          ctx.save(); ctx.transform(COS * S, SIN * S, -COS * S, SIN * S, px, py);
          ctx.fillStyle = '#1d2a2e';
          if (q.id === 'usb') {
            ctx.beginPath(); ctx.roundRect(-q.w * 0.32, -q.d * 0.36, q.w * 0.64, q.d * 0.3, 0.03); ctx.fill();
            ctx.beginPath(); ctx.roundRect(-q.w * 0.32, q.d * 0.08, q.w * 0.64, q.d * 0.3, 0.03); ctx.fill();
          } else if (q.id === 'rj45') {
            ctx.beginPath(); ctx.roundRect(-q.w * 0.3, -q.d * 0.28, q.w * 0.6, q.d * 0.5, 0.04); ctx.fill();
          } else if (q.id === 'usbc') {
            ctx.beginPath(); ctx.roundRect(-q.w * 0.3, -q.d * 0.2, q.w * 0.6, q.d * 0.4, 0.06); ctx.fill();
          } else if (q.id === 'microsd') {
            ctx.fillStyle = '#b8a37d';
            ctx.beginPath(); ctx.roundRect(-q.w * 0.4, -q.d * 0.35, q.w * 0.8, q.d * 0.7, 0.03); ctx.fill();
          } else if (q.id === 'hdmi') {
            ctx.beginPath(); ctx.roundRect(-q.w * 0.3, -q.d * 0.2, q.w * 0.6, q.d * 0.4, 0.02); ctx.fill();
          }
          ctx.restore();
        }
      }
      ctx.restore();
    }

    function animar(t) {
      raf = requestAnimationFrame(animar);
      if (!visible) return;
      dibujar(t);
    }
    if (calma) dibujar(t0); else animar(performance.now());
    canvas.classList.add('lista');

    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      removeEventListener('resize', medir);
    };
  }, []);

  return (
    <div className="fondo" ref={raiz} aria-hidden="true">
      <div className="lienzo">
        <canvas ref={lienzo} role="img" aria-label="Ilustración isométrica de la Raspberry Pi del taller" />
      </div>
    </div>
  );
}