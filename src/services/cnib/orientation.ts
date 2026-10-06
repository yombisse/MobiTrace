import { safeResizeImage } from './capture/safeResize';
import { recognizeLines, OCRLine } from './ocr';
import { findMatchingLabel, findBestMatchingLabel } from './templates';
import { EXPECTED_LABELS } from './constants';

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

/**
 * Determines the correct orientation of the card by counting expected labels.
 * Tries 0°, 90°, 180°, 270° rotations until at least 4 labels are found.
 * Returns the OCR lines from the best orientation.
 */
export async function determineOrientation(
  uri: string
): Promise<{ lines: OCRLine[]; rotation: number }> {
  // TEMP-DEBUG-CNIB: Log entry
  console.log('[TEMP-DEBUG-CNIB] determineOrientation ENTER:', { uri });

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
        0, // Keep original width
        0, // Keep original height
        'JPEG',
        85,
        rotation
      );
    }

    const ocrResult = await recognizeLines(imageUri);
    const count = countExpectedLabels(ocrResult.lines);

    // Stop if we found 4 or more labels
    if (count >= 4) {
      return { lines: ocrResult.lines, rotation };
    }

    // Keep the best result so far
    if (count > bestResult.count) {
      bestResult = { lines: ocrResult.lines, rotation, count };
    }
  }

  // Return the best orientation found (may have fewer than 4 labels)
  return { lines: bestResult.lines, rotation: bestResult.rotation };
}
