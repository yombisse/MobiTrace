import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { ExtractedField } from './types';
import { NUMERO_PIECE_REGEX } from './constants';

dayjs.extend(customParseFormat);

// Validity: 10 years - 1 day
const VALIDITY_YEARS = 10;

/**
 * Validates date relationships between birth, delivery, and expiration dates.
 * Updates field statuses according to business rules.
 */
export function validateDateRules(
  dateNaissance: ExtractedField,
  dateDelivrance: ExtractedField,
  dateExpiration: ExtractedField
): void {
  const birth = dateNaissance.value ? dayjs(dateNaissance.value) : null;
  const delivery = dateDelivrance.value ? dayjs(dateDelivrance.value) : null;
  const expiration = dateExpiration.value ? dayjs(dateExpiration.value) : null;
  const today = dayjs();

  // Rule: birth < delivery
  if (birth && delivery) {
    if (!birth.isBefore(delivery)) {
      dateDelivrance.status = 'doubtful';
    }
  }

  // Rule: delivery <= today
  if (delivery && delivery.isAfter(today)) {
    dateDelivrance.status = 'doubtful';
  }

  // Rule: expiration > delivery
  if (delivery && expiration) {
    if (!expiration.isAfter(delivery)) {
      dateExpiration.status = 'doubtful';
    }
  }

  // Rule: if both delivery and expiration are present, check if they match expected validity
  if (delivery && expiration) {
    const expectedExpiration = delivery.add(VALIDITY_YEARS, 'year').subtract(1, 'day');
    if (!expiration.isSame(expectedExpiration, 'day')) {
      dateDelivrance.status = 'doubtful';
      dateExpiration.status = 'doubtful';
    }
  }

  // Rule: if only one is present, derive the other
  if (delivery && !expiration) {
    const derivedExpiration = delivery.add(VALIDITY_YEARS, 'year').subtract(1, 'day');
    dateExpiration.value = derivedExpiration.format('YYYY-MM-DD');
    dateExpiration.status = 'derived';
  } else if (expiration && !delivery) {
    const derivedDelivery = expiration.subtract(VALIDITY_YEARS, 'year').add(1, 'day');
    dateDelivrance.value = derivedDelivery.format('YYYY-MM-DD');
    dateDelivrance.status = 'derived';
  }
}

/**
 * Validates the piece number format.
 */
export function validateNumero(numero: ExtractedField, regex: RegExp): void {
  if (numero.value && !regex.test(numero.value)) {
    numero.status = 'doubtful';
  }
}

/**
 * Applies all validation rules to an extraction result.
 */
export function applyRules(result: {
  dateNaissance: ExtractedField;
  dateDelivrance: ExtractedField;
  dateExpiration: ExtractedField;
  numeroPiece: ExtractedField;
}, numeroRegex: RegExp = NUMERO_PIECE_REGEX): void {
  validateDateRules(result.dateNaissance, result.dateDelivrance, result.dateExpiration);
  validateNumero(result.numeroPiece, numeroRegex);
}
