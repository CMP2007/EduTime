import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeStreak,
  evaluateDays,
  weekRestSummary,
} from '../index.js';

const version = (effectiveDate, overrides = {}) => ({
  effectiveDate,
  goalMinutes: 180,
  quota: 0,
  fixedDays: [],
  ...overrides,
});

const MONDAY = '2026-12-07';
const TUESDAY = '2026-12-08';
const WEDNESDAY = '2026-12-09';
const THURSDAY = '2026-12-10';
const FRIDAY = '2026-12-11';
const SATURDAY = '2026-12-12';
const SUNDAY = '2026-12-13';
const WEEK = [MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY];

const evaluateWeek = ({ minutes = {}, versions, today = THURSDAY, dates = WEEK }) =>
  evaluateDays({ dates, minutesByDate: new Map(Object.entries(minutes)), versions, today });

describe('evaluateDays · días libres', () => {
  it('marca un día fijo como libre aunque no tenga clases o alcance la meta', () => {
    const states = evaluateWeek({ versions: [version('2026-01-01', { quota: 1, fixedDays: [5] })] });
    const saturday = states.find((state) => state.date === SATURDAY);

    assert.equal(saturday.restDay, true);
    assert.equal(saturday.restKind, 'fixed');
    assert.equal(saturday.goalMet, false);

    const met = evaluateWeek({
      minutes: { [SATURDAY]: 200 },
      versions: [version('2026-01-01', { quota: 1, fixedDays: [5] })],
    }).find((state) => state.date === SATURDAY);

    assert.equal(met.goalMet, true);
    assert.equal(met.restDay, true);
    assert.equal(met.restKind, 'fixed');
  });

  it('consume los sueltos en orden entre días pasados no fijos por debajo de la meta', () => {
    const states = evaluateWeek({ versions: [version('2026-01-01', { quota: 2 })] });

    assert.equal(states.find((state) => state.date === MONDAY).restKind, 'loose');
    assert.equal(states.find((state) => state.date === TUESDAY).restKind, 'loose');
    assert.equal(states.find((state) => state.date === WEDNESDAY).restDay, false);
    assert.equal(states.find((state) => state.date === WEDNESDAY).restKind, null);
  });

  it('no consume cupo suelto cuando el día alcanza la meta', () => {
    const states = evaluateWeek({
      minutes: { [MONDAY]: 180 },
      versions: [version('2026-01-01', { quota: 1 })],
    });

    assert.equal(states.find((state) => state.date === MONDAY).restDay, false);
    assert.equal(states.find((state) => state.date === TUESDAY).restKind, 'loose');
    assert.equal(states.find((state) => state.date === WEDNESDAY).restDay, false);
  });

  it('no consume el suelto de hoy ni de los días futuros', () => {
    const states = evaluateWeek({ versions: [version('2026-01-01', { quota: 1 })] });

    assert.equal(states.find((state) => state.date === THURSDAY).restDay, false);
    assert.equal(states.find((state) => state.date === FRIDAY).restDay, false);
    assert.equal(states.find((state) => state.date === SUNDAY).restDay, false);
  });

  it('un día futuro que es fijo se indica como libre sin consumir sueltos', () => {
    const states = evaluateWeek({
      versions: [version('2026-01-01', { quota: 2, fixedDays: [5] })],
    });

    assert.equal(states.find((state) => state.date === SATURDAY).restKind, 'fixed');
    assert.equal(states.find((state) => state.date === SUNDAY).restDay, false);
  });

  it('sin cupo no hay días sueltos', () => {
    const states = evaluateWeek({ versions: [version('2026-01-01', { quota: 0 })] });
    assert.equal(states.every((state) => !state.restDay), true);
  });

  it('reinicia el cupo cada lunes y no lo acumula', () => {
    const states = evaluateDays({
      dates: ['2026-11-30', '2026-12-07', '2026-12-14'],
      minutesByDate: new Map(),
      versions: [version('2026-01-01', { quota: 1 })],
      today: '2026-12-15',
    });

    assert.equal(states.find((state) => state.date === '2026-11-30').restKind, 'loose');
    assert.equal(states.find((state) => state.date === '2026-12-07').restKind, 'loose');
    assert.equal(states.find((state) => state.date === '2026-12-14').restKind, 'loose');
  });

  it('evalúa los días previos de la semana aunque no se pidan, para consumir bien el cupo', () => {
    const states = evaluateDays({
      dates: [WEDNESDAY, THURSDAY],
      minutesByDate: new Map(),
      versions: [version('2026-01-01', { quota: 2 })],
      today: THURSDAY,
    });

    assert.deepEqual(
      states.map((state) => [state.date, state.restKind]),
      [[WEDNESDAY, null], [THURSDAY, null]],
    );
  });

  it('aplica la configuración vigente en cada fecha', () => {
    const states = evaluateDays({
      dates: [MONDAY, TUESDAY, WEDNESDAY],
      minutesByDate: new Map(),
      versions: [
        version('2026-01-01', { goalMinutes: 120 }),
        version(TUESDAY, { goalMinutes: 240 }),
      ],
      today: THURSDAY,
    });

    assert.equal(states.find((state) => state.date === MONDAY).goalMinutes, 120);
    assert.equal(states.find((state) => state.date === TUESDAY).goalMinutes, 240);
    assert.equal(states.find((state) => state.date === WEDNESDAY).goalMinutes, 240);
  });

  it('un cambio a mitad de semana conserva lo ya perdonado y descuenta lo consumido', () => {
    const states = evaluateDays({
      dates: WEEK,
      minutesByDate: new Map(),
      versions: [
        version('2026-01-01', { quota: 1 }),
        version(THURSDAY, { quota: 2, fixedDays: [5] }),
      ],
      today: THURSDAY,
    });

    assert.equal(states.find((state) => state.date === MONDAY).restKind, 'loose');
    assert.equal(states.find((state) => state.date === TUESDAY).restDay, false);
    assert.equal(states.find((state) => state.date === WEDNESDAY).restDay, false);
    assert.equal(states.find((state) => state.date === THURSDAY).restDay, false);
    assert.equal(states.find((state) => state.date === SATURDAY).restKind, 'fixed');
  });

  it('los días ya perdonados no se revocan aunque el cupo nuevo sea menor', () => {
    const states = evaluateDays({
      dates: [MONDAY, TUESDAY, WEDNESDAY],
      minutesByDate: new Map(),
      versions: [
        version('2026-01-01', { quota: 2 }),
        version(WEDNESDAY, { quota: 0 }),
      ],
      today: THURSDAY,
    });

    assert.equal(states.find((state) => state.date === MONDAY).restKind, 'loose');
    assert.equal(states.find((state) => state.date === TUESDAY).restKind, 'loose');
    assert.equal(states.find((state) => state.date === WEDNESDAY).restDay, false);
  });

  it('un cambio que solo modifica la meta no altera el cupo ni lo consumido', () => {
    const states = evaluateDays({
      dates: [MONDAY, TUESDAY, WEDNESDAY],
      minutesByDate: new Map([[MONDAY, 100], [TUESDAY, 100]]),
      versions: [
        version('2026-01-01', { goalMinutes: 180, quota: 2 }),
        version(TUESDAY, { goalMinutes: 60, quota: 2 }),
      ],
      today: THURSDAY,
    });

    assert.equal(states.find((state) => state.date === MONDAY).restKind, 'loose');
    assert.equal(states.find((state) => state.date === TUESDAY).goalMinutes, 60);
    assert.equal(states.find((state) => state.date === TUESDAY).goalMet, true);
    assert.equal(states.find((state) => state.date === TUESDAY).restDay, false);
    assert.equal(states.find((state) => state.date === WEDNESDAY).restKind, 'loose');
  });
});

