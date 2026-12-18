// app.jsx — Estación de Diagnóstico: guía del taller del Institut Pedralbes.
// Identidad propia de cuaderno técnico: papel hueso, tinta, bermellón y verde pino.
// Placa 3D que se desmonta con el scroll, checklist, simulador y fichas de pruebas.
import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import datos from './data.json';

/* ── 3D en diferido ── */
const EscenaEstacion = lazy(() => import('./escena.jsx'));

const calma = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
const lee = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const FONDO = ['#dbe5df', '#cfdfd9', '#dbe5df', '#cfdfd9', '#dbe5df']; // salvia y menta empolvada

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
    warn: <><path d="M12 3.8 2.8 19.5h18.4z" {...p} /><path d="M12 9.5v4.6M12 17h.01" {...p} /></>,
  };
  return (
    <svg viewBox="0 0 24 24" role={titulo ? 'img' : undefined} aria-hidden={titulo ? undefined : 'true'} aria-label={titulo} focusable="false">
      {dibujo[nombre] || dibujo.cpu}
    </svg>
  );
}

/* ── titular: serif editorial con segunda línea en cursiva ── */
function Titular({ a, b }) {
  return (
    <h1 aria-label={`${a} ${b}`}>
      <span className="k" aria-hidden="true">{a}</span>
      <span className="k2" aria-hidden="true">{b}</span>
    </h1>
  );
}

/* ── navegación de la portada ── */
const ENLACES_NAV = [
  ['flujo', 'Cómo funciona'],
  ['simular', 'Pruébalo'],
  ['pruebas', 'Las pruebas'],
  ['pi', 'La Pi'],
  ['material', 'Material'],
];

function Nav() {
  const ir = id => e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: calma() ? 'auto' : 'smooth' }); };
  return (
    <nav className="nav" aria-label="Secciones de la guía">
      <a href="#inicio" onClick={e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: calma() ? 'auto' : 'smooth' }); }}>Estación de Diagnóstico</a>
      {ENLACES_NAV.map(([id, txt]) => <a key={id} href={'#' + id} onClick={ir(id)}>{txt}</a>)}
    </nav>
  );
}

/* ── portada: escena sticky + 4 capítulos (las piezas del taller) ── */
const USA = {
  paciente: ['pruebas', 'Ver las pruebas'],
  red: ['flujo', 'Cómo funciona'],
  pi: ['pi', 'La Pi por dentro'],
  informe: ['simular', 'Pruébalo tú'],
};

function Portada({ m, piezas }) {
  const [paso, setPaso] = useState(0);
  const sec = useRef([]);

  useEffect(() => {
    const f = () => {
      let k = 0;
      sec.current.forEach((x, i) => { if (x && x.getBoundingClientRect().top < innerHeight * .62) k = i; });
      setPaso(k);
    };
    f();
    addEventListener('scroll', f, { passive: true });
    addEventListener('resize', f);
    return () => { removeEventListener('scroll', f); removeEventListener('resize', f); };
  }, []);

  const irA = id => e => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: calma() ? 'auto' : 'smooth' }); };

  return (
    <motion.section className="escena" id="inicio" animate={{ backgroundColor: FONDO[paso] }} initial={false} transition={{ duration: .7 }}>
      <Nav />
      <Suspense fallback={null}><EscenaEstacion /></Suspense>

      <div className="cap uno" ref={x => (sec.current[0] = x)}>
        <Titular a="Estación" b="Diagnóstico" />
        <div className="baj">
          <p>{m.bajada}</p>
          <div className="bot">
            <a className="btn" href="#flujo" onClick={irA('flujo')}>Ver cómo funciona</a>
            <a className="btn b2" href="#simular" onClick={irA('simular')}>Probar el taller</a>
          </div>
          <p className="firma">{m.centro} · {m.fecha}</p>
        </div>
      </div>

      {piezas.map((p, i) => (
        <div className="cap parte" key={p.id} ref={x => (sec.current[i + 1] = x)}>
          <div className="pz">
            <span className="cap-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <p className="num-parte">{p.sub}</p>
            <h2>{p.titulo}</h2>
            <p>{p.detalle}</p>
            <div className="usa">
              <a href={'#' + USA[p.id][0]} onClick={irA(USA[p.id][0])}>
                <span className="emo" aria-hidden="true"><Icon nombre={p.id} /></span>{USA[p.id][1]}
              </a>
            </div>
          </div>
        </div>
      ))}
    </motion.section>
  );
}

