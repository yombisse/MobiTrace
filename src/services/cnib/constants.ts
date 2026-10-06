// Numéro de pièce observé sur les spécimens : Bxxxxxxxx (8 chiffres)
// À valider avec plus de spécimens
export const NUMERO_PIECE_REGEX = /^B\d{8}$/;

// Durée de validité d'une carte d'identité : 10 ans moins 1 jour
export const VALIDITY_YEARS = 10;
export const VALIDITY_DAYS = 10 * 365 - 1;

// Libellés attendus sur la carte
export const EXPECTED_LABELS = ['NOM', 'PRENOMS', 'NE LE', 'DELIVREE', 'EXPIRE'] as const;
