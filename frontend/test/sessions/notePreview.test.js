import { describe, expect, it } from 'vitest';
import { buildNotePreview, normalizeNote } from '../../src/sessions/notePreview.js';

// Medida falsa y determinista: cada carácter ocupa 1 px.
const measure = (text) => text.length;

describe('normalizeNote', () => {
  it('une espacios, tabuladores y saltos de línea en un solo espacio', () => {
    expect(normalizeNote('  Hola \t mundo\n\nde   clases  ')).toBe('Hola mundo de clases');
  });

  it('devuelve vacío cuando no hay texto', () => {
    expect(normalizeNote('')).toBe('');
    expect(normalizeNote('   \t\n ')).toBe('');
    expect(normalizeNote(undefined)).toBe('');
    expect(normalizeNote(null)).toBe('');
  });
});

describe('buildNotePreview', () => {
  it('marca como vacía una nota sin contenido', () => {
    expect(buildNotePreview('  \n\t ', 100, measure)).toEqual({ status: 'empty', text: '' });
  });

  it('marca como completa la nota que cabe, incluso justo en el límite', () => {
    expect(buildNotePreview('Hola mundo', 10, measure)).toEqual({
      status: 'full',
      text: 'Hola mundo',
    });
  });

  it('corta en la última palabra completa que cabe', () => {
    expect(buildNotePreview('Hola mundo entero', 10, measure)).toEqual({
      status: 'truncated',
      text: 'Hola mundo',
    });
  });

  it('retrocede a la palabra anterior cuando el corte cae dentro de una palabra', () => {
    expect(buildNotePreview('Hola mundo entero', 8, measure)).toEqual({
      status: 'truncated',
      text: 'Hola',
    });
  });

  it('corta por carácter cuando no hay ninguna palabra completa', () => {
    expect(buildNotePreview('https://ejemplo.com/ruta/larga', 10, measure)).toEqual({
      status: 'truncated',
      text: 'https://ej',
    });
  });

  it('aplana los saltos de línea en la vista reducida', () => {
    expect(buildNotePreview('Primera línea\nSegunda línea', 12, measure)).toEqual({
      status: 'truncated',
      text: 'Primera',
    });
  });

  it('devuelve texto vacío cuando no hay ancho disponible', () => {
    expect(buildNotePreview('Hola mundo', 0, measure)).toEqual({
      status: 'truncated',
      text: '',
    });
  });

  it('nunca devuelve espacios al final del texto reducido', () => {
    const result = buildNotePreview('uno dos tres cuatro', 7, measure);

    expect(result.status).toBe('truncated');
    expect(result.text).toBe(result.text.trimEnd());
    expect(measure(result.text)).toBeLessThanOrEqual(7);
  });
});
