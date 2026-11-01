// Format CNIB historique. Le format AES est défini séparément ci-dessous.
export const NUMERO_PIECE_REGEX = /^B\d{8}$/;
export const AES_CARD_NUMBER_DIGITS = 9;
export const AES_CARD_NUMBER_REGEX = new RegExp(`^B\\d{${AES_CARD_NUMBER_DIGITS}}$`);

// Durée de validité d'une carte d'identité : 10 ans moins 1 jour
export const VALIDITY_YEARS = 10;
export const VALIDITY_DAYS = 10 * 365 - 1;

// Libellés attendus sur la carte
export const EXPECTED_LABELS = ['NOM', 'PRENOMS', 'NE LE', 'DELIVREE', 'EXPIRE'] as const;
