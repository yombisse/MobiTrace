import { CNIBExtractionResult, ExtractedField, ExtractionError } from './types';
import { determineOrientation } from './orientation';
import { detectCardType } from './templates';
import { extractValueByLabel, resetLabelExclusivity } from './anchors';
import { extractNomRegex, extractPrenomsRegex, extractDateNaissanceRegex } from './regexExtractors';
import { cleanName, cleanDate, cleanNumero, findNumeroCandidates } from './cleaners';
import { applyRules } from './rules';
import { mergeExtractions } from './merge';
import { NUMERO_PIECE_REGEX } from './constants';

/**
 * Extracts information from a single side of an ID card.
 */
async function extractFromSide(
  uri: string,
  side: 'recto' | 'verso'
): Promise<CNIBExtractionResult> {
  const emptyField: ExtractedField = { value: null, status: 'missing' };

  try {
    // Reset exclusivity tracker before extraction (for numero extraction)
    resetLabelExclusivity();

    // Determine orientation and get OCR lines
    const { lines } = await determineOrientation(uri);

    // TEMP-DEBUG-CNIB: Log OCR lines
    console.log('[TEMP-DEBUG-CNIB] OCR lines:');
    lines.forEach((line, i) => {
      console.log(`[TEMP-DEBUG-CNIB] L${i} | ${line.text} | top=${line.frame.top} left=${line.frame.left}`);
    });

    // Detect card type from header (first few lines)
    let cardType: 'CNIB' | 'CIB-AES' | null = null;
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const detected = detectCardType(lines[i].text);
      if (detected) {
        cardType = detected;
        break;
      }
    }

    // Extract NOM, PRENOMS, DATE_NAISSANCE using regex (ONLY these three fields)
    const nomResult = extractNomRegex(lines);
    const prenomsResult = extractPrenomsRegex(lines);
    const dateNaissanceResult = extractDateNaissanceRegex(lines);

    const rawNom = nomResult.value;
    const rawPrenoms = prenomsResult.value;
    const rawDateNaissance = dateNaissanceResult.value;

    // TEMP-DEBUG-CNIB: Log regex extraction strategy
    console.log('[TEMP-DEBUG-CNIB] Regex extraction NOM:', {
      strategy: nomResult.strategy,
      regex: 'REGEX_NOM',
      raw: rawNom,
    });
    console.log('[TEMP-DEBUG-CNIB] Regex extraction PRENOMS:', {
      strategy: prenomsResult.strategy,
      regex: 'REGEX_PRENOMS',
      raw: rawPrenoms,
    });
    console.log('[TEMP-DEBUG-CNIB] Regex extraction DATE_NAISSANCE:', {
      strategy: dateNaissanceResult.strategy,
      regex: dateNaissanceResult.strategy === 'regex-repli' ? 'REGEX_DATE_NAISSANCE_REPLI' : 'REGEX_DATE_NAISSANCE_LIBELLE',
      raw: rawDateNaissance,
    });

    // Extract other fields using label matching (OLD METHOD - distance)
    const rawDateDelivrance = extractValueByLabel(lines, 'DELIVREE');
    const rawDateExpiration = extractValueByLabel(lines, 'EXPIRE');

    // Extract numero based on card type
    let rawNumero: string | null = null;
    let numeroAlternatives: string[] | undefined;

    if (cardType === 'CNIB') {
      // CNIB: numero is at bottom right of recto
      // For now, try to find it via the NIP pattern or label
      rawNumero = extractValueByLabel(lines, 'N PIECE');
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
    } else if (cardType === 'CIB-AES' && side === 'verso') {
      // CIB-AES: verso contains multiple Bxxxxxxxx numbers
      const allText = lines.map((l) => l.text).join(' ');
      const candidates = findNumeroCandidates(allText);
      if (candidates.length === 1) {
        rawNumero = candidates[0];
      } else if (candidates.length > 1) {
        rawNumero = candidates[0];
        numeroAlternatives = candidates.slice(1);
      }
    }

    // Clean extracted values
    const nom = cleanName(rawNom);
    const prenoms = cleanName(rawPrenoms);
    const dateNaissance = cleanDate(rawDateNaissance);
    const dateDelivrance = cleanDate(rawDateDelivrance);
    const dateExpiration = cleanDate(rawDateExpiration);
    const numeroPiece = cleanNumero(rawNumero);

    // Determine status for regex-extracted fields
    let nomStatus: 'ok' | 'doubtful' | 'missing' = 'missing';
    let prenomsStatus: 'ok' | 'doubtful' | 'missing' = 'missing';
    let dateNaissanceStatus: 'ok' | 'doubtful' | 'missing' = 'missing';

    if (nomResult.strategy === 'regex-libellé' && nom) {
      nomStatus = 'ok';
    } else if (nomResult.strategy === 'regex-repli' && nom) {
      nomStatus = 'doubtful';
    }

    if (prenomsResult.strategy === 'regex-libellé' && prenoms) {
      prenomsStatus = 'ok';
    } else if (prenomsResult.strategy === 'regex-repli' && prenoms) {
      prenomsStatus = 'doubtful';
    }

    if (dateNaissanceResult.strategy === 'regex-libellé' && dateNaissance) {
      dateNaissanceStatus = 'ok';
    } else if (dateNaissanceResult.strategy === 'regex-repli' && dateNaissance) {
      dateNaissanceStatus = 'doubtful';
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

    // TEMP-DEBUG-CNIB: Log cleaned values and status
    console.log('[TEMP-DEBUG-CNIB] Regex extraction NOM cleaned:', {
      cleaned: nom,
      status: nomStatus,
    });
    console.log('[TEMP-DEBUG-CNIB] Regex extraction PRENOMS cleaned:', {
      cleaned: prenoms,
      status: prenomsStatus,
    });
    console.log('[TEMP-DEBUG-CNIB] Regex extraction DATE_NAISSANCE cleaned:', {
      cleaned: dateNaissance,
      status: dateNaissanceStatus,
    });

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
        status: numeroPiece ? 'ok' : 'missing',
        alternatives: numeroAlternatives,
      },
      dateDelivrance: {
        value: dateDelivrance,
        status: dateDelivrance ? 'ok' : 'missing',
      },
      dateExpiration: {
        value: dateExpiration,
        status: dateExpiration ? 'ok' : 'missing',
      },
    };

    // Apply validation rules
    applyRules(result);

    return result;
  } catch (error) {
    console.error('[CNIB Extraction Error]', error);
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
}: {
  rectoUri: string;
  versoUri?: string;
}): Promise<CNIBExtractionResult> {
  if (!rectoUri) {
    throw new ExtractionError('Recto URI is required');
  }

  try {
    // Extract from recto
    const rectoResult = await extractFromSide(rectoUri, 'recto');

    // If verso is provided, extract and merge
    if (versoUri) {
      const versoResult = await extractFromSide(versoUri, 'verso');
      return mergeExtractions(rectoResult, versoResult);
    }

    return rectoResult;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ExtractionError('OCR extraction failed', message);
  }
}

// Export as a class for compatibility with existing code
export const CNIBExtractionService = {
  extractFromCard,
};
