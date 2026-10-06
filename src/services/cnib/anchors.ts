import { OCRLine } from './ocr';
import { findMatchingLabel, findBestMatchingLabel } from './templates';
import { levenshteinDistance } from './levenshtein';

// Track used label line indices to enforce exclusivity
const usedLabelIndices = new Set<number>();

/**
 * Resets the exclusivity tracker. Call before each extraction.
 */
export function resetLabelExclusivity(): void {
  usedLabelIndices.clear();
}

/**
 * Finds a line with a matching label and returns the line with its value.
 * Returns the BEST match (minimum distance), not the first.
 * Enforces exclusivity: a line used as a label cannot be reused.
 */
export function findLabelLine(
  lines: OCRLine[],
  label: string
): OCRLine | null {
  let bestMatch: { line: OCRLine; distance: number } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip if this line is already used as a label for another field
    if (usedLabelIndices.has(i)) {
      continue;
    }

    const matched = findMatchingLabel(line.text, label);
    if (matched === label) {
      // Calculate distance for this match
      const normalizedLine = line.text.toUpperCase().replace(/[^A-Z ]/g, '');
      const normalizedLabel = label.toUpperCase();
      const distance = levenshteinDistance(normalizedLine, normalizedLabel);

      if (!bestMatch || distance < bestMatch.distance) {
        bestMatch = { line, distance };
      }
    }
  }

  if (bestMatch) {
    // Mark this line as used
    const index = lines.indexOf(bestMatch.line);
    if (index >= 0) {
      usedLabelIndices.add(index);
    }
    return bestMatch.line;
  }

  return null;
}

/**
 * Extracts the label prefix from a line (text before the first colon or space after label).
 * Returns the normalized label prefix for comparison.
 */
function extractLabelPrefix(lineText: string, expectedLabel: string): string {
  // Try to find colon first
  const colonIndex = lineText.indexOf(':');
  if (colonIndex !== -1) {
    return lineText.substring(0, colonIndex).trim();
  }

  // If no colon, try to find the expected label and return up to its length
  const labelIndex = lineText.toUpperCase().indexOf(expectedLabel.toUpperCase());
  if (labelIndex !== -1) {
    return lineText.substring(0, labelIndex + expectedLabel.length).trim();
  }

  // Fallback: return the first word
  const firstSpace = lineText.indexOf(' ');
  if (firstSpace !== -1) {
    return lineText.substring(0, firstSpace).trim();
  }

  return lineText.trim();
}

/**
 * Extracts the value from a line that contains a label.
 * If the label and value are in the same element, removes the label prefix.
 * Otherwise, returns the text after the label position.
 * Compares only the label prefix, not the entire line.
 */
function extractValueFromLine(line: OCRLine, label: string): string | null {
  const matched = findMatchingLabel(line.text, label);
  if (!matched) return null;

  // Extract the label prefix for comparison
  const labelPrefix = extractLabelPrefix(line.text, label);
  const normalizedPrefix = labelPrefix.toUpperCase().replace(/[^A-Z ]/g, '');

  // Check if the entire line is just the label (using prefix comparison)
  const normalizedLabel = label.toUpperCase();
  const distance = levenshteinDistance(normalizedPrefix, normalizedLabel);
  if (distance <= 1) {
    return null; // Value is on a different line
  }

  // Try to find where the label ends and value begins
  const text = line.text;
  const labelIndex = text.toUpperCase().indexOf(label.toUpperCase());

  if (labelIndex !== -1) {
    // Value starts after the label
    let value = text.substring(labelIndex + label.length).trim();
    // Remove common separators
    value = value.replace(/^[:\s\-–—]+/, '').trim();
    return value || null;
  }

  // Try to find the label using variations
  const variations = ['NOM', 'PRENOMS', 'NE LE', 'DELIVREE', 'EXPIRE'];
  for (const variation of variations) {
    const varIndex = text.toUpperCase().indexOf(variation);
    if (varIndex !== -1) {
      let value = text.substring(varIndex + variation.length).trim();
      value = value.replace(/^[:\s\-–—]+/, '').trim();
      return value || null;
    }
  }

  // Fallback: return the whole text if we can't find the label position
  return text.trim() || null;
}

/**
 * Extracts the value to the right of a label on the same line.
 * Checks if the value's vertical center is within 0.7 * label height of the label's center.
 */
export function extractValueSameLine(
  lines: OCRLine[],
  labelLine: OCRLine,
  label: string
): string | null {
  if (!labelLine.frame || !labelLine.frame.height || labelLine.frame.height === 0) {
    return extractValueFromLine(labelLine, label);
  }

  const labelHeight = labelLine.frame.height;
  const labelCenterY = labelLine.frame.top + labelHeight / 2;
  const threshold = labelHeight * 0.7;

  // Find elements on the same line (right side)
  for (const line of lines) {
    if (line === labelLine || !line.frame || !line.frame.height || line.frame.height === 0) continue;

    const lineCenterY = line.frame.top + line.frame.height / 2;
    const verticalDiff = Math.abs(lineCenterY - labelCenterY);

    if (verticalDiff < threshold && line.frame.left > labelLine.frame.left) {
      return line.text.trim();
    }
  }

  // Fallback: extract from the same line
  return extractValueFromLine(labelLine, label);
}

/**
 * Extracts the value from the line just below the label line.
 * The line must be within 1.5 * label height vertically.
 */
export function extractValueBelowLine(
  lines: OCRLine[],
  labelLine: OCRLine,
  _label: string
): string | null {
  if (!labelLine.frame || !labelLine.frame.height || labelLine.frame.height === 0) {
    return null;
  }

  const labelBottom = labelLine.frame.top + labelLine.frame.height;
  const labelHeight = labelLine.frame.height;
  const maxDistance = labelHeight * 1.5;

  let closestLine: OCRLine | null = null;
  let closestDistance = Infinity;

  for (const line of lines) {
    if (line === labelLine || !line.frame) continue;

    const distance = line.frame.top - labelBottom;

    // Must be below and within threshold
    if (distance > 0 && distance <= maxDistance && distance < closestDistance) {
      closestDistance = distance;
      closestLine = line;
    }
  }

  if (closestLine) {
    return closestLine.text.trim();
  }

  return null;
}

/**
 * Extracts a value for a given label using the anchor method.
 * Tries same line first, then line below.
 * Resets exclusivity tracker at the start of each extraction.
 */
export function extractValueByLabel(
  lines: OCRLine[],
  label: string
): string | null {
  const labelLine = findLabelLine(lines, label);
  if (!labelLine) return null;

  // Try same line first
  const value = extractValueSameLine(lines, labelLine, label);
  if (value) return value;

  // Fallback to line below
  const belowValue = extractValueBelowLine(lines, labelLine, label);
  if (belowValue) return belowValue;

  // Additional fallback: if the label line has no frame, try the next line in the array
  if (!labelLine.frame) {
    const labelIndex = lines.indexOf(labelLine);
    if (labelIndex >= 0 && labelIndex < lines.length - 1) {
      const nextLine = lines[labelIndex + 1];
      // Check if the next line doesn't look like another label
      const nextLineMatched = findMatchingLabel(nextLine.text, label);
      if (!nextLineMatched) {
        return nextLine.text.trim();
      }
    }
  }

  return null;
}
