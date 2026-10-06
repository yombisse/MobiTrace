import { validateDateRules, validateNumero, applyRules } from '../rules';
import { ExtractedField } from '../types';

describe('rules', () => {
  describe('validateDateRules', () => {
    it('should accept valid date sequence', () => {
      const dateNaissance: ExtractedField = { value: '1990-03-15', status: 'ok' };
      const dateDelivrance: ExtractedField = { value: '2020-01-10', status: 'ok' };
      const dateExpiration: ExtractedField = { value: '2030-01-09', status: 'ok' };

      validateDateRules(dateNaissance, dateDelivrance, dateExpiration);

      // The expiration matches the expected validity (10 years - 1 day)
      expect(dateExpiration.status).toBe('ok');
    });

    it('should mark delivery as doubtful if birth > delivery', () => {
      const dateNaissance: ExtractedField = { value: '2020-01-01', status: 'ok' };
      const dateDelivrance: ExtractedField = { value: '2010-01-01', status: 'ok' };
      const dateExpiration: ExtractedField = { value: '2020-01-01', status: 'ok' };

      validateDateRules(dateNaissance, dateDelivrance, dateExpiration);

      expect(dateDelivrance.status).toBe('doubtful');
    });

    it('should mark delivery as doubtful if delivery > today', () => {
      const dateNaissance: ExtractedField = { value: '1990-03-15', status: 'ok' };
      const dateDelivrance: ExtractedField = { value: '2050-01-10', status: 'ok' };
      const dateExpiration: ExtractedField = { value: '2060-01-09', status: 'ok' };

      validateDateRules(dateNaissance, dateDelivrance, dateExpiration);

      expect(dateDelivrance.status).toBe('doubtful');
    });

    it('should mark expiration as doubtful if expiration <= delivery', () => {
      const dateNaissance: ExtractedField = { value: '1990-03-15', status: 'ok' };
      const dateDelivrance: ExtractedField = { value: '2020-01-10', status: 'ok' };
      const dateExpiration: ExtractedField = { value: '2020-01-09', status: 'ok' };

      validateDateRules(dateNaissance, dateDelivrance, dateExpiration);

      expect(dateExpiration.status).toBe('doubtful');
    });

    it('should mark both as doubtful if validity period is not 10 years - 1 day', () => {
      const dateNaissance: ExtractedField = { value: '1990-03-15', status: 'ok' };
      const dateDelivrance: ExtractedField = { value: '2020-01-10', status: 'ok' };
      const dateExpiration: ExtractedField = { value: '2030-01-10', status: 'ok' }; // Should be 2030-01-09

      validateDateRules(dateNaissance, dateDelivrance, dateExpiration);

      expect(dateDelivrance.status).toBe('doubtful');
      expect(dateExpiration.status).toBe('doubtful');
    });

    it('should derive expiration from delivery', () => {
      const dateNaissance: ExtractedField = { value: '1990-03-15', status: 'ok' };
      const dateDelivrance: ExtractedField = { value: '2020-01-10', status: 'ok' };
      const dateExpiration: ExtractedField = { value: null, status: 'missing' };

      validateDateRules(dateNaissance, dateDelivrance, dateExpiration);

      // Expected: 2020-01-10 + 10 years - 1 day = 2030-01-09
      expect(dateExpiration.value).toBe('2030-01-09');
      expect(dateExpiration.status).toBe('derived');
    });

    it('should derive delivery from expiration', () => {
      const dateNaissance: ExtractedField = { value: '1990-03-15', status: 'ok' };
      const dateDelivrance: ExtractedField = { value: null, status: 'missing' };
      const dateExpiration: ExtractedField = { value: '2030-01-09', status: 'ok' };

      validateDateRules(dateNaissance, dateDelivrance, dateExpiration);

      // Expected: 2030-01-09 - 10 years + 1 day = 2020-01-10
      expect(dateDelivrance.value).toBe('2020-01-10');
      expect(dateDelivrance.status).toBe('derived');
    });
  });

  describe('validateNumero', () => {
    it('should accept valid Bxxxxxxxx format', () => {
      const numero: ExtractedField = { value: 'B12345678', status: 'ok' };
      validateNumero(numero, /^B\d{8}$/);
      expect(numero.status).toBe('ok');
    });

    it('should mark as doubtful if format is invalid', () => {
      const numero: ExtractedField = { value: 'INVALID', status: 'ok' };
      validateNumero(numero, /^B\d{8}$/);
      expect(numero.status).toBe('doubtful');
    });

    it('should handle null value', () => {
      const numero: ExtractedField = { value: null, status: 'missing' };
      validateNumero(numero, /^B\d{8}$/);
      expect(numero.status).toBe('missing');
    });
  });

  describe('applyRules', () => {
    it('should apply all validation rules', () => {
      const result = {
        dateNaissance: { value: '1990-03-15', status: 'ok' as const },
        dateDelivrance: { value: '2020-01-10', status: 'ok' as const },
        dateExpiration: { value: null, status: 'missing' as const },
        numeroPiece: { value: 'B12345678', status: 'ok' as const },
      };

      applyRules(result);

      expect(result.dateExpiration.value).toBe('2030-01-09');
      expect(result.dateExpiration.status).toBe('derived');
    });
  });
});
