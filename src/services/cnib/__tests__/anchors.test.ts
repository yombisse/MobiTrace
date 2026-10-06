import { findLabelLine, extractValueByLabel, resetLabelExclusivity } from '../anchors';
import { OCRLine } from '../ocr';

describe('anchors', () => {
  beforeEach(() => {
    resetLabelExclusivity();
  });

  const lines: OCRLine[] = [
    { text: 'NOM', frame: { width: 50, height: 20, top: 0, left: 0 } },
    { text: 'DOE', frame: { width: 50, height: 20, top: 0, left: 60 } },
    { text: 'PRENOMS', frame: { width: 80, height: 20, top: 50, left: 0 } },
    { text: 'JOHN', frame: { width: 50, height: 20, top: 50, left: 90 } },
    { text: 'NE LE', frame: { width: 50, height: 20, top: 100, left: 0 } },
    { text: '15/03/1990', frame: { width: 80, height: 20, top: 125, left: 0 } },
  ];

  describe('findLabelLine', () => {
    it('should find a label line', () => {
      const result = findLabelLine(lines, 'NOM');
      expect(result).toBe(lines[0]);
    });

    it('should return null if label not found', () => {
      const result = findLabelLine(lines, 'UNKNOWN');
      expect(result).toBeNull();
    });
  });

  describe('extractValueByLabel', () => {
    it('should extract value using same line first', () => {
      const result = extractValueByLabel(lines, 'NOM');
      expect(result).toBe('DOE');
    });

    it('should fall back to line below', () => {
      const linesBelow: OCRLine[] = [
        { text: 'NE LE', frame: { width: 50, height: 20, top: 0, left: 0 } },
        { text: '15/03/1990', frame: { width: 80, height: 20, top: 25, left: 0 } },
      ];
      resetLabelExclusivity();
      const result = extractValueByLabel(linesBelow, 'NE LE');
      expect(result).toBe('15/03/1990');
    });

    it('should return null if label not found', () => {
      const result = extractValueByLabel(lines, 'UNKNOWN');
      expect(result).toBeNull();
    });
  });
});
