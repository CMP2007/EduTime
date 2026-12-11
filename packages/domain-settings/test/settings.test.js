import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEFAULT_SETTINGS,
  configForDate,
  upsertVersion,
  validateSettingsInput,
  validateSettingsVersions,
  validateVersionShape,
} from '../index.js';

const version = (effectiveDate, overrides = {}) => ({
  effectiveDate,
  goalMinutes: 180,
  quota: 0,
  fixedDays: [],
  ...overrides,
});

describe('DEFAULT_SETTINGS', () => {
  it('parte de la meta histórica de 180 minutos y sin descansos', () => {
    assert.deepEqual(DEFAULT_SETTINGS, { goalMinutes: 180, quota: 0, fixedDays: [] });
  });
});

describe('validateSettingsInput', () => {
  it('acepta los límites de meta y cupo', () => {
    assert.deepEqual(validateSettingsInput({ goalMinutes: 15, quota: 0, fixedDays: [] }), []);
    assert.deepEqual(validateSettingsInput({ goalMinutes: 1439, quota: 0, fixedDays: [] }), []);
    assert.deepEqual(validateSettingsInput({ goalMinutes: 600, quota: 6, fixedDays: [0, 1, 2, 3, 4, 5] }), []);
  });

  it('rechaza la meta fuera de rango, decimal o no numérica', () => {
    for (const goalMinutes of [14, 1440, 180.5, '180', null, undefined]) {
      const errors = validateSettingsInput({ goalMinutes, quota: 0, fixedDays: [] });
      assert.equal(errors.length, 1);
      assert.equal(errors[0].field, 'goalMinutes');
      assert.ok(errors[0].message.length > 0);
    }
  });

  it('rechaza el cupo fuera de rango, decimal o no numérico', () => {
    for (const quota of [-1, 7, 1.5, '1', null, undefined]) {
      const errors = validateSettingsInput({ goalMinutes: 180, quota, fixedDays: [] });
      assert.equal(errors.length, 1);
      assert.equal(errors[0].field, 'quota');
    }
  });

  it('rechaza más días fijos que el cupo', () => {
    const errors = validateSettingsInput({ goalMinutes: 180, quota: 1, fixedDays: [0, 1] });
    assert.equal(errors.length, 1);
    assert.equal(errors[0].field, 'fixedDays');
  });

  it('rechaza días fijos repetidos, fuera de rango o no enteros', () => {
    for (const fixedDays of [[0, 0], [-1], [7], [0.5], ['1'], 'lunes']) {
      const errors = validateSettingsInput({ goalMinutes: 180, quota: 6, fixedDays });
      assert.ok(errors.some((error) => error.field === 'fixedDays'));
    }
  });

  it('rechaza días fijos con cupo 0', () => {
    const errors = validateSettingsInput({ goalMinutes: 180, quota: 0, fixedDays: [5] });
    assert.ok(errors.some((error) => error.field === 'fixedDays'));
  });

  it('ignora campos extra', () => {
    const errors = validateSettingsInput({
      goalMinutes: 180,
      quota: 1,
      fixedDays: [5],
      extra: 'ignorado',
    });
    assert.deepEqual(errors, []);
  });

  it('devuelve un error genérico si la entrada no es un objeto', () => {
    for (const input of [null, undefined, 'meta', 180, []]) {
      assert.equal(validateSettingsInput(input).length, 1);
    }
  });
});

describe('validateVersionShape', () => {
  it('acepta una versión completa con fecha real', () => {
    assert.deepEqual(validateVersionShape(version('2026-12-10')), []);
  });

  it('rechaza una fecha de vigencia inválida', () => {
    for (const effectiveDate of ['2026-02-31', '2026-1-1', '', 20261210]) {
      const errors = validateVersionShape(version(effectiveDate));
      assert.ok(errors.some((error) => error.field === 'effectiveDate'));
    }
  });

  it('rechaza tipos incorrectos aunque los rangos sean válidos al leer', () => {
    assert.ok(validateVersionShape(version('2026-12-10', { goalMinutes: '180' })).length > 0);
    assert.ok(validateVersionShape(version('2026-12-10', { quota: '0' })).length > 0);
    assert.ok(validateVersionShape(version('2026-12-10', { fixedDays: 'lunes' })).length > 0);
    assert.ok(validateVersionShape(version('2026-12-10', { fixedDays: [0.5] })).length > 0);
  });

  it('tolera campos extra', () => {
    assert.deepEqual(validateVersionShape(version('2026-12-10', { extra: true })), []);
  });

  it('no valida los rangos de negocio: eso se hace al leer', () => {
    assert.deepEqual(validateVersionShape(version('2026-12-10', { goalMinutes: 0 })), []);
    assert.deepEqual(validateVersionShape(version('2026-12-10', { quota: 99 })), []);
  });
});

