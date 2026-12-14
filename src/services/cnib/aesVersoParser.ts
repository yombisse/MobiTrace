import { cleanName } from './cleaners';
import { OCRLine } from './ocr';
import { FieldStatus } from './types';

export interface AesVersoFields {
  nom: string | null;
  prenoms: string | null;
  dateNaissance: string | null;
  dateNaissanceStatus: FieldStatus;
  dateExpiration: string | null;
  dateExpirationStatus: FieldStatus;
  numeroPiece: string | null;
  numeroPieceStatus: FieldStatus;
  sexe: string | null;
}

const EMPTY_FIELDS: AesVersoFields = {
  nom: null,
  prenoms: null,
  dateNaissance: null,
  dateNaissanceStatus: 'missing',
  dateExpiration: null,
  dateExpirationStatus: 'missing',
  numeroPiece: null,
  numeroPieceStatus: 'missing',
  sexe: null,
};

function normalizeMrzText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[«‹]/g, '<')
    .replace(/\s+/g, '')
    .replace(/[^A-Z0-9<]/g, '');
}

function normalizeMrzDigits(text: string): string {
  return text.replace(/[OQD]/g, '0').replace(/[IL|]/g, '1').replace(/S/g, '5').replace(/B/g, '8');
}

function mrzCharacterValue(character: string): number {
  if (character === '<') return 0;
  if (/^\d$/.test(character)) return Number(character);
  return character.charCodeAt(0) - 55;
}

function hasValidCheckDigit(value: string, checkDigit: string): boolean {
  const weights = [7, 3, 1];
  const sum = [...value].reduce(
    (total, character, index) => total + mrzCharacterValue(character) * weights[index % weights.length],
    0,
  );
  return /^\d$/.test(checkDigit) && sum % 10 === Number(checkDigit);
}

function parseMrzDate(value: string, kind: 'birth' | 'expiration'): string | null {
  const normalized = normalizeMrzDigits(value);
  if (!/^\d{6}$/.test(normalized)) return null;

  const yearPart = Number(normalized.slice(0, 2));
  const month = Number(normalized.slice(2, 4));
  const day = Number(normalized.slice(4, 6));
  const currentYear = new Date().getFullYear();
  const centuryCandidates = [1900 + yearPart, 2000 + yearPart];
  const candidates = centuryCandidates
    .map((year) => new Date(Date.UTC(year, month - 1, day)))
    .filter((date) =>
      date.getUTCFullYear() % 100 === yearPart &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );

  if (kind === 'birth') {
    const date = candidates
      .filter((candidate) =>
        candidate.getUTCFullYear() <= currentYear &&
        candidate.getUTCFullYear() >= currentYear - 120
      )
      .sort((a, b) => b.getTime() - a.getTime())[0];
    return date ? date.toISOString().slice(0, 10) : null;
  }

  const date = candidates
    .filter((candidate) =>
      candidate.getUTCFullYear() >= currentYear - 30 &&
      candidate.getUTCFullYear() <= currentYear + 30
    )
    .sort((a, b) =>
      Math.abs(a.getUTCFullYear() - currentYear) - Math.abs(b.getUTCFullYear() - currentYear)
    )[0];
  return date ? date.toISOString().slice(0, 10) : null;
}

function getDocumentNumber(lines: string[]): { value: string; status: FieldStatus } | null {
  for (const line of lines) {
    const match = /(?:I|1|L)<BF[A4]([A-Z0-9<]{10,})/.exec(line);
    if (!match) continue;

    const field = match[1].slice(0, 9);
    const checkDigit = normalizeMrzDigits(match[1][9] ?? '');
    const value = `${field[0] ?? ''}${normalizeMrzDigits(field.slice(1))}`.replace(/</g, '');
    if (!/^B\d{8,9}$/.test(value)) continue;

    return {
      value,
      status: hasValidCheckDigit(field, checkDigit) ? 'ok' : 'doubtful',
    };
  }
  return null;
}

function getMrzDataRow(lines: string[]): {
  dateNaissance: string | null;
  dateNaissanceStatus: FieldStatus;
  dateExpiration: string | null;
  dateExpirationStatus: FieldStatus;
  sexe: string | null;
} | null {
  const rowPattern = /([0-9OQDIL|SB]{6})([0-9OQDIL|SB])([MF<])([0-9OQDIL|SB]{6})([0-9OQDIL|SB])([A-Z<]{3})/;

  for (const line of lines) {
    if (!line.includes('<') && !line.includes('BFA')) continue;
    const match = rowPattern.exec(line);
    if (!match) continue;

    const birthDigits = normalizeMrzDigits(match[1]);
    const birthCheckDigit = normalizeMrzDigits(match[2]);
    const expirationDigits = normalizeMrzDigits(match[4]);
    const expirationCheckDigit = normalizeMrzDigits(match[5]);
    const dateNaissance = parseMrzDate(birthDigits, 'birth');
    const dateExpiration = parseMrzDate(expirationDigits, 'expiration');

    return {
      dateNaissance,
      dateNaissanceStatus: dateNaissance
        ? hasValidCheckDigit(birthDigits, birthCheckDigit) ? 'ok' : 'doubtful'
        : 'missing',
      dateExpiration,
      dateExpirationStatus: dateExpiration
        ? hasValidCheckDigit(expirationDigits, expirationCheckDigit) ? 'ok' : 'doubtful'
        : 'missing',
      sexe: match[3] === '<' ? null : match[3],
    };
  }
  return null;
}

function getMrzNames(lines: string[], documentLine: string | null): { nom: string | null; prenoms: string | null } {
  for (const line of lines) {
    if (!line.includes('<<') || line === documentLine) continue;
    if (/[0-9]{4,}/.test(line)) continue;

    const separatorIndex = line.indexOf('<<');
    if (separatorIndex < 2) continue;
    const surname = cleanName(line.slice(0, separatorIndex).replace(/</g, ' '));
    const givenNames = cleanName(line.slice(separatorIndex + 2).replace(/<+/g, ' '));
    if (!surname || !givenNames) continue;

    return {
      nom: surname,
      prenoms: givenNames,
    };
  }
  return { nom: null, prenoms: null };
}

export function countAesMrzRows(lines: OCRLine[]): number {
  const normalized = lines.map((line) => normalizeMrzText(line.text));
  const hasDocumentRow = normalized.some((line) => /(?:I|1|L)<BF[A4][A-Z0-9<]{10,}/.test(line));
  const hasDataRow = normalized.some((line) =>
    line.includes('<') && /[0-9OQDIL|SB]{6}[0-9OQDIL|SB][MF<][0-9OQDIL|SB]{6}[0-9OQDIL|SB][A-Z<]{3}/.test(line)
  );
  const hasNameRow = normalized.some((line) => /^[A-Z<]{2,}<<[A-Z<]{2,}/.test(line));
  return Number(hasDocumentRow) + Number(hasDataRow) + Number(hasNameRow);
}

export function parseAesVerso(lines: OCRLine[]): AesVersoFields {
  const normalizedLines = lines.map((line) => normalizeMrzText(line.text));
  const document = getDocumentNumber(normalizedLines);
  const data = getMrzDataRow(normalizedLines);
  const names = getMrzNames(normalizedLines, normalizedLines.find((line) => /(?:I|1|L)<BF[A4]/.test(line)) ?? null);

  return {
    ...EMPTY_FIELDS,
    ...names,
    ...(data ?? {}),
    numeroPiece: document?.value ?? null,
    numeroPieceStatus: document?.status ?? 'missing',
  };
}
