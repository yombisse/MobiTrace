import TextRecognition from '@react-native-ml-kit/text-recognition';
import { Image } from 'react-native';

export interface OCRLine {
  text: string;
  frame?: { width: number; height: number; top: number; left: number };
  cornerPoints?: readonly [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
}

export interface OCRResult {
  lines: OCRLine[];
  imageWidth: number;
  imageHeight: number;
}

/**
 * Recognizes text from an image and flattens blocks to lines with their frames.
 * Also returns the image dimensions.
 */
export async function recognizeLines(uri: string): Promise<OCRResult> {
  const dimensions = await new Promise<{ width: number; height: number }>(
    (resolve, reject) => {
      Image.getSize(
        uri,
        (width, height) => resolve({ width, height }),
        reject
      );
    }
  );

  const result = await TextRecognition.recognize(uri);

  const lines: OCRLine[] = [];
  for (const block of result.blocks) {
    for (const line of block.lines) {
      lines.push({
        text: line.text,
        frame: line.frame,
        cornerPoints: line.cornerPoints,
      });
    }
  }

  return {
    lines,
    imageWidth: dimensions.width,
    imageHeight: dimensions.height,
  };
}