/* ── herramientas del simulador: terminal con máquina de escribir ── */
function useMaquinaEscribir() {
  const cancelado = useRef(false);
  useEffect(() => () => { cancelado.current = true; }, []);
  return function escribir(lineas, term, alTerminar) {
    let i = 0;
    cancelado.current = false;
    const proximo = () => {
      if (cancelado.current) return;
      if (i >= lineas.length) { alTerminar && alTerminar(); return; }
      const s = document.createElement('span');
      s.textContent = lineas[i];
      term.appendChild(s);
      const pausa = lineas[i].startsWith('$') ? 300 : 420;
      i++;
      setTimeout(proximo, pausa);
    };
    term.innerHTML = '';
    proximo();
  };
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
      <div className="cab">
        <h2>{flujo.titulo}</h2>
        <div className="cab-botones">
          <span className="cuenta">{hechos.length} de {total} pasos hechos</span>
          <button className="btn acento" onClick={abrirTaller}><Icon nombre="play" />Modo taller</button>
        </div>
      </div>
      <p className="sm">Marca cada paso cuando lo hayas hecho en el aula: se guarda en este navegador.</p>

      <ol className="pasos">
        {flujo.pasos.map(p => {
          const hecho = hechos.includes(p.n);
          return (
            <li key={p.n} className={hecho ? 'he' : ''}>
              <label>
                <input type="checkbox" checked={hecho} onChange={() => alternar(p.n)} />
                <span className="cj" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span className="ti">{p.n}. {p.titulo}</span>
              </label>
              <p className="cu">{p.txt}</p>
            </li>
          );
        })}
      </ol>

      <div className="ojo">
        <b>{flujo.planb_titulo}</b>
        <p>{flujo.planb_txt}</p>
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

/* ── 2 · simulador del taller ── */
function Simulador({ pacientes, sim }) {
  const [idx, setIdx] = useState(-1);
  const [arranca, setArranca] = useState(false);
  const [arrancado, setArrancado] = useState(false);
  const [ejecutados, setEjecutados] = useState(new Set());
  const [resultados, setResultados] = useState({});
  const [corriendo, setCorriendo] = useState(null);
  const [informe, setInforme] = useState(false);
  const [paso, setPaso] = useState(1);
  const escribir = useMaquinaEscribir();
  const termRef = useRef(null);
  const testRef = useRef(null);
  const repRef = useRef(null);

  const paciente = pacientes[idx];

  function elegir(i) {
    setIdx(i); setArranca(true); setArrancado(false);
    setEjecutados(new Set()); setResultados({}); setCorriendo(null);
    setInforme(false); setPaso(2);
    if (termRef.current) { termRef.current.hidden = true; termRef.current.innerHTML = ''; }
  }
  function arrancar() {
    setArranca(true);
    if (termRef.current) termRef.current.hidden = false;
    escribir(sim.boot, termRef.current, () => { setArrancado(true); setPaso(3); });
  }
  function probar(id) {
    const def = sim.tests[id];
    const res = paciente.res[id];
    const mal = res.startsWith('MAL');
    const final = res.replace(/^OK — /, '').replace(/^MAL — /, '');
    setCorriendo(id);
    if (testRef.current) testRef.current.hidden = false;
    const lineas = def.lineas.map(l => l.replace('{RESULTADO}', final));
    escribir(lineas, testRef.current, () => {
      setResultados(r => ({ ...r, [id]: { mal, texto: res } }));
      setEjecutados(e => new Set(e).add(id));
      setCorriendo(null);
    });
  }
  function generarInforme() {
    setInforme(true); setPaso(4);
    setTimeout(() => repRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80);
  }
  function reiniciar() {
    setIdx(-1); setArranca(false); setArrancado(false); setInforme(false); setPaso(1);
    setEjecutados(new Set()); setResultados({});
  }

  const filas = paciente ? Object.keys(sim.tests).filter(t => ejecutados.has(t)).map(t => ({
    t, nombre: sim.tests[t].nombre, ...resultados[t]
  })) : [];

  return (
    <div className="sim">
      <div className="sim-pasos" aria-hidden="true">
        {['1 Elige el paciente', '2 Arranca por red', '3 Corre las pruebas', '4 Informe'].map((t, i) => (
          <span key={i} className={'sim-paso' + (paso === i + 1 ? ' on' : '')}>{t}</span>
        ))}
      </div>

      <div className="sim-pacs" role="radiogroup" aria-label="Elige el equipo paciente">
        {pacientes.map((p, i) => (
          <button key={p.id} className={'sim-pac' + (idx === i ? ' sel' : '')}
            onClick={() => elegir(i)} role="radio" aria-checked={idx === i}>
            <span className="n">{p.nombre}</span>
            <span className="s">«{p.sintoma}»</span>
            <span className="tag">{p.tag}</span>
          </button>
        ))}
      </div>

      <button className="btn" disabled={!arranca} onClick={arrancar}><Icon nombre="globe" />Arrancar el paciente por red (PXE)</button>
      <div className="term" ref={termRef} hidden></div>

      {arrancado && (
        <div className="sim-zona">
          <p className="sim-pista">Elige qué probar — puedes probarlas todas (cada paciente esconde una avería distinta)</p>
          <div className="sim-tests">
            {Object.entries(sim.tests).map(([id, t]) => {
              const r = resultados[id];
              return (
                <button key={id} className="sim-test" disabled={corriendo === id || !!r} onClick={() => probar(id)}>
                  <span className="tic"><Icon nombre={id} />{t.nombre}</span>
                  <span className={'r ' + (r ? (r.mal ? 'mal' : 'ok') : (corriendo === id ? 'corriendo' : ''))}>
                    {r ? (r.mal ? '✗ ' + r.texto.replace('MAL — ', '') : '✓ ' + r.texto.replace('OK — ', '')) : (corriendo === id ? 'ejecutando…' : '')}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="term" ref={testRef} hidden></div>
          <button className="btn" disabled={ejecutados.size === 0 || !!corriendo} onClick={generarInforme}>
            <Icon nombre="informe" />Generar el informe del taller
          </button>
        </div>
      )}

      {informe && (
        <div className="sim-inf" ref={repRef}>
          <div className="sim-cab">
            <strong>Informe — {paciente.nombre}</strong>
            <span className="veredicto">{paciente.veredicto}</span>
          </div>
          <dl>
            <dt>Síntoma</dt><dd>«{paciente.sintoma}»</dd>
            {filas.map(f => (
              <React.Fragment key={f.t}>
                <dt>{f.nombre}</dt>
                <dd>{f.mal ? <i>✗ {f.texto.replace('MAL — ', '')}</i> : <b>✓ {f.texto.replace('OK — ', '')}</b>}</dd>
              </React.Fragment>
            ))}
            <dt>Acción propuesta</dt><dd>{paciente.accion}</dd>
          </dl>
          <button className="btn b2" onClick={reiniciar}><Icon nombre="rotate" />Probar otro equipo</button>
        </div>
      )}
    </div>
  );
}

/* ── 3 · las pruebas: hoja de especificaciones que se despliega ── */
function Pruebas({ pruebas }) {
  const [abierta, setAbierta] = useState(null);
  return (
    <div className="pruebas-lista">
      {pruebas.map((p, i) => {
        const sel = abierta === p.id;
        return (
          <article key={p.id} className={'prueba' + (sel ? ' abierta' : '')}>
            <button className="prueba-btn" aria-expanded={sel} onClick={() => setAbierta(sel ? null : p.id)}>
              <span className="pnum">{String(i + 1).padStart(2, '0')}</span>
              <span className="pico" aria-hidden="true"><Icon nombre={p.id} /></span>
              <span className="ptxt"><b>{p.titulo}</b><small>{p.herramienta}</small></span>
              <p className="pque">{p.que}</p>
              <span className="pmas" aria-hidden="true">{sel ? '−' : '+'}</span>
            </button>
            <AnimatePresence initial={false}>
              {sel && (
                <motion.div className="extra" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }} transition={{ duration: .25 }} style={{ overflow: 'hidden' }}>
                  <p><b>Se lee así</b>{p.lee}</p>
                  <p><b>Si falla</b>{p.si_falla}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </article>
        );
      })}
    </div>
  );
}

function Herramientas({ herramientas }) {
  return (
    <div className="herramientas">
      {herramientas.map(h => (
        <div className="her" key={h.nombre}>
          <div>
            <b>{h.nombre}</b>
            <small>{h.tipo}</small>
          </div>
          <div>
            <p>{h.que}</p>
            {h.url && <a href={h.url} target="_blank" rel="noreferrer">{h.url.replace('https://', '')}</a>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── 4 · la Pi: servicios instalados ── */
function Pi({ programas }) {
  return (
    <>
      <p className="intro">{programas.intro}</p>
      <div className="pi-base">
        <h3>{programas.base.nombre}</h3>
        <code>{programas.base.comando}</code>
        <p>{programas.base.para}</p>
      </div>
      <div className="progs">
        {programas.items.map(p => (
          <div className="prog" key={p.nombre}>
            <h3>{p.nombre}</h3>
            <code>{p.comando}</code>
            <p>{p.para}</p>
          </div>
        ))}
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
          <div key={m.item}>
            <div>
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
        <div key={i} className="faq-item">
          <button className="faq-q" aria-expanded={abierta === i} onClick={() => setAbierta(abierta === i ? -1 : i)}>
            <span>{f.p}</span>
            <i aria-hidden="true">{abierta === i ? '−' : '+'}</i>
          </button>
          <AnimatePresence initial={false}>
            {abierta === i && (
              <motion.p className="faq-r" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }} transition={{ duration: .3 }} style={{ overflow: 'hidden' }}>
                {f.r}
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
      <div className="band">
        <div>
          <b>{m.titulo}</b>
          <p className="aviso">Aviso — {aviso}</p>
        </div>
        <p className="cred">{m.centro} · Guía hecha por el alumnado con JARVIS · {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}

/* ── ensamblaje ── */
function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Portada m={datos.meta} piezas={datos.piezas} />

      <Flujo flujo={datos.flujo} />

      <section className="band seccion amarilla" id="simular">
        <div className="cab">
          <h2>Pruébalo tú mismo</h2>
        </div>
        <p className="sm">Así trabaja un alumno en la estación: elige un paciente, arráncalo por red, pasa las pruebas y lee el informe.</p>
        <Simulador pacientes={datos.pacientes} sim={datos.simulador} />
      </section>

      <section className="band seccion crema" id="pruebas">
        <h2>Las pruebas</h2>
        <p className="sm">Elige una ficha para ver cómo se lee su resultado y qué hacer si falla.</p>
        <Pruebas pruebas={datos.pruebas} />
        <h3 className="sub">Las herramientas, y de dónde salen</h3>
        <p className="sm">Todas libres: nada que pagar, nada que instalar en los pacientes.</p>
        <Herramientas herramientas={datos.herramientas} />
      </section>

      <section className="band seccion negra" id="pi">
        <h2>{datos.programas.titulo}</h2>
        <Pi programas={datos.programas} />
      </section>

      <section className="band seccion crema" id="material">
        <h2>Material y costes</h2>
        <p className="sm">Precios orientativos de {datos.meta.fecha}, sin envío.</p>
        <Material material={datos.material} />
      </section>

      <section className="band seccion crema" id="fallos">
        <h2>Si algo falla</h2>
        <p className="sm">Las preguntas que salen cuando se intenta de verdad.</p>
        <Fallos fallos={datos.fallos} />
      </section>

      <Pie aviso={datos.aviso} m={datos.meta} />
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')).render(<App />);
