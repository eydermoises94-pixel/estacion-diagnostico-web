// tipos.ts — forma de data.json / data.ca.json y del estado del simulador.
export type Idioma = 'es' | 'ca';
export type IdPrueba = 'ram' | 'disk' | 'cpu' | 'boot';

export interface Datos {
  meta: { titulo: string; claim: string; bajada: string; centro: string; curso: string; fecha: string };
  nav: { id: string; txt: string }[];
  piezas: { id: string; icono: string; titulo: string; sub: string; detalle: string }[];
  flujo: {
    titulo: string;
    pasos: { n: number; titulo: string; txt: string }[];
    planb_titulo: string; planb_txt: string;
  };
  programas: {
    titulo: string; intro: string;
    base: { nombre: string; comando: string; para: string };
    items: { nombre: string; comando: string; para: string }[];
  };
  montaje: {
    titulo: string; intro: string; avisos: string[];
    pasos: { n: number; titulo: string; tiempo: string; txt: string; codigo: string; bien: string; mal: string }[];
  };
  pacientes: Paciente[];
  simulador: {
    boot: string[];
    tests: Record<IdPrueba, { nombre: string; icono: string; lineas: string[] }>;
  };
  pruebas: Prueba[];
  herramientas: { nombre: string; tipo: string; url: string; que: string }[];
  material: { item: string; precio: string; nota: string }[];
  fallos: { p: string; r: string }[];
  aviso: string;
}

export interface Paciente {
  id: string; nombre: string; sintoma: string; tag: string;
  res: Record<IdPrueba, string>;
  veredicto: string; accion: string;
}

export interface Prueba {
  id: IdPrueba; icono: string; titulo: string; herramienta: string;
  que: string; lee: string; si_falla: string;
}

export interface Resultado { mal: boolean; texto: string }

export interface EstadoSimulador {
  idx: number;
  arrancado: boolean;
  ejecutados: IdPrueba[];
  resultados: Partial<Record<IdPrueba, Resultado>>;
  informe: boolean;
  paso: number;
}

export type AccionSimulador =
  | { tipo: 'ELEGIR'; idx: number }
  | { tipo: 'ARRANCADO' }
  | { tipo: 'PROBADO'; id: IdPrueba; res: string }
  | { tipo: 'INFORME' }
  | { tipo: 'REINICIAR' };

export interface FilaInforme extends Resultado { id: IdPrueba; nombre: string }
