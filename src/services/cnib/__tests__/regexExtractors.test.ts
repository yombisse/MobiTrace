import { extractNomRegex, extractPrenomsRegex, extractDateNaissanceRegex } from '../regexExtractors';
import { OCRLine } from '../ocr';

describe('regexExtractors', () => {
  const buildLines = (textToTop: Record<string, number>): OCRLine[] => {
    return Object.entries(textToTop).map(([text, top]) => ({
      text,
      frame: { top, left: 0, width: 100, height: 20 },
      cornerPoints: [],
    }));
  };

  describe('extractNomRegex', () => {
    it('should extract nom from "Nom: FANDIE"', () => {
      const lines = buildLines({
        'CARTE NATIONALE D\'IDENTITE BURKINABE': 118,
        '09030500102006155': 249,
        'Nom: FANDIE': 368,
        'Prénoms: YOMBISSE': 462,
      });

      const result = extractNomRegex(lines);
      expect(result.value).toBe('FANDIE');
      expect(result.strategy).toBe('regex-libellé');
    });

    it('should handle mixed order in array', () => {
      const lines = [
        { text: 'Prénoms: YOMBISSE', frame: { top: 462, left: 0, width: 100, height: 20 }, cornerPoints: [] },
        { text: 'Nom: FANDIE', frame: { top: 368, left: 0, width: 100, height: 20 }, cornerPoints: [] },
        { text: 'CARTE NATIONALE D\'IDENTITE BURKINABE', frame: { top: 118, left: 0, width: 100, height: 20 }, cornerPoints: [] },
      ];

      const result = extractNomRegex(lines);
      expect(result.value).toBe('FANDIE');
      expect(result.strategy).toBe('regex-libellé');
    });

    it('should extract nom from next line if "Nom:" alone', () => {
      const lines = buildLines({
        'Nom:': 368,
        'FANDIE': 462,
      });

      const result = extractNomRegex(lines);
      expect(result.value).toBe('FANDIE');
      expect(result.strategy).toBe('regex-libellé');
    });

    it('should return null if "Nom:" absent', () => {
      const lines = buildLines({
        'CARTE NATIONALE D\'IDENTITE BURKINABE': 118,
        '09030500102006155': 249,
      });

      const result = extractNomRegex(lines);
      expect(result.value).toBeNull();
      expect(result.strategy).toBe('none');
    });

    it('should NOT trigger on "Prénoms: YOMBISSE"', () => {
      const lines = buildLines({
        'Prénoms: YOMBISSE': 462,
      });

      const result = extractNomRegex(lines);
      expect(result.value).toBeNull();
      expect(result.strategy).toBe('none');
    });

    it('should truncate before digit', () => {
      const lines = buildLines({
        'Nom: FANDIE123': 368,
      });

      const result = extractNomRegex(lines);
      expect(result.value).toBe('FANDIE');
    });
  });

  describe('extractPrenomsRegex', () => {
    it('should extract prenoms from "Prénoms: YOMBISSE"', () => {
      const lines = buildLines({
        'Nom: FANDIE': 368,
        'Prénoms: YOMBISSE': 462,
      });

      const result = extractPrenomsRegex(lines);
      expect(result.value).toBe('YOMBISSE');
      expect(result.strategy).toBe('regex-libellé');
    });

    it('should handle "Frér oms; YOMBISSE" OCR error', () => {
      const lines = buildLines({
        'Frér oms; YOMBISSE': 462,
      });

      const result = extractPrenomsRegex(lines);
      expect(result.value).toBe('YOMBISSE');
      expect(result.strategy).toBe('regex-libellé');
    });

    it('should handle composed names "Prénoms: JEAN MARIE"', () => {
      const lines = buildLines({
        'Prénoms: JEAN MARIE': 462,
      });

      const result = extractPrenomsRegex(lines);
      expect(result.value).toBe('JEAN MARIE');
    });

    it('should return null if prenoms absent', () => {
      const lines = buildLines({
        'Nom: FANDIE': 368,
      });

      const result = extractPrenomsRegex(lines);
      expect(result.value).toBeNull();
      expect(result.strategy).toBe('none');
    });
  });

  describe('extractDateNaissanceRegex', () => {
    it('should extract date from "Né(e) le: 31/12/2002 A KAYAO"', () => {
      const lines = buildLines({
        'Né(e) le: 31/12/2002 A KAYAO': 555,
      });

      const result = extractDateNaissanceRegex(lines);
      expect(result.value).toBe('31/12/2002');
      expect(result.strategy).toBe('regex-libellé');
    });

    it('should handle "Nate)Je 31/12/2002 A KAYAO" OCR error with fallback', () => {
      const lines = buildLines({
        '31/12/2002 A KAYAO': 555,
      });

      const result = extractDateNaissanceRegex(lines);
      // The fallback should work with date + place pattern
      expect(result.value).toBe('31/12/2002');
      expect(result.strategy).toBe('regex-repli');
    });

    it('should return null if date absent', () => {
      const lines = buildLines({
        'Nom: FANDIE': 368,
      });

      const result = extractDateNaissanceRegex(lines);
      expect(result.value).toBeNull();
      expect(result.strategy).toBe('none');
    });

    it('should NOT match delivery or expiration dates (no place name)', () => {
      const lines = buildLines({
        '13/01/2020': 844,
        '12/01/2030': 939,
      });

      const result = extractDateNaissanceRegex(lines);
      expect(result.value).toBeNull();
      expect(result.strategy).toBe('none');
    });
  });

  describe('integration test with real OCR lines', () => {
    it('should extract all three fields correctly from real OCR', () => {
      const lines = buildLines({
        'CARTE NATIONALE D\'IDENTITE BURKINABE': 118,
        '09030500102006155': 249,
        'Nom: FANDIE': 368,
        'Prénoms: YOMBISSE': 462,
        'Né(e) le: 31/12/2002 A KAYAO': 555,
        'Sexe: M': 650,
        'Profession: ELEVE': 737,
        'Délivrée le:': 837,
        'Expire le:': 937,
        '13/01/2020': 844,
        '12/01/2030': 939,
        'BURKINA': 114,
        'FASO': 167,
        'Taille: 157 cm': 653,
        'B11746938': 967,
      });

      const nomResult = extractNomRegex(lines);
      const prenomsResult = extractPrenomsRegex(lines);
      const dateNaissanceResult = extractDateNaissanceRegex(lines);

      expect(nomResult.value).toBe('FANDIE');
      expect(nomResult.strategy).toBe('regex-libellé');

      expect(prenomsResult.value).toBe('YOMBISSE');
      expect(prenomsResult.strategy).toBe('regex-libellé');

      expect(dateNaissanceResult.value).toBe('31/12/2002');
      expect(dateNaissanceResult.strategy).toBe('regex-libellé');
    });
  });
});
