import { parseAesVerso, countAesMrzRows } from './aesVersoParser';
import { OCRLine } from './ocr';
import { FieldStatus } from './types';

export interface CnibVersoFields {
  nom: string | null;
  prenoms: string | null;
  dateNaissance: string | null;
  dateNaissanceStatus: 'ok' | 'doubtful' | 'missing';
  dateExpiration: string | null;
  dateExpirationStatus: 'ok' | 'doubtful' | 'missing';
  numeroPiece: string | null;
  numeroPieceStatus: 'ok' | 'doubtful' | 'missing';
  sexe: string | null;
}

function narrowStatus(status: FieldStatus): 'ok' | 'doubtful' | 'missing' {
  return status === 'ok' || status === 'doubtful' ? status : 'missing';
}

export function countCnibMrzRows(lines: OCRLine[]): number {
  return countAesMrzRows(lines);
}

export function parseCnibVerso(lines: OCRLine[]): CnibVersoFields {
  const parsed = parseAesVerso(lines);
  const validCnibNumber = parsed.numeroPiece && /^B\d{8}$/.test(parsed.numeroPiece);

  return {
    nom: parsed.nom,
    prenoms: parsed.prenoms,
    dateNaissance: parsed.dateNaissance,
    dateNaissanceStatus: narrowStatus(parsed.dateNaissanceStatus),
    dateExpiration: parsed.dateExpiration,
    dateExpirationStatus: narrowStatus(parsed.dateExpirationStatus),
    numeroPiece: validCnibNumber ? parsed.numeroPiece : null,
    numeroPieceStatus: validCnibNumber ? narrowStatus(parsed.numeroPieceStatus) : 'missing',
    sexe: parsed.sexe,
  };
}
