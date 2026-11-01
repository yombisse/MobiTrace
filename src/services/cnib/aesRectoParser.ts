import { OCRLine } from './ocr';
import { cleanName } from './cleaners';

export interface AesRectoFields {
  nom: string | null;
  prenoms: string | null;
  dateNaissance: string | null;
  sexe: string | null;
  taille: string | null;
  dateDelivrance: string | null;
  dateExpiration: string | null;
}

type Key = keyof AesRectoFields;
const LABELS: Array<{ key: Key; re: RegExp }> = [
  { key: 'nom', re: /\bNOM\b/i },
  { key: 'prenoms', re: /\bPR[EÉ]R?N?OMS?\b/i },
  { key: 'dateNaissance', re: /\bNE(?:\([EF]?\)|[FJ]E?)?[)]?\s*LE\b/i },
  { key: 'sexe', re: /\bSEXE\b/i },
  { key: 'taille', re: /\bTAILLE\b/i },
  { key: 'dateDelivrance', re: /\bDELIVREE?\s+LE\b/i },
  { key: 'dateExpiration', re: /\bEXPIRE\s+LE\b/i },
];

function normalizedLabel(text: string): { key: Key; end: number } | null {
  const labelText = text.replace(/0/g, 'O').replace(/1/g, 'I');
  for (const label of LABELS) {
    const match = label.re.exec(labelText.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
    if (match) return { key: label.key, end: match.index + match[0].length };
  }
  return null;
}
const stripAccents = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function validDate(text: string, isBirthDate = false): string | null {
  const normalized = text.replace(/[Oo]/g, '0').replace(/[Il]/g, '1');
  const m = normalized.match(/(?:^|\D)(\d{2})\/(\d{2})\/(\d{4})(?:\D|$)/);
  if (!m) return null;
  const [, d, mo, y] = m;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (date.getUTCFullYear() !== Number(y) || date.getUTCMonth() !== Number(mo) - 1 || date.getUTCDate() !== Number(d)) return null;
  const now = new Date();
  if (isBirthDate && (date.getUTCFullYear() < now.getUTCFullYear() - 120 || date.getTime() > now.getTime())) return null;
  return `${y}-${mo}-${d}`;
}

function valueFor(key: Key, text: string): string | null {
  const value = text.trim().replace(/^[:\s]+/, '').replace(/\s+/g, ' ');
  if (!value || normalizedLabel(value)) return null;
  if (key === 'dateNaissance') return validDate(value, true);
  if (key === 'dateDelivrance' || key === 'dateExpiration') return validDate(value);
  if (key === 'sexe') return /^(M|F)$/i.test(value) ? value.toUpperCase() : null;
  if (key === 'taille') {
    const height = value.match(/^(\d)[,.](\d{2})\s*m$/i);
    return height ? `${height[1]},${height[2]} m` : null;
  }
  if (key === 'nom' || key === 'prenoms') {
    if (/\d|\bA\b/i.test(value)) return null;
    const cleaned = cleanName(value);
    return cleaned && /^[A-ZÀ-ÖØ-Ý' -]+$/i.test(value) ? cleaned : null;
  }
  return null;
}

/** Pure AES recto parser. Separate-line values require horizontal placement and vertical frame overlap. */
export function parseAesRecto(lines: OCRLine[]): AesRectoFields {
  const result: AesRectoFields = { nom: null, prenoms: null, dateNaissance: null, sexe: null, taille: null, dateDelivrance: null, dateExpiration: null };
  const labelRows: Array<{ key: Key; index: number; tail: string }> = [];
  lines.forEach((line, index) => {
    const plainText = stripAccents(line.text);
    const label = normalizedLabel(plainText);
    if (label) labelRows.push({ key: label.key, index, tail: plainText.slice(label.end) });
  });

  for (const row of labelRows) {
    let value = valueFor(row.key, row.tail);
    if (value) {
      result[row.key] = value;
      continue;
    }
    // Dates are expected on their label line; other lines may provide a value if spatially aligned.
    if (row.key === 'dateDelivrance' || row.key === 'dateExpiration') continue;
    const labelFrame = lines[row.index].frame;
    if (!labelFrame) continue;
    const candidates = lines.map((line, index) => ({ line, index })).filter(({ line, index }) => {
      if (index === row.index || !line.frame || line.frame.left <= labelFrame.left) return false;
      const otherLabel = normalizedLabel(line.text);
      if (otherLabel) return false;
      const overlap = Math.max(0, Math.min(labelFrame.top + labelFrame.height, line.frame.top + line.frame.height) - Math.max(labelFrame.top, line.frame.top));
      return overlap >= Math.min(labelFrame.height, line.frame.height) * 0.5;
    }).sort((a, b) => a.line.frame!.left - b.line.frame!.left);
    // Do not skip an invalid nearest value in favor of an unrelated later line.
    if (candidates.length) result[row.key] = valueFor(row.key, candidates[0].line.text);
  }

  if (result.dateDelivrance && result.dateExpiration && result.dateDelivrance >= result.dateExpiration) {
    result.dateDelivrance = null;
    result.dateExpiration = null;
  }
  return result;
}
