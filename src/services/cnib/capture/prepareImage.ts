import { Image } from 'react-native';
import { safeResizeImage } from './safeResize';
import { CNIB_MAX_LONG_SIDE } from './boundedImage';

const QUALITY = 85;

export async function prepareForOcr(uri: string): Promise<string> {
  try {
    // Get original dimensions
    const dimensions = await new Promise<{ width: number; height: number }>(
      (resolve, reject) => {
        Image.getSize(
          uri,
          (width, height) => resolve({ width, height }),
          reject
        );
      }
    );

    const { width, height } = dimensions;
    const maxDimension = Math.max(width, height);

    // Guard against invalid dimensions
    if (!isFinite(maxDimension) || maxDimension <= 0) {
      if (__DEV__) console.warn('[CNIB-OCR] Invalid image dimensions');
      return uri;
    }

    // If already small enough, return original
    if (maxDimension <= CNIB_MAX_LONG_SIDE) {
      return uri;
    }

    // Calculate target dimensions maintaining aspect ratio
    const scale = CNIB_MAX_LONG_SIDE / maxDimension;
    const targetWidth = Math.round(width * scale);
    const targetHeight = Math.round(height * scale);

    // Guard against invalid target dimensions
    if (!isFinite(targetWidth) || !isFinite(targetHeight) || targetWidth <= 0 || targetHeight <= 0) {
      if (__DEV__) console.warn('[CNIB-OCR] Invalid target dimensions');
      return uri;
    }

    // Resize with onlyScaleDown: true
    const result = await safeResizeImage(
      uri,
      targetWidth,
      targetHeight,
      'JPEG',
      QUALITY,
      0,
      undefined,
      false,
      {
        mode: 'contain',
        onlyScaleDown: true,
      }
    );

    return result;
  } catch (error) {
    if (__DEV__) console.error('[CNIB-OCR] Image resizing failed:', error instanceof Error ? error.name : 'UnknownError');
    return uri;
  }
}
