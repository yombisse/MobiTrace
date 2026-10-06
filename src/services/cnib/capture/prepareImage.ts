import { Image } from 'react-native';
import { safeResizeImage } from './safeResize';

const MAX_LONG_SIDE = 2000;
const QUALITY = 85;

export async function prepareForOcr(uri: string): Promise<string> {
  // TEMP-DEBUG-CNIB: Log entry
  console.log('[TEMP-DEBUG-CNIB] prepareForOcr ENTER:', { uri });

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

    // TEMP-DEBUG-CNIB: Log dimensions before resize
    console.log('[TEMP-DEBUG-CNIB] prepareForOcr BEFORE RESIZE:', { width, height, maxDimension });

    // Guard against invalid dimensions
    if (!isFinite(maxDimension) || maxDimension <= 0) {
      console.warn('[prepareForOcr] Invalid image dimensions, using original URI');
      return uri;
    }

    // If already small enough, return original
    if (maxDimension <= MAX_LONG_SIDE) {
      console.log('[TEMP-DEBUG-CNIB] prepareForOcr SKIP (already small)');
      return uri;
    }

    // Calculate target dimensions maintaining aspect ratio
    const scale = MAX_LONG_SIDE / maxDimension;
    const targetWidth = Math.round(width * scale);
    const targetHeight = Math.round(height * scale);

    // Guard against invalid target dimensions
    if (!isFinite(targetWidth) || !isFinite(targetHeight) || targetWidth <= 0 || targetHeight <= 0) {
      console.warn('[prepareForOcr] Invalid target dimensions, using original URI');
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

    // TEMP-DEBUG-CNIB: Log dimensions after resize
    console.log('[TEMP-DEBUG-CNIB] prepareForOcr AFTER RESIZE:', { result, targetWidth, targetHeight });

    return result;
  } catch (error) {
    console.error('[prepareForOcr] Resizing failed, using original URI:', error);
    return uri;
  }
}
