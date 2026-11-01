import { OCRLine } from './ocr';

const CNIB_OCR_DEBUG_LOGS_ENABLED = __DEV__ && true;

export function logCnibOcrLines(
  scanId: string,
  face: 'recto' | 'verso',
  typeDetected: 'CNIB' | 'CIB-AES' | null,
  typeUsed: 'CNIB' | 'CIB-AES' | null,
  lines: OCRLine[],
): void {
  if (!CNIB_OCR_DEBUG_LOGS_ENABLED) return;

  console.info(`[CNIB-OCR] ${JSON.stringify({ event: 'scan', scanId, face, typeDetected, typeUsed, lineCount: lines.length })}`);

  lines.forEach((line, index) => {
    console.info(`[CNIB-OCR] ${JSON.stringify({
      event: 'line',
      scanId,
      face,
      typeDetected,
      typeUsed,
      index,
      text: line.text,
      frame: line.frame ?? null,
      cornerPoints: line.cornerPoints ?? null,
    })}`);
  });
}
