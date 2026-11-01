export type FieldStatus = 'ok' | 'doubtful' | 'derived' | 'missing';

export interface ExtractedField {
  value: string | null;
  status: FieldStatus;
  alternatives?: string[];
}

export interface CNIBExtractionResult {
  typePiece: 'CNIB' | 'CIB-AES' | null;
  nom: ExtractedField;
  prenoms: ExtractedField;
  dateNaissance: ExtractedField;
  nationalite: ExtractedField;
  numeroPiece: ExtractedField;
  dateDelivrance: ExtractedField;
  dateExpiration: ExtractedField;
  sexe?: ExtractedField;
  taille?: ExtractedField;
}

export class ExtractionError extends Error {
  constructor(message: string, public cause?: string) {
    super(message);
    this.name = 'ExtractionError';
  }
}

// For compatibility with existing code
export interface OCRFrameData {
  uri: string;
  width: number;
  height: number;
}