describe('weekRestSummary', () => {
  it('resume el cupo total, los fijos y los sueltos disponibles', () => {
    const versions = [version('2026-01-01', { quota: 3, fixedDays: [5] })];
    const days = evaluateWeek({ versions });

    assert.deepEqual(weekRestSummary({ versions, today: THURSDAY, days }), {
      quota: 3,
      fixedDays: [5],
      looseTotal: 2,
      looseAvailable: 0,
    });
  });

  it('mantiene la tarjeta visible con 0 disponibles', () => {
    const versions = [version('2026-01-01', { quota: 2, fixedDays: [5, 6] })];
    const days = evaluateWeek({ versions });
    const summary = weekRestSummary({ versions, today: THURSDAY, days });

    assert.equal(summary.looseTotal, 0);
    assert.equal(summary.looseAvailable, 0);
  });

  it('descuenta lo consumido del cupo nuevo sin bajar de 0', () => {
    const versions = [
      version('2026-01-01', { quota: 2 }),
      version(THURSDAY, { quota: 1, fixedDays: [5] }),
    ];
    const days = evaluateWeek({ versions, today: THURSDAY });

    const summary = weekRestSummary({ versions, today: THURSDAY, days });
    assert.equal(summary.looseTotal, 0);
    assert.equal(summary.looseAvailable, 0);
  });

  it('usa solo los días de la semana en curso', () => {
    const versions = [version('2026-01-01', { quota: 1 })];
    const days = evaluateDays({
      dates: ['2026-12-06', ...WEEK],
      minutesByDate: new Map(),
      versions,
      today: THURSDAY,
    });

    const summary = weekRestSummary({ versions, today: THURSDAY, days });
    assert.equal(summary.looseAvailable, 0);
  });
});

