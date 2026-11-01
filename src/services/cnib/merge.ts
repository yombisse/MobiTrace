import { ExtractedField, FieldStatus, CNIBExtractionResult } from './types';

/**
 * Priority order for field statuses: ok > derived > doubtful > missing
 */
const STATUS_PRIORITY: Record<FieldStatus, number> = {
  ok: 0,
  derived: 1,
  doubtful: 2,
  missing: 3,
};

/**
 * Merges two extraction results, keeping the best value for each field.
 * Priority: ok > derived > doubtful > missing.
 * If statuses are equal, keeps the value from 'a'.
 */
export function mergeExtractions(
  a: CNIBExtractionResult,
  b: CNIBExtractionResult
): CNIBExtractionResult {
  const mergeField = (fieldA: ExtractedField, fieldB: ExtractedField): ExtractedField => {
    const priorityA = STATUS_PRIORITY[fieldA.status];
    const priorityB = STATUS_PRIORITY[fieldB.status];

    if (priorityA < priorityB) {
      return fieldA;
    } else if (priorityB < priorityA) {
      return fieldB;
    } else {
      // Equal priority, keep a
      return fieldA;
    }
  };

  return {
    typePiece: a.typePiece || b.typePiece,
    nom: mergeField(a.nom, b.nom),
    prenoms: mergeField(a.prenoms, b.prenoms),
    dateNaissance: mergeField(a.dateNaissance, b.dateNaissance),
    numeroPiece: mergeField(a.numeroPiece, b.numeroPiece),
    dateDelivrance: mergeField(a.dateDelivrance, b.dateDelivrance),
    dateExpiration: mergeField(a.dateExpiration, b.dateExpiration),
    sexe: a.sexe && b.sexe ? mergeField(a.sexe, b.sexe) : a.sexe || b.sexe,
    taille: a.taille && b.taille ? mergeField(a.taille, b.taille) : a.taille || b.taille,
  };
}
