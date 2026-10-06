import ImageEditor from '@react-native-community/image-editor';
import { Dimensions } from 'react-native';

interface ScreenDimensions {
  width: number;
  height: number;
}

interface GuideFrame {
  width: number;
  height: number;
  x: number;
  y: number;
}

interface ImageDimensions {
  width: number;
  height: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes the crop rectangle in image coordinates based on the guide frame
 * displayed on screen and the actual captured image dimensions.
 */
export function computeCropRect(
  imageDimensions: ImageDimensions,
  screenDimensions: ScreenDimensions,
  guideFrame: GuideFrame
): CropRect {
  const { width: imgWidth, height: imgHeight } = imageDimensions;
  const { width: screenWidth, height: screenHeight } = screenDimensions;

  // Calculate scale factors between screen and image
  const scaleX = screenWidth > 0 ? imgWidth / screenWidth : 1;
  const scaleY = screenHeight > 0 ? imgHeight / screenHeight : 1;

  // Map guide frame from screen coordinates to image coordinates
  const cropX = guideFrame.x * scaleX;
  const cropY = guideFrame.y * scaleY;
  const cropWidth = guideFrame.width * scaleX;
  const cropHeight = guideFrame.height * scaleY;

  return {
    x: Math.round(cropX),
    y: Math.round(cropY),
    width: Math.round(cropWidth),
    height: Math.round(cropHeight),
  };
}

/**
 * Crops an image to the guide frame region.
 * Returns the URI of the cropped image in the cache.
 */
export async function cropImageToGuideFrame(
  uri: string,
  imageDimensions: ImageDimensions,
  guideFrame: GuideFrame
): Promise<string> {
  const screenDimensions = Dimensions.get('window');
  const cropRect = computeCropRect(imageDimensions, screenDimensions, guideFrame);

  const result = await ImageEditor.cropImage(uri, {
    offset: { x: cropRect.x, y: cropRect.y },
    size: { width: cropRect.width, height: cropRect.height },
  });

  return result.uri;
}
