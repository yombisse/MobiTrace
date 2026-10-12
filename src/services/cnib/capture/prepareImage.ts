import { Image } from 'react-native';
import { safeResizeImage } from './safeResize';

const MAX_LONG_SIDE = 2000;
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
      console.warn('[prepareForOcr] Invalid image dimensions, using original URI');
      return uri;
    }

    // If already small enough, return original
    if (maxDimension <= MAX_LONG_SIDE) {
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

    return result;
  } catch (error) {
    console.error('[prepareForOcr] Resizing failed, using original URI:', error);
    return uri;
  }
}
