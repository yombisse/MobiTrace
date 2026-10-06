import { mergeExtractions } from '../merge';
import { CNIBExtractionResult } from '../types';

describe('merge', () => {
  const createResult = (overrides?: Partial<CNIBExtractionResult>): CNIBExtractionResult => ({
    typePiece: null,
    nom: { value: null, status: 'missing' },
    prenoms: { value: null, status: 'missing' },
    dateNaissance: { value: null, status: 'missing' },
    numeroPiece: { value: null, status: 'missing' },
    dateDelivrance: { value: null, status: 'missing' },
    dateExpiration: { value: null, status: 'missing' },
    ...overrides,
  });

  it('should prioritize ok over doubtful', () => {
    const a = createResult({
      nom: { value: 'DOE', status: 'ok' },
    });
    const b = createResult({
      nom: { value: 'SMITH', status: 'doubtful' },
    });

    const result = mergeExtractions(a, b);
    expect(result.nom.value).toBe('DOE');
    expect(result.nom.status).toBe('ok');
  });

  it('should prioritize derived over missing', () => {
    const a = createResult({
      dateExpiration: { value: '2030-01-09', status: 'derived' },
    });
    const b = createResult({
      dateExpiration: { value: null, status: 'missing' },
    });

    const result = mergeExtractions(a, b);
    expect(result.dateExpiration.value).toBe('2030-01-09');
    expect(result.dateExpiration.status).toBe('derived');
  });

  it('should prioritize doubtful over missing', () => {
    const a = createResult({
      numeroPiece: { value: 'B12345678', status: 'doubtful' },
    });
    const b = createResult({
      numeroPiece: { value: null, status: 'missing' },
    });

    const result = mergeExtractions(a, b);
    expect(result.numeroPiece.value).toBe('B12345678');
    expect(result.numeroPiece.status).toBe('doubtful');
  });

  it('should keep a when statuses are equal', () => {
    const a = createResult({
      nom: { value: 'DOE', status: 'ok' },
    });
    const b = createResult({
      nom: { value: 'SMITH', status: 'ok' },
    });

    const result = mergeExtractions(a, b);
    expect(result.nom.value).toBe('DOE');
  });

  it('should merge all fields correctly', () => {
    const a = createResult({
      typePiece: 'CNIB',
      nom: { value: 'DOE', status: 'ok' },
      prenoms: { value: 'JOHN', status: 'ok' },
      dateNaissance: { value: '1990-03-15', status: 'ok' },
    });
    const b = createResult({
      typePiece: null,
      nom: { value: null, status: 'missing' },
      prenoms: { value: null, status: 'missing' },
      dateNaissance: { value: null, status: 'missing' },
      numeroPiece: { value: 'B12345678', status: 'ok' },
      dateDelivrance: { value: '2020-01-10', status: 'ok' },
      dateExpiration: { value: '2030-01-09', status: 'ok' },
    });

    const result = mergeExtractions(a, b);
    expect(result.typePiece).toBe('CNIB');
    expect(result.nom.value).toBe('DOE');
    expect(result.prenoms.value).toBe('JOHN');
    expect(result.dateNaissance.value).toBe('1990-03-15');
    expect(result.numeroPiece.value).toBe('B12345678');
    expect(result.dateDelivrance.value).toBe('2020-01-10');
    expect(result.dateExpiration.value).toBe('2030-01-09');
  });
});