describe('computeStreak', () => {
  const day = (date, goalMet, restDay = false) => ({
    date,
    minutes: goalMet ? 180 : 0,
    goalMinutes: 180,
    goalMet,
    restDay,
    restKind: restDay ? 'fixed' : null,
  });

  it('devuelve 0 sin días evaluados', () => {
    assert.deepEqual(computeStreak([], THURSDAY), { current: 0, best: 0 });
  });

  it('salta los días libres no cumplidos sin contarlos', () => {
    const days = [
      day(MONDAY, true),
      day(TUESDAY, false, true),
      day(WEDNESDAY, true),
      day(THURSDAY, true),
    ];

    assert.deepEqual(computeStreak(days, THURSDAY), { current: 3, best: 3 });
  });

  it('rompe la racha con un día no libre por debajo de la meta', () => {
    const days = [
      day(MONDAY, true),
      day(TUESDAY, false),
      day(WEDNESDAY, true),
      day(THURSDAY, true),
    ];

    assert.deepEqual(computeStreak(days, THURSDAY), { current: 2, best: 2 });
  });

  it('mantiene viva la racha si hoy aún no se ha alcanzado la meta', () => {
    const days = [day(MONDAY, true), day(TUESDAY, false, true), day(WEDNESDAY, true), day(THURSDAY, false)];

    assert.deepEqual(computeStreak(days, THURSDAY), { current: 2, best: 2 });
  });

  it('cuenta la racha de hoy si ya alcanzó la meta o si es libre con meta', () => {
    assert.deepEqual(
      computeStreak([day(WEDNESDAY, true), day(THURSDAY, true)], THURSDAY),
      { current: 2, best: 2 },
    );
    assert.deepEqual(
      computeStreak([day(WEDNESDAY, true), day(THURSDAY, true, true)], THURSDAY),
      { current: 2, best: 2 },
    );
  });

  it('la mejor racha es el máximo histórico aunque la actual sea menor', () => {
    const days = [
      day('2026-11-30', true),
      day('2026-12-01', true),
      day('2026-12-02', true),
      day('2026-12-03', true),
      day('2026-12-04', false),
      day('2026-12-05', true),
      day('2026-12-06', false, true),
      day('2026-12-07', true),
      day('2026-12-08', false, true),
      day('2026-12-09', true),
      day('2026-12-10', false),
    ];

    assert.deepEqual(computeStreak(days, THURSDAY), { current: 3, best: 4 });
  });

  it('ignora los días posteriores a hoy', () => {
    const days = [day(THURSDAY, true), day(FRIDAY, true), day(SATURDAY, true)];

    assert.deepEqual(computeStreak(days, THURSDAY), { current: 1, best: 1 });
  });
});
