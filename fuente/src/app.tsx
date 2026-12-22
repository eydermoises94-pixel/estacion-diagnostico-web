// app.jsx — Estación de Diagnóstico: guía del taller del Institut Pedralbes.
// Identidad salvia/petróleo/coral: portada con placa isométrica que se desmonta con
// el scroll y piezas interactivas, etapas illustrated, simulador tipo terminal,
// fichas de pruebas, la Pi por dentro, material y preguntas frecuentes.
import React, { useState, useEffect, useRef, useReducer, lazy, Suspense } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { motion, AnimatePresence, MotionConfig, useScroll, useSpring } from 'motion/react';
import datosEs from './data.json';
import datosCa from './data.ca.json';
import { TEXTOS, type Textos } from './i18n';
import type { Datos, Idioma, IdPrueba } from './tipos';
import { estadoInicial, transicion, puedeGenerarInforme, resumenInforme } from './simulador-logica';

const DATOS: Record<Idioma, Datos> = { es: datosEs as Datos, ca: datosCa as Datos };

/* ── escena isométrica en diferido ── */
const EscenaEstacion = lazy(() => import('./escena'));

const calma = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
const lee = (k: string, d: any): any => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } };
const guarda = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const irA = (id: string) => (e?: React.MouseEvent) => { if (e) e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: calma() ? 'auto' : 'smooth' }); };
const FONDO = ['#dbe5df', '#cfe0d9', '#d6e3d3', '#cdded9', '#dbe5df'];

/* ── iconos SVG dibujados a mano (trazo, sin emojis) ── */
function Icon({ nombre, titulo }: { nombre: string; titulo?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const dibujo: Record<string, React.ReactNode> = {
    paciente: <><rect x="3" y="4" width="18" height="13" rx="1.5" {...p} /><path d="M8.5 20h7M12 17v3" {...p} /><path d="M7 8.5h4M7 12h7" {...p} /></>,
    red: <><circle cx="12" cy="5" r="2.2" {...p} /><circle cx="5" cy="18" r="2.2" {...p} /><circle cx="19" cy="18" r="2.2" {...p} /><path d="M12 7.2v5.3M12 12.5 6.2 16.3M12 12.5l5.8 3.8" {...p} /></>,
    pi: <><rect x="3.5" y="3.5" width="17" height="17" rx="2" {...p} /><rect x="8" y="8" width="8" height="8" rx="1" {...p} /><path d="M6 3.5V2M10 3.5V2M14 3.5V2M18 3.5V2M6 20.5V22M10 20.5V22M14 20.5V22M18 20.5V22" {...p} /></>,
    informe: <><path d="M8 4h8v3H8z" {...p} /><path d="M8 5.5H5.5v15h13v-15H16" {...p} /><path d="M9 11h6M9 14.5h6M9 18h3.5" {...p} /></>,
    ram: <><rect x="5" y="7" width="14" height="10" rx="1.5" {...p} /><path d="M8 7V4.5M12 7V4.5M16 7V4.5M8 17v2.5M12 17v2.5M16 17v2.5" {...p} /><rect x="8.5" y="10" width="7" height="4" rx=".6" {...p} /></>,
    disk: <><rect x="3" y="5" width="18" height="14" rx="1.8" {...p} /><circle cx="16.5" cy="14.5" r="2" {...p} /><path d="M6 9h7M6 12.5h5" {...p} /></>,
    cpu: <><rect x="7" y="7" width="10" height="10" rx="1.4" {...p} /><rect x="10" y="10" width="4" height="4" {...p} /><path d="M10 7V4M14 7V4M10 17v3M14 17v3M7 10H4M7 14H4M17 10h3M17 14h3" {...p} /></>,
    boot: <><path d="M12 3.5v8" {...p} /><path d="M7.2 6.8a7.2 7.2 0 1 0 9.6 0" {...p} /></>,
    play: <path d="M8 5.5v13l11-6.5z" {...p} />,
    globe: <><circle cx="12" cy="12" r="9" {...p} /><path d="M3 12h18M12 3c2.8 2.6 4.2 5.6 4.2 9s-1.4 6.4-4.2 9c-2.8-2.6-4.2-5.6-4.2-9S9.2 5.6 12 3z" {...p} /></>,
    rotate: <><path d="M4 12a8 8 0 1 0 2.6-5.9" {...p} /><path d="M4 4v4h4" {...p} /></>,
    close: <path d="M5 5l14 14M19 5 5 19" {...p} />,
    abajo: <><path d="M12 4v14" {...p} /><path d="M6 12.5 12 18.5l6-6" {...p} /></>,
    flecha: <><path d="M4 12h15" {...p} /><path d="M13.5 6.5 19.5 12l-6 5.5" {...p} /></>,
  };
  return (
    <svg viewBox="0 0 24 24" role={titulo ? 'img' : undefined} aria-hidden={titulo ? undefined : 'true'} aria-label={titulo} focusable="false">
      {dibujo[nombre] || dibujo.cpu}
    </svg>
  );
}

/* ── titular vivo: las letras ensanchan al pasar el puntero (eje wdth de Archivo) ── */
function TitularVivo({ a, b }: { a: string; b: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!ref.current || calma() || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    const letras = [...ref.current.querySelectorAll<HTMLElement>('.lt')];
    const puntero = { x: -999, y: -999 };
    const mover = (e: PointerEvent) => { puntero.x = e.clientX; puntero.y = e.clientY; };
    const salir = () => { puntero.x = -999; puntero.y = -999; };
    addEventListener('pointermove', mover, { passive: true });
    document.addEventListener('pointerleave', salir);
    let raf = 0, vivo = true;
    const io = new IntersectionObserver(([e]) => { vivo = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(ref.current as Element);
    const vals = letras.map(() => 100);
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!vivo) return;
      if (puntero.x < -500 && vals.every(v => Math.abs(v - 100) < 0.6)) return;
      letras.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const d = Math.hypot((cx - puntero.x) / 1.7, cy - puntero.y);
        const obj = d < 300 ? 125 - (d / 300) * 25 : 100;
        const n = vals[i] + (obj - vals[i]) * 0.14;
        if (Math.abs(n - vals[i]) > 0.05) vals[i] = n;
        el.style.fontVariationSettings = `"wdth" ${vals[i].toFixed(1)}, "wght" ${(700 + (vals[i] - 100) * 1.8).toFixed(0)}`;
      });
    };
    tick();
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', mover); document.removeEventListener('pointerleave', salir); };
  }, []);

  return (
    <h1 className="titular" aria-label={`${a} ${b}`} ref={ref}>
      {[a, b].map((palabra, k) => (
        <span key={k} className={'linea l' + k} aria-hidden="true">
          {[...palabra].map((ch, i) => (
            <span key={i} className="lt" style={{ '--i': i + k * 6 } as React.CSSProperties}>{ch}</span>
          ))}
        </span>
      ))}
    </h1>
  );
}