describe('validateSettingsVersions', () => {
  it('devuelve una lista vacía cuando todas las versiones son válidas', () => {
    assert.deepEqual(
      validateSettingsVersions([
        version('2026-01-01'),
        version('2026-12-10', { goalMinutes: 240, quota: 1, fixedDays: [5] }),
      ]),
      [],
    );
  });

  it('devuelve las versiones que incumplen rangos con su fecha', () => {
    const invalid = validateSettingsVersions([
      version('2026-01-01'),
      version('2026-12-10', { goalMinutes: 0 }),
      version('2026-12-11', { quota: 1, fixedDays: [0, 1] }),
    ]);

    assert.equal(invalid.length, 2);
    assert.equal(invalid[0].effectiveDate, '2026-12-10');
    assert.equal(invalid[0].errors[0].field, 'goalMinutes');
    assert.equal(invalid[1].effectiveDate, '2026-12-11');
    assert.equal(invalid[1].errors[0].field, 'fixedDays');
  });

  it('detecta también las versiones con estructura corrupta', () => {
    const invalid = validateSettingsVersions([{ effectiveDate: '2026-12-10' }]);
    assert.equal(invalid.length, 1);
    assert.ok(invalid[0].errors.length > 0);
  });

  it('considera inválido el archivo que no es un array', () => {
    assert.equal(validateSettingsVersions(null).length, 1);
    assert.equal(validateSettingsVersions({}).length, 1);
  });
});

describe('configForDate', () => {
  const versions = [
    version('2026-01-01', { goalMinutes: 120 }),
    version('2026-06-01', { goalMinutes: 180, quota: 2, fixedDays: [5] }),
    version('2026-12-10', { goalMinutes: 240, quota: 3, fixedDays: [5, 6] }),
  ];

  it('usa la configuración por defecto antes de la primera versión', () => {
    assert.deepEqual(configForDate(versions, '2025-12-31'), DEFAULT_SETTINGS);
    assert.deepEqual(configForDate([], '2026-12-10'), DEFAULT_SETTINGS);
  });

  it('aplica la última versión cuya vigencia no supera la fecha', () => {
    assert.equal(configForDate(versions, '2026-01-01').goalMinutes, 120);
    assert.equal(configForDate(versions, '2026-05-31').goalMinutes, 120);
    assert.equal(configForDate(versions, '2026-06-01').goalMinutes, 180);
    assert.equal(configForDate(versions, '2026-12-09').goalMinutes, 180);
    assert.equal(configForDate(versions, '2026-12-10').goalMinutes, 240);
    assert.equal(configForDate(versions, '2027-01-01').goalMinutes, 240);
  });

  it('con dos versiones en la misma fecha prevalece la última guardada', () => {
    const sameDate = [
      version('2026-12-10', { goalMinutes: 200 }),
      version('2026-12-10', { goalMinutes: 300 }),
    ];
    assert.equal(configForDate(sameDate, '2026-12-10').goalMinutes, 300);
  });

  it('devuelve copias para no compartir los días fijos', () => {
    const config = configForDate(versions, '2026-12-10');
    config.fixedDays.push(0);
    assert.deepEqual(versions[2].fixedDays, [5, 6]);
  });
});

describe('upsertVersion', () => {
  it('añade la versión ordenada por fecha', () => {
    const result = upsertVersion(
      [version('2026-01-01'), version('2026-12-10')],
      version('2026-06-01'),
    );

    assert.deepEqual(
      result.map((item) => item.effectiveDate),
      ['2026-01-01', '2026-06-01', '2026-12-10'],
    );
  });

  it('sustituye la versión de la misma fecha sin tocar las demás', () => {
    const result = upsertVersion(
      [version('2026-01-01'), version('2026-12-10', { goalMinutes: 200 }), version('2026-12-11')],
      version('2026-12-10', { goalMinutes: 300 }),
    );

    assert.equal(result.length, 3);
    assert.equal(result[1].goalMinutes, 300);
    assert.equal(result[0].goalMinutes, 180);
    assert.equal(result[2].effectiveDate, '2026-12-11');
  });

  it('no muta el array original', () => {
    const original = [version('2026-01-01')];
    upsertVersion(original, version('2026-12-10'));
    assert.equal(original.length, 1);
  });
});
