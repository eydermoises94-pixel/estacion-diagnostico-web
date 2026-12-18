// app.jsx — Estación de Diagnóstico: guía del taller del Institut Pedralbes.
// Identidad salvia/petróleo/coral: portada con placa isométrica que se desmonta con
// el scroll y piezas interactivas, etapas illustrated, simulador tipo terminal,
// fichas de pruebas, la Pi por dentro, material y preguntas frecuentes.
import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, AnimatePresence, MotionConfig, useScroll, useSpring } from 'motion/react';
import datos from './data.json';

/* ── escena isométrica en diferido ── */
const EscenaEstacion = lazy(() => import('./escena.jsx'));

const calma = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
const lee = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const irA = id => e => { if (e) e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: calma() ? 'auto' : 'smooth' }); };
const FONDO = ['#dbe5df', '#cfe0d9', '#d6e3d3', '#cdded9', '#dbe5df'];

/* ── iconos SVG dibujados a mano (trazo, sin emojis) ── */
function Icon({ nombre, titulo }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const dibujo = {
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
function TitularVivo({ a, b }) {
  const ref = useRef(null);
  useEffect(() => {
    if (calma() || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    const letras = [...ref.current.querySelectorAll('.lt')];
    const puntero = { x: -999, y: -999 };
    const mover = e => { puntero.x = e.clientX; puntero.y = e.clientY; };
    const salir = () => { puntero.x = -999; puntero.y = -999; };
    addEventListener('pointermove', mover, { passive: true });
    document.addEventListener('pointerleave', salir);
    let raf = 0, vivo = true;
    const io = new IntersectionObserver(([e]) => { vivo = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(ref.current);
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
            <span key={i} className="lt" style={{ '--i': i + k * 6 }}>{ch}</span>
          ))}
        </span>
      ))}
    </h1>
  );
}

/* ── barra superior fija: se vuelve sólida al salir de la portada ── */
const ENLACES = [{ id: 'inicio', txt: 'El taller' }, ...datos.nav.filter(n => n.id !== 'taller')];

function Nav() {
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
  }, []);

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
        <span className="tt">Estación de Diagnóstico</span>
      </a>
      <nav className="enlaces" aria-label="Secciones de la guía">
        {ENLACES.map(({ id, txt }) => (
          <a key={id} href={'#' + id} onClick={irA(id)} className={activo === id ? 'on' : ''} aria-current={activo === id ? 'true' : undefined}>{txt}</a>
        ))}
      </nav>
    </header>
  );
}

/* ── portada: escena sticky + capítulos de las 4 piezas ── */
const USA = {
  paciente: ['pruebas', 'Ver las pruebas'],
  red: ['flujo', 'Cómo funciona'],
  pi: ['pi', 'La Pi por dentro'],
  informe: ['simular', 'Pruébalo tú'],
};

function Portada({ m, piezas, cifras }) {
  const [paso, setPaso] = useState(0);
  const sec = useRef([]);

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

      <div className="cap cap0" ref={x => (sec.current[0] = x)}>
        <p className="sobre"><span className="punto" aria-hidden="true" />{m.centro} · taller de diagnóstico</p>
        <TitularVivo a="Estación" b="Diagnóstico" />
        <p className="claim">{m.claim}</p>
        <div className="baj">
          <p className="entrada">{m.bajada}</p>
          <div className="bot">
            <a className="btn" href="#flujo" onClick={irA('flujo')}>Ver cómo funciona<Icon nombre="flecha" /></a>
            <a className="btn b2" href="#simular" onClick={irA('simular')}>Probar el taller</a>
          </div>
          <ul className="cifras" aria-label="La estación en cifras">
            {cifras.map(c => <li key={c.k}><b>{c.v}</b><span>{c.k}</span></li>)}
          </ul>
        </div>
        <p className="toca"><span aria-hidden="true">✦</span> Pasa el puntero (o toca) la placa: cada pieza dice su nombre</p>
      </div>

      {piezas.map((p, i) => (
        <div className="cap parte" key={p.id} ref={x => (sec.current[i + 1] = x)}>
          <div className="pz">
            <span className="cap-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <p className="num-parte">{p.sub}</p>
            <h2>{p.titulo}</h2>
            <p className="ptxt">{p.detalle}</p>
            <a className="enlace" href={'#' + USA[p.id][0]} onClick={irA(USA[p.id][0])}>
              <span className="emo" aria-hidden="true"><Icon nombre={p.id} /></span>{USA[p.id][1]}<Icon nombre="flecha" />
            </a>
          </div>
        </div>
      ))}

      <nav className="rail" aria-label="Capítulos de la portada">
        <div className="rail-in">
          {['Portada', ...piezas.map(p => p.sub)].map((t, i) => (
            <button key={i} onClick={() => sec.current[i]?.scrollIntoView({ behavior: calma() ? 'auto' : 'smooth' })}
              className={paso === i ? 'on' : ''} aria-label={`Ir a: ${t}`} aria-current={paso === i ? 'true' : undefined}>
              <i aria-hidden="true" /><span>{t}</span>
            </button>
          ))}
        </div>
      </nav>

      <p className="pista-abajo" aria-hidden="true"><span>Desliza</span><i /></p>
    </section>
  );
}

