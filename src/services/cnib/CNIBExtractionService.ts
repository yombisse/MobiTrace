import { CNIBExtractionResult, ExtractedField, ExtractionError, FieldStatus } from './types';
import { determineOrientation } from './orientation';
import { detectCardType } from './templates';
import { extractValueByLabel, resetLabelExclusivity } from './anchors';
import { extractNomRegex, extractPrenomsRegex, extractDateNaissanceRegex } from './regexExtractors';
import { cleanName, cleanDate, cleanNumero, findAesNumeroCandidates } from './cleaners';
import { applyRules, validateNumero } from './rules';
import { mergeExtractions } from './merge';
import { AES_CARD_NUMBER_REGEX, NUMERO_PIECE_REGEX } from './constants';
import { parseAesRecto } from './aesRectoParser';
import { parseAesVerso } from './aesVersoParser';
import { parseCnibRecto } from './cnibRectoParser';
import { parseCnibVerso } from './cnibVersoParser';
import { logCnibOcrLines } from './ocrDebug';

/**
 * Extracts information from a single side of an ID card.
 */
async function extractFromSide(
  uri: string,
  side: 'recto' | 'verso',
  scanId = 'unassigned',
  typeHint: 'CNIB' | 'CIB-AES' | null = null
): Promise<CNIBExtractionResult> {
  const emptyField: ExtractedField = { value: null, status: 'missing' };

  try {
    // Reset exclusivity tracker before extraction (for numero extraction)
    resetLabelExclusivity();

    // Determine orientation and get OCR lines
    const { lines } = await determineOrientation(uri, side, scanId);

    // Detect card type from header (first few lines)
    let detectedCardType: 'CNIB' | 'CIB-AES' | null = null;
    for (let i = 0; i < lines.length; i++) {
      const detected = detectCardType(lines[i].text);
      if (detected) {
        detectedCardType = detected;
        break;
      }
    }

    const cardType = typeHint || detectedCardType;
    logCnibOcrLines(scanId, side, detectedCardType, cardType, lines);

    // Extract NOM, PRENOMS, DATE_NAISSANCE using regex (ONLY these three fields)
    const isAesVerso = cardType === 'CIB-AES' && side === 'verso';
    const isCnibVerso = cardType === 'CNIB' && side === 'verso';
    const skipFrontParsers = isAesVerso || isCnibVerso;
    const nomResult = skipFrontParsers ? null : extractNomRegex(lines);
    const prenomsResult = skipFrontParsers ? null : extractPrenomsRegex(lines);
    const dateNaissanceResult = skipFrontParsers ? null : extractDateNaissanceRegex(lines);

    let rawNom = nomResult?.value ?? null;
    let rawPrenoms = prenomsResult?.value ?? null;
    let rawDateNaissance = dateNaissanceResult?.value ?? null;

    // Extract other fields using label matching (OLD METHOD - distance)
    let rawDateDelivrance = skipFrontParsers ? null : extractValueByLabel(lines, 'DELIVREE');
    let rawDateExpiration = skipFrontParsers ? null : extractValueByLabel(lines, 'EXPIRE');
    const aesRecto = cardType === 'CIB-AES' && side === 'recto' ? parseAesRecto(lines) : null;
    const aesVerso = isAesVerso ? parseAesVerso(lines) : null;
    const cnibRecto = cardType === 'CNIB' && side === 'recto' ? parseCnibRecto(lines) : null;
    const cnibVerso = isCnibVerso ? parseCnibVerso(lines) : null;
    if (aesRecto) {
      rawNom = aesRecto.nom;
      rawPrenoms = aesRecto.prenoms;
      rawDateNaissance = aesRecto.dateNaissance;
      rawDateDelivrance = aesRecto.dateDelivrance;
      rawDateExpiration = aesRecto.dateExpiration;
    }
    if (aesVerso) {
      rawNom = aesVerso.nom;
      rawPrenoms = aesVerso.prenoms;
      rawDateNaissance = aesVerso.dateNaissance;
      rawDateExpiration = aesVerso.dateExpiration;
    }
    if (cnibRecto) {
      rawNom = cnibRecto.nom;
      rawPrenoms = cnibRecto.prenoms;
      rawDateNaissance = cnibRecto.dateNaissance;
      rawDateDelivrance = cnibRecto.dateDelivrance;
      rawDateExpiration = cnibRecto.dateExpiration;
    }
    if (cnibVerso) {
      rawNom = cnibVerso.nom;
      rawPrenoms = cnibVerso.prenoms;
      rawDateNaissance = cnibVerso.dateNaissance;
      rawDateExpiration = cnibVerso.dateExpiration;
    }

    // Extract numero based on card type
    let rawNumero: string | null = null;
    let numeroAlternatives: string[] | undefined;
    let numeroStatus: FieldStatus = 'missing';

    if (cardType === 'CNIB') {
      rawNumero = cnibRecto?.numeroPiece ?? extractValueByLabel(lines, 'N PIECE');
      if (!rawNumero) {
        // Try to find Bxxxxxxxx pattern in the last lines
        const lastLines = lines.slice(-5);
        for (const line of lastLines) {
          const cleaned = cleanNumero(line.text);
          if (cleaned && NUMERO_PIECE_REGEX.test(cleaned)) {
            rawNumero = cleaned;
            break;
          }
        }
      }
      if (cnibRecto?.numeroPiece) numeroStatus = 'ok';
    }
    if (isCnibVerso && cnibVerso?.numeroPiece) {
      rawNumero = cnibVerso.numeroPiece;
      numeroStatus = cnibVerso.numeroPieceStatus;
    } else if (cardType === 'CIB-AES' && side === 'verso') {
      // Prefer a checksum-validated MRZ number, then fall back to printed verso numbers.
      const candidates = findAesNumeroCandidates(lines);
      if (aesVerso?.numeroPiece) {
        rawNumero = aesVerso.numeroPiece;
        numeroStatus = aesVerso.numeroPieceStatus;
      } else if (candidates.length) {
        rawNumero = candidates[0].value;
        numeroStatus = candidates[0].confidence === 'high' ? 'ok' : 'doubtful';
      }
      const selectedNumber = rawNumero;
      const alternatives = candidates
        .map((candidate) => candidate.value)
        .filter((candidate) => candidate !== selectedNumber);
      if (alternatives.length) {
        numeroAlternatives = alternatives;
      }
      if (__DEV__) {
        candidates.forEach((candidate, index) => console.info(`[CNIB-OCR] ${JSON.stringify({ event: 'aes-number-candidate', scanId, index, digitCount: candidate.digitCount, confidence: candidate.confidence, selected: candidate.value === rawNumero, frame: candidate.frame ?? null })}`));
      }
    }

    // Clean extracted values
    const nom = cleanName(rawNom);
    const prenoms = cleanName(rawPrenoms);
    const dateNaissance = aesRecto?.dateNaissance ?? aesVerso?.dateNaissance ?? cnibRecto?.dateNaissance ?? cnibVerso?.dateNaissance ?? cleanDate(rawDateNaissance);
    const dateDelivrance = aesRecto?.dateDelivrance ?? cnibRecto?.dateDelivrance ?? cleanDate(rawDateDelivrance);
    const dateExpiration = aesRecto?.dateExpiration ?? aesVerso?.dateExpiration ?? cnibRecto?.dateExpiration ?? cnibVerso?.dateExpiration ?? cleanDate(rawDateExpiration);
    const numeroPiece = cleanNumero(rawNumero);
    if (!numeroPiece) numeroStatus = 'missing';

    // Determine status for regex-extracted fields
    let nomStatus: 'ok' | 'doubtful' | 'missing' = 'missing';
    let prenomsStatus: 'ok' | 'doubtful' | 'missing' = 'missing';
    let dateNaissanceStatus: FieldStatus = 'missing';

    if (nomResult?.strategy === 'regex-libellé' && nom) {
      nomStatus = 'ok';
    } else if (nomResult?.strategy === 'regex-repli' && nom) {
      nomStatus = 'doubtful';
    }

    if (prenomsResult?.strategy === 'regex-libellé' && prenoms) {
      prenomsStatus = 'ok';
    } else if (prenomsResult?.strategy === 'regex-repli' && prenoms) {
      prenomsStatus = 'doubtful';
    }

    if (dateNaissanceResult?.strategy === 'regex-libellé' && dateNaissance) {
      dateNaissanceStatus = 'ok';
    } else if (dateNaissanceResult?.strategy === 'regex-repli' && dateNaissance) {
      dateNaissanceStatus = 'doubtful';
    }
    if (aesRecto) {
      nomStatus = aesRecto.nom ? 'ok' : 'missing';
      prenomsStatus = aesRecto.prenoms ? 'ok' : 'missing';
      dateNaissanceStatus = aesRecto.dateNaissance ? 'ok' : 'missing';
    }
    if (aesVerso) {
      nomStatus = aesVerso.nom ? 'doubtful' : 'missing';
      prenomsStatus = aesVerso.prenoms ? 'doubtful' : 'missing';
      dateNaissanceStatus = aesVerso.dateNaissanceStatus;
    }
    if (cnibRecto) {
      nomStatus = cnibRecto.nom ? 'ok' : 'missing';
      prenomsStatus = cnibRecto.prenoms ? 'ok' : 'missing';
      dateNaissanceStatus = cnibRecto.dateNaissance ? 'ok' : 'missing';
    }
    if (cnibVerso) {
      nomStatus = cnibVerso.nom ? 'doubtful' : 'missing';
      prenomsStatus = cnibVerso.prenoms ? 'doubtful' : 'missing';
      dateNaissanceStatus = cnibVerso.dateNaissanceStatus;
    }

    // Coherence check: if all three dates known, ensure naissance < delivrance < expiration
    if (dateNaissance && dateDelivrance && dateExpiration) {
      const dNaissance = new Date(dateNaissance);
      const dDelivrance = new Date(dateDelivrance);
      const dExpiration = new Date(dateExpiration);

      if (!(dNaissance < dDelivrance && dDelivrance < dExpiration)) {
        dateNaissanceStatus = 'doubtful';
      }
    }

    // Derive nationality for CNIB
    let nationalite: string | null = null;
    let nationaliteStatus: FieldStatus = 'missing';
    if (cardType === 'CNIB') {
      nationalite = 'BURKINABE';
      nationaliteStatus = 'derived';
    }

    // Build result
    const result: CNIBExtractionResult = {
      typePiece: cardType,
      nom: {
        value: nom,
        status: nomStatus,
      },
      prenoms: {
        value: prenoms,
        status: prenomsStatus,
      },
      dateNaissance: {
        value: dateNaissance,
        status: dateNaissanceStatus,
      },
      nationalite: {
        value: nationalite,
        status: nationaliteStatus,
      },
      numeroPiece: {
        value: numeroPiece,
        status: numeroStatus !== 'missing' ? numeroStatus : numeroPiece ? 'ok' : 'missing',
        alternatives: numeroAlternatives,
      },
      dateDelivrance: {
        value: dateDelivrance,
        status: dateDelivrance ? 'ok' : 'missing',
      },
      dateExpiration: {
        value: dateExpiration,
        status: aesVerso?.dateExpirationStatus ?? cnibVerso?.dateExpirationStatus ?? (dateExpiration ? 'ok' : 'missing'),
      },
    };

    // Apply validation rules
    if (cardType === 'CIB-AES' && side === 'recto') {
      // The AES recto parser validates its observed fields without deriving absent dates.
      if (dateDelivrance && dateExpiration && dateDelivrance >= dateExpiration) {
        result.dateDelivrance.status = 'doubtful';
        result.dateExpiration.status = 'doubtful';
      }
      if (aesRecto?.sexe) result.sexe = { value: aesRecto.sexe, status: 'ok' };
      if (aesRecto?.taille) result.taille = { value: aesRecto.taille, status: 'ok' };
    } else if ((cardType === 'CIB-AES' || cardType === 'CNIB') && side === 'verso') {
      const numberRegex = cardType === 'CNIB' ? NUMERO_PIECE_REGEX : AES_CARD_NUMBER_REGEX;
      if (aesVerso?.sexe || cnibVerso?.sexe) {
        result.sexe = { value: aesVerso?.sexe ?? cnibVerso?.sexe ?? null, status: 'doubtful' };
      }
      validateNumero(result.numeroPiece, numberRegex);
    } else {
      applyRules(result);
    }
    if (cnibRecto?.sexe) result.sexe = { value: cnibRecto.sexe, status: 'ok' };
    if (cnibRecto?.taille) result.taille = { value: cnibRecto.taille, status: 'ok' };

    return result;
  } catch (error) {
    if (__DEV__) console.error('[CNIB-OCR] Extraction failed:', error instanceof Error ? error.name : 'UnknownError');
    // Return empty result on error (never throw for missing fields)
    return {
      typePiece: null,
      nom: emptyField,
      prenoms: emptyField,
      dateNaissance: emptyField,
      nationalite: emptyField,
      numeroPiece: emptyField,
      dateDelivrance: emptyField,
      dateExpiration: emptyField,
    };
  }
}

