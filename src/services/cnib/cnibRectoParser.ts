import { cleanDate, cleanName, cleanNumero } from './cleaners';
import { OCRLine } from './ocr';

export interface CnibRectoFields {
  nom: string | null;
  prenoms: string | null;
  dateNaissance: string | null;
  sexe: string | null;
  taille: string | null;
  dateDelivrance: string | null;
  dateExpiration: string | null;
  numeroPiece: string | null;
}

type FieldKey = keyof CnibRectoFields;

const LABELS: Array<{ key: FieldKey; pattern: RegExp }> = [
  { key: 'nom', pattern: /\bN[O0]M\b/i },
  { key: 'prenoms', pattern: /\bPR[EÉ3]N[O0]MS?\b/i },
  { key: 'dateNaissance', pattern: /\bN[ÉE3]E?\s*(?:\([ÉE3F]?\))?\s*LE\b/i },
  { key: 'sexe', pattern: /\bS[E3]XE\b/i },
  { key: 'taille', pattern: /\bTA[I1]LLE\b/i },
  { key: 'dateDelivrance', pattern: /\bD[EÉ3]L[I1]VR[EÉ3]E?\s+LE\b/i },
  { key: 'dateExpiration', pattern: /\bEXP[I1]RE?\s+LE\b/i },
];

const EMPTY_FIELDS: CnibRectoFields = {
  nom: null,
  prenoms: null,
  dateNaissance: null,
  sexe: null,
  taille: null,
  dateDelivrance: null,
  dateExpiration: null,
  numeroPiece: null,
};

function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function findLabel(text: string): { key: FieldKey; end: number } | null {
  const normalized = stripAccents(text);
  for (const label of LABELS) {
    const match = label.pattern.exec(normalized);
    if (match) return { key: label.key, end: match.index + match[0].length };
  }
  return null;
}

function parseField(key: FieldKey, text: string): string | null {
  const value = text.trim().replace(/^[:\s-]+/, '').replace(/\s+/g, ' ');
  if (!value) return null;

  if (key === 'dateNaissance' || key === 'dateDelivrance' || key === 'dateExpiration') {
    return cleanDate(value);
  }
  if (key === 'sexe') return /^[MF]$/i.test(value) ? value.toUpperCase() : null;
  if (key === 'taille') {
    const normalized = value.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
    const centimeters = normalized.match(/^(\d{2,3})\s*cm\b/i);
    if (centimeters) return `${Number(centimeters[1])} cm`;
    const meters = normalized.match(/^(\d)[,.](\d{2})\s*m\b/i);
    return meters ? `${meters[1]},${meters[2]} m` : null;
  }
  if (key === 'nom' || key === 'prenoms') {
    const nextLabelIndex = LABELS
      .map((label) => label.pattern.exec(value)?.index ?? -1)
      .filter((index) => index > 0)
      .sort((a, b) => a - b)[0];
    return cleanName(nextLabelIndex === undefined ? value : value.slice(0, nextLabelIndex));
  }
  return null;
}

function valueToRight(lines: OCRLine[], labelIndex: number, labelTextEnd: number, key: FieldKey): string | null {
  const labelLine = lines[labelIndex];
  const sameLineValue = parseField(key, labelLine.text.slice(labelTextEnd));
  if (sameLineValue) return sameLineValue;
  if (!labelLine.frame) return null;

  const labelFrame = labelLine.frame;
  const candidates = lines
    .map((line, index) => ({ line, index }))
    .filter(({ line, index }) => {
      if (index === labelIndex || !line.frame || line.frame.left <= labelFrame.left) return false;
      if (findLabel(line.text)) return false;
      const verticalOverlap = Math.max(
        0,
        Math.min(labelFrame.top + labelFrame.height, line.frame.top + line.frame.height) -
        Math.max(labelFrame.top, line.frame.top),
      );
      return verticalOverlap >= Math.min(labelFrame.height, line.frame.height) * 0.4;
    })
    .sort((a, b) => a.line.frame!.left - b.line.frame!.left);

  for (const candidate of candidates) {
    const value = parseField(key, candidate.line.text);
    if (value) return value;
  }
  return null;
}

function extractCardNumber(lines: OCRLine[]): string | null {
  for (const line of lines) {
    if (line.text.includes('<')) continue;
    const match = /(?:^|[^A-Z0-9])([B8])[\s-]*([0-9OQDIL|SB](?:[\s-]*[0-9OQDIL|SB]){7})(?![A-Z0-9])/i.exec(line.text);
    if (!match) continue;

    const digits = match[2]
      .replace(/[\s-]/g, '')
      .toUpperCase()
      .replace(/[OQD]/g, '0')
      .replace(/[IL|]/g, '1')
      .replace(/S/g, '5')
      .replace(/B/g, '8');
    const candidate = `B${digits}`;
    if (/^B\d{8}$/.test(candidate)) return cleanNumero(candidate);
  }
  return null;
}

export function parseCnibRecto(lines: OCRLine[]): CnibRectoFields {
  const result = { ...EMPTY_FIELDS };
  lines.forEach((line, index) => {
    const label = findLabel(line.text);
    if (!label || result[label.key]) return;
    result[label.key] = valueToRight(lines, index, label.end, label.key);
  });
  result.numeroPiece = extractCardNumber(lines);
  return result;
}
