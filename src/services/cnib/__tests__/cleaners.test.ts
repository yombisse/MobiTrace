import { cleanName, cleanDate, cleanNumero, findNumeroCandidates } from '../cleaners';

describe('cleaners', () => {
  describe('cleanName', () => {
    it('should clean a name with digits', () => {
      expect(cleanName('J0HN D03')).toBe('JHN D');
    });

    it('should keep apostrophes and hyphens', () => {
      expect(cleanName("D'ALBERT KOUAME-KONE")).toBe("D'ALBERT KOUAME-KONE");
    });

    it('should handle null input', () => {
      expect(cleanName(null)).toBeNull();
    });

    it('should normalize spaces', () => {
      expect(cleanName('JOHN  DOE')).toBe('JOHN DOE');
    });

    it('should convert to uppercase', () => {
      expect(cleanName('john doe')).toBe('JOHN DOE');
    });

    it('should remove accents', () => {
      expect(cleanName('HÉLÈNE')).toBe('HELENE');
    });
  });

  describe('cleanDate', () => {
    it('should extract date with slash separator', () => {
      expect(cleanDate('Né le 15/03/1990 à Ouagadougou')).toBe('1990-03-15');
    });

    it('should extract date with dot separator', () => {
      expect(cleanDate('15.03.1990')).toBe('1990-03-15');
    });

    it('should extract date with dash separator', () => {
      expect(cleanDate('15-03-1990')).toBe('1990-03-15');
    });

    it('should apply O→0 confusion', () => {
      expect(cleanDate('15/03/2O19')).toBe('2019-03-15');
    });

    it('should apply I/l→1 confusion', () => {
      expect(cleanDate('11/03/2019')).toBe('2019-03-11');
    });

    it('should apply S→5 confusion', () => {
      expect(cleanDate('15/05/2019')).toBe('2019-05-15');
    });

    it('should apply B→8 confusion', () => {
      expect(cleanDate('15/03/2018')).toBe('2018-03-15');
    });

    it('should reject invalid date', () => {
      expect(cleanDate('32/13/2020')).toBeNull();
    });

    it('should handle null input', () => {
      expect(cleanDate(null)).toBeNull();
    });

    it('should ignore text without date pattern', () => {
      expect(cleanDate('No date here')).toBeNull();
    });
  });

  describe('cleanNumero', () => {
    it('should convert to uppercase and remove spaces', () => {
      expect(cleanNumero('b 1 2 3 4 5 6 7 8')).toBe('B12345678');
    });

    it('should ignore 16-digit NIP', () => {
      expect(cleanNumero('1234567890123456')).toBeNull();
    });

    it('should keep alphanumeric characters', () => {
      expect(cleanNumero('B12345678')).toBe('B12345678');
    });

    it('should handle null input', () => {
      expect(cleanNumero(null)).toBeNull();
    });
  });

  describe('findNumeroCandidates', () => {
    it('should find Bxxxxxxxx patterns', () => {
      expect(findNumeroCandidates('B12345678 B87654321')).toEqual(['B12345678', 'B87654321']);
    });

    it('should be case insensitive', () => {
      expect(findNumeroCandidates('b12345678')).toEqual(['B12345678']);
    });

    it('should return empty array if no matches', () => {
      expect(findNumeroCandidates('No numbers here')).toEqual([]);
    });
  });
});
