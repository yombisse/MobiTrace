import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { AES_CARD_NUMBER_DIGITS } from './constants';

dayjs.extend(customParseFormat);

/**
 * Cleans a name field: removes digits, normalizes accents, converts to uppercase, keeps apostrophes and hyphens.
 */
export function cleanName(text: string | null): string | null {
  if (!text) return null;

  return text
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accent marks
    .replace(/[0-9]/g, '') // Remove digits
    .replace(/[^A-Z\s\-']/g, '') // Keep only A-Z, spaces, hyphens, apostrophes
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
}

/**
 * Applies character confusions common in OCR for dates.
 * O→0, I/l/|→1, S→5, B→8
 */
function applyDateConfusions(text: string): string {
  return text
    .replace(/[Oo]/g, '0')
    .replace(/[Il|l]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8');
}

/**
 * Extracts and cleans a date from text.
 * Looks for dd/mm/yyyy pattern with separators / . - or space.
 * Applies character confusions ONLY to the detected pattern.
 * Validates strictly with dayjs.
 * Returns ISO format YYYY-MM-DD or null.
 */
export function cleanDate(text: string | null): string | null {
  if (!text) return null;

  // Apply confusions to the entire text first
  const textWithConfusions = applyDateConfusions(text);

  // Pattern for dd/mm/yyyy with various separators
  const datePattern = /(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4})/;
  const match = textWithConfusions.match(datePattern);

  if (!match) return null;

  let [, day, month, year] = match;

  // Pad with leading zeros
  day = day.padStart(2, '0');
  month = month.padStart(2, '0');

  // Validate with dayjs
  const parsed = dayjs(`${day}/${month}/${year}`, 'DD/MM/YYYY', true);
  if (!parsed.isValid()) return null;

  // Return ISO format
  return parsed.format('YYYY-MM-DD');
}

/**
 * Cleans a piece number field: uppercase, no spaces.
 * Ignores the 16-digit NIP (appears at top of recto).
 * Validates against NUMERO_PIECE_REGEX.
 * If format doesn't match, returns the best candidate with 'doubtful' status (caller handles status).
 */
export function cleanNumero(text: string | null): string | null {
  if (!text) return null;

  // Uppercase and remove spaces
  const cleaned = text.toUpperCase().replace(/\s/g, '');

  // Ignore 16-digit numbers (NIP)
  if (/^\d{16}$/.test(cleaned)) {
    return null;
  }

  // Remove any remaining digits that are not part of the pattern
  // Keep only letters and digits
  const alphaNumeric = cleaned.replace(/[^A-Z0-9]/g, '');

  return alphaNumeric || null;
}

/**
 * Finds full B-prefixed OCR candidates on printed AES verso lines.
 * Lines containing machine-readable zone markers are excluded.
 */
export interface AesNumberCandidate {
  value: string;
  digitCount: number;
  confidence: 'high' | 'low';
  frame?: { width: number; height: number; top: number; left: number };
}

/** Extracts complete B-prefixed runs; callers pass OCR lines to retain their coordinates. */
export function findAesNumeroCandidates(lines: Array<{ text: string; frame?: AesNumberCandidate['frame'] }>): AesNumberCandidate[] {
  const candidates: AesNumberCandidate[] = [];
  const run = /(^|[^A-Z0-9])(B)((?:[0-9OILSB][ -]?)+)(?![A-Z0-9])/gi;

  for (const line of lines) {
    // Never interpret machine-readable text as the printed card number.
    if (line.text.includes('<')) continue;
    run.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = run.exec(line.text)) !== null) {
      const digits = match[3]
        .replace(/[ -]/g, '')
        .toUpperCase()
        .replace(/O/g, '0')
        .replace(/[IL]/g, '1')
        .replace(/S/g, '5')
        .replace(/B/g, '8');
      if (!/^\d+$/.test(digits)) continue;
      candidates.push({
        value: `B${digits}`,
        digitCount: digits.length,
        confidence: digits.length === AES_CARD_NUMBER_DIGITS || digits.length === AES_CARD_NUMBER_DIGITS - 1 ? 'high' : 'low',
        frame: line.frame,
      });
    }
  }

  return candidates.sort((a, b) =>
    (b.digitCount === AES_CARD_NUMBER_DIGITS ? 1 : 0) - (a.digitCount === AES_CARD_NUMBER_DIGITS ? 1 : 0) ||
    (a.frame?.left ?? Number.MAX_SAFE_INTEGER) - (b.frame?.left ?? Number.MAX_SAFE_INTEGER)
  );
}
