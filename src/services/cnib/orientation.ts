import { safeResizeImage } from './capture/safeResize';
import { CNIB_MAX_LONG_SIDE } from './capture/boundedImage';
import { recognizeLines, OCRLine } from './ocr';
import { findBestMatchingLabel, normalizeText } from './templates';
import { EXPECTED_LABELS } from './constants';
import { runCnibDiagnosticStage } from './diagnostics';
import { countAesMrzRows } from './aesVersoParser';
import { countCnibMrzRows } from './cnibVersoParser';

/**
 * Counts how many expected labels are found in the OCR lines.
 */
function countExpectedLabels(lines: OCRLine[]): number {
  let count = 0;
  for (const line of lines) {
    const match = findBestMatchingLabel(line.text);
    if (match && EXPECTED_LABELS.includes(match.label as any)) {
      count++;
    }
  }
  return count;
}

// Labels visibly present on the supplied AES verso reference image.
// These guide orientation only; they do not identify or parse the card number.
const AES_VERSO_ORIENTATION_LABELS = ['ADRESSE', "COMMUNE D'HABITATION", 'CONCESSIONNAIRE'];
const CNIB_VERSO_ORIENTATION_LABELS = ['PROVINCE', 'DEPARTEMENT', 'RESIDENCE', 'PERSONNE A PREVENIR'];

function countVersoOrientationLabels(lines: OCRLine[]): number {
  return lines.reduce((count, line) => {
    const text = normalizeText(line.text);
    return count + (AES_VERSO_ORIENTATION_LABELS.some((label) => text.includes(normalizeText(label))) ? 1 : 0);
  }, 0);
}

function countCnibVersoOrientationLabels(lines: OCRLine[]): number {
  return lines.reduce((count, line) => {
    const text = normalizeText(line.text);
    return count + (CNIB_VERSO_ORIENTATION_LABELS.some((label) => text.includes(normalizeText(label))) ? 1 : 0);
  }, 0);
}

/**
 * Determines the correct orientation by counting labels present on the requested side.
 * Tries 0°, 90°, 180°, 270° until the expected labels are found or all rotations are checked.
 * Returns the OCR lines from the best orientation.
 */
export async function determineOrientation(
  uri: string,
  side: 'recto' | 'verso' = 'recto',
  scanId = 'unassigned'
): Promise<{ lines: OCRLine[]; rotation: number }> {
  const rotations = [0, 90, 180, 270];
  let bestResult: { lines: OCRLine[]; rotation: number; count: number } = {
    lines: [],
    rotation: 0,
    count: 0,
  };

  for (const rotation of rotations) {
    let imageUri = uri;

    // Rotate if needed
    if (rotation !== 0) {
      imageUri = await safeResizeImage(
        uri,
        CNIB_MAX_LONG_SIDE,
        CNIB_MAX_LONG_SIDE,
        'JPEG',
        85,
        rotation,
        undefined,
        false,
        { mode: 'contain', onlyScaleDown: true }
      );
    }

    const ocrResult = await runCnibDiagnosticStage(scanId, `ocr_rotation_${rotation}`, () => recognizeLines(imageUri));
    const labelCount = side === 'verso'
      ? Math.max(countVersoOrientationLabels(ocrResult.lines), countCnibVersoOrientationLabels(ocrResult.lines))
      : countExpectedLabels(ocrResult.lines);
    const mrzRowCount = side === 'verso'
      ? Math.max(countAesMrzRows(ocrResult.lines), countCnibMrzRows(ocrResult.lines))
      : 0;
    const count = side === 'verso' ? labelCount + mrzRowCount * 2 : labelCount;

    // The front uses known identity labels; two recognizable MRZ rows also identify an upright AES verso.
    const sufficientLabelCount = side === 'verso' ? 3 : 4;
    if (labelCount >= sufficientLabelCount || (side === 'verso' && mrzRowCount >= 2)) {
      return { lines: ocrResult.lines, rotation };
    }

    // Keep the best result so far
    if (count > bestResult.count || bestResult.lines.length === 0) {
      bestResult = { lines: ocrResult.lines, rotation, count };
    }
  }

  // Return the best orientation found (may have fewer than 4 labels)
  return { lines: bestResult.lines, rotation: bestResult.rotation };
}
