import { levenshteinDistance } from './levenshtein';

/**
 * Normalizes text for comparison: uppercase, remove accents, keep only A-Z and spaces.
 */
export function normalizeText(text: string): string {
  return text
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/^[^\w\s]+/, '') // Remove punctuation at the beginning
    .replace(/[^A-Z :]/g, '') // Keep A-Z, spaces, and colons
    .trim();
}

/**
 * Calculates a proportional tolerance based on label length.
 * Formula: max(1, floor(normalized_label_length / 4))
 * This ensures longer labels allow more tolerance, while short labels are strict.
 */
export function calculateTolerance(label: string): number {
  const normalized = normalizeText(label);
  if (!normalized || normalized.length === 0) {
    return 1; // Default tolerance for empty labels
  }
  return Math.max(1, Math.floor(normalized.length / 4));
}

/**
 * Dictionary of expected labels on ID cards.
 * Keys are the canonical forms, values are variations for fuzzy matching.
 * Includes variations with and without spaces before colons (e.g., "Nom:" vs "Nom :")
 */
export const LABEL_VARIATIONS: Record<string, string[]> = {
  NOM: ['NOM', 'NAME', 'SURNAME', 'NOM DE FAMILLE', 'FAMILY NAME', 'NOM:', 'NAME:', 'SURNAME:', 'NOM :', 'NAME :', 'SURNAME :', 'NOM:', 'NAME:', 'SURNAME:'],
  PRENOMS: ['PRENOMS', 'PRENOM', 'PRENOMS', 'FIRST NAMES', 'GIVEN NAMES', 'PRENOM', 'PRENOMS', 'NOMS', 'PRENOMS:', 'PRENOM:', 'FIRST NAMES:', 'GIVEN NAMES:', 'PRENOMS :', 'PRENOM :', 'FIRST NAMES :', 'GIVEN NAMES :', 'PRENOMS:', 'PRENOM:'],
  'NE LE': ['NE LE', 'NELE', 'NEE LE', 'BORN ON', 'DATE OF BIRTH', 'DOB', 'DATE NAISSANCE', 'NE A', 'NEE A', 'NE', 'NE LE:', 'NEE LE:', 'NE A:', 'NEE A:', 'NE(E) LE:', 'NE(E) LE', 'NE LE :', 'NEE LE :', 'NE A :', 'NEE A :', 'NE(E) LE :', 'NEE) LE:', 'NEE) LE :', 'NE(E) LE:', 'NE(E) LE :'],
  DELIVREE: ['DELIVREE', 'DELIVRE', 'DELIVRE A', 'DELIVREE LE', 'ISSUED', 'ISSUED ON', 'DATE OF ISSUE', 'DATE DELIVRANCE', 'DELIVRE LE', 'DELIVREE LE:', 'DELIVRE LE:', 'DELIVRÉE LE:', 'DELIVRÉE LE', 'DELIVREE LE :', 'DELIVRE LE :', 'DELIVRÉE LE :', 'DELIVRÉE LE:'],
  EXPIRE: ['EXPIRE', 'EXPIRE LE', 'EXPIRATION', 'EXPIRES', 'EXPIRY', 'EXPIRY DATE', 'DATE EXPIRATION', 'VALIDE JUSQU', 'EXPIRE LE:', 'EXPIRATION:', 'EXPIRES:', 'EXPIRY:', 'EXPIRY DATE:', 'DATE EXPIRATION:', 'VALIDE JUSQU:', 'EXPIRE LE :', 'EXPIRÉ LE :', 'EXPIRÉ LE:', 'EXPIRE LE:'],
  LIEU: ['LIEU', 'LIEU DE NAISSANCE', 'BIRTHPLACE', 'PLACE OF BIRTH'],
  PROFESSION: ['PROFESSION', 'JOB', 'OCCUPATION'],
  SEXE: ['SEXE', 'SEX', 'GENDER'],
  TEL: ['TEL', 'TELEPHONE', 'PHONE', 'A PREVENIR'],
  PAYS: ['PAYS', 'COUNTRY'],
  NATIONALITE: ['NATIONALITE', 'NATIONALITY'],
};

/**
 * Detects the type of ID card from the header text.
 */
export function detectCardType(headerText: string): 'CNIB' | 'CIB-AES' | null {
  const normalized = normalizeText(headerText);

  // CNIB header variations
  if (
    normalized.includes('CARTE NATIONALE DIDENTITE') ||
    normalized.includes('CARTE NATIONALE D IDENTITE') ||
    normalized.includes('CNIB') ||
    normalized.includes('PROVINCE DEPARTEMENT') ||
    normalized.includes('PERSONNE A PREVENIR') ||
    normalized.includes('RESIDENCE')
  ) {
    return 'CNIB';
  }

  // CIB-AES header variations
  if (
    normalized.includes('CARTE DIDENTITE AES') ||
    normalized.includes('CARTE D IDENTITE AES') ||
    normalized.includes('AES IDENTITY CARD') ||
    normalized.includes('AES') ||
    normalized.includes("COMMUNE D HABITATION") ||
    normalized.includes('CONCESSIONNAIRE')
  ) {
    return 'CIB-AES';
  }

  return null;
}

export { normalizeText, calculateTolerance, findMatchingLabel, findBestMatchingLabel, detectCardType, LABEL_VARIATIONS };

/**
 * Finds the closest matching label for a given text.
 * Returns the canonical label if found within tolerance, null otherwise.
 * Uses proportional tolerance based on label length.
 */
export function findMatchingLabel(text: string, canonicalLabel: string): string | null {
  const normalized = normalizeText(text);
  const tolerance = calculateTolerance(canonicalLabel);

  // Check if normalized text is too short to be a valid label
  if (canonicalLabel.length > 0 && normalized.length < canonicalLabel.length / 2) {
    return null;
  }

  // Re-check against all variations for this canonical label
  const variations = LABEL_VARIATIONS[canonicalLabel];
  if (!variations) return null;

  for (const variation of variations) {
    const normalizedVariation = normalizeText(variation);
    if (levenshteinDistance(normalized, normalizedVariation) <= tolerance) {
      return canonicalLabel;
    }
  }

  return null;
}

/**
 * Finds the best matching label among all possible labels.
 * Returns the canonical label with the minimum distance, or null if no match found.
 * Rejects lines that are too short or purely numeric.
 */
export function findBestMatchingLabel(text: string): { label: string; distance: number } | null {
  const normalized = normalizeText(text);

  // Reject empty or purely numeric lines
  if (!normalized || /^\d+$/.test(normalized)) {
    return null;
  }

  let bestMatch: { label: string; distance: number } | null = null;

  for (const [canonical, variations] of Object.entries(LABEL_VARIATIONS)) {
    const tolerance = calculateTolerance(canonical);

    // Skip if line is too short for this label
    if (canonical.length > 0 && normalized.length < canonical.length / 2) {
      continue;
    }

    for (const variation of variations) {
      const normalizedVariation = normalizeText(variation);
      const distance = levenshteinDistance(normalized, normalizedVariation);

      if (distance <= tolerance) {
        if (!bestMatch || distance < bestMatch.distance) {
          bestMatch = { label: canonical, distance };
        }
      }
    }
  }

  return bestMatch;
}