/* ── cinta de servicios: separa la portada del resto ── */
function Cinta({ items }) {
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
function VisualEtapa({ n }) {
  const t = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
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
      {[['DHCP', 74], ['TFTP', 132], ['NFS', 190]].map(([tx, x], i) => (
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
function Flujo({ flujo }) {
  const CLAVE = 'estacion-flujo-hechos';
  const [hechos, setHechos] = useState(() => { const v = lee(CLAVE, []); return Array.isArray(v) ? v : []; });
  const [taller, setTaller] = useState(false);
  const [paso, setPaso] = useState(0);
  const dialogo = useRef(null);
  const total = flujo.pasos.length;

  useEffect(() => { guarda(CLAVE, hechos); }, [hechos]);

  const alternar = n => setHechos(h => h.includes(n) ? h.filter(x => x !== n) : [...h, n]);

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
          <p className="rot"><span>01</span> El recorrido</p>
          <h2>{flujo.titulo}</h2>
        </div>
        <div className="cab-accion">
          <span className="cuenta"><b>{hechos.length}</b> de {total} pasos hechos</span>
          <button className="btn acento" onClick={abrirTaller}><Icon nombre="play" />Modo taller</button>
        </div>
      </div>
      <p className="sm">Marca cada paso cuando lo hayas hecho en el aula: se guarda en este navegador. El <b>modo taller</b> te lleva de uno en uno.</p>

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
                <span>{hecho ? 'Hecho en el aula' : 'Marcar como hecho'}</span>
              </label>
            </li>
          );
        })}
      </ol>

      <div className="ojo">
        <span className="ojo-tag">Plan B</span>
        <div>
          <b>{flujo.planb_titulo}</b>
          <p>{flujo.planb_txt}</p>
        </div>
      </div>

      <dialog ref={dialogo} className="taller" onClose={() => { setTaller(false); document.documentElement.classList.remove('fijo'); }}
        onClick={e => { if (e.target === dialogo.current) cerrarTaller(); }}>
        {taller && (() => {
          const p = flujo.pasos[paso];
          const ultimo = paso === total - 1;
          return (
            <>
              <header>
                <b>Modo taller</b>
                <button onClick={cerrarTaller} aria-label="Cerrar el modo taller"><Icon nombre="close" />Cerrar</button>
              </header>
              <div className="tira" aria-hidden="true">
                {flujo.pasos.map((x, i) => <i key={x.n} className={i < paso ? 'ya' : i === paso ? 'si' : ''} />)}
              </div>
              <div className="hoja">
                <p className="num">Paso {p.n} de {total}</p>
                <div className="hoja-vis" aria-hidden="true"><VisualEtapa n={p.n} /></div>
                <h2>{p.titulo}</h2>
                <p>{p.txt}</p>
              </div>
              <footer>
                <button className="btn b2" onClick={() => setPaso(Math.max(0, paso - 1))} disabled={paso === 0}>← Anterior</button>
                <button className="btn" onClick={siguiente}>{ultimo ? 'Terminar ✓' : 'Siguiente →'}</button>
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
  const relojes = useRef([]);
  useEffect(() => () => { turno.current++; relojes.current.forEach(clearTimeout); }, []);
  return function escribir(lineas, term, alTerminar, alLinea) {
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

/* ── 2 · simulador del taller ── */
function Simulador({ pacientes, sim, pruebas }) {
  const [idx, setIdx] = useState(-1);
  const [arrancado, setArrancado] = useState(false);
  const [ejecutados, setEjecutados] = useState(new Set());
  const [resultados, setResultados] = useState({});
  const [corriendo, setCorriendo] = useState(null);
  const [informe, setInforme] = useState(false);
  const [paso, setPaso] = useState(1);
  const [progArranque, setProgArranque] = useState(0);
  const [progTest, setProgTest] = useState(0);
  const escribir = useMaquinaEscribir();
  const termRef = useRef(null);
  const testRef = useRef(null);
  const repRef = useRef(null);

  const paciente = pacientes[idx];

  function elegir(i) {
    setIdx(i); setArrancado(false); setInforme(false); setPaso(2);
    setEjecutados(new Set()); setResultados({}); setCorriendo(null);
    setProgArranque(0); setProgTest(0);
    if (termRef.current) { termRef.current.hidden = true; termRef.current.innerHTML = ''; }
    if (testRef.current) { testRef.current.hidden = true; testRef.current.innerHTML = ''; }
  }
  function arrancar() {
    if (termRef.current) termRef.current.hidden = false;
    escribir(sim.boot, termRef.current,
      () => { setArrancado(true); setPaso(3); setProgArranque(100); },
      (k, n) => setProgArranque(Math.round((k / n) * 100)));
  }
  function probar(id) {
    const def = sim.tests[id];
    const res = paciente.res[id];
    const mal = res.startsWith('MAL');
    const final = res.replace(/^OK — /, '').replace(/^MAL — /, '');
    setCorriendo(id); setProgTest(0);
    if (testRef.current) testRef.current.hidden = false;
    escribir(def.lineas.map(l => l.replace('{RESULTADO}', final)), testRef.current,
      () => {
        setResultados(r => ({ ...r, [id]: { mal, texto: res } }));
        setEjecutados(e => new Set(e).add(id));
        setCorriendo(null); setProgTest(100);
      },
      (k, n) => setProgTest(Math.round((k / n) * 100)));
  }
  function generarInforme() {
    setInforme(true); setPaso(4);
    setTimeout(() => repRef.current?.scrollIntoView({ behavior: calma() ? 'auto' : 'smooth', block: 'nearest' }), 80);
  }
  function reiniciar() {
    setIdx(-1); setArrancado(false); setInforme(false); setPaso(1);
    setEjecutados(new Set()); setResultados({}); setCorriendo(null);
    setProgArranque(0); setProgTest(0);
    if (termRef.current) { termRef.current.hidden = true; termRef.current.innerHTML = ''; }
    if (testRef.current) { testRef.current.hidden = true; testRef.current.innerHTML = ''; }
  }

  const filas = paciente ? Object.keys(sim.tests).filter(t => ejecutados.has(t)).map(t => ({ t, nombre: sim.tests[t].nombre, ...resultados[t] })) : [];
  const fallos = filas.filter(f => f.mal);
  const aviso = pruebas.filter(p => fallos.some(f => f.t === p.id));

  return (
    <div className="sim">
      <div className="sim-marco">
        <div className="sim-barra">
          <span className="puntos" aria-hidden="true"><i /><i /><i /></span>
          <code className="ruta">estacion@pedralbes: ~/diagnostico</code>
          <span className="sim-paso-actual">Paso {paso} de 4</span>
        </div>

        <ol className="sim-pasos" aria-label="Pasos del simulador">
          {['Elige el paciente', 'Arranca por red', 'Corre las pruebas', 'Informe'].map((t, i) => {
            const n = i + 1;
            const estado = paso > n ? 'listo' : paso === n ? 'on' : '';
            return <li key={t} className={'sim-paso ' + estado}><i aria-hidden="true">{paso > n ? '✓' : n}</i><span>{t}</span></li>;
          })}
        </ol>

        <div className="sim-cuerpo">
          <p className="sim-etiqueta">01 · Elige el equipo paciente</p>
          <div className="sim-pacs" role="radiogroup" aria-label="Elige el equipo paciente">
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
            <button className="btn" disabled={idx < 0} onClick={arrancar}><Icon nombre="globe" />Arrancar el paciente por red (PXE)</button>
            {idx >= 0 && !arrancado && (
              <div className="barra-prog" role="progressbar" aria-valuenow={progArranque} aria-valuemin="0" aria-valuemax="100" aria-label="Progreso del arranque por red">
                <i style={{ width: progArranque + '%' }} />
              </div>
            )}
          </div>

          <div className="term" ref={termRef} hidden aria-live="polite" />

          {arrancado && (
            <motion.div className="sim-zona" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <p className="sim-etiqueta">02 · Corre las pruebas <small>cada paciente esconde una avería distinta: pruébalas todas</small></p>
              <div className="sim-tests">
                {Object.entries(sim.tests).map(([id, t]) => {
                  const r = resultados[id];
                  const activo = corriendo === id;
                  return (
                    <button key={id} className={'sim-test' + (r ? (r.mal ? ' mal' : ' ok') : '') + (activo ? ' corriendo' : '')}
                      disabled={activo || !!r} onClick={() => probar(id)}>
                      <span className="tic"><span className="ti-ico" aria-hidden="true"><Icon nombre={id} /></span>{t.nombre}</span>
                      <span className="r">
                        {r ? (r.mal ? '✗ ' + r.texto.replace('MAL — ', '') : '✓ ' + r.texto.replace('OK — ', ''))
                          : (activo ? 'ejecutando…' : 'Probar')}
                      </span>
                      {activo && <span className="test-prog" aria-hidden="true"><i style={{ width: progTest + '%' }} /></span>}
                    </button>
                  );
                })}
              </div>
              <div className="term" ref={testRef} hidden aria-live="polite" />
              <button className="btn" disabled={ejecutados.size === 0 || !!corriendo} onClick={generarInforme}>
                <Icon nombre="informe" />Generar el informe del taller
              </button>
            </motion.div>
          )}

          {informe && paciente && (
            <motion.div className="sim-inf" ref={repRef} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <div className="sim-cab">
                <div>
                  <p className="sim-etiqueta">03 · Informe del taller</p>
                  <strong>{paciente.nombre}</strong>
                </div>
                <span className="veredicto">{paciente.veredicto}</span>
              </div>
              <dl className="inf-dl">
                <dt>Síntoma</dt><dd>«{paciente.sintoma}»</dd>
                {filas.map(f => (
                  <React.Fragment key={f.t}>
                    <dt>{f.nombre}</dt>
                    <dd className={f.mal ? 'mal' : 'ok'}>{f.mal ? '✗ ' : '✓ '}{f.mal ? f.texto.replace('MAL — ', '') : f.texto.replace('OK — ', '')}</dd>
                  </React.Fragment>
                ))}
              </dl>
              {aviso.length > 0 && (
                <div className="inf-averia">
                  <p className="sim-etiqueta">Avería detectada</p>
                  {aviso.map(p => <p key={p.id}><b>{p.titulo}:</b> {p.si_falla}</p>)}
                </div>
              )}
              <div className="inf-solucion">
                <p className="sim-etiqueta">Solución propuesta</p>
                <p>{paciente.accion}</p>
              </div>
              <button className="btn b2" onClick={reiniciar}><Icon nombre="rotate" />Probar otro equipo</button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── lee el texto «Verde: … Rojo: …» en dos filas con semáforo ── */
function Lee({ texto }) {
  const [verde, rojo] = texto.split(/Rojo:\s*/);
  return (
    <div className="lee">
      <div className="lee-fila bien"><i aria-hidden="true" />{verde.replace(/^Verde:\s*/, '')}</div>
      {rojo && <div className="lee-fila mal"><i aria-hidden="true" />{rojo}</div>}
    </div>
  );
}

/* ── 3 · las pruebas: cuatro fichas independientes ── */
const ACENTO = { ram: '#d4633d', disk: '#1f7a6c', cpu: '#c08a1e', boot: '#2a6b8f' };

function Pruebas({ pruebas }) {
  return (
    <div className="pruebas">
      {pruebas.map((p, i) => (
        <motion.article key={p.id} className="prueba" style={{ '--ac': ACENTO[p.id] || '#d4633d' }}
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
            <p className="pcampo-t">Se lee así</p>
            <Lee texto={p.lee} />
          </div>
          <div className="pfalla">
            <p className="pcampo-t">Si falla</p>
            <p>{p.si_falla}</p>
          </div>
        </motion.article>
      ))}
    </div>
  );
}

function Herramientas({ herramientas }) {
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
const CADENA = [
  { t: 'PC paciente', s: 'arranca en red', tipo: 'fin' },
  { t: 'DHCP', s: 'dnsmasq', tipo: 'serv' },
  { t: 'TFTP', s: 'tftpd-hpa', tipo: 'serv' },
  { t: 'NFS', s: 'nfs-kernel-server', tipo: 'serv' },
  { t: 'SystemRescue', s: 'corriendo en el paciente', tipo: 'fin' },
];
const PIEZAS_PI = [
  ['SoC', 'El cerebro'],
  ['RAM', 'Memoria del sistema'],
  ['microSD', 'Raspberry Pi OS Lite'],
  ['USB', 'SSD de 128 GB'],
  ['Ethernet', 'Al switch del aula'],
  ['USB‑C', 'La fuente oficial'],
  ['Wi‑Fi', 'Antena integrada'],
  ['GPIO', '40 pines de entrada y salida'],
  ['HDMI', 'No hace falta: se va por SSH'],
];

function CadenaPxe() {
  return (
    <ol className="cadena" aria-label="Cómo le presta la Pi el sistema al paciente">
      {CADENA.map((c, i) => (
        <li key={c.t} className={c.tipo === 'fin' ? 'nodo fin' : 'nodo'}>
          <b>{c.t}</b>
          <span>{c.s}</span>
          {i < CADENA.length - 1 && <i className="union" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

function Pi({ programas }) {
  return (
    <>
      <p className="rojo">{programas.intro}</p>
      <CadenaPxe />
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
          <h3>La placa, pieza a pieza</h3>
          <a href="#inicio" onClick={irA('inicio')}>Ver la placa en la portada ↑</a>
        </div>
        <ul>
          {PIEZAS_PI.map(([n, d]) => <li key={n}><b>{n}</b><span>{d}</span></li>)}
        </ul>
      </div>
    </>
  );
}

/* ── 5 · material y costes ── */
function Material({ material }) {
  return (
    <>
      <div className="tres">
        <div>
          <strong>≈ 130 €</strong>
          <span>con la Raspberry Pi nueva</span>
          <p>La estación completa: Pi, fuente, tarjeta, SSD, switch y pendrive.</p>
        </div>
        <div className="mej">
          <strong>~40 €</strong>
          <span>si el centro dona una Pi</span>
          <p>El mismo taller aprovechando una Raspberry Pi que ya tenga el centro.</p>
        </div>
        <div>
          <strong>0 €</strong>
          <span>los PC del aula</span>
          <p>El material de las prácticas son los equipos con avería del propio centro.</p>
        </div>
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

/* ── 6 · preguntas que salen cuando se intenta de verdad ── */
function Fallos({ fallos }) {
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
function Pie({ aviso, m }) {
  return (
    <footer className="pie">
      <div className="pie-top">
        <p className="pie-titulo">{m.titulo}</p>
        <a className="btn b2" href="#inicio" onClick={irA('inicio')}>Volver arriba<Icon nombre="abajo" /></a>
      </div>
      <div className="pie-bot">
        <p className="aviso"><b>Aviso</b> {aviso}</p>
        <p className="cred">{m.centro} · Guía hecha por el alumnado con JARVIS · {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}

/* ── ensamblaje ── */
function App() {
  const cifras = [
    { v: String(datos.flujo.pasos.length), k: 'etapas del flujo' },
    { v: String(datos.pruebas.length), k: 'pruebas por equipo' },
    { v: String(datos.pacientes.length), k: 'pacientes de ejemplo' },
  ];
  return (
    <MotionConfig reducedMotion="user">
      <Nav />
      <Portada m={datos.meta} piezas={datos.piezas} cifras={cifras} />
      <Cinta items={datos.programas.items.map(p => p.nombre)} />

      <Flujo flujo={datos.flujo} />

      <section className="band seccion oscura" id="simular">
        <p className="rot"><span>02</span> Simulador</p>
        <h2>Pruébalo tú mismo</h2>
        <p className="sm">Así trabaja un alumno en la estación: elige un paciente, arráncalo por red, pasa las pruebas y lee el informe.</p>
        <Simulador pacientes={datos.pacientes} sim={datos.simulador} pruebas={datos.pruebas} />
      </section>

      <section className="band seccion salvia" id="pruebas">
        <p className="rot"><span>03</span> Diagnóstico</p>
        <h2>Las pruebas</h2>
        <p className="sm">Cuatro pruebas, cada una con su herramienta. Así se lee el resultado y así se actúa si falla.</p>
        <Pruebas pruebas={datos.pruebas} />
        <div className="herramientas-bloque">
          <h3 className="sub">Las herramientas, y de dónde salen</h3>
          <p className="sm">Todas libres: nada que pagar, nada que instalar en los pacientes.</p>
          <Herramientas herramientas={datos.herramientas} />
        </div>
      </section>

      <section className="band seccion noche" id="pi">
        <p className="rot"><span>04</span> El servidor</p>
        <h2>{datos.programas.titulo}</h2>
        <Pi programas={datos.programas} />
      </section>

      <section className="band seccion crema" id="material">
        <p className="rot"><span>05</span> Presupuesto</p>
        <h2>Material y costes</h2>
        <p className="sm">Precios orientativos de {datos.meta.fecha}, sin envío.</p>
        <Material material={datos.material} />
      </section>

      <section className="band seccion papel" id="fallos">
        <p className="rot"><span>06</span> Dudas</p>
        <h2>Si algo falla</h2>
        <p className="sm">Las preguntas que salen cuando se intenta de verdad.</p>
        <Fallos fallos={datos.fallos} />
      </section>

      <Pie aviso={datos.aviso} m={datos.meta} />
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')).render(<App />);