/* ── barra superior fija: se vuelve sólida al salir de la portada ── */
function Nav({ datos, t, idioma, setIdioma }: { datos: Datos; t: Textos; idioma: Idioma; setIdioma: (i: Idioma) => void }) {
  const ENLACES = [{ id: 'inicio', txt: datos.nav[0].txt }, ...datos.nav.filter(n => n.id !== 'taller')];
  const [activo, setActivo] = useState('inicio');
  const [arriba, setArriba] = useState(true);
  const { scrollYProgress } = useScroll();
  const ancho = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });

  useEffect(() => {
    const obs = new IntersectionObserver(entradas => {
      for (const e of entradas) if (e.isIntersecting) setActivo(e.target.id);
    }, { rootMargin: '-45% 0px -50% 0px' });
    ENLACES.forEach(({ id }) => { const el = document.getElementById(id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [idioma]);

  useEffect(() => {
    const f = () => setArriba(scrollY < 40);
    f();
    addEventListener('scroll', f, { passive: true });
    return () => removeEventListener('scroll', f);
  }, []);

  return (
    <header className={'barra' + (arriba ? ' en-portada' : '')}>
      <motion.i className="progreso" style={{ scaleX: ancho }} aria-hidden="true" />
      <a className="marca" href="#inicio" onClick={irA('inicio')}>
        <span className="logo" aria-hidden="true">
          <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><rect x="8" y="8" width="8" height="8" rx="2" fill="currentColor" /><path d="M7 3V1.6M12 3V1.6M17 3V1.6M7 22.4V21M12 22.4V21M17 22.4V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </span>
        <span className="tt">{datos.meta.titulo}</span>
      </a>
      <nav className="enlaces" aria-label={t.secciones}>
        {ENLACES.map(({ id, txt }) => (
          <a key={id} href={'#' + id} onClick={irA(id)} className={activo === id ? 'on' : ''} aria-current={activo === id ? 'true' : undefined}>{txt}</a>
        ))}
      </nav>
      <div className="idiomas" role="group" aria-label={t.idioma}>
        {(['es', 'ca'] as Idioma[]).map(i => (
          <button key={i} onClick={() => setIdioma(i)} className={idioma === i ? 'on' : ''}
            aria-pressed={idioma === i} lang={i}>{i.toUpperCase()}</button>
        ))}
      </div>
    </header>
  );
}

/* ── portada: escena sticky + capítulos de las 4 piezas ── */
const USA: Record<string, string> = { paciente: 'pruebas', red: 'flujo', pi: 'pi', informe: 'simular' };

function Portada({ m, piezas, cifras, t }: { m: Datos['meta']; piezas: Datos['piezas']; cifras: { v: string; k: string }[]; t: Textos }) {
  const [paso, setPaso] = useState(0);
  const sec = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const f = () => {
      let k = 0;
      sec.current.forEach((x, i) => { if (x && x.getBoundingClientRect().top < innerHeight * 0.62) k = i; });
      setPaso(k);
    };
    f();
    addEventListener('scroll', f, { passive: true });
    addEventListener('resize', f);
    return () => { removeEventListener('scroll', f); removeEventListener('resize', f); };
  }, []);

  return (
    <section className="escena" id="inicio">
      <motion.div className="lienzo-fondo" animate={{ backgroundColor: FONDO[paso] }} initial={false} transition={{ duration: 0.8 }} aria-hidden="true" />
      <Suspense fallback={null}><EscenaEstacion /></Suspense>

      <div className="cap cap0" ref={x => { sec.current[0] = x; }}>
        <p className="sobre"><span className="punto" aria-hidden="true" />{m.centro} · {t.taller}</p>
        <TitularVivo a={t.tituloA} b={t.tituloB} />
        <p className="claim">{m.claim}</p>
        <div className="baj">
          <p className="entrada">{m.bajada}</p>
          <div className="bot">
            <a className="btn" href="#flujo" onClick={irA('flujo')}>{t.verComo}<Icon nombre="flecha" /></a>
            <a className="btn b2" href="#simular" onClick={irA('simular')}>{t.probarTaller}</a>
          </div>
          <ul className="cifras" aria-label={t.cifrasAria}>
            {cifras.map(c => <li key={c.k}><b>{c.v}</b><span>{c.k}</span></li>)}
          </ul>
        </div>
        <ul className="propuesta">
          {t.propuesta.map(x => <li key={x}><span aria-hidden="true">✓</span>{x}</li>)}
        </ul>
        <p className="toca"><span aria-hidden="true">✦</span> {t.toca}</p>
      </div>

      {piezas.map((p, i) => (
        <div className="cap parte" key={p.id} ref={x => { sec.current[i + 1] = x; }}>
          <div className="pz">
            <span className="cap-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <p className="num-parte">{p.sub}</p>
            <h2>{p.titulo}</h2>
            <p className="ptxt">{p.detalle}</p>
            <a className="enlace" href={'#' + USA[p.id]} onClick={irA(USA[p.id])}>
              <span className="emo" aria-hidden="true"><Icon nombre={p.id} /></span>{t.usa[p.id as keyof typeof t.usa]}<Icon nombre="flecha" />
            </a>
          </div>
        </div>
      ))}

      <nav className="rail" aria-label={t.capitulos}>
        <div className="rail-in">
          {[t.portada, ...piezas.map(p => p.sub)].map((cap, i) => (
            <button key={i} onClick={() => sec.current[i]?.scrollIntoView({ behavior: calma() ? 'auto' : 'smooth' })}
              className={paso === i ? 'on' : ''} aria-label={`${t.irA}: ${cap}`} aria-current={paso === i ? 'true' : undefined}>
              <i aria-hidden="true" /><span>{cap}</span>
            </button>
          ))}
        </div>
      </nav>

      <p className="pista-abajo" aria-hidden="true"><span>{t.desliza}</span><i /></p>
    </section>
  );
}

/* ── cinta de servicios: separa la portada del resto ── */
function Cinta({ items }: { items: string[] }) {
  const t = items.join('  ·  ') + '  ·  ';
  return (
    <div className="cinta" aria-hidden="true">
      <div className="cinta-tira">
        <span>{t}</span><span>{t}</span>
      </div>
    </div>
  );
}

/* ── dibujos de cada etapa (SVG decorativo, animado con CSS) ── */
function VisualEtapa({ n }: { n: number }) {
  const t = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (n === 1) return (
    <svg viewBox="0 0 240 120" aria-hidden="true" className="vis v1">
      <rect x="10" y="26" width="62" height="44" rx="4" {...t} /><path d="M26 84h30M41 70v14" {...t} />
      <path d="M72 48h30c20 0 20 26 40 26h22" {...t} className="trazo" />
      <rect x="164" y="58" width="66" height="34" rx="4" {...t} />
      <path d="M176 76h6M190 76h6M204 76h6" {...t} />
      <rect x="176" y="20" width="42" height="26" rx="3" {...t} /><circle cx="186" cy="33" r="3" fill="currentColor" />
      <path d="M197 48v10" {...t} />
    </svg>
  );
  if (n === 2) return (
    <svg viewBox="0 0 240 120" aria-hidden="true" className="vis v2">
      <rect x="14" y="10" width="150" height="100" rx="6" {...t} />
      <path d="M28 32h122M28 56h122M28 80h122" {...t} strokeOpacity=".35" />
      <rect x="24" y="44" width="132" height="24" rx="3" fill="currentColor" opacity=".16" />
      <path d="M28 56h70" {...t} strokeWidth="3" />
      <rect x="176" y="38" width="52" height="40" rx="6" {...t} /><text x="202" y="63" textAnchor="middle" fontSize="15" fontFamily="IBM Plex Mono, monospace" fill="currentColor" stroke="none">F12</text>
    </svg>
  );
  if (n === 3) return (
    <svg viewBox="0 0 240 120" aria-hidden="true" className="vis v3">
      <rect x="6" y="38" width="52" height="44" rx="4" {...t} /><path d="M20 92h24" {...t} />
      <path d="M58 60h14" {...t} className="trazo" />
      {([['DHCP', 74], ['TFTP', 132], ['NFS', 190]] as [string, number][]).map(([tx, x], i) => (
        <g key={tx}>
          <rect x={x} y="38" width="48" height="44" rx="4" {...t} />
          <text x={x + 24} y="64" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="currentColor" stroke="none">{tx}</text>
          {i < 2 && <path d={`M${x + 48} 60h10`} {...t} className="trazo" />}
        </g>
      ))}
      <circle cx="124" cy="18" r="4" fill="currentColor" />
    </svg>
  );
  if (n === 4) return (
    <svg viewBox="0 0 240 120" aria-hidden="true" className="vis v4">
      <rect x="10" y="10" width="220" height="100" rx="6" {...t} />
      {[0, 1, 2].map(i => (
        <g key={i}>
          <path d={`M26 ${34 + i * 24}h34`} {...t} strokeWidth="3" strokeOpacity=".5" />
          <rect x="70" y={28 + i * 24} width={120 - i * 30} height="8" rx="4" {...t} strokeOpacity=".55" />
          <circle cx="204" cy={32 + i * 24} r="5" fill="currentColor" opacity={i === 1 ? 1 : .3} />
        </g>
      ))}
    </svg>
  );
  return (
    <svg viewBox="0 0 240 120" aria-hidden="true" className="vis v5">
      <rect x="34" y="12" width="172" height="96" rx="6" {...t} />
      <path d="M54 36h60M54 54h86M54 72h40" {...t} strokeOpacity=".5" />
      <rect x="142" y="60" width="50" height="30" rx="4" {...t} className="sello" />
      <path d="M152 75l8 8 16-18" {...t} />
    </svg>
  );
}

/* ── 1 · el flujo paso a paso (checklist + modo taller) ── */
function Flujo({ flujo, t }: { flujo: Datos['flujo']; t: Textos }) {
  const CLAVE = 'estacion-flujo-hechos';
  const [hechos, setHechos] = useState(() => { const v = lee(CLAVE, []); return Array.isArray(v) ? v : []; });
  const [taller, setTaller] = useState(false);
  const [paso, setPaso] = useState(0);
  const dialogo = useRef<HTMLDialogElement>(null);
  const total = flujo.pasos.length;

  useEffect(() => { guarda(CLAVE, hechos); }, [hechos]);

  const alternar = (n: number) => setHechos(h => h.includes(n) ? h.filter(x => x !== n) : [...h, n]);

  function abrirTaller() {
    setPaso(0);
    setTaller(true);
    dialogo.current?.showModal();
    document.documentElement.classList.add('fijo');
  }
  function cerrarTaller() { dialogo.current?.close(); }
  function siguiente() {
    const p = flujo.pasos[paso];
    setHechos(h => h.includes(p.n) ? h : [...h, p.n]);
    if (paso < total - 1) setPaso(paso + 1);
    else cerrarTaller();
  }

  return (
    <section className="band seccion crema" id="flujo">
      <div className="cab-sec">
        <div>
          <p className="rot"><span>01</span> {t.rotFlujo}</p>
          <h2>{flujo.titulo}</h2>
        </div>
        <div className="cab-accion">
          <span className="cuenta">{t.pasosHechos(hechos.length, total)}</span>
          <button className="btn acento" onClick={abrirTaller}><Icon nombre="play" />{t.modoTaller}</button>
        </div>
      </div>
      <p className="sm">{t.flujoSm}</p>

      <div className="via" aria-hidden="true">
        <div className="via-fill" style={{ width: `${(hechos.length / total) * 100}%` }} />
      </div>

      <ol className="etapas">
        {flujo.pasos.map(p => {
          const hecho = hechos.includes(p.n);
          return (
            <li key={p.n} className={hecho ? 'etapa he' : 'etapa'}>
              <div className="etapa-cab">
                <span className="etapa-n" aria-hidden="true">{String(p.n).padStart(2, '0')}</span>
                <VisualEtapa n={p.n} />
              </div>
              <h3>{p.titulo}</h3>
              <p className="etapa-txt">{p.txt}</p>
              <label className="hecho">
                <input type="checkbox" checked={hecho} onChange={() => alternar(p.n)} />
                <span className="cj" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span>{hecho ? t.hecho : t.marcar}</span>
              </label>
            </li>
          );
        })}
      </ol>

      <div className="ojo">
        <span className="ojo-tag">{t.planB}</span>
        <div>
          <b>{flujo.planb_titulo}</b>
          <p>{flujo.planb_txt}</p>
        </div>
      </div>

      <dialog ref={dialogo} className="taller" onClose={() => { setTaller(false); document.documentElement.classList.remove('fijo'); }}
        onClick={(e: React.MouseEvent) => { if (e.target === dialogo.current) cerrarTaller(); }}>
        {taller && (() => {
          const p = flujo.pasos[paso];
          const ultimo = paso === total - 1;
          return (
            <>
              <header>
                <b>{t.modoTaller}</b>
                <button onClick={cerrarTaller} aria-label={t.cerrarTaller}><Icon nombre="close" />{t.cerrar}</button>
              </header>
              <div className="tira" aria-hidden="true">
                {flujo.pasos.map((x, i) => <i key={x.n} className={i < paso ? 'ya' : i === paso ? 'si' : ''} />)}
              </div>
              <div className="hoja">
                <p className="num">{t.pasoDe(p.n, total)}</p>
                <div className="hoja-vis" aria-hidden="true"><VisualEtapa n={p.n} /></div>
                <h2>{p.titulo}</h2>
                <p>{p.txt}</p>
              </div>
              <footer>
                <button className="btn b2" onClick={() => setPaso(Math.max(0, paso - 1))} disabled={paso === 0}>{t.anterior}</button>
                <button className="btn" onClick={siguiente}>{ultimo ? t.terminar : t.siguiente}</button>
              </footer>
            </>
          );
        })()}
      </dialog>
    </section>
  );
}

/* ── terminal con máquina de escribir (cancelable por turno) ── */
function useMaquinaEscribir() {
  const turno = useRef(0);
  const relojes = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => { turno.current++; relojes.current.forEach(clearTimeout); }, []);
  return function escribir(lineas: string[], term: HTMLElement | null, alTerminar?: () => void, alLinea?: (k: number, n: number) => void) {
    const mio = ++turno.current;
    relojes.current.forEach(clearTimeout);
    relojes.current = [];
    let i = 0;
    if (term) term.innerHTML = '';
    const proximo = () => {
      if (turno.current !== mio) return;
      if (i >= lineas.length) { alTerminar && alTerminar(); return; }
      if (term) {
        const s = document.createElement('span');
        s.textContent = lineas[i];
        if (i === lineas.length - 1) s.className = 'fin';
        term.appendChild(s);
        term.scrollTop = term.scrollHeight;
      }
      alLinea && alLinea(i + 1, lineas.length);
      const pausa = lineas[i].startsWith('$') ? 300 : 420;
      i++;
      relojes.current.push(setTimeout(proximo, pausa));
    };
    proximo();
  };
}

