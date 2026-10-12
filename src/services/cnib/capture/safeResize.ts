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
  try {
    // Validate parameters
    if (!uri || typeof uri !== 'string') {
      return uri;
    }

    const validWidth = isFinite(width) && width > 0 ? width : DEFAULT_WIDTH;
    const validHeight = isFinite(height) && height > 0 ? height : DEFAULT_HEIGHT;

    // If width and height are 0 (keep original), skip resize
    if (width === 0 && height === 0) {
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
    return uri;
  }
}
