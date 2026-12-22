// simulador-logica.js — máquina de estados pura del simulador del taller.
// Sin React ni DOM: la usa app.jsx y la prueban los tests (npm test).
// Pasos: 1 elegir paciente → 2 arrancar por red → 3 correr pruebas → 4 informe.
import type { AccionSimulador, Datos, EstadoSimulador, FilaInforme, IdPrueba, Paciente, Prueba, Resultado } from './tipos';

export const estadoInicial = (): EstadoSimulador => ({
  idx: -1,          // paciente elegido (-1 = ninguno)
  arrancado: false, // el paciente ya arrancó por PXE
  ejecutados: [],   // ids de pruebas ya corridas, en orden de catálogo al informar
  resultados: {},   // id -> { mal, texto }
  informe: false,   // informe generado
  paso: 1,
});

// Transiciones con guardas: una acción inválida devuelve el estado tal cual.
export function transicion(estado: EstadoSimulador, accion: AccionSimulador): EstadoSimulador {
  switch (accion.tipo) {
    case 'ELEGIR':
      if (!Number.isInteger(accion.idx) || accion.idx < 0) return estado;
      return { ...estadoInicial(), idx: accion.idx, paso: 2 };
    case 'ARRANCADO':
      if (estado.idx < 0 || estado.arrancado) return estado;
      return { ...estado, arrancado: true, paso: 3 };
    case 'PROBADO': {
      if (!estado.arrancado || estado.informe) return estado;
      if (estado.ejecutados.includes(accion.id)) return estado;
      return {
        ...estado,
        ejecutados: [...estado.ejecutados, accion.id],
        resultados: { ...estado.resultados, [accion.id]: parseResultado(accion.res) },
      };
    }
    case 'INFORME':
      if (!puedeGenerarInforme(estado)) return estado;
      return { ...estado, informe: true, paso: 4 };
    case 'REINICIAR':
      return estadoInicial();
    default:
      return estado;
  }
}

export const puedeGenerarInforme = (estado: EstadoSimulador): boolean =>
  estado.arrancado && estado.ejecutados.length > 0 && !estado.informe;

// «OK — sin errores» / «MAL — 37 sectores…» → { mal, texto } sin el prefijo.
export function parseResultado(res: string | undefined): Resultado {
  const mal = typeof res === 'string' && res.startsWith('MAL');
  const texto = typeof res === 'string' ? res.replace(/^(OK|MAL) — /, '') : '';
  return { mal, texto };
}

// Filas del informe en el orden del catálogo de pruebas, no en el de ejecución.
export function filasInforme(sim: Datos['simulador'], estado: EstadoSimulador): FilaInforme[] {
  return (Object.keys(sim.tests) as IdPrueba[])
    .filter(id => estado.ejecutados.includes(id))
    .map(id => ({ id, nombre: sim.tests[id].nombre, ...(estado.resultados[id] as Resultado) }));
}

export function resumenInforme(paciente: Paciente | undefined, sim: Datos['simulador'], estado: EstadoSimulador, pruebas: Prueba[]) {
  const filas = filasInforme(sim, estado);
  const fallos = filas.filter(f => f.mal);
  return {
    filas,
    fallos,
    correctas: filas.length - fallos.length,
    // fichas de «si falla» de las pruebas que han dado mal
    averias: (pruebas || []).filter(p => fallos.some(f => f.id === p.id)),
    veredicto: paciente ? paciente.veredicto : null,
    completo: filas.length === Object.keys(sim.tests).length,
  };
}