/**
 * Main extraction service: extracts information from ID card images.
 * @param rectoUri - URI of the front side image
 * @param versoUri - Optional URI of the back side image
 * @returns Extraction result with all fields
 * @throws ExtractionError if OCR engine fails completely
 */
export async function extractFromCard({
  rectoUri,
  versoUri,
  scanId,
  typeHint,
}: {
  rectoUri?: string;
  versoUri?: string;
  scanId?: string;
  typeHint?: 'CNIB' | 'CIB-AES' | null;
}): Promise<CNIBExtractionResult> {
  if (!rectoUri && !versoUri) {
    throw new ExtractionError('At least one URI (recto or verso) is required');
  }

  try {
    // Extract from recto if provided
    if (rectoUri && !versoUri) {
      return await extractFromSide(rectoUri, 'recto', scanId, typeHint);
    }

    // Extract from verso only if provided
    if (versoUri && !rectoUri) {
      return await extractFromSide(versoUri, 'verso', scanId, typeHint);
    }

    // If both are provided, extract and merge
    if (rectoUri && versoUri) {
      const rectoResult = await extractFromSide(rectoUri, 'recto', scanId, typeHint);
      const versoResult = await extractFromSide(versoUri, 'verso', scanId, typeHint);
      return mergeExtractions(rectoResult, versoResult);
    }

    throw new ExtractionError('Invalid extraction parameters');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ExtractionError('OCR extraction failed', message);
  }
}

// Export as a class for compatibility with existing code
export const CNIBExtractionService = {
  extractFromCard,
};
