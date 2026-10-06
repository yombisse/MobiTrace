import ImageResizer from '@bam.tech/react-native-image-resizer';

const DEFAULT_WIDTH = 2000;
const DEFAULT_HEIGHT = 2000;

/**
 * Helper sécurisé pour redimensionner une image.
 * Valide les dimensions et gère les erreurs.
 * En cas d'échec, retourne l'URI d'origine.
 */
export async function safeResizeImage(
  uri: string,
  width: number,
  height: number,
  format: 'JPEG' | 'PNG' = 'JPEG',
  quality: number = 85,
  rotation: number = 0,
  outputPath?: string,
  keepMeta: boolean = false,
  options?: {
    mode?: 'contain' | 'cover' | 'stretch';
    onlyScaleDown?: boolean;
  }
): Promise<string> {
  // TEMP-DEBUG-CNIB: Log entry
  console.log('[TEMP-DEBUG-CNIB] safeResizeImage ENTER:', { uri, width, height, format, quality, rotation });

  try {
    // Validate parameters
    if (!uri || typeof uri !== 'string') {
      console.warn('[safeResizeImage] Invalid URI, returning original');
      return uri;
    }

    const validWidth = isFinite(width) && width > 0 ? width : DEFAULT_WIDTH;
    const validHeight = isFinite(height) && height > 0 ? height : DEFAULT_HEIGHT;

    // TEMP-DEBUG-CNIB: Log before native call
    console.log('[TEMP-DEBUG-CNIB] safeResizeImage BEFORE NATIVE:', { uri, validWidth, validHeight });

    // If width and height are 0 (keep original), skip resize
    if (width === 0 && height === 0) {
      console.log('[TEMP-DEBUG-CNIB] safeResizeImage SKIP (0x0)');
      return uri;
    }

    const result = await ImageResizer.createResizedImage(
      uri,
      validWidth,
      validHeight,
      format,
      quality,
      rotation,
      outputPath,
      keepMeta,
      options
    );

    return result.uri;
  } catch (error) {
    // TEMP-DEBUG-CNIB: Log error
    console.error('[TEMP-DEBUG-CNIB] safeResizeImage ERROR:', error);
    return uri;
  }
}
