// Tests de la máquina de estados del simulador. Ejecutar: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import datos from '../src/data.json' with { type: 'json' };
import datosCa from '../src/data.ca.json' with { type: 'json' };
import {
  estadoInicial, transicion, parseResultado,
  puedeGenerarInforme, filasInforme, resumenInforme,
} from '../src/simulador-logica.ts';

const sim = datos.simulador;
const torre = datos.pacientes[0];

test('estado inicial: sin paciente, paso 1', () => {
  const e = estadoInicial();
  assert.equal(e.idx, -1);
  assert.equal(e.paso, 1);
  assert.equal(e.arrancado, false);
  assert.deepEqual(e.ejecutados, []);
});

test('flujo feliz completo: elegir → arrancar → probar → informe', () => {
  let e = estadoInicial();
  e = transicion(e, { tipo: 'ELEGIR', idx: 0 });
  assert.equal(e.paso, 2);
  e = transicion(e, { tipo: 'ARRANCADO' });
  assert.equal(e.paso, 3);
  assert.equal(puedeGenerarInforme(e), false, 'sin pruebas no hay informe');
  for (const id of Object.keys(sim.tests)) {
    e = transicion(e, { tipo: 'PROBADO', id, res: torre.res[id] });
  }
  assert.equal(puedeGenerarInforme(e), true);
  e = transicion(e, { tipo: 'INFORME' });
  assert.equal(e.paso, 4);
  assert.equal(e.informe, true);
});

test('guardas: no se arranca sin paciente ni se prueba sin arrancar', () => {
  const e0 = estadoInicial();
  assert.equal(transicion(e0, { tipo: 'ARRANCADO' }), e0);
  const e1 = transicion(e0, { tipo: 'ELEGIR', idx: 1 });
  assert.equal(transicion(e1, { tipo: 'PROBADO', id: 'ram', res: 'OK — x' }), e1);
  assert.equal(transicion(e1, { tipo: 'INFORME' }), e1);
  assert.equal(transicion(e1, { tipo: 'ELEGIR', idx: -2 }), e1);
  assert.equal(transicion(e1, { tipo: 'DESCONOCIDA' }), e1);
});

test('una prueba no se puede correr dos veces', () => {
  let e = transicion(estadoInicial(), { tipo: 'ELEGIR', idx: 0 });
  e = transicion(e, { tipo: 'ARRANCADO' });
  e = transicion(e, { tipo: 'PROBADO', id: 'ram', res: torre.res.ram });
  const antes = e;
  e = transicion(e, { tipo: 'PROBADO', id: 'ram', res: 'MAL — inventado' });
  assert.equal(e, antes);
  assert.equal(e.resultados.ram.mal, false);
});

test('elegir otro paciente reinicia arranque, pruebas e informe', () => {
  let e = transicion(estadoInicial(), { tipo: 'ELEGIR', idx: 0 });
  e = transicion(e, { tipo: 'ARRANCADO' });
  e = transicion(e, { tipo: 'PROBADO', id: 'disk', res: torre.res.disk });
  e = transicion(e, { tipo: 'INFORME' });
  e = transicion(e, { tipo: 'ELEGIR', idx: 2 });
  assert.deepEqual(e, { ...estadoInicial(), idx: 2, paso: 2 });
});

test('reiniciar vuelve al estado inicial', () => {
  let e = transicion(estadoInicial(), { tipo: 'ELEGIR', idx: 0 });
  e = transicion(e, { tipo: 'ARRANCADO' });
  assert.deepEqual(transicion(e, { tipo: 'REINICIAR' }), estadoInicial());
});

test('parseResultado distingue OK/MAL y quita el prefijo', () => {
  assert.deepEqual(parseResultado('OK — sin errores'), { mal: false, texto: 'sin errores' });
  assert.deepEqual(parseResultado('MAL — PRE-FAIL'), { mal: true, texto: 'PRE-FAIL' });
  assert.deepEqual(parseResultado(undefined), { mal: false, texto: '' });
});

test('el informe ordena por catálogo y detecta la avería de cada paciente', () => {
  for (const paciente of datos.pacientes) {
    let e = transicion(estadoInicial(), { tipo: 'ELEGIR', idx: 0 });
    e = transicion(e, { tipo: 'ARRANCADO' });
    // en orden inverso a propósito
    for (const id of Object.keys(sim.tests).reverse()) {
      e = transicion(e, { tipo: 'PROBADO', id, res: paciente.res[id] });
    }
    const r = resumenInforme(paciente, sim, e, datos.pruebas);
    assert.deepEqual(r.filas.map(f => f.id), Object.keys(sim.tests));
    assert.equal(r.fallos.length, 1, `${paciente.id} esconde exactamente una avería`);
    assert.equal(r.correctas, 3);
    assert.equal(r.completo, true);
    assert.equal(r.averias.length, 1);
    assert.equal(r.veredicto, paciente.veredicto);
  }
});

test('informe parcial: solo las pruebas corridas', () => {
  let e = transicion(estadoInicial(), { tipo: 'ELEGIR', idx: 0 });
  e = transicion(e, { tipo: 'ARRANCADO' });
  e = transicion(e, { tipo: 'PROBADO', id: 'disk', res: torre.res.disk });
  const filas = filasInforme(sim, e);
  assert.equal(filas.length, 1);
  assert.equal(filas[0].mal, true);
  assert.equal(resumenInforme(torre, sim, e, datos.pruebas).completo, false);
});

test('los datos en catalán tienen la misma estructura que en castellano', () => {
  assert.deepEqual(Object.keys(datosCa).sort(), Object.keys(datos).sort());
  assert.equal(datosCa.pacientes.length, datos.pacientes.length);
  assert.deepEqual(Object.keys(datosCa.simulador.tests), Object.keys(sim.tests));
  for (const p of datosCa.pacientes) {
    for (const id of Object.keys(sim.tests)) {
      assert.match(p.res[id], /^(OK|MAL) — /, `${p.id}/${id} conserva el prefijo OK/MAL`);
    }
  }
  // Montaje paso a paso: misma estructura y pasos completos en es/ca
  assert.deepEqual(datosCa.nav.map(n => n.id), datos.nav.map(n => n.id));
  assert.ok(datos.nav.some(n => n.id === 'montaje'));
  assert.equal(datosCa.montaje.pasos.length, datos.montaje.pasos.length);
  assert.equal(datos.montaje.pasos.length, 7);
  assert.equal(datosCa.montaje.avisos.length, datos.montaje.avisos.length);
  for (const [i, p] of datos.montaje.pasos.entries()) {
    assert.deepEqual(Object.keys(datosCa.montaje.pasos[i]).sort(), Object.keys(p).sort());
    assert.equal(p.n, i + 1);
    for (const campo of ['titulo', 'tiempo', 'txt', 'codigo', 'bien', 'mal']) {
      assert.ok(p[campo].length > 0, `montaje es paso ${p.n}: ${campo} no vacío`);
      assert.ok(datosCa.montaje.pasos[i][campo].length > 0, `montaje ca paso ${p.n}: ${campo} no vacío`);
    }
  }
});
