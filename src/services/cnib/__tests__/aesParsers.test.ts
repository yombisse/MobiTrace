import { findAesNumeroCandidates } from '../cleaners';
import { parseAesRecto } from '../aesRectoParser';
import { OCRLine } from '../ocr';
import { AES_RECTO_SYNTHETIC_SCANS, AES_RECTO_VARIANTS } from '../testFixtures/aesRectoOcr.synthetic';

const line = (text: string, left = 0, top = 10): OCRLine => ({ text, frame: { left, top, width: 120, height: 20 } });

describe('AES verso number candidates', () => {
  it('selects full 9-digit candidate before a competing 8-digit candidate', () => {
    const candidates = findAesNumeroCandidates([line('B12345678', 20), line('B123456789', 100)]);
    expect(candidates.map((candidate) => candidate.value)).toEqual(['B123456789', 'B12345678']);
    expect(candidates[0].confidence).toBe('high');
  });
  it('keeps full digit runs through spaces and OCR confusions', () => {
    expect(findAesNumeroCandidates([line('Réf. B12 3456789')])[0].value).toBe('B123456789');
    expect(findAesNumeroCandidates([line('B12O456789')])[0].value).toBe('B120456789');
  });
  it('rejects partial matches, machine text, and unrelated text', () => {
    expect(findAesNumeroCandidates([line('XB123456789'), line('I<B123456789<<<<'), line('parasite')])).toEqual([]);
    expect(findAesNumeroCandidates([line('B1234567890')])[0]).toMatchObject({ value: 'B1234567890', confidence: 'low', digitCount: 10 });
  });
  it('ranks same-length candidates by frame position', () => {
    expect(findAesNumeroCandidates([line('B222222222', 300), line('B111111111', 20)])[0].value).toBe('B111111111');
  });
});

describe('AES recto parser', () => {
  it('associates separated values by coordinates and keeps same-line dates', () => {
    const result = parseAesRecto([
      line('Expire le: 03/04/2035', 40, 100), line('Sexe:', 40, 50), line('M', 180, 50),
      line('NOM:', 40, 10), line('DUPONT', 180, 10), line('Taille:', 40, 75), line('1,78 m', 180, 75),
      line('Délivrée le: 03/04/2025', 40, 125), line('Prénoms:', 40, 30), line('Né(e) le:', 40, 40),
    ]);
    expect(result).toMatchObject({ nom: 'DUPONT', sexe: 'M', taille: '1,78 m', dateDelivrance: '2025-04-03', dateExpiration: '2035-04-03', prenoms: null, dateNaissance: null });
  });
  it('does not borrow another field value when a value is missing', () => {
    const result = parseAesRecto([line('NOM:', 10, 10), line('SEXE:', 10, 40), line('F', 100, 40)]);
    expect(result.nom).toBeNull();
    expect(result.sexe).toBe('F');
  });
  it('handles attached labels, OCR noise, invalid dates and shuffled lines', () => {
    const result = parseAesRecto([line('Expire le: 31/02/2035'), line('N0M: KONE'), line('Délivrée le: 03/04/2025')]);
    expect(result.nom).toBe('KONE');
    expect(result.dateDelivrance).toBe('2025-04-03');
    expect(result.dateExpiration).toBeNull();
  });
  it('does not use numeric card IDs or isolated A as field values', () => {
    const result = parseAesRecto([line('1234567890123456'), line('Né(e) le:'), line('A')]);
    expect(result.dateNaissance).toBeNull();
    expect(result.nom).toBeNull();
  });

  it('parses fictional values added to both recorded scan layouts', () => {
    expect(parseAesRecto(AES_RECTO_SYNTHETIC_SCANS[0].lines)).toMatchObject({ prenoms: 'ALI', dateNaissance: '2002-12-31' });
    expect(parseAesRecto(AES_RECTO_SYNTHETIC_SCANS[1].lines)).toMatchObject({ prenoms: 'AMINATA OUMAR', dateNaissance: '1998-06-15' });
  });

  it('does not attach a lower field label to an absent value and is independent of line order', () => {
    const noValue = parseAesRecto(AES_RECTO_VARIANTS.missingGivenName);
    expect(noValue.prenoms).toBeNull();
    expect(noValue.dateNaissance).toBeNull();
    expect(parseAesRecto(AES_RECTO_VARIANTS.shuffled)).toMatchObject({ prenoms: 'AMINATA OUMAR', dateNaissance: '1998-06-15' });
  });

  it('handles attached noisy labels, O/0 confusion, composed given names and surname particles', () => {
    expect(parseAesRecto(AES_RECTO_VARIANTS.attachedLabels)).toMatchObject({ nom: 'TRAORE', prenoms: 'ALI OUMAR', dateNaissance: '2002-12-31' });
    expect(parseAesRecto(AES_RECTO_VARIANTS.dateWithI1Confusion).dateNaissance).toBe('1998-06-15');
    expect(parseAesRecto(AES_RECTO_VARIANTS.compoundNameWithParticle).nom).toBe('DE LA TOUR');
  });
});