/* ── 2 · simulador del taller (estado en simulador-logica.ts) ── */
function Simulador({ pacientes, sim, pruebas, t, idioma }: {
  pacientes: Datos['pacientes']; sim: Datos['simulador']; pruebas: Datos['pruebas'];
  t: Textos; idioma: Idioma;
}) {
  const [estado, despacha] = useReducer(transicion, undefined, estadoInicial);
  const [corriendo, setCorriendo] = useState<IdPrueba | null>(null);
  const [progArranque, setProgArranque] = useState(0);
  const [progTest, setProgTest] = useState(0);
  const escribir = useMaquinaEscribir();
  const termRef = useRef<HTMLDivElement>(null);
  const testRef = useRef<HTMLDivElement>(null);
  const repRef = useRef<HTMLDivElement>(null);

  const { idx, arrancado, ejecutados, resultados, informe, paso } = estado;
  const paciente = pacientes[idx];
  const resumen = resumenInforme(paciente, sim, estado, pruebas);

  function limpiarTerm() {
    for (const r of [termRef, testRef]) if (r.current) { r.current.hidden = true; r.current.innerHTML = ''; }
  }
  function elegir(i: number) {
    despacha({ tipo: 'ELEGIR', idx: i });
    setCorriendo(null); setProgArranque(0); setProgTest(0); limpiarTerm();
  }
  function arrancar() {
    if (termRef.current) termRef.current.hidden = false;
    escribir(sim.boot, termRef.current,
      () => { despacha({ tipo: 'ARRANCADO' }); setProgArranque(100); },
      (k, n) => setProgArranque(Math.round((k / n) * 100)));
  }
  function probar(id: IdPrueba) {
    const def = sim.tests[id];
    const res = paciente.res[id];
    const final = res.replace(/^(OK|MAL) — /, '');
    setCorriendo(id); setProgTest(0);
    if (testRef.current) testRef.current.hidden = false;
    escribir(def.lineas.map(l => l.replace('{RESULTADO}', final)), testRef.current,
      () => { despacha({ tipo: 'PROBADO', id, res }); setCorriendo(null); setProgTest(100); },
      (k, n) => setProgTest(Math.round((k / n) * 100)));
  }
  function generarInforme() {
    despacha({ tipo: 'INFORME' });
    setTimeout(() => repRef.current?.scrollIntoView({ behavior: calma() ? 'auto' : 'smooth', block: 'nearest' }), 80);
  }
  function reiniciar() {
    despacha({ tipo: 'REINICIAR' });
    setCorriendo(null); setProgArranque(0); setProgTest(0); limpiarTerm();
  }
  // PDF: imprime solo el informe (CSS @media print + clase en body)
  function descargarPdf() {
    document.body.classList.add('solo-informe');
    const quitar = () => { document.body.classList.remove('solo-informe'); removeEventListener('afterprint', quitar); };
    addEventListener('afterprint', quitar);
    setTimeout(quitar, 4000);
    window.print();
  }

  return (
    <div className="sim">
      <div className="sim-marco">
        <div className="sim-barra">
          <span className="puntos" aria-hidden="true"><i /><i /><i /></span>
          <code className="ruta">estacion@pedralbes: ~/diagnostico</code>
          <span className="sim-paso-actual">{t.pasoDe(paso, 4)}</span>
        </div>

        <ol className="sim-pasos" aria-label={t.simPasosAria}>
          {t.simPasos.map((txt, i) => {
            const n = i + 1;
            const clase = paso > n ? 'listo' : paso === n ? 'on' : '';
            return <li key={txt} className={'sim-paso ' + clase}><i aria-hidden="true">{paso > n ? '✓' : n}</i><span>{txt}</span></li>;
          })}
        </ol>

        <div className="sim-cuerpo">
          <p className="sim-etiqueta">{t.eligePaciente}</p>
          <div className="sim-pacs" role="radiogroup" aria-label={t.eligePaciente}>
            {pacientes.map((p, i) => (
              <button key={p.id} className={'sim-pac' + (idx === i ? ' sel' : '')}
                onClick={() => elegir(i)} role="radio" aria-checked={idx === i}>
                <span className="pac-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="n">{p.nombre}</span>
                <span className="s">«{p.sintoma}»</span>
                <span className="tag">{p.tag}</span>
              </button>
            ))}
          </div>

          <div className="sim-accion">
            <button className="btn" disabled={idx < 0} onClick={arrancar}><Icon nombre="globe" />{t.arrancarPxe}</button>
            {idx >= 0 && !arrancado && (
              <div className="barra-prog" role="progressbar" aria-valuenow={progArranque} aria-valuemin={0} aria-valuemax={100} aria-label={t.progArranque}>
                <i style={{ width: progArranque + '%' }} />
              </div>
            )}
          </div>

          <div className="term" ref={termRef} hidden aria-live="polite" />

          {arrancado && (
            <motion.div className="sim-zona" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <p className="sim-etiqueta">{t.correPruebas} <small>{t.correPruebasNota}</small></p>
              <div className="sim-tests">
                {(Object.entries(sim.tests) as [IdPrueba, Datos['simulador']['tests'][IdPrueba]][]).map(([id, def]) => {
                  const r = resultados[id];
                  const activo = corriendo === id;
                  return (
                    <button key={id} className={'sim-test' + (r ? (r.mal ? ' mal' : ' ok') : '') + (activo ? ' corriendo' : '')}
                      disabled={activo || !!r} onClick={() => probar(id)}>
                      <span className="tic"><span className="ti-ico" aria-hidden="true"><Icon nombre={id} /></span>{def.nombre}</span>
                      <span className="r">
                        {r ? (r.mal ? '✗ ' + r.texto : '✓ ' + r.texto) : (activo ? t.ejecutando : t.probar)}
                      </span>
                      {activo && <span className="test-prog" aria-hidden="true"><i style={{ width: progTest + '%' }} /></span>}
                    </button>
                  );
                })}
              </div>
              <div className="term" ref={testRef} hidden aria-live="polite" />
              <button className="btn" disabled={!puedeGenerarInforme(estado) || !!corriendo} onClick={generarInforme}>
                <Icon nombre="informe" />{t.generarInforme}
              </button>
            </motion.div>
          )}

          {informe && paciente && (
            <motion.div className="sim-inf" ref={repRef} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <div className="sim-cab">
                <div>
                  <p className="sim-etiqueta">{t.informeTitulo}</p>
                  <strong>{paciente.nombre}</strong>
                  <p className="inf-fecha">{t.fechaInforme} {new Date().toLocaleDateString(idioma === 'ca' ? 'ca-ES' : 'es-ES')}</p>
                </div>
                <span className="veredicto">{paciente.veredicto}</span>
              </div>
              <dl className="inf-dl">
                <dt>{t.sintoma}</dt><dd>«{paciente.sintoma}»</dd>
                {resumen.filas.map(f => (
                  <React.Fragment key={f.id}>
                    <dt>{f.nombre}</dt>
                    <dd className={f.mal ? 'mal' : 'ok'}>{f.mal ? '✗ ' : '✓ '}{f.texto}</dd>
                  </React.Fragment>
                ))}
              </dl>
              {resumen.averias.length > 0 && (
                <div className="inf-averia">
                  <p className="sim-etiqueta">{t.averia}</p>
                  {resumen.averias.map(p => <p key={p.id}><b>{p.titulo}:</b> {p.si_falla}</p>)}
                </div>
              )}
              <div className="inf-solucion">
                <p className="sim-etiqueta">{t.solucion}</p>
                <p>{paciente.accion}</p>
              </div>
              <div className="inf-botones no-print">
                <button className="btn" onClick={descargarPdf}><Icon nombre="informe" />{t.descargarPdf}</button>
                <button className="btn b2" onClick={reiniciar}><Icon nombre="rotate" />{t.otroEquipo}</button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── lee el texto «Verde: … Rojo: …» en dos filas con semáforo ── */
function Lee({ texto }: { texto: string }) {
  const [verde, rojo] = texto.split(/(?:Rojo|Vermell):\s*/);
  return (
    <div className="lee">
      <div className="lee-fila bien"><i aria-hidden="true" />{verde.replace(/^(Verde|Verd):\s*/, '')}</div>
      {rojo && <div className="lee-fila mal"><i aria-hidden="true" />{rojo}</div>}
    </div>
  );
}

/* ── 3 · las pruebas: cuatro fichas independientes ── */
const ACENTO: Record<string, string> = { ram: '#d4633d', disk: '#1f7a6c', cpu: '#c08a1e', boot: '#2a6b8f' };

function Pruebas({ pruebas, t }: { pruebas: Datos['pruebas']; t: Textos }) {
  return (
    <div className="pruebas">
      {pruebas.map((p, i) => (
        <motion.article key={p.id} className="prueba" style={{ '--ac': ACENTO[p.id] || '#d4633d' } as React.CSSProperties}
          initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-8% 0px' }}
          transition={{ duration: 0.5, delay: i * 0.06 }}>
          <header>
            <span className="pnum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <span className="pico" aria-hidden="true"><Icon nombre={p.id} /></span>
          </header>
          <h3>{p.titulo}</h3>
          <code className="pherr">{p.herramienta}</code>
          <p className="pque">{p.que}</p>
          <div className="pcampo">
            <p className="pcampo-t">{t.seLee}</p>
            <Lee texto={p.lee} />
          </div>
          <div className="pfalla">
            <p className="pcampo-t">{t.siFalla}</p>
            <p>{p.si_falla}</p>
          </div>
        </motion.article>
      ))}
    </div>
  );
}

function Herramientas({ herramientas }: { herramientas: Datos['herramientas'] }) {
  return (
    <div className="herramientas">
      {herramientas.map((h, i) => (
        <div className="her" key={h.nombre}>
          <span className="her-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
          <div className="her-nombre">
            <b>{h.nombre}</b>
            <small>{h.tipo}</small>
          </div>
          <div className="her-txt">
            <p>{h.que}</p>
            {h.url && <a href={h.url} target="_blank" rel="noreferrer">{h.url.replace('https://', '')}</a>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── 4 · la Pi: cadena PXE + servicios + piezas ── */
function CadenaPxe({ t }: { t: Textos }) {
  return (
    <ol className="cadena" aria-label={t.cadenaAria}>
      {t.cadena.map(([nom, sub], i) => (
        <li key={nom} className={(i === 0 || i === t.cadena.length - 1) ? 'nodo fin' : 'nodo'}>
          <b>{nom}</b>
          <span>{sub}</span>
          {i < t.cadena.length - 1 && <i className="union" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

function Pi({ programas, t }: { programas: Datos['programas']; t: Textos }) {
  return (
    <>
      <p className="rojo">{programas.intro}</p>
      <CadenaPxe t={t} />
      <div className="pi-base">
        <div>
          <h3>{programas.base.nombre}</h3>
          <p>{programas.base.para}</p>
        </div>
        <code>{programas.base.comando}</code>
      </div>
      <div className="progs">
        {programas.items.map((p, i) => (
          <motion.div className="prog" key={p.nombre}
            initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-6% 0px' }}
            transition={{ duration: 0.45, delay: (i % 3) * 0.05 }}>
            <span className="prog-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <h3>{p.nombre}</h3>
            <code>{p.comando}</code>
            <p>{p.para}</p>
          </motion.div>
        ))}
      </div>
      <div className="piezas-pi">
        <div className="piezas-cab">
          <h3>{t.placaTitulo}</h3>
          <a href="#inicio" onClick={irA('inicio')}>{t.verPlaca}</a>
        </div>
        <ul>
          {t.piezasPi.map(([n, d]) => <li key={n}><b>{n}</b><span>{d}</span></li>)}
        </ul>
      </div>
    </>
  );
}

/* ── 5 · montaje paso a paso ── */
function BloqueCodigo({ codigo, t }: { codigo: string; t: Textos }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = () => {
    navigator.clipboard?.writeText(codigo).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    }).catch(() => {});
  };
  return (
    <div className="codigo">
      <button type="button" className="copiar no-print" onClick={copiar} aria-live="polite">
        {copiado ? t.copiado : t.copiar}
      </button>
      <pre tabIndex={0}><code>{codigo}</code></pre>
    </div>
  );
}

function Montaje({ montaje, t }: { montaje: Datos['montaje']; t: Textos }) {
  return (
    <>
      <div className="montaje-avisos" role="note">
        {montaje.avisos.map((a, i) => <p key={i}><span aria-hidden="true">⚠</span> {a}</p>)}
      </div>
      <ol className="montaje-pasos">
        {montaje.pasos.map(p => (
          <motion.li className="montaje-paso" key={p.n}
            initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-6% 0px' }}
            transition={{ duration: 0.45 }}>
            <div className="montaje-cab">
              <span className="montaje-n" aria-hidden="true">{String(p.n).padStart(2, '0')}</span>
              <h3>{p.titulo}</h3>
              <span className="montaje-tiempo">{p.tiempo}</span>
            </div>
            <p className="montaje-txt">{p.txt}</p>
            <BloqueCodigo codigo={p.codigo} t={t} />
            <div className="montaje-check">
              <p className="bien"><b>✓ {t.montajeBien}:</b> {p.bien}</p>
              <p className="mal"><b>✗ {t.montajeMal}:</b> {p.mal}</p>
            </div>
          </motion.li>
        ))}
      </ol>
    </>
  );
}

/* ── 6 · material y costes ── */
function Material({ material, t }: { material: Datos['material']; t: Textos }) {
  return (
    <>
      <div className="tres">
        {t.materialTres.map(([precio, nota, txt], i) => (
          <div key={precio} className={i === 1 ? 'mej' : undefined}>
            <strong>{precio}</strong>
            <span>{nota}</span>
            <p>{txt}</p>
          </div>
        ))}
      </div>
      <div className="pre">
        {material.map(m => (
          <div className={m.precio === '0 €' ? 'pre-item gratis' : 'pre-item'} key={m.item}>
            <div className="pre-txt">
              <b>{m.item}</b>
              <small>{m.nota}</small>
            </div>
            <span className="precio">{m.precio}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ── 7 · preguntas que salen cuando se intenta de verdad ── */
function Fallos({ fallos }: { fallos: Datos['fallos'] }) {
  const [abierta, setAbierta] = useState(0);
  return (
    <div className="faq">
      {fallos.map((f, i) => (
        <div key={i} className={'faq-item' + (abierta === i ? ' abierta' : '')}>
          <button className="faq-q" aria-expanded={abierta === i} onClick={() => setAbierta(abierta === i ? -1 : i)}>
            <span className="faq-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <span className="faq-t">{f.p}</span>
            <i aria-hidden="true">{abierta === i ? '−' : '+'}</i>
          </button>
          <AnimatePresence initial={false}>
            {abierta === i && (
              <motion.p className="faq-r" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28 }} style={{ overflow: 'hidden' }}>
                <span>{f.r}</span>
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

/* ── pie ── */
function Pie({ aviso, m, t }: { aviso: string; m: Datos['meta']; t: Textos }) {
  return (
    <footer className="pie">
      <div className="pie-top">
        <p className="pie-titulo">{m.titulo}</p>
        <a className="btn b2" href="#inicio" onClick={irA('inicio')}>{t.volverArriba}<Icon nombre="abajo" /></a>
      </div>
      <div className="pie-bot">
        <p className="aviso"><b>{t.aviso}</b> {aviso}</p>
        <p className="cred">{t.creditos(m.centro)}</p>
      </div>
    </footer>
  );
}

/* ── ensamblaje ── */
export function App() {
  const [idioma, setIdioma] = useState<Idioma>(() => {
    const v = typeof localStorage !== 'undefined' ? lee('estacion-idioma', 'es') : 'es';
    return v === 'ca' ? 'ca' : 'es';
  });
  const datos = DATOS[idioma];
  const t = TEXTOS[idioma];

  useEffect(() => {
    document.documentElement.lang = idioma;
    document.title = idioma === 'ca'
      ? 'Estació de Diagnòstic — taller de reparació de l’Institut Pedralbes'
      : 'Estación de Diagnóstico — taller de reparación del Institut Pedralbes';
    guarda('estacion-idioma', idioma);
  }, [idioma]);

  // PWA: service worker para funcionar sin conexión tras la primera visita
  useEffect(() => {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }, []);

  const cifras = [
    { v: String(datos.flujo.pasos.length), k: t.cifras[0] },
    { v: String(datos.pruebas.length), k: t.cifras[1] },
    { v: String(datos.pacientes.length), k: t.cifras[2] },
  ];
  return (
    <MotionConfig reducedMotion="user">
      <a className="saltar" href="#flujo" onClick={irA('flujo')}>{t.saltar}</a>
      <Nav datos={datos} t={t} idioma={idioma} setIdioma={setIdioma} />
      <main>
      <Portada m={datos.meta} piezas={datos.piezas} cifras={cifras} t={t} />
      <Cinta items={datos.programas.items.map(p => p.nombre)} />

      <Flujo flujo={datos.flujo} t={t} />

      <section className="band seccion oscura" id="simular">
        <p className="rot"><span>02</span> {t.rotSim}</p>
        <h2>{t.simTitulo}</h2>
        <p className="sm">{t.simSm}</p>
        <Simulador pacientes={datos.pacientes} sim={datos.simulador} pruebas={datos.pruebas} t={t} idioma={idioma} />
      </section>

      <section className="band seccion salvia" id="pruebas">
        <p className="rot"><span>03</span> {t.rotPruebas}</p>
        <h2>{t.pruebasTitulo}</h2>
        <p className="sm">{t.pruebasSm}</p>
        <Pruebas pruebas={datos.pruebas} t={t} />
        <div className="herramientas-bloque">
          <h3 className="sub">{t.herramientasTitulo}</h3>
          <p className="sm">{t.herramientasSm}</p>
          <Herramientas herramientas={datos.herramientas} />
        </div>
      </section>

      <section className="band seccion noche" id="pi">
        <p className="rot"><span>04</span> {t.rotPi}</p>
        <h2>{datos.programas.titulo}</h2>
        <Pi programas={datos.programas} t={t} />
      </section>

      <section className="band seccion salvia" id="montaje">
        <p className="rot"><span>05</span> {t.rotMontaje}</p>
        <h2>{datos.montaje.titulo}</h2>
        <p className="sm">{datos.montaje.intro}</p>
        <Montaje montaje={datos.montaje} t={t} />
      </section>

      <section className="band seccion crema" id="material">
        <p className="rot"><span>06</span> {t.rotMaterial}</p>
        <h2>{t.materialTitulo}</h2>
        <p className="sm">{t.materialSm(datos.meta.fecha)}</p>
        <Material material={datos.material} t={t} />
      </section>

      <section className="band seccion papel" id="fallos">
        <p className="rot"><span>07</span> {t.rotFallos}</p>
        <h2>{t.fallosTitulo}</h2>
        <p className="sm">{t.fallosSm}</p>
        <Fallos fallos={datos.fallos} />
      </section>
      </main>

      <Pie aviso={datos.aviso} m={datos.meta} t={t} />
    </MotionConfig>
  );
}

// Montaje solo en navegador: en build, build.mjs prerenderiza <App/> a HTML.
if (typeof document !== 'undefined') {
  const raiz = document.getElementById('root');
  if (raiz) { if (raiz.hasChildNodes()) hydrateRoot(raiz, <App />); else createRoot(raiz).render(<App />); }
}
